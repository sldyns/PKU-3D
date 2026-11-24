"""Recover the cut footprint of overlapping planar campus ground layers."""
import argparse
import gzip
import hashlib
import json
from pathlib import Path
import numpy as np
import shapely

def build(scene, output):
    manifest=json.loads((scene/'manifest.json').read_text())
    buffers={}
    def raw(ref,dtype,count):
        i=ref['chunk']
        if i not in buffers:
            c=manifest['chunks'][i]; data=np.frombuffer(gzip.decompress((scene/c['file']).read_bytes()),dtype='u1')
            if c['shuffle']:
                b=np.empty_like(data);n=0
                for k in range(c['shuffle']):
                    view=b[k::c['shuffle']];view[:]=data[n:n+len(view)];n+=len(view)
                data=b
            if hashlib.sha256(data).hexdigest()!=c['sha256']:raise ValueError('Unregistered ground source')
            buffers[i]=data
        return np.frombuffer(buffers[i],dtype=dtype,offset=ref['offset'],count=count)
    rows={}
    for b in manifest['buckets']:
        if not b['key'].startswith(('ground-plate-0-top','geographic-basemap','campus-land','mapped-green-pond')):continue
        m=manifest['meshes'][b['mesh']];v=raw(m['buffer'],'<f4',m['uniqueVertexCount']*8).reshape(-1,8)
        if m['indexType']:v=v[raw(m['indices'],'<u2' if m['indexType']=='uint16' else '<u4',m['vertexCount'])]
        if np.ptp(v[:,1])>1e-5:raise ValueError('Layer is no longer planar')
        a=v[:,[0,2]].reshape(-1,3,2).astype(float)
        polygons=shapely.polygons(np.concatenate((a,a[:,:1]),axis=1))
        merged=shapely.union_all(polygons)
        # Removing collinear vertices preserves every source recess and water cut.
        outer=shapely.simplify(merged,1e-5,preserve_topology=True)
        tri=shapely.get_parts(shapely.constrained_delaunay_triangles(outer))
        delta=shapely.area(shapely.symmetric_difference(merged,shapely.union_all(tri)))
        if delta>.035:raise ValueError(f'Changed a ground opening in {b["key"]}: {delta} m2')
        xy=shapely.get_coordinates(tri).reshape(-1,4,2)[:,:3]
        points,indices=np.unique(xy.reshape(-1,2),axis=0,return_inverse=True)
        rows[b['key']]=dict(source=m['hash'],sourceVertices=m['vertexCount'],y=float(v[0,1]),points=points.flatten().tolist(),triangles=indices.flatten().tolist())
        print(b['key'],m['vertexCount'],len(tri)*3,'symmetric difference',delta)
    output.write_text(json.dumps(rows,separators=(',',':'))+'\n')
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('scene',type=Path);a.add_argument('output',type=Path);args=a.parse_args();build(args.scene,args.output)
