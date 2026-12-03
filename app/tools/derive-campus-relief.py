"""Fit a continuous model relief to the campus survey frame, open ground and garden records."""
import argparse
import gzip
import hashlib
import json
from pathlib import Path

import numpy as np
import rasterio
from affine import Affine
from rasterio.features import rasterize, shapes
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
from scipy.spatial import Delaunay, cKDTree
from shapely import constrained_delaunay_triangles, covers, distance as polygon_distance, get_coordinates, get_parts, points as shapely_points
from shapely.geometry import LineString, Point, Polygon, box, shape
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
    check_edges(vertices,indices)
    return dict(adjusted,vertices=np.array(vertices).flatten().tolist(),triangles=indices)

def check_edges(vertices, indices):
    """Require one continuous sheet covering the entire rectangular survey."""
    import math

    coordinates = [tuple(row[:2]) for row in vertices]
    if (not coordinates or len(set(coordinates)) != len(coordinates)
            or any(not all(map(math.isfinite, row)) for row in vertices)):
        raise ValueError('Repeated or invalid terrain vertex')
    xs, zs = zip(*coordinates)
    xmin, xmax, zmin, zmax = min(xs), max(xs), min(zs), max(zs)
    if xmin == xmax or zmin == zmax or not len(indices) or len(indices) % 3:
        raise ValueError('Invalid rectangular terrain survey')
    edges = {}
    for start in range(0, len(indices), 3):
        a, b, c = indices[start:start+3]
        if min(a,b,c) < 0 or max(a,b,c) >= len(vertices):
            raise ValueError('Invalid terrain face index')
        (x,z), (bx,bz), (cx,cz) = coordinates[a], coordinates[b], coordinates[c]
        area = (bx-x)*(cz-z)-(cx-x)*(bz-z)
        if area == 0:
            raise ValueError('Zero-area terrain face')
        if area < 0:
            b, c = c, b
        # All face interiors now lie to the left of each directed edge.
        for u,v in ((a,b),(b,c),(c,a)):
            edge = (min(u,v), max(u,v))
            direction = 1 if u < v else -1
            previous = edges.get(edge)
            if previous is None:
                edges[edge] = direction
            elif previous == -direction:
                edges[edge] = 0
            else:
                raise ValueError('Overlapping terrain faces at a shared edge')

    # Internal edges cancel in opposite directions. The remaining oriented
    # boundary must cover each side of the rectangle exactly once. Its winding
    # number then equals the number of triangle interiors covering each point.
    sides = [[], [], [], []]
    for (u,v), direction in edges.items():
        if not direction:
            continue
        (x,z), (xx,zz) = coordinates[u], coordinates[v]
        if direction < 0:
            x,z,xx,zz = xx,zz,x,z
        if z == zz == zmin and x < xx:
            sides[0].append((x,xx))
        elif x == xx == xmax and z < zz:
            sides[1].append((z,zz))
        elif z == zz == zmax and x > xx:
            sides[2].append((xx,x))
        elif x == xx == xmin and z > zz:
            sides[3].append((zz,z))
        else:
            raise ValueError('Open or reversed boundary in the terrain patch')
    for spans, (start,end) in zip(sides, [(xmin,xmax),(zmin,zmax)]*2):
        for low,high in sorted(spans):
            if low != start:
                raise ValueError('Gap or overlap along the terrain boundary')
            start = high
        if start != end:
            raise ValueError('Incomplete terrain boundary')


def passage_grade(first, first_cm, second, second_cm):
    """Interpolate the narrow passage between two non-intersecting level pads."""
    gap=first.distance(second)
    if gap<=0:raise ValueError('Passage requires separate platform edges')
    reach=gap+11
    bounds=first.buffer(reach).intersection(second.buffer(reach)).bounds
    def fit(xz,heights):
        x,z=xz.T
        near=(x>=bounds[0])&(x<=bounds[2])&(z>=bounds[1])&(z<=bounds[3])
        if np.any(near):
            points=shapely_points(x[near],z[near])
            a=polygon_distance(first,points);b=polygon_distance(second,points)
            width=a+b
            # Distances to the two physical edges give a continuous crossfall
            # along their common frontage, even when it runs across grid columns.
            target=(first_cm*b+second_cm*a)/width
            weight=1-smooth((width-gap-3)/8)
            heights[near]+=weight*(target-heights[near])
        return heights
    return bounds,fit

def cut_survey_boundary(spec, field, west, north, spacing):
    """Split the original planes along the exact edge of the bilinear correction."""
    active=(field[:-1,:-1]!=0)|(field[1:,:-1]!=0)|(field[:-1,1:]!=0)|(field[1:,1:]!=0)
    if not np.any(active):return spec
    transform=Affine.translation(west,north)*Affine.scale(spacing,spacing)
    region=unary_union([shape(g) for g,_ in shapes(active.astype('uint8'),mask=active,transform=transform)]).simplify(0)
    seam=region.boundary
    source=np.asarray(spec['vertices']).reshape(-1,3);nodes=source.tolist()
    indices={tuple(np.round(p[:2],10)):i for i,p in enumerate(nodes)}
    boxes=[g.bounds for g in get_parts(region)]
    triangles=[];cuts={}
    def intersections(a,b):
        pair=(min(a,b),max(a,b))
        if pair not in cuts:
            start,end=source[list(pair),:2];delta=end-start
            pts=get_coordinates(seam.intersection(LineString([start,end])))
            along=(pts-start)@delta/(delta@delta)
            cuts[pair]=[p for t,p in sorted(zip(along.tolist(),pts.tolist())) if 1e-10<t<1-1e-10]
        return cuts[pair] if a<b else reversed(cuts[pair])
    for face in np.asarray(spec['triangles']).reshape(-1,3):
        base=source[face];xz=base[:,:2]
        x,z=xz.min(axis=0);X,Z=xz.max(axis=0)
        if not any(x<=c and z<=d and X>=a and Z>=b for a,b,c,d in boxes):
            triangles.extend(face.tolist());continue
        poly=Polygon(xz)
        if not poly.intersects(seam):
            triangles.extend(face.tolist());continue
        # Neighbours include the same edge vertices, even if a corner of the
        # survey only touches one triangle. This avoids T-junctions at pads.
        ring=[]
        for a,b in zip(face,np.roll(face,-1)):
            ring.append(source[a,:2].tolist());ring.extend(intersections(a,b))
        poly=Polygon(ring)
        for piece in [poly.intersection(region),poly.difference(region)]:
            for tri in get_parts(constrained_delaunay_triangles(piece)):
                for pos in get_coordinates(tri)[:3]:
                    key=tuple(np.round(pos,10))
                    if key not in indices:
                        uv=np.linalg.solve((xz[1:]-xz[0]).T,pos-xz[0])
                        # A boundary is an interpolation of the old plane.
                        # Rounding it to the nearest centimetre tilts that plane.
                        h=float(base[0,2]+uv@(base[1:,2]-base[0,2]))
                        indices[key]=len(nodes);nodes.append([*key,h])
                    triangles.append(indices[key])
    check_edges(nodes,triangles)
    return dict(spec,vertices=np.asarray(nodes).ravel().tolist(),triangles=triangles)

def displace_surface(spec, displacement, west, north, spacing, tolerance=4, passage=None, *, preserve_precision=False):
    """Fit a local centimetre displacement on the existing triangular surface."""
    original=np.array(spec['vertices']).reshape(-1,3)
    field=np.asarray(displacement,dtype=float)
    rows,cols=field.shape
    def delta(xz):
        return map_coordinates(field,[(xz[:,1]-north)/spacing,(xz[:,0]-west)/spacing],
                               order=1,mode='nearest')
    def target(xz,heights,shift):
        result=heights+shift
        return passage[1](xz,result) if passage else result
    def coordinate(v):
        return int(v) if float(v).is_integer() else float(v)
    # A second refinement shares inherited sub-centimetre vertices. Rounding
    # them before subdivision can select different splits on adjacent faces.
    def output_height(value):
        return coordinate(value) if preserve_precision else round(float(value))
    node_heights=target(original[:,:2],original[:,2],delta(original[:,:2]))
    nodes=[[coordinate(x),coordinate(z),coordinate(h) if preserve_precision or h==prior else int(h)] for (x,z,prior),h in zip(original,node_heights)]
    faces=[];edges={};max_error=0.
    def add(point,value):
        x,z=map(coordinate,point)
        nodes.append([x,z,output_height(value)])
        return len(nodes)-1
    def edge_points(a,b):
        key=tuple(sorted((int(a),int(b))))
        if key in edges:return edges[key]
        start,end=original[list(key)]
        length=np.linalg.norm(end[:2]-start[:2])
        n=2**int(np.ceil(np.log2(max(1,length/(spacing/2)))))
        pos=start+np.linspace(0,1,n+1)[:,None]*(end-start)
        heights=target(pos[:,:2],pos[:,2],delta(pos[:,:2]));heights[[0,n]]=[nodes[i][2] for i in key]
        spans=[(0,n)];split=[]
        while spans:
            lo,hi=spans.pop()
            if hi-lo<2:continue
            prediction=np.linspace(heights[lo],heights[hi],hi-lo+1)
            error=np.abs(heights[lo+1:hi]-prediction[1:-1])
            offset=int(np.argmax(error))
            if error[offset]<=tolerance/2:continue
            j=lo+1+offset
            heights[j]=output_height(heights[j])
            split.append(add(pos[j,:2],heights[j]))
            spans.extend(((lo,j),(j,hi)))
        edges[key]=split
        return split
    for face in np.array(spec['triangles']).reshape(-1,3):
        base=original[face];xz=base[:,:2]
        lo=np.floor((xz.min(axis=0)-[west,north])/spacing).astype(int)
        hi=np.ceil((xz.max(axis=0)-[west,north])/spacing).astype(int)+1
        i,j=max(0,lo[0]),max(0,lo[1])
        if hi[0]<=0 or hi[1]<=0 or i>=cols or j>=rows:
            faces.extend(map(int,face))
            continue
        tile=field[j:min(rows,hi[1]),i:min(cols,hi[0])]
        in_passage=passage and (xz[:,0].max()>=passage[0][0] and xz[:,0].min()<=passage[0][2]
                                and xz[:,1].max()>=passage[0][1] and xz[:,1].min()<=passage[0][3])
        if tile.min()==tile.max() and not in_passage:
            faces.extend(map(int,face));continue
        zz,xx=np.indices(tile.shape)
        samples=np.column_stack((west+(i+xx.ravel())*spacing,north+(j+zz.ravel())*spacing))
        uv=(samples-xz[0])@np.linalg.inv(xz[1:]-xz[0])
        inside=(uv.min(axis=1)>1e-8)&(uv.sum(axis=1)<1-1e-8)
        samples=samples[inside]
        desired=target(samples,base[0,2]+uv[inside]@(base[1:,2]-base[0,2]),tile.ravel()[inside])
        indices=list(map(int,face));boundary_edges={}
        for k,(a,b) in enumerate(zip(face,np.roll(face,-1))):
            split=edge_points(a,b);indices.extend(split)
            for node in [a,b,*split]:
                boundary_edges[node]=boundary_edges.get(node,0)|(1<<k)
        while True:
            vertices=np.array([nodes[k] for k in indices])
            if len(indices)==3:
                triangles=np.array([[0,1,2]])
                groups=np.zeros(len(samples),dtype=int)
                predicted=vertices[0,2]+uv[inside]@(vertices[1:,2]-vertices[0,2])
            else:
                tin=Delaunay(vertices[:,:2]);triangles=tin.simplices
                groups=tin.find_simplex(samples,tol=1e-8)
                if np.any(groups<0):raise ValueError('Lost a point inside a terrain face')
                tr=tin.transform[groups];xy=np.einsum('ijk,ik->ij',tr[:,:2],samples-tr[:,2])
                v=vertices[triangles[groups],2]
                predicted=v[:,2]+np.sum(xy*(v[:,:2]-v[:,2,None]),axis=1)
            error=np.abs(desired-predicted)
            bad=np.flatnonzero(error>tolerance)
            if not len(bad):
                if len(error):max_error=max(max_error,float(error.max()))
                for a,b,c in np.asarray(indices)[triangles]:
                    # In floating point, three subdivisions of the same
                    # inherited edge can appear to Qhull as a thin fourth face.
                    if boundary_edges.get(a,0)&boundary_edges.get(b,0)&boundary_edges.get(c,0):continue
                    faces.extend((int(a),int(b),int(c)))
                break
            # Insert one worst point per failing triangle, then re-evaluate its neighbors.
            ranked=bad[np.argsort(-error[bad],kind='stable')]
            _,which=np.unique(groups[ranked],return_index=True)
            for k in ranked[which]:indices.append(add(samples[k],desired[k]))
    check_edges(nodes,faces)
    return dict(spec,vertices=[v for point in nodes for v in point],triangles=faces),max_error

def fit_island_bank_diagonal(spec, survey_row_cm):
    """Use the shorter diagonal across the Luce survey's southern raster break."""
    # The correction changes crossfall at the z=-128 m raster line. Here two
    # inherited triangles fit its four controls with a 96 cm diagonal crossing
    # the break. The 15 cm alternative runs along it. Keep the four sampled
    # heights and every outside edge; a future denser fit needs no flip.
    import math

    vertices = spec['vertices']
    local = {i//3 for i in range(0,len(vertices),3)
             if -38.1 < vertices[i] < -37.4 and -128.4 < vertices[i+1] < -127.5}
    indices = spec['triangles']
    patch = [i for i in range(0,len(indices),3) if all(n in local for n in indices[i:i+3])]
    if len(patch) != 2:
        return spec
    left, right = [set(indices[i:i+3]) for i in patch]
    shared = left & right
    if len(shared) != 2:
        return spec
    a,b = sorted(shared)
    c, = left-shared
    d, = right-shared
    def xy(i):
        return vertices[i*3:i*3+2]
    def cross(u,v,w):
        x,z = xy(u)
        xx,zz = xy(v)
        xxx,zzz = xy(w)
        return (xx-x)*(zzz-z)-(zz-z)*(xxx-x)
    if (math.dist(xy(c),xy(d)) >= math.dist(xy(a),xy(b))
            or cross(c,d,a)*cross(c,d,b) >= 0 or cross(a,b,c)*cross(a,b,d) >= 0):
        return spec
    # At the survey row the old interpolant misses the bilinear correction on
    # the long edge. Keep the alternate only if both its local error and its
    # maximum face gradient decrease.
    za, zb = xy(a)[1], xy(b)[1]
    if (za+128)*(zb+128) >= 0:
        return spec
    t = (-128-za)/(zb-za)
    x = xy(a)[0]+t*(xy(b)[0]-xy(a)[0])
    target = survey_row_cm(x)
    def plane(face):
        u,v,w = face
        x0,z0 = xy(u)
        dx1,dz1 = vertices[3*v]-x0,vertices[3*v+1]-z0
        dx2,dz2 = vertices[3*w]-x0,vertices[3*w+1]-z0
        h = vertices[3*u+2]
        dh1,dh2 = vertices[3*v+2]-h,vertices[3*w+2]-h
        det = cross(u,v,w)
        gx,gz = (dh1*dz2-dh2*dz1)/det,(dx1*dh2-dx2*dh1)/det
        return math.hypot(gx,gz), h+gx*(x-x0)+gz*(-128-z0)
    old = [(a,b,c),(a,b,d)]
    new = [(c,d,a),(c,d,b)]
    # Identify the new triangle containing the sample by its side of c--d.
    xc,zc = xy(c)
    xd,zd = xy(d)
    side = (xd-xc)*(-128-zc)-(zd-zc)*(x-xc)
    sample_face = new[0] if side*cross(c,d,a) >= 0 else new[1]
    if (max(plane(f)[0] for f in new) >= max(plane(f)[0] for f in old)
            or abs(plane(sample_face)[1]-target) >= abs(plane(old[0])[1]-target)):
        return spec
    revised = list(indices)
    for i,vertex in zip(patch,(a,b)):
        tri = [c,d,vertex]
        if cross(*tri)*cross(*indices[i:i+3]) < 0:
            tri[0],tri[1] = tri[1],tri[0]
        revised[i:i+3] = tri
    return dict(spec,triangles=revised)


def fit_island_terrace(spec, features):
    """Lower the pavilion court against the north deck of the stone boat.

    The exposed flagstones in the July 2024 aerial views constrain one local
    level. The transition inland is a fit, feathered out before the shore walk
    and bridge. The original lake datum still places the independent soil mesh.
    """
    west,north,spacing=-104,-208,2
    xs,zs=np.arange(west,-1,spacing),np.arange(north,-109,spacing)
    x,z=np.meshgrid(xs,zs)
    points=shapely_points(x,z)
    island=shape(features[849]['geometry'])
    rim=features[175]['geometry']['coordinates'][1:]
    bank=np.minimum(polygon_distance(island.boundary,points),
                    polygon_distance(box(-92,-197.9,-70,-191),points))
    path=polygon_distance(LineString(rim),points)
    raised=smooth(np.minimum((bank-4.5)/5,(path-2)/4.8))
    raised*=covers(island,points)&covers(Polygon(rim),points)
    control=json.loads((Path(__file__).resolve().parents[1]/'data/island-terrace-observation.json').read_text())
    apron=control['westPaving'];boat=control['northDeck']
    rise=(apron['viewerXYZMedian'][1]-np.median([p['viewerXYZ'][1] for p in boat]))*control['metresPerUnit']
    old_rise=apron['priorSoilMetres']-np.median([p['modelDeckMetres'] for p in boat])
    correction=10*round(10*(rise-old_rise))
    field=np.rint(correction*raised*smooth((x+82)/30))
    cut=cut_survey_boundary(spec,field,west,north,spacing)
    fitted,error=displace_surface(cut,field,west,north,spacing,tolerance=3)
    bank_base=local_height_sampler(spec,(-38.1,-128.4,-37.4,-127.5))
    survey_row=field[(-128-north)//spacing]
    fitted=fit_island_bank_diagonal(fitted,lambda x:bank_base(x,-128)+np.interp(x,xs,survey_row))
    anchors=dict(fitted['anchors'])
    for owner in (144,1125,1126,1127,1128):
        if owner in anchors:
            cx,cz=features[owner]['properties']['centre']
            shift=map_coordinates(field,[[(cz-north)/spacing],[(cx-west)/spacing]],order=1)
            anchors[owner]+=int(round(shift[0]))
    fitted['anchors']=[[i,h] for i,h in sorted(anchors.items())]
    fitted['islandGrade']={'bounds':[west,north,int(xs[-1]),int(zs[-1])],'baseCM':anchors[849]}
    return fitted,error

def fit_langrun_entrance(spec, features):
    """Fit the photographed island shoulder between the two roads beyond Langrun Bridge."""
    west, north, spacing = 17, -538, 1
    x, z = np.meshgrid(np.arange(west, 86), np.arange(north, -451))
    sites = shapely_points(x, z)
    channel = shape(features[3]['geometry'])
    bridge = np.array(features[472]['geometry']['coordinates'])
    if bridge.shape != (2, 2) or features[472]['properties']['tags'].get('bridge') != 'yes':
        raise ValueError('Langrun entrance bridge registration changed')
    axis = (bridge[1] - bridge[0]) / np.linalg.norm(bridge[1] - bridge[0])
    side = np.array([-axis[1], axis[0]])
    crest = bridge[1] + 13.4 * axis - 3.8 * side
    dx, dz = x - crest[0], z - crest[1]
    forward, across = dx*axis[0] + dz*axis[1], dx*side[0] + dz*side[1]
    # The rocky face overlooks the bridge. The earthen back and its western
    # shoulder extend inland, clear of the two mapped paths and nearby houses.
    radius = np.hypot(forward / np.where(forward < 0, 11.5, 15.0),
                      across / np.where(across < 0, 18.0, 12.5))
    roads = unary_union([shape(features[i]['geometry']) for i in (34, 456, 472)])
    edge = smooth((polygon_distance(roads, sites)-3.1)/4.6)
    shoulder = 1.92 * (1-smooth((radius-.12)/.88)) * edge
    # Low approaches carry the deck onto each bank. The water surface and its
    # immediate bed stay at their independent level. No absolute survey mark
    # was available on this wooded site.
    abutment = np.minimum(*(np.hypot(x-p[0], z-p[1]) for p in bridge))
    approach = .89 * (1-smooth((abutment-2.4)/16))
    dry = smooth((polygon_distance(channel, sites)-1.5)/3.0)
    houses = unary_union([shape(f['geometry']) for f in features.values()
                          if f['properties']['kind'] == 'building' and
                          shape(f['geometry']).intersects(box(west-10, north-10, 96, -441))])
    field = np.rint(100*(shoulder+approach)*dry*smooth((polygon_distance(houses, sites)-2)/5))
    cut = cut_survey_boundary(spec, field, west, north, spacing)
    return displace_surface(cut, field, west, north, spacing, tolerance=3)


def fit_langrun_crossing_banks(spec, features):
    """Fit the dry approaches beside the two photographed stone footbridges."""
    worst = 0
    channel = shape(features[3]['geometry'])
    for feature_id, x0, z0, x1, z1 in [(710, -184, -507, -134, -464),
                                         (527, -55, -481, -13, -419)]:
        ends = np.asarray(features[feature_id]['geometry']['coordinates'])
        if ends.shape != (2, 2) or features[feature_id]['properties']['tags'].get('bridge') != 'yes':
            raise ValueError('Langrun stone crossing registration changed')
        x, z = np.meshgrid(np.arange(x0, x1 + 1), np.arange(z0, z1 + 1))
        sites = shapely_points(x, z)
        # The sloping shoulders reach the existing paths. The narrow beds and
        # the water stage retain their own level; masonry supports the wet span.
        distance = np.minimum(*(np.hypot(x - p[0], z - p[1]) for p in ends))
        dry = smooth((polygon_distance(channel, sites) - .8) / 2.1)
        buildings = [shape(f['geometry']) for f in features.values()
                     if f['properties']['kind'] == 'building'
                     and shape(f['geometry']).intersects(box(x0-4, z0-4, x1+4, z1+4))]
        protected = smooth((polygon_distance(unary_union(buildings), sites) - .8) / 3.2) if buildings else 1
        shift = np.rint(91 * (1 - smooth((distance - 2.3) / 11.5)) * dry * protected)
        cut = cut_survey_boundary(spec, shift, x0, z0, 1)
        spec, error = displace_surface(cut, shift, x0, z0, 1, tolerance=3)
        worst = max(worst, error)
    # The two stone jambs stand on a common dressed landing at the south end.
    anchors = dict(spec['anchors'])
    anchors[1120] = 144
    return dict(spec, anchors=sorted(anchors.items())), worst


def fit_snow_mound(spec, features, survey):
    """Fit the stair behind Ciji Gate and the dry crest in front of Snow's tomb."""
    steps = next(run for run in survey['stepRuns'] if run[0] == 438)
    start, end = np.array(steps[2])
    axis = (end - start) / np.linalg.norm(end - start)
    across = np.array([-axis[1], axis[0]])
    tomb = np.array(features[1105]['properties']['centre'])
    length = float(np.linalg.norm(end - start))
    crest = float((tomb - start) @ axis)
    west, north = 8, -85
    x, z = np.meshgrid(np.arange(west, 43), np.arange(north, -50))
    along = (x-start[0])*axis[0] + (z-start[1])*axis[1]
    side = (x-start[0])*across[0] + (z-start[1])*across[1]
    # The ground photograph resolves a continuous flight through the arch and
    # a level white tablet above it. Its absolute elevation is unmeasured.
    # The existing TIN gains 15 cm along the 9 m flight. The 1.95 m local
    # addition fits a total rise of about 2.1 m over fifteen modeled treads.
    climb = np.clip(along/length, 0, 1)
    rear = 1-smooth((along-crest-2.4)/10)
    shoulder = 1-smooth((np.abs(side)-2.3)/8)
    field = np.rint(195*climb*rear*shoulder)
    cut = cut_survey_boundary(spec, field, west, north, 1)
    fitted, error = displace_surface(cut, field, west, north, 1, tolerance=2)
    anchors = dict(fitted['anchors'])
    anchors[1105] += 195
    fitted['anchors'] = sorted(anchors.items())
    return fitted, error


def fit_boya_road(spec, features, survey):
    """Fit the east lakeside road to ground photons and the exposed aerial paving."""
    west, north, spacing = 91, -172, 2
    x, z = np.meshgrid(np.arange(west, 173, spacing), np.arange(north, -4, spacing))
    sites = shapely_points(x, z)
    road = shape(features[33]['geometry'])
    lake = shape(features[252]['geometry'])
    tower = shape(features[96]['geometry'])
    junction = Polygon(survey['junctionOutline'])
    flags = Polygon(survey['flagstoneOutline'])
    d_road = polygon_distance(road, sites)
    d_junction = polygon_distance(junction, sites)
    d_flags = polygon_distance(flags, sites)
    # Three off-centre ground returns on the lakeside verge constrain the
    # short approach to the junction. They do not specify a level shore.
    verge = next(row for row in survey['laser'] if row['role']=='verge-fit')
    junction_end = features[103]['geometry']['coordinates'][0]
    verge_strip = Polygon([junction_end,*verge['endpoints']])
    verge_distance = polygon_distance(verge_strip,sites)
    verge_weight = 1-smooth((verge_distance-2.3)/6.5)
    width = features[33]['properties']['width'] / 2
    # The surveyed stretch extends to the southern opening visible in the
    # flight. The undescribed ends blend gradually with the existing road.
    along = smooth((z+171)/48) * (1-smooth((z+47)/39))
    weight = np.maximum.reduce([1-smooth((d_road-width-1)/12),
                                1-smooth(d_junction/8), 1-smooth(d_flags/8), verge_weight]) * along
    weight *= smooth((polygon_distance(lake, sites)-1)/4)
    weight *= smooth((polygon_distance(tower, sites)-2)/5)
    fit = next(row for row in survey['laser'] if row['role']=='road-fit')
    road_cm = round(100*(fit['egm2008']-spec['datum']-.12))
    aerial = survey['aerial']
    levels = {r['surface']:r['viewerY'][1] for r in aerial['pavement']}
    rise = round((levels['plaza']-levels['north3'])*aerial['metresPerUnit'],1)
    # Join the forecourt flush to the asphalt and recover its higher stone
    # surface on the tower side. Water and the tower slab keep their own pads.
    margin = np.minimum(d_junction, np.maximum(0,d_road-width))
    target = road_cm + 100*rise*smooth(margin/3.8)*(1-smooth(d_flags/6))
    verge_cm = round(100*(verge['egm2008']-spec['datum']-verge['surfaceOffset']))
    target += (verge_cm-road_cm)*verge_weight*smooth(margin/5)
    cut = cut_survey_boundary(spec,weight>0,west,north,spacing)
    def fit_ground(query,heights):
        if not len(query):
            return heights
        uv = [(query[:,1]-north)/spacing,(query[:,0]-west)/spacing]
        blend = map_coordinates(weight,uv,order=1,mode='constant',cval=0)
        level = map_coordinates(target,uv,order=1,mode='nearest')
        return heights+blend*(level-heights)
    bounds = (west,north,x.max(),z.max())
    return displace_surface(cut,np.zeros_like(weight),west,north,spacing,
                            tolerance=3,passage=(bounds,fit_ground))


def local_height_sampler(spec, bounds):
    from shapely import STRtree, polygons
    west,north,east,south = bounds
    vertices = np.asarray(spec['vertices']).reshape(-1,3)
    faces = vertices[np.asarray(spec['triangles']).reshape(-1,3)]
    local = ((faces[:,:,0].max(1)>=west)&(faces[:,:,0].min(1)<=east)&
             (faces[:,:,1].max(1)>=north)&(faces[:,:,1].min(1)<=south))
    faces = faces[local]
    lookup = STRtree(polygons(faces[:,:,:2]))
    def soil(x,z):
        face = faces[lookup.query(Point(x,z),predicate='intersects')[0]]
        uv = np.linalg.solve((face[1:,:2]-face[0,:2]).T,[x-face[0,0],z-face[0,1]])
        return face[0,2]+uv@(face[1:,2]-face[0,2])
    return soil


def fit_shaoyuan_road(spec, features, observations):
    """Tie the east frontage to the ground track, keeping each foundation rigid."""
    from scipy.ndimage import label
    from scipy.sparse import coo_matrix, diags
    from scipy.sparse.linalg import spsolve

    # The street, its west verge and the entrance form one surface. Tennis
    # courts to the east have independent laser levels. The outer collar
    # returns to the inherited terrain beyond the seven/eight building pair.
    west, north, spacing = -462, 210, 2
    xx, zz = np.meshgrid(np.arange(west, -246, spacing), np.arange(north, 432, spacing))
    grid = shapely_points(xx, zz)
    extent = box(xx.min(), zz.min(), xx.max(), zz.max())
    shapes_by_id = {i:shape(f['geometry']).buffer(0) for i,f in features.items()
                    if f['geometry']['type'] in ('Polygon','MultiPolygon')
                    and f['properties']['kind'] in ('building','sport','water')
                    and shape(f['geometry']).intersects(extent)}
    buildings = [g.buffer(2) for i,g in shapes_by_id.items() if features[i]['properties']['kind']=='building']
    rigid, _ = label(covers(unary_union(buildings), grid))
    # Collapse all cells under touching foundations into a single unknown.
    node = np.arange(rigid.size).reshape(rigid.shape)
    node = np.where(rigid, rigid.size + rigid, node)
    _, node = np.unique(node, return_inverse=True)
    node = node.reshape(rigid.shape)
    size = int(node.max()+1)
    fixed = np.full(size, np.nan)
    protected = [g.buffer(1) for i,g in shapes_by_id.items() if features[i]['properties']['kind'] in ('water','sport')]
    allowed = covers(extent.buffer(-8), grid) & ~covers(unary_union(protected), grid)
    fixed[node[~allowed]] = 0

    soil = local_height_sampler(spec,extent.bounds)
    ends = sorted((p for p in observations if p['role']=='fit'),key=lambda p:p['z'])
    segment = LineString([(p['x'],p['z']) for p in ends])
    levels = [100*(p['egm2008']-spec['datum']-p['surfaceOffset']) for p in ends]
    def target(z):
        return np.interp(z,[p['z'] for p in ends],levels)
    road = shape(features[62]['geometry'])
    strip = segment.buffer(4).union(road.buffer(features[62]['properties']['width']/2))
    strip = strip.intersection(box(west,ends[0]['z']-4,xx.max(),ends[-1]['z']+4))
    for row,col in zip(*np.nonzero(covers(strip,grid)&allowed&(rigid==0))):
        x,z = xx[row,col],zz[row,col]
        fixed[node[row,col]] = target(z)-soil(x,z)
    # Preserve the existing height of the four treads relative to the approach
    # at the road. Both connected buildings move by one vertical translation.
    door_z = 324
    cross = road.intersection(LineString([(west,door_z),(xx.max(),door_z)]))
    arrival = features[125]['properties']['centre']
    room = node[round((arrival[1]-north)/spacing), round((arrival[0]-west)/spacing)]
    if not np.isnan(fixed[room]) or cross.geom_type != 'Point':
        raise ValueError('Review the registered Shaoyuan Road entrance')
    fixed[room] = target(door_z)-soil(cross.x,door_z)

    # Minimum-change interpolation between the measured strip and fixed pads.
    # The weak restoring term (35 m length scale) localises the correction.
    a = np.r_[node[:,:-1].ravel(),node[:-1,:].ravel()]
    b = np.r_[node[:,1:].ravel(),node[1:,:].ravel()]
    weights = np.ones(len(a))
    lap = coo_matrix((np.r_[weights,weights,-weights,-weights],
                      (np.r_[a,b,a,b],np.r_[a,b,b,a])),shape=(size,size)).tocsr()
    lap += diags(np.bincount(node.ravel(),minlength=size)*(spacing/35)**2)
    unknown = np.isnan(fixed)
    fixed[unknown] = spsolve(lap[unknown][:,unknown],-lap[unknown][:,~unknown]@fixed[~unknown])
    delta = np.rint(fixed[node])
    clipped = cut_survey_boundary(spec,delta,west,north,spacing)
    revised,error = displace_surface(clipped,delta,west,north,spacing,tolerance=2)
    anchors = dict(revised['anchors'])
    for i in anchors:
        feature = features.get(i)
        if not feature:continue
        x,z = feature['properties']['centre']
        if i in shapes_by_id and feature['properties']['kind']=='building':
            pt = shapes_by_id[i].representative_point()
            x,z = pt.x,pt.y
        change = map_coordinates(delta,[[(z-north)/spacing],[(x-west)/spacing]],
                                 order=1,mode='constant',cval=0)
        anchors[i] += int(round(change[0]))
    revised['anchors'] = [[i,h] for i,h in sorted(anchors.items())]
    return revised,error


def fit_courier_passage(spec, features, survey):
    """Reduce the measured passage error within the fixed dormitory and gate grades."""
    fit = next(record['points'] for visit in survey['passes'] for record in visit['observations']
               if record['role']=='fit')
    trace = sorted(((x,z) for x,z,*_ in fit),key=lambda p:p[1])
    x0,z0 = trace[0]
    x1,z1 = trace[-1]
    # Keep the original longitudinal grade for a single screened footprint
    # beyond each end. Only the 2019 segment supplies a height constraint.
    centreline = LineString([(x0,z0-7.5),*trace,(x1,z1+7.5)])
    strip = centreline.buffer(3,cap_style='flat')
    reach = 30
    region = strip.buffer(reach+4)
    campus = unary_union([shape(f['geometry']) for f in features.values() if f['properties']['kind']=='boundary'])
    fixed = [region.difference(campus.buffer(-1))]
    for f in features.values():
        if f['properties']['kind'] not in ('building','sport','water'):continue
        g = shape(f['geometry'])
        if g.intersects(region):fixed.append(g)
    stable = unary_union(fixed)
    soil = local_height_sampler(spec,region.bounds)
    residual = [100*(h-spec['datum']-survey['surfaces'][index]['offset'])-soil(x,z)
                for x,z,h,index,_ in fit]
    # Residence 24 meets the South Gate and shares footprints with 22 and 23.
    # Their registered footings cannot move independently. A conservative
    # seven centimetres of correction per horizontal metre limits the
    # unmeasured crossfall; keep the remaining photon error in the checks.
    rise_per_metre = 7
    apron = 2
    clear = polygon_distance(stable,shapely_points(np.asarray(trace)))-apron
    shift = min(np.median(residual),rise_per_metre*np.median(clear))
    spacing = 1
    west,north,east,south = region.bounds
    west,north = np.floor([west/spacing,north/spacing]).astype(int)*spacing
    xx,zz = np.meshgrid(np.arange(west,east+3,spacing),np.arange(north,south+3,spacing))
    grid = shapely_points(xx,zz)
    taper = 1-smooth(polygon_distance(strip,grid)/reach)
    clearance = np.maximum(0,polygon_distance(stable,grid)-apron)
    delta = np.rint(np.minimum(shift*taper,rise_per_metre*clearance))
    clipped = cut_survey_boundary(spec,delta,west,north,spacing)
    return displace_surface(clipped,delta,west,north,spacing,tolerance=1)


def fit_hospital_service_road(spec, features, survey):
    """Register the narrow road margin between the hospital and the north rail."""
    fit = next(record['points'] for visit in survey['passes'] for record in visit['observations']
               if record['role']=='fit')
    centre = np.median(np.array(fit)[:,:2],axis=0)
    road = shape(features[197]['geometry'])
    segment = min((LineString([a,b]) for a,b in zip(road.coords, list(road.coords)[1:])),
                  key=lambda line:line.distance(Point(centre)))
    direction = np.diff(np.asarray(segment.coords),axis=0)[0]
    direction /= np.linalg.norm(direction)
    normal = np.array([-direction[1],direction[0]])
    # One ATL03 segment spans about 20 m. Only its middle 20 m along this
    # continuous service road receives full weight, tapering to zero by 32 m.
    west,north = np.floor(centre-38).astype(int)
    xx,zz = np.meshgrid(np.arange(west,west+77),np.arange(north,north+77))
    grid = shapely_points(xx,zz)
    along = abs((xx-centre[0])*direction[0]+(zz-centre[1])*direction[1])
    across = abs((xx-centre[0])*normal[0]+(zz-centre[1])*normal[1])
    weight = (1-smooth((along-10)/22))*(1-smooth((across-3)/15))
    soil = local_height_sampler(spec,(west,north,xx.max(),zz.max()))
    residual = [100*(h-spec['datum']-survey['surfaces'][surface]['offset'])-soil(x,z)
                for x,z,h,surface,*_ in fit]
    rail = LineString(survey['fixedRail']['endpoints'])
    fixed = unary_union([shape(features[i]['geometry']).buffer(0) for i in (17,286)]+[rail])
    # Keep the actual north rail and both building aprons fixed. This cap
    # accepts a residual rather than forming a short steep ramp at the fence.
    clearance = np.maximum(0,polygon_distance(fixed,grid)-1.5)
    # Leave the hospital-side margin beyond the 4 m carriageway and its
    # adjacent 5 m shoulder on the original grade for lateral drainage.
    road_centre = np.asarray(segment.interpolate(segment.project(Point(centre))).coords[0])
    across_centre = (xx-road_centre[0])*normal[0]+(zz-road_centre[1])*normal[1]
    clearance = np.minimum(clearance,np.maximum(0,features[197]['properties']['width']/2+5-across_centre))
    measured_clearance = max(0,np.median([fixed.distance(Point(x,z)) for x,z,*_ in fit])-1.5)
    shift = min(np.median(residual),5*measured_clearance)
    # Translate the full carriageway together at each station. A nearer
    # building or fence may limit either edge without tilting the pavement.
    offset = features[197]['properties']['width']/2+1
    cx,cz = xx-across_centre*normal[0],zz-across_centre*normal[1]
    left = shapely_points(cx-offset*normal[0],cz-offset*normal[1])
    right = shapely_points(cx+offset*normal[0],cz+offset*normal[1])
    road_clearance = np.maximum(0,np.minimum(polygon_distance(fixed,left),polygon_distance(fixed,right))-1.5)
    shift = np.minimum(shift,5*road_clearance)
    delta = np.rint(np.minimum(shift*weight,5*clearance))
    # The retained rail divides this public strip from the hotel parcel.
    (ax,az),(bx,bz) = rail.coords
    inside = (bx-ax)*(zz-az)-(bz-az)*(xx-ax)
    delta[inside<=0] = 0
    clipped = cut_survey_boundary(spec,delta,west,north,1)
    return displace_surface(clipped,delta,west,north,1,tolerance=1)


def refine_hospital_road(spec, features, survey):
    """Raise the road and fence verge on the existing TIN using only the 2023 fit group."""
    from scipy.optimize import linprog
    from scipy.sparse import coo_matrix
    from shapely import intersects, polygons

    fit = next(row['points'] for visit in survey['passes'] for row in visit['observations']
               if row['role'] == 'fit')
    centre = Point(np.median(np.asarray(fit)[:, :2], axis=0))
    road = shape(features[197]['geometry'])
    segment = min((LineString([a, b]) for a, b in zip(road.coords, list(road.coords)[1:])),
                  key=centre.distance)
    tangent = np.diff(np.asarray(segment.coords), axis=0)[0] / segment.length
    normal = np.array([-tangent[1], tangent[0]])
    origin = segment.interpolate(segment.project(centre)).coords[0]
    vertices = np.asarray(spec['vertices'], dtype=float).reshape(-1, 3)
    xy = vertices[:, :2]
    along = (xy-origin) @ tangent
    across = (xy-origin) @ normal
    pads = unary_union([shape(features[i]['geometry']).buffer(0) for i in (17, 286)])
    # Use the nearer apron for both edges across the 4 m carriageway and its 1 m margins.
    axis = xy - across[:, None]*normal
    edge_clearance = np.minimum(polygon_distance(pads, shapely_points(axis-3*normal)),
                                polygon_distance(pads, shapely_points(axis+3*normal)))
    clearance = np.where(abs(across) <= 3, edge_clearance, polygon_distance(pads, shapely_points(xy)))
    soil = local_height_sampler(spec, (270, -458, 353, -382))
    lift_cm = np.median([100*(h-spec['datum']-survey['surfaces'][layer]['offset']) - soil(x, z)
                         for x, z, h, layer, *_ in fit])
    taper = (1-smooth((abs(along)-6)/30)) * (1-smooth(np.maximum(0, np.maximum(-12-across, across-3))/13))
    maximum = np.maximum(0, np.round(lift_cm*taper*smooth((clearance-2)/11), 1))
    faces = np.asarray(spec['triangles']).reshape(-1, 3)
    nearby = faces[np.any(maximum[faces] > 0, axis=1)]
    maximum[nearby[intersects(polygons(xy[nearby]), pads.buffer(2))].ravel()] = 0
    active = np.flatnonzero(maximum)
    if not len(active):
        return spec
    index = {v: i for i, v in enumerate(active)}
    faces = faces[np.any(maximum[faces] > 0, axis=1)]
    road_area = segment.buffer(features[197]['properties']['width']/2)
    paved = intersects(polygons(xy[faces]), road_area)
    # Constrain rise/run in cm per metre. Make existing steep faces no steeper.
    # On pavement, crossfall may change by at most 0.25 percentage points.
    directions = np.stack([tangent, normal])
    differences = np.array([[-1., 1, 0], [-1., 0, 1]])
    rows, columns, values, limits = [], [], [], []
    for face, on_road in zip(faces, paved):
        gradients = directions @ np.linalg.solve(xy[face[1:]]-xy[face[0]], differences)
        for axis_index, weights in enumerate(gradients):
            slope = weights @ vertices[face, 2]
            crossfall = on_road and axis_index == 1
            change = .25 if crossfall else 4.
            limit = abs(slope)+change
            if on_road:
                limit = min(2.65, limit) if crossfall else 2.55
            for sign in (-1, 1):
                for v, coefficient in zip(face, weights):
                    if v in index:
                        rows.append(len(limits))
                        columns.append(index[v])
                        values.append(sign*coefficient)
                limits.append(min(change, max(0., limit-sign*slope)))
    matrix = coo_matrix((values, (rows, columns)), shape=(len(limits), len(active)))
    solution = linprog(-np.ones(len(active)), A_ub=matrix, b_ub=limits,
                       bounds=[(0, maximum[i]) for i in active], method='highs')
    if not solution.success:
        raise ValueError('Hospital road grade constraints: ' + solution.message)
    result = spec['vertices'].copy()
    for i, rise in zip(active, solution.x):
        if rise > 0:
            result[3*i+2] = round(float(vertices[i, 2]+rise), 4)
    return dict(spec, vertices=result)


def fit_southeast_junction(spec, features, survey):
    """Adjust the public junction west of the Southeast Gate along its measured ground track."""
    fit = next(row['points'] for row in survey['observations'] if row['role']=='fit')
    junction = np.asarray(features[511]['geometry']['coordinates'][0])
    road = shape(features[37]['geometry'])
    along = np.asarray(road.interpolate(road.project(Point(junction))+1).coords[0])-junction
    along /= np.linalg.norm(along)
    west,north = np.floor(junction-37).astype(int)
    xx,zz = np.meshgrid(np.arange(west,west+75),np.arange(north,north+75))
    bounds = (west,north,xx.max(),zz.max())
    soil = local_height_sampler(spec,bounds)
    errors = [100*(h-spec['datum']-survey['surfaces'][surface]['offset'])-soil(x,z)
              for x,z,h,surface,*_ in fit]
    along_road = abs((xx-junction[0])*along[0]+(zz-junction[1])*along[1])
    across = abs((xx-junction[0])*along[1]-(zz-junction[1])*along[0])
    # The single track gives no along-street slope. Translate the junction,
    # fading into the unmeasured street and keeping the gate and aprons fixed.
    weight = (1-smooth((along_road-3)/26))*(1-smooth((across-10)/22))
    buildings = unary_union([shape(f['geometry']).buffer(0) for f in features.values()
                             if f['properties']['kind']=='building' and shape(f['geometry']).intersects(box(*bounds))])
    clearance = np.maximum(0,polygon_distance(buildings,shapely_points(xx,zz))-3)
    fit_clear = np.median([buildings.distance(Point(x,z))-3 for x,z,*_ in fit])
    shift = min(np.median(errors),3*max(0,fit_clear))
    delta = np.minimum(shift*weight,3*clearance)
    # The existing apron drains north. Retain at least one quarter of each
    # downhill metre's fall; a higher junction must not dam the fixed apron.
    base = np.array([[soil(x,z) for x in xx[0]] for z in zz[:,0]])
    for i in range(len(delta)-2,-1,-1):
        rise = .75*np.maximum(0,base[i+1]-base[i])
        delta[i] = np.minimum(delta[i],delta[i+1]+rise)
    delta = np.rint(delta)
    clipped = cut_survey_boundary(spec,delta,west,north,1)
    return displace_surface(clipped,delta,west,north,1,tolerance=1)


def fit_science_road(spec, features, survey):
    """Calibrate one transverse laser crossing of Kexue Road between two fixed halls."""
    fit = next(r['points'] for r in survey['observations'] if r['role']=='fit')
    line = shape(features[38]['geometry'])
    centre = np.median(np.asarray(fit)[:,:2],axis=0)
    station = line.project(Point(centre))
    centre = np.asarray(line.interpolate(station).coords[0])
    axis = np.asarray(line.interpolate(station+1).coords[0])-centre
    axis /= np.linalg.norm(axis)
    normal = np.array([-axis[1],axis[0]])
    west,north = np.floor(centre-26).astype(int)
    xx,zz = np.meshgrid(np.arange(west,west+54),np.arange(north,north+54))
    bounds = (west,north,xx.max(),zz.max())
    soil = local_height_sampler(spec,bounds)
    residuals = [100*(h-spec['datum']-survey['surfaces'][layer]['offset'])-soil(x,z)
                 for x,z,h,layer,*_ in fit]
    # Only one footprint crosses the street. Use the lower quartile of the
    # measured correction and retain the existing crown and longitudinal grade.
    shift = np.quantile(residuals,.25)
    along = (xx-centre[0])*axis[0]+(zz-centre[1])*axis[1]
    across = (xx-centre[0])*normal[0]+(zz-centre[1])*normal[1]
    half_width = features[38]['properties']['width']/2
    longitudinal = 1-smooth((abs(along)-1)/20)
    lateral = 1-smooth((abs(across)-half_width-1)/11)
    fixed = unary_union([shape(f['geometry']) for f in features.values()
                         if f['properties']['kind']=='building' and shape(f['geometry']).intersects(box(*bounds))])
    clearance = np.maximum(0,polygon_distance(fixed,shapely_points(xx,zz))-2)
    delta = np.rint(np.minimum(shift*longitudinal*lateral,5*clearance))
    clipped = cut_survey_boundary(spec,delta,west,north,1)
    return displace_surface(clipped,delta,west,north,1,tolerance=1)


def terrace_mesh(spec, contours, approach_lines, shoulder, lift):
    """Node the old ground edges and the terrace breaklines in one planar graph."""
    from shapely import STRtree, polygons
    from shapely.ops import polygonize

    old = np.asarray(spec['vertices'],dtype=float).reshape(-1,3)
    faces = np.asarray(spec['triangles']).reshape(-1,3)
    base = old[faces]
    west,north,east,south = contours[0].bounds
    local = ((base[:,:,0].max(1)>=west)&(base[:,:,0].min(1)<=east)&
             (base[:,:,1].max(1)>=north)&(base[:,:,1].min(1)<=south))
    parents = base[local]
    tree = STRtree(polygons(parents[:,:,:2]))
    lines = [r.boundary.difference(shoulder) for r in contours] + approach_lines
    edges = {tuple(sorted((a,b))) for face in faces[local] for a,b in zip(face,np.roll(face,-1))}
    lines.extend(LineString(old[[a,b],:2]) for a,b in sorted(edges))

    nodes = old.tolist()
    lookup = {tuple(np.round(row[:2],10)):i for i,row in enumerate(old)}
    replacements = {i:[] for i in np.flatnonzero(local)}
    original_indices = np.flatnonzero(local)
    for cell in polygonize(unary_union(lines)):
        choices = tree.query(cell.representative_point(),predicate='intersects')
        if not len(choices):
            continue
        parent = parents[choices[0]]
        original_index = original_indices[choices[0]]
        for tri in get_parts(constrained_delaunay_triangles(cell)):
            face = []
            for pos in get_coordinates(tri)[:3]:
                key = tuple(np.round(pos,10))
                if key not in lookup:
                    uv = np.linalg.solve((parent[1:,:2]-parent[0,:2]).T,pos-parent[0,:2])
                    base_cm = parent[0,2]+uv@(parent[1:,2]-parent[0,2])
                    lookup[key] = len(nodes)
                    nodes.append([*key,base_cm])
                face.append(lookup[key])
            if len(set(face))==3:
                replacements[original_index].extend(face)
    revised_faces = []
    for i,face in enumerate(faces):
        part = replacements.get(i)
        if part is None or len(part)==3 and set(part)==set(face):
            revised_faces.extend(face.tolist())
        else:
            revised_faces.extend(part)
    check_edges(nodes,revised_faces)
    for row in nodes:
        if west<=row[0]<=east and north<=row[1]<=south:
            row[2] += lift(*row[:2])
    return dict(spec,vertices=[int(v) if float(v).is_integer() else float(v)
                               for row in nodes for v in row],triangles=revised_faces)


def fit_yannan_garden(spec, features):
    """Reconstruct the residential terrace behind the existing masonry enclosure.

    Visitors' accounts and street panoramas locate the three inclined approaches.
    There is no surveyed terrace datum. The lift and approach lengths below are
    fitted to the exposed stone face, existing roads and historic house aprons.
    Records: PKU property office, Yannan Garden historical buildings (6b647acc);
    Wen Hui Bao, 24 February 2024; Bilibili BV1UNdzYMEwF at 06:36 and 08:40.
    """
    from shapely.ops import substring
    import re

    source = Path(__file__).resolve().parents[1]/'src/yannan-perimeter319.js'
    segments = json.loads(re.search(r'^const INPUT=(.*);$', source.read_text(), re.M)[1])['segments']
    east, north, west = [s['localXZ'] for s in segments]
    # The large northwest opening includes the lower turn off Erti South Road
    # and the upper branch past house 50. The northeast road also turns inwards.
    outline = Polygon(east + [[-46.4,306.8],[-51.5,307.0],[-57.8,309.1]] + north[::-1] +
                      [[-177,310.3],[-188,309.8],[-196.6,312.4]] + west)
    north_lane = features[234]['geometry']['coordinates']
    south_lane = features[465]['geometry']['coordinates']
    # Feet first. Stations are measured along each actual paved centreline.
    entrances = [(north_lane, 4.8, 59, 3.2, 7),
                 (north_lane[::-1], 6.8, 25, 3.2, 6),
                 (south_lane[::-1], 29.1, 45.6, 2.9, 4.3)]
    ramps = []
    approach_lines = []
    cores = []
    for coords, toe, crown, half_width, shoulder in entrances:
        a,b = np.asarray(coords[:2])
        extension = a + (a-b)*12/np.linalg.norm(a-b)
        axis = LineString([extension,*coords])
        toe += 12
        crown += 12
        ramps.append((axis,toe,crown,half_width,shoulder))
        run = substring(axis, toe-1.8, crown+2.5)
        core = run.buffer(1.04,cap_style='flat',join_style='mitre')
        cores.append((core.buffer(1e-7),axis,toe,crown))
        approach_lines.append(core.boundary)
        for station in np.arange(toe,crown+.001,3):
            middle = np.asarray(axis.interpolate(station).coords[0])
            delta = np.asarray(axis.interpolate(station+.01).coords[0])-middle
            perpendicular = np.array([-delta[1],delta[0]])/np.linalg.norm(delta)*1.05
            approach_lines.append(LineString([middle-perpendicular,middle+perpendicular]).intersection(core))
    high_apron = shape(features[266]['geometry'])
    # The university trade union building occupies the lower approach. Its east doors open onto
    # the lane from the street; the two bollards and the stone-edged incline
    # lie beyond its north face. Hold the whole forecourt at the street grade.
    office = shape(features[1339]['geometry'])
    west_x, north_z, east_x, south_z = office.bounds
    office_court = Polygon([(west_x-2.7,north_z-1.8),(east_x+3.9,north_z-1.8),
                            (east_x+5.3,south_z+6.5),(west_x-3,south_z+6.5)])


    # Contours remain behind both faces and cap of the 40 cm stone wall.
    # At the entrances the contours turn in and cross the whole paved width.
    # Feather the flanks into the planted verge, leaving the public lanes open.
    # South of the northwest turn the enclosure resumes at the end of the
    # mapped west wall. The open garden ground in front of house 50 falls
    # across a planted verge, with room for a wider bank before the foundation.
    west_rim = [(-188,309.8),(-196.6,312.4),west[0]]
    verge_sections = [(309.82,0),(310.5,3.2),(311.5,6.5),(312.4,7.3),(315,6.0),
                      (324,5.4),(326,5.0),(328.4,4.0),(330.6,3.1),(332.0,1.97),
                      (333.4,1.03),(334.14,0)]
    rim_z = [q[1] for q in west_rim]
    rim_x = [q[0] for q in west_rim]
    stations = (0, .16, .38, .62, .84, 1)
    contours = []
    for t in stations:
        ring = outline.buffer(-(.37+.45*t),join_style='mitre')
        border = [(np.interp(z,rim_z,rim_x)+(.35+width*t)*min(1,width),z)
                  for z,width in verge_sections]
        ring = ring.difference(Polygon([(-205,border[0][1]),*border,(-205,border[-1][1])]))
        for axis, toe, crown, half_width, shoulder in ramps:
            width = half_width+shoulder*t
            lower = substring(axis, 12, toe+(crown-toe)*t)
            # Round the outside end at the actual street junction. A remote
            # flat end here would cut an artificial return through the garden.
            mouth = lower.buffer(width,cap_style='flat',join_style='bevel')
            mouth = mouth.union(Point(lower.coords[0]).buffer(width,quad_segs=5))
            ring = ring.difference(mouth)
        ring = ring.difference(office_court.buffer(5*t,join_style='mitre'))
        # House 62 is on the raised east side of the same narrow alley.
        ring = ring.union(high_apron.buffer(.47+2.4*(1-t),join_style='mitre'))
        contours.append(ring)
    walls = unary_union([LineString(line) for line in (east,north,west)])
    outer_road = shape(features[122]['geometry']).buffer(features[122]['properties']['width']/2+.02)
    approach_lines.append(outer_road.boundary.intersection(box(-198.1,296,-43,315)))
    outer_road = outer_road.buffer(1e-7)
    # At both forks the roadways diverge in front of the north retaining wall.
    # Across each opening carry the soil continuously from the outer street
    # to the upper pavement, tightening the return only beside the actual wall.
    fork_controls = [
        (ramps[0], north[0], -1, (-192,-191.5,-190.8,-189.5,-187.5,-186,-185.01,-184.6,
                                  -183.9,-182.3,-180,-177,-174,-171,-169.4,-168,-167.2,
                                  -166.65,-166.045,-165.3,-164,-162)),
        (ramps[1], north[-1], 1, (-67,-65,-63.7,-62.934,-62.55,-62.13,-61.5,-60.5,-59,
                                  -57.4,-55.8,-54.3,-53,-52.1,-51.5))]
    forks = []
    cut_areas = []
    for (axis,ramp_toe,crown,_,_), (wall_x,wall_z),direction,columns in fork_controls:
        ramp_edge = substring(axis,12,crown+4).buffer(1.04,cap_style='flat',join_style='mitre')
        sections = []
        for x in columns:
            section = LineString([(x,301),(x,317)])
            # Enter the graded pavement on the high side. Sampling the old earth
            # just short of this edge leaves a thin abrupt strip at the fork toe.
            low_z = outer_road.intersection(section).bounds[3]+.055
            high_z = ramp_edge.intersection(section).bounds[1]+.11
            if high_z>low_z:
                # Only the length of masonry at the western end retains a steep
                # bank. Its return opens out over the first 3.5 m of the fork.
                end = wall_x+direction*.2
                open_fraction = smooth(direction*(x-end)/3.5)
                toe_z = low_z + (1-open_fraction)*(min(wall_z+.37,high_z-.35)-low_z)
                sections.append((x,low_z,high_z,max(low_z,toe_z)))
        low_edge = [(x,lo) for x,lo,hi,toe in sections]
        high_edge = [(x,hi) for x,lo,hi,toe in sections]
        shoulder = Polygon(low_edge+high_edge[::-1])
        approach_lines = [line.difference(shoulder) for line in approach_lines]
        approach_lines.append(shoulder.boundary)
        for x,lo,hi,toe in sections[1:-1]:
            approach_lines.append(LineString([(x,lo),(x,hi)]))
        for t in (0,.5,1):
            approach_lines.append(LineString([(x,toe+t*(hi-.13-toe)) for x,lo,hi,toe in sections]))
        cut_areas.append(shoulder)
        xs,_,high,toes = zip(*sections)
        forks.append((shoulder.buffer(1e-8),axis,ramp_toe,crown,xs,toes,high))
    shoulder = unary_union(cut_areas)
    gain_cm = 90
    levels = [gain_cm*(.40*t+.60*smooth(t)) for t in stations]

    # Cut only where a contour crosses an existing triangle. Each physical
    # edge remains an exact breakline shared by soil, pavement and the walker.
    def bank_lift(p):
        if not contours[0].covers(p):
            return 0
        for i in range(1,len(contours)):
            if not contours[i].covers(p):
                d0 = p.distance(contours[i-1].boundary)
                d1 = p.distance(contours[i].boundary)
                return levels[i-1]+(levels[i]-levels[i-1])*d0/max(1e-12,d0+d1)
        return gain_cm

    def original_lift(p):
        base = bank_lift(p)
        if outer_road.covers(p):
            return 0
        for core,axis,toe,crown in cores:
            gap = p.distance(core)
            if gap>=1.25:
                continue
            if gap>1e-6 and base<1e-7:
                return 0
            progress = np.clip((axis.project(p)-toe)/(crown-toe),0,1)
            paved_cm = gain_cm*(.40*progress+.60*smooth(progress))
            # Keep the full paved section fair at its bend and ease the
            # adjacent verge into it up to the masonry face.
            clearance = min(p.distance(walls)-.370001, p.distance(outer_road))
            weight = (1-smooth(gap/1.25))*smooth(clearance/.28)
            return base+weight*(paved_cm-base)
        return base
    def lift(x,z):
        p = Point(x,z)
        for region,axis,ramp_toe,crown,xs,toes,high in forks:
            if not region.covers(p):
                continue
            toe,hi = np.interp(x,xs,toes),np.interp(x,xs,high)
            progress = np.clip((axis.project(p)-ramp_toe)/(crown-ramp_toe),0,1)
            paved_cm = gain_cm*(.40*progress+.60*smooth(progress))
            grade = paved_cm*np.clip((z-toe)/max(.02,hi-.13-toe),0,1)
            blend = smooth(min(x-xs[0],xs[-1]-x)/1.5)
            return grade if blend>=1 else original_lift(p)*(1-blend)+grade*blend
        return original_lift(p)

    revised = terrace_mesh(spec, contours, approach_lines, shoulder, lift)
    anchors = []
    for owner,height_cm in spec['anchors']:
        feature = features.get(owner)
        offset = 0
        if feature:
            point = shape(feature['geometry']).representative_point()
            offset = round(lift(point.x,point.y))
        anchors.append([owner,height_cm+offset])
    return dict(revised, anchors=anchors)


def fit_yiyuan_road(spec, features, profile, *, preserve_precision=False):
    """Apply a local road displacement in centimetres on the registered terrain."""
    west, north = profile['origin']
    spacing = profile['spacingMetres']
    rows, cols = profile['shape']
    field = np.zeros((rows, cols))
    for z, (first, values) in enumerate(profile['displacementRowsMM']):
        field[z, first:first+len(values)] = np.asarray(values, dtype=float) / 10
    east, south = west+(cols-1)*spacing, north+(rows-1)*spacing

    # Preserve the original planes beyond the closed rectangle, including the
    # small calibrated profiles and camera collision underneath other sites.
    region = np.ones_like(field)
    region[[0,-1],:] = 0
    region[:,[0,-1]] = 0
    cut = cut_survey_boundary(spec, region, west, north, spacing)
    revised, error = displace_surface(cut, field, west, north, spacing, tolerance=1.65,
                                      preserve_precision=preserve_precision)

    # After selecting the shared triangle topology, recover the original
    # barycentric plane at new points. Keep the measured displacement at
    # finer than one centimetre so short split edges cannot acquire a kink.
    prior = np.asarray(spec['vertices']).reshape(-1,3)
    points = np.asarray(revised['vertices'], dtype=float).reshape(-1,3)
    shift = map_coordinates(field, [(points[:,1]-north)/spacing, (points[:,0]-west)/spacing],
                            order=1, mode='constant', cval=0)
    parent_height = local_height_sampler(spec, (west,north,east,south))
    for i in range(len(points)):
        if i < len(prior) and shift[i] == 0:
            continue
        cm = prior[i,2] if i < len(prior) else parent_height(points[i,0],points[i,1])
        points[i,2] = cm + shift[i]
    revised['vertices'] = [int(v) if v.is_integer() else float(v) for v in points.ravel()]

    # The terrain was solved with one height offset for each building and
    # its apron. The same rigid translation preserves the existing porches.
    anchors = dict(revised['anchors'])
    area = box(west, north, east+spacing, south+spacing)
    for owner in anchors:
        f = features.get(owner)
        if not f:
            continue
        x,z = f['properties']['centre']
        geometry = shape(f['geometry'])
        if f['properties']['kind']=='building' and geometry.intersects(area):
            x,z = geometry.representative_point().coords[0]
        offset = map_coordinates(field, [[(z-north)/spacing],[(x-west)/spacing]],
                                 order=1, mode='constant', cval=0)
        anchors[owner] += round(float(offset[0]))
    revised['anchors'] = [[owner,h] for owner,h in sorted(anchors.items())]
    return revised, error


def fit_wusi_ground(spec, features, survey):
    """Fit the open ground track on Wusi Road west of Wenshi and Geosciences halls."""

    # The registered radii produce a bounded transition toward adjacent
    # unmeasured ground. Keep building aprons, including the library, intact.
    west, north, spacing = 46, 52, 2
    xx, zz = np.meshgrid(np.arange(west,148,spacing), np.arange(north,252,spacing))
    grid = shapely_points(xx,zz)
    road = shape(features[31]['geometry'])
    distance_to_road = polygon_distance(road,grid)
    section = box(west,north,xx.max(),zz.max())
    pads = unary_union([shape(f['geometry']).buffer(0) for f in features.values()
                        if f['properties']['kind']=='building' and shape(f['geometry']).intersects(section)])
    # Retain the constructed local crossfall. Only the median error of the
    # fourteen high-confidence ground returns supplies an elevation target.
    soil = local_height_sampler(spec,section.bounds)
    fit = next(row for row in survey['observations'] if row['role']=='fit')['points']
    residual = []
    for x,z,h,surface,*_ in fit:
        residual.append(100*(h-spec['datum']-survey['surfaces'][surface]['offset'])-soil(x,z))
    # One segment measures a vertical translation, not a new longitudinal
    # grade. Extend it one 20 m segment beyond each observed end, then taper.
    z = np.array([v[1] for v in fit])
    beyond = np.maximum.reduce([z.min()-zz,zz-z.max(),np.zeros_like(zz)])
    across = 1-smooth((distance_to_road-features[31]['properties']['width']/2-3)/30)
    along = 1-smooth((beyond-20)/48)
    pad_clearance = np.maximum(polygon_distance(pads,grid)-3,0)
    road_clearance = np.maximum(distance_to_road-features[31]['properties']['width']/2-2,0)
    # Crossfall spans the actual gap between fixed foundations and the road.
    # An adjoining building cannot distort the road profile at its centreline.
    blend = pad_clearance/np.maximum(.001,pad_clearance+road_clearance)
    weight = np.minimum(across,blend)*along
    delta = np.rint(np.median(residual)*weight)
    clipped = cut_survey_boundary(spec,delta,west,north,spacing)
    return displace_surface(clipped,delta,west,north,spacing,tolerance=2)


def dry_ground_shift(spec, observations, X, Z, structures, lawn):
    """Calibrate the visible dry surfaces along two classified photon tracks."""
    vertices=np.asarray(spec['vertices']).reshape(-1,3)
    faces=vertices[np.asarray(spec['triangles']).reshape(-1,3)]
    west=faces[:,:,:2].min(axis=1);east=faces[:,:,:2].max(axis=1)
    def surface_cm(point):
        for face in faces[np.all((west<=point)&(east>=point),axis=1)]:
            uv=np.linalg.solve((face[1:,:2]-face[0,:2]).T,point-face[0,:2])
            if min(uv)>=-1e-8 and sum(uv)<=1+1e-8:
                return face[0,2]+uv@(face[1:,2]-face[0,2])
        raise ValueError('Dry ground control lies outside the campus terrain')
    field=np.zeros(X.shape)
    for area,reach,pad_blend in [('hall',46,13),('lawn',72,22)]:
        fit=sorted((r for r in observations if r['area']==area and r['role']=='fit'),key=lambda r:r['z'])
        centres=np.array([[r['x'],r['z']] for r in fit])
        ends=np.concatenate([r['endpoints'] for r in fit])
        start,end=ends[np.argmin(ends[:,1])],ends[np.argmax(ends[:,1])]
        axis=end-start
        length=np.linalg.norm(axis)
        unit=axis/length
        shifts=[(r['egm2008']-DATUM-r['surfaceOffset'])*100-surface_cm(point) for r,point in zip(fit,centres)]
        region=box(min(start[0],end[0])-reach,min(start[1],end[1])-reach,
                   max(start[0],end[0])+reach,max(start[1],end[1])+reach)
        x0,z0,x1,z1=region.bounds
        near=(X>=x0)&(X<=x1)&(Z>=z0)&(Z<=z1)
        x,z=X[near],Z[near];points=shapely_points(x,z)
        along=(x-start[0])*unit[0]+(z-start[1])*unit[1]
        nearest=np.clip(along,0,length)
        distance=np.hypot(x-start[0]-nearest*unit[0],z-start[1]-nearest*unit[1])
        # The track constrains one strip. Its influence tapers outside the
        # observed corridor and across the mapped lawn edge toward the road.
        weight=1-smooth((distance-10)/(reach-10))
        if area=='lawn':weight*=1-smooth(polygon_distance(lawn,points)/32)
        pads=unary_union([g for g in structures if g.intersects(region)])
        weight*=smooth((polygon_distance(pads,points)-3)/pad_blend)
        field[near]+=weight*np.interp(along,(centres-start)@unit,shifts)
    return np.rint(field)

def derive(campus, sources, output, receipt):
    read_input = gzip.open if campus.suffix == '.gz' else open
    with read_input(campus, 'rt', encoding='utf-8') as stream:
        data = json.load(stream)
    if not data.get('trees'):
        raise ValueError('Terrain fitting requires the survey canopy. Use app/tools/sources/campus-relief-survey.json.gz.')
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
    island_geometry=shape(island['geometry'])
    island_mask=mask([island_geometry.buffer(3)])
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
    # Give each beam equal weight within the newest screened open-water pass.
    water=[s for s in controls['samples'] if s['role']=='seasonal-water' and s['place']==252]
    lake_date=max(s['granule'][6:14] for s in water)
    latest=[s for s in water if s['granule'][6:14]==lake_date]
    beam_levels=[float(np.median([s['egm2008'] for s in latest if s['beam']==beam]))
                 for beam in sorted({s['beam'] for s in latest})]
    authored_levels={s['surfaceOffset'] for s in latest}
    if len(authored_levels)!=1:raise ValueError('Inconsistent source water surface')
    lake_shift=round(float(np.median(beam_levels))-DATUM-authored_levels.pop(),2)
    # The island and its bridge channel share the basin. Keep the immediate
    # shoreline freeboard and recover the regional ground over a fitted apron.
    basin=geometries[252].union(island_geometry)
    lake_distance=distance_transform_edt(~mask([basin]))*spacing
    lake_weight=1-smooth((lake_distance-8)/56)
    lake_wet=mask([geometries[252]])
    def pad_ground(ground,water_shift=0,surveyed_pads=None):
        ids={island['properties']['pickId']:int(round(100*water_shift))};pads=[]
        for i,f in features.items():
            p=f['properties']; kind=p['kind']
            if kind not in ('building','sport','heritage','gate','pier','water'):continue
            x,z=p['centre'];g=geometries.get(i)
            if kind in ('water','pier') or p['id'] in ('heritage/lake-flat-bridge','heritage/stone-fish') or i==1102:
                ids[i]=int(round(100*water_shift)) if basin.distance(Point(x,z))<=8 else 0
                continue
            if kind=='building' and g is not None and g.area>1:
                q=g.representative_point();x,z=q.x,q.y
            if surveyed_pads and i in surveyed_pads:
                ids[i],g=surveyed_pads[i]
            else:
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
            if surveyed_pads and i in surveyed_pads:
                # At an oblique field edge the pixel staircase introduces a
                # false dip each time a parallel path crosses a grid column.
                region_points=shapely_points(X[zt:zb,xl:xr],Z[zt:zb,xl:xr])
                w=1-smooth(polygon_distance(g.buffer(1.2),region_points)/12)
            else:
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
        ground[lake_wet]=water_shift
        return np.rint(ground*100).astype('int16'),ids,len(pads)

    def fit_surface(ground):
        cm,ids,pad_count=pad_ground(ground)
        # A compact triangulated irregular network defines precisely one walking and rendering
        # surface. Add first the largest local errors, sharing vertices on every triangle edge.
        nh,nw=cm.shape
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
        return spec, dict(fieldMinCM=int(cm.min()),fieldMaxCM=int(cm.max()),pads=pad_count,rasterMaxFitErrorCM=float(err.max()),anchors=ids), cm

    original,_,base_grid=fit_surface(ground.copy())
    adjusted,metrics,_=fit_surface(ground+athletics_lift*(1-smooth((athletics_distance-9)/72)))
    area=unary_union([geometries[i] for i in SPORT_PRECINCT]).buffer(105)
    athletics_spec=survey_patch(original,adjusted,area)
    # Fit each dry court to its own load-bearing surface. The other season at
    # the tennis courts and the southern football pitch do not enter the fit.
    fits={}
    for row in controls['samples']:
        if row['role']=='court-fit':
            fits.setdefault(row['support'],[]).append(row['egm2008']-DATUM-row['surfaceOffset'])
    pads={i:(round(float(np.median(values))*100),geometries[i]) for i,values in fits.items()}
    # The climbing wall's photographed mat shares the platform at the west
    # edge of the training yard. Only the wall and mat require level ground.
    pads[177]=(pads[768][0],geometries[177])
    for key,ring in controls['platformFootprints'].items():
        i=int(key)
        pads[i]=(pads[i][0],Polygon(ring))
    lake_ground=ground+lake_shift*lake_weight
    # Fit a compact apron around the rendered platforms. The dry ground
    # between courts interpolates their levels; protect the immediate bank.
    blend=np.zeros(X.shape);weighted_levels=np.zeros(X.shape);weight_sum=np.zeros(X.shape)
    for level,platform in pads.values():
        a,b,c,d=platform.bounds
        near=(X>a-40)&(X<c+40)&(Z>b-40)&(Z<d+40)
        distance=polygon_distance(platform,shapely_points(X[near],Z[near]))
        influence=1-smooth(distance/40)
        weight=influence/np.maximum(distance,spacing)**2
        weighted_levels[near]+=weight*level/100;weight_sum[near]+=weight
        blend[near]=np.maximum(blend[near],influence)
    blend*=smooth((wet_dist-8)/16)
    levels=np.divide(weighted_levels,weight_sum,out=lake_ground.copy(),where=weight_sum>0)
    surveyed_grid,surveyed_anchors,_=pad_ground(lake_ground+blend*(levels-lake_ground),lake_shift,pads)
    lake_grid,_,_=pad_ground(lake_ground.copy(),lake_shift)
    lake_spec,lake_error=displace_surface(athletics_spec,lake_grid-base_grid,west,north,spacing)
    # Pad blending extends beyond the footprint. Mask the completed correction,
    # keeping the surveyed lake and its immediate shoreline on the original TIN.
    shore_distance=distance_transform_edt(~mask([basin.buffer(12)]))*spacing
    dry_shift=np.rint((surveyed_grid-lake_grid)*smooth(shore_distance/16))
    # Footway 210 passes between the First Gym and the East Field, with less
    # than two grid cells between the two level edges at their closest point.
    passage=passage_grade(geometries[115],surveyed_anchors[115],pads[49][1],pads[49][0])
    spec,error=displace_surface(lake_spec,dry_shift,west,north,spacing,passage=passage)
    survey_shift=dry_ground_shift(spec,controls['dryGround']['observations'],X,Z,blocks+waters+fields,geometries[385])
    spec=cut_survey_boundary(spec,survey_shift,west,north,spacing)
    spec,dry_error=displace_surface(spec,survey_shift,west,north,spacing,tolerance=2)
    # The independent May Fourth plateau is outside the lake and court surveys.
    anchors=dict(athletics_spec['anchors']);base_anchors=dict(original['anchors'])
    anchors.update((i,h) for i,h in surveyed_anchors.items() if h!=base_anchors[i])
    spec['anchors']=[[i,h] for i,h in sorted(anchors.items())]
    spec,island_error=fit_island_terrace(spec,features)
    spec,langrun_error=fit_langrun_entrance(spec,features)
    spec,crossing_error=fit_langrun_crossing_banks(spec,features)
    road_survey=json.loads((Path(__file__).resolve().parents[1]/'data/boya-road-survey.json').read_text())
    spec,road_error=fit_boya_road(spec,features,road_survey)
    spec,shaoyuan_error=fit_shaoyuan_road(spec,features,controls['shaoyuanRoad']['observations'])
    metrics['shaoyuanFrontageMaxFitErrorCM']=shaoyuan_error
    metrics['boyaRoadMaxFitErrorCM']=road_error
    metrics['langrunCrossingBanksMaxFitErrorCM']=crossing_error
    metrics['langrunEntranceMaxFitErrorCM']=langrun_error
    site_survey=json.loads((Path(__file__).resolve().parents[1]/'data/site-survey.json').read_text())
    spec,mound_error=fit_snow_mound(spec,features,site_survey)
    metrics['snowMoundMaxFitErrorCM']=mound_error
    spec,wusi_error=fit_wusi_ground(spec,features,controls['wusiRoad'])
    metrics['wusiRoadMaxFitErrorCM']=wusi_error
    spec,courier_error=fit_courier_passage(spec,features,controls['courierPassage'])
    metrics['courierPassageMaxFitErrorCM']=courier_error
    spec,hospital_error=fit_hospital_service_road(spec,features,controls['hospitalServiceRoad'])
    metrics['hospitalServiceRoadMaxFitErrorCM']=hospital_error
    spec,southeast_error=fit_southeast_junction(spec,features,controls['southeastJunction'])
    metrics['southeastJunctionMaxFitErrorCM']=southeast_error
    spec,science_error=fit_science_road(spec,features,controls['scienceRoad'])
    metrics['scienceRoadMaxFitErrorCM']=science_error
    profile=json.loads((Path(__file__).resolve().parents[1]/'data/yiyuan-road-survey.json').read_text())
    spec,yiyuan_error=fit_yiyuan_road(spec,features,profile)
    metrics['yiyuanRoadMaxFitErrorCM']=yiyuan_error
    spec=fit_yannan_garden(spec,features)
    spec,yiyuan_error=fit_yiyuan_road(spec,features,profile['boundedRefinement'],preserve_precision=True)
    spec=refine_hospital_road(spec,features,controls['hospitalServiceRoad'])
    metrics['yiyuanRoadRefinementMaxFitErrorCM']=yiyuan_error
    metrics.update(islandTerraceMaxFitErrorCM=island_error,lakeShift=lake_shift,lakeDate=lake_date,lakeBeamMedians=beam_levels,
                   surveyedCourtPadsCM={i:v[0] for i,v in pads.items()},
                   lakeMaxDisplacementErrorCM=lake_error,courtMaxDisplacementErrorCM=error,
                   dryGroundMaxDisplacementErrorCM=dry_error,
                   fieldMinCM=min(metrics['fieldMinCM'],int(surveyed_grid.min())),anchors=dict(spec['anchors']))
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
