'use strict';
const { test, assert, fs, path, vm, crypto, zlib, ...H } = require('./helpers/vm-harness.cjs'); const state = H.loadIndexChain({ until: 'src/scene-v29.js' }); const { Y, ctx } = state; H.loadScripts(ctx, [
'm2c2-runtime-offline-west', 'm2c2-runtime-offline-east', 'm2b-monuments-pavilion', 'm2c2-runtime-live-east', 'm2b-signs-inscriptions', 'm2c1-runtime-site', 'm2c1-runtime-signs', 'm2c1-runtime-core']); const { M, Geo, Visibility } = Y;
const emitMap = mod => { const m = new Map(); mod.emit({ add(k, g, mx, c, p) { m.set(k, { g, v: g.v, m: mx, c, p, meta: p, props: p }); } }); return m; };
const emitArr = mod => { const a = []; mod.emit({ add(k, g, m, c, p) { a.push({ k, key: k, g, v: g.v, m, c, p, meta: p, props: p, pose: m }); } }); return a; };
const worldPt = (m, x, y, z) => [x * m[0] + y * m[4] + z * m[8] + m[12], x * m[1] + y * m[5] + z * m[9] + m[13], x * m[2] + y * m[6] + z * m[10] + m[14]];
// --- ManagementFacadeSigns ---
const mgmtS = Y.ManagementFacadeSigns; const mgmtRow = (id, pos, mat = 8) => [...M.transform(pos), 1, 1, 1, 1, mat, id, 0, 0, 0, 0, 1, 1];
test('No.1 east entrance replaces the former atlas plane but retains the west stone and unrelated buildings', () => {
const g = Geo.plane(), r = new Float32Array([mgmtRow(18, [126, 2.05, 286.7]), mgmtRow(18, [186.909, 4.725, 285.354]), mgmtRow(44, [186.909, 4.725, 285.354])].flat()); const b = Visibility.prepare(r, g), o = mgmtS.fit('plane', r, b, g);
assert.equal(o.count, 2); assert.deepEqual(Array.from(o.data), [...r.slice(0, 28), ...r.slice(56)]); assert.deepEqual(Array.from(o.spatial), [...b.slice(0, 5), ...b.slice(10)]);
const mark = emitArr(mgmtS).find(r => r.p[1] === 18); assert.equal(mark.p[0], 29); assert.ok(mark.m[8] > .998); for (let i = 0; i < mark.g.v.length; i += 8) { const [x, y, z] = worldPt(mark.m, ...mark.g.v.slice(i, i + 3));
assert.ok(x > 186.73 && x < 187.09 && y > 4.29 && y < 5.16 && z > 282.49 && z < 288.22); } });
test('the government pier keeps its owner and carries the real split English and separate Chinese casts', () => {
const g = Geo.plane(), r = new Float32Array([mgmtRow(44, [411.728, 19.6, -229.612]), mgmtRow(44, [411.728, 18.75, -229.612])].flat()); const out = mgmtS.fit('013-name-plane', r, Visibility.prepare(r, g), g), v = out.geometry.v;
assert.equal(out.count, 1); assert.equal(out.data[20], 29); assert.equal(out.data[21], 44); assert.ok(out.data[8] > .997); const ranges = [[18.03, 18.43], [18.57, 18.97], [19.17, 20.03]], hit = new Set();
for (let i = 0; i < v.length; i += 8) { const j = ranges.findIndex(([a, b]) => v[i + 1] >= a && v[i + 1] <= b); assert.ok(j >= 0); hit.add(j); }
assert.equal(hit.size, 3); assert.equal(mgmtS.fit('v30-v14-facade-character', r, null, g), null); });
test('No.2 vertical inscription and enamel seal are rigidly mounted on its retained east brick wall', () => { const out = emitArr(mgmtS).filter(r => r.p[1] === 101); assert.equal(out.length, 3);
const a = [323.168, -313.906], b = [329.582, -285.558], w = Math.hypot(b[0] - a[0], b[1] - a[1]); for (const part of out) { assert.equal(part.p[0], 29); assert.ok(part.m[8] > .97 && part.m[10] < -.2);
for (let i = 0; i < part.g.v.length; i += 8) { const [x, y, z] = worldPt(part.m, ...part.g.v.slice(i, i + 3)), depth = ((x - a[0]) * (b[1] - a[1]) - (z - a[1]) * (b[0] - a[0])) / w;
assert.ok(depth > .007 && depth < .12 && y > 14.9 && y < 28); } } });
test('the smooth door fascia and exactly three crossing tower cornices are isolated within shared boxes', () => {
const g = Geo.box(), a = [323.168, -313.906], b = [329.582, -285.558], angle = Math.atan2(b[1] - a[1], a[0] - b[0]), w = Math.hypot(b[0] - a[0], b[1] - a[1]);
const sample = (id, x, y, z, width, h, depth) => [...M.transform([x, y, z], [width, h, depth], angle), 1, 1, 1, 1, 24, id, 0, 0, 0, 0, 1, 1];
const rs = [sample(18, 186.804, 4.725, 285.359, 6.35, 1.22, .18), sample(101, 326.385, 15.57, -299.734, w, .24, .30), sample(101, 326.219, 16.10, -299.697, w, .75, .29), sample(101, 326.219, 16.51, -299.697, w + .06, .13, .42), sample(101, 326.385, 11.95, -299.734, w, .13, .11), sample(20, 186.804, 4.725, 285.359, 6.35, 1.22, .18)];
const r = new Float32Array(rs.flat()), fit = mgmtS.fit('box', r, Visibility.prepare(r, g), g); assert.equal(fit.count, rs.length); assert.equal(fit.data[20], 29); assert.ok(fit.data[16] > .95 && fit.data[17] > .85);
assert.deepEqual(Array.from(fit.data.slice(4 * 28)), Array.from(r.slice(4 * 28))); for (let k = 1; k <= 3; k++) {
const t = fit.data.slice(k * 28, (k + 1) * 28), len = Math.hypot(t[0], t[2]), station = ((t[12] - a[0]) * (b[0] - a[0]) + (t[14] - a[1]) * (b[1] - a[1])) / w;
assert.ok(Math.abs(station - len / 2 - 7.12) < .002 && Math.abs(station + len / 2 - w) < .04); } });
// --- OldYardSigns ---
const oyRes = emitMap(Y.OldYardSigns);
test('each inscription projects beyond the board face and winds outwards', () => { for (const [key, { m, g, p }] of oyRes) {
assert.ok([165, 169, 269, 402].includes(p[1])); if (key.startsWith('huaining79-') || key.endsWith('-plate')) continue; const board = oyRes.get(key.slice(0, key.lastIndexOf('-')) + '-plate').m;
assert.ok((m[12] - board[12]) * m[8] + (m[14] - board[14]) * m[10] > Math.hypot(board[8], board[10]) / 2, key); assert.ok(g.v.length >= 48, key);
for (let i = 0; i < g.v.length; i += 24) { const v = g.v; assert.ok((v[i + 8] - v[i]) * (v[i + 17] - v[i + 1]) - (v[i + 16] - v[i]) * (v[i + 9] - v[i + 1]) >= -1e-7, key); } } });
test('Jingyuan entrance boards face their recorded approaches and lie on the pictured piers', () => {
const first = oyRes.get('old-yard-165-court-plate').m, left = oyRes.get('old-yard-165-institute-plate').m, fifth = oyRes.get('old-yard-169-court-plate').m;
assert.ok(first[12] > -201.38 && first[12] < -201.34 && first[14] < 127.0 && left[14] > 129.97 && fifth[8] < 0 && fifth[12] < -126.24 && fifth[14] > 180.50); });
test('Yannan 50 occupies the brick between the recessed central doorway and its side windows', () => { const a = oyRes.get('old-yard-269-science-plate').m, b = oyRes.get('old-yard-269-number-plate').m, r = Math.atan2(.1, 7.968);
for (const m of [a, b]) { const dx = m[12] + 183.554, dz = m[14] - 339.194, u = Math.abs(dx * Math.cos(r) - dz * Math.sin(r)), d = dx * Math.sin(r) + dz * Math.cos(r);
assert.ok(u - Math.hypot(m[0], m[2]) / 2 > 1.14 && u + Math.hypot(m[0], m[2]) / 2 < 1.95 && d > .011 && d < .018); }
assert.ok(a[12] < b[12]); });
test('the independent garden plaque and address face the south walk, east of the west range', () => { const sign = oyRes.get('old-yard-402-garden-plate').m, addr = oyRes.get('old-yard-402-address-plate').m;
assert.ok(sign[10] > 0 && sign[14] > -347.19 && sign[14] < -347.10 && addr[12] > sign[12] + 2.0 && addr[13] < sign[13] - 1 && sign[13] - sign[5] / 2 > 2.80 && sign[13] + sign[5] / 2 < 3.55); });
test('the detached Huaining courtyard gate seats its stone and signs on the path, and closes the courtyard', () => { const { Y: wY, T } = H.loadWalkEnv(['m2c1-runtime-signs']);
const collector = require('../tools/walk-guides-north.cjs').southEntrySurfaces; const paving = [], walls = [], tops = {}, bounds = [], shifts = [], frame = Math.atan2(2.04, 25.49), c = Math.cos(frame), s = Math.sin(frame);
const at = (u, d) => [-68.95 + c * u + s * d, -347.53 - s * u + c * d], toe = at(0, 1.11), datum = T.ground(...toe) + .02; const place = (key, g, m, mat, id) => { const row = new Float32Array(28); row.set(m); row[20] = mat; row[21] = id;
const spatial = wY.Visibility.prepare(row, g); T.place(key, row, spatial, g, false); assert.deepEqual([...spatial].map(x => Math.round(x * 1e4)), [...wY.Visibility.prepare(row, g)].map(x => Math.round(x * 1e4))); return row; };
wY.OldYardSigns.emit({ add(key, g, m, _col, [mat, id]) { if (id !== 402) return; const row = place(key, g, m, mat, id); shifts.push(row[13] + row[5] / 2 - (m[13] + m[5] / 2));
if (key === 'huaining79-threshold' || key === 'huaining79-steps') tops[key] = row[13] + row[5] / 2; if (key.endsWith('-masonry') || key === 'huaining79-steps') for (const a of [-.5, .5]) for (const b of [-.5, .5]) {
bounds.push(row[13] - row[5] / 2 - T.ground(row[12] + a * row[0] + b * row[8], row[14] + a * row[2] + b * row[10])); }
collector.collect(key, () => g, row, wY, () => assert.fail('no courtyard opening'), (_o, tri) => walls.push(...tri.flat()), tri => paving.push(...tri.flat())); } });
assert.ok(shifts.length >= 40 && shifts.every(d => Math.abs(d - datum) < .0001), 'gate body, wall caps, signs and ink move together'); assert.ok(Math.max(...bounds) < .0001, 'stone reaches soil on both flanks and outer nosing');
const building = T.objectHeight(402, ...toe), room = place('math42-wall-402', wY.Geo.box(), wY.M.transform([-80, 4, -362], [1, 2, 1]), 24, 402);
assert.ok(Math.abs(room[13] - 4 - building) < .0001 && datum - building > .1, 'original courtyard building retains its own anchor');
assert.equal(paving.length, 8 * 9); paving.crossingEnd = 0; paving.obstacles = walls; T.registerDecks(paving); const w = wY.WalkNetwork.createWalker(wY.CAMPUS, { network: { nodes: [], edges: [] }, trees: [], fenceRuns: [] });
for (const lateral of [-.48, 0, .48]) { const route = [at(lateral, 2)]; w.position = route[0]; w.supportPoint = null; for (let i = 1; i <= 86; i++) {
const depth = 2 - i * .02, q = at(lateral, depth); assert.ok(w.tryStep(q), 'approach at ' + depth); route.push(q); if (depth >= .62 && depth <= 1.09) assert.ok(Math.abs(w.supportHeight() - tops['huaining79-steps']) < .0001);
if (depth >= .29 && depth <= .57) assert.ok(Math.abs(w.supportHeight() - tops['huaining79-threshold']) < .0001); }
assert.ok(!w.tryStep(at(lateral, .25)), 'closed gate leaf blocks the body'); for (const q of route.slice(0, -1).reverse()) assert.ok(w.tryStep(q), 'return to the path'); }
for (const [u, d] of [[.84, .41], [-.84, .41], [1.70, .067], [-5, .24], [5, .24], [-5, -.24], [5, -.24]]) { assert.ok(T.wallHits(...at(u, d), datum + .164 + .23, datum + .164 + 1.68, .22), 'solid gate obstacle ' + u); } });
test('Huaining south approach uses jointed stone between the gate and the native lane edge', () => { const meshes = new Map(), angle = Math.atan2(2.04, 25.49), c = Math.cos(angle), s = Math.sin(angle);
Y.OldYardSigns.emitApproach({ add(key, g, m, _c, params) { assert.equal(params[1], 402); assert.deepEqual([...m].map(n => n || 0), [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); meshes.set(key, g.v); } });
assert.equal(meshes.size, 4); const parts = [...meshes], point = (x, z) => [-68.95 + c * x + s * z, -347.53 - s * x + c * z]; function cover(x, z) { const [px, pz] = point(x, z); let y = -Infinity, key;
for (const [name, v] of parts) for (let i = 0; i < v.length; i += 24) { const dx = v[i + 8] - v[i], dz = v[i + 10] - v[i + 2], ex = v[i + 16] - v[i], ez = v[i + 18] - v[i + 2], det = dx * ez - dz * ex; if (det >= -1e-9) continue;
const u = ((px - v[i]) * ez - (pz - v[i + 2]) * ex) / det, w = (dx * (pz - v[i + 2]) - dz * (px - v[i])) / det; if (u < 0 || w < 0 || u + w > 1) continue;
const h = v[i + 1] + u * (v[i + 9] - v[i + 1]) + w * (v[i + 17] - v[i + 1]); if (h > y) { y = h; key = name; } }
return { y, key }; }
const stone = cover(0, 2.25), joint = cover(0, 2.13); assert.ok(stone.key && !stone.key.endsWith('bed') && joint.key.endsWith('bed') && stone.y - joint.y > .005 && stone.y - joint.y < .007);
for (const x of [-2.13, 2.13]) assert.equal(cover(x, 5).key, undefined, 'planting outside the original width'); for (const x of [-2, 0, 2]) { const p = point(x, 0), end = (-332.70685 - .36992 * (p[0] + 72) - p[1]) / (c + .36992 * s);
assert.ok(cover(x, end - .015).y > .110, 'paving meets the elevated lane'); assert.equal(cover(x, end + .015).key, undefined, 'the lane keeps its original surface'); } });
test('both stair edging stones share a mesh and lie on opposite sides of the gate', () => { const stones = emitArr(Y.OldYardSigns).filter(r => r.k === 'huaining79-step-edging');
assert.equal(stones.length, 2); assert.equal(stones[0].g, stones[1].g); const gate = oyRes.get('huaining79-steps').m, yaw = Math.atan2(2.04, 25.49);
const xOf = ({ m }) => (m[12] - gate[12]) * Math.cos(yaw) - (m[14] - gate[14]) * Math.sin(yaw); assert.ok(Math.abs(xOf(stones[0]) + 1.91) < .0001 && Math.abs(xOf(stones[1]) - 1.91) < .0001); });
// --- PhilosophyPorch ---
test('Only the horizontal Philosophy plaque changes width and height above the door; the lettering and both vertical signs retain their atlas slots', () => { const plane = Geo.plane(), rows = new Float32Array(84);
for (const [i, w, h, u, du] of [[0, .65, 2.18, .65173, .00903], [28, 3.2, .8, .625, .125], [56, .65, 2.18, .71423, .00903]]) {
rows.set(M.transform([167.49, 5.2, -353.91], [w, h, 1], -1.44), i); rows.set([1, 1, 1, 1, 8, 294, 0, .7, u, .03125, du, .03125], i + 16); }
const before = new Float32Array(rows), k = '085-porch-names-plane', f = Y.PhilosophyPorch.fit(k, rows, plane);
assert.ok(Y.PhilosophyPorch.handles(k)); assert.equal(f.count, 3); assert.strictEqual(f.geometry, plane); assert.deepEqual(rows, before);
assert.ok(Math.abs(Math.hypot(...f.data.subarray(28, 31)) - 2.4) < .00001 && Math.abs(f.data[41] - 5.32) < .00001); for (let i = 0; i < rows.length; i++) if ((i < 28 || i > 30) && i !== 41) assert.equal(f.data[i], rows[i]);
assert.deepEqual(f.spatial, Visibility.prepare(f.data, plane)); });
// --- ResidenceNumberPlaques ---
const rnp = Y.ResidenceNumberPlaques, rnpRows = emitMap(rnp);
test('Two original numbered walls, the Shaoyuan balcony and both northern Nongyuan signs use their photographed surfaces', () => { assert.deepEqual([...rnpRows.values()].map(r => r.meta[1]), [82, 82, 898, 194, 194, 194, 194, 133, 133]);
const painted = rnpRows.get('residence898-127-painted-number'); assert.ok(painted.m[8] < -.99 && painted.v.every((v, i) => i % 8 !== 2 || Math.abs(v - .004) < .0001)); for (const [k, { v }] of rnpRows) {
assert.ok(v.length > 0 && v.length % 24 === 0 && v.every(Number.isFinite)); if (k.includes('stands') || k.includes('roundel') || k.endsWith('field')) continue;
for (let i = 0; i < v.length; i += 24) assert.ok(k.startsWith('nongyuan133') ? v[i + 5] < -.88 : v[i + 5] > .99, k); }
const cup = rnpRows.get('nongyuan133-cafe-window-name'); for (let i = 0; i < cup.v.length; i += 8) { const t = (cup.v[i + 1] - .553) / 5.1;
assert.ok(t > .32 && t < .41 && Math.abs(cup.v[i + 2] - (-49.508 + 2.65 * t)) < .0001 && cup.v[i] > 4.7 + 9 * 18.1 / 11 && cup.v[i] < 4.7 + 10 * 18.1 / 11); }
const bronze = rnpRows.get('residence82-36-roundel'), numbers = rnpRows.get('residence82-36-numerals'); assert.ok(bronze.m[8] > .99 && Math.abs(bronze.m[13] - 4.94) < .0001);
for (let i = 0; i < numbers.v.length; i += 8) assert.ok(Math.hypot(numbers.v[i], numbers.v[i + 1]) < .273); });
test('Replacement of the Shaoyuan balcony label preserves adjacent rows and allocates independent geometry', () => { const data = new Float32Array(3 * 28), g = Geo.plane();
for (let i = 0; i < 3; i++) { data.set(M.transform([-350.14, 4.30, 176.1], [4.8, .55, 1], Math.PI / 2), i * 28); data.set([8, i === 1 ? 194 : 125 + i, 0, 0], i * 28 + 20); }
const before = data.slice(), fit = rnp.fit('plane', data, null, g); assert.deepEqual(data, before); assert.equal(fit.count, 2); assert.deepEqual(fit.data, new Float32Array([...before.slice(0, 28), ...before.slice(56)]));
assert.deepEqual(fit.spatial, Visibility.prepare(fit.data, g)); assert.equal(rnp.fit('plane', fit.data, null, g), null); });
test('Only the north-facing tower window gives up its eastmost metre to the inscription', () => { const g = Geo.box(), rotation = .0467, co = Math.cos(rotation), si = Math.sin(rotation);
const mkRow = (x, z, w, id) => [...M.transform([184.545 + x * co + z * si, 5, 497.6675 - x * si + z * co], [w, 9, .12], Math.PI + rotation), 1, 1, 1, 1, 29, id, 0, 0, 0, 0, 1, 1];
for (const [k, u, w, du, dw] of [['recess', -19, 4.57, -.5, -1], ['glass', -19, 4.32, -.5, -1], ['transom', -19, 4.38, -.5, -1], ['head', -19, 4.45, -.5, -1], ['mullion', -19, .055, -.5, 0], ['jamb', -16.81, .07, -1, 0]]) {
const key = 'v37-window-' + k, d = new Float32Array([...mkRow(u, -47.6, w, 133), ...mkRow(u, -46.1, w, 133), ...mkRow(u, -47.6, w, 134), ...mkRow(-21.19, -47.6, .07, 133)]); const before = d.slice(), fit = rnp.fit(key, d, null, g);
assert.ok(rnp.handles(key)); assert.equal(fit.count, 4); assert.deepEqual(d, before);
assert.ok(Math.abs(Math.hypot(fit.data[0], fit.data[2]) - (w + dw)) < .0001 && Math.abs(fit.data[12] - d[12] - du * co) < .0001 && Math.abs(fit.data[14] - d[14] + du * si) < .0001);
assert.deepEqual(fit.data.slice(28), d.slice(28)); assert.equal(rnp.fit(key, fit.data, null, g), null); } });
// --- ScienceBuildingPlaques ---
const sbpRecords = new Map(), sbpSupports = [], sbpHeadTiles = [], sbpEndJambs = []; Y.ScienceTwoSouthPorch.emit({ add(key, _g, m) { if (key === 'science2-south-plaques') sbpSupports.push(m); } });
Y.ScienceBuildingPlaques.emit({ add(key, g, m, color, props) { if (key === 'science1-west-stone-header') { sbpHeadTiles.push(m); return; }
if (key === 's15-west-stone-jamb-outer') { sbpEndJambs.push({ m, props }); return; }
assert.ok(!sbpRecords.has(key)); sbpRecords.set(key, { g, m, color, props }); } });
test('the 2025 south-entrance picture fixes which pier and which level carries each legend', () => {
for (const [side, level, title] of [[-1, 0, '北京大学天文学系'], [-1, 1, '信息科学中心'], [1, 0, '北京天体物理中心'], [1, 1, '电子学院'], [1, 2, '国家重点实验室'], [1, 3, '地球物理学系']]) {
const plate = Y.ScienceBuildingPlaques.plates.find(p => p.side === side && p.level === level); assert.ok(plate.lines.some(r => r[0] === title) && !plate.lines.some(r => r[0] === '电子学系')); }
assert.ok(sbpRecords.has('science2-plaque-badge-west-third') && sbpRecords.has('science2-plaque-badge-electronics')); assert.equal(sbpSupports.length, 9); });
test('the two stone end jambs meet the lintel and cover the outside frames of the sidelights', () => { const head = sbpHeadTiles[2], yaw = -Math.PI / 2 + Math.atan2(.854, 15.411), c = Math.cos(yaw), s = Math.sin(yaw);
for (const side of [-1, 1]) { const panels = sbpEndJambs.filter(({ m }) => side * ((m[12] - 235.604) * c - (m[14] - 310.5) * s) > 0).sort((a, b) => a.m[13] - b.m[13]); assert.equal(panels.length, 5); let previous = .54;
for (const { m, props } of panels) { assert.equal(props[1], 15); H.approx(m[13] - m[5] / 2, previous, .00008); const dx = m[12] - 235.604, dz = m[14] - 310.5; H.approx(side * (dx * c - dz * s) + Math.hypot(m[0], m[2]) / 2, 5.34, .00008);
H.approx(dx * s + dz * c + Math.hypot(m[8], m[10]) / 2, -.638, .00008); previous = m[13] + m[5] / 2; }
H.approx(previous, head[13] - head[5] / 2, .00008); } });
test('all south-entrance marks face the viewer and sit inside one of the existing brass supports', () => { for (const [key, { g, m, props }] of sbpRecords) { if (!key.startsWith('science2-')) continue; assert.equal(props[1], 26);
const support = sbpSupports.find(n => Math.abs(m[12] - n[12]) < .03 && Math.abs(m[13] - n[13]) < .001); assert.ok(support, key); const [nx, nz] = [m[8], m[10]], delta = (m[12] - support[12]) * nx + (m[14] - support[14]) * nz;
H.approx(delta, Math.hypot(support[8], support[10]) / 2, .00008); assert.ok(nz > .99); const hw = Math.hypot(support[0], support[2]) / 2;
for (let i = 0; i < g.v.length; i += 8) assert.ok(Math.abs(g.v[i]) <= hw + .0001 && Math.abs(g.v[i + 1]) <= support[5] / 2 + .0001 && g.v[i + 2] > 0 && g.v[i + 2] < .008 && g.v[i + 5] > .999, key); } });
test('the three brush characters sit on the north face of the red stone pedestal below its bust', () => {
const { g, m, props } = sbpRecords.get('science5-ma-yinchu-pedestal-name'), angle = Math.atan2(2.143, 43.898), cx = 379.875732, cz = 375.943939; H.approx((m[12] - cx) * Math.sin(angle) + (m[14] - cz) * Math.cos(angle), -.323, .00008);
assert.ok(m[10] < -.998); assert.equal(props[1], 2); const intervals = [0, 0, 0]; for (let i = 0; i < g.v.length; i += 8) { const x = g.v[i], elev = m[13] + g.v[i + 1];
assert.ok(Math.abs(x) < .32 && elev > .83 && elev < 1.1 && Math.abs(g.v[i + 2]) < .00008 && g.v[i + 5] > .999); intervals[x < -.12 ? 0 : x < .050 ? 1 : 2]++; }
assert.ok(intervals.every(n => n > 50)); });
test('Science One displays one eight-character bronze name on the inner lintel between the outer columns', () => { assert.equal(Y.ScienceBuildingPlaques.computerScience, '计算机科学技术系');
const { g, m, props } = sbpRecords.get('science1-west-department-letters'), front = sbpHeadTiles[2]; assert.equal(props[1], 15); assert.equal(sbpHeadTiles.length, 5); assert.ok(m[8] < -.99); H.approx(m[13], 3.807, .00008);
H.approx(Math.hypot(m[12] - 235.604, m[14] - 310.5), .638, .00008); H.approx((m[12] - front[12]) * m[8] + (m[14] - front[14]) * m[10], Math.hypot(front[8], front[10]) / 2, .00008); const letters = new Set(), depths = new Set();
for (let i = 0; i < g.v.length; i += 8) { const [x, y, z] = g.v.slice(i, i + 3); assert.ok(Math.abs(x) < 2.42 && Math.abs(y) < .232); letters.add(Math.round((x + 2.10) / .603)); depths.add(Math.round(z * 1000)); }
assert.equal(letters.size, 8); assert.deepEqual([...depths].sort((a, b) => a - b), [0, 27]); });
// --- ScienceBuildingSigns ---
const sbs = Y.ScienceBuildingSigns, sbsMeshes = {}; sbs.emit({ add(key, geometry, matrix, colour, parameters) { const points = []; for (let i = 0; i < geometry.v.length; i += 8) points.push(geometry.v.slice(i, i + 6));
sbsMeshes[key.replace('science-signs-', '')] = { points, matrix, colour, owner: parameters[1] }; } }); const sbsSpan = (pts, axis) => pts.reduce(([lo, hi], p) => [Math.min(lo, p[axis]), Math.max(hi, p[axis])], [Infinity, -Infinity]);
const sbsFront = (part, cond = () => true) => sbsMeshes[part].points.filter(p => p[5] > .99 && cond(p));
test('the raised west signs face the public entrance and fit its existing canopy', () => { const { matrix, owner } = sbsMeshes['west-cladding']; assert.equal(owner, 6); assert.ok(matrix[8] < -.99 && matrix[10] > .13);
for (const [b, t] of [[11, 11.53], [11.7, 13], [18, 19.29]]) { const f = sbsFront('west-cladding', p => p[1] > b && p[1] < t); assert.ok(f.length > 150 && sbsSpan(f, 2)[0] > .044); }
const school = sbsFront('west-fascia'), seal = sbsFront('west-roundel');
assert.ok(sbsSpan(seal, 0)[1] < sbsSpan(school, 0)[0] && sbsSpan(school, 0)[0] > 39.5 && sbsSpan(school, 0)[1] < 45.5 && sbsSpan(school, 1)[0] > 4.285 && sbsSpan(school, 1)[1] < 5.235 && sbsSpan(school, 2)[0] > 2.64 && sbsSpan(seal, 2)[0] > 2.64 && sbsSpan(sbsFront('west-emblem'), 2)[0] > sbsSpan(seal, 2)[1]);
});
test('east masonry carries two dark lines south and upright characters alongside rotated English north', () => { for (const key of ['south-wing', 'north-wing', 'east-roundel', 'east-emblem']) {
const { owner, matrix, points } = sbsMeshes[key]; assert.equal(owner, 7); assert.ok(matrix[8] > .99 && points.length > 150 && points.every(p => p.every(Number.isFinite))); }
const north = sbsFront('north-wing'), cn = north.filter(p => p[0] > 2.4), en = north.filter(p => p[0] < 2.4);
for (const line of [cn, en]) assert.ok(sbsSpan(line, 1)[0] < 5.7 && sbsSpan(line, 1)[1] > 14.8 && sbsSpan(line, 0)[1] - sbsSpan(line, 0)[0] < .81);
assert.ok(sbsSpan(cn, 0)[0] - sbsSpan(en, 0)[1] > .09 && sbsSpan(sbsFront('east-roundel'), 1)[0] > sbsSpan(cn, 1)[1] + .7); const south = sbsFront('south-wing'), upper = south.filter(p => p[1] > 16), lower = south.filter(p => p[1] < 16);
assert.ok(sbsSpan(lower, 0)[0] < sbsSpan(upper, 0)[0] && sbsSpan(lower, 0)[1] > sbsSpan(upper, 0)[1] && parseInt(sbsMeshes['south-wing'].colour.slice(1, 3), 16) < 100 && Object.keys(sbsMeshes).length === 8); });
test('retire exactly the four old west and eleven east atlas rows, preserving other uses of their walls', () => {
const rows = [], push = (id, mat, x, y, z) => { const r = new Float32Array(28); [r[12], r[13], r[14], r[20], r[21]] = [x, y, z, mat, id]; rows.push(r); };
push(6, 8, 330.069, 12.3, -133.6006); push(6, 8, 330.069, 11.2, -133.6006); push(6, 8, 325.4788, 18.8, -167.7939); push(6, 8, 327.6401, 4.76, -132.2656); for (const y of [17.65, 16.76]) push(7, 8, 417.1955, y, -130.9238);
for (let k = 0; k < 9; k++) push(7, 8, 414.9839, 16.8 - .63 * k, -155.8275); push(8, 8, 330.069, 12.3, -133.6006); push(6, 2, 330.069, 12.3, -133.6006); push(7, 8, 414.9839, 10, -155.8275); push(6, 8, 345, 12.3, -133.6006);
const data = Float32Array.from(rows.flatMap(r => Array.from(r))), sp = Float32Array.from({ length: rows.length * 5 }, (_, i) => i + .25), geometry = {}; const out = sbs.fit('plane', data, sp, geometry);
assert.equal(out.count, 4); assert.equal(out.geometry, geometry); assert.deepEqual(out.data, data.slice(15 * 28)); assert.deepEqual(out.spatial, sp.slice(15 * 5));
assert.equal(sbs.fit('plane', out.data, out.spatial, geometry), null); assert.equal(sbs.fit('box', data, sp, geometry), null); });
// --- ScienceTwoEastInscription ---
const s2Model = Y.ScienceTwoEastInscription, s2Cube = Geo.box(), s2Yaw = .04822, s2C = Math.cos(s2Yaw), s2S = Math.sin(s2Yaw);
const s2Row = (v, h, w, owner = 26, u = -.060, angle = Math.PI / 2) => [...M.transform([412.714 - s2C * u + s2S * v, h, 306.477 + s2S * u + s2C * v], [w, 2.02, .09], s2Yaw + angle), .2, .3, .4, 1, 28, owner, 0, .73, 0, 0, 1, 1];
const s2VOf = m => s2S * (m[12] - 412.714) + s2C * (m[14] - 306.477);
const s2Fit = (k, recs) => { const data = new Float32Array(recs.flat()), bounds = Visibility.prepare(data, s2Cube); return { data, bounds, result: s2Model.fit(k, data, bounds, s2Cube) }; };
test('only the exposed portions of the three native east window bands yield to the inscription', () => {
const north = -.69, ends = [.736, 2.856, 4.977], heights = [15.77, 12.37, 8.97], windows = ends.map((end, i) => s2Row((end + north) / 2, heights[i], end - north));
const unaffected = [s2Row(3.206, 5.57, 7.79), s2Row(1.08, 12.37, .5, 25), s2Row(1.08, 12.37, .5, 26, 17.52, -Math.PI / 2), s2Row(1.08, 12.37, 2, 26, -.06, 0)];
const { data, bounds, result } = s2Fit('v19-facade-glass', [...windows, ...unaffected]); assert.equal(result.count, 6); for (const [i, end] of [.21, 2.29].entries()) {
const m = result.data.subarray(i * 28, i * 28 + 28), v = s2VOf(m), half = Math.hypot(m[0], m[2]) / 2; assert.ok(Math.abs(v - half - north) < 1e-4 && Math.abs(v + half - end) < 1e-4); }
assert.deepEqual(result.data.subarray(56), data.subarray(84)); assert.deepEqual(result.spatial.subarray(10), bounds.subarray(15)); assert.deepEqual(result.spatial, Visibility.prepare(result.data, s2Cube));
const frame = s2Fit('v19-facade-frame', [s2Row(4.977, 8.97, .075), s2Row(3.53, 8.97, .075)]).result;
assert.equal(frame.count, 1); assert.ok(Math.abs(s2VOf(frame.data) - 2.29) < 1e-4); assert.equal(s2Fit('v19-facade-frame', unaffected).result, null); });
test('three castings are readable from the east, clear of surviving glass, and share one mesh', () => { const savedFacade = Y.ScienceTwoEastFacade; delete Y.ScienceTwoEastFacade; const added = emitArr(s2Model);
Y.ScienceTwoEastFacade = savedFacade; assert.equal(added.length, 1); const { g, m, meta } = added[0]; assert.equal(meta[1], 26); const byLevel = [[], [], []]; for (let j = 0; j < g.v.length; j += 8) {
const p = M.apply(m, [...g.v.slice(j, j + 3), 1]), x = p[0] - 412.714, z = p[2] - 306.477, u = -s2C * x + s2S * z, v = s2S * x + s2C * z;
assert.ok(u >= -.092 && u < .004 && g.v.slice(j, j + 8).every(Number.isFinite)); byLevel[p[1] > 15 ? 0 : p[1] > 12 ? 1 : 2].push([v, p[1]]); }
for (const [i, group] of byLevel.entries()) { const vs = group.map(p => p[0]), ys = group.map(p => p[1]), ext = [Math.min(...vs), Math.max(...vs), Math.min(...ys), Math.max(...ys)];
const end = [1.086, 3.206, 5.327][i], top = [18.15, 14.75, 11.35][i]; assert.ok(ext[0] > [-.97, .4, 2.5][i] && ext[1] < end && ext[2] > top - 2.3 && ext[3] < top - .6 && ext[1] - ext[0] > 1.48 && ext[3] - ext[2] > 1); }
for (let j = 0; j < g.v.length; j += 24) { const n = g.v.slice(j + 3, j + 6); assert.ok(Math.hypot(...n) > .99 && (!(Math.abs(n[2]) > .99) || n[2] > .99)); }
assert.ok(g.v.length / 24 < 900); });
// --- SecondTennisInscriptions ---
test('all sixteen sign panels sit inside occupied north fence bays, facing inwards with raised lettering', () => {
const shapes = {}; Y.SecondTennisInscriptions.emit({ add(k, g, _m, _c, meta) { assert.equal(meta[1], 50); shapes[k.split('-').pop()] = g.v; } });
const runs = Y.Fences35.plan(Y.CAMPUS).filter(r => r.pickId === 50 && r.a[1] < 267 && r.c[1] < 267), bay = Math.hypot(89.567, 1.825) / 38, w = .94 * bay, centers = [], letters = new Set(), red = shapes.red;
assert.equal(red.length, 16 * 6 * 8); for (let i = 0; i < red.length; i += 48) { const xs = Array.from({ length: 6 }, (_, n) => red[i + 8 * n]), x = (Math.min(...xs) + Math.max(...xs)) * .5, t = x / (bay * 38);
centers.push(x); assert.ok(runs.some(r => Y.Footprints.distSegment([-296.416 + 89.567 * t, 265.884 - 1.825 * t], r.a, r.c) < 1e-6) && red[i + 5] > .999); }
assert.deepEqual(centers.map(x => Math.floor(x / bay)), [10, 11, 12, 13, 15, 16, 17, 18, 21, 22, 23, 24, 26, 27, 28, 29]); for (let i = 0; i < shapes.letters.length; i += 8) {
const [x, y, z, , , nz] = shapes.letters.slice(i, i + 6); assert.ok(z > .061 && nz > .999 && y > 2.03 && y < 3.91); const index = centers.findIndex(c => Math.abs(x - c) < w * .395); assert.ok(index >= 0); letters.add(index); }
assert.equal(letters.size, 16); });
// --- ServiceBuildingSigns ---
test('five bilingual or Chinese sign lines face the registered street and retain their building owners', () => {
const rows = emitArr(Y.ServiceBuildingSigns), words = rows.filter(r => r.key.endsWith('-letters')); assert.equal(words.length, 5); for (const r of words) {
const [nx, nz] = r.p[1] === 17 ? [.404, .915] : r.p[1] === 876 ? [-.023, -.999] : [-.997, .075];
assert.ok(r.m[8] * nx + r.m[10] * nz > .999 && r.m[0] * nz - r.m[2] * nx > .999 && r.g.v.length > 1000 && Array.from(r.g.v).every(Number.isFinite));
let front = 0; for (let j = 0; j < r.g.v.length; j += 24) if (r.g.v[j + 5] > .99) front++; assert.ok(front > 30); }
const backing = rows.find(r => r.key === 'service-hotel-red-cladding'), cn = rows.find(r => r.key === 'service-hotel-letters'), depth = Math.hypot(backing.m[8], backing.m[10]);
assert.ok(((cn.m[12] - backing.m[12]) * backing.m[8] + (cn.m[14] - backing.m[14]) * backing.m[10]) / depth > depth / 2 + .0005); });
test('registered supplementary hotel door cuts the original west bay and preserves the northern door', () => {
const all = H.captureModel(state, 1338).out.filter(r => r.k === 'resource-hotel338-box'), raw = new Float32Array(all.flatMap(r => [...r.m, 1, 1, 1, 1, ...r.p, 0, 0, 0, 0])), geo = Geo.box(), services = Y.ServiceBuildingSigns;
assert.equal(services.handles('resource-hotel338-box'), true); assert.equal(services.handles('resource-hotel338-flat-roof'), false); const result = services.fit('resource-hotel338-box', raw, null, geo); assert.ok(result);
const hit = (data, station, y) => { const origin = Y.ResourceHotel338.world(-.17, station), p = [origin[0], y, origin[1]]; for (let i = 0; i < data.length; i += 28) {
const r = data.subarray(i, i + 28), v = [p[0] - r[12], p[1] - r[13], p[2] - r[14]];
if ([0, 1, 2].every(j => { const ax = [r[4 * j], r[4 * j + 1], r[4 * j + 2]]; return Math.abs(ax.reduce((s, a, k) => s + a * v[k], 0)) < ax.reduce((s, a) => s + a * a, 0) * .5 - 1e-7; })) return true; }
return false; }; assert.ok(hit(raw, 83.72, .32), 'old panel occupied the new doorway');
for (const x of [82.03, 82.71, 83.72, 85.35]) for (const y of [.16, .3, .8, 1.42, 2.75, 3.12]) assert.equal(hit(result.data, x, y), false, 'opening clear at ' + x + ',' + y);
for (const x of [30, 67.70, 69.15, 71.3, 93.3, 96]) for (const y of [.3, 1.4, 3.34]) assert.equal(hit(result.data, x, y), hit(raw, x, y), 'other openings and wall remain at ' + x + ',' + y); });
test('hospital curtain wall replaces exactly three arc spans, with glazed doors, canopy and no residual wall', () => {
const svc = Y.ServiceBuildingSigns, base = H.captureModel(state, 17).out, row = r => new Float32Array([...r.m, 1, 1, 1, 1, ...r.p, 0, 0, 0, 0]); assert.ok(!svc.handles('hospital17-canopy') && !svc.handles('hospital17-vestibule-floor'));
for (const type of ['walls', 'plinth']) { const src = base.find(r => r.k === 'v30-' + type + '-17-hospital'), fit = svc.fit(src.k, row(src), null, { v: src.v }); assert.ok(fit); assert.equal(src.v.length - fit.geometry.v.length, 6 * 24);
const remain = new Set(); for (let i = 0; i < fit.geometry.v.length; i += 24) remain.add(Array.from(fit.geometry.v.slice(i, i + 24)).join(',')); for (let i = 0; i < src.v.length; i += 24) {
const tri = src.v.slice(i, i + 24), midX = (tri[0] + tri[8] + tri[16]) / 3, midZ = (tri[2] + tri[10] + tri[18]) / 3; assert.equal(remain.has(tri.join(',')), !(midX > 383.369 && midX < 391.44 && midZ > -362.218 && midZ < -357.930)); } }
const skin = new Map(); svc.emit({ add: (key, g, m, _c, p) => { if (p[1] === 17) { if (!skin.has(key)) skin.set(key, []); skin.get(key).push({ m, g }); } } });
assert.equal(skin.get('service-clinic-door-glass').length, 4); assert.equal(skin.get('service-clinic-upper-glass').length, 3); assert.ok(skin.get('service-clinic-curved-canopy')[0].g.v.some((v, i) => i % 8 === 2 && v > 1.70));
for (const part of skin.get('service-clinic-door-glass')) assert.ok(Math.abs(part.m[13] - part.m[5] / 2 - .032) < .0001); });
test('hotel window and wall bays frame the lettering without glazing behind the red panel', () => {
const objects = emitArr(Y.ServiceBuildingSigns).filter(r => r.p[1] === 1338), board = objects.find(r => r.key === 'service-hotel-red-cladding').m;
const w = Math.hypot(board[0], board[2]), ux = board[0] / w, uz = board[2] / w, lo = board[13] - board[5] / 2, hi = board[13] + board[5] / 2; let left = 0, right = 0, above = 0;
for (const { m } of objects.filter(r => r.key === 'service-hotel-bay-glazing')) { const mid = (m[12] - board[12]) * ux + (m[14] - board[14]) * uz, half = Math.hypot(m[0], m[2]) / 2;
if (mid + half < -w / 2) left++; else if (mid - half > w / 2) right++; else { assert.ok(m[13] - m[5] / 2 >= hi - .002 || m[13] + m[5] / 2 <= lo + .002, 'every window clears its solid sign field'); above++; } }
assert.ok(left >= 5 && right >= 5 && above === 4); });
// --- SportsVenueSigns ---
const svs = Y.SportsVenueSigns;
test('the two superseded north-door titles are removed from flat and raised scene rows', () => {
const g = Geo.plane(), title = (x, y, z, id, mat, tile) => [...M.transform([x, y, z], [1, 1, 1], -3.096), 1, 1, 1, 1, mat, id, 0, 0, tile, .8125, .125, .03125]; const mkRow = (y, tile, id = 40) => title(437.5582, y, 466.2993, id, 8, tile);
for (const dy of [0, 5.09]) {
const data = new Float32Array([mkRow(17.818 + dy, .25), mkRow(16.368 + dy, .375), mkRow(17.818 + dy, .375, 52), mkRow(17.818 + dy, .5), title(430, 18 + dy, 466.3, 40, 8, .375), title(437.5582, 18 + dy, 466.2993, 40, 0, .25)].flat());
const spatial = Visibility.prepare(data, g); assert.equal(svs.handles('box'), false); assert.equal(svs.handles('v30-plane'), true); assert.equal(svs.fit('box', data, spatial, g), null); const fit = svs.fit('v30-plane', data, spatial, g);
assert.equal(fit.geometry, g); assert.equal(fit.count, 4); assert.deepEqual(fit.data, data.slice(56)); assert.deepEqual(fit.spatial, spatial.slice(10));
assert.equal(svs.fit('v30-plane', fit.data, fit.spatial, g), null); assert.equal(data[21], 40); assert.equal(data.length, 6 * 28); } });
test('the bilingual north title and nine east terrace glyphs face outwards on their own owners', () => { const items = emitMap(svs); assert.equal(items.size, 5);
for (const [key, { g, meta }] of items) { assert.equal(meta[1], key.includes('-138-') ? 138 : 40); assert.ok(g.v.length % 24 === 0 && g.v.length && g.v.every(Number.isFinite)); }
for (const id of [40, 138]) { const { g, m, meta } = items.get(`sports-sign-${id}-face`), edge = items.get(`sports-sign-${id}-edge`).g, points = [];
for (let i = 0; i < g.v.length; i += 8) { assert.ok(g.v[i + 5] > .9999); points.push(g.v.slice(i, i + 3)); }
assert.ok(edge.v.some((v, i) => i % 8 === 2 && v === 0) && meta[0] === 37); if (id === 40) { const dx = m[12] - 437.5582, dz = m[14] - 466.2993;
assert.ok(m[10] < -.998 && Math.abs(m[8]) < .05 && Math.abs(dx * (-.998976) + dz * .04524 + 3.116) < .005 && Math.abs(dx * (-.04524) + dz * (-.998976) - .12) < .001);
assert.ok(points.some(([, y, z]) => y > 18.8 && z === .09) && points.some(([, y, z]) => y < 16.5 && z === .045) && items.get('sports-sign-40-supports').g.v.some((v, i) => i % 8 === 2 && v < 0)); } else {
assert.ok(m[8] > .998 && m[2] < -.998 && points.every(([, y, z]) => y > 3.90 && y < 4.68 && z === .035)); assert.ok(Math.abs(Y.WusiRunningHall.local(m[12], m[14])[0] - Y.WusiRunningHall.podiumFace - .015) < .001);
const groups = new Set(points.map(([x]) => Math.round(x / 2.97))); assert.deepEqual([...groups].sort((a, b) => a - b), [-4, -3, -2, -1, 0, 1, 2, 3, 4]); assert.ok(points.every(([x]) => Math.abs(x / 2.97 - Math.round(x / 2.97)) < .16)); } }
});
// --- StanfordNorthRoomPlates ---
const snPieces = emitArr(Y.StanfordNorthRoomPlates); for (const { id, x, z, tx, tz, front, center, opening } of [{ id: 369, x: -67.063, z: -501.7596, tx: .990593, tz: -.136843, front: 2.50325, center: -.765225, opening: 1.06 },
{ id: 371, x: -39.5674, z: -505.6895, tx: .989004, tz: -.147889, front: 2.45373, center: .802725, opening: 1.11 }]) {
test(`room plate ${id} is on solid masonry between its door and adjacent window`, () => { const own = snPieces.filter(p => p.props[1] === id), plates = own.filter(p => p.k.endsWith('room-plate'));
assert.equal(plates.length, 2); assert.deepEqual(plates.map(p => p.c), ['#9f7c54', '#deddd7']); for (const { pose: m } of plates) {
const u = tx * (m[12] - x) + tz * (m[14] - z), d = -tz * (m[12] - x) + tx * (m[14] - z), th = Math.hypot(m[8], m[10]);
H.approx(u, center, .001); assert.ok(Math.abs(u) > (opening + .15) / 2 && d - th / 2 >= front - .0001 && d + th / 2 < front + .020); assert.ok(Math.abs(m[8] / th + tz) < .0001 && Math.abs(m[10] / th - tx) < .0001); }
assert.equal(plates[1].props[0], 29); const casing = plates[0].pose, insert = plates[1].pose, slab = own.find(p => p.k.endsWith('door')).pose;
H.approx(casing[13] - .622, 1.43, .001); H.approx(casing[5], .27, .001); assert.ok(insert[13] + insert[5] / 2 < casing[13] + casing[5] / 2 - .07);
H.approx(tx * (slab[12] - x) + tz * (slab[14] - z), 2 * center, .001); H.approx(slab[13] - slab[5] / 2, .622, .001); H.approx(slab[13] + slab[5] / 2, 1.445, .001); }); }
// --- StoneInscriptionFaces ---
const sif = Y.StoneInscriptionFaces;
test('rotate the Half-Moon stone and its attachments about the existing centre, including visibility', () => { const c = [-476.493541, -407.096813], g = new Geo.Geometry().tri([-.5, -.5, -.5], [.5, .5, -.5], [.5, -.5, .5]);
for (const key of ['box', 'cyl8_1', 'halfmoon1118-shallow-cloud-relief']) { assert.ok(sif.handles(key)); const rows = new Float32Array(56);
rows.set(M.transform([c[0] + .45, 1.34, c[1] + .15], [.035, 1.84, .027], 0)); rows[20] = 10; rows[21] = 1118; rows.set(rows.slice(0, 28), 28); rows[49] = 1122; const old = Visibility.prepare(rows, g), out = sif.fit(key, rows, old, g);
assert.equal(out.count, 2); assert.ok(out.data[8] > .026 && Math.abs(out.data[10]) < .001 && Math.abs(out.data[12] - (c[0] + .1401)) < .001 && Math.abs(out.data[14] - (c[1] - .4532)) < .001);
assert.deepEqual(out.spatial, Visibility.prepare(out.data, g)); assert.deepEqual(out.data.slice(28), rows.slice(28)); assert.equal(sif.fit(key, rows.slice(28), old.slice(5), g), null); }
assert.equal(sif.handles('poem-stele-steps'), false); });
test('weathered Plum and Rock marks fit the original stone face and retain the figure and two text fields', () => { const rows = emitArr(sif); assert.equal(rows.length, 1); const { key, g, m, c, meta } = rows[0];
assert.equal(key, 'mei1122-weathered-inscription'); assert.deepEqual(Array.from(meta), [10, 1122, 0, 0]); assert.equal(c, '#aeb1a3');
assert.ok(Math.abs(m[12] + 189.391515) < .001 && Math.abs(m[14] - 4.441379) < .001 && Math.abs(m[13] - .1) < 1e-6 && m[10] > .999); const field = [0, 0, 0]; for (let i = 0; i < g.v.length; i += 8) {
const [x, y, z, , ny, nz] = g.v.slice(i, i + 6); assert.ok(Math.abs(x) < .715 && y > .57 && y < 2.53 && z > .18 && z < .183 && nz > .999 && Math.abs(ny) < .001);
if (y > 2.15) field[0]++; else if (x > .4 && y > 1.28 && y < 1.65) field[1]++; else if (x < 0 && y < 1.47) field[2]++; }
assert.ok(field.every(n => n > 120) && g.v.length / 24 < 20000); });
test('the Clock Pavilion tablet, pedestal, relief and guarded seating stone share the surveyed east–west face normal', () => { const terrain = Y.CampusTerrain; terrain.configure(H.readJSON('data/campus-relief.json'));
const site = Y.QianlongStele, parts = emitMap(site); for (const key of ['slab', 'plinth', 'relief']) { const m = parts.get('poem-stele-' + key).m;
assert.ok(m[8] < -.999 && Math.abs(m[10]) < .006 && Math.abs(m[12] + 208.8) < .0001 && Math.abs(m[14] + 138.5) < .0001); }
const paving = site.fit('poem-stele-paving', terrain.height).v; for (const u of [-1.38, 1.38]) for (const v of [-.49, .49]) { const [x, z] = site.world(u, v); let supported = false;
for (let i = 0; i < paving.length; i += 8) if (Math.hypot(paving[i] - x, paving[i + 2] - z) < .0001 && Math.abs(paving[i + 1] - site.stoneDatum(terrain.height)) < .0001) supported = true; assert.ok(supported); }
const [cx, cz] = site.feature.properties.centre; for (const aspect of [1.48, 390 / 844]) { const { p } = site.approach(aspect), d = Math.hypot(p[0] - cx, p[1] - cz); assert.ok(d > 4 && (cx - p[0]) / d > .55); } });
// --- TeachingFacadeNames ---
const faceInfo = (row, frontZ) => { const vertices = new Set(), edges = new Set(), pieces = [], v = row.g.v; for (let j = 0; j < v.length; j += 24) {
if (Math.abs(v[j + 2] - frontZ) > 1e-5 || Math.abs(v[j + 10] - frontZ) > 1e-5 || Math.abs(v[j + 18] - frontZ) > 1e-5) continue; const p = [j, j + 8, j + 16].map(k => [Math.round(1000 * v[k]), Math.round(1000 * v[k + 1])]);
assert.ok((p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) > (p[1][1] - p[0][1]) * (p[2][0] - p[0][0]));
const keys = p.map(t => t.join(',')); for (let k = 0; k < 3; k++) { vertices.add(keys[k]); edges.add([keys[k], keys[(k + 1) % 3]].sort().join('/')); }
pieces.push(p); }
return { vertices, edges, pieces, euler: vertices.size - edges.size + pieces.length }; };
test('the silver bilingual north wall name has two raised lines, open counters and one material batch', () => { const g = emitArr(Y.TeachingTwoWest).filter(r => r.k === 'teaching92-north-raised-name');
assert.equal(g.length, 1); assert.deepEqual(Array.from(g[0].meta), [24, 92, 0, 0]);
const info = faceInfo(g[0], .046), all = info.pieces.flat(), m = g[0].m, center = [0, 1, 2].map(i => 4.49 * m[i] + 10.804 * m[i + 4] + .046 * m[i + 8] + m[i + 12]);
assert.equal(info.euler, 9); assert.ok(Math.abs(center[0] - 339.926) < .02 && Math.abs(center[2] - 377.373) < .02 && Math.abs(m[8] + .05208) < .001 && m[10] < -.998);
assert.ok(info.pieces.length > 400 && info.pieces.length < 900 && info.pieces.every(t => t.every(p => p[1] < 10660) || t.every(p => p[1] > 10730)));
assert.deepEqual([Math.min(...all.map(p => p[0])), Math.max(...all.map(p => p[0])), Math.min(...all.map(p => p[1])), Math.max(...all.map(p => p[1]))], [1790, 7190, 10110, 11497]);
assert.ok(g[0].g.v.some((v, i) => i % 8 === 2 && Math.abs(v - .009) < 1e-6)); });
test('the gold finance name faces north on the measured low wall and shares its footprint with the walking model', () => { const rows = emitArr(Y.TeachingFourCourt), g = rows.filter(r => r.k === 'teaching90-north-finance-name');
assert.equal(g.length, 1); assert.deepEqual(Array.from(g[0].meta), [43, 90, 0, 0]); const info = faceInfo(g[0], .036), ring = Y.TeachingFourCourt.northAnnexFootprint;
assert.ok(info.pieces.length > 300 && info.pieces.length < 650 && info.euler === 15 && ring.length === 4 && ring.every(p => p.length === 2)); for (let i = 0; i < 2; i++) assert.ok(Math.abs(g[0].m[12 + i * 2] - ring[0][i]) < .0001);
assert.ok(g[0].m[10] < -.99 && Math.hypot(ring[0][0] - ring[1][0], ring[0][1] - ring[1][1]) > 14.1 && Math.hypot(ring[0][0] - ring[1][0], ring[0][1] - ring[1][1]) < 14.4 && Math.abs(Math.hypot(ring[0][0] - ring[3][0], ring[0][1] - ring[3][1]) - 3.73) < .0001);
assert.ok(rows.find(r => r.k === 'teaching90-north-annex-box' && r.m[13] > 2 && r.m[13] < 2.4 && Math.hypot(r.m[0], r.m[2]) > 14)); const m = g[0].m, center = [0, 1, 2].map(i => 2.67 * m[i] + 3.38 * m[i + 4] + .036 * m[i + 8] + m[i + 12]);
assert.ok(Math.abs(center[0] - 352.27) < .02 && Math.abs(center[2] - 420.23) < .03); });
// --- TongyuanInscriptions ---
const tyPart = Y.TongyuanInscriptions;
test('only the two superseded Tongyuan atlas faces leave the vestibule stream', () => { const key = '059-silver-glass-vestibule-plane', data = new Float32Array(28 * 4), spatial = new Float32Array(5 * 4);
for (const [i, x, z, id] of [[0, -279.9, 257.073, 191], [1, -280.95, 255.108, 191], [2, -280.95, 255.108, 44], [3, -280.95, 255.408, 191]]) {
data[i * 28 + 12] = x; data[i * 28 + 14] = z; data[i * 28 + 20] = 8; data[i * 28 + 21] = id; spatial[i * 5] = i + 1; }
assert.equal(tyPart.handles('plane'), false); const geom = {}, fit = tyPart.fit(key, data, spatial, geom); assert.equal(fit.geometry, geom); assert.deepEqual(fit.data, data.slice(56)); assert.deepEqual(fit.spatial, spatial.slice(10)); });
test('the thin brushwork faces the approach, and the gilded wall name sits behind it', () => { const [front, gold] = emitArr(tyPart); assert.equal(front.meta[1], 191); assert.equal(gold.meta[1], 191);
assert.ok(front.m[14] - gold.m[14] > 1.9 && gold.m[13] > front.m[13]); const intervals = new Set();
for (let i = 0; i < front.v.length; i += 8) { assert.ok(front.v[i + 5] > .99 && Math.abs(front.v[i + 1]) < .46); intervals.add(Math.floor((front.v[i] / 5.5 + .5) * 4)); }
assert.equal(intervals.size, 4); const depths = gold.v.filter((_, i) => i % 8 === 2); assert.ok(Math.max(...depths) > .04 && Math.min(...depths) === 0); });
test('raising the plaster band preserves window heads, lower masonry and other buildings', () => { const geom = Geo.box(), rows = new Float32Array(28 * 4);
for (const [i, height, cy, owner] of [[0, 1.24, 4.10, 191], [1, 4.18, 2.63, 191], [2, .83, .955, 191], [3, 1.24, 4.10, 2]]) {
rows.set(M.transform([0, cy, 0], [2, height, .26]), i * 28); rows.set(M.color('#deded0'), i * 28 + 16); rows[i * 28 + 21] = owner; }
const fit = tyPart.fit('059-south-front-provisional-box', rows, new Float32Array(20), geom);
for (const i of [0, 28]) assert.ok(Math.abs((fit.data[i + 13] - fit.data[i + 5] / 2) - (rows[i + 13] - rows[i + 5] / 2)) < 1e-5 && Math.abs(fit.data[i + 5] - rows[i + 5] - 1.16) < 1e-5);
assert.deepEqual(fit.data.slice(56), rows.slice(56)); assert.equal(fit.spatial.length, 20); });
// --- UnionEastPlaques ---
const ueGroups = new Map();
Y.UnionEastPlaques.emit({ add(key, mesh, m, _c, meta) { assert.equal(meta[1], 1339); const name = key.replace('union-east-plaque-', ''); if (!ueGroups.has(name)) ueGroups.set(name, []); ueGroups.get(name).push({ mesh, m }); } });
const ueBoards = ueGroups.get('board');
test('two southern boards and one northern board are mounted on the plaster outside the door', () => { assert.equal(ueBoards.length, 3); const [upper, lower, north] = ueBoards.map(b => b.m);
H.approx(upper[14], lower[14], .001); assert.ok(upper[13] - lower[13] > .50 && north[13] > lower[13] + .45); for (const m of [upper, lower]) assert.ok(m[14] + m[2] * .5 > 481.40 + .81); assert.ok(north[14] - north[2] * .5 < 481.40 - .81);
for (const { m } of ueBoards) { H.approx(m[12] - m[8] / 2, -139.57 + .155, .001); assert.ok(m[2] < -.70 && m[5] > .40 && m[8] > .03); } });
test('each circular roundel and gilded title faces east on its own board', () => { const seals = ueGroups.get('roundel'), [{ mesh, m }] = ueGroups.get('gilded-titles'), titlesPerBoard = [0, 0, 0];
assert.equal(seals.length, 3); assert.ok(seals.every(s => s.mesh === seals[0].mesh)); for (let i = 0; i < mesh.v.length; i += 24) { assert.ok(mesh.v[i + 5] > .999); const world = M.apply(m, [...mesh.v.slice(i, i + 3), 1]);
const index = ueBoards.findIndex(({ m: b }) => Math.abs(world[2] - b[14]) < -b[2] / 2 && Math.abs(world[1] - b[13]) < b[5] / 2); assert.ok(index >= 0); const b = ueBoards[index].m, seal = seals[index].m;
H.approx(seal[14], b[14], .001); H.approx(seal[5], -seal[2], .001); assert.ok(world[1] < seal[13] - seal[5] / 2 && world[0] > b[12] + b[8] / 2); titlesPerBoard[index]++; }
assert.ok(titlesPerBoard.every(n => n > 100)); });
// --- WanzhongPlaque ---
const wzApi = Y.WanzhongPlaque;
test('only the historic atlas letters leave the upper west bay', () => { const g = Geo.plane(), rows = new Float32Array(3 * 28);
for (const [n, id, x] of [[0, 345, 29.72739], [1, 345, 29.82739], [2, 346, 29.72739]]) { rows.set(M.transform([x, 7.85, -559.87378]), n * 28); rows[n * 28 + 20] = 8; rows[n * 28 + 21] = id; }
const bounds = Visibility.prepare(rows, g), result = wzApi.fit('plane', rows, bounds, g); assert.equal(result.geometry, g); assert.deepEqual(result.data, rows.slice(28)); assert.deepEqual(result.spatial, bounds.slice(5));
assert.equal(wzApi.fit('plane', result.data, result.spatial, g), null); });
test('the photographed frame clips and three gilt brush forms sit in front of the timber back', () => { const pieces = {}; wzApi.emit({ add: (name, g, m, _c, p) => { assert.equal(p[1], 345); pieces[name.split('-').at(-1)] = { g, m }; } });
const { g, m } = pieces.calligraphy; assert.ok(m[8] < -.98 && m[10] > .1);
const data = new Float32Array(28), geo = Geo.box(); data.set(M.transform([29.79194, 7.85, -559.88141], [2.4, .62, .1], Math.atan2(m[8], m[10]))); data[20] = 6; data[21] = 345;
const result = wzApi.fit('langrun345-plaque', data, Visibility.prepare(data, geo), geo); assert.ok(Math.abs(Math.hypot(result.data[0], result.data[2]) - 2.22) < .001 && Math.abs(result.data[5] - .60) < .001);
const offset = (m[12] - data[12]) * m[8] + (m[14] - data[14]) * m[10] - .05;
for (const item of Object.values(pieces)) for (let i = 0; i < item.g.v.length; i += 8) assert.ok(item.g.v[i + 5] > .99 && item.g.v[i + 2] + offset > 0 && item.g.v[i + 2] + offset < .01);
const xs = g.v.filter((_, i) => i % 8 === 0).map(x => x / 2.22 + .5); for (const [lo, hi] of [[.15, .32], [.38, .58], [.64, .83]]) assert.ok(xs.some(x => x > lo && x < hi));
for (const gap of [.35, .61]) assert.ok(xs.every(x => Math.abs(x - gap) > .015)); });
// --- YannanDoorPlaques ---
const ydp = Y.YannanDoorPlaques, ydpGroups = new Map(); ydp.emit({ add(key, mesh, matrix, _c, meta) { const vertices = []; for (let i = 0; i < mesh.v.length; i += 8) vertices.push(mesh.v.slice(i, i + 6));
ydpGroups.set(key.replace('yannan-door-plaques-', ''), { vertices, meta, matrix }); } });
test('No. 51 uses the two rear-pier faces for the offices and the outer pier for the address', () => { const writing = ydpGroups.get('258-ink').vertices, address = ydpGroups.get('258-white').vertices, centres = [-1.593, -1.389, 1.388];
for (const x of centres) { const line = writing.filter(p => Math.abs(p[0] - x) < .095); assert.ok(line.length > 120 && Math.min(...line.map(p => p[1])) > .65 && Math.max(...line.map(p => p[1])) < 2.75); }
for (const p of writing) assert.ok(centres.some(x => Math.abs(p[0] - x) < .095) && Math.abs(p[2] - .3465) < .00001 && p[5] > .999);
assert.ok(address.every(p => p[0] > 1.28 && p[0] < 1.70 && Math.abs(p[2] - 2.0255) < .00001 && p[5] > .999)); assert.ok(ydpGroups.get('258-wood').vertices.some(p => Math.abs(p[2] - .33) < .00001)); });
test('No. 57 calligraphy is carried by the lintel and the new address stays on the right gate pier', () => { const front = ydpGroups.get('5-green'), oak = ydpGroups.get('5-oak').vertices;
assert.ok(front.vertices.length > 600 && front.vertices.every(p => Math.abs(p[0]) < .825 && p[1] > 2.907 && p[1] < 3.305 && Math.abs(p[2] - .0305) < .00001 && p[5] > .999));
assert.ok(oak.some(p => p[2] === 0) && Math.abs(front.matrix[14] - 470.818) < .00005); assert.ok(ydpGroups.get('5-white').vertices.every(p => p[0] > .912 && p[0] < 1.216 && p[1] > 1.94 && p[1] < 2.16)); });
test('only the photographed faces are replaced, including after terrain grading', () => {
const poses = [[5, -60.2164, 470.999], [5, -59.152, 470.870], [5, -41.819, 470.689], [258, -114.660, 342.872], [259, -80.441, 341.727], [804, -144.863, 446.074]];
const data = new Float32Array(poses.length * 28), spatial = new Float32Array(poses.length * 5);
poses.forEach(([owner, x, z], i) => { const r = data.subarray(i * 28, i * 28 + 28); r[12] = x; r[13] = 8.55; r[14] = z; r[20] = 8; r[21] = owner; spatial.fill(i, i * 5, i * 5 + 5); });
const geometry = {}, result = ydp.fit('v30-plane', data, spatial, geometry); assert.equal(result.geometry, geometry); assert.equal(result.count, 3); assert.deepEqual([result.spatial[0], result.spatial[5], result.spatial[10]], [2, 4, 5]);
assert.equal(ydp.fit('v30-plane', result.data, result.spatial, geometry), null);
const box = new Float32Array(28); box[0] = 2.1491; box[5] = .39; box[10] = .0906; box[12] = -60.2164; box[13] = 8.54; box[14] = 470.9346; box[20] = 20; box[21] = 5;
assert.equal(ydp.fit('v30-box', box, new Float32Array(5), geometry).count, 0); box[5] = .65; assert.equal(ydp.fit('v30-box', box, new Float32Array(5), geometry), null); });
test('No. 60 is a rectangular address plate on the right pier of the central south arch', () => { const panel = ydpGroups.get('260-charcoal'), digits = ydpGroups.get('260-white'), frame = panel.matrix;
const pier = { x: -78.5762863, y: 1.624710, z: 394.7857056, w: .3829625, h: 2.609277, d: .4033158 }; assert.equal(panel.meta[1], 260); assert.deepEqual(Array.from(digits.matrix), Array.from(frame));
assert.ok(Math.abs(frame[12] - pier.x) < .001 && frame[13] > pier.y - pier.h / 2 && frame[13] < pier.y && frame[14] > pier.z + pier.d / 2 && frame[14] < pier.z + pier.d / 2 + .003);
const xs = panel.vertices.map(v => v[0]), ys = panel.vertices.map(v => v[1]);
assert.ok(Math.abs(Math.max(...xs) - Math.min(...xs) - .205) < .0001 && Math.abs(Math.max(...ys) - Math.min(...ys) - .160) < .0001 && Math.max(...xs) < pier.w / 2);
assert.ok(digits.vertices.length > 100 && digits.vertices.every(v => v[2] > .011 && v[5] > .999)); const rows = new Float32Array(3 * 28), bounds = new Float32Array(15);
for (let i = 0; i < 3; i++) { rows.set([-80.9664, 9.5836, 395.012085], i * 28 + 12); rows[i * 28 + 20] = 8; rows[i * 28 + 21] = i === 2 ? 261 : 260; }
rows[28 + 12] += .1; const result = ydp.fit('v30-plane', rows, bounds, {}); assert.equal(result.count, 2); assert.deepEqual(Array.from(result.data), Array.from(rows.subarray(28))); });
