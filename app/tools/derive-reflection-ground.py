"""Certify continuous parts of the rendered ground for reflected sightlines.

Authoring tool (NumPy and Shapely 2). Run after the High scene is baked.
A different ordered mesh automatically disables a previous certificate.
"""
from collections import Counter
from pathlib import Path
import base64
import gzip
import hashlib
import json
import math

import numpy as np
from shapely.geometry import LineString, Point, Polygon, box
from shapely.strtree import STRtree

ROOT = Path(__file__).resolve().parents[1]
SCENE = ROOT / "assets/runtime-v46/scene"
GROUND = "ground-plate-0-top-pond-ground-cut-0"
CELL = 12


def bake():
    scene = json.loads((SCENE / "relief-effective.json").read_bytes())
    bucket = next(b for b in scene["buckets"] if b["key"] == GROUND)
    mesh = scene["meshes"][bucket["mesh"]]
    cache = {}

    def read(field, dtype):
        index = field["chunk"]
        if index not in cache:
            spec = scene["chunks"][index]
            src = np.frombuffer(gzip.decompress((SCENE / spec["file"]).read_bytes()), dtype="u1")
            stride = spec.get("shuffle", 0)
            if stride:
                data = np.empty_like(src)
                offset = 0
                for i in range(stride):
                    n = len(src[i::stride])
                    data[i::stride] = src[offset:offset+n]
                    offset += n
                src = data
            assert hashlib.sha256(src).hexdigest() == spec["sha256"]
            cache[index] = src
        return np.frombuffer(cache[index], dtype=dtype, offset=field["offset"],
                             count=field["length"] * 4 // np.dtype(dtype).itemsize)

    row = read(bucket["data"], "<f4")
    assert bucket["count"] == 1 and np.array_equal(row[:16], np.eye(4).ravel())
    assert list(row[20:23]) == [13, 999999, 0]
    vertices = read(mesh["buffer"], "<f4").reshape(-1, 8)
    ix = read(mesh["indices"], "<u4" if mesh["indexType"] == "uint32" else "<u2")[:mesh["vertexCount"]]
    corners = vertices[ix]
    assert hashlib.sha256(corners).hexdigest() == mesh["hash"]
    tris = corners[:, :3].reshape(-1, 3, 3).astype("float64")
    ranges = mesh["ranges"]
    stride = ranges[0][1]
    assert all(first == i*stride and n == min(stride, len(ix)-first)
               for i, (first, n, *_) in enumerate(ranges))

    # An unmatched 3D edge can be a shoreline, a T-junction or an elevation
    # discontinuity. Leave its neighbourhood open, even if the XY union closes.
    upward = np.cross(tris[:, 1] - tris[:, 0], tris[:, 2] - tris[:, 0])[:, 1] > 0
    original = np.flatnonzero(upward)
    tris = tris[upward]
    edges = Counter()
    for a, b, c in tris:
        for first, second in ((a, b), (b, c), (c, a)):
            u, v = tuple(first), tuple(second)
            edges[tuple(sorted((u, v)))] += 1 if u < v else -1
    boundary = STRtree([LineString([(a[0], a[2]), (b[0], b[2])])
                        for (a, b), count in edges.items() if count])
    polygons = STRtree([Polygon(t[:, [0, 2]]) for t in tris])
    x0, z0 = (np.floor(tris[:, :, [0, 2]].min(axis=(0, 1))/CELL)*CELL).astype(int)
    x1, z1 = tris[:, :, [0, 2]].max(axis=(0, 1))
    width, height = math.ceil((x1-x0)/CELL), math.ceil((z1-z0)/CELL)
    heights = np.stack((tris[:, :, 1].min(1), tris[:, :, 1].max(1)), axis=1)
    labels, ids, grid = [], {}, []
    for row in range(height):
        for col in range(width):
            x, z = int(x0) + col*CELL, int(z0) + row*CELL
            region = box(x-.03, z-.03, x+CELL+.03, z+CELL+.03)
            if len(boundary.query(region, predicate="intersects")) or not len(
                polygons.query(Point(x+CELL/2, z+CELL/2), predicate="intersects")
            ):
                grid.append(0)
                continue
            hits = polygons.query(region, predicate="intersects")
            low = math.floor(heights[hits, 0].min()*8)
            high = math.ceil(heights[hits, 1].max()*8)
            groups = np.unique(original[hits]*3//stride)
            label = (low, high, *map(int, groups))
            if label not in ids:
                labels.append(label)
                ids[label] = len(labels)
            grid.append(ids[label])
    # Row-major RLE. Store only indices into the immutable small label table.
    runs = bytearray()

    def word(n):
        while n >= 128:
            runs.append((n & 127) | 128)
            n >>= 7
        runs.append(n)

    i = 0
    while i < len(grid):
        j = i+1
        while j < len(grid) and grid[j] == grid[i]:
            j += 1
        word(j-i)
        word(grid[i])
        i = j
    return dict(key=GROUND, source=mesh["hash"], count=len(ix), stride=stride,
                cell=CELL, x=int(x0), z=int(z0), width=width, height=height,
                labels=labels, grid=base64.b64encode(runs).decode("ascii"))


if __name__ == "__main__":
    spec = bake()
    (ROOT / "data/ground-reflection-cells.json").write_text(json.dumps(spec, separators=(",", ":")) + "\n")
