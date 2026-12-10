'use strict';
const { test, assert, fs, path, vm, crypto, zlib, ...H } = require('./helpers/vm-harness.cjs');
// === management-facade-signs ===
{ function setup() { const ctx = H.createContext(); return H.loadScripts(ctx, ['math', 'geometry', 'visibility', 'm2b-signs-inscriptions']); }
function row(Y, id, pos, mat = 8) { return [...Y.M.transform(pos), 1, 1, 1, 1, mat, id, 0, 0, 0, 0, 1, 1]; }
function worldPoint(m, x, y, z) { return [x * m[0] + y * m[4] + z * m[8] + m[12], x * m[1] + y * m[5] + z * m[9] + m[13], x * m[2] + y * m[6] + z * m[10] + m[14]]; }
test('No.1 east entrance replaces the former atlas plane but retains the west stone and unrelated buildings', () => { const Y = setup(), S = Y.ManagementFacadeSigns, g = Y.Geo.plane();
const r = new Float32Array([row(Y, 18, [126, 2.05, 286.7]), row(Y, 18, [186.909, 4.725, 285.354]), row(Y, 44, [186.909, 4.725, 285.354])].flat()); const b = Y.Visibility.prepare(r, g), o = S.fit('plane', r, b, g);
assert.equal(o.count, 2); assert.deepEqual(Array.from(o.data), [...r.slice(0, 28), ...r.slice(56)]); assert.deepEqual(Array.from(o.spatial), [...b.slice(0, 5), ...b.slice(10)]);
const native = []; S.emit({ add: (k, g, m, c, p) => native.push({ k, g, m, c, p }) }); const mark = native.find(r => r.p[1] === 18); assert.equal(mark.p[0], 29); assert.ok(mark.m[8] > .998); for (let i = 0; i < mark.g.v.length; i += 8) {
const [x, y, z] = worldPoint(mark.m, ...mark.g.v.slice(i, i + 3)); assert.ok(x > 186.73 && x < 187.09 && y > 4.29 && y < 5.16 && z > 282.49 && z < 288.22); } });
test('the government pier keeps its owner and carries the real split English and separate Chinese casts', () => { const Y = setup(), S = Y.ManagementFacadeSigns, g = Y.Geo.plane();
const r = new Float32Array([row(Y, 44, [411.728, 19.6, -229.612]), row(Y, 44, [411.728, 18.75, -229.612])].flat()); const out = S.fit('013-name-plane', r, Y.Visibility.prepare(r, g), g), v = out.geometry.v;
assert.equal(out.count, 1); assert.equal(out.data[20], 29); assert.equal(out.data[21], 44); assert.ok(out.data[8] > .997); const ranges = [[18.03, 18.43], [18.57, 18.97], [19.17, 20.03]]; const hit = new Set();
for (let i = 0; i < v.length; i += 8) { const j = ranges.findIndex(([a, b]) => v[i + 1] >= a && v[i + 1] <= b); assert.ok(j >= 0); hit.add(j); }
assert.equal(hit.size, 3); assert.equal(S.fit('v30-v14-facade-character', r, null, g), null); });
test('No.2 vertical inscription and enamel seal are rigidly mounted on its retained east brick wall', () => {
const Y = setup(), out = []; Y.ManagementFacadeSigns.emit({ add: (k, g, m, c, p) => { if (p[1] === 101) out.push({ k, g, m, c, p }); } });
assert.equal(out.length, 3); const a = [323.168, -313.906], b = [329.582, -285.558], w = Math.hypot(b[0] - a[0], b[1] - a[1]); for (const part of out) {
const { m, g } = part; assert.equal(part.p[0], 29); assert.ok(m[8] > .97 && m[10] < -.2); for (let i = 0; i < g.v.length; i += 8) {
const [x, y, z] = worldPoint(m, ...g.v.slice(i, i + 3)), depth = ((x - a[0]) * (b[1] - a[1]) - (z - a[1]) * (b[0] - a[0])) / w; assert.ok(depth > .007 && depth < .12); assert.ok(y > 14.9 && y < 28); } } });
test('the smooth door fascia and exactly three crossing tower cornices are isolated within shared boxes', () => { const Y = setup(), S = Y.ManagementFacadeSigns, g = Y.Geo.box();
const a = [323.168, -313.906], b = [329.582, -285.558], angle = Math.atan2(b[1] - a[1], a[0] - b[0]), w = Math.hypot(b[0] - a[0], b[1] - a[1]);
const sample = (id, x, y, z, width, h, depth) => [...Y.M.transform([x, y, z], [width, h, depth], angle), 1, 1, 1, 1, 24, id, 0, 0, 0, 0, 1, 1];
const rs = [sample(18, 186.804, 4.725, 285.359, 6.35, 1.22, .18), sample(101, 326.385, 15.57, -299.734, w, .24, .30), sample(101, 326.219, 16.10, -299.697, w, .75, .29), sample(101, 326.219, 16.51, -299.697, w + .06, .13, .42), sample(101, 326.385, 11.95, -299.734, w, .13, .11), sample(20, 186.804, 4.725, 285.359, 6.35, 1.22, .18)];
const r = new Float32Array(rs.flat()), fit = S.fit('box', r, Y.Visibility.prepare(r, g), g); assert.equal(fit.count, rs.length); assert.equal(fit.data[20], 29); assert.ok(fit.data[16] > .95 && fit.data[17] > .85);
assert.deepEqual(Array.from(fit.data.slice(4 * 28)), Array.from(r.slice(4 * 28))); for (let k = 1; k <= 3; k++) { const t = fit.data.slice(k * 28, (k + 1) * 28), length = Math.hypot(t[0], t[2]);
const station = ((t[12] - a[0]) * (b[0] - a[0]) + (t[14] - a[1]) * (b[1] - a[1])) / w; assert.ok(Math.abs(station - length / 2 - 7.12) < .002); assert.ok(Math.abs(station + length / 2 - w) < .04); } }); }
// === old-yard-signs ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry', 'm2b-signs-inscriptions']); const result = new Map(); ctx.YY.OldYardSigns.emit({ add(key, g, m, col, param) { result.set(key, { g, m, id: param[1] }); } });
test('each inscription projects beyond the board face and winds outwards', () => { for (const [key, { m, g, id }] of result) {
assert.ok([165, 169, 269, 402].includes(id)); if (key.startsWith('huaining79-') || key.endsWith('-plate')) continue; const board = result.get(key.slice(0, key.lastIndexOf('-')) + '-plate').m;
const offset = (m[12] - board[12]) * m[8] + (m[14] - board[14]) * m[10]; assert.ok(offset > Math.hypot(board[8], board[10]) / 2, key); assert.ok(g.v.length >= 48, key); for (let i = 0; i < g.v.length; i += 24) {
const v = g.v, a = (v[i + 8] - v[i]) * (v[i + 17] - v[i + 1]) - (v[i + 16] - v[i]) * (v[i + 9] - v[i + 1]); assert.ok(a >= -1e-7, key); } } });
test('Jingyuan entrance boards face their recorded approaches and lie on the pictured piers', () => { const first = result.get('old-yard-165-court-plate').m, left = result.get('old-yard-165-institute-plate').m;
assert.ok(first[12] > -201.38 && first[12] < -201.34 && first[14] < 127.0 && left[14] > 129.97); const fifth = result.get('old-yard-169-court-plate').m; assert.ok(fifth[8] < 0 && fifth[12] < -126.24 && fifth[14] > 180.50); });
test('Yannan 50 occupies the brick between the recessed central doorway and its side windows', () => { const a = result.get('old-yard-269-science-plate').m, b = result.get('old-yard-269-number-plate').m; for (const m of [a, b]) {
const dx = m[12] + 183.554, dz = m[14] - 339.194, r = Math.atan2(.1, 7.968); const u = Math.abs(dx * Math.cos(r) - dz * Math.sin(r)), d = dx * Math.sin(r) + dz * Math.cos(r);
assert.ok(u - Math.hypot(m[0], m[2]) / 2 > 1.14 && u + Math.hypot(m[0], m[2]) / 2 < 1.95); assert.ok(d > .011 && d < .018); }
assert.ok(a[12] < b[12]); });
test('the independent garden plaque and address face the south walk, east of the west range', () => { const sign = result.get('old-yard-402-garden-plate').m, address = result.get('old-yard-402-address-plate').m;
assert.ok(sign[10] > 0 && sign[14] > -347.19 && sign[14] < -347.10); assert.ok(address[12] > sign[12] + 2.0 && address[13] < sign[13] - 1); assert.ok(sign[13] - sign[5] / 2 > 2.80 && sign[13] + sign[5] / 2 < 3.55); });
test('the detached Huaining courtyard gate seats its stone and signs on the path, and closes the courtyard', () => { const env = H.createContext();
H.loadScripts(env, ['data', 'math', 'geometry', 'models', 'visibility', 'footprints', 'm2c1-bake-core', 'architecture-v30', 'landscape-v42', 'walk-network', 'm2c1-runtime-core', 'm2b-signs-inscriptions']); H.loadAppSlice(env);
const Y = env.YY, T = Y.CampusTerrain, collector = require('../tools/walk-guides-north.cjs').southEntrySurfaces; T.configure(H.readJSON('data/campus-relief.json')); const paving = [], walls = [], tops = {}, bounds = [], shifts = [];
const frame = Math.atan2(2.04, 25.49), c = Math.cos(frame), s = Math.sin(frame); const at = (u, d) => [-68.95 + c * u + s * d, -347.53 - s * u + c * d]; const toe = at(0, 1.11), datum = T.ground(...toe) + .02;
function place(key, g, m, mat, id) { const row = new Float32Array(28); row.set(m); row[20] = mat; row[21] = id; const spatial = Y.Visibility.prepare(row, g); T.place(key, row, spatial, g, false);
assert.deepEqual([...spatial].map(x => Math.round(x * 1e4)), [...Y.Visibility.prepare(row, g)].map(x => Math.round(x * 1e4))); return row; }
Y.OldYardSigns.emit({ add(key, g, m, col, [mat, id]) { if (id !== 402) return; const row = place(key, g, m, mat, id); shifts.push(row[13] + row[5] / 2 - (m[13] + m[5] / 2));
if (key === 'huaining79-threshold' || key === 'huaining79-steps') tops[key] = row[13] + row[5] / 2; if (key.endsWith('-masonry') || key === 'huaining79-steps') for (const a of [-.5, .5]) for (const b of [-.5, .5]) {
const x = row[12] + a * row[0] + b * row[8], z = row[14] + a * row[2] + b * row[10]; bounds.push(row[13] - row[5] / 2 - T.ground(x, z)); }
collector.collect(key, () => g, row, Y, () => assert.fail('no courtyard opening'), (owner, tri) => walls.push(...tri.flat()), tri => paving.push(...tri.flat())); } });
assert(shifts.length >= 40 && shifts.every(d => Math.abs(d - datum) < .0001), 'gate body, wall caps, signs and ink move together'); assert(Math.max(...bounds) < .0001, 'stone reaches soil on both flanks and outer nosing');
const building = T.objectHeight(402, ...toe); const room = place('math42-wall-402', Y.Geo.box(), Y.M.transform([-80, 4, -362], [1, 2, 1]), 24, 402);
assert(Math.abs(room[13] - 4 - building) < .0001 && datum - building > .1, 'original courtyard building retains its own anchor'); assert.equal(paving.length, 8 * 9); paving.crossingEnd = 0; paving.obstacles = walls; T.registerDecks(paving);
const w = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: { nodes: [], edges: [] }, trees: [], fenceRuns: [] }); for (const lateral of [-.48, 0, .48]) { const route = [at(lateral, 2)]; w.position = route[0]; w.supportPoint = null;
for (let i = 1; i <= 86; i++) { const depth = 2 - i * .02, q = at(lateral, depth); assert(w.tryStep(q), 'approach at ' + depth); route.push(q);
if (depth >= .62 && depth <= 1.09) assert(Math.abs(w.supportHeight() - tops['huaining79-steps']) < .0001); if (depth >= .29 && depth <= .57) assert(Math.abs(w.supportHeight() - tops['huaining79-threshold']) < .0001); }
assert(!w.tryStep(at(lateral, .25)), 'closed gate leaf blocks the body'); for (const q of route.slice(0, -1).reverse()) assert(w.tryStep(q), 'return to the path'); }
for (const [u, d] of [[.84, .41], [-.84, .41], [1.70, .067], [-5, .24], [5, .24], [-5, -.24], [5, -.24]]) { const q = at(u, d); assert(T.wallHits(...q, datum + .164 + .23, datum + .164 + 1.68, .22), 'solid gate obstacle ' + u); } });
test('Huaining south approach uses jointed stone between the gate and the native lane edge', () => { const Y = ctx.YY, meshes = new Map(), angle = Math.atan2(2.04, 25.49), c = Math.cos(angle), s = Math.sin(angle);
Y.OldYardSigns.emitApproach({ add(key, g, m, colour, params) { assert.equal(params[1], 402); assert.deepEqual([...m].map(n => n || 0), [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); meshes.set(key, g.v); } });
assert.equal(meshes.size, 4); const parts = [...meshes].map(([k, v]) => [k, v]); const point = (x, z) => [-68.95 + c * x + s * z, -347.53 - s * x + c * z]; function cover(x, z) { const [px, pz] = point(x, z); let y = -Infinity, key;
for (const [name, v] of parts) for (let i = 0; i < v.length; i += 24) { const dx = v[i + 8] - v[i], dz = v[i + 10] - v[i + 2], ex = v[i + 16] - v[i], ez = v[i + 18] - v[i + 2], det = dx * ez - dz * ex; if (det >= -1e-9) continue;
const u = ((px - v[i]) * ez - (pz - v[i + 2]) * ex) / det, w = (dx * (pz - v[i + 2]) - dz * (px - v[i])) / det; if (u < 0 || w < 0 || u + w > 1) continue; const h = v[i + 1] + u * (v[i + 9] - v[i + 1]) + w * (v[i + 17] - v[i + 1]);
if (h > y) { y = h; key = name; } }
return { y, key }; }
const stone = cover(0, 2.25), joint = cover(0, 2.13); assert(stone.key && !stone.key.endsWith('bed')); assert(joint.key.endsWith('bed') && stone.y - joint.y > .005 && stone.y - joint.y < .007);
for (const x of [-2.13, 2.13]) assert.equal(cover(x, 5).key, undefined, 'planting outside the original width'); for (const x of [-2, 0, 2]) { const p = point(x, 0), end = (-332.70685 - .36992 * (p[0] + 72) - p[1]) / (c + .36992 * s);
assert(cover(x, end - .015).y > .110, 'paving meets the elevated lane'); assert.equal(cover(x, end + .015).key, undefined, 'the lane keeps its original surface'); } });
test('both stair edging stones share a mesh and lie on opposite sides of the gate', () => { const stones = []; ctx.YY.OldYardSigns.emit({ add(key, g, m) { if (key === 'huaining79-step-edging') stones.push({ g, m }); } });
assert.equal(stones.length, 2); assert.equal(stones[0].g, stones[1].g); const gate = result.get('huaining79-steps').m; const yaw = Math.atan2(2.04, 25.49);
const x = ({ m }) => (m[12] - gate[12]) * Math.cos(yaw) - (m[14] - gate[14]) * Math.sin(yaw); assert.ok(Math.abs(x(stones[0]) + 1.91) < .0001); assert.ok(Math.abs(x(stones[1]) - 1.91) < .0001); }); }
// === philosophy-plaque ===
{ const scope = H.createContext(); H.loadScripts(scope, ['math', 'geometry', 'visibility', 'm2c2-runtime-live-east']); const Y = scope.YY;
test('Only the horizontal Philosophy plaque changes width and height above the door; the lettering and both vertical signs retain their atlas slots', () => { const plane = Y.Geo.plane(), rows = new Float32Array(84);
for (const [i, w, h, u, du] of [[0, .65, 2.18, .65173, .00903], [28, 3.2, .8, .625, .125], [56, .65, 2.18, .71423, .00903]]) { rows.set(Y.M.transform([167.49, 5.2, -353.91], [w, h, 1], -1.44), i);
rows.set([1, 1, 1, 1, 8, 294, 0, .7, u, .03125, du, .03125], i + 16); }
const before = new Float32Array(rows), k = '085-porch-names-plane', f = Y.PhilosophyPorch.fit(k, rows, plane); assert(Y.PhilosophyPorch.handles(k)); assert.equal(f.count, 3); assert.strictEqual(f.geometry, plane);
assert.deepEqual(rows, before); assert(Math.abs(Math.hypot(...f.data.subarray(28, 31)) - 2.4) < .00001); assert.ok(Math.abs(f.data[41] - 5.32) < .00001);
for (let i = 0; i < rows.length; i++) if ((i < 28 || i > 30) && i !== 41) assert.equal(f.data[i], rows[i]); assert.deepEqual(f.spatial, Y.Visibility.prepare(f.data, plane)); }); }
// === qianlong-poem-stele ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['data', 'math', 'geometry', 'footprints', 'visibility', 'm2c1-runtime-core']); const Y = ctx.YY, T = Y.CampusTerrain, acquisition = Y.CAMPUS;
T.configure(H.readJSON('data/campus-relief.json')); H.loadScripts(ctx, ['m2b-monuments-pavilion']); const site = Y.QianlongStele, rows = new Map();
site.emit({ add(key, geometry, matrix, colour, meta) { rows.set(key, { geometry, matrix, colour, meta }); } }); const props = site.feature.properties; function offsetToWay(p, id) {
const line = Y.CAMPUS.features.find(f => f.properties.id === id).geometry.coordinates; return Math.min(...line.slice(1).map((q, i) => Y.Footprints.distSegment(p, line[i], q))); }
function placedY(key, entry) { const { geometry, matrix, meta } = entry, data = new Float32Array(28); data.set(matrix); data.set(meta, 20); const spatial = Y.Visibility.prepare(data, geometry); T.place(key, data, spatial, geometry, false);
return data[13]; }
test('both faces of the imperial stele keep their documented proportions on a single level stone bed', () => { const v = rows.get('poem-stele-slab').geometry.v, x = [], y = [];
for (let i = 0; i < v.length; i += 8) { x.push(v[i]); y.push(v[i + 1]); }
assert.ok(Math.abs(Math.max(...x) - Math.min(...x) - 2.27) < 1e-6); assert.ok(Math.abs(Math.max(...y) - Math.min(...y) - 1.10) < 1e-6); const datum = site.stoneDatum(T.height); for (const part of ['slab', 'plinth', 'relief']) {
const key = 'poem-stele-' + part, row = rows.get(key); assert.equal(row.meta[1], 1344); assert.ok(Math.abs(placedY(key, row) - datum) < 1e-6); }
assert.ok(acquisition.features.every(f => f.properties.pickId !== 1344)); vm.runInContext(H.readSrc('m2b-monuments-pavilion'), ctx, { filename: 'm2b-monuments-pavilion.js' });
assert.equal(Y.CAMPUS.features.filter(f => f.properties.id === props.id).length, 1); });
test('the main plinth scrolls retain their metric relief and a softly rounded crest', () => { const v = rows.get('poem-stele-relief').geometry.v; let start = 0; while (start < v.length && v[start + 2] < .35) start += 24;
assert.ok(start < v.length); const station = [v.slice(start + 40, start + 46)]; for (let j = 0; j < 8; j++) station.push(v.slice(start + j * 48, start + j * 48 + 6)); const edge = station[0], middle = station[4], far = station[8];
assert.ok(Math.abs(Math.hypot(edge[0] - far[0], edge[1] - far[1]) - .050) < 1e-6); assert.ok(Math.abs(middle[2] - edge[2] - .029) < 1e-6); assert.ok(middle[5] > .999 && Math.abs(edge[5]) < 1e-6);
const profile = station.slice(0, 5).map(p => [(p[2] - edge[2]) / .029, Math.hypot(middle[0] - p[0], middle[1] - p[1])]); function width(level) {
const i = profile.findIndex(([h]) => h >= level), [a, wa] = profile[i - 1], [b, wb] = profile[i]; return wa + (wb - wa) * (level - a) / (b - a); }
assert.ok(Math.abs(width(.8) / width(.5) - .857) < .012); for (const p of station) assert.ok(Math.abs(Math.hypot(...p.slice(3)) - 1) < 1e-6); });
test('the lower flight stays on the climbing footway with level treads and connected risers', () => { const mesh = T.warp('poem-stele-steps', rows.get('poem-stele-steps').geometry).v; const levels = new Set();
for (let i = 0; i < mesh.length; i += 24) { if (mesh[i + 4] < .999999 || Math.abs(mesh[i + 1] - mesh[i + 9]) > 1e-6 || Math.abs(mesh[i + 1] - mesh[i + 17]) > 1e-6) continue; levels.add(mesh[i + 1]); }
const h = [...levels].sort((a, b) => a - b); assert.equal(h.length, site.stations.length - 1); for (let i = 1; i < h.length; i++) assert.ok(h[i] - h[i - 1] > .035 && h[i] - h[i - 1] < .25);
for (const [u, v] of site.stations) assert.ok(offsetToWay(site.world(u, v), 'way/240825571') < .001); const bottom = site.world(...site.stations[0].slice(0, 2)); assert.ok(h[0] - (T.height(...bottom) + .12) < .26);
for (const t of [0, 1]) for (const q of site.landingLine(t)) { const [x, z] = site.world(...q), expected = t === 0 ? h.at(-1) : T.height(x, z) + .123; let count = 0;
for (let i = 0; i < mesh.length; i += 8) if (mesh[i + 4] > .65 && Math.hypot(mesh[i] - x, mesh[i + 2] - z) < 2e-5 && Math.abs(mesh[i + 1] - expected) < 1e-5) count++; assert.ok(count >= (t === 0 ? 2 : 1)); } });
test('the portrait and landscape entries both look from the mapped path toward the stone, above their own ground', () => { const near = site.approach(1.48), far = site.approach(390 / 844);
const distance = a => Math.hypot(a.p[0] - props.centre[0], a.p[1] - props.centre[1]); assert.ok(distance(far) > distance(near) + 2); for (const a of [near, far]) { const dx = props.centre[0] - a.p[0], dz = props.centre[1] - a.p[1];
assert.ok(offsetToWay(a.p, 'way/272351551') < 1e-6); assert.ok((Math.sin(a.yaw) * dx - Math.cos(a.yaw) * dz) / distance(a) > .99); const q = site.world(-.38, 0), d = Math.hypot(q[0] - a.p[0], q[1] - a.p[1]);
assert.ok(Math.abs(Math.tan(a.pitch) * d + T.height(...a.p) + .12 + 1.68 - site.stoneDatum(T.height) - .85) < 1e-6); } });
test('the hillside planting follows each root and keeps the full width of both footpaths clear', () => { const sprig = new Y.Geo.Geometry().tri([-.7, 0, 0], [.7, 1, 0], [0, .7, .9]); const plants = [];
site.plantHill({ add(key, geometry, matrix, colour, meta) { if (key.includes('twigs')) plants.push({ key, geometry, matrix, meta }); } }, Array(3).fill({ wood: sprig, leaves: sprig })); assert.ok(plants.length >= 16); const heights = [];
for (const plant of plants) { const { matrix: m, key } = plant, q = [m[12], m[14]], radius = .9 * Math.hypot(m[0], m[2]); const y = placedY(key, plant); heights.push(y); assert.ok(Math.abs(y - T.height(...q) - .055) < 2e-5);
for (const id of ['way/240825571', 'way/272351551']) assert.ok(offsetToWay(q, id) > radius + 1.10); }
assert.ok(Math.max(...heights) - Math.min(...heights) > 1); });
test('the south-shore guide follows the bell apron and horizontal stele treads on the climbing path', () => {
const compile = require('../tools/walk-guides-north.cjs').zhongtingShoreGuide, road = Y.CAMPUS.features.find(f => f.properties.id === 'way/240825571');
const foot = site.world(...site.stations[0]), i = road.geometry.coordinates.findIndex((a, i, line) => i && Y.Footprints.distSegment(foot, line[i - 1], a) < .01);
const points = road.geometry.coordinates.slice(i - 1, i + 1), edge = { id: 337, source: road.properties.id, points }; const graph = { edges: [{ ...edge, id: 336, points: road.geometry.coordinates.slice(i - 2, i) }, edge] };
const xyz = [], packet = { points: [], paving: [] }; function quad(x, X, level) { const corners = [[x, 0], [x, 1], [X, 1], [X, 0]], start = packet.points.length / 3; for (const [a, z] of corners) packet.points.push(a, level(a), z);
packet.paving.push(...[0, 1, 2, 0, 2, 3].map(n => start + n)); }
quad(0, 6, x => 2 - x * .25); quad(2, 3, () => 1.72); quad(3, 4, () => 1.50); for (const [x, z] of [[0, 0], [0, 1], [6, 1], [0, 0], [6, 1], [6, 0]]) xyz.push(x, 2.2 - x * .25, z, 0, 1, 0, 0, 0);
const terrain = { ...Y.CampusTerrain, ground: (x, z) => 1.88 - x * .25 }; const guides = compile({ ...Y, CampusTerrain: terrain }, graph, packet, () => xyz); assert.deepEqual(Object.keys(guides), ['337']);
const faces = guides[337]; faces.crossingEnd = faces.length / 3; Y.CampusTerrain.registerDecks(faces); for (const [x, y] of [[.5, 1.875], [1.99, 1.5025], [2.01, 1.72], [2.99, 1.72], [3.01, 1.50], [3.99, 1.50], [4.01, .9975], [5.9, .525]]) {
assert.ok(Math.abs(Y.CampusTerrain.walkFloor(x, .45) - y) < .00001); } }); }
// === residence-number-plaques ===
{ const c = H.createContext(); H.loadScripts(c, ['math', 'geometry', 'footprints', 'visibility', 'm2b-signs-inscriptions']); const Y = c.YY, part = Y.ResidenceNumberPlaques; function records() { const out = new Map();
part.emit({ add(k, g, m, color, meta) { out.set(k, { v: g.v, m, color, meta }); } }); return out; }
const near = (a, b, eps = .0001) => Math.abs(a - b) < eps;
test('Two original numbered walls, the Shaoyuan balcony and both northern Nongyuan signs use their photographed surfaces', () => { const rows = records();
assert.deepEqual([...rows.values()].map(r => r.meta[1]), [82, 82, 898, 194, 194, 194, 194, 133, 133]); const painted = rows.get('residence898-127-painted-number'); assert(painted.m[8] < -.99);
assert(painted.v.every((v, i) => i % 8 !== 2 || near(v, .004))); for (const [k, { v }] of rows) { assert(v.length > 0 && v.length % 24 === 0 && v.every(Number.isFinite));
if (k.includes('stands') || k.includes('roundel') || k.endsWith('field')) continue; for (let i = 0; i < v.length; i += 24) { if (k.startsWith('nongyuan133')) assert(v[i + 5] < -.88, k); else assert(v[i + 5] > .99, k); } }
const cup = rows.get('nongyuan133-cafe-window-name'); for (let i = 0; i < cup.v.length; i += 8) { const t = (cup.v[i + 1] - .553) / 5.1; assert(t > .32 && t < .41); assert(near(cup.v[i + 2], -49.508 + 2.65 * t));
assert(cup.v[i] > 4.7 + 9 * 18.1 / 11 && cup.v[i] < 4.7 + 10 * 18.1 / 11); }
const bronze = rows.get('residence82-36-roundel'), numbers = rows.get('residence82-36-numerals'); assert(bronze.m[8] > .99 && near(bronze.m[13], 4.94));
for (let i = 0; i < numbers.v.length; i += 8) assert(Math.hypot(numbers.v[i], numbers.v[i + 1]) < .273); });
test('Replacement of the Shaoyuan balcony label preserves adjacent rows and allocates independent geometry', () => { const data = new Float32Array(3 * 28), g = Y.Geo.plane(); for (let i = 0; i < 3; i++) {
data.set(Y.M.transform([-350.14, 4.30, 176.1], [4.8, .55, 1], Math.PI / 2), i * 28); data.set([8, i === 1 ? 194 : 125 + i, 0, 0], i * 28 + 20); }
const before = data.slice(), fit = part.fit('plane', data, null, g); assert.deepEqual(data, before); assert.equal(fit.count, 2); assert.deepEqual(fit.data, new Float32Array([...before.slice(0, 28), ...before.slice(56)]));
assert.deepEqual(fit.spatial, Y.Visibility.prepare(fit.data, g)); assert.equal(part.fit('plane', fit.data, null, g), null); });
test('Only the north-facing tower window gives up its eastmost metre to the inscription', () => { const g = Y.Geo.box(), rotation = .0467, co = Math.cos(rotation), si = Math.sin(rotation); function row(x, z, w, id) {
return [...Y.M.transform([184.545 + x * co + z * si, 5, 497.6675 - x * si + z * co], [w, 9, .12], Math.PI + rotation), 1, 1, 1, 1, 29, id, 0, 0, 0, 0, 1, 1]; }
for (const [k, u, w, du, dw] of [['recess', -19, 4.57, -.5, -1], ['glass', -19, 4.32, -.5, -1], ['transom', -19, 4.38, -.5, -1], ['head', -19, 4.45, -.5, -1], ['mullion', -19, .055, -.5, 0], ['jamb', -16.81, .07, -1, 0]]) {
const key = 'v37-window-' + k, d = new Float32Array([...row(u, -47.6, w, 133), ...row(u, -46.1, w, 133), ...row(u, -47.6, w, 134), ...row(-21.19, -47.6, .07, 133)]); const before = d.slice(), fit = part.fit(key, d, null, g);
assert(part.handles(key)); assert.equal(fit.count, 4); assert.deepEqual(d, before); assert(near(Math.hypot(fit.data[0], fit.data[2]), w + dw)); assert(near(fit.data[12] - d[12], du * co)); assert(near(fit.data[14] - d[14], -du * si));
assert.deepEqual(fit.data.slice(28), d.slice(28)); assert.equal(part.fit(key, fit.data, null, g), null); } }); }
// === sackler-sundial ===
{ const offlineWest = H.readSrc('m2c2-runtime-offline-west');
const ssStart = offlineWest.indexOf("{const sourceId='node/14285776653'"), ssEnd = offlineWest.indexOf('Y.SacklerSundial={emit,feature:registered};}', ssStart) + 'Y.SacklerSundial={emit,feature:registered};}'.length;
const sundialSlice = '(function(Y){\nconst G=Y.Geo,M=Y.M;\n' + offlineWest.slice(ssStart, ssEnd) + '\n})(YY);'; function garden() { const c = H.createContext(); H.loadScripts(c, ['data', 'math', 'geometry', 'footprints']);
const survey = c.YY.CAMPUS, original = survey.features.length; vm.runInContext(sundialSlice, c, { filename: 'sackler-sundial-slice.js' }); const rows = new Map(); c.YY.SacklerSundial.emit({ add(name, geometry, matrix, colour, meta) {
const key = name.slice('sackler-sundial-'.length); if (!rows.has(key)) rows.set(key, { geometry, matrix, colour, meta, instances: [] }); rows.get(key).instances.push(matrix); } });
return { c, survey, original, rows, feature: c.YY.SacklerSundial.feature }; }
test('the October mapped point is selectable once and its original campus survey remains reusable', () => { const { c, original, survey, feature, rows } = garden();
assert.equal(survey.features.length, original); assert.equal(c.YY.CAMPUS.features.length, original + 1); assert.deepEqual([...feature.properties.centre], [-355.442, -225.666]); assert.equal(feature.properties.id, 'node/14285776653');
vm.runInContext(sundialSlice, c, { filename: 'sackler-sundial-slice.js' }); assert.equal(c.YY.CAMPUS.features.filter(f => f.properties.pickId === 1342).length, 1);
assert.deepEqual([...rows.keys()].sort(), ['stele', 'lotus', 'west-engraving', 'disk', 'hour-lines', 'through-pin', 'garden', 'garden-twigs', 'spray-0', 'spray-1', 'spray-2'].sort());
for (const [key, { geometry, matrix, meta, instances }] of rows) { assert.equal(geometry.v.length % 24, 0); assert.ok(geometry.v.length >= 24 && geometry.v.every(Number.isFinite)); assert.deepEqual([...meta.slice(1)], [1342, 0, 0]);
if (key.startsWith('spray-')) { assert.ok(instances.length > 20); assert.equal(meta[0], 3); }
else assert.ok(Math.abs(matrix[12] + 355.442) < .0001 && Math.abs(matrix[14] + 225.666) < .0001); } });
test('the photographed through-pin crosses the dial at Beijing latitude and the garden leaves clear the walking ring', () => { const { c, rows, feature } = garden(), pin = rows.get('through-pin').geometry.v, points = [];
for (let i = 0; i < pin.length; i += 8) points.push(pin.slice(i, i + 3)); const lat = 39.9940324 * Math.PI / 180, offset = p => (p[1] - 2.587) * Math.sin(lat) - (p[2] - .045) * Math.cos(lat);
const along = points.map(offset); assert.ok(Math.abs(Math.max(...along) - .64) < 1e-6 && Math.abs(Math.min(...along) + .61) < 1e-6); assert.ok(points.every(p => Math.abs(p[0]) <= .00801)); const marks = rows.get('hour-lines').geometry.v;
for (let i = 0; i < marks.length; i += 24) { const side = Math.sign(offset(marks.slice(i, i + 3))), a = marks.slice(i, i + 3), b = marks.slice(i + 8, i + 11), d = marks.slice(i + 16, i + 19);
const n = c.YY.M.cross(c.YY.M.sub(b, a), c.YY.M.sub(d, a)); assert.ok(n[1] * marks[i + 4] + n[2] * marks[i + 5] > 0);
assert.equal(marks[i + 3], 0); assert.ok(Math.abs(marks[i + 4] - side * Math.sin(lat)) < 1e-7 && Math.abs(marks[i + 5] + side * Math.cos(lat)) < 1e-7); }
const turn = Math.atan2(rows.get('stele').matrix[8], rows.get('stele').matrix[0]); assert.ok(Math.abs(turn * 180 / Math.PI - (5 + 49 / 60)) < 1e-5);
const walk = c.YY.CAMPUS.features.find(f => f.properties.id === 'way/876533969'), centre = feature.properties.centre; const coords = walk.geometry.coordinates; let clearance = Infinity;
const { p, yaw } = feature.properties.walkApproach, dx = centre[0] - p[0], dz = centre[1] - p[1]; assert.ok(coords.includes(p) && p[0] === Math.min(...coords.map(q => q[0]))); assert.ok(Math.hypot(dx, dz) > 4.4 && Math.hypot(dx, dz) < 5.2);
assert.ok((Math.sin(yaw) * dx - Math.cos(yaw) * dz) / Math.hypot(dx, dz) > .999); for (const key of ['spray-0', 'spray-1', 'spray-2']) { const { geometry, instances } = rows.get(key), v = geometry.v, pts = new Map();
for (let i = 0; i < v.length; i += 8) pts.set(v[i] + ',' + v[i + 2], [v[i], 0, v[i + 2], 1]); for (const m of instances) for (const pos of pts.values()) { const pt = c.YY.M.apply(m, pos), q = [pt[0], pt[2]];
for (let j = 1; j < coords.length; j++) clearance = Math.min(clearance, c.YY.Footprints.distSegment(q, coords[j - 1], coords[j])); } }
assert.ok(clearance > walk.properties.width / 2 + .08); }); }
// === science-building-plaques ===
{ const context = H.createContext(); H.loadScripts(context, ['math', 'geometry', 'visibility', 'm2c2-runtime-live-east', 'm2b-signs-inscriptions']); const Y = context.YY, records = new Map(), supports = [], headTiles = [], endJambs = [];
Y.ScienceTwoSouthPorch.emit({ add(key, g, m) { if (key === 'science2-south-plaques') supports.push(m); } }); Y.ScienceBuildingPlaques.emit({ add(key, g, m, color, props) {
if (key === 'science1-west-stone-header') { headTiles.push(m); return; }
if (key === 's15-west-stone-jamb-outer') { endJambs.push({ m, props }); return; }
assert.ok(!records.has(key)); records.set(key, { g, m, color, props }); } }); const near = (a, b, epsilon = .00008) => assert.ok(Math.abs(a - b) < epsilon, a + ' ≠ ' + b);
test('the 2025 south-entrance picture fixes which pier and which level carries each legend', () => { const evidence = [[-1, 0, '北京大学天文学系'], [-1, 1, '信息科学中心'], [1, 0, '北京天体物理中心'], [1, 1, '电子学院'], [1, 2, '国家重点实验室'], [1, 3, '地球物理学系'],];
for (const [side, level, title] of evidence) { const plate = Y.ScienceBuildingPlaques.plates.find(p => p.side === side && p.level === level); assert.ok(plate.lines.some(row => row[0] === title));
assert.ok(!plate.lines.some(row => row[0] === '电子学系')); }
assert.ok(records.has('science2-plaque-badge-west-third')); assert.ok(records.has('science2-plaque-badge-electronics')); assert.equal(supports.length, 9); });
test('the two stone end jambs meet the lintel and cover the outside frames of the sidelights', () => { const head = headTiles[2], yaw = -Math.PI / 2 + Math.atan2(.854, 15.411); const c = Math.cos(yaw), s = Math.sin(yaw);
for (const side of [-1, 1]) { const panels = endJambs.filter(({ m }) => side * ((m[12] - 235.604) * c - (m[14] - 310.5) * s) > 0)
.sort((a, b) => a.m[13] - b.m[13]); assert.equal(panels.length, 5); let previous = .54; for (const { m, props } of panels) { assert.equal(props[1], 15); near(m[13] - m[5] / 2, previous); const dx = m[12] - 235.604, dz = m[14] - 310.5;
near(side * (dx * c - dz * s) + Math.hypot(m[0], m[2]) / 2, 5.34); near(dx * s + dz * c + Math.hypot(m[8], m[10]) / 2, -.638); previous = m[13] + m[5] / 2; }
near(previous, head[13] - head[5] / 2); } });
test('all south-entrance marks face the viewer and sit inside one of the existing brass supports', () => { for (const [key, { g, m, props }] of records) { if (!key.startsWith('science2-')) continue; assert.equal(props[1], 26);
const support = supports.find(n => Math.abs(m[12] - n[12]) < .03 && Math.abs(m[13] - n[13]) < .001); assert.ok(support, key); const [nx, nz] = [m[8], m[10]], delta = (m[12] - support[12]) * nx + (m[14] - support[14]) * nz;
near(delta, Math.hypot(support[8], support[10]) / 2); assert.ok(nz > .99); const halfWidth = Math.hypot(support[0], support[2]) / 2; for (let i = 0; i < g.v.length; i += 8) { assert.ok(Math.abs(g.v[i]) <= halfWidth + .0001, key);
assert.ok(Math.abs(g.v[i + 1]) <= support[5] / 2 + .0001, key); assert.ok(g.v[i + 2] > 0 && g.v[i + 2] < .008); assert.ok(g.v[i + 5] > .999); } } });
test('the three brush characters sit on the north face of the red stone pedestal below its bust', () => { const { g, m, props } = records.get('science5-ma-yinchu-pedestal-name');
const angle = Math.atan2(2.143, 43.898), cx = 379.875732, cz = 375.943939; const signedDistance = (m[12] - cx) * Math.sin(angle) + (m[14] - cz) * Math.cos(angle);
near(signedDistance, -.323); assert.ok(m[10] < -.998); assert.equal(props[1], 2); const intervals = [0, 0, 0]; for (let i = 0; i < g.v.length; i += 8) { const x = g.v[i], elevation = m[13] + g.v[i + 1]; assert.ok(Math.abs(x) < .32);
assert.ok(elevation > .83 && elevation < 1.1); near(g.v[i + 2], 0); assert.ok(g.v[i + 5] > .999); intervals[x < -.12 ? 0 : x < .050 ? 1 : 2]++; }
assert.ok(intervals.every(n => n > 50)); });
test('Science One displays one eight-character bronze name on the inner lintel between the outer columns', () => { assert.equal(Y.ScienceBuildingPlaques.computerScience, '计算机科学技术系');
const { g, m, props } = records.get('science1-west-department-letters'); assert.equal(props[1], 15); assert.equal(headTiles.length, 5); assert.ok(m[8] < -.99); near(m[13], 3.807);
const footprint = Math.hypot(m[12] - 235.604, m[14] - 310.5); near(footprint, .638); const front = headTiles[2], tileDepth = Math.hypot(front[8], front[10]) / 2; near((m[12] - front[12]) * m[8] + (m[14] - front[14]) * m[10], tileDepth);
const letters = new Set(), depths = new Set(); for (let i = 0; i < g.v.length; i += 8) { const [x, y, z] = g.v.slice(i, i + 3); assert.ok(Math.abs(x) < 2.42 && Math.abs(y) < .232);
letters.add(Math.round((x + 2.10) / .603)); depths.add(Math.round(z * 1000)); }
assert.equal(letters.size, 8); assert.deepEqual([...depths].sort((a, b) => a - b), [0, 27]); }); }
// === science-building-signs ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry', 'footprints', 'm2b-signs-inscriptions']); const signs = ctx.YY.ScienceBuildingSigns; const meshes = {}; signs.emit({ add(key, geometry, matrix, colour, parameters) {
const points = []; for (let i = 0; i < geometry.v.length; i += 8) points.push(geometry.v.slice(i, i + 6)); meshes[key.replace('science-signs-', '')] = { points, matrix, colour, owner: parameters[1] }; } });
const span = (points, axis) => points.reduce(([lo, hi], p) => [Math.min(lo, p[axis]), Math.max(hi, p[axis])], [Infinity, -Infinity]);
const front = (part, condition = () => true) => meshes[part].points.filter(p => p[5] > .99 && condition(p));
test('the raised west signs face the public entrance and fit its existing canopy', () => { const { matrix, owner } = meshes['west-cladding']; assert.equal(owner, 6); assert.ok(matrix[8] < -.99 && matrix[10] > .13);
for (const [bottom, top] of [[11, 11.53], [11.7, 13], [18, 19.29]]) { const face = front('west-cladding', p => p[1] > bottom && p[1] < top); assert.ok(face.length > 150); assert.ok(span(face, 2)[0] > .044); }
const school = front('west-fascia'), seal = front('west-roundel'); assert.ok(span(seal, 0)[1] < span(school, 0)[0]); assert.ok(span(school, 0)[0] > 39.5 && span(school, 0)[1] < 45.5);
assert.ok(span(school, 1)[0] > 4.285 && span(school, 1)[1] < 5.235); assert.ok(span(school, 2)[0] > 2.64 && span(seal, 2)[0] > 2.64); assert.ok(span(front('west-emblem'), 2)[0] > span(seal, 2)[1]); });
test('east masonry carries two dark lines south and upright characters alongside rotated English north', () => { for (const key of ['south-wing', 'north-wing', 'east-roundel', 'east-emblem']) { const { owner, matrix, points } = meshes[key];
assert.equal(owner, 7); assert.ok(matrix[8] > .99); assert.ok(points.length > 150 && points.every(p => p.every(Number.isFinite))); }
const north = front('north-wing'), cn = north.filter(p => p[0] > 2.4), en = north.filter(p => p[0] < 2.4); for (const line of [cn, en]) { assert.ok(span(line, 1)[0] < 5.7 && span(line, 1)[1] > 14.8);
assert.ok(span(line, 0)[1] - span(line, 0)[0] < .81); }
assert.ok(span(cn, 0)[0] - span(en, 0)[1] > .09); assert.ok(span(front('east-roundel'), 1)[0] > span(cn, 1)[1] + .7); const south = front('south-wing'), upper = south.filter(p => p[1] > 16), lower = south.filter(p => p[1] < 16);
assert.ok(span(lower, 0)[0] < span(upper, 0)[0] && span(lower, 0)[1] > span(upper, 0)[1]); assert.ok(parseInt(meshes['south-wing'].colour.slice(1, 3), 16) < 100); assert.equal(Object.keys(meshes).length, 8); });
test('retire exactly the four old west and eleven east atlas rows, preserving other uses of their walls', () => { const rows = []; function row(id, material, x, y, z) {
const r = new Float32Array(28); [r[12], r[13], r[14], r[20], r[21]] = [x, y, z, material, id]; rows.push(r); }
row(6, 8, 330.069, 12.3, -133.6006); row(6, 8, 330.069, 11.2, -133.6006); row(6, 8, 325.4788, 18.8, -167.7939); row(6, 8, 327.6401, 4.76, -132.2656); for (const y of [17.65, 16.76]) row(7, 8, 417.1955, y, -130.9238);
for (let k = 0; k < 9; k++) row(7, 8, 414.9839, 16.8 - .63 * k, -155.8275); row(8, 8, 330.069, 12.3, -133.6006); row(6, 2, 330.069, 12.3, -133.6006); row(7, 8, 414.9839, 10, -155.8275); row(6, 8, 345, 12.3, -133.6006);
const data = Float32Array.from(rows.flatMap(r => Array.from(r))); const sp = Float32Array.from({ length: rows.length * 5 }, (_, i) => i + .25), geometry = {}; const out = signs.fit('plane', data, sp, geometry);
assert.equal(out.count, 4); assert.equal(out.geometry, geometry); assert.deepEqual(out.data, data.slice(15 * 28)); assert.deepEqual(out.spatial, sp.slice(15 * 5)); assert.equal(signs.fit('plane', out.data, out.spatial, geometry), null);
assert.equal(signs.fit('box', data, sp, geometry), null); }); }
// === second-tennis-inscriptions ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry', 'footprints', 'data', 'm2c1-bake-heritage', 'm2b-signs-inscriptions']); const Y = ctx.YY;
test('all sixteen sign panels sit inside occupied north fence bays, facing inwards with raised lettering', () => { const shapes = {};
Y.SecondTennisInscriptions.emit({ add(k, g, m, color, meta) { assert.equal(meta[1], 50); shapes[k.split('-').pop()] = g.v; } }); const runs = Y.Fences35.plan(Y.CAMPUS).filter(r => r.pickId === 50 && r.a[1] < 267 && r.c[1] < 267);
const bay = Math.hypot(89.567, 1.825) / 38, w = .94 * bay; const centers = [], letters = new Set(), red = shapes.red; assert.equal(red.length, 16 * 6 * 8); for (let i = 0; i < red.length; i += 48) {
const xs = Array.from({ length: 6 }, (_, n) => red[i + 8 * n]); const x = (Math.min(...xs) + Math.max(...xs)) * .5; centers.push(x); const t = x / (bay * 38), wx = -296.416 + 89.567 * t, wz = 265.884 - 1.825 * t;
assert(runs.some(r => Y.Footprints.distSegment([wx, wz], r.a, r.c) < 1e-6)); assert(red[i + 5] > .999); }
assert.deepEqual(centers.map(x => Math.floor(x / bay)), [10, 11, 12, 13, 15, 16, 17, 18, 21, 22, 23, 24, 26, 27, 28, 29]); for (let i = 0; i < shapes.letters.length; i += 8) {
const [x, y, z, nx, ny, nz] = shapes.letters.slice(i, i + 6); assert(z > .061 && nz > .999 && y > 2.03 && y < 3.91); const index = centers.findIndex(c => Math.abs(x - c) < w * .395); assert(index >= 0); letters.add(index); }
assert.equal(letters.size, 16); }); }
// === service-building-signs ===
{ let cachedState = null; function setup() { if (!cachedState) { const state = H.loadIndexChain(); if (!state.Y.ServiceBuildingSigns) H.loadScripts(state.ctx, ['m2b-signs-inscriptions']); cachedState = state; }
return cachedState; }
test('five bilingual or Chinese sign lines face the registered street and retain their building owners', () => { const { Y } = setup(), rows = [];
Y.ServiceBuildingSigns.emit({ add: (key, g, m, col, p) => rows.push({ key, g, m, p, col }) }); const words = rows.filter(r => r.key.endsWith('-letters')); assert.equal(words.length, 5); for (const r of words) {
const [nx, nz] = r.p[1] === 17 ? [.404, .915] : r.p[1] === 876 ? [-.023, -.999] : [-.997, .075]; assert.ok(r.m[8] * nx + r.m[10] * nz > .999, 'text faces the street');
assert.ok(r.m[0] * nz - r.m[2] * nx > .999, 'letters read from left to right'); assert.ok(r.g.v.length > 1000); assert.ok(Array.from(r.g.v).every(Number.isFinite));
let front = 0; for (let j = 0; j < r.g.v.length; j += 24) if (r.g.v[j + 5] > .99) front++; assert.ok(front > 30, 'many outward-facing glyph triangles'); }
const group = key => rows.find(r => r.key === key); const backing = group('service-hotel-red-cladding'), cn = group('service-hotel-letters'); const depth = Math.hypot(backing.m[8], backing.m[10]);
const gap = ((cn.m[12] - backing.m[12]) * backing.m[8] + (cn.m[14] - backing.m[14]) * backing.m[10]) / depth; assert.ok(gap > depth / 2 + .0005, 'hotel letters stand outside their cladding'); });
test('registered supplementary hotel door cuts the original west bay and preserves the northern door', () => {
const state = setup(), { Y } = state; const { out } = H.captureModel(state, 1338), all = out.filter(r => r.k === 'resource-hotel338-box'); const raw = new Float32Array(all.flatMap(r => [...r.m, 1, 1, 1, 1, ...r.p, 0, 0, 0, 0]));
const geo = Y.Geo.box(), services = Y.ServiceBuildingSigns; assert.equal(services.handles('resource-hotel338-box'), true); assert.equal(services.handles('resource-hotel338-flat-roof'), false);
const result = services.fit('resource-hotel338-box', raw, null, geo); assert.ok(result); const hit = (data, station, y) => { const origin = Y.ResourceHotel338.world(-.17, station), p = [origin[0], y, origin[1]];
for (let i = 0; i < data.length; i += 28) { const r = data.subarray(i, i + 28), v = [p[0] - r[12], p[1] - r[13], p[2] - r[14]];
if ([0, 1, 2].every(j => { const ax = [r[4 * j], r[4 * j + 1], r[4 * j + 2]], dot = ax.reduce((s, a, k) => s + a * v[k], 0); return Math.abs(dot) < ax.reduce((s, a) => s + a * a, 0) * .5 - 1e-7; })) return true; }
return false; }; assert.ok(hit(raw, 83.72, .32), 'old panel occupied the new doorway'); for (const x of [82.03, 82.71, 83.72, 85.35]) for (const y of [.16, .3, .8, 1.42, 2.75, 3.12]) {
assert.equal(hit(result.data, x, y), false, 'opening clear at ' + x + ',' + y); }
for (const x of [30, 67.70, 69.15, 71.3, 93.3, 96]) for (const y of [.3, 1.4, 3.34]) { assert.equal(hit(result.data, x, y), hit(raw, x, y), 'other openings and wall remain at ' + x + ',' + y); } });
test('hospital curtain wall replaces exactly three arc spans, with glazed doors, canopy and no residual wall', () => { const state = setup(), { Y } = state, svc = Y.ServiceBuildingSigns, base = H.captureModel(state, 17).out;
const row = r => new Float32Array([...r.m, 1, 1, 1, 1, ...r.p, 0, 0, 0, 0]); assert.ok(!svc.handles('hospital17-canopy')); assert.ok(!svc.handles('hospital17-vestibule-floor')); for (const type of ['walls', 'plinth']) {
const src = base.find(r => r.k === 'v30-' + type + '-17-hospital'); const ref = { v: src.v }, fit = svc.fit(src.k, row(src), null, ref); assert.ok(fit); assert.equal(src.v.length - fit.geometry.v.length, 6 * 24);
const remain = new Set(); for (let i = 0; i < fit.geometry.v.length; i += 24) remain.add(Array.from(fit.geometry.v.slice(i, i + 24)).join(',')); for (let i = 0; i < src.v.length; i += 24) {
const tri = src.v.slice(i, i + 24), midX = (tri[0] + tri[8] + tri[16]) / 3, midZ = (tri[2] + tri[10] + tri[18]) / 3; assert.equal(remain.has(tri.join(',')), !(midX > 383.369 && midX < 391.44 && midZ > -362.218 && midZ < -357.930)); } }
const skin = new Map(); svc.emit({ add: (key, g, m, col, p) => { if (p[1] !== 17) return; if (!skin.has(key)) skin.set(key, []); skin.get(key).push({ m, g }); } }); assert.equal(skin.get('service-clinic-door-glass').length, 4);
assert.equal(skin.get('service-clinic-upper-glass').length, 3); const shade = skin.get('service-clinic-curved-canopy')[0].g.v; assert.ok(shade.some((v, i) => i % 8 === 2 && v > 1.70));
for (const part of skin.get('service-clinic-door-glass')) { assert.ok(Math.abs(part.m[13] - part.m[5] / 2 - .032) < .0001); } });
test('hotel window and wall bays frame the lettering without glazing behind the red panel', () => {
const { Y } = setup(), objects = []; Y.ServiceBuildingSigns.emit({ add: (key, g, m, c, p) => { if (p[1] === 1338) objects.push({ key, m }); } }); const board = objects.find(r => r.key === 'service-hotel-red-cladding').m;
const w = Math.hypot(board[0], board[2]), ux = board[0] / w, uz = board[2] / w, lo = board[13] - board[5] / 2, hi = board[13] + board[5] / 2; const adjacent = objects.filter(r => r.key === 'service-hotel-bay-glazing');
let left = 0, right = 0, above = 0; for (const { m } of adjacent) { const mid = (m[12] - board[12]) * ux + (m[14] - board[14]) * uz, half = Math.hypot(m[0], m[2]) / 2; if (mid + half < -w / 2) left++; else if (mid - half > w / 2) right++;
else { assert.ok(m[13] - m[5] / 2 >= hi - .002 || m[13] + m[5] / 2 <= lo + .002, 'every window clears its solid sign field'); above++; } }
assert.ok(left >= 5 && right >= 5 && above === 4); }); }
// === sports-venue-signs ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry', 'footprints', 'visibility', 'm2c2-runtime-live-east', 'm2b-signs-inscriptions']); const Y = ctx.YY, S = Y.SportsVenueSigns;
test('the two superseded north-door titles are removed from flat and raised scene rows', () => { const uv = x => [x, .8125, .125, .03125], g = Y.Geo.plane();
const title = (x, y, z, id, material, tile) => [...Y.M.transform([x, y, z], [1, 1, 1], -3.096), 1, 1, 1, 1, material, id, 0, 0, ...uv(tile)]; const row = (y, tile, id = 40) => title(437.5582, y, 466.2993, id, 8, tile);
for (const dy of [0, 5.09]) { const original = [row(17.818 + dy, .25), row(16.368 + dy, .375), row(17.818 + dy, .375, 52), row(17.818 + dy, .5), title(430, 18 + dy, 466.3, 40, 8, .375), title(437.5582, 18 + dy, 466.2993, 40, 0, .25)];
const data = new Float32Array(original.flat()), spatial = Y.Visibility.prepare(data, g); assert.equal(S.handles('box'), false); assert.equal(S.handles('v30-plane'), true); assert.equal(S.fit('box', data, spatial, g), null);
const fit = S.fit('v30-plane', data, spatial, g); assert.equal(fit.geometry, g); assert.equal(fit.count, 4); assert.deepEqual(fit.data, data.slice(56)); assert.deepEqual(fit.spatial, spatial.slice(10));
assert.equal(S.fit('v30-plane', fit.data, fit.spatial, g), null); assert.equal(data[21], 40); assert.equal(data.length, 6 * 28); } });
test('the bilingual north title and nine east terrace glyphs face outwards on their own owners', () => { const items = new Map(); S.emit({ add(key, g, m, colour, meta) { items.set(key, { g, m, colour, meta }); } });
assert.equal(items.size, 5); const set = (id, part) => items.get('sports-sign-' + id + '-' + part); for (const [key, { g, meta }] of items) { assert.equal(meta[1], key.includes('-138-') ? 138 : 40);
assert.equal(g.v.length % 24, 0); assert(g.v.length && g.v.every(Number.isFinite)); }
for (const id of [40, 138]) { const { g, m } = set(id, 'face'), edge = set(id, 'edge').g, points = []; for (let i = 0; i < g.v.length; i += 8) { assert(g.v[i + 5] > .9999); points.push(g.v.slice(i, i + 3)); }
assert(edge.v.some((value, i) => i % 8 === 2 && value === 0)); if (id === 40) { assert(m[10] < -.998 && Math.abs(m[8]) < .05); assert(set(id, 'face').meta[0] === 37); const dx = m[12] - 437.5582, dz = m[14] - 466.2993;
assert(Math.abs(dx * (-.998976) + dz * .04524 + 3.116) < .005); assert(Math.abs(dx * (-.04524) + dz * (-.998976) - .12) < .001);
assert(points.some(([, y, z]) => y > 18.8 && z === .09)); assert(points.some(([, y, z]) => y < 16.5 && z === .045)); assert(set(id, 'supports').g.v.some((value, i) => i % 8 === 2 && value < 0)); } else {
assert(m[8] > .998 && m[2] < -.998); assert.equal(set(id, 'face').meta[0], 37); assert(points.every(([, y, z]) => y > 3.90 && y < 4.68 && z === .035));
assert(Math.abs(Y.WusiRunningHall.local(m[12], m[14])[0] - Y.WusiRunningHall.podiumFace - .015) < .001); const groups = new Set(points.map(([x]) => Math.round(x / 2.97)));
assert.deepEqual([...groups].sort((a, b) => a - b), [-4, -3, -2, -1, 0, 1, 2, 3, 4]); assert(points.every(([x]) => Math.abs(x / 2.97 - Math.round(x / 2.97)) < .16)); } } }); }
// === stanford-north-room-plates ===
{ const context = H.createContext(); H.loadScripts(context, ['math', 'geometry', 'm2c2-runtime-offline-west']); const pieces = [];
context.YY.StanfordNorthRoomPlates.emit({ add: (key, g, pose, color, props) => pieces.push({ key, pose, color, props }) }); const close = (x, y, tol = .001) => assert.ok(Math.abs(x - y) < tol, `${x} expected ${y}`); const wings = [
{ id: 369, x: -67.063, z: -501.7596, tx: .990593, tz: -.136843, front: 2.50325, center: -.765225, opening: 1.06 }, { id: 371, x: -39.5674, z: -505.6895, tx: .989004, tz: -.147889, front: 2.45373, center: .802725, opening: 1.11 }];
for (const { id, x, z, tx, tz, front, center, opening } of wings) {
test(`room plate ${id} is on solid masonry between its door and adjacent window`, () => { const own = pieces.filter(p => p.props[1] === id), plates = own.filter(p => p.key.endsWith('room-plate'));
assert.equal(plates.length, 2); assert.deepEqual(plates.map(p => p.color), ['#9f7c54', '#deddd7']); for (const { pose: m } of plates) { const u = tx * (m[12] - x) + tz * (m[14] - z), d = -tz * (m[12] - x) + tx * (m[14] - z);
close(u, center); assert.ok(Math.abs(u) > (opening + .15) / 2); const thickness = Math.hypot(m[8], m[10]); assert.ok(d - thickness / 2 >= front - .0001 && d + thickness / 2 < front + .020);
assert.ok(Math.abs(m[8] / thickness + tz) < .0001 && Math.abs(m[10] / thickness - tx) < .0001); }
assert.equal(plates[1].props[0], 29); const casing = plates[0].pose, insert = plates[1].pose; close(casing[13] - .622, 1.43); close(casing[5], .27); assert.ok(insert[13] + insert[5] / 2 < casing[13] + casing[5] / 2 - .07);
const slab = own.find(p => p.key.endsWith('door')).pose; close(tx * (slab[12] - x) + tz * (slab[14] - z), 2 * center); close(slab[13] - slab[5] / 2, .622); close(slab[13] + slab[5] / 2, 1.445); }); } }
// === teaching-facade-names ===
{ const context = H.createContext(); H.loadScripts(context, ['data', 'math', 'geometry', 'm2c2-runtime-live-east', 'm2c2-runtime-offline-west']); const Y = context.YY; function groups(mod) {
const rows = []; mod.emit({ add(key, geo, m, color, meta) { rows.push({ key, geo, m, color, meta }); } }); return rows; }
function faceInfo(row, frontZ) { const vertices = new Set(), edges = new Set(), pieces = []; const v = row.geo.v; for (let j = 0; j < v.length; j += 24) {
if (Math.abs(v[j + 2] - frontZ) > 1e-5 || Math.abs(v[j + 10] - frontZ) > 1e-5 || Math.abs(v[j + 18] - frontZ) > 1e-5) continue; const p = [j, j + 8, j + 16].map(k => [Math.round(1000 * v[k]), Math.round(1000 * v[k + 1])]);
assert.ok((p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) > (p[1][1] - p[0][1]) * (p[2][0] - p[0][0])); const keys = p.map(t => t.join(','));
for (let k = 0; k < 3; k++) { vertices.add(keys[k]); edges.add([keys[k], keys[(k + 1) % 3]].sort().join('/')); }
pieces.push(p); }
return { vertices, edges, pieces, euler: vertices.size - edges.size + pieces.length }; }
test('the silver bilingual north wall name has two raised lines, open counters and one material batch', () => { const g = groups(Y.TeachingTwoWest).filter(r => r.key === 'teaching92-north-raised-name'); assert.equal(g.length, 1);
assert.deepEqual(Array.from(g[0].meta), [24, 92, 0, 0]); const info = faceInfo(g[0], .046), all = info.pieces.flat(); assert.equal(info.euler, 9);
const m = g[0].m, center = [0, 1, 2].map(i => 4.49 * m[i] + 10.804 * m[i + 4] + .046 * m[i + 8] + m[i + 12]); assert.ok(Math.abs(center[0] - 339.926) < .02 && Math.abs(center[2] - 377.373) < .02);
assert.ok(Math.abs(m[8] + .05208) < .001 && m[10] < -.998); assert.ok(info.pieces.length > 400 && info.pieces.length < 900); assert.ok(info.pieces.every(t => t.every(p => p[1] < 10660) || t.every(p => p[1] > 10730)));
assert.deepEqual([Math.min(...all.map(p => p[0])), Math.max(...all.map(p => p[0])), Math.min(...all.map(p => p[1])), Math.max(...all.map(p => p[1]))], [1790, 7190, 10110, 11497]);
assert.ok(g[0].geo.v.some((v, i) => i % 8 === 2 && Math.abs(v - .009) < 1e-6)); });
test('the gold finance name faces north on the measured low wall and shares its footprint with the walking model', () => { const rows = groups(Y.TeachingFourCourt), g = rows.filter(r => r.key === 'teaching90-north-finance-name');
assert.equal(g.length, 1); assert.deepEqual(Array.from(g[0].meta), [43, 90, 0, 0]); const info = faceInfo(g[0], .036); assert.ok(info.pieces.length > 300 && info.pieces.length < 650); assert.equal(info.euler, 15);
const ring = Y.TeachingFourCourt.northAnnexFootprint; assert.ok(ring.length === 4 && ring.every(p => p.length === 2)); for (let i = 0; i < 2; i++) assert.ok(Math.abs(g[0].m[12 + i * 2] - ring[0][i]) < .0001); assert.ok(g[0].m[10] < -.99);
const width = Math.hypot(ring[0][0] - ring[1][0], ring[0][1] - ring[1][1]); assert.ok(width > 14.1 && width < 14.4); assert.ok(Math.abs(Math.hypot(ring[0][0] - ring[3][0], ring[0][1] - ring[3][1]) - 3.73) < .0001);
const front = rows.find(r => r.key === 'teaching90-north-annex-box' && r.m[13] > 2 && r.m[13] < 2.4 && Math.hypot(r.m[0], r.m[2]) > 14); assert.ok(front);
const m = g[0].m, center = [0, 1, 2].map(i => 2.67 * m[i] + 3.38 * m[i + 4] + .036 * m[i + 8] + m[i + 12]); assert.ok(Math.abs(center[0] - 352.27) < .02 && Math.abs(center[2] - 420.23) < .03); }); }
// === tongyuan-inscriptions ===
{ let cachedState = null; function loadState() { if (!cachedState) { const state = H.loadIndexChain(); if (!state.Y.TongyuanInscriptions) H.loadScripts(state.ctx, ['m2b-signs-inscriptions']); cachedState = state; }
return cachedState; }
const moduleUnderTest = () => loadState().Y.TongyuanInscriptions;
test('only the two superseded Tongyuan atlas faces leave the vestibule stream', () => { const part = moduleUnderTest(), key = '059-silver-glass-vestibule-plane', data = new Float32Array(28 * 4), spatial = new Float32Array(5 * 4);
for (const [i, x, z, id] of [[0, -279.9, 257.073, 191], [1, -280.95, 255.108, 191], [2, -280.95, 255.108, 44], [3, -280.95, 255.408, 191]]) {
data[i * 28 + 12] = x; data[i * 28 + 14] = z; data[i * 28 + 20] = 8; data[i * 28 + 21] = id; spatial[i * 5] = i + 1; }
assert.equal(part.handles('plane'), false); const geom = {}, fit = part.fit(key, data, spatial, geom); assert.equal(fit.geometry, geom); assert.deepEqual(fit.data, data.slice(56)); assert.deepEqual(fit.spatial, spatial.slice(10)); });
test('the thin brushwork faces the approach, and the gilded wall name sits behind it', () => { const parts = []; moduleUnderTest().emit({ add: (key, g, m, color, params) => parts.push({ key, v: g.v, m, id: params[1] }) });
const [front, gold] = parts; assert.equal(front.id, 191); assert.equal(gold.id, 191); assert.ok(front.m[14] - gold.m[14] > 1.9); assert.ok(gold.m[13] > front.m[13]); const intervals = new Set(); for (let i = 0; i < front.v.length; i += 8) {
assert.ok(front.v[i + 5] > .99); assert.ok(Math.abs(front.v[i + 1]) < .46); intervals.add(Math.floor((front.v[i] / 5.5 + .5) * 4)); }
assert.equal(intervals.size, 4); const depths = gold.v.filter((_, i) => i % 8 === 2); assert.ok(Math.max(...depths) > .04); assert.equal(Math.min(...depths), 0); });
test('raising the plaster band preserves window heads, lower masonry and other buildings', () => { const part = moduleUnderTest(), { Y } = loadState(), geom = Y.Geo.box(), rows = new Float32Array(28 * 4);
for (const [i, height, cy, owner] of [[0, 1.24, 4.10, 191], [1, 4.18, 2.63, 191], [2, .83, .955, 191], [3, 1.24, 4.10, 2]]) {
rows.set(Y.M.transform([0, cy, 0], [2, height, .26]), i * 28); rows.set(Y.M.color('#deded0'), i * 28 + 16); rows[i * 28 + 21] = owner; }
const fit = part.fit('059-south-front-provisional-box', rows, new Float32Array(20), geom); for (const i of [0, 28]) { const bottom = fit.data[i + 13] - fit.data[i + 5] / 2;
assert.ok(Math.abs(bottom - (rows[i + 13] - rows[i + 5] / 2)) < 1e-5); assert.ok(Math.abs(fit.data[i + 5] - rows[i + 5] - 1.16) < 1e-5); }
assert.deepEqual(fit.data.slice(56), rows.slice(56)); assert.equal(fit.spatial.length, 20); }); }
// === union-east-plaques ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['data', 'math', 'geometry', 'm2b-monuments-pavilion']); const Y = ctx.YY, groups = new Map(); Y.UnionEastPlaques.emit({ add(key, mesh, m, colour, meta) { assert.equal(meta[1], 1339);
const name = key.replace('union-east-plaque-', ''); if (!groups.has(name)) groups.set(name, []); groups.get(name).push({ mesh, m }); } }); const boards = groups.get('board');
const near = (a, b, tol = .001) => assert.ok(Math.abs(a - b) < tol, `${a} != ${b}`);
test('two southern boards and one northern board are mounted on the plaster outside the door', () => { assert.equal(boards.length, 3); const [upper, lower, north] = boards.map(b => b.m); near(upper[14], lower[14]);
assert.ok(upper[13] - lower[13] > .50 && north[13] > lower[13] + .45); for (const m of [upper, lower]) assert.ok(m[14] + m[2] * .5 > 481.40 + .81); assert.ok(north[14] - north[2] * .5 < 481.40 - .81); for (const { m } of boards) {
near(m[12] - m[8] / 2, -139.57 + .155); assert.ok(m[2] < -.70 && m[5] > .40 && m[8] > .03); } });
test('each circular roundel and gilded title faces east on its own board', () => { const seals = groups.get('roundel'), [{ mesh, m }] = groups.get('gilded-titles'); assert.equal(seals.length, 3);
assert.ok(seals.every(s => s.mesh === seals[0].mesh)); const titlesPerBoard = [0, 0, 0]; for (let i = 0; i < mesh.v.length; i += 24) { assert.ok(mesh.v[i + 5] > .999, 'letter fronts must face the observer');
const world = Y.M.apply(m, [...mesh.v.slice(i, i + 3), 1]); const index = boards.findIndex(({ m: b }) => Math.abs(world[2] - b[14]) < -b[2] / 2 && Math.abs(world[1] - b[13]) < b[5] / 2);
assert.ok(index >= 0, 'letters stay within a single board'); const b = boards[index].m, seal = seals[index].m; near(seal[14], b[14]); near(seal[5], -seal[2]); assert.ok(world[1] < seal[13] - seal[5] / 2 && world[0] > b[12] + b[8] / 2);
titlesPerBoard[index]++; }
assert.ok(titlesPerBoard.every(n => n > 100)); }); }
// === wanzhong-plaque ===
{ const ctx = H.createContext(), Y = ctx.YY; H.loadScripts(ctx, ['math', 'geometry', 'visibility', 'm2b-signs-inscriptions']); const api = Y.WanzhongPlaque;
test('only the historic atlas letters leave the upper west bay', () => { const g = Y.Geo.plane(), rows = new Float32Array(3 * 28); for (const [n, id, x] of [[0, 345, 29.72739], [1, 345, 29.82739], [2, 346, 29.72739]]) {
rows.set(Y.M.transform([x, 7.85, -559.87378]), n * 28); rows[n * 28 + 20] = 8; rows[n * 28 + 21] = id; }
const bounds = Y.Visibility.prepare(rows, g), result = api.fit('plane', rows, bounds, g); assert.equal(result.geometry, g); assert.deepEqual(result.data, rows.slice(28)); assert.deepEqual(result.spatial, bounds.slice(5));
assert.equal(api.fit('plane', result.data, result.spatial, g), null); });
test('the photographed frame clips and three gilt brush forms sit in front of the timber back', () => { const pieces = {}; api.emit({ add: (name, g, m, c, p) => { assert.equal(p[1], 345); pieces[name.split('-').at(-1)] = { g, m }; } });
const { g, m } = pieces.calligraphy; assert.ok(m[8] < -.98 && m[10] > .1); const data = new Float32Array(28), geo = Y.Geo.box();
data.set(Y.M.transform([29.79194, 7.85, -559.88141], [2.4, .62, .1], Math.atan2(m[8], m[10]))); data[20] = 6; data[21] = 345; const result = api.fit('langrun345-plaque', data, Y.Visibility.prepare(data, geo), geo);
assert.ok(Math.abs(Math.hypot(result.data[0], result.data[2]) - 2.22) < .001); assert.ok(Math.abs(result.data[5] - .60) < .001); const offset = (m[12] - data[12]) * m[8] + (m[14] - data[14]) * m[10] - .05;
for (const item of Object.values(pieces)) for (let i = 0; i < item.g.v.length; i += 8) { assert.ok(item.g.v[i + 5] > .99); assert.ok(item.g.v[i + 2] + offset > 0 && item.g.v[i + 2] + offset < .01); }
const xs = g.v.filter((_, i) => i % 8 === 0).map(x => x / 2.22 + .5); for (const [lo, hi] of [[.15, .32], [.38, .58], [.64, .83]]) assert.ok(xs.some(x => x > lo && x < hi));
for (const gap of [.35, .61]) assert.ok(xs.every(x => Math.abs(x - gap) > .015)); }); }
// === yannan-door-plaques ===
{ const context = H.createContext(); H.loadScripts(context, ['math', 'geometry', 'footprints', 'm2b-signs-inscriptions']); const plaques = context.YY.YannanDoorPlaques; const groups = new Map();
plaques.emit({ add(key, mesh, matrix, colour, meta) { const vertices = []; for (let i = 0; i < mesh.v.length; i += 8) vertices.push(mesh.v.slice(i, i + 6)); groups.set(key.replace('yannan-door-plaques-', ''), { vertices, meta, matrix });
} });
test('No. 51 uses the two rear-pier faces for the offices and the outer pier for the address', () => { const writing = groups.get('258-ink').vertices; const address = groups.get('258-white').vertices;
const centres = [-1.593, -1.389, 1.388]; for (const x of centres) { const line = writing.filter(p => Math.abs(p[0] - x) < .095); assert.ok(line.length > 120); assert.ok(Math.min(...line.map(p => p[1])) > .65);
assert.ok(Math.max(...line.map(p => p[1])) < 2.75); }
for (const p of writing) { assert.ok(centres.some(x => Math.abs(p[0] - x) < .095), 'ink stays on one physical board'); assert.ok(Math.abs(p[2] - .3465) < .00001 && p[5] > .999); }
assert.ok(address.every(p => p[0] > 1.28 && p[0] < 1.70 && Math.abs(p[2] - 2.0255) < .00001 && p[5] > .999)); const panel = groups.get('258-wood').vertices;
assert.ok(panel.some(p => Math.abs(p[2] - .33) < .00001), 'timber backs contact the rear brick piers'); });
test('No. 57 calligraphy is carried by the lintel and the new address stays on the right gate pier', () => { const front = groups.get('5-green'), oak = groups.get('5-oak').vertices; assert.ok(front.vertices.length > 600);
assert.ok(front.vertices.every(p => Math.abs(p[0]) < .825 && p[1] > 2.907 && p[1] < 3.305 &&
Math.abs(p[2] - .0305) < .00001 && p[5] > .999)); assert.ok(oak.some(p => p[2] === 0)); assert.ok(Math.abs(front.matrix[14] - 470.818) < .00005);
assert.ok(groups.get('5-white').vertices.every(p => p[0] > .912 && p[0] < 1.216 && p[1] > 1.94 && p[1] < 2.16)); });
test('only the photographed faces are replaced, including after terrain grading', () => { const poses = [[5, -60.2164, 470.999], [5, -59.152, 470.870], [5, -41.819, 470.689],
[258, -114.660, 342.872], [259, -80.441, 341.727], [804, -144.863, 446.074],]; const data = new Float32Array(poses.length * 28), spatial = new Float32Array(poses.length * 5); poses.forEach(([owner, x, z], i) => {
const row = data.subarray(i * 28, i * 28 + 28); row[12] = x; row[13] = 8.55; row[14] = z; row[20] = 8; row[21] = owner; spatial.fill(i, i * 5, i * 5 + 5); }); const geometry = {};
const result = plaques.fit('v30-plane', data, spatial, geometry); assert.equal(result.geometry, geometry); assert.equal(result.count, 3); assert.deepEqual([result.spatial[0], result.spatial[5], result.spatial[10]], [2, 4, 5]);
assert.equal(plaques.fit('v30-plane', result.data, result.spatial, geometry), null); const box = new Float32Array(28); box[0] = 2.1491; box[5] = .39; box[10] = .0906; box[12] = -60.2164; box[13] = 8.54;
box[14] = 470.9346; box[20] = 20; box[21] = 5; assert.equal(plaques.fit('v30-box', box, new Float32Array(5), geometry).count, 0); box[5] = .65; assert.equal(plaques.fit('v30-box', box, new Float32Array(5), geometry), null); });
test('No. 60 is a rectangular address plate on the right pier of the central south arch', () => { const panel = groups.get('260-charcoal'), digits = groups.get('260-white'); const frame = panel.matrix;
const pier = { x: -78.5762863, y: 1.624710, z: 394.7857056, w: .3829625, h: 2.609277, d: .4033158 }; assert.equal(panel.meta[1], 260); assert.deepEqual(Array.from(digits.matrix), Array.from(frame));
assert.ok(Math.abs(frame[12] - pier.x) < .001 && frame[13] > pier.y - pier.h / 2 && frame[13] < pier.y); assert.ok(frame[14] > pier.z + pier.d / 2 && frame[14] < pier.z + pier.d / 2 + .003);
const xs = panel.vertices.map(v => v[0]), ys = panel.vertices.map(v => v[1]); assert.ok(Math.abs(Math.max(...xs) - Math.min(...xs) - .205) < .0001);
assert.ok(Math.abs(Math.max(...ys) - Math.min(...ys) - .160) < .0001 && Math.max(...xs) < pier.w / 2); assert.ok(digits.vertices.length > 100 && digits.vertices.every(v => v[2] > .011 && v[5] > .999));
const rows = new Float32Array(3 * 28), bounds = new Float32Array(15); for (let i = 0; i < 3; i++) { rows.set([-80.9664, 9.5836, 395.012085], i * 28 + 12); rows[i * 28 + 20] = 8; rows[i * 28 + 21] = i === 2 ? 261 : 260; }
rows[28 + 12] += .1; const result = plaques.fit('v30-plane', rows, bounds, {}); assert.equal(result.count, 2); assert.deepEqual(Array.from(result.data), Array.from(rows.subarray(28))); }); }
