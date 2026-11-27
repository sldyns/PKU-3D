"""Register the Meta/WRI CHMv2 campus window to the model's local metre frame.

Usage: python build-canopy-survey.py campus-window.tif output.json
Offline data preparation requires NumPy, SciPy, rasterio, pyproj and Shapely.
"""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
import rasterio
from pyproj import Transformer
from rasterio.features import rasterize
from rasterio.transform import from_origin
from scipy.ndimage import gaussian_filter, maximum_filter, uniform_filter
from scipy.spatial import cKDTree
from shapely.geometry import Point, Polygon, box, shape

APP = Path(__file__).resolve().parents[1]
SOURCE = 'https://dataforgood-fb-data.s3.amazonaws.com/forests/v2/global/dinov3_global_chm_v2_ml3/chm/1321001032.tif'
INPUT_HASH = 'db7947e71548cc611a50b6b31e29b0d2778269fbc5450d0f3e90fac2cb2834a1'

def build(source, output):
    data = json.loads((APP / 'data/campus.json').read_text())
    manifest = json.loads((APP / 'assets/runtime-v46/scene/manifest.json').read_text())
    trees = manifest['campus']['trees']
    frame = data['frame']
    lon0, lat0 = frame['origin']
    sx, sz = frame['metresPerLongitudeDegree'], frame['metresPerLatitudeDegree']
    # Array rows follow increasing model Z (south). Rasterize on that same grid.
    step, west, north = 2, -510, -714
    rows, cols = 746, 498
    z, x = np.indices((rows, cols), dtype=np.float64)
    x = west + (x + .5) * step
    z = north + (z + .5) * step
    with rasterio.open(source) as ds:
        pixels = ds.read(1)
        digest = hashlib.sha256(pixels.tobytes()).hexdigest()
        if digest != INPUT_HASH or ds.crs.to_epsg() != 3857 or pixels.shape != (2810, 2014):
            # A relabelled or shifted window must never silently move the trees.
            raise ValueError('Unexpected canopy tile window')
        if not np.allclose(tuple(ds.transform)[:6], (1.1943285669557895, 0, 12945699.96774766, 0, -1.1943285669559032, 4866117.374090952), rtol=0, atol=1e-5):
            raise ValueError('Canopy window georeferencing changed')
        project = Transformer.from_crs(4326, ds.crs, always_xy=True)
        mx, my = project.transform(lon0 + x / sx, lat0 - z / sz)
        pixel_from_map = ~ds.transform
        u, v = pixel_from_map * (mx, my)
        chm = pixels[np.floor(v).astype(int), np.floor(u).astype(int)].astype(float)
    aff = from_origin(west, north, step, -step)
    def mask(polygons):
        return rasterize(((g, 1) for g in polygons if not g.is_empty), out_shape=chm.shape, transform=aff).astype(bool)
    features = data['features']
    boundary = next(shape(f['geometry']) for f in features if f['properties']['kind'] == 'boundary')
    # The mapped lake has a single exterior ring. Its island is a separate
    # feature, and the short bridge channel cuts through that island.
    island = next(shape(f['geometry']) for f in features if f['properties']['id'] == 'precinct/531')
    channel = box(-92, -197.9, -70, -191)
    island_land = island.difference(channel)
    obstacles = [channel.buffer(2)]
    for f in features:
        prop, geo = f['properties'], shape(f['geometry']); kind = prop['kind']
        if prop['id'] == 'way/838526031':
            geo = geo.difference(island_land)
        if kind in ('water','building','gate','heritage','pier','sport'):
            obstacles.append(geo.buffer(3 if kind == 'building' else 2))
        elif kind == 'road':
            obstacles.append(geo.buffer(max(1.5, prop.get('width', 3) / 2) + .8))
    # Grove extents were separately checked against the archived orthophoto.
    # Open lawn centres, paths, courts, buildings and open water stay clear.
    greens = [(g['id'], Polygon(g['ring']).buffer(0)) for g in data['landcover']]
    garden = mask([g for _,g in greens] + [island_land])
    lawn = next(shape(f['geometry']) for f in features if f['properties']['name'] == '静园草坪')
    allowed = mask([boundary]) & ~mask(obstacles + [lawn.buffer(-3)])
    def cell(px, pz):
        return int(np.clip((pz-north)//step,0,rows-1)), int(np.clip((px-west)//step,0,cols-1))
    support = uniform_filter((chm >= 5).astype(float), 5)
    smoothed = gaussian_filter(chm, 1.1)
    sizes = maximum_filter(chm, 3)
    points = np.array([t['point'] for t in trees]); existing = cKDTree(points)
    heights, additions = [], []
    # Preserve hand-placed specimens and their foundations. Only the originally
    # approximate grove records gain an observed upper-canopy height.
    for t in trees:
        if t.get('type') in ('conifer',) or t.get('rank') is None: continue
        px, pz = t['point']
        if not (west <= px < west+cols*step and north <= pz < north+rows*step): continue
        i,j = cell(px, pz); old=t['height']
        if support[i,j] < .57 or not allowed[i,j] or sizes[i,j] < 7: continue
        new=round(min(24, max(old, .32*old+.68*sizes[i,j]))*4)/4
        if new > old+1:heights.append([t['id'],round(new*4)])
    fitted = {i:h/4 for i,h in heights}
    # Candidates are local height maxima inside continuous observed foliage.
    # Sort unambiguously on the 2 m grid, keeping distinct crowns apart.
    peaks = (smoothed == maximum_filter(smoothed, 7)) & ((garden & (smoothed >= 8.5) & (support >= .79)) | ((smoothed >= 11.5) & (support >= .91))) & allowed
    occupied={};radius=12
    def occupied_near(px,pz,r):
        ix,iz=int(px//radius),int(pz//radius)
        return any((px-a)**2+(pz-b)**2 < max(r,q)**2 for u in range(ix-1,ix+2) for v in range(iz-1,iz+2) for a,b,q in occupied.get((u,v),()))
    maxima = sorted(zip(*np.where(peaks)), key=lambda ij: (-smoothed[ij], ij))
    # A continuous tall grove often has only one local maximum. Sample the
    # interiors of observed, well-supported stands as a second pass. Keep
    # distinct crown spacing and leave unresolved, lower cover alone.
    interior = allowed & (support >= .94) & (smoothed >= np.where(garden, 10.5, 13))
    interior[1::2, :] = False
    interior[:, 1::2] = False
    interior[peaks] = False
    shoulders = sorted(zip(*np.where(interior)), key=lambda ij: (-smoothed[ij], ij))
    for i,j in maxima + shoulders:
        px,pz=x[i,j],z[i,j]; h=round(min(24,sizes[i,j]) * 4)/4
        neighbors=existing.query_ball_point([px,pz],15)
        if any(np.linalg.norm(points[k]-[px,pz]) < max(8,(h+fitted.get(trees[k]['id'],trees[k]['height']))*.34) for k in neighbors): continue
        space=max(8.5,min(12,h*.60))
        if occupied_near(px,pz,space): continue
        # A local fully modelled tree supplies all three original meshes,
        # material, rotation and quality variants. The survey identifies a
        # crown group, not the species or exact trunk of an individual tree.
        _,near=existing.query([px,pz],k=18)
        template=next((trees[int(k)] for k in near if trees[int(k)].get('crownRadius') and trees[int(k)].get('type') in ('broad','spreading','upright')),None)
        if template is None:continue
        additions.append([template['id'],int(px),int(pz),int(h*4)])
        occupied.setdefault((int(px//radius),int(pz//radius)),[]).append((px,pz,space))
    crowns=sorted(additions,key=lambda a:(a[2],a[1]))
    # Small lower-height stands beside the Centennial Hall are visible in the
    # January 2026 orthophoto. The 2019 CHM supports foliage on these five
    # patches. Append them to preserve every previously assigned tree ID.
    hall_centres=[(40,433),(53,439),(68,432),(94,385),(94,371)]
    # The leaf-off image resolves two verges at New Sun. Street photographs
    # show several stems inside each continuous crown-height band. Do not
    # fill the open approach between the western trees at the entrance bridge.
    wusi_centres=[(114,458),(116,482),(117,506),(101,451),(102,467),(104,504)]
    for px,pz in hall_centres+wusi_centres:
        offsets=[(dx,dz) for dx in (-1.5,0,1.5) for dz in (-1.5,0,1.5)]
        mx,my=project.transform([lon0+(px+dx)/sx for dx,_ in offsets],
                                [lat0-(pz+dz)/sz for _,dz in offsets])
        u,v=pixel_from_map * (np.asarray(mx),np.asarray(my))
        h=float(np.median(pixels[np.floor(v).astype(int),np.floor(u).astype(int)]))
        if any(g.covers(Point(px,pz)) for g in obstacles):
            raise ValueError(f'Canopy at {(px,pz)} overlaps a mapped structure or route')
        if h<7 or any((px-c[1])**2+(pz-c[2])**2<64 for c in crowns) or existing.query([px,pz])[0]<8:
            raise ValueError(f'Recheck the canopy registration at {(px,pz)}')
        _,nearest=existing.query([px,pz],k=18)
        template=next(trees[int(k)] for k in nearest if trees[int(k)].get('crownRadius')
                      and trees[int(k)].get('type') in ('broad','spreading','upright'))
        crowns.append([template['id'],px,pz,round(h*4)])
    # The Luce Pavilion roof is a distinct low octagon in the canopy model.
    # Match that opening to the mapped roof; nearby roofs independently place
    # the local offset in the same quadrant. Use it only for the island.
    def island_samples(px,pz):
        mx,my=project.transform(lon0+(px-9)/sx,lat0-(pz-2)/sz)
        u,v=pixel_from_map*(np.asarray(mx),np.asarray(my))
        return pixels[np.floor(v).astype(int),np.floor(u).astype(int)]

    # Gaps between the existing rendered crowns that also carry continuous
    # observed canopy. The winter image distinguishes the paved and open areas.
    # These centres represent crowns; individual trunk positions are estimated.
    island_groups=[(-48,-126),(-60,-170),(-27,-124),(-57,-135),(-47,-144),
                   (-63,-157),(-75,-186),(-18,-141),(-89,-178),(-32,-137),
                   (-45,-177),(-21,-129),(-46,-133),(-65,-138),(-77,-134),
                   (-75,-147),(-81,-179),(-40,-122),(-55,-128),(-45,-167),
                   (-70,-155),(-53,-174),
                   # West-facing slope opposite the stone fish. The public
                   # summer tour resolves continuous foliage here. The local
                   # nine-cell CHM median sets an 8 m crown in this opening.
                   (-89,-167)]
    dz,dx=np.mgrid[-1.5:1.6:1.5,-1.5:1.6:1.5]
    for px,pz in island_groups:
        h=float(np.median(island_samples(px+dx,pz+dz)))
        if h<7 or not island_land.covers(Point(px,pz)) or any(g.covers(Point(px,pz)) for g in obstacles):
            raise ValueError(f'Recheck the island canopy at {(px,pz)}')
        _,nearest=existing.query([px,pz],k=18)
        template=next(trees[int(k)] for k in nearest if trees[int(k)].get('crownRadius')
                      and trees[int(k)].get('type') in ('broad','spreading','upright'))
        crowns.append([template['id'],px,pz,round(h*4)])

    # Yenching Academy's west-gate and courtyard photographs show branches
    # across the hall eaves. Count each native pixel centre in the northern
    # courtyard core once. Neither the CHM nor the photographs survey a stem.
    west, east, north, south = -115, -110, 226, 231
    mx, my = project.transform([lon0+west/sx, lon0+east/sx],
                               [lat0-north/sz, lat0-south/sz])
    u, v = pixel_from_map * (np.asarray(mx), np.asarray(my))
    cols = np.arange(np.ceil(min(u)-.5), np.floor(max(u)-.5)+1, dtype=int)
    rows = np.arange(np.ceil(min(v)-.5), np.floor(max(v)-.5)+1, dtype=int)
    core = pixels[np.ix_(rows, cols)]
    px, pz = -113.4, 229.2  # fitted on grass north of the two-metre paved axis
    if core.size != 25 or core.min() < 5 or any(g.covers(Point(px,pz)) for g in obstacles):
        raise ValueError('Recheck the Jingyuan Four courtyard crown and path')
    _, nearest = existing.query([px,pz], k=18)
    template = next(trees[int(k)] for k in nearest if trees[int(k)]['type'] == 'spreading'
                    and trees[int(k)].get('crownRadius'))
    crowns.append([template['id'], px, pz, round(float(np.median(core))*4)])

    # The independent 2019 CHM and 2023/2025 leaf-on images agree on one
    # small crown south of the west door of Teaching Building No. 2. Its
    # stem is fitted to the planting bed. Reuse a locally observed form.
    crowns.append([813588, 229.5, 442.75, 20, '二教西入口南翼在2019年冠高与2023、2025年影像均有树冠。根位按东侧种植点拟合，树种未测。'])

    # Litter and exposed soil are visible on the island walk. Use canopy
    # support to grade their estimated extent between the clearings and woods.
    # Four-bit weights at 2 m nodes are interpolated on the existing land mesh.
    zgrid,xgrid=np.mgrid[-206:-109:2,-104:1:2]
    band=island_samples(xgrid,zgrid).astype(float)
    density=gaussian_filter((band>=5).astype(float),1.05)
    strength=density*np.clip((gaussian_filter(band,.85)-3)/13,0,1)*.85
    floor={'origin':[int(xgrid.min()),int(zgrid.min())],'step':2,'columns':xgrid.shape[1],
           'rows':zgrid.shape[0],'weights':''.join(format(int(n),'x') for n in np.rint(strength*15).flat)}
    doc={'version':1,'source':SOURCE,'acquisition':'2019-10-01','sourcePixelsSHA256':digest,
         'heights':sorted(heights),'crowns':crowns,'islandFloor':floor}
    output.write_text(json.dumps(doc,separators=(',',':'),ensure_ascii=False)+'\n')
    print(f'{len(heights)} height fits, {len(crowns)} additional crown groups')

if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('window',type=Path);parser.add_argument('output',type=Path);args=parser.parse_args();build(args.window,args.output)
