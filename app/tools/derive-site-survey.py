"""Fit roof chromaticity and map the rebuilt pedestrian corridor in campus metres.

Run with the effective campus GeoJSON, archived Esri export and its extent JSON.
Only derived colour factors and model geometry are written to the application.
"""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image
from pyproj import Transformer
from rasterio.features import rasterize
from rasterio.transform import Affine
from shapely.geometry import LineString, MultiPoint, Point, Polygon, shape
from shapely.ops import transform, unary_union, voronoi_diagram

ROAD_IDS = (36, 88)
IMAGE_HASH = 'c9b0424b98b4e1044930a1139f2790b59c97dfcdc6f1ab1268ad1ca4a50da8bb'

def polygons(g):
    if g.geom_type == 'Polygon':
        yield g
    else:
        for part in getattr(g, 'geoms', ()):
            yield from polygons(part)


def boya_paving(features, survey):
    """Keep the observed paving edges. Individual stone shapes are illustrative."""
    court = Polygon(survey['flagstoneOutline'])
    asphalt = Polygon(survey['junctionOutline']).difference(court)
    roads = [f for f in features if f['properties']['pickId'] in (33,452)]
    lanes = unary_union([shape(f['geometry']).buffer(f['properties']['width']/2-.13)
                         for f in roads])
    asphalt = asphalt.difference(lanes)
    west,north,east,south = court.bounds
    random = np.random.default_rng(240825562)
    seeds = [(x+random.uniform(-.24,.24),z+random.uniform(-.20,.20))
             for z in np.arange(north-.65,south+.95,.66)
             for x in np.arange(west-.75,east+1.1,.79)]
    cells = voronoi_diagram(MultiPoint(seeds)).geoms
    def ring(polygon):
        return [[round(x,3),round(z,3)] for x,z in list(polygon.exterior.coords)[:-1]]
    fitted = []
    for cell in sorted(cells,key=lambda g:(g.centroid.y,g.centroid.x)):
        for flag in polygons(cell.intersection(court).buffer(-.012,join_style=2)):
            if flag.area>.018:
                fitted.append(ring(flag))
    return {'asphalt':[ring(g) for g in polygons(asphalt) if g.area>.02],
            'bed':survey['flagstoneOutline'],'flags':fitted}


def gate_court(lake):
    # The mapped convex promontory agrees with the user-supplied third flight.
    # Follow its survey polyline. The dry rear edge and masonry sizes are visual fits.
    edge=[[x,z] for x,z in lake.exterior.coords if 12.45<=x<=33.73 and -108<z<-96.9]
    assert 10<=len(edge)<=16 and all(a[0]<=b[0]+.25 for a,b in zip(edge,edge[1:]))
    return {'id':1108,'edge':edge,'rear':[[31.6,-90.25],[16.2,-87.75]],'surface':.251}

def run(args):
    data = json.loads(args.campus.read_text())
    extent = json.loads(args.extent.read_text())['extent']
    if hashlib.sha256(args.ortho.read_bytes()).hexdigest() != IMAGE_HASH:
        raise ValueError('Unregistered roof imagery')
    im = np.asarray(Image.open(args.ortho).convert('RGB'))
    height, width = im.shape[:2]
    frame = data['frame']
    lon, lat = frame['origin']
    grid = Transformer.from_crs(4326, 3857, always_xy=True)
    def pixel(x, z):
        wx, wy = grid.transform(lon + np.asarray(x) / frame['metresPerLongitudeDegree'],
                                lat - np.asarray(z) / frame['metresPerLatitudeDegree'])
        return ((wx-extent['xmin'])*width/(extent['xmax']-extent['xmin']),
                (extent['ymax']-wy)*height/(extent['ymax']-extent['ymin']))
    records, roofs, ways = [], [], {}
    for f in data['features']:
        p = f['properties']
        if p['kind'] == 'road':
            ways[p['pickId']] = f
        if p['kind'] != 'building':
            continue
        geom = shape(f['geometry']).buffer(0)
        row = dict(id=p['pickId'], name=p['label'], source=p['id'], roof=p.get('roofTreatment'), outcome='屋面内区不足')
        records.append(row)
        # Inset protects against canopy, eaves and the imagery's stated horizontal uncertainty.
        core = geom.buffer(-6.5)
        if core.is_empty:
            continue
        poly = transform(pixel, core)
        left, top, right, bottom = poly.bounds
        if left<0 or top<0 or right>=width or bottom>=height:
            row['outcome']='超出已核影像范围'
            continue
        x, y, x1, y1 = int(left), int(top), int(right)+1, int(bottom)+1
        inside = rasterize([(poly,1)],out_shape=(y1-y,x1-x),transform=Affine.translation(x,y)).astype(bool)
        rgb = im[y:y1,x:x1][inside].astype(float)/255
        if len(rgb)<40:continue
        lum=rgb@np.array([.2126,.7152,.0722])
        good=(lum>.20)&(lum<.88)&~((rgb[:,1]>rgb[:,0]*1.10)&(rgb[:,1]>rgb[:,2]*1.12))
        if good.sum()<40 or good.mean()<.52:
            row['outcome']='阴影或树冠遮挡'
            continue
        ratios=rgb[good]/lum[good,None]
        med=np.median(ratios,axis=0)
        spread=np.max(np.quantile(ratios,.8,axis=0)-np.quantile(ratios,.2,axis=0))
        if spread>.24 or max(abs(med-1))>.33:
            row['outcome']='色度混合，保留既有材质'
            continue
        # Transfer a small chromatic correction only. Keep architectural lightness and relief.
        ratio=np.clip(1+(med-1)*.65,.87,1.13)
        coeff=[int(round(v*1024)) for v in ratio]
        row.update(outcome='屋面色度取样',pixels=int(good.sum()),factor=coeff)
        roofs.append([p['pickId'],*coeff])
    other=[shape(f['geometry']).buffer(max(.7,f['properties'].get('width',2)*.5)+.42,cap_style=2)
           for ident,f in ways.items() if ident not in ROAD_IDS]
    obstacles=unary_union(other+[shape(f['geometry']).buffer(.28) for f in data['features']
                                if f['properties']['kind'] in ('building','gate','water','sport','heritage')])
    # Both sides follow the registered carriageway. Intersecting paths, open forecourts,
    # buildings and existing separate walkways interrupt the raised surface.
    carriage=unary_union([shape(ways[i]['geometry']).buffer(ways[i]['properties']['width']*.5,cap_style=2,join_style=2) for i in ROAD_IDS])
    walks, curbs=[],[]
    for ident in ROAD_IDS:
        road=ways[ident];line=shape(road['geometry']);half=road['properties']['width']*.5
        for direction in (-1,1):
            side='left' if direction==1 else 'right'
            apron=line.buffer(direction*(half+1.65),single_sided=True,join_style=2).difference(carriage.union(obstacles)).buffer(0)
            for poly in polygons(apron):
                if poly.area>1:
                    walks.append([ident,[[[round(a,3),round(b,3)] for a,b in ring.coords] for ring in [poly.exterior,*poly.interiors]]])
            edge=line.parallel_offset(half+.065,side,join_style=2).intersection(apron.buffer(-.01))
            pieces=edge.geoms if hasattr(edge,'geoms') else [edge]
            for q in pieces:
                if q.geom_type=='LineString' and q.length>.8:
                    curbs.append([ident,[[round(a,3),round(b,3)] for a,b in q.coords]])
    # Crown groups by the north shore, the CI Ji gate and the stone boat are
    # supported at landscape scale by video and the university lake photographs.
    lake=shape(next(f['geometry'] for f in data['features'] if f['properties']['id']=='way/838526031'))
    willows=[]
    for t in sorted(data['trees'],key=lambda a:(-a['height'],a['id'])):
        x,z=t['point']
        if not ((-268<x<-178 and -206<z<-167 and Point(x,z).distance(lake.boundary)<9) or (-104<x<48 and z<-201) or (-130<x<-36 and -193<z<-136) or (48<x<138 and -144<z<-70)):continue
        if t['height']<7 or t['type'] not in ('broad','spreading','upright','willow') or Point(x,z).distance(lake.boundary)>13:continue
        if any((x-u[1])**2+(z-u[2])**2<14**2 for u in willows):continue
        willows.append([t['id'],x,z])
    # Two inferred trunks fall inside the photographed open forecourt. The paired
    # willow positions follow its two dry shoulders. A 5 x 5 pixel CHMv2 patch
    # at each new position has a 10 m 85th percentile.
    willow_roots=[[800200,11,-95,10],[800422,34.6,-96.3,10]]
    # A lakeside crown overhangs the Stone Boat. On Langrun Island an existing
    # tree represents the willow left of the southeast bridge. The fitted dry
    # island shoulder clears road 34 and sits under a 9 m CHMv2 crown pixel.
    # The bridge photograph shows the foliage but does not fix the root.
    willow_roots.extend([[800011,-17.84,-188.16,11.8],[800504,43.707,-501.152,9]])
    # The west-bank willow by the stone and the two Langrun bridge willows
    # were fitted after the original canopy pass. Preserve their source IDs
    # and the published tree order when regenerating the site fabric.
    willow_ids = sorted({v[0] for v in willows+willow_roots} | {800249})
    crossing_willows = [[800583,-48.69774694,-439.86015172,13],
                        [800574,-177.82673645,-484.82888881,16]]
    willow_roots.extend(crossing_willows)
    willow_ids.extend(row[0] for row in crossing_willows)
    assert set(row[0] for row in willow_roots).issubset({t['id'] for t in data['trees']})
    # These OSM lines identify stairs, but do not carry measured elevations or tread counts.
    # Keep the modelled building stairs, bridges, covered stairs and actual water clear.
    obstructions=unary_union([shape(f['geometry']).buffer(1.5) for f in data['features']
                              if f['properties']['kind'] in ('building','water','heritage','gate')
                              and not f['properties'].get('supersededBy43')])
    steps=[]
    for ident,way in sorted(ways.items()):
        tags=way['properties']['tags']
        if tags.get('highway')!='steps' or tags.get('covered')=='yes' or tags.get('layer','0')!='0':continue
        line=shape(way['geometry']);width=way['properties']['width']
        runs=line.difference(obstructions.buffer(width*.5));parts=getattr(runs,'geoms',[runs])
        for part in parts:
            if part.geom_type=='LineString' and part.length>2.1:
                steps.append([ident,width,[[round(x,3),round(z,3)] for x,z in part.coords]])
    result={'court':gate_court(lake),'stepRuns':steps,'roofFactors':sorted(roofs),'pavements':walks,'curbs':curbs,'willows':willow_ids,'willowRoots':willow_roots}
    survey_path=Path(__file__).resolve().parents[1]/'data/boya-road-survey.json'
    result['boyaPaving']=boya_paving(data['features'],json.loads(survey_path.read_text()))
    args.output.write_text(json.dumps(result,separators=(',',':'))+'\n')
    if args.audit:args.audit.write_text(json.dumps(records,ensure_ascii=False,indent=1))
    print(len(records),'buildings,',len(roofs),'roof cores,',len(walks),'pavement polygons,',len(curbs),'curb lines,',len(willows),'shore groups')
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    for key in ['campus','ortho','extent','output']:parser.add_argument(key,type=Path)
    parser.add_argument('--audit',type=Path)
    run(parser.parse_args())
