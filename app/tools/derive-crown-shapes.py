"""Fit horizontal crown shape where a registered CHMv2 height island has visible edges."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import math
import numpy as np
import rasterio
from pyproj import Transformer
from shapely.geometry import Point, shape
from shapely.ops import unary_union
from importlib.util import spec_from_file_location, module_from_spec

def fit(window, campus, scene, survey, output, audit):
    spec=spec_from_file_location('facade_environment',Path(__file__).with_name('bake-facade-environment.py'))
    module=module_from_spec(spec);spec.loader.exec_module(module)
    manifest=json.loads((scene/'manifest.json').read_text())
    source=module.scene_values(scene,manifest)
    data=json.loads(campus.read_text());willows=set(json.loads(survey.read_text())['willows'])
    trees={t['id']:t for t in data['trees']}
    buildings=unary_union([shape(f['geometry']).buffer(.3) for f in data['features'] if f['properties']['kind']=='building' and not f['properties'].get('supersededBy43')])
    frame=data['frame'];lon,lat=frame['origin'];tx=Transformer.from_crs(4326,3857,always_xy=True)
    with rasterio.open(window) as ds:
        chm=ds.read(1);inv=~ds.transform
        if hashlib.sha256(chm.tobytes()).hexdigest()!='db7947e71548cc611a50b6b31e29b0d2778269fbc5450d0f3e90fac2cb2834a1' or ds.crs.to_epsg()!=3857 or not np.allclose(tuple(ds.transform)[:6],(1.1943285669557895,0,12945699.96774766,0,-1.1943285669559032,4866117.374090952),atol=.00001,rtol=0):
            raise ValueError('Unregistered canopy height window')
    forms,ids={},{}
    for b in manifest['buckets']:
        match=re.fullmatch(r'tree46-(broad|upright|spreading)-(\d+)-(shade|light)',b['key'])
        if not match:continue
        key=match.groups()[:2];verts=source(manifest['meshes'][b['mesh']]['buffer']).reshape(-1,8)
        forms.setdefault(key,[]).append(verts[:,[0,2]])
        if match[3]=='light':
            for row in source(b['data']).reshape(-1,28):
                ids[int(row[21])]=(key,math.atan2(-row[2],row[0]))
    templates={}
    for key,parts in forms.items():
        pts=np.unique(np.round(np.concatenate(parts)*100).astype(int),axis=0)*.01
        vals,vec=np.linalg.eigh(np.cov(pts.T));templates[key]=(pts,math.atan2(*vec[:,1][::-1]),math.sqrt(vals[1]/vals[0]))
    angles=np.arange(32)*2*np.pi/32;radii=np.arange(0,20.6,.6)
    cs=np.cos(angles);sn=np.sin(angles);rows=[];measures=[]
    for ident,(key,old_yaw) in sorted(ids.items()):
        t=trees[ident];x,z=t['point'];h=t['height']
        if ident in willows or h<7 or buildings.distance(Point(x,z))<3.0:continue
        xx=x+cs[:,None]*radii;zz=z+sn[:,None]*radii
        u,v=inv*tx.transform(lon+xx/frame['metresPerLongitudeDegree'],lat-zz/frame['metresPerLatitudeDegree'])
        if np.any(u<0) or np.any(v<0) or u.max()>=chm.shape[1] or v.max()>=chm.shape[0]:continue
        values=chm[v.astype(int),u.astype(int)]
        top=float(np.median(values[:,1:4]))
        if top<max(5.,h*.54):continue
        low=values<max(3.,top*.43)
        # Two consecutive samples below the shoulder suppress one-pixel gaps.
        drops=low[:,1:-1]&low[:,2:];found=drops.any(axis=1);distances=radii[1+np.argmax(drops,axis=1)]
        opposite=np.roll(distances,16)
        valid=found&np.roll(found,16)&(distances>=1.8)&(opposite>=1.8)&(np.maximum(distances,opposite)<min(16.,h*.90))
        valid&=abs(distances-opposite)/(distances+opposite)<.38
        if not np.any(valid):continue
        radius=(distances+opposite)*.5;pts,local,aspect=templates[key];initial=np.ptp(pts,axis=0)*h*.5
        def span(a):return np.interp(a%(2*np.pi),np.r_[angles,2*np.pi],np.r_[radius,radius[0]])
        if np.all(valid):
            edge=np.column_stack((cs*distances,sn*distances));vals,vec=np.linalg.eigh(edge.T@edge)
            major=math.atan2(*vec[:,1][::-1]);yaw=old_yaw
            if vals[1]/vals[0]>1.35 and aspect>1.035:yaw=old_yaw+(local-major-old_yaw+np.pi*.5)%np.pi-np.pi*.5
            raw=np.array([span(-yaw),span(np.pi/2-yaw)])/initial;measured=[span(-yaw),span(np.pi/2-yaw)];mode='enclosed'
            if sum(buildings.contains(Point(x+cx*rr,z+sz*rr)) for cx,sz,rr in zip(cs,sn,distances))>3:continue
        else:
            # For a continuous grove, fit only a supported transverse width.
            # Require two edges across five consecutive bearings and a stable shoulder.
            candidates=[]
            for k in range(16):
                arc=(np.arange(k-2,k+3)%32)
                if not valid[arc].all() or np.ptp(radius[arc])/np.median(radius[arc])>.33:continue
                if any(buildings.contains(Point(x+cs[n]*distances[n],z+sn[n]*distances[n])) for n in np.r_[arc,(arc+16)%32]):continue
                candidates.append((np.median(radius[arc]),k))
            if not candidates:continue
            distance,k=min(candidates);axis=int(np.argmin(initial))
            direction=angles[k];new_yaw=axis*np.pi/2-direction
            yaw=old_yaw+(new_yaw-old_yaw+np.pi*.5)%np.pi-np.pi*.5
            raw=np.ones(2);raw[axis]=distance/initial[axis];measured=[None,None];measured[axis]=float(distance);mode='two-sided grove edge'
        if np.min(raw)<.50 or np.max(raw)>1.95:continue
        sx,sz=np.rint(1024*np.clip(1+.55*(raw-1),.84,1.19)).astype(int)
        if max(abs(sx-1024),abs(sz-1024))<18 and abs(yaw-old_yaw)<.1:continue
        rows.append([ident,round(yaw*4096),int(sx),int(sz)])
        measures.append([ident,round(top,2),*[round(float(f),2) if f is not None else None for f in measured],t['zone'],mode])
    output.write_text(json.dumps(rows,separators=(',',':'))+'\n')
    if audit:audit.write_text(json.dumps(measures,ensure_ascii=False))
    print('Trees with traceable crown outlines:',len(rows),'of',len(ids),'registered deciduous trees')
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for k in ['window','campus','scene','survey','output']:p.add_argument(k,type=Path)
    p.add_argument('--audit',type=Path)
    fit(**vars(p.parse_args()))
