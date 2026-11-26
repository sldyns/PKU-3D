"""Recover the five blue characters from the lake-facing Ciji gate photograph."""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image
from rasterio.features import shapes
from scipy.ndimage import binary_propagation
from shapely import constrained_delaunay_triangles, get_parts, simplify
from shapely.geometry import shape

SOURCE = 'https://commons.wikimedia.org/wiki/File:北京慈济寺遗址_2021-06-18.jpg'
DIGEST = '966aa731769e981348782b0d123b65d3d7aa024c0da42985d8376448bbf04848'
WINDOWS = [(1909, 1101, 1968, 1177), (1980, 1102, 2042, 1176), (2049, 1102, 2108, 1175),
           (2118, 1107, 2180, 1172), (2189, 1107, 2244, 1174)]


def trace(photo):
    if hashlib.sha256(photo.read_bytes()).hexdigest() != DIGEST:
        raise ValueError('The mask windows belong to the original 4032 by 3024 photograph')
    x0, y0, x1, y1 = 1907, 1099, 2246, 1178
    with Image.open(photo) as image:
        pixels = np.asarray(image.convert('RGB').crop((x0, y0, x1, y1)), dtype=float)
    red, green, blue = pixels.transpose(2, 0, 1)
    window = np.zeros(red.shape, dtype=bool)
    for left, top, right, bottom in WINDOWS:
        window[top-y0:bottom-y0, left-x0:right-x0] = True
    core = (blue-red > 53) & (blue-green > 27) & (red < 149) & window
    allowed = (blue-red > 29) & (blue-green > 15) & (red < 185) & window
    mask = binary_propagation(core, mask=allowed)
    vertices, faces, seen = [], [], {}
    for item, _ in shapes(mask.astype('uint8'), mask=mask):
        contour = simplify(shape(item), .45, preserve_topology=True)
        if contour.area < 1.8:
            continue
        for tri in get_parts(constrained_delaunay_triangles(contour)):
            for x, y in list(tri.exterior.coords)[:3]:
                point = (round(x), round(y))
                if point not in seen:
                    seen[point] = len(vertices)//2
                    vertices.extend(point)
                faces.append(seen[point])
    return dict(source=SOURCE, attribution='StefanTsingtauer, 2021-06-18', license='CC BY-SA 4.0',
                width=x1-x0, height=y1-y0, xy=vertices, triangles=faces)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('photograph', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    args.output.write_text(json.dumps(trace(args.photograph), ensure_ascii=False, separators=(',', ':'))+'\n')
