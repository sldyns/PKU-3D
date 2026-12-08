"""Build the release website and its original-quality local assets."""
from pathlib import Path
import base64, gzip, hashlib, html, io, json, re, shutil, subprocess, sys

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

def runtime_scene_package(source, transport=None):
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
    if file == 'src/hall-court-roof.js':
        return '', ('HallCourtRoof', source)
    if file == 'src/hall-stage-roof.js':
        return '', ('HallStageRoof', source)
    if file == 'src/cai-portrait-surface.js':
        return '', ('CaiPortraitSurface', source)
    if file == 'src/office-qilin-carving.js':
        return '', ('OfficeQilinCarving', source)
    if file == 'src/li-memorial-court.js':
        visitor, paving = source.split('(function liMemorialPaving(Y)')
        return visitor, ('LiMemorialCourt', '(function liMemorialPaving(Y)' + paving)
    if file == 'src/honghu-office-front.js':
        return '', ('HonghuOfficeFront', source)
    if file == 'src/boya-windows.js':
        return '', ('BoyaWindows', source)
    if file == 'src/wenshi-eave.js':
        return '', ('WenshiEave', source)
    if file == 'src/snow-memorial.js':
        return '', ('SnowMemorial', source)
    if file == 'src/kaiyuan-xiezhi.js':
        visitor, mesh = source.split('(function kaiyuanXiezhiShape(Y)')
        return visitor, ('KaiyuanXiezhiShape', '(function kaiyuanXiezhiShape(Y)' + mesh)
    if file == 'src/westgate-drums.js':
        return '', ('WestGateDrums', source)
    if file == 'src/jingyuan-gate-garden.js':
        return '', ('JingyuanGateGarden', source)
    if file == 'src/central-landmarks.js':
        # Only the tablet's viewing coordinates are needed on a prepared scene.
        marker = "(function(Y){'use strict';"
        if source.count(marker) != 1:
            raise ValueError('Unexpected landmark builder wrapper')
        visit_data, builder = source.split(marker)
        return visit_data, ('CentralLandmarks', marker + builder)
    if file == 'src/westgate-lions318.js':
        match = re.search(r'const data=(\{.*?\}),G=Y.Geo;\n', source)
        if not match or source.count('const d=data[side]') != 1:
            raise ValueError('Unexpected westgate data wrapper')
        payload = 'YY.WestGateLionSource318=' + match.group(1) + ';'
        lean = source[:match.start()] + 'const G=Y.Geo;\n' + source[match.end():]
        lean = lean.replace('const d=data[side]', 'const d=Y.WestGateLionSource318[side]')
        return lean, ('WestGateLionSource318', payload)
    if file == 'src/island-upper-path.js':
        return '', ('IslandUpperPath', source)
    if file == 'src/island-entry-lamps.js':
        return '', ('IslandEntryLamps', source)
    if file == 'src/island-entry-steps.js':
        return '', ('IslandEntrySteps', source)
    if file == 'src/island-bridge-stonework.js':
        return '', ('IslandBridgeStonework', source)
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
json.loads(pick_cull)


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
scene_transport = build_startup_packs(
    scene_manifest, R / 'assets/runtime-v46/scene',
    destination / 'runtime/scene',
    pinned,
    derived=active_codecs)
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
(destination / walk_files['script']).write_bytes(walk_fallback)
release_version = (R.parent / 'VERSION').read_text().strip()
page = (R / 'index.html').read_text().replace('<span id="project-version"></span>', f'<span id="project-version">{release_version}</span>')
runtime_script_pattern = r'<script(?: data-runtime-only)? src="([^"]+)"></script>'
scripts = re.findall(runtime_script_pattern, page)
code = []
builder_data = []
runtime_data = []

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
    'src/tongyuan-inscriptions.js',
    'src/dormitory-number-discs.js',
    'src/science-building-signs.js',
    'src/science-building-plaques.js',
    'src/management-facade-signs.js',
    'src/yannan-door-plaques.js',
    'src/wangli-south-porch.js',
    'src/arts-and-foundation-signs.js',
    'src/daya-hall-inscriptions.js',
    'src/changchun-dining-signs.js',
    'src/faculty-canteen-signs.js',
    'src/jingyuan-library-signs.js',
    'src/shouren-centre-stone.js',
    'src/garden-court-inscriptions.js',
    'src/luce-window-notice.js',
    'src/wanzhong-plaque.js',
    'src/honghu-portal-plaques.js',
    'src/lianda-inscription.js',
    'src/climbing-wall-inscription.js',
    'src/chengze-facade-letters.js',
    'src/stone-inscription-faces.js',
    'src/international-studies-signs.js',
    'src/old-yard-signs.js',
    'src/langrun-court-plaques.js',
    'src/changchun-residential-gate.js',
    'src/second-tennis-inscriptions.js',
    'src/academic-wing-inscriptions.js',
    'src/langrun-office-couplets.js',
    'src/academic-yard-plaque.js', 'src/jinguang-facade-letters.js',
    'src/academic-facade-inscriptions.js', 'src/fang-west-pier-details.js', 'src/residence-number-plaques.js',
    'src/heritage-signs.js', 'src/sports-venue-signs.js',
    'src/service-building-signs.js', 'src/courtyard-building-signs.js',
    'src/research-entrance-signs.js', 'src/lau-hing-west-inscription.js',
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
        source = 'globalThis.__PKU_ACTOR_DATA(YY);delete globalThis.__PKU_ACTOR_DATA;'
    if file == 'src/engine.js':
        source = runtime_geometry_pages(source, scene_manifest)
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
        builder_data.append({'key': key, 'file': name})
    if file == 'src/app-v29.js':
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
        projected = runtime_scene_package(effective, scene_transport)
        # Apply the release path rewrite to the payload before emitting its file.
        payload = projected[len('YY.SCENE_PACKAGE46='):-1].replace('assets/runtime-v46/', 'assets/runtime/')
        source = emit_runtime_payload('YY.PICK_RANGE_CULL', pick_cull.replace('assets/runtime-v46/', 'assets/runtime/')) + '\n' + emit_runtime_payload('YY.SCENE_PACKAGE46', payload) + '\ndelete globalThis.__PKU_RUNTIME_DATA;'
    if file in asset_scripts:
        source = source.replace('assets/runtime-v46/', 'assets/runtime/')
    code.append('/* ' + file + ' */\n' + source)
bundle = '\n;\n'.join(code)
bundle_name = 'app-' + hashlib.sha256(bundle.encode()).hexdigest()[:16] + '.js'
(destination / bundle_name).write_text(bundle)
style = (R / 'src/styles.css').read_bytes()
style_name = 'style-' + hashlib.sha256(style).hexdigest()[:16] + '.css'
(destination / style_name).write_bytes(style)

gallery = {'images': {}, 'places': {}}
# Provider map mosaics and development photos are not release assets.
paths = {'assets/materials-display.jpg', texture_file, 'assets/brand/ink-swallow.png', *appearance_files.values()}
paths.update('assets/campus-actors/' + name for name in actor_atlases)
manifest = scene_manifest
scene_paths = [manifest['atlas']] + codec_files
scene_out = destination / 'runtime/scene'
(scene_out / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, separators=(',', ':')))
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
for chunk in manifest['chunks']:
    scene_paths.extend([chunk['file'], chunk['fallback']])
paths.update('assets/runtime-v46/scene/' + file for file in scene_paths)
for file in sorted(paths):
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
runtime_scripts = ''.join('<script defer src="assets/' + item['file'] + '"></script>' for item in runtime_data)
page = page.replace('</body>', runtime_scripts + '<script defer src="assets/' + bundle_name + '"></script></body>')
page = page.replace('src/assets/', 'assets/')
(R.parent / 'dist/index.html').write_text(page)
shutil.copytree(R.parent / 'docs/films', R.parent / 'dist/films', dirs_exist_ok=True,
                ignore=shutil.ignore_patterns('.DS_Store'))
(R.parent / 'dist/.nojekyll').touch()
for notice in ('LICENSE', 'DATA_LICENSE.md'):
    shutil.copy2(R.parent / notice, destination.parent / notice)
summary = {'version': release_version, 'htmlBytes': len(page.encode()), 'scriptBytes': len(bundle.encode()) + sum(item['bytes'] for item in runtime_data), 'runtimeData': runtime_data, 'sceneCompressedBytes': manifest['packedStats']['compressedBytes'], 'sceneSourceHash': manifest['sourceHash'], 'images': len(gallery['images']), 'copiedAssets': len(paths) + 2, 'bundle': bundle_name}
summary['walkSupport'] = {**walk_files, 'rawBytes': len(walk_data), 'gzipBytes': len(walk_gzip), 'scriptBytes': len(walk_fallback)}
summary['sceneTransport'] = {'parts': len(scene_transport['parts']), 'bytes': sum(part['bytes'] for part in scene_transport['parts']), 'maxPartBytes': max(part['bytes'] for part in scene_transport['parts'])}
(destination / 'build-manifest.json').write_text(json.dumps(summary, indent=2))
print('Built fast page:', json.dumps(summary))

# Paired local checkouts share the completed campus build. Isolated staging and
# standalone release builds keep their own output.
game = R.parent.with_name('pku-gta')
if R.parent.name == 'pku' and (game / 'scripts/campus.py').is_file():
    subprocess.run([sys.executable, str(game / 'scripts/campus.py'), 'build', str(R.parent)], check=True)
    subprocess.run([sys.executable, str(R.parent / 'scripts/verify_shared_campus.py'), str(game)], check=True)
