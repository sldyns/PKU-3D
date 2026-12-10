'use strict';
const { test, assert, fs, path, vm, crypto, zlib, ...H } = require('./helpers/vm-harness.cjs'); const nongyuanWalk = require('../tools/walk-guides-south.cjs').diningFocusNongyuanWalk;
// === canteen-fronts ===
{ const context = () => { const ctx = H.createContext({ document: H.mockCanvas2D({ measureWidth: 55 }) });
H.loadScripts(ctx, ['data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-adapters', 'architecture-v30', 'visibility', 'm2b-buildings-east-south', 'yiyuan46-details', 'm2c1-runtime-site']); return ctx.YY; }; const bounds = g => {
const lo = [Infinity, Infinity, Infinity], hi = lo.map(() => -Infinity); for (let i = 0; i < g.v.length; i += 8) for (let j = 0; j < 3; j++) { lo[j] = Math.min(lo[j], g.v[i + j]); hi[j] = Math.max(hi[j], g.v[i + j]); }
return { lo, hi }; };
test('Yiyuan lettering stands on the canopy separately from the glass transoms', () => { const Y = context(), parts = new Map();
Y.CanteenFronts.emit({ add(key, geometry, transform, color, meta) { parts.set(key, { geometry, transform, meta }); } }); assert.equal(parts.size, 2);
const feet = parts.get('yiyuan46-canopy-letter-feet'), letters = parts.get('yiyuan46-canopy-raised-name'); assert.deepEqual(feet.transform, letters.transform);
const supports = bounds(feet.geometry), ink = bounds(letters.geometry), roof = Y.Yiyuan46.heights.canopy + .36 / 2; assert.ok(Math.abs(supports.lo[1] - roof) < .001); assert.ok(ink.lo[1] > roof + .12 && ink.lo[1] < supports.hi[1]);
assert.ok(supports.hi[2] >= ink.lo[2] && ink.hi[2] - ink.lo[2] > .06); assert.ok(ink.lo[0] > -3.56 && ink.hi[0] < 3.56 && ink.hi[2] < 1.710); for (const p of parts.values()) assert.equal(p.meta[1], 46); });
test('Songlin replaces exactly its old sign and solid pediment at the projecting canopy lip', () => { const Y = context(), parts = new Map(), model = Y.Building054, front = model.FRONT;
const engine = { add(key, g, m, col, meta, uv = [0, 0, 1, 1]) { if (Y.CanteenFronts.handles(key)) parts.set(key, { geometry: g, source: Float32Array.from([...m, ...Y.M.color(col), 1, ...meta, ...uv]) }); } };
model.render(new Y.Builder(engine), Y.CAMPUS.features.find(f => f.properties.pickId === 180), () => {}); assert.equal(parts.size, 2); const fitted = []; for (const [key, { source, geometry }] of parts) {
const original = source.slice(), f = Y.CanteenFronts.fit(key, source, new Float32Array(5), geometry); assert.deepEqual(source, original); assert.equal(f.data[21], 180); assert.equal(f.count, 1); assert.ok(f.data[20] !== 8);
assert.deepEqual(f.spatial, Y.Visibility.prepare(f.data, f.geometry)); assert.equal(Y.CanteenFronts.fit(key, f.data, f.spatial, f.geometry), null); const onHill = source.slice(); onHill[13] += 4.875;
const raised = Y.CanteenFronts.fit(key, onHill, null, geometry); assert.ok(Math.abs(raised.data[13] - f.data[13] - 4.875) < .00001); const b = bounds(f.geometry); assert.ok(b.lo[2] > front + 1.35 && b.hi[2] < front + 1.68);
fitted.push([key, b]); }
const frame = fitted.find(([k]) => k.endsWith('pediment'))[1], letters = fitted.find(([k]) => k.endsWith('plane'))[1]; assert.ok(frame.lo[1] < 4.12 && frame.hi[1] > 4.72); assert.ok(frame.hi[2] >= letters.lo[2] && letters.lo[1] > 4.12);
assert.equal(Y.CanteenFronts.handles('054-hanging-garden-sign-box'), false); }); }
// === nongyuan-escalator-ride ===
{ const packetPath = 'assets/runtime-v46/scene/relief-walkways.json';
test('enter, ride hands-free, leave and return along the real floors of Nongyuan', { skip: !fs.existsSync(path.join(H.APP, packetPath)) }, () => { const { Y, T: t } = H.loadWalkEnv(['m2c1-runtime-site']);
t.registerDecks(H.readJSON(packetPath)); const site = Y.NongyuanFocus.escalator, [cx, cz] = Y.CAMPUS.features.find(f => f.properties.pickId === 133).properties.centre;
const co = Math.cos(site.rotation), si = Math.sin(site.rotation), datum = t.objectHeight(133, cx, cz); const world = (x, z) => [cx + x * co + z * si, cz - x * si + z * co];
const local = ([x, z]) => [(x - cx) * co - (z - cz) * si, (x - cx) * si + (z - cz) * co]; const campus = { network: { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: [[167, 442], [168, 442]], w: 2 }] }, trees: [], fenceRuns: [] };
let focused = true, phase = 0; const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, campus, { canRide: () => focused, escalatorTime: () => phase }); const near = (a, b, eps = .003) => assert.ok(Math.abs(a - b) <= eps, `${a} expected ${b}`);
const walkTo = (x, z, stride = .065) => { const a = walker.position, b = world(x, z), steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / stride);
for (let i = 1; i <= steps; i++) { const q = a.map((v, j) => v + (b[j] - v) * i / steps); assert.ok(walker.tryStep(q), 'walking to ' + local(q)); } }; const enter = Y.NongyuanFocus.approach(false).p;
assert.ok(walker.enterNearby(enter)); near(Math.hypot(...walker.position.map((v, j) => v - enter[j])), 0); assert.equal(walker.rideEscalator(.1), false); walkTo(site.boardingX + .05, site.z); const start = local(walker.position)[0];
focused = false; assert.equal(walker.rideEscalator(.16), false); focused = true; let y = walker.supportFloor(), ascended = 0; for (let i = 0; i < 300; i++) { phase += .1; if (!walker.rideEscalator(.1)) break;
const [x, z] = local(walker.position); near(z, site.z); const floor = t.courtFloor(133, ...walker.position, y + .26); assert.ok(floor != null); near(walker.supportFloor(), floor);
const drawnTop = datum + Y.NongyuanTreads.supportHeight(site, x, phase); near(walker.supportHeight(), drawnTop); near(walker.footSurface(...walker.position), drawnTop);
assert.ok(floor >= y - .003 && floor <= y + .19, 'real tread or two-millimetre comb seam'); y = floor; ascended++; if (i === 19) near(x - start, 2 * site.horizontalSpeed); }
assert.ok(ascended > 0); near(local(walker.position)[0], site.exitX); near(y, datum + site.high); near(walker.travel, 0); assert.equal(walker.moving, false); assert.equal(walker.rideEscalator(.16), false);
walkTo(site.exitX + .54, site.z); walkTo(site.exitX + .54, -40.17); assert.equal(walker.rideEscalator(.16), false); near(walker.supportHeight(), datum + site.high);
const northDoor = (depth, side = 0) => [168.451 - .046681 * depth - .998910 * side, 458.596 - .998910 * depth + .046681 * side]; walkTo(site.exitX, -40.11);
for (const stride of [.025, .035, .075]) { walkTo(4.0, -40.11, stride); walkTo(-1.10, -40.11, stride); }
walkTo(-14.25, -40.11); const overlap = northDoor(.14); walkTo(...local(overlap)); near(walker.supportHeight(), datum + site.high); walkTo(-14.25, -40.11); walkTo(site.exitX, -40.11); walkTo(site.exitX + .54, -40.17);
walkTo(site.exitX + .54, site.z); walkTo(site.exitX, site.z); walkTo(start, site.z); const before = local(walker.position)[0]; walkTo(site.boardingX - .12, site.z); assert.ok(local(walker.position)[0] < before);
assert.equal(walker.rideEscalator(.16), false); walkTo(...local(enter)); near(walker.supportHeight(), datum + site.low); walkTo(-14.25, site.z); walkTo(...local(northDoor(.42))); near(walker.supportFloor(), datum + site.low);
assert.ok(walker.surface(...overlap) > walker.supportFloor() + 4); assert.equal(walker.tryStep(overlap), false, 'ground-level feet cannot borrow the upper gallery'); walkTo(-14.25, site.z); walkTo(...local(enter));
walkTo(site.lowerX - 1.45, site.z - 2); walkTo(-1.8, site.z - 2); walkTo(-1.8, site.z); assert.ok(t.courtFloor(133, ...walker.position) - walker.supportFloor() > 2);
assert.equal(walker.rideEscalator(.16), false); near(walker.supportHeight(), walker.supportFloor()); walkTo(-1.8, site.z - 2); walkTo(site.lowerX - 1.45, site.z - 2); walkTo(site.lowerX - 1.45, site.z);
walkTo((site.riseStartX + site.riseEndX) / 2, site.z); walker.yaw = site.rotation; for (let i = 0; i < 20; i++) walker.move(1, 0, .1, true); const [, z] = local(walker.position); assert.ok(z > site.z - site.width / 2 && z < site.z + .01);
}); }
// === nongyuan-north-arrival ===
{ const dir = 'assets/runtime-v46/scene/', skip = !fs.existsSync(path.join(H.APP, dir + 'relief-walkways.json'));
test('Nongyuan north route joins the nearer road end and walks both ways on five treads to the ground-floor glass', { skip }, () => { const { Y, T: t } = H.loadWalkEnv(); t.registerDecks(H.readJSON(dir + 'relief-walkways.json'));
const arrival = Y.NongyuanNorthArrival, campus = H.readJSON(dir + 'relief-effective.json').campus; const datum = t.objectHeight(133, 168.451, 458.596), w = Y.WalkNetwork.createWalker(Y.CAMPUS, campus);
const frame = Y.M.transform([184.545, 0, 497.6675], [1, 1, 1], .0467); const at = (u, v) => { const p = Y.M.apply(frame, [u, 0, v, 1]); return [p[0], p[2]]; }; for (const u of [-20, -17, -14.25, -11.5, -8]) {
const start = at(u, -68), trace = [start]; assert(w.enterNearby(start)); for (let v = -67.945; v <= -52; v += .055) { const p = at(u, v), old = w.supportHeight(); assert(w.tryStep(p), 'open hardstanding at ' + u + ',' + v);
assert(Math.abs(w.supportHeight() - old) < .006, 'continuous grade from the road to the apron');
if (v > -65 && v < -53.60) { const foot = t.walkFloor(...p); assert(foot != null && Math.abs(foot - w.supportHeight()) < .001, 'shoes rest on the drawn paving'); }
trace.push(p); }
assert(Math.abs(w.supportHeight() - datum - .12) < .001); for (const p of trace.slice(0, -1).reverse()) assert(w.tryStep(p), 'descend onto the lane again'); }
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); const edge = campus.network.edges.find(e => e.source === 'way/240825552' && e.points.some(p => dist(p, [217.848, 428.16]) < .01));
for (const [i, start] of edge.points.entries()) { const route = arrival.plan(campus, start), goal = route.points.at(-1);
assert.equal(route.arrivalOverlay, [9133, 9134][i]); assert.equal(route.arrivalKind, 'porch'); assert.equal(route.nongyuanApproachStart, 0); assert(Math.abs(dist(goal, [168.4535, 458.5961]) - .55) < .005);
const lines = route.points, visited = [lines[0]], levels = new Set(); assert(w.enterNearby(start)); assert(dist(w.position, start) < .001); for (let k = 1; k < lines.length; k++) {
const a = lines[k - 1], b = lines[k], n = Math.ceil(dist(a, b) / .055); for (let j = 1; j <= n; j++) { const p = a.map((v, l) => v + j / n * (b[l] - v)); assert(w.tryStep(p), 'road, forecourt, tread or porch ' + p);
const h = w.supportHeight(), floor = arrival.floor(...p, t); if (floor != null) { assert(Math.abs(floor - h) < .001, 'playback stays below the second storey'); levels.add(Math.round((floor - datum) * 1000)); }
visited.push(p); } }
for (const mm of [261, 402, 543, 684, 825]) assert(levels.has(mm), 'actual tread height ' + mm); assert(Math.abs(w.supportHeight() - datum - .825) < .001);
for (const p of visited.slice(0, -1).reverse()) assert(w.tryStep(p), 'return to road'); for (const remaining of [1.2, .4, 0]) { const station = route.length - remaining, p = Y.Network.sample(route.points, station).point;
const seeker = Y.WalkNetwork.createWalker(Y.CAMPUS, campus); assert(seeker.enter(p) && seeker.follow(route, station)); assert(Math.abs(seeker.supportFloor() - arrival.floor(...p, t)) < .001, 'a fresh seek stays on the first floor'); }
const guide = arrival.guide('route-' + route.arrivalOverlay, t).v, heights = new Set(); for (let j = 1; j < guide.length; j += 8) heights.add(Math.round(1000 * (guide[j] - datum - .026)));
for (const mm of [261, 402, 543, 684, 825]) assert(heights.has(mm), 'highlight uses the drawn tread'); }
const masking = { ...campus, walkAccess: [edge.id * 4 + 3] }; assert.equal(arrival.plan(masking, edge.points[0]).arrivalOverlay, undefined); assert.equal(arrival.guide('route-288', t), null); }); }
// === nongyuan-roof-volumes ===
{ const environment = () => { const { ctx, Y } = H.loadIndexChain({ until: 'src/scene-v29.js' }); H.loadScripts(ctx, ['m2c1-runtime-site', 'm2c2-runtime-live-west', 'm2c1-runtime-core', 'walk-network', 'site-fabric']); H.loadAppSlice(ctx);
return Y; }; const building = Y => { const groups = new Map(), builder = Object.assign(Object.create(Y.Builder.prototype), { cache: {}, origin: [0, 0, 0], rotation: 0, id: 0, anim: 0, noPlant() {}, lettering() {},
e: { add(key, geometry, matrix, color, meta, uv = [0, 0, 1, 1]) { if (!groups.has(key)) groups.set(key, { geometry, rows: [] }); groups.get(key).rows.push(...matrix, ...Y.M.color(color), 1, ...meta, ...uv); } } });
Y.Districts37.render(builder, Y.CAMPUS.features.find(f => f.properties.pickId === 133));
return key => { const group = groups.get(key), data = Float32Array.from(group.rows); return { data, geometry: group.geometry, spatial: Y.Visibility.prepare(data, group.geometry) }; }; };
const apply = (part, key, b) => part.fit(key, b.data, b.spatial, b.geometry) || b;
test('north-door brick fascia, lettering and downlight fit the existing balcony', () => { const Y = environment(), parts = new Map(), courses = [];
Y.NongyuanFocus.emit({ add(key, g, m, color, meta, uv) { parts.set(key, { g, m, meta }); if (key.endsWith('north-door-fascia')) courses.push({ g, m, uv }); } }); const get = name => parts.get('nongyuan133-focus-north-door-' + name);
const fascia = get('fascia'), inscription = get('lettering-and-lens'), lamp = get('light'); assert.equal(fascia.meta[0], 31, 'metric-UV brick'); for (const part of [fascia, inscription, lamp]) assert.equal(part.meta[1], 133);
const coords = g => Array.from({ length: g.v.length / 8 }, (_, i) => g.v.slice(8 * i, 8 * i + 6)); const face = coords(fascia.g), z = face[0][2]; assert(face.every(p => p[5] < -.999 && p[2] === z));
const extent = (points, axis) => [Math.min(...points.map(p => p[axis])), Math.max(...points.map(p => p[axis]))]; assert.equal(courses.length, 1); assert.equal(face.length, 6, 'the whole north fascia is one quad');
const [west, east] = extent(face, 0), [low, high] = extent(face, 1); assert(Math.abs(west + 16.45) < .000001 && Math.abs(east - 1.32) < .000001); assert(Math.abs(low - 5.12) < .000001 && Math.abs(high - 6.10) < .000001);
const uv = Array.from({ length: 6 }, (_, i) => fascia.g.v.slice(i * 8 + 6, i * 8 + 8));
assert(uv.every(([u, v], i) => Math.abs(u / .24 - (face[i][0] === west ? 0 : 129)) < .00001 && Math.abs(v / .060 - (face[i][1] === low ? 0 : 22)) < .00001)); Y.SiteFabric.configure(H.readJSON('data/site-survey.json'), {});
const marker = (key, owner, material) => { const row = new Float32Array(28); row[19] = 1; row[20] = material; row[21] = owner; Y.SiteFabric.paint(key, row); return row[19]; }; const brickKey = 'nongyuan133-focus-north-door-fascia';
assert.equal(marker(brickKey, 133, 31), 9); assert.equal(marker(brickKey, 195, 31), 1); assert.equal(marker(brickKey, 133, 24), 1);
assert.equal(marker('other-brick', 133, 31), 1); assert.equal(marker('new-sun-tablet-wing-brick', 195, 31), 8); assert(z < -42.55 && z > -42.57);
const marks = coords(inscription.g), letters = marks.filter(p => p[5] < -.999), lens = marks.filter(p => p[4] < -.999); assert.equal(marks.length, letters.length + lens.length); assert.equal(lens.length, 6); assert(letters.length > 36);
assert(letters.every(p => p[2] < z && z - p[2] < .020 && p[0] > -14.55 && p[0] < -13.95 && p[1] > 5.50 && p[1] < 5.76)); const left = letters.filter(p => p[0] > -14.25), right = letters.filter(p => p[0] < -14.25);
assert(extent(right, 0)[1] < extent(left, 0)[0] - .08, 'the two characters have a clear gap'); assert(lens.every(p => p[1] < 4.99 && p[2] > -42.55 && p[2] < -39.78));
const lensCenter = Y.M.apply(inscription.m, [-14.25, 4.988, -42.11, 1]), housingBottom = Y.M.apply(lamp.m, [0, -.5, 0, 1]); assert(Math.hypot(lensCenter[0] - housingBottom[0], lensCenter[2] - housingBottom[2]) < .0001);
assert(housingBottom[1] > lensCenter[1] && housingBottom[1] - lensCenter[1] < .004); });
test('the two photographed roof ridges are perpendicular and leave both service decks flat', () => { const Y = environment(), get = building(Y), roof = Y.NongyuanRoofVolumes, edges = [];
for (const key of ['nong37-gable-main', 'nong37-gable-south']) { const native = get(key), result = apply(roof, key, native), v = result.geometry.v, pts = [];
for (let i = 0; i < v.length; i += 8) { pts.push(v.slice(i, i + 3)); assert(v[i + 4] > .85); }
const top = Math.max(...pts.map(p => p[1])), ridge = pts.filter(p => Math.abs(p[1] - top) < .0001); const first = ridge[0], last = ridge.find(p => Math.abs(p[0] - first[0]) + Math.abs(p[2] - first[2]) > 20);
assert(last, 'ridge spans a full hall'); edges.push(Y.M.norm(Y.M.sub(first, last))); assert(pts.every(p => p[2] < 17), 'the projecting south wing has no gable');
assert(pts.every(p => p[2] < -25 || p[0] > 7), 'the central flat plant deck remains exposed'); assert.equal(roof.fit(key, result.data, result.spatial, result.geometry), null); }
assert(Math.abs(Y.M.dot(edges[0], edges[1])) < .00001); assert.equal(roof.handles('v37-nong-main-roof'), false); const key = 'cyl8_1', original = apply(Y.NongyuanFocus, key, get(key)), revised = apply(roof, key, original); let moved = 0;
for (let i = 0; i < original.data.length; i += 28) { const before = original.data.subarray(i, i + 28), after = revised.data.subarray(i, i + 28); if (before.every((v, j) => v === after[j])) continue;
assert.equal(before[21], 133); assert.equal(before[20], 38); assert.deepEqual(before.subarray(16), after.subarray(16)); moved++; }
assert.equal(moved, 252); assert.equal(roof.fit(key, revised.data, revised.spatial, revised.geometry), null); assert.equal(Y.NongyuanFocus.fit(key, revised.data, revised.spatial, revised.geometry), null); });
test('the loading recess and upper opening keep the south wing, east tower and separate western counter intact', () => { const Y = environment(), get = building(Y), roof = Y.NongyuanRoofVolumes, key = 'v37-nong-south-wing-wall';
const phase1 = apply(Y.NongyuanSouthPorch, key, get(key)), result = apply(roof, key, phase1); const [cx, cz] = Y.CAMPUS.features.find(f => f.properties.pickId === 133).properties.centre, co = Math.cos(.0467), si = Math.sin(.0467);
const occupied = (rows, x, y, z) => { for (let i = 0; i < rows.length; i += 28) { const r = rows.subarray(i, i + 28), dx = r[12] - cx, dz = r[14] - cz;
if (Math.abs(x - dx * co + dz * si) < Math.hypot(r[0], r[2]) / 2 && Math.abs(y - r[13]) < r[5] / 2 && Math.abs(z - dx * si - dz * co) < Math.hypot(r[8], r[10]) / 2) return true; }
return false; }; for (const p of [[0, 2, 49.7], [10.5, 8.2, 49.7]]) { assert(occupied(phase1.data, ...p)); assert(!occupied(result.data, ...p)); }
for (const p of [[0, 6.2, 49.7], [15, 2, 49.7], [10.5, 8.2, 45.1], [-3.8, 3, 42]]) assert(occupied(result.data, ...p)); assert(!occupied(result.data, -6, 3, 35), 'the western counter stays open');
assert.equal(roof.fit(key, result.data, result.spatial, result.geometry), null); const windows = 'v37-window-glass', before = apply(Y.NongyuanSouthPorch, windows, get(windows)), after = apply(roof, windows, before);
assert.equal((before.data.length - after.data.length) / 28, 18); for (const p of [[-6, 3, 42], [-6.85, 3, 47], [20, 3, 49], [15, 6.5, 50.1]]) assert.equal(occupied(result.data, ...p), p[0] === 15);
const slab = apply(roof, 'v37-nong-south-wing-roof', get('v37-nong-south-wing-roof')); assert(!occupied(slab.data, 3, 12.08, 24) && !occupied(slab.data, -4, 12.08, 35));
assert(occupied(slab.data, 10, 12.08, 35), 'roof remains continuous outside the two dark panels'); for (const k of ['v37-nong-south-wing-roof', 'v37-nong-south-wing-parapet-x', 'v37-nong-south-wing-parapet-z']) {
const b = apply(roof, k, get(k)); assert.equal(roof.fit(k, b.data, b.spatial, b.geometry), null); } });
test('walk into the Nongyuan south loading recess, up the stairs and across the raised loading table', () => { const Y = environment(), site = Y.NongyuanRoofVolumes, T = Y.CampusTerrain;
const floor = [], wall = [], paving = [], groups = []; const c = Math.cos(.0467), s = Math.sin(.0467), [cx, cz] = Y.CAMPUS.features.find(f => f.properties.pickId === 133).properties.centre;
const world = (x, z) => [cx + c * x + s * z, cz - s * x + c * z]; T.configure(H.readJSON('data/campus-relief.json')); const datum = T.objectHeight(133, cx, cz);
site.emit({ add(key, geometry, matrix, tone, meta) { assert.equal(meta[1], 133); const row = Float32Array.from([...matrix, ...Y.M.color(tone), 1, ...meta, 0, 0, 1, 1]); row[13] += datum; groups.push(key); nongyuanWalk.collect(key, () => geometry, row, Y, (_id, t) => floor.push(t), (_id, t) => wall.push(t), t => paving.push(t)); } });
assert.ok(groups.includes('nongyuan133-loading-walls') && floor.length && wall.length); const bake = H.readApp('tools/bake-campus-relief.cjs');
const packer = vm.runInNewContext('(function(){' + bake.slice(bake.indexOf('function packWalkways('), bake.indexOf('function tileWalkways(')) + 'return {packWalkways,walkVertex};})()', { Buffer, Float32Array, Uint32Array });
const pack = (triangles, obstacles) => { const mesh = { points: [], vertices: new Map(), courts: new Map(), crossings: [], paving: [] }; const ids = triangles.flatMap(tri => tri.map(p => packer.walkVertex(mesh, p)));
if (obstacles) mesh.paving = ids; else { mesh.courts.set(133, ids); mesh.paving = paving.flatMap(tri => tri.map(p => packer.walkVertex(mesh, p))); }
return packer.packWalkways(mesh); }; T.registerDecks({ ...pack(floor, false), obstacles: { version: 2, regions: [{ owner: 133, bounds: [171, 538, 215, 563], mesh: pack(wall, true) }] } });
const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: [[185, 549], [188, 558]], w: 2 }] }, trees: [], fenceRuns: [] }); const follow = points => {
const origin = world(...points[0]); assert.ok(walker.enterNearby(origin)); assert.ok(Math.hypot(...origin.map((v, k) => v - walker.position[k])) < .02); const visited = [];
for (let k = 1; k < points.length; k++) { const a = points[k - 1], b = points[k], count = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .055); for (let i = 1; i <= count; i++) { const loc = a.map((v, j) => v + (b[j] - v) * i / count), p = world(...loc), h = walker.supportHeight(); assert.ok(walker.tryStep(p), 'blocked at ' + loc); assert.ok(Math.abs(walker.supportHeight() - h) < .32); visited.push(p); } }
return visited; }; const retrace = points => { for (let i = points.length - 2; i >= 0; i--) assert(walker.tryStep(points[i])); }; const reached = follow([[.93, 53.85], [.93, 52.05], [.93, 50.30], [.93, 46.35]]);
assert.ok(Math.abs(walker.supportHeight() - datum - .91) < .005); retrace(reached); assert.ok(walker.supportHeight() < datum + .31);
const dock = follow([[.1, 56.85], [.1, 52.05], [.1, 49.72], [.1, 48.28], [10.11, 48.28], [10.11, 51.22], [13.06, 51.22]]); assert.ok(Math.abs(walker.supportHeight() - datum - .91) < .005); retrace(dock);
assert.ok(T.wallHits(...world(-.20, 49.05), datum + .7, datum + 2.1, .12)); assert.ok(T.wallHits(...world(4.25, 44.68), datum + 1.12, datum + 2.9, .12));
for (const x of [-5, 1, 7, 12, 20]) for (const z of [53.3, 55.3, 56.8]) { const pt = world(x, z), fl = T.courtFloor(133, ...pt, datum + 1.2); assert.ok(Number.isFinite(fl) && fl > T.height(...pt)); }
const table = world(12.5, 51.4), top = T.courtFloor(133, ...table, datum + 1.22); assert.ok(Math.abs(top - datum - .912) < .004); assert(T.courtFloor(133, ...table, datum + .4) < datum + .24); assert.ok(paving.length && wall.length > 100);
}); }
// === nongyuan-south-porch ===
{ const environment = () => { const { Y } = H.loadWalkEnv(['m2c1-runtime-site']); return Y; };
test('walk up the south stair into the returning second-floor gallery, and back to the court', () => { const Y = environment(), site = Y.NongyuanSouthPorch, T = Y.CampusTerrain;
const floor = [], paving = [], wall = [], groups = [], c = Math.cos(.0467), s = Math.sin(.0467); const [cx, cz] = Y.CAMPUS.features.find(f => f.properties.pickId === 133).properties.centre;
const world = (x, z) => [cx + c * x + s * z, cz - s * x + c * z]; T.configure(H.readJSON('data/campus-relief.json')); const datum = T.objectHeight(133, cx, cz);
site.emit({ add(key, geometry, matrix, tone, meta) { assert.equal(meta[1], 133); const row = Float32Array.from([...matrix, ...Y.M.color(tone), 1, ...meta, 0, 0, 1, 1]); row[13] += datum; groups.push(key); nongyuanWalk.collect(key, () => geometry, row, Y, (_id, t) => floor.push(t), (_id, t) => wall.push(t), t => paving.push(t)); } });
assert.ok(groups.includes('nongyuan133-south-column') && floor.length && wall.length); const bake = H.readApp('tools/bake-campus-relief.cjs');
const packer = vm.runInNewContext('(function(){' + bake.slice(bake.indexOf('function packWalkways('), bake.indexOf('function tileWalkways(')) + 'return {packWalkways,walkVertex};})()', { Buffer, Float32Array, Uint32Array });
const pack = (triangles, obstacles) => { const mesh = { points: [], vertices: new Map(), courts: new Map(), crossings: [], paving: [] }; const ids = triangles.flatMap(tri => tri.map(p => packer.walkVertex(mesh, p)));
if (obstacles) mesh.paving = ids; else { mesh.courts.set(133, ids); mesh.paving = paving.flatMap(tri => tri.map(p => packer.walkVertex(mesh, p))); }
return packer.packWalkways(mesh); }; T.registerDecks({ ...pack(floor, false), obstacles: { version: 2, regions: [{ owner: 133, bounds: [154, 505, 209, 548], mesh: pack(wall, true) }] } });
const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: [[158, 525], [158, 534]], w: 2 }] }, trees: [], fenceRuns: [] }); const follow = (points, sample) => {
const origin = world(...points[0]); assert.ok(walker.enterNearby(origin)); assert.ok(Math.hypot(...origin.map((v, k) => v - walker.position[k])) < .02); const visited = [];
for (let k = 1; k < points.length; k++) { const a = points[k - 1], b = points[k], count = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .055); for (let i = 1; i <= count; i++) { const loc = a.map((v, j) => v + (b[j] - v) * i / count), p = world(...loc), h = walker.supportHeight(); assert.ok(walker.tryStep(p), 'blocked at ' + loc); assert.ok(Math.abs(walker.supportHeight() - h) < .32); visited.push(p); sample?.(p, walker.supportHeight()); } }
return visited; }; const retrace = points => { for (let i = points.length - 2; i >= 0; i--) assert.ok(walker.tryStep(points[i]), 'descending at ' + points[i]); }; for (const z of [21, 24, 27.5, 30]) {
const points = follow([[-29.58, 37.7], [-29.58, z], [-21.1, z]]);
for (const p of points.slice(0, -1).reverse()) { assert.ok(walker.tryStep(p)); const dx = p[0] - cx, dz = p[1] - cz, x = dx * c - dz * s; if (x > -27.54 && x < -22.13) { const draw = T.courtFloor(133, ...p, datum + .21); assert.ok(Number.isFinite(draw) && Math.abs(walker.supportHeight() - draw) < .001); } }
}
const doorway = -14.68; const entry = follow([[doorway, 28.25], [doorway, 15.2]], (p, h) => { assert.ok(Math.abs(h - datum - .18) < .003); assert.ok(Math.abs(T.courtFloor(133, ...p, h + .04) - h) < .003); }); retrace(entry);
assert.ok(T.wallHits(...world(-18.4, 19.56), datum + .48, datum + 1.85, .10) && T.wallHits(...world(-11.6, 19.56), datum + .48, datum + 1.85, .10) && T.wallHits(...world(doorway, 13.54), datum + .48, datum + 1.85, .10));
assert.equal(T.wallHits(...world(doorway, 19.56), datum + .48, datum + 1.85, .10), false); const stairs = [[-14.68, 29.67], [-8.45, 29.67], [-8.45, 19.14], [-14.68, 19.14], [-14.68, 16.8]], levels = new Set();
const travelled = follow(stairs, (p, h) => { const dx = p[0] - cx, dz = p[1] - cz, z = dx * s + dz * c, x = dx * c - dz * s; if (Math.abs(x + 8.45) > .1 || z >= 29.16 || z <= 19.70) return;
const level = Math.floor((29.16 - z) / (9.46 / 30)) + 1, expected = datum + .18 + level * (5.38 - .18) / 30;
assert.ok(Math.abs(T.courtFloor(133, ...p, expected + .03) - expected) < .003); assert.ok(Math.abs(h - expected) < .003); levels.add(level); });
assert.equal(levels.size, 30); assert.ok(Math.abs(walker.supportHeight() - datum - 5.38) < .003); retrace(travelled); assert.ok(walker.supportHeight() < datum + .28);
const sales = follow([[-19.2, 35.58], [-14.45, 35.58], [-6.4, 35.58]]); assert.ok(Math.abs(walker.supportHeight() - datum - 1.98) < .003); retrace(sales); const across = follow([[-20.25, 30], [-20.25, 36.5], [-13.12, 36.5]]);
for (const p of across) { const h = T.courtFloor(133, ...p, datum + .22); assert.ok(Number.isFinite(h) && h > T.height(...p) - .001); }
retrace(across); for (const sign of [-1, 1]) { const side = 35.58 + sign * 1.585; assert.ok(T.wallHits(...world(-10.4, side), datum + 1.04, datum + 1.13, .03));
const nose = world(-12.62, 35.58 + sign * 2.24); assert.ok(Math.abs(T.courtFloor(133, ...nose, datum + .36) - datum - .18) < .002); }
assert.ok(T.wallHits(...world(-3.98, 35.58), datum + 2.25, datum + 3.55, .13) && T.wallHits(...world(-11.14, 26), datum + 5.64, datum + 6.8, .12)); });
test('the fitted camera-facing openings cut only their owner and the old window transform is replay-safe', () => { const Y = environment(), site = Y.NongyuanSouthPorch, G = Y.Geo.box(), c = Math.cos(.0467), s = Math.sin(.0467);
const [cx, cz] = Y.CAMPUS.features.find(f => f.properties.pickId === 133).properties.centre;
const row = (x, y, z, w, h, d, id = 133) => Float32Array.from([...Y.M.transform([cx + x * c + z * s, y, cz - x * s + z * c], [w, h, d], .0467), .6, .6, .6, 1, 24, id, 0, 0, 0, 0, 1, 1]);
const foreign = row(8.175, 6.15, 34.975, 30.65, 12, 30.65, 12), wing = row(8.175, 6.15, 34.975, 30.65, 12, 30.65), stream = Float32Array.from([...foreign, ...wing]);
const result = site.fit('v37-nong-south-wing-wall', stream, Y.Visibility.prepare(stream, G), G); assert.deepEqual(result.data.slice(0, 28), foreign); const covered = (x, y, z) => {
for (let i = 28; i < result.data.length; i += 28) { const r = result.data.subarray(i, i + 28), dx = r[12] - cx, dz = r[14] - cz; if (Math.abs(x - (dx * c - dz * s)) < Math.hypot(r[0], r[2]) / 2 && Math.abs(z - (dx * s + dz * c)) < Math.hypot(r[8], r[10]) / 2 && Math.abs(y - r[13]) < r[5] / 2) return true; }
return false; }; assert.equal(covered(-6, 5, 34), false); for (const xyz of [[-6, 11, 34], [-2.5, 5, 34], [-6, 5, 28], [-6, 5, 41]]) assert.ok(covered(...xyz));
assert.equal(site.fit('v37-nong-south-wing-wall', result.data, result.spatial, G), null); const slit = row(-15.42, 9.55, 19.935, .25, 1.67, .07), relocated = site.fit('v37-window-glass', slit, Y.Visibility.prepare(slit, G), G);
const dx = relocated.data[12] - cx, dz = relocated.data[14] - cz; assert.ok(Math.abs(dx * c - dz * s - 23.695) < .002 && Math.abs(dx * s + dz * c + 31.40) < .002);
assert.equal(site.fit('v37-window-glass', relocated.data, relocated.spatial, G), null); for (const k of ['v37-nong-main-roof', 'v37-nong-south-wing-roof', 'v37-nong37-north-stair-tread']) assert.equal(site.handles(k), false); });
test('the silver skirt follows only the two court-facing edges below the second-floor rails', () => { const Y = environment(), groups = new Map();
Y.NongyuanSouthPorch.emit({ add(key, geometry, matrix, color, meta) { groups.set(key, { geometry, matrix, meta }); } }); const key = 'nongyuan133-south-gallery-fascia', trim = groups.get(key); assert.equal(trim.meta[1], 133);
const vertices = trim.geometry.v, low = 5.38 - .73, top = 5.38, shared = []; let southFace = false, westFace = false, creases = 0; for (let i = 0; i < vertices.length; i += 8) { const [x, y, z, nx, , nz] = vertices.slice(i, i + 6);
assert(Math.abs(y - low) < .0001 || Math.abs(y - top) < .0001); assert(x <= -11.18 && z <= 28.5501 && z >= 22.35); assert((x >= -21.9401 && z <= 22.3841) || (x >= -11.2141 && x <= -11.18 && z >= 22.35));
if (Math.abs(z - 22.384) < .0001 && nz > .999) southFace = true; if (Math.abs(x + 11.214) < .0001 && nx < -.999) westFace = true; if (Math.abs(z - 22.374) < .0001 || Math.abs(x + 11.204) < .0001) creases++;
if (Math.abs(x + 11.214) < .0001 && Math.abs(z - 22.384) < .0001 && y === top) shared.push([nx, 0, nz]); }
assert(southFace && westFace && creases); assert(shared.some(n => n[0] < -.999) && shared.some(n => n[2] > .999)); const row = Float32Array.from([...trim.matrix, 1, 1, 1, 1, ...trim.meta, 0, 0, 1, 1]);
const unexpected = () => assert.fail('decorative cladding must not supply a new floor or wall'); nongyuanWalk.collect(key, () => trim.geometry, row, Y, unexpected, unexpected, unexpected); }); }
// === nongyuan-treads ===
{ const context = H.createContext(); H.loadScripts(context, ['math', 'geometry', 'm2c1-runtime-site']); const { NongyuanTreads: t, NongyuanFocus: { escalator: s } } = context.YY;
const step = (s.riseEndX - s.riseStartX) / s.steps, period = step / s.horizontalSpeed; const clamp = (x, a, b) => Math.max(a, Math.min(b, x)); const sample = (vertex, sec) => {
const i = vertex[6], role = vertex[7], shift = t.phase(s, sec), centre = s.riseStartX + i * step + shift; const x = clamp(centre + (role === 1 ? .5 : -.5) * step, s.boardingX, s.exitX);
const progress = clamp((centre - (role === 2 ? step : 0) - s.riseStartX) / (s.riseEndX - s.riseStartX), 0, 1); return [x, s.low + progress * (s.high - s.low), vertex[2]]; };
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, `${a} differs from ${b}`);
test('baked surfaces, comb clipping and passenger supports coincide throughout a complete cycle', () => { const floats = t.geometry(s).v, faces = []; for (let p = 0; p < floats.length; p += 12 * 8) {
const vertices = Array.from({ length: 12 }, (_, i) => floats.slice(p + 8 * i, p + 8 * i + 8)); faces.push(vertices); for (const v of vertices) sample(v, 0).forEach((x, j) => close(x, v[j])); }
for (const f of [0, .01, .25, .5, .77, .999999, 1, 100.9]) { const sec = f * period; let end = s.boardingX, previous = s.low; for (const vs of faces) { const [a, b, c, , , , base, , , top] = vs.map(v => sample(v, sec));
close(a[0], end); close(a[1], b[1]); close(a[1], c[1]); close(c[2] - a[2], s.width); close(base[0], a[0]); close(top[0], a[0]); close(base[1], previous); close(vs.map(v => sample(v, sec))[8][1], a[1]);
if (c[0] - a[0] > 1e-7) close(t.supportHeight(s, (a[0] + c[0]) / 2, sec), a[1]); end = c[0]; previous = a[1]; }
close(end, s.exitX); close(previous, s.high); close(t.supportHeight(s, s.boardingX, sec), s.low); close(t.supportHeight(s, s.exitX, sec), s.high); } });
test('standing midway on one pallet follows its fitted slope without a drop at phase wrap', () => { const start = s.riseStartX + 6.13 * step; let previous = t.supportHeight(s, start, 0); for (let n = 1; n <= 140; n++) {
const sec = n * .015, x = start + sec * s.horizontalSpeed, h = t.supportHeight(s, x, sec); close(h - previous, .015 * s.horizontalSpeed * (s.high - s.low) / (s.riseEndX - s.riseStartX)); previous = h; } }); }
// === studentcenter195-side-stairs ===
{ const rawLate = H.readSrc('m2c2-bake-late'); const s0 = rawLate.indexOf('// 1. studentcenter195-side-stairs'), s1 = rawLate.indexOf('// 2. Road junctions'); const snippet = rawLate.slice(s0, s1); const { ctx, Y } = H.loadIndexChain({
until: 'src/scene-v29.js', transform: (rel, code) => rel === 'src/m2c2-bake-late.js' ? code.slice(0, s0) + code.slice(s1) : code }); const e = Object.create(Y.Engine.prototype); e.buckets = new Map(); e.stats = { instances: 0 };
let rows = []; const builder = new Y.Builder({ add(k, g, m, c, p, uv) { Y.Engine.prototype.add.call(e, k, g, m, c, p, uv); const v = e.buckets.get(k).geometry.v; assert.equal(v.length, g.v.length);
for (let i = 0; i < v.length; i++) assert.equal(v[i], Math.fround(g.v[i])); rows.push({ k, v: Array.from(v), m: Array.from(m), c, p: Array.from(p), uv: uv && Array.from(uv) }); } }); const render = id => { rows = [];
const f = Y.CAMPUS.features.find(f => f.properties.pickId === id); Y.Landscape42.withElevation(builder, f, () => Y.Architecture30.render(builder, f, (k, g, c, mat, pick) => builder.e.add(k, g, Y.M.identity(), c, [mat, pick, 0, 0])));
return rows.slice(); }; const before = render(195), neighbor = render(15); vm.runInContext('(function(Y){"use strict";const G=Y.Geo,M=Y.M,F=Y.Footprints,K=Y.M2c2BakeKit,A=Y.Architecture30;\n' + snippet + '\n})(YY);', ctx);
const after = render(195), neighborAfter = render(15), spec = Y.StudentCenter195SideStairs; const fresh = r => r.k.startsWith('studentcenter195-side-stairs-'); const bb = r => { const p = [];
for (let i = 0; i < r.v.length; i += 8) { const w = Y.M.apply(r.m, [...r.v.slice(i, i + 3), 1]), q = Y.StudentCenterSouth46.local([w[0], w[2]]); p.push([q[0], w[1], q[1]]); }
return [0, 1, 2].map(k => [Math.min(...p.map(q => q[k])), Math.max(...p.map(q => q[k]))]); }; const retained = r => { if (r.k === 'studentcenter46-court-railings-box') return false;
if (r.k === 'studentcenter46-court-stone-walls-box') { const p = Y.StudentCenterSouth46.local([r.m[12], r.m[14]]); if (Math.abs(p[0] - 61.07) < .001 || Math.abs(p[0] - 61.16) < .001) return false; }
return !fresh(r); };
test('main bridge, doors, upper architecture and neighboring feature remain byte-identical', () => { assert.deepEqual(after.filter(retained), before.filter(retained)); assert.deepEqual(neighborAfter, neighbor);
assert.deepEqual(render(195), after); });
test('both stairs descend monotonically and connect fitted top landings to the existing court floor', () => { for (const p of spec.plans) {
const side = p.side < 0 ? 'north' : 'south', rr = after.filter(r => r.k === `studentcenter195-side-stairs-${side}-box` && r.p[0] === 24);
const treads = rr.map(bb).filter(q => Math.abs(q[2][1] - q[2][0] - spec.tread) < .0001).sort((a, b) => p.side * ((a[2][0] + a[2][1]) - (b[2][0] + b[2][1]))); assert.equal(treads.length, spec.steps); let y = spec.top;
for (const q of treads) { assert(q[1][1] < y + .00001); assert(Math.abs(y - q[1][1] - (spec.top - spec.floor) / spec.steps) < .00005); y = q[1][1]; }
assert(Math.abs(y - spec.floor) < .00001); const landing = rr.map(bb).find(q => Math.abs(q[2][1] - q[2][0] - spec.landing) < .0001); assert(landing); assert(Math.abs(landing[1][1] - spec.top) < .00001);
assert(Math.abs((p.side < 0 ? landing[2][0] : landing[2][1]) - p.start) < .00005); } });
test('street wall, coping and guards leave both top approaches open', () => {
const boundary = after.filter(r => r.k.startsWith('studentcenter195-side-stairs-boundary-') || r.k.startsWith('studentcenter195-side-stairs-street-guard-')).map(bb); for (const p of spec.plans) { const v = (p.opening[0] + p.opening[1]) / 2;
assert(!boundary.some(q => q[2][0] < v && q[2][1] > v), 'no wall or rail through entrance'); const outerRails = after.filter(r => r.k.startsWith('studentcenter195-side-stairs-' + (p.side < 0 ? 'north' : 'south')) && r.p[0] === 9).map(bb);
assert(!outerRails.some(q => q[0][0] > spec.u && q[2][0] < v && q[2][1] > v && q[1][1] > .5), 'outer landing is not fenced shut'); } });
test('stairs remain inside the excavated court, with finite meshes and tread-supported posts', () => { for (const r of after.filter(fresh)) { assert(r.v.every(Number.isFinite)); assert(r.m.every(Number.isFinite));
if (r.p[0] !== 9 || !/^studentcenter195-side-stairs-(north|south)-/.test(r.k) || !r.k.endsWith('-box')) continue; const q = bb(r), u = (q[0][0] + q[0][1]) / 2, v = (q[2][0] + q[2][1]) / 2;
assert(u > 41.43 && u < 61.18); assert(v > 7.894 && v < 49.532); const bases = after.filter(t => fresh(t) && t.p[0] === 24).map(bb).filter(t => u >= t[0][0] - .001 && u <= t[0][1] + .001 && v >= t[2][0] - .001 && v <= t[2][1] + .001);
assert(bases.some(t => Math.abs(t[1][1] - q[1][0]) < .001), 'post meets stair/landing'); } }); const sceneDirectory = path.join(H.APP, 'assets/runtime-v46/scene'), walkwaysFile = path.join(sceneDirectory, 'relief-walkways.json');
test('New Sun street descents work in both directions and keep the under-bridge court separate from the main entrance', { skip: !fs.existsSync(walkwaysFile) }, () => {
H.loadScripts(ctx, ['m2c1-runtime-core', 'walk-route-search', 'walk-network']); H.loadAppSlice(ctx); const terrain = Y.CampusTerrain, model = Y.StudentCenterSouth46; terrain.configure(H.readJSON('data/campus-relief.json'));
terrain.registerDecks(JSON.parse(fs.readFileSync(walkwaysFile, 'utf8'))); const campus = JSON.parse(fs.readFileSync(path.join(sceneDirectory, 'relief-effective.json'), 'utf8')).campus;
const graph = Y.WalkNetwork.walkingGraph(campus.network); const edge = (source, g = graph) => g.edges.find(e => e.source === 'way/' + source); const street = edge(1157605808), descent = edge(1157605809), court = edge(1119535554);
const main = edge(1100981979), under = edge(1157605810), beyond = edge(1119535553); assert.deepEqual(main.points, edge(1100981979, campus.network).points);
assert.equal(descent.a, street.b); assert.equal(descent.b, court.a); assert.equal(under.b, beyond.a); const w = Y.WalkNetwork.createWalker(Y.CAMPUS, campus), reset = p => { w.position = p; w.supportPoint = null; };
const walk = (line, visit = () => {}) => { for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i], dx = b[0] - a[0], dz = b[1] - a[1], n = Math.ceil(Math.hypot(dx, dz) / .16);
for (let k = 1; k <= n; k++) { const p = [a[0] + dx * k / n, a[1] + dz * k / n]; if (!w.tryStep(p)) return false; visit(p, w.supportFloor()); } }
return true; }; const north = Y.NewSunNorthCourt, upper = north.upper, centre = Y.NewSunBridge.centre;
const datum = terrain.objectHeight(195, ...main.points[0]), line = [...street.points, ...descent.points.slice(1), ...court.points.slice(1)]; for (const dir of [1, -1]) {
const route = dir === 1 ? line : line.slice().reverse(), treads = new Set(); reset(route[0]); const complete = walk(route, (p, height) => {
const [u, v] = model.local(p); if (u <= upper.end || u >= upper.start || v <= 2 * centre - upper.v1 || v >= 2 * centre - upper.v0) return;
const i = Math.floor((upper.start - u) / upper.tread), expected = north.top - i * (north.top - north.landing) / upper.steps; assert.ok(Math.abs(height - datum - expected) < .005, `south tread ${i} at ${u}, ${v}`); treads.add(i); });
assert.ok(complete); assert.equal(treads.size, upper.steps); assert.ok(Math.abs(w.supportFloor() - w.surface(...route.at(-1))) < .001); }
for (const route of [main.points, main.points.slice().reverse()]) { reset(route[0]); assert.ok(walk(route)); assert.ok(Math.abs(w.supportFloor() - w.surface(...route.at(-1))) < .001); }
const route = edge(1119535555), raw = edge(1119535555, campus.network); assert.equal(raw.points.length, 2); assert.deepEqual(route.points[0], raw.points[0]);
assert.ok(graph.polylineEdges.has(route.id)); assert.deepEqual(graph.nodes[route.b].p, route.points.at(-1)); const plan = Y.CAMPUS.features.find(f => f.properties.id === north.stairWay).properties.modelPlan.coordinates;
assert.deepEqual(Array.from(plan, p => Array.from(p)), Array.from(route.points, p => Array.from(p))); for (const forward of [true, false]) {
const l = forward ? route.points : route.points.slice().reverse(), upSet = new Set(), loSet = new Set(); reset(l[0]); let previous = w.supportFloor(); assert.ok(walk(l, (p, feet) => {
assert.ok(Math.abs(feet - previous) < .18); previous = feet; const [u, v] = model.local(p), h = feet - datum;
if (u < north.upper.start && u > north.upper.end) { const index = Math.floor((north.upper.start - u) / north.upper.tread); assert.ok(Math.abs(h - (north.top - (north.top - north.landing) * index / north.upper.steps)) < .005); upSet.add(index); }
if (u > north.inner.u0 && u < north.inner.u1 && v > north.inner.start && v < north.inner.end) { const index = Math.floor((v - north.inner.start) / north.inner.tread); assert.ok(Math.abs(h - (north.landing - (north.landing - north.lower) * index / north.inner.steps)) < .005); loSet.add(index); }
})); assert.equal(upSet.size, north.upper.steps); assert.equal(loSet.size, north.inner.steps); if (forward) assert.ok(Math.abs(w.supportFloor() - datum - north.lower) < .001); }
Object.assign(ctx, { Y, by: new Map(Y.CAMPUS.features.map(f => [f.properties.pickId, f])), stoneCrossings: new Map(), innerWidth: 390, innerHeight: 844 }); H.loadAppSlice(ctx, 'function makeWalker(){', 'function enterFirstPerson(');
for (const south of [false, true]) { const view = ctx.landmarkApproach(195, false, south); assert.ok(w.enterNearby(view.p, view.yaw)); assert.ok(Math.hypot(w.position[0] - view.p[0], w.position[1] - view.p[1]) < .001);
const [u, v] = model.local(w.position), widthV = south ? 2 * centre - v : v; assert.ok(u >= upper.start && u <= upper.outer && widthV > upper.v0 && widthV < upper.v1 && view.pitch < 0);
const steps = new Set(), distance = u - upper.end + .45, count = Math.ceil(distance / .14), dt = distance / (2.1 * count); for (let i = 0; i < count; i++) {
assert.ok(w.move(1, 0, dt)); const [x, z] = model.local(w.position); assert.ok(Math.abs(z - v) < .02); if (x <= upper.end || x >= upper.start) continue;
const index = Math.floor((upper.start - x) / upper.tread), h = north.top - index * (north.top - north.landing) / upper.steps; assert.ok(Math.abs(w.supportFloor() - datum - h) < .005); steps.add(index); }
assert.equal(steps.size, upper.steps); assert.ok(Math.abs(w.supportFloor() - datum - north.landing) < .005); }
reset(under.points[0]); assert.ok(walk(under.points)); const end = under.points.at(-1), courtHeight = w.supportFloor(); assert.ok(Math.abs(courtHeight - terrain.objectHeight(195, ...end) - spec.floor) < .001);
assert.ok(w.surface(...end) - courtHeight > 3.9); assert.equal(walk(beyond.points), false); reset(end); assert.ok(walk(beyond.points)); }); }
