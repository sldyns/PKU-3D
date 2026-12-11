"""Group existing, checksum-pinned compressed chunks without changing a byte."""
import base64
import gzip
import hashlib
from pathlib import Path
import re
import subprocess
import json

MAX_PART_BYTES = 32 * 1024 * 1024
CODEC = 'gzip-meshopt-attributes-v1'
DELTA_CODECS = {'gzip-u32x8-zigzag-v1': (4, 8), 'gzip-u32-zigzag-v1': (4, 1), 'gzip-u16-zigzag-v1': (2, 1)}


def rebuilt_chunk_pins(manifest, directory, archive_pins, archived_manifest):
    """Bind new scene-collector output to its ordered bytes and classic transport."""
    new = {}
    for chunk in manifest['chunks']:
        name, fallback = chunk['file'], chunk['fallback']
        if name in archive_pins and fallback in archive_pins:
            continue
        if archived_manifest or name in archive_pins or fallback in archive_pins:
            raise ValueError('Incomplete archived scene chunk pins: ' + name)
        key = chunk['key']
        if (not re.fullmatch(r'[a-f0-9]{24}', key)
                or name != 'chunk-' + key + '.bin.gz' or fallback != 'chunk-' + key + '.js'):
            raise ValueError('Invalid rebuilt scene chunk name')
        packed = (directory / name).read_bytes()
        digest = hashlib.sha256(packed).hexdigest()
        if not digest.startswith(key) or len(packed) != chunk['bytes']:
            raise ValueError('Incorrect rebuilt compressed chunk: ' + name)
        raw = gzip.decompress(packed)
        stride = chunk.get('shuffle', 0)
        if len(raw) != chunk['rawBytes'] or stride not in (0, 2, 4, 32):
            raise ValueError('Invalid rebuilt scene chunk layout: ' + name)
        if stride:
            ordered = bytearray(len(raw))
            start = 0
            for lane in range(stride):
                count = (len(raw) + stride - 1 - lane) // stride
                ordered[lane::stride] = raw[start:start + count]
                start += count
            raw = ordered
        if hashlib.sha256(raw).hexdigest() != chunk['sha256']:
            raise ValueError('Incorrect rebuilt ordered chunk: ' + name)
        classic = (directory / fallback).read_bytes()
        expected = b'YY.SceneCache46.receive("' + key.encode() + b'","' + base64.b64encode(packed) + b'");'
        if classic != expected:
            raise ValueError('Incorrect rebuilt classic chunk: ' + fallback)
        new[name] = digest
        new[fallback] = hashlib.sha256(classic).hexdigest()
    return new


def approved_startup_codecs(manifest, source, approval, encoder, restore=None):
    """Admit only reviewed outputs for this exact original scene and encoder."""
    source, approval, encoder = Path(source), Path(approval), Path(encoder)
    if not approval.exists():
        return {}
    doc = json.loads(approval.read_text())
    parent = hashlib.sha256((source / 'manifest.json').read_bytes()).hexdigest()
    if doc.get('sourceHash') != manifest['sourceHash'] or doc.get('parentManifestSHA256') != parent:
        return {}  # A new bake cannot inherit an old optional codec approval.
    if doc.get('schema') != 1 or doc.get('encoderSHA256') != hashlib.sha256(encoder.read_bytes()).hexdigest():
        raise ValueError('Startup codec encoder/approval mismatch')
    result = {}
    for row in doc['chunks']:
        index = row['index']
        if type(index) is not int or not 0 <= index < len(manifest['chunks']) or index in result:
            raise ValueError('Invalid startup codec chunk index')
        c = manifest['chunks'][index]
        unit, lanes = DELTA_CODECS.get(row['codec'], (0, 0))
        compatible = (c['kind'] == 'mesh' and unit and c['rawBytes'] > 0 and c['rawBytes'] % (unit * lanes) == 0
                      and ((lanes == 8 and c['shuffle'] in (0, 32)) or (lanes == 1 and c['shuffle'] == unit)))
        selected = min(c['bytes'], c.get('alternative', {}).get('bytes', c['bytes']))
        if (not compatible or row['rawSHA256'] != c['sha256'] or row['sourceFile'] != c['file']
                or type(row['bytes']) is not int or not 0 < row['bytes'] <= selected * .95
                or row['file'] != 'startup-delta-' + row['sha256'][:24] + '.bin.gz'
                or not re.fullmatch('[a-f0-9]{64}', row['sha256'])):
            raise ValueError('Invalid startup codec descriptor')
        if restore is not None and not (source / row['file']).exists():
            subprocess.run(['node', str(restore), str(source), str(approval)], check=True)
            restore = None  # The helper verifies and restores the complete approved set.
        for name, digest in [(c['file'], row['sourceSHA256']), (row['file'], row['sha256'])]:
            if not (source / name).is_file() or hashlib.sha256((source / name).read_bytes()).hexdigest() != digest:
                raise ValueError('Startup codec asset mismatch: ' + name)
        if (source / row['file']).stat().st_size != row['bytes']:
            raise ValueError('Startup codec asset length mismatch')
        result[index] = row
    return result


def decode_order(manifest):
    instances = {bucket['data']['chunk'] for bucket in manifest['buckets']}
    first = sorted(instances, key=lambda i: (-manifest['chunks'][i]['rawBytes'], i))
    meshes = [i for i in range(len(manifest['chunks'])) if i not in instances]
    return [items[n] for n in range(max(len(first), len(meshes)))
            for items in (first, meshes) if n < len(items)]


def priority_plan(manifest, sizes, limit=MAX_PART_BYTES, hero_target=29 * 1024 * 1024):
    """Order active chunks so Part 0 paints ~95% of campus instances immediately,
    drop unreachable orphan chunks, and isolate culled outer-plate chunks as optional."""
    buckets = manifest['buckets']
    meshes = manifest['meshes']
    inst_chunks = {b['data']['chunk'] for b in buckets}
    for b in buckets:
        sp = b.get('spatial', {})
        if 'chunk' in sp:
            inst_chunks.add(sp['chunk'])
    outer_keys = {
        'ground-plate-0-top-pond-ground-cut-0',
        'ground-plate-0-sides',
        'weixiu-west-ground-plate',
        'geographic-basemap-pond-ground-cut-1',
    }
    chunk_buckets = {}
    bucket_deps = []
    for bi, b in enumerate(buckets):
        deps = set()
        for mi in [b['mesh'], *b.get('lods', [])]:
            mesh = meshes[mi]
            deps.add(mesh['buffer']['chunk'])
            if mesh.get('indices'):
                deps.add(mesh['indices']['chunk'])
        bucket_deps.append((deps, b['count'], b['key']))
        for ci in deps:
            chunk_buckets.setdefault(ci, set()).add(bi)
    outer_only = {
        ci for ci, bis in chunk_buckets.items()
        if ci not in inst_chunks and all(buckets[bi]['key'] in outer_keys for bi in bis)
    }
    hero_budget = min(limit, hero_target)
    inst_sorted = sorted(inst_chunks, key=lambda i: (-manifest['chunks'][i]['rawBytes'], i))
    hero_set = set(inst_sorted)
    hero_order = list(inst_sorted)
    hero_bytes = sum(sizes[c] for c in hero_set)

    def add_chunks(candidates, sort_key=None):
        nonlocal hero_bytes
        ordered = sorted(candidates, key=sort_key or (lambda c: (sizes[c], c)))
        for ci in ordered:
            if ci in hero_set or ci in outer_only:
                continue
            if hero_bytes + sizes[ci] <= hero_budget:
                hero_set.add(ci)
                hero_order.append(ci)
                hero_bytes += sizes[ci]

    core_ground_keys = {
        'campus-land-pond-ground-cut-2',
        'mapped-green-pond-ground-cut-4',
        'roads-pond-ground-cut-5',
        'footpaths-pond-ground-cut-6',
        'water-3',
        'water-edge',
        'water-238',
        'water-242',
        'water-244',
        'water-245',
        'water-246',
        'water-252',
        'water-275',
        'water-278',
        'water-280',
    }
    # Tier 1: core ground, roads, footpaths, Weiming Lake water & shores
    tier1 = set()
    for deps, _cnt, key in bucket_deps:
        if key in core_ground_keys:
            tier1 |= deps
    add_chunks(tier1)

    # Tier 1b: top shared primitive mesh/index chunks (e.g. chunk #81 = 546k
    # instances in 470 KiB!) so 95%+ of building geometry is ready immediately.
    mega_shared = {
        ci for ci, bis in chunk_buckets.items()
        if ci not in hero_set and ci not in outer_only
        and sum(buckets[bi]['count'] for bi in bis) >= 5000
    }
    add_chunks(
        mega_shared,
        sort_key=lambda c: (
            -(sum(buckets[bi]['count'] for bi in chunk_buckets[c]) + 25 * len(chunk_buckets[c]))
            / max(4096, sizes[c]),
            c,
        ),
    )

    # Tier 2a: Boya Pagoda (034/boya/pagoda — includes shaft, eaves, finial!)
    tier2_boya = set()
    for deps, _cnt, key in bucket_deps:
        if key in outer_keys:
            continue
        if key.startswith('034-') or 'boya' in key or 'pagoda' in key:
            tier2_boya |= deps
    add_chunks(tier2_boya, sort_key=lambda c: (sizes[c], c))

    # Tier 2b: all campus trees (qualityRole=='tree') + lakeside willows & reeds
    tier2_lake = set()
    for bi, (deps, _cnt, key) in enumerate(bucket_deps):
        if key in outer_keys:
            continue
        if (buckets[bi].get('qualityRole') == 'tree'
                or key.startswith(('tree46-', 'veg46-', 'conifer42-', 'site-willow', 'site-north-reeds'))
                or 'reed' in key):
            tier2_lake |= deps
    add_chunks(tier2_lake, sort_key=lambda c: (sizes[c], c))

    # Tier 2c: remaining shared building wall/roof/cylinder/pole chunks
    tier2_rest = {
        ci for ci, bis in chunk_buckets.items()
        if ci not in hero_set and ci not in outer_only
        and (len(bis) >= 25 or sum(buckets[bi]['count'] for bi in bis) >= 500)
    }
    add_chunks(
        tier2_rest,
        sort_key=lambda c: (
            -(sum(buckets[bi]['count'] for bi in chunk_buckets[c]) + 25 * len(chunk_buckets[c]))
            / max(4096, sizes[c]),
            c,
        ),
    )

    # Tier 3: highest instance+bucket coverage per wire byte until Part 0 budget is filled
    active_mesh = [c for c in chunk_buckets if c not in hero_set and c not in outer_only]
    active_mesh.sort(
        key=lambda c: (
            -(sum(buckets[bi]['count'] for bi in chunk_buckets[c]) + 25 * len(chunk_buckets[c]))
            / max(4096, sizes[c]),
            c,
        )
    )
    tail_order = []
    for ci in active_mesh:
        if hero_bytes + sizes[ci] <= hero_budget:
            hero_set.add(ci)
            hero_order.append(ci)
            hero_bytes += sizes[ci]
        else:
            tail_order.append(ci)
    optional_order = sorted(outer_only)
    return hero_order, tail_order, optional_order


def build_startup_packs(manifest, source, destination, pinned_hashes,
                        limit=MAX_PART_BYTES, derived=None, priority=False,
                        derived_dir=None, hero_target=29 * 1024 * 1024):
    """Keep legacy/offline assets; generate only derived website transport."""
    source, destination = Path(source), Path(destination)
    destination.mkdir(parents=True, exist_ok=True)
    parts, entries, size = [], [], 0
    temporary = destination / '.startup-part.tmp'
    output = None

    def close_part(optional=False):
        nonlocal output, entries, size
        if output is None:
            return
        output.close()
        output = None
        digest = hashlib.sha256(temporary.read_bytes()).hexdigest()
        name = 'startup-' + digest[:24] + '.bin'
        temporary.replace(destination / name)
        part = {'file': name, 'bytes': size, 'sha256': digest, 'entries': entries}
        if optional:
            part['optional'] = True
        parts.append(part)
        entries, size = [], 0

    def select_chunk(index):
        chunk = manifest['chunks'][index]
        alternative = chunk.get('alternative', {})
        modern = (alternative.get('codec') == CODEC
                  and alternative.get('bytes', chunk['bytes']) < chunk['bytes'])
        selected = (derived or {}).get(index) or (alternative if modern else chunk)
        codec = selected['codec'] if index in (derived or {}) else CODEC if modern else 'legacy'
        return selected, codec

    def write_chunk(index, optional=False):
        nonlocal output, size
        selected, codec = select_chunk(index)
        name = selected['file']
        if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9._-]*', name):
            raise ValueError('Invalid startup chunk path')
        src_path = (Path(derived_dir) / name) if (derived_dir and index in (derived or {}) and (Path(derived_dir) / name).is_file()) else (source / name)
        data = src_path.read_bytes()
        if (len(data) != selected['bytes'] or not 0 < len(data) <= limit
                or hashlib.sha256(data).hexdigest() != pinned_hashes.get(name)):
            raise ValueError('Unpinned or oversized startup chunk: ' + name)
        if output is not None and size + len(data) > limit:
            close_part(optional=optional)
        if output is None:
            output = temporary.open('wb')
        output.write(data)
        entry = {'index': index, 'bytes': len(data), 'codec': codec}
        if codec in ('gzip-meshopt-q3', 'gzip-inst-v3'):
            entry['sha256'] = selected['sha256']
        entries.append(entry)
        size += len(data)

    try:
        if not priority:
            for index in decode_order(manifest):
                write_chunk(index)
            close_part()
            return {'version': 1, 'sourceHash': manifest['sourceHash'], 'parts': parts}

        sizes = {i: select_chunk(i)[0]['bytes'] for i in range(len(manifest['chunks']))}
        hero_order, tail_order, optional_order = priority_plan(manifest, sizes, limit=limit, hero_target=hero_target)
        for index in hero_order:
            write_chunk(index)
        close_part()
        hero_count = len(hero_order)
        for index in tail_order:
            write_chunk(index)
        close_part()
        for index in optional_order:
            write_chunk(index, optional=True)
        close_part(optional=True)
    finally:
        if output is not None:
            output.close()
        temporary.unlink(missing_ok=True)
    return {'version': 2, 'sourceHash': manifest['sourceHash'], 'heroCount': hero_count, 'parts': parts}
