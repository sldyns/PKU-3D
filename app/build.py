"""Build the release website and its original-quality local assets."""
from array import array
from pathlib import Path
import base64, gzip, hashlib, html, io, json, math, re, shutil, struct, subprocess, sys

R = Path(__file__).resolve().parent
sys.path.insert(0, str(R.parent / 'scripts'))
from scene_codec_assets import codec_assets
from scene_meshopt_rebuild import approved_meshopt_pins, ensure_approved_meshopt
from scene_descriptor_script import runtime_geometry_pages, scene_descriptor_expression
from scene_startup_packs import build_startup_packs, approved_startup_codecs, rebuilt_chunk_pins
from publish import copy_artifact
from terrain_topology import terrain_topology_expression
MAP_LINKS = {
    'satellite': ('卫星地图 ↗', 'https://www.arcgis.com/apps/mapviewer/index.html?basemapUrl=https%3A%2F%2Fservices.arcgisonline.com%2FArcGIS%2Frest%2Fservices%2FWorld_Imagery%2FMapServer&center=116.304%2C39.992&level=17'),
    'standard': ('标准地图 ↗', 'https://www.openstreetmap.org/#map=17/39.992/116.304'),
}

def _js_round(v):
    return int(math.floor(v + 0.5))


def _quantize10(v):
    q = _js_round(v * 511.0)
    if q < -511:
        q = -511
    elif q > 511:
        q = 511
    return q & 0x3FF


def _float_to_half_bits(v):
    if not math.isfinite(v):
        return 0
    x = struct.unpack('<I', struct.pack('<f', v))[0]
    sign = (x >> 16) & 0x8000
    exp = ((x >> 23) & 0xFF) - 112
    mant = x & 0x7FFFFF
    if exp <= 0:
        if exp < -10:
            return sign
        mant = (mant | 0x800000) >> (1 - exp)
        return sign | ((mant + 0x1000 + ((mant >> 13) & 1)) >> 13)
    if exp >= 31:
        return sign | 0x7BFF
    mant += 0x1000 + ((mant >> 13) & 1)
    if mant & 0x800000:
        mant = 0
        exp += 1
        if exp >= 31:
            return sign | 0x7BFF
    return sign | (exp << 10) | (mant >> 13)


def _shuffle_bytes(raw, width):
    return b''.join(raw[i::width] for i in range(width))


def build_scenery_v2(scenery_src, scenery_dst, v3_only=False):
    """Build cached compressed scenery assets (v3 Meshopt for HTTP, v2 fallback)."""
    scenery_src, scenery_dst = Path(scenery_src), Path(scenery_dst)
    scenery_dst.mkdir(parents=True, exist_ok=True)
    stamp_path = scenery_src / '.v2-cache.json'
    stamp = json.loads(stamp_path.read_text()) if stamp_path.is_file() else {}
    new_stamp = dict(stamp)

    def ensure_cached(key, src_path, out_name, builder):
        if not src_path.is_file():
            return None
        digest = hashlib.sha256(src_path.read_bytes()).hexdigest()
        cached_path = scenery_src / out_name
        if stamp.get(key) != digest or not cached_path.is_file():
            payload = builder(src_path)
            if payload is None:
                return None
            cached_path.write_bytes(payload)
            new_stamp[key] = digest
        dst_path = scenery_dst / out_name
        copy_artifact(cached_path, dst_path)
        return out_name

    # 1. walls.bin -> walls.bin.gz (bit-for-bit lossless)
    ensure_cached('walls', scenery_src / 'walls.bin', 'walls.bin.gz',
                  lambda p: gzip.compress(p.read_bytes(), compresslevel=9, mtime=0))

    v3_stats = {}
    if v3_only:
        v3_script = R.parent / 'scripts/build-scenery-v3.cjs'
        if v3_script.is_file():
            v3_stats = json.loads(subprocess.check_output(
                ['node', str(v3_script), str(scenery_src), str(scenery_dst)], text=True))

    # 2. indices.bin -> indices-v2.bin.gz (fallback when v3 absent or offline)
    def encode_indices_v2(p):
        raw = p.read_bytes()
        if len(raw) % 2:
            return None
        arr = array('H')
        arr.frombytes(raw)
        if sys.byteorder != 'little':
            arr.byteswap()
        prev = 0
        for i in range(len(arr)):
            cur = arr[i]
            d = (cur - prev) & 0xFFFF
            arr[i] = ((d << 1) ^ (0xFFFF if d >= 0x8000 else 0)) & 0xFFFF
            prev = cur
        if sys.byteorder != 'little':
            arr.byteswap()
        return gzip.compress(_shuffle_bytes(arr.tobytes(), 2), compresslevel=9, mtime=0)

    if 'indicesV3' not in v3_stats:
        ensure_cached('indices', scenery_src / 'indices.bin', 'indices-v2.bin.gz', encode_indices_v2)

    # 3. districts.bin.gz -> districts-v2.bin.gz (fallback when v3 absent or offline)
    def encode_districts_v2(p):
        meta_path = scenery_src / 'districts.json'
        if not meta_path.is_file():
            return None
        meta = json.loads(meta_path.read_bytes())
        vcount, icount = meta['vertices'], meta['indices']
        raw = gzip.decompress(p.read_bytes())
        if len(raw) != vcount * 36 + icount * 4:
            return None
        f32 = array('f')
        f32.frombytes(raw[:vcount * 36])
        u32 = array('I')
        u32.frombytes(raw[:vcount * 36])
        if sys.byteorder != 'little':
            f32.byteswap()
            u32.byteswap()
        out_v = bytearray(vcount * 24)
        pack_v = struct.Struct('<4I2HI').pack_into
        for i in range(vcount):
            s = i * 9
            u, v = f32[s + 6], f32[s + 7]
            if abs(u) > 65000.0 or abs(v) > 65000.0:
                return None
            n10 = _quantize10(f32[s + 3]) | (_quantize10(f32[s + 4]) << 10) | (_quantize10(f32[s + 5]) << 20)
            pack_v(out_v, i * 24, u32[s], u32[s + 1], u32[s + 2], n10,
                   _float_to_half_bits(u), _float_to_half_bits(v), u32[s + 8])
        idx = array('I')
        idx.frombytes(raw[vcount * 36:])
        if sys.byteorder != 'little':
            idx.byteswap()
        prev = 0
        for i in range(len(idx)):
            cur = idx[i]
            d = (cur - prev) & 0xFFFFFFFF
            idx[i] = ((d << 1) ^ (0xFFFFFFFF if d >= 0x80000000 else 0)) & 0xFFFFFFFF
            prev = cur
        if sys.byteorder != 'little':
            idx.byteswap()
        body = b'DKV2' + struct.pack('<I', 24) + _shuffle_bytes(bytes(out_v), 24) + _shuffle_bytes(idx.tobytes(), 4)
        return gzip.compress(body, compresslevel=9, mtime=0)

    if 'districtsV3' not in v3_stats:
        ensure_cached('districts', scenery_src / 'districts.bin.gz', 'districts-v2.bin.gz', encode_districts_v2)

    if new_stamp != stamp:
        stamp_path.write_text(json.dumps(new_stamp, indent=2))
    return v3_stats


def runtime_scene_package(source, transport=None, certified_meshes=None, atlas_override=None):
    """Keep recovery metadata; omit only unused per-bucket audit hashes."""
    prefix = 'YY.SCENE_PACKAGE46='
    text = source.strip()
    if not text.startswith(prefix) or not text.endswith(';'):
        raise ValueError('Unexpected scene package wrapper')
    package = json.loads(text[len(prefix):-1],
                         parse_int=lambda value: -0.0 if value == '-0' else int(value))
    projected = {**package, 'buckets': [
        {key: value for key, value in bucket.items()
         if key not in ('dataHash', 'spatialHash')}
        for bucket in package['buckets']
    ]}
    if certified_meshes is not None and 'meshes' in package:
        # Conservatively round uncertified culling range AABBs outward to 1mm (saves ~450 KiB wire, zero extra culls)
        next_meshes = []
        for mi, m in enumerate(package['meshes']):
            rs = m.get('ranges')
            if rs and mi not in certified_meshes:
                rounded = [
                    [r[0], r[1],
                     math.floor(r[2] * 1000.0) / 1000.0, math.floor(r[3] * 1000.0) / 1000.0, math.floor(r[4] * 1000.0) / 1000.0,
                     math.ceil(r[5] * 1000.0) / 1000.0, math.ceil(r[6] * 1000.0) / 1000.0, math.ceil(r[7] * 1000.0) / 1000.0]
                    for r in rs
                ]
                next_meshes.append({**m, 'ranges': rounded})
            else:
                next_meshes.append(m)
        projected['meshes'] = next_meshes
    if atlas_override:
        projected['atlas'] = atlas_override
    if transport is not None:
        projected['transport'] = transport
    return prefix + json.dumps(projected, ensure_ascii=False, separators=(',', ':')) + ';'

def runtime_builder_data(file, source):
    """Separate only eager build-source data; retain all adapter ordering."""
    if file == 'src/teaching-courtyard.js':
        visit_data, builder = source.split('(function teachingCourtModel(Y)')
        return visit_data, ('TeachingCourtModel', '(function teachingCourtModel(Y)' + builder)
    if file == 'src/west-lake-fish.js':
        shore, model = source.split('(function westFishSculpture(Y)')
        return shore, ('WestLakeFish', '(function westFishSculpture(Y)' + model)
    if file == 'src/m2c1-runtime-landmarks.js':
        return '', ('CentralLandmarks', source)
    if file == 'src/cai-portrait-surface.js':
        return '', ('CaiPortraitSurface', source)
    if file == 'src/office-qilin-carving.js':
        return '', ('OfficeQilinCarving', source)
    if file == 'src/westgate-drums.js':
        return '', ('WestGateDrums', source)
    if file == 'src/westgate-lions318.js':
        match = re.search(r'const data=(\{.*?\}),G=Y.Geo;\n', source)
        if not match or source.count('const d=data[side]') != 1:
            raise ValueError('Unexpected westgate data wrapper')
        payload = 'YY.WestGateLionSource318=' + match.group(1) + ';'
        lean = source[:match.start()] + 'const G=Y.Geo;\n' + source[match.end():]
        lean = lean.replace('const d=data[side]', 'const d=Y.WestGateLionSource318[side]')
        return lean, ('WestGateLionSource318', payload)
    if file == 'src/cai1104-front-relief.js':
        return '', ('Cai1104FrontRelief', source)
    if file == 'src/office105-dragons318-data.js':
        if not source.strip().endswith(';') or source.count('YY.Office105Dragons318=') != 1:
            raise ValueError('Unexpected office data wrapper')
        return '', ('Office105Dragons318', source)
    if file == 'src/willow1119-carving315v3.js':
        match = re.search(r',parts=(\[.*?\]),recess=', source, re.S)
        hook = 'P.willowArch33=function(...args){const box='
        if not match or source.count(',parts=') != 1 or source.count(',recess=') != 1 or source.count(hook) != 1 or source.count('for(const part of parts)') != 1:
            raise ValueError('Unexpected willow carving data wrapper')
        payload = 'YY.WillowCarvingSource315=' + match.group(1) + ';'
        lean = source[:match.start()] + ',recess=' + source[match.end():]
        lean = lean.replace(hook, 'P.willowArch33=function(...args){const parts=Y.WillowCarvingSource315;const box=')
        return lean, ('WillowCarvingSource315', payload)
    if file == 'src/gutters1121-carving315.js':
        match = re.search(r',data=(\{.*?\}),body=(\{.*?\}),expected=', source, re.S)
        if not match or source.count(',data=') != 1 or source.count(',body=') != 1 or source.count(',expected=') != 1 or source.count('for(const v of body[tag])') != 1 or source.count('v=data[tag+side]') != 1:
            raise ValueError('Unexpected gutter carving data wrapper')
        payload = 'YY.HaiyantangCarvingSource315={data:' + match.group(1) + ',body:' + match.group(2) + '};'
        lean = source[:match.start()] + ',expected=' + source[match.end():]
        lean = lean.replace('for(const v of body[tag])', 'for(const v of Y.HaiyantangCarvingSource315.body[tag])').replace('v=data[tag+side]', 'v=Y.HaiyantangCarvingSource315.data[tag+side]')
        return lean, ('HaiyantangCarvingSource315', payload)
    return source, None

def runtime_data_assignment(source, name, emit):
    """Retain executable suffixes after a leading, validated JSON assignment."""
    prefix = name + '='
    if not source.startswith(prefix):
        raise ValueError('Unexpected runtime data wrapper: ' + name)
    payload = source[len(prefix):]
    _, end = json.JSONDecoder().raw_decode(payload)
    if payload[end:end + 1] != ';':
        raise ValueError('Unterminated runtime data assignment: ' + name)
    return emit(name, payload[:end]) + payload[end + 1:]

subprocess.run([sys.executable, str(R / 'tools/build-water-detail.py')], check=True)

if '--cached' not in sys.argv:
    subprocess.run(['node', str(R / 'tools/bake-scene46.cjs')], check=True)
if '--cached' in sys.argv:
    index = (R / 'index.html').read_text()
    scripts = [p for p in re.findall(r'<script src="([^"]+)"></script>', index)
               if not re.search(r'(?:assets|reference-gallery|engine|app-v29|materials|material-detail|water-detail|quality-lod|pedestrians-v46|scene-cache46|scene-package46)\.js$', p)]
    digest = hashlib.sha256()
    for file in scripts + ['tools/scene-collector46.js', 'tools/bake-scene46.cjs', 'tools/atlas-input879.cjs']:
        digest.update(file.encode()); digest.update((R / file).read_bytes())
    baseline = R / 'data/scene-atlas-baseline46.json'
    digest.update(baseline.read_bytes()); digest.update((R / json.loads(baseline.read_text())['path']).read_bytes())
    derived = R / 'data/scene-atlas-derived879.json'
    if derived.exists():
        digest.update(derived.read_bytes()); digest.update((R / json.loads(derived.read_text())['path']).read_bytes())
    cached = json.loads((R / 'assets/runtime-v46/scene/manifest.json').read_text())
    if cached['sourceHash'] != digest.hexdigest():
        raise SystemExit('Scene inputs changed. Run a complete build before publishing.')

# Explicit transport-only import: no codec resources are inferred from stale files.
codec_args = [v for v in sys.argv if v.startswith('--codec-sidecar=')]
codec_shas = [v for v in sys.argv if v.startswith('--codec-sidecar-sha256=')]
if codec_args or codec_shas:
    if len(codec_args) != 1 or len(codec_shas) != 1:
        raise SystemExit('Codec import requires exactly one sidecar and approved SHA256')
    subprocess.run([sys.executable, str(R.parent / 'scripts/import-scene-codec.py'),
                    '--sidecar', codec_args[0].split('=', 1)[1],
                    '--sha256', codec_shas[0].split('=', 1)[1]], check=True)
else:
    ensure_approved_meshopt(R.parent)
# Detect an interrupted import before generating or copying any release outputs.
scene_manifest = json.loads((R / 'assets/runtime-v46/scene/manifest.json').read_text())
package_text = (R / 'src/scene-package46.js').read_text().strip()
if not package_text.startswith('YY.SCENE_PACKAGE46=') or not package_text.endswith(';'):
    raise SystemExit('Unexpected scene package wrapper')
if json.loads(package_text[len('YY.SCENE_PACKAGE46='):-1]) != {'base': 'assets/runtime-v46/scene/', **scene_manifest}:
    raise SystemExit('Scene package/manifest mismatch; incomplete codec import or bake')
codec_files = codec_assets(scene_manifest, R / 'assets/runtime-v46/scene')
base_manifest = scene_manifest
scene_dir = R / 'assets/runtime-v46/scene'
canopy = json.loads(subprocess.check_output(['node', str(R / 'tools/bake-canopy-cache.cjs')], text=True))
site = json.loads(subprocess.check_output(['node', str(R / 'tools/bake-site-fabric.cjs')], text=True))
relief = json.loads(subprocess.check_output(['node', '--max-old-space-size=6144', str(R / 'tools/bake-campus-relief.cjs')], text=True))
scene_manifest = json.loads((scene_dir / 'relief-effective.json').read_text())
ground_reflection = subprocess.check_output([sys.executable, str(R / 'tools/derive-reflection-ground.py'),
                                            '--for-build'], text=True).strip()
campus_land_reflection = subprocess.check_output([sys.executable, str(R / 'tools/derive-reflection-ground.py'),
                                                 '--for-build', '--campus-land'], text=True).strip()

# Audit existing range bytes at build time; no browser or scene regeneration.
pick_cull = subprocess.run(['node', str(R / 'tools/build-pick-cull.cjs'), str(R), str(R / 'data/pick-cull-profile.json'), str(scene_dir / 'relief-effective.json')],
                           check=True, capture_output=True, text=True).stdout.strip()
pick_cull_doc = json.loads(pick_cull)
certified_pick_meshes = {m['meshIndex'] for m in ((pick_cull_doc or {}).get('meshes') or []) if isinstance(m, dict) and 'meshIndex' in m}


# File-origin images need data URLs for WebGL. HTTP uses the original files.
manifest = scene_manifest
texture_data = {'materials': 'data:image/jpeg;base64,' + base64.b64encode((R / 'assets/materials-display.jpg').read_bytes()).decode(), 'atlas': 'data:image/png;base64,' + base64.b64encode((R / 'assets/runtime-v46/scene' / manifest['atlas']).read_bytes()).decode()}
appearance_files = {'cloudField': 'assets/appearance/cloud-field.webp',
                    'surfaceRelief': 'assets/appearance/surface-relief.webp',
                    'centennialCarving': 'assets/appearance/centennial-carving.png',
                    'springStone': 'assets/appearance/alumni-spring-stone.webp',
                    'waveSlope': 'assets/appearance/wave-slope.png',
                    'mountainProfile': 'assets/appearance/beijing-horizon.png',
                    'campusShelter': 'assets/appearance/campus-shelter.png',
                    'facadeEnvironment': 'assets/appearance/facade-environment.png',
                    'canopyMask': 'assets/appearance/canopy-coverage.png',
                    'barkBroad': 'assets/appearance/bark-broad.webp',
                    'barkWillow': 'assets/appearance/bark-willow.webp'}
for name, filename in appearance_files.items():
    mime = 'image/png' if filename.endswith('.png') else 'image/webp'
    texture_data[name] = 'data:' + mime + ';base64,' + base64.b64encode((R / filename).read_bytes()).decode()
texture_code = 'YY.LOCAL_TEXTURES46=' + json.dumps(texture_data, separators=(',', ':')) + ';'
texture_file = 'assets/runtime-v46/scene/textures-' + hashlib.sha256(texture_code.encode()).hexdigest()[:24] + '.js'
(R / texture_file).write_text(texture_code)
(R / 'src/materials.js').write_text('YY.MATERIAL_ATLAS="assets/materials-display.jpg";YY.TEXTURE_FALLBACK46=' + json.dumps(texture_file) + ';')

destination = R.parent / 'dist/assets'
if destination.parent.exists():
    shutil.rmtree(destination.parent)
destination.mkdir(parents=True, exist_ok=True)
asset_manifest = json.loads((R / 'assets-manifest.json').read_text())
scene_prefix = 'app/assets/runtime-v46/scene/'
pinned = {row['path'][len(scene_prefix):]: row['sha256'] for row in asset_manifest['files'] if row['path'].startswith(scene_prefix)}
archived_manifest = hashlib.sha256((scene_dir / 'manifest.json').read_bytes()).hexdigest() == pinned['manifest.json']
pinned.update(rebuilt_chunk_pins(base_manifest, scene_dir, pinned, archived_manifest))
pinned.update(approved_meshopt_pins(R.parent))
pinned[canopy['file']] = canopy['sha256']
pinned.update(site['pinned'])
pinned.update(relief['pinned'])
approved_codecs = approved_startup_codecs(base_manifest, scene_dir, R / 'data/startup-codec-v1.json',
                                         R.parent / 'scripts/build-startup-codec.cjs',
                                         R.parent / 'scripts/restore-startup-delta.cjs')
instance_columns = json.loads(subprocess.check_output(
    ['node', str(R / 'tools/bake-instance-columns.cjs'), str(scene_dir), '--compact'], text=True))
for index, chunk in instance_columns['compacted']:
    old = scene_manifest['chunks'][index]
    scene_manifest['packedStats']['rawBytes'] += chunk['rawBytes'] - old['rawBytes']
    scene_manifest['packedStats']['compressedBytes'] += chunk['bytes'] - old['bytes']
    scene_manifest['chunks'][index] = chunk
for bucket, field, offset in instance_columns['offsets']:
    scene_manifest['buckets'][bucket][field]['offset'] = offset
active_codecs = {i: row for i, row in approved_codecs.items() if scene_manifest['chunks'][i]['sha256'] == row['rawSHA256']}
pinned.update({row['file']: row['sha256'] for row in active_codecs.values()})
active_codecs.update({int(i): row for i, row in relief['derived'].items()
                      if row['rawSHA256'] == scene_manifest['chunks'][int(i)]['sha256']})
pinned.update(instance_columns['pinned'])
active_codecs.update({int(i): row for i, row in instance_columns['derived'].items()})
offline_mode = '--offline' in sys.argv
webp_stats = {'files': {}, 'rewrites': {}, 'atlas': None, 'materials': None}
if not offline_mode and (R.parent / 'scripts/build-appearance-webp.cjs').is_file():
    webp_cmd = ['node', str(R.parent / 'scripts/build-appearance-webp.cjs'),
                str(R / 'assets/appearance'), str(destination / 'appearance')]
    atlas_src = scene_dir / scene_manifest['atlas']
    if atlas_src.is_file() and atlas_src.suffix.lower() == '.png':
        webp_cmd.extend(['--atlas', str(atlas_src), str(destination / 'runtime/scene')])
    mat_src = R / 'assets/materials-display.jpg'
    if mat_src.is_file():
        webp_cmd.extend(['--materials', str(mat_src), str(destination)])
    webp_stats = json.loads(subprocess.check_output(webp_cmd, text=True))
atlas_webp_name = webp_stats['atlas']['out'] if webp_stats.get('atlas') else None
materials_webp_name = webp_stats['materials']['out'] if webp_stats.get('materials') else None
appearance_rewrites = webp_stats.get('rewrites') or {}
v3_derived_dir = None
if not offline_mode and (R.parent / 'scripts/build-scene-v3.cjs').is_file():
    v3_tmp_dir = scene_dir / '.v3-cache'
    v3_tmp_dir.mkdir(parents=True, exist_ok=True)
    v3_manifest_in = v3_tmp_dir / 'build-manifest-in.json'
    v3_derived_in = v3_tmp_dir / 'build-derived-in.json'
    v3_manifest_in.write_text(json.dumps(scene_manifest, separators=(',', ':')))
    v3_derived_in.write_text(json.dumps({str(k): v for k, v in active_codecs.items()}, separators=(',', ':')))
    v3_res = json.loads(subprocess.check_output(
        ['node', '--max-old-space-size=6144', str(R.parent / 'scripts/build-scene-v3.cjs'),
         str(scene_dir), str(v3_manifest_in), str(v3_derived_in)], text=True))
    pinned.update(v3_res['pinned'])
    active_codecs.update({int(i): row for i, row in v3_res['derived'].items()})
    v3_derived_dir = v3_res['cacheDir']
scene_transport = build_startup_packs(
    scene_manifest, R / 'assets/runtime-v46/scene',
    destination / 'runtime/scene',
    pinned,
    limit=15 * 1024 * 1024 if not offline_mode else 32 * 1024 * 1024,
    derived=active_codecs,
    priority=True,
    derived_dir=v3_derived_dir,
    hero_target=14.8 * 1024 * 1024 if not offline_mode else 29 * 1024 * 1024)
# Fitted island corners can be restored byte for byte, independently of the
# files fetched for drawing. Verify the optional recovery payload on copy.
for bucket in scene_manifest['buckets']:
    archive = bucket.get('authoredUV', {}).get('grade')
    if archive:
        name = archive['file']
        payload = (scene_dir / name).read_bytes()
        if hashlib.sha256(payload).hexdigest() != relief['pinned'][name]:
            raise ValueError('Island grade recovery hash differs')
        (destination / 'runtime/scene' / name).write_bytes(payload)
# The viewer and the access-graph bake share the same walking triangles.
# HTTP can stream a compressed packet while the renderer loads. A file-origin
# visit uses a classic script, including when opened from an offline copy.
walk_data = (scene_dir / 'relief-walkways.json').read_bytes()
walk_fallback = b'YY.walkSupportPacket=' + walk_data + b';'
walk_stream = io.BytesIO()
with gzip.GzipFile(fileobj=walk_stream, mode='wb', compresslevel=6, mtime=0) as compressed:
    compressed.write(walk_data)
walk_gzip = walk_stream.getvalue()
walk_files = {'sha256': hashlib.sha256(walk_data).hexdigest(),
              'gzip': 'walk-support-' + hashlib.sha256(walk_gzip).hexdigest()[:16] + '.json.gz',
              'script': 'walk-support-' + hashlib.sha256(walk_fallback).hexdigest()[:16] + '.js'}
(destination / walk_files['gzip']).write_bytes(walk_gzip)
if offline_mode:
    (destination / walk_files['script']).write_bytes(walk_fallback)
release_version = (R.parent / 'VERSION').read_text().strip()
page = (R / 'index.html').read_text().replace('<span id="project-version"></span>', f'<span id="project-version">{release_version}</span>')
runtime_script_pattern = r'<script(?: data-runtime-only)? src="([^"]+)"></script>'
scripts = re.findall(runtime_script_pattern, page)
code = []
runtime_code = []
offline_builders = []
builder_data = []
public_details_item = None
runtime_data = []

CORE_RUNTIME_SCRIPTS = {
    'src/math.js', 'src/data.js', 'src/scope-v45.js', 'src/assets.js', 'src/geometry.js', 'src/footprints.js',
    'src/materials.js', 'src/visibility.js', 'src/quality-lod.js', 'src/optical-crown-data.js', 'src/optical-stems.js',
    'src/optical-crowns.js', 'src/atmosphere.js', 'src/material-detail.js', 'src/water-detail.js',
    'src/scan1119-resources315.js', 'src/restaurant124-texture321.js', 'src/reflection-footprint.js',
    'src/vertex-uv.js', 'src/roof-courses.js', 'src/ground-reflection.js', 'src/distant-roof-data.js',
    'src/distant-roofs.js', 'src/reflection-probe.js', 'src/core/builder-kit.js', 'src/engine.js', 'src/models.js',
    'src/m2c1-bake-core.js', 'src/m2c1-bake-adapters.js', 'src/architecture-v30.js', 'src/landscape-v42.js', 'src/heritage-data.js',
    'src/m2c2-bake-early.js', 'src/m2c2-bake-mid.js', 'src/m2c2-bake-water.js', 'src/m2c2-bake-late.js',
    'src/m2b-buildings-east-south.js', 'src/architecture-data.js',
    'src/clusters/zone-02-core-hooks.js',
    'src/m2c2-runtime-kit.js', 'src/m2c2-runtime-live-west.js', 'src/m2c2-runtime-live-east.js',
    'src/m2c1-runtime-site.js', 'src/m2c1-runtime-core.js', 'src/site-fabric.js',
    'src/walk-support.js', 'src/campus-actor-meshes.js',
    'src/campus-actor-walk.js', 'src/campus-actor-renderer.js', 'src/pedestrians-v46.js', 'src/wusi-matches340.js',
    'src/scene-cache46.js', 'src/scene-package46.js', 'src/reference-gallery.js',
    'src/walk-network.js', 'src/place-catalog-corrections.js', 'src/place-history.js',
    'src/plan-view.js', 'src/walk-route-search.js', 'src/app-v29.js',
    'assets/runtime-v46/scene/canopy-layout.js', 'assets/runtime-v46/scene/site-layout.js',
    'assets/runtime-v46/scene/relief-layout.js',
}
ALWAYS_OFFLINE_BUILDERS = {
    'src/clusters/zone-03-dorms-a.js',
    'src/westgate-plaque164.js',
    'src/m2c1-runtime-polish.js',
    'src/m2c2-runtime-offline-west.js',
    'src/m2c2-runtime-offline-east.js',
}
_live_ref_files = [
    'src/app-v29.js', 'src/engine.js', 'src/pedestrians-v46.js', 'src/wusi-matches340.js',
    'src/scene-cache46.js', 'src/walk-network.js', 'src/m2c1-runtime-core.js',
    'src/place-catalog-corrections.js', 'src/place-history.js',
    'src/plan-view.js', 'src/walk-route-search.js', 'src/m2c1-bake-core.js',
    'src/m2c1-runtime-site.js', 'src/walk-support.js',
]
_live_refs = set()
for _rf in _live_ref_files:
    _rp = R / _rf
    if _rp.exists():
        _live_refs.update(re.findall(r'\b(?:YY|Y)\.([A-Za-z_][A-Za-z0-9_]*)', _rp.read_text()))
_live_refs -= {'Architecture30', 'Heritage31', 'Heritage33', 'Recovery32', 'Scene29', 'Campus',
               'SiteFabric', 'Models', 'BuildingDetails', 'PublicBuildingDetails', 'Trees46', 'Landscape42',
               'ArchitectureAdapter', 'Builder', 'Geo', 'Visibility', 'M', 'CAMPUS', 'ARCHIVE'}

def is_offline_only_builder(file, source, data_asset):
    if offline_mode or data_asset is not None:
        return False
    if file in ALWAYS_OFFLINE_BUILDERS:
        return True
    if file in CORE_RUNTIME_SCRIPTS or file.startswith('src/core/') or file.startswith('assets/'):
        return False
    if re.search(r'(?:CAMPUS\s*=|CAMPUS\.features\.push|features\.push\(|PlaceCatalog|placeAddress|placeHistory|walkAccess|NongyuanFocus|SCAN1119_TEXTURE315|WalkNetwork|CampusArrivals)', source):
        return False
    defs = set(re.findall(r'\b(?:YY|Y)\.([A-Za-z_][A-Za-z0-9_]*)\s*(?:=|\.\w+\s*=)', source))
    if defs & _live_refs:
        return False
    return True

def emit_runtime_payload(name, payload):
    # Let the browser compile data-only scripts independently of application code.
    # Retain literal syntax: JSON.parse would add a large string allocation.
    if name == 'YY.SCENE_PACKAGE46':
        payload = scene_descriptor_expression(payload)
    key = json.dumps(name)
    source = '(globalThis.__PKU_RUNTIME_DATA ||= {})[' + key + ']=' + payload + ';'
    digest = hashlib.sha256(source.encode()).hexdigest()
    filename = 'data-' + digest[:16] + '.js'
    (destination / filename).write_text(source, encoding='utf-8')
    runtime_data.append({'file': filename, 'bytes': len(source.encode()), 'sha256': digest})
    access = 'globalThis.__PKU_RUNTIME_DATA[' + key + ']'
    registration = ''
    if name == 'YY.SCENE_PACKAGE46':
        registration = 'YY.ReflectionProbe?.registerScene?.(YY.SCENE_PACKAGE46,' + json.dumps(digest) + ');'
    return name + '=' + access + ';' + registration + 'delete ' + access + ';'

# The prepared scene already contains the sign meshes. Source recovery needs
# their builders before the aggregate takes its snapshot of installed modules.
# Keep the outlines in one on-demand script, in source-viewer load order.
sign_geometry_files = {
    'src/m2b-signs-inscriptions.js',
    'src/m2c1-runtime-signs.js',
    'src/shouren-centre-stone.js',
    'src/wangli-south-porch.js',
}
sign_builders = []
asset_scripts = {'src/assets.js', 'src/materials.js', 'src/reference-gallery.js', 'src/scene-package46.js'}
for file in scripts:
    source = (R / file).read_text()
    if file == 'src/campus-actor-meshes.js':
        # Compile the immutable character data apart from the application.
        # Run its initializer in source order, after the shared math types exist.
        actor_atlases = set(re.findall(r'(?:visitor|classmate|athlete|student)-[0-9a-f]{8,64}\.js', source))
        if {name.split('-')[0] for name in actor_atlases} != {'visitor', 'classmate', 'athlete', 'student'} or len(actor_atlases) != 4:
            raise ValueError('Incomplete campus character atlas list')
        actor_data = 'globalThis.__PKU_ACTOR_DATA = function(YY){\n' + source + '\n};'
        digest = hashlib.sha256(actor_data.encode()).hexdigest()
        name = 'campus-actors-' + digest[:16] + '.js'
        (destination / name).write_text(actor_data, encoding='utf-8')
        runtime_data.append({'file': name, 'bytes': len(actor_data.encode()), 'sha256': digest})
        source = 'if(typeof globalThis.__PKU_ACTOR_DATA==="function"){globalThis.__PKU_ACTOR_DATA(YY);delete globalThis.__PKU_ACTOR_DATA;}'
    if file == 'src/engine.js':
        source = runtime_geometry_pages(source, scene_manifest)
        for src_img, dst_img in appearance_rewrites.items():
            source = source.replace("'" + src_img + "'", "'" + dst_img + "'")
    if file in ('src/data.js', 'src/architecture-data.js'):
        source = runtime_data_assignment(source, 'YY.CAMPUS' if file == 'src/data.js' else 'YY.ARCHIVE', emit_runtime_payload)
    source, data_asset = runtime_builder_data(file, source)
    if file in sign_geometry_files:
        sign_builders.append(source)
        continue
    if file == 'src/public-building-details.js':
        data_asset = ('PublicBuildingDetails', '\n;\n'.join([*sign_builders, source]))
        source = ''
    if data_asset:
        key, payload = data_asset
        name = 'builder-data-' + hashlib.sha256(payload.encode()).hexdigest()[:24] + '.js'
        (destination / name).write_text(payload)
        item = {'key': key, 'file': name}
        if key == 'PublicBuildingDetails':
            public_details_item = item
        else:
            builder_data.append(item)
    if file == 'src/place-catalog-corrections.js' and not offline_mode:
        parity_script = """
const fs=require('node:fs'),vm=require('node:vm');
const input=JSON.parse(fs.readFileSync(0,'utf8'));
function run(entries){
  const env=vm.createContext({URL,performance,atob,TextDecoder,setTimeout,clearTimeout,
    document:{baseURI:'file:///index.html'},location:{href:'file:///index.html',protocol:'file:'}});
  env.window=env;env.self=env;env.globalThis=env;env.YY={};
  for(const f of input.runtimeData)vm.runInContext(fs.readFileSync(f,'utf8'),env,{filename:f});
  for(const s of entries)vm.runInContext(s,env);
  return env.YY;
}
const full=run(input.full),lean=run(input.lean);
const leanFeatures=lean.CAMPUS?.features||[],fullFeatures=full.CAMPUS?.features||[];
const leanById=new Map(leanFeatures.map((f,i)=>[f.properties?.id,i]));
const replaced=[],pushed=[];
for(let i=0;i<fullFeatures.length;i++){
  const ff=fullFeatures[i],id=ff.properties?.id,li=leanById.get(id);
  if(li===undefined)pushed.push(ff);
  else if(JSON.stringify(leanFeatures[li])!==JSON.stringify(ff))replaced.push([li,ff]);
}
const frameOf=b=>b?{id:b.id,...(b.entrance?{entrance:b.entrance}:{}),...(b.entrances?{entrances:b.entrances}:{}),o:b.world(0,0),a:b.world(1,0)}:null;
const b18=!lean.Building018&&full.Building018?frameOf(full.Building018):null;
const b19=!lean.Building019&&full.Building019?frameOf(full.Building019):null;
process.stdout.write(JSON.stringify({replaced,pushed,b18,b19}));
"""
        parity = json.loads(subprocess.run(
            ['node', '-e', parity_script],
            input=json.dumps({'runtimeData': [str(destination / item['file']) for item in runtime_data],
                              'full': code, 'lean': runtime_code}),
            text=True, check=True, stdout=subprocess.PIPE).stdout)
        if parity['replaced'] or parity['pushed'] or parity['b18'] or parity['b19']:
            patch = ["((Y)=>{'use strict';"]
            if parity['replaced'] or parity['pushed']:
                patch.append('const C=Y.CAMPUS;if(C&&Array.isArray(C.features)){const fs=C.features.slice();')
                if parity['replaced']:
                    patch.append('for(const[i,f]of ' + json.dumps(parity['replaced'], ensure_ascii=False, separators=(',', ':')) + ')fs[i]=f;')
                if parity['pushed']:
                    patch.append('fs.push(...' + json.dumps(parity['pushed'], ensure_ascii=False, separators=(',', ':')) + ');')
                patch.append('Y.CAMPUS={...C,features:fs};}')
            if parity['b18'] or parity['b19']:
                patch.append('const mkW=(o,a)=>{const c=a[0]-o[0],s=o[1]-a[1];return(u,v)=>[o[0]+c*u+s*v,o[1]-s*u+c*v];};')
                for k, v in (('Building018', parity['b18']), ('Building019', parity['b19'])):
                    if v:
                        patch.append('Y.' + k + '||=(()=>{const d=' + json.dumps(v, ensure_ascii=False, separators=(',', ':')) + ';return{id:d.id,...(d.entrance?{entrance:d.entrance}:{}),...(d.entrances?{entrances:d.entrances}:{}),world:mkW(d.o,d.a)};})();')
            patch.append('})(YY);')
            runtime_code.append('/* http-lean campus parity */\n' + ''.join(patch))
    if file == 'src/app-v29.js':
        if offline_builders:
            ob_payload = ('const __savedCampus=YY.CAMPUS;\nif(__savedCampus)YY.CAMPUS=JSON.parse(JSON.stringify(__savedCampus));\ntry{\n'
                          + '\n;\n'.join(offline_builders)
                          + '\n}finally{if(__savedCampus)YY.CAMPUS=__savedCampus;}\nYY.__OfflineBuilders=true;\n')
            ob_name = 'builder-data-' + hashlib.sha256(ob_payload.encode()).hexdigest()[:24] + '.js'
            (destination / ob_name).write_text(ob_payload)
            builder_data.append({'key': '__OfflineBuilders', 'file': ob_name})
        if public_details_item is not None:
            builder_data.append(public_details_item)
        navigation, boundary, viewer = source.partition('/* Campus viewer */')
        if not boundary:
            raise ValueError('Missing viewer entry point')
        prepared = subprocess.run(
            ['node', str(R / 'tools/bake-walk-access.cjs'),
             *(str(destination / item['file']) for item in runtime_data)],
            input='\n;\n'.join([*code, 'YY.CampusTerrain.registerDecks(' + walk_data.decode() + ');',
                                 navigation]), text=True, check=True, stdout=subprocess.PIPE)
        blocked = json.loads(prepared.stdout)
        source = navigation + 'YY.SCENE_PACKAGE46.campus.walkAccess=' + json.dumps(blocked, separators=(',', ':')) + ';\n' + boundary + viewer
        source = 'YY.BUILDER_DATA318=' + json.dumps(builder_data, separators=(',', ':')) + ';\n' + (R / 'src/builder-data318-loader.js').read_text() + '\n' + source
    if file == 'src/assets.js':
        source = 'YY.ASSETS=' + json.dumps({'externalMaps': True, 'periphery': {}, 'mapLinks': {mode: link[1] for mode, link in MAP_LINKS.items()}}, separators=(',', ':')) + ';'
    if file == 'src/reference-gallery.js':
        source = 'YY.REFERENCE_GALLERY={images:{},places:{}};'
    if file == 'assets/runtime-v46/scene/canopy-layout.js':
        # Keep the same merged observations as the baked cache in source recovery.
        source = source.split('\nYY.SCENE_PACKAGE46=', 1)[0]
    if file == 'assets/runtime-v46/scene/site-layout.js':
        # The prepared scene already contains the sign mesh. Load outlines on demand
        # only if the source builder reconstructs the campus.
        for key, file_name in [('Science3EastLettering', 'science3-east-lettering.json'),
                               ('MuseumInscriptionStrokes', 'museum-inscription-strokes.json'),
                               ('NewSunInscription', 'new-sun-inscription.json'),
                               ('NewSunNorthInscription', 'new-sun-north-inscription.json'),
                               ('NewSunEntranceSigns', 'new-sun-entrance-signs.json'),
                               ('WeimingStoneFace', 'weiming-stone-face.json'),
                               ('LangrunNameStrokes', 'langrun-name-strokes.json'),
                               ('CijiPlaque', 'ciji-plaque.json'),
                               ('EastGatePlaque', 'east-gate-plaque.json'),
                               ('WestGatePaintedScenes', 'west-gate-painted-scenes.json')]:
            letters = 'YY.' + key + '=' + (R / 'data' / file_name).read_text().strip() + ';'
            name = 'builder-data-' + hashlib.sha256(letters.encode()).hexdigest()[:24] + '.js'
            (destination / name).write_text(letters)
            builder_data.append({'key': key, 'file': name})
        profile = json.loads((R / 'data/new-sun-west-profile.json').read_text())
        street_profile = json.dumps({k: profile[k] for k in ('westEave', 'westRidge', 'heightSource')}, ensure_ascii=False, separators=(',', ':'))
        source = 'YY.SiteFabric.configure(' + (R / 'data/site-survey.json').read_text().strip() + ',' + (R / 'data/facade-finishes.json').read_text().strip() + ',' + (R / 'data/crown-shapes.json').read_text().strip() + ',' + street_profile + ');'
    if file == 'assets/runtime-v46/scene/relief-layout.js':
        # Coplanar footprint recovery is source geometry for the procedural builder.
        # The normal renderer already holds its exact triangulated result.
        contours = ('YY.TerrainGroundFaces=' + (R / 'data/terrain-ground-faces.json').read_text().strip()
                    + ';YY.BarkSupport=' + (scene_dir / 'relief-tree-roots.json').read_text().strip()
                    + ';YY.CampusTerrain.footings=' + (scene_dir / 'relief-footings.json').read_text().strip() + ';')
        name = 'builder-data-' + hashlib.sha256(contours.encode()).hexdigest()[:24] + '.js'
        (destination / name).write_text(contours)
        builder_data.append({'key': 'TerrainGroundFaces', 'file': name})
        source = ('YY.walkSupportFiles=' + json.dumps(walk_files, separators=(',', ':')) + ';\n'
                  + (R / 'src/walk-support.js').read_text() + '\n'
                  + 'YY.CampusTerrain.configure(' + terrain_topology_expression(
                      (R / 'data/campus-relief.json').read_text().strip()) + ');'
                  + 'YY.CanopyBranches.configure(YY.SCENE_PACKAGE46?.campus?.trees,'
                    'YY.CAMPUS.features.find(f=>f.properties.id==="precinct/531"));')
    if file == 'src/ground-reflection.js':
        source = ('YY.GroundReflectionCells=' + ground_reflection + ';\n'
                  + 'YY.CampusLandReflectionCells=' + campus_land_reflection + ';\n' + source)
    if file == 'src/scene-package46.js':
        effective = 'YY.SCENE_PACKAGE46=' + json.dumps({'base': 'assets/runtime-v46/scene/', **scene_manifest}, ensure_ascii=False, separators=(',', ':')) + ';'
        projected = runtime_scene_package(effective, scene_transport,
                                          certified_meshes=None if offline_mode else certified_pick_meshes,
                                          atlas_override=atlas_webp_name)
        # Apply the release path rewrite to the payload before emitting its file.
        payload = projected[len('YY.SCENE_PACKAGE46='):-1].replace('assets/runtime-v46/', 'assets/runtime/')
        source = emit_runtime_payload('YY.PICK_RANGE_CULL', pick_cull.replace('assets/runtime-v46/', 'assets/runtime/')) + '\n' + emit_runtime_payload('YY.SCENE_PACKAGE46', payload) + '\ndelete globalThis.__PKU_RUNTIME_DATA;'
    if file == 'src/materials.js' and materials_webp_name:
        source = source.replace('assets/materials-display.jpg', 'assets/' + materials_webp_name)
    if file in asset_scripts:
        source = source.replace('assets/runtime-v46/', 'assets/runtime/')
    chunk_entry = '/* ' + file + ' */\n' + source
    code.append(chunk_entry)
    if is_offline_only_builder(file, source, data_asset):
        offline_builders.append(chunk_entry)
    else:
        runtime_code.append(chunk_entry)
bundle = '\n;\n'.join(code if offline_mode else runtime_code)
if not offline_mode:
    esbuild_bin = R.parent.with_name('pku-gta') / 'node_modules/.bin/esbuild'
    if not esbuild_bin.is_file():
        esbuild_bin = R.parent / 'node_modules/.bin/esbuild'
    if esbuild_bin.is_file():
        # Preserve campus.py exact split markers (walk actor provenance + app entry MARKER)
        WALK_M = '/* src/campus-actor-walk.js */'
        APP_M = "(function(Y){'use strict';const D=Y.CAMPUS,F=Y.Footprints,M=Y.M,$=id=>document.getElementById(id)"
        def _mini(src, syntax=True):
            cmd = [str(esbuild_bin), '--loader=js', '--minify-whitespace', '--target=es2020']
            if syntax:
                cmd.append('--minify-syntax')
            res = subprocess.run(cmd, input=src, text=True, capture_output=True)
            return res.stdout.strip() if res.returncode == 0 and res.stdout else src
        if bundle.count(APP_M) == 1 and WALK_M in bundle:
            before_walk, _, after_walk = bundle.partition(WALK_M)
            walk_body, sep_end, post_walk = after_walk.partition('\n;\n/* ')
            if sep_end and APP_M in post_walk:
                mid, _, app_tail = post_walk.partition(APP_M)
                # Preserve exact APP_M prefix (esbuild rewrites 'use strict' -> "use strict") and trailing })(YY);
                app_min = _mini(APP_M + app_tail, syntax=False)
                app_min = app_min.replace('(function(Y){"use strict";', "(function(Y){'use strict';", 1)
                if app_min.startswith(APP_M) and app_min.rstrip().endswith('})(YY);'):
                    cand = _mini(before_walk, syntax=True) + '\n;' + WALK_M + walk_body + '\n;\n' + _mini('/* ' + mid, syntax=True) + '\n;' + app_min
                    if cand.count(APP_M) == 1 and ('Core.Hooks=' in cand.partition(APP_M)[0] or 'YanyuanCore.Hooks=' in cand.partition(APP_M)[0]):
                        bundle = cand
bundle_name = 'app-' + hashlib.sha256(bundle.encode()).hexdigest()[:16] + '.js'
(destination / bundle_name).write_text(bundle)
style = (R / 'src/styles.css').read_bytes()
style_name = 'style-' + hashlib.sha256(style).hexdigest()[:16] + '.css'
(destination / style_name).write_bytes(style)

gallery = {'images': {}, 'places': {}}
# Provider map mosaics and development photos are not release assets.
paths = (set() if materials_webp_name else {'assets/materials-display.jpg'}) | {'assets/brand/ink-swallow.png', *appearance_files.values()}
if offline_mode:
    paths.add(texture_file)
paths.update('assets/campus-actors/' + name for name in actor_atlases)
manifest = scene_manifest
dist_manifest = {**manifest, 'atlas': atlas_webp_name} if atlas_webp_name else manifest
scene_paths = ([] if atlas_webp_name else [manifest['atlas']]) + codec_files
scene_out = destination / 'runtime/scene'
(scene_out / 'manifest.json').write_text(json.dumps(dist_manifest, ensure_ascii=False, separators=(',', ':')))
audit_rows = json.loads((scene_dir / 'bucket-hashes.json').read_text())
if len(audit_rows) != len(base_manifest['buckets']):
    raise ValueError('Mismatched source audit length')
for bucket in manifest['buckets'][len(audit_rows):]:
    audit_rows.append({'key': bucket['key']})
for row, bucket in zip(audit_rows, manifest['buckets']):
    if row['key'] != bucket['key']:
        raise ValueError('Mismatched scene audit record')
    row['dataHash'] = bucket['dataHash']
    row['vertexHash'] = manifest['meshes'][bucket['mesh']]['hash']
(scene_out / 'bucket-hashes.json').write_text(json.dumps(audit_rows, separators=(',', ':')))
if offline_mode:
    for chunk in manifest['chunks']:
        scene_paths.extend([chunk['file'], chunk['fallback']])
paths.update('assets/runtime-v46/scene/' + file for file in scene_paths)
scenery_dir = R / 'assets/runtime-v46/scenery'
LEGACY_SCENERY_SKIP = {'indices.bin', 'districts.bin.gz', 'walls.bin', '.v2-cache.json'}
if scenery_dir.is_dir():
    v3_scenery = build_scenery_v2(scenery_dir, destination / 'runtime/scenery', v3_only=not offline_mode)
    if v3_scenery.get('indicesV3'):
        LEGACY_SCENERY_SKIP.add('indices-v2.bin.gz')
    if v3_scenery.get('districtsV3'):
        LEGACY_SCENERY_SKIP.add('districts-v2.bin.gz')
    for file in sorted(scenery_dir.iterdir()):
        if file.is_file() and file.name != '.DS_Store' and file.name not in LEGACY_SCENERY_SKIP:
            paths.add('assets/runtime-v46/scenery/' + file.name)
optimized_webp = {'assets/appearance/' + name for name in (webp_stats.get('files') or {})}
for file in sorted(paths):
    if file in optimized_webp:
        continue
    assert file.startswith('assets/'), file
    target = destination / file.removeprefix('assets/').replace('runtime-v46/', 'runtime/', 1)
    target.parent.mkdir(parents=True, exist_ok=True)
    source = R / file
    if not target.exists() or target.stat().st_size != source.stat().st_size or target.stat().st_mtime_ns < source.stat().st_mtime_ns:
        copy_artifact(source, target)
page = re.sub(runtime_script_pattern, '', page)
for mode, (label, href) in MAP_LINKS.items():
    page = re.sub(r'<button data-mode="' + mode + r'"[^>]*>.*?</button>', '<a href="' + html.escape(href, quote=True) + '" target="_blank" rel="noopener" title="在地图官网打开">' + label + '</a>', page)
page = page.replace('<link rel="stylesheet" href="src/styles.css">', '<link rel="stylesheet" href="assets/' + style_name + '">')
preload_tags = '<link rel="preload" as="image" href="assets/' + (materials_webp_name or 'materials-display.jpg') + '">'
if scene_transport.get('parts'):
    first_part = html.escape('assets/runtime/scene/' + scene_transport['parts'][0]['file'], quote=True)
    preload_tags += "<script>if(location.protocol!=='file:'){var l=document.createElement('link');l.rel='preload';l.as='fetch';l.crossOrigin='anonymous';l.href='" + first_part + "';document.head.appendChild(l);}</script>"
page = page.replace('</head>', preload_tags + '</head>')
runtime_scripts = ''.join('<script defer src="assets/' + item['file'] + '"></script>' for item in runtime_data)
page = page.replace('</body>', runtime_scripts + '<script defer src="assets/' + bundle_name + '"></script></body>')
page = page.replace('src/assets/', 'assets/')
(R.parent / 'dist/index.html').write_text(page)
shutil.copytree(R.parent / 'docs/films', R.parent / 'dist/films', dirs_exist_ok=True,
                ignore=shutil.ignore_patterns('.DS_Store'))
(R.parent / 'dist/.nojekyll').touch()
for notice in ('LICENSE', 'DATA_LICENSE.md'):
    shutil.copy2(R.parent / notice, destination.parent / notice)
summary = {'version': release_version, 'mode': 'offline' if offline_mode else 'http-lean', 'htmlBytes': len(page.encode()), 'scriptBytes': len(bundle.encode()) + sum(item['bytes'] for item in runtime_data), 'appBundleBytes': len(bundle.encode()), 'deferredBuilderScripts': len(offline_builders), 'runtimeData': runtime_data, 'sceneCompressedBytes': manifest['packedStats']['compressedBytes'], 'sceneSourceHash': manifest['sourceHash'], 'images': len(gallery['images']), 'copiedAssets': len(paths) + 2, 'bundle': bundle_name}
summary['walkSupport'] = {**walk_files, 'rawBytes': len(walk_data), 'gzipBytes': len(walk_gzip), 'scriptBytes': len(walk_fallback)}
summary['sceneTransport'] = {'parts': len(scene_transport['parts']), 'bytes': sum(part['bytes'] for part in scene_transport['parts']), 'maxPartBytes': max(part['bytes'] for part in scene_transport['parts'])}
(destination / 'build-manifest.json').write_text(json.dumps(summary, indent=2))
print('Built fast page:', json.dumps(summary))

# Paired local checkouts share the completed campus build. Isolated staging and
# standalone release builds keep their own output.
game = R.parent.with_name('pku-gta')
if R.parent.name == 'pku' and (game / 'scripts/campus.py').is_file():
    subprocess.run([sys.executable, str(game / 'scripts/campus.py'), 'build', str(R.parent)], check=True)
    game_scenery = game / 'art/scenery'
    if game_scenery.is_dir():
        scenery_dir.mkdir(parents=True, exist_ok=True)
        dist_scenery = destination / 'runtime/scenery'
        dist_scenery.mkdir(parents=True, exist_ok=True)
        scenery_updated = False
        for file in sorted(game_scenery.iterdir()):
            if file.is_file() and file.name != '.DS_Store':
                dst_cache = scenery_dir / file.name
                src_bytes = file.read_bytes()
                if not dst_cache.is_file() or dst_cache.read_bytes() != src_bytes:
                    copy_artifact(file, dst_cache)
                    scenery_updated = True
                if file.name not in LEGACY_SCENERY_SKIP:
                    dst_dist = dist_scenery / file.name
                    if not dst_dist.is_file() or dst_dist.read_bytes() != src_bytes:
                        copy_artifact(file, dst_dist)
                        scenery_updated = True
        if scenery_updated:
            build_scenery_v2(scenery_dir, dist_scenery, v3_only=not offline_mode)
            subprocess.run([sys.executable, str(game / 'scripts/campus.py'), 'build', str(R.parent)], check=True)
    subprocess.run([sys.executable, str(R.parent / 'scripts/verify_shared_campus.py'), str(game)], check=True)
