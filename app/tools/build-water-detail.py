"""Bake distance to the exposed lake banks and upwind open-water length.

These drive optical thickness and ripples. They do not measure water depth.
"""
from pathlib import Path
import base64
import hashlib
import json
import math
import subprocess

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'src/water-detail.js'
WIDTH, HEIGHT, RANGE = 512, 384, 8.0


def rle(raw):
    packed = bytearray()
    i = 0
    while i < len(raw):
        count = 1
        while i+count < len(raw) and count < 255 and raw[i+count] == raw[i]:
            count += 1
        packed.extend((count, raw[i]))
        i += count
    return base64.b64encode(packed).decode()


def edges(ring):
    return [(a, b) for a, b in zip(ring, ring[1:]) if a != b]


def inside(point, segments):
    x, z = point
    return sum((a[1] > z) != (b[1] > z)
               and x < a[0] + (z-a[1])*(b[0]-a[0])/(b[1]-a[1])
               for a, b in segments) % 2 == 1


def visible_banks(lake, channel, soils):
    # Split overlapping outlines at their crossings. Only an edge with
    # visible water on one side and land on the other is a physical bank.
    water = [edges(lake), edges(channel)]
    rings = water + soils
    segments = [edge for ring in rings for edge in ring]

    def wet(p):
        return any(inside(p, r) for r in water) and not any(inside(p, r) for r in soils)

    result = {}
    for a, b in segments:
        x, z = a
        dx, dz = b[0]-x, b[1]-z
        length = math.hypot(dx, dz)
        stops = {0.0, 1.0}
        for c, d in segments:
            if (max(a[0], b[0]) < min(c[0], d[0]) or min(a[0], b[0]) > max(c[0], d[0]) or
                max(a[1], b[1]) < min(c[1], d[1]) or min(a[1], b[1]) > max(c[1], d[1])):
                continue
            ex, ez = d[0]-c[0], d[1]-c[1]
            qx, qz = c[0]-x, c[1]-z
            det = dx*ez-dz*ex
            if abs(det) > 1.e-10:
                t, u = (qx*ez-qz*ex)/det, (qx*dz-qz*dx)/det
                if 0 < t < 1 and -.00000001 <= u <= 1.00000001:
                    stops.add(t)
            elif abs(qx*dz-qz*dx) < 1.e-9:
                for v in (c,d):
                    t = ((v[0]-x)*dx + (v[1]-z)*dz)/(length*length)
                    if 0 < t < 1:
                        stops.add(t)
        stops = sorted(stops)
        for start, end in zip(stops, stops[1:]):
            if (end-start)*length < 1.e-6:
                continue
            t = (start+end)/2
            mx, mz = x+t*dx, z+t*dz
            nx, nz = -dz/length*1.e-6, dx/length*1.e-6
            if wet((mx+nx, mz+nz)) == wet((mx-nx, mz-nz)):
                continue
            p, q = [(round(x+v*dx, 7), round(z+v*dz, 7)) for v in (start,end)]
            result[tuple(sorted((p,q)))] = (p,q)
    return list(result.values())


def wind_fetch(segments, bounds, width=128, height=96):
    xmin, zmin, xmax, zmax = bounds
    dx, dz = 8 / math.hypot(8, 3), 3 / math.hypot(8, 3)
    def rotate(x, z):
        return (x*dx+z*dz, -x*dz+z*dx)
    coast = [(rotate(*a),rotate(*b)) for a,b in segments]
    pixels = bytearray()
    for row in range(height):
        z = zmin + (row+.5)*(zmax-zmin)/height
        for col in range(width):
            x = xmin + (col+.5)*(xmax-xmin)/width
            along, cross = rotate(x,z)
            cuts = sorted(a[0]+(cross-a[1])*(b[0]-a[0])/(b[1]-a[1])
                          for a,b in coast if (a[1] > cross) != (b[1] > cross))
            distance = next((along-lo for lo,hi in zip(cuts[::2],cuts[1::2]) if lo <= along <= hi),0.)
            pixels.append(round(min(1., distance/64.)*255))
    return dict(width=width, height=height, metres=64, rle=rle(pixels))


def build():
    outlines = subprocess.check_output(['node', str(ROOT/'tools/water-bank-contours.cjs')])
    source = hashlib.sha256(outlines + Path(__file__).read_bytes()).hexdigest()
    if OUTPUT.exists() and f'"sourceHash":"{source}"' in OUTPUT.read_text():
        return
    data = json.loads(outlines)
    ring = data['lake']
    bank_edges = visible_banks(ring, data['channel'], data['banks'])
    xmin, zmin = min(p[0] for p in ring) - RANGE, min(p[1] for p in ring) - RANGE
    xmax, zmax = max(p[0] for p in ring) + RANGE, max(p[1] for p in ring) + RANGE
    sx, sz = (xmax-xmin)/WIDTH, (zmax-zmin)/HEIGHT
    field = [RANGE*RANGE] * (WIDTH*HEIGHT)
    for a, b in bank_edges:
        dx, dz = b[0]-a[0], b[1]-a[1]
        length = dx*dx + dz*dz
        if not length:
            continue
        x0, x1 = max(0, math.floor((min(a[0],b[0])-RANGE-xmin)/sx)), min(WIDTH-1, math.ceil((max(a[0],b[0])+RANGE-xmin)/sx))
        z0, z1 = max(0, math.floor((min(a[1],b[1])-RANGE-zmin)/sz)), min(HEIGHT-1, math.ceil((max(a[1],b[1])+RANGE-zmin)/sz))
        for row in range(z0,z1+1):
            z = zmin+(row+.5)*sz
            for col in range(x0,x1+1):
                x = xmin+(col+.5)*sx
                t = min(1.,max(0.,((x-a[0])*dx+(z-a[1])*dz)/length))
                d = (x-a[0]-t*dx)**2+(z-a[1]-t*dz)**2
                i = row*WIDTH+col
                if d < field[i]:
                    field[i] = d
    raw = bytes(round(math.sqrt(d)/RANGE*255) for d in field)
    exposure = wind_fetch(bank_edges, (xmin, zmin, xmax, zmax))
    data = dict(sourceHash=source, feature=data['feature'], width=WIDTH, height=HEIGHT, range=RANGE,
                bounds=[xmin,zmin,1/(xmax-xmin),1/(zmax-zmin)], rle=rle(raw), fetch=exposure)
    OUTPUT.write_text('// Generated from the lake mesh outline, bridge channel and exposed west-bank soil by tools/build-water-detail.py.\n'
                      'YY.WATER_SHORE='+json.dumps(data,separators=(',',':'))+';\n')
    print('Baked exposed-bank distance and directional open-water fetch.')


if __name__ == '__main__':
    build()
