"""Fit the west-bank Weiming Stone to photograph 11 from the 16 November 2026 walk."""
import argparse
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image
from rasterio.features import shapes
from scipy.ndimage import binary_closing
from scipy.spatial import Delaunay
from shapely import constrained_delaunay_triangles, union_all
from shapely.geometry import Point, Polygon, shape
from shapely.geometry.polygon import orient


# Pixel coordinates in the upright 2000 by 2668 photograph.
OUTLINE = [
    (784, 1810), (810, 1741), (846, 1668), (912, 1586), (947, 1544), (1004, 1477),
    (1043, 1411), (1075, 1379), (1106, 1368), (1122, 1371), (1175, 1341), (1209, 1307),
    (1227, 1296), (1241, 1274), (1254, 1267), (1265, 1275), (1279, 1266), (1293, 1278),
    (1306, 1276), (1334, 1293), (1365, 1325), (1394, 1348), (1400, 1380), (1408, 1441),
    (1425, 1517), (1442, 1562), (1447, 1638), (1466, 1719), (1476, 1793), (1480, 1877),
    (1491, 1940), (1487, 2039), (1489, 2125), (1497, 2232), (1512, 2313), (1504, 2444),
    (1498, 2487), (1458, 2490), (1374, 2492), (1280, 2485), (1198, 2490), (1111, 2511),
    (1041, 2507), (982, 2463), (919, 2397), (882, 2318), (874, 2170), (849, 2071),
    (838, 2012), (842, 1958), (818, 1878),
]
FACE_CONTROLS = [
    (900, 1770), (975, 1590), (1070, 1490), (1160, 1430), (1200, 1385), (1272, 1342),
    (1390, 1510), (1004, 1805), (1070, 1710), (1161, 1602), (1250, 1500), (1360, 1700),
    (1149, 1830), (1270, 1820), (910, 1960), (1030, 1930), (1140, 2025), (1300, 2030),
    (1400, 1930), (984, 2120), (1070, 2208), (1200, 2260), (1330, 2250), (1410, 2160),
    (944, 2310), (1060, 2400), (1188, 2395), (1320, 2381), (1430, 2380),
]


def pigment_area(mask, min_pixels, tolerance, outline):
    pieces = []
    closed = binary_closing(mask, iterations=1)
    for boundary, _ in shapes(closed.astype("uint8"), mask=closed):
        found = shape(boundary).buffer(0)
        for polygon in getattr(found, "geoms", [found]):
            if polygon.area >= min_pixels:
                pieces.append(polygon.simplify(tolerance, preserve_topology=True))
    return union_all(pieces).intersection(outline)


def polygons(geometry):
    if geometry.is_empty:
        return
    if geometry.geom_type == "Polygon":
        yield geometry
    elif hasattr(geometry, "geoms"):
        for child in geometry.geoms:
            yield from polygons(child)


def face_depth(x, y):
    # The single front photograph constrains the silhouette and ridge locations.
    # Their depth and the taper into the back are fitted in model metres.
    return (.348 + .028 * math.sin((x - 750) / 180) * math.cos((y - 1220) / 210)
            + .023 * math.sin((x + y) / 182) - .064 * ((x - 1150) / 500) ** 2)


def bake(photo):
    with Image.open(photo) as image:
        if image.size != (2000, 2668):
            raise ValueError("The registration uses the upright 2000 by 2668 original")
        red, green, blue = np.asarray(image.convert("RGB"), dtype=np.int16).transpose(2, 0, 1)
    y, x = np.indices(green.shape)
    outline = Polygon(OUTLINE)
    letters = (red > green + 15) & (red > blue + 8) & (red > 23)
    signature = (red > green + 9) & (red > blue + 5) & (red > 24)
    ink = pigment_area(letters & (x > 1119) & (x < 1363) & (y > 1510) & (y < 2249), 11, 1.1, outline)
    seal = pigment_area(signature & (x > 1007) & (x < 1049) & (y > 1901) & (y < 2045), 3, .73, outline)
    if ink.is_empty or seal.is_empty:
        raise ValueError("The registered face is missing its lettering or the small side mark")
    pigment = union_all([ink, seal])
    lip = pigment.buffer(1.9, join_style="bevel").simplify(.38, preserve_topology=True)
    bank = lip.difference(pigment)

    points, indices = [], {}
    faces = {"body": [], "ink": [], "seal": []}

    def point(px, py, depth):
        xyz = ((px - 1121) * .00235, (2500 - py) * .002245, depth)
        coords = tuple(round(value * 10000) for value in xyz)
        if coords not in indices:
            indices[coords] = len(points) // 3
            points.extend(coords)
        return indices[coords]

    def triangle(group, corners):
        if len(set(corners)) == 3:
            faces[group].extend(corners)

    controls = OUTLINE + [p for p in FACE_CONTROLS if outline.contains(Point(p))]
    for tri in Delaunay(controls).simplices:
        corners = [controls[i] for i in tri]
        facet = Polygon(corners).intersection(outline)
        if facet.is_empty:
            continue
        a, b, c = np.linalg.solve([[x, y, 1] for x, y in corners],
                                  [face_depth(x, y) for x, y in corners])
        surfaces = [("body", facet.difference(lip)), ("groove", facet.intersection(bank)),
                    ("ink", facet.intersection(ink)), ("seal", facet.intersection(seal))]
        for name, clipped in surfaces:
            for patch in polygons(clipped):
                if patch.area < 1e-7:
                    continue
                for face in constrained_delaunay_triangles(patch).geoms:
                    if face.area < 1e-6:
                        continue
                    corner_ids = []
                    for px, py in list(orient(face, sign=-1).exterior.coords)[:3]:
                        cut = 0
                        if name in ("ink", "seal"):
                            cut = .005
                        elif name == "groove":
                            cut = .005 * max(0, min(1, 1 - pigment.distance(Point(px, py)) / 1.9))
                        corner_ids.append(point(px, py, a * px + b * py + c - cut))
                    triangle("body" if name == "groove" else name, corner_ids)

    # The narrow front arris expands at the shoulder and tapers into the back.
    rings = [[] for _ in range(4)]
    for i, (px, py) in enumerate(OUTLINE):
        angle = i / len(OUTLINE) * math.tau
        roughness = math.cos(angle * 13) * .008
        profiles = [
            (px, py, face_depth(px, py)),
            (1121 + (px - 1121) * 1.062 - 17, 2500 - (2500 - py) * 1.007,
             .12 + .032 * math.cos(angle * 3) + roughness),
            (1121 + (px - 1121) * 1.015 - 2, 2500 - (2500 - py) * .97,
             -.285 + .028 * math.sin(angle * 2.4) + roughness),
            (1121 + (px - 1121) * .80, 2500 - (2500 - py) * .895, -.462 + roughness),
        ]
        for ring, profile in zip(rings, profiles):
            ring.append(profile)
    # Register each ring consecutively, in the same order as the source mesh.
    rings = [[point(*vertex) for vertex in ring] for ring in rings]
    for j in range(len(OUTLINE)):
        i = (j + 1) % len(OUTLINE)
        for front, back in zip(rings, rings[1:]):
            triangle("body", [front[j], front[i], back[i]])
            triangle("body", [front[j], back[i], back[j]])
        triangle("body", [rings[-1][j], rings[-1][i], point(1121, 1890, -.486)])
    return {"unitsPerMetre": 10000, "points": points, **faces}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("photo", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    args.output.write_text(json.dumps(bake(args.photo), separators=(",", ":")) + "\n")
