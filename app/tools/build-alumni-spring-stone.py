"""Derive the dry Alumni Spring stone from N509FZ's CC BY-SA 4.0 winter photo.

Usage: python build-alumni-spring-stone.py ORIGINAL_JPG OUTPUT_WEBP
Requires NumPy, SciPy and Pillow. The application ships the prebuilt material.
"""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial.transform import Rotation


def build(source, output):
    if sha256(source.read_bytes()).hexdigest() != '34fc5191842d95f53648105af7d7dad1f071d76ebf735f2a4194f47b8a14c7ee':
        raise ValueError('Expected the original 3997 by 2665 December 2023 photograph')
    photo = np.asarray(Image.open(source).convert('RGB'), dtype=np.float32)
    luminance = photo @ np.array([.299, .587, .114], dtype=np.float32)
    size, extent = 1024, 6.4
    axis = ((np.arange(size) + .5) / size - .5) * extent
    x, z = np.meshgrid(axis, axis)
    # Intersect each texel with the fitted dish profile, including its shallow rim.
    radius, depth = 1.77, 1.42
    sections = [(radius + .03, .60), (radius, .592), (radius - .045, .535),
                (radius - .14, .46), (radius * .80, .389), (radius * .52, .309),
                (radius * .19, .277), (.125, .275)]
    y = np.full_like(x, .60)
    for (outer, height), (inner, low) in zip(sections, sections[1:]):
        outer_z = .125 + (outer - .125) * (depth - .125) / (radius - .125)
        inner_z = .125 + (inner - .125) * (depth - .125) / (radius - .125)
        a = np.hypot(x / outer, z / outer_z)
        b = np.hypot(x / inner, z / inner_z)
        inside = (a <= 1.) & (b > 1.)
        amount = np.clip((1. - a) / np.maximum(b - a, 1.e-6), 0., 1.)
        y[inside] = height + (low - height) * amount[inside]
    y[np.hypot(x, z) <= .125] = .275
    # Camera fitted to the outlet, entrance plaque and four facade posts.
    eye = np.array([-.188024935, 6.619666426, -3.125720688])
    rotation = Rotation.from_euler('xyz', [.229778403, -.028389799, -.001491562]).as_matrix()
    vectors = (np.stack((x, y + 4.805149555, -z), -1) - eye) @ rotation.T
    uv = vectors[:, :, :2] / vectors[:, :, 2:3] * [1259.71826, -1259.71826] + [1998.5, 1332.5]
    px, py = uv[:, :, 0], uv[:, :, 1]
    light = map_coordinates(luminance, [py, px], order=1, mode='nearest')
    ring = np.hypot(x / 1.80, z / 1.45)
    # Do not imprint the outlet, the hard rim shadow, surrounding paving or
    # the edge of the photograph. Normalised convolution removes illumination.
    mask = ((px > 5) & (px < 3991) & (py > 5) & (py < 2659) &
            (np.hypot(x, z) > .21) & ((ring < .84) | (ring > 1.17)) &
            (abs(x) < 2.80) & (abs(z) < 2.76) & (light > 55)).astype(float)
    sigma = .20 * size / extent
    weight = gaussian_filter(mask, sigma)
    background = gaussian_filter(light * mask, sigma) / np.maximum(weight, 1.e-5)
    detail = np.clip(np.log(np.maximum(light, 1.) / np.maximum(background, 1.)), -.45, .45)
    # Unseen areas use a mirrored patch of the same exposed basin. Feather
    # joins to the visible surface, without extending shadows into those areas.
    tx = np.abs((x * 1.07 + .34) % 1.3 - .65) - .50
    tz = -np.abs((z * .94 + .18) % 1.17 - .585) - .38
    coords = [(tz / extent + .5) * size - .5, (tx / extent + .5) * size - .5]
    fallback = map_coordinates(detail, coords, order=1, mode='nearest')
    local = gaussian_filter(mask, 3.)
    blend = np.clip((local - .72) / .27, 0., 1.) * np.clip((weight - .19) / .44, 0., 1.)
    signal = fallback * (1. - blend) + detail * blend
    encoded = np.uint8(np.clip(np.rint(128. + signal * 260.), 0., 255.))
    Image.fromarray(encoded).save(output, lossless=True, method=6)


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    build(args.source, args.output)
