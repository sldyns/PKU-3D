"""Verify the recorded road, sports and water samples against original ICESat-2 ATL03 HDF5 granules."""
import argparse
import json
from pathlib import Path

import h5py
import numpy as np


def verify_classified_product(filename, survey, frame):
    """Verify the archived ATL03/ATL08 join using its native filtered row indices."""
    import hashlib
    import pyarrow.parquet as parquet
    from shapely import from_wkb

    if hashlib.sha256(filename.read_bytes()).hexdigest() != survey['parquetSHA256']:
        raise ValueError('Unexpected classified photon product')
    cols = ['geometry','height','geoid','quality_ph','atl03_cnf','atl08_class','segment_id','track','pair']
    table = parquet.read_table(filename,columns=cols)
    lon,lat = frame['origin']
    track = int(survey['beam'][2])
    pair = 'lr'.index(survey['beam'][3])
    count = 0
    for record in survey['observations']:
        rows = table.take([p[4] for p in record['points']]).to_pylist()
        for (x,z,h,*_),row in zip(record['points'],rows):
            if (row['segment_id']!=record['extentSegment'] or row['track']!=track or row['pair']!=pair or
                    row['quality_ph']!=0 or row['atl03_cnf']<3 or row['atl08_class']!=1):
                raise ValueError(f"Unexpected classification or segment in {record['extentSegment']}")
            pos = from_wkb(row['geometry'])
            observed = [(pos.x-lon)*frame['metresPerLongitudeDegree'],
                        (lat-pos.y)*frame['metresPerLatitudeDegree'],row['height']-row['geoid']]
            np.testing.assert_allclose(observed,[x,z,h],rtol=0,atol=.00006)
            count += 1
    return count


def verify_ground_rows(beam, visit, frame):
    """Check per-photon coordinates, geoid, flags and zero-based ATL03 row numbers."""
    lon,lat=frame['origin']
    geo=beam['geolocation']
    ids=np.asarray(geo['segment_id'])
    count=0
    for record in visit['observations']:
        segment=record['extentSegment'];i=int(np.searchsorted(ids,segment))
        if i>=len(ids) or int(ids[i])!=segment:
            raise ValueError(f'Missing {visit["granule"]} segment {segment}')
        start=int(geo['ph_index_beg'][i])-1
        end=start+int(geo['segment_ph_cnt'][i])
        points=np.asarray(record['points'])
        rows=points[:,5].astype(np.int64)
        if np.any(np.diff(rows)<=0) or rows[0]<start or rows[-1]>=end:
            raise ValueError(f'Unexpected raw ground row in {segment}')
        photons=beam['heights']
        np.testing.assert_array_equal(photons['quality_ph'][rows],0)
        np.testing.assert_array_equal(photons['signal_conf_ph'][rows,0],points[:,6])
        observed=np.column_stack(((photons['lon_ph'][rows]-lon)*frame['metresPerLongitudeDegree'],
                                  (lat-photons['lat_ph'][rows])*frame['metresPerLatitudeDegree'],
                                  photons['h_ph'][rows]-beam['geophys_corr']['geoid'][i]))
        np.testing.assert_allclose(observed,points[:,:3],rtol=0,atol=.00006)
        count+=len(rows)
    return count


def verify(directory):
    data = Path(__file__).resolve().parents[1] / 'data'
    survey = json.loads((data / 'campus-laser-controls.json').read_text())
    frame = json.loads((data / 'campus.json').read_text())['frame']
    samples = survey['samples'] + json.loads((data / 'boya-road-survey.json').read_text())['laser']
    samples += survey['shaoyuanRoad']['observations']
    contact = [*survey['hospitalServiceRoad']['passes'],survey['scienceRoad']]
    total = 0
    for granule in sorted({s['granule'] for s in samples}|{v['granule'] for v in contact}):
        with h5py.File(directory / granule, 'r') as source:
            for visit in (v for v in contact if v['granule']==granule):
                total+=verify_ground_rows(source[visit['beam']],visit,frame)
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
    return len(samples)+sum(len(v['observations']) for v in contact.values()), total


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory', type=Path, nargs='?', help='directory containing the original named ATL03.007 files')
    parser.add_argument('--wusi-product', type=Path, help='the archived 2019 SlideRule classified-photon parquet')
    parser.add_argument('--courier-products', type=Path, help='directory containing the archived passage photon parquets')
    parser.add_argument('--hospital-products', type=Path, help='directory containing the archived hospital service-road photon parquets')
    parser.add_argument('--southeast-product', type=Path, help='the archived Southeast Gate junction photon parquet')
    parser.add_argument('--science-road-product', type=Path, help='the archived Kexue Road photon parquet')
    args = parser.parse_args()
    if not args.directory and not args.wusi_product and not args.courier_products and not args.hospital_products and not args.southeast_product and not args.science_road_product:
        parser.error('provide an ATL03 directory, --wusi-product, --courier-products, --hospital-products, --southeast-product or --science-road-product')
    if args.directory:
        count, photons = verify(args.directory)
        print(f'Verified {count} ATL03 segments and {photons} photons')
    if args.wusi_product or args.courier_products or args.hospital_products or args.southeast_product or args.science_road_product:
        data = Path(__file__).resolve().parents[1] / 'data'
        survey = json.loads((data/'campus-laser-controls.json').read_text())
        frame = json.loads((data/'campus.json').read_text())['frame']
    if args.wusi_product:
        count = verify_classified_product(args.wusi_product,survey['wusiRoad'],frame)
        print(f'Verified {count} classified Wusi Road photons')
    if args.courier_products:
        count = sum(verify_classified_product(args.courier_products/(visit['granule']+'.parquet'),visit,frame)
                    for visit in survey['courierPassage']['passes'])
        print(f'Verified {count} classified Residence 23 passage photons')
    if args.hospital_products:
        count=sum(verify_classified_product(args.hospital_products/(visit['granule']+'.parquet'),visit,frame)
                  for visit in survey['hospitalServiceRoad']['passes'])
        print(f'Verified {count} classified hospital service-road photons')
    if args.southeast_product:
        count=verify_classified_product(args.southeast_product,survey['southeastJunction'],frame)
        print(f'Verified {count} classified Southeast Gate junction photons')
    if args.science_road_product:
        count=verify_classified_product(args.science_road_product,survey['scienceRoad'],frame)
        print(f'Verified {count} classified Kexue Road photons')
