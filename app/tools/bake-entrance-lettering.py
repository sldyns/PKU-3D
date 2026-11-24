"""Bake the nine east-entrance characters from the open Ma Shan Zheng font."""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from rasterio.features import shapes
from shapely import constrained_delaunay_triangles
from shapely.geometry import shape
from shapely.geometry.polygon import orient

TEXT = '地球与空间科学学院'
FONT_HASH = '6d2546bb189c732a8ca29af9e22457b152387d158aa459e4ac2ce1e51788b7fb'


def bake(font_path):
    if hashlib.sha256(font_path.read_bytes()).hexdigest() != FONT_HASH:
        raise ValueError('The entrance uses the credited Ma Shan Zheng Regular artwork')
    font = ImageFont.truetype(str(font_path), 256)
    raster = Image.new('L', (256 * (len(TEXT) + 1), 336))
    ImageDraw.Draw(raster).text((22, 4), TEXT, fill=255, font=font)
    # At the fitted scale one pixel in this working image represents about 2 mm.
    ink = (np.asarray(raster) >= 128).astype('uint8')
    points, indices, triangles, rings = [], {}, [], []

    def point(xy):
        pair = (int(round(xy[0])), -int(round(xy[1])))
        if pair not in indices:
            indices[pair] = len(points)
            points.append(pair)
        return indices[pair]

    for geom, _ in shapes(ink, mask=ink.astype(bool)):
        polygon = shape(geom).simplify(1.35, preserve_topology=True)
        if polygon.area < 5:
            continue
        polygon = orient(polygon, sign=-1)
        faces = constrained_delaunay_triangles(polygon).geoms
        if abs(sum(tri.area for tri in faces) - polygon.area) > 0.01:
            raise ValueError('The triangulation did not cover the character')
        for face in faces:
            triangles.extend(point(xy) for xy in list(orient(face, sign=-1).exterior.coords)[:3])
        for boundary in (polygon.exterior, *polygon.interiors):
            rings.append([point(xy) for xy in list(boundary.coords)[:-1]])
    return {'text': TEXT, 'xy': points, 'triangles': triangles, 'rings': rings}


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('font', type=Path)
    ap.add_argument('output', type=Path)
    args = ap.parse_args()
    args.output.write_text(json.dumps(bake(args.font), ensure_ascii=False, separators=(',', ':')) + '\n')
