"""Rebuild the three public shop signs from Nikolai Madlener's PKU Campus Tour.
The inputs are original 3840 × 2160 frames at 285.5, 286.1 and 286.48 seconds.
https://www.youtube.com/watch?v=cTxfMnKBB6I&t=285s
"""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image
from rasterio.features import shapes
from shapely import constrained_delaunay_triangles
from shapely.geometry import shape
from shapely.geometry.polygon import orient


def rectify(image, corners):
    size = (960, 268)
    equations, values = [], []
    for (x, y), (u, v) in zip([(0,0),(960,0),size,(0,268)], corners):
        equations.extend([[x,y,1,0,0,0,-u*x,-u*y], [0,0,0,x,y,1,-v*x,-v*y]])
        values.extend([u,v])
    return image.transform(size, Image.Transform.PERSPECTIVE,
                           np.linalg.solve(equations, values), Image.Resampling.BICUBIC)


def artwork(wide, oblique, close):
    """Trace only the pale ink. The enamel and masonry belong to existing meshes."""
    first = rectify(wide, [(700,656),(1458,894),(1504,1268),(891,1842)])
    studio = rectify(oblique, [(1583,1340),(1812,1209),(1840,1449),(1629,1766)])
    book = rectify(close, [(-1693,-1028),(781,372),(831,753),(-1133,496)])
    lower = rectify(close, [(-2142,395),(834,770),(882,1153),(-2927,2478)])
    result = Image.new('L', (1936,548))
    def piece(source, box, target, threshold=92):
        src = source.crop(tuple(2*v for v in box))
        x,y,w,h = target
        rgb = np.asarray(src.resize((2*w,2*h),Image.Resampling.LANCZOS),dtype=float)
        r,g,b = rgb.transpose(2,0,1)
        mask = (g+.5*b-.67*r > threshold) & (g>94)
        result.paste(Image.fromarray((mask*255).astype('uint8')), (2*x,2*y))
    # A frontal frame preserves the university roundel and the four written
    # characters. The same roundel is visible to the left of the bookstore name.
    wordmark = Path(__file__).resolve().parents[1] / 'assets/references/pku-official-wordmark.png'
    with Image.open(wordmark) as image:
        seal = image.getchannel('A').crop((0,0,240,240)).resize((148,148),Image.Resampling.LANCZOS)
    for x,y in [(55,28),(565,28)]:
        result.paste(seal, (x*2,y*2))
    piece(first, (145,29,440,96), (145,29,295,67))
    piece(first, (389,99,448,122), (389,99,59,23))
    piece(book, (173,23,383,88), (658,23,220,65))
    piece(book, (173,87,378,111), (658,87,219,24))
    piece(book, (394,113,458,130), (891,113,67,17))
    # The studio's square logotype is visible in full in the oblique frame.
    # The adjacent frame resolves its wordmark, English subtitle and arrow.
    piece(studio, (62,29,159,98), (550,169,97,69))
    piece(lower, (208,37,430,75), (655,175,269,40))
    piece(lower, (231,75,417,95), (680,214,221,20))
    piece(lower, (347,103,458,129), (827,241,121,28))
    return result


def mesh(plate):
    ink = (np.asarray(plate) >= 128).astype('uint8')
    points, indices, faces = [], {}, []
    for contour, _ in shapes(ink, mask=ink.astype(bool)):
        polygon = shape(contour).simplify(1.1, preserve_topology=True)
        if polygon.area < 2.5:
            continue
        triangles = list(constrained_delaunay_triangles(polygon).geoms)
        if abs(sum(t.area for t in triangles) - polygon.area) > .01:
            raise ValueError("A letter contour did not triangulate")
        for triangle in triangles:
            for x, y in list(orient(triangle, sign=-1).exterior.coords)[:3]:
                p = (x/2, y/2)
                if p not in indices:
                    indices[p] = len(points) // 2
                    points.extend(p)
                faces.append(indices[p])
    return {'size': [968,274], 'points': points, 'triangles': faces}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ('wide', 'oblique', 'close', 'output'):
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    images = []
    for path in (args.wide, args.oblique, args.close):
        image = Image.open(path).convert('RGB')
        if image.size != (3840,2160):
            raise ValueError(f'Expected the original 2160p frame: {path.name}')
        images.append(image)
    data = mesh(artwork(*images))
    args.output.write_text(json.dumps(data,separators=(',',':')) + '\n')
