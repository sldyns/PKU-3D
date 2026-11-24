"""Bake directional surroundings for each registered building, for three window heights."""
import argparse
import gzip
import hashlib
import re
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image
from rasterio.features import rasterize
from rasterio.transform import Affine
from shapely.geometry import shape, LineString

SECTORS=32
HEIGHTS=(2.,11.,27.)
STEP=2.

def scene_values(folder,manifest):
    chunks={}
    def values(ref):
        ident=ref['chunk']
        if ident not in chunks:
            chunk=manifest['chunks'][ident];raw=gzip.decompress((folder/chunk['file']).read_bytes());step=chunk.get('shuffle',0)
            if step:
                out=bytearray(len(raw));offset=0
                for i in range(step):
                    n=len(range(i,len(out),step));out[i::step]=raw[offset:offset+n];offset+=n
                raw=out
            if hashlib.sha256(raw).hexdigest()!=chunk['sha256']:raise ValueError('Scene chunk hash mismatch')
            chunks[ident]=raw
        return np.frombuffer(chunks[ident],'<f4',ref['length'],ref['offset'])
    return values

def facade_colours(folder, finishes, building_ids):
    """Weight opaque vertical surfaces by their transformed vertical extent and breadth."""
    manifest=json.loads((folder/'manifest.json').read_text())
    fits={int(i):{(mat,a):b for mat,a,b in v['colours']} for i,v in json.loads(finishes.read_text()).items()}
    values=scene_values(folder,manifest)
    extents,totals={},{}
    for bucket in manifest['buckets']:
        key=bucket['key']
        if re.search('roof|ridge|coping|eave|window|mullion|door|floor|stair|tile|balk|paving|fence|rail|screen|plinth',key,re.I):continue
        rows=values(bucket['data']).reshape(-1,28)
        rows=rows[np.isin(rows[:,21],building_ids)&np.isin(rows[:,20],[2,6,18,19,24,30,35,36])]
        if not len(rows):continue
        idx=bucket['mesh']
        if idx not in extents:
            verts=values(manifest['meshes'][idx]['buffer']).reshape(-1,8)[:,:3]
            extents[idx]=np.ptp(verts,axis=0)
        dims=np.abs(rows[:,:12].reshape(-1,3,4)[:,:,:3]).transpose(0,2,1)@extents[idx]
        for row,(x,h,z) in zip(rows,dims):
            if h<1.5 or max(x,z)<.9:continue
            ident=int(row[21]);mat=int(row[20]);rgb=''.join(f'{n:02x}' for n in np.rint(row[16:19]*255).astype(int))
            tint=fits.get(ident,{}).get((mat,rgb),rgb);weight=min(12000.,h*(x+z))
            bank=totals.setdefault(ident,{});bank[tint]=bank.get(tint,0)+weight
    result={}
    for ident,bank in totals.items():
        rgb=np.array([bytes.fromhex(k) for k in bank],dtype='S3').view('uint8').reshape(-1,3)
        weights=np.array(list(bank.values()))
        if weights.sum()>=20:result[ident]=np.rint(np.average(rgb,axis=0,weights=weights)).astype(int).tolist()
    return result

def bake(campus, scene, finishes, output, audit=None):
    data=json.loads(campus.read_text())
    buildings=[(f['properties'],shape(f['geometry']).buffer(0)) for f in data['features'] if f['properties']['kind']=='building']
    ids=[p['pickId'] for p,_ in buildings]; assert len(set(ids))==len(ids)
    west=min(g.bounds[0] for _,g in buildings)-190; north=min(g.bounds[1] for _,g in buildings)-190
    width=math.ceil((max(g.bounds[2] for _,g in buildings)+190-west)/STEP)
    rows=math.ceil((max(g.bounds[3] for _,g in buildings)+190-north)/STEP)
    affine=Affine.translation(west,north)*Affine.scale(STEP,STEP)
    owners=rasterize([(g,p['pickId']) for p,g in sorted(buildings,key=lambda item:item[0]['height'])
                      if not p.get('supersededBy43')],
                     out_shape=(rows,width),transform=affine,dtype='int32')
    heights=np.zeros(max(ids)+1); colours=np.full((max(ids)+1,3),[167,163,152],dtype='uint8')
    tones=facade_colours(scene,finishes,ids)
    for ident,rgb in tones.items():colours[ident]=rgb
    if audit:audit.write_text(json.dumps(tones,separators=(',',':')))
    for p,g in buildings:
        heights[p['pickId']]=p['height']
    roof=heights[owners]
    trees=np.zeros_like(roof)
    for t in data['trees']:
        x,z=t['point'];h=t['height'];radius=t.get('crownRadius',h*.38)
        if radius<=0:continue
        ix=(x-west)/STEP;iz=(z-north)/STEP;r=radius/STEP
        xa,xb=max(0,int(ix-r)),min(width,math.ceil(ix+r))
        za,zb=max(0,int(iz-r)),min(rows,math.ceil(iz+r))
        if xa>=xb or za>=zb:continue
        zz,xx=np.ogrid[za:zb,xa:xb]
        dx=xx+.5-ix;dz=zz+.5-iz
        if t.get('crownScale'):
            sx,sz=t['crownScale'];yaw=t['crownYaw'];c,s=math.cos(yaw),math.sin(yaw)
            major=r/max(sx,sz)
            d=((dx*c-dz*s)/(major*sx))**2+((dx*s+dz*c)/(major*sz))**2
        else:
            d=(dx**2+dz**2)/r**2
        head=np.where(d<1,h*(.64+.36*np.sqrt(np.maximum(0,1-d))),0)
        np.maximum(trees[za:zb,xa:xb],head,out=trees[za:zb,xa:xb])
    result=np.zeros((max(ids)+1,(SECTORS+1)*len(HEIGHTS),4),dtype=np.uint8)
    distances=np.r_[np.arange(3.,36,2),np.arange(36.,86,3),np.arange(86.,183,6)]
    for p,geom in buildings:
        ident=p['pickId'];origin=geom.representative_point()
        for j in range(SECTORS):
            angle=2*np.pi*j/SECTORS;dx,dz=math.cos(angle),math.sin(angle)
            trace=LineString([(origin.x,origin.y),(origin.x+dx*300,origin.y+dz*300)])
            hits=trace.intersection(geom.boundary)
            points=[v for v in getattr(hits,'geoms',[hits]) if v.geom_type=='Point' and not v.is_empty]
            edge=min((v.distance(origin) for v in points),default=0)
            x=origin.x+(edge+distances)*dx;z=origin.y+(edge+distances)*dz
            ix=np.clip(((x-west)/STEP).astype(int),0,width-1);iz=np.clip(((z-north)/STEP).astype(int),0,rows-1)
            owner=owners[iz,ix];rh=np.where(owner==ident,0,roof[iz,ix]);th=trees[iz,ix]
            for k,h in enumerate(HEIGHTS):
                slope=(np.maximum(rh,th)-h)/distances;n=int(np.argmax(slope))
                if slope[n]<=0:continue
                leaf=th[n]>rh[n]
                # Alpha encodes elevation. Green-dominant RGB identifies a canopy and can follow season.
                rgb=[91,121,72] if leaf else colours[owner[n]]
                result[ident,k*(SECTORS+1)+j]=[*rgb,round(255*math.atan(slope[n])/(math.pi*.5))]
        for k in range(len(HEIGHTS)):
            result[ident,k*(SECTORS+1)+SECTORS]=result[ident,k*(SECTORS+1)]
    Image.fromarray(result,'RGBA').save(output,optimize=True)
    print(len(buildings),'buildings,',len(tones),'vertical material fits,',len(HEIGHTS)*SECTORS,'horizon samples per building')
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    for key in ('campus','scene','finishes','output'):parser.add_argument(key,type=Path)
    parser.add_argument('--audit',type=Path)
    a=parser.parse_args();bake(a.campus,a.scene,a.finishes,a.output,a.audit)
