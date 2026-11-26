"""Certify solid ground in the reflection pass directly from the baked draw stream."""
from collections import Counter
from itertools import groupby
from pathlib import Path
import base64
import gzip
import hashlib
import json
import math
import struct
import sys

ROOT = Path(__file__).resolve().parents[1]
SCENE = ROOT / "assets/runtime-v46/scene"
SNAPSHOT = ROOT / "data/ground-reflection-cells.json"
GROUND = "ground-plate-0-top-pond-ground-cut-0"
LAND = "campus-land-pond-ground-cut-2"
LAND_SNAPSHOT = ROOT / "data/campus-land-reflection-cells.json"
CELL = 12
PAD = .03


def packed_field(scene, directory, field, cache):
    index = field["chunk"]
    if index not in cache:
        spec = scene["chunks"][index]
        raw = gzip.decompress((directory / spec["file"]).read_bytes())
        stride = spec.get("shuffle", 0)
        if stride:
            data = bytearray(len(raw))
            offset = 0
            for lane in range(stride):
                size = len(range(lane, len(raw), stride))
                data[lane::stride] = raw[offset:offset+size]
                offset += size
            raw = data
        if hashlib.sha256(raw).hexdigest() != spec["sha256"]:
            raise ValueError("Corrupt ground reflection source chunk")
        cache[index] = raw
    start = field["offset"]
    return memoryview(cache[index])[start:start+field["length"]*4]


def ground_triangles(scene, directory, mesh, cache):
    vertices = packed_field(scene, directory, mesh["buffer"], cache)
    count = mesh["vertexCount"]
    if "indices" in mesh:
        fmt = {"uint32": "<I", "uint16": "<H"}[mesh["indexType"]]
        index_bytes = packed_field(scene, directory, mesh["indices"], cache)[:count*struct.calcsize(fmt)]
        corners = b"".join(vertices[i*32:i*32+32] for i, in struct.iter_unpack(fmt, index_bytes))
    else:
        corners = vertices
    if len(corners) != count*32 or hashlib.sha256(corners).hexdigest() != mesh["hash"]:
        raise ValueError("Ground reflection certificate requires the original ordered corners")
    points = struct.iter_unpack("<3f20x", corners)
    return zip(points, points, points)


def edge_side(u, v, x, z):
    return (v[0]-u[0])*(z-u[2]) - (v[2]-u[2])*(x-u[0])


def corner_on_side(u, v, x0, z0, x1, z1, minimum):
    # The edge equation is affine; its extrema lie on opposite box corners.
    x = x0 if (v[2] <= u[2]) == minimum else x1
    z = z0 if (v[0] >= u[0]) == minimum else z1
    return edge_side(u, v, x, z)


def certified_grid(triangles, stride):
    upward, edges = [], Counter()
    for i, (a, b, c) in enumerate(triangles):
        if edge_side(a, b, c[0], c[2]) >= 0:
            continue
        sides = ((a, b), (b, c), (c, a))
        upward.append((sides, i*3//stride))
        for u, v in sides:
            if u < v:
                edges[u, v] += 1
            else:
                edges[v, u] -= 1
    if not upward:
        return None
    x0 = math.floor(min(u[0] for sides, _ in upward for u, _ in sides)/CELL)*CELL
    z0 = math.floor(min(u[2] for sides, _ in upward for u, _ in sides)/CELL)*CELL
    width = math.ceil((max(u[0] for sides, _ in upward for u, _ in sides)-x0)/CELL)
    height = math.ceil((max(u[2] for sides, _ in upward for u, _ in sides)-z0)/CELL)

    def cells(points):
        xmin, xmax = min(u[0] for u in points), max(u[0] for u in points)
        zmin, zmax = min(u[2] for u in points), max(u[2] for u in points)
        first_col = max(0, math.ceil((xmin-x0-PAD)/CELL)-1)
        last_col = min(width-1, math.floor((xmax-x0+PAD)/CELL))
        first_row = max(0, math.ceil((zmin-z0-PAD)/CELL)-1)
        last_row = min(height-1, math.floor((zmax-z0+PAD)/CELL))
        for row in range(first_row, last_row+1):
            z = z0+row*CELL
            for col in range(first_col, last_col+1):
                x = x0+col*CELL
                yield row*width+col, x, z, (x-PAD, z-PAD, x+CELL+PAD, z+CELL+PAD)

    # Keep the neighbourhood of every uncancelled 3-D edge open. Segment and
    # box overlap on both grid axes by construction; also test the edge normal.
    size = width*height
    open_edge = bytearray(size)
    for (u, v), balance in edges.items():
        if balance:
            for i, _, _, box in cells((u, v)):
                if corner_on_side(u, v, *box, True) <= 0 <= corner_on_side(u, v, *box, False):
                    open_edge[i] = 1
    centres = bytearray(size)
    lows, highs, groups = [math.inf]*size, [-math.inf]*size, [None]*size
    for sides, group in upward:
        points = [u for u, _ in sides]
        low = math.floor(min(u[1] for u in points)*8)
        high = math.ceil(max(u[1] for u in points)*8)
        for i, x, z, box in cells(points):
            if open_edge[i] or any(corner_on_side(u, v, *box, True) > 0 for u, v in sides):
                continue
            if not centres[i] and all(edge_side(u, v, x+CELL/2, z+CELL/2) <= 0 for u, v in sides):
                centres[i] = 1
            lows[i], highs[i] = min(lows[i], low), max(highs[i], high)
            if groups[i] is None:
                groups[i] = set()
            groups[i].add(group)
    ids, grid = {}, []
    for i in range(size):
        if centres[i]:
            label = (lows[i], highs[i], *sorted(groups[i]))
            grid.append(ids.setdefault(label, len(ids)+1))
        else:
            grid.append(0)
    runs = bytearray()
    for code, span in groupby(grid):
        for n in (sum(1 for _ in span), code):
            while n >= 128:
                runs.append((n & 127) | 128)
                n >>= 7
            runs.append(n)
    return dict(x=x0, z=z0, width=width, height=height, labels=list(ids),
                grid=base64.b64encode(runs).decode("ascii"))


def certificate(scene, directory, snapshot=None, key=GROUND):
    bucket = next((b for b in scene["buckets"] if b["key"] == key), None)
    if not bucket:
        return None
    mesh = scene["meshes"][bucket["mesh"]]
    ranges, count = mesh.get("ranges"), mesh["vertexCount"]
    if not ranges or count % 3:
        return None
    stride = ranges[0][1]
    if stride <= 0 or stride % 3 or len(ranges) != math.ceil(count/stride) or any(
        first != i*stride or n != min(stride, count-first) for i, (first, n, *_) in enumerate(ranges)
    ):
        return None
    cache = {}
    row = struct.unpack_from("<23f", packed_field(scene, directory, bucket["data"], cache))
    material, owner = (0, 0) if key == LAND else (13, 999999)
    if (bucket["count"] != 1 or row[:16] != tuple(float(i % 5 == 0) for i in range(16))
            or row[20:23] != (material, owner, 0)):
        return None
    identity = dict(key=key, source=mesh["hash"], count=count, stride=stride, cell=CELL)
    if key == LAND:
        # Bind the actual GPU upload representation as well as the ordered corners.
        if mesh.get("indexType") not in ("uint16", "uint32") or "indices" not in mesh:
            return None
        vertices = packed_field(scene, directory, mesh["buffer"], cache)
        indices = packed_field(scene, directory, mesh["indices"], cache)[:count*(2 if mesh["indexType"] == "uint16" else 4)]
        identity.update(vertexHash=hashlib.sha256(vertices).hexdigest(), indexHash=hashlib.sha256(indices).hexdigest())
    if snapshot and all(snapshot.get(k) == v for k, v in identity.items()):
        return snapshot
    triangles = ground_triangles(scene, directory, mesh, cache)
    grid = certified_grid(triangles, stride) if triangles is not None else None
    return {**identity, **grid} if grid and len(grid["labels"]) < 65536 else None


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("--for-build", action="store_true")
    parser.add_argument("--campus-land", action="store_true")
    args = parser.parse_args()
    key, output = (LAND, LAND_SNAPSHOT) if args.campus_land else (GROUND, SNAPSHOT)
    building = args.for_build
    cached = json.loads(output.read_bytes()) if building and output.is_file() else None
    spec = certificate(json.loads((SCENE / "relief-effective.json").read_bytes()), SCENE, cached, key)
    data = json.dumps(spec, separators=(",", ":")) + "\n"
    if building:
        sys.stdout.write(data)
    elif spec is not None:
        output.write_text(data)
    else:
        raise SystemExit("No certifiable ground draw in this scene")
