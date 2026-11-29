#!/usr/bin/env python3
"""Derive High distant ceramic index recipes from an original cached scene (requires NumPy)."""
import argparse
import functools
import gzip
import hashlib
import json
import math
from pathlib import Path

import numpy as np


class Scene:
    def __init__(self, path):
        self.path = path
        self.manifest = json.loads((path / 'manifest.json').read_bytes())

    @functools.lru_cache(maxsize=8)
    def chunk(self, index):
        spec = self.manifest['chunks'][index]
        data = gzip.decompress((self.path / spec['file']).read_bytes())
        stride = spec.get('shuffle', 0)
        if not stride:
            return data
        raw = bytearray(len(data))
        offset = 0
        for lane in range(stride):
            length = len(range(lane, len(data), stride))
            raw[lane::stride] = data[offset:offset + length]
            offset += length
        return raw

    def array(self, ref, dtype, length=None):
        return np.frombuffer(self.chunk(ref['chunk']), dtype, length or ref['length'], ref['offset'])


def recipe(vertices, indices, faces, patterns):
    # The existing layouts have 56 or 68 faces per course. Exclude clipped,
    # irregular, or tilted layouts that don't represent complete parallel courses.
    length = len(indices)
    if length % faces or length < 4 * faces or length * 3 > 65535:
        return None
    cross = min((0, 2), key=lambda a: np.ptp(vertices[:, a]))
    along = 2 - cross
    if not .295 <= np.ptp(vertices[:, cross]) <= .313:
        return None
    courses = indices.reshape(-1, faces, 3)
    pos = vertices[courses, :3]
    normals = np.cross(pos[:, :, 1] - pos[:, :, 0], pos[:, :, 2] - pos[:, :, 0])
    upper = normals[0, :, 1] > 1e-7
    expected = 16 if faces == 68 else 40
    if upper.sum() != expected or not np.all((normals[:, :, 1] > 1e-7) == upper):
        return None
    # Preserve the original facet normals across the roll and shallow pan.
    direction = np.sign(pos[-1, :, :, along].mean() - pos[0, :, :, along].mean())
    stations = pos[:, :, :, along] * direction
    start, end = stations.min((1, 2)), stations.max((1, 2))
    if np.max(abs(start[1:] - end[:-1])) > .0001 or (end - start).min() < .004 or (end - start).max() > .7:
        return None
    low, high = pos[0, :, :, cross].min(1), pos[0, :, :, cross].max(1)
    strata = np.unique(np.c_[low[upper], high[upper]], axis=0)
    if len(strata) != (8 if faces == 68 else 12):
        return None
    first = courses[0]
    pairs = []
    for left, right in strata:
        accept = upper & (abs(low - left) < 1e-6) & (abs(high - right) < 1e-6)
        if accept.sum() == 4:
            accept &= stations[0].mean(1) < (start[0] + end[0]) / 2
        if accept.sum() != 2:
            return None
        pairs.append(first[accept].ravel())
    row = vertices[np.concatenate(pairs)]
    outer = direction * row[:, along] - start[0] > .00015
    rules, error = [], 0.
    for a in range(1, len(courses) - 1, 4):
        z = min(a + 3, len(courses) - 2)
        selected = np.empty(len(row), dtype=int)
        # Choose an original corner on each end of this merged interval.
        for is_end, course in [(False, a), (True, z)]:
            candidates = courses[course, upper].ravel()
            target = end[z] if is_end else start[a]
            candidates = candidates[abs(vertices[candidates, along] * direction - target) < .0002]
            for j in np.flatnonzero(outer == is_end):
                point = row[j]
                matching = candidates[abs(vertices[candidates, cross] - point[cross]) < .0001]
                if not len(matching):
                    return None
                weights = abs(point[3 + cross] - vertices[matching, 3 + cross]) + .2 * abs(point[4] - vertices[matching, 4])
                selected[j] = matching[np.argmin(weights)]
        original = pos[a:z + 1, upper].reshape(-1, 3, 3)
        for tri in vertices[selected.reshape(-1, 3), :3]:
            # Each original triangle is affine. Extend each of the two proxy planes
            # across its full native triangle. The largest height residual over
            # the overlap cannot exceed the greatest absolute vertex residual.
            x = tri[:, cross]
            band = original[(abs(original[:, :, cross].min(1) - x.min()) < 1e-5) &
                            (abs(original[:, :, cross].max(1) - x.max()) < 1e-5)]
            if not len(band):
                return None
            plane = np.linalg.solve(np.c_[tri[:, [0, 2]].astype(float), np.ones(3)], tri[:, 1].astype(float))
            residual = band[:, :, 1] - plane[0] * band[:, :, 0] - plane[1] * band[:, :, 2] - plane[2]
            error = max(error, float(abs(residual).max()))
        offsets = {}
        for sign, course in [(-1, z), (1, a)]:
            for j, corner in enumerate(courses[course].ravel()):
                offsets[int(corner)] = sign * (j + 1)
        pattern = tuple(offsets[int(k)] for k in selected)
        rules.append(patterns.setdefault(pattern, len(patterns)))
    top = pos[:, upper]
    pitch = np.hypot(np.ptp(top[:, :, :, along], axis=(1, 2)), np.ptp(top[:, :, :, 1], axis=(1, 2))).max()
    norm = normals[:, upper]
    slope = np.abs(norm[:, :, along] / norm[:, :, 1]).max()
    ceiling = lambda value, factor: math.ceil(float(value) * factor) / factor
    bounds = [float(x) for x in np.r_[vertices[:, :3].min(0), vertices[:, :3].max(0)]]
    return [faces, len(courses), ceiling(error, 10000), ceiling(pitch, 10000), ceiling(slope, 1000), bounds, rules]


def derive(folder):
    scene = Scene(folder)
    meshes, columns, patterns, identities = [], {}, {}, {}
    digest = lambda v: hashlib.sha256(v.tobytes()).hexdigest()
    for bucket in scene.manifest['buckets']:
        key = bucket['key']
        if 'tile-column' not in key and '-tiles176-' not in key:
            continue
        data = scene.array(bucket['data'], '<f4').reshape(-1, 28)
        if not np.all(data[:, 20] == 25) or np.any(data[:, 22:24]) or not np.all(data[:, 21] == data[0, 21]):
            continue
        mesh = scene.manifest['meshes'][bucket['mesh']]
        identity = mesh['hash']
        if identity not in identities:
            if mesh.get('indexType') != 'uint16' or 'indices' not in mesh:
                continue
            vertices = scene.array(mesh['buffer'], '<f4').reshape(-1, 8)
            indices = scene.array(mesh['indices'], '<u2', mesh['vertexCount']).reshape(-1, 3)
            row = recipe(vertices, indices, 68 if key.startswith('008-tiles176-') else 56, patterns)
            if row is None:
                continue
            if digest(vertices[indices.ravel()]) != identity:
                raise ValueError('Unrecognised original triangle stream in ' + key)
            identities[identity] = len(meshes)
            meshes.append([identity, digest(vertices), digest(indices), *row])
        columns[key] = [identities[identity], int(data[0, 21])]
    fmt = lambda obj: json.dumps(obj, separators=(',', ':'))
    return ('/* Derived from the original ceramic meshes. Each template selects original draw corners. */\n'
            'YY.DistantRoofData={\n patterns:' + fmt(list(patterns)) +
            ',\n meshes:[\n  ' + ',\n  '.join(fmt(r) for r in meshes) + '\n ],\n columns:{\n  ' +
            ',\n  '.join(fmt(k) + ':' + fmt(v) for k, v in columns.items()) + '\n }\n};\n')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('scene', type=Path, help='assets/runtime/scene directory containing the source manifest')
    parser.add_argument('output', type=Path, help='generated distant-roof-data.js')
    args = parser.parse_args()
    args.output.write_text(derive(args.scene), encoding='utf-8')
