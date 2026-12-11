'use strict';
const { test, assert, fs, path, vm, crypto, zlib, ...H } = require('./helpers/vm-harness.cjs'); const walkNorth = require('../tools/walk-guides-north.cjs'); const walkWest = require('../tools/walk-guides-west.cjs');
// === beigong-entrance-walk ===
{ const packet = process.env.PKU_BEIGONG_PACKET || path.join(H.APP, 'assets/runtime-v46/scene/relief-walkways.json'); const angle = .015488602403984619, cos = Math.cos(angle), sin = Math.sin(angle);
const north = (u, v) => [-303.98405 - u * cos - v * sin, -180.6908 + u * sin - v * cos]; const west = (u, v) => [-313.46021 + .015488 * u - .999880 * v, -146.81154 + .999880 * u + .015488 * v];
const close = (actual, expected, delta = .003) => assert(Math.abs(actual - expected) < delta, `expected ${expected}, got ${actual}`); const runtime = () => {
const { Y } = H.loadWalkEnv(['data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-adapters', 'architecture-v30', 'landscape-v42', 'm2c1-runtime-core', 'walk-network']);
Y.CampusTerrain.configure(H.readJSON('data/campus-relief.json')); Y.CampusTerrain.registerDecks(JSON.parse(fs.readFileSync(packet, 'utf8'))); return Y; }; const walk = (Y, line) => {
const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: line, w: 2 }] } }); assert(walker.enterNearby(line[0]));
close(Math.hypot(...line[0].map((v, k) => v - walker.position[k])), 0, .01); const visited = [[...walker.position]], levels = []; let previous = walker.supportHeight(), blocked; for (let j = 1; j < line.length && !blocked; j++) {
const a = line[j - 1], b = line[j], count = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / .018); for (let i = 1; i <= count; i++) { const p = a.map((start, k) => start + (b[k] - start) * i / count);
if (!walker.tryStep(p)) { blocked = { p, body: Y.CampusTerrain.wallHits(...p, previous + .23, previous + 1.68, .22) }; break; }
const y = walker.supportHeight(); if (y - previous > .10) levels.push(y); previous = y; visited.push([...walker.position]); } }
for (const p of visited.slice(0, -1).reverse()) assert(walker.tryStep(p), 'same tread is reachable on descent'); return { levels, blocked, last: visited.at(-1) }; };
test('Beigong north visitor follows eight levels, turns on the terrace, and reaches the closed upper door', { skip: !fs.existsSync(packet) }, () => { const Y = runtime(), toe = 3.442, platform = 2.453245;
const paving = Y.CampusTerrain.height(...north(5.012, toe)) + .12; const levels = Array.from({ length: 8 }, (_, i) => paving + (platform - paving) * (i + 1) / 8)
.concat(platform + .20, platform + .40, platform + .60); for (const u of [4.02, 5.012, 6.02]) { const { levels: actual, blocked, last } = walk(Y, [north(u, 4.6), north(u, .818), north(0, .818), north(0, 0)]);
assert.equal(actual.length, 11, 'two flights with one intervening terrace'); actual.forEach((y, i) => close(y, levels[i])); assert(blocked?.body, 'the closed door panel meets the capsule');
const target = north(0, .33); close(Math.hypot(last[0] - target[0], last[1] - target[1]), 0, .035); }
for (const u of [3.31, 6.71]) { const side = walk(Y, [north(u, 4.2), north(u, 1.25)]); assert(side.blocked?.body, 'stone cheek stops the approach'); assert.equal(side.levels.length, 0); }
const front = walk(Y, [north(2.5, 4.6), north(2.5, .56)]); assert(front.blocked); assert.equal(front.levels.length, 0, 'the terrace has no extra stair here'); const shortcut = walk(Y, [north(5.012, 4.6), north(5.012, .60), north(0, .60)]);
assert(shortcut.blocked, 'cannot enter the second short tread directly through its solid side'); assert.equal(shortcut.levels.length, 8); });
test('Beigong west stone nosings support the upper bevel of every projecting dressed course', { skip: !fs.existsSync(packet) }, () => { const terrain = runtime().CampusTerrain;
close(terrain.courtFloor(105, -316.9314791999953, -148.1579384000013), 2.068998, .00002); close(terrain.courtFloor(105, -318.4879207999971, -145.33349360000145), 1.388998, .00002); const bevel = .005 * (.009 - .001) / (.016 - .001);
for (const u of [-1.35, 1.35]) { for (let i = 0; i < 9; i++) close(terrain.courtFloor(105, ...west(u, 5.689 - .32 * i + .009)), 1.117 + .136 * i - bevel);
for (const [v, y] of [[1.38, 2.336], [1.03, 2.467], [.68, 2.598]]) close(terrain.courtFloor(105, ...west(u, v + .009)), y - bevel); } }); }
// === beigong-forecourt-walk ===
{ const packet = process.env.PKU_BEIGONG_PACKET || path.join(H.APP, 'assets/runtime-v46/scene/relief-walkways.json'); function publicApproaches() {
const { Y } = H.loadWalkEnv(['data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-adapters', 'architecture-v30', 'landscape-v42', 'm2c1-runtime-core', 'walk-network']); const t = Y.CampusTerrain;
t.configure(H.readJSON('data/campus-relief.json')); t.registerDecks(JSON.parse(fs.readFileSync(packet, 'utf8'))); const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); function approach(line) {
const w = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: line, w: 2 }] } }); assert(w.enterNearby(line[0]) && distance(w.position, line[0]) < .01);
let blocked = null; const walked = [[...w.position]], rises = [], heights = [w.supportHeight()], stops = []; for (let j = 1; j < line.length && !blocked; j++) { const a = line[j - 1], b = line[j], n = Math.ceil(distance(a, b) / .033);
for (let i = 1; i <= n; i++) { const q = a.map((v, k) => v + (b[k] - v) * i / n), previous = w.supportHeight();
if (!w.tryStep(q)) { blocked = { point: [...w.position], body: t.wallHits(...q, previous + .23, previous + 1.68, .22) }; break; }
if (w.supportHeight() - previous > .10) rises.push(w.supportHeight() - previous); walked.push([...w.position]); heights.push(w.supportHeight()); }
if (!blocked) stops.push(w.supportHeight()); }
for (const p of walked.slice(0, -1).reverse()) assert(w.tryStep(p), 'returns along the same public surface'); return { blocked, rises, heights, stops }; }
function solidAt(p) { const feet = t.courtFloor(105, ...p) ?? t.height(...p); return t.wallHits(...p, feet + .23, feet + 1.68, .22); }
return { approach, distance, solidAt }; }
test('Beigong west forecourt retains both public flights, closed stone and doors, and clear former statue locations', { skip: !fs.existsSync(packet) }, () => { const { approach, distance, solidAt } = publicApproaches();
const world = (u, v) => [-313.46021 + .015488 * u - .999880 * v, -146.81154 + .999880 * u + .015488 * v]; for (const [x, z] of [[-317.92688, -160.62218], [-317.49698, -132.86919]]) {
assert.equal(approach([[x - .75, z], [x + .65, z]]).blocked, null, 'there is no residual solid at the site of the former pedestal behind the garden rail');
assert.equal(approach([[x, z - 1.35], [x, z + 1.35]]).blocked, null, 'the full former base width is clear along the face of the terrace'); }
assert.equal(approach([world(-17, 9), world(17, 9)]).blocked, null, 'the transverse public walk beyond the garden rails remains open');
assert.equal(approach([world(0, 33), world(0, 8)]).blocked, null, 'the axial public approach passes between the two outer rails'); for (const [u, v] of [[-9.31, 7.415], [10.22, 6.165], [-4.1, 30.337], [4.1, 29.912]]) {
const garden = approach([world(u, v + 2.4), world(u, v - .50)]); assert(garden.blocked?.body && distance(garden.blocked.point, world(u, v + .235)) < .055, 'the low painted rail stops visitors on its actual garden boundary'); }
for (const u of [-1.4, 1.4]) { const lower = Array.from({ length: 9 }, (_, i) => world(u, 5.53 - i * .320));
const { stops, blocked } = approach([world(u, 8.5), ...lower, world(u, 1.75), world(0, 1.75), world(0, 1.19), world(0, .84), world(0, .51), world(0, -.5)]);
const levels = lower.map((_, i) => 1.117 + i * .136).concat(2.205, 2.205, 2.336, 2.467, 2.598); assert.equal(stops.length, levels.length, 'both flights reach every tread on the measured approach');
stops.forEach((y, i) => assert(Math.abs(y - levels[i]) < .014, 'public stone support ' + i + ' is ' + y)); assert(blocked?.body && distance(blocked.point, [-313.85, -146.80]) < .055, 'closed west leaves stop the body'); }
for (const [u, v] of [[-4.098, 4.707], [4.407, 4.849]]) assert(solidAt(world(u, v)), 'the two trees beside the former broad staircase have solid trunks'); for (const u of [-5.6, 5.6]) {
const { rises, heights, blocked } = approach([world(u, 5.82), world(u, .35)]); assert.equal(rises.length, 0, 'outside the stone cheeks the forecourt stays at grade');
assert(Math.max(...heights) - Math.min(...heights) < .19, 'no residual broad tread or landing access from below');
assert(blocked?.body && distance(blocked.point, world(u, 3.05)) < .13, 'the visible west face of the platform stops the approach below its top'); }
const cover = approach([world(0, 8.5), world(0, 2.3)]); assert(cover.blocked?.body && distance(cover.blocked.point, world(0, 5.99)) < .10, 'a frontal approach stops one body radius from the glass nose'); for (const u of [-1.4, 1.4]) {
const side = approach([world(u, 8.5), world(u, 4.10), world(0, 4.10)]); assert(side.blocked?.body && distance(side.blocked.point, world(Math.sign(u) * .94, 4.10)) < .08, 'visitors cannot enter the glazing from either flight'); }
for (const side of [-1, 1]) { const u = side * 1.09, column = approach([world(u, 8.5), world(u, .55), world(side * 1.58, .55)]);
assert(column.blocked?.body && distance(column.blocked.point, world(side * 1.21, .55)) < .055, 'the third tread permits a lateral approach to the actual porch column'); }
for (const z of [-160.5, -132.7]) { const { blocked } = approach([[-318, z], [-312, z]]); assert(blocked?.body && blocked.point[0] < -314, 'solid masonry behind the apron'); } });
test('Both East Gate lions and the Cervantes pedestal stop a visitor on all four sides', { skip: !fs.existsSync(packet) }, () => { const { approach, distance } = publicApproaches(); const statues = [
{ name: 'Cervantes', centre: [-353.6486844, 59.8253772], min: .65, max: 1.06 }, { name: 'north lion', centre: [455.289, 121.197], min: .87, max: 1.16 }, { name: 'south lion', centre: [455.289, 145.397], min: .87, max: 1.16 }];
for (const { name, centre, min, max } of statues) { for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const begin = [centre[0] + 3 * dx, centre[1] + 3 * dz], { blocked } = approach([begin, centre]);
assert(blocked?.body, name + ' must stop a visitor at its stonework'); const gap = distance(centre, blocked.point); assert(gap >= min && gap <= max, name + ' must stop within the footprint and visitor radius: ' + gap); } } });
test('Beigong garden paving, walking graph and route highlights share both path junctions', () => { const c = H.createContext();
H.loadScripts(c, ['data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-adapters', 'architecture-v30', 'landscape-v42', 'walk-network', 'm2c1-runtime-site']);
const Y = c.YY, ids = [66, 67, 68], roads = Y.CAMPUS.features.filter(f => ids.includes(f.properties.pickId));
const network = Y.Network.build(roads.map(f => ({ points: f.geometry.coordinates, source: f.properties.id, w: f.properties.width }))); H.loadScripts(c, ['m2c2-bake-late']);
const original = JSON.stringify(network), fitted = Y.WalkNetwork.walkingGraph(network); const source = network.edges.find(e => e.source === 'way/240825508'), spine = Y.BeigongGarden.path68;
assert.deepEqual(Array.from(fitted.edges[source.id].points), Array.from(spine.points)); assert.equal(JSON.stringify(network), original, 'the mapped source graph is preserved');
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); let changed = 0; for (const e of network.edges) { const adjusted = fitted.edges[e.id], g = Y.Landscape42.warp(Y.Geo.ribbon(e.points, 1.8, .32));
const projected = Y.WalkNetwork.beigongGuide(g); if (e === adjusted) { assert.equal(projected, null); continue; }
changed++; const v = projected.v, centre = (i, j) => [(v[i] + v[j]) / 2, (v[i + 2] + v[j + 2]) / 2]; assert(distance(centre(0, 40), adjusted.points[0]) < .001); assert(distance(centre(8, 16), adjusted.points.at(-1)) < .001);
assert(distance(fitted.nodes[e.a].p, adjusted.points[0]) < .001); assert(distance(fitted.nodes[e.b].p, adjusted.points.at(-1)) < .001); }
assert.equal(changed, 5); }); }
// === beigong-garden ===
{ const load = () => { const c = H.createContext(); H.loadScripts(c, ['data', 'math', 'geometry', 'visibility', 'm2c1-runtime-site', 'm2c1-runtime-core']); c.YY.CampusTerrain.configure(H.readJSON('data/campus-relief.json')); return c.YY; };
const height = (geometry, x, z) => { const heights = [], v = geometry.v; for (let i = 0; i < v.length; i += 24) {
const dx = x - v[i], dz = z - v[i + 2], ax = v[i + 8] - v[i], az = v[i + 10] - v[i + 2], bx = v[i + 16] - v[i], bz = v[i + 18] - v[i + 2]; const det = ax * bz - az * bx; if (Math.abs(det) < 1e-10) continue;
const a = (dx * bz - dz * bx) / det, b = (ax * dz - az * dx) / det; if (a >= -1e-6 && b >= -1e-6 && a + b < 1.000001) heights.push(v[i + 1] + a * (v[i + 9] - v[i + 1]) + b * (v[i + 17] - v[i + 1])); }
return heights.length ? Math.max(...heights) : null; };
test('Beigong retains the ring and cross-lane ends and replaces only the misaligned approach', () => { const Y = load(), court = Y.BeigongGarden, row = new Float32Array(28); row.set(Y.M.identity());
const way = id => { const f = Y.CAMPUS.features.find(o => o.properties.pickId === id); return Y.Geo.ribbon(f.geometry.coordinates, f.properties.width, .12); }; const g = new Y.Geo.Geometry(); g.v = [...way(67).v, ...way(68).v];
const key = 'roads-pond-ground-cut-5', fit = court.fit(key, row, new Float32Array(5), g); assert.deepEqual(Array.from(fit.geometry.v), Array.from(new Float32Array(way(67).v)));
assert.equal(court.fit(key, row, fit.spatial, fit.geometry), null); const f = way(66), other = 'footpaths-pond-ground-cut-6', trim = court.fit(other, row, new Float32Array(5), f);
assert.deepEqual(Array.from(fit.removedTriangles), [12, 13]); assert.deepEqual(Array.from(trim.removedTriangles), [4, 5, 6, 7]); let retained; court.emit({ add(k, g) { if (k === 'footpaths-pond-beigong-retained') retained = g; } });
assert.equal(height(trim.geometry, -329.318, -146.566), null); assert.equal(height(retained, -329.318, -146.566), null); for (const [x, z] of [[-325, -116], [-329, -124], [-330.48, -177]]) {
const before = height(f, x, z); assert.ok(before !== null); assert.ok(Math.abs(before - (height(trim.geometry, x, z) ?? height(retained, x, z))) < 1e-6); }
assert.equal(court.fit(other, row, trim.spatial, trim.geometry), null); assert.ok(Math.abs(court.path68.points[0][0] + 345.95263) < .00001); assert.ok(Math.abs(court.path68.points[1][0] + 329.31787) < .00001);
assert.equal(court.path68.width, 2.12); });
test('Beigong paving reaches the steps and both public viewing points, keeping planting beds open', () => { const Y = load(), groups = new Map();
Y.BeigongGarden.emit({ add(key, g, m, colour, meta) { assert.ok(g.v.every(Number.isFinite)); assert.ok(Array.from(m).every(Number.isFinite)); if (!groups.has(key)) groups.set(key, { g, meta, rows: [] }); groups.get(key).rows.push(m); } });
const key = 'site-walk-beigong-paving', soil = 'mapped-green-beigong-plinth-earth'; const paved = Y.CampusTerrain.warp(key, groups.get(key).g), earth = Y.CampusTerrain.warp(soil, groups.get(soil).g);
for (const [x, z] of [[-340.9, -146.2], [-329.31787, -146.56591], [-325, -146.6], [-319.20, -146.723], [-323.476, -155.968], [-321.916, -136.462]]) {
assert.ok(Math.abs(height(paved, x, z) - Y.CampusTerrain.height(x, z) - .12) < 2e-5, 'paved ' + x + ',' + z); assert.equal(height(earth, x, z), null); }
for (const [x, z] of [[-340, -143.5], [-340, -150.5], [-319.16, -154.73], [-317.60, -137.70]]) assert.equal(height(paved, x, z), null);
for (const [x, z] of [[-319.16, -154.73], [-317.60, -137.70]]) assert.ok(Math.abs(height(earth, x, z) - Y.CampusTerrain.height(x, z) - .05) < 2e-5); for (const [x, z] of [[-323.476, -155.968], [-321.916, -136.462], [-340.9, -146.2]]) {
for (const m of groups.get('beigong-garden-rail').rows) { const dx = m[0], dz = m[2], t = Math.max(-.5, Math.min(.5, ((x - m[12]) * dx + (z - m[14]) * dz) / (dx * dx + dz * dz)));
assert.ok(Math.hypot(x - m[12] - t * dx, z - m[14] - t * dz) > .72, 'rail clear of a public viewpoint'); } } }); }
// === beigong-north-rail ===
{ const setup = () => { const { Y } = H.loadWalkEnv(['data', 'math', 'geometry', 'visibility', 'models', 'footprints', 'm2c1-bake-adapters', 'architecture-v30', 'landscape-v42', 'm2c1-runtime-core', 'walk-network', 'm2c1-runtime-site']);
const T = Y.CampusTerrain, groups = new Map(), walls = []; T.configure(H.readJSON('data/campus-relief.json')); Y.BeigongNorthRail.emit({ terrain: T, add(key, geometry, m, color, meta) {
const row = Float32Array.from([...m, ...Y.M.color(color), 1, ...meta, 0, 0, 1, 1]); if (!groups.has(key)) groups.set(key, { geometry, rows: [], color });
const group = groups.get(key); assert.equal(geometry, group.geometry); group.rows.push(...row); } }); for (const [key, group] of groups) { const rows = Float32Array.from(group.rows), geom = group.geometry;
T.place(key, rows, Y.Visibility.prepare(rows, geom), geom, false, []); group.placed = rows;
Y.BeigongNorthRail.collect(key, () => geom, rows, Y, () => assert.fail('rail registered as a floor'), (owner, tri) => { assert.equal(owner, 105); walls.push(...tri.flat()); }); }
T.registerDecks({ version: 2, tileSize: 32, tiles: [], courtIds: [], obstacles: walls }); return { Y, T, groups, walls }; };
const a = .015488602403984619, point = (u, v) => [-303.98405 - Math.cos(a) * u - Math.sin(a) * v, -180.6908 + Math.sin(a) * u - Math.cos(a) * v];
test('two independent planter returns and four street panels follow the terrain, with capped posts at each end', () => { const { Y, T, groups } = setup();
const panel = groups.get('beigong-north-green-panel'), posts = groups.get('beigong-north-green-post'); assert.equal(panel.rows.length / 28, 6); assert.equal(posts.rows.length / 28, 9);
assert.equal(groups.get('beigong-north-curbstone').rows.length / 28, 4); assert.equal(panel.color, '#284936'); assert.equal(posts.color, panel.color); const positions = []; for (let i = 0; i < posts.placed.length; i += 28) {
const row = posts.placed.subarray(i, i + 28), p = [row[12], row[14]], finish = row[13] - T.height(...p); assert([.053, .115, .12].some(y => Math.abs(y - finish) < .0001)); positions.push([p[0], row[13], p[1]]); }
for (let i = 0; i < panel.placed.length; i += 28) { const m = panel.placed.subarray(i, i + 16);
for (const x of [-.5, .5]) { const p = Y.M.apply(m, [x, 0, 0, 1]); assert(positions.some(q => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < .00005)); } } });
test('feet and low camera rays hit the three photographed lines, and clear above their caps', () => { const { T, walls } = setup(), body = p => T.wallHits(...p, T.height(...p) + .23, T.height(...p) + 1.68, .22);
assert.equal(walls.length, 6 * 2 * 3 * 3); for (const uv of [[-1.39, 5.855], [3.06, 3.49], [6.97, 3.5]]) { const p = point(...uv), base = T.height(...p);
assert(body(p)); assert(T.wallHits(...p, base + .45 - .10, base + .45 + .10, .14)); assert(!T.wallHits(...p, base + 1.03 - .10, base + 1.03 + .10, .14)); } });
test('way 33278345 remains open in both directions and the offset stair remains approachable across its width', () => { const { Y, T } = setup(), body = p => T.wallHits(...p, T.height(...p) + .23, T.height(...p) + 1.68, .22);
const path = Y.CAMPUS.features.find(f => f.properties.id === 'way/33278345').geometry.coordinates; for (let i = 1; i <= 2; i++) { const b = path[i], c = path[i - 1], n = Math.ceil(Math.hypot(b[0] - c[0], b[1] - c[1]) / .10);
for (let j = 0; j <= n; j++) assert(!body(c.map((v, k) => v + (b[k] - v) * j / n))); }
for (const u of [3.72, 5.012, 6.30]) for (let v = 3; v < 5.5; v += .08) assert(!body(point(u, v))); });
test('the public walker stops at the street panel and the third-person boom can rise over it', () => { const { Y } = setup(), start = point(-1.39, 6.9), end = point(-1.39, 4.4);
const w = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: [start, end], w: 2 }] } }); assert(w.enterNearby(start));
for (let v = 6.88; v >= 5.4; v -= .02) { if (!w.tryStep(point(-1.39, v))) break; }
assert(Math.hypot(w.position[0] - start[0], w.position[1] - start[1]) > .65); assert(Math.hypot(w.position[0] - end[0], w.position[1] - end[1]) > 1.5); const cameraStart = point(-1.39, 12.2);
assert(w.enterNearby(cameraStart)); assert(Math.hypot(w.position[0] - cameraStart[0], w.position[1] - cameraStart[1]) < .01); w.yaw = a; w.pitch = .45; w.thirdDistance = 8; w.thirdCamera(); const low = w.cameraLength;
assert(low > 5.8 && low < 6.5, 'low sweep ends at the panel: ' + low); w.pitch = -.15; w.resetCamera(); w.thirdCamera(); assert.equal(w.cameraLength, 8); }); }
// === beigong-porch ===
{ const scope = H.createContext(); H.loadScripts(scope, ['math', 'geometry', 'visibility', 'm2c1-runtime-site']); const Y = scope.YY, porch = Y.BeigongPorch, cube = Y.Geo.box(), O = [-313.46021, -146.81154];
const U = [.015488, .999880], V = [-.999880, .015488], lift = .82;
const sourceRow = (u, y, v, w, h, d, owner = 105) => Float32Array.from([U[0] * w, 0, U[1] * w, 0, 0, h, 0, 0, V[0] * d, 0, V[1] * d, 0, O[0] + u * U[0] + v * V[0], y, O[1] + u * U[1] + v * V[1], 1, .6, .6, .6, 1, 20, owner, 0, 1.05, 0, 0, 1, 1]);
const fit = (key, row) => porch.fit(key, row, Y.Visibility.prepare(row, cube), cube); const near = (a, b) => assert.ok(Math.abs(a - b) < .001, `${a} differs from ${b}`);
const along = (row, axis) => (row[12] - O[0]) * axis[0] + (row[14] - O[1]) * axis[1];
test('the site pass fits both west porch posts below the rigid relief lift', () => { for (const side of [-1, 1]) { const row = sourceRow(side * 3.754, 1.74279, 1.412, .20475, 4.84, .15036), result = fit('v30-cyl16_1', row);
assert.ok(result); const m = result.data; near(along(m, U), side * 1.58); near(along(m, V), .55); near(Math.hypot(m[0], m[2]), .15); near(Math.hypot(m[8], m[10]), .15);
near(m[13] + lift, 2.59765); near(m[13] + lift + m[5], 5.97765); assert.equal(fit('v30-cyl16_1', m), null); }
assert.equal(fit('v30-cyl16_1', sourceRow(3.754, 1.74279, 1.412, .20475, 4.84, .15036, 104)), null); assert.equal(fit('v30-cyl16_1', sourceRow(2.97, 1.74279, -.075, .279, 10.26, .205)), null); });
test('the whole closed door meets its sill and the old wall aperture stays filled', () => { const row = sourceRow(0, 1.74279, 0, 1.13756, .99589, .8354);
for (const layer of ['frame', 'panels', 'lattice', 'glass', 'relief', 'hardware', 'floor', 'return']) { const key = 'office105-entry163-' + layer, m = fit(key, row).data;
near(Math.hypot(m[0], m[2]) * 3.2, 2.67); near(m[13] + lift + .035 * m[5], 2.59765); near(m[13] + lift + 4.1 * m[5], 5.59765); near(along(m, V), 0); assert.equal(fit(key, m), null); }
const sill = fit('v30-box', sourceRow(0, 1.6981, .0835, 5.688, .159, .393)).data; near(Math.hypot(sill[0], sill[2]), 3.72); near(sill[13] + sill[5] / 2 + lift, 2.598);
const emitted = new Map(); porch.emit({ add: (k, g, m, c, p) => emitted.set(k, { g, m, p }) }); const { g, m, p } = emitted.get('beigong105-porch-infill'); assert.equal(p[1], 105); near(m[13] + lift, 0);
const points = []; for (let i = 0; i < g.v.length; i += 8) points.push(g.v.slice(i, i + 3)); assert.equal(points.length, 18);
for (const pt of points) { near(pt[2], -.39265); assert.ok(Math.abs(pt[0]) >= 1.335 - 1e-6 || pt[1] >= 5.59765 - 1e-6); }
let area = 0; for (let i = 0; i < points.length; i += 3) { const [a, b, c] = points.slice(i, i + 3); area += Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2; }
near(area, 3.6402 * (6.646 - 2.59765) - 2.67 * 3); }); }
// === beigong-west-stairs ===
{ const scope = H.createContext(); H.loadScripts(scope, ['math', 'geometry', 'visibility', 'm2c1-runtime-site']);
const Y = scope.YY, stairs = Y.BeigongWestStairs, cube = Y.Geo.box(), O = [-313.46021, -146.81154], u = [.015488, .999880], v = [-.999880, .015488];
const row = (U, y, V, w, h, d) => { const m = new Float32Array(28); m.set([u[0] * w, 0, u[1] * w, 0, 0, h, 0, 0, v[0] * d, 0, v[1] * d, 0, O[0] + u[0] * U + v[0] * V, y, O[1] + u[1] * U + v[1] * V, 1]); m[20] = 10; m[21] = 105; return m; };
const fit = (key, m, g = cube) => stairs.fit(key, m, Y.Visibility.prepare(m, g), g); const coord = (m, axis) => (m[12] - O[0]) * axis[0] + (m[14] - O[1]) * axis[1];
const near = (a, b, e = .0003) => assert.ok(Math.abs(a - b) < e, a + ' versus ' + b);
test('the nine paired treads keep 1.60 m of dressed stone on either side of the original carved slab', () => { for (let n = 0; n < 9; n++) for (const sign of [-1, 1]) {
const input = row(sign * 3.624, .1195 + .1792 * n, 5.355 - .351 * n, 5.948, .239, .668), r = fit('v30-box', input), m = r.data; assert.equal(r.geometry, cube); near(coord(m, u), sign * 1.45); near(Math.hypot(m[0], m[2]), 1.60);
near(coord(m, v) + .334, 5.689 - .320 * n); near(m[13] + m[5] / 2, .297 + .136 * n); assert.equal(fit('v30-box', m), null); }
const door = row(0, 1.698, .083, 5.688, .159, .393), sill = fit('v30-box', door).data; assert.deepEqual(sill.slice(0, 16), door.slice(0, 16)); assert.deepEqual(sill.slice(19), door.slice(19));
assert.equal(fit('v30-box', sill), null); assert.equal(fit('v30-box', row(-3.624, .1195, 12.4, 5.948, .239, .668)), null); });
test('the measured carving moves rigidly into the bed and the broad terrace returns at its ends', () => { const slab = row(0, .911, 3.818, 1.137, .996, .835), r = fit('v30-office105-scan-dragons318', slab), m = r.data;
assert.equal(r.geometry, cube); assert.deepEqual(Array.from(m.slice(0, 12)), Array.from(slab.slice(0, 12))); near(coord(m, v) - coord(slab, v), .35); near(m[13] - slab[13], -.23); assert.equal(fit('v30-office105-scan-dragons318', m), null);
const base = row(0, .8565, 1.245, 13.196, 1.713, 2.005), t = fit('v30-office105-stair-landing', base); near(t.data[13] + t.data[5] / 2, 1.385); near(Math.hypot(t.data[0], t.data[2]), 36.92);
near(coord(t.data, v) + Math.hypot(t.data[8], t.data[10]) / 2, 2.8095); assert(t.geometry.v.length > 20 * 24); assert.equal(fit('v30-office105-stair-landing', t.data), null); });
test('the doorway has three short steps, and each clear sheet is individually ordered over the sloping relief', () => {
const parts = new Map(); stairs.emit({ add(k, g, m, colour, meta) { assert.equal(meta[1], 105); parts.set(k, { g, meta }); } });
const facets = k => { const a = parts.get(k).g.v, out = []; for (let i = 0; i < a.length; i += 24) out.push([0, 8, 16].map(j => a.slice(i + j, i + j + 3))); return out; }; const steps = facets('beigong105-door-steps');
for (const [front, y] of [[1.38, 1.516], [1.03, 1.647], [.68, 1.778]]) assert(steps.some(t => t.every(p => Math.abs(p[1] - y) < .0001) && Math.max(...t.map(p => p[2])) === front && Math.min(...t.map(p => p[0])) === -1.56 && Math.max(...t.map(p => p[0])) === 1.56));
const cheek = facets('beigong105-stair-cheeks').flat(); near(Math.max(...cheek.map(p => p[0])), 2.70); near(Math.min(...cheek.map(p => p[0])), -2.70);
const glass = [...parts.keys()].filter(k => k.startsWith('beigong105-cover-glass-')); assert.equal(glass.length, 5); for (const k of glass) { const { g, meta } = parts.get(k); assert.equal(meta[0], 44); assert(g.v.length >= 48); }
const top = facets('beigong105-cover-glass-top').flat(), high = top.filter(p => p[2] === 2.73), low = top.filter(p => p[2] === 5.77);
assert(high.length && low.length); near(high[0][1] - low[0][1], 1.307); assert(cheek.every(p => Math.abs(p[0]) >= 2.25)); for (let i = 0; i < 9; i++) { const z = 5.689 - i * .320, heights = [];
for (const t of facets('beigong105-stair-cheeks')) for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3]; if (z > Math.min(a[2], b[2]) && z < Math.max(a[2], b[2])) heights.push(a[1] + (b[1] - a[1]) * (z - a[2]) / (b[2] - a[2])); }
const gap = Math.max(...heights) - (.297 + i * .136); assert(gap > .016 && gap < .045); } });
test('dressed risers return to each tread elevation and use a neutral finish distinct from the horizontal stone', () => { const groups = new Map(); stairs.emit({ add(k, g, m, colour) { groups.set(k, { g, colour }); } });
const { g, colour } = groups.get('beigong105-step-faces'), top = Y.M.color(groups.get('beigong105-door-steps').colour), face = Y.M.color(colour); assert.ok(top.every((x, i) => x - face[i] > .12 && x - face[i] < .22));
for (let n = 0; n < 9; n++) { const z = 5.689 - .320 * n, y = .297 + .136 * n, band = [];
for (let k = 0; k < g.v.length; k += 8) if (g.v[k] < -.65 && g.v[k] > -2.25 && g.v[k + 2] > z && g.v[k + 2] < z + .025) band.push([g.v[k + 1], g.v[k + 2]]);
near(Math.max(...band.map(p => p[0])), y); near(Math.min(...band.map(p => p[0])), y - .136); near(Math.max(...band.map(p => p[1])) - z, .020); } }); }
// === campus-arrivals ===
{ const context = H.createContext(); H.loadScripts(context, ['m2c1-bake-adapters', 'walk-route-search', 'walk-network', 'm2c1-runtime-core']); const Y = context.YY, data = H.readJSON('data/campus.json');
const by = new Map(data.features.map(f => [f.properties.pickId, f])); const roads = data.features.filter(f => f.properties.kind === 'road' && f.geometry.type === 'LineString');
const network = Y.Network.build(roads.map(f => ({ points: f.geometry.coordinates, w: f.properties.width, name: f.properties.label, kind: f.properties.tags.highway, source: f.properties.id })));
const campus = { network }, f = id => data.features.find(f => f.properties.pickId === id).properties; const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const lawn = [165, 166, 167, 168, 169, 170], north = [270, 283, 393, 394, 404], start = f(760).centre;
test('without a walk access packet each courtyard falls back to its lawn-side gate approach', () => { const nodes = network.nodes.length, edges = network.edges.length; for (const id of lawn) {
const route = Y.CampusArrivals.plan(campus, start, id), n = network.nodes[route.nodeIds.at(-1)]; const spur = n.links.map(l => network.edges[l.edge]).find(e => e.source === 'way/' + (1192032411 + id - 165)); assert(spur);
assert.equal(route.arrivalRoad, id <= 167 ? '静园西路' : '静园东路'); assert.equal(route.arrivalKind, 'gate'); const end = route.points.at(-1), inner = network.nodes[spur.a === n.id ? spur.b : spur.a].p;
assert(dist(end, n.p) < 4 && dist(end, inner) > 23); assert(Math.abs(dist(n.p, end) + dist(end, inner) - dist(n.p, inner)) < 1e-8);
const calculated = route.points.slice(1).reduce((l, p, i) => l + dist(route.points[i], p), 0); assert(Math.abs(route.length - calculated) < 1e-6);
assert(!Y.Network.routeEdges(network, route).includes(spur.id), 'the indoor remainder must stay unhighlighted'); assert.equal(route.arrivalOverlay, dist(end, n.p) > .01 ? 9000 + id : undefined);
const lastLeg = Y.CampusArrivals.plan(campus, n.p, id); assert.ok(Math.abs(lastLeg.length - dist(n.p, end)) < 1e-8); assert.deepEqual(Array.from(lastLeg.points.at(-1)), Array.from(end));
assert.equal(lastLeg.arrivalOverlay, route.arrivalOverlay); }
assert.equal(network.nodes.length, nodes); assert.equal(network.edges.length, edges); });
test('the installed graph reaches four outdoor halls and preserves two closed gate approaches', () => { const local = H.createContext({ CAMPUS: structuredClone(data) });
H.loadScripts(local, ['math', 'geometry', 'm2c1-bake-adapters', 'walk-route-search', 'm2c2-bake-late', 'walk-network', 'm2c1-runtime-core']); const W = local.YY.WalkNetwork, A = local.YY.CampusArrivals, graph = W.walkingGraph(network);
for (const id of lawn) { const way = 'way/' + (1192032411 + id - 165), original = network.edges.find(e => e.source === way), edge = graph.edges[original.id];
const outside = id === 166 || id === 170, wall = original.points.at(-1), stop = edge.points.at(-1); const packet = { network, walkAccess: outside ? [edge.id * 4 + 3] : [] }; const route = A.plan(packet, original.points[0], id);
if (outside) { assert.equal(edge, original); assert.equal(route.arrivalKind, 'gate'); assert.equal(route.arrivalOverlay, 9000 + id); assert(dist(route.points.at(-1), wall) > 23); continue; }
assert.equal(edge.id, original.id); assert.equal(graph.nodes[edge.b].links.length, 1); assert(Math.abs(dist(stop, wall) - 5.4) < .00001); assert.deepEqual(Array.from(graph.nodes[edge.b].p), Array.from(stop));
assert.equal(route.arrivalKind, 'courtyard'); assert.equal(route.arrivalOverlay, undefined); assert.deepEqual(Array.from(route.nodeIds), [edge.a, edge.b]); assert.equal(route.length, edge.length);
assert.deepEqual(Array.from(route.points.at(-1)), Array.from(stop)); const reverse = W.jingyuanPassage(way, original.points.slice().reverse());
assert.deepEqual(Array.from(reverse, p => Array.from(p)), Array.from(edge.points).reverse().map(p => Array.from(p))); const legacy = A.plan({ network, walkAccess: [edge.id * 4 + 3] }, original.points[0], id);
assert.equal(legacy.arrivalKind, 'gate'); if (id === 167) { assert(edge.points.length > 2); assert(dist(edge.points[2], [-200.68454, 232.97486]) < .002); const footway = local.YY.CAMPUS.features.find(f => f.properties.id === way);
assert.equal(footway.geometry.coordinates.length, 2); assert.equal(footway.properties.modelPlan.coordinates.length, edge.points.length); assert.deepEqual(Array.from(footway.properties.modelPlan.coordinates.at(-1)), Array.from(wall));
} else assert.equal(edge.points.length, 2); } });
test('north-campus destinations use inside road nodes, leaving the outside greenway disconnected', () => { for (const id of north) { const route = Y.CampusArrivals.plan(campus, start, id), end = network.nodes[route.nodeIds.at(-1)];
assert.equal(route.arrivalKind, 'road'); assert.equal(route.arrivalOverlay, undefined); assert(!end.links.some(l => network.edges[l.edge].source === 'way/1340498779')); assert.deepEqual(Array.from(route.points.at(-1)), Array.from(end.p));
const pose = Y.CampusArrivals.approach(campus, id); assert(dist(pose.p, end.p) < .01); }
for (const id of [22, 399]) { assert(!Y.CampusArrivals.has(id)); assert.equal(Y.CampusArrivals.plan(campus, start, id), null); }
const outside = Y.Network.nearest(network, f(22).centre); assert.equal(Y.CampusArrivals.plan(campus, outside.p, 283), null); });
test('Heren courtyard paths follow the door-facing half of each existing OSM way', () => { const centre = [81.9713, 598.8548]; for (const [id, door] of [[9, [82.748, 623.7365]], [10, [81.202, 574.209]]]) {
const route = Y.CampusArrivals.plan(campus, start, id), pose = Y.CampusArrivals.approach(campus, id); const end = route.points.at(-1), n = network.nodes[route.nodeIds.at(-1)];
assert.equal(Y.CampusArrivals.kind(id), 'porch'); assert.equal(route.arrivalKind, 'porch'); assert.ok(dist(n.p, centre) < .01); assert.ok(Math.abs(dist(n.p, end) - 19) < .001);
assert.ok(Math.abs(dist(n.p, end) + dist(end, door) - dist(n.p, door)) < .001); assert.ok(dist(end, door) > 5.5 && dist(end, door) < 6); assert.deepEqual(Array.from(pose.p), Array.from(end));
assert.ok(Math.abs(pose.yaw - Math.atan2(door[0] - end[0], end[1] - door[1])) < .001); }
assert.equal(Y.CampusArrivals.kind(399), undefined); });
test('old Biology visitors approach the south porch along the mapped Wenshi Road footway', () => { const route = Y.CampusArrivals.plan(campus, start, 188), node = network.nodes[route.nodeIds.at(-1)];
const end = route.points.at(-1), door = [143.905, 83.143]; assert.equal(route.arrivalRoad, '文史路'); assert.equal(route.arrivalKind, 'porch'); assert.ok(dist(node.p, [144.802, 107.359]) < .01);
assert.ok(Math.abs(dist(node.p, end) - 22.95) < .001 && dist(end, door) > 1.25 && dist(end, door) < 1.29); for (const aspect of [1.7, .46]) { const pose = Y.CampusArrivals.approach(campus, 188, aspect);
assert.ok(Math.abs(dist(node.p, pose.p) + dist(pose.p, door) - dist(node.p, door)) < .001); assert.ok(dist(door, pose.p) > (aspect < .8 ? 22 : 16)); } });
test('Science Two uses the south path from Southeast Gate Street and stops outside the stepped wing', () => { H.loadScripts(context, ['m2c2-bake-early']);
const pathLine = roads.find(f => f.properties.id === 'way/1160812178'), [a, b] = pathLine.geometry.coordinates; const wing = Y.SCIENCE_LINK35.geometry.coordinates.find(poly => poly[0].some(p => dist(p, b) < .001));
assert(wing); assert.equal(pathLine.properties.tags.highway, 'path'); assert.equal(pathLine.geometry.coordinates.length, 2);
const route = Y.CampusArrivals.plan(campus, start, 26), last = route.points.at(-1), pose = Y.CampusArrivals.approach(campus, 26); const spurOnly = Y.CampusArrivals.plan(campus, a, 26); assert.equal(spurOnly.length, 39);
assert.equal(spurOnly.arrivalOverlay, 9026); assert.deepEqual(Array.from(spurOnly.points.at(-1)), Array.from(last));
assert.equal(route.arrivalRoad, '东南门内大街'); assert.equal(route.arrivalKind, 'porch'); assert.equal(route.arrivalOverlay, 9026); assert.ok(dist(a, route.points.at(-2)) < .001); assert.ok(Math.abs(dist(a, last) - 39) < .001);
assert.ok(dist(last, b) > 3.43 && dist(last, b) < 3.45); assert.ok(Math.abs(dist(a, last) + dist(last, b) - dist(a, b)) < .001); assert.ok(Math.abs(dist(a, pose.p) + dist(pose.p, b) - dist(a, b)) < .001);
assert.ok(Math.abs(dist(a, pose.p) - 35) < .002); assert.ok(Math.cos(pose.yaw) > .96); const portrait = Y.CampusArrivals.approach(campus, 26, 390 / 844); assert.ok(Math.abs(dist(a, portrait.p) + dist(portrait.p, b) - dist(a, b)) < .001);
const width = 2 * Math.tan(1.05 / 2) * (320 / 844) * dist(portrait.p, [404.420, 316.977]); assert.ok(width > 8.5 && portrait.pitch < .04);
assert(!Y.Network.routeEdges(network, route).some(id => network.edges[id].source === 'way/1160812178')); });
test('Philosophy visitors stop on the existing courtyard branch beside the offset west porch', () => { const hall = data.features.find(f => f.properties.pickId === 294); const footway = roads.find(f => f.properties.id === 'way/1075644752');
const [tip, anchor] = footway.geometry.coordinates; assert.equal(footway.properties.tags.highway, 'footway'); assert(hall.geometry.coordinates[0].some(p => dist(p, tip) < .001));
const route = Y.CampusArrivals.plan(campus, start, 294), end = route.points.at(-1); assert.equal(route.arrivalKind, 'road'); assert.equal(route.arrivalRoad, '哲学门西侧院道');
assert.equal(route.arrivalOverlay, 9294); assert.ok(dist(route.points.at(-2), anchor) < .001); assert.ok(Math.abs(dist(anchor, end) - 28.7) < .001 && dist(tip, end) > 4.5);
assert.ok(Math.abs(dist(anchor, end) + dist(end, tip) - dist(anchor, tip)) < .001); assert(!Y.Network.routeEdges(network, route).some(id => {
const edge = network.edges[id]; return edge.source === footway.properties.id && [edge.a, edge.b].some(n => dist(network.nodes[n].p, tip) < .001); })); const app = H.readWalkAudit();
const c = vm.createContext({ Y: { ...Y, PhilosophyPorch: { approach: aspect => ({ porch: aspect }) } }, by, campus, innerWidth: 1200, innerHeight: 800 });
vm.runInContext(app.slice(app.indexOf('const diningApproaches='), app.indexOf('function syncLandmarkWalks(')) + '\n' + app.slice(app.indexOf('function landmarkApproach('), app.indexOf('function enterFirstPerson(')), c);
for (const width of [1200, 390]) { c.innerWidth = width; const pose = c.landmarkApproach(294); assert.ok(Math.abs(dist(anchor, pose.p) + dist(pose.p, tip) - dist(anchor, tip)) < .001);
assert.ok(Math.abs(dist(anchor, pose.p) - (width > 600 ? 18 : 12)) < .001); assert.equal(c.landmarkApproach(294, true).porch, width / 800); } });
test('Chinese Department visitors stop on the mapped west courtyard footway before its building boundary', () => { const hall = data.features.find(f => f.properties.pickId === 296);
const spur = roads.find(f => f.properties.id === 'way/1151417003').geometry.coordinates; assert.equal(spur.length, 2); const tip = spur.at(-1); assert(hall.geometry.coordinates[0].some(p => dist(p, tip) < 1e-5));
const route = Y.CampusArrivals.plan(campus, start, 296), end = route.points.at(-1); assert.equal(route.arrivalKind, 'porch'); assert.equal(route.arrivalOverlay, 9296); assert.ok(dist(end, tip) > 1.82 && dist(end, tip) < 1.84);
assert.ok(Math.abs(dist(spur[0], end) + dist(end, tip) - dist(...spur)) < 1e-8); assert.ok(dist(end, route.points.at(-2)) > 34.67); const pose = Y.CampusArrivals.approach(campus, 296); assert.deepEqual(Array.from(pose.p), Array.from(end));
const porch = [152.649, -459.707]; assert.ok(dist(pose.p, porch) < 4.2); assert.ok(Math.abs(pose.yaw - Math.atan2(porch[0] - end[0], end[1] - porch[1])) < 1e-8);
assert(!Y.Network.routeEdges(network, route).some(id => network.edges[id].source === 'way/1151417003')); });
test('baked overlays follow the same short public segments as the route points', () => { H.loadScripts(context, ['math', 'geometry']); const draws = [], ribbon = Y.Geo.ribbon;
Y.Geo.ribbon = (points, width, height) => Object.assign(ribbon(points, width, height), { points, width, height });
const savedWarp = Y.Landscape42?.warp, savedN = Y.NongyuanNorthArrival, savedS = Y.ShaoyuanEastPortico, savedL = Y.LinhuCourt, savedO = Y.OldBiologyEntry; Y.Landscape42 = { ...Y.Landscape42, warp: mesh => mesh };
delete Y.NongyuanNorthArrival; delete Y.ShaoyuanEastPortico; delete Y.LinhuCourt; delete Y.OldBiologyEntry; try { Y.CampusArrivals.emit({ add: (key, mesh, m, colour, params) => draws.push({ key, mesh, colour, params }) }, network);
} finally { if (savedWarp) Y.Landscape42.warp = savedWarp; if (savedN !== undefined) Y.NongyuanNorthArrival = savedN; if (savedS !== undefined) Y.ShaoyuanEastPortico = savedS; if (savedL !== undefined) Y.LinhuCourt = savedL;
if (savedO !== undefined) Y.OldBiologyEntry = savedO; Y.Geo.ribbon = ribbon; }
const classrooms = draws.filter(d => /^route-97[0-9]{2}$/.test(d.key)); const previous = draws.filter(d => !classrooms.includes(d));
assert.deepEqual(previous.map(d => d.key).sort(), [9009, 9010, 9026, 9166, 9167, 9168, 9169, 9170, 9188, 9294, 9296].map(id => 'route-' + id)); assert.equal(previous.length, 11); for (const draw of previous) {
const overlay = draw.params[1] - 950000, id = overlay - 9000, route = Y.CampusArrivals.plan(campus, start, id); assert.equal(route.arrivalOverlay, overlay); assert.equal(draw.key, 'route-' + overlay);
assert.equal(draw.params[0], 17); assert.equal(draw.mesh.height, id === 168 || id === 294 ? .145 : .32); assert.equal(draw.mesh.width, 1.8); const [junction, end] = route.points.slice(-2), points = draw.mesh.points;
assert.deepEqual(Array.from(points[0]), Array.from(junction)); assert.deepEqual(Array.from(points.at(-1)), Array.from(end)); if (id === 168 || id === 294) {
assert.equal(points.length, 4); assert.ok(Math.abs(dist(junction, points[1]) - .91) < 1e-6); assert.ok(Math.abs(dist(points[1], points[2]) - 1.5) < 1e-6); const v = draw.mesh.v, dx = end[0] - junction[0], dz = end[1] - junction[1];
for (let i = 0; i < v.length; i += 8) { const along = ((v[i] - junction[0]) * dx + (v[i + 2] - junction[1]) * dz) / dist(junction, end); assert.equal(v[i + 1], along < .911 ? .32 : .145); } } else assert.equal(points.length, 2); }
const stops = [[9700, 48, 'south-door', 1151227555, [29.9804, 73.7700]], [9702, 91, 'southwest-door', 1159607772, [300.3154, 491.6996]], [9704, 91, 'southeast-door', 1159607776, [348.3258, 489.0996]],
[9706, 90, 'east-door', 595592769, [361.4700, 436.9392]], [9708, 183, 'west-door', 1159305373, [216.8437, 184.4086]], [9710, 178, 'west-door', 272366719, [109.0387, 124.3828]], [9712, 185, 'wide-door', 1169804430, [149.7439, 197.8628]]];
assert.deepEqual(classrooms.map(d => d.key).sort(), stops.flatMap(([id]) => ['route-' + id, 'route-' + (id + 1)])); for (const [first, id, door, way, point] of stops) {
const matches = network.edges.filter(e => e.source === 'way/' + way && e.points.length === 2 &&
Math.abs(dist(e.points[0], point) + dist(point, e.points[1]) - e.length) < .00001); assert.equal(matches.length, 1); const edge = matches[0]; let covered = 0; for (const [side, node] of [edge.a, edge.b].entries()) {
const overlay = first + side, draw = classrooms.find(d => d.key === 'route-' + overlay), from = network.nodes[node].p; assert.deepEqual(Array.from(draw.params), [17, 950000 + overlay, 0, 0]); assert.equal(draw.colour, '#3a9a7d');
assert.equal(draw.mesh.width, 1.8); assert.equal(draw.mesh.height, .32); assert.equal(draw.mesh.points.length, 2); const route = Y.CampusArrivals.planClassroom({ network, walkAccess: [] }, from, point, id, door);
assert.equal(route.arrivalOverlay, overlay); assert.deepEqual(Array.from(route.nodeIds), [node]); assert.deepEqual(Array.from(draw.mesh.points[0]), Array.from(edge.points[side])); assert(dist(edge.points[side], from) < 1e-8);
const end = route.points.at(-1); assert(dist(end, point) < .0001); assert.deepEqual(Array.from(draw.mesh.points[1]), Array.from(end)); assert.deepEqual(Array.from(draw.mesh.v), Array.from(ribbon([edge.points[side], end], 1.8, .32).v));
covered += route.length; }
assert(Math.abs(covered - edge.length) < .00001); } });
test('narrow Courtyard 3 entry looks back at the gate from the paved road shoulder', () => { const app = H.readWalkAudit();
const body = app.slice(app.indexOf('const diningApproaches='), app.indexOf('function syncLandmarkWalks(')) + '\n' + app.slice(app.indexOf('function landmarkApproach('), app.indexOf('function enterFirstPerson('));
const browser = vm.createContext({ Y, by, campus, innerWidth: 390, innerHeight: 844 }); vm.runInContext(body, browser); const portrait = browser.landmarkApproach(167); assert.deepEqual(Array.from(portrait.p), [-196.4, 223]);
const [a, b] = roads.find(r => r.properties.id === 'way/272360501').geometry.coordinates.filter(([, z]) => z >= 216.95 && z <= 233.916); const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
const offset = Math.abs(dx * (portrait.p[1] - a[1]) - dz * (portrait.p[0] - a[0])) / Math.hypot(dx, dz); assert(offset < 2); assert(Math.abs(portrait.yaw - Math.atan2(-200.442 - portrait.p[0], portrait.p[1] - 232.3)) < 1e-9);
assert.deepEqual(Array.from(browser.landmarkApproach(168).p), Array.from(Y.CampusArrivals.approach(campus, 168, .46).p)); browser.innerWidth = 1200; browser.innerHeight = 720;
assert.deepEqual(Array.from(browser.landmarkApproach(167).p), Array.from(Y.CampusArrivals.approach(campus, 167).p)); });
test('Shaoyuan 7 reaches the south ramp around the outer end of the planters', () => { const ctx = H.createContext({ CAMPUS: data });
H.loadScripts(ctx, ['math', 'geometry', 'footprints', 'm2c1-bake-adapters', 'walk-route-search', 'walk-network', 'm2c2-runtime-live-west', 'm2c1-runtime-core']); const y = ctx.YY, p = y.ShaoyuanEastPortico;
y.Landscape42 = { warp: mesh => mesh }; const r = y.CampusArrivals.plan(campus, start, 125), n = network.nodes[r.nodeIds.at(-1)], last = r.points.at(-1); assert.equal(r.arrivalOverlay, 9125); assert.equal(r.arrivalRoad, '勺园路');
assert(dist(n.p, [-303.081, 312.185]) < .001); assert(dist(last, p.world([-17.75, 3.50])) < .001); const tail = r.points.slice(r.points.findLastIndex(q => dist(q, n.p) < .001));
assert(Math.abs(r.length - r.points.slice(1).reduce((s, q, i) => s + dist(q, r.points[i]), 0)) < 1e-6); const parts = {}, engine = { add: (key, mesh) => { parts[key] = mesh; } };
const paving = p.emitCourt(engine); y.CampusArrivals.emit(engine, network, paving); const walls = parts['site-walk-shaoyuan-bed-stone'].v; for (let i = 0; i < walls.length; i += 8) { const corner = [walls[i], walls[i + 2]];
for (let j = 1; j < tail.length; j++) assert(y.Footprints.distSegment(corner, tail[j - 1], tail[j]) > 1.09); }
const ribbon = parts['route-9125'].v; for (const j of [0, ribbon.length - 48]) { const a = [ribbon[j], ribbon[j + 2]], b = [ribbon[j + 8], ribbon[j + 10]], c = [ribbon[j + 16], ribbon[j + 18]], d = [ribbon[j + 40], ribbon[j + 42]];
const touches = (a, b, tip) => dist([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], tip) < .001; assert(j === 0 ? touches(a, d, tail[0]) : touches(b, c, last)); }
for (const aspect of [.46, 1.67]) { const pose = y.CampusArrivals.approach(campus, 125, aspect); assert(dist(pose.p, p.world([-2, aspect < .8 ? 21.4 : 18.5])) < .001);
const plaque = p.world([3.25, 3.62]), offset = Math.atan2(plaque[0] - pose.p[0], pose.p[1] - plaque[1]) - pose.yaw; assert(Math.abs(offset) < .10); assert(dist(last, pose.p) > 12); } });
test('the Zhibeizi precinct surrounds its surviving courtyard and stops on the west road', () => { const local = H.createContext(); local.YY.CAMPUS = structuredClone(data);
local.YY.CAMPUS.features.find(q => q.properties.id === 'node/10729924621').properties.references = []; const get = id => local.YY.CAMPUS.features.find(q => q.properties.pickId === id);
const original = [290, 291, 292, 1116].map(id => JSON.stringify(get(id))); H.loadScripts(local, ['footprints', 'm2c2-runtime-offline-east']);
const garden = get(847), p = garden.properties, stop = p.walkApproach.p, inside = q => local.YY.Footprints.inside(q, garden.geometry); assert.equal(p.precinctOutline, true);
assert(inside(p.centre) && !inside(p.westRoadView.landscape.p) && !inside(p.westRoadView.portrait.p)); assert.deepEqual(Array.from(p.westRoadView.portrait.p), [348.168, 487]); assert(Math.abs(p.westRoadView.portrait.yaw - 1.078509) < 1e-6);
assert(p.focusObservation46.yaw < 0 && p.focusObservation46.elevation > 0); assert.deepEqual(Array.from(p.bounds), [366.314, 449.301, 394.412, 494.015]); assert(inside(p.centre) && !inside(get(1116).properties.centre) && !inside(stop));
for (const id of [290, 291, 292]) assert(get(id).geometry.coordinates[0].every(inside)); assert.deepEqual([290, 291, 292, 1116].map(id => JSON.stringify(get(id))), original);
assert(Math.abs(p.walkApproach.yaw - Math.atan2(367.571 - stop[0], stop[1] - 475.564)) < 1e-9); assert.deepEqual(Array.from(p.routeOrigin), Array.from(stop)); assert.deepEqual(Array.from(p.routeApproach), Array.from(stop));
const node = network.nodes.find(n => dist(n.p, stop) < .002); assert(node); assert(node.links.some(l => network.edges[l.edge].source === 'way/595592769')); for (const gate of [get(762), get(764)]) {
for (const [a, b] of [[gate.properties.centre, stop], [stop, gate.properties.centre]]) { const route = Y.WalkNetwork.plan(campus, a, b); assert(route && !route.mapOnly && route.length > 0);
assert.equal(route.nodeIds[a === stop ? 0 : route.nodeIds.length - 1], node.id); assert(route.points.every(q => !inside(q))); } } });
test('East Gate routes reach the four verified classroom landings on complete mapped edges', () => { const app = H.readSrc('app-v29.js'), audit = H.readWalkAudit();
const destinations = [[48, '1151227555', [29.123, 59.859], '一教南门平台'], [91, '1159607775', [299.819, 484.355], '三教西南门平台'], [183, '1159305374', [232.811, 183.529], '理教西门石阶上方的平台'], [185, '1159305376', [148.842, 182.685], '老地学楼南侧宽门平台']];
const records = new Map([764, ...destinations.map(d => d[0])].map(id => [id, structuredClone(by.get(id))])); const ui = { 'route-from': { value: '764' }, 'route-to': {}, 'route-progress': {}, 'route-play': {}, 'route-status': {} };
const browser = vm.createContext({ Y, by: records, campus: { network, walkAccess: [] }, route: null, routePlaying: false, routeDistance: 0, state: {}, point: f => f.properties.centre, $: id => ui[id], drawPlan() {} });
vm.runInContext(app.slice(app.indexOf('const classroomBuildings='), app.indexOf('// Retain the original footprints')), browser);
vm.runInContext(audit.slice(audit.indexOf('const browseBridgeSources='), audit.indexOf('function moveAlong(')), browser); for (const [id, way, landing, name] of destinations) { ui['route-to'].value = String(id); browser.planRoute();
const route = browser.route, edge = network.edges.find(e => e.source === 'way/' + way); assert(!route.mapOnly); assert.equal(ui['route-play'].disabled, false); assert.deepEqual(Array.from(route.points.at(-1)), landing);
assert.deepEqual(Array.from(route.nodeIds.slice(-2)), [edge.a, edge.b]); assert(browser.state.routeEdges.has(edge.id)); assert(ui['route-status'].textContent.includes('终点在' + name + '。')); assert.equal(route.arrivalOverlay, undefined); }
}); }
// === campus-front-steps ===
{ const entries = walkNorth.campusFrontSteps, scene = path.join(H.APP, 'assets/runtime-v46/scene');
test('residential, dining and classroom entrance solids carry the walker up and down their actual treads', { skip: !fs.existsSync(path.join(scene, 'site-effective.json')) }, () => {
const { Y } = H.loadWalkEnv(['data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-adapters', 'architecture-v30', 'm2b-buildings-west-central', 'landscape-v42', 'visibility', 'm2c1-runtime-core', 'walk-network']);
const terrain = Y.CampusTerrain; terrain.configure(H.readJSON('data/campus-relief.json')); const source = H.readJSON('assets/runtime-v46/scene/site-effective.json'), chunks = new Map(); const rows = ref => { if (!chunks.has(ref.chunk)) {
const chunk = source.chunks[ref.chunk], packed = zlib.gunzipSync(fs.readFileSync(path.join(scene, chunk.file))); const raw = chunk.shuffle ? Buffer.alloc(packed.length) : packed;
if (chunk.shuffle) { let i = 0; for (let lane = 0; lane < chunk.shuffle; lane++) for (let j = lane; j < raw.length; j += chunk.shuffle) raw[j] = packed[i++]; }
chunks.set(ref.chunk, raw); }
const raw = chunks.get(ref.chunk); return new Float32Array(raw.buffer, raw.byteOffset + ref.offset, ref.length).slice(); }; const cube = Y.Geo.box(), paving = [], court = [];
const apronKey = '061-entrance-approach-paving', apronBucket = source.buckets.find(b => b.key === apronKey); const apron = terrain.warp(apronKey, { v: rows(source.meshes[apronBucket.mesh].buffer) }), apronRows = rows(apronBucket.data);
terrain.place(apronKey, apronRows, rows(apronBucket.spatial), apron, true); entries.collect(apronKey, () => apron, apronRows, Y, () => {}, () => {}, tri => paving.push(...tri.flat()));
const approach = Y.Building061.entranceApproach(Y.CAMPUS.features.find(f => f.properties.pickId === 665)); const floors = [
'025-separate-narrow-stair-box', '020-entrance-41-box', '020-entrance-42-box', '020-entrance-42-020-entrance-42-north-steps-box', 'v37-nong-south-entry-step', 'science3-entry8-apron', 'science3-entry8-step', 'science3-entry8-landing',
'061-entrance-061-entry-steps-box', 'v30-foreign104-entry-restored-v16-west-flank-step', 'v30-foreign104-entry-landing-box']; for (const key of floors) {
const batch = source.buckets.find(b => b.key === key), data = rows(batch.data), bounds = rows(batch.spatial); terrain.place(key, data, bounds, cube, false); const initial = paving.length;
entries.collect(key, () => cube, data, Y, (id, tri) => { assert.equal(id, 104); court.push(...tri.flat()); }, () => assert.fail('horizontal support only'), tri => paving.push(...tri.flat()));
if (key === '025-separate-narrow-stair-box') assert.equal(paving.length - initial, 8 * 2 * 9); if (key === '061-entrance-061-entry-steps-box') assert.equal(paving.length - initial, 3 * 2 * 9); }
const support = paving.concat(court); support.crossingEnd = 0; support.courts = [[104, paving.length / 3, support.length / 3]]; support.buildingPorches = entries.areas(); terrain.registerDecks(support); for (let i = 0; i <= 32; i++) {
const q = approach.edge[0].map((v, j) => { const seam = v + (approach.edge[1][j] - v) * i / 32, centre = (approach.front[0][j] + approach.front[1][j]) / 2; return seam + (centre - seam) * .002; }); const pavement = terrain.walkFloor(...q);
assert.ok(Number.isFinite(pavement) && Math.abs(pavement - terrain.height(...q) - .12) < .001); }
const campus = { network: { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: [[167, 442], [168, 442]], w: 2 }] }, trees: [], fenceRuns: [] }; const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, campus), dorm44 = Y.Building025.world;
for (const [owner, start, target, rises, closed] of [[81, [-261.254, 724], [-261.098, 728.1], [.10, .20, .30, .40, .50, .60]], [81, [-275.447, 695.84], [-275.34, 698.9], [.10, .20, .30, .40, .50, .60]],
[86, dorm44(26.15, -5.45), dorm44(26.15, -1.3), [.15, .30, .45, .60, .75]], [133, [210.798, 465.007], [207.698, 465.148], [.15, .30, .45, .60]], [8, [413.4, 172.225], [409.35, 172.41], [.12, .24, .36]],
[193, [-348.17, 147.7], [-348.336, 144.61], [.280, .350, .42]], [104, [-355.63, -180.6], [-355.722, -185.6], [.20, .41, .62, .83, 1.04], true]]) {
const datum = terrain.objectHeight(owner, ...start), levels = rises.map(rise => datum + rise); walker.position = start; walker.supportPoint = null;
const history = [start], heights = [walker.supportHeight()], n = Math.ceil(Math.hypot(target[0] - start[0], target[1] - start[1]) / .035); for (let i = 1; i <= n; i++) {
const next = start.map((value, j) => value + (target[j] - value) * i / n); if (!walker.tryStep(next)) break; history.push(next); heights.push(walker.supportHeight()); }
for (const expected of levels) assert(heights.some(y => Math.abs(y - expected) < .008), 'missing elevation ' + expected);
if (closed) { assert(history.length <= n && !walker.allowed(target), 'stop at the south door frame'); assert(Math.hypot(...target.map((v, j) => v - history.at(-1)[j])) < .5); }
else assert.equal(history.length, n + 1); const descending = [walker.supportHeight()]; for (const p of history.slice(0, -1).reverse()) { assert(walker.tryStep(p), 'return to pavement'); descending.push(walker.supportHeight()); }
for (const expected of levels) assert(descending.some(y => Math.abs(y - expected) < .008), 'missing return elevation ' + expected); } });
test('both exterior flights of dormitory 43 meet the turn and the closed door landing', () => { const dorm = walkWest.dorm43EastRamp, ctx = H.createContext();
H.loadScripts(ctx, ['math', 'geometry', 'models', 'footprints', 'legacy/landmarks', 'm2c1-bake-adapters', 'architecture-v30', 'm2b-buildings-east-south']); const Y = ctx.YY, floors = [], walls = [], areas = new Map();
let correctedFlights = 0, correctedLandings = 0; Y.CampusTerrain = { objectHeight: () => 0 }; const builder = new Y.Builder({ add(key, g, m, color, pick) { if (!key.startsWith(dorm.prefix)) return;
const row = new Float32Array(28); row.set(m); row[20] = pick[0]; row[21] = pick[1]; if (dorm.fitLanding(key, row)) correctedLandings++; assert.equal(dorm.fitLanding(key, row), false, 'second fit preserves the landing');
const corrected = entries.correctedIncline(key, row, () => g); if (corrected) correctedFlights++; const draw = corrected || g; assert.equal(entries.correctedIncline(key, row, () => draw), null, 'second fit preserves both tread faces');
entries.collect(key, () => draw, row, Y, () => {}, (_, tri) => walls.push(tri), tri => { floors.push(tri); const n = Y.M.cross(Y.M.sub(tri[1], tri[0]), Y.M.sub(tri[2], tri[0])); areas.set(key, (areas.get(key) || 0) + n[1] / 2); }); } });
Y.Building055.render(builder, { properties: { pickId: 182 } }, () => {}); assert.equal(correctedFlights, 2); assert.equal(correctedLandings, 1);
for (const start of ['0.2', '1.96']) assert(Math.abs(areas.get(dorm.prefix + '055-ramp-3.3-' + start) - 7.8) < .001); assert(Math.abs(areas.get(dorm.prefix + 'box') - (4 * 5.6 * .35 + 1.28 * 3.06 + 6.1 * 1.64)) < .001);
assert.equal(dorm.areas().length, 3); assert(dorm.areas().every(p => p.pickId === 182 && p.ring.length === 5));
assert.equal(floors.length, 16); assert(walls.some(tri => tri.every(p => p[1] > 1)), 'raised handrails stop a sideways crossing'); });
test('Foreign Languages north and west flights support each tread and stop at the closed doors and rails', () => {
const { Y } = H.loadWalkEnv(['data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-adapters', 'm2c1-runtime-core', 'walk-network', 'foreign389-entry63']);
const terrain = Y.CampusTerrain, floors = [], walls = [], treadTops = new Map(); terrain.configure(H.readJSON('data/campus-relief.json')); const builder = new Y.Builder({ add(key, geometry, matrix, color, params) {
const row = new Float32Array(28); row.set(matrix); row[20] = params[0]; row[21] = params[1]; row[13] += terrain.objectHeight(389, row[12], row[14]);
entries.collect(key, () => geometry, row, Y, () => assert.fail('both approaches are exterior to the envelope'), (owner, tri) => { assert.equal(owner, 389); walls.push(...tri.flat()); },
tri => { floors.push(...tri.flat()); treadTops.set(key, tri[0][1]); }); } }); Y.Architecture30.render(builder, Y.CAMPUS.features.find(f => f.properties.pickId === 389), () => {});
assert.equal(treadTops.size, 24, '10 west and 12 north treads plus the two landings'); floors.crossingEnd = 0; floors.obstacles = walls; terrain.registerDecks(floors);
const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: { nodes: [], edges: [] }, trees: [], fenceRuns: [] }); const north = Y.Foreign389North133.frame(), west = Y.Foreign389Entry.frame();
const point = (frame, u, v) => { const [x, , z] = frame.world(u, 0, v); return [x, z]; }; const traverse = route => { walker.position = route[0]; walker.supportPoint = null; for (let i = 1; i < route.length; i++) {
const [x, z] = route[i - 1], dx = route[i][0] - x, dz = route[i][1] - z, steps = Math.ceil(Math.hypot(dx, dz) / .055);
for (let j = 1; j <= steps; j++) assert(walker.tryStep([x + dx * j / steps, z + dz * j / steps]), 'approach and return through the same steps'); if (route[i].top !== undefined) assert(Math.abs(walker.supportFloor() - route[i].top) < .0001);
} }; for (const [frame, prefix, count, street, tread, landing] of [[west, 'f389-', 10, [[.61, 10.93], [0, 6]], i => [0, 1.92 + (9 - i) * .34], [0, .31]],
[north, 'f389-n133-', 12, [[29.37, 3.02], [29.37, 2.24], [-5.85, 2.24], [-5.85, .9]], i => [-5.2 + (i + .5) * 4.7 / 12, .9], [.75, .31]]]) { const route = street.map(([u, v]) => point(frame, u, v));
for (let i = 0; i < count; i++) { const p = point(frame, ...tread(i)); p.top = treadTops.get(prefix + 'step-' + (frame === west ? 9 - i : i)); route.push(p); }
if (frame === north) route.push(point(frame, .75, .9)); const end = point(frame, ...landing); end.top = treadTops.get(prefix + 'landing'); route.push(end); traverse(route); traverse(route.slice().reverse());
const pane = point(frame, landing[0], -.13); assert(terrain.wallHits(...pane, end.top + .4, end.top + 1.6, .22), 'closed glass physically blocks passage');
assert.equal(walker.allowed(point(frame, landing[0], -.5)), false, 'the rest of the footprint stays closed'); }
for (const [frame, u, v, key] of [[north, .75, 1.76, 'f389-n133-landing'], [north, -3, 1.76, 'f389-n133-step-5'], [west, 3.53, 3, 'f389-step-3']]) { const q = point(frame, u, v), y = treadTops.get(key);
assert(terrain.wallHits(...q, y + .23, y + 1.68, .22), 'flight and landing rails block sideways travel'); } }); }
// === court-entry-stairs ===
{ const entries = walkNorth.campusFrontSteps; const setup = () => { const context = H.createContext(); H.loadScripts(context, ['data', 'math', 'geometry', 'visibility', 'models', 'footprints', 'architecture-v30']);
context.YY.Architecture30.render = () => ({}); H.loadScripts(context, ['landscape-v42', 'm2c1-runtime-core', 'walk-network', 'm2c1-bake-adapters', 'm2c2-bake-late', 'm2b-signs-inscriptions', 'm2b-buildings-east-south']);
H.loadAppSlice(context); const Y = context.YY, T = Y.CampusTerrain; T.configure(H.readJSON('data/campus-relief.json')); const paving = [], court = [], walls = new Map(), stones = new Map(), buckets = new Map(); const engine = {
add(key, geometry, matrix, color, properties) { const row = new Float32Array(28); row.set(matrix); row.set(properties, 20); if (properties[1] === 165) T.place(key, row, Y.Visibility.prepare(row, geometry), geometry, false, []);
else row[13] += T.objectHeight(properties[1], row[12], row[14]); if (!buckets.has(key)) buckets.set(key, { geometry, rows: [] }); buckets.get(key).rows.push(...row); } };
const builder = Object.assign(Object.create(Y.Builder.prototype), { e: engine, cache: {}, origin: [0, 0, 0], rotation: 0, anim: 0, solidAreas: [], mapBuildings: [], v9Lattice() {}, lettering() {} });
for (const owner of [199, 165, 166, 169, 869]) Y.Architecture30.render(builder, Y.CAMPUS.features.find(f => f.properties.pickId === owner), () => {}); Y.OldYardSigns.emitFifthSteps(engine); for (const [key, { geometry, rows }] of buckets) {
entries.collectCourtyardEntries(key, () => geometry, Float32Array.from(rows), Y, (_, t) => court.push(...t.flat()), (owner, t) => { if (!walls.has(owner)) walls.set(owner, []); walls.get(owner).push(...t.flat()); },
t => { paving.push(...t.flat()); if (!stones.has(key)) stones.set(key, []); stones.get(key).push(t); }); }
paving.courts = [[199, paving.length / 3, (paving.length + court.length) / 3]]; paving.push(...court); paving.crossingEnd = 0; paving.buildingPorches = entries.areas();
paving.obstacles = { version: 2, regions: [...walls.values()].map(mesh => { const xs = mesh.filter((_, i) => i % 3 === 0), zs = mesh.filter((_, i) => i % 3 === 2); return { bounds: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)], mesh }; }) };
T.registerDecks(paving); const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: { edges: [], nodes: [] }, trees: [], fenceRuns: [] });
const frame = (p, r) => (x, z) => [p[0] + x * Math.cos(r) + z * Math.sin(r), p[1] - x * Math.sin(r) + z * Math.cos(r)]; const weili = frame(Y.Weili199Volume.doorOrigin, Y.Weili199Volume.doorAngle);
const gate = Y.Jingyuan166Gate159.layout, two = frame(gate.centre, gate.r); const dorm = (x, z) => { const p = Y.Building144.P(61.38 + x, z, 0); return [p[0], p[2]]; };
const start = p => { walker.position = p; walker.supportPoint = null; assert(walker.allowed(p) && walker.canStand(p), 'legal start at ' + p); };
const walk = end => { const p = walker.position, n = Math.ceil(Math.hypot(end[0] - p[0], end[1] - p[1]) / .025); for (let i = 1; i <= n; i++) if (!walker.tryStep(p.map((v, k) => v + (end[k] - v) * i / n))) return false; return true; };
const roundTrip = (owner, route, closed) => { const datum = T.objectHeight(owner, ...route[0][0]); start(route[0][0]);
const check = ([p, y]) => { assert(walk(p), 'blocked en route to ' + p); if (y != null) assert(Math.abs(walker.supportFloor() - datum - y) < .001, 'walking height at ' + p); }; for (const point of route.slice(1)) check(point);
assert(!walk(closed), 'closed leaf stops visitor'); for (const point of route.slice(0, -1).reverse()) check(point); }; return { Y, T, paving, buckets, stones, walker, frame, weili, gate, two, dorm, start, walk, roundTrip }; };
test('Weili south and Changchun 61A north admit each stone tread in both directions up to the closed doors', () => { const { weili, dorm, start, walk, roundTrip } = setup(); for (const x of [-.55, 0, .55]) {
roundTrip(199, [[weili(x, 3.8)], ...[[2.91, .06], [2.14, .18], [1.82, .34], [1.50, .50], [1.18, .66], [.86, .82], [.35, .82], [.22, .82]].map(([z, y]) => [weili(x, z), y])], weili(x, -.35));
roundTrip(869, [[dorm(x, -2.2)], ...[[-1.65, .07], [-1.32, .134], [-.99, .198], [-.66, .262], [-.46, .326]].map(([z, y]) => [dorm(x, z), y])], dorm(x, .10)); }
start(weili(1.9, .38)); assert(!walk(weili(0, .38)), 'the exposed landing side blocks a body below the deck'); });
test('Jingyuan Two admits its outside flight and its two-triangle inside ramp independently', () => { const { gate, two, stones, start, walk, roundTrip } = setup();
for (const x of [-.38, 0, .38]) roundTrip(166, [[two(x, 2.1)], ...[[1.35, .28], [1.01, .44], [.67, .60], [.49, .60]].map(([z, y]) => [two(x, z), y])], two(x, -.3));
const back = two(0, -.75), a = gate.pathEnd, d = a.map((v, i) => back[i] - v); const rampFoot = a.map((v, i) => v - .35 * d[i]), mid = a.map((v, i) => v + .48 * d[i]);
roundTrip(166, [[rampFoot], [mid], [two(0, -.70), .60], [two(0, -.25), .60]], two(0, .40)); assert.equal(stones.get('jingyuan166-gate159-court-walk').length, 2);
start(two(2.35, .8)); assert(!walk(two(2.35, -.8)), 'flanking masonry is solid'); });
test('the open gates of Jingyuan One and Five admit passage between their solid piers', () => { const { Y, T, buckets, stones, walker, frame, start, walk } = setup();
const one = Y.Jingyuan165Details.frame(), boxes = buckets.get('jingyuan165-gate-box').rows, piers = []; for (let i = 0; i < boxes.length; i += 28) if (Math.abs(boxes[i + 5] - 4.08) < .001) piers.push([boxes[i + 12], boxes[i + 14]]);
assert.equal(piers.length, 2); one.centre = piers[0].map((v, k) => (v + piers[1][k]) / 2); const [a, b] = Y.CAMPUS.features.find(f => f.properties.pickId === 744).geometry.coordinates;
const pathZ = a[1] + (b[1] - a[1]) * (one.centre[0] - a[0]) / (b[0] - a[0]); assert(Math.abs(one.centre[1] - pathZ) < .001, 'the mapped approach passes through the middle of the gate'); const rawCentre = Y.Jingyuan165Details.frame().centre;
Y.OldYardSigns.emit({ add(key, g, m, colour, params) { if (key === 'old-yard-169-court-plate') { const { centre, r } = Y.Jingyuan169Details.frame(), x = m[12] - centre[0], z = m[14] - centre[1];
assert(Math.abs(x * Math.cos(r) - z * Math.sin(r) - 1.63) < .00003); assert(Math.abs(x * Math.sin(r) + z * Math.cos(r) - Math.hypot(m[8], m[10]) / 2 - .46) < .00003); }
if (params[1] !== 165) return; const row = new Float32Array(28); row.set(m); row.set(params, 20); const bounds = Y.Visibility.prepare(row, g); T.place(key, row, bounds, g, false, []); const hall = key.startsWith('old-yard-165-department-');
for (const [index, axis] of [[12, 0], [14, 1]]) assert(Math.abs(row[index] - m[index] - (hall ? 0 : one.centre[axis] - rawCentre[axis])) < .00003, key); assert.deepEqual(bounds, Y.Visibility.prepare(row, g), key + ' visibility'); } });
for (const [id, layout, pier] of [[165, one, 1.51], [169, Y.Jingyuan169Details.frame(), 1.63]]) { const point = frame(layout.centre, layout.r), datum = T.objectHeight(id, ...layout.centre); for (const u of [-.62, 0, .62]) {
start(point(u, 1.4)); assert(walk(point(u, 0))); if (id === 169) assert(Math.abs(walker.supportFloor() - datum - .628) < .001); assert(walk(point(u, -1.4))); assert(walk(point(u, 1.4))); }
for (const u of [-pier, pier, ...(id === 169 ? [-7, -4, 4, 7] : [])]) for (const side of [-1, 1]) { start(point(u, side * 2.3)); assert(!walk(point(u, -side * 2.3)), 'pier or flanking brick wall at ' + u); } }
assert(!stones.has('jingyuan169-gate-box')); const five = frame(Y.Jingyuan169Details.frame().centre, Y.Jingyuan169Details.frame().r), datum = T.objectHeight(169, ...five(0, 0)); for (const x of [-.64, 0, .64]) {
const route = [[1.65, null], [1.10, .256], [.62, .45], [.045, .628], [-.28, .45], [-.54, .45], [-2.34, null], [-2.55, null]]; for (const way of [route, route.slice().reverse()]) { start(five(x, way[0][0]));
for (const [z, top] of way.slice(1)) { assert(walk(five(x, z))); if (top != null) assert(Math.abs(walker.supportFloor() - datum - top) < .001); } } }
assert(!stones.has('jingyuan165-gate-box')); });
test('only the Weili apron removes the green finish inside its rotated footprint', () => { const { Y, T, weili } = setup(), src = new Y.Geo.Geometry(), point = (x, z) => { const q = weili(x, z); return [q[0], .035, q[1]]; };
src.quad(point(-3, 1.5), point(-3, 4.1), point(3, 4.1), point(3, 1.5)); const draw = T.warp('mapped-green-pond-ground-cut-4', src); const onDraw = p => { for (let i = 0; i < draw.v.length; i += 24) {
const tri = [0, 8, 16].map(k => [draw.v[i + k], draw.v[i + k + 2]]); if (Y.Footprints.inside(p, { type: 'Polygon', coordinates: [[...tri, tri[0]]] })) return true; }
return false; }; for (const x of [-1.699, 0, 1.699]) for (const z of [2.301, 2.9, 3.499]) assert(!onDraw(weili(x, z))); for (const [x, z] of [[-1.701, 2.9], [1.701, 2.9], [0, 2.299], [0, 3.501]]) assert(onDraw(weili(x, z))); });
test('the fifth courtyard route selects the same stair and sill planes as the feet', () => { const { Y, T, paving } = setup(), road = Y.CAMPUS.features.find(f => f.properties.pickId === 748);
const edge = { id: 1657, source: road.properties.id, points: road.geometry.coordinates }, route = Y.Geo.ribbon(edge.points, 1.8, .32);
const graph = { edges: [edge] }, walkways = { points: paving, paving: Array.from({ length: paving.courts[0][1] }, (_, i) => i) }; const xyz = entries.fifthGateGuide(graph, walkways, () => T.warp('route-1657', route).v)[edge.id];
const gate = Y.Jingyuan169Details.frame(), point = (x, z) => [gate.centre[0] + x * Math.cos(gate.r) + z * Math.sin(gate.r), gate.centre[1] - x * Math.sin(gate.r) + z * Math.cos(gate.r)], base = T.objectHeight(169, ...gate.centre);
for (const u of [-.65, 0, .65]) for (const [z, top] of [[1.10, .256], [.61, .45], [.047, .628], [-.32, .45], [-1.5, null]]) { const q = point(u, z), hits = []; for (let i = 0; i < xyz.length; i += 9) {
const [a, b, c] = [0, 3, 6].map(k => xyz.slice(i + k, i + k + 3)), dx = q[0] - a[0], dz = q[1] - a[2], v = Y.M.sub(b, a), w = Y.M.sub(c, a), det = v[0] * w[2] - v[2] * w[0];
const s = (dx * w[2] - dz * w[0]) / det, t = (v[0] * dz - v[2] * dx) / det; if (s >= -1e-5 && t >= -1e-5 && s + t <= 1 + 1e-5) hits.push(a[1] + s * v[1] + t * w[1]); }
assert(hits.length && hits.every(h => Math.abs(h - T.walkFloor(...q)) < .0001)); if (top !== null) assert(Math.abs(hits[0] - base - top) < .0001); } }); }
// === fitted-garden-paths ===
{ const prepared = path.join(H.APP, 'assets/runtime-v46/scene/relief-walkways.json'); const scene = path.join(H.APP, 'assets/runtime-v46/scene/relief-effective.json'); const setup = () => {
const { ctx: scope, Y } = H.loadWalkEnv(['data', 'math', 'geometry', 'models', 'footprints', 'architecture-v30', 'landscape-v42', 'm2c1-runtime-core', 'm2c1-bake-adapters', 'm2c2-bake-mid', 'm2c2-bake-water', 'm2c2-bake-late', 'm2c2-runtime-live-east', 'walk-route-search', 'walk-network']);
const T = Y.CampusTerrain, paths = Y.Water392Road316; return { scope, Y, T, paths, graph: { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: paths.paths.west243, w: 1.6 }] } }; };
const checkContact = (Y, T, paths, graph, packet, registered) => { T.registerDecks(packet); for (const id of paths.source.values()) assert.equal(T.hasFittedPath(id), registered); assert.equal(T.hasFittedPath('way/unrelated'), false);
const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: graph });
for (const [x, z, offset] of [[-254.3231, -406.3846, .12], [-249.27, -393.82, .12], [-255.7042, -406.742, .02], [-253.6464, -407.3652, .02], [-250.2, -394, .12], [-251.5, -350, .12], [-251.608, -335.979, .12]]) {
assert(walker.allowed([x, z]), 'dry land at ' + [x, z]); assert(Math.abs(walker.surface(x, z) - T.height(x, z) - offset) < .0002, 'contact at ' + [x, z]);
assert.equal(T.walkFloor(x, z, true), null, 'ordinary paving never grants a crossing'); }
const wet = [-246.7077, -344.4882]; assert.equal(T.walkFloor(...wet, true), null); assert.equal(walker.allowed(wet), false, 'superseded line at the 392 shoreline'); };
test('procedural and older walk packets use the same two fitted paths and dry joins', () => { const { Y, T, paths, graph } = setup();
checkContact(Y, T, paths, graph, null, false); checkContact(Y, T, paths, graph, { version: 2, tileSize: 32, tiles: [] }, false); });
test('prepared garden paving owns both branches and the three-way junction without opening the lake', { skip: !fs.existsSync(prepared) }, () => { const { Y, T, paths, graph } = setup();
checkContact(Y, T, paths, graph, JSON.parse(fs.readFileSync(prepared, 'utf8')), true); T.registerDecks(null); for (const id of paths.source.values()) assert.equal(T.hasFittedPath(id), false); });
test('the pond entry follows the open east bend and the dry shoulder around the canopy stem', { skip: !fs.existsSync(prepared) || !fs.existsSync(scene) }, () => {
const { scope, Y, T, paths } = setup(), { campus } = JSON.parse(fs.readFileSync(scene, 'utf8')), visitor = H.readWalkAudit(); T.registerDecks(JSON.parse(fs.readFileSync(prepared, 'utf8')));
const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, campus); scope.by = new Map(Y.CAMPUS.features.map(f => [f.properties.pickId, f])); scope.Y = Y;
vm.runInContext(visitor.slice(visitor.indexOf('const diningApproaches='), visitor.indexOf('function syncLandmarkWalks(')) + '\n' + visitor.slice(visitor.indexOf('function landmarkApproach('), visitor.indexOf('function enterFirstPerson(')), scope);
const entry = scope.landmarkApproach(392), branch = paths.paths.branch481; assert.deepEqual(Array.from(entry.p), Array.from(branch[7])); assert(Math.abs(entry.yaw - Math.atan2(4.3, -3.5)) < 1e-8); assert.equal(entry.pitch, -.09);
const travel = line => { const turn = (a, b) => Math.atan2(b[0] - a[0], a[1] - b[1]); assert(walker.enterNearby(line[0], turn(line[0], line[1]))); let gap = 0;
for (const b of line.slice(1)) { const a = walker.position, d = Math.hypot(a[0] - b[0], a[1] - b[1]), count = Math.ceil(d / .05); walker.yaw = turn(a, b); for (let j = 0; j < count; j++) walker.move(1, 0, d / count / 2.1); gap = Math.max(gap, Math.hypot(walker.position[0] - b[0], walker.position[1] - b[1])); }
return gap; }; for (const t of campus.trees.filter(t => T.fittedPathTrunks.has(t.id))) { assert(T.hasWalkWalls(...t.point), 'rendered lower wood for ' + t.id); assert.equal(walker.allowed(t.point), false, 'trunk core for ' + t.id); }
assert(travel(branch.slice(1, 3)) > 1, 'the northern path centre is blocked by the visible trunk'); const shoulder = [branch[1], [-247.25, -392.05], [-246.25, -390.95], [-244.65, -390.9], [-243.65, -391.25], [-243.35, -391.75], branch[3]];
assert(travel(shoulder) < .001); assert(travel(shoulder.reverse()) < .001); assert(travel(branch.slice(7, 15)) < .001); assert(travel(branch.slice(7, 15).reverse()) < .001);
assert(travel([entry.p, [-225, -379]]) > 5, 'the bend opens a view onto the pond while its shoreline still stops the visitor'); });
test('guided playback uses the dry shoulders in either direction and highlights each original road', { skip: !fs.existsSync(prepared) || !fs.existsSync(scene) }, () => {
const { Y, T, paths } = setup(), { campus } = JSON.parse(fs.readFileSync(scene, 'utf8')); T.registerDecks(JSON.parse(fs.readFileSync(prepared, 'utf8')));
const original = campus.network, walk = Y.WalkNetwork.walkingGraph(original), walker = Y.WalkNetwork.createWalker(Y.CAMPUS, campus); const gardenSources = new Set([paths.source.get(243), paths.source.get(481)]);
const adjusted = walk.edges.filter(e => gardenSources.has(e.source) && e !== original.edges[e.id]); assert.equal(adjusted.length, 3); for (const edge of adjusted) {
const old = original.edges[edge.id]; assert.equal(edge.source, old.source); assert(edge.length > old.length && edge.length - old.length < 2.1); for (const [from, to] of [[edge.a, edge.b], [edge.b, edge.a]]) {
const a = original.nodes[from].p, b = original.nodes[to].p, route = Y.WalkNetwork.plan(campus, a, b); assert.deepEqual(Array.from(Y.Network.routeEdges(original, route)), [edge.id]);
assert.deepEqual(Array.from(route.points[0]), Array.from(a)); assert.deepEqual(Array.from(route.points.at(-1)), Array.from(b));
const len = route.points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - route.points[i][0], p[1] - route.points[i][1]), 0); assert(Math.abs(len - route.length) < .00001 && Math.abs(edge.length - len) < .00001);
assert(walker.enter(a, 0)); for (let d = 0; d < len + .105; d += .105) assert(walker.follow(route, Math.min(d, len), .05), 'edge ' + edge.id + ' at ' + d); assert(Math.hypot(walker.position[0] - b[0], walker.position[1] - b[1]) < .001); } }
});
test('both overlapping garden entrances retain a single highlight and continuous bridge playback', { skip: !fs.existsSync(scene) }, () => {
const { scope, Y } = setup(), visitor = H.readWalkAudit(), { campus } = JSON.parse(fs.readFileSync(scene, 'utf8')); const g = Y.WalkNetwork.walkingGraph(campus.network); scope.Y = Y;
vm.runInContext(visitor.slice(visitor.indexOf('const browseBridgeSources='), visitor.indexOf('function planRoute(')), scope); for (const [entry, bridgeId, otherEnd, shared] of [[1181, 696, 644, 690], [1188, 393, 376, 694]]) {
const entrance = g.edges[entry], start = entry === 1181 ? entrance.b : entrance.a; for (const [a, b] of [[start, otherEnd], [otherEnd, start]]) {
const r = Y.Network.routeNodes(g, g.nodes[a], g.nodes[b]), physical = Y.Network.pathEdges(g, r.nodeIds); assert(physical.includes(bridgeId) && physical.includes(entry) && !physical.includes(shared));
const highlights = Y.Network.routeEdges(g, r); assert.equal(highlights.length, physical.length + 1); assert.equal(highlights.at(-1), shared); const spans = scope.browseBridgeSpans(g, r, physical);
assert(spans.some(([lo, hi]) => hi > lo && lo >= 0 && hi <= r.length + 1e-7)); } } });
test('the two Weixiu bridges carry the native capsule on their drawn road facets and stop it at the water', { skip: !fs.existsSync(prepared) || !fs.existsSync(scene) }, () => {
const { Y, T } = setup(), { campus } = JSON.parse(fs.readFileSync(scene, 'utf8')); T.registerDecks(JSON.parse(fs.readFileSync(prepared, 'utf8')));
const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, campus), ways = Y.CAMPUS.features.filter(f => ['way/1159153756', 'way/1159153759'].includes(f.properties.id)); assert.equal(ways.length, 2); for (const feature of ways) {
const props = feature.properties, points = feature.geometry.coordinates; assert.equal(props.tags.bridge, 'yes'); assert.equal(props.tags.layer, '1'); const ribbon = Y.Geo.ribbon(points, props.width, .12);
const savedFit = Y.WalkNetwork.fitPavedWays, savedYiyuan = Y.YiyuanEntrance; Y.WalkNetwork.fitPavedWays = m => m; delete Y.YiyuanEntrance; let mesh; try { mesh = T.warp('roads-pond-ground-cut-5', Y.Landscape42.warp(ribbon)).v; }
finally { Y.WalkNetwork.fitPavedWays = savedFit; if (savedYiyuan !== undefined) Y.YiyuanEntrance = savedYiyuan; }
let compared = 0; for (let k = 0; k < mesh.length; k += 24) { const xs = [mesh[k], mesh[k + 8], mesh[k + 16]], zs = [mesh[k + 2], mesh[k + 10], mesh[k + 18]];
if (Math.abs((xs[1] - xs[0]) * (zs[2] - zs[0]) - (xs[2] - xs[0]) * (zs[1] - zs[0])) < .001) continue; const x = xs.reduce((a, b) => a + b) / 3, z = zs.reduce((a, b) => a + b) / 3, top = (mesh[k + 1] + mesh[k + 9] + mesh[k + 17]) / 3;
const floor = T.walkFloor(x, z, true); assert.notEqual(floor, null); assert.ok(Math.abs(floor - top) < .00002); assert.equal(T.walkFloor(x, z, true, top - .04), null); compared++; }
assert.ok(compared >= 3); for (let i = 1; i < points.length; i++) { const a = points[i - 1], b = points[i], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
for (const away of [-3.25, 3.25]) { const p = [(a[0] + b[0]) / 2 - away * dz / len, (a[1] + b[1]) / 2 + away * dx / len]; assert.equal(T.walkFloor(...p, true), null); assert.equal(walker.clear(p, .28), false); } } }
const edges = campus.network.edges.filter(e => new Set([1726, 1730, 1735, 1736, 1737, 1803, 1804]).has(e.id)); assert.equal(edges.length, 7); for (const edge of edges) for (const pth of [edge.points, edge.points.slice().reverse()]) {
walker.position = pth[0]; walker.supportPoint = null; assert(walker.allowed(pth[0]));
for (let i = 1; i < pth.length; i++) { const a = pth[i - 1], b = pth[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .14); for (let j = 1; j <= n; j++) assert(walker.tryStep(a.map((v, k) => v + (b[k] - v) * j / n)), String(edge.id)); }
} });
test('Centennial Hall plaza map, guide and feet pass the same stone planter on the paved side', { skip: !fs.existsSync(prepared) || !fs.existsSync(scene) }, () => {
const { Y, T } = setup(), { campus } = JSON.parse(fs.readFileSync(scene, 'utf8')); T.registerDecks(JSON.parse(fs.readFileSync(prepared, 'utf8')));
const source = 'way/1098564182', feature = Y.CAMPUS.features.find(f => f.properties.id === source), same = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < .001;
const raw = campus.network.edges.find(e => e.source === source && same(e.points[0], [43.095, 429.282])); assert.ok(raw, 'the surveyed approach is still in the prepared network');
const graph = Y.WalkNetwork.walkingGraph(campus.network), edge = graph.edges[raw.id], line = edge.points; assert.ok(line.length > 2 && same(line[0], raw.points[0]) && same(line.at(-1), raw.points.at(-1)));
const plan = feature.properties.modelPlan.coordinates, start = plan.findIndex(p => same(p, line[0])); assert.ok(start >= 0 && line.every((p, i) => plan[start + i] && same(plan[start + i], p)));
const ribbon = Y.WalkNetwork.hallGuide(Y.Geo.ribbon(raw.points, 1.8, .32)).v; assert.equal(ribbon.length, 48 * (line.length - 1));
for (let i = 0; i < ribbon.length; i += 48) for (const [a, b, point] of [[0, 40, line[i / 48]], [8, 16, line[i / 48 + 1]]]) assert.ok(same([(ribbon[i + a] + ribbon[i + b]) / 2, (ribbon[i + a + 2] + ribbon[i + b + 2]) / 2], point), 'the route strip is centred on the plotted bend');
const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, campus);
const obstruction = points => { walker.position = points[0]; walker.supportPoint = null; assert.ok(walker.allowed(points[0]) && walker.canStand(points[0])); for (let i = 1; i < points.length; i++) { const a = points[i - 1], b = points[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .08); for (let j = 1; j <= n; j++) { const p = [a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]; if (!walker.tryStep(p)) return p; } } return null; };
for (const backwards of [false, true]) { const route = Y.Network.routeNodes(graph, graph.nodes[backwards ? edge.b : edge.a], graph.nodes[backwards ? edge.a : edge.b]), expected = backwards ? line.slice().reverse() : line;
assert.equal(route.points.length, expected.length); assert.ok(route.points.every((p, i) => same(p, expected[i]))); assert.equal(obstruction(route.points), null);
const hit = obstruction(backwards ? raw.points.slice().reverse() : raw.points); assert.ok(hit, 'the old straight route must still stop at the planter');
const feet = walker.surface(...hit); assert.ok(T.wallHits(...hit, feet + .23, feet + 1.68, .22), 'the original stone rim remains solid'); } });
test('the north library footway, its two connections and their route strips clear the annex plinth', { skip: !fs.existsSync(scene) }, () => {
const { Y } = setup(), f = Y.CAMPUS.features.find(f => f.properties.id === 'way/1099363912'), p = f.properties, points = f.geometry.coordinates;
const { campus } = JSON.parse(fs.readFileSync(scene, 'utf8')), fitted = Y.WalkNetwork.walkingGraph(campus.network), walker = Y.WalkNetwork.createWalker(Y.CAMPUS, campus);
const ribbon = line => Float32Array.from(Y.Geo.ribbon(line, p.width, .12).v); assert.deepEqual(Y.WalkNetwork.fitPavedWays(ribbon(points)), ribbon(p.modelPlan.coordinates)); assert.equal(walker.allowed([57.135, 88.301]), false);
let connections = 0; for (const edge of campus.network.edges.filter(e => e.source === p.id)) { const guide = Y.WalkNetwork.footwayGuide(Y.Geo.ribbon(edge.points, 1.8, .32)); if (!guide) continue;
connections++; const line = fitted.edges[edge.id].points; for (const [a, b, i] of [[0, 40, 0], [8, 16, 1]]) assert.ok(Math.hypot((guide.v[a] + guide.v[b]) / 2 - line[i][0], (guide.v[a + 2] + guide.v[b + 2]) / 2 - line[i][1]) < .0001);
for (const [a, b] of [line, [...line].reverse()]) { walker.position = a; walker.supportPoint = null; const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .10); for (let j = 1; j <= steps; j++) assert.ok(walker.tryStep([a[0] + (b[0] - a[0]) * j / steps, a[1] + (b[1] - a[1]) * j / steps])); }
}
assert.equal(connections, 3); });
test('the gym west aisle crosses the stone apron and clears the arena wall on the way to both southern forks', { skip: !fs.existsSync(scene) }, () => {
const { Y, T } = setup(), { campus } = JSON.parse(fs.readFileSync(scene, 'utf8')), graph = Y.WalkNetwork.walkingGraph(campus.network), walker = Y.WalkNetwork.createWalker(Y.CAMPUS, campus);
for (const f of Y.QiuNorthPlaza.westWays) { const ribbon = line => Float32Array.from(Y.Geo.ribbon(line, f.properties.width, .12).v); assert.deepEqual(Y.WalkNetwork.fitPavedWays(ribbon(f.geometry.coordinates)), ribbon(f.properties.modelPlan.coordinates)); }
const reaches = points => { walker.position = points[0]; walker.supportPoint = null; for (let i = 1; i < points.length; i++) { const a = points[i - 1], b = points[i], steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .06); for (let j = 1; j <= steps; j++) if (!walker.tryStep([a[0] + (b[0] - a[0]) * j / steps, a[1] + (b[1] - a[1]) * j / steps])) return false; } return true; };
const edges = campus.network.edges.filter(e => Y.QiuNorthPlaza.westPassage(e.source, ...e.points)); assert.equal(edges.length, 4); for (const edge of edges) {
const line = graph.edges[edge.id].points; assert.ok(reaches(line) && reaches(line.slice().reverse())); const guide = Y.WalkNetwork.footwayGuide(Y.Geo.ribbon(edge.points, 1.8, .32)).v; assert.equal(guide.length, (line.length - 1) * 48);
for (let i = 0; i < line.length - 1; i++) { const k = i * 48; assert.ok(Math.hypot((guide[k + 8] + guide[k + 16]) / 2 - line[i + 1][0], (guide[k + 10] + guide[k + 18]) / 2 - line[i + 1][1]) < .0001); } }
const before = edges.find(e => e.points.some(p => p[0] === 394.215)); assert.equal(reaches(before.points), false); assert.equal(walker.allowed([395.702, 470.853]), false);
for (const ring of Y.QiuNorthPlaza.westApron) { const x = ring.reduce((s, p) => s + p[0], 0) / 4, z = ring.reduce((s, p) => s + p[1], 0) / 4; assert.ok(Math.abs(walker.surface(x, z) - T.ground(x, z) - .12) < .001); } });
test('a guide sharing the junction of a fitted humanities spur retains its own direction', () => { const env = H.createContext(); H.loadScripts(env, ['data', 'math', 'geometry', 'm2c1-bake-adapters', 'walk-route-search', 'walk-network']);
const Y = env.YY; Y.Landscape42 = { warp: g => g }; const p = Y.CAMPUS.features.find(f => f.properties.id === 'way/1151417005').geometry.coordinates; assert(Y.WalkNetwork.footwayGuide(Y.Geo.ribbon(p, 1.8, .32)));
const side = [p[0], [137.961, -350.469]]; for (const line of [side, [...side].reverse()]) assert.equal(Y.WalkNetwork.footwayGuide(Y.Geo.ribbon(line, 1.8, .32)), null); });
test('Yannan 64 clears the southwest plinth and the south lawn branch reaches the No.53 porch', { skip: !fs.existsSync(scene) || !fs.existsSync(prepared) }, () => {
const { Y, T } = setup(), { campus } = JSON.parse(fs.readFileSync(scene, 'utf8')); T.registerDecks(JSON.parse(fs.readFileSync(prepared, 'utf8')));
const graph = Y.WalkNetwork.walkingGraph(campus.network), walker = Y.WalkNetwork.createWalker(Y.CAMPUS, campus); for (const [id, owner] of [['way/1153752221', 803], ['way/1192032419', 263]]) {
const road = Y.CAMPUS.features.find(f => f.properties.id === id), original = road.geometry.coordinates; const raw = campus.network.edges.find(e => e.source === id), line = graph.edges[raw.id].points;
const pavement = Float32Array.from(Y.Geo.ribbon(road.properties.modelPlan.coordinates, road.properties.modelPlanWidth || 2, .12).v); const fitted = Y.WalkNetwork.fitPavedWays(Float32Array.from(Y.Geo.ribbon(original, 2, .12).v));
assert.deepEqual(fitted, pavement); for (const reverse of [false, true]) { const route = reverse ? line.slice().reverse() : line, source = reverse ? original.slice().reverse() : original;
const guide = Y.WalkNetwork.footwayGuide(Y.Geo.ribbon(source, 1.8, .32)).v; walker.position = route[0]; walker.supportPoint = null; assert(walker.allowed(route[0]) && walker.canStand(route[0])); for (let i = 1; i < route.length; i++) {
const a = route[i - 1], b = route[i], k = (i - 1) * 48; assert(Math.hypot((guide[k + 8] + guide[k + 16]) / 2 - b[0], (guide[k + 10] + guide[k + 18]) / 2 - b[1]) < .0001); const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .06);
for (let j = 1; j <= steps; j++) assert(walker.tryStep(a.map((v, ax) => v + (b[ax] - v) * j / steps))); } }
const house = Y.CAMPUS.features.find(f => f.properties.pickId === owner); if (owner === 803) { assert.deepEqual(line[0], raw.points[0]); assert.deepEqual(line.at(-1), raw.points.at(-1)); const ring = house.geometry.coordinates[0];
for (let i = 0; i < pavement.length; i += 8) { const corner = [pavement[i], pavement[i + 2]]; assert(!Y.Footprints.inside(corner, house.geometry)); assert(Math.min(...ring.slice(1).map((b, j) => Y.Footprints.distSegment(corner, ring[j], b))) > .05); }
assert(!walker.allowed([-160, 414.30]), 'the southwest plinth remains solid'); } else { const site = Y.WalkNetwork.yannan53Porch, stone = site.paving.at(-1), stop = line.at(-1);
assert.equal(line[0], site.route[0]); assert.deepEqual(Array.from(stop), Array.from(site.route.at(-1))); assert(Math.abs(Math.hypot(stop[0] - stone[0], stop[1] - stone[1]) - 2.315) < .00001); const junction = graph.nodes[raw.a];
for (const link of junction.links) { const shared = graph.edges[link.edge], joint = shared.a === junction.id ? shared.points[0] : shared.points.at(-1); assert(Math.hypot(joint[0] - line[0][0], joint[1] - line[0][1]) < .00001); }
assert(!walker.allowed(original.at(-1)), 'the old terminal at the southwest wall remains solid'); } } });
test('Red Lake west footway clears the office corner in both directions on the existing paving', { skip: !fs.existsSync(prepared) || !fs.existsSync(scene) }, () => {
const { Y, T } = setup(), { campus } = JSON.parse(fs.readFileSync(scene, 'utf8')), network = campus.network; const before = JSON.stringify(network), edges = Y.WalkNetwork.walkingGraph(network).edges;
T.registerDecks(JSON.parse(fs.readFileSync(prepared, 'utf8'))); const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, campus), west = edges.filter(e => Y.HonghuWestWalk.matches(e)); assert.equal(west.length, 6);
const chain = west.flatMap((e, i) => i ? e.points.slice(1) : e.points); for (const route of [chain, [...chain].reverse()]) { walker.position = route[0]; walker.supportPoint = null; for (let i = 1; i < route.length; i++) {
const a = route[i - 1], b = route[i], count = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / .075);
for (let j = 1; j <= count; j++) { const p = a.map((v, k) => v + (b[k] - v) * j / count); assert.notEqual(T.walkFloor(...p), null, 'left finished paving at ' + p); assert(walker.tryStep(p), 'blocked at ' + p); } } }
assert.equal(JSON.stringify(network), before); assert.equal(walker.clear([-294.4, -385.2], .28), false, 'office wall remains solid'); assert.equal(walker.clear([-289, -382], .28), false, 'open water remains impassable'); }); }
// === historic-porch-walk ===
{ const packet = process.env.PKU_HISTORIC_PACKET || path.join(H.APP, 'assets/runtime-v46/scene/relief-walkways.json'); const ctxEnv = () => {
const { Y } = H.loadWalkEnv(['data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-adapters', 'architecture-v30', 'landscape-v42', 'm2c1-runtime-core', 'walk-network']);
Y.CampusTerrain.configure(H.readJSON('data/campus-relief.json')); return Y; };
test('the Bei west threshold is recessed below the two original stone caps', () => { const collector = walkNorth.historicPorchWalk, Y = ctxEnv(), row = new Float32Array(28); row[21] = 112;
const vertices = collector.fitGeometry('bei112-stone-platform', () => Y.Geo.box(), row, Y).v; const top = (x, z) => { let y = -Infinity; for (let j = 0; j < vertices.length; j += 24) { if (vertices[j + 4] < .99) continue;
const p = [0, 8, 16].map(k => [vertices[j + k] * 19.60, vertices[j + k + 2] * 52.20]); const edges = p.map(([a, b], k) => (x - a) * (p[(k + 1) % 3][1] - b) - (z - b) * (p[(k + 1) % 3][0] - a));
if (edges.every(n => n >= -1e-8) || edges.every(n => n <= 1e-8)) y = Math.max(y, (vertices[j + 1] + .5) * .86); }
return y; }; for (const x of [-9.79, -9.57, -9.03]) assert(Math.abs(top(x, -1.85) - .405) < 1e-6); for (const z of [-3.11, -.59]) assert(Math.abs(top(-9.78, z) - .86) < 1e-6);
assert.equal(top(-8.84, -1.85), .86, 'solid platform behind the closed leaf'); }); const cases = [{ name: 'Cai south', id: 109, a: [-203.19402, -205.557406], b: [-203.226948, -206.937047], door: 2.45, levels: [.4972, .7486, 1] },
{ name: 'Jun south', id: 111, a: [-151.48218, -210.473698], b: [-151.507019, -212.253525], door: 4.45, levels: [.7325, .945, 1.1575, 1.37] },
{ name: 'Bei south', id: 112, a: [-93.828174, -210.601383], b: [-93.842506, -212.411331], door: 4.8, levels: [.065, .28, .495, .71] },
{ name: 'Bei west', id: 112, a: [-106.220272, -240.489183], b: [-104.517822, -240.502655], door: 1.8, levels: [-.015, .12, .255] }];
test('all four historic exterior flights support the ascent and descent, with the interior closed', { skip: !fs.existsSync(packet) }, () => {
const Y = ctxEnv(), t = Y.CampusTerrain; t.registerDecks(JSON.parse(fs.readFileSync(packet, 'utf8'))); for (const site of cases) {
const { a, b, levels } = site, d = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / d, uz = (b[1] - a[1]) / d; const point = (s, u) => [a[0] + ux * s - uz * u, a[1] + uz * s + ux * u]; for (const u of [-.62, 0, .62]) {
const start = point(-.36, u), end = point(d + site.door, u); const w = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: [start, end], w: 2 }] } });
assert(w.enterNearby(start), site.name + ' public approach'); const history = [], seen = new Set(); let blocked = false; for (let s = -.34; s < d + site.door; s += .021) { const p = point(s, u);
if (!w.tryStep(p)) { const feet = w.supportHeight(); assert(t.wallHits(...p, feet + .23, feet + 1.68, .22), site.name + ' closed door stops the capsule'); blocked = true; break; }
const feet = w.supportHeight(), stone = t.courtFloor(site.id, ...p); if (stone != null) { assert(Math.abs(feet - stone) < .0001, site.name + ' top under feet'); for (const y of levels) if (Math.abs(y - feet) < .001) seen.add(y); }
history.push({ p, feet }); }
assert(blocked, site.name + ' door reached'); assert.equal(seen.size, levels.length, site.name + ' every rise visited');
for (const { p, feet } of history.slice(0, -1).reverse()) { assert(w.tryStep(p), site.name + ' descent'); assert(Math.abs(w.supportHeight() - feet) < .0001, site.name + ' descent retraces the same support'); }
assert(!w.allowed(point(d + site.door + 1, u)), site.name + ' interior remains closed'); } } }); }
// === philosophy-porch ===
{ const env = H.createContext(); H.loadScripts(env, ['math', 'geometry', 'visibility', 'm2c2-runtime-live-east']); const Y = env.YY, P = Y.PhilosophyPorch, key = '085-porch-base-box';
const source = new Float32Array(5 * 28); source[21] = 294; source[5] = .72; source[13] = .77 + .36; const fit = P.fit(key, source), v = fit.geometry.v; const floors = (mesh, x, z) => { const values = [];
for (let k = 0; k < mesh.length; k += 24) { if (mesh[k + 4] < .25) continue; const [a, b, c] = [k, k + 8, k + 16].map(n => mesh.slice(n, n + 3)); const det = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]);
const u = ((x - a[0]) * (c[2] - a[2]) - (z - a[2]) * (c[0] - a[0])) / det, w = ((b[0] - a[0]) * (z - a[2]) - (b[2] - a[2]) * (x - a[0])) / det;
if (u >= -1e-6 && w >= -1e-6 && u + w <= 1 + 1e-6) values.push(a[1] + u * (b[1] - a[1]) + w * (c[1] - a[1])); }
return Math.max(...values); }; const near = (a, b) => assert(Math.abs(a - b) < 1e-5, `${a} vs ${b}`);
test('the existing portal datum supports three equal risers above the thin toe slab, in all three walking lanes', () => { assert.equal(fit.count, 1); near(fit.data[13], .77); assert.equal(fit.data[21], 294);
for (const x of [-2.8, .07, 2.8]) { const h = [4.33, 3.99, 3.57, 3.17].map(z => floors(v, x, z)); near(h[0], .052); near(h.at(-1), .72); for (let i = 1; i < h.length; i++) near(h[i] - h[i - 1], (.72 - .052) / 3);
near(floors(v, x, 5.78), .038); }
assert.equal(P.collisionPart(key), 'stair'); assert.equal(floors(v, 4, 4.4), -Infinity); assert.equal(floors(v, 4.1, 6.6), -Infinity); near(floors(v, 4.23, 3.24), .72); });
test('two sloping cheeks meet the stone cap and stay outside the steps; both porch posts and door are solid', () => { for (const side of [-1, 1]) {
const name = '085-porch-stair-cheeks-085-stair-cheek-' + (side < 0 ? 'left' : 'right'), row = source.slice(0, 28); row[13] = .77; const m = P.fit(name, row).geometry.v;
near(floors(m, side * 3.50, 3.37), .72); near(floors(m, side * 3.50, 4.52), .082); assert.equal(floors(m, side * 3.24, 3.9), -Infinity); assert.equal(P.collisionPart(name), 'wall'); near(floors(v, side * 3.57, 5.8), .15); }
assert.equal(P.collisionPart('085-porch-column-cyl12_1'), 'wall'); assert.equal(P.collisionPart('085-porch-door-box'), 'wall'); assert.equal(P.collisionPart('085-porch-painted-beams-box'), null); });
test('the public close approach starts on the fitted flags for wide and narrow views', () => { for (const aspect of [.48, 1.67]) { const a = P.approach(aspect), origin = P.point(0, 0), dx = origin[0] - a.p[0], dz = origin[1] - a.p[1];
near(a.yaw, Math.atan2(dx, -dz)); const len = Math.hypot(dx, dz); assert(len > 5.4 && len < 7.12); assert(floors(v, 0, len) >= .033); } }); }
// === south-entry-surfaces ===
test('Exterior stone at the South Gate station, NMR, KIAA and Jingchun 81 supports the entire round trip to the closed doors', () => { const packet = path.join(H.APP, 'assets/runtime-v46/scene/relief-walkways.json');
const { Y } = H.loadWalkEnv(['data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-adapters', 'architecture-v30', 'landscape-v42', 'm2c1-runtime-core', 'walk-network']);
const terrain = Y.CampusTerrain; terrain.configure(H.readJSON('data/campus-relief.json')); terrain.registerDecks(JSON.parse(fs.readFileSync(packet, 'utf8'))); const routes = [
{ id: 137, centre: [155.024283, 740.987195], outward: [.034165, .999416], start: 8, stop: -.645, leafStop: -.70, levels: [[4.57, -.95], [4.23, -.81], [3.89, -.67], [3.55, -.53], [3.21, -.39], [2.87, -.25], [2.53, -.11], [2.19, .03], [1.85, .17], [1.51, .31], [1.17, .45], [.4, .45], [-.45, .45]], side: [.08, 1.65], sideHeight: .45 },
{ id: 254, centre: [-210.209506, 393.459473], outward: [-.998692, .051130], start: 5.4, stop: -1.16, leafStop: -1.362, levels: [[3.18, .145], [2.84, .29], [2.50, .435], [2.16, .58], [1.82, .725], [0, .725]], side: [-.12, 3.08], sideHeight: .725 },
{ id: 283, centre: [20.364346, -646.932373], outward: [-.966332, .257255], start: 4.8, stop: -2.24, leafStop: -2.365, levels: [[2.85, .20], [2.32, .40], [1.80, .60], [1.28, .80], [0, .80], [-1.6, .80]], side: [1.375, 2.36], sideHeight: .80 },
{ id: 401, centre: [-100.572372, -294.570251], outward: [.081249, .996694], start: 2.7, stop: -.04, leafStop: -.025, levels: [[1.38, .08], [1.07, .16], [.76, .24], [.35, .32]], side: [-.09, 1.06], sideHeight: .32 }];
for (const r of routes) { const [nx, nz] = r.outward, at = (d, x = 0) => [r.centre[0] + d * nx + x * nz, r.centre[1] + d * nz - x * nx];
const w = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: { nodes: [], edges: [] }, trees: [], fenceRuns: [] }); const base = terrain.objectHeight(r.id, ...r.centre), trace = [at(r.start)]; w.position = trace[0];
const moveTo = d => { const from = w.position, end = at(d), steps = Math.ceil(Math.hypot(end[0] - from[0], end[1] - from[1]) / .035); for (let i = 1; i <= steps; i++) { const q = from.map((v, k) => v + (end[k] - v) * i / steps); assert(w.tryStep(q), r.id + ' blocked on exterior stone at ' + q); trace.push(q); } };
for (const [d, h] of r.levels) { moveTo(d); assert(Math.abs(w.supportHeight() - base - h) < .002, r.id + ' tread ' + d); }
if (r.id === 137) for (const lateral of [-1.18, 0, 1.18]) assert(Math.abs(w.surface(...at(1, lateral)) - base - .45) < .002, 'station landing seam'); moveTo(r.stop + .03);
const beyond = at(r.stop - .03); assert(!w.tryStep(beyond), r.id + ' passed the closed door'); assert(terrain.wallHits(...beyond, w.supportHeight() + .23, w.supportHeight() + 1.68, .22));
for (const q of trace.slice(0, -1).reverse()) assert(w.tryStep(q), r.id + ' blocked on descent'); for (const lateral of [-.55, .55]) { w.position = at(.45, lateral); w.supportPoint = null; let last = .45, firstBlocked;
for (let d = .435; d > r.leafStop - .4; d -= .015) { const q = at(d, lateral); if (!w.tryStep(q)) { firstBlocked = q; break; } last = d; }
assert(firstBlocked && Math.abs(last - r.leafStop) < .03, r.id + ' leaf clearance ' + last); assert(terrain.wallHits(...firstBlocked, w.supportHeight() + .23, w.supportHeight() + 1.68, .22)); }
assert(terrain.wallHits(...at(...r.side), base + r.sideHeight + .23, base + r.sideHeight + 1.68, .22)); if (r.id === 283) assert(Math.abs(terrain.courtFloor(r.id, ...at(-1.5)) - base - .80) < .002); } });
// === xiaoyun-paths ===
{ const campus = H.readJSON('data/campus.json'); const ctx = H.createContext({ CAMPUS: campus, Architecture30: {} });
H.loadScripts(ctx, ['math', 'geometry', 'footprints', 'm2c1-bake-adapters', 'm2c2-bake-early', 'm2c2-runtime-live-east', 'walk-route-search', 'visibility']); const Y = ctx.YY, X = Y.XiaoyunPaths, plain = o => JSON.parse(JSON.stringify(o));
const archive = H.readJSON('assets/runtime-v46/scene/canopy-effective.json'), primary = archive.campus.network; const old = Y.TeachingHealthWalk.extend(Y.QiuPlazaRoutes.extend(primary)), graph = X.extend(old);
const hash = v => crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex'); const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), close = (a, b, tol = 1e-5) => assert.ok(distance(a, b) < tol, JSON.stringify([a, b]));
const lineLen = line => line.slice(1).reduce((s, p, i) => s + distance(p, line[i]), 0);
const main = [-208.46, -88.75], west = [-212.15, -83.52], east = [-201.99, -80.01], bend1 = [-231.88, -93.05], bend2 = [-227.05, -91.99], oldJunction = [-211.332, -98.121];
const ways = new Map([[149, 272351550], [150, 272351551], [151, 272351553], [156, 272355329], [160, 272355339]]);
const edges = [[401, 149, 381, 400], [402, 150, 382, 383], [412, 151, 1630, 392], [413, 151, 392, 393], [421, 156, 382, 400], [422, 156, 400, 401], [442, 160, 382, 1630], [1838, 160, 1630, 417]];
const changed = new Set(edges.map(row => row[0])), by = new Map(campus.features.map(f => [f.properties.pickId, f]));
test('the archived graph replays exactly and only seven established edges and one new continuation change', () => { const replay = plain(old), approach = replay.edges[1831]; assert.equal(approach.source, 'survey/teaching-health-walk');
const historicalBends = [[228.65596843815862, 313.43894422355527], [225.75813467938667, 313.5583255973777]]; assert.equal(approach.points.length, 4); historicalBends.forEach((p, i) => close(approach.points[i + 1], p, .008));
assert(Math.abs(approach.length - lineLen(approach.points)) < 1e-8); approach.points.splice(1, 2, ...historicalBends);
for (const id of [approach.a, approach.b]) { const link = replay.nodes[id].links.find(l => l.edge === approach.id); assert(Math.abs(link.cost - approach.length - 1e-7) < 1e-12); link.cost = lineLen(approach.points) + 1e-7; }
approach.length = lineLen(approach.points); assert.equal(hash(replay), 'ed9d8fc95603fb4681e7b4853f82b88356912c821db04f44fad94b6a6addf89e');
assert.deepEqual([old.nodes.length, old.edges.length, graph.nodes.length, graph.edges.length], [1630, 1838, 1631, 1839]); assert.deepEqual(plain(old.nodes[382].links.map(l => l.edge).sort((a, b) => a - b)), [401, 402, 412, 421, 442]);
for (const [i, e] of old.edges.entries()) { const q = graph.edges[i]; assert.equal(q.id, e.id); assert.equal(q.source, e.source); if (!changed.has(i)) assert.deepEqual(plain(q), plain(e)); }
const incident = new Set(edges.flatMap(row => row.slice(2)));
for (const n of old.nodes) { const q = graph.nodes[n.id]; if (!incident.has(n.id)) { assert.deepEqual(plain(q), plain(n)); continue; } if (![382, 392, 400].includes(n.id)) close(n.p, q.p); assert.deepEqual(plain(q.links.filter(l => !changed.has(l.edge))), plain(n.links.filter(l => !changed.has(l.edge)))); }
assert.equal(X.extend(graph), graph); for (const [id, w, a, b] of edges) { const e = graph.edges[id]; assert.equal(e.source, 'way/' + ways.get(w)); assert.deepEqual([e.a, e.b], [a, b]);
close(e.points[0], graph.nodes[a].p); close(e.points.at(-1), graph.nodes[b].p); assert.ok(Math.abs(e.length - lineLen(e.points)) < 1e-6);
for (const [from, to] of [[a, b], [b, a]]) { const link = graph.nodes[from].links.filter(l => l.edge === id); assert.equal(link.length, 1); assert.equal(link[0].to, to); assert.equal(link[0].cost, e.length); } }
for (const [id, p, links] of [[382, main, [402, 421, 442]], [400, west, [401, 421, 422]], [1630, east, [412, 442, 1838]]]) { close(graph.nodes[id].p, p); assert.deepEqual(plain(graph.nodes[id].links.map(l => l.edge).sort((a, b) => a - b)), links); }
assert.deepEqual(plain(graph.edges[401].points.slice(1, -1)), [bend1, bend2]); }); const inTri = (v, i, p) => { const side = (a, b) => (v[i + b] - v[i + a]) * (p[1] - v[i + a + 2]) - (v[i + b + 2] - v[i + a + 2]) * (p[0] - v[i + a]);
const a = side(0, 8), b = side(8, 16), c = side(16, 0); if (Math.abs(a + b + c) < 1e-9) return false;
const tol = .00002 * Math.max(1, ...[0, 8, 16].map((k, j) => Math.hypot(v[i + k] - v[i + (j + 1) % 3 * 8], v[i + k + 2] - v[i + (j + 1) % 3 * 8 + 2]))); return (a >= -tol && b >= -tol && c >= -tol) || (a <= tol && b <= tol && c <= tol); };
const covers = (v, p) => { for (let i = 0; i < v.length; i += 24) if (inTri(v, i, p)) return true; return false; };
test('map centre lines, route guides and rendered paving agree at all three forks, including the concrete connector', () => { Y.Landscape42 = { warp: g => g };
const draws = new Map(); X.emit({ add: (k, g, m, c, p) => draws.set(k, { v: g.v, meta: p }) }, graph); const concrete = draws.get('site-walk-xiaoyun-concrete'), other = draws.get('site-walk-xiaoyun-footpath');
assert.equal(by.get(160).properties.tags.surface, 'concrete'); assert.equal(concrete.meta[0], 7); assert.ok(concrete.v.length && other.v.length); for (let i = 7; i < concrete.v.length; i += 8) assert.equal(concrete.v[i], -160);
for (let i = 7; i < other.v.length; i += 8) assert.notEqual(other.v[i], -160); for (const [id, way] of edges) { const road = by.get(way), line = X.plan(road).coordinates, e = graph.edges[id];
const key = 'route-' + id, guide = id === 1838 ? draws.get(key).v : X.guide(key, { v: [] }).v; for (let j = 1; j < e.points.length; j++) { const a = e.points[j - 1], b = e.points[j]; for (let k = 0; k <= 12; k++) {
const p = a.map((u, i) => u + (b[i] - u) * k / 12); assert.ok(line.slice(1).some((q, l) => Y.Footprints.distSegment(p, line[l], q) < .00002), 'map ' + id); assert.ok(covers(guide, p), 'guide ' + id);
assert.ok(covers(concrete.v, p) || covers(other.v, p) || ((k === 0 || k === 12) && covers(X.walkGeometry(road).v, p)), 'paving ' + [id, k, ...p]); if (way === 160 && k > 0 && k < 12) assert.ok(covers(concrete.v, p), 'concrete road ' + id);
} } }
assert(!covers(concrete.v, oldJunction) && !covers(other.v, oldJunction), 'the former five-way crossing remains bare'); for (const [id, feature] of by) if (!ways.has(id)) assert.equal(X.plan(feature), null, 'unexpected map edit ' + id); });
test('all five approaches route and walk continuously in both directions along the displayed branches', () => {
H.loadScripts(ctx, ['models', 'm2c1-bake-adapters', 'architecture-v30', 'landscape-v42', 'm2c1-runtime-core', 'm2c2-bake-late', 'site-fabric', 'walk-network']); H.loadAppSlice(ctx);
Y.CampusTerrain.configure(H.readJSON('data/campus-relief.json')); Y.CampusTerrain.registerDecks(H.readJSON('assets/runtime-v46/scene/relief-walkways.json')); Y.SiteFabric.configure(H.readJSON('data/site-survey.json'), {});
const trees = Y.SiteFabric.treesWithForms(archive.campus.trees), c = { ...archive.campus, network: graph, trees }; const stump = records => records.find(t => t.id === 800251), oldRoot = stump(archive.campus.trees), newRoot = stump(trees);
close(oldRoot.point, [-221.73563703786724, -89.17267814417184]); close(newRoot.point, [-222.85250606302066, -87.20793806450409]); assert.equal(newRoot.trunkRadius, oldRoot.trunkRadius); const w = Y.WalkNetwork.createWalker(campus, c);
assert(w.allowed(oldRoot.point)); assert(!w.allowed(newRoot.point)); const mixed = Y.WalkNetwork.createWalker(campus, { ...c, trees: archive.campus.trees });
assert(!mixed.allowed([-222.256993006993, -89.2653846153846]), 'a stale canopy source would obstruct the west approach');
const paths = [[381, 400, 382, 383], [381, 400, 382, 1630, 392, 393], [381, 400, 401], [381, 400, 382, 1630, 417], [383, 382, 1630, 392, 393], [383, 382, 400, 401], [383, 382, 1630, 417], [393, 392, 1630, 382, 400, 401], [393, 392, 1630, 417], [401, 400, 382, 1630, 417]];
for (const forward of paths) for (const nodes of [forward, forward.slice().reverse()]) { const from = graph.nodes[nodes[0]].p, to = graph.nodes[nodes.at(-1)].p, route = Y.WalkNetwork.plan(c, from, to);
assert.ok(route && !route.mapOnly); assert.deepEqual(plain(route.nodeIds), nodes); const expected = [from];
for (let j = 1; j < nodes.length; j++) { const [id] = edges.find(([, w, a, b]) => (a === nodes[j - 1] && b === nodes[j]) || (b === nodes[j - 1] && a === nodes[j])); if (id === 401) expected.push(...(nodes[j - 1] === 381 ? [bend1, bend2] : [bend2, bend1])); expected.push(graph.nodes[nodes[j]].p); }
assert.deepEqual(plain(route.points), plain(expected)); assert.ok(Math.abs(route.length - lineLen(expected)) < 1e-6); assert(w.enterNearby(from)); close(w.position, from, .001); let previousHeight = w.supportHeight();
for (let j = 1; j < route.points.length; j++) { const a = route.points[j - 1], b = route.points[j], steps = Math.ceil(distance(a, b) / .12);
for (let k = 1; k <= steps; k++) { const p = a.map((v, i) => v + (b[i] - v) * k / steps); assert(w.tryStep(p), 'walker stopped on ' + nodes.join('-') + ' at ' + p); const height = w.supportHeight(), eye = w.camera().eye; close([eye[0], eye[2]], p); assert.ok(Math.abs(eye[1] - height - 1.68) < .00001 && Math.abs(height - previousHeight) < .01); previousHeight = height; }
}
close(w.position, to); } });
test('the plan painter draws all five corrected paths and culls them against the corrected bounds', () => { const app = H.readSrc('app-v29.js'), features = [...ways.keys()].map(i => structuredClone(by.get(i))), marks = new Map();
const env = vm.createContext({ Y, D: { features }, mode: 'plan', planView: { w: 100 }, innerWidth: 100, svg: { setAttribute() {} }, planBox: () => [-240, -110, 60, 60], selected: null, state: { labels: false }, route: null, promenades: [], plainMapMode: null, $: () => ({ checked: false }), planDrawing: { begin() { marks.clear(); }, mark: (id, type, attrs) => marks.set(id, attrs), end() {} } });
const section = (from, to) => { const a = app.indexOf(from), b = app.indexOf(to, a + from.length); assert.ok(a >= 0 && b > a, from); return app.slice(a, b); };
vm.runInContext(section('registerYannanPlan();', 'const westOfficePath').replace('registerYannanPlan();', ''), env);
vm.runInContext(section('const planPaths=', 'function mapFrame45') + section('function drawPlanNow()', 'function labelCandidates') + 'drawPlanNow();', env); for (const f of features) {
const id = f.properties.pickId, points = X.plan(by.get(id)).coordinates; assert.equal(marks.get('place-' + id).d, points.map((p, j) => (j ? 'L' : 'M') + p.join(',')).join(' ')); const xs = points.map(p => p[0]), zs = points.map(p => p[1]);
assert.deepEqual(plain(f.properties.modelPlanBounds), [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]); } });
test('the mixed ground mesh splices fourteen identified old triangles and retains every other vertex byte', () => {
const key = 'footpaths-pond-ground-cut-6', b = archive.buckets.find(b => b.key === key), m = archive.meshes[b.mesh], chunks = new Map(); const view = (ref, Type) => { const c = archive.chunks[ref.chunk]; if (!chunks.has(c.file)) {
const encoded = zlib.gunzipSync(fs.readFileSync(path.join(H.APP, 'assets/runtime-v46/scene', c.file))); let bytes = encoded;
if (c.shuffle) { bytes = Buffer.alloc(encoded.length); let src = 0; for (let j = 0; j < c.shuffle; j++) for (let i = j; i < bytes.length; i += c.shuffle) bytes[i] = encoded[src++]; }
chunks.set(c.file, bytes); }
const bytes = chunks.get(c.file); return new Type(bytes.buffer, bytes.byteOffset + ref.offset, ref.length * 4 / Type.BYTES_PER_ELEMENT); };
const vertices = view(m.buffer, Float32Array), indices = view(m.indices, Uint32Array), rows = view(b.data, Float32Array); assert.equal(m.indexType, 'uint32');
const source = new Float32Array(indices.length * 8); indices.forEach((index, i) => source.set(vertices.subarray(index * 8, index * 8 + 8), i * 8));
const result = X.fit(key, rows, null, { v: source, detailWidth: m.detailWidth }), removed = [237, 238, 239, 240, 259, 260, 261, 262, 273, 274, 275, 276, 291, 292]; assert.deepEqual(plain(result.removedTriangles), removed);
const kept = result.geometry.v; assert.equal(result.data, rows); assert.equal(kept.length, source.length - removed.length * 24); const bytes = v => Buffer.from(v.buffer, v.byteOffset, v.byteLength); let from = 0, to = 0;
for (const tri of [...removed, source.length / 24]) { const end = tri * 24, next = to + end - from; assert.ok(bytes(source.subarray(from, end)).equals(bytes(kept.subarray(to, next))), 'unchanged triangles before ' + tri); from = end + 24; to = next; }
assert.equal(X.fit(key, rows, null, result.geometry), null); }); }
