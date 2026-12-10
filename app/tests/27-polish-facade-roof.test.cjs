'use strict';
const { test, assert, fs, path, vm, crypto, zlib, ...H } = require('./helpers/vm-harness.cjs');
// === campus-base-entrance-polish ===
{ const campus = H.readJSON('data/campus.json'); const relief = H.readJSON('data/campus-relief.json'); const canopyEffective = H.readJSON('assets/runtime-v46/scene/canopy-effective.json');
const reliefEffective = H.readJSON('assets/runtime-v46/scene/relief-effective.json'); function createContext() { const ctx = H.createContext({ YY: { CAMPUS: structuredClone(campus) } }); H.loadScripts(ctx, [
'math', 'geometry', 'footprints', 'models', 'visibility', 'm2c1-bake-core', 'm2c2-bake-early', 'm2c1-runtime-core', 'm2c1-runtime-polish']); ctx.YY.CampusTerrain.configure(relief); return ctx.YY; }
function collectEmit(Y) { const records = []; const engine = { terrain: Y.CampusTerrain, add(key, g, m, colour, meta, uv = [0, 0, 1, 1]) { records.push({ key, g, m: new Float32Array(m), colour, meta: meta.slice(), uv }); } };
Y.CampusBaseEntrancePolish.emit(engine); return records; }
function simulateTerrainPlace(Y, records) { return records.map(r => { const pid = r.meta[1]; const m = new Float32Array(r.m); const dy = Y.CampusTerrain.objectHeight(pid, m[12], m[14]); m[13] += dy; return { ...r, m, pid, mat: r.meta[0] };
}); }
function worldBoundsY(g, m) { let minY = Infinity, maxY = -Infinity; const v = g.v; for (let i = 0; i < v.length; i += 8) { const wy = m[1] * v[i] + m[5] * v[i + 1] + m[9] * v[i + 2] + m[13]; if (wy < minY) minY = wy;
if (wy > maxY) maxY = wy; }
return { minY, maxY }; }
test('CampusBaseEntrancePolish exposes handles, fit, emit and respects compact geometry budget', () => { const Y = createContext(); const mod = Y.CampusBaseEntrancePolish; assert.equal(typeof mod.handles, 'function');
assert.equal(typeof mod.fit, 'function'); assert.equal(typeof mod.emit, 'function'); assert.equal(mod.handles('v30-plinth-8-undefined'), true); assert.equal(mod.handles('yiyuan46-source-cut-1-v30-plinth-46-undefined'), true);
assert.equal(mod.handles('v30-walls-8-undefined'), false); const records = collectEmit(Y); assert.ok(records.length > 0); let totalTris = 0; const boxGeos = new Set(); const uniqueGeos = new Set(); for (const r of records) {
assert.ok(r.g?.v?.length > 0, 'mesh has vertices'); assert.equal(r.g.v.length % 24, 0, 'complete triangles'); for (let i = 0; i < r.g.v.length; i++) assert.ok(Number.isFinite(r.g.v[i]), 'finite vertex attr');
for (let i = 0; i < 16; i++) assert.ok(Number.isFinite(r.m[i]), 'finite matrix entry'); totalTris += r.g.v.length / 24; uniqueGeos.add(r.g);
if (r.key === 'campus-base-foundation-skirt' || r.key.startsWith('campus-base-entry-')) boxGeos.add(r.g); }
assert.ok(totalTris < 70000, `total triangles ${totalTris} < 70000`); assert.equal(boxGeos.size, 1, 'reuses single Geo.box() across all skirts and entrance boxes'); for (const g of uniqueGeos) {
assert.ok(g.v.length * 4 < 1.5 * 1024 * 1024, 'each geometry buffer < 1.5 MB'); } });
test('10 sloped-terrain buildings receive continuous dressed-granite foundation skirts reaching terrain - 0.22 m', () => { const Y = createContext(); const placed = simulateTerrainPlace(Y, collectEmit(Y));
const skirts = placed.filter(r => r.key === 'campus-base-foundation-skirt'); const expectedPids = [113, 292, 25, 110, 115, 154, 387, 15, 388, 295]; for (const pid of expectedPids) { const list = skirts.filter(r => r.pid === pid);
assert.ok(list.length >= 1, `pid ${pid} has foundation skirt segments`); const f = campus.features.find(item => item.properties?.pickId === pid); const datum = Y.CampusTerrain.objectHeight(pid, ...f.properties.centre);
for (const seg of list) { assert.equal(seg.mat, 21, 'granite material 21'); if (pid === 25) assert.ok(seg.m[14] >= 195, `pid 25 skirt z=${seg.m[14]} clears Science 3 (8)`); const { minY, maxY } = worldBoundsY(seg.g, seg.m);
assert.ok(Math.abs(maxY - (datum + 0.045)) < 1e-4, `pid ${pid} skirt top seals plinth/wall base`); for (const su of [-0.5, 0.5]) { const wx = seg.m[12] + su * seg.m[0], wz = seg.m[14] + su * seg.m[2];
const tY = Y.CampusTerrain.height(wx, wz); assert.ok(minY <= tY - 0.215, `pid ${pid} skirt bottom ${minY.toFixed(3)} <= terrain ${tY.toFixed(3)} - 0.22`); } } } });
test('7 perimeter granite aprons + curbs use per-pid keys, conform to terrain, clear SW wall on 1338, and leave Science 3 checkerboard plaza untouched', () => { const Y = createContext();
const placed = simulateTerrainPlace(Y, collectEmit(Y)); const aprons = placed.filter(r => r.key.startsWith('campus-base-granite-apron-') && !r.key.startsWith('campus-base-granite-apron-curb-'));
const curbs = placed.filter(r => r.key.startsWith('campus-base-granite-apron-curb-')); const apronPids = [89, 249, 44, 2, 137, 138, 1338];
assert.deepEqual(aprons.map(r => r.pid).sort((a, b) => a - b), apronPids.slice().sort((a, b) => a - b)); assert.deepEqual(curbs.map(r => r.pid).sort((a, b) => a - b), apronPids.slice().sort((a, b) => a - b));
assert.equal(new Set(aprons.map(r => r.key)).size, apronPids.length, 'unique per-pid apron bucket keys'); assert.equal(new Set(curbs.map(r => r.key)).size, apronPids.length, 'unique per-pid curb bucket keys');
assert.equal(placed.some(r => r.key === 'campus-base-science3-plaza-link' || r.key === 'campus-base-science3-plaza-curb'), false, 'no diagonal plaza link on Science 3');
assert.equal(aprons.some(r => r.pid === 8), false, 'Science 3 perimeter apron omitted so science3-entry8-apron stays intact'); for (const item of [...aprons, ...curbs].filter(r => r.pid === 1338)) { const v = item.g.v;
for (let i = 0; i < v.length; i += 8) { const wx = item.m[0] * v[i] + item.m[4] * v[i + 1] + item.m[8] * v[i + 2] + item.m[12]; assert.ok(wx <= -306.49, `1338 ${item.key} clears east wing / SW perimeter wall (wx=${wx.toFixed(2)})`); } }
for (const r of [...aprons, ...curbs]) { assert.equal(r.mat, 21); const upNormals = r.g.v.filter((_, idx) => idx % 8 === 4 && _ > 0.5); assert.ok(upNormals.length > 0, 'has upward-facing paving normals'); }
const apron89 = aprons.find(r => r.pid === 89); const v89 = apron89.g.v; let checkedTop = 0; for (let i = 0; i < v89.length; i += 8) { if (v89[i + 4] <= 0.8) continue;
const wx = apron89.m[12] + v89[i], wy = apron89.m[13] + v89[i + 1], wz = apron89.m[14] + v89[i + 2]; const tY = Y.CampusTerrain.height(wx, wz); assert.ok(Math.abs(wy - (tY + 0.055)) < 0.01, 'apron top follows terrain + 0.055 m');
checkedTop++; }
assert.ok(checkedTop > 12); });
test('9 core v30 shells emit beveled stone plinth cap moldings at y=0.28..0.38 above datum', () => { const Y = createContext();
const g46 = Y.Footprints.walls({ type: 'Polygon', coordinates: [[[0, 0], [10, 0], [10, 5], [0, 5], [0, 0]]] }, 0.03, 0.30); const r46 = Float32Array.from([...Y.M.identity(), 1, 1, 1, 1, 10, 46, 0, 0, 0, 0, 1, 1]);
const resFit = Y.CampusBaseEntrancePolish.fit('yiyuan46-source-cut-1-v30-plinth-46-undefined', r46, new Float32Array(5), g46); assert.equal(resFit, null, 'fit records segments without mutating shared plinth mesh');
const placed = simulateTerrainPlace(Y, collectEmit(Y)); const caps = placed.filter(r => r.key === 'campus-base-plinth-cap'); const plinthPids = [8, 15, 17, 25, 45, 46, 100, 101, 120]; for (const pid of plinthPids) {
const items = caps.filter(r => r.pid === pid); assert.ok(items.length > 0, `pid ${pid} has plinth cap moldings`); const f = campus.features.find(item => item.properties?.pickId === pid);
const datum = Y.CampusTerrain.objectHeight(pid, ...f.properties.centre); for (const c of items) { assert.equal(c.mat, 21); const { minY, maxY } = worldBoundsY(c.g, c.m);
assert.ok(Math.abs((minY - datum) - 0.28) < 1e-4, 'plinth cap bottom at 0.28 above datum'); assert.ok(Math.abs((maxY - datum) - 0.38) < 1e-4, 'plinth cap top at 0.38 above datum'); } }
const caps8 = caps.filter(r => r.pid === 8); assert.ok(!caps8.some(c => Math.abs(c.m[12] - 408.5) < 1.5 && c.m[14] > 164 && c.m[14] < 180)); const caps25 = caps.filter(r => r.pid === 25);
assert.ok(!caps25.some(c => c.m[14] < 195 || (Math.abs(c.m[14] - 235) < 0.5 && Math.hypot(c.m[0], c.m[2]) > 30))); });
test('generic closed-shell buildings [261,882] receive canopy, glazed doorway, landing, and terrain-fitted steps while purged PIDs emit none', () => { const Y = createContext(); const placed = simulateTerrainPlace(Y, collectEmit(Y));
const pids = [261, 882]; const purged = [404, 567, 989, 335, 985, 861, 862, 863, 864, 883, 386, 387, 388, 223, 873, 874, 894, 896, 902, 906, 912, 984, 986, 987, 988, 319, 433]; for (const pid of purged) {
assert.equal(placed.some(r => r.pid === pid && r.key.startsWith('campus-base-entry-')), false, `purged pid ${pid} emits no generic entry`); }
assert.equal(placed.some(r => r.pid === 433 && (r.key === 'campus-base-foundation-skirt' || r.key === 'campus-base-plinth-cap')), false, '433 excluded from skirt & plinth cap'); for (const pid of pids) {
const byKey = k => placed.filter(r => r.pid === pid && r.key === k); const portals = byKey('campus-base-entry-portal'); const glass = byKey('campus-base-entry-door-glass'); const frames = byKey('campus-base-entry-door-frame');
const canopyF = byKey('campus-base-entry-canopy-frame'); const canopyG = byKey('campus-base-entry-canopy-glass'); const landing = byKey('campus-base-entry-landing'); const steps = byKey('campus-base-entry-step');
assert.equal(portals.length, 1, `pid ${pid} portal`); assert.equal(glass.length, 1, `pid ${pid} door glass`); assert.ok(frames.length >= 5, `pid ${pid} door mullions/handles`); assert.ok(canopyF.length >= 4, `pid ${pid} canopy frame`);
assert.equal(canopyG.length, 1, `pid ${pid} canopy glass`); assert.equal(landing.length, 1, `pid ${pid} landing`); assert.ok(steps.length >= 1, `pid ${pid} steps`); assert.equal(glass[0].mat, 5); assert.equal(canopyG[0].mat, 28);
assert.equal(canopyF[0].mat, 29); assert.equal(landing[0].mat, 21); assert.equal(steps[0].mat, 21); const f = campus.features.find(item => item.properties?.pickId === pid);
const datum = Y.CampusTerrain.objectHeight(pid, ...f.properties.centre); const landB = worldBoundsY(landing[0].g, landing[0].m); assert.ok(Math.abs((landB.maxY - datum) - 0.30) < 1e-4, `pid ${pid} landing top at datum + 0.30`);
const lastStep = steps[steps.length - 1]; const stepB = worldBoundsY(lastStep.g, lastStep.m); const stepTerr = Y.CampusTerrain.height(lastStep.m[12], lastStep.m[14]);
assert.ok(stepB.minY <= stepTerr - 0.08, `pid ${pid} bottom step embedded below terrain`); } });
test('CampusRoadVegetationPolish relieves facade-clipping canopies without removing trees or moving protected trees', () => { const Y = createContext(); const veg = Y.CampusRoadVegetationPolish;
const bldgs = campus.features.filter(f => f.properties?.kind === 'building' && !f.properties.supersededBy43 && (f.properties.height || 0) >= 4 && (f.geometry?.type === 'Polygon' || f.geometry?.type === 'MultiPolygon'));
function minBldgDist(x, z) { let best = Infinity; for (const b of bldgs) { const bb = b.properties.bounds; if (bb && Math.hypot(Math.max(bb[0] - x, 0, x - bb[2]), Math.max(bb[1] - z, 0, z - bb[3])) >= best) continue;
for (const pg of Y.Footprints.polygons(b.geometry)) for (const r of pg) for (let i = 1; i < r.length; i++) { best = Math.min(best, Y.Footprints.distSegment([x, z], r[i - 1], r[i])); }
if (Y.Footprints.inside([x, z], b.geometry)) return -best; }
return best; }
const clipIds = [850356, 850382, 850389, 850487, 850000, 850027, 850316, 850375, 812533, 812734, 812539, 850506, 850505, 850498, 850497, 850493, 850491, 815687, 850484, 850378, 850368, 800673, 800689, 800600, 800682, 850430, 800625, 850418,
850048]; for (const id of clipIds) { const orig = canopyEffective.campus.trees.find(t => t.id === id) || reliefEffective.campus.trees.find(t => t.id === id); assert.ok(orig, `tree ${id} present in scene`);
const adj = veg.describeTree(orig); assert.notEqual(adj, orig, `tree ${id} receives facade-clearance adjustment`); const dBefore = minBldgDist(...orig.point); const dAfter = minBldgDist(...adj.point);
const shiftDist = Math.hypot(adj.point[0] - orig.point[0], adj.point[1] - orig.point[1]); assert.ok(shiftDist === 0 || (shiftDist >= 0.79 && shiftDist <= 2.6), `tree ${id} shift ${shiftDist.toFixed(2)} bounded`);
assert.ok(dAfter >= dBefore - 1e-6, `tree ${id} never moves closer to building`); if (orig.point[1] > 740) assert.ok(adj.point[1] <= 748.5, `south tree ${id} stays inside perimeter wall z=752`);
const crAfter = adj.crownRadius ?? orig.crownRadius; const crBefore = orig.crownRadius; assert.ok(crAfter <= crBefore && crAfter >= crBefore * 0.54, `tree ${id} crown scale within 0.55..1.0`); }
const t378 = canopyEffective.campus.trees.find(t => t.id === 850378); const a378 = veg.describeTree(t378); assert.ok(a378.point[0] - t378.point[0] > 2.0, '850378 shifts east away from Building 16');
assert.ok(Math.abs(a378.crownRadius / t378.crownRadius - 0.58) < 0.01, '850378 scaled to 0.58'); for (const id of [805420, 805421, 815010, 850472, 850040, 850409]) { const t = reliefEffective.campus.trees.find(item => item.id === id);
assert.ok(t); assert.equal(veg.describeTree(t), t, `protected tree ${id} untouched`); }
const g = Y.Geo.box(); const testIds = [850356, 850382, 850487, 850472]; const rows = new Float32Array(testIds.length * 28); testIds.forEach((id, idx) => { const t = canopyEffective.campus.trees.find(item => item.id === id);
const h = t.height || 12; const m = Y.M.transform([t.point[0], 0, t.point[1]], [h, h, h], 0); rows.set([...m, 0.5, 0.6, 0.4, 1, 45, id, 1, 0, 0, 0, 1, 1], idx * 28); }); const spatial = Y.Visibility.prepare(rows, g);
const fitted = veg.fitTreeRows('tree46-broad-0-light', rows, spatial, g); assert.ok(fitted); assert.equal(fitted.count, testIds.length, 'zero trees removed'); assert.equal(fitted.data.length, rows.length);
assert.deepEqual(fitted.spatial, Y.Visibility.prepare(fitted.data, g), 'visibility bounds match updated matrices'); }); }
// === campus-building-polish-v22 ===
{ function loadV22() { const ctx = H.createContext({ YY: { CAMPUS: H.readJSON('data/campus.json') } }); H.loadScripts(ctx, ['math', 'geometry', 'footprints', 'm2c1-runtime-polish']); return ctx.YY; }
test('CampusBuildingPolishV22 handles, fits 1353 parapet, and emits terrain skirts cleanly', () => { const Y = loadV22(); const V = Y.CampusBuildingPolishV22;
assert.ok(V && typeof V.handles === 'function' && typeof V.fit === 'function' && typeof V.emit === 'function'); assert.equal(V.handles('box'), true); assert.equal(V.handles('v30-box-1353'), true);
assert.equal(V.handles('v30-walls-105'), false); function makeRow(pid, sx, sy, sz, y) { const r = new Float32Array(28); r[0] = sx; r[5] = sy; r[10] = sz; r[15] = 1; r[13] = y; r[21] = pid; return r; }
const rows = new Float32Array(56); rows.set(makeRow(1353, 12, 0.88, 0.29, 8.4), 0); rows.set(makeRow(105, 12, 0.88, 0.29, 8.4), 28); const res = V.fit('box', rows, null, null); assert.ok(res && res.data);
assert.ok(Math.abs(res.data[5] - 0.34) < 1e-5, '1353 parapet height must be capped to 0.34m'); assert.ok(Math.abs(res.data[13] - (8.4 - (0.88 - 0.34) * 0.5)) < 1e-5, '1353 parapet bottom must stay flush');
assert.ok(Math.abs(res.data[28 + 5] - 0.88) < 1e-5, 'other buildings remain unchanged'); assert.equal(V.fit('box', makeRow(99, 8, 0.88, 0.29, 12), null, null), null); const added = []; const engine = { terrain: {
height: (x, z) => (x + z) * 0.01 - 0.4, objectHeight: () => 0.2 }, add(key, geo, matrix, color, meta) { added.push({ key, geo, matrix, color, meta }); } }; V.emit(engine);
assert.ok(added.length > 200, 'expected systemic additions across campus'); assert.ok(added.length * 12 < 60000, 'triangle budget must stay strictly below 60,000 tris'); const excluded = new Set([422, 433, 913, 144]);
for (const item of added) { const pid = item.meta[1]; assert.ok(!excluded.has(pid), 'excluded building ' + pid + ' must never receive v22 additions'); }
const purgedDoors = new Set([404, 567, 989, 335, 985, 861, 862, 863, 864, 883, 386, 387, 388, 223, 873, 874, 894, 896, 902, 906, 912, 984, 986, 987, 988, 319]); for (const item of added) {
if (item.key.includes('thresholds') || item.key.includes('entries')) { assert.ok(!purgedDoors.has(item.meta[1]), 'purged building ' + item.meta[1] + ' must not receive entry thresholds'); } }
assert.ok(added.some(x => x.key === 'v22-slope-skirts'), 'sloped terrain skirts should be emitted');
assert.ok(!added.some(x => x.meta[1] === 895 && (x.key === 'v22-p2-coping' || x.key === 'v22-p2-thresholds')), 'bespoke-footprint 895 must not get P2 coping or canopy');
for (const pid of [45, 89, 184, 247, 249, 134, 181, 768, 1106, 1107, 850]) {
  assert.ok(!added.some(x => x.meta[1] === pid && /coping|pilasters/.test(x.key)), `non-footprint/non-building ${pid} must not get floating v22 coping/pilasters`);
} }); }
// === campus-facade-polish ===
{ const sceneDir = path.join(H.APP, 'assets', 'runtime-v46', 'scene'); const fCtx = H.createContext({ YY: { Geo: { box() { return { id: 'unit-box', v: new Float32Array(12 * 3 * 8) }; } }, M: { transform(pos, scale, yaw) {
const c = Math.cos(yaw || 0), s = Math.sin(yaw || 0); const sx = scale[0], sy = scale[1], sz = scale[2]; return [c * sx, 0, -s * sx, 0, 0, sy, 0, 0, s * sz, 0, c * sz, 0, pos[0], pos[1], pos[2], 1]; } } } });
H.loadScripts(fCtx, ['m2c1-runtime-polish']); const Polish = fCtx.YY.CampusFacadePolish; let cachedScene = null; const chunkCache = new Map(); function loadScene() { if (!cachedScene) {
cachedScene = JSON.parse(fs.readFileSync(path.join(sceneDir, 'relief-effective.json'), 'utf8')); }
return cachedScene; }
function readBucketRows(key) { const scene = loadScene(); const bucket = scene.buckets.find((b) => b.key === key); assert.ok(bucket, `Expected bucket ${key} in relief-effective.json`); const ref = bucket.data;
if (!chunkCache.has(ref.chunk)) { const meta = scene.chunks[ref.chunk]; const inflated = zlib.gunzipSync(fs.readFileSync(path.join(sceneDir, meta.file))); let raw = inflated; if (meta.shuffle) { raw = Buffer.allocUnsafe(inflated.length);
let q = 0; for (let lane = 0; lane < meta.shuffle; lane++) { for (let i = lane; i < raw.length; i += meta.shuffle) raw[i] = inflated[q++]; } }
chunkCache.set(ref.chunk, raw); }
const buf = chunkCache.get(ref.chunk); const copy = Buffer.from(buf.subarray(ref.offset, ref.offset + ref.length * 4)); return new Float32Array(copy.buffer, copy.byteOffset, ref.length); }
function collectByPid(rows, pid) { const out = []; for (let i = 0; i < rows.length; i += 28) { if (Math.round(rows[i + 21]) === pid) out.push(rows.slice(i, i + 28)); }
return out; }
test('CampusFacadePolish.handles covers target buckets and ignores unrelated ones', () => { assert.equal(typeof Polish.handles, 'function'); assert.equal(typeof Polish.fit, 'function'); assert.equal(typeof Polish.emit, 'function');
for (const key of ['v30-v17-glass', 'v30-v17-window-frame', 'v30-v17-lattice', '080-hotel-face-0-box', '080-hotel-face-0-080-hotel-face-0-aperture-boundary-#91958e-13', '044-facade-south-box', '044-facade-south-044-balcony-1-box',
'045-facade-south-045-balcony-2-box', '046-wing-balconies-box', 'v30-box', 'v30-v12-kai-screen', 'law102-envelope171-cut-1128-law102-entry170-cut-v30-clipped-102-kaiyuan-#273c3e|20|0', 'box', 'recessFrametrue',
'science3-east119-retained-0-science3-entry8-cut-0-v30-walls-8-undefined']) { assert.equal(Polish.handles(key), true, `Expected handles(${key}) to be true`); }
for (const key of ['080-court-retaining-wall', 'yy247-east-central-glass', 'road-asphalt', '']) { assert.equal(Polish.handles(key), false, `Expected handles(${key}) to be false`); } }); function makeRow(opts) {
const row = new Float32Array(28); const w = opts.w || 1, h = opts.h || 1, d = opts.d || 0.1; row[0] = opts.ux !== undefined ? opts.ux * w : w; row[2] = opts.uz !== undefined ? opts.uz * w : 0; row[5] = h;
row[8] = opts.nx !== undefined ? opts.nx * d : 0; row[10] = opts.nz !== undefined ? opts.nz * d : d; row[12] = opts.x || 0; row[13] = opts.y || 0; row[14] = opts.z || 0; const hex = opts.hex || '#ffffff';
const n = parseInt(hex.slice(1), 16); row[16] = ((n >> 16) & 255) / 255; row[17] = ((n >> 8) & 255) / 255; row[18] = (n & 255) / 255; row[20] = opts.mat || 24; row[21] = opts.pid || 0; row[23] = opts.part || 0; return row; }
function concatRows(list) { const out = new Float32Array(list.length * 28); list.forEach((r, idx) => out.set(r, idx * 28)); return out; }
test('fit extends barcode spacing fix to 352 and 377 without altering PerimeterPolish IDs or byteLength', () => { const glassScene = readBucketRows('v30-v17-glass'); const glassSceneRes = Polish.fit('v30-v17-glass', glassScene, null, null);
if (glassSceneRes) { assert.equal(glassSceneRes.data.byteLength, glassScene.byteLength); assert.equal(Polish.fit('v30-v17-glass', glassSceneRes.data, null, null), null); }
for (const pid of [352, 377]) { const src = glassSceneRes ? glassSceneRes.data : glassScene; const widths = collectByPid(src, pid).map((r) => Math.hypot(r[0], r[2]));
assert.ok(Math.min(...widths) >= 0.77, `Expected scene pid=${pid} min width >= 0.77`); }
const preGlass = concatRows([makeRow({ pid: 352, w: 0.516, h: 1.826, d: 0.1, x: 2.126, y: 2.612, z: -503.27, ux: -1, uz: 0, nx: 0, nz: -1 }),
makeRow({ pid: 352, w: 0.516, h: 1.826, d: 0.1, x: 3.001, y: 2.612, z: -503.27, ux: -1, uz: 0, nx: 0, nz: -1 }), makeRow({ pid: 352, w: 0.516, h: 1.826, d: 0.1, x: 3.876, y: 2.612, z: -503.27, ux: -1, uz: 0, nx: 0, nz: -1 }),
makeRow({ pid: 377, w: 0.695, h: 1.826, d: 0.1, x: -82.23, y: 2.652, z: -546.15, ux: -1, uz: 0, nx: 0, nz: -1 }), makeRow({ pid: 377, w: 0.695, h: 1.826, d: 0.1, x: -81.052, y: 2.652, z: -546.15, ux: -1, uz: 0, nx: 0, nz: -1 }),
makeRow({ pid: 354, w: 0.55, h: 1.8, d: 0.1, x: 10, y: 2.6, z: -500, ux: -1, uz: 0, nx: 0, nz: -1 }), makeRow({ pid: 354, w: 0.55, h: 1.8, d: 0.1, x: 10.9, y: 2.6, z: -500, ux: -1, uz: 0, nx: 0, nz: -1 })]); const preFrame = concatRows([
makeRow({ pid: 352, w: 0.676, h: 0.101, d: 0.16, x: 2.126, y: 3.525, z: -503.27, ux: -1, uz: 0, nx: 0, nz: -1 }), makeRow({ pid: 352, w: 0.13, h: 1.982, d: 0.16, x: 2.384, y: 2.612, z: -503.27, ux: -1, uz: 0, nx: 0, nz: -1 }),
makeRow({ pid: 377, w: 0.855, h: 0.101, d: 0.16, x: -82.23, y: 3.565, z: -546.15, ux: -1, uz: 0, nx: 0, nz: -1 })]); const preLattice = concatRows([
makeRow({ pid: 352, w: 0.516, h: 0.051, d: 0.09, x: 2.126, y: 2.10, z: -503.27, ux: -1, uz: 0, nx: 0, nz: -1 }), makeRow({ pid: 352, w: 0.075, h: 1.826, d: 0.085, x: 2.126, y: 2.612, z: -503.27, ux: -1, uz: 0, nx: 0, nz: -1 })]);
const gRes = Polish.fit('v30-v17-glass', preGlass, null, null); assert.ok(gRes); assert.equal(gRes.data.byteLength, preGlass.byteLength); assert.ok(Math.hypot(gRes.data[0], gRes.data[2]) >= 0.77);
assert.ok(Math.hypot(gRes.data[3 * 28], gRes.data[3 * 28 + 2]) >= 0.94); assert.deepEqual(Array.from(collectByPid(gRes.data, 354)[0]), Array.from(collectByPid(preGlass, 354)[0]));
const fRes = Polish.fit('v30-v17-window-frame', preFrame, null, null); assert.ok(fRes); assert.equal(fRes.data.byteLength, preFrame.byteLength); assert.ok(Math.hypot(fRes.data[0], fRes.data[2]) > 0.95);
assert.ok(Math.abs(Math.hypot(fRes.data[28], fRes.data[28 + 2]) - 0.13) < 0.001, 'Vertical jamb thickness preserved'); const lRes = Polish.fit('v30-v17-lattice', preLattice, null, null); assert.ok(lRes);
assert.equal(lRes.data.byteLength, preLattice.byteLength); assert.ok(Math.hypot(lRes.data[0], lRes.data[2]) >= 0.77); assert.equal(Polish.fit('v30-v17-window-frame', fRes.data, null, null), null);
assert.equal(Polish.fit('v30-v17-lattice', lRes.data, null, null), null); assert.equal(Polish.fit('v30-v17-glass', gRes.data, null, null), null); });
test('fit upgrades 286 Boya Hotel brick mat=13 to masonry mat=24 #a5a79e idempotently', () => { const preBoya = concatRows([makeRow({ pid: 286, mat: 13, hex: '#91958e', w: 4, h: 3, d: 0.2 }),
makeRow({ pid: 286, mat: 9, hex: '#475653', w: 1, h: 2, d: 0.1 })]); const res = Polish.fit('080-hotel-face-0-box', preBoya, null, null); assert.ok(res); assert.equal(res.data.byteLength, preBoya.byteLength);
assert.equal(Math.round(res.data[20]), 24); assert.ok(Math.abs(res.data[16] - 165 / 255) < 0.01); assert.ok(Math.abs(res.data[17] - 167 / 255) < 0.01); assert.ok(Math.abs(res.data[18] - 158 / 255) < 0.01);
assert.equal(Math.round(res.data[28 + 20]), 9); assert.equal(Polish.fit('080-hotel-face-0-box', res.data, null, null), null); for (const key of ['080-hotel-face-0-box', '080-hotel-face-0-080-hotel-face-0-aperture-boundary-#91958e-13']) {
const rows = readBucketRows(key); const out = Polish.fit(key, rows, null, null); const finalRows = out ? out.data : rows; for (let i = 0; i < finalRows.length; i += 28) { if (Math.round(finalRows[i + 21]) === 286) {
assert.notEqual(Math.round(finalRows[i + 20]), 13); } }
assert.equal(Polish.fit(key, finalRows, null, null), null); }
const rw = readBucketRows('080-court-retaining-wall'); assert.equal(Polish.fit('080-court-retaining-wall', rw, null, null), null); });
test('fit fixes 139/140/141 45-dorm saturated glass #4c5d63, 0.035m inset, and balcony wall-plane Z-fighting', () => {
const preGlass = makeRow({ pid: 139, mat: 5, hex: '#8aa3ad', w: 1.5, h: 1.6, d: 0.08, nx: 1, nz: 0, x: 10, y: 6, z: 20 }); const preRes = Polish.fit('044-facade-west-outer-box', preGlass, null, null);
assert.ok(preRes, 'Expected dorm glass fit on pre-fit mat=5 row'); assert.equal(preRes.data.byteLength, preGlass.byteLength); assert.ok(Math.abs(preRes.data[16] - 76 / 255) < 0.01); assert.ok(Math.abs(preRes.data[17] - 93 / 255) < 0.01);
assert.ok(Math.abs(preRes.data[18] - 99 / 255) < 0.01); const preShift = Math.hypot(preRes.data[12] - preGlass[12], preRes.data[14] - preGlass[14]);
assert.ok(Math.abs(preShift - 0.035) < 0.002, `Expected 0.035m mat=5 inset on synthetic glass, got ${preShift}`); assert.equal(Polish.fit('044-facade-west-outer-box', preRes.data, null, null), null);
for (const key of ['044-facade-west-outer-box', '045-facade-west-outer-box', '044-facade-south-box']) { const raw = readBucketRows(key); const res = Polish.fit(key, raw, null, null); const finalRows = res ? res.data : raw;
assert.equal(finalRows.byteLength, raw.byteLength); let m5Checked = 0; for (let i = 0; i < finalRows.length; i += 28) { if (Math.round(finalRows[i + 20]) === 5) { m5Checked++; assert.ok(Math.abs(finalRows[i + 16] - 76 / 255) < 0.01);
assert.ok(Math.abs(finalRows[i + 17] - 93 / 255) < 0.01); assert.ok(Math.abs(finalRows[i + 18] - 99 / 255) < 0.01); if (res) { const shift = Math.hypot(finalRows[i + 12] - raw[i + 12], finalRows[i + 14] - raw[i + 14]);
assert.ok(Math.abs(shift - 0.035) < 0.002, `Expected 0.035m mat=5 inset on ${key}, got ${shift}`); } } }
assert.ok(m5Checked > 0); assert.equal(Polish.fit(key, finalRows, null, null), null); }
const preBal044 = concatRows([makeRow({ pid: 139, mat: 24, hex: '#acb2a6', w: 3.28, h: 0.16, d: 1.68, x: 0, y: 7.14, z: 0.24 }), makeRow({ pid: 139, mat: 24, hex: '#bdc0b7', w: 0.07, h: 1.02, d: 1.65, x: -1.6, y: 7.73, z: 0.23 })]);
const bal044Res = Polish.fit('044-facade-south-044-balcony-1-box', preBal044, null, null); assert.ok(bal044Res); assert.ok(Math.hypot(bal044Res.data[8], bal044Res.data[10]) < 1.05); assert.ok(bal044Res.data[5] < 0.156);
assert.equal(Polish.fit('044-facade-south-044-balcony-1-box', bal044Res.data, null, null), null); const preBal046 = makeRow({ pid: 141, mat: 24, hex: '#acb2a6', w: 1.18, h: 0.16, d: 13.47, x: -394.638, y: 4.18, z: 462.0 });
const bal046Res = Polish.fit('046-wing-balconies-box', preBal046, null, null); assert.ok(bal046Res); assert.ok(Math.hypot(bal046Res.data[0], bal046Res.data[2]) < 0.70);
assert.equal(Polish.fit('046-wing-balconies-box', bal046Res.data, null, null), null); for (const balKey of ['044-facade-south-044-balcony-1-box', '045-facade-south-045-balcony-1-box']) { const rows = readBucketRows(balKey);
const out = Polish.fit(balKey, rows, null, null); const finalRows = out ? out.data : rows; for (let i = 0; i < finalRows.length; i += 28) { if (Math.round(finalRows[i + 20]) === 24) {
assert.ok(Math.hypot(finalRows[i + 8], finalRows[i + 10]) < 1.15); } }
assert.equal(Polish.fit(balKey, finalRows, null, null), null); } });
test('fit softens extreme moire contrast on 102 Kaiyuan louvers & backing without touching byteLength or mat=8', () => { const preVbox = concatRows([makeRow({ pid: 102, mat: 9, hex: '#475653', part: 1.50 }),
makeRow({ pid: 102, mat: 8, hex: '#ffffff', part: 1.50 }), makeRow({ pid: 99, mat: 9, hex: '#475653', part: 1.50 })]); const preVboxRes = Polish.fit('v30-box', preVbox, null, null); assert.ok(preVboxRes);
assert.equal(preVboxRes.data.byteLength, preVbox.byteLength); assert.ok(Math.abs(preVboxRes.data[16] - 86 / 255) < 0.01); assert.equal(preVboxRes.data[28 + 16], 1, 'mat=8 must stay untouched');
assert.equal(preVboxRes.data[2 * 28 + 16], preVbox[2 * 28 + 16], 'Non-102 rows must stay untouched'); assert.equal(Polish.fit('v30-box', preVboxRes.data, null, null), null); const preLight = makeRow({ pid: 102, mat: 24, hex: '#c9cac3' });
const lightRes = Polish.fit('v30-v12-kai-screen', preLight, null, null); assert.ok(lightRes); assert.ok(Math.abs(lightRes.data[16] - 0xb6 / 255) < 0.01); assert.equal(Polish.fit('v30-v12-kai-screen', lightRes.data, null, null), null);
const preDark = makeRow({ pid: 102, mat: 20, hex: '#273c3e' }); const darkRes = Polish.fit('law102-envelope171-cut-1128-law102-entry170-cut-v30-clipped-102-kaiyuan-#273c3e|20|0', preDark, null, null); assert.ok(darkRes);
assert.ok(Math.abs(darkRes.data[16] - 0x5b / 255) < 0.01); assert.equal(Polish.fit('law102-envelope171-cut-1128-law102-entry170-cut-v30-clipped-102-kaiyuan-#273c3e|20|0', darkRes.data, null, null), null);
const phase1Dark = makeRow({ pid: 102, mat: 20, hex: '#384448' }); const p1DarkRes = Polish.fit('law102-envelope171-cut-1128-law102-entry170-cut-v30-clipped-102-kaiyuan-#273c3e|20|0', phase1Dark, null, null); assert.ok(p1DarkRes);
assert.ok(Math.abs(p1DarkRes.data[16] - 0x5b / 255) < 0.01); const synBox = concatRows([makeRow({ pid: 405, mat: 28, hex: '#344a4b', w: 2.5, h: 5.2 }), makeRow({ pid: 405, mat: 29, hex: '#4f5e5b', w: 0.1, h: 5.35 }),
makeRow({ pid: 8, mat: 24, hex: '#c7cbbf', y: 13.72 }), makeRow({ pid: 8, mat: 5, hex: '#546c76', y: 11.28 }), makeRow({ pid: 99, mat: 24, hex: '#c7cbbf', y: 10.0 })]); const synBoxRes = Polish.fit('box', synBox, null, null);
assert.ok(synBoxRes); assert.equal(synBoxRes.data.byteLength, synBox.byteLength); assert.ok(Math.abs(synBoxRes.data[16] - 0x4f / 255) < 0.01);
assert.equal(Math.round(synBoxRes.data[2 * 28 + 20]), 18, '8 wall spandrel upgraded to grey-brick mat=18'); assert.equal(synBoxRes.data[4 * 28 + 16], synBox[4 * 28 + 16], 'non-target pid=99 untouched in box');
assert.equal(Polish.fit('box', synBoxRes.data, null, null), null); const synRec = makeRow({ pid: 8, mat: 9, hex: '#667875' }); const recRes = Polish.fit('recessFrametrue', synRec, null, null);
assert.ok(recRes && Math.round(recRes.data[20]) === 29 && Math.abs(recRes.data[16] - 0x65 / 255) < 0.01); assert.equal(Polish.fit('recessFrametrue', recRes.data, null, null), null);
const synRet = makeRow({ pid: 8, mat: 24, hex: '#bfc4bc' }); const retRes = Polish.fit('science3-east119-retained-0-science3-entry8-cut-0-v30-walls-8-undefined', synRet, null, null);
assert.ok(retRes && Math.round(retRes.data[20]) === 18 && Math.abs(retRes.data[16] - 0x85 / 255) < 0.01); assert.equal(Polish.fit('science3-east119-retained-0-science3-entry8-cut-0-v30-walls-8-undefined', retRes.data, null, null), null);
for (const key of ['v30-box', 'v30-v12-kai-screen', 'law102-envelope171-cut-1128-law102-entry170-cut-v30-clipped-102-kaiyuan-#273c3e|20|0']) { const rows = readBucketRows(key); const out = Polish.fit(key, rows, null, null);
assert.equal(Polish.fit(key, out ? out.data : rows, null, null), null); }
const roofRows = readBucketRows('law102-roof321-device-side-louver'); assert.equal(Polish.fit('law102-roof321-device-side-louver', roofRows, null, null), null); });
test('emit produces dressed-stone sills (25 buildings), 247/19 mullions, and all 8 articulated facades within triangle budget', () => { const emitted = []; const mockEngine = { add(key, geo, m, color, meta) {
emitted.push({ key, geo, m, color, meta }); } }; Polish.emit(mockEngine); assert.ok(emitted.length > 1800, `Expected > 1800 emitted boxes, got ${emitted.length}`); const totalTris = emitted.length * 12;
assert.ok(totalTris < 70000, `Total emitted tris (${totalTris}) must stay < 70,000`); const byKey = new Map(); for (const item of emitted) { assert.equal(item.geo.id, 'unit-box', 'Must reuse Geo.box()'); assert.equal(item.m.length, 16);
for (const v of item.m) assert.ok(Number.isFinite(v), `Non-finite transform in ${item.key}`); if (!byKey.has(item.key)) byKey.set(item.key, []); byKey.get(item.key).push(item); }
const sills = byKey.get('facade-polish-sill-stone') || []; assert.ok(sills.length * 12 < 50000, `Sill tris (${sills.length * 12}) must stay < 50,000`); const sillPids = new Set(sills.map((s) => s.meta[1])); const expectedSillPids = [
8, 15, 17, 22, 25, 45, 46, 100, 101, 120, 126, 305, 861, 862, 863, 864, 873, 874, 882, 883, 896, 902, 906, 912]; assert.equal(sillPids.has(433), false, 'Windowless 433 must not emit floating sills'); for (const pid of expectedSillPids) {
assert.equal(sillPids.has(pid), true, `Missing sills for pickId ${pid}`); }
for (const s of sills) { assert.equal(s.meta[0], 21); assert.equal(s.color, '#c6c3b6'); if (s.meta[1] === 25) { assert.ok(s.m[14] >= 195, `pid=25 sill z=${s.m[14]} must not overlap pid=8 (z<195)`);
assert.ok(s.m[13] <= 8.5, `pid=25 sill y=${s.m[13]} must stay within lowered 3F wings`); assert.ok(Math.abs(s.m[14] - 235) >= 0.5, `pid=25 sill z=${s.m[14]} must not float across z=235 seam`); }
if (s.meta[1] === 45) { assert.ok(!(Math.abs(s.m[12] - 18.943) < 0.5 && s.m[13] > 7.5), '45 must not emit floating diagonal sill over recessed facade'); } }
const m247 = byKey.get('facade-polish-mullion-247') || []; assert.ok(m247.length >= 20, `Expected >= 20 boxes for 247 mullions, got ${m247.length}`);
assert.ok(m247.every((x) => x.meta[0] === 29 && x.color === '#495257' && x.meta[1] === 247)); assert.ok(m247.every((x) => x.m[13] - x.m[5] * 0.5 >= 9.2 && x.m[13] + x.m[5] * 0.5 <= 53.0));
const m19 = byKey.get('facade-polish-mullion-19') || []; assert.ok(m19.length >= 160, `Expected >= 160 boxes for 19 mullions + east wing reveals, got ${m19.length}`);
assert.ok(m19.some((x) => x.meta[0] === 24 && x.color === '#9da299'), '19 east wing floor reveal bands'); assert.ok(m19.every((x) => x.m[13] + x.m[5] * 0.5 <= 18.4), '19 grounded to site-effective Y <= 18.4');
const climb = byKey.get('facade-polish-768-climb') || []; assert.ok(climb.length >= 70, `Expected >= 70 boxes for 768/177 climbing wall, got ${climb.length}`);
assert.ok(climb.some((x) => x.meta[1] === 768), 'Must include 768 gantry elements'); assert.ok(climb.some((x) => x.meta[1] === 177), 'Must include 177 climbing wall elements'); for (const item of climb) {
const x = item.m[12], y = item.m[13], z = item.m[14]; const h = item.m[5]; if (x > 114.6 && x < 115.9 && z > -289.6 && z < -286.3) { const yLo = y - h * 0.5, yHi = y + h * 0.5;
assert.ok(yHi < 7.1 || yLo > 12.6, `Climbing wall bar overlapped motto box at y=[${yLo}, ${yHi}]`); } }
assert.ok((byKey.get('facade-polish-249-pilasters') || []).length >= 25, '249 pilasters/stringcourses'); assert.ok((byKey.get('facade-polish-99-south') || []).length >= 10, '99 south end-wall joints/pilasters');
const c101 = byKey.get('facade-polish-101-core') || []; assert.ok(c101.length >= 40, '101 louver fins/reveals'); for (const item of c101) { const x = item.m[12], z = item.m[14];
assert.equal(x > 322.9 && x < 325.1 && z > -312 && z < -305, false, '101 louvers must stay clear of sign'); }
const m6 = byKey.get('facade-polish-6-lobby') || []; assert.ok(m6.length >= 100, '6 lower-2F mullions and granite piers across W/E/N/S'); assert.ok(m6.some((x) => x.meta[0] === 29) && m6.some((x) => x.meta[0] === 21));
assert.ok(m6.every((x) => x.m[13] - x.m[5] * 0.5 >= -0.05 && x.m[13] + x.m[5] * 0.5 <= 8.45), '6 grounded to y=[0..8.40]'); assert.ok((byKey.get('facade-polish-115-wall') || []).length >= 20, '115 pilasters & coping');
const v92 = byKey.get('facade-polish-92-void') || []; assert.ok(v92.length >= 10, '92 west recessed void glazing & mullions'); assert.ok(v92.some((x) => x.meta[0] === 28) && v92.some((x) => x.meta[0] === 29));
assert.ok(v92.every((x) => x.m[13] - x.m[5] * 0.5 >= 0.65 && x.m[13] + x.m[5] * 0.5 <= 5.2), '92 grounded above stone landing to y=[0.68..5.07]'); const b83 = byKey.get('facade-polish-83-sidewalls') || [];
assert.ok(b83.length >= 70, `Expected >= 70 boxes for 83 (33/34A/34B) sidewalls, got ${b83.length}`); assert.ok(b83.some((x) => x.meta[0] === 21) && b83.some((x) => x.meta[0] === 24));
assert.ok(b83.every((x) => x.meta[1] === 83 && x.m[13] + x.m[5] * 0.5 <= 19.15)); const n391 = byKey.get('facade-polish-391-north') || []; assert.ok(n391.length >= 140, `Expected >= 140 boxes for 391 north road facade, got ${n391.length}`);
assert.ok(n391.every((x) => x.meta[1] === 391 && x.m[14] < -443.5)); const b405 = byKey.get('facade-polish-405-bays') || []; assert.ok(b405.length >= 100, `Expected >= 100 boxes for 405 refined curtain bays, got ${b405.length}`);
assert.ok(b405.every((x) => x.meta[1] === 405)); const w8 = byKey.get('facade-polish-8-walls') || []; assert.ok(w8.length >= 700, `Expected >= 700 boxes for 8 grey-brick + red-frame rhythm, got ${w8.length}`);
assert.ok(w8.every((x) => x.meta[1] === 8)); assert.ok(w8.some((x) => x.color === '#653633' && x.meta[0] === 29)); assert.ok(w8.some((x) => x.color === '#858d8b' && x.meta[0] === 18)); }); }
// === campus-landmark-polish ===
{ const relief = H.readJSON('data/campus-relief.json'); const campus = H.readJSON('data/campus.json'); function loadEnv() { const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry', 'm2c1-runtime-core', 'm2c1-runtime-polish']);
ctx.YY.CampusTerrain.configure(relief); return { YY: ctx.YY, terrain: ctx.YY.CampusTerrain, campus }; }
function collectEmit(YY, terrain) { const groups = new Map(); const engine = { terrain, add(key, g, m, colour, meta = [0, 0, 0, 0], uv = [0, 0, 1, 1]) { let group = groups.get(key); if (!group) { group = { key, g, rows: [] };
groups.set(key, group); } else { assert.equal(group.g, g, `bucket "${key}" reused with a different geometry instance`); }
group.rows.push({ m: Array.from(m), colour, mat: meta[0], pickId: meta[1], uv, }); }, }; const stats = YY.CampusLandmarkPolish.emit(engine); return { groups, stats }; }
function worldBboxAfterTerrainPlace(group, terrain) { const v = group.g.v; const min = [Infinity, Infinity, Infinity]; const max = [-Infinity, -Infinity, -Infinity]; for (const row of group.rows) { const m = row.m;
const x = m[12], z = m[14]; const dy = terrain.objectHeight(row.pickId, x, z); const ty = m[13] + (Number.isFinite(dy) ? dy : 0); for (let i = 0; i < v.length; i += 8) { const lx = v[i], ly = v[i + 1], lz = v[i + 2];
const wx = m[0] * lx + m[4] * ly + m[8] * lz + x; const wy = m[1] * lx + m[5] * ly + m[9] * lz + ty; const wz = m[2] * lx + m[6] * ly + m[10] * lz + z;
assert.ok(Number.isFinite(wx) && Number.isFinite(wy) && Number.isFinite(wz), `Non-finite vertex in ${group.key}`); if (wx < min[0]) min[0] = wx; if (wx > max[0]) max[0] = wx; if (wy < min[1]) min[1] = wy; if (wy > max[1]) max[1] = wy;
if (wz < min[2]) min[2] = wz; if (wz > max[2]) max[2] = wz; } }
return { min, max }; }
test('CampusLandmarkPolish exposes handles, fit, emit and idempotently tones 178/188 buckets', () => { const { YY } = loadEnv(); const P = YY.CampusLandmarkPolish;
assert.ok(P && typeof P.handles === 'function' && typeof P.fit === 'function' && typeof P.emit === 'function'); assert.equal(P.handles('box'), false); assert.equal(P.handles('v30-box'), false);
assert.equal(P.handles('058-south-porch-provisional-box'), true); assert.equal(P.handles('058-main-red-gable-4.2'), true); assert.equal(P.handles('052-white-gable-4.9'), true);
assert.equal(P.handles('052-red-gable-boards-wide-board-4.875'), true); assert.equal(P.handles('052-central-tiled-entry-provisional-box'), true); const geom = { v: new Float32Array(24) }; const spatial = new Float32Array(10);
const rows = new Float32Array(56); rows[12] = 140; rows[13] = 5; rows[14] = 85; rows[16] = 0.773; rows[17] = 0.780; rows[18] = 0.729; rows[19] = 1; rows[20] = 24; rows[21] = 188;
rows[28 + 16] = 0.2; rows[28 + 17] = 0.3; rows[28 + 18] = 0.3; rows[28 + 19] = 1; rows[28 + 20] = 5; rows[28 + 21] = 188; const origBytes = rows.byteLength; const fitted = P.fit('058-south-porch-provisional-box', rows, spatial, geom);
assert.ok(fitted); assert.equal(fitted.data.byteLength, origBytes); assert.equal(fitted.geometry, geom); assert.equal(fitted.spatial, spatial); assert.equal(fitted.data[20], 21); assert.ok(fitted.data[16] < 0.72 && fitted.data[17] < 0.72);
assert.equal(fitted.data[28 + 20], 5); const second = P.fit('058-south-porch-provisional-box', fitted.data, fitted.spatial, fitted.geometry); assert.equal(second, null); const gable = new Float32Array(28);
gable[16] = 0.714; gable[17] = 0.420; gable[18] = 0.361; gable[19] = 1; gable[20] = 24; gable[21] = 188; const gFit = P.fit('058-main-red-gable-4.2', gable, new Float32Array(5), geom); assert.ok(gFit && gFit.data[16] < 0.60);
assert.equal(P.fit('058-main-red-gable-4.2', gFit.data, gFit.spatial, gFit.geometry), null); assert.equal(P.fit('box', rows, spatial, geom), null); assert.equal(P.fit('v30-box', rows, spatial, geom), null); });
test('emit stays well under 50k triangle budget and produces valid geometry across all 4 landmark groups', () => { const { YY, terrain } = loadEnv(); const { groups, stats } = collectEmit(YY, terrain);
assert.ok(stats.triangles > 5000 && stats.triangles < 50000, `Unexpected triangle count: ${stats.triangles}`); assert.ok(groups.size >= 20, `Expected >= 20 buckets, got ${groups.size}`); for (const group of groups.values()) {
const bb = worldBboxAfterTerrainPlace(group, terrain); assert.ok(bb.max[0] > bb.min[0] && bb.max[1] > bb.min[1] && bb.max[2] > bb.min[2], `Degenerate bbox for ${group.key}`); } });
test('Centennial Hall (45) emits octagonal roof ribs, tower coping/louvers, arcade mullions & grounded plaza/planter curbs', () => { const { YY, terrain } = loadEnv(); const { groups } = collectEmit(YY, terrain);
const ribs = groups.get('landmark-polish-hall45-roof-ribs'); assert.ok(ribs && ribs.rows.every((r) => r.mat === 29 && r.pickId === 45)); const ribBB = worldBboxAfterTerrainPlace(ribs, terrain);
assert.ok(ribBB.min[0] >= 15 && ribBB.max[0] <= 25 && ribBB.min[1] >= 15.5 && ribBB.max[1] <= 17.6); const louvers = groups.get('landmark-polish-hall45-tower-trim'); assert.ok(louvers && louvers.rows.length > 60);
const louverBB = worldBboxAfterTerrainPlace(louvers, terrain); assert.ok(louverBB.min[1] >= 18.0 && louverBB.max[1] <= 25.4); const mullions = groups.get('landmark-polish-hall45-arcade-mullions');
assert.ok(mullions && mullions.rows.every((r) => r.mat === 29)); assert.ok(mullions.rows.length >= 45); const planterCurb = groups.get('landmark-polish-hall45-planter-curb');
assert.ok(planterCurb && planterCurb.rows.every((r) => r.mat === 21)); for (const row of planterCurb.rows) { const wx = row.m[12], wz = row.m[14]; const wyCenter = row.m[13] + terrain.objectHeight(45, wx, wz);
const th = terrain.height(wx, wz); assert.ok(wyCenter >= th - 0.05 && wyCenter <= th + 0.25, `Planter curb off terrain at (${wx.toFixed(1)}, ${wz.toFixed(1)}): ${wyCenter.toFixed(3)} vs ${th.toFixed(3)}`); } });
test('History Museum (57) emits granite steps, sloped cheek walls & rails, curved plaza curb, and hip roof ribs', () => { const { YY, terrain } = loadEnv(); const { groups } = collectEmit(YY, terrain);
const steps = groups.get('landmark-polish-museum57-steps'); assert.equal(steps.rows.length, 20); const stepBB = worldBboxAfterTerrainPlace(steps, terrain);
assert.ok(stepBB.min[0] >= -347.5 && stepBB.max[0] <= -343.5 && stepBB.max[1] >= 4.4 && stepBB.min[1] <= 1.6); const rails = groups.get('landmark-polish-museum57-handrails'); assert.ok(rails && rails.rows.every((r) => r.mat === 29));
const westCheek = groups.get('landmark-polish-museum57-cheek-west'); const eastCheek = groups.get('landmark-polish-museum57-cheek-east'); assert.ok(westCheek && eastCheek);
const plazaCurb = groups.get('landmark-polish-museum57-plaza-curb'); const curbBB = worldBboxAfterTerrainPlace(plazaCurb, terrain);
assert.ok(curbBB.min[0] <= -375.5 && curbBB.max[2] >= 3.5 && curbBB.min[2] <= -21.5, '57 curb traces outer plaza perimeter cleanly'); const roofRibs = groups.get('landmark-polish-museum57-roof-ribs');
const roofBB = worldBboxAfterTerrainPlace(roofRibs, terrain); assert.ok(roofBB.max[1] >= 12.5 && roofBB.min[1] >= 9.0); });
test('Historic courtyards (163/165/166/178/188) & Yannan villas receive trims, gate arch, chimneys, ridge tiles, window frames & steps', () => { const { YY, terrain } = loadEnv(); const { groups } = collectEmit(YY, terrain);
const cornices = groups.get('landmark-polish-courtyard-cornices'); assert.ok(cornices && cornices.rows.every((r) => r.pickId === 163), 'Only 163 may emit gable cornice beams; 165/166 floating triangles must be absent');
const corniceBB = worldBboxAfterTerrainPlace(cornices, terrain); assert.ok(corniceBB.max[1] <= 12.1, `163 cornices must stay at eave/stringcourse height (<=12.1m), not cut across roof (got ${corniceBB.max[1]})`);
const y258Dormers = groups.get('landmark-polish-yannan258-dormers'); const y258DormerGable = groups.get('landmark-polish-yannan258-dormer-gable'); const y258DormerRoof = groups.get('landmark-polish-yannan258-dormer-roof');
const y258Porch = groups.get('landmark-polish-yannan258-porch'); assert.ok(y258Dormers && y258Dormers.rows.length >= 24 && y258Dormers.rows.every((r) => r.pickId === 258));
assert.ok(y258DormerGable && y258DormerGable.rows.length === 4 && y258DormerGable.rows.every((r) => r.pickId === 258)); assert.ok(y258DormerRoof && y258DormerRoof.rows.length === 4 && y258DormerRoof.rows.every((r) => r.pickId === 258));
assert.equal(y258Porch, undefined, '258 duplicate unrotated south porch must be absent'); const y258Pots = groups.get('landmark-polish-villa-chimney-pot').rows.filter((r) => r.pickId === 258);
assert.ok(y258Pots.every((r) => r.m[13] + terrain.objectHeight(258, r.m[12], r.m[14]) <= 15.1), '258 chimney pots toned down'); const luceCaihua = groups.get('landmark-polish-luce144-caihua');
const luceLattice = groups.get('landmark-polish-luce144-lattice'); const luceBenches = groups.get('landmark-polish-luce144-benches'); assert.ok(luceCaihua && luceCaihua.rows.length === 24);
assert.ok(luceLattice && luceLattice.rows.length >= 56); assert.ok(luceBenches && luceBenches.rows.length >= 42); const zhibeiziWalls = groups.get('landmark-polish-zhibeizi-walls');
assert.ok(zhibeiziWalls && zhibeiziWalls.rows.length >= 30 && zhibeiziWalls.rows.every((r) => r.pickId === 290)); const zwBB = worldBboxAfterTerrainPlace(zhibeiziWalls, terrain);
assert.ok(zwBB.max[0] <= 393.5, 'Zhibeizi east wall clears footway 512'); const honghuTerrace = groups.get('landmark-polish-honghu-terrace');
assert.ok(honghuTerrace && honghuTerrace.rows.some((r) => r.pickId === 337) && honghuTerrace.rows.some((r) => r.pickId === 339)); const hhBB = worldBboxAfterTerrainPlace(honghuTerrace, terrain);
assert.ok(hhBB.min[1] <= -0.50 && hhBB.max[1] >= 0.30, 'Honghu stepped stone terrace meets Red Lake (-0.45m)'); const plinths = groups.get('landmark-polish-courtyard-plinths'); const plinthPicks = new Set(plinths.rows.map((r) => r.pickId));
assert.ok(plinthPicks.has(163) && plinthPicks.has(165) && plinthPicks.has(166)); const gateArch = groups.get('landmark-polish-jingyuan165-gate-arch'); assert.ok(gateArch && gateArch.rows.some((r) => r.pickId === 165 && r.mat === 21));
const archBB = worldBboxAfterTerrainPlace(gateArch, terrain); assert.ok(archBB.min[2] >= 124.5 && archBB.max[2] <= 130.0 && archBB.max[1] >= 5.6); const handrails = groups.get('landmark-polish-courtyard-handrails');
const picks = new Set(handrails.rows.map((r) => r.pickId)); assert.ok(picks.has(178) && picks.has(188)); const ridges = groups.get('landmark-polish-villa-ridge-tiles'); const chimneys = groups.get('landmark-polish-villa-chimney-shaft');
const trims = groups.get('landmark-polish-villa-window-trim'); const steps = groups.get('landmark-polish-villa-steps'); assert.ok(ridges && chimneys && trims && steps); const villaPicks = new Set(chimneys.rows.map((r) => r.pickId));
for (const id of [258, 259, 260, 262, 263, 264, 265, 266, 267, 268, 269, 801, 802, 803, 804]) { assert.ok(villaPicks.has(id), `Villa ${id} missing chimney`); }
const ridges268 = ridges.rows.filter((r) => r.pickId === 268); assert.equal(ridges268.length, 0, '268 rolled roof has no straight ridge bars'); const ridges801 = ridges.rows.filter((r) => r.pickId === 801);
assert.ok(ridges801.every((r) => r.m[12] < -146.7 || r.m[12] > -144.6), '801 ridge splits clear of dormer'); assert.equal(steps.rows.some((r) => r.pickId === 264), false, '264 has no fake south-wall steps');
assert.ok(trims.rows.length >= 225, `Expected >= 225 villa window/door trims, got ${trims.rows.length}`); assert.ok(trims.rows.every((r) => r.mat === 24)); assert.ok(steps.rows.every((r) => r.mat === 21)); });
test('West Gate twin-pond causeway (451), Langrun SE bridge (472 across water 3) & south crossing (477) respect clearances and grounding', () => { const { YY, terrain, campus: cam } = loadEnv(); const { groups } = collectEmit(YY, terrain);
const causeway = groups.get('landmark-polish-westgate-causeway-parapet'); assert.ok(causeway && causeway.rows.every((r) => r.pickId === 451 && r.mat === 21));
const road451 = cam.features.find((f) => f.properties.pickId === 451).geometry.coordinates; const w246 = cam.features.find((f) => f.properties.pickId === 246).geometry.coordinates[0];
const w278 = cam.features.find((f) => f.properties.pickId === 278).geometry.coordinates[0]; function distToPolyline(px, pz, pts) { let best = Infinity; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1];
const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz; const t = l2 > 0 ? Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / l2)) : 0; best = Math.min(best, Math.hypot(px - (a[0] + t * dx), pz - (a[1] + t * dz))); }
return best; }
for (const row of causeway.rows) { const px = row.m[12], pz = row.m[14]; const dRoad = distToPolyline(px, pz, road451);
assert.ok(dRoad >= 2.85, `Causeway parapet (${px.toFixed(2)}, ${pz.toFixed(2)}) encroaches on 5.5m road (dist=${dRoad.toFixed(2)})`); assert.equal(YY.M.pointInPoly([px, pz], w246), false, 'Causeway parapet landed inside pond 246');
assert.equal(YY.M.pointInPoly([px, pz], w278), false, 'Causeway parapet landed inside pond 278'); }
const b472Stone = groups.get('landmark-polish-langrun472-bridge-stone'); const b472Timber = groups.get('landmark-polish-langrun472-bridge-timber'); const b472Rails = groups.get('landmark-polish-langrun472-bridge-rails');
assert.ok(b472Stone && b472Timber && b472Rails); assert.ok(b472Stone.rows.every((r) => r.pickId === 472 && r.mat === 21)); assert.ok(b472Timber.rows.every((r) => r.pickId === 472 && r.mat === 20));
assert.ok(b472Rails.rows.every((r) => r.pickId === 472 && r.mat === 29)); const s472BB = worldBboxAfterTerrainPlace(b472Stone, terrain); const t472BB = worldBboxAfterTerrainPlace(b472Timber, terrain);
const r472BB = worldBboxAfterTerrainPlace(b472Rails, terrain); assert.ok(s472BB.min[1] <= -0.15, `472 bridge abutments must ground below pond bed (~0.01m), got minY=${s472BB.min[1]}`);
assert.ok(t472BB.min[1] >= 1.25 && t472BB.max[1] >= 1.53, '472 cambered deck must stay cleanly above water 3 (0.50m) & bridge plate (1.28m)');
assert.ok(r472BB.max[1] - t472BB.max[1] >= 0.90, '472 guardrail height expected ~0.95m above deck'); assert.ok(s472BB.min[2] <= -495.0 && s472BB.max[2] >= -484.8, '472 bridge must span wetSpan (-494.3..-485.5)');
const road472 = cam.features.find((f) => f.properties.pickId === 472).geometry.coordinates; for (const row of b472Rails.rows) { const dRoad472 = distToPolyline(row.m[12], row.m[14], road472);
assert.ok(dRoad472 >= 2.00, `472 bridge guardrail encroaches on >=3.6m clear roadway (dist=${dRoad472.toFixed(2)})`); }
const stoneBridge = groups.get('landmark-polish-langrun-se-bridge-stone'); const timberBridge = groups.get('landmark-polish-langrun-se-bridge-timber'); const bridgeRails = groups.get('landmark-polish-langrun-se-bridge-rails');
assert.ok(stoneBridge && timberBridge && bridgeRails); const stoneBB = worldBboxAfterTerrainPlace(stoneBridge, terrain); const timberBB = worldBboxAfterTerrainPlace(timberBridge, terrain);
const railsBB = worldBboxAfterTerrainPlace(bridgeRails, terrain); assert.ok(stoneBB.min[1] <= -1.05, `Bridge abutments must ground below -0.95m bed, got minY=${stoneBB.min[1]}`);
assert.ok(timberBB.max[1] >= 0.40, `Cambered deck crest expected >= 0.40m, got ${timberBB.max[1]}`); assert.ok(railsBB.max[1] - timberBB.max[1] >= 0.90, 'Guardrail height expected ~0.95m above deck');
assert.ok(stoneBB.min[2] <= -365.5 && stoneBB.max[2] >= -357.2, 'Bridge must span water 358 crossing (-363.8..-358.6)'); for (const row of bridgeRails.rows) {
assert.ok(Math.abs(row.m[12] - 67.42) >= 1.90, `Bridge guardrail encroaches on 4m road lane at x=${row.m[12].toFixed(2)}`); } }); }
// === campus-roof-polish ===
{ const campus = H.readJSON('data/campus.json'); function loadCampusRoofContext(withCampus = true) { const ctx = H.createContext(withCampus ? { YY: { CAMPUS: campus } } : {});
H.loadScripts(ctx, ['math', 'geometry', 'models', 'footprints', 'm2c1-bake-core', 'm2c2-bake-early', 'm2c1-runtime-polish']); ctx.YY.CampusTerrain = { objectHeight() { return 0; } }; return ctx; }
function makeRow(ctx, hex, mat, pid, y = 0) { const row = new Float32Array(28); row[0] = 1; row[5] = 1; row[10] = 1; row[13] = y; row[15] = 1; const rgb = ctx.YY.M.color(hex); row[16] = rgb[0]; row[17] = rgb[1]; row[18] = rgb[2];
row[19] = 1; row[20] = mat; row[21] = pid; return row; }
function expectRgbClose(rows, offset, ctx, hex) { const expected = ctx.YY.M.color(hex); for (let c = 0; c < 3; c++) { assert.ok(Math.abs(rows[offset + 16 + c] - expected[c]) < 2e-3,
`channel ${c} expected ${expected[c]} (${hex}), got ${rows[offset + 16 + c]}`); } }
test('handles filters target buckets and skips v30-flat-roof-1-west and box buckets', () => { const { YY } = loadCampusRoofContext(false); const P = YY.CampusRoofPolish; for (const key of ['box', '022-flat-roof-33', '022-flat-roof-34A',
'022-flat-roof-34B-placeholder', '031-east-service-cap', '040-southwest-three-caps-roof-cap', '173-flat-roof-centre', 'resource-hotel338-flat-roof', 'v30-flat-roof-15-science1-links', 'v30-flat-roof-45-hall-wings', '048-lower-annular-roof',
'048-upper-pointed-tile-ribs', '049-upper-pointed-roof', '049-lower-hip-ribs-cyl8_1', '006-south-outer-rooflights', '026-rooflight-north-0', '003-inset-upper-main-cap', '004-north-wing-roof', '012-west-flat-roof-cap',
'012-east-shallow-roof', '007-north-main-cap', '042-flat-roof-west-main', '043-flat-roof-long-main', '044-source-roof-deck', '045-source-roof-deck', '046-source-roof', 'v30-roof-4-undefined', 'v30-roof-983-building194',]) {
assert.equal(P.handles(key), true, `expected handles('${key}') to be true`); }
for (const key of ['v30-flat-roof-1-west', 'v30-box', 'v30-roof-ends-4-undefined', 'v30-roof-cut-closure-15', '048-finial-crown', '040-southwest-three-caps-box',]) {
assert.equal(P.handles(key), false, `expected handles('${key}') to be false`); } });
test('fit recalibrates wrong-shader roofs, v30-flat-roof tiers, pavilions, skylights, caps, and v30-roof idempotently', () => { const ctx = loadCampusRoofContext(false); const P = ctx.YY.CampusRoofPolish; const cases = [
{ key: '022-flat-roof-33', inHex: '#7b847d', inMat: 2, pid: 83, outHex: '#989992', outMat: 22 }, { key: '022-flat-roof-34A', inHex: '#7b847d', inMat: 2, pid: 83, outHex: '#989992', outMat: 22 },
{ key: '022-flat-roof-34B-placeholder', inHex: '#7b847d', inMat: 2, pid: 83, outHex: '#989992', outMat: 22 }, { key: '031-east-service-cap', inHex: '#69776e', inMat: 2, pid: 117, outHex: '#9a9a92', outMat: 22 },
{ key: '040-southwest-three-caps-roof-cap', inHex: '#6e7771', inMat: 2, pid: 135, outHex: '#96978f', outMat: 22 }, { key: '173-flat-roof-centre', inHex: '#66695f', inMat: 2, pid: 898, outHex: '#96968f', outMat: 22 },
{ key: 'resource-hotel338-flat-roof', inHex: '#92968b', inMat: 7, pid: 1338, outHex: '#97968e', outMat: 22 }, { key: 'v30-flat-roof-45-hall-wings', inHex: '#8f9991', inMat: 22, pid: 45, outHex: '#a5a092', outMat: 22 },
{ key: 'v30-flat-roof-120-sis43-south', inHex: '#8f9991', inMat: 22, pid: 120, outHex: '#a5a092', outMat: 22 }, { key: 'v30-flat-roof-17-hospital', inHex: '#8f9991', inMat: 22, pid: 17, outHex: '#8c8d88', outMat: 22 },
{ key: 'v30-flat-roof-15-science1-links', inHex: '#949e97', inMat: 22, pid: 15, outHex: '#9e9d95', outMat: 22 }, { key: '048-lower-annular-roof', inHex: '#a3a391', inMat: 25, pid: 152, outHex: '#727971', outMat: 25 },
{ key: '049-upper-pointed-tile-ribs', inHex: '#c4bfa4', inMat: 25, pid: 153, outHex: '#848a80', outMat: 25 }, { key: '006-south-outer-rooflights', inHex: '#94adb4', inMat: 28, pid: 16, outHex: '#4b585e', outMat: 29 },
{ key: '026-rooflight-north-0', inHex: '#71868b', inMat: 28, pid: 92, outHex: '#4b585e', outMat: 29 }, { key: 'centennial-court-glazing', inHex: '#848a78', inMat: 28, pid: 45, outHex: '#4b585e', outMat: 29 },
{ key: 'centennial-court-lantern', inHex: '#9a9e8b', inMat: 28, pid: 45, outHex: '#4b585e', outMat: 29 }, { key: 'hall-court-roof', inHex: '#848a78', inMat: 28, pid: 45, outHex: '#4b585e', outMat: 29 },
{ key: '003-inset-upper-main-cap', inHex: '#c7cec8', inMat: 22, pid: 6, outHex: '#94958e', outMat: 22 }, { key: '012-west-flat-roof-cap', inHex: '#b8bfb6', inMat: 22, pid: 41, outHex: '#94958e', outMat: 22 },
{ key: '042-flat-roof-west-main', inHex: '#aeb8af', inMat: 22, pid: 137, outHex: '#94958e', outMat: 22 }, { key: '044-source-roof-deck', inHex: '#b5beb7', inMat: 22, pid: 139, outHex: '#94958e', outMat: 22 },
{ key: 'v30-roof-4-undefined', inHex: '#949e97', inMat: 19, pid: 4, outHex: '#6d7375', outMat: 19 }, { key: 'v30-roof-983-building194', inHex: '#8f9991', inMat: 19, pid: 983, outHex: '#6d7375', outMat: 19 },]; for (const tc of cases) {
const spatial = { bounds: [0, 0, 0, 1, 1, 1] }; const geometry = { id: tc.key }; const rows = makeRow(ctx, tc.inHex, tc.inMat, tc.pid); const res1 = P.fit(tc.key, rows, spatial, geometry);
assert.ok(res1, `expected fit() to update ${tc.key}`); assert.equal(res1.data.byteLength, rows.byteLength); assert.equal(res1.spatial, spatial); assert.equal(res1.geometry, geometry);
assert.equal(Math.round(res1.data[20]), tc.outMat, `${tc.key} material`); expectRgbClose(res1.data, 0, ctx, tc.outHex); const res2 = P.fit(tc.key, res1.data, spatial, geometry);
assert.equal(res2, null, `expected fit() to be idempotent for ${tc.key}`); }
const glassCap = makeRow(ctx, '#739099', 28, 6); assert.equal(P.fit('003-north-cantilever-glass-cap', glassCap, null, null), null); const heritage261 = makeRow(ctx, '#a36f4e', 25, 261);
assert.equal(P.fit('v30-roof-261-undefined', heritage261, null, null), null); const heritage404 = makeRow(ctx, '#646c67', 25, 404); assert.equal(P.fit('v30-roof-404-sishanyuan404', heritage404, null, null), null);
const boxRows = new Float32Array(28 * 3); boxRows.set(makeRow(ctx, '#d5dcda', 24, 6, 22.0), 0); boxRows.set(makeRow(ctx, '#b8c3c6', 24, 6, 20.64), 28); boxRows.set(makeRow(ctx, '#d5dcda', 24, 7, 22.0), 56);
const boxRes = P.fit('box', boxRows, { bounds: [0, 0, 0, 1, 1, 1] }, { id: 'box' }); assert.ok(boxRes); assert.equal(boxRes.data.byteLength, boxRows.byteLength); expectRgbClose(boxRes.data, 0, ctx, '#9c9f9b');
expectRgbClose(boxRes.data, 28, ctx, '#b8c3c6'); expectRgbClose(boxRes.data, 56, ctx, '#d5dcda'); assert.equal(P.fit('box', boxRes.data, boxRes.spatial, boxRes.geometry), null); });
test('isSafeInteriorPoint rejects exterior, excluded, and narrow U-notch points', () => { const ctx = loadCampusRoofContext(false); const P = ctx.YY.CampusRoofPolish; const F = ctx.YY.Footprints; const uPoly = { type: 'Polygon',
coordinates: [[[0, 0], [24, 0], [24, 20], [16, 20], [16, 8], [8, 8], [8, 20], [0, 20], [0, 0],]], }; assert.equal(P.isSafeInteriorPoint([12, 14], uPoly, F, 3.5), false); assert.equal(P.isSafeInteriorPoint([4, 14], uPoly, F, 3.5), true);
assert.equal(P.isSafeInteriorPoint([12, 4], uPoly, F, 3.5), true); assert.equal(P.isSafeInteriorPoint([2.5, 14], uPoly, F, 3.5), false); assert.equal(P.isSafeInteriorPoint([12, 4], uPoly, F, 3.5, [[10, 2, 14, 6]]), false); });
test('emit closes v30-shell <3.4m notches cleanly without 126/334 or 100-arc overlap and respects curb & trim geometry', () => { const ctx = loadCampusRoofContext(true); const P = ctx.YY.CampusRoofPolish; const F = ctx.YY.Footprints;
const byBucket = new Map(); const engine = { add(key, geo, xform, color, extra) { let arr = byBucket.get(key); if (!arr) { arr = []; byBucket.set(key, arr); }
const m = xform; arr.push({ key, tris: geo.index ? geo.index.length / 3 : 12, cx: m[12], cy: m[13], cz: m[14], sx: Math.hypot(m[0], m[1], m[2]), sy: Math.hypot(m[4], m[5], m[6]), sz: Math.hypot(m[8], m[9], m[10]),
mat: extra[0], pid: extra[1], color, }); }, }; const counts = P.emit(engine); assert.ok(counts['campus-shell-parapet'] >= 60); assert.ok(counts['campus-shell-cap'] >= 60); assert.ok(counts['campus-shell-cornice'] >= 60);
assert.ok(counts['campus-flat-coping'] >= 120); assert.ok(counts['campus-flat-flashing'] >= 350); assert.ok(counts['campus-pitched-eave-fascia'] >= 98); assert.ok(counts['campus-pitched-ridge-cap'] >= 20); let totalTris = 0;
for (const [k, rows] of byBucket) { totalTris += rows.length * rows[0].tris; assert.ok(rows.length * 28 * 4 < 1.5 * 1024 * 1024, `${k} exceeds 1.5 MB`); }
assert.ok(totalTris > 5000 && totalTris < 70000, `unexpected totalTris=${totalTris}`); const parapetPids = new Set(byBucket.get('campus-shell-parapet').map((r) => r.pid)); assert.equal(parapetPids.has(8), false);
assert.equal(parapetPids.has(25), false); assert.equal(parapetPids.has(126), false); assert.equal(parapetPids.has(334), false); for (const pid of [15, 17, 100, 101, 120, 853, 886, 892]) {
assert.equal(parapetPids.has(pid), true, `expected notch parapet for pid=${pid}`); }
const ribs181 = (byBucket.get('campus-roof-rib-metal') || []).filter((r) => r.pid === 181); assert.equal(ribs181.length, 0, 'false pyramid standing-seam ribs removed from 181');
const ridgeCap181 = (byBucket.get('campus-roof-curb-metal') || []).filter((r) => r.pid === 181); assert.equal(ridgeCap181.length, 0, 'false pyramid ridge cap removed from 181');
const skyGlass = byBucket.get('campus-roof-skylight-glass') || []; assert.ok(skyGlass.some((r) => r.pid === 8), '8 atrium skylight glazing'); assert.ok(skyGlass.some((r) => r.pid === 125), '125 octagonal + south twin skylights');
assert.ok(skyGlass.some((r) => r.pid === 389), '389 N-S atrium skylight'); assert.ok(skyGlass.every((r) => r.color === '#4b585e' && r.mat === 29), 'skylights use non-glare slate mat=29');
const hvacUnits = byBucket.get('campus-roof-hvac-unit') || []; for (const pid of [8, 15, 17, 190, 405]) { assert.ok(hvacUnits.some((r) => r.pid === pid), `expected HVAC array on pid=${pid}`); }
assert.ok((byBucket.get('campus-roof-membrane') || []).some((r) => r.pid === 15), '15 weathered membrane');
assert.ok((byBucket.get('campus-roof-sunken-deck') || []).some((r) => r.pid === 120 && r.color === '#b86f54'), '120 terracotta sunken roof deck');
assert.ok((byBucket.get('campus-roof-rib-metal') || []).some((r) => r.pid === 405), '405 standing-seam ribs'); for (const pid of [139, 140, 141]) { const caps = (byBucket.get('campus-roof-curb-cap') || []).filter((r) => r.pid === pid);
const stones = (byBucket.get('campus-roof-curb-stone') || []).filter((r) => r.pid === pid); assert.ok(caps.length >= 1 && stones.every((s) => s.sy <= 1.0), `139/140/141 stairhead curb lowered cleanly (pid=${pid})`); }
const p100LowerArc = byBucket.get('campus-shell-parapet').filter((r) => r.pid === 100 && r.cx < 254.5 && r.cz > -293 && r.cz < -279); assert.equal(p100LowerArc.length, 0); const featByPid = new Map();
for (const f of ctx.YY.CAMPUS.features) { if (f.properties && Number.isFinite(f.properties.pickId) && !featByPid.has(f.properties.pickId)) { featByPid.set(f.properties.pickId, f); } }
const curbStones = byBucket.get('campus-roof-curb-stone'); assert.ok(curbStones.length >= 40); for (const c of curbStones) { const f = featByPid.get(c.pid); assert.ok(f, `missing feature for curb pid=${c.pid}`);
const g = c.pid === 25 ? ctx.YY.SCIENCE_LINK35.geometry : f.geometry; assert.equal(P.isSafeInteriorPoint([c.cx, c.cz], g, F, 3.5), true, `curb pid=${c.pid} at (${c.cx.toFixed(2)}, ${c.cz.toFixed(2)}) violates 3.5m interior clearance`); }
const eavePids = new Set(byBucket.get('campus-pitched-eave-fascia').map((r) => r.pid)); const ridgePids = new Set(byBucket.get('campus-pitched-ridge-cap').map((r) => r.pid));
for (const pid of [1, 4, 120, 404, 223, 261, 386, 388, 894, 904, 981, 983]) { assert.equal(eavePids.has(pid), true, `missing eave fascia for pitched pid=${pid}`);
assert.equal(ridgePids.has(pid), true, `missing ridge cap for pitched pid=${pid}`); }
const fascia4 = byBucket.get('campus-pitched-eave-fascia').filter((r) => r.pid === 4); assert.equal(fascia4.some((r) => r.cz < 329 && r.cx < -256), false, '4 skips 1-story north annex eave fascia');
const flash133 = byBucket.get('campus-flat-flashing').filter((r) => r.pid === 133); assert.equal(flash133.some((r) => r.cz < 457.5), false, '133 flashing stays south of north forecourt (z>=457.7)');
const flash15 = byBucket.get('campus-flat-flashing').filter((r) => r.pid === 15); assert.equal(flash15.some((r) => r.cx < 243.0 && r.cz > 290 && r.cz < 326.8), false, '15 flashing skips west lower terrace');
assert.equal(flash15.some((r) => r.cx > 289.6 && r.cx < 304.0 && r.cz > 297.6 && r.cz < 331.5), false, '15 flashing skips east lower terrace'); const sky125South = skyGlass.filter((r) => r.pid === 125 && r.cz > 340);
assert.ok(sky125South.length >= 2 && sky125South.every((r) => r.cy < 12.5), '125 south twin skylights sit on 11.62m south roof'); }); }
