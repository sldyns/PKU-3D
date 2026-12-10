'use strict';
const { test, assert, fs, path, vm, crypto, zlib, ...H } = require('./helpers/vm-harness.cjs'); const walkWest = require('../tools/walk-guides-west.cjs'); const walkNorth = require('../tools/walk-guides-north.cjs');
const walkSouth = require('../tools/walk-guides-south.cjs');
// === alumni-bank-contact ===
{ const make = walkWest.alumniBankContact, owner = 1131, prefix = 'alumnibridge1131-'; const site = make({ CAMPUS: { features: [{ properties: { pickId: 251 }, geometry: { coordinates: [[-11.25, 0], [11.25, 0]] } }] } });
const original = x => 1.23 - 1.21 * Math.max(0, Math.min(1, (Math.abs(x) - 6.7) / 4.55));
const row = (id = owner, x = 0, part = .54) => { const r = new Float32Array(28); r[0] = r[5] = r[10] = r[15] = 1; r[12] = x; r[20] = 10; r[21] = id; r[23] = part; return r; };
const triangle = points => ({ v: Float32Array.from(points.flatMap((p, j) => [...p, 0, 1, 0, j / 2, 1 - j / 2])) });
const deck = x => site.fitGeometry(prefix + 'deck', () => triangle([[x, original(x), -1], [x, original(x), 1], [x + .001, original(x + .001), 0]]), row()).v[1];
test('the photographed crown runs through the central bays and meets both original road joints', () => { assert(Math.abs(deck(0) - original(0)) < 1e-6); const rise = deck(0) - deck(4.41); assert(rise > .09 && rise < .20);
for (const direction of [-1, 1]) { let last = deck(0); for (let i = 1; i <= 225; i++) { const x = direction * i / 20, y = deck(x); assert(y <= last && last - y < .014 && Math.abs(y - deck(-x)) < 1e-6);
if (Math.abs(x) > 10.69) assert(Math.abs(y - original(x)) < 1e-6); last = y; }
const x = direction * 6.7; assert(Math.abs(deck(x - .02) - 2 * deck(x) + deck(x + .02)) < .00002); } });
test('the side vault and its ring descend together while unrelated instances and central stone stay fixed', () => { const x = 6.7 * 7.5 / 10.54, key = prefix + 'arch-6.70001220703125';
const src = triangle([[x, .69, 0], [x + .2, .682, 0], [x, original(x) - .22, 1]]); const fitted = site.fitGeometry(key, () => src, row()), shift = fitted.v[1] - src.v[1];
assert(shift < -.1 && Math.abs(shift - (fitted.v[9] - src.v[9])) < 1e-6 && Math.abs(fitted.v[17] - (deck(x) - .22)) < 1e-6);
const rows = Float32Array.from([...row(8, x), ...row(owner, x), ...row(owner, 0), ...row(owner, x, .9)]), old = rows.slice(); assert(site.fitRows('cyl8_1', rows));
for (let i = 0; i < rows.length; i++) { if (i === 28 + 13) assert(Math.abs(rows[i] - shift) < 1e-6); else assert.equal(rows[i], old[i]); }
const head = row(owner, x); assert(site.fitRows(prefix + 'scroll-head', head)); assert.deepEqual([...head.slice(4, 7)], [0, 1, 0]); assert(Math.abs(head[13] - (deck(x) - original(x))) < 1e-6);
assert.equal(site.fitGeometry(key, () => src, row(18)), null); assert.equal(site.fitGeometry('other-bridge-deck', () => src, row()), null); }); }
// === alumni-bridge-site ===
{ const c = H.createContext(); H.loadScripts(c, ['data', 'math', 'geometry', 'visibility', 'm2c1-runtime-site']); const Y = c.YY, site = Y.AlumniBridgeSite, M = Y.M;
const row = (owner, part) => { const r = new Float32Array(28); r.set(M.identity()); r[20] = 10; r[21] = owner; r[23] = part; return r; };
const points = g => { const a = []; for (let i = 0; i < g.v.length; i += 8) a.push(g.v.slice(i, i + 3)); return a; }; const near = (a, b) => assert(Math.abs(a - b) < 1e-5, a + ' != ' + b);
test('the stone body retains the road endpoints, ramp elevation and three arch openings', () => { const make = (x, y, z) => { const g = new Y.Geo.Geometry(); g.tri([x, y, z], [x - .1, y, z], [x, y, z - .1]); return g; };
const r = row(1131, .2), p = points(site.fitBody('alumnibridge1131-slope-1', r, make(11.25, .02, 4.275)).geometry)[0]; near(p[0], 11.25); near(p[1], .02); near(p[2], 2.72);
const q = points(site.fitBody('alumnibridge1131-deck', r, make(0, 1.23, 4.275)).geometry)[0]; near(q[2], 2.24); near(q[1], 1.23); const old = make(9, .52, -4.1);
for (const centre of [-6.7, 0, 6.7]) { const shape = site.fitBody('alumnibridge1131-arch-' + centre, r, old).geometry; assert.equal(shape.v.length, old.v.length); const a = points(shape)[0]; near(a[0], 9 * 7.5 / 10.54); near(a[1], .52); }
assert.equal(site.fitBody('alumnibridge1131-deck', row(251, .2), old), null); });
test('shared primitive changes preserve other place rows, bounds and the segmented arch rings', () => {
const old = Float32Array.from([...row(55, .9), ...row(1131, .9), ...row(1131, .54), ...row(1111, .85)]), g = Y.Geo.box(), bounds = Y.Visibility.prepare(old, g); const f = site.fitShared('cyl8_1', old, bounds, g);
assert.equal(f.count, 3); assert.deepEqual(f.data.slice(0, 28), old.slice(0, 28)); assert.deepEqual(f.data.slice(56), old.slice(84)); assert.deepEqual(f.spatial.slice(10), bounds.slice(15)); assert.notDeepEqual(f.data.slice(28, 44), old.slice(56, 72));
for (const key of ['box', 'sphereSmooth']) { const v = site.fitShared(key, old, bounds, g); assert.equal(v.count, 2); assert.deepEqual(v.data, Float32Array.from([...old.slice(0, 28), ...old.slice(84)])); }
assert.equal(site.fitShared('box', old.slice(0, 28), bounds.slice(0, 5), g), null); });
test('two continuous parapets and actual bank supports flank a clear central route', () => {
const out = new Map(), items = []; site.emit({ add(k, g, m, col, p) { assert.equal(p[1], 1131); assert(g.v.every(Number.isFinite)); items.push({ k, g, m }); } }); const root = items.find(i => i.k.endsWith('bank-masonry')).m;
for (const { k, g, m } of items) { const local = M.multiply(M.inverse(root), m), pts = points(g).map(p => M.apply(local, [...p, 1]).slice(0, 3)); out.set(k, (out.get(k) || []).concat(pts)); }
const wall = out.get('alumnibridge1131-stone-parapet'), carving = out.get('alumnibridge1131-stone-carving'), banks = out.get('alumnibridge1131-bank-masonry');
assert(wall.length && carving.length && banks.length && wall.every(p => Math.abs(p[2]) > 1.88 && Math.abs(p[2]) < 2.24)); for (const sign of [-1, 1]) {
const bank = banks.filter(p => p[0] * sign > 0), side = wall.filter(p => p[2] * sign > 0), x = side.map(p => p[0]);
assert(bank.some(p => Math.abs(p[0] * sign - 11.25) < .0001 && p[1] < -1) && bank.some(p => Math.abs(p[0] * sign - 7.5) < .0001 && p[1] > .7)); assert(Math.min(...x) < -7.49 && Math.max(...x) > 7.49); }
assert.equal(wall.filter(p => Math.abs(p[0]) < .16 && p[1] > 1.77 && p[1] < 1.94).length, 0); });
test('all 122 carved stones share two source meshes, stay upright and follow both shoulders', () => { const groups = new Map(); let reference;
site.emit({ add(key, g, m, color, meta) { assert.equal(meta[1], 1131); if (key.endsWith('bank-masonry')) reference = m; if (!key.endsWith('scroll-head') && !key.endsWith('pierced-baluster')) return; const entry = groups.get(key) || { g, matrices: [] }; assert.equal(entry.g, g); entry.matrices.push(m); groups.set(key, entry); } });
for (const [key, n] of [['scroll-head', 22], ['pierced-baluster', 100]]) { const e = groups.get('alumnibridge1131-' + key); assert.equal(e.matrices.length, n); const seen = new Set();
for (const m of e.matrices) { const local = M.multiply(M.inverse(reference), m), x = local[12], z = local[14]; near(local[4], 0); near(local[5], 1); near(local[6], 0); assert(Math.abs(Math.abs(z) - 2.06) < .0001 && Math.abs(local[13] - (1.23 - 1.21 * Math.max(0, Math.abs(x) - 6.7) / 4.55)) < .0001); seen.add(x.toFixed(3) + '/' + z.toFixed(2)); }
assert.equal(seen.size, n); } }); }
// === alumni-bridge-walk ===
{ const scene = 'assets/runtime-v46/scene/';
const setup = () => { const { Y } = H.loadWalkEnv(['data', 'math', 'geometry', 'models', 'footprints', 'architecture-v30', 'landscape-v42', 'm2c1-runtime-core', 'm2c1-bake-adapters', 'walk-route-search', 'walk-network']); return { Y, T: Y.CampusTerrain }; };
test('only the central deck and two approach slabs admit a visitor over Alumni Bridge Pond', () => { const { T } = setup(); for (const key of ['deck', 'slope--1', 'slope-1']) assert(T.deckTop('alumnibridge1131-' + key));
for (const key of ['arch-0', 'pier-0', 'stone-parapet', 'deck-shell', 'slope-2']) assert(!T.deckTop('alumnibridge1131-' + key)); });
test('the visitor can walk both slopes of Alumni Bridge and the stone parapets enclose the crest', { skip: !fs.existsSync(path.join(H.APP, scene, 'relief-walkways.json')) }, () => { const { Y, T } = setup();
T.configure(H.readJSON('data/campus-relief.json')); T.registerDecks(H.readJSON(scene + 'relief-walkways.json'));
const source = Y.CAMPUS.features.find(f => f.properties.id === 'way/835960151'), [a, b] = source.geometry.coordinates, len = Math.hypot(b[0] - a[0], b[1] - a[1]);
const dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len, point = (s, t = 0) => [a[0] + s * dx - t * dz, a[1] + s * dz + t * dx];
const campus = H.readJSON(scene + 'relief-effective.json').campus, walk = () => Y.WalkNetwork.createWalker(Y.CAMPUS, campus); const seam = [-437.476006, -144.866953], asphalt = T.height(...seam) + .12;
assert(asphalt - T.walkFloor(...seam, true) > .011 && Math.abs(T.walkFloor(...seam) - asphalt) < .00005);
const onJoint = walk(); assert(onJoint.enterNearby(seam) && Math.hypot(onJoint.position[0] - seam[0], onJoint.position[1] - seam[1]) < 1e-6 && Math.abs(onJoint.supportHeight() - asphalt) < .00005);
for (const t of [-.55, 0, .55]) for (const dir of [-1, 1]) { const w = walk(), start = dir === 1 ? -1.8 : len + 1.8;
assert(w.enterNearby(point(start, t)) && Math.hypot(w.position[0] - point(start, t)[0], w.position[1] - point(start, t)[1]) < 1e-6); const heights = [];
for (let i = 1; i <= Math.ceil((len + 3.6) / .1); i++) { const s = start + dir * i * .1, q = point(s, t); assert(w.tryStep(q), 'blocked at ' + [s, t]); const y = w.supportHeight(); if (s > .1 && s < len - .1) assert(Math.abs(y - T.walkFloor(...q, true)) < .002); if (heights.length) assert(Math.abs(y - heights.at(-1)) < .12); heights.push(y); }
assert(Math.max(...heights) - Math.max(heights[0], heights.at(-1)) > .75); }
const s = len / 2, p = point(s), crest = T.walkFloor(...p, true); for (const side of [-1, 1]) { const w = walk(); assert(w.enterNearby(p)); let blocked = false;
for (let i = 1; i <= 60; i++) if (!w.tryStep(point(s, side * i * .10))) { blocked = true; break; }
assert(blocked); const inWater = point(s, side * 6); assert.equal(T.walkFloor(...inWater, true), null); assert(!w.allowed(inWater));
let stone = false; for (let i = 1; i <= 50; i++) if (T.wallHits(...point(s, i * .10 * side), crest + .30, crest + .78, .12)) { stone = true; break; }
assert(stone, 'published balustrade blocks the body on both sides'); } }); }
// === wusi-court-fence ===
{ const context = H.createContext(); H.loadScripts(context, ['math', 'geometry', 'footprints', 'visibility', 'm2c1-bake-adapters', 'm2c2-runtime-offline-west']);
const Y = context.YY, F = Y.WusiCourtFence, original = Y.Fences35.plan(H.readJSON('data/campus.json'));
test('the three Five-Four court frontages retain a single closed western boundary', () => { const adjusted = F.align(original); assert.equal(F.align(adjusted), adjusted);
const affected = original.map((run, i) => [run, adjusted[i]]).filter(([a, b]) => a !== b); assert.equal(affected.length, 69);
for (const [a, b] of affected) { assert.equal(a.source, b.source); assert.equal(a.pickId, b.pickId); for (const p of ['a', 'c']) assert(Math.abs(b[p][0] - a[p][0] + 2.8) < 1e-8); assert.equal(b.height, b.pickId === 198 ? 2.545 : a.height); }
const ordered = affected.map(([, r]) => [r.a, r.c].sort((a, b) => a[1] - b[1])).sort((a, b) => a[0][1] - b[0][1]); for (let i = 1; i < ordered.length; i++) assert(Math.hypot(...ordered[i][0].map((v, k) => v - ordered[i - 1][1][k])) < 1e-7);
const returns = adjusted.slice(original.length); assert.equal(returns.length, 3);
for (const run of returns) { assert(ordered.some(([a, c]) => [a, c].some(p => Math.hypot(p[0] - run.a[0], p[1] - run.a[1]) < 1e-7)) && original.some(other => [other.a, other.c].some(p => Math.hypot(p[0] - run.c[0], p[1] - run.c[1]) < 1e-7))); }
});
test('only the western fence box rows of the three courts change', () => { const box = Y.Geo.box(), rows = [];
for (const [id, x, z, front] of [[198, 325.619, 615.975, true], [288, 321.93, 538.018, true], [198, 330, 615.975, true], [198, 325.619, 615.975, false], [287, 327.788, 664.697, true]]) rows.push(...Y.M.transform([x, 2.06, z], [.09, 3.8, .09], front ? -1.526 : 0), .3, .4, .35, 1, 29, id, 0, 0, 0, 0, 1, 1);
const before = new Float32Array(rows), sp = Y.Visibility.prepare(before, box), fit = F.fitBoxes('box', before, sp, box);
assert.equal(fit.count, 4); assert.equal(fit.data[21], 288); assert.deepEqual(fit.data.slice(28, 84), before.slice(56, 112)); assert(Math.abs(fit.data[12] - (321.93 - 2.8)) < .0001 && Math.abs(fit.spatial[0] - (sp[5] - 2.8)) < .0001);
assert.equal(F.fitBoxes('box', fit.data, fit.spatial, box), null); });
test('diamond panels follow the apron and the three short perpendicular returns share geometry', () => { const mesh = new Map(), rows = [];
F.emit({ add(k, g, m, colour, meta) { assert(g.v.length && g.v.length % 24 === 0 && g.v.every(Number.isFinite)); if (mesh.has(k)) assert.deepEqual(g.v, mesh.get(k).v); else mesh.set(k, g); rows.push([k, g, m, meta]); } });
assert.equal(rows.length, 6); assert.equal(mesh.size, 4); const courtObjectHeight = () => 6.32, natural = () => 6.31; for (const [key, g, m, meta] of rows) {
const row = new Float32Array([...m, .3, .4, .35, 1, ...meta, 0, 0, 1, 1]); assert([198, 287, 288].includes(meta[1])); assert.equal(meta[0], 29); const dy = F.placement(key, row, 0, natural, courtObjectHeight); assert(Number.isFinite(dy));
if (meta[1] === 198) { const surface = Y.WusiTrackApron.heightAt(m[12], m[14], courtObjectHeight); assert(Math.abs(dy - surface) < .001);
let lo = Infinity, hi = -Infinity; for (let j = 1; j < g.v.length; j += 8) { lo = Math.min(lo, g.v[j]); hi = Math.max(hi, g.v[j]); } assert(lo < 0 && hi >= 2.54 && hi < 2.55); } } }); }
// === wusi-field-entry ===
{ const { ctx, Y } = H.loadWalkEnv(); const entry = Y.WusiFieldEntry, campus = H.readJSON('data/campus.json'), byId = id => campus.features.find(f => f.properties.pickId === id); const walk = (points, runs) => {
const walker = Y.WalkNetwork.createWalker(campus, { network: H.buildRawNetwork([{ points, w: 2 }]), fenceRuns: runs }); assert(walker.enterNearby(points[0]));
for (let i = 1; i < points.length; i++) { const a = points[i - 1], b = points[i], dx = b[0] - a[0], dz = b[1] - a[1], n = Math.ceil(Math.hypot(dx, dz) / .10); for (let j = 1; j <= n; j++) if (!walker.tryStep([a[0] + dx * j / n, a[1] + dz * j / n])) return false; }
return true; };
test('both Nongyuan footways and the adjoining street are open to a walking visitor', () => { const runs = entry.align([]);
for (const id of [553, 554, 206]) { assert(walk(byId(id).geometry.coordinates, runs), 'mapped approach ' + id); assert(walk(byId(id).geometry.coordinates.toReversed(), runs), 'return via ' + id); }
assert.equal(walk([[212.6, 551], [217, 551]], runs), false, 'west screen stops cross-field shortcuts'); });
test('the west enclosure meets the existing basketball corner and never closes the track curve', () => {
const west = byId(289).geometry.coordinates[0][0], end = [228.848, 543.627], bays = Math.ceil(Math.hypot(end[0] - west[0], end[1] - west[1]) / 2.4);
const existing = { a: west, c: west.map((v, i) => v + (end[i] - v) * (bays - 3) / bays), source: 'way/880624094', pickId: 289 }, adjusted = entry.align([existing]);
assert.equal(adjusted[0], existing); assert.equal(entry.align(adjusted), adjusted); const walls = adjusted.slice(1).filter(r => r.style === 'masonry');
assert(walls.some(r => Math.hypot(r.a[0] - existing.c[0], r.a[1] - existing.c[1]) < 1e-6));
const ring = byId(248).geometry.coordinates[0], arc = ring.slice(ring.findIndex(([x]) => x === 297.812), ring.findIndex(([x]) => x === 228.088) + 1);
for (const wall of walls) for (const p of [wall.a, wall.c]) assert(arc.slice(1).every((c, i) => Y.Footprints.distSegment(p, arc[i], c) > 8)); const east = adjusted.find(r => r.pickId === 287);
assert(Math.abs(east.a[0] - 326.790) < .001 && Math.abs(east.a[1] - 698.412) < .001 && east.c[1] === 703.89 && Math.hypot(east.c[0] - east.a[0], east.c[1] - east.a[1]) < 5.5); });
test('the gate leaves follow the collision runs and all visible meshes follow the terrain', () => {
const records = new Map(); entry.emit({ add(key, g, pose, colour, meta) { assert(entry.handles(key)); assert.equal(meta[1], key.endsWith('tennis-end') ? 287 : key.endsWith('asphalt') ? 0 : 248); records.set(key, g.v); } });
assert.equal(records.size, 10); const slope = (x, z) => 6 + x * .004 - z * .002; for (const [key, flat] of records) { const graded = entry.shape(key, slope).v; assert.equal(flat.length, graded.length); assert(flat.length > 0);
for (let i = 0; i < flat.length; i += 8) assert(Math.abs(graded[i] - flat[i]) < .001 && Math.abs(graded[i + 2] - flat[i + 2]) < .001 && Math.abs(graded[i + 1] - flat[i + 1] - slope(flat[i], flat[i + 2])) < .001 && Math.abs(Math.hypot(...graded.slice(i + 3, i + 6)) - 1) < 1e-6);
}
const leaves = entry.align([]).filter(r => r.source.endsWith('open-leaf')), vertices = records.get('wusi-field-entry-gate');
for (let i = 0; i < vertices.length; i += 8) assert(leaves.some(r => Y.Footprints.distSegment([vertices[i], vertices[i + 2]], r.a, r.c) < .115)); });
test('the prepared asphalt and footways give way to a single paved approach at each threshold', () => { const terrain = Y.CampusTerrain;
for (const id of [553, 554]) { const road = byId(id); assert.equal(terrain.cutFootprint(Float32Array.from(Y.Geo.ribbon(road.geometry.coordinates, road.properties.width, .12).v), entry.apronCut).length, 0); }
const triangles = part => { const v = entry.shape('wusi-field-entry-' + part).v, faces = []; for (let i = 0; i < v.length; i += 24) faces.push([0, 8, 16, 0].map(k => [v[i + k], v[i + k + 2]])); return faces; };
const surfaces = ['asphalt', 'threshold', 'apron'].map(triangles), inSurface = (p, faces) => faces.some(r => Y.Footprints.insideRing(p, r)); for (const id of [553, 554]) { const line = byId(id).geometry.coordinates;
for (let j = 1; j < line.length; j++) { const a = line[j - 1], b = line[j], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .08); for (let i = 0; i < n; i++) assert.equal(surfaces.filter(faces => inSurface(a.map((v, k) => v + (b[k] - v) * (i + .5) / n), faces)).length, 1); }
}
const original = byId(206), clipped = terrain.cutFootprint(Float32Array.from(Y.Geo.ribbon(original.geometry.coordinates, original.properties.width, .12).v), entry.streetCut);
for (let i = 0; i < clipped.length; i += 24) assert(!surfaces.slice(0, 2).some(f => inSurface([(clipped[i] + clipped[i + 8] + clipped[i + 16]) / 3, (clipped[i + 2] + clipped[i + 10] + clipped[i + 18]) / 3], f)));
assert.equal(walk([[221.4, 541.1], [221.4, 544.5]], entry.align([])), false, 'adjacent broad gate is closed'); });
test('the gate forecourt follows the native terrain triangles through the bend in Nongyuan South Road', () => { const terrain = Y.CampusTerrain; terrain.configure(H.readJSON('data/campus-relief.json'));
const warped = terrain.warp('wusi-field-entry-asphalt', entry.shape('wusi-field-entry-asphalt')).v, cross = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
const floor = p => { for (let i = 0; i < warped.length; i += 24) { const [a, b, c] = [0, 8, 16].map(j => [warped[i + j], warped[i + j + 2], warped[i + j + 1]]), area = cross(a, b, c); if (Math.abs(area) < 1e-8) continue; const u = cross(b, c, p) / area, v = cross(c, a, p) / area, w = cross(a, b, p) / area; if (Math.min(u, v, w) > -.00001) return u * a[2] + v * b[2] + w * c[2]; } };
for (let x = 215; x <= 223.5; x += .17) for (let z = 536.6; z < 542; z += .17) { const actual = floor([x, z]); assert(Number.isFinite(actual) && Math.abs(actual - terrain.height(x, z) - .12) < .0001, 'road datum at ' + [x, z]); } });
test('the shared north apron joins both pitch datums and presents an upper walking face along its entire length', () => {
const bed = (x, z) => 6.12 + .0004 * x + .0002 * (z - 540), pitch = id => ({ 288: 6.33, 289: 6.26 })[id], v = entry.courtApron(bed, pitch).v; let lastX = 228.848, crossedGate = false; for (let i = 0; i < v.length; i += 48) {
const [x, y, z] = v.subarray(i, i + 3), [sx, sy, sz] = v.subarray(i + 8, i + 11), nextX = v[i + 16];
assert.ok(Math.abs(x - lastX) < .0001 && nextX > x && nextX - x < 2.001 && Math.abs(y - 6.46) < .00001 && Math.abs(sx - x) < .00001 && sz > z); for (let j = i; j < i + 48; j += 8) assert.ok(v[j + 4] > .95, 'triangle must face upward');
if (x >= 321.93) assert.ok(Math.abs(sz - (538.018 + (x - 321.93) * (535.375 - 538.018) / (363.795 - 321.93))) < .0001 && Math.abs(sy - 6.53) < .00001); else if (x > 270 && x < 317) assert.ok(Math.abs(sy - bed(x, sz) - .02) < .00001);
if (x <= 361.7 && nextX >= 361.7) crossedGate = true; lastX = nextX; }
assert.ok(crossedGate && Math.abs(lastX - 363.795) < .0001); });
test('the northwest wicket reaches the green track surround above the native ground in both directions', () => { const T = Y.CampusTerrain; T.configure(H.readJSON('data/campus-relief.json')); const floors = [], tops = {};
for (const name of ['asphalt', 'threshold', 'apron']) { const key = 'wusi-field-entry-' + name, v = T.warp(key, entry.shape(key)).v, tris = tops[name] = [];
for (let i = 0; i < v.length; i += 24) { const t = [0, 8, 16].map(k => Array.from(v.subarray(i + k, i + k + 3))); assert.ok(Y.M.cross(Y.M.sub(t[1], t[0]), Y.M.sub(t[2], t[0]))[1] > 0); tris.push(t); floors.push(...t.flat()); } }
T.registerDecks(floors);
const at = (part, x, z) => { for (const [a, b, c] of tops[part]) { const bx = b[0] - a[0], bz = b[2] - a[2], cx = c[0] - a[0], cz = c[2] - a[2], det = bx * cz - bz * cx, u = ((x - a[0]) * cz - (z - a[2]) * cx) / det, v = (bx * (z - a[2]) - bz * (x - a[0])) / det; if (u >= -1e-5 && v >= -1e-5 && u + v <= 1.00001) return a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1]); } };
const line = byId(553).geometry.coordinates, world = { network: H.buildRawNetwork([{ points: line, w: 2 }]), fenceRuns: entry.align([]) }; for (const dx of [-.65, 0, .65]) {
const w = Y.WalkNetwork.createWalker(campus, world), path = [...line.slice(0, 2), ...line.slice(2).map(p => [p[0] + dx, p[1]])]; assert.ok(w.enterNearby(path[0])); for (const route of [path, path.slice().reverse()]) {
let previousGreen = null;
for (let k = 1; k < route.length; k++) { const a = route[k - 1], b = route[k], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .025); for (let j = 1; j <= n; j++) { const p = a.map((v, i) => v + (b[i] - v) * j / n); assert.ok(w.tryStep(p), 'mapped turn at ' + p); const top = at('apron', ...p); if (top == null) { previousGreen = null; continue; } if (previousGreen !== null) assert.ok(Math.abs(top - previousGreen) < .003); previousGreen = top; assert.ok(top > T.height(...p) + .02 && Math.abs(w.supportFloor() - top) < .001); } }
} }
for (let i = 1; i < 50; i++) assert.ok(Math.abs(at('threshold', 224.17 + (228.848 - 224.17) * i / 50, 542.302 + (543.627 - 542.302) * i / 50) - at('apron', 224.17 + (228.848 - 224.17) * i / 50, 542.302 + (543.627 - 542.302) * i / 50)) < .001);
for (const [x, z] of [[262.156, 542.537], [239.225, 550.065], [228.088, 560.613]]) assert.ok(Math.abs(at('apron', Math.fround(x), Math.fround(z)) - (T.objectHeight(248, x, z) + .15)) < .001);
const edges = line.slice(1).map((b, id) => ({ id, source: byId(553).properties.id, points: [line[id], b] })); const guides = walkNorth.wusiFieldGuides(Y, { edges }); assert.equal(Object.keys(guides).length, 3);
H.loadScripts(ctx, ['m2c1-runtime-site']); floors.bridgeGuides = guides; T.registerDecks(floors);
const walker = Y.WalkNetwork.createWalker(campus, world), gateMid = [223.3225, 538.0065], midFloor = Y.BridgeGuides.floor(edges[0].id, ...gateMid);
assert.notEqual(midFloor, null); assert.ok(Math.abs(midFloor - walker.surface(...gateMid)) < .00001); for (const edge of edges) { const [a, b] = edge.points, dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
for (const across of [-.899, -.55, 0, .55, .899]) for (let d = .012; d < len - .01; d += .041) { const x = a[0] + (d * dx - across * dz) / len, z = a[1] + (d * dz + across * dx) / len, support = Y.BridgeGuides.floor(edge.id, x, z);
if (T.walkFloor(x, z) == null) assert.equal(support, null); else { assert.notEqual(support, null); assert.ok(Math.abs(support - walker.surface(x, z)) < .001); } }
for (const sign of [-1, 1]) { const off = sign * .901, s = len * .5; assert.equal(Y.BridgeGuides.floor(edge.id, a[0] + (s * dx - off * dz) / len, a[1] + (s * dz + off * dx) / len), null); } } });
test('the north service court, green surround and track-side passage join at walking height', () => { const T = Y.CampusTerrain, H2 = Y.WusiRunningHall; T.configure(H.readJSON('data/campus-relief.json'));
const surface = key => T.warp(key, entry.shape(key)).v, stone = surface(entry.serviceKey), green = surface(entry.apronKey), track = T.objectHeight(248, 215, 565) + .15, stand = H2.apron(T.objectHeight, T.height).v;
const top = (v, x, z) => { let best = -Infinity; for (let i = 0; i < v.length; i += 24) { const ax = v[i], az = v[i + 2], bx = v[i + 8] - ax, bz = v[i + 10] - az, cx = v[i + 16] - ax, cz = v[i + 18] - az, det = bx * cz - bz * cx; if (det >= -1e-9) continue; const u = ((x - ax) * cz - (z - az) * cx) / det, w = (bx * (z - az) - bz * (x - ax)) / det; if (Math.min(u, w, 1 - u - w) >= -.0005) best = Math.max(best, v[i + 1] + u * (v[i + 9] - v[i + 1]) + w * (v[i + 17] - v[i + 1])); } return best; };
for (const [x, z] of [[184.5, 565], [195, 566], [205, 569], [210, 562]]) assert(Number.isFinite(top(stone, x, z))); for (let j = 1; j < 40; j++) {
const [x, z] = H2.world(26.48 + j * (H2.trackEdge(0) - 26.48) / 40, 0); assert.ok(Math.abs(top(stand, x, z) - top(green, x, z)) < .003);
const p = [211.716 + (208.775616 - 211.716) * j / 40, 567.875 + (571.353747 - 567.875) * j / 40]; assert.ok(Math.abs(top(stone, ...p) - top(green, ...p)) < .003);
const t = j / 40, q = [214.509 + (215.035390 - 214.509) * t, 561.368 + (571.039120 - 561.368) * t]; assert.ok(Math.abs(top(green, ...q) - track) < .001); }
const walls = entry.align([]).filter(r => r.source === 'wusi-field-entry-enclosure' && r.a[1] > 559 && r.c[1] > 561); assert(walls.length >= 2);
for (const r of walls) for (let j = 0; j <= 10; j++) { const [x, z] = r.a.map((n, k) => n + (r.c[k] - n) * j / 10); if (z < 561.368) continue; assert(x + .195 < 214.509 + (z - 561.368) * (222.374 - 214.509) / (705.868 - 561.368)); } }); }
// === wusi-running-hall ===
{ const setup = () => { const { ctx, Y } = H.loadWalkEnv(['m2b-buildings-west-central']); const B = Y.Building043, H2 = Y.WusiRunningHall, T = Y.CampusTerrain;
const datum = T.objectHeight(138, 0, 0), byKey = new Map(), floors = [], court = [], walls = [];
const builder = new Y.Builder({ add(k, g, m, col, p) { if (!H2.handles(k)) return; let b = byKey.get(k); if (!b) { b = { g, rows: [] }; byKey.set(k, b); } b.rows.push(...m, ...Y.M.color(col), 1, ...p, 0, 0, 1, 1); } });
builder.lettering = () => {}; B.render(builder, Y.CAMPUS.features.find(f => f.properties.pickId === 138), (k, g, c, m, id) => builder.e.add(k, g, Y.M.identity(), c, [m, id, 0, 0]));
for (const [key, b] of byKey) { const rows = Float32Array.from(b.rows); b.fit = H2.fit(key, rows, Y.Visibility.prepare(rows, b.g), b.g); }
const collect = (k, g, m, kind) => { const isApron = k === H2.apronKey; if (!kind && !isApron) return; const mesh = isApron ? T.warp(k, g) : g; for (let i = 0; i < mesh.v.length; i += 24) {
const p = [0, 8, 16].map(j => { const pt = Y.M.apply(m, [...mesh.v.slice(i + j, i + j + 3), 1]).slice(0, 3); if (!isApron) pt[1] += datum; return pt; });
const normal = Y.M.cross(Y.M.sub(p[1], p[0]), Y.M.sub(p[2], p[0])), up = normal[1] / Math.hypot(...normal); if (kind === 'wall' || kind === 'solid') walls.push(...p.flat());
if (kind !== 'wall' && up > .75) { (kind === 'deck' ? court : floors).push(...p.flat()); if (kind === 'solid') court.push(...p.flat()); } } };
for (const [key, { fit, g }] of byKey) { if (key !== '043-east-seating-box' && key !== '043-terrace-front-wall-box') continue; for (let i = 0; i < fit.data.length; i += 28) collect(key, g, fit.data.subarray(i, i + 16), H2.courtPart(key, fit.data, i)); }
H2.emit({ add(k, g, m) { collect(k, g, m, H2.courtPart(k)); } }); const deck = floors.concat(court); deck.crossingEnd = 0; deck.courts = [[138, floors.length / 3, deck.length / 3]];
deck.obstacles = { version: 2, regions: [{ bounds: [183, 568, 219, 707], mesh: walls }] }; T.registerDecks(deck); const world = ([u, v]) => H2.world(u, v);
const walk = (points, inspect = () => {}) => { const w = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: { nodes: [], edges: [] } }); w.position = world(points[0]); for (let i = 1; i < points.length; i++) { const a = points[i - 1], b = points[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .07); for (let j = 1; j <= n; j++) { const q = a.map((x, k) => x + (b[k] - x) * j / n); if (!w.tryStep(world(q))) return q; inspect(q, w.supportFloor()); } } return null; };
const covers = (key, u, y, v) => { const b = byKey.get(key); for (let i = 0; i < b.fit.data.length; i += 28) { const m = b.fit.data.subarray(i, i + 16), [x, z] = H2.world(u, v), p = [x - m[12], y - m[13], z - m[14]]; if ([0, 4, 8].every(j => { const axis = [m[j], m[j + 1], m[j + 2]]; return Math.abs(Y.M.dot(p, axis)) < .5 * Y.M.dot(axis, axis); })) return true; } return false; };
return { Y, T, H2, datum, byKey, walk, covers }; };
test('the central portal admits a runner from the track to each end of the indoor straight', () => { const { H2, walk } = setup(), route = [[H2.trackEdge(69) + .5, 69], [15, 69], [15, 4], [15, 113], [15, 69], [H2.trackEdge(69) + .5, 69]];
for (const p of [route, route.slice().reverse()]) assert.equal(walk(p), null); for (const v of [3, 32, 64, 75, 90, 123]) assert.ok(walk([[29, v], [25, v]]), 'closed facade at ' + v);
assert.ok(walk([[11, 10], [8, 10]])); assert.ok(walk([[15, 3], [15, .6]])); });
test('the track entrance and north windows are cut through every fitted wall row', () => { const { H2, covers } = setup();
for (const u of [19.69, 26.45]) for (const v of [68, 69, 70]) for (const h of [.4, 1.7, 2.35]) assert.equal(covers(u < 20 ? '043-east-upper-box' : '043-east-under-stands-box', u, h, v), false);
for (const u of [4.55, 8.35, 12.25, 17.9]) for (const h of [5.45, 8.54]) assert.equal(covers('043-north-end-box', u, h, .045), false); assert.ok(covers('043-north-end-box', 14.3, 5.45, .045));
for (const v of [5, 46, 69, 98, 126]) assert.ok(H2.trackEdge(v) - 26.48 > 5 && H2.trackEdge(v) - 26.48 < 8); });
test('both external flights meet a clear aisle through all five seating tiers', () => { const { datum, walk, covers } = setup(); for (const dir of [-1, 1]) {
const toe = 69 + dir * 8.5, landing = toe + dir * (18 * .32 + .42), route = [[28, toe - dir * .65], [27.18, toe - dir * .65], [27.18, landing], [20.02, landing], [20.02, dir < 0 ? 4 : 128]], heights = [];
assert.equal(walk(route, (p, h) => heights.push(h - datum)), null); assert.ok(Math.abs(heights.at(-1) - 4.41) < .002); const steps = new Set(heights.map(y => Math.round(y * 100) / 100));
for (const y of [3.05, 3.22, 3.39, 3.56, 3.73, 3.90, 4.07, 4.24, 4.41]) assert.ok(steps.has(y), 'fitted tread ' + y);
assert.equal(walk(route.slice().reverse()), null); assert.ok(covers('043-east-seating-box', 19.74, 4.39, dir < 0 ? 4 : 128)); } });
test('the south stand has continuous blue-grey tiers and a stepped aisle to its upper doorway', () => { const { H2, datum, byKey, walk, covers } = setup(), rows = byKey.get('043-east-seating-box').fit.data; let tiers = 0, northSeats = 0;
for (let i = 0; i < rows.length; i += 28) { const [, v] = H2.local(rows[i + 12], rows[i + 14]), len = Math.hypot(rows[i + 8], rows[i + 10]); if (len < 2) { assert.ok(v < 82.5); northSeats++; }
else if (v > 82.5) { assert.ok(Math.abs(v - len / 2 - 82.5) < .001 && Math.abs(v + len / 2 - 131.8) < .001); assert.deepEqual(Array.from(rows.slice(i + 16, i + 19), x => Math.round(x * 255)), [131, 147, 166]); tiers++; } }
assert.ok(northSeats > 0); assert.equal(tiers, 5); const route = [[28, 76.85], [27.18, 76.85], [27.18, 83.68], [20.02, 83.68], [20.02, 94.5], [25.88, 94.5]], heights = [];
assert.equal(walk(route, (_, h) => heights.push(h - datum)), null); assert.ok(Math.abs(heights.at(-1) - 3.05) < .002);
assert.equal(walk(route.slice().reverse()), null); assert.ok(walk([...route, [26.70, 94.5]]), 'rail protects the front edge');
for (const v of [93.2, 94.5, 95.8]) for (const y of [4.6, 5.8, 7.1]) assert.equal(covers('043-east-upper-box', 19.67, y, v), false); assert.ok(covers('043-east-upper-box', 19.67, 5.7, 96.66), 'solid wall between the door and south return');
});
test('a visitor can use the entire lower podium passage between the two external stair landings', () => { const { T, H2, datum, walk, covers } = setup(), wall = '043-terrace-front-wall-box', u = 25.75;
for (const v of [56, 68, 69, 70, 82]) { for (const h of [3.06, 3.70, 4.94]) assert.ok(covers(wall, H2.podiumFace - .02, h, v)); assert.equal(covers(wall, H2.podiumFace + .02, 3.70, v), false); }
const route = [[28, 61.15], [27.18, 61.15], [27.18, 54.32], [u, 54.32], [u, 83.68], [27.18, 83.68], [27.18, 76.85], [28, 76.85]];
for (const line of [route, route.slice().reverse()]) assert.equal(walk(line, ([x, v], h) => { if (x === u && v > 54.32 && v < 83.68) assert.ok(Math.abs(h - datum - 3.05) < .002, 'front tread at ' + [x, v, h - datum]); }), null);
for (const v of [56, 69, 82]) { const p = H2.world(24, v); assert.ok(Math.abs(T.walkFloor(...p) - datum - 4.96) < .002 && Math.abs(T.courtFloor(138, ...p) - datum - 4.96) < .002); }
for (const side of [24.8, 26.7]) assert.ok(walk([...route.slice(0, 4), [u, 64], [side, 64]]), 'the podium and lower railing protect both sides'); }); }
// === wusi-track-apron ===
{ const context = H.createContext(); H.loadScripts(context, ['math', 'geometry', 'm2c2-runtime-offline-west']);
const apron = context.YY.WusiTrackApron, anchors = new Map(H.readJSON('data/campus-relief.json').anchors), datum = id => anchors.get(id) / 100;
const triangles = key => { const vertices = apron.surface(key, datum).v, faces = []; for (let i = 0; i < vertices.length; i += 24) faces.push([0, 8, 16].map(offset => vertices.slice(i + offset, i + offset + 3))); return faces; };
const green = triangles('site-walk-wusi-track-apron'), red = triangles('site-walk-wusi-track-insets'), courtEdges = [[321.930, 538.018], [325.619, 615.975], [327.788, 664.697], [329.590, 698.263]];
const boundaryX = (a, b, z) => a[0] + (b[0] - a[0]) * ((z - a[1]) / (b[1] - a[1])), near = (a, b, epsilon = 1e-6) => assert.ok(Math.abs(a - b) < epsilon, a + ' vs ' + b);
test('Wusi apron meets the track and all three court slabs along their full edges', () => { const track = [[309.512, 555.150], [317.847, 698.840]]; H.loadScripts(context, ['data']);
const footprint = id => context.YY.CAMPUS.features.find(f => f.properties.pickId === id).geometry.coordinates[0];
const contains = (id, pair) => assert.ok(footprint(id).some((p, i, ring) => { const q = ring[(i + 1) % ring.length]; return pair.every(([x, z]) => (x === p[0] && z === p[1]) || (x === q[0] && z === q[1])); })); contains(248, track);
for (let i = 0; i < 3; i++) { const court = [288, 198, 287][i]; contains(court, [courtEdges[i], courtEdges[i + 1]]);
for (let z = Math.max(555.150, courtEdges[i][1] + 1); z <= courtEdges[i + 1][1] - 1; z += .5) { near(apron.heightAt(boundaryX(...track, z), z, datum), datum(248) + .15); near(apron.heightAt(boundaryX(courtEdges[i], courtEdges[i + 1], z), z, datum), datum(court) + .20); }
}
near(apron.heightAt(320.8, 628.6, datum), 6.4576, .0001); });
test('red insets and green apron form one watertight upward-facing surface', () => { let redArea = 0, total = 0; const edges = new Map(); for (const [faces, isRed] of [[green, false], [red, true]]) for (const [a, b, c] of faces) {
const area = ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2])) / 2; assert.ok(area > 0); total += area;
if (isRed) { const z = (a[2] + b[2] + c[2]) / 3; assert.ok((z > 557 && z < 623) || (z > 637 && z < 693)); redArea += area; }
for (const [p, q] of [[a, b], [b, c], [c, a]]) { const key = [p.join(','), q.join(',')].sort().join('|'); if (!edges.has(key)) edges.set(key, []); edges.get(key).push([p, q]); } }
near(redArea, 4 * ((623 - 557) + (693 - 637))); assert.ok(total > 1700 && total < 1900); for (const list of edges.values()) { if (list.length === 2) continue; assert.equal(list.length, 1);
const [p, q] = list[0], zMid = (p[2] + q[2]) / 2, xMid = (p[0] + q[0]) / 2;
const atTrack = 309.512 + (317.847 - 309.512) * (zMid - 555.150) / (698.840 - 555.150), i = zMid < courtEdges[1][1] ? 0 : zMid < courtEdges[2][1] ? 1 : 2, atCourt = boundaryX(courtEdges[i], courtEdges[i + 1], zMid);
assert.ok(Math.abs(zMid - 555.150) < 1e-5 || Math.abs(zMid - 698.263) < 1e-5 || Math.abs(xMid - atTrack) < 1e-5 || Math.abs(xMid - atCourt) < 1e-5); } }); }
// === wusi-west-entrance-walk ===
{ const entries = walkNorth.campusFrontSteps, rampKey = '043-west-entry-apron-043-west-ramp-slope'; const setup = () => { const { Y } = H.loadWalkEnv(['m2b-buildings-west-central']); const T = Y.CampusTerrain, B = Y.Building043;
const feature = Y.CAMPUS.features.find(f => f.properties.id === B.id), owner = feature.properties.pickId, floors = [], walls = []; let sourceSlope, slope; const engine = { add(key, mesh, matrix, color, props) {
if (!key.startsWith('043-west-entry-apron-') && key !== '043-road-entry-paving') return; const row = new Float32Array(28); row.set(matrix); row.set(props, 20); let geom = { v: Float32Array.from(mesh.v) };
if (key === rampKey) { sourceSlope = geom; slope = entries.correctedIncline(key, row, () => sourceSlope); geom = slope; }
if (T.isSurface(key)) geom = T.warp(key, geom); else row[13] += T.objectHeight(owner, row[12], row[14]);
entries.collect(key, () => geom, row, Y, () => assert.fail('public paving outside the building'), (_, tri) => walls.push(...tri.flat()), tri => floors.push(...tri.flat())); } };
const builder = Object.assign(Object.create(Y.Builder.prototype), { e: engine, cache: {}, origin: [0, 0, 0], rotation: 0, anim: 0, lettering() {} });
B.render(builder, feature, (key, mesh, color, material, id) => engine.add(key, mesh, Y.M.identity(), color, [material, id, 0, 0]));
floors.crossingEnd = 0; floors.obstacles = { version: 2, regions: [{ bounds: [176, 659, 187, 677], mesh: walls }] }; T.registerDecks(floors); const world = ([u, v]) => B.world(u, v), datum = T.objectHeight(owner, ...B.world(-4.4, 91.686));
const network = { nodes: [], edges: [{ id: 0, a: 0, b: 1, w: 4, points: [world([-10.8, 89]), world([-10.8, 103])] }] };
const walk = (route, inspect = () => {}) => { const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, { network }); walker.position = world(route[0]); for (let i = 1; i < route.length; i++) { const [a, b] = route.slice(i - 1, i + 1), n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .05); for (let j = 1; j <= n; j++) { const local = a.map((u, k) => u + (b[k] - u) * j / n); if (!walker.tryStep(world(local))) return local; inspect(local, walker.supportFloor()); } } return null; };
return { Y, T, B, owner, datum, sourceSlope, slope, world, walk }; };
test('Wusi west entrance joins the street, ramp, door landing and stair in both directions', () => {
const { T, B, datum, world, walk } = setup(), route = [[-10.8, 102], [-4.4, 102], [-4.4, 91.686], [-3.75, 91.686], [-10.8, 91.686], [-10.8, 102]]; for (const line of [route, route.slice().reverse()]) { const stairHeights = new Set();
assert.equal(walk(line, ([u, v], y) => { if (u === -4.4 && v > 93.986 && v < 101.5) assert.ok(Math.abs(y - (datum + .45 - (v - 93.986) * .42 / (101.5 - 93.986))) < .001, 'feet on inclined mesh'); if (v === 91.686 && u >= -6.59 && u < -5.4) stairHeights.add(Math.round((y - datum) * 100)); if (v === 91.686 && u >= -5.38 && u <= -3.75) assert.ok(Math.abs(y - datum - .45) < .001); }), null);
assert.deepEqual([...stairHeights].sort((a, b) => a - b), [15, 30, 45]); }
const road = B.roadApron(setup().Y.CAMPUS.features.find(f => f.properties.id === 'way/1101754965'));
for (let k = 1; k < 80; k++) { const p = world(road[0].map((u, j) => u + (road[3][j] - u) * k / 80)); p[0] += .0001; assert.ok(Math.abs(T.walkFloor(...p) - T.height(...p) - .12) < .001); } });
test('the two ramp rails and the closed west entrance stop a walking visitor', () => { const { slope, walk } = setup();
for (const side of [-5.5, -3.3]) { const blocked = walk([[-4.4, 97], [side, 97]]); assert.ok(blocked && Math.abs(blocked[0] + 4.4) < .64, 'stop against the rail before reaching masonry'); }
assert.ok(walk([[-4.4, 91.686], [-3.1, 91.686]])); assert.ok(walk([[-4.4, 90], [-3.1, 90]])); assert.ok(slope.v[4] > .99 && slope.v[28] > .99); });
test('retained tread meshes keep their UVs and diagonal when their upper faces are restored', () => { const { owner, sourceSlope, slope } = setup(); assert.ok(sourceSlope.v[4] < -.99 && sourceSlope.v[28] < -.99);
const rows = new Float32Array(28); rows[21] = owner;
for (let i = 0; i < 48; i += 24) for (const [to, from] of [[0, 0], [8, 16], [16, 8]]) { for (const k of [0, 1, 2, 6, 7]) assert.equal(slope.v[i + to + k], sourceSlope.v[i + from + k]); for (const k of [3, 4, 5]) assert.equal(slope.v[i + to + k], -sourceSlope.v[i + from + k]); }
assert.equal(entries.correctedIncline(rampKey, rows, () => slope), null); rows[21] = 43; assert.equal(entries.correctedIncline(rampKey, rows, () => sourceSlope), null); }); }
// === yingjie-entrance-front ===
{ const entry = walkSouth.yingjieEntranceWalk; const setup = () => { const state = H.loadIndexChain(), cap = H.captureModel(state, 184), Y = state.Y, context = state.ctx;
H.loadScripts(context, ['visibility', 'm2c1-runtime-core', 'walk-network', 'm2c2-runtime-offline-east']); H.loadAppSlice(context); delete Y.YingjiePlazaGround;
const terrain = Y.CampusTerrain, model = Y.YingjieEntranceFront; terrain.configure(H.readJSON('data/campus-relief.json')); const components = new Map();
model.emit({ add(k, g, m, c, p) { assert.equal(p[1], 184); components.set(k, { k, v: g.v, m, p }); } });
const frame = components.get('yingjie-front-doors').m, point = (x, z) => { const p = Y.M.apply(frame, [x, 0, z, 1]); return [p[0], p[2]]; }; const floors = [], walls = []; for (const { k, v, m, p } of [...cap.out, ...components.values()]) {
const row = new Float32Array(28); row.set(m); row.set(p, 20); const surface = terrain.warp(k, { v }); if (!surface) row[13] += terrain.objectHeight(184, m[12], m[14]);
entry.collect(k, () => surface || { v }, row, Y, (id, t) => floors.push(...t.flat()), (id, t) => walls.push(...t.flat()), () => {}); }
floors.crossingEnd = 0; floors.buildingPorches = [model.walkArea]; floors.obstacles = walls; const road = Y.CAMPUS.features.find(f => f.properties.pickId === 755);
const gradedPath = terrain.warp('footpaths-pond-ground-cut-6', Y.Geo.ribbon(road.geometry.coordinates, road.properties.width, .12)).v;
const pathFloor = []; for (let i = 0; i < gradedPath.length; i += 8) pathFloor.push(...gradedPath.subarray(i, i + 3));
floors.unshift(...pathFloor); floors.courts = [[184, pathFloor.length / 3, floors.length / 3]]; floors.fittedPathSources = [road.properties.id]; terrain.registerDecks(floors);
const walker = () => Y.WalkNetwork.createWalker(Y.CAMPUS, { network: { nodes: [], edges: [] } });
const move = (w, x, from, to) => { const steps = Math.ceil(Math.abs(to - from) / .01), levels = new Set(); for (let i = 1; i <= steps; i++) { const z = from + (to - from) * i / steps; if (!w.tryStep(point(x, z))) return { stop: z, levels }; levels.add(Math.round((w.supportFloor() - terrain.objectHeight(184, ...point(x, z))) * 100)); } return { levels }; };
return { Y, state: cap, terrain, model, components, frame, point, gradedPath, walker, move }; };
test('only the central bay of the native entrance body is recessed and its neighbours survive', () => { const { Y, state, model, components } = setup(), original = state.out.find(o => o.k === 'v19-entrance-body'), g = { v: original.v };
const rows = new Float32Array(56); rows.set(original.m); rows[21] = 184; rows.set(original.m, 28); rows[49] = 25; const fit = model.fit(original.k, rows, Y.Visibility.prepare(rows, g), g);
assert.equal(fit.count, 4); assert.deepEqual(Array.from(fit.data.slice(84)), Array.from(rows.slice(28))); const lengths = [0, 28, 56].map(i => Math.hypot(fit.data[i], fit.data[i + 2]));
assert(Math.abs(lengths[1] - 18.33) < .001 && Math.abs(lengths.reduce((a, b) => a + b) - 47) < .001 && Math.abs(Math.hypot(fit.data[36], fit.data[38]) - 13.05) < .001);
for (const key of ['v19-lobby-glass', 'v19-lobby-mullion']) assert.equal(model.fit(key, rows, null, g).count, 1); assert.equal(model.handles('academic-entrance-yingjie-silver'), false);
const glass = components.get('yingjie-front-mirror'), door = components.get('yingjie-front-doors');
assert(door.v[2] < glass.v[2] - .5 && door.v[1] < glass.v[1] && door.v[5] > .99 && [...components.values()].every(p => p.v.every(Number.isFinite))); });
test('the south slope has twelve paired skylights, alternating brackets and clear seams', () => {
const { state, model, frame } = setup(), stations = (n, start, step) => Array.from({ length: n }, (_, i) => start + step * i), pitch = 47 / 11, centres = stations(12, -23.5, pitch); const southRows = key => {
const group = state.out.filter(o => o.k === key), geometry = { v: group[0].v }, rows = group.map(o => { const r = new Float32Array(28); r.set(o.m); r.set(o.p, 20); return r; });
const extra = new Float32Array(rows.at(-1)); extra[21] = 26; rows.push(extra); const stream = new Float32Array(rows.length * 28); rows.forEach((r, i) => stream.set(r, 28 * i));
const fit = model.fit(key, stream, null, geometry), after = []; for (let i = 0; i < fit.data.length; i += 28) after.push(fit.data.subarray(i, i + 28));
const coords = r => { const dx = r[12] - frame[12], dz = r[14] - frame[14]; return [frame[0] * dx + frame[2] * dz, frame[8] * dx + frame[10] * dz]; };
const matches = r => r[21] === 184 && coords(r)[1] > -2 && (key !== 'cyl8_1' || [2.27, 2.34].some(p => Math.abs(r[23] - p) < .001));
assert.deepEqual(after.filter(r => !matches(r)), rows.filter(r => !matches(r))); assert.equal(fit.geometry, geometry); assert.equal(fit.spatial.length, fit.count * 5);
return after.filter(matches).map(r => ({ x: coords(r)[0], part: r[23] })); };
const closeStations = (xs, expected) => { xs.sort((a, b) => a - b); assert.equal(xs.length, expected.length); expected.forEach((x, i) => assert(Math.abs(xs[i] - x) < .001)); };
closeStations(southRows('v19-slope-glass').map(p => p.x), centres); closeStations(southRows('v19-soffit-support').map(p => p.x), stations(23, -23.5, pitch / 2)); const rods = southRows('cyl8_1');
closeStations(rods.filter(r => Math.abs(r.part - 2.27) < .001).map(p => p.x), stations(11, -23.5 + pitch / 2, pitch)); const frames = rods.filter(r => Math.abs(r.part - 2.34) < .001);
for (const x of centres) assert.equal(frames.filter(p => Math.abs(p.x - x) < pitch / 2).length, 5); });
test('three approaches cross the open forecourt, use four tread heights, stop at the glazing and return', () => { const { frame, point, walker, move } = setup(); for (const x of [-6.11, 0, 6.11]) {
const w = walker(); w.position = point(x, 17); w.supportPoint = null; const inward = move(w, x, 17, -.12); assert.equal(inward.stop, undefined, 'approach ' + x + ' blocked at ' + inward.stop);
for (const cm of [34, 44, 54, 64]) assert(inward.levels.has(cm), 'missing tread ' + cm); const { stop } = move(w, x, -.12, -1); assert(stop > -.38 && stop < -.12, 'must hit the closed door at capsule distance, station ' + stop);
const z = (w.position[0] - frame[12]) * frame[8] + (w.position[1] - frame[14]) * frame[10]; assert.equal(move(w, x, z, 17).stop, undefined); } });
test('the back of the closed foyer stays sealed, and the two planted beds obstruct a capsule', () => { const { terrain, point, walker } = setup(), w = walker(); assert(!w.allowed(point(0, -.78)));
for (const x of [-19.74, 19.74]) { const p = point(x, 4.70), y = terrain.objectHeight(184, ...p); assert(!w.canStand(p) || terrain.wallHits(...point(x, 7.13), y + .23, y + 1.68, .22)); } });
test('the apron meets the original slab and the sloping ground across its full width', () => { const { terrain, point, walker } = setup(), anchor = terrain.objectHeight(184, ...point(0, 0)); for (let x = -23.4; x <= 23.4; x += .25) {
const p = point(x, 15.999), top = terrain.courtFloor(184, ...p), expected = terrain.height(...p) + .02; assert.ok(Number.isFinite(top) && Math.abs(top - expected) < .001, 'outer contact at ' + x);
assert.ok(Math.abs(terrain.courtFloor(184, ...point(x, 13.549)) - anchor - .315) < .001, 'keep the native slab at ' + x); }
for (const x of [-22, 0, 22]) { const w = walker(); w.position = point(x, 16.1); w.supportPoint = null; let prev = w.supportFloor();
for (const z of [16.05, 15.995, 15.95, 15.995, 16.05, 16.1]) { assert.ok(w.tryStep(point(x, z))); const next = w.supportFloor(); assert.ok(Math.abs(next - prev) < .015); prev = next; } } });
test('the original path descends before the plaza, the soil stops under its end and lateral travel is continuous', () => { const { Y, terrain, point, gradedPath, walker } = setup();
const top = (mesh, x, z) => { let y = -Infinity; for (let i = 0; i < mesh.length; i += 24) { const ax = mesh[i], ay = mesh[i + 1], az = mesh[i + 2], bx = mesh[i + 8] - ax, bz = mesh[i + 10] - az, cx = mesh[i + 16] - ax, cz = mesh[i + 18] - az, det = bx * cz - bz * cx; if (det >= -1e-8) continue; const dx = x - ax, dz = z - az, b = (dx * cz - dz * cx) / det, c = (bx * dz - bz * dx) / det; if (b >= -1e-6 && c >= -1e-6 && b + c <= 1.000001) y = Math.max(y, ay + b * (mesh[i + 9] - ay) + c * (mesh[i + 17] - ay)); } return y; };
const soil = terrain.warp('campus-land-pond-ground-cut-2', new Y.Geo.Geometry().quad(...[[-10, 12], [-10, 24], [1, 24], [1, 12]].map(p => { const [x, z] = point(...p); return [x, .02, z]; }))).v;
for (const z of [16.03, 16.5, 17, 18, 19.25, 21.25, 22]) { const p = point(-4.16, z), path = top(gradedPath, ...p), blend = Math.max(0, Math.min(1, (z - 17.25) / 4));
assert.ok(Math.abs(path - terrain.height(...p) - .02 - .10 * blend) < .001, 'height of the original path at ' + z); if (z < 21.24) assert.equal(top(soil, ...p), -Infinity, 'clear the overlapping soil');
assert.ok(Number.isFinite(top(soil, ...point(-6, z))), 'retain the soil beside the path'); }
assert.equal(top(gradedPath, ...point(-4.16, 15.97)), -Infinity, 'original road terminates at the apron edge'); for (const z of [17, 16.01, 15.99, 15.5, 15, 14.5, 14, 13.6, 13.54]) {
const w = walker(); w.position = point(-7, z); w.supportPoint = null;
for (const [start, end] of [[-7, -1], [-1, -7]]) { let previous = w.supportFloor(); for (let j = 1; j <= 300; j++) { assert.ok(w.tryStep(point(start + (end - start) * j / 300, z))); const y = w.supportFloor(); assert.ok(Math.abs(y - previous) < .002); previous = y; } }
} }); }
// === yingjie-plaza-ground ===
{ const env = H.createContext(); H.loadScripts(env, ['data', 'math', 'geometry', 'footprints', 'm2c2-runtime-offline-east', 'm2c1-runtime-core']); const Y = env.YY, terrain = Y.CampusTerrain, mesh = new Map();
terrain.configure(H.readJSON('data/campus-relief.json'), H.readJSON('data/terrain-ground-faces.json')); const add = (key, g) => mesh.set(key, terrain.warp(key, g).v), mapped = id => Y.CAMPUS.features.find(f => f.properties.pickId === id);
const paths = new Y.Geo.Geometry(); for (const id of [754, 755]) { const f = mapped(id); paths.v.push(...Y.Geo.ribbon(f.geometry.coordinates, f.properties.width, .12).v); }
add('footpaths-pond-ground-cut-6', paths); add('road-plazas', Y.Footprints.surface(mapped(743).geometry, .10)); Y.YingjiePlazaGround.emit({ add });
const surface = (v, x, z, tol = 0) => { for (let i = 0; i < v.length; i += 24) { const dx = x - v[i], dz = z - v[i + 2], bx = v[i + 8] - v[i], bz = v[i + 10] - v[i + 2], cx = v[i + 16] - v[i], cz = v[i + 18] - v[i + 2], det = bx * cz - bz * cx; if (det >= -1e-9) continue; const b = (dx * cz - dz * cx) / det, c = (bx * dz - bz * dx) / det; if (b >= tol * Math.hypot(cx, cz) / det && c >= tol * Math.hypot(bx, bz) / det && 1 - b - c >= tol * Math.hypot(cx - bx, cz - bz) / det) return v[i + 1] + (v[i + 9] - v[i + 1]) * b + (v[i + 17] - v[i + 1]) * c; } return null; };
test('both paths meet the flush inlay and the field crosses its sides without exposed soil', () => { const r = mapped(743).geometry.coordinates[0]; assert.equal(mesh.get('road-plazas').length, 0);
for (const [a, b] of [[r[0], r[2]], [r[1], r[3]]]) { const len = Math.hypot(b[0] - a[0], b[1] - a[1]), keys = new Set(); let previous = null; for (let d = -1.3; d <= len + 1.3; d += .026) {
const [x, z] = a.map((v, i) => v + (b[i] - v) * d / len), at = tol => [...mesh].map(([k, v]) => [k, surface(v, x, z, tol)]).filter(([, y]) => y !== null);
let hits = at(0); assert.ok(hits.length <= 1); if (hits.length === 0) hits = at(.000031); assert.ok(hits.length > 0, 'paving gap at ' + [x, z]);
const [key, y] = hits[0], above = y - terrain.height(x, z); if (previous !== null) assert.ok(Math.abs(above - previous) < .001); previous = above; keys.add(key); }
assert.ok(keys.has('yingjie-plaza-diamond') && keys.has('yingjie-plaza-inlay')); } });
test('all four planted corners including the south-west tree remain outside the paving', () => { const frame = Y.M.transform([322.7987, 0, 287.6693], [1, 1, 1], Math.atan2(.0507, .9987));
for (const [u, v] of [[-16, 26], [9, 26], [-18, 56], [10, 56]]) { const [x, , z] = Y.M.apply(frame, [u, 0, v, 1]); assert.ok([...mesh.values()].every(m => surface(m, x, z) === null)); } }); }
// === yingjie-plaza-route ===
{ const campus = H.readJSON('data/campus.json'), env = H.createContext({ CAMPUS: campus }); H.loadScripts(env, ['m2c1-bake-adapters', 'walk-route-search', 'm2c2-runtime-live-east']);
const { Network, YingjiePlazaRoute: plaza } = env.YY, ways = campus.features.filter(f => [754, 755].includes(f.properties.pickId));
const graph = features => H.buildRawNetwork(features.map(f => ({ points: f.geometry.coordinates, source: f.properties.id, w: 2, kind: 'footway', name: '校园道路' })));
test('connect the two paths at opposite corners of the mapped Yingjie square and walk to and from the south doors', () => {
const before = graph(ways), start = ways.find(f => f.properties.pickId === 754).geometry.coordinates[0], unchanged = JSON.stringify(before), after = plaza.extend(before);
assert.equal(JSON.stringify(before), unchanged); assert.equal(plaza.extend(after), after); assert.equal(after.edges.length, before.edges.length + 2); assert.equal(after.nodes.length, before.nodes.length + 1);
for (const e of before.edges) assert.equal(after.edges[e.id], e); const square = campus.features.find(f => f.properties.id === plaza.square).geometry.coordinates[0], bridge = after.edges.find(e => e.source === plaza.square);
for (const p of bridge.points) assert(square.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < .02)); const there = Network.route(after, start, plaza.door), back = Network.route(after, plaza.door, start);
assert(there.length > 75 && there.length < 85); assert.equal(back.length, there.length); const ids = r => Array.from(Network.routeEdges(after, r), id => after.edges[id].source);
assert.deepEqual(ids(there), [ways[0].properties.id, plaza.square, ways[1].properties.id, plaza.entrance]); assert.deepEqual(ids(back), ids(there).reverse()); });
test('a missing footway or a non-touching plaza vertex cannot create a connection', () => { const missing = graph(ways.slice(0, 1)); assert.equal(plaza.extend(missing), missing);
const disconnected = graph(ways), tip = disconnected.nodes.find(n => n.p[1] === 318.303); tip.p = [tip.p[0] + 1, tip.p[1]]; assert.equal(plaza.extend(disconnected), disconnected); }); }
// === zhihua-west-entrance ===
{ const entry = walkWest.zhihuaWestEntrance, ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry']); const Y = ctx.YY, cube = { v: Float32Array.from(Y.Geo.box().v) }, getCube = () => cube;
const box = (x, y, z, w, h, d) => { const row = new Float32Array(28); row.set([w, 0, 0, 0, 0, h, 0, 0, 0, 0, d, 0, x, y, z, 1]); row[21] = 187; return row; };
const floorsAt = (faces, x, z) => { const hits = []; for (const [a, b, c] of faces) { const det = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]), u = ((x - a[0]) * (c[2] - a[2]) - (z - a[2]) * (c[0] - a[0])) / det, v = ((b[0] - a[0]) * (z - a[2]) - (b[2] - a[2]) * (x - a[0])) / det; if (u >= -1e-7 && v >= -1e-7 && u + v <= 1 + 1e-7) hits.push(a[1]); } return hits; };
test('Zhihua west steps reach the continuous porch through two separated entrances', () => {
const floors = [], forbidden = () => assert.fail('only the walkable upper faces of these parts are collected'), key = 'zh38-west-long-stair', rows = new Float32Array(6 * 28);
for (let i = 0; i < 6; i++) rows.set(box(0, .075 * (i + 1), 6.18 - i * .34, 29.55, .15 * (i + 1), .37), 28 * i); const steps = entry.fit(key, getCube, rows, Y);
entry.collect(key, () => steps, rows, Y, forbidden, forbidden, tri => floors.push(tri)); entry.collect('zh38-west-entry-platform', getCube, box(0, .45, 2.2, 29.55, .9, 4.4), Y, forbidden, forbidden, tri => floors.push(tri));
for (const x of [-10, -7, 7, 10]) { for (let i = 0; i < 6; i++) assert.ok(Math.abs(Math.max(...floorsAt(floors, x, 6.18 - i * .34)) - .15 * (i + 1)) < 1e-6); assert.ok(Math.abs(Math.max(...floorsAt(floors, x, 1)) - .90) < 1e-6); }
for (const x of [-14, -3, 0, 3, 14]) assert.deepEqual(floorsAt(floors, x, 5.5), []); });
test('the two photographed planting beds at the shoulders and the central bed block entry', () => { const key = 'zh38-west-planter', rows = Float32Array.from([...box(-9.3, .99, 4.2, 7.7, .58, 1.05), ...box(9.3, .99, 4.2, 7.7, .58, 1.05)]);
const mesh = entry.fit(key, getCube, rows, Y), walls = [], floor = () => assert.fail('planting beds are not walking surfaces');
entry.collect(key, () => mesh, rows, Y, floor, (owner, t) => { assert.equal(owner, 187); walls.push(t); }, floor); const tops = walls.filter(t => t.every(p => Math.abs(p[1] - .91) < 1e-5));
for (const x of [-14, -3, 3, 14]) assert.ok(floorsAt(tops, x, 5.38).length); for (const x of [-8, 8]) assert.deepEqual(floorsAt(tops, x, 5.38), []); assert.equal(entry.fit('zh38-west-canopy', () => assert.fail(), rows, Y), null); }); }
// === zhihua-west-paving ===
{ const setup = () => { const { ctx, Y } = H.loadWalkEnv([], { withAppSlice: false }); const P = Y.ZhihuaWestPaving, T = Y.CampusTerrain; const feature = id => Y.CAMPUS.features.find(f => f.properties.pickId === id);
let v; P.emit({ add(key, g, m, col, meta) { assert.equal(key, P.key); assert.equal(meta[1], 187); v = T.warp(key, g).v; } });
const road = feature(31), rv = T.warp('roads-pond-ground-cut-5', Y.Geo.ribbon(road.geometry.coordinates, road.properties.width, .12)).v;
const top = (mesh, [x, z]) => { let best = null; for (let i = 0; i < mesh.length; i += 24) { const a = j => [mesh[i + j], mesh[i + j + 1], mesh[i + j + 2]], p = a(0), b = a(8), c = a(16), bx = b[0] - p[0], bz = b[2] - p[2], cx = c[0] - p[0], cz = c[2] - p[2], det = bx * cz - bz * cx; if (det >= -1e-8) continue; const u = ((x - p[0]) * cz - (z - p[2]) * cx) / det, w = ((z - p[2]) * bx - (x - p[0]) * bz) / det; if (u >= -1e-5 && w >= -1e-5 && u + w <= 1.00001) best = Math.max(best ?? -Infinity, p[1] + u * (b[1] - p[1]) + w * (c[1] - p[1])); } return best; };
return { ctx, Y, P, T, feature, v, rv, top }; };
test('West forecourt meets both flights and the planting wall at their original datum', () => { const { P, T, feature, v, top } = setup(), anchor = T.objectHeight(187, 130, 382); assert.equal(anchor, 4.43);
for (const u of [-14.7, -12.6, -8.75, -4.9, 0, 4.9, 8.75, 12.6, 14.7]) { assert.equal(top(v, P.world(u, 6.35)), null); assert.ok(Math.abs(top(v, P.world(u, 6.366)) - anchor) < .0001); }
for (const [x, z] of [...feature(422).geometry.coordinates[0], feature(422).properties.centre]) assert.equal(top(v, [x, z]), null); for (const u of [-17, 17]) assert.equal(top(v, P.world(u, 12)), null);
assert.equal(top(v, P.world(0, 20)), null); });
test('Each entrance connects to the mapped east curb with matching TIN triangles', () => { const { P, v, rv, top } = setup(); for (const u of [-13, -10, 8, 12]) {
let left = 19.2, right = 28; for (let i = 0; i < 28; i++) { const mid = (left + right) / 2; if (top(rv, P.world(u, mid)) === null) left = mid; else right = mid; }
assert.ok(right > 22 && right < 26); const inside = top(v, P.world(u, left - .001)), outside = top(rv, P.world(u, right + .001)); assert.ok(Number.isFinite(inside) && Number.isFinite(outside) && Math.abs(inside - outside) < .0001);
assert.equal(top(v, P.world(u, right + .005)), null); let previous = inside; for (let d = left - .03; d >= 6.37; d -= .1) { const y = top(v, P.world(u, d)); assert.ok(Number.isFinite(y) && Math.abs(previous - y) < .01); previous = y; } }
});
test('Both ground skins open only under the recessed stone bedding', () => { const { Y, P, T, feature, top } = setup(), g = new Y.Geo.Geometry(); g.quad([101, .02, 361], [101, .02, 402], [134, .02, 402], [134, .02, 361]);
for (const key of ['campus-land-pond-ground-cut-2', 'geographic-basemap-pond-ground-cut-1']) { const surface = T.warp(key, g).v; for (const u of [-12.5, 0, 12.5]) assert.equal(top(surface, P.world(u, 7)), null);
for (const u of [-16, 16]) assert.ok(Number.isFinite(top(surface, P.world(u, 7)))); assert.ok(Number.isFinite(top(surface, feature(422).properties.centre))); } });
test('The local recess preserves finished TIN faces near library tree 810500', () => { const { Y, P, T } = setup(), contours = H.readJSON('data/terrain-ground-faces.json');
const atTree = mesh => { const result = []; for (let i = 0; i < mesh.length; i += 24) { const xs = [mesh[i], mesh[i + 8], mesh[i + 16]], zs = [mesh[i + 2], mesh[i + 10], mesh[i + 18]]; if (Math.min(...xs) > 106.845 || Math.max(...xs) < 102.845 || Math.min(...zs) > 172.499 || Math.max(...zs) < 168.499) continue; result.push(...mesh.subarray(i, i + 24)); } return result; };
for (const key of ['campus-land-pond-ground-cut-2', 'geographic-basemap-pond-ground-cut-1']) { const source = contours[key], index = (key.startsWith('campus-land') ? 1080 : 812) * 3, g = new Y.Geo.Geometry();
g.tri(...source.triangles.slice(index, index + 3).map(id => [source.points[id * 2], source.y, source.points[id * 2 + 1]])); const corrected = atTree(T.warp(key, g).v); let original; delete Y.ZhihuaWestPaving;
try { original = atTree(T.warp(key, g).v); } finally { Y.ZhihuaWestPaving = P; }
assert.ok(original.length); assert.deepEqual(corrected, original); } });
test('A walker stands on the published stone under both entrances even below the former ground', () => { const { ctx, Y, P, T, v, top } = setup(); H.loadAppSlice(ctx);
const floors = []; for (let i = 0; i < v.length; i += 24) if (v[i + 4] >= .9) for (let j = i; j < i + 24; j += 8) floors.push(v[j], v[j + 1], v[j + 2]); const verge = P.world(-15, 8), [x, z] = verge;
floors.push(x - .2, 4, z - .2, x - .2, 4, z + .2, x + .2, 4, z + .2, x - .2, 4, z - .2, x + .2, 4, z + .2, x + .2, 4, z - .2); floors.crossingEnd = 0; T.registerDecks(floors);
const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: { nodes: [], edges: [] } });
for (const p of [[123.92299, 374.10163], [124.66123, 390.28481]]) { const stone = top(v, p); assert.ok(stone < T.walkHeight(...p) - .04); walker.position = p; assert.ok(Math.abs(walker.supportFloor() - stone) < .000002); }
assert.ok(Math.abs(walker.surface(...verge) - T.walkHeight(...verge) - .02) < .00001); }); }
