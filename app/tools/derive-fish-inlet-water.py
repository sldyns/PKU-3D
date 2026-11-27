"""Recalculate the model waterline by the stone fish from a built PKU-3D site.

Requires NumPy and Shapely >= 2. Run with a prepared dist directory.
By default the source is checked. --write updates only its generated arcs.
See docs/development/campus-details.md, 'Stone fish inlet waterline'.
"""
import argparse
import gzip
import hashlib
import json
from pathlib import Path

import numpy as np
import shapely as sh
from shapely.geometry import Polygon

APP = Path(__file__).resolve().parents[1]
SOIL = ('ground-plate-0-top', 'geographic-basemap', 'campus-land', 'mapped-green',
        'lawn-', 'site-verge-west-fish-', 'west-fish-bank-earth', 'west-fish-bank-ledges',
        'west-fish-bank-cobbles', 'water-edge')


class Scene:
    def __init__(self, dist):
        self.directory = dist / 'assets/runtime/scene'
        self.manifest = json.loads((self.directory/'manifest.json').read_text())
        self.chunks = {}

    def view(self, ref, dtype='<f4'):
        n = ref['chunk']
        if n not in self.chunks:
            chunk = self.manifest['chunks'][n]
            raw = gzip.decompress((self.directory/chunk['file']).read_bytes())
            stride = chunk.get('shuffle', 0)
            if stride:
                source = np.frombuffer(raw, dtype='u1')
                decoded = np.empty_like(source)
                offset = 0
                for k in range(stride):
                    size = len(decoded[k::stride])
                    decoded[k::stride] = source[offset:offset+size]
                    offset += size
                raw = decoded.tobytes()
            if hashlib.sha256(raw).hexdigest() != chunk['sha256']:
                raise ValueError(f'Bad scene chunk {n}')
            self.chunks[n] = raw
        return np.frombuffer(self.chunks[n], dtype=dtype, offset=ref['offset'],
                             count=round(ref['length']*4/np.dtype(dtype).itemsize))

    def triangles(self, bucket, bounds):
        mesh = self.manifest['meshes'][bucket['mesh']]
        xyz = self.view(mesh['buffer']).reshape(-1, 8)[:, :3]
        if mesh.get('indices'):
            index = self.view(mesh['indices'], '<u2' if mesh['indexType']=='uint16' else '<u4')
            xyz = xyz[index[:mesh['vertexCount']]]
        if len(xyz)%3:
            raise ValueError(f"{bucket['key']} has {len(xyz)} ordered vertices; expected complete triangles")
        for row in self.view(bucket['data']).reshape(-1, 28):
            matrix = row[:16].reshape(4, 4).T
            tri = (xyz@matrix[:3, :3].T + matrix[:3, 3]).reshape(-1, 3, 3)
            hit = ((tri[:, :, 0].max(1) >= bounds[0]) & (tri[:, :, 0].min(1) <= bounds[2]) &
                   (tri[:, :, 2].max(1) >= bounds[1]) & (tri[:, :, 2].min(1) <= bounds[3]))
            yield from tri[hit].astype(float)


def emerged(tri, level):
    points = []
    a = tri[-1]
    for b in tri:
        if (a[1] >= level) != (b[1] >= level):
            points.append(a+(b-a)*(level-a[1])/(b[1]-a[1]))
        if b[1] >= level:
            points.append(b)
        a = b
    if len(points) >= 3:
        return Polygon(np.asarray(points)[:, [0, 2]])


def derive(scene, ring):
    start = next(i for i,q in enumerate(ring) if np.linalg.norm(q-[-146.946, -136.317]) < .001)
    a, b = ring[start:start+2]
    if np.linalg.norm(b-[-151.677, -119.629]) > .002:
        raise ValueError('Re-register the changed mapped inlet segment')
    tangent = (b-a)/np.linalg.norm(b-a)
    normal = np.array([-tangent[1], tangent[0]])
    domain = Polygon([a+s*tangent+u*normal for s,u in [(1,-2.5),(14,-2.5),(14,6),(1,6)]])
    buckets = scene.manifest['buckets']
    lake = next(b for b in buckets if b['key']=='water-252')
    triangles = np.array(list(scene.triangles(lake, domain.bounds)))
    levels = np.unique(triangles[:, :, 1])
    if len(levels) != 1:
        raise ValueError('Lake 252 no longer has one flat water surface')
    level = levels[0]
    # Exclude water already added by an earlier run; keep the published
    # renderer’s float32 mapped-water vertices along the original edge.
    mapped = Polygon(ring)
    wet = [pg for pg in sh.polygons(triangles[:, :, [0,2]]) if mapped.covers(pg.centroid)]
    water = domain.intersection(sh.union_all(wet, grid_size=.000001))
    above = []
    for bucket in buckets:
        if bucket['key'].startswith(SOIL):
            for tri in scene.triangles(bucket, domain.bounds):
                poly = emerged(tri, level)
                if poly is not None and poly.area > 1e-12:
                    above.append(poly)
    land = domain.intersection(sh.union_all(above, grid_size=.000001))
    connected = [polygon for polygon in sh.get_parts(domain.difference(land))
                 if polygon.intersection(water).area > .0001]
    pockets = sh.union_all(connected).difference(water)
    arcs = []
    for polygon in sh.get_parts(pockets):
        if polygon.area < .000001:
            continue
        if polygon.distance(domain.boundary) < .01:
            raise ValueError('New pocket reaches the fitting window. Inspect the full upstream/downstream shoreline.')
        if polygon.geom_type != 'Polygon' or polygon.interiors:
            raise ValueError('Inspect the changed shoreline topology')
        coords = np.array(polygon.simplify(.0001).exterior.coords)[:-1]
        ends = np.flatnonzero(abs((coords-a)@normal) < .00005)
        if len(ends) != 2:
            raise ValueError('The pocket no longer meets the same open lake edge')
        begin, end = sorted(ends, key=lambda i:(coords[i]-a)@tangent)
        arc = np.roll(coords, -begin, axis=0)
        if (end-begin)%len(coords) == 1:
            arc = np.concatenate([arc[:1],arc[:0:-1]])
        if np.linalg.norm(arc[-1]-coords[end]) > .0001:
            raise ValueError('Inspect the changed return to the lake')
        arcs.append(arc)
    return sorted(arcs, key=lambda arc:(arc[0]-a)@tangent), level


def encode(arcs):
    groups = []
    for arc in arcs:
        points = ['['+','.join(f'{v:.5f}'.rstrip('0').rstrip('.') for v in pt)+']' for pt in arc]
        groups.append(' [\n'+',\n'.join('  '+','.join(points[i:i+4])
                                       for i in range(0,len(points),4))+'\n ]')
    return 'const arcs=[\n'+',\n'.join(groups)+'\n];'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('dist', type=Path)
    parser.add_argument('--write', action='store_true')
    args = parser.parse_args()
    features = json.loads((APP/'data/campus.json').read_text())['features']
    lake = next(f for f in features if f['properties']['id']=='way/838526031')
    scene = Scene(args.dist)
    arcs, level = derive(scene,np.asarray(lake['geometry']['coordinates'][0]))
    path = APP/'src/west-lake-fish.js'
    source = path.read_text()
    start = source.index('const arcs=[')
    end = source.index('\n];',start)+3
    generated = encode(arcs)
    if source[start:end] != generated:
        if not args.write:
            raise SystemExit('Waterline changed. Inspect its physical extent before using --write.')
        path.write_text(source[:start]+generated+source[end:])
    print(f"{scene.manifest['sourceHash']}: {len(arcs)} connected pockets at {level:.3f} m, "
          f"{sum(Polygon(arc).area for arc in arcs):.5f} m²")


if __name__ == '__main__':
    main()
