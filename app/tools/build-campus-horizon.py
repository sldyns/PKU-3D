"""Derive a regional horizon from six Copernicus GLO-90 point rasters.
Usage: python build-campus-horizon.py DIRECTORY_CONTAINING_GEOTIFFS
See docs/SOURCES.md and DATA_LICENSE.md for the source and redistribution terms.
"""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image

TILES = {
    (39,115): '483c2e84356f8e441bbc4921e1e48508cfda89521080d4fd59bb26ab5ab1f6bf',
    (39,116): 'a712db2d9020d2dacf8df3db523a6ca5d85c4950da7b27f3fac1217f8a7fbdc7',
    (39,117): '9f22ac3571ef741d37b2d343a4240fb90fb0d6a4ec2b2871d087c13c833b88a2',
    (40,115): 'fd3559ed3feca2f3b0c7d1f40e04528ab5b2522fd7c29d72e452413bd1754f5d',
    (40,116): '7321ef1d9d4ea4aa9856ca9cda849a14170d13c079983582ba5e0dc2011b8c4b',
    (40,117): '46badddfca4e175027bc1e3d1865ad07b16dd132262b3f8d6f885c35ff40ccaf',
}
APP = Path(__file__).resolve().parents[1]

def mosaic(folder):
    raster = np.empty((2400,3600),dtype=np.float32)
    for (lat,lon),digest in TILES.items():
        name = f'Copernicus_DSM_COG_30_N{lat}_00_E{lon}_00_DEM.tif'
        path = folder / name
        if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
            raise ValueError(f'Unexpected contents of {name}')
        with Image.open(path) as tile:
            if tile.size != (1200,1200) or tile.tag_v2[33922][3:5] != (lon,lat+1):
                raise ValueError(f'Unexpected registration in {name}')
            x,y = (lon-115)*1200,(40-lat)*1200
            raster[y:y+1200,x:x+1200] = np.asarray(tile)
    return raster

def elevation(raster,lat,lon):
    x,y = (lon-115)*1200,(41-lat)*1200
    if np.any(x<0) or np.any(y<0) or np.any(x>=3599) or np.any(y>=2399):
        raise ValueError('A ray is outside the source mosaic')
    ix,iy = x.astype(int),y.astype(int)
    dx,dy = x-ix,y-iy
    return ((1-dy)*((1-dx)*raster[iy,ix]+dx*raster[iy,ix+1])
            +dy*((1-dx)*raster[iy+1,ix]+dx*raster[iy+1,ix+1]))

def build(folder):
    raster = mosaic(folder)
    lon,lat = json.loads((APP/'data/campus.json').read_text())['frame']['origin']
    # A nearby low quantile avoids putting the reference observer on a DSM roof.
    offsets = np.arange(-2,3)/1200
    base = np.percentile(elevation(raster,lat+offsets[:,None],lon+offsets[None,:]),15)
    earth = 6371000.
    distance = np.arange(4000.,100001.,90.)
    arc = distance/earth
    az = ((np.arange(2048)+.5)*2*np.pi/2048)[:,None]
    lat0,lon0 = np.radians([lat,lon])
    lat1 = np.arcsin(np.sin(lat0)*np.cos(arc)+np.cos(lat0)*np.sin(arc)*np.cos(az))
    lon1 = lon0+np.arctan2(np.sin(az)*np.sin(arc)*np.cos(lat0),np.cos(arc)-np.sin(lat0)*np.sin(lat1))
    lat_deg,lon_deg = np.degrees(lat1),np.degrees(lon1)
    heights = elevation(raster,lat_deg,lon_deg)
    # Smooth the transition from urban DSM returns to regional terrain. The
    # immediate campus remains rendered from its own buildings and ground.
    weight = np.clip((heights-base-45.)/115.,0.,1.)
    weight *= weight*(3.-2.*weight)
    heights = base + (heights-base)*weight
    relative = (earth+heights)*np.cos(arc)-(earth+base)
    horizontal = (earth+heights)*np.sin(arc)
    # Use a 420 m baseline for regional slope, avoiding trees and roofs in shade.
    step = np.degrees(210./earth)
    step_lon = step/np.cos(lat1)
    east = (elevation(raster,lat_deg,lon_deg+step_lon)-elevation(raster,lat_deg,lon_deg-step_lon))/420.
    north = (elevation(raster,lat_deg+step,lon_deg)-elevation(raster,lat_deg-step,lon_deg))/420.
    profiles = []
    count = len(az)
    for eye in (0,50,200,600):
        angle = np.arctan2(relative-eye,horizontal)
        higher = np.maximum.accumulate(angle,axis=1)
        # Row zero contains the continuous skyline; later rows contain the
        # first geographic intersection in each altitude bin, ordered bottom-up.
        sky = np.clip(higher[:,-1]/.16,0,1)
        rows = [np.stack([sky,sky,sky],axis=1)]
        elevations = -.055 + np.arange(96)*(.135/95)
        indices = np.stack([np.searchsorted(ray,elevations) for ray in higher])
        # Above a ridge, extrude its top sample for accurate filtered edges.
        peak = angle.argmax(axis=1)
        indices = np.where(indices==len(distance),peak[:,None],indices)
        lane = np.arange(count)[:,None]
        fields = np.stack([np.sqrt(distance[indices]/100000.),
                           .5+.5*np.clip(east[lane,indices]*weight[lane,indices],-1,1),
                           .5+.5*np.clip(north[lane,indices]*weight[lane,indices],-1,1)],axis=2)
        rows.extend(fields.transpose(1,0,2))
        profiles.extend(rows)
    return np.uint8(np.rint(255*np.stack(profiles)))

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source_directory',type=Path)
    parser.add_argument('--out',type=Path,default=APP/'assets/appearance/beijing-horizon.png')
    args = parser.parse_args()
    Image.fromarray(build(args.source_directory)).save(args.out,optimize=True)
