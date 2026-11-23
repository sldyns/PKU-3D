"""Repack the five CC0 source maps listed in docs/SOURCES.md. Optional authoring tool.
Normal and offline site builds read the checked-in WebP textures directly.
"""
import argparse
import hashlib
import io
from pathlib import Path

import numpy as np
from PIL import Image

SOURCES = {
    'kloofendal_48d_partly_cloudy_puresky.hdr': '5244534e9cf5b606f2ff513aa00ddb161b0a4826ffd88a0d3bd03ac29247d198',
    'kloofendal_overcast_puresky.hdr': '312b1b04b7f10057a4f1418abc59d1166c8933cc93fc72051502edaf8d6b2fcd',
    'grey_plaster-height.png': '3c768d0c9f7a915bc5e9a62a3a56f2dee3dc327cc23ca2f9c4f67b311ca5ad92',
    'concrete_floor_02-height.png': 'fa420e54ec6c2f28071baf2b4e544ce070202fc4fa37ea173055d0e3c69942ee',
    'wood_table_001-height.png': '9f04e6d839449418b8e4308f2e9b577c8c3d5c3bb2a26310eadc8f66658bf836',
}

def source(folder, name):
    data = (folder / name).read_bytes()
    if hashlib.sha256(data).hexdigest() != SOURCES[name]:
        raise ValueError(f'Unexpected source content for {name}')
    return io.BytesIO(data)

def upper_sky(stream):
    # Radiance RGBE, individually RLE-encoded scanlines. Keep the full upper hemisphere.
    while stream.readline().strip():
        pass
    if stream.readline().strip() != b'-Y 1024 +X 2048':
        raise ValueError('Expected the 2K Radiance panorama')
    width, rows = 2048, 512
    rgbe = np.empty((rows, width, 4), dtype=np.uint8)
    for row in rgbe:
        if stream.read(4) != bytes([2, 2, width >> 8, width & 255]):
            raise ValueError('Invalid RGBE scanline')
        for channel in range(4):
            pos = 0
            while pos < width:
                count = stream.read(1)[0]
                if count > 128:
                    count -= 128
                    values = stream.read(1)[0]
                else:
                    values = np.frombuffer(stream.read(count), dtype=np.uint8)
                if not count or pos + count > width:
                    raise ValueError('Invalid RGBE run')
                row[pos:pos+count, channel] = values
                pos += count
    return np.ldexp(rgbe[:, :, :3].astype(np.float32) + .5, rgbe[:, :, 3:4].astype(int) - 136)

def cloud_field(folder):
    clear, overcast = [upper_sky(source(folder, name)) for name in list(SOURCES)[:2]]
    rgb_weights = np.array([.213, .715, .072])
    light = clear @ rgb_weights
    # Blue to grey chromaticity distinguishes photographed cloud from clear sky.
    ratio = clear[:, :, 0] / clear[:, :, 2].clip(.001)
    blue = np.percentile(ratio, 9, axis=1, keepdims=True)
    coverage = np.clip((ratio - blue - .022) / np.maximum(.20, 1.04-blue), 0, 1)
    diffuse = np.percentile(light, 35, axis=1, keepdims=True)
    structure = np.clip(.47 + .23*np.log2(np.maximum(.02,light/diffuse)), .02, 1)
    # The scene supplies its own moving sun. Fill the photographed disc and its
    # immediate halo from neighbouring cloud, including at the panorama seam.
    y, x = np.unravel_index(light.argmax(), light.shape)
    dy, dx = np.ogrid[:light.shape[0], :light.shape[1]]
    dx = (dx - x + 1024) % 2048 - 1024
    radius = np.hypot(dx*np.sin((y+.5)*np.pi/1024), dy-y)
    blend = np.clip((32-radius)/17, 0, 1)
    blend = blend*blend*(3-2*blend)
    for field in [coverage, structure]:
        field[:] = field*(1-blend) + .5*(np.roll(field,66,axis=1)+np.roll(field,-66,axis=1))*blend
    grey = overcast @ rgb_weights
    middle = np.median(grey, axis=1, keepdims=True)
    cover = np.clip(.5+.40*np.log2(np.maximum(.02, grey/middle)),0,1)
    return np.stack([coverage,structure,cover],axis=2)

def surface_field(folder):
    # Separate the large baked relief from surface grain. All blurs are periodic,
    # so a tile joins its neighbours at every mip level.
    channels = []
    for name in list(SOURCES)[2:]:
        raw = np.asarray(Image.open(source(folder, name)), dtype=np.float64)
        if raw.ndim == 3:
            raw = raw[:, :, 0]
        h, w = raw.shape
        fy = np.fft.fftfreq(h)[:,None]
        fx = np.fft.rfftfreq(w)[None,:]
        low = np.exp(-2*np.pi**2*32**2*(fx*fx+fy*fy))
        fine = raw-np.fft.irfft2(np.fft.rfft2(raw)*low,s=raw.shape,axes=(0,1))
        scale = max(1.,np.percentile(np.abs(fine),98))
        channels.append(np.clip(.5+.42*fine/scale,0,1))
    return np.stack(channels,axis=2)

def wave_field():
    """Two periodic wave-height spectra; store both world-space slopes."""
    size = 256
    fz = np.fft.fftfreq(size)[:, None] * size
    fx = np.fft.rfftfreq(size)[None, :] * size
    radial = np.hypot(fx, fz)
    channels = []
    for seed, peak, width, direction in [(617, 5.2, .60, .32), (1021, 10., .52, -.38)]:
        rng = np.random.default_rng(seed)
        spectral_noise = np.fft.rfft2(rng.standard_normal((size, size)))
        alignment = (fx*np.cos(direction) + fz*np.sin(direction)) / np.maximum(1., radial)
        power = np.exp(-.5*(np.log(np.maximum(.1,radial)/peak)/width)**2)
        # Limit the highest slope energy to wavelengths resolvable in the map.
        height = spectral_noise * power*(.24+.76*alignment**2)/np.maximum(1.,radial)**1.5
        slopes = [np.fft.irfft2(1j*axis*height,s=(size,size),axes=(0,1)) for axis in (fx,fz)]
        scale = np.sqrt(np.mean(np.square(slopes)))
        channels.extend([np.clip(.5 + slope/(7.5*scale), 0, 1) for slope in slopes])
    return np.stack(channels, axis=2)

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('sources',type=Path)
    parser.add_argument('--out',type=Path,default=Path(__file__).resolve().parents[1]/'assets/appearance')
    args = parser.parse_args()
    args.out.mkdir(exist_ok=True,parents=True)
    for name, build in [('cloud-field',cloud_field),('surface-relief',surface_field)]:
        data = np.uint8(np.rint(build(args.sources)*255))
        Image.fromarray(data).save(args.out/(name+'.webp'), lossless=True, method=6)
    Image.fromarray(np.uint8(np.rint(wave_field()*255))).save(args.out/'wave-slope.png', optimize=True)
