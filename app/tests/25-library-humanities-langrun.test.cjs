'use strict';
const { test, assert, fs, path, vm, crypto, zlib, ...H } = require('./helpers/vm-harness.cjs');
// === academic-yard-boundaries ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['data', 'math', 'geometry', 'footprints', 'visibility', 'm2b-monuments-pavilion', 'landscape-v42', 'm2c1-runtime-site', 'm2c1-runtime-core']);
const { AcademicYardBoundaries: yard } = ctx.YY, batches = new Map(); yard.emit({ add: (key, mesh, matrix, colour, meta) => batches.set(key, { mesh, matrix, colour, meta }) }); function contains(mesh, x, z) { const { v } = mesh;
for (let i = 0; i < v.length; i += 24) { const p = [0, 8, 16].map(offset => [v[i + offset], v[i + offset + 2]]); const sides = p.map(([a, b], k) => (p[(k + 1) % 3][0] - a) * (z - b) - (p[(k + 1) % 3][1] - b) * (x - a));
if (sides.every(v => v <= 1e-6) || sides.every(v => v >= -1e-6)) return true; }
return false; }
function crosses(a, b, c, d) { const side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0; }
test('both yards have independently graded grass, road shoulders and open gates', () => { for (const [name, centre, east, north, south, planting] of [['heren', [81.9713, 598.8548], [110, 596.42], [81.35, 578], [82.65, 620], [99, 612]],
['south', [87.812, 699.684], [115.4, 698.63], [87.2, 683.2], [89.35, 720.9], [99, 709]]]) { const mesh = part => batches.get('academic-yard-' + name + '-' + part).mesh;
for (const p of [centre, east, north, south]) assert.ok(contains(mesh('asphalt'), ...p), name + ' axis at ' + p); assert.ok(contains(mesh('grass'), ...planting)); assert.ok(!contains(mesh('asphalt'), ...planting));
assert.ok(contains(mesh('paving'), east[0], east[1] + 3.15)); assert.ok(!contains(mesh('grass'), ...centre)); assert.ok(!contains(mesh('paving'), 75, 652)); }
const grade = (x, z) => x * .012 - z * .006; for (const [key, { mesh }] of batches) { assert.ok(yard.handles(key)); const v = yard.shape(key, grade).v; assert.equal(v.length, mesh.v.length); for (let i = 0; i < v.length; i += 8) {
assert.ok(Math.abs(v[i + 1] - mesh.v[i + 1] - grade(v[i], v[i + 2])) < 1e-9); assert.ok(v.slice(i, i + 8).every(Number.isFinite)); } } });
test('verified short walls participate in walking while all mapped approaches stay clear', () => { const old = { source: 'existing-campus-perimeter', a: [0, 0], c: [0, 1] }, runs = yard.align([old]);
assert.strictEqual(runs[0], old); assert.equal(runs.length, 6); assert.strictEqual(yard.align(runs), runs); const approaches = [[[115.421, 595.933], [81.971, 598.855], [61.495, 600.508]],
[[81.202, 574.209], [81.971, 598.855], [82.748, 623.737]], [[121.376, 698.407], [87.812, 699.684], [66.649, 700.483]], [[86.992, 680.541], [87.812, 699.684], [89.665, 725.710]],
[[37.202, 738.668], [61.012, 738.013], [60.637, 726.077], [71.645, 725.377]], [[33.828, 653.926], [118.472, 651.428]]]; for (const { a, c } of yard.barriers) { for (const pts of approaches) {
for (let i = 1; i < pts.length; i++) assert.ok(!crosses(a, c, pts[i - 1], pts[i])); } }
assert.ok(yard.isWall('academic-yard-south-brick')); assert.ok(!yard.isWall('academic-yard-south-paving')); assert.ok(batches.has('academic-yard-south-plaque')); assert.ok(!batches.has('academic-yard-heren-plaque')); });
test('open brick cells and solid bases are actual geometry in both walls', () => { for (const [i, name] of ['heren', 'south'].entries()) {
const { a, c } = yard.barriers[i * 2], len = Math.hypot(c[0] - a[0], c[1] - a[1]), dx = (c[0] - a[0]) / len, dz = (c[1] - a[1]) / len; const v = batches.get('academic-yard-' + name + '-brick').mesh.v; const profile = { v: [] };
for (let k = 0; k < v.length; k += 24) { const triangle = [0, 8, 16].map(t => [(v[k + t] - a[0]) * dx + (v[k + t + 2] - a[1]) * dz, v[k + t + 1], -(v[k + t] - a[0]) * dz + (v[k + t + 2] - a[1]) * dx]);
if (triangle.every(p => Math.abs(p[2] - .145) < 1e-6)) { for (const [s, h] of triangle) profile.v.push(s, 0, h, 0, 0, 0, 0, 0); } }
const pitch = len / Math.round(len / (i ? .59 : .44)), mid = (i ? .69 : .62) + (i ? (1.74 - .69) / 3 : (1.72 - .62) / 4) * .5; assert.ok(!contains(profile, pitch * 2.5, mid));
assert.ok(contains(profile, pitch * 2.02, mid)); assert.ok(contains(profile, pitch * 2.5, .43)); } });
test('both mouths have facing jambs and the public cross street and west carriageway keep their surfaces', () => { for (const [index, axis] of [[0, [107.48, 596.72]], [2, [114.52, 698.64]]]) {
const a = yard.barriers[index].c, b = yard.barriers[index + 1].c; assert.ok(Math.hypot(...a.map((p, i) => (p + b[i]) / 2 - axis[i])) < .2); assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 4.8); }
const grass = batches.get('academic-yard-heren-grass').mesh, pavers = batches.get('academic-yard-heren-setts').mesh; for (const p of [[31.04, 594.90], [34.0, 653.92], [91, 652.18], [108, 650.86]]) {
assert.ok(!contains(grass, ...p)); assert.ok(!contains(pavers, ...p)); }
for (const p of [[108.2724, 565.5425], [108.4436, 568.3973]]) assert.ok(contains(pavers, ...p)); for (const p of [[92.33, 714.68], [71, 703]]) { assert.ok(!contains(batches.get('academic-yard-south-paving').mesh, ...p));
assert.ok(contains(batches.get('academic-yard-south-soil').mesh, ...p)); }
const edgeCounts = new Map(), v = grass.v; const key = p => p.map(n => n.toFixed(5)).join(','); for (let i = 0; i < v.length; i += 24) { const points = [0, 8, 16].map(k => [v[i + k], v[i + k + 1], v[i + k + 2]]);
for (let k = 0; k < 3; k++) { const a = points[k], b = points[(k + 1) % 3], x = (a[0] + b[0]) / 2, z = (a[2] + b[2]) / 2; if (x < 36.5 || x > 45 || z < 558 || z > 575) continue; const pair = [key(a), key(b)].sort().join('/');
edgeCounts.set(pair, (edgeCounts.get(pair) || 0) + 1); } }
for (const [id, p] of [[850472, [109.8, 563.5]], [815010, [108.2, 573]]]) { assert.deepEqual(Array.from(yard.treeRoots.get(id)), p);
assert.ok(!contains(pavers, ...p)); assert.ok(contains(batches.get('academic-yard-heren-soil').mesh, ...p)); }
assert.deepEqual(Array.from(yard.treeRoots.get(815503)), [83, 695]); assert.ok(contains(batches.get('academic-yard-south-grass').mesh, 83, 695)); assert.ok(!contains(batches.get('academic-yard-south-soil').mesh, 85.49, 697.70));
assert.ok(yard.isWalkSurface('academic-yard-heren-setts')); assert.ok(!yard.isWalkSurface('academic-yard-south-stone')); assert.ok(edgeCounts.size > 10); assert.ok([...edgeCounts.values()].every(n => n === 2)); });
test('historic courtyard lettering faces the street on the single photographed group plaque', () => { const key = 'academic-yard-south-inscription', v = batches.get(key).mesh.v;
const { a, c } = yard.barriers[2], length = Math.hypot(c[0] - a[0], c[1] - a[1]); const dx = (c[0] - a[0]) / length, dz = (c[1] - a[1]) / length; assert.ok(v.length > 2400); for (let i = 0; i < v.length; i += 8) {
const x = v[i] - c[0], z = v[i + 2] - c[1], s = dx * x + dz * z, normal = -dz * x + dx * z; assert.ok(s >= -1.60 && s <= -.67 && v[i + 1] >= .97 && v[i + 1] <= 1.54);
assert.ok(Math.abs(normal + .1865) < 1e-8 && v[i + 3] * dz - v[i + 5] * dx > .99); }
assert.ok(!yard.isWalkSurface(key) && !yard.isWall(key)); assert.ok(!batches.has('academic-yard-heren-inscription')); });
test('west gallery stepping stones retain grass joints and the two stands clear the path', () => { const setts = batches.get('academic-yard-heren-setts').mesh.v; const tops = { v: [] }; for (let i = 0; i < setts.length; i += 24) {
if (setts[i] < 54 && setts[i + 2] > 628 && setts[i + 4] > .99) tops.v.push(...setts.slice(i, i + 24)); }
assert.equal(tops.v.length, 12 * 2 * 24); const grass = batches.get('academic-yard-heren-grass').mesh; for (let i = 0; i < 12; i++) {
const centre = idx => [0, 8, 16, 40].reduce((p, k) => [p[0] + tops.v[idx * 48 + k] / 4, p[1] + tops.v[idx * 48 + k + 2] / 4], [0, 0]); const p = centre(i); assert.ok(contains(grass, ...p)); assert.ok(contains(tops, ...p)); if (i < 11) {
const q = centre(i + 1), joint = p.map((n, j) => (n + q[j]) / 2); assert.ok(contains(grass, ...joint)); assert.ok(!contains(tops, ...joint)); } }
H.loadScripts(ctx, ['teaching-courtyard']); const t = ctx.YY.CampusTerrain, plants = [], model = ctx.YY.TeachingCourtModel.bambooGeometry(); t.configure(H.readJSON('data/campus-relief.json')); yard.emit({ add(key, g, m, colour, props) {
if (!key.startsWith('heren-west-gallery-')) return; const row = new Float32Array(28); row.set(m); row.set(props, 20); t.place(key, row, new Float32Array(5), g); plants.push([key, g, row]); } }); assert.equal(plants.length, 46);
for (let i = 0; i < plants.length; i += 2) { const [, culms, row] = plants[i], [, leaves, paired] = plants[i + 1], x = row[12], z = row[14]; assert.strictEqual(culms, model.wood); assert.strictEqual(leaves, model.leaf);
assert.deepEqual(row.subarray(0, 16), paired.subarray(0, 16)); assert.ok(contains(grass, x, z)); assert.ok(!contains(tops, x, z)); assert.ok(Math.abs(row[13] - t.height(x, z) - .05) < 1e-5); } });
test('the entire width of both east entries meets the Wusi Road asphalt at its own grade', () => { const data = H.readJSON('data/campus.json'), road = data.features.find(f => f.properties.pickId === 31);
const roadway = ctx.YY.Geo.ribbon(road.geometry.coordinates, road.properties.width, .12); function top(mesh, x, z) { let best = -Infinity; for (let i = 0; i < mesh.v.length; i += 24) {
const v = mesh.v, ax = v[i], az = v[i + 2], bx = v[i + 8] - ax, bz = v[i + 10] - az, cx = v[i + 16] - ax, cz = v[i + 18] - az; const det = bx * cz - bz * cx; if (Math.abs(det) < 1e-10) continue;
const u = ((x - ax) * cz - (z - az) * cx) / det, w = ((z - az) * bx - (x - ax) * bz) / det; if (Math.min(u, w, 1 - u - w) >= -1e-8) best = Math.max(best, v[i + 1] + u * (v[i + 9] - v[i + 1]) + w * (v[i + 17] - v[i + 1])); }
return best; }
for (const [name, x0, z0] of [['heren', 115.42122, 595.933], ['south', 121.376, 698.407]]) { const asphalt = batches.get('academic-yard-' + name + '-asphalt').mesh, paving = batches.get('academic-yard-' + name + '-paving').mesh;
for (let k = -36; k <= 36; k++) { const z = z0 + k * .1; let west = x0 - 4, east = x0; for (let i = 0; i < 25; i++) { const x = (west + east) / 2; if (Number.isFinite(top(roadway, x, z))) east = x; else west = x; }
const approach = x => Math.max(top(asphalt, x, z), top(paving, x, z)); assert.ok(Math.abs(approach(west - .001) - .12) < .00015, name + ' road seam ' + z); assert.equal(approach(east + .001), -Infinity, name + ' clear carriageway ' + z); }
} });
test('footways meeting the two east gates give way to the Wusi Road surface', () => { const data = H.readJSON('data/campus.json'), T = ctx.YY.CampusTerrain; for (const id of [548, 661, 731]) {
const f = data.features.find(feature => feature.properties.pickId === id), coords = f.geometry.coordinates; const v = ctx.YY.Geo.ribbon(coords, f.properties.width, .12).v; let cut = Float32Array.from(v);
for (const rim of yard.streetCuts) cut = T.cutFootprint(cut, rim); const x = coords[0][0], z = coords[0][1], towards = id === 731 ? 1 : -1;
for (const d of [.1, .8, 1.9, 2.6]) assert.equal(contains({ v: cut }, x + towards * d, z), false, 'road overlap ' + id); assert.ok(contains({ v: cut }, x + towards * 5, z), 'retained footway ' + id); } });
test('the photographed street face above the south bronze plate has two coping courses', () => { function face(mesh, run, fromPier, y) { const dx = run.c[0] - run.a[0], dz = run.c[1] - run.a[1], length = Math.hypot(dx, dz);
const s = length - fromPier, v = mesh.v; let front = Infinity; for (let i = 0; i < v.length; i += 24) { const tri = [0, 8, 16].map(k => { const x = v[i + k] - run.a[0], z = v[i + k + 2] - run.a[1];
return [(x * dx + z * dz) / length, v[i + k + 1], (z * dx - x * dz) / length]; }); const [a, b, c] = tri, bs = b[0] - a[0], by = b[1] - a[1], cs = c[0] - a[0], cy = c[1] - a[1], det = bs * cy - by * cs; if (Math.abs(det) < 1e-9) continue;
const u = ((s - a[0]) * cy - (y - a[1]) * cs) / det, w = (bs * (y - a[1]) - by * (s - a[0])) / det; if (Math.min(u, w, 1 - u - w) >= -1e-8) front = Math.min(front, a[2] + u * (b[2] - a[2]) + w * (c[2] - a[2])); }
return Math.round(front * 1000); }
const mesh = batches.get('academic-yard-south-stone').mesh, wall = yard.barriers[2]; const levels = [1.751, 1.788, 1.816, 1.851], profile = (m, r, d) => levels.map(y => face(m, r, d, y));
for (const d of [.47, 1.14, 1.96]) assert.deepEqual(profile(mesh, wall, d), [-145, -184, -155, -202]); assert.deepEqual(profile(mesh, wall, 2.04), [-202, -202, -202, -202]);
assert.deepEqual(profile(mesh, yard.barriers[3], 1.14), [-202, -202, -202, -202]); for (const r of yard.barriers.slice(0, 2)) assert.deepEqual(profile(batches.get('academic-yard-heren-stone').mesh, r, 1.14), [-202, -202, -202, -202]);
assert.ok(profile(mesh, wall, .16).every(n => n < -202), 'gate pier projects beyond both lips'); assert.equal(face(mesh, wall, 1.14, 1.90), Infinity, 'cap height preserved');
assert.equal(face(mesh, wall, -.5, 1.80), Infinity, 'open gate beyond jamb'); }); }
// === academic-yard-walk ===
{ const env = H.createContext(); H.loadScripts(env, ['data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-core', 'm2c2-bake-late', 'walk-route-search', 'architecture-v30', 'landscape-v42',
'visibility', 'm2c1-runtime-site', 'm2c2-bake-mid', 'walk-network', 'm2c1-runtime-core']); const buildLocalNetwork = H.buildRawNetwork; H.loadAppSlice(env); const Y = env.YY, T = Y.CampusTerrain;
T.configure(H.readJSON('data/campus-relief.json'));
test('the two east gates connect six graded flights to their closed doors, leaving the west service passage blocked', () => {
const entry = require('../tools/walk-guides-central.cjs').academicYardWalk(Y), floors = [], obstacles = [], courts = new Map(); const roads = Y.CAMPUS.features.filter(f => f.properties.kind === 'road' && (
Y.WalkNetwork.academicEdgeOwner(f.properties.id) || f.properties.id === 'way/1158387129')); const refinements = new Map(); const collect = (key, g, rows) => {
for (let i = 0; i < rows.length; i += 28) rows[i + 13] += T.objectHeight(rows[i + 21], rows[i + 12], rows[i + 14]); entry.collect(key, () => g, rows, (id, t) => { if (!courts.has(id)) courts.set(id, []); courts.get(id).push(...t.flat());
}, (_id, t) => obstacles.push(...t.flat())); }; const add = (key, g, m, colour, props, uv = [0, 0, 1, 1]) => { const row = new Float32Array(28); row.set(m); row.set(props, 20);
if (!Y.HerenEastEntry.handles(key)) return collect(key, g, row); const group = refinements.get(key) || { g, rows: [] }; row.set(Y.M.color(colour), 16); row[19] = 1; row.set(uv, 24); group.rows.push(...row); refinements.set(key, group); };
for (const [id] of Y.WalkNetwork.academicDoors) { const builder = Object.assign(Object.create(Y.Builder.prototype), { e: { add }, cache: {}, origin: [0, 0, 0], rotation: 0, id, anim: 0, lettering() {} });
Y.Architecture30.render(builder, Y.CAMPUS.features.find(f => f.properties.pickId === id)); }
for (const [key, { g, rows }] of refinements) { const data = new Float32Array(rows), fit = Y.HerenEastEntry.fit(key, data, Y.Visibility.prepare(data, g), g); collect(key, g, fit?.data || data); }
for (const key of ['academic-yard-heren-grass', 'academic-yard-heren-setts']) { const v = Y.AcademicYardBoundaries.shape(key, T.height).v; for (let j = 0; j < v.length; j += 24) {
if (v[j + 4] > .8) for (const k of [0, 8, 16]) floors.push(v[j + k], v[j + k + 1], v[j + k + 2]); } }
floors.crossingEnd = 0; floors.courts = []; floors.obstacles = obstacles; floors.buildingPorches = entry.areas();
for (const [id, tris] of courts) { const start = floors.length / 3; floors.push(...tris); floors.courts.push([id, start, floors.length / 3]); }
assert.equal(floors.courts.length, 6); T.registerDecks(floors); const network = buildLocalNetwork(roads.map(f => ({ source: f.properties.id, w: f.properties.width, points: f.geometry.coordinates })));
const campus = { network, walkAccess: [], fenceRuns: Y.AcademicYardBoundaries.barriers }, w = Y.WalkNetwork.createWalker({ ...Y.CAMPUS, features: Y.CAMPUS.features.filter(f => roads.includes(f) || Y.WalkNetwork.academicDoors.has(f.properties.pickId)) }, campus);
const g = Y.WalkNetwork.walkingGraph(network); function walk(points) { w.position = points[0]; w.supportPoint = null; assert(w.allowed(w.position) && w.canStand(w.position)); const heights = new Set();
for (let i = 1; i < points.length; i++) { const a = points[i - 1], b = points[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .08); for (let j = 1; j <= n; j++) {
const q = a.map((v, k) => v + (b[k] - v) * j / n), h = w.supportFloor(); assert(w.tryStep(q), 'blocked at ' + q); assert(Math.abs(w.supportFloor() - h) <= .20, 'abrupt rise at ' + q); heights.add(w.supportFloor().toFixed(2)); } }
return heights; }
for (const [id, s] of Y.WalkNetwork.academicDoors) { const street = id === 9 || id === 10 || id === 13 ? [115.42122, 595.933] : [121.376, 698.407]; const place = Y.CAMPUS.features.find(f => f.properties.pickId === id);
const r = Y.CampusArrivals.has(id) ? Y.CampusArrivals.plan(campus, street, id) : Y.WalkNetwork.plan(campus, street, place.properties.centre); const end = r.points.at(-1), d = Math.hypot(end[0] - s.door[0], end[1] - s.door[1]);
assert(Math.hypot(...r.points[0].map((v, k) => v - street[k])) < .001, 'east street ' + id); assert(d > .4 && d < 1, 'landing ' + id); assert(walk(r.points).size >= 3); assert.equal(w.supportFloor(), T.courtFloor(id, ...end));
assert(walk([...r.points].reverse()).size >= 3); assert(!w.allowed(s.door) || !w.canStand(s.door), 'closed leaf ' + id); const departure = Y.WalkNetwork.plan(campus, place.properties.centre, street);
assert(Math.hypot(...departure.points[0].map((v, k) => v - end[k])) < .001); }
const curve = t => [46.45 + 6.64 * t, 634.15 * (1 - t) ** 3 + 3 * 631.62 * (1 - t) ** 2 * t + 3 * 630.16 * (1 - t) * t * t + 630.98 * t ** 3];
const stonePath = [[46.1, 634.45], ...Array.from({ length: 12 }, (_, i) => curve((i + .5) / 12)), [53.10, 631.02], [55.55, 630.975], [57.12, 630.883]]; walk(stonePath);
for (const [depth, offset] of [[2, .20], [1.40, .293333], [1.05, .386667], [.42, .481]]) { const p = [57.528 - depth * .9983, 630.859 + depth * .05822];
assert(Math.abs(w.surface(...p) - T.objectHeight(9, ...p) - offset) < .003, 'west gallery floor at ' + depth); }
assert(!w.allowed([57.58, 630.859]) || !w.canStand([57.58, 630.859]), 'closed west door'); assert(!w.canStand([53.07, 629.51]) || !w.allowed([53.07, 629.51]), 'west gallery column');
assert(!w.allowed([55.2, 625]), 'gallery outside photographed bay'); walk(stonePath.slice().reverse()); const closed = g.edges.find(e => e.source === 'way/1158387129' && e.points.some(p => Math.abs(p[1] - 726.077) < .001));
assert(closed); assert(!w.allowed([60.637, 726.077])); });
test('the four Humanities Court approaches reach the photographed exterior doors from their street junctions', () => { H.loadScripts(env, ['clusters/zone-01-legacy', 'clusters/zone-05-dorms-c', 'm2b-buildings-east-south']);
const entrance = require('../tools/walk-guides-central.cjs').humanitiesEntranceWalk(Y); const floors = [], courts = new Map(), walls = []; function add(key, geometry, matrix, color, props) {
if (!/^(087|091|095|120)-(base|porch|stair|south|east-central)/.test(key)) return; const row = new Float32Array(28); row.set(matrix); row.set(props, 20); const refined = entrance.fitGeometry(key, () => geometry, row);
entrance.fitRows(key, row); row[13] += T.objectHeight(row[21], row[12], row[14]); entrance.collect(key, () => refined || geometry, row, (id, tri) => { if (!courts.has(id)) courts.set(id, []); courts.get(id).push(...tri.flat());
}, (_id, tri) => walls.push(...tri.flat())); }
const ids = [296, 308, 312, 397]; for (const id of ids) {
const b = Object.assign(Object.create(Y.Builder.prototype), { e: { add }, cache: {}, origin: [0, 0, 0], rotation: 0, id, anim: 0, ctx: { save() {}, restore() {}, fillText() {}, fillRect() {}, clearRect() {} }, lettering() {} });
Y.Architecture30.render(b, Y.CAMPUS.features.find(f => f.properties.pickId === id)); }
floors.crossingEnd = 0; floors.obstacles = walls; floors.courts = []; floors.buildingPorches = entrance.areas(); for (const [id, tri] of courts) {
const first = floors.length / 3; floors.push(...tri); floors.courts.push([id, first, floors.length / 3]); }
T.registerDecks(floors); const roads = Y.CAMPUS.features.filter(f => Y.WalkNetwork.humanitiesDoors.has(f.properties.id) || f.properties.id === 'way/1151417002');
const network = buildLocalNetwork(roads.map(f => ({ source: f.properties.id, w: f.properties.width, points: f.geometry.coordinates })));
const campus = { network, walkAccess: [] }, g = Y.WalkNetwork.walkingGraph(network), walker = Y.WalkNetwork.createWalker({ ...Y.CAMPUS, features: Y.CAMPUS.features.filter(f => roads.includes(f) || ids.includes(f.properties.pickId)) }, campus);
for (const e of g.edges) { const s = Y.WalkNetwork.humanitiesDoors.get(e.source); if (!s) continue; const goal = s.point(0, s.stop), route = Y.CampusArrivals.plan(campus, e.points[0], s.id);
assert.deepEqual(Array.from(route.points.at(-1)), Array.from(goal)); assert.equal(route.arrivalKind, 'porch'); assert(!route.mapOnly); for (const points of [route.points, route.points.slice().reverse()]) {
walker.position = points[0]; walker.supportPoint = null; assert(walker.allowed(points[0]) && walker.canStand(points[0])); for (let i = 1; i < points.length; i++) {
const a = points[i - 1], b = points[i], count = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / .045); for (let j = 1; j <= count; j++) { const last = walker.supportFloor(), p = a.map((v, k) => v + (b[k] - v) * j / count);
assert(walker.tryStep(p), 'blocked at ' + s.id + ' ' + p); assert(Math.abs(walker.supportFloor() - last) < .20); } } }
const door = s.point(0, s.back + .01); assert(!walker.allowed(door) || !walker.canStand(door), 'closed door ' + s.id); }
assert(!walker.allowed([116.935, -474.983]), 'unverified north wall of the History wing'); const plaza = Y.HumanitiesCourt; for (const u of [-3.2, 2.05]) { let last; for (let d = 1.05; d < 23; d += .13) { const p = plaza.point(u, d);
if (!last) { walker.position = p; walker.supportPoint = null; assert(walker.allowed(p) && walker.canStand(p), 'plaza start ' + u); }
else assert(walker.tryStep(p), 'plaza side ' + u + ' at ' + d); assert(Math.abs(walker.supportFloor() - T.height(...p) - .12) < .001); last = p; } }
for (const [u, d] of [[4.77, 7.25], [-6.8, 21.45]]) { const p = plaza.point(u, d); assert(walker.surface(...p) < T.height(...p) + .10, 'lawn beyond the stone edging'); }
const centre = Y.WalkNetwork.humanitiesDoors.get('way/1151417005'); for (const u of [-2.53, 2.53]) assert(!walker.canStand(centre.point(u, .10)) || !walker.allowed(centre.point(u, .10)), 'inclined cheek'); }); }
// === boya-windows ===
{ const c = H.createContext(); H.loadScripts(c, ['math', 'geometry', 'visibility', 'm2c1-runtime-landmarks', 'site-fabric']); const Y = c.YY, mesh = Y.Geo.box(); function row(n, panel) { const r = new Float32Array(28), a = n * Math.PI / 4;
r.set(Y.M.transform([152 + 4 * Math.sin(a), panel ? 4.72 : 3.51, -71 + 4 * Math.cos(a)], [1.75, panel ? 2.66 : 3.22, .04], a));
r.set(Y.M.color(panel ? '#aaa390' : '#454d44'), 16); r[19] = 1; r[20] = panel ? 24 : 20; r[21] = 96; r[23] = panel ? .62 : .64; return r; }
const rows = new Float32Array(Array.from({ length: 8 }, (_, n) => Array.from(row(n, n % 2 === 1))).flat());
test('four oblique windows retain their sill, picking identity and deep glazing; the alternating doors remain byte-identical', () => { const before = rows.slice(), other = rows.slice(0, 28), s = Y.Visibility.prepare(rows, mesh);
assert.equal(Y.BoyaWindows.fit(other, mesh, null, null), null); const q = Y.SiteFabric.fitCourtyard('v30-box', rows, mesh);
assert.deepEqual(before, rows); assert.equal(q.count, 8); assert.deepEqual(q.spatial, Y.Visibility.prepare(q.data, mesh)); const instances = [];
Y.BoyaWindows.emit({ add(key, g, m, color, meta) { instances.push({ key, g, m, meta }); } }, rows); assert.equal(instances.length, 4); for (let n = 0; n < 8; n++) {
const i = n * 28, src = rows.subarray(i, i + 28), dst = q.data.subarray(i, i + 28); if (n % 2 === 0) { assert.deepEqual(src, dst); assert.deepEqual(q.spatial.subarray(n * 5, n * 5 + 5), s.subarray(n * 5, n * 5 + 5)); continue; }
const { key, g, m, meta } = instances[(n - 1) / 2]; assert.equal(key, 'boya-first-storey-lattice'); assert.equal(g, instances[0].g); assert.equal(meta[1], 96); assert.ok(Math.abs(m[13] - 1.39 / 2 - (src[13] - src[5] / 2)) < 1e-5);
assert.ok(Math.abs(dst[13] - m[13]) < 1e-5); assert.deepEqual(Array.from(dst.slice(19)), Array.from(src.slice(19))); assert.ok(Math.abs(Math.hypot(m[0], m[2]) - 1) < 1e-6); assert.ok(Math.abs(Math.hypot(dst[8], dst[10]) - .02) < 1e-6); }
});
test('six by five unobstructed pane centres, recessed reveals and a wider meeting stile', () => { let mesh; Y.BoyaWindows.emit({ add(k, g) { mesh = g; } }, rows); const v = mesh.v, front = []; for (let i = 0; i < v.length; i += 24) {
const t = [0, 8, 16].map(j => [v[i + j], v[i + j + 1], v[i + j + 2]]); if (t.every(p => Math.abs(p[2] - t[0][2]) < 1e-7)) front.push(t); }
const at = (x, y) => front.filter(t => { const cross = (p, q) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]); const e = t.map((p, i) => cross(p, t[(i + 1) % 3])); return Math.min(...e) >= -1e-8 || Math.max(...e) <= 1e-8;
}).map(t => t[0][2]); const w = 1.55 - .19, h = 1.39 - .20; for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++)
assert.deepEqual(at(-w / 2 + w * (i + .5) / 6, -h / 2 + h * (j + .5) / 5), []); assert.ok(at(.024, .11).includes(.060)); assert.ok(at(w / 6, .11).includes(.043));
assert.ok(at(.13, h * .1).includes(.030)); assert.ok(at(.76, 0).includes(.145)); }); }
// === fang-west-entrance ===
{ const env = H.createContext(); H.loadScripts(env, ['data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-core', 'm2c2-bake-late', 'walk-route-search',
'architecture-v30', 'landscape-v42', 'm2c1-runtime-core', 'm2b-buildings-west-central', 'm2c1-runtime-site', 'walk-network']); const build = H.buildRawNetwork; H.loadAppSlice(env);
const Y = env.YY, T = Y.CampusTerrain, F = Y.FangWestEntrance; T.configure(H.readJSON('data/campus-relief.json')); const same = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])) < .002;
test('the Wusi Road footway joins Fang Libangqin’s photographed west flight and stops outside the bronze leaves', () => {
const way = F.way, survey = way.geometry.coordinates, source = JSON.stringify(survey), building = Y.CAMPUS.features.find(f => f.properties.id === Y.Building040.id);
const local = Y.Building040.local(survey[1]); assert(Math.abs(local[1] - 35.7) > 3.9); assert(same(F.point(0, 0), Y.Building040.world(4.94, 35.7)));
const site = require('../tools/walk-guides-south.cjs').fangWestEntrance(Y), floor = [], walls = [], xyz = [], indices = []; const e = { add(key, g, m, color, props) {
const row = new Float32Array(28); row.set(m); row.set(props, 20); row[13] += T.objectHeight(props[1], m[12], m[14]);
site.collect(key, () => g, row, (id, t) => { assert.equal(id, 135); floor.push(...t.flat()); for (const p of t) { indices.push(xyz.length / 3); xyz.push(...p); } }, (id, t) => { assert.equal(id, 135); walls.push(...t.flat()); }); } };
const b = Object.assign(Object.create(Y.Builder.prototype), { e, cache: {}, origin: [0, 0, 0], rotation: 0, id: 135, anim: 0, lettering() {} }); Y.Building040.render(b, building);
assert.equal(floor.length, 8 * 9); floor.obstacles = walls; floor.courts = [[135, 0, floor.length / 3]]; floor.crossingEnd = 0; floor.buildingPorches = site.areas(); T.registerDecks(floor);
const graph = build([{ points: survey, w: way.properties.width, source: F.source }]), campus = { network: graph, walkAccess: [] };
const walk = Y.WalkNetwork.createWalker({ ...Y.CAMPUS, features: [building, way] }, campus), edge = Y.WalkNetwork.walkingGraph(graph).edges[0]; assert(same(edge.points[0], survey[0]) && same(edge.points.at(-1), F.stop));
assert(!same(F.paving.at(-1), F.stop)); assert.equal(JSON.stringify(survey), source); function travel(points) { walk.position = points[0]; walk.supportPoint = null; assert(walk.allowed(walk.position) && walk.canStand(walk.position));
let maxRise = 0; for (let i = 1; i < points.length; i++) { const a = points[i - 1], b = points[i], n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / .06); for (let j = 1; j <= n; j++) {
const p = a.map((v, k) => v + (b[k] - v) * j / n), h = walk.supportFloor(); assert(walk.tryStep(p), 'obstructed at ' + p); maxRise = Math.max(maxRise, Math.abs(walk.supportFloor() - h)); } }
assert(maxRise > .1 && maxRise < .2, 'max step ' + maxRise); }
const route = Y.WalkNetwork.plan(campus, survey[0], building.properties.centre); travel(route.points); assert.equal(walk.supportFloor(), T.courtFloor(135, ...F.stop)); travel(route.points.slice().reverse());
const datum = T.objectHeight(135, ...F.stop); for (const [d, h] of [[1.42, .126], [1.02, .252], [.62, .378], [-1.55, .38]]) assert(Math.abs(walk.surface(...F.point(0, d)) - datum - h) < .001);
assert(T.wallHits(...F.point(0, -2.055), datum + .7, datum + 1.7, .22), 'bronze meeting stile is registered');
for (const p of [F.point(0, -2.07), F.point(3.1, -.02), F.point(6.2, -1.02)]) assert(!walk.canStand(p) || !walk.allowed(p), 'closed surface ' + p); const guides = site.guides(graph, { points: xyz, courts: new Map([[135, indices]]) });
assert(guides[0]?.length > 18); assert(guides[0].every(Number.isFinite)); const top = guides[0].filter((v, i) => i % 3 === 1 && Math.abs(v - datum - .38) < .001);
assert(top.length >= 3, 'the route highlight continues onto the finished landing'); }); }
// === fang-west-pier-details ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['data', 'math', 'geometry', 'footprints', 'visibility', 'models', 'm2c1-bake-core', 'architecture-v30',
'm2b-buildings-west-central', 'm2c1-runtime-site', 'm2b-signs-inscriptions', 'm2c1-runtime-signs']); const Y = ctx.YY, F = Y.FangWestPierDetails, geometry = Y.Geo.box(), owner = 135;
const rows = new Map(), building = Y.CAMPUS.features.find(f => f.properties.pickId === owner); const b = Object.assign(Object.create(Y.Builder.prototype), { e: { add(key, geo, m, c, meta) { if (!rows.has(key)) rows.set(key, []);
rows.get(key).push(...m, ...Y.M.color(c), 1, ...meta, 0, 0, 1, 1); } }, cache: {}, origin: [0, 0, 0], rotation: 0, id: owner, anim: 0, lettering() {} }); Y.Building040.render(b, building);
const near = (a, b, tol = .001) => assert(Math.abs(a - b) < tol, a + ' compared with ' + b); function fit(key) { const source = Float32Array.from(rows.get(key)), spatial = Y.Visibility.prepare(source, geometry);
const fitted = F.fit(key, source, spatial, geometry); assert(fitted && fitted.count === source.length / 28 + (key === '040-west-portico-box' ? 2 : 0)); assert.equal(F.fit(key, fitted.data, fitted.spatial, geometry), null);
return { source, data: fitted.data }; }
test('the two photographed west piers widen to 1.56 m and flank the opening used by the walker', () => { const { source, data } = fit('040-west-portico-box'), centres = [];
const before = Array.from({ length: source.length / 28 }, (_, n) => source.slice(n * 28, n * 28 + 28)); const after = Array.from({ length: data.length / 28 }, (_, n) => data.slice(n * 28, n * 28 + 28));
const wide = r => Math.hypot(r[0], r[2]); for (const row of after.filter(r => Math.abs(r[5] - 3.93) < .001)) { const old = before.find(r => Math.hypot(r[12] - row[12], r[14] - row[14]) < .001 && Math.abs(wide(r) - .68) < .001);
assert(old); assert.equal(row[20], 18); near(wide(old), .68); near(wide(row), 1.56); near(row[13] - row[5] / 2, old[13] - old[5] / 2); near(Math.hypot(row[8], row[10]), .72); centres.push(Array.from(row.slice(12, 15))); }
const beams = after.filter(r => Math.abs(r[5] - .36) < .001); assert.deepEqual(beams.map(r => +wide(r).toFixed(2)), [2.62, 4.64, 2.62]);
assert.equal(before.filter(r => after.some(t => t.every((n, i) => n === r[i]))).length, before.length - 3); assert.equal(centres.length, 2); near(Math.hypot(...centres[0].map((v, i) => v - centres[1][i])) - 1.56, 4.64);
const ring = Y.FangWestEntrance.area.ring; near(Math.hypot(ring[1][0] - ring[0][0], ring[1][1] - ring[0][1]), 4.64); const fascia = fit('040-west-portico-040-sign-fascia-box').data; near(Math.hypot(fascia[0], fascia[2]), 4.64);
for (const key of rows.keys()) if (key !== '040-west-portico-box' && !key.includes('sign-fascia') && !key.includes('lanterns')) assert.equal(F.handles(key), false, key);
const foreign = source.slice(); for (let i = 21; i < foreign.length; i += 28) foreign[i] = 136; assert.equal(F.fit('040-west-portico-box', foreign, Y.Visibility.prepare(foreign, geometry), geometry), null); });
test('both existing lanterns clear the six signed boards and stay seated on the brick piers', () => { const { source, data } = fit('040-west-portico-040-lanterns-box'); assert.equal(data.length, 16 * 28); let low = Infinity;
for (let i = 0; i < data.length; i += 28) { assert.deepEqual(data.slice(i, i + 12), source.slice(i, i + 12)); assert.deepEqual(data.slice(i + 15, i + 28), source.slice(i + 15, i + 28));
near(data[i + 13] - source[i + 13], .75); low = Math.min(low, data[i + 13] - data[i + 5] / 2); }
const mounts = []; for (let i = 0; i < data.length; i += 28) { if (Math.abs(data[i + 5] - .57) > .001) continue; const u = Y.Building040.local([data[i + 12], data[i + 14]])[0], depth = 4.94 - u;
const rear = depth - Math.hypot(data[i + 8], data[i + 10]) / 2; assert(rear < .34 && rear > .33); assert(data[i + 13] + data[i + 5] / 2 < 3.93); mounts.push(rear); }
assert.equal(mounts.length, 2); const byKey = new Map(); F.emit({ add(key, g, m, color, meta) { assert.equal(meta[1], owner); if (!byKey.has(key)) byKey.set(key, []); byKey.get(key).push({ g, m, color }); } });
const red = byKey.get('academic-entrance-fang-pier-red-boards'), gold = byKey.get('academic-entrance-fang-pier-brass-boards'); assert.equal(red.length, 3); assert.equal(gold.length, 3); const plate = (r, x, w, top) => {
const m = r.m, p = Y.FangWestEntrance.point(x, .34 + Math.hypot(m[8], m[10]) / 2); near(m[12], p[0]); near(m[14], p[1]); near(Math.hypot(m[0], m[2]), w); near(m[13] + m[5] / 2, top); assert(low - top > .28); };
[-3.54, -3.10, -2.66].forEach((x, i) => plate(red[i], x, .36, 2.73)); plate(gold[0], 3.10, .88, 2.77); plate(gold[1], 2.72, .66, 1.795); plate(gold[2], 3.48, .66, 1.795); for (const name of ['gold-lettering', 'dark-lettering']) {
const [ink] = byKey.get('academic-entrance-fang-pier-' + name); assert(ink.g.v.length > 240); for (let i = 0; i < ink.g.v.length; i += 8) {
const [x, y, z, nx, ny, nz] = ink.g.v.slice(i, i + 6); assert(z > .357 && nz > .99 && Math.abs(nx) + Math.abs(ny) < .001); const within = (name === 'gold-lettering' ? red : gold.slice(0, 2)).some(({ m }) => {
const v = Y.Building040.local([m[12], m[14]])[1] - 35.7; return Math.abs(x - v) < Math.hypot(m[0], m[2]) / 2 + .001 && Math.abs(y - m[13]) < m[5] / 2 + .001; }); assert(within, 'observed strokes remain on the sourced boards'); } } }); }
// === langrun-porch-walk ===
{ const env = H.createContext(); H.loadScripts(env, ['data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-core', 'architecture-v30', 'landscape-v42', 'm2c1-runtime-core', 'walk-network']); H.loadAppSlice(env);
const Y = env.YY, T = Y.CampusTerrain, packet = 'assets/runtime-v46/scene/relief-walkways.json'; T.configure(H.readJSON('data/campus-relief.json')); delete Y.ScienceOneWestFront;
const feature = Y.CAMPUS.features.find(f => f.properties.pickId === 374); const frame = [-49.02053175, -473.277144], rotation = .13877714828431534, c = Math.cos(rotation), s = Math.sin(rotation); function porch(side, depth) {
const x = side - .2115498579095363; return [frame[0] + x * c + depth * s, frame[1] - x * s + depth * c]; }
const graph = { nodes: [{}, {}], edges: [{ a: 0, b: 1, points: [porch(-4, 8), porch(4, 8)], w: 2 }] }; function walkTo(w, target) {
const [x, z] = w.position, dx = target[0] - x, dz = target[1] - z, d = Math.hypot(dx, dz), n = Math.ceil(d / .024); w.yaw = Math.atan2(dx, -dz); const feet = [];
for (let i = 0; i < n; i++) { w.move(1, 0, d / n / 2.1); const p = w.position; feet.push(w.supportHeight()); assert(w.allowed(p)); }
return feet; }
test('the Langrun south range porch admits all three rendered treads, stopping at its interior and side walls', { skip: !fs.existsSync(path.join(H.APP, packet)) }, () => {
T.registerDecks(H.readJSON(packet)); assert(T.hasCourt(374), 'the baked stairs are present'); const w = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: graph });
const field = porch(0, 8), top = porch(0, 4.105), wall = porch(0, 3.3), stairs = [.46903284, .64806566, .82709855]; assert(Y.Footprints.inside(top, feature.geometry), 'the old footprint overlaps the entrance');
assert(w.enterNearby(field)); const up = walkTo(w, top); assert(Math.hypot(w.position[0] - top[0], w.position[1] - top[1]) < .001); for (const [i, d] of [4.64, 4.29, 4.105].entries()) {
assert(Math.abs(T.courtFloor(374, ...porch(0, d)) - stairs[i]) < .0001); assert(up.some(y => Math.abs(y - stairs[i]) < .0001)); }
walkTo(w, wall); assert(Math.hypot(w.position[0] - wall[0], w.position[1] - wall[1]) > .74); for (const side of [-2.1, 2.1]) assert(!w.allowed(porch(side, 4.05))); const down = walkTo(w, field);
for (const y of stairs) assert(down.some(h => Math.abs(h - y) < .0001)); assert(Math.hypot(w.position[0] - field[0], w.position[1] - field[1]) < .001); });
test('an older walking packet keeps the solid geographic envelope', () => { T.registerDecks([]); const w = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: graph });
assert(!T.hasCourt(374)); assert(!w.allowed(porch(0, 4.105))); assert(w.allowed(porch(0, 8))); });
test('Wanzhong visitors reach the ground-floor gallery from the west, with timber columns and closed doors stopping the body', { skip: !fs.existsSync(path.join(H.APP, packet)) }, () => {
T.registerDecks(H.readJSON(packet)); assert(T.hasCourt(345)); const outer = [28.649925, -559.746094], inner = [29.285480, -559.821411], length = Math.hypot(inner[0] - outer[0], inner[1] - outer[1]);
const ux = (inner[0] - outer[0]) / length, uz = (inner[1] - outer[1]) / length; const point = (side, d) => [outer[0] + ux * d - uz * side, outer[1] + uz * d + ux * side];
const make = () => Y.WalkNetwork.createWalker(Y.CAMPUS, { network: { nodes: [{}, {}], edges: [{ a: 0, b: 1, points: [point(-5, -5), point(5, -5)], w: 2 }] } }); const stairs = [.41, .58, .75, .92], landing = point(0, 1.98);
for (const [j, d] of [0, .32, .64, 1.98].entries()) assert(Math.abs(T.courtFloor(345, ...point(0, d)) - stairs[j]) < .0001);
assert.equal(T.courtFloor(345, ...point(4, .32)), null, 'the narrow stone flight leaves the adjacent courtyard open'); assert.equal(T.courtFloor(345, ...point(0, 4)), null, 'the interior is outside the gallery');
for (const offset of [-2.6, 0, 2.6]) { const w = make(), from = point(offset, -5); assert(w.enterNearby(from)); const up = walkTo(w, landing); assert(Math.hypot(w.position[0] - landing[0], w.position[1] - landing[1]) < .001);
const door = point(0, 3.45); walkTo(w, door); assert(Math.hypot(w.position[0] - door[0], w.position[1] - door[1]) > 1.1); const down = walkTo(w, from);
for (const track of [up, down]) for (const y of stairs) assert(track.some(h => Math.abs(h - y) < .0001)); assert(Math.hypot(w.position[0] - from[0], w.position[1] - from[1]) < .001); }
for (const side of [-1, 1]) { const w = make(); assert(w.enterNearby(point(0, -5))); walkTo(w, point(0, 1.42)); const behindColumn = point(side * 2.6, 1.42); walkTo(w, behindColumn);
const gap = Math.hypot(w.position[0] - behindColumn[0], w.position[1] - behindColumn[1]); assert(gap > 1 && gap < 1.3, 'a real front column blocks crossing the gallery'); } }); }
// === library-lane-arrivals ===
{ const packet = path.join(H.APP, 'assets/runtime-v46/scene/relief-walkways.json'); const env = H.createContext(); H.loadScripts(env, ['data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-core', 'm2c2-bake-late',
'architecture-v30', 'landscape-v42', 'm2c1-runtime-site', 'm2c1-runtime-core', 'walk-network']); H.loadAppSlice(env); const Y = env.YY, terrain = Y.CampusTerrain, network = Y.WalkNetwork;
terrain.configure(H.readJSON('data/campus-relief.json')); const sites = [{ way: 'way/1165051997', owner: 224, mapped: [-53.915, 65.199], pavingEnd: [-53.85819, 68.69390], stop: [-53.8620, 68.46] },
{ way: 'way/1165051998', owner: 1, mapped: [-47.442, 113.066], pavingEnd: [-47.68528, 107.29912], stop: [-47.70001, 106.95] }]; const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); function graphFor(site, reverse = false) {
const way = Y.CAMPUS.features.find(f => f.properties.id === site.way); const points = Array.from(way.geometry.coordinates); if (reverse) points.reverse(); const length = distance(...points);
return { way, graph: { nodes: points.map((p, id) => ({ id, p, links: [{ edge: 0, to: 1 - id, cost: length }] })), edges: [{ id: 0, a: 0, b: 1, points, source: site.way, length, w: 2 }] } }; }
function cap(vertices, first) { const a = first ? 0 : 8, b = first ? 40 : 16; return [(vertices[a] + vertices[b]) / 2, (vertices[a + 2] + vertices[b + 2]) / 2]; }
test('the facing library arrivals keep their lane junctions and fit both orientations of the graph, paving and highlights', () => { for (const site of sites) for (const reverse of [false, true]) {
const { graph, way } = graphFor(site, reverse), fitted = network.walkingGraph(graph); const edge = fitted.edges[0], end = reverse ? 0 : 1; assert(distance(graph.edges[0].points[end], site.mapped) < .00001);
assert.equal(edge.points[1 - end], graph.edges[0].points[1 - end]); assert(distance(edge.points[end], site.stop) < .00001); assert.equal(fitted.nodes[end].p, edge.points[end]);
assert.equal(fitted.nodes[end].links[0].cost, distance(...edge.points)); const guide = network.footwayGuide(Y.Geo.ribbon(graph.edges[0].points, 1.8, .32)); assert(distance(cap(guide.v, reverse), site.stop) < .001);
const old = Float32Array.from(Y.Geo.ribbon(way.geometry.coordinates, way.properties.width, .12).v); assert(distance(cap(network.fitPavedWays(old), false), site.pavingEnd) < .001); } });
test('the outdoor walks reach both thresholds and return while stationary glass and north-wing masonry still block entry', { skip: !fs.existsSync(packet) }, () => { terrain.registerDecks(JSON.parse(fs.readFileSync(packet)));
for (const site of sites) { const { graph } = graphFor(site), [a, b] = network.walkingGraph(graph).edges[0].points; const w = network.createWalker(Y.CAMPUS, { network: graph }); w.position = Array.from(a); const walk = (start, end) => {
const steps = Math.ceil(distance(start, end) / .05); for (let i = 1; i <= steps; i++) { const p = start.map((v, k) => v + (end[k] - v) * i / steps); assert(w.tryStep(p), site.way + ' failed at ' + p); } }; walk(a, b);
assert(Math.abs(w.supportFloor() - w.surface(...b)) < .001); if (site.owner === 224) { assert(terrain.wallHits(-53.8866, 66.9449, w.supportFloor() + .23, w.supportFloor() + 1.68, .22)); assert(!w.tryStep([-53.8866, 66.9449])); } else {
assert(!w.clear([-47.6965, 107.033], .28)); assert(!w.tryStep([-47.6965, 107.033])); }
assert(!w.allowed(site.mapped)); walk(b, a); } });
test('the guide follows the exposed road until the sloped stone rises through it, including both rounded caps', () => { const compile = require('../tools/walk-guides-central.cjs').libraryTeachingEntranceGuides.ancientBooks;
const edge = { id: 1569, source: sites[0].way, points: [[-53.608, 84.086], sites[0].stop] }; const flat = { Geo: Y.Geo, Landscape42: { warp: g => g }, CampusTerrain: { warp: (_, g) => g }, WalkNetwork: { walkingGraph: g => g } };
const [a, b] = edge.points, ux = (b[0] - a[0]) / distance(a, b), uz = (b[1] - a[1]) / distance(a, b); const point = (t, side) => [a[0] + t * (b[0] - a[0]) - uz * side, -.08 + .60 * t, a[1] + t * (b[1] - a[1]) + ux * side];
const stone = [point(-.1, -2), point(1.1, -2), point(1.1, 2), point(-.1, 2)].flat(); const guides = compile(flat, { edges: [edge] }, { points: stone, paving: [0, 1, 2, 0, 2, 3] });
terrain.registerDecks({ version: 2, tileSize: 32, tiles: [], bridgeGuides: guides }); for (let k = 0; k <= 100; k++) { const t = k / 100, [x, y, z] = point(t, 0), h = Y.BridgeGuides.floor(1569, x, z);
assert(h != null && Math.abs(h - Math.max(.12, y)) < .000003); } }); }
// === meng-west-entrance ===
{ const env = H.createContext(); H.loadScripts(env, ['data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-core', 'm2c2-bake-late', 'walk-route-search',
'architecture-v30', 'landscape-v42', 'm2c1-runtime-core', 'visibility', 'm2b-signs-inscriptions', 'm2b-buildings-west-central', 'm2c1-runtime-site', 'walk-network']); const build = H.buildRawNetwork; H.loadAppSlice(env);
const Y = env.YY, T = Y.CampusTerrain, site = Y.MengWestEntrance; T.configure(H.readJSON('data/campus-relief.json'));
test('the three west porch bays of Meng Minwei share the photographed flight and stop outside the red-framed glazing', () => {
const place = Y.CAMPUS.features.find(f => f.properties.pickId === site.owner), survey = site.way.geometry.coordinates; assert(Math.abs(Y.Building041.local(survey[1])[1] - 35.5) > 6);
const entry = require('../tools/walk-guides-south.cjs').mengWestEntrance(Y), walls = [], stone = [], indices = []; function add(key, mesh, m, color, props) { if (!key.startsWith('041-west-portico-')) return;
const row = new Float32Array(28); row.set(m); row.set(props, 20); const pier = Y.AcademicFacadeInscriptions.mengPiers.fit(key, row, null, mesh); const rows = pier?.data || row; entry.fitRows(key, rows);
for (let i = 0; i < rows.length; i += 28) rows[i + 13] += T.objectHeight(site.owner, rows[i + 12], rows[i + 14]); entry.collect(key, () => mesh, rows, (id, tri) => { assert.equal(id, 136);
for (const p of tri) { indices.push(stone.length / 3); stone.push(...p); } }, (id, tri) => walls.push(...tri.flat())); }
const builder = Object.assign(Object.create(Y.Builder.prototype), { e: { add }, cache: {}, origin: [0, 0, 0], rotation: 0, id: 136, anim: 0, lettering() {} }); Y.Building041.render(builder, place, () => {});
assert.equal(stone.length, 8 * 9); const raw = Y.Geo.ribbon(survey, 2, .12), paving = T.warp('footpaths-pond-ground-cut-6', { v: Float32Array.from(raw.v) }).v, deck = [];
for (let i = 0; i < paving.length; i += 8) deck.push(paving[i], paving[i + 1], paving[i + 2]); function layers(flat, p) { let count = 0; for (let i = 0; i < flat.length; i += 9) { const [x, , z, bx, , bz, cx, , cz] = flat.slice(i, i + 9);
const dx = bx - x, dz = bz - z, ex = cx - x, ez = cz - z, det = dx * ez - dz * ex; if (Math.abs(det) < 1e-9) continue; const u = ((p[0] - x) * ez - (p[1] - z) * ex) / det, v = (dx * (p[1] - z) - dz * (p[0] - x)) / det;
if (u > 1e-6 && v > 1e-6 && u + v < 1 - 1e-6) count++; }
return count; }
for (const a of [-7.73, -1.05, .67, 6.49]) assert.equal(layers(deck, site.point(a, 2.46)), 1, 'apron has one surface'); assert.equal(layers(deck, [137.48, 697.86]), 0, 'former wall-pointing final approach has been removed');
assert.equal(layers(stone, site.point(.51, .38)), 1, 'landing meets the top stone without lapping it');
const first = deck.length / 3; deck.push(...stone); deck.crossingEnd = 0; deck.courts = [[136, first, deck.length / 3]]; deck.obstacles = walls; deck.buildingPorches = entry.areas(); T.registerDecks(deck);
const graph = build([{ source: site.source, points: survey, w: 2 }]), campus = { network: graph, walkAccess: [] }; const w = Y.WalkNetwork.createWalker({ ...Y.CAMPUS, features: [place, site.way] }, campus); function walk(line) {
w.position = line[0]; w.supportPoint = null; assert(w.allowed(w.position) && w.canStand(w.position)); for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i], n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / .043);
for (let j = 1; j <= n; j++) { const p = a.map((v, k) => v + (b[k] - v) * j / n), last = w.supportFloor(); assert(w.tryStep(p), 'blocked at ' + p); assert(Math.abs(w.supportFloor() - last) < .16); } } }
const named = Y.WalkNetwork.plan(campus, survey[0], place.properties.centre); assert(!named.mapOnly); assert.deepEqual(Array.from(named.points.at(-1)), Array.from(site.stop));
const lines = [named.points, ...[-5.5, 0, 5.5].map(a => [site.point(a, 2.6), site.point(a, -1.7)])]; for (const line of lines) { walk(line); walk(line.slice().reverse()); }
const datum = T.objectHeight(site.owner, ...site.stop); for (const [d, lift] of [[1.6, .15], [1.1, .30], [.60, .45], [-1, .45]]) assert(Math.abs(w.surface(...site.point(0, d)) - datum - lift) < .001);
for (const a of [-7.2, -4.36, -3.6, -2.84, 2.84, 3.6, 4.36, 7.2]) assert(!w.canStand(site.point(a, 0)) || !w.allowed(site.point(a, 0)), 'solid pier ' + a);
for (const a of [-5.58, 0, 5.58]) assert(!w.canStand(site.point(a, -2.39)) || !w.allowed(site.point(a, -2.39)), 'closed rear glass ' + a); const innerCaps = [];
for (let i = 0; i < walls.length; i += 9) if ([1, 4, 7].every(k => Math.abs(walls[i + k] - datum - .52) < .001)) innerCaps.push(walls.slice(i, i + 9));
assert.equal(innerCaps.length, 4, 'both low stone feet supply their complete blocking caps'); const guide = entry.guides(graph, { points: stone, courts: new Map([[136, indices]]) })[0];
assert(guide.some((v, i) => i % 3 === 1 && Math.abs(v - datum - .45) < .001)); for (const a of [-8.29, -2.12, .51, 7.95]) {
const p = site.point(a, 2.56), h = T.walkFloor(...p, false); assert(Math.abs(h - T.height(...p) - .12) < .001, 'rendered apron ' + a); } }); }
// === qiu-north-facade ===
{ function load() { const scope = H.createContext(); H.loadScripts(scope, ['math', 'geometry', 'visibility', 'm2c2-runtime-offline-west', 'm2c2-runtime-live-east']); return scope.YY; }
const close = (a, b, tol = 1e-5) => assert.ok(Math.abs(a - b) < tol, `${a} vs ${b}`);
test('eight metal bays open to the stone through both the blades and their backing', () => { const Y = load(), facade = Y.QiuNorthFacade, cube = Y.Geo.box(), blade = 'v30-qiu36-front-louver', back = 'v30-qiu36-louver-shadow';
assert.equal(facade.louverGeometry('v30-qiu36-entry-glazing'), null); const shape = facade.louverGeometry(blade); assert.equal(shape, facade.louverGeometry(back)); assert.equal(shape.v.length, cube.v.length * 8); const spans = [];
for (let off = 0; off < shape.v.length; off += cube.v.length) { const x = []; for (let i = 0; i < cube.v.length; i += 8) { x.push(shape.v[off + i]);
assert.deepEqual(Array.from(shape.v.slice(off + i + 1, off + i + 8)), Array.from(cube.v.slice(i + 1, i + 8))); }
spans.push([Math.min(...x), Math.max(...x)]); }
close(spans[0][0], -.5); close(spans.at(-1)[1], .5); for (let i = 1; i < spans.length; i++) close((spans[i][0] - spans[i - 1][1]) / (spans[i][0] - spans[i - 1][0]), .12);
const row = new Float32Array(28); row.set(Y.M.transform([431, 17.7, 481], [49, 3, .1], 0)); row.set([20, 40, 0, 1.22], 20); for (const key of [blade, back]) { const f = Y.QiuNorthSteps.fit(key, row, cube); assert.equal(f.geometry, shape);
assert.deepEqual(f.spatial, Y.Visibility.prepare(f.data, cube)); } });
test('glass fills keep the same envelope, with independent 24-light and three-course divisions', () => { const Y = load(), rows = [];
Y.QiuNorthFacade.upperGlass((key, x, s, y, w, h, d, c, mat) => rows.push({ key, x, s, y, w, h, d, c, mat }), 26.35); const panes = rows.filter(r => r.mat === 28), bars = rows.filter(r => r.mat === 37);
assert.equal(new Set(rows.map(r => r.key)).size, 2); assert.equal(panes.length, 4); assert.equal(bars.length, 36); close(panes.reduce((area, p) => area + p.w * p.h, 0), 46 * 4.74); for (let i = 0; i < panes.length; i++) {
const a = panes[i]; close(a.s, 26.34); close(a.d, .14); for (const b of panes.slice(i + 1)) assert.ok(Math.abs(a.x - b.x) >= (a.w + b.w) / 2 - 1e-8 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2 - 1e-8); }
assert.equal(bars.filter(r => r.h === 4.74).length, 23); const centre = panes.find(r => r.c === '#445d66'); close(centre.w / 46, 20 / 24); close(centre.h / 4.74, .59);
const lips = bars.filter(r => r.d === .20); assert.equal(lips.length, 4); for (let i = 1; i < lips.length; i++) close(lips[i].y - lips[i - 1].y, centre.h / 3); const captured = [];
Y.QiuNorthSteps.emit({ add(k, g, m, c, meta) { if (k.startsWith('qiu-north-glaz') || k === 'qiu-north-upper-glass') captured.push([k, meta[1]]); } }); assert.equal(captured.length, rows.length); assert.ok(captured.every(r => r[1] === 40));
});
test('nine cantilever girders and the shallow canopy follow the paired-door bank', () => { const Y = load(), stairs = Y.QiuNorthSteps, cube = Y.Geo.box(), toe = stairs.point(0, 0), along = stairs.point(1, 0);
function across(rows, i) { return (rows[i + 12] - toe[0]) * (along[0] - toe[0]) + (rows[i + 14] - toe[1]) * (along[1] - toe[1]); }
const dx = -.9989083, dz = .0467147, lateral = 47.43367 / 60, centre = [431.11862, 481.26999]; function row(x, width, height, depth, tier, mat = 37, owner = 40, y = 11.65) {
const r = new Float32Array(28); r.set([dx * width * lateral, 0, dz * width * lateral, 0, 0, height, 0, 0, -dz * depth, 0, dx * depth, 0,
centre[0] + dx * lateral * x, y, centre[1] + dz * lateral * x, 1]); r.set([mat, owner, 0, tier], 20); return r; }
const all = rows => Float32Array.from(rows.flatMap(r => Array.from(r))); const original = all(Array.from({ length: 13 }, (_, i) => row(-30 + 5 * i, .15, .24, 5.1, 1.18)));
const fit = stairs.fit('v30-qiu36-canopy-rib', original, cube), m = fit.data; assert.equal(fit.count, 9); assert.deepEqual(fit.spatial, Y.Visibility.prepare(m, fit.geometry));
const stations = Array.from({ length: 9 }, (_, i) => across(m, i * 28)); for (let i = 0; i < 9; i++) close(stations[i], (4 - i) * 46 * 16 / 24 * 60 / 61 / 8, .0001);
const v = fit.geometry.v, minEnd = z => Math.min(...v.filter((_, i) => i % 8 === 1 && v[i + 1] === z)); assert.ok(minEnd(-.5) < minEnd(.5)); close(m[13], 9.90 - .28); close(m[5], .24);
const tie = row(20, .09, .1, .08, 1.2), railing = row(5, .09, .24, .08, 1), bystander = row(-7, .09, .24, .08, 1.2, 37, 41); const shared = stairs.fit('v30-cyl8_1', all([bystander, tie, railing]), cube);
assert.equal(shared.count, 2); assert.deepEqual(shared.data.slice(0, 28), bystander); assert.equal(stairs.collisionPart('v30-cyl8_1', shared.data, 28), 'wall'); assert.deepEqual(shared.spatial, Y.Visibility.prepare(shared.data, cube));
for (const k of ['canopy-glass', 'canopy-crossbar']) { const r = stairs.fit('v30-qiu36-' + k, row(0, 61, .12, 5, 1.15, 28, 40, 11.85), cube).data; close(Math.hypot(r[0], r[2]), 46 * 16 / 24, .00015); close(r[13], 11.85 - 1.75 - .28);
assert.equal(stairs.collisionPart('v30-qiu36-' + k, r, 0), null); }
const legacy = row(0, 58, 4.8, .16, .9, 28, 40, 8.8), door = stairs.fit('v30-qiu36-entry-glazing', legacy, cube).data; close(Math.hypot(door[0], door[2]), 46 * 15.25 / 24, .0001); close(door[5], 2.3);
close(door[13] - door[5] / 2, 6.4 - .28, .0001); assert.equal(stairs.collisionPart('v30-qiu36-entry-glazing', door, 0), 'wall'); });
test('pale glazing reaches the landing beside four paired entrances with recessed leaves', () => { const Y = load(), rows = [], landing = 6.4, door = 26.35;
Y.QiuNorthFacade.lowerGlass((k, x, z, y, w, h, d, c, m) => rows.push({ k, x, z, y, w, h, d, c, m }), door); const wing = rows.filter(r => r.c === '#8d9ea4'), head = rows.find(r => r.c === '#72878d');
assert.equal(wing.length, 2); close(wing[0].w * 2 + head.w, 46); for (const w of wing) { close(w.y - w.h / 2, landing); close(w.y + w.h / 2, 11.26); close(Math.abs(w.x) - w.w / 2, head.w / 2); }
close(head.y - head.h / 2, landing + 2.30); close(head.y + head.h / 2, 11.26); const doors = rows.filter(r => r.c === '#38484f'); assert.equal(doors.length, 4);
for (const leaf of doors) { assert.ok(leaf.z - leaf.d / 2 > head.z + head.d / 2); assert.ok(Math.abs(leaf.x) + leaf.w / 2 < head.w / 2); }
const centres = rows.filter(r => r.c === '#434c50'); assert.equal(centres.length, 12); for (const leaf of doors) assert.equal(centres.filter(r => Math.abs(r.x - leaf.x) < leaf.w / 2 + .0001).length, 3);
const captured = []; Y.QiuNorthSteps.emit({ add(k, g, m, c, p) { if (k === 'qiu-north-entry-panels' || k === 'qiu-north-entry-framing') captured.push(p[1]); } });
assert.equal(captured.length, rows.length); assert.ok(captured.every(id => id === 40)); }); }
// === qiu-roof338 ===
{ function legacyRoofOnly(file, code) { if (file !== 'src/m2c1-bake-core.js') return code; const method = code.indexOf('P.qiuGymnasium=function'), start = code.indexOf('const a0=', method), end = code.indexOf('const pointCache=', start);
assert.ok(method >= 0 && start > method && end > start, 'roof-coordinate helper boundary exists');
return code.slice(0, start) + 'const a0=Math.atan2(-B,A),twist=t=>2.15*Math.pow(1-t,1.4),fraction=t=>t,inverseFraction=u=>u;\n' + code.slice(end); }
function direct(state) { const { Y } = state, f = Y.CAMPUS.features.find(f => f.properties.pickId === 40), out = [];
const b = new Y.Builder({ add(k, g, m, c, p) { out.push({ k, v: Array.from(g.v), m: Array.from(m), c, p: Array.from(p) }); } }); b.id = 40;
const source = Y.ARCHIVE.legacy[String(f.properties.legacyId)], w = source.modelSize?.[0] || source.w * 2.5, d = source.modelSize?.[1] || source.d * 2.5; b.qiuGymnasium(source, w, d); return { out, w, d }; }
test('Qiu two leaves retain full tessellation and have finite upward normals and triangle winding', () => { const current = H.loadIndexChain(); assert.ok(current.loaded.includes('src/m2c1-bake-core.js'));
const { out } = direct(current), roofs = out.filter(r => /^qiu26-roof-/.test(r.k) && !/-crest|-seams/.test(r.k)); assert.equal(roofs.length, 2); let triangles = 0; for (const r of roofs) {
assert.equal(r.v.length, 96 * 48 * 6 * 8); assert.ok(r.v.every(Number.isFinite)); for (let i = 0; i < r.v.length; i += 8) { assert.ok(Math.abs(Math.hypot(...r.v.slice(i + 3, i + 6)) - 1) < 1e-5); assert.ok(r.v[i + 4] > 0); }
for (let i = 0; i < r.v.length; i += 24) { const a = r.v.slice(i, i + 3), b = r.v.slice(i + 8, i + 11), c = r.v.slice(i + 16, i + 19); assert.ok((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0, 'upward face winding'); triangles++; }
}
assert.equal(triangles, 18432); });
test('Qiu crest curls across the north side to the east edge with a half-turn opposing leaf', () => {
const { out, w, d } = direct(H.loadIndexChain()), crests = [0, 1].map(i => out.find(r => r.k.startsWith(`qiu26-roof-${i}-`) && r.k.endsWith('-crest'))); assert.ok(crests.every(Boolean));
const points = r => { const p = []; for (let i = 0; i < r.v.length; i += 48) p.push(r.v.slice(i, i + 3)); p.push(r.v.slice(r.v.length - 48 + 8, r.v.length - 48 + 11)); return p; };
const a = points(crests[0]), b = points(crests[1]); assert.equal(a.length, 97); assert.ok(a[0][0] < -14 && Math.abs(a[0][2]) < 1, 'inner crest joins west rim');
assert.ok(Math.abs(a.at(-1)[0] - w / 2) < 1e-6, 'outer crest ends on east side'); assert.ok(a.at(-1)[2] < -d * .26 && a.at(-1)[2] > -d * .36, 'side endpoint stays away from northeast corner');
const first = [a[1][0] - a[0][0], a[1][2] - a[0][2]], last = [a.at(-1)[0] - a.at(-2)[0], a.at(-1)[2] - a.at(-2)[2]]; assert.ok(Math.abs(first[0] / first[1]) < .02, 'inner tangent follows central rim');
assert.ok(Math.abs(last[1] / last[0]) < .02, 'outer tangent reaches side horizontally'); let maxTurn = 0, previousFraction = -1; for (let i = 0; i < a.length; i++) {
const x = a[i][0], z = a[i][2], angle = Math.atan2(z, x), radius = Math.hypot(x, z), outer = Math.min(w / 2 / Math.max(1e-9, Math.abs(Math.cos(angle))), d / 2 / Math.max(1e-9, Math.abs(Math.sin(angle)))), fraction = (radius - 16) / (outer - 16);
assert.ok(fraction > previousFraction, 'generated normalized radius never folds back'); previousFraction = fraction;
if (i) { assert.ok(x > a[i - 1][0], 'northern crest advances continuously east'); assert.ok(z < a[i - 1][2], 'northern crest advances north without reversal'); }
if (i > 0 && i < a.length - 1) { const u = [x - a[i - 1][0], z - a[i - 1][2]], v = [a[i + 1][0] - x, a[i + 1][2] - z], cos = (u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v); maxTurn = Math.max(maxTurn, Math.acos(Math.min(1, Math.max(-1, cos))) * 180 / Math.PI); }
}
assert.ok(maxTurn < 2, 'actual crest has continuous curvature, no rectangle-radius corner kink'); assert.ok(Math.abs(previousFraction - 1) < 1e-6); let sweep = 0;
for (let i = 1; i < a.length; i++) { let delta = Math.atan2(a[i][2], a[i][0]) - Math.atan2(a[i - 1][2], a[i - 1][0]); while (delta > Math.PI) delta -= 2 * Math.PI; while (delta < -Math.PI) delta += 2 * Math.PI; assert.ok(delta > 0, 'same handed turn throughout crest'); sweep += delta; }
assert.ok(sweep > 2.3 && sweep < 2.7, 'reference-supported northern curl rather than old opposite-handed roof');
for (let i = 0; i < a.length; i++) { assert.ok(Math.abs(a[i][0] + b[i][0]) < 1e-5); assert.ok(Math.abs(a[i][2] + b[i][2]) < 1e-5); assert.ok(Math.abs(a[i][1] - b[i][1]) < 1e-5); } });
test('roof parameter change preserves non-roof model records and integrated dome corrections', () => { const base = H.loadIndexChain({ transform: legacyRoofOnly }), current = H.loadIndexChain(), a = direct(base), b = direct(current);
const nonRoof = r => !r.k.startsWith('qiu26-roof-') && r.p[3] !== 2.1; assert.deepEqual(b.out.filter(nonRoof), a.out.filter(nonRoof), 'body, windows, entry and glazed dome are not roof leaf geometry');
const ra = H.captureModel(base, 40), rb = H.captureModel(current, 40), dome = out => out.filter(r => r.k.includes('dome-normal194')); assert.equal(dome(rb.out).length, 864); assert.deepEqual(dome(rb.out), dome(ra.out));
assert.equal(JSON.stringify(ra.f.geometry), JSON.stringify(rb.f.geometry)); for (const r of rb.out) { assert.ok(r.v.every(Number.isFinite)); assert.ok(r.m.every(Number.isFinite)); } });
test('all forty north treads face the plaza and meet the exterior landing before the closed glass', () => { const state = H.loadIndexChain(), { Y } = state; const file = 'src/m2c2-runtime-live-east.js';
assert.ok(state.scripts.includes(file)); H.loadScripts(state.ctx, ['m2c2-runtime-live-east']); delete Y.QiuNorthFacade; const q = Y.QiuNorthSteps, levels = new Map(); let door, landing; for (const r of H.captureModel(state, 40).out) {
if (!/qiu36-(?:front-stair|entry-glazing|top-landing)$|clipped-40-qiu-#beb9ad/.test(r.k)) continue; const row = new Float32Array(28); row.set(r.m); row.set(r.p, 20); const fit = q.fit(r.k, row, { v: r.v }), v = fit.geometry.v, m = fit.data;
if (r.k.endsWith('entry-glazing')) { assert.equal(q.collisionPart(r.k, m, 0), 'wall'); door = [m[12], m[14]]; continue; }
assert.equal(q.collisionPart(r.k, m, 0), 'stair'); if (r.k.endsWith('top-landing')) { landing = [m[12], m[14]]; continue; }
for (let i = 0; i < v.length; i += 24) { const p = [0, 8, 16].map(k => Y.M.apply(m, [...v.slice(i + k, i + k + 3), 1])); const n = Y.M.cross(Y.M.sub(p[1], p[0]), Y.M.sub(p[2], p[0])); if (n[1] <= .99 * Math.hypot(...n)) continue;
const h = +p[0][1].toFixed(3), points = levels.get(h) || []; points.push(...p); levels.set(h, points); } }
const sorted = [...levels].sort((a, b) => a[0] - b[0]); assert.equal(sorted.length, 40); const centre = points => [0, 2].map(axis => points.reduce((sum, p) => sum + p[axis], 0) / points.length);
const near = (p, expected, tol) => Math.hypot(p[0] - expected[0], p[1] - expected[1]) < tol; assert.ok(near(centre(sorted[0][1]), [436.39, 440.53], .10)); assert.ok(near(centre(sorted.at(-1)[1]), [437.16, 457.46], .10));
assert.ok(sorted.slice(1).every(([y], i) => Math.abs(y - sorted[i][0] - .16) < .001)); assert.ok(near(door, [437.57, 466.65], .10)); assert.ok(landing[1] > 457.5 && landing[1] < door[1]); });
test('each granite riser presents a staggered front and a light-catching edge to the north plaza', () => { const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry', 'm2c2-runtime-offline-west', 'm2c2-runtime-live-east']);
const rows = new Map(), colours = new Set(); ctx.YY.QiuNorthSteps.emit({ add(key, g, m, col, meta) { if (!key.startsWith('qiu-north-granite-front-')) return; assert.equal(meta[0], 10); assert.equal(meta[1], 40); colours.add(col);
for (let i = 0; i < g.v.length; i += 24) { const v = g.v, ny = v[i + 4], nz = v[i + 5]; if (ny < .5 || nz > -.3) continue; const top = Math.max(v[i + 1], v[i + 9], v[i + 17]), n = Math.round(top / .16);
assert.ok(Math.abs(top - n * .16) < .0001); const span = Math.max(v[i], v[i + 8], v[i + 16]) - Math.min(v[i], v[i + 8], v[i + 16]); assert.ok(span > .3 && span < 2.3, 'a dressed stone face, bounded by its joints');
const joints = rows.get(n) || new Set(); joints.add(Math.min(v[i], v[i + 8], v[i + 16]).toFixed(3)); rows.set(n, joints); } } }); assert.ok(colours.size >= 3); assert.equal(rows.size, 40); for (let n = 1; n <= 40; n++) {
assert.ok(rows.get(n).size > 20); if (n > 1) assert.ok([...rows.get(n)].some(x => !rows.get(n - 1).has(x)), 'adjacent courses stagger their joints'); } }); }
// === qiu-stair-guides ===
{ const compile = require('../tools/walk-guides-central.cjs').qiuStairGuides; const ctx = H.createContext(); H.loadScripts(ctx, ['m2c2-runtime-live-east']); const Y = ctx.YY;
const point = Y.QiuNorthSteps.point, origin = point(0, 0), forward = point(0, 1).map((v, i) => v - origin[i]); const station = p => (p[0] - origin[0]) * forward[0] + (p[1] - origin[1]) * forward[1];
const plaza = [426.601, 436.388], landing = [427.694, 454.72], last = [427.754, 455.674], door = [428.565, 469.309]; const way = 'way/1157605799'; const edge = (id, source, a, b) => ({ id, source, points: [a, b] });
const graph = { edges: [edge(1361, way, plaza, landing), edge(1362, way, last, landing), edge(1363, way, last, door), edge(1365, 'way/1157605801', [283.199, 424.873], [287.640, 424.651])] };
function vertex(s, u, h) { const [x, z] = point(u, s); return [x, h, z]; }
function tread(s, e, h) { const a = vertex(s, -22, h), b = vertex(e, -22, h), c = vertex(e, 22, h), d = vertex(s, 22, h); return [[a, b, c], [a, c, d]]; }
const treads = [...tread(-.01, .41, 5), ...tread(.39, .81, 5.16), ...tread(.79, 15, 5.32)]; const ground = (x, z) => 4.8 + .015 * station([x, z]); function raw(id) {
const e = graph.edges.find(e => e.id === id), [a, b] = e.points, dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
const corner = (p, t) => { const x = p[0] - t * dz / len, z = p[1] + t * dx / len; return [x, ground(x, z) + .2, z, 0, 1, 0, 0, 0]; };
const l = corner(a, .9), r = corner(a, -.9), s = corner(b, .9), t = corner(b, -.9); return [...l, ...s, ...t, ...l, ...t, ...r]; }
function surface(points, x, z) { let best = null; for (let i = 0; i < points.length; i += 9) {
const [ax, ay, az, bx, by, bz, cx, cy, cz] = points.slice(i, i + 9), ux = bx - ax, uz = bz - az, vx = cx - ax, vz = cz - az, det = ux * vz - uz * vx; assert.ok(det < 0, 'upward face');
const u = ((x - ax) * vz - (z - az) * vx) / det, v = (ux * (z - az) - uz * (x - ax)) / det; if (u >= -1e-8 && v >= -1e-8 && u + v <= 1 + 1e-8) best = Math.max(best ?? -Infinity, ay + (by - ay) * u + (cy - ay) * v); }
return best; }
test('Qiu guides keep the graded plaza and follow the upper surface of each registered nosing', () => { const guides = compile(graph, treads, raw, point); assert.deepEqual(Object.keys(guides), ['1361', '1362']);
for (const id of [1361, 1362]) { const mesh = guides[id], [a, b] = graph.edges.find(e => e.id === id).points, dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz); for (const side of [-.89, 0, .89]) for (let i = 1; i < 140; i++) {
const x = a[0] + dx * i / 140 - side * dz / len, z = a[1] + dz * i / 140 + side * dx / len, q = station([x, z]); const expected = q < -.01 ? ground(x, z) : q < .39 ? 5 : q < .79 ? 5.16 : 5.32;
assert.ok(Math.abs(surface(mesh, x, z) - expected) < 1e-6, `edge ${id} at ${q}`); }
assert.equal(surface(mesh, (a[0] + b[0]) / 2 - dz / len, (a[1] + b[1]) / 2 + dx / len), null); }
const a = new Set(guides[1361].reduce((pts, n, i, p) => i % 3 ? pts : pts.concat([p.slice(i, i + 3).join()]), []));
const shared = new Set(); for (let i = 0; i < guides[1362].length; i += 3) { const id = guides[1362].slice(i, i + 3).join(); if (a.has(id)) shared.add(id); }
assert.equal(shared.size, 2); });
test('the closed continuation and unrelated multilayer court receive no guide', () => { assert.deepEqual(compile({ edges: graph.edges.slice(2) }, [], () => { throw Error('unexpected'); }, point), {});
assert.throws(() => compile(graph, [], raw, point), /Missing north stair support/); });
test('both orientations add only the walkable prefix of the mapped indoor continuation', () => { for (const reversed of [false, true]) {
const pts = reversed ? [door, last] : [last, door], length = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]); const original = { edges: [{ id: 0, a: 0, b: 1, source: way, points: pts, length, kind: 'steps' }],
nodes: pts.map((p, id) => ({ id, p, links: [{ to: 1 - id, edge: 0, cost: length }] })) }; const before = JSON.stringify(original), fitted = Y.QiuPlazaRoutes.extend(original), spur = fitted.edges.at(-1);
assert.strictEqual(fitted.edges[0], original.edges[0]); assert.strictEqual(Y.QiuPlazaRoutes.extend(fitted), fitted); assert.equal(JSON.stringify(original), before);
assert.equal(spur.source, way); assert.equal(spur.kind, 'steps'); assert(spur.qiuLanding); assert.equal(spur.a, reversed ? 1 : 0); assert.equal(spur.b, 2); assert.equal(fitted.nodes[2].links.length, 1);
assert(Math.abs(station(Y.QiuPlazaRoutes.landing(fitted)) - 25) < 1e-8); const grades = [...tread(14, 17.35, 8), ...tread(17.35, 26.60, 9)];
const guides = compile(fitted, grades, () => [], point); assert.deepEqual(Object.keys(guides), ['1']); const mid = spur.points[0].map((a, i) => (a + spur.points[1][i]) / 2); assert.equal(surface(guides[1], ...mid), 9);
const beyond = spur.points[1].map((v, i) => v + .3 * forward[i]); assert.equal(surface(guides[1], ...beyond), null); } }); }
// === qiu-west-ramp ===
{ const ctx = H.createContext(), Y = ctx.YY; H.loadScripts(ctx, ['data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-core', 'architecture-v30', 'landscape-v42',
'm2c1-runtime-core', 'm2c2-runtime-live-east', 'm2c2-runtime-offline-west', 'walk-network']); H.loadAppSlice(ctx); const T = Y.CampusTerrain; T.configure(H.readJSON('data/campus-relief.json')); delete Y.ScienceOneWestFront;
const frame = Y.QiuNorthSteps.westFrame(), datum = frame[13] + T.objectHeight(40, frame[12], frame[14]); const world = ([x, z]) => { const p = Y.M.apply(frame, [x, 0, z, 1]); return [p[0], p[2]]; };
const floors = [], walls = [], localMeshes = new Map(); Y.QiuWestRamp.emit({ add(key, mesh, m, colour, props) { localMeshes.set(key, mesh.v); assert.equal(props[1], 40); const row = new Float32Array(28); row[21] = props[1];
const part = Y.QiuWestRamp.collisionPart(key, row, 0); assert.ok(part); const terrainY = T.objectHeight(props[1], m[12], m[14]); for (let i = 0; i < mesh.v.length; i += 24) { const tri = [0, 8, 16].map(k => {
const [x, y, z] = Y.M.apply(m, [...mesh.v.slice(i + k, i + k + 3), 1]); return [x, y + terrainY, z]; }); const normal = Y.M.cross(Y.M.sub(tri[1], tri[0]), Y.M.sub(tri[2], tri[0]));
if (part === 'stair' && normal[1] > .25 * Math.hypot(...normal)) floors.push(...tri.flat()); walls.push(...tri.flat()); } } });
floors.obstacles = { version: 2, regions: [{ bounds: [399, 439, 417, 463], mesh: walls }] }; T.registerDecks(floors);
test('the plaza-side approach carries the visitor on the stone entry instead of the planted margin', () => { for (const x of [-1.43, -.78, -.13]) { for (const z of [.015, .75, 1.48]) {
assert.ok(Math.abs(T.walkFloor(...world([x, z])) - datum - .08) < .001); } }
assert.equal(T.walkFloor(...world([-5, .75])), null); }); const endpoints = [world([-.78, -1.2]), world([-.78, 18.1])]; const campus = { network: { nodes: [], edges: [{ a: 0, b: 1, w: 1.8, points: endpoints }] }, trees: [], fenceRuns: [] };
function traverse(w, line, reset = true) { if (reset) { w.position = world(line[0]); w.supportPoint = null; }
const ys = [w.supportFloor()]; for (let j = 1; j < line.length; j++) { const a = world(line[j - 1]), b = world(line[j]), dx = b[0] - a[0], dz = b[1] - a[1], n = Math.ceil(Math.hypot(dx, dz) / .08); for (let i = 1; i <= n; i++) {
const p = [a[0] + dx * i / n, a[1] + dz * i / n]; if (!w.tryStep(p)) return { ys, blocked: p }; ys.push(w.supportFloor()); } }
return { ys, blocked: null }; }
test('the west return rises from the plaza through nine stone flights and comes back down on the same surfaces', () => { const w = Y.WalkNetwork.createWalker(Y.CAMPUS, campus), route = [[-.78, -.8]]; for (let i = 0; i < 9; i++) {
const z = 2.325 + i * 1.65, east = [-.78, z], west = [-10.94, z]; route.push(...(i % 2 ? [west, east] : [east, west])); }
route.push([-10.94, 17.90], [-.78, 17.90]); for (const [i, line] of [route, route.slice().reverse()].entries()) { const { ys, blocked } = traverse(w, line, !i); assert.equal(blocked, null, JSON.stringify(blocked));
assert.ok(Math.abs((i ? ys[0] : ys.at(-1)) - datum - 6.4) < .002); assert.ok(Math.abs((i ? ys.at(-1) : ys[0]) - datum) < .18); assert.ok(ys.every((y, j) => !j || Math.abs(y - ys[j - 1]) < .14)); } });
test('west return guards enclose the lower turning nose and the gap between independent flights', () => { const w = Y.WalkNetwork.createWalker(Y.CAMPUS, campus);
for (const line of [[[-10.94, 2.325], [-12.30, 2.325]], [[-6, 5.625], [-6, 7.275]]]) { assert.ok(traverse(w, line).blocked); } }); function faceHeightAt(vertices, x, z, underside = false) { for (let i = 0; i < vertices.length; i += 24) {
const [ax, ay, az] = vertices.slice(i, i + 3), dx = x - ax, dz = z - az; const bx = vertices[i + 8] - ax, bz = vertices[i + 10] - az, cx = vertices[i + 16] - ax, cz = vertices[i + 18] - az, det = bx * cz - bz * cx;
if (Math.abs(det) < 1e-8 || (underside && det < 0)) continue; const b = (dx * cz - dz * cx) / det, c = (bx * dz - bz * dx) / det;
if (b >= -1e-6 && c >= -1e-6 && b + c <= 1 + 1e-6) return ay + b * (vertices[i + 9] - ay) + c * (vertices[i + 17] - ay); } }
test('all four upper corners of each mid-flight pier meet the inclined slab underside', () => { const decks = localMeshes.get('qiu-west-ramp-deck'), piers = localMeshes.get('qiu-west-ramp-piers');
for (let flight = 0; flight < 9; flight++) { const centreZ = 2.325 + flight * 1.65; for (const x of [-6.075, -5.675]) for (const z of [centreZ - .22, centreZ + .22]) { let cap = -Infinity; for (let i = 0; i < piers.length; i += 8) {
if (Math.abs(piers[i] - x) < 1e-6 && Math.abs(piers[i + 2] - z) < 1e-6) cap = Math.max(cap, piers[i + 1]); }
const underside = faceHeightAt(decks, x, z, true); assert.ok(Math.abs(cap - underside) < 1e-6, `flight ${flight + 1} corner (${x}, ${z}): pier ${cap}, slab underside ${underside}`); } } });
test('each of the nine turns has a single level landing and a pier and beam beneath its nose', () => { const decks = localMeshes.get('qiu-west-ramp-deck'), concrete = localMeshes.get('qiu-west-ramp-piers');
function horizontalFaces(vertices, x, z) { const hits = []; for (let i = 0; i < vertices.length; i += 24) { const tri = [0, 8, 16].map(k => vertices.slice(i + k, i + k + 3)); if (!tri.every(p => Math.abs(p[1] - tri[0][1]) < 1e-6)) continue;
const cross = tri.map(([ax, , az], j) => { const [bx, , bz] = tri[(j + 1) % 3]; return (bx - ax) * (z - az) - (bz - az) * (x - ax); }); if (cross.every(v => v >= -1e-6) || cross.every(v => v <= 1e-6)) hits.push(tri[0][1]); }
return hits; }
for (let i = 0; i < 9; i++) { const x = i % 2 ? -.775 : -10.975, z = 1.5 + (i + 1) * 1.65; const slab = horizontalFaces(decks, x + .07, z + .05).sort((a, b) => a - b);
const supports = horizontalFaces(concrete, x + .07, z + .05).sort((a, b) => a - b); assert.equal(slab.length, 2); assert.equal(supports.length, 4); assert.ok(Math.abs(supports[0] + .28) < 1e-6);
assert.ok(Math.abs(supports[1] - supports[2]) < 1e-6); assert.ok(Math.abs(supports[3] - slab[0]) < 1e-6); assert.ok(Math.abs(T.walkFloor(...world([x, z])) - datum - slab[1]) < .001); } });
test('the west forecourt has a three-arm tactile cue on stone and low grass confined to the margin', () => { const base = [], parts = new Map(); Y.QiuNorthPlaza.emit({ add(key, geometry, matrix, color, props) {
if (key === 'site-walk-qiu-plaza-field') base.push(...T.warp(key, geometry).v); if (!key.startsWith('site-verge-qiu-forecourt-')) return; assert.equal(props[1], 846); parts.set(key.split('-').at(-1), T.warp(key, geometry).v); } });
assert.deepEqual([...parts.keys()].sort(), ['grass', 'kerb', 'tactile']); function local(x, z) { const dx = x - frame[12], dz = z - frame[14]; return [dx * frame[0] + dz * frame[2], dx * frame[8] + dz * frame[10]]; }
const tactile = parts.get('tactile'), zones = new Set(), checked = new Map(); for (let i = 0; i < tactile.length; i += 8) { const [x, y, z] = tactile.subarray(i, i + 3), [u, v] = local(x, z);
assert.ok(u >= -19.05 && u <= -13.96 && v >= -2.65 && v <= -.24); const coord = x + ',' + z; if (!checked.has(coord)) checked.set(coord, faceHeightAt(base, x, z));
const rise = y - checked.get(coord); assert.ok(rise >= .0004 && rise <= .0061, 'raised relief must be supported by paving'); if (u < -18.94) zones.add('west'); if (u > -14.3) zones.add('east'); if (v > -.5) zones.add('south');
if (Math.hypot(u + 18.3, v + 2.22) < .12) zones.add('junction'); }
assert.equal(zones.size, 4); for (const part of ['grass', 'kerb']) { const mesh = parts.get(part); let lo = Infinity, hi = -Infinity; for (let i = 0; i < mesh.length; i += 8) {
const [x, y, z] = mesh.subarray(i, i + 3), [u, v] = local(x, z), dy = y - T.height(x, z); assert.ok(u >= -11.69 && u < -1.69 && v >= .03 && v <= 1.43, 'leave the 1.55 m east mouth and turning deck clear');
lo = Math.min(lo, dy); hi = Math.max(hi, dy); }
assert.ok(lo <= .021 && hi >= .139 && hi < .19, 'root on the soil and stay below the lowest guard'); } }); }
// === rare-books-entry-walk ===
{ const { correctedIncline } = require('../tools/walk-guides-north.cjs').campusFrontSteps; const packet = 'assets/runtime-v46/scene/relief-walkways.json';
test('final library incline has two lit upward faces with the registered stone UVs', () => { const ctx = H.createContext();
H.loadScripts(ctx, ['data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-core', 'architecture-v30', 'm2b-buildings-east-south']); const Y = ctx.YY, expectedKey = '064-entry-approach-064-entrance-incline';
const feature = Y.CAMPUS.features.find(f => f.properties.pickId === 224); let area = 0, triangles = 0; Y.Building064.render(new Y.Builder({ add(key, source, matrix, colour, params) { if (key !== expectedKey) return;
const row = new Float32Array(28); row.set(matrix); row.set(params, 20); const draw = correctedIncline(key, row, () => source) || source; for (let j = 0; j < draw.v.length; j += 24) {
const corners = [0, 8, 16].map(k => Array.from(draw.v.slice(j + k, j + k + 8))); const [a, b, c] = corners; const normal = Y.M.cross(Y.M.sub(b, a), Y.M.sub(c, a)); const unit = normal.map(x => x / Math.hypot(...normal));
assert(unit[1] > .98); for (const p of corners) { assert(Math.hypot(...unit.map((n, axis) => p[axis + 3] - n)) < .00001); const original = [0, 8, 16].map(k => source.v.slice(j + k, j + k + 8))
.find(q => p.slice(0, 3).every((v, axis) => Math.abs(v - q[axis]) < .00001)); assert(original && p[6] === original[6] && p[7] === original[7]); }
area += normal[1] / 2; triangles++; } } }), feature); assert.equal(triangles, 2); assert(Math.abs(area - 26.95) < .0001); });
test('ancient books library south footway, stone ramp and porch carry a walker to the revolving door and back', { skip: !fs.existsSync(path.join(H.APP, packet)) }, () => { const ctx = H.createContext();
H.loadScripts(ctx, ['data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-core', 'architecture-v30', 'm2b-buildings-east-south', 'landscape-v42', 'm2c1-runtime-core', 'walk-network']); H.loadAppSlice(ctx);
const Y = ctx.YY, b = Y.Building064, terrain = Y.CampusTerrain; terrain.configure(H.readJSON('data/campus-relief.json')); terrain.registerDecks(H.readJSON(packet)); const way = Y.CAMPUS.features.find(f => f.properties.pickId === 688);
const network = H.buildRawNetwork([{ points: way.geometry.coordinates, w: way.properties.width }]); const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, { network, trees: [], fenceRuns: [] });
const at = (offset, distance) => b.world(b.ENTRY + offset, b.D + distance); const datum = terrain.objectHeight(224, ...at(0, 3)); for (const offset of [-2.9, 0, 2.9]) { const trace = [], finish = offset === 0 ? 1.85 : 1.1;
const count = Math.ceil((9 - finish) / .05); for (let i = 0; i <= count; i++) { const distance = 9 - (9 - finish) * i / count, point = at(offset, distance); if (!i) { walker.position = point; walker.supportPoint = null;
assert(walker.allowed(point) && walker.canStand(point)); } else { assert(walker.tryStep(point), 'approach at ' + [offset, distance]); }
const path = terrain.ground(...point) + (offset === 0 ? .12 : .02); const incline = distance <= 7 ? datum + .04 + (7 - distance) * (.58 - .04) / 3.5 : -Infinity; const expected = distance <= 3.62 ? datum + .58 : Math.max(path, incline);
assert(Math.abs(walker.supportHeight() - expected) < .003, 'foot support at ' + [offset, distance]); trace.push([point, expected]); }
for (const [point, expected] of trace.slice(0, -1).reverse()) { assert(walker.tryStep(point), 'return along the approach'); assert(Math.abs(walker.supportHeight() - expected) < .003); } }
assert(!walker.canStand(at(3.85, 5.25)), 'ramp handrail'); assert(!walker.canStand(at(4.3, 3.2)), 'porch pier'); assert(!walker.canStand(at(.8, .30)), 'static revolving door leaf');
assert(!walker.allowed(at(0, -.6)), 'closed building envelope'); }); }
// === shouren-centre-stone ===
{ function load() { const c = H.createContext(); H.loadScripts(c, ['data', 'math', 'geometry', 'm2c1-runtime-core', 'shouren-centre-stone']); const Y = c.YY, rows = [];
Y.ShourenCentreStone.emit({ add: (key, g, m, colour, meta) => rows.push({ key, g, m, colour, meta }) }); return { Y, rows }; }
test('a single freestanding three-line sign faces southwest between the south colonnade and the through path', () => { const { Y, rows } = load(), sign = Y.ShourenCentreStone;
assert.deepEqual(Array.from(sign.inscription), ['北京大学', '陈守仁国际研究中心', 'Tan Siu Lin Center for International Studies']); assert.deepEqual(rows.map(r => r.key.split('-').at(-1)), ['base', 'block', 'panel', 'letters']);
const [base, block, panel, letters] = rows; const westRoad = Y.CAMPUS.features.find(f => f.properties.pickId === 209); const [a, b] = westRoad.geometry.coordinates, len = Math.hypot(b[0] - a[0], b[1] - a[1]); const offsets = [];
for (const r of rows) { assert.equal(r.meta[1], 414); assert.deepEqual(Array.from(r.m), Array.from(base.m)); assert.ok(r.m[8] < -.60 && r.m[10] > .7); assert.ok(r.g.v.every(Number.isFinite)); for (let i = 0; i < r.g.v.length; i += 8) {
const x = r.m[12] + r.g.v[i] * r.m[0] + r.g.v[i + 2] * r.m[8]; const z = r.m[14] + r.g.v[i] * r.m[2] + r.g.v[i + 2] * r.m[10]; offsets.push(((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])) / len); } }
assert.ok(Math.max(...offsets) < -westRoad.properties.width / 2); assert.ok(block.g.v.length / 24 > 180 && base.g.v.length / 24 > 200); assert.equal(panel.g.v.length / 24, 2); const levels = new Set();
for (let i = 0; i < letters.g.v.length; i += 8) { const x = letters.g.v[i], y = letters.g.v[i + 1], z = letters.g.v[i + 2]; assert.ok(Math.abs(x) <= .522 && y >= .59 && y < 1.015); assert.ok(z > panel.g.v[2] && z - panel.g.v[2] < .005);
assert.ok(letters.g.v[i + 5] > .999); levels.add(y > .84 ? 'title' : y > .68 ? 'centre' : 'english'); }
assert.equal(levels.size, 3); });
test('all sign parts take one local ground height in flat and graded packages, preserving the hall footing', () => { for (const reliefShift of [null, 0, .62]) {
const { Y, rows } = load(), t = Y.CampusTerrain, sign = Y.ShourenCentreStone, [x, , z] = sign.origin; Y.Landscape42 = { elevation: () => .08 }; const d = H.readJSON('data/campus-relief.json'); if (reliefShift !== null) {
for (let i = 2; i < d.vertices.length; i += 3) d.vertices[i] += Math.round(reliefShift * 100); t.configure(d); }
const positioned = (r, key = r.key, id = 414) => { const row = new Float32Array(28), spatial = new Float32Array(5); row.set(r.m); row[21] = id; t.place(key, row, spatial, r.g, false); assert.equal(spatial[1], row[13]); return row[13]; };
const expected = reliefShift === null ? 0 : t.height(x, z) + .08; for (const r of rows) assert.ok(Math.abs(positioned(r) - expected) < 1e-5); const hall = positioned(rows[1], '414-porch110-south-brick');
if (reliefShift === null) assert.equal(hall, 0); else { assert.ok(Math.abs(hall - .91) < 1e-5); assert.ok(Math.abs(expected - hall) > .20); assert.ok(Math.abs(positioned(rows[1], rows[1].key, 199) - t.objectHeight(199, x, z)) < 1e-5); } }
}); }
// === wangli-south-porch ===
{ const env = H.createContext(); H.loadScripts(env, ['math', 'geometry', 'wangli-south-porch']); const Y = env.YY, porch = Y.WangLiSouthPorch, parts = new Map();
porch.emit({ add(key, g, m, colour, meta) { assert.equal(meta[1], 260); parts.set(key.slice('wangli60-'.length), g.v); } }); function ray(v, start, dir) { let best = Infinity; for (let i = 0; i < v.length; i += 24) {
const a = v.slice(i, i + 3), b = v.slice(i + 8, i + 11), c = v.slice(i + 16, i + 19); const side = Y.M.sub(b, a), other = Y.M.sub(c, a), p = Y.M.cross(dir, other), det = Y.M.dot(side, p); if (Math.abs(det) < 1e-9) continue;
const s = Y.M.sub(start, a), u = Y.M.dot(s, p) / det, q = Y.M.cross(s, side), w = Y.M.dot(dir, q) / det, t = Y.M.dot(other, q) / det; if (u >= -1e-7 && w >= -1e-7 && u + w <= 1 + 1e-7 && t >= 0) best = Math.min(best, t); }
return best; }
test('only the registered No.60 west wall is removed from the shared box stream', () => { const rows = new Float32Array(3 * 28), bounds = Float32Array.from({ length: 15 }, (_, n) => n), g = { v: [] };
for (let n = 0; n < 3; n++) { const i = n * 28; rows[i + 12] = -85.3595; rows[i + 14] = 393.8548; rows[i + 5] = 2.400535; rows[i + 20] = 18; rows[i + 21] = 260; }
rows[21] = 261; rows[68] += .35; const result = porch.fit('v30-box', rows, bounds, g); assert.equal(result.count, 2); assert.equal(result.geometry, g); assert.deepEqual([...result.data], [...rows.slice(0, 28), ...rows.slice(56)]);
assert.deepEqual([...result.spatial], [0, 1, 2, 3, 4, 10, 11, 12, 13, 14]); assert.equal(porch.fit('v30-box', result.data, result.spatial, g), null); });
test('west return looks through at eye height, east brick encloses a genuine recessed glazed opening', () => { const west = parts.get('west-return'), ring = parts.get('west-arch-ring'), east = parts.get('east-infill');
const side = (v, z, y) => ray(v, [-6, y, z], [1, 0, 0]); for (const z of [3.87, 4.13, 4.49]) { assert.equal(side(west, z, 1.53), Infinity); assert.equal(side(ring, z, 1.53), Infinity); }
for (const [z, h] of [[3.20, 1.45], [4.75, 2.65], [4.12, 2.70]]) assert(side(west, z, h) < 1); const south = (v, x, h) => ray(v, [x, h, 6], [0, 0, -1]); for (const [x, h] of [[3.04, 1.42], [3.76, 1.88]]) {
assert.equal(south(east, x, h), Infinity); assert(south(parts.get('glass'), x, h) > .88 && south(parts.get('glass'), x, h) < 1.0); }
assert(south(east, 3.04, .9) < .80); assert(south(east, 2.26, 1.75) < .80); assert(south(parts.get('imposts-and-sill'), 3.04, 1.13) < .70);
for (const x of [-3.3, -.85, 0, .85]) for (const v of parts.values()) assert.equal(south(v, x, 1.5), Infinity); }); }
// === weixiu-east-range ===
{
test('Weixiu east range shares its source footprint, gable and visitor approach', () => { const ctx = H.createContext(); H.loadScripts(ctx, ['data', 'math', 'geometry', 'footprints']); const Y = ctx.YY, base = Y.CAMPUS;
H.loadScripts(ctx, ['m2c2-runtime-live-west']); vm.runInContext(H.readSrc('m2c2-runtime-live-west'), ctx, { filename: 'src/m2c2-runtime-live-west.js' }); const { feature, wallGeometry, emit } = Y.WeixiuEastRange, p = feature.properties;
assert.equal(Y.CAMPUS.features.length, base.features.length + 1); assert.equal(Y.CAMPUS.features.filter(f => f.properties.pickId === 1347).length, 1); assert.ok(p.publicReferences.every(ref => ref.url.startsWith('https://')));
assert.ok(p.scopeNote.includes('估计')); assert.ok(p.footprintSource.includes('Overture')); const road = base.features.find(f => f.properties.pickId === 917).geometry.coordinates; assert.equal(p.localOrigin.id, 917);
assert.deepEqual(p.localOrigin.p, road[0]); assert.deepEqual(p.routeApproach, road.at(-1)); assert.ok(Y.Footprints.distSegment(p.walkApproach.p, ...road.slice(-2)) < 1e-6);
assert.ok(Math.hypot(...p.centre.map((x, i) => x - p.routeApproach[i])) < 15); assert.ok(!Y.Footprints.inside(p.routeApproach, feature.geometry)); const drawn = new Map(); emit({ add: (key, mesh, m, _, props) => {
assert.equal(props[1], 1347); const positions = []; for (let i = 0; i < mesh.v.length; i += 8) { assert.ok(mesh.v.slice(i, i + 8).every(Number.isFinite)); positions.push(Y.M.apply(m, [...mesh.v.slice(i, i + 3), 1])); }
drawn.set(key, positions); } }); const roof = drawn.get('weixiu-east-range-roof'), wall = drawn.get('weixiu-east-range-envelope'); assert.equal(roof.length, 12); assert.equal(wall.length, 30);
for (const [x, z] of feature.geometry.coordinates[0]) assert.ok(roof.some(v => Math.hypot(v[0] - x, v[2] - z) < .0001));
for (const [x, z] of wallGeometry.coordinates[0]) assert.ok(wall.some(v => Math.hypot(v[0] - x, v[2] - z) < .0001 && v[1] < .08)); assert.ok(Math.abs(Math.max(...roof.map(p => p[1])) - 3.88) < 1e-6); });
test('the east-bank local origin exists only for that destination and preserves the visitor’s previous origin', () => { const source = H.readSrc('app-v29');
function body(name) { const start = source.indexOf('function ' + name + '('); assert.ok(start >= 0); return source.slice(start, source.indexOf('\n}', start) + 2); }
const from = { value: '761', dataset: {}, options: [], append(option) { this.options.push(option); option.remove = () => this.options.splice(this.options.indexOf(option), 1); }, querySelector() { return this.options[0]; } };
const to = { value: '761' }, by = new Map([[1347, { properties: { localOrigin: { id: 917, label: '蔚秀园东岸园路南端' } } }], [921, { properties: { pairedBridge: 943 } }]]);
const ctx = vm.createContext({ $: id => id === 'route-to' ? to : from, by, route: null, document: { createElement: () => ({ dataset: {} }) } });
vm.runInContext(['restorePairedOrigin', 'offerPairedOrigin', 'setRouteDestination'].map(body).join('\n'), ctx); ctx.setRouteDestination(1347); ctx.offerPairedOrigin(1347); ctx.offerPairedOrigin(1347);
assert.equal(from.value, '917'); assert.equal(from.options.length, 1); ctx.setRouteDestination(921); assert.equal(from.value, '761'); assert.equal(from.options.length, 0); ctx.offerPairedOrigin(921); assert.equal(from.value, '943');
ctx.setRouteDestination(1347); ctx.offerPairedOrigin(1347); from.value = '765'; ctx.restorePairedOrigin(); assert.equal(from.value, '765'); assert.equal(from.options.length, 0); }); }
// === weixiu-residence-floors ===
{ const scope = H.createContext(); H.loadScripts(scope, ['data', 'architecture-data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-core',
'architecture-v30', 'legacy/landmarks', 'landscape-v42', 'visibility', 'm2b-buildings-east-south']); const Y = scope.YY, by = new Map(Y.CAMPUS.features.map(f => [f.properties.pickId, f])); function draw(f, renderer) {
const rows = new Map(), shell = new Map(); const e = { add(k, g, m, c, meta, uv = [0, 0, 1, 1]) { if (!rows.has(k)) rows.set(k, []); rows.get(k).push(Array.from([...m, ...Y.M.color(c), 1, ...meta, ...uv], Math.fround)); } };
const b = Object.assign(Object.create(Y.Builder.prototype), { e, cache: {}, origin: [0, 0, 0], rotation: 0, id: f.properties.pickId, anim: 0 });
Y.Landscape42.withElevation(b, f, () => renderer(b, f, (k, g, c, m, id) => shell.set(k, { v: Array.from(g.v), c, m, id }))); return { rows, shell }; }
test('five tiers replace all old glass and frames on the two supported bars without changing their roofs or eastern wings', () => { const ids = [863, 864], frozen = [860, 861, 862, 865];
const previous = Y.Architecture30.render, before = new Map(ids.map(id => [id, draw(by.get(id), previous)])); const keep = new Map(frozen.map(id => [id, JSON.stringify(by.get(id))])); H.loadScripts(scope, ['m2c2-runtime-offline-east']);
for (const id of frozen) assert.equal(JSON.stringify(by.get(id)), keep.get(id)); const replace = require(path.join(H.APP, 'tools/weixiu-residence-rows.cjs'))(Y, H.readSrc('legacy/landmarks')); for (const key of ['box', 'recessFrametrue']) {
const untouched = new Float32Array(28); untouched[21] = 860; const data = new Float32Array([...untouched, ...ids.flatMap(id => before.get(id).rows.get(key).flat()), ...untouched]);
const g = Y.Geo.box(), spatial = Y.Visibility.prepare(data, g), fit = replace(key, data, spatial, g); assert.deepEqual(Array.from(fit.data.slice(0, 28)), Array.from(untouched));
assert.deepEqual(Array.from(fit.data.slice(-28)), Array.from(untouched)); for (const id of ids) { const f = by.get(id), next = draw(f, Y.Architecture30.render), drawn = next.rows.get(key); assert.deepEqual(before.get(id).shell, next.shell);
assert.equal(f.properties.height, 15); assert.equal(f.properties.floors, 5); assert.ok(f.properties.mainBarFloors.label.includes('一单元六层'));
const actual = []; for (let i = 0; i < fit.data.length; i += 28) if (fit.data[i + 21] === id) actual.push(Array.from(fit.data.subarray(i, i + 28))); assert.deepEqual(actual, drawn);
assert.equal(new Set(actual.map(row => row.join(','))).size, actual.length); const levels = rows => new Set(rows.filter(row => key !== 'box' || row[20] === 5).map(row => row[13]));
assert.equal(levels(before.get(id).rows.get(key)).size, 4); assert.equal(levels(drawn).size, 5); if (key === 'box') {
let bands = drawn.filter(row => row[20] === 24 && Math.abs(row[5] - .13) < 1e-5 && Math.abs(Math.hypot(row[8], row[10]) - .11) < 1e-5); assert.equal(new Set(bands.map(row => row[13])).size, 4); } } } }); }
// === zhibeizi-gable-foot ===
{ const addFoot = require('../tools/zhibeizi-gable-foot.cjs');
test('the west gable facing inherits hall 291’s placement and leaves its grey corner piers visible', () => { const context = H.createContext(); H.loadScripts(context, ['math', 'geometry']); const Y = context.YY;
Y.CAMPUS = H.readJSON('data/campus.json'); const row = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, .64, .63, .58, 1, 18, 291, 0, 0, 0, 0, 1, 1]; const groups = new Map(), original = row.slice(); addFoot(Y, groups, row);
assert.deepEqual(row, original); const ring = Y.CAMPUS.features.find(f => f.properties.pickId === 291).geometry.coordinates[0]; const [north, south] = ring, span = Math.hypot(south[0] - north[0], south[1] - north[1]);
const dx = (south[0] - north[0]) / span, dz = (south[1] - north[1]) / span; let triangles = 0; assert.deepEqual([...groups.keys()], ['291-west-gable-rubble-warm', '291-west-gable-rubble-grey']); for (const { rows, g } of groups.values()) {
assert.deepEqual(rows.slice(0, 16), row.slice(0, 16)); assert.deepEqual(rows.slice(21), row.slice(21)); assert.equal(rows[20], 21); for (let i = 0; i < g.v.length; i += 8) { const [x, y, z, nx, , nz] = g.v.slice(i, i + 6);
const distance = (x - north[0]) * dx + (z - north[1]) * dz; const relief = -(x - north[0]) * dz + (z - north[1]) * dx; assert(distance > .47 && distance < span - .42); assert(y > .31 && y <= 2.201 && relief > .003 && relief < .030);
assert(-nx * dz + nz * dx > 0); }
triangles += g.v.length / 24; }
assert.equal(triangles, 550); }); }
// === zhibeizi-west-frontage ===
{ const c = H.createContext(); H.loadScripts(c, ['math', 'geometry', 'm2c1-runtime-core', 'm2c2-runtime-offline-west']); const Y = c.YY, T = Y.CampusTerrain, west = Y.ZhibeiziWestFrontage; T.configure(H.readJSON('data/campus-relief.json'));
const { rows, datum } = west.build(T), find = k => rows.find(r => r.key === 'zhibeizi-west-' + k); function points(row) { const m = Float32Array.from(row.matrix); m[13] += T.objectHeight(847, m[12], m[14]);
const a = []; for (let i = 0; i < row.g.v.length; i += 8) a.push(Y.M.apply(m, [...row.g.v.slice(i, i + 3), 1]).slice(0, 3)); return a; }
test('West garden wall has three grounded bays on each side and a separate gate', () => { const body = find('wall-body'), v = body.g.v; assert.equal(v.length / 24, 6 * 12); const ranges = [], lower = [];
for (let k = 0; k < v.length; k += 12 * 24) { const pos = []; for (let j = k; j < k + 12 * 24; j += 8) pos.push([v[j], v[j + 1], v[j + 2]]); const xs = pos.map(p => p[0]); ranges.push([Math.min(...xs), Math.max(...xs)]);
for (const [u, y, d] of pos) if (y < .4) { const expected = T.height(...west.point(u, d)) + .02; assert(Math.abs(datum + y + .035 - expected) < 2e-5); lower.push(expected); } }
assert(Math.max(...lower) - Math.min(...lower) > .49); for (const i of [0, 1, 3, 4]) assert(Math.abs(ranges[i][1] - ranges[i + 1][0]) < 1e-4); assert(Math.abs(ranges[3][0] - ranges[2][1] - 2.94) < .002);
assert(Math.abs(datum - 6.007) < .005); });
test('Threshold treads reach the common pedestrian pavement and closed leaves and piers stop a body', () => { const floor = find('gate-treads'), door = find('gate-closed'), pil = find('gate-piers');
assert.equal(west.contactRole(floor.key), 'apron'); for (const r of [door, pil, find('wall-body'), find('gate-pillows')]) assert.equal(west.contactRole(r.key), 'wall'); assert.equal(west.contactRole(find('gate-clay').key), null);
const ys = points(floor).map(p => p[1]); for (const y of [.108, .218, .277]) assert(ys.some(n => Math.abs(n - datum - y) < .001));
const v = door.g.v; assert(v.some((n, i) => i % 8 === 1 && n === 2.64)); assert(v.some((n, i) => i % 8 === 2 && n === -.222)); });
test('Fine roof courses share two native shapes with correctly registered owner and materials', () => { const roofs = rows.filter(r => r.key === 'zhibeizi-west-wall-tile-roll');
assert.equal(roofs.length, 153); assert(roofs.every(r => r.g === roofs[0].g)); const mouths = rows.filter(r => r.key === 'zhibeizi-west-wall-tile-mouth'); assert.equal(mouths.length, 153); assert(mouths.every(r => r.g === mouths[0].g));
assert(points(roofs[0]).every(p => p.every(Number.isFinite))); let count = 0; west.emit({ add(key, g, mat, color, meta) { assert(g.v.length > 0 && mat.length === 16); assert.equal(meta[1], 847); count++; } }, T);
assert.equal(count, rows.length); }); }
