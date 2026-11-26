"""Scene changes must recertify the scheduled geometry, including open shorelines."""
import base64
import gzip
import hashlib
import runpy
import struct
import tempfile
import unittest
from pathlib import Path

tool = runpy.run_path(str(Path(__file__).resolve().parents[1] / "tools/derive-reflection-ground.py"))


def cell_codes(spec):
    words, n, shift = [], 0, 0
    for byte in base64.b64decode(spec["grid"]):
        n |= (byte & 127) << shift
        if byte < 128:
            words.append(n)
            n = shift = 0
        else:
            shift += 7
    return [code for i in range(0, len(words), 2) for code in [words[i+1]]*words[i]]


def scene(directory, elevation, stride, hole=False, land=False):
    chunks = []

    def pack(raw, shuffle):
        sha = hashlib.sha256(raw).hexdigest()
        name = sha + ".gz"
        (directory / name).write_bytes(gzip.compress(b"".join(raw[i::shuffle] for i in range(shuffle))))
        chunks.append(dict(file=name, sha256=sha, shuffle=shuffle))
        return dict(chunk=len(chunks)-1, offset=0, length=len(raw)//4)

    material, owner = (0, 0) if land else (13, 999999)
    row = [float(i%5 == 0) for i in range(16)] + [1, 1, 1, 1, material, owner, 0, 0, 0, 0, 1, 1]
    bucket = dict(key=tool["LAND" if land else "GROUND"], count=1, mesh=0, data=pack(struct.pack("<28f", *row), 4))
    vertices = [struct.pack("<8f", x*12, elevation, z*12, 0, 1, 0, 0, 0) for z in range(8) for x in range(8)]
    indices = []
    for z in range(7):
        for x in range(7):
            if hole and (x, z) == (3, 3):
                continue
            a = z*8+x
            indices.extend([a, a+8, a+1, a+8, a+9, a+1])
    count = len(indices)
    mesh = dict(vertexCount=count, hash=hashlib.sha256(b"".join(vertices[i] for i in indices)).hexdigest(),
                buffer=pack(b"".join(vertices), 32), indices=pack(struct.pack("<%dH"%count, *indices), 2),
                indexType="uint16", ranges=[[i, min(stride, count-i)] for i in range(0, count, stride)])
    return dict(chunks=chunks, buckets=[bucket], meshes=[mesh])


class ReflectionGroundBuild(unittest.TestCase):
    def test_new_geometry_and_repartitioned_ranges(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            first = tool["certificate"](scene(root, 1, 12), root)
            self.assertIs(tool["certificate"](scene(root, 1, 12), root, first), first)
            codes = cell_codes(first)
            self.assertEqual(len(codes), 49)
            self.assertEqual(sum(bool(c) for c in codes), 25)
            self.assertEqual(first["labels"][codes[24]-1][:2], (8, 8))
            lifted = tool["certificate"](scene(root, 3.2, 12, hole=True), root, first)
            self.assertNotEqual(lifted["source"], first["source"])
            codes = cell_codes(lifted)
            self.assertEqual(sum(bool(c) for c in codes), 16)
            self.assertFalse(codes[24])
            self.assertTrue(all(label[:2] == (25, 26) for label in lifted["labels"]))
            changed = tool["certificate"](scene(root, 1, 6), root, first)
            self.assertEqual(changed["source"], first["source"])
            self.assertEqual(changed["stride"], 6)
            self.assertNotEqual(changed["labels"], first["labels"])
            self.assertIsNone(tool["certificate"]({"buckets": []}, root, first))
            sparse = scene(root, 1, 6)
            sparse["meshes"][0]["ranges"].pop()
            self.assertIsNone(tool["certificate"](sparse, root, first))


    def test_land_cache_binds_both_uploaded_arrays_and_the_instance(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            make = tool["certificate"]
            baked = scene(root, 2.5, 12, land=True)
            spec = make(baked, root, key=tool["LAND"])
            self.assertEqual(spec["key"], tool["LAND"])
            self.assertEqual(len(spec["vertexHash"]), 64)
            self.assertEqual(len(spec["indexHash"]), 64)
            self.assertIs(make(baked, root, spec, tool["LAND"]), spec)
            stale = {**spec, "indexHash": "old representation"}
            self.assertEqual(make(baked, root, stale, tool["LAND"]), spec)
            shore = make(scene(root, 2.5, 12, hole=True, land=True), root, spec, tool["LAND"])
            self.assertNotEqual(shore["source"], spec["source"])
            self.assertNotEqual(shore["indexHash"], spec["indexHash"])
            self.assertFalse(cell_codes(shore)[24])
            wrong = scene(root, 2.5, 12)
            wrong["buckets"][0]["key"] = tool["LAND"]
            self.assertIsNone(make(wrong, root, spec, tool["LAND"]))


if __name__ == "__main__":
    unittest.main()
