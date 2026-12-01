"""Reconstruct the signed Yiyuan Road lattice from its eight recorded fit photons.

The previous terrain's 12 cm pavement/ground offset is included in each
recorded residual. An optional pre-refinement terrain verifies all eight.
Held-out passes and vehicle laser frames are not read by this calculation.
"""
import argparse
import json
import runpy
from pathlib import Path

import numpy as np
import shapely as sh
from scipy import sparse
from scipy.ndimage import label
from scipy.sparse.csgraph import dijkstra
from scipy.sparse.linalg import spsolve
from shapely.geometry import Polygon, shape

SPACING = 2
WEST, NORTH, EAST, SOUTH = -458, 310, 8, 852

def smooth(t):
    t = np.clip(t, 0, 1)
    return t*t*(3-2*t)


def compact(array):
    rows = []
    for r in np.rint(1000*array).astype(int):
        active = np.flatnonzero(r)
        rows.append([int(active[0]), r[active[0]:active[-1]+1].tolist()] if active.size else [0, []])
    return rows


def derive_field(features, source):
    profile = source['boundedRefinement']
    controls = profile['fit']
    if [(v['site'], v['date'], v['beam'], len(v['points'])) for v in controls] != [
        ('north', 20211007, 'gt2l', 4), ('south', 20211007, 'gt2l', 4)
    ]:
        raise ValueError('Expected the two registered October 2021 crossing groups')
    for group in controls:
        if group['parquetRows'] != [o['row'] for o in group['points']]:
            raise ValueError('The full-resolution ATL03 row identities do not match')
    north_fraction = profile['northResidualFraction']
    xs = np.arange(WEST, EAST+1, SPACING)
    zs = np.arange(NORTH, SOUTH+1, SPACING)
    x, z = np.meshgrid(xs, zs)
    grid = sh.points(x,z)
    bounds = sh.box(WEST, NORTH, EAST, SOUTH)
    region = {i:shape(f['geometry']).buffer(0) for i,f in features.items()
              if f['properties']['kind'] in ('building','sport','water') and shape(f['geometry']).intersects(bounds)}
    # Include the whole public stair and lower landing in #179's rigid support.
    region[179] = region[179].union(Polygon(source['entranceSupport']['adjacentLandingWorldXZ']))
    for i in (513,675,676,677,678,679):
        region[181] = region[181].union(shape(features[i]['geometry']).buffer(1))
    pads = sh.union_all([g.buffer(2.6) for g in region.values()])
    group, _ = label(sh.covers(pads,grid), structure=np.ones((3,3)))
    # Constrain the trunk and actual lateral tie on the surveyed crossing.
    by_id = lambda i: shape(features[i]['geometry'])
    measured_roads = sh.union_all([by_id(75), by_id(59).intersection(sh.box(-280,650,-232,680)),
                                    by_id(77).intersection(sh.box(-266,490,-237,522))])
    road_dist = sh.distance(grid, measured_roads)
    r0,r1 = [float(np.median([p['residualM'] for p in v['points']])) for v in controls]
    r0 *= north_fraction
    z0,z1 = [v['z'] for v in controls]
    change = np.interp(z, [z0,z1], [r0,r1])
    # Beyond the north crossing the existing surface returns to the lower
    # northern grounds. Retain a broad, shallow outlet along its gradient.
    north_run = (1-smooth((z0-z-88)/85))
    south_run = (1-smooth((z-z1-7)/132))
    distance = np.abs(x-np.interp(z,[z0,z1],[-250,-255]))
    transfer = change * north_run * south_run * (1-smooth((distance-30)/123))
    margin = np.minimum.reduce([x-WEST,EAST-x,z-NORTH,SOUTH-z])
    transfer *= smooth((margin-8)/25)
    # Eliminate each contiguous pad to one solver unknown. A Sobolev penalty
    # on gradient and curvature shares the correction across adjacent soil.
    cell = np.arange(x.size).reshape(x.shape)
    _, node = np.unique(np.where(group>0, x.size+group, cell), return_inverse=True)
    node=node.reshape(x.shape)
    n=int(node.max())+1
    row = np.arange(x.size)
    project = sparse.coo_matrix((np.ones(x.size),(row,node.ravel())),shape=(x.size,n)).tocsr()
    dx = sparse.diags([-np.ones(len(xs)-1),np.ones(len(xs)-1)],[0,1],shape=(len(xs)-1,len(xs)))
    dz = sparse.diags([-np.ones(len(zs)-1),np.ones(len(zs)-1)],[0,1],shape=(len(zs)-1,len(zs)))
    edges = sparse.vstack((sparse.kron(sparse.eye(len(zs)),dx),sparse.kron(dz,sparse.eye(len(xs))))).tocsr()
    grad = edges@project
    laplace = edges.T@grad
    system=project.T@project + 12*grad.T@grad + 220*laplace.T@laplace
    rhs=project.T@transfer.ravel()
    fixed=np.full(n,np.nan)
    fixed[node[margin<=8]]=0
    # Previously surveyed Shaoyuan precinct and Yannan garden are outside the
    # new corridor, including their end aprons and the associated sports ground.
    protected=((x<=-246)&(z<=432)) | ((x>=-202)&(z<=480))
    fixed[node[protected]]=0
    for k,g in region.items():
        if features[k]['properties']['kind'] in ('water','sport'):
            fixed[node[sh.covers(g.buffer(2.6),grid)]]=0
    controlled=(road_dist<=4.5)&(group==0)
    fixed[node[controlled]]=change[controlled]
    fixed_ground=(fixed==0)
    road_nodes=np.unique(node[controlled])
    free=np.isnan(fixed)
    fixed[free]=spsolve(system[free][:,free],rhs[free]-system[free][:,~free]@fixed[~free])
    # A pad is a single graph vertex, so identical offsets at the entire
    # building and outdoor landings also hold in the slope-limited envelope.
    # Use four grid axes (including diagonals); normalized octile distances
    # overestimate Euclidean distance by at most 8.2 percent.
    ua=[];ub=[];cost=[]
    street = sh.union_all([shape(f['geometry']).buffer(f['properties']['width']/2+3)
                           for f in features.values() if f['properties']['kind'] in ('road','path')
                           and shape(f['geometry']).intersects(bounds)])
    paved=sh.covers(street,grid)
    # Lower envelopes of both signs respect slope caps and monotonically
    # reduce amplitude at unconstrained terrain/landings that cannot join.
    main=sh.distance(grid,by_id(75))<6
    for dr,dc in [(0,1),(1,0),(1,-1),(1,1)]:
        lo=max(0,-dc);hi=node.shape[1]-max(0,dc)
        ia=np.s_[:node.shape[0]-dr,lo:hi]
        ib=np.s_[dr:,lo+dc:hi+dc]
        a,b=node[ia].ravel(),node[ib].ravel()
        use=a!=b
        length=SPACING*np.hypot(dr,dc)
        w=length*np.where(paved[ia]|paved[ib],.038,.055)
        # Carry the measured strip across the 4 m roadway and its shoulders.
        # Limit extra crossfall there and allow the longitudinal correction.
        w=np.where(main[ia]&main[ib],SPACING*np.hypot(.004*dc,.025*dr),w).ravel()
        ua.extend([a[use],b[use]]);ub.extend([b[use],a[use]]);cost.extend([w[use],w[use]])
    # Reduce parallel pad-to-soil edges by their minimum cost.
    a,b=np.concatenate(ua),np.concatenate(ub);cost=np.concatenate(cost)
    key=a.astype(np.int64)*n+b
    ix=np.argsort(key,kind='stable');key,cost=key[ix],cost[ix]
    j=np.r_[0,np.flatnonzero(np.diff(key))+1]
    key,cost=key[j],np.minimum.reduceat(cost,j)
    def bounded(values):
        rows=np.r_[key//n,np.full(n,n)];cols=np.r_[key%n,np.arange(n)]
        graph=sparse.coo_matrix((np.r_[cost,values],(rows,cols)),shape=(n+1,n+1)).tocsr()
        return dijkstra(graph,indices=n)[:n]
    ceiling=bounded(np.where(fixed_ground,0,100))
    def preserve_corridor(sign):
        target=np.maximum(sign*fixed,0)
        seeds=np.full(n,100.)
        seeds[road_nodes]=np.minimum(target[road_nodes],ceiling[road_nodes])
        seeds[fixed_ground]=0
        viable=bounded(seeds)
        floor_seeds=np.zeros(n)
        floor_seeds[road_nodes]=viable[road_nodes]
        lower=100-bounded(100-floor_seeds)
        return np.maximum(bounded(target),lower)
    field=(preserve_corridor(1)-preserve_corridor(-1))[node]
    return dict(origin=[WEST,NORTH], spacingMetres=SPACING,
                shape=list(field.shape), displacementRowsMM=compact(field))


def verify_baseline(path, profile):
    spec=json.loads(path.read_text())
    # The surface is read from the exact registered pre-refinement planes.
    sampler=runpy.run_path(str(Path(__file__).with_name('derive-campus-relief.py')))['local_height_sampler']
    soil=sampler(spec,(WEST,NORTH,EAST,SOUTH))
    for group in profile['fit']:
        for pt in group['points']:
            pavement=spec['datum']+soil(pt['x'],pt['z'])/100+profile['pavementOffsetMetres']
            if abs(pt['orthometricM']-pavement-pt['residualM'])>1e-7:
                raise ValueError('The supplied surface does not reproduce the fit residual')


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('campus',type=Path)
    parser.add_argument('survey',type=Path)
    parser.add_argument('--baseline',type=Path,help='Optional pre-refinement terrain to verify the observed residuals')
    parser.add_argument('--output',type=Path,help='Write a standalone regenerated lattice')
    args=parser.parse_args()
    source=json.loads(args.survey.read_text())
    profile=source['boundedRefinement']
    if args.baseline:
        verify_baseline(args.baseline,profile)
    features={f['properties']['pickId']:f for f in json.loads(args.campus.read_text())['features']}
    lattice=derive_field(features,source)
    if any(lattice[key]!=profile[key] for key in lattice):
        raise ValueError('The reconstructed lattice differs from the recorded field')
    if args.output:
        args.output.write_text(json.dumps(lattice,separators=(',',':'))+'\n')
    print(f"Verified {lattice['shape'][0]} by {lattice['shape'][1]} nodes from eight dated photons")


if __name__=='__main__':
    main()
