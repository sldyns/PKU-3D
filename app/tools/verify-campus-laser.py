"""Verify the recorded road, sports and water samples against original ICESat-2 ATL03 HDF5 granules."""
import argparse
import json
from pathlib import Path

import numpy as np


def verify_classified_product(filename, survey, frame):
    """Verify the archived ATL03/ATL08 join using its native filtered row indices."""
    import hashlib
    import pyarrow.parquet as parquet

    if hashlib.sha256(filename.read_bytes()).hexdigest() != survey['parquetSHA256']:
        raise ValueError('Unexpected classified photon product')
    cols = ['geometry','height','geoid','quality_ph','atl03_cnf','atl08_class','segment_id','track','pair']
    table = parquet.read_table(filename,columns=cols)
    count = 0
    for record in survey['observations']:
        points = record['points']
        rows = table.take([p[4] for p in points]).to_pylist()
        observed = classified_ground_coordinates(rows, record['extentSegment'], survey['beam'], frame)
        np.testing.assert_allclose(observed, np.asarray(points)[:, :3], rtol=0, atol=.00006)
        count += len(rows)
    return count


def classified_ground_coordinates(rows, segment, beam, frame):
    from shapely import from_wkb

    lon, lat = frame['origin']
    coordinates = []
    for row in rows:
        if (row['segment_id'] != segment or row['track'] != int(beam[2]) or
                row['pair'] != 'lr'.index(beam[3]) or row['quality_ph'] != 0 or
                row['atl03_cnf'] < 3 or row['atl08_class'] != 1):
            raise ValueError(f'Unexpected classification or segment in {segment}')
        pos = from_wkb(row['geometry'])
        coordinates.append([(pos.x-lon)*frame['metresPerLongitudeDegree'],
                            (lat-pos.y)*frame['metresPerLatitudeDegree'],
                            row['height']-row['geoid']])
    return coordinates


def verify_yiyuan_products(directory, survey, frame):
    """Read the classified-product rows used to fit and check the two crossings."""
    import pyarrow.parquet as parquet

    columns = ['geometry','height','geoid','quality_ph','atl03_cnf','atl08_class','segment_id','track','pair']
    refinement = survey['boundedRefinement']
    fitted = refinement['fit']
    checks = survey['holdout']
    def identities(groups):
        return [[g['resource'], g['beam'], g['sourceSegment'], g['parquetRows']] for g in groups]
    if identities(fitted) != identities(survey['fit']) or identities(checks) != refinement['heldOutIdentities']:
        raise ValueError('Crossing group identities disagree with the terrain fit')
    if {g['resource'] for g in fitted} & {g['resource'] for g in checks}:
        raise ValueError('A Yiyuan holdout pass was also used to fit the terrain')
    groups = [*fitted, *checks]
    for granule in sorted({group['resource'] for group in groups}):
        table = parquet.read_table(directory / (granule + '.parquet'), columns=columns)
        for group in (g for g in groups if g['resource'] == granule):
            indices = group['parquetRows']
            if len(set(indices)) != group['n'] or len(indices) != group['n']:
                raise ValueError(f'Unexpected row count for {granule} {group["site"]}')
            rows = table.take(indices).to_pylist()
            observed = classified_ground_coordinates(rows, group['sourceSegment'], group['beam'], frame)
            median = [group['x'], group['z'], group['orthometric']]
            np.testing.assert_allclose(np.median(observed, axis=0), median, rtol=0, atol=.00006)
            if 'points' in group:
                points = group['points']
                np.testing.assert_array_equal([p['row'] for p in points], indices)
                expected = [[p['x'], p['z'], p['orthometricM']] for p in points]
                np.testing.assert_allclose(observed, expected, rtol=0, atol=.00006)
    return sum(g['n'] for g in fitted), sum(g['n'] for g in survey['holdout'])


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
    import h5py

    data = Path(__file__).resolve().parents[1] / 'data'
    survey = json.loads((data / 'campus-laser-controls.json').read_text())
    frame = json.loads((data / 'campus.json').read_text())['frame']
    samples = survey['samples'] + json.loads((data / 'boya-road-survey.json').read_text())['laser']
    samples += survey['shaoyuanRoad']['observations']
    contact = [*survey['hospitalServiceRoad']['passes'],survey['scienceRoad'],survey['nongyuanSouthRoadCheck']]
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
    return len(samples)+sum(len(v['observations']) for v in contact), total


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory', type=Path, nargs='?', help='directory containing the original named ATL03.007 files')
    parser.add_argument('--wusi-product', type=Path, help='the archived 2019 SlideRule classified-photon parquet')
    parser.add_argument('--courier-products', type=Path, help='directory containing the archived passage photon parquets')
    parser.add_argument('--hospital-products', type=Path, help='directory containing the archived hospital service-road photon parquets')
    parser.add_argument('--southeast-product', type=Path, help='the archived Southeast Gate junction photon parquet')
    parser.add_argument('--nongyuan-road-product', type=Path, help='the archived Nongyuan South Road photon parquet')
    parser.add_argument('--science-road-product', type=Path, help='the archived Kexue Road photon parquet')
    parser.add_argument('--yiyuan-products', type=Path, help='directory containing the four archived Yiyuan classified-photon parquets')
    args = parser.parse_args()
    if not any(vars(args).values()):
        parser.error('provide the original ATL03 directory or a classified product (see --help)')
    if args.directory:
        count, photons = verify(args.directory)
        print(f'Verified {count} ATL03 segments and {photons} photons')
    if args.yiyuan_products or args.wusi_product or args.courier_products or args.hospital_products or args.southeast_product or args.science_road_product or args.nongyuan_road_product:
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
        road = survey['hospitalServiceRoad']
        for group, label in ((road['passes'], 'road and shoulder'), (road['railCheck']['passes'], 'railing ground check')):
            count = sum(verify_classified_product(args.hospital_products / (visit['granule'] + '.parquet'), visit, frame)
                        for visit in group)
            print(f'Verified {count} classified hospital photons ({label})')
    if args.southeast_product:
        count=verify_classified_product(args.southeast_product,survey['southeastJunction'],frame)
        print(f'Verified {count} classified Southeast Gate junction photons')
    if args.science_road_product:
        count=verify_classified_product(args.science_road_product,survey['scienceRoad'],frame)
        print(f'Verified {count} classified Kexue Road photons')
    if args.nongyuan_road_product:
        count = verify_classified_product(args.nongyuan_road_product,survey['nongyuanSouthRoadCheck'],frame)
        print(f'Verified {count} check-only Nongyuan South Road photons')
    if args.yiyuan_products:
        road = json.loads((data / 'yiyuan-road-survey.json').read_text())
        fit, holdout = verify_yiyuan_products(args.yiyuan_products, road, frame)
        print(f'Verified {fit} fitted and {holdout} held-out Yiyuan Road photons')
