"""Bake a compact metric distance field from the mapped Weiming Lake outline.

This describes distance to the mapped outer bank, not surveyed water depth.
The generated field does not change the water mesh or infer submerged features.
"""
from pathlib import Path
import base64
import hashlib
import json
import math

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


def scan_intervals(ring, z):
    cuts = sorted(a[0] + (z-a[1]) * (b[0]-a[0]) / (b[1]-a[1])
                  for a, b in zip(ring, ring[1:] + ring[:1]) if (a[1] > z) != (b[1] > z))
    return list(zip(cuts[::2], cuts[1::2]))


def wind_fetch(ring, island, bounds, width=128, height=96):
    # Trace upwind until the nearest bank for the primary ripple spectrum.
    # Rotate to (along wind, across wind) so intersection distances are
    # continuous metric lengths, including concavities and the island channel.
    xmin, zmin, xmax, zmax = bounds
    dx, dz = 8 / math.hypot(8, 3), 3 / math.hypot(8, 3)
    def rotate(x, z):
        return (x*dx+z*dz, -x*dz+z*dx)
    outer, inner = [[rotate(x, z) for x, z in r] for r in (ring, island)]
    channel = [rotate(x, z) for x, z in [(-92,-197.9),(-70,-197.9),(-70,-191),(-92,-191)]]
    # A series of 3 m bilinear samples suffices for a maximum 64 m fetch.
    pixels = bytearray()
    for row in range(height):
        z = zmin + (row+.5)*(zmax-zmin)/height
        for col in range(width):
            x = xmin + (col+.5)*(xmax-xmin)/width
            along, cross = rotate(x, z)
            water = scan_intervals(outer, cross)
            islands = scan_intervals(inner, cross)
            channels = scan_intervals(channel, cross)
            cuts = sorted({v for ring_spans in (water, islands, channels)
                           for interval in ring_spans for v in interval})
            last_land, distance = None, 0.
            for lo, hi in zip(cuts, cuts[1:]):
                mid = (lo+hi)/2
                def inside(spans):
                    return any(a < mid < b for a,b in spans)
                if not inside(water) or (inside(islands) and not inside(channels)):
                    last_land = hi
                elif lo <= along <= hi:
                    distance = along - (last_land if last_land is not None else cuts[0])
                    break
            pixels.append(round(min(1., distance/64.)*255))
    return dict(width=width, height=height, metres=64, rle=rle(pixels))


def build():
    source_script = (ROOT / 'src/data.js').read_text()
    if not source_script.startswith('YY.CAMPUS='):
        raise ValueError('Review the published campus data format before baking water detail')
    campus = json.JSONDecoder().raw_decode(source_script[len('YY.CAMPUS='):])[0]
    lake = next(f for f in campus['features'] if f['properties']['id'] == 'way/838526031')
    ring = lake['geometry']['coordinates'][0]
    island = next(f for f in campus['features'] if f['properties']['id'] == 'precinct/531')['geometry']['coordinates'][0]
    source = hashlib.sha256(json.dumps([ring, island, WIDTH, HEIGHT, RANGE], separators=(',', ':')).encode() + Path(__file__).read_bytes()).hexdigest()
    if OUTPUT.exists() and f'"sourceHash":"{source}"' in OUTPUT.read_text():
        return
    xmin, zmin = min(p[0] for p in ring) - RANGE, min(p[1] for p in ring) - RANGE
    xmax, zmax = max(p[0] for p in ring) + RANGE, max(p[1] for p in ring) + RANGE
    sx, sz = (xmax-xmin)/WIDTH, (zmax-zmin)/HEIGHT
    field = [RANGE*RANGE] * (WIDTH*HEIGHT)
    for a, b in zip(ring, ring[1:] + ring[:1]):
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
    exposure = wind_fetch(ring, island, (xmin, zmin, xmax, zmax))
    data = dict(sourceHash=source, feature='way/838526031', width=WIDTH, height=HEIGHT, range=RANGE,
                bounds=[xmin,zmin,1/(xmax-xmin),1/(zmax-zmin)], rle=rle(raw), fetch=exposure)
    OUTPUT.write_text('// Generated from the mapped lake and island outlines by tools/build-water-detail.py.\n'
                      'YY.WATER_SHORE='+json.dumps(data,separators=(',',':'))+';\n')
    print('Baked outer-bank distance and directional open-water fetch.')


if __name__ == '__main__':
    build()
