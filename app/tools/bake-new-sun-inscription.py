"""Trace the red pigment on the New Sun tablet in the university's June 2025 photograph."""
import argparse
import hashlib
import json
from pathlib import Path

import contourpy
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from shapely import constrained_delaunay_triangles
from shapely.geometry import Polygon


PHOTO_HASH = "d464d7cc2100ecdf3c17ef7a0ac301f8347d6963adf095fb01bf0e183922c927"
SIZE = (652, 300)
# Upper left, lower left, lower right, upper right in the original photograph.
CORNERS = (164, 568, 169, 871, 817, 848, 811, 550)


def bake(photo):
    from scipy.ndimage import gaussian_filter
    if hashlib.sha256(photo.read_bytes()).hexdigest() != PHOTO_HASH:
        raise ValueError("Use the original 1080 by 1267 university tablet photograph")
    scale = 3
    with Image.open(photo) as image:
        rectified = image.convert("RGB").transform(
            (SIZE[0] * scale, SIZE[1] * scale), Image.Transform.QUAD,
            CORNERS, Image.Resampling.BICUBIC,
        )
    red, green, blue = np.asarray(rectified, dtype=float).transpose(2, 0, 1)
    y, x = np.indices(green.shape)
    x, y = (x + .5) / scale, (y + .5) / scale
    text = (y > 42) & (y < 197) & (x > 15) & (x < 610)
    signature = (y > 198) & (y < 247) & (x > 470) & (x < 609)
    pigment = np.minimum.reduce([red - green - 15, red - blue - 13, 98 - green, 109 - blue])
    pigment = gaussian_filter(pigment, .36 * scale)
    pigment[~(text | signature)] = -135
    return outlines(x[0], y[:, 0], pigment)


def outlines(x, y, pigment):
    contours = contourpy.contour_generator(x=x, y=y, z=pigment, fill_type="OuterOffset")
    perimeters, offsets = contours.filled(0, 255)

    points, triangles, indices = [], [], {}
    for boundary, ends in zip(perimeters, offsets):
        rings = [boundary[start:end] for start, end in zip(ends, ends[1:])]
        shape = Polygon(rings[0], rings[1:]).simplify(.23, preserve_topology=True)
        if shape.area < 2.6:
            continue
        for face in constrained_delaunay_triangles(shape).geoms:
            corners = []
            for px, py in list(face.exterior.coords)[:3]:
                point = (round(px, 2), round(py, 2))
                if point not in indices:
                    indices[point] = len(points) // 2
                    points.extend(point)
                corners.append(indices[point])
            if len(set(corners)) == 3:
                triangles.extend(corners)
    return {"size": list(SIZE), "points": points, "triangles": triangles}


def north_tablet(font_file):
    # The northern body has two lines followed by a short signature.
    # The line breaks and glyphs are a typeset reconstruction.
    if hashlib.sha256(font_file.read_bytes()).hexdigest() != "6d2546bb189c732a8ca29af9e22457b152387d158aa459e4ac2ce1e51788b7fb":
        raise ValueError("Use the OFL Ma Shan Zheng regular font")
    plate = Image.new("L", SIZE)
    font = ImageFont.truetype(str(font_file), 120)
    for text, x, y, width, height in [
        ("世界是你们的，也是我们的，", 67, 58, 522, 41),
        ("但是归根结底是你们的。", 44, 120, 471, 42),
        ("毛泽东", 479, 199, 119, 40),
    ]:
        left, top, right, bottom = font.getbbox(text)
        glyphs = Image.new("L", (right-left, bottom-top))
        ImageDraw.Draw(glyphs).text((-left,-top), text, fill=255, font=font)
        plate.paste(glyphs.resize((width,height), Image.Resampling.LANCZOS), (x,y))
    return outlines(np.arange(SIZE[0]), np.arange(SIZE[1]), np.asarray(plate,dtype=float)-100)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="Southern photograph, or northern lettering font")
    parser.add_argument("--north", action="store_true", help="Typeset the northern tablet")
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    args.output.write_text(json.dumps((north_tablet if args.north else bake)(args.source), separators=(",", ":")) + "\n")
