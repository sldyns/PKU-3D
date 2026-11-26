"""Trace the surviving pigment on the PKU Langrun Garden inventory photograph."""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from rasterio.features import shapes
from scipy.ndimage import binary_propagation, label
from shapely import constrained_delaunay_triangles, get_parts, simplify
from shapely.geometry import shape

PHOTO_SHA256 = 'eca7852a30d58ec524b1c04224f9f840ac888ae8e3bbf0cfc514c2f4922f62aa'
INVENTORY = 'https://fdcb.pku.edu.cn/yyww/wwxx/c401274a87d745978233d89e85f1a069.htm'
WINDOWS = (
    ((461, 86), (516, 89), (522, 101), (519, 155), (489, 158), (457, 148)),
    ((440, 150), (470, 148), (496, 156), (495, 183), (471, 205), (437, 195), (433, 180)),
    ((382, 198), (433, 191), (444, 201), (438, 242), (409, 249), (370, 249), (370, 219)),
)


def trace(path):
    if hashlib.sha256(path.read_bytes()).hexdigest() != PHOTO_SHA256:
        raise ValueError('The pigment windows require the native inventory photograph')
    with Image.open(path) as photo:
        size = photo.size
        rgb = np.asarray(photo.convert('RGB'), dtype=float)
    window = Image.new('1', size)
    draw = ImageDraw.Draw(window)
    for polygon in WINDOWS:
        draw.polygon(polygon, fill=1)
    valid = np.asarray(window)
    red, green, blue = rgb.transpose(2, 0, 1)
    pigment = red - 2 * green + blue
    mask = binary_propagation((pigment > 22) & valid, mask=(pigment > 5) & (red - green > 5) & valid)
    labels, _ = label(mask)
    mask = (labels > 0) & (np.bincount(labels.ravel())[labels] >= 2)
    points, triangles, index = [], [], {}
    for geometry, _ in shapes(mask.astype('uint8'), mask=mask):
        polygon = simplify(shape(geometry), .48, preserve_topology=True)
        for face in get_parts(constrained_delaunay_triangles(polygon)):
            corners = []
            for x, y in list(face.exterior.coords)[:3]:
                point = (round(x), round(y))
                if point not in index:
                    index[point] = len(points)
                    points.append(point)
                corners.append(index[point])
            a, b, c = (points[i] for i in corners)
            if (b[0]-a[0])*(c[1]-a[1]) > (b[1]-a[1])*(c[0]-a[0]):
                corners.reverse()
            triangles.extend(corners)
    return dict(source=INVENTORY, pixels=list(size), points=[n for xy in points for n in xy], triangles=triangles)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('photograph', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    args.output.write_text(json.dumps(trace(args.photograph), separators=(',', ':')) + '\n')
