"""Rebuild the lettering on the three plaques beside the New Sun stairs."""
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


def checked_font(path, checksum, size):
    if hashlib.sha256(path.read_bytes()).hexdigest() != checksum:
        raise ValueError(f"Unexpected font file: {path.name}")
    return ImageFont.truetype(str(path), size)


def artwork(brush, sans, seal):
    plate = Image.new('L', (968, 274))
    field = ImageDraw.Draw(plate)

    def lettering(text, font, x, y, w, h):
        left, top, right, bottom = font.getbbox(text)
        glyphs = Image.new('L', (right-left, bottom-top))
        ImageDraw.Draw(glyphs).text((-left, -top), text, font=font, fill=255)
        plate.paste(glyphs.resize((w, h), Image.Resampling.LANCZOS), (x, y))

    # The separate upper plaques carry the university seal. Reuse the mark
    # from the project's official wordmark, keeping its circular proportions.
    for x, y, size in [(27, 30, 77), (510, 27, 76)]:
        plate.paste(seal.resize((size, size), Image.Resampling.LANCZOS), (x, y))
    lettering('北大文创', brush, 131, 30, 269, 64)
    lettering('B203', sans, 390, 101, 44, 15)
    lettering('北大书店', brush, 611, 17, 251, 58)
    lettering('PKU BOOKSTORE', sans, 611, 84, 240, 18)
    lettering('经典瞬间照相馆', sans, 604, 184, 322, 49)
    # A plain camera pictogram identifies the third plaque at this scale.
    field.rounded_rectangle((513, 180, 582, 236), radius=5, outline=255, width=5)
    field.line([(519, 181), (525, 173), (546, 173), (552, 181)], fill=255, width=4)
    field.ellipse((536, 190, 567, 222), outline=255, width=4)
    return plate


def mesh(plate):
    ink = (np.asarray(plate) >= 128).astype('uint8')
    points, indices, faces = [], {}, []
    for contour, _ in shapes(ink, mask=ink.astype(bool)):
        polygon = shape(contour).simplify(.75, preserve_topology=True)
        if polygon.area < 2:
            continue
        triangles = list(constrained_delaunay_triangles(polygon).geoms)
        if abs(sum(t.area for t in triangles) - polygon.area) > .01:
            raise ValueError("A letter contour did not triangulate")
        for triangle in triangles:
            for x, y in list(orient(triangle, sign=-1).exterior.coords)[:3]:
                p = (round(x), round(y))
                if p not in indices:
                    indices[p] = len(points) // 2
                    points.extend(p)
                faces.append(indices[p])
    return {'size': list(plate.size), 'points': points, 'triangles': faces}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ('brush', 'sans', 'output'):
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    brush = checked_font(args.brush, '6d2546bb189c732a8ca29af9e22457b152387d158aa459e4ac2ce1e51788b7fb', 160)
    sans = checked_font(args.sans, 'a3041811a78c361b1de50f953c805e0244951c21c5bd412f7232ef0d899af0da', 160)
    sans.set_variation_by_axes([550])
    wordmark = Path(__file__).resolve().parents[1] / 'assets/references/pku-official-wordmark.png'
    with Image.open(wordmark) as image:
        seal = image.getchannel('A').crop((0, 0, 240, 240))
    data = mesh(artwork(brush, sans, seal))
    args.output.write_text(json.dumps(data, separators=(',', ':')) + '\n')
