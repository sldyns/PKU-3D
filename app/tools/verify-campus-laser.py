"""Verify the recorded road, sports and water samples against original ICESat-2 ATL03 HDF5 granules."""
import argparse
import json
from pathlib import Path

import h5py
import numpy as np


def verify(directory):
    data = Path(__file__).resolve().parents[1] / 'data'
    survey = json.loads((data / 'campus-laser-controls.json').read_text())
    frame = json.loads((data / 'campus.json').read_text())['frame']
    samples = survey['samples'] + json.loads((data / 'boya-road-survey.json').read_text())['laser']
    samples += survey['shaoyuanRoad']['observations']
    total = 0
    for granule in sorted({s['granule'] for s in samples}):
        with h5py.File(directory / granule, 'r') as source:
            for sample in (s for s in samples if s['granule'] == granule):
                beam = source[sample['beam']]
                geo = beam['geolocation']
                segment = sample['segment']
                i = int(np.searchsorted(geo['segment_id'][:], segment))
                if i >= len(geo['segment_id']) or geo['segment_id'][i] != segment:
                    raise ValueError(f'Missing {granule} {beam.name} segment {segment}')
                start = int(geo['ph_index_beg'][i]) - 1
                end = start + int(geo['segment_ph_cnt'][i])
                rows = np.concatenate([np.arange(a, b+1) for a, b in sample['ranges']])
                if len(rows) != sample['photons'] or not np.all(np.diff(rows)>0) or rows[0]<start or rows[-1]>=end:
                    raise ValueError(f'Invalid photon ranges for {granule} segment {segment}')
                photons = beam['heights']
                confidence = photons['signal_conf_ph'][rows,0]
                if sample['role'] in ('seasonal-water', 'winter-lake-check'):
                    confidence = np.maximum(confidence, photons['signal_conf_ph'][rows,4])
                minimum = sample.get('minimumSignalConfidence',survey['method']['minimumSignalConfidence'])
                if np.any(photons['quality_ph'][rows] != 0) or np.any(confidence < minimum):
                    raise ValueError(f'Signal flags disagree for {granule} segment {segment}')
                ellipsoid = photons['h_ph'][rows].astype(float)
                geoid = float(beam['geophys_corr/geoid'][i])
                lon, lat = frame['origin']
                x = (photons['lon_ph'][rows]-lon)*frame['metresPerLongitudeDegree']
                z = (lat-photons['lat_ph'][rows])*frame['metresPerLatitudeDegree']
                observed = [np.median(ellipsoid), geoid, *np.percentile(ellipsoid-geoid,[10,25,50,75,90])]
                recorded = [sample[k] for k in ('ellipsoid','geoid','q10','q25','egm2008','q75','q90')]
                np.testing.assert_allclose(observed,recorded,rtol=0,atol=.000051)
                np.testing.assert_allclose([np.median(x),np.median(z)],[sample['x'],sample['z']],rtol=0,atol=.00051)
                np.testing.assert_allclose(np.hypot(np.ptp(x),np.ptp(z)),sample['span'],rtol=0,atol=.0051)
                total += len(rows)
    return len(samples), total


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory', type=Path, help='directory containing the original named ATL03.007 files')
    count, photons = verify(parser.parse_args().directory)
    print(f'Verified {count} segments and {photons} photons')
