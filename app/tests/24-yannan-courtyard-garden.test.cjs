'use strict';
const { test, assert, fs, path, vm, crypto, zlib, ...H } = require('./helpers/vm-harness.cjs');
// === lianda-stele-seat ===
{ const env = H.createContext(); H.loadScripts(env, ['data', 'math', 'geometry', 'm2b-monuments-pavilion']); const Y = env.YY, seat = Y.LiandaSteleSeat;
test('only the three old pedestal stones are retired; inscription strokes and other plinths stay', () => { const row = (id, x, y, z) => { const a = new Float32Array(28); a[0] = x; a[5] = y; a[10] = z; a[20] = 10; a[21] = id; return a; };
const stones = [[1.92, .16, 1.44], [1.43, .28, 1.12], [1.65, .15, 1.26]].map(v => row(1115, ...v)); const mixed = new Float32Array([...stones[0], ...row(1115, .69, .012, .004), ...stones[1], ...row(1117, 1.65, .15, 1.26), ...stones[2]]);
assert.deepEqual(Array.from(seat.oldRows(mixed)), [0, 56, 112]); assert.equal(seat.oldRows(mixed.subarray(0, 112)).length, 0); });
test('the two photo-checked lips enclose a narrower waist at the original seat height and depth', () => { let part; seat.emit({ add: (key, g, m, c, row) => { part = { key, v: g.v, m, c, row }; } });
const { key, v, m, row } = part, f = Y.CAMPUS.features.find(f => f.properties.pickId === 1115); assert.equal(key, 'lianda1115-profiled-seat'); assert.equal(row[0], 10); assert.equal(row[1], 1115);
assert(Math.abs(m[12] - f.properties.centre[0]) < .00003 && Math.abs(m[14] - f.properties.centre[1]) < .00003 && Math.abs(m[13] - .10) < .00001); const layers = new Map();
for (let i = 0; i < v.length; i += 8) { const a = layers.get(v[i + 1]) || []; a.push([v[i], v[i + 2]]); layers.set(v[i + 1], a); }
const extent = (h, k) => Math.max(...layers.get(h).map(p => p[k])) - Math.min(...layers.get(h).map(p => p[k])); assert.equal(Math.min(...layers.keys()), 0); assert.equal(Math.max(...layers.keys()), .56);
assert.equal(extent(0, 1), 1.44); assert.equal(extent(.209, 1), 1.12); assert.equal(extent(.414, 1), 1.26); assert(Math.abs(extent(0, 0) / extent(.522, 0) - 1.003) < .002); assert(extent(.209, 0) < .89 * extent(.414, 0));
assert(v.length / 24 < 80); }); }
// === yannan-flower-steles ===
{ const env = H.createContext();
H.loadScripts(env, ['data', 'math', 'geometry', 'models', 'footprints', 'visibility', 'm2c1-bake-core', 'm2c1-bake-adapters', 'architecture-v30', 'landscape-v42', 'm2c1-runtime-core', 'm2b-monuments-pavilion', 'walk-network']);
H.loadAppSlice(env); const Y = env.YY, T = Y.CampusTerrain, site = Y.YannanFlowerSteles, groups = new Map(); delete Y.CampusWallUpgrade; T.configure(H.readJSON('data/campus-relief.json'));
site.emit({ add(key, g, m, c, meta) { const list = groups.get(key) || []; groups.set(key, list); list.push({ g, m, meta }); } }); const garden = Y.CAMPUS.features.find(f => f.properties.id === 'precinct/22');
const road = n => Y.CAMPUS.features.find(f => f.properties.pickId === n).geometry.coordinates; const lane = road(257), west = road(234);
const at = z => [lane[0][0] + (lane[1][0] - lane[0][0]) * (z - lane[0][1]) / (lane[1][1] - lane[0][1]), z];
test('the east and west Flower Temple tablets keep their individual dimensions, rigid feet and public lane clearance', () => { const [w, e] = site.stones; assert.equal(e.x - w.x, 5); assert.equal(w.z, e.z);
assert.deepEqual(Array.from(w.shaft), [.85, 1.38, .20]); assert.deepEqual(Array.from(e.shaft), [.90, 1.60, .20]); for (const [key, rows] of groups) {
assert.equal(rows.length, key === site.pathKey || key.startsWith(site.wallKey) ? 1 : 2, key); for (const { m, meta, g } of rows) { assert.equal(meta[1], garden.properties.pickId); assert(g.v.length > 0 && g.v.length % 24 === 0);
assert(g.v.every(Number.isFinite)); if (key === site.pathKey || key.startsWith(site.wallKey)) continue; const stone = site.stones.find(s => Math.abs(s.x - m[12]) < .0001 && Math.abs(s.z - m[14]) < .0001);
assert(stone, key); const data = new Float32Array(28); data.set(m); data.set(meta, 20); T.place(key, data, Y.Visibility.prepare(data, g), g, false);
assert(Math.abs(data[13] - m[13] - T.height(m[12], m[14])) < .00001, 'rigid terrain placement'); } }
const roadX = at(w.z)[0]; for (const ring of site.footprints.map(f => f.coordinates[0])) { assert(Math.min(...ring.map(p => Math.abs(p[0] - roadX))) > 1.30, 'road half-width plus walker radius clears enclosure'); }
const top = groups.get(site.pathKey)[0].g, mesh = T.warp(site.pathKey, top).v; assert(mesh.length >= top.v.length); for (let j = 0; j < mesh.length; j += 8) {
assert(Math.abs(mesh[j + 1] - T.height(mesh[j], mesh[j + 2]) - .134) < .0001, 'pavers follow the terrain triangulation'); assert(Math.abs(mesh[j] - at(mesh[j + 2])[0]) < 1.002, 'only resurface the existing footway'); } });
test('the uphill garden wall follows the south side of the ramp and clears the lower door and upper turn', () => { const run = site.retainingFootprints[0].coordinates[0], westEnd = run[0], eastEnd = run[1];
assert(westEnd[0] > -177 && eastEnd[0] < -141, 'only the observed middle run'); const grade = point => { const [a, b] = west.slice(1, 3); return a[1] + (b[1] - a[1]) * (point[0] - a[0]) / (b[0] - a[0]); };
for (const p of run) assert(p[1] - grade(p) > 1.60, 'paved path and grass margin are clear'); const g = groups.get(site.wallKey + 'core')[0].g, terrain = T.warp(site.wallKey + 'core', g); assert.equal(terrain.v.length, g.v.length);
for (let i = 0; i < g.v.length; i += 8) assert(Math.abs(terrain.v[i + 1] - g.v[i + 1] - T.height(g.v[i], g.v[i + 2])) < .0001, 'both sides meet the local TIN'); const ring = site.retainingFootprints[1].coordinates[0];
assert(Math.max(...ring.map(p => p[1])) - Math.min(...ring.map(p => p[1])) > 1.20, 'lower stone return'); assert(groups.get(site.wallKey + 'lattice')[0].g.v.length > 10000); });
const manifest = 'assets/runtime-v46/scene/relief-effective.json', packet = 'assets/runtime-v46/scene/relief-walkways.json';
test('walk and guide in both directions from the northwest ramp through the two tablets', { skip: !fs.existsSync(path.join(H.APP, manifest)) || !fs.existsSync(path.join(H.APP, packet)) }, () => {
const scene = H.readJSON(manifest), campus = scene.campus; T.registerDecks(H.readJSON(packet)); const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, campus), gate = west[0], inside = lane[1];
for (const [start, end] of [[gate, inside], [inside, gate]]) { const route = Y.WalkNetwork.plan(campus, start, end); assert(route && !route.mapOnly && route.length > 40, 'ordinary walking route'); assert(walker.enter(route.points[0]));
let passed = false; for (let d = 0; d < route.length + .125; d += .125) { const s = Math.min(d, route.length); assert(walker.follow(route, s, .06), 'guided route ' + s.toFixed(3));
if (Math.hypot(walker.position[0] - at(site.stones[0].z)[0], walker.position[1] - site.stones[0].z) < .17) passed = true; }
assert(passed, 'walked through the measured gap on #257'); }
for (const offset of [-.75, 0, .75]) { const origin = at(316.2); origin[0] += offset; assert(walker.enterNearby(origin)); const trace = [origin];
for (let j = 1; j < 139; j++) { const p = at(316.2 + j * .13); p[0] += offset; assert(walker.tryStep(p), 'free walk ' + [offset, j]); trace.push(p); }
for (const p of trace.slice(0, -1).reverse()) assert(walker.tryStep(p), 'return along the same strip'); }
for (const s of site.stones) assert(!walker.allowed([s.x, s.z]), 'guarded turtle cannot be crossed');
for (const building of [258, 801]) assert(!walker.allowed(Y.CAMPUS.features.find(f => f.properties.pickId === building).properties.centre)); }); }
// === yannan-garden-grade ===
{ const context = H.createContext(); H.loadScripts(context, ['data', 'math', 'geometry', 'footprints', 'm2c1-runtime-core']); const { CampusTerrain: terrain, Geo } = context.YY; const relief = H.readJSON('data/campus-relief.json');
terrain.configure(relief); const features = H.readJSON('data/campus.json').features, feature = id => features.find(f => f.properties.pickId === id);
const near = (actual, expected, tolerance = .003) => assert.ok(Math.abs(actual - expected) < tolerance, `${actual} should be within ${tolerance} m of ${expected}`); const along = (line, station, offset = 0) => {
for (let i = 1; i < line.length; i++) { const [x, z] = line[i - 1], dx = line[i][0] - x, dz = line[i][1] - z, length = Math.hypot(dx, dz);
if (station <= length) return [x + (dx * station - dz * offset) / length, z + (dz * station + dx * offset) / length]; station -= length; }
return line.at(-1); }; const renderedTop = (vertices, x, z) => { let top = -Infinity; for (let i = 0; i < vertices.length; i += 24) {
const v = vertices, dx1 = v[i + 8] - v[i], dz1 = v[i + 10] - v[i + 2], dx2 = v[i + 16] - v[i], dz2 = v[i + 18] - v[i + 2], det = dx1 * dz2 - dx2 * dz1; if (Math.abs(det) < 1e-8) continue;
const dx = x - v[i], dz = z - v[i + 2], a = (dx * dz2 - dz * dx2) / det, b = (dx1 * dz - dz1 * dx) / det;
if (a >= -1e-6 && b >= -1e-6 && a + b <= 1.000001) top = Math.max(top, v[i + 1] + a * (v[i + 9] - v[i + 1]) + b * (v[i + 17] - v[i + 1])); }
return top; };
test('all three garden approaches carry the paved surface and walking height through the turn', () => { const north = feature(234).geometry.coordinates, south = feature(465).geometry.coordinates;
for (const [line, length, rise] of [[north, 65, 1.70], [[...north].reverse(), 33, .94], [[...south].reverse(), 46.0, .71]]) { const y = .034, pavement = terrain.warp('footpaths-pond-garden', Geo.ribbon(line, 2, y)).v;
near(terrain.height(...along(line, length)) - terrain.height(...line[0]), rise, .045); for (const offset of [-.70, 0, .70]) { let previous = terrain.height(...along(line, .25, offset)); for (let s = .50; s < length; s += .25) {
const p = along(line, s, offset), h = terrain.walkHeight(...p); near(h, terrain.height(...p), 1e-8); near(renderedTop(pavement, ...p), h + y, .001); assert.ok(Math.abs(h - previous) < .058, 'a quarter-metre sample crossed a ledge');
previous = h; } } } });
test('the residential foundations rise together while the union office remains level with the alley', () => { const oldMetres = new Map([[5, 4.69], [258, 3.85], [259, 3.98], [260, 4.30], [261, 4.21], [262, 4.51],
[263, 4.05], [264, 4.23], [265, 4.45], [266, 4.56], [267, 4.43], [268, 4.50], [269, 3.69], [801, 3.81], [802, 3.95], [803, 4.18], [804, 4.30]]); for (const [id, old] of oldMetres) { const centre = feature(id).properties.centre;
near(terrain.objectHeight(id, ...centre), old + .90, .00001); near(terrain.height(...centre), old + .90, .060); }
near(terrain.objectHeight(254, -205, 392), 3.97); near(terrain.objectHeight(1339, -154.16, 481.4), 4.47); near(terrain.height(-139.3, 487.0), 4.48649, .002); near(terrain.height(-134.56, 483.66), 4.50, .01);
near(terrain.height(-135.23, 472.02), 4.52, .01); near(terrain.height(-135.91, 460.37), 5.14, .01); near(terrain.height(-128.4, 478.6), 5.41908, .002); });
test('the outer roads and both faces of the masonry retain the lower soil datum', () => {
const controls = [[-53.94, 306.7168], [-195.541, 306.511], [-205.0845, 392.4015], [-133.939, 501.11], [-8.7, 398], [-30, 491], [-120, 312], [-184.0, 408]];
const old = [3.72407, 2.90272, 3.96306, 4.61227, 4.44681, 4.83343, 3.76000, 4.05407]; const field = H.readJSON('data/yiyuan-road-survey.json').boundedRefinement; function surveyOffset([x, z], corners) {
const u = (x - field.origin[0]) / field.spacingMetres, v = (z - field.origin[1]) / field.spacingMetres; const col = Math.floor(u), row = Math.floor(v), dx = u - col, dz = v - row;
const mm = [row, row + 1].flatMap(j => { const [first, values] = field.displacementRowsMM[j]; return [col, col + 1].map(i => values[i - first] ?? 0); }); assert.deepEqual(mm, corners);
return ((1 - dz) * ((1 - dx) * mm[0] + dx * mm[1]) + dz * ((1 - dx) * mm[2] + dx * mm[3])) / 1000; }
const shifts = new Map([[3, surveyOffset(controls[3], [25, 24, 33, 31])], [5, surveyOffset(controls[5], [3, 3, 4, 4])]]); controls.forEach((p, i) => near(terrain.height(...p), old[i] + (shifts.get(i) ?? 0)));
const wallX = -11.174391 + (385 - 331.004885) * (-8.822990 + 11.174391) / (413.502813 - 331.004885); const wall = terrain.height(wallX, 385), street = terrain.height(wallX + .55, 385), garden = terrain.height(wallX - 1.25, 385);
near(wall, street, .06); near(garden - wall, .9, .06); });
test('steep soil remains against the stone enclosure and every garden face keeps its renderer winding', () => { context.YY.Fences35 = { render() {} }; H.loadScripts(context, ['architecture-v30', 'yannan-perimeter319']);
const walls = context.YY.YannanPerimeter319.input.segments.flatMap(s => s.localXZ.slice(1).map((end, i) => [s.localXZ[i], end])); const wallDistance = (x, z) => Math.min(...walls.map(([[ax, az], [bx, bz]]) => {
const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - t * dx, z - az - t * dz); })); const v = relief.vertices, indices = relief.triangles;
for (let i = 0; i < indices.length; i += 3) { const a = 3 * indices[i], b = 3 * indices[i + 1], c = 3 * indices[i + 2], x = v[a], z = v[a + 1]; if (x < -201 || x > -7 || z < 294 || z > 496) continue;
const dx1 = v[b] - x, dz1 = v[b + 1] - z, dx2 = v[c] - x, dz2 = v[c + 1] - z, y1 = (v[b + 2] - v[a + 2]) / 100, y2 = (v[c + 2] - v[a + 2]) / 100; const area = dx1 * dz2 - dx2 * dz1, f = Math.fround;
const renderArea = (f(v[b]) - f(x)) * (f(v[c + 1]) - f(z)) - (f(v[c]) - f(x)) * (f(v[b + 1]) - f(z)); assert.ok(area * renderArea > 0, 'a grade break collapsed or reversed at float32 precision');
const grade = Math.hypot(y1 * dz2 - y2 * dz1, dx1 * y2 - dx2 * y1) / Math.abs(area); assert.ok(grade < 8, 'an almost collinear ground face introduced a spurious near-vertical grade');
const reliefRange = Math.max(0, y1, y2) - Math.min(0, y1, y2);
if (grade > 1 && reliefRange > .045) assert.ok(wallDistance((x + v[b] + v[c]) / 3, (z + v[b + 1] + v[c + 1]) / 3) <= 1.8, 'a steep new earth face crossed an opening beyond the retaining wall'); } });
test('the exposed soil at both forks joins the paved edges without a crease', () => { const forks = [
{ line: [[-61, 310.35], [-52, 310.35]], width: 9, sections: [[-60.0, 307.0, 311.55], [-58.6, 307, 310.65], [-57.5, 307, 310.2], [-54.13, 307, 308.55], [-53.6, 307, 308.25]] },
{ line: [[-193, 311.5], [-169, 311.5]], width: 12, sections: [[-190, 309.1, 310.6], [-184.18, 309, 314.7], [-180, 309, 314.7], [-175, 309, 314.9], [-171, 309, 314.7]] }]; for (const fork of forks) {
const ground = terrain.warp('campus-land-garden', Geo.ribbon(fork.line, fork.width, .02)).v; for (const [x, low, high] of fork.sections) { let previous = renderedTop(ground, x, low); for (let z = low + .05; z <= high; z += .05) {
const h = renderedTop(ground, x, z); near(h, terrain.walkHeight(x, z) + .02, .001); assert.ok(h - previous < .022 && h >= previous - .002, 'spurious crease across the open soil shoulder'); previous = h; } } } }); }
// === yannan-hall-court ===
{ function scene() { const env = H.createContext();
H.loadScripts(env, ['data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-core', 'm2c1-bake-adapters', 'architecture-v30', 'landscape-v42', 'm2c1-runtime-core', 'visibility', 'walk-network', 'm2c2-runtime-live-east']);
H.loadAppSlice(env); env.YY.CampusTerrain.configure(H.readJSON('data/campus-relief.json')); return env.YY; }
const areaXZ = vertices => { let total = 0; for (let i = 0; i < vertices.length; i += 24) { const ax = vertices[i + 8] - vertices[i], az = vertices[i + 10] - vertices[i + 2];
const bx = vertices[i + 16] - vertices[i], bz = vertices[i + 18] - vertices[i + 2]; total += Math.abs(ax * bz - bx * az) * .5; }
return total; };
test('the tilted plaza loses only the courtyard opening and preserves its vertex attributes', () => { const Y = scene(), court = Y.YannanHallCourt, g = new Y.Geo.Geometry(), normal = [0, 1, 0];
const triangle = (a, b, c) => { for (const [x, z] of [a, b, c]) g.vertex([x, .2 * x - .1 * z, z], normal, [x / 4, z / 8]); };
triangle([10, 299], [55, 344], [55, 299]); triangle([10, 299], [10, 344], [55, 344]); triangle([399, 499], [401, 502], [403, 495]); const input = Float32Array.from(g.v), outside = input.slice(-24);
for (const key of ['ground-plate-0-top-pond-ground-cut-0', 'geographic-basemap-pond-ground-cut-1', 'campus-land-pond-ground-cut-2']) { const revised = court.cutGround(key, { v: input });
assert(revised); assert(Math.abs(areaXZ(input) - areaXZ(revised.v) - 24.57) < .001); assert.deepEqual(Array.from(revised.v.slice(-24)), Array.from(outside)); assert.equal(court.cutGround(key, revised), null);
for (let i = 0; i < revised.v.length; i += 8) { const [x, y, z, nx, ny, nz, u, v] = revised.v.subarray(i, i + 8); assert(Math.abs(y - (.2 * x - .1 * z)) < .00001); assert(Math.abs(u - x / 4) < .00001 && Math.abs(v - z / 8) < .00001);
assert.deepEqual([nx, ny, nz], [0, 1, 0]); } }
assert.equal(court.cutGround('footpaths-pond-ground-cut-6', { v: input }), null); });
test('the three visitor lines descend every drawn tread, stop at the closed doors, and return to the plaza', () => { const Y = scene(), court = Y.YannanHallCourt, net = { network: { nodes: [], edges: [] } };
const base = Y.CampusTerrain.objectHeight(196, 39.2, 322.3315), levels = new Set(); court.emit({ add(key, g, m, col, meta) { assert.equal(meta[1], 196); assert(g.v.every(Number.isFinite)); if (key === 'yannan196-hall-court-paving') {
for (let i = 0; i < g.v.length; i += 24) { const y = g.v[i + 1]; assert.equal(y, g.v[i + 9]); assert.equal(y, g.v[i + 17]); levels.add(Math.round(1e5 * (y + base))); } } } }); assert.equal(levels.size, 10); for (const u of [-.95, 0, .95]) {
const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, net), start = court.world(u, -8.02), pathPts = [], visited = new Set(); assert(walker.enterNearby(start)); for (let i = 1; i <= 160; i++) {
const v = -8.02 + i * .048, p = court.world(u, v); if (!walker.tryStep(p)) break; pathPts.push(p); if (v > -6.3) visited.add(Math.round(1e5 * walker.supportHeight())); }
assert.deepEqual(visited, levels); assert(!walker.tryStep(court.world(u, -.32)), 'closed door must stop a walker'); for (const p of pathPts.slice(0, -1).reverse()) assert(walker.tryStep(p)); assert(walker.tryStep(start)); }
for (const side of [-1, 1]) { const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, net); assert(walker.enterNearby(court.world(0, -1.55))); for (let i = 1; i <= 30; i++) assert(walker.tryStep(court.world(side * i * .05, -1.55)));
assert(!walker.tryStep(court.world(side * 1.80, -1.55)), 'side coping and rail must block lateral passage'); } });
test('the dining roof spans the opposing wall faces while both end returns stop the visitor', () => { const Y = scene(), court = Y.YannanHallCourt, net = { network: { nodes: [], edges: [] } }, tris = [];
court.emit({ add(key, g, m, color, metadata) { if (!key.startsWith('yannan196-hall-contact-')) return; assert.equal(metadata[1], 196);
for (let i = 0; i < g.v.length; i += 24) tris.push([0, 8, 16].map(j => Y.M.apply(m, [g.v[i + j], g.v[i + j + 1], g.v[i + j + 2], 1]))); } }); const highestRoof = (x, z) => { let h = -Infinity; for (const [a, b, c] of tris) {
const ux = b[0] - a[0], uz = b[2] - a[2], vx = c[0] - a[0], vz = c[2] - a[2], den = ux * vz - uz * vx; if (Math.abs(den) < 1e-8) continue; const u = ((x - a[0]) * vz - (z - a[2]) * vx) / den, v = (ux * (z - a[2]) - uz * (x - a[0])) / den;
if (u >= -1e-7 && v >= -1e-7 && u + v <= 1 + 1e-7) h = Math.max(h, a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1])); }
return h; }; const w = Y.WalkNetwork.createWalker(Y.CAMPUS, net); for (let x = 1; x <= 26; x += .5) { const north = 320.301 - (x + 4.356) * .677 / 30.703, south = 324.443 - (x - .461) * 4.275 / 81.296;
for (const k of [0, .25, .5, .75, 1]) { const z = north + k * (south - north), h = highestRoof(x, z); assert(h > 7.05 && h < 7.40, 'roof must span all the way to both old walls'); assert(w.blocked([x, z])); } }
for (const [start, direction, z] of [[-2.7, 1, 322], [28.3, -1, 321.3]]) { assert(w.enterNearby([start, z])); let x = start; for (let i = 0; i < 100; i++) { if (!w.tryStep([x + .06 * direction, z])) break; x += .06 * direction; }
assert(Math.abs(x - (direction > 0 ? .20 : 26.49)) < .10); assert(w.crosses([start, z], [12, z])); }
assert.equal(highestRoof(28, 321.5), -Infinity); assert.equal(highestRoof(...court.world(0, -2)), -Infinity); for (const p of [[-8, 322], [36.2, 318], court.world(0, -2)]) assert(!w.blocked(p)); });
test('only the old guards and coping inside the new contact are trimmed', () => { const Y = scene(), C = Y.YannanHallCourt, geometry = Y.Geo.box(); const row = (x, length, axis, material, height, owner = 196) => {
const data = new Float32Array(28); data.set(Y.M.identity()); data[axis] = length; data[5] = height; data[12] = x; data[14] = 320; data[20] = material; data[21] = owner; return data; };
const caps = [row(11, 30.8, 0, 24, .30), row(11, 30.86, 0, 25, .075), row(11, 30.8, 0, 24, .66), row(11, 30.8, 0, 24, .3, 45)]; const wire = [row(-4.35, 30.7, 4, 9, 0), row(-.95, 0, 4, 9, .29), row(3, 0, 4, 9, .29)];
for (const [key, rows, count] of [['062-face-south-box', caps, 6], ['062-face-south-cyl8_1', wire, 3]]) { const original = Float32Array.from(rows.flatMap(r => Array.from(r)));
const out = C.fit(key, original, null, geometry); assert.equal(out.count, count); assert.equal(out.geometry, geometry); assert.equal(C.fit(key, out.data, out.spatial, geometry), null); assert.equal(out.spatial.length, count * 5);
const at = i => out.data.subarray(i * 28, i * 28 + 28); if (key.endsWith('box')) { assert.deepEqual(at(4), rows[2]); assert.deepEqual(at(5), rows[3]);
for (const i of [0, 2]) assert(Math.abs(at(i)[12] + at(i)[0] / 2 - C.contactRing[0][0]) < .00001); for (const i of [1, 3]) assert(Math.abs(at(i)[12] - at(i)[0] / 2 - C.contactRing[1][0]) < .00001); } else { assert.deepEqual(at(2), rows[1]);
assert(Math.abs(at(0)[12] + at(0)[4] - C.contactRing[0][0]) < .00001); assert(Math.abs(at(1)[12] - C.contactRing[1][0]) < .00001); } } }); }
// === yannan-house-steps ===
{ const packet = process.env.PKU_YANNAN_HOUSE_PACKET || path.join(H.APP, 'assets/runtime-v46/scene/relief-walkways.json'); function loadTerrain() { const { Y, T: t } = H.loadWalkEnv();
t.registerDecks(JSON.parse(fs.readFileSync(packet, 'utf8'))); return { Y, t }; }
test('Yannan 51 and 52 reach their closed doors over the drawn exterior stone and return', { skip: !fs.existsSync(packet) }, () => { const { Y, t } = loadTerrain(); for (const [id, leaf, normal, rim, rises, porch, doorFace] of [
[258, [-117.097672, 340.409332], [.013737665, .999905634], 3.077736, [[2.965, .159980]], .378489, .019], [259, [-84.382324, 341.827301], [.002724349, .999996289], 2.895012, [[2.785, .12], [2.465, .24], [2.145, .36]], .36, .058]]) {
const at = d => leaf.map((n, i) => n + normal[i] * d), w = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: [at(9), at(7)], w: 2 }] } });
const start = rim + 5, base = t.objectHeight(id, ...leaf); assert(w.enterNearby(at(start))); assert(Math.hypot(...w.position.map((p, i) => p - at(start)[i])) < .005); const trace = [[...w.position]]; let last = start, stop = null;
for (let d = start - .018; d > -.45; d -= .018) { const q = at(d); if (!w.tryStep(q)) { stop = q; break; } trace.push(q); last = d; }
assert(stop && last - doorFace >= .215 && last - doorFace <= .245, 'stop one body radius before the closed leaf'); assert(t.wallHits(...stop, w.supportHeight() + .23, w.supportHeight() + 1.68, .22));
assert(Math.abs(w.supportHeight() - base - porch) < .001); for (const [d, h] of rises) assert(Math.abs(w.surface(...at(d)) - base - h) < .001, 'exposed stone supports feet'); assert(!w.allowed(at(-.85)), 'the interior remains enclosed');
for (const q of trace.slice(0, -1).reverse()) assert(w.tryStep(q), 'continuous descent'); } });
test('No.57 has two grounded exterior stones, a supported sill and solid paired gate piers', { skip: !fs.existsSync(packet) }, () => { const { Y, t } = loadTerrain(), centre = -60.216381, base = t.objectHeight(5, centre, 470.50);
for (const offset of [0, -.39, .39, -.83, .83]) { const x = centre + offset, at = z => [x, z], network = { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: [at(476), at(474)], w: 2 }] };
const w = Y.WalkNetwork.createWalker(Y.CAMPUS, { network }); assert(w.enterNearby(at(473.3))); assert(Math.hypot(...w.position.map((p, i) => p - at(473.3)[i])) < .005); const trace = []; let blocked;
for (let z = 473.28; z > 470.2; z -= .012) { const q = at(z); if (!w.tryStep(q)) { blocked = q; break; }
const y = w.supportHeight(); if (z < 472.05 && z > 470.82) { const h = z > 471.31 ? .073 : .155; assert(Math.abs(y - base - h) < .001, 'feet lie on each exposed tread'); }
trace.push([q, y]); }
assert(blocked && t.wallHits(...blocked, w.supportHeight() + .23, w.supportHeight() + 1.68, .22)); const pier = Math.abs(offset) > .8, stop = blocked[1];
assert(pier ? stop > 471.12 && stop < 471.15 : stop > 470.77 && stop < 470.80, 'correct physical stopping face'); assert(Math.abs(w.supportHeight() - base - (pier ? .155 : .165)) < .001);
assert(!w.allowed(at(469.9)), 'gate interior stays enclosed'); for (const [q, y] of trace.slice(0, -1).reverse()) { assert(w.tryStep(q)); assert(Math.abs(w.supportHeight() - y) < .001, 'descent uses the same stone'); } } });
test('Wang Li residence climbs the central stair, turns within the south loggia and stops at its closed door', { skip: !fs.existsSync(packet) }, () => { const { Y, t } = loadTerrain(), r = .0006574, c = Math.cos(r), s = Math.sin(r);
const at = (u, v) => [-80.266502 + u * c + v * s, 389.681 - u * s + v * c], base = t.objectHeight(260, ...at(0, 0)); for (const offset of [0, -.43, .43]) {
const pths = [at(offset, 7.8), at(offset, 4.08), at(2.94 + offset, 4.08), at(2.94 + offset, 2.75)]; const network = { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: [at(offset, 11), at(offset, 9)], w: 2 }] };
const w = Y.WalkNetwork.createWalker(Y.CAMPUS, { network }); assert(w.enterNearby(pths[0])); assert(Math.hypot(...w.position.map((n, i) => n - pths[0][i])) < .005); const forward = []; let stop = null;
for (let leg = 1; leg < pths.length && !stop; leg++) { const a = pths[leg - 1], b = pths[leg], steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .014);
for (let j = 1; j <= steps; j++) { const q = a.map((n, i) => n + (b[i] - n) * j / steps); if (!w.tryStep(q)) { stop = q; break; } forward.push([q, w.supportHeight()]); } }
assert(stop && stop[1] > 393.10 && stop[1] < 393.13, 'cross the central arcade and reach the recessed leaf'); assert(t.wallHits(...stop, w.supportHeight() + .23, w.supportHeight() + 1.68, .22));
for (const [v, h] of [[6.30, .111], [5.91, .215], [5.52, .32007], [4.12, .32007]]) assert(Math.abs(w.surface(...at(offset, v)) - base - h) < .001, 'registered stone supports the approach');
assert(!w.allowed(at(2.94, 2.60)), 'rear rooms stay closed'); assert(t.wallHits(...at(1.69, 5.11), base + .55, base + 1.85, .22), 'original numbered pier stays solid');
for (const [q, h] of forward.slice(0, -1).reverse()) { assert(w.tryStep(q), 'continuous return from the door around the corner'); assert(Math.abs(w.supportHeight() - h) < .001); } } });
test('No.53 south porch supports all three treads and blocks both piers and the closed leaves', { skip: !fs.existsSync(packet) }, () => {
const { Y, t } = loadTerrain(), site = Y.WalkNetwork.yannan53Porch, toe = site.paving.at(-1), stop = site.route.at(-1);
const w = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: [toe, stop], w: 1.4 }] } });
const distance = Math.hypot(stop[0] - toe[0], stop[1] - toe[1]), n = stop.map((v, i) => (v - toe[i]) / distance); const at = (d, u = 0) => [toe[0] + d * n[0] - u * n[1], toe[1] + d * n[1] + u * n[0]];
const base = t.objectHeight(263, ...stop), top = d => w.surface(...at(d)) - base; assert(t.hasCourt(263)); for (const [d, h] of [[.12, .18], [.43, .32], [.72, .46], [1.55, .46], [distance, .46]]) {
assert(Math.abs(top(d) - h) < .002, 'stone height at ' + d); assert(Math.abs(t.courtFloor(263, ...at(d)) - base - h) < .002); }
for (const [a, b] of [[-.65, distance], [distance, -.65]]) { w.position = at(a); w.supportPoint = null; const steps = Math.ceil(Math.abs(b - a) / .045); for (let i = 1; i <= steps; i++) assert(w.tryStep(at(a + (b - a) * i / steps))); }
for (const u of [-2.06 + .90, 2.06 + .90]) { const p = at(1.21, u); assert(!w.canStand(p, w.surface(...p)), 'solid brick pier'); }
const closed = at(distance + .47); assert(!w.canStand(closed, w.surface(...closed)), 'closed door leaf'); assert.equal(t.courtFloor(263, ...at(1.3, 5)), null, 'the garden beside the porch remains soil'); }); }
// === yannan-south-guide ===
{ function scene() { const c = H.createContext({ YY: { Architecture30: {}, Fences35: {}, Landscape42: { elevation: () => 0 } } });
H.loadScripts(c, ['data', 'math', 'geometry', 'footprints', 'architecture-v30', 'yannan-perimeter319', 'm2c2-runtime-live-west']); c.YY.Landscape42.elevation = () => 0; const Y = c.YY, parts = new Map();
Y.YannanRoadside.emit({ add(key, g, m, col, p) { const points = []; for (let i = 0; i < g.v.length; i += 8) points.push(Y.M.apply(m, [...g.v.slice(i, i + 3), 1]).slice(0, 3));
const group = parts.get(key) || []; group.push({ points, m, p }); parts.set(key, group); } }); return { Y, parts }; }
test('the southwest guide and grey brick return meet the photographed stone wall while leaving the mapped footway clear', () => {
const { Y, parts } = scene(), frame = Y.YannanRoadside.entranceFrame(), road = Y.CAMPUS.features.find(f => f.properties.pickId === 465), axis = road.geometry.coordinates;
const name = k => 'yannan838-south-guide-' + k, entries = ['return-brick', 'return-stone', 'plaque', 'red', 'charcoal', 'map-ground', 'lettering', 'map-ink']; for (const item of entries) {
const group = parts.get(name(item)); assert.equal(group.length, item.startsWith('return-') ? 5 : 1); for (const row of group) { assert.equal(row.p[1], 838); assert.equal(row.m[13], 0); }
for (const [x, y, z] of group.flatMap(row => row.points)) { const d = Math.min(...axis.slice(1).map((b, i) => Y.Footprints.distSegment([x, z], axis[i], b))); assert.ok(d >= road.properties.width / 2 + .28, item + ' footway margin'); } }
const bronze = parts.get(name('plaque'))[0], red = parts.get(name('red'))[0], charcoal = parts.get(name('charcoal'))[0]; assert.deepEqual(Array.from(red.m), Array.from(charcoal.m)); assert.ok(bronze.m[12] < red.m[12]);
const rows = parts.get(name('return-brick')), brick = rows.flatMap(r => r.points); const tip = parts.get(name('post-blue')).reduce((sum, r) => sum + r.m[14] / 2, 0); assert.ok(Math.abs(Math.min(...brick.map(v => v[2])) - tip) < .02);
for (let i = 1; i < rows.length; i++) { const projection = row => row.points.map(([x, y, z]) => Math.sin(frame.r) * x + Math.cos(frame.r) * z);
assert.ok(Math.abs(Math.min(...projection(rows[i - 1])) - Math.max(...projection(rows[i]))) < .0001); }
const house = Y.CAMPUS.features.find(f => f.properties.pickId === 266); assert.ok(brick.every(([x]) => house.properties.bounds[0] - x > 1.8)); for (const id of [257, 460]) {
const branch = Y.CAMPUS.features.find(f => f.properties.pickId === id), line = branch.geometry.coordinates;
for (const [x, y, z] of brick) assert.ok(line.slice(1).every((b, i) => Y.Footprints.distSegment([x, z], line[i], b) > branch.properties.width / 2 + .28)); }
assert.ok(Math.max(...brick.map(v => v[2])) <= frame.origin[1] - .19); const edgeWidth = Y.YannanPerimeter319.dimensions.thickness / 2, outward = [Math.sin(frame.r), Math.cos(frame.r)];
const offsets = bronze.points.map(([x, y, z]) => (x - frame.origin[0]) * outward[0] + (z - frame.origin[1]) * outward[1]); assert.ok(Math.min(...offsets) < edgeWidth && Math.max(...offsets) > edgeWidth + .025);
const grass = parts.get('site-walk-yannan-grass')[0].points; assert.ok(grass.every(v => v[0] >= frame.origin[0] + 2.4 - .0001)); const paving = parts.get('site-walk-yannan-paving')[0].points;
assert.ok(paving.some(v => v[0] < frame.origin[0] + 2.4 && Math.abs(v[2] - frame.origin[1]) < .35)); });
test('two inner blue bollards straddle footway 465 north of the union building and clear the public roadway', () => { const { Y, parts } = scene(), rows = parts.get('yannan838-south-guide-post-blue');
const road = id => Y.CAMPUS.features.find(f => f.properties.pickId === id); const dist = (f, p) => Math.min(...f.geometry.coordinates.slice(1).map((b, i) => Y.Footprints.distSegment(p, f.geometry.coordinates[i], b)));
assert.equal(rows.length, 2); const p = rows.map(r => [r.m[12], r.m[14]]); const separation = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]); assert.ok(separation - 2 * .089 > 1.35);
for (const q of p) { assert.ok(Math.abs(dist(road(465), q) - .77) < .0001); assert.ok(dist(road(77), q) > 25); assert.ok(q[1] < road(1339).properties.bounds[1]); }
for (const key of ['post-band', 'post-shoe']) { const other = parts.get('yannan838-south-guide-' + key); assert.equal(other.length, 2); for (let i = 0; i < 2; i++) assert.deepEqual(Array.from(other[i].m), Array.from(rows[i].m)); } });
test('the low shrubs at No. 53 share root positions across their seasonal parts', () => { const { Y } = scene(), rows = new Map(), parts = { twigs: { plantSeasons: 15 }, leaves: { plantSeasons: 7 } };
Y.YannanRoadside.westGarden({ add(key, g, m, color, material) { const group = rows.get(key) || []; group.push({ g, point: [m[12], m[13], m[14]], owner: material[1] }); rows.set(key, group); } }, parts);
const stems = rows.get('yannan53-shrub-stems'), foliage = rows.get('yannan53-shrub-leaves'); assert.equal(stems.length, 5); assert.equal(new Set(stems.map(s => s.point.join(','))).size, 5); for (const [i, stem] of stems.entries()) {
assert.equal(stem.g, parts.twigs); assert.equal(foliage[i].g, parts.leaves); assert.deepEqual(stem.point, foliage[i].point); assert.equal(stem.owner, 0); assert(Math.abs(stem.point[1] - .032) < 1e-6); } }); }
// === yannan-south-paving ===
{ const context = H.createContext(); H.loadScripts(context, ['data', 'math', 'geometry', 'm2c2-runtime-live-east', 'm2c2-runtime-live-west']);
const Y = context.YY, paving = Y.YannanSouthPaving, road = Y.CAMPUS.features.find(f => f.properties.pickId === 465);
const ribbon = id => { const f = Y.CAMPUS.features.find(f => f.properties.pickId === id); return Y.Geo.ribbon(f.geometry.coordinates, f.properties.width, .12).v; };
const north = ribbon(234), south = ribbon(465), merged = Float32Array.from([...north, ...south]); const source = new Float32Array(28); source.set(Y.M.identity()); source[20] = 7;
const spatial = new Float32Array(5), geometry = { v: merged }, fit = paving.fit(paving.sourceKey, source, geometry, spatial);
const emitted = {}; paving.emit({ add(key, g, m, tint, meta) { emitted[key] = { key, v: g.v, m, tint, meta }; } }); const patch = emitted[paving.key], kept = emitted[paving.retainedKey];
const area = v => { let a = 0; for (let i = 0; i < v.length; i += 24) a += Math.abs((v[i + 8] - v[i]) * (v[i + 18] - v[i + 2]) - (v[i + 10] - v[i + 2]) * (v[i + 16] - v[i])) / 2; return a; };
const orphan = [[-44.50341796875, 305.5101013183594], [-44.96500015258789, 304.6230010986328], [-44.95208045659211, 305.74216442731426]].flatMap(([x, z]) => [x, 0, z, 0, 1, 0, 0, 0]); const count = (v, x, z) => { let n = 0;
for (let i = 0; i < v.length; i += 24) { const dx = x - v[i], dz = z - v[i + 2], ux = v[i + 8] - v[i], uz = v[i + 10] - v[i + 2], vx = v[i + 16] - v[i], vz = v[i + 18] - v[i + 2], det = ux * vz - uz * vx;
if (Math.abs(det) < 1e-11) continue; const u = (dx * vz - dz * vx) / det, w = (ux * dz - uz * dx) / det; if (u >= 0 && w >= 0 && u + w <= 1) n++; }
return n; };
test('three overlapped mouths and the photographed alley are the only completed source spans removed', () => { assert.equal(fit.data, source); assert.equal(fit.spatial, spatial);
assert.deepEqual(fit.geometry.v, Float32Array.from(north.slice(48, -48))); assert.equal(paving.fit(paving.sourceKey, source, fit.geometry, spatial), null); assert.equal(paving.fit('route-1098', source, geometry, spatial), null);
assert.deepEqual(Array.from(fit.removedTriangles), [0, 1, 8, 9, 10, 11, 12, 13]); assert.deepEqual(Array.from(kept.meta), [7, 0, 0, 0]); assert.equal(kept.tint, '#cbc7b7');
const recovered = area(merged) - area(fit.geometry.v) - area(kept.v) - area(patch.v); assert(Math.abs(recovered - (5.97554 + 8.55172 + 4.00340 + .252562)) < .001); assert(area(patch.v) > 46.5 && area(patch.v) < 46.7);
const zs = patch.v.filter((_, i) => i % 8 === 2); assert(Math.min(...zs) > 471.9 && Math.max(...zs) < 495.36); });
test('the alley material uses the existing running bond with long bricks parallel to the walked lane', () => { assert.equal(patch.key, 'footpaths-pond-yannan-south-brick'); assert.deepEqual(Array.from(patch.meta), [55, 465, 0, 0]);
const [a, b] = road.geometry.coordinates, dx = a[0] - b[0], dz = a[1] - b[1], length = Math.hypot(dx, dz); for (let i = 0; i < patch.v.length; i += 8) { const x = patch.v[i] - b[0], z = patch.v[i + 2] - b[1];
assert(Math.abs(patch.v[i + 6] - 3 * (x * dx + z * dz) / length) < .00001); assert(Math.abs(patch.v[i + 7] - 3 * (-x * dz + z * dx) / length) < .00001); assert.equal(patch.v[i + 4], 1); } });
test('each road edge has one visible material wherever the terminal path and carriageway used to coincide', () => { const entries = [[234, 0, [[122, 1], [122, 2], [161, 6]]], [234, 4, [[122, 0], [446, 3]]], [465, 1, [[77, 7], [77, 8]]]];
for (const [id, seg, roads] of entries) { const v = ribbon(id).slice(seg * 48, (seg + 1) * 48), roadMesh = roads.flatMap(([rid, segment]) => ribbon(rid).slice(segment * 48, (segment + 1) * 48));
const xs = v.filter((_, i) => i % 8 === 0), zs = v.filter((_, i) => i % 8 === 2); let contact = 0; for (let x = Math.min(...xs) + .024; x < Math.max(...xs); x += .09) for (let z = Math.min(...zs) + .039; z < Math.max(...zs); z += .09) {
const onRoad = count(roadMesh, x, z) > 0, onOld = count(v, x, z) > 0; if (!onOld) continue; const onNew = count(kept.v, x, z); assert.equal(onNew, onRoad || count(orphan, x, z) > 0 ? 0 : 1); if (onRoad) contact++; }
assert(contact > 350); } });
test('only the disconnected corner beyond the northeast asphalt gives way to the grass shoulder', () => { assert.equal(count(kept.v, -44.847, 305.067), 0); assert.equal(count(kept.v, -54.618, 309.651), 1);
assert(Math.abs(area(orphan) - .2525624) < .000001); });
test('walking at the northeast fork follows the bare shoulder and adjoining paved arms', () => { const { Y: wY } = H.loadWalkEnv(['m2c2-runtime-live-east', 'm2c2-runtime-live-west']); const { CampusTerrain, WalkNetwork, CAMPUS } = wY;
const fork = CAMPUS.features.find(f => f.properties.pickId === 234); const network = { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: fork.geometry.coordinates, w: fork.properties.width }] };
const walker = WalkNetwork.createWalker(CAMPUS, { network }); const roads = [...ribbon(122), ...ribbon(446)]; let soil = 0, paved = 0; for (let x = -45.5; x < -44.48; x += .033) for (let z = 304.58; z < 305.75; z += .031) {
if (!count(north, x, z)) continue; const onPaving = count(roads, x, z) || count(kept.v, x, z); if (onPaving) paved++; else soil++; const offset = walker.surface(x, z) - CampusTerrain.height(x, z);
assert(Math.abs(offset - (onPaving ? .12 : .02)) < .00001, `wrong support at ${x}, ${z}`); }
assert(soil > 200 && paved > 300); }); }
// === yannan268-details ===
{ const waterSrc = H.readSrc('m2c2-bake-water'); const dStart = waterSrc.indexOf('(function yannan268()'), dEnd = waterSrc.indexOf('const width=3.55,back=.335'); const detailsBody = 'const Y=YY;' + waterSrc.slice(dStart, dEnd) + '})();';
const makeKit = () => ({ wrapRender(obj, name, match, fn) { const prev = obj[name]; obj[name] = function (b, f, add) { return match(f) ? fn.call(this, b, f, add, prev) : prev.call(this, b, f, add); }; }, withProps(entries, fn) {
const saved = entries.map(([o, k, make]) => ({ o, k, own: Object.hasOwn(o, k), orig: o[k], next: make(o[k]) })); for (const s of saved) s.o[s.k] = s.next;
try { return fn(); } finally { for (const s of saved.reverse()) { if (s.own) s.o[s.k] = s.orig; else delete s.o[s.k]; } } } }); function capture(enabled, pick = 268, sealed = true) {
const c = H.createContext({ YY: { COLORS: { roof: '#636968', glass: '#546c76', wood: '#704c38', stone: '#bcbeba', wall: '#d3d2c8' } } });
const legacy = H.indexScripts(null).filter(s => /^src\/(?:legacy\/|clusters\/zone-01-legacy)/.test(s)).map(s => s.replace(/^src\//, '').replace(/\.js$/, ''));
H.loadScripts(c, ['data', 'math', 'geometry', 'footprints', 'core/builder-kit', 'engine', 'models', 'architecture-data', 'heritage-data', ...legacy, 'm2c1-bake-core', 'architecture-v30', 'm2c1-bake-heritage', 'm2c1-bake-adapters']);
if (enabled) { c.K = makeKit(); c.G = c.YY.Geo; c.M = c.YY.M; c.F = c.YY.Footprints; c.A = c.YY.Architecture30;
vm.runInContext(detailsBody.replace(sealed ? '__NO_MATCH__' : 'closeCuts(f,roofFaces,add);', ''), c, { filename: 'yannan268-details-slice.js' }); }
const Y = c.YY, out = [], raw = [], e = { buckets: new Map(), stats: { instances: 0 }, invalidateBucketIndex: Y.Engine.prototype.invalidateBucketIndex };
const b = new Y.Builder({ add(k, g, m, color, p, uv) { Y.Engine.prototype.add.call(e, k, g, m, color, p, uv); assert.deepEqual(Array.from(e.buckets.get(k).geometry.v), Array.from(new Float32Array(g.v))); out.push({ k, v: Array.from(g.v), m: Array.from(m), color, p: Array.from(p), uv }); } });
const roof = b.heritageRoof, mesh = b.mesh; let inRoof = false, inDoor = false; const door = b.heritageDoor; b.heritageDoor = function (...a) { inDoor = true; try { return door.apply(this, a); } finally { inDoor = false; } };
b.heritageRoof = function (...a) { inRoof = true; try { return roof.apply(this, a); } finally { inRoof = false; } }; const tracking = b.heritageRoof; b.mesh = function (k, g, x, y, z, sx, sy, sz, color, mat = 0, detail = 0, r = 0, uv) {
raw.push({ door: inDoor || k.startsWith('yannan268-') && !inRoof, roof: inRoof, k, v: Array.from(g.v), m: Array.from(Y.M.transform(this.world([x, y, z]), [sx, sy, sz], this.rotation + r)), color, mat, detail });
return mesh.call(this, k, g, x, y, z, sx, sy, sz, color, mat, detail, r, uv); };
const f = Y.CAMPUS.features.find(f => f.properties.pickId === pick), result = Y.Architecture30.render(b, f, (k, g, color, mat, id) => b.e.add(k, g, Y.M.identity(), color, [mat, id, 0, 0])); assert.equal(b.heritageRoof, tracking);
return { out, raw, result }; }
const isCentralPost = q => q.k === 'box' && Math.abs(q.m[12]) < .25 && Math.abs(q.m[13] - 1.93) < 1e-5 && Math.abs(q.m[0] - .11) < 1e-6 && Math.abs(q.m[5] - 3.12) < 1e-5 && Math.abs(q.m[10] - .11) < 1e-6;
const before = capture(false), after = capture(true); const apply = (m, p) => [0, 1, 2].map(i => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i]);
const sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const hit = (o, d, a, b, c) => {
const e = sub(b, a), f = sub(c, a), h = cross(d, f), det = dot(e, h); if (Math.abs(det) < 1e-9) return Infinity; const s = sub(o, a), u = dot(s, h) / det; if (u < 0 || u > 1) return Infinity;
const q = cross(s, e), v = dot(d, q) / det; if (v < 0 || u + v > 1) return Infinity; const t = dot(f, q) / det; return t > 1e-6 ? t : Infinity; };
test('target only: source outside roof and door remains exact, neighbouring house unchanged', () => {
const keep = q => q.raw.filter(q => !q.roof && !q.door && !isCentralPost(q) && !(q.k === 'box' && q.color === '#b3b4a9' && Math.abs(q.m[5] - .16) < 1e-6));
assert.ok(JSON.stringify(keep(before)) === JSON.stringify(keep(after)), 'source non-door/roof submissions differ'); assert.equal(JSON.stringify(capture(false, 267).out), JSON.stringify(capture(true, 267).out));
assert.equal(after.result.frame.r, before.result.frame.r); assert.equal(after.result.scale[0], before.result.scale[0]); assert.equal(after.result.scale[2], before.result.scale[2]); });
test('rolled roof retains tile detail and both roof directions, single leaf and independent transom survive Adapter', () => { assert.equal(after.raw.filter(q => q.k === 'yannan268-roll-roof').length, 2);
assert.equal(before.raw.filter(q => q.k === 'heritage-eave-tile').length, after.raw.filter(q => q.k === 'heritage-eave-tile').length);
for (const q of after.raw.filter(q => q.k === 'yannan268-roll-roof')) { assert.equal(q.v.length / 24, 96); assert.ok(q.v.some((v, i) => i % 8 === 1 && v > .4 && v < .6)); }
assert.equal(after.out.filter(q => q.k === 'v30-yannan268-single-glass').length, 1); assert.equal(after.out.filter(q => q.k === 'v30-yannan268-upper-transom-glass').length, 1);
assert.equal(after.out.filter(q => q.k === 'v30-yannan268-entry-step').length, 3); assert.ok(after.out.every(q => q.v.every(Number.isFinite) && q.m.every(Number.isFinite))); });
test('door and separate transom glazing clear all opaque geometry', () => {
const triangles = []; for (const q of after.out) { if (q.p[0] === 5) continue; for (let i = 0; i < q.v.length; i += 24) triangles.push([0, 8, 16].map(k => apply(q.m, q.v.slice(i + k, i + k + 3)))); }
for (const q of after.out.filter(q => ['v30-yannan268-single-glass', 'v30-yannan268-upper-transom-glass'].includes(q.k))) { const n = [q.m[8], q.m[9], q.m[10]], l = Math.hypot(...n), normal = n.map(x => x / l), d = normal.map(x => -x);
for (const x of [-.13, .13]) for (const y of [-.15, .15]) { const p = apply(q.m, [x, y, .5]), o = p.map((v, i) => v + normal[i] * .6); let nearest = Infinity; for (const t of triangles) nearest = Math.min(nearest, hit(o, d, ...t));
assert.ok(nearest >= .6 - 1e-5, `blocked ${q.k} ${nearest}`); } } });
test('cut shell only adds geometry, stays on mapped boundary and closes its roof intersections', () => { const open = capture(true, 268, false);
assert.equal(JSON.stringify(after.out.filter(q => q.k !== 'yannan268-cut-wall-shell')), JSON.stringify(open.out)); const shell = after.out.find(q => q.k === 'yannan268-cut-wall-shell'); assert.ok(shell && shell.v.length > 0);
const f = H.readJSON('data/campus.json').features.find(f => f.properties.pickId === 268), r = f.geometry.coordinates[0];
const distance = p => Math.min(...r.slice(1).map((b, i) => { const a = r[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[2] - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(p[0] - a[0] - t * dx, p[2] - a[1] - t * dz); }));
for (let i = 0; i < shell.v.length; i += 8) { const p = shell.v.slice(i, i + 3); assert.ok(distance(p) < 1e-5); assert.ok(p[1] >= .029 && p[1] <= 3.901); }
for (let i = 0; i < shell.v.length; i += 24) { const a = shell.v.slice(i, i + 3), b = shell.v.slice(i + 8, i + 11), c = shell.v.slice(i + 16, i + 19); assert.ok(dot(cross(sub(b, a), sub(c, a)), shell.v.slice(i + 3, i + 6)) > 0); } });
test('every roof-covered boundary sample has a wall below it, and rolled faces retain valid outward normals', () => {
const roofs = [], walls = [], f = H.readJSON('data/campus.json').features.find(f => f.properties.pickId === 268), r = f.geometry.coordinates[0];
for (const q of after.out) for (let i = 0; i < q.v.length; i += 24) { const t = [0, 8, 16].map(k => apply(q.m, q.v.slice(i + k, i + k + 3))); if (q.p[0] === 19) roofs.push(t); if (q.k === 'yannan268-cut-wall-shell') walls.push(t); }
let checked = 0; for (let i = 1; i < r.length; i++) { const a = r[i - 1], b = r[i], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), n = [-dz / len, 0, dx / len]; for (const t of [.1, .3, .5, .7, .9]) {
const p = [a[0] + dx * t, 5, a[1] + dz * t]; let nearest = Infinity; for (const tri of roofs) nearest = Math.min(nearest, hit(p, [0, -1, 0], ...tri)); if (!Number.isFinite(nearest)) continue; const top = 5 - nearest; if (top < .1) continue;
for (const y of [.1, top * .45, top * .85]) { const o = [p[0] + n[0] * .1, y, p[2] + n[2] * .1]; let wall = Infinity; for (const tri of walls) wall = Math.min(wall, hit(o, n.map(v => -v), ...tri));
assert.ok(Math.abs(wall - .1) < 1e-4, `open boundary ${i - 1}/${t}/${y}`); checked++; } } }
assert.ok(checked >= 30); for (const q of after.raw.filter(q => q.k.startsWith('yannan268-roll-'))) for (let i = 0; i < q.v.length; i += 24) { const a = q.v.slice(i, i + 3), b = q.v.slice(i + 8, i + 11), c = q.v.slice(i + 16, i + 19);
assert.ok(dot(cross(sub(b, a), sub(c, a)), q.v.slice(i + 3, i + 6)) > 0); }
const steps = after.out.filter(q => q.k === 'v30-yannan268-entry-step'); for (const q of steps) assert.ok(Math.abs(q.m[13] - q.m[5] / 2) < 1e-6, 'step grounded'); });
test('entire approach depth to the door is clear, with four side posts and original header retained', () => { assert.equal(before.raw.filter(isCentralPost).length, 1); assert.equal(after.raw.filter(isCentralPost).length, 0);
const posts = q => q.raw.filter(q => q.k === 'box' && Math.abs(q.m[0] - .11) < 1e-6 && Math.abs(q.m[5] - 3.12) < 1e-5 && Math.abs(q.m[10] - .11) < 1e-6); assert.equal(posts(after).length, 4);
const triangles = []; for (const q of after.out) for (let i = 0; i < q.v.length; i += 24) triangles.push([0, 8, 16].map(k => apply(q.m, q.v.slice(i + k, i + k + 3))));
const leaf = after.out.find(q => q.k === 'v30-yannan268-single-glass'), front = leaf.m[14] + .2; for (const x of [-.4, -.2, 0, .2, .4]) for (const y of [.65, 1.0, 1.4, 1.8]) {
const o = [leaf.m[12] + x, y, front + 3.5]; let nearest = Infinity; for (const t of triangles) nearest = Math.min(nearest, hit(o, [0, 0, -1], ...t)); assert.ok(nearest >= 3.5 - 1e-5, `door approach blocked ${x}/${y}/${nearest}`); } }); }
// === yannan268-platform331 ===
{ const { Y } = H.loadIndexChain({ until: 'src/scene-v29.js' });
const f = Y.CAMPUS.features.find(f => f.properties.pickId === 268), out = [], e = { buckets: new Map(), stats: { instances: 0 }, invalidateBucketIndex: Y.Engine.prototype.invalidateBucketIndex };
const b = new Y.Builder({ add(k, g, m, c, p, uv) { Y.Engine.prototype.add.call(e, k, g, m, c, p, uv); const v = e.buckets.get(k).geometry.v, pts = []; for (let i = 0; i < v.length; i += 8) pts.push(Y.M.apply(m, [...v.slice(i, i + 3), 1]).slice(0, 3)); out.push({ k, c, p: Array.from(p), pts, bb: [0, 1, 2].map(a => [Math.min(...pts.map(p => p[a])), Math.max(...pts.map(p => p[a]))]) }); } });
Y.Landscape42.withElevation(b, f, () => Y.Architecture30.render(b, f, (k, g, c, mat, id) => b.e.add(k, g, Y.M.identity(), c, [mat, id, 0, 0])));
const M = Y.M, platforms = out.filter(r => r.k === 'v30-box' && r.c === '#b3b4a9' && Math.abs(r.bb[1][1] - .3163101524) < 1e-5); const ray = (o, d, rows) => { let nearest = Infinity;
for (const r of rows) for (let i = 0; i < r.pts.length; i += 3) { const [a, b, c] = r.pts.slice(i, i + 3), e = M.sub(b, a), f = M.sub(c, a), h = M.cross(d, f), det = M.dot(e, h); if (Math.abs(det) < 1e-10) continue;
const s = M.sub(o, a), u = M.dot(s, h) / det, q = M.cross(s, e), v = M.dot(d, q) / det, t = M.dot(f, q) / det; if (u >= 0 && v >= 0 && u + v <= 1 && t > 1e-6) nearest = Math.min(nearest, t); }
return nearest; };
test('existing three veranda blocks reach the ground without moving their top or footprint', () => { assert.equal(platforms.length, 3);
const expected = [[-28.69774795, -23.84820008, 401.85801315, 404.25203323], [-20.02775323, -17.70185339, 401.85801315, 404.25203323], [-23.84820092, -20.02775276, 401.85801259, 402.52766857]]; platforms.forEach((r, i) => {
assert(r.bb[1][0] <= .0450001, `suspended base at ${r.bb[1][0]}`);
for (const [a, b] of [[r.bb[0][0], expected[i][0]], [r.bb[0][1], expected[i][1]], [r.bb[2][0], expected[i][2]], [r.bb[2][1], expected[i][3]]]) assert(Math.abs(a - b) < 2e-5); }); });
test('low horizontal rays hit both exposed platform fronts instead of passing beneath them', () => { for (const r of platforms.slice(0, 2)) for (const fraction of [.15, .5, .85]) for (const y of [.06, .10, .15]) {
const x = r.bb[0][0] + (r.bb[0][1] - r.bb[0][0]) * fraction, o = [x, y, r.bb[2][1] + .1]; assert(Math.abs(ray(o, [0, 0, -1], out) - .1) < 1e-5, `open undercroft at ${o}`); } });
test('three exposed tread heights remain unchanged', () => { const steps = out.filter(r => r.k === 'v30-yannan268-entry-step'); assert.equal(steps.length, 3); steps.forEach((r, i) => {
assert(Math.abs(r.bb[1][1] - [.1042780802, .2085561603, .3128342032][i]) < 1e-6); const x = (r.bb[0][0] + r.bb[0][1]) / 2, z = (r.bb[2][0] + r.bb[2][1]) / 2; assert(Math.abs((1 - ray([x, 1, z], [0, -1, 0], out)) - r.bb[1][1]) < 1e-6); });
}); }
// === yannan268-stairs201 ===
{ const waterSrc = H.readSrc('m2c2-bake-water'); const stairsStart = waterSrc.indexOf('const width=3.55,back=.335'), stairsEnd = waterSrc.indexOf('})();\n// --- trees-v46'); const stairsSlice = waterSrc.slice(stairsStart, stairsEnd);
const vertexHashes = new WeakMap(); const hash = v => crypto.createHash('sha256').update(JSON.stringify(v, (k, a) => {
if (k === 'v' && Array.isArray(a)) { let h = vertexHashes.get(a); if (!h) { h = crypto.createHash('sha256').update(JSON.stringify(a)).digest('hex'); vertexHashes.set(a, h); } return h; }
return a; })).digest('hex'); function capture(candidate) { const { Y } = H.loadIndexChain({ until: 'src/scene-v29.js', transform: (file, code) => (!candidate && file === 'src/m2c2-bake-water.js') ? code.replace(stairsSlice, '') : code });
const e = Object.create(Y.Engine.prototype); e.buckets = new Map(); e.stats = { instances: 0 }; let rows = []; const sourceCache = new WeakMap(), actualCache = new WeakMap(); const b = new Y.Builder({ add(k, g, m, col, p, uv) {
Y.Engine.prototype.add.call(e, k, g, m, col, p, uv); const cv = e.buckets.get(k).geometry.v; let actual = actualCache.get(cv); if (!actual) { const v = Array.from(cv); actual = { v, hash: hash(v) }; actualCache.set(cv, actual); }
let sh = sourceCache.get(g.v); if (!sh) { sh = hash(Array.from(g.v, Math.fround)); sourceCache.set(g.v, sh); }
assert.equal(actual.hash, sh, 'first Engine cache ' + k); rows.push({ k, v: actual.v, m: Array.from(m), c: col, p: Array.from(p), uv: uv && Array.from(uv) }); } });
const render = id => { rows = []; const f = Y.CAMPUS.features.find(f => f.properties.pickId === id); Y.Landscape42.withElevation(b, f, () => Y.Architecture30.render(b, f, (k, g, col, mat, id) => b.e.add(k, g, Y.M.identity(), col, [mat, id, 0, 0]))); return rows; };
return { Y, render, rows: render(268) }; }
const old = capture(false), fresh = capture(true), M = fresh.Y.M, steps = r => r.filter(a => a.k === 'v30-yannan268-entry-step');
const before = old.rows, after = fresh.rows, bh = new Set(before.map(hash)), ah = new Set(after.map(hash)), removed = before.filter(r => !ah.has(hash(r))), added = after.filter(r => !bh.has(hash(r)));
const worldCache = new WeakMap(), boundsCache = new WeakMap();
const world = r => { if (worldCache.has(r)) return worldCache.get(r); const p = []; for (let i = 0; i < r.v.length; i += 8) p.push(M.apply(r.m, [...r.v.slice(i, i + 3), 1]).slice(0, 3)); worldCache.set(r, p); return p; };
const hit = (o, d, r) => { const p = world(r); let bb = boundsCache.get(r); if (!bb) { bb = [0, 1, 2].map(j => [Math.min(...p.map(q => q[j])), Math.max(...p.map(q => q[j]))]); boundsCache.set(r, bb); }
let nearD = 0, far = Infinity;
for (let j = 0; j < 3; j++) { const [lo, hi] = bb[j]; if (Math.abs(d[j]) < 1e-10) { if (o[j] < lo || o[j] > hi) return Infinity; } else { const a = (lo - o[j]) / d[j], b = (hi - o[j]) / d[j]; nearD = Math.max(nearD, Math.min(a, b)); far = Math.min(far, Math.max(a, b)); if (far < nearD) return Infinity; } }
let out = Infinity; for (let i = 0; i < p.length; i += 3) { const a = p[i], e1 = M.sub(p[i + 1], a), e2 = M.sub(p[i + 2], a), h = M.cross(d, e2), det = M.dot(e1, h); if (Math.abs(det) < 1e-10) continue;
const s = M.sub(o, a), u = M.dot(s, h) / det; if (u < -.000001 || u > 1.000001) continue; const q = M.cross(s, e1), v = M.dot(d, q) / det; if (v < -.000001 || u + v > 1.000001) continue;
const t = M.dot(e2, q) / det; if (t > 0 && t < out) out = t; }
return out; }; const point = (r, p) => M.apply(r.m, [...p, 1]).slice(0, 3);
const floor = (x, z, rows = after) => { const o = [x, .6, z]; let best = { t: Infinity }; for (const r of rows) { const t = hit(o, [0, -1, 0], r); if (t < best.t) best = { t, r }; } return { ...best, y: .6 - best.t }; };
const slab = removed.find(r => r.k === 'v30-box'), newSlabs = added.filter(r => r.k === 'v30-box'), treads = steps(after);
const bounds = r => { const p = world(r); return [0, 1, 2].map(k => [Math.min(...p.map(a => a[k])), Math.max(...p.map(a => a[k]))]); }; const near = (a, b, eps = .0001) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);
test('complete final Engine stream replaces only three stairs and veranda slab; all other matrices, materials, UVs, geometry and order remain identical', () => {
assert.equal(before.length, 811); assert.equal(after.length, 813); assert.equal(removed.length, 4); assert.equal(added.length, 6); assert.equal(treads.length, 3); assert.equal(newSlabs.length, 3);
assert.equal(hash(before.filter(r => ah.has(hash(r)))), hash(after.filter(r => bh.has(hash(r))))); const keys = new Set(before.map(r => r.k)); assert.ok(after.every(r => keys.has(r.k))); for (const r of added) assert.equal(r.p[1], 268); });
test('all three tread surfaces are exposed at 27 samples; old geometry and restoring old slab are real failing controls', () => {
for (const r of treads) for (const x of [-.44, 0, .44]) for (const z of [-.4, 0, .4]) { const p = point(r, [x, .5, z]); const h = floor(p[0], p[2]); assert.equal(h.r, r); near(h.y, p[1]); }
for (const r of steps(before)) { const p = point(r, [0, .5, 0]), h = floor(p[0], p[2], before); assert.ok(h.y > p[1] + .001); assert.notEqual(h.r.k, r.k); }
for (const r of treads) { const p = point(r, [0, .5, 0]), h = floor(p[0], p[2], after.concat(slab)); assert.ok(h.y > p[1] + .001); assert.equal(h.r, slab); } });
test('ground, three risers, preserved rear landing and threshold form a closed approach', () => {
const sb = bounds(slab), bb = treads.map(bounds), pb = newSlabs.map(bounds), landing = newSlabs.find(r => r.m[10] < slab.m[10] / 2), lb = bounds(landing); for (const b of bb) near(b[1][0], 0);
for (let i = 1; i < 3; i++) { near(bb[i][2][1], bb[i - 1][2][0]); near(bb[i][1][1] - bb[i - 1][1][1], bb[0][1][1]); }
near(bb[0][2][1], sb[2][1]); near(bb[2][2][0], lb[2][1]); near(lb[2][0], sb[2][0]); near(lb[1][1], sb[1][1]); assert.ok(lb[1][1] - bb[2][1][1] < .004);
const threshold = after.find(r => r.k === 'v30-box' && Math.abs(r.m[5] - .16 * (bb[0][1][1] / .15)) < .0001 && r.p[3] === .2), tb = bounds(threshold);
near(tb[2][1], lb[2][1]); assert.ok(tb[2][0] >= lb[2][0] - .13); assert.ok(tb[1][0] < lb[1][1] && tb[1][1] > lb[1][1]); const x = treads[0].m[12];
for (let i = 0; i < 90; i++) { const z = tb[2][1] + (sb[2][1] - tb[2][1]) * (i + .5) / 90, h = floor(x, z); assert.ok(h.y >= bb[0][1][1] - .0001 && h.y <= tb[1][1] + .0001); }
for (const side of newSlabs.filter(r => r !== landing)) { const b = bounds(side); near(b[2][0], sb[2][0]); near(b[2][1], sb[2][1]); near(b[1][1], sb[1][1]); assert.ok(b[0][1] <= bb[0][0][0] + .0001 || b[0][0] >= bb[0][0][1] - .0001); }
const post = after.filter(r => r.k === 'v30-box' && Math.abs(r.m[5] - 3.12 * (bb[0][1][1] / .15)) < .0001 && r.m[0] < .2 && r.m[10] < .2);
assert.equal(post.length, 4); for (const r of post) { const b = bounds(r); assert.ok(b[0][1] < bb[0][0][0] || b[0][0] > bb[0][0][1]); } });
test('neighbouring objects and repeat renders preserve complete final streams', () => { for (const id of [258, 259, 263, 264, 269]) assert.equal(hash(fresh.render(id)), hash(old.render(id)));
assert.equal(hash(fresh.render(268)), hash(after)); });
test('hooks restore exact own descriptors or inherited ownership on success, drift and upstream throw', () => { const kit = {
wrapRender(obj, name, match, fn) { const prev = obj[name]; obj[name] = function (b, f, add) { return match(f) ? fn.call(this, b, f, add, prev) : prev.call(this, b, f, add); }; }, withProps(entries, fn) {
const saved = entries.map(([o, k, make]) => ({ o, k, own: Object.hasOwn(o, k), orig: o[k], next: make(o[k]) })); for (const s of saved) s.o[s.k] = s.next;
try { return fn(); } finally { for (const s of saved.reverse()) { if (s.own) s.o[s.k] = s.orig; else delete s.o[s.k]; } } } }; for (const own of [false, true]) for (const mode of ['success', 'drift', 'throw']) {
const box = () => {}, heritageBox = () => {}, proto = { box, heritageBox }, b = Object.create(proto); b.origin = [0, 0, 0]; b.rotation = 0; b.world = p => p.slice();
if (own) for (const n of ['box', 'heritageBox']) Object.defineProperty(b, n, { value: proto[n], writable: true, enumerable: false, configurable: true });
const descriptors = ['box', 'heritageBox'].map(n => Object.getOwnPropertyDescriptor(b, n));
const yy = { Architecture30: { render(b) { if (mode === 'throw') throw Error('sentinel'); b.heritageBox('yannan268-door-reveal', 0, 1.25, 0, 1.49, 2.68, .22); for (let i = 0; i < 3; i++) b.heritageBox('yannan268-entry-step', 0, 0, 0, 1.87, .15 * (i + 1), .30); if (mode === 'success') b.box(-1, .35, .65, 10, .21, 1.43, '#b3b4a9', 10, .25); return 23; } } };
vm.runInNewContext(stairsSlice, { YY: yy, Y: yy, A: yy.Architecture30, K: kit, ID: 'way/866277606' }); const call = () => yy.Architecture30.render(b, { properties: { id: 'way/866277606', pickId: 268 } });
if (mode === 'success') assert.equal(call(), 23); else assert.throws(call, mode === 'throw' ? /sentinel/ : /registration/);
for (const [i, n] of ['box', 'heritageBox'].entries()) { assert.equal(b[n], proto[n]); assert.deepEqual(Object.getOwnPropertyDescriptor(b, n), descriptors[i]); } } }); }
// === yannan51-west-gable ===
{ const env = H.createContext(); H.loadScripts(env, ['math', 'geometry', 'm2c2-runtime-offline-west']); const { M, Yannan51WestGable: gable } = env.YY, parts = new Map();
gable.emit({ add(key, g, m, color, meta) { assert(key.startsWith('yannan51-west-')); const part = key.slice('yannan51-west-'.length); assert(!parts.has(part)); parts.set(part, { g, m, meta }); } });
const vertices = ({ g }) => Array.from({ length: g.v.length / 8 }, (_, i) => g.v.slice(i * 8, i * 8 + 3)); const solidAt = (mesh, x, y, front) => { const vs = vertices(mesh); for (let i = 0; i < vs.length; i += 3) {
const tri = vs.slice(i, i + 3); if (!tri.every(p => Math.abs(p[2] - front) < .0001)) continue; const sides = tri.map(([ax, ay], k) => { const [bx, by] = tri[(k + 1) % 3]; return (bx - ax) * (y - ay) - (by - ay) * (x - ax); });
if (sides.every(d => d >= -.000001) || sides.every(d => d <= .000001)) return true; }
return false; };
test('No. 51 west gable faces the tablets and rejoins the owner roof before its south porch', () => { assert.equal(parts.size, 9); for (const [name, part] of parts) {
assert.equal(part.meta[1], 258, name); assert(part.g.v.length % 24 === 0 && part.g.v.every(Number.isFinite), name); for (let i = 0; i < part.g.v.length; i += 24) {
const a = part.g.v.slice(i, i + 3), b = part.g.v.slice(i + 8, i + 11), c = part.g.v.slice(i + 16, i + 19); assert(Math.hypot(...M.cross(M.sub(b, a), M.sub(c, a))) > 1e-8, name); }
for (const p of vertices(part)) { const [x, , z] = M.apply(part.m, [...p, 1]); assert(x > -126.86 && x < -121.13 && z > 324.4 && z < 338.2, name); } }
const roof = vertices(parts.get('return-roof')), rear = roof.filter(p => Math.abs(p[2] + 4.45) < .0001); assert(rear.length > 0); for (const [u, y] of rear) assert(Math.abs(y - (7.695 - .16275 * Math.abs(u))) < .015);
assert(Math.max(...roof.map(p => p[1])) > 9.9); const [x, , z] = M.apply(parts.get('number-51').m, [.4, 7.25, .80, 1]); assert(x < -126.48 && z > 331.2 && z < 331.4); });
test('the five upper lights and two paired lower sash are open through the brick and glazed in recess', () => { const brick = parts.get('gable-brick'), glass = parts.get('glass'), d = .757;
for (const [xs, y] of [[[-4.14, -1.87, .4, 2.67, 4.94], 4.54], [[-2.38, 3.18], 1.89]]) { for (const x of xs) { assert(!solidAt(brick, x, y, d)); assert(solidAt(glass, x, y, d - .131)); } }
assert(solidAt(brick, .4, 2, d)); const pipes = vertices(parts.get('green-drains')); for (const end of [-1, 1]) { const side = pipes.filter(p => end * (p[0] - .4) > 6);
assert(Math.min(...side.map(p => p[1])) < .23 && Math.max(...side.map(p => p[1])) > 6.75); } }); }
