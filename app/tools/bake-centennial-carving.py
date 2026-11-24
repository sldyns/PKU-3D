"""Fit a tangent-space stone relief from the two oblique photographs of Centennial Hall."""
import argparse
import hashlib
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps
from scipy.ndimage import gaussian_filter


SIZE = (288, 168)
# Pixel coordinates refer to each original after applying its EXIF orientation.
OBLIQUE = (
    "0b096751e0db8f8b531b2f38bff8038f8dcec7a14fe9ff1eb7c3a7c32016e7ea",
    [(2150.60, 1614.40), (2446.10, 1512.20), (2445.00, 1845.60), (2138.30, 1910.00)],
)
MORNING = (
    "aeca9d3547e3ae912dad489da73db97d4e34a860d533ec771ca21e37a44586fe",
    [(1049.02, 1402.09), (1323.26, 1363.18), (1318.53, 1585.20), (1029.23, 1606.49)],
)


def relief_signal(path, reference):
    checksum, corners = reference
    if hashlib.sha256(path.read_bytes()).hexdigest() != checksum:
        raise ValueError(f"Expected the original photograph for {path.name}")
    width, height = SIZE
    equations, values = [], []
    for (x, y), (u, v) in zip([(0, 0), (width, 0), (width, height), (0, height)], corners):
        equations.extend([[x, y, 1, 0, 0, 0, -u*x, -u*y], [0, 0, 0, x, y, 1, -v*x, -v*y]])
        values.extend((u, v))
    matrix = np.linalg.solve(equations, values)
    with Image.open(path) as original:
        gray = ImageOps.exif_transpose(original).convert("L")
        panel = gray.transform(SIZE, Image.Transform.PERSPECTIVE, matrix, Image.Resampling.BICUBIC)
    luminance = np.log(np.maximum(np.asarray(panel, dtype=float)/255, .05))
    signal = luminance - gaussian_filter(luminance, 6)
    return np.clip(signal / np.percentile(np.abs(signal), 90), -3, 3)


def carve(oblique, morning):
    width, height = SIZE
    signals = np.stack([relief_signal(oblique, OBLIQUE), relief_signal(morning, MORNING)])
    # Light projected onto the right and up axes of the southeast facade. The
    # scale is a visual fit. Photograph brightness alone cannot measure depth.
    directions = [[-.27, .82], [.65, .48]]
    slopes = np.linalg.solve(directions, signals.reshape(2, -1)).reshape(2, height, width)
    pad = 24
    right, up = [np.pad(field, pad, mode="reflect") for field in slopes]
    kx = (2*np.pi*np.fft.rfftfreq(right.shape[1]))[None, :]
    ky = (2*np.pi*np.fft.fftfreq(right.shape[0]))[:, None]
    # Fit a continuous shallow surface. Reflection padding and damping avoid
    # wrapping one side of the frame into the other or bending the whole slab.
    spectrum = (1j*kx*np.fft.rfft2(right) - 1j*ky*np.fft.rfft2(up)) / (kx*kx + ky*ky + .014)
    relief = np.fft.irfft2(spectrum, s=right.shape, axes=(0, 1))[pad:-pad, pad:-pad]
    down_slope, right_slope = np.gradient(relief)
    normals = .48*(.65*slopes + .35*np.stack([-right_slope, down_slope]))
    cavity = np.maximum(0, gaussian_filter(relief, 1.6)-relief) + .35*np.maximum(0, gaussian_filter(relief, 5)-relief)
    stone = 1 - np.clip(cavity/np.percentile(cavity, 99.3), 0, 1)
    result = np.empty((height, width, 3), np.uint8)
    result[:, :, :2] = np.rint(128 + (127/1.7)*np.clip(normals, -1.7, 1.7).transpose(1, 2, 0))
    result[:, :, 2] = np.rint(255*stone)
    return Image.fromarray(result)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("oblique_2011", type=Path)
    parser.add_argument("morning_2012", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    carve(args.oblique_2011, args.morning_2012).save(args.output, optimize=True)
