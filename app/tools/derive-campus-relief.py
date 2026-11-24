"""Fit a continuous model relief to the campus survey frame, open ground and garden records."""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
import rasterio
from affine import Affine
from rasterio.features import rasterize
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
from scipy.spatial import Delaunay, cKDTree
from shapely import covers, points as shapely_points
from shapely.geometry import Point, Polygon, box, shape
from shapely.ops import unary_union

TILES = {39: '561107eb43ee1ef26056d0689bcacb8050ef45699c1d4145d5377469a693b75a',
         40: 'e1f33db5ab07cb6ee5d3fbba83da030cb4156f8be5e0b2cb84744919fef7527e'}
# Heights and horizontal radii of these earthen shoulders are model fits, not survey marks.
# The cited heritage records locate the bell and pagoda hills and the slope at Linhuxuan.
GARDEN = [(1109, 3.0, 29, 23), (96, 3.7, 48, 35), (154, 1.9, 51, 27)]
DATUM = 44.5
SPORT_PRECINCT = (248,289,198,287,288)

def smooth(t):
    q = np.clip(t, 0, 1)
    return q*q*(3-2*q)

def survey_patch(original, adjusted, area):
    """Keep the original triangles outside a closed ring of shared 3D edges."""
    old = np.array(original['vertices']).reshape(-1,3)
    new = np.array(adjusted['vertices']).reshape(-1,3)
    old_faces = np.array(original['triangles']).reshape(-1,3)
    new_faces = np.array(adjusted['triangles']).reshape(-1,3)

    def edge(a,b):
        return (a,b) if a<b else (b,a)

    old_edges = {edge(tuple(old[i]),tuple(old[j])) for face in old_faces for i,j in zip(face,np.roll(face,-1))}
    # A different height at either end makes this edge unsuitable as a seam.
    # Join adjacent new triangles wherever the old surface lacks the same edge.
    parents = list(range(len(new_faces)))
    def root(i):
        while parents[i]!=i:
            parents[i]=parents[parents[i]]
            i=parents[i]
        return i

    neighbors={}
    for index,face in enumerate(new_faces):
        for i,j in zip(face,np.roll(face,-1)):
            key=edge(int(i),int(j))
            other=neighbors.get(key)
            if other is None:
                neighbors[key]=index
            elif edge(tuple(new[i]),tuple(new[j])) not in old_edges:
                parents[root(index)]=root(other)

    def within(verts,faces,region):
        centers=verts[faces,:2].mean(axis=1)
        return covers(region,shapely_points(centers[:,0],centers[:,1]))

    selected={root(i) for i in np.flatnonzero(within(new,new_faces,area))}
    patch=new_faces[[root(i) in selected for i in range(len(new_faces))]]
    outline=unary_union([Polygon(new[face,:2]) for face in patch])
    outside=old_faces[~within(old,old_faces,outline)]
    vertices=[];indices=[];lookup={}
    for coords,faces in ((old,outside),(new,patch)):
        for i in faces.flat:
            x,z,h=map(int,coords[i])
            if (x,z) not in lookup:
                lookup[x,z]=len(vertices)
                vertices.append((x,z,h))
            index=lookup[x,z]
            if vertices[index][2]!=h:
                raise ValueError('Mismatched terrain heights on the survey boundary')
            indices.append(index)
    # Require a watertight interior. A seam cannot discard a triangle or end
    # a subdivided edge at the middle of an unsubdivided one.
    uses={}
    for face in np.array(indices).reshape(-1,3):
        for i,j in zip(face,np.roll(face,-1)):
            key=edge(i,j);uses[key]=uses.get(key,0)+1
    hull=box(*old[:,:2].min(axis=0),*old[:,:2].max(axis=0)).boundary
    for (i,j),count in uses.items():
        if count!=2 and not (count==1 and all(hull.covers(Point(vertices[k][:2])) for k in (i,j))):
            raise ValueError('Open or overlapping edge in the terrain patch')
    return dict(adjusted,vertices=np.array(vertices).flatten().tolist(),triangles=indices)

def derive(campus, sources, output, receipt):
    data = json.loads(campus.read_text())
    frame = data['frame']
    west, north, spacing = -1472, -960, 4
    xs, zs = np.arange(west, 769, spacing), np.arange(north, 1025, spacing)
    X, Z = np.meshgrid(xs, zs)
    features = {f['properties']['pickId']: f for f in data['features']}
    geometries = {i: shape(f['geometry']).buffer(0) for i, f in features.items()
                  if f['geometry']['type'] in ('Polygon','MultiPolygon')}
    def mask(polys):
        return rasterize([(g,1) for g in polys if not g.is_empty],out_shape=X.shape,
                         transform=Affine.translation(west-spacing/2,north-spacing/2)*Affine.scale(spacing,spacing)).astype(bool)
    def sample(a, x, z):
        return map_coordinates(a,[(np.asarray(z)-north)/spacing,(np.asarray(x)-west)/spacing],order=1,mode='nearest')
    blocks,waters,fields=[],[],[]
    for i,g in geometries.items():
        kind=features[i]['properties']['kind']
        if kind=='water':waters.append(g)
        elif kind=='building':blocks.append(g)
        elif kind=='sport':fields.append(g)
    wet=mask(waters); building=mask(blocks); sport=mask(fields)
    wet_dist=distance_transform_edt(~wet)*spacing
    building_dist=distance_transform_edt(~building)*spacing
    # Select DSM posts only where the radar footprint has evidence of open ground.
    # Local tree crowns, buildings and water are excluded from the regional fit.
    canopy=mask([Point(t['point']).buffer(max(2,t.get('crownRadius',3))) for t in data['trees']])
    tree_dist=distance_transform_edt(~canopy)*spacing
    region=(X>=-1230)&(X<=500)&(Z>=-730)&(Z<=760)
    def regional(x,z):
        # Northern lake lowland 44.5–45.5 m, southeastern precinct 48.6–50.56 m.
        # The 46 m band follows the southern edge of the lake region.
        return 45.19+3.93*smooth((z+220)/835)+.43*smooth((x+315)/740)*smooth((z+40)/430)
    reference=regional(X,Z)
    obs=[]; withheld=0
    for lat,digest in TILES.items():
        path=sources/f'Copernicus_DSM_COG_10_N{lat}_00_E116_00_DEM.tif'
        if hashlib.sha256(path.read_bytes()).hexdigest()!=digest:raise ValueError('Unexpected Copernicus tile')
        with rasterio.open(path) as ds:
            lon0,lat0=frame['origin']; mx=frame['metresPerLongitudeDegree']; mz=frame['metresPerLatitudeDegree']
            lons=lon0+np.array([west,xs[-1]])/mx; lats=lat0-np.array([zs[-1],north])/mz
            left,bot,right,top=ds.bounds; y0=max(bot,lats[0]); y1=min(top,lats[1])
            if y1<=y0:continue
            win=ds.window(lons[0],y0,lons[1],y1).round_offsets().round_lengths()
            dem=ds.read(1,window=win); rr,cc=np.indices(dem.shape); transform=ds.window_transform(win)
            lon,latitude=transform*(cc+.5,rr+.5); x=(lon-lon0)*mx; z=(lat0-latitude)*mz
            ok=(sample(region.astype(float),x,z)>.99)&(sample(building_dist,x,z)>=18)&(sample(tree_dist,x,z)>=11)&(sample(wet_dist,x,z)>=18)
            ok&=(dem>35)&(dem<65)
            obs.extend(zip(x[ok],z[ok],dem[ok]))
    obs=np.array(obs); trend=regional(obs[:,0],obs[:,1]); delta=obs[:,2]-trend
    bias=float(np.median(delta)); clean=np.abs(delta-bias)<2.7
    orig=len(obs);obs=obs[clean];delta=(delta[clean]-bias)
    # Use coarse, bounded open-ground residuals. Roof and canopy spikes may not become terrain.
    tree=cKDTree(obs[:,:2]);d,n=tree.query(np.column_stack((X.ravel(),Z.ravel())),k=min(12,len(obs)))
    weights=np.exp(-np.square(d/180)); correction=(np.sum(weights*np.clip(delta[n],-1.1,1.1),axis=1)/(np.sum(weights,axis=1)+1.4)).reshape(X.shape)
    ground=reference+.55*gaussian_filter(correction,8)-DATUM
    for i,height,rx,rz in GARDEN:
        cx,cz=features[i]['properties']['centre']
        rad=np.sqrt(((X-cx)/rx)**2+((Z-cz)/rz)**2)
        ground+=height*(1-smooth((rad-.20)/.90))
    # The shoreline is a vertical datum. Lower the bottom of the basin while leaving
    # the established island and pavilion microrelief in the source scene.
    ground*=smooth((wet_dist-2)/22)
    # On the mainland the shallow bank rises above the existing 0.50 m water
    # sheet. Preserve the bowl below it and the independently built island rim.
    lake_edges=distance_transform_edt(~mask([geometries[252]]))*spacing
    ground+=.74*smooth(lake_edges/6)*(1-smooth((lake_edges-7)/19))
    ground[wet]=0
    island=next(f for f in data['features'] if f['properties']['id']=='precinct/531')
    island_mask=mask([shape(island['geometry']).buffer(3)])
    ground*=smooth(distance_transform_edt(~island_mask)*spacing/12)
    cx,cz=features[390]['properties']['centre']
    centre=float(sample(ground,[cx],[cz])[0]); blend=smooth((np.hypot(X-cx,Z-cz)-22)/13)
    ground=centre*(1-blend)+ground*blend
    # Fit the May Fourth sports precinct to the track and infield returns. The
    # north basketball court is held out. Lake returns belong to another season.
    controls=json.loads((Path(__file__).resolve().parents[1]/'data/campus-laser-controls.json').read_text())
    offsets=[]
    for control in controls['samples']:
        if control['role']=='fit':
            x,z=features[control['support']]['properties']['centre']
            slab=round(float(sample(ground,[x],[z])[0]),2)
            offsets.append(control['egm2008']-DATUM-slab-control['surfaceOffset'])
    athletics_lift=round(float(np.median(offsets)),2)
    athletics=mask([geometries[i] for i in SPORT_PRECINCT])
    athletics_distance=distance_transform_edt(~athletics)*spacing
    def fit_surface(ground):
        ids={island['properties']['pickId']:0};pads=[]
        for i,f in features.items():
            p=f['properties']; kind=p['kind']
            if kind not in ('building','sport','heritage','gate','pier','water'):continue
            x,z=p['centre'];g=geometries.get(i)
            if kind in ('water','pier') or p['id'] in ('heritage/lake-flat-bridge','heritage/stone-fish') or i==1102:ids[i]=0;continue
            if kind=='building' and g is not None and g.area>1:
                q=g.representative_point();x,z=q.x,q.y
            h=float(sample(ground,[x],[z])[0]);ids[i]=int(round(h*100))
            if kind in ('sport','building') and g is not None and g.area>1:
                pads.append((i,g))
        # The pitch and structural slabs stay level. Blend the surrounding ground back
        # into the regional slope over a short apron; preserve known sheltered courts.
        priority=np.full(X.shape,-1.0)
        for i,g in sorted(pads,key=lambda item:-item[1].area):
            a,b,c,d=g.bounds;xl=max(0,int((a-west-16)//spacing));xr=min(len(xs),int((c-west+16)//spacing)+2)
            zt=max(0,int((b-north-16)//spacing));zb=min(len(zs),int((d-north+16)//spacing)+2)
            if xr<=xl or zb<=zt:continue
            pad=rasterize([(g.buffer(1.2),1)],out_shape=(zb-zt,xr-xl),transform=Affine.translation(xs[xl]-2,zs[zt]-2)*Affine.scale(spacing,spacing)).astype(bool)
            if not pad.any():continue
            w=1-smooth(distance_transform_edt(~pad)*spacing/12)
            portion=ground[zt:zb,xl:xr]; pri=priority[zt:zb,xl:xr];choose=(w>pri)&(w>0)
            portion[choose]+=(ids[i]/100-portion[choose])*w[choose];pri[choose]=w[choose]
        court=json.loads((Path(__file__).resolve().parents[1]/'data/site-survey.json').read_text())['court']
        pad=mask([Polygon(court['edge']+court['rear'])])
        weight=1-smooth(distance_transform_edt(~pad)*spacing/7)
        ground=(1-weight)*ground+weight*ids[court['id']]/100
        ground[wet]=0
        # A compact triangulated irregular network defines precisely one walking and rendering
        # surface. Add first the largest local errors, sharing vertices on every triangle edge.
        cm=np.rint(ground*100).astype('int16'); nh,nw=cm.shape
        zz,xx=np.mgrid[:nh,:nw]; points=np.column_stack((xx.ravel(),zz.ravel()))
        selected={i*nw+j for i in [*range(0,nh,30),nh-1] for j in [*range(0,nw,30),nw-1]}
        for _ in range(24):
            order=np.array(sorted(selected)); pos=points[order]; tin=Delaunay(pos); simplices=tin.find_simplex(points,tol=1e-8)
            if np.any(simplices<0):raise ValueError('Incomplete terrain hull')
            tr=tin.transform[simplices]; uv=np.einsum('ijk,ik->ij',tr[:,:2],points-tr[:,2]); weights=np.column_stack((uv,1-uv.sum(axis=1)))
            estimate=np.sum(cm.ravel()[order][tin.simplices[simplices]]*weights,axis=1)
            err=np.abs(estimate-cm.ravel()); half=region.ravel(); tolerance=np.where(half,9,24)
            bad=np.flatnonzero(err>tolerance)
            if not len(bad):break
            # Limit added points per cell, not total observations, to prevent thin triangles.
            ranked=bad[np.argsort(-err[bad],kind='stable')]
            picked=set()
            for j in ranked:
                group=simplices[j]; gx,gz=points[j]//3; key=(gx,gz)
                if group in picked or key in picked:continue
                picked.update((group,key));selected.add(int(j))
        order=np.array(sorted(selected));pos=points[order];tin=Delaunay(pos)
        verts=np.column_stack((xs[pos[:,0]],zs[pos[:,1]],cm.ravel()[order])).astype(int)
        spec=dict(version=1,datum=DATUM,vertices=verts.flatten().tolist(),triangles=tin.simplices.flatten().tolist(),
                  anchors=[[int(i),v] for i,v in sorted(ids.items())])
        return spec, dict(fieldMinCM=int(cm.min()),fieldMaxCM=int(cm.max()),pads=len(pads),rasterMaxFitErrorCM=float(err.max()),anchors=ids)

    original,_=fit_surface(ground.copy())
    adjusted,metrics=fit_surface(ground+athletics_lift*(1-smooth((athletics_distance-9)/72)))
    area=unary_union([geometries[i] for i in SPORT_PRECINCT]).buffer(105)
    spec=survey_patch(original,adjusted,area)
    output.write_text(json.dumps(spec,separators=(',',':'))+'\n')
    metrics.update(acceptedOpenPosts=len(obs),openCandidates=orig,demMedianBias=bias,athleticsLift=athletics_lift,
                   vertices=len(spec['vertices'])//3,triangles=len(spec['triangles'])//3,regionalTerrainRanges=[44.5,45.5,48.6,50.56])
    if receipt:receipt.write_text(json.dumps(metrics,indent=2))
    print('Open posts',len(obs),'control vertices',metrics['vertices'],'faces',metrics['triangles'],'pads',metrics['pads'])
if __name__=='__main__':
    ap=argparse.ArgumentParser()
    for name in ('campus','sources','output'):ap.add_argument(name,type=Path)
    ap.add_argument('--receipt',type=Path)
    args=ap.parse_args();derive(args.campus,args.sources,args.output,args.receipt)
