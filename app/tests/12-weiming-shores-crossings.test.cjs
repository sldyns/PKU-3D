'use strict';
const { test, assert, fs, path, vm, crypto, zlib, ...H } = require('./helpers/vm-harness.cjs'); const packet = 'assets/runtime-v46/scene/relief-walkways.json'; const packetPath = path.join(H.APP, packet);
const present = fs.existsSync(packetPath); function triTop(v, x, z, eps = -1e-6) { let top = null; for (let i = 0; i < v.length; i += 24) { const dx = x - v[i], dz = z - v[i + 2]; const ux = v[i + 8] - v[i], uz = v[i + 10] - v[i + 2];
const vx = v[i + 16] - v[i], vz = v[i + 18] - v[i + 2]; const den = ux * vz - uz * vx; if (Math.abs(den) < 1e-10) continue; const u = (dx * vz - dz * vx) / den, w = (ux * dz - uz * dx) / den; if (u >= eps && w >= eps && u + w <= 1 - eps) {
top = Math.max(top ?? -Infinity, v[i + 1] + u * (v[i + 9] - v[i + 1]) + w * (v[i + 17] - v[i + 1])); } }
return top; }
// --- ciji-gate ---
{ const env = H.createContext(); H.loadScripts(env, ['data', 'math', 'geometry', 'footprints', 'visibility', 'm2c1-runtime-site', 'm2c1-runtime-core']); const Y = env.YY, G = Y.CijiGate, M = Y.M;
Y.CampusTerrain.configure(H.readJSON('data/campus-relief.json')); Y.CijiPlaque = H.readJSON('data/ciji-plaque.json'); const parts = new Map();
G.emit({ add(key, g, m, color, meta) { assert.equal(meta[1], 1108); if (!parts.has(key)) parts.set(key, []); parts.get(key).push({ g, m, color }); } });
test('gate plan, opposite walking entries and the front camera agree on the lake-facing side', () => { const f = Y.CAMPUS.features.find(f => f.properties.pickId === 1108); const outline = f.geometry.coordinates[0].map(p => G.local(...p));
H.approx(Math.hypot(outline[1][0] - outline[0][0], outline[1][1] - outline[0][1]), 4.3, 1e-5); H.approx(Math.hypot(outline[2][0] - outline[1][0], outline[2][1] - outline[1][1]), 3, 1e-5); for (const north of [false, true]) {
const a = G.approach(north), [u, v] = G.local(...a.p), dx = G.centre[0] - a.p[0], dz = G.centre[1] - a.p[1]; assert.equal(Math.sign(v), north ? 1 : -1); if (north) assert.ok(Math.abs(u) < .2);
H.approx(Math.sin(a.yaw), dx / Math.hypot(dx, dz), 1e-5); H.approx(-Math.cos(a.yaw), dz / Math.hypot(dx, dz), 1e-5); }
const yaw = f.properties.frontObservation46.yaw, p = G.plan(0, 1); H.approx(Math.sin(yaw), p[0] - G.centre[0], 1e-5); H.approx(Math.cos(yaw), p[1] - G.centre[1], 1e-5); const aspect = 390 / 844; for (const north of [false, true]) {
const a = G.approach(north, aspect), dist = Math.abs(G.local(...a.p)[1]); assert.ok((dist - 2.74) * Math.tan(1.05 / 2) * aspect > 3.39); }
const p438 = Y.CAMPUS.features.find(f => f.properties.pickId === 438); for (const asp of [.35, .46, .75, 1.45]) { const pt = G.approach(false, asp).p, road = p438.geometry.coordinates; assert.ok(road.slice(1).some((b, i) => {
const a = road[i], dx = b[0] - a[0], dz = b[1] - a[1], t = ((pt[0] - a[0]) * dx + (pt[1] - a[1]) * dz) / (dx * dx + dz * dz);
return t >= 0 && t <= 1 && Math.hypot(pt[0] - a[0] - t * dx, pt[1] - a[1] - t * dz) < p438.properties.width / 2 - .3; })); } });
test('the original tiled slope reaches the ridge seat continuously', () => { const raw = new Float32Array(28); raw.set(M.transform([23, 5.68, -86.5], [6.9, 1.43, 4.65], Math.PI - .16)); raw[21] = 1108;
assert.ok(G.fitRow('v9-roof-hipgable', raw, 0)); const peak = raw[13] + raw[5], g = parts.get('ciji-ridge-mouldings')[0].g.v, section = [];
for (let i = 0; i < g.length; i += 8) if (Math.abs(g[i + 2]) > .079 && Math.abs(Math.abs(g[i]) - 6.9 * (4.3 / 5.8) * .34) < .001) section.push(g[i + 1]);
assert.ok(section.length > 8); assert.ok(Math.min(...section) < peak && Math.max(...section) > peak); const r = Y.CijiPlaque, ink = parts.get('ciji-plaque-ink')[0];
assert.equal(ink.g.v.length, r.triangles.length * 8); assert.equal(r.license, 'CC BY-SA 4.0'); for (let i = 0; i < ink.g.v.length; i += 8) { assert.ok(ink.g.v[i + 2] > 1.6); assert.ok(ink.g.v[i + 5] > .99); }
assert.equal(parts.get('ciji-frieze').length, 2); });
test('fieldstone sheets and the walking apron meet the terrace and both rail spans use the same frame', () => { const ends = [[16.2, -87.75], [31.6, -90.25]].map(p => G.local(...p));
const edge = u => ends[0][1] + (ends[1][1] - ends[0][1]) * (u - ends[0][0]) / (ends[1][0] - ends[0][0]); for (const [key, rows] of parts) if (key.startsWith('site-walk-ciji-')) {
const v = G.fitApron(key, rows[0].g, Y.CampusTerrain.height, .01).v; let touched = 0; for (let j = 0; j < v.length; j += 8) { const [u, d] = G.local(v[j], v[j + 2]); assert.ok(v[j + 4] > .94);
if (Math.abs(d - edge(u)) < .0002) { H.approx(v[j + 1], .261 + (key.endsWith('bed') ? 0 : .006), 1e-5); touched++; } }
if (key.endsWith('bed')) assert.ok(touched > 6); }
const rails = parts.get('ciji-rail-tube').map(q => [0, 1].map(t => { const p = M.apply(q.m, [0, t, 0, 1]); return G.local(p[0], p[2]); })); assert.equal(rails.length, 8);
for (const [a, b] of rails) for (const p of [a, b]) { H.approx(Math.abs(p[0]), 3.05, 1e-5); H.approx(Math.abs(p[1]), 2.74, 1e-5); }
assert.equal(parts.get('ciji-steps').length, 4); });
test('the southern stonework meets the offset road and the lawn at their respective heights', () => { const key = 'site-walk-ciji-bed', floor = Y.CampusTerrain.height; const v = G.fitApron(key, parts.get(key)[0].g, floor, .01).v;
for (const [u, cover] of [[0, .035], [2.08, .12], [3.85, .035]]) { const [x, z] = G.plan(u, -6.149); let y; for (let i = 0; i < v.length; i += 24) {
const ax = v[i], az = v[i + 2], bx = v[i + 8] - ax, bz = v[i + 10] - az, cx = v[i + 16] - ax, cz = v[i + 18] - az; const det = bx * cz - bz * cx, s = ((x - ax) * cz - (z - az) * cx) / det, t = (bx * (z - az) - bz * (x - ax)) / det;
if (s >= 0 && t >= 0 && s + t <= 1) { y = v[i + 1] + s * (v[i + 9] - v[i + 1]) + t * (v[i + 17] - v[i + 1]); break; } }
H.approx(y, floor(x, z) + cover, .012); } });
test('visitors reach the outside of the Ciji enclosure and the Snow tablet forecourt in both directions', () => { const ctx5 = H.createContext();
H.loadScripts(ctx5, ['data', 'math', 'geometry', 'footprints', 'visibility', 'm2c1-runtime-site', 'm2c1-bake-adapters', 'walk-route-search', 'walk-network']); const Y5 = ctx5.YY, G5 = Y5.CijiGate;
const ways = new Set(['way/240825571', 'way/1098805616', 'way/1098805617']); const roads = Y5.CAMPUS.features.filter(f => ways.has(f.properties.id));
const network = Y5.Network.build(roads.map(f => ({ points: f.geometry.coordinates, source: f.properties.id, kind: f.properties.tags.highway, w: f.properties.width }))); H.loadScripts(ctx5, ['m2c2-bake-late']);
const before = JSON.stringify(network), graph = Y5.WalkNetwork.walkingGraph(network); const fitted = graph.edges.filter(e => G5.visitorEdge(e)), distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); assert.equal(fitted.length, 4);
const gate = G5.visitorStop(1108), tomb = G5.visitorStop(1105), lake = Y5.CAMPUS.features.find(f => f.properties.pickId === 252); for (const edge of fitted) { assert.ok(distance(graph.nodes[edge.a].p, edge.points[0]) < 1e-5);
assert.ok(distance(graph.nodes[edge.b].p, edge.points.at(-1)) < 1e-5); for (const points of [edge.points, edge.points.slice().reverse()]) { const route = Y5.WalkNetwork.plan({ network }, points[0], points.at(-1));
assert.ok(route && !route.mapOnly); assert.equal(route.points.length, points.length); assert.ok(route.points.every((p, i) => distance(p, points[i]) < 1e-5)); for (let station = 0; station < route.length; station += .10) {
const p = Y5.Network.sample(route.points, station).point, [u, v] = G5.local(...p); assert.ok(Math.hypot(Math.max(0, Math.abs(u) - 3.05), Math.max(0, Math.abs(v) - 2.74)) > .90); assert.ok(!Y5.Footprints.inside(p, lake.geometry)); } } }
for (const [start, end] of [[gate, tomb], [tomb, gate]]) { const r = Y5.WalkNetwork.plan({ network }, start, end); assert.ok(distance(r.points[0], start) < 1e-5 && distance(r.points.at(-1), end) < 1e-5);
assert.ok(r.length > 20 && r.length < 22); }
const stone = Y5.CAMPUS.features.find(f => f.properties.pickId === 1105); assert.ok(distance(tomb, stone.properties.centre) > 2.30); assert.equal(JSON.stringify(network), before); });
test('the shore guide uses its own Erfen approach where the bank projects beneath it', () => { const compile = require('../tools/walk-guides-north.cjs').cijiGateGuides;
const road = Y.CAMPUS.features.find(f => f.properties.id === 'way/240825571'); const [a, b] = road.geometry.coordinates.slice(8, 10); const approach = { id: 318, source: road.properties.id, points: [a, b] };
const other = { id: 317, source: road.properties.id, points: road.geometry.coordinates.slice(7, 9) }; const riverside = { id: 999, source: 'shore-level-path', points: [a, b] }; const graph = { edges: [approach, other, riverside] };
const points = [-35.333504, .172585, -64.667206, -35.743664, .269387, -64.492859, -34.306812, .119750, -62.971489, -35.365891, .157895, -64.375870, -35.725235, .204454, -64.660561, -35.685287, .219709, -64.336502];
const pkt = { points, crossings: [0, 1, 2, 3, 4, 5], paving: [] }; const baseline = compile(Y, graph, pkt); const updated = compile(Y, graph, { ...pkt, erfenEastApron: [0, 1, 2] }); assert.deepEqual(updated[317], baseline[317]);
assert.equal(updated[999], undefined); function heightAt(guide, x, z) { let top = -Infinity; for (let i = 0; i < guide.length; i += 9) { const ax = guide[i], az = guide[i + 2], bx = guide[i + 3] - ax, bz = guide[i + 5] - az;
const cx = guide[i + 6] - ax, cz = guide[i + 8] - az, det = bx * cz - bz * cx; if (Math.abs(det) < 1e-9) continue; const u = ((x - ax) * cz - (z - az) * cx) / det, v = (bx * (z - az) - bz * (x - ax)) / det;
if (u >= 0 && v >= 0 && u + v <= 1) top = Math.max(top, guide[i + 1] + u * (guide[i + 4] - guide[i + 1]) + v * (guide[i + 7] - guide[i + 1])); }
return top; }
const q = [-35.617977, -64.367558]; H.approx(heightAt(baseline[318], ...q), .205092, .00001); H.approx(heightAt(updated[318], ...q), .255607, .00001);
const backwards = compile(Y, { edges: [{ ...approach, points: [b, a] }] }, { ...pkt, erfenEastApron: [0, 1, 2] }); H.approx(heightAt(backwards[318], ...q), .255607, .00001); });
test('west of the gate the terrace joins the south-shore path on continuous flagstones', () => { const floor = Y.CampusTerrain, anchor = floor.objectHeight(1108, ...G.centre), stones = []; for (const [key, rows] of parts) {
if (!key.startsWith('site-walk-ciji-')) continue; const v = G.fitApron(key, rows[0].g, floor.height, anchor).v; for (let i = 0; i < v.length; i += 24) { if (![0, 8, 16].some(j => G.local(v[i + j], v[i + j + 2])[0] > 4.701)) continue;
for (const j of [0, 8, 16]) stones.push(v[i + j], v[i + j + 1], v[i + j + 2]); } }
assert.ok(stones.length > 500); stones.crossingEnd = 0; floor.registerDecks(stones); const [west, east] = [[16.2, -87.75], [31.6, -90.25]].map(p => G.local(...p));
const way = Y.CAMPUS.features.find(f => f.properties.id === 'way/240825571'); const [a, b] = way.geometry.coordinates.slice(8, 10).map(p => G.local(...p)); const zAt = (p0, p1, x) => p0[1] + (p1[1] - p0[1]) * (x - p0[0]) / (p1[0] - p0[0]);
for (const u of [5.6, 6.25, 7.25]) { const rear = zAt(east, west, u), toe = zAt(a, b, u), levels = []; for (let j = 0; j <= 40; j++) { const v = rear - .002 - (rear - toe - .004) * j / 40, q = G.plan(u, v), h = floor.walkFloor(...q);
assert.notEqual(h, null, 'missing paving at ' + q); levels.push(h); }
H.approx(levels[0], anchor + .251, .009); H.approx(levels.at(-1), floor.height(...G.plan(u, toe)) + .12, .012); for (let j = 1; j < levels.length; j++) assert.ok(Math.abs(levels[j] - levels[j - 1]) < .025); }
for (const p of [[8.2, 2.1], [6.4, -.6], [5, 3.6]]) assert.equal(floor.walkFloor(...G.plan(...p)), null); }); }
// --- ciji-willow-bank ---
{ const ctx = H.createContext(); H.loadScripts(ctx, ['data', 'math', 'geometry', 'models', 'footprints', 'm2c2-bake-water', 'm2c1-runtime-site', 'site-fabric', 'm2c1-runtime-core']);
const Y = ctx.YY, T = Y.CampusTerrain, B = Y.CijiWillowBank, F = Y.Footprints, gate = Y.CijiGate;
const src = H.readJSON('data/site-survey.json'), roots = src.willowRoots.filter(r => B.profiles.has(r[0])), lake = Y.CAMPUS.features.find(f => f.properties.pickId === 252);
Y.Landscape42 = { ...Y.Landscape42, elevation: () => 0, walkElevation: () => 0 }; Y.SiteFabric.configure({ roofFactors: [], pavements: [], stepRuns: [], curbs: [], willows: roots.map(r => r[0]), willowRoots: roots, court: src.court }, {});
T.configure(H.readJSON('data/campus-relief.json')); const items = [], entries = roots.map(([id, x, z, height]) => ({ id, point: [x, z], height }));
H.isolateSiteEmit(Y, ['CijiWillowBank'], () => Y.SiteFabric.emit({ add: (key, g, m, col, meta) => items.push({ key, g, m, col, meta }) }, entries, [])); Y.CAMPUS.features = [lake];
const water = T.objectHeight(252, ...lake.properties.centre) + .5, deck = T.objectHeight(1108, ...gate.centre) + src.court.surface; const grade = (v, x, z) => triTop(v, x, z, -1e-5) ?? -Infinity;
const paved = items.filter(a => /^site-walk-willow-(paving|flags)$/.test(a.key)).map(a => T.warp(a.key, a.g).v); const courtRing = src.court.edge.concat(src.court.rear, [src.court.edge[0]]);
const floor = (x, z) => Math.max(F.insideRing([x, z], courtRing) ? deck : -Infinity, ...paved.map(v => grade(v, x, z)));
test('both gate-side tree bases meet the raised pavement with independently fitted opposite leans', () => { const register = Y.SiteFabric.treesWithForms(entries); for (const [i, [id, x, z]] of roots.entries()) {
const profile = B.profiles.get(id), b = items.find(a => a.meta[1] === id && a.key.endsWith('-wood')); assert.equal(b.m[5], Math.fround(profile.height)); assert.deepEqual(Array.from(register[i].point), [x, z]);
assert.equal(register[i].height, profile.height); assert.equal(Math.abs(b.m[2]), 0); assert.ok(Math.abs(b.m[13] + T.objectHeight(id, x, z) - floor(x, z)) < .012);
const rows = new Float32Array(28); rows[21] = id; Y.CanopyBranches.appearance(b.key, rows); assert.equal(rows[22], 6); }
assert.ok(B.profiles.get(800200).lean[0] < 0 && B.profiles.get(800422).lean[0] > 0); });
test('over-water willow shoots approach the water while landward branches leave the walking aisle open at every mesh detail', () => { for (const [id] of roots) {
const b = items.find(a => a.meta[1] === id && a.key.endsWith('-light')), m = b.m; for (const mesh of [b.g, ...b.g.qualityLods]) { const wet = [], dry = []; for (let i = 0; i < mesh.v.length; i += 8) {
const v = mesh.v; if (v[i + 7] !== -7) continue; const x = m[12] + m[0] * v[i], z = m[14] + m[10] * v[i + 2], y = deck + m[5] * v[i + 1]; if (F.inside([x, z], lake.geometry)) wet.push(y - water);
else if (gate.local(x, z)[1] < 6.6) dry.push(y - deck); }
assert.ok(wet.length >= 4); assert.ok(Math.min(...wet) > .03 && Math.min(...wet) < .65); assert.ok(Math.max(...wet) - Math.min(...wet) > 1); assert.ok(dry.length >= 2 && Math.min(...dry) > 1.85); } } });
test('the lower-detail crowns retain the same photographed bough groups and physical endpoints', () => { for (const [id] of roots) { const pieces = items.filter(part => part.meta[1] === id && part.key.startsWith('site-willow-'));
const leaf = pieces.find(part => part.key.endsWith('-light')).g; const ends = [leaf, ...leaf.qualityLods].map(({ v }) => {
const points = new Set(); for (let i = 0; i < v.length; i += 8) if (v[i + 7] === -7) points.add([v[i], v[i + 1], v[i + 2]].map(n => Math.round(n * 100000)).join(',')); return points; });
assert.ok(ends[2].size >= 32 && ends[2].size < ends[1].size && ends[1].size < ends[0].size); for (const level of [1, 2]) for (const p of ends[level]) assert.ok(ends[0].has(p)); const budgets = [5708, 2496, 1730];
for (let level = 0; level < 3; level++) { const faces = pieces.reduce((n, part) => n + (level ? part.g.qualityLods[level - 1] : part.g).v.length / 24, 0); assert.ok(faces <= budgets[level]); } } });
test('the water-facing crown keeps a visible lower fringe at all three detail levels', () => { for (const [id] of roots) { const profile = B.profiles.get(id), leaf = items.find(part => part.meta[1] === id && part.key.endsWith('-light')).g;
for (const mesh of [leaf, ...leaf.qualityLods]) { const v = mesh.v, h = profile.height; let projectedArea = 0; for (let i = 0; i < v.length; i += 24) { if (v[i + 7] > -6.5) continue;
const p = [0, 8, 16].map(k => [v[i + k] * h, v[i + k + 1] * h, v[i + k + 2] * h]); if (p.reduce((sum, [x, , z]) => sum - .165 * x - .986 * z, 0) <= 0) continue; const cross = Y.M.cross(Y.M.sub(p[1], p[0]), Y.M.sub(p[2], p[0]));
const ar = Math.abs(-.165 * cross[0] - .986 * cross[2]) / 2; for (const a of [.1, .3, .5, .7, .9]) for (const b of [.13, .36, .62, .87]) { const c = 1 - a - b; if (c < 0 || a * p[0][1] + b * p[1][1] + c * p[2][1] >= 2) continue;
const t = 8 + a * v[i + 7] + b * v[i + 15] + c * v[i + 23]; projectedArea += ar * Y.M.clamp((1 - t) / .28, 0, 1) / 10; } }
assert.ok(projectedArea > (id === 800200 ? 12 : 8)); } } });
test('the benches share their detailed meshes and all four iron shoes stand on the registered paving', () => { const frames = items.filter(q => q.key === 'ciji-bench-iron'), slats = items.filter(q => q.key === 'ciji-bench-slats');
assert.equal(frames.length, 4); assert.equal(slats.length, 18); assert.ok(frames.every(r => r.g === frames[0].g)); assert.ok(slats.every(r => r.g === slats[0].g)); for (const { m, g } of frames) { assert.ok(g.v.length / 8 > 300);
for (const z of [-.279, .25]) { const p = Y.M.apply(m, [0, 0, z, 1]), base = p[1] + T.objectHeight(1108, p[0], p[2]); assert.ok(Math.abs(floor(p[0], p[2]) - base) < .012); } }
const p = B.approach().p; assert.ok(!F.inside(p, lake.geometry) && Number.isFinite(floor(...p))); });
test('the two paved shoulders join both corners of the existing terrace and meet the original shore grade at the ends', () => {
for (const p of [src.court.edge[0], src.court.edge.at(-1), ...src.court.rear]) assert.ok(Math.abs(grade(paved[0], ...p) - deck) < .002); const gradeData = paved[0]; let ties = 0;
for (let i = 0; i < gradeData.length; i += 8) if (Math.abs(gradeData[i + 1] - T.ground(gradeData[i], gradeData[i + 2]) - .035) < .001) ties++; assert.ok(ties > 30); assert.ok(gradeData.length / 8 < 1600); });
test('the soil and old concrete ribbon end behind the retaining face while mapped open water spans the cleared toe', () => { const cut = B.waterCut(), g = new Y.Geo.Geometry(), at = (x, z) => [x, 0, z];
g.quad(at(-20, -135), at(-20, -75), at(58, -75), at(58, -135)); const remaining = T.cutFootprint(new Float32Array(g.v), cut); for (const strip of cut.cutPolygons) assert.ok(F.area(strip.concat([strip[0]])) > 0);
for (let i = 1; i < src.court.edge.length; i++) { const a = src.court.edge[i - 1], b = src.court.edge[i], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
const p = [(a[0] + b[0]) / 2 + .4 * dz / l, (a[1] + b[1]) / 2 - .4 * dx / l]; assert.ok(F.inside(p, lake.geometry)); assert.equal(grade(remaining, ...p), -Infinity); }
assert.equal(grade(remaining, ...gate.centre), 0); });
test('the gate terrace follows the east shore around the bend without crossing open water', () => { const east = gate.local(...src.court.edge.at(-1))[0]; const shore = F.polygons(lake.geometry)[0][0].map(p => gate.local(...p));
const coping = items.find(p => p.key === 'site-walk-willow-coping').g.v; const points = []; for (let i = 0; i < coping.length; i += 8) points.push(gate.local(coping[i], coping[i + 2])); for (const offset of [8, 9, 10, 11, 12]) {
const u = east - offset; const crossings = shore.slice(1).flatMap((b, i) => { const a = shore[i]; return (a[0] <= u) === (b[0] <= u) ? [] : [a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0])]; }); assert.equal(crossings.length, 2);
const near = Math.min(...crossings); assert.ok(points.some(([x, z]) => Math.abs(x - u) < .25 && Math.abs(z - near) < 4)); }
for (const key of ['paving', 'flags', 'rock', 'coping']) { const v = items.find(p => p.key === 'site-walk-willow-' + key).g.v; for (let i = 0; i < v.length; i += 8) assert.ok(gate.local(v[i], v[i + 2])[1] < 30); } });
test('the portrait entry keeps the nearest seat and the west trunk in the horizontal field of view', () => { for (const aspect of [.42, 390 / 844, .72]) { const a = B.approach(aspect), halfFov = Math.atan(aspect * Math.tan(1.05 / 2));
assert.ok(Number.isFinite(floor(...a.p)) && !F.inside(a.p, lake.geometry)); for (const [u, v] of [[15.25, 8.65], [17.25, 8.65], gate.local(11, -95)]) { const q = gate.plan(u, v), yaw = Math.atan2(q[0] - a.p[0], a.p[1] - q[1]);
assert.ok(Math.abs(Math.atan2(Math.sin(yaw - a.yaw), Math.cos(yaw - a.yaw))) < halfFov * .96); } } }); }
// --- jingchun-lotus ---
{ const ctx = H.createContext(); H.loadScripts(ctx, ['data', 'math', 'geometry', 'footprints', 'm2c2-bake-water', 'm2c2-bake-late', 'm2c1-runtime-site']); const Y = ctx.YY;
test('Jingchun lotus blades lie within the photographed pond and carry its seasonal leaf material', () => { const pond = Y.Water358, forms = new Map(), points = []; Y.JingchunLotus.emit({ add(key, g, m, color, attrs) {
assert.deepEqual([...attrs], [45, 358, 0, 0]); if (forms.has(key)) assert.strictEqual(forms.get(key), g); else forms.set(key, g); const x = m[12], z = m[14]; points.push([x, z]); assert.equal(m[13], Math.fround(pond.H.water));
let low = Infinity, high = -Infinity; for (let i = 0; i < g.v.length; i += 8) { const p = Y.M.apply(m, [...g.v.slice(i, i + 3), 1]); assert.ok(Y.Footprints.insideRing([p[0], p[2]], pond.ring));
assert.ok(g.v[i + 7] < -.5 && g.v[i + 7] > -5); low = Math.min(low, p[1]); high = Math.max(high, p[1]); }
assert.ok(low < pond.H.water && high > pond.H.water + .04 && high < pond.H.water + .98); } }); assert.equal(forms.size, 4); assert.ok(points.length > 80 && points.length < 400); });
test('the photographed side of the Jingchun pond has dry capstones, submerged toes and land-rooted shrubs', () => { const terrain = { height: (x, z) => (x - 86) * .005 + (z + 381) * .002 };
const pond = Y.Water358, rockKeys = new Set(), shrubs = new Set(), twigs = new Set(); Y.JingchunPondBank.emit({ add(key, g, m, col, [material, owner]) { assert.equal(owner, 358); if (key.includes('-stone-')) {
rockKeys.add(key); assert.equal(material, 21); let toe = false, cap = false; for (let i = 0; i < g.v.length; i += 8) { const [x, y, z, , ny] = g.v.slice(i, i + 5); assert.ok(x > 80 && z > -395 && z < -358); if (y < pond.H.water) toe = true;
if (ny > .65 && y > terrain.height(x, z)) cap = true; }
assert.ok(toe && cap); } else { const [x, y, z] = m.slice(12, 15), stem = key.endsWith('-stems'); assert.equal(material, stem ? 18 : 45); assert.ok(!Y.Footprints.insideRing([x, z], pond.ring));
assert.ok(Math.abs(y - terrain.height(x, z) - .015) < .00001); (stem ? twigs : shrubs).add(x + ',' + z); } } }, terrain); assert.equal(rockKeys.size, 3); assert.ok(shrubs.size >= 25); assert.deepEqual(shrubs, twigs); }); }
// --- jingchun-road-shoulder ---
{ const ctx = H.createContext(); H.loadScripts(ctx, ['data', 'math', 'geometry', 'm2c1-runtime-site', 'm2c1-runtime-core']); const Y = ctx.YY, T = Y.CampusTerrain; T.configure(H.readJSON('data/campus-relief.json'));
const road = Y.CAMPUS.features.find(f => f.properties.pickId === 28), pts = road.geometry.coordinates; const ribbon = Y.Geo.ribbon(pts, road.properties.width, .12).v;
const i = ribbon.length - 48, x = ribbon[i], z = ribbon[i + 2], dx = ribbon[i + 8] - x, dz = ribbon[i + 10] - z, len = Math.hypot(dx, dz); const pt = (s, n) => [x + (dx * s - dz * n) / len, z + (dz * s + dx * n) / len];
test('the north verge joins the original Jingchun South Road edge and its soil through TIN breaks', () => { let mesh; Y.JingchunRoadShoulder.emit({ add(key, g, m, colour, props) {
assert.equal(key, 'site-walk-jingchun-shoulder'); assert.equal(colour, '#c6d3b4'); assert.equal(props[0], 0); mesh = T.warp(key, g); } }); for (const s of [14.1, 19, 25, 32, 38.9]) for (const n of [.0001, .2, .425, .7, .8499]) {
const q = pt(s, n), h = triTop(mesh.v, ...q, -.0001), expected = T.height(...q) + .12 - .10 * n / .85; assert(h !== null && Math.abs(h - expected) < .0001); }
for (const [s, n] of [[10, .2], [43, .2], [26, .9], [26, -.1], [26, -4.2]]) assert.equal(triTop(mesh.v, ...pt(s, n), -.0001), null); });
test('prepared shoulder carries the walker from road to verge without opening a crossing', { skip: !present }, () => { T.registerDecks(H.readJSON(packet)); for (const n of [.02, .22, .45, .67, .83]) {
const q = pt(26, n), h = T.walkFloor(...q); assert(h !== null && Math.abs(h - T.height(...q) - (.12 - .1 * n / .85)) < .0001); assert.equal(T.walkFloor(...q, true), null); } }); }
// --- kangqiao-channel ---
{ const { env, Y, T } = H.loadWalkEnv(); const K = Y.KangqiaoChannel; const f = id => Y.CAMPUS.features.find(f => f.properties.pickId === id);
const [a, b] = f(741).geometry.coordinates, d = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / d, uz = (b[1] - a[1]) / d; const P = (s, t = 0) => [a[0] + s * ux - t * uz, a[1] + s * uz + t * ux], mid = P(d / 2);
const meshes = new Map(); K.emit({ add: (k, g, m, c, p) => meshes.set(k, { v: g.v, p }) });
test('the open channel retains the two horizontal pool levels and a supported shallow reach', () => { const north = meshes.get(K.northKey), south = meshes.get(K.southKey);
assert.deepEqual(Array.from(north.p).slice(0, 2), [4, 280]); assert.deepEqual(Array.from(south.p).slice(0, 2), [4, 278]); for (const [mesh, level] of [[north, -.55], [south, -.45]]) {
for (let i = 0; i < mesh.v.length; i += 8) { assert.equal(mesh.v[i + 1], level); assert(mesh.v[i + 4] > .9999); } }
assert(Math.abs(triTop(north.v, ...mid) + .55) < 1e-6); assert(Math.abs(K.sectionAt(...mid) + .79) < .0001); assert.equal(triTop(north.v, -439.92, -40.4), null); assert.equal(triTop(south.v, -439.92, -40.4), null);
assert(Math.abs(K.sectionAt(-439.92, -40.4) + .42) < .0001); const wetEdge = (mesh, x, z) => { const indices = []; for (let i = 0; i < mesh.v.length; i += 8) if (Math.hypot(mesh.v[i] - x, mesh.v[i + 2] - z) < .001) indices.push(i);
assert(indices.length > 0); assert(Math.abs(K.sectionAt(x, z) - mesh.v[indices[0] + 1]) < .0002); }; wetEdge(north, -441.32 - .52, -44.2); wetEdge(south, -438.52 + .58, -36.3);
assert.equal(K.contains(...a), false); assert.equal(K.contains(...b), false); });
test('the earth shoulder curves into the adjoining grass and has continuous light across triangles', () => { const soil = T.warp(K.bankKey, { v: meshes.get(K.bankKey).v }).v, normals = new Map(), cover = new Set();
let smoothTriangles = 0, graded = 0; for (let i = 0; i < soil.length; i += 24) { const a0 = soil.subarray(i, i + 3), b0 = soil.subarray(i + 8, i + 11), c0 = soil.subarray(i + 16, i + 19);
const normal = Y.M.norm(Y.M.cross(Y.M.sub(b0, a0), Y.M.sub(c0, a0))); if (normal[1] < .1) continue; graded++; for (const j of [i, i + 8, i + 16]) { const key = Array.from(soil.subarray(j, j + 3), v => Math.round(v * 10000)).join(',');
const n = soil.subarray(j + 3, j + 6), other = normals.get(key); assert(Math.abs(Math.hypot(...n) - 1) < .00001); if (other) assert(Math.hypot(...Y.M.sub(n, other)) < .00001); normals.set(key, n); cover.add(Math.round(soil[j + 6] * 10));
assert.equal(soil[j + 7], -16384); }
if (Math.hypot(...Y.M.sub(soil.subarray(i + 3, i + 6), soil.subarray(i + 11, i + 14))) > .03) smoothTriangles++; }
assert(cover.size === 11 && smoothTriangles / graded > .7); for (const sign of [-1, 1]) { const h = t => K.sectionAt(...P(d / 2 + sign * (1.05 + 1.02 * t))); const lo = h(0), hi = h(.999);
assert(Math.abs(lo + .55) < .001); assert(h(.85) - lo > (hi - lo) * .90); assert(h(.85) > h(.65) && h(.65) > h(.25) && hi > h(.85)); } });
test('the existing beam now has a downward underside and retains the original walkable deck', () => { let bed, deck;
Y.WestGateRoad.emit({ add(k, g) { if (k === 'site-verge-kang741-bed') bed = T.warp(k, g).v; if (k === K.deckKey) deck = T.warp(k, g).v; } }); const sole = triTop(deck, ...mid); assert(Math.abs(sole - .74302) < .0003);
const underside = []; for (let i = 0; i < bed.length; i += 24) if (bed[i + 4] < -.7) underside.push(...bed.slice(i, i + 24)); const lower = triTop(underside, ...mid); assert(Number.isFinite(lower) && Math.abs(sole - lower - .26) < .0002);
assert(lower + .55 > 1 && T.deckTop(K.deckKey)); });
test('prepared shoes cross the stone deck in either direction and stop at the water off its side', { skip: !present }, () => { T.registerDecks(H.readJSON(packet));
const graph = { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: [a, b], w: 2 }] }; const w = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: graph }); for (const [start, end] of [[a, b], [b, a]]) {
assert(w.enter(start, Math.atan2(end[0] - start[0], start[1] - end[1]))); for (let i = 0; i < 128; i++) w.move(1, 0, d / 128 / 2.1); assert(Math.hypot(w.position[0] - end[0], w.position[1] - end[1]) < .001); }
assert(Math.abs(T.walkFloor(...mid, true) - .74302) < .0003); const wet = P(d / 2, 2.3); assert.equal(T.walkFloor(...wet, true), null); assert.equal(w.allowed(wet), false); for (const start of [P(-.5, 2.3), P(d + .5, 2.3)]) {
assert(w.allowed(start)); w.position = start; w.supportPoint = null; w.yaw = Math.atan2(wet[0] - start[0], start[1] - wet[1]); for (let i = 0; i < 90; i++) w.move(1, 0, .03);
assert(w.allowed(w.position) && Math.hypot(w.position[0] - wet[0], w.position[1] - wet[1]) > .7); assert(Math.abs(w.supportHeight() - T.walkFloor(...w.position)) < .001); }
for (const t of [-2, 2]) { const side = P(d / 2, t); assert(w.enter(mid, Math.atan2(side[0] - mid[0], mid[1] - side[1]))); for (let i = 0; i < 60; i++) w.move(1, 0, .03);
const advanced = Math.hypot(w.position[0] - mid[0], w.position[1] - mid[1]); assert(advanced > .25 && advanced < .8); } }); }
// --- lake-island-bridge-guide ---
{ const context = H.createContext(); H.loadScripts(context, ['data', 'math', 'geometry', 'footprints', 'm2c1-runtime-site']); const { compile } = context.YY.LakeIslandBridgeGuide;
const edge = (id, source, a, b, z0, z1) => ({ id, source, a, b, points: [[0, z0], [0, z1]] });
const graph = { edges: [edge(10, 'way/1098805614', 1, 2, -4, 0), edge(11, 'way/1098805615', 2, 3, 0, 7), edge(12, 'way/304218700', 3, 4, 7, 11), edge(13, 'way/304218700', 4, 5, 11, 15)] }; function sheet(w, z0, z1, h) {
const point = (x, z) => [x, h(x, z), z]; const a = point(-w, z0), b = point(-w, z1), c = point(w, z1), d = point(w, z0); return [a, b, c, a, c, d]; }
const stones = [[-2, -1, .12, .12], [-1, 0, .34, .34], [0, 7, .50, .50], [.30, 3.40, .52, .52], [3.36, 3.44, .50, .535], [3.44, 6.7, .535, .535], [7, 8, .32, .32], [8, 9, .14, .14]]; const ground = x => .12 + .03 * x;
const crossing = () => { const points = stones.flatMap(([a, b, l, r]) => sheet(1.35, a, b, (_x, z) => l + (z - a) / (b - a) * (r - l))).flat(); return { points, crossings: Array.from({ length: points.length / 3 }, (_, i) => i) }; };
const gradedGuide = id => { const [a, b] = graph.edges.find(e => e.id === id).points; return new Float32Array(sheet(.9, a[1], b[1], x => ground(x) + .20).flatMap(([x, y, z]) => [x, y, z, 0, 1, 0, 0, 0])); };
const heightAt = (x, z, xyz) => { let top = -Infinity; for (let i = 0; i < xyz.length; i += 9) { const ax = xyz[i], ay = xyz[i + 1], az = xyz[i + 2], bx = xyz[i + 3] - ax, bz = xyz[i + 5] - az, cx = xyz[i + 6] - ax, cz = xyz[i + 8] - az;
const det = bx * cz - bz * cx, u = ((x - ax) * cz - (z - az) * cx) / det, v = ((z - az) * bx - (x - ax) * bz) / det; if (u >= -1e-8 && v >= -1e-8 && u + v <= 1 + 1e-8) top = Math.max(top, ay + u * (xyz[i + 4] - ay) + v * (xyz[i + 7] - ay));
}
return top; };
test('island approach guides retain the upper surface at buried risers, overlapping stone and both landings', () => { const guides = compile(graph, crossing(), gradedGuide); assert.deepEqual(Object.keys(guides), ['10', '11', '12']);
for (const e of graph.edges.slice(0, 3)) { const mesh = guides[e.id]; for (const x of [-.899, -.61, 0, .61, .899]) { for (let z = e.points[0][1] + .006; z < e.points[1][1]; z += .053) {
const support = Math.max(ground(x), ...stones.filter(([a, b]) => z >= a && z <= b).map(([a, b, l, r]) => l + (r - l) * (z - a) / (b - a))); assert.ok(Math.abs(heightAt(x, z, mesh) - support) < 1e-6); }
assert.equal(heightAt(.91, (e.points[0][1] + e.points[1][1]) * .5, mesh), -Infinity); }
for (let i = 0; i < mesh.length; i += 9) { const ax = mesh[i], az = mesh[i + 2], bx = mesh[i + 3], bz = mesh[i + 5], cx = mesh[i + 6], cz = mesh[i + 8]; assert.ok((bz - az) * (cx - ax) - (bx - ax) * (cz - az) > 0); } } });
test('an unrelated network receives no island guide and missing stone surfaces are detected', () => { assert.deepEqual(Object.keys(compile({ edges: [] }, crossing(), () => { throw Error('unexpected read'); })), []);
assert.throws(() => compile(graph, { points: [], crossings: [] }, gradedGuide), /Missing island bridge stone tops/); }); }
// --- langrun-crossings ---
{ const ctx = H.createContext(); H.loadScripts(ctx, ['data', 'math', 'geometry', 'models', 'footprints', 'architecture-v30', 'landscape-v42', 'm2c2-bake-late', 'visibility', 'm2c1-runtime-site', 'm2c1-runtime-core']);
const Y = ctx.YY, T = Y.CampusTerrain, bridges = Y.LangrunCrossings; delete Y.LangrunWestBank; T.configure(H.readJSON('data/campus-relief.json')); const fit = key => T.warp(key, { v: [] }).v;
test('the west bridge has five open bays and four masonry piers on the wet span', () => { const p = bridges.plans.get(710), v = fit('langrun-crossing-710-masonry'), ranges = []; for (let i = 0; i < v.length; i += 24) {
const pts = [0, 8, 16].map(k => [...p.local(v[i + k], v[i + k + 2]), v[i + k + 1]]); if (Math.max(...pts.map(q => q[2])) <= .78 || Math.min(...pts.map(q => q[2])) > .78) continue;
const ts = pts.map(q => q[0]); if (Math.max(...ts) - Math.min(...ts) > .02) ranges.push([Math.min(...ts), Math.max(...ts)]); }
ranges.sort((a, b) => a[0] - b[0]); const spans = []; for (const [a, b] of ranges) { const last = spans.at(-1); if (last && a < last[1] + .025) last[1] = Math.max(last[1], b); else spans.push([a, b]); }
assert.equal(spans.length, 6); for (const [i, [a, b]] of spans.slice(1, -1).entries()) { assert.ok(b - a > .85 && b - a < 1.32); assert.ok(a - spans[i][1] > .95); }
for (const [lo, hi] of spans.slice(1).map(([a], i) => [spans[i][1], a])) { assert.ok(bridges.height(p, (lo + hi) / 2, 0, T.height) - .20 - .50 > .56); } });
test('both banks meet their mapped roads and the southern gate meets two distinct treads', () => { for (const [id, ends] of [[710, [0, 1]], [528, [0]], [529, [1]]]) { const p = bridges.plans.get(id);
for (const end of ends) for (const s of [-.95, 0, .95]) { const t = p.L * end, [x, , z] = p.point(t, s, 0); assert.ok(Math.abs(bridges.height(p, t, s, T.height) - T.height(x, z) - .12) < 1e-6); } }
const p = bridges.plans.get(527), level = d => bridges.height(p, p.L - d, 0, T.height); assert.equal(level(.40), T.objectHeight(1120, 0, 0)); assert.ok(Math.abs(level(1.25) - level(.72) - .12) < 1e-8);
assert.ok(Math.abs(level(1.75) - level(1.25) - .12) < 1e-8); assert.equal(level(.8), level(.25)); assert.equal(level(1.68), level(1.76)); assert.ok(bridges.height(p, p.L * .49, 0, T.height) > 2.13);
for (const [other, a, b] of [[528, 0, 1], [529, 1, 0]]) { const q = bridges.plans.get(other); assert.equal(bridges.height(p, a * p.L, 0, T.height), bridges.height(q, b * q.L, 0, T.height)); }
const top = fit('water3-bridge309-top-527'), shell = fit('water3-bridge309-shell-527'); for (let k = 0; k < top.length; k += 8) assert.ok(top[k + 4] > .94); const risers = []; for (let k = 0; k < shell.length; k += 24) {
const loc = [0, 8, 16].map(j => p.local(shell[k + j], shell[k + j + 2])); if (Math.max(...loc.map(q => q[0])) - Math.min(...loc.map(q => q[0])) > .0001) continue;
const d = p.L - loc[0][0]; if ([1, 1.48].some(t => Math.abs(d - t) < .0001)) risers.push(shell[k + 1], shell[k + 9], shell[k + 17]); }
assert.ok(risers.length >= 24 && Math.max(...risers) > 1.67); });
test('the two portal jambs and their feet meet the actual south-landing faces', () => { const env = H.createContext({ YY: { ...Y } }); H.loadScripts(env, ['heritage-data', 'legacy/landmarks', 'm2c1-bake-adapters']);
const scene = env.YY, emitted = []; const b = Object.assign(Object.create(scene.Builder.prototype), { cache: {}, origin: [0, 0, 0], rotation: 0, id: 0, anim: 0, signs: new Map([['letters_断桥残雪#716c59', [0, 0, 1, 1]]]),
e: { add(key, geom, m, colour, meta) { const row = new Float32Array(28); row.set(m); row.set(meta, 20); const bounds = Y.Visibility.prepare(row, geom); T.place(key, row, bounds, geom, false);
assert.ok(Math.abs(bounds[1] - Y.Visibility.prepare(row, geom)[1]) < 1e-6); emitted.push({ key, m: row }); } } }); const feature = scene.CAMPUS.features.find(f => f.properties.pickId === 1120); scene.Heritage31.render(b, feature);
const dy = T.objectHeight(1120, ...feature.properties.centre); const boxes = emitted.filter(r => r.key === 'box'); const bottom = boxes.filter(({ m }) => Math.abs(m[5] - 3.50) < .001 || Math.abs(m[5] - .24) < .001);
assert.equal(bottom.length, 4); const faces = ['water3-bridge309-top-527', 'water3-bridge309-top-529', 'water3-bridge309-joint-529-1'].map(fit); for (const { m } of bottom) { for (const u of [-.5, 0, .5]) for (const v of [-.5, 0, .5]) {
const [x, y, z] = Y.M.apply(m, [u, -.5, v, 1]), hits = []; for (const tri of faces) for (let k = 0; k < tri.length; k += 24) {
const ax = tri[k], az = tri[k + 2], ux = tri[k + 8] - ax, uz = tri[k + 10] - az, vx = tri[k + 16] - ax, vz = tri[k + 18] - az, det = ux * vz - vx * uz; if (Math.abs(det) < 1e-7) continue;
const s = ((x - ax) * vz - (z - az) * vx) / det, t = (ux * (z - az) - uz * (x - ax)) / det; if (s >= -1e-5 && t >= -1e-5 && s + t <= 1.00001) hits.push(tri[k + 1] + s * (tri[k + 9] - tri[k + 1]) + t * (tri[k + 17] - tri[k + 1])); }
assert.ok(hits.length && Math.abs(y - Math.max(...hits)) < .0001); } }
assert.equal(emitted.length, 13); const label = emitted.find(r => r.key === 'plane'), lintel = emitted.find(r => r.key === 'snow1120-lintel-infill'); assert.ok(label && lintel); assert.ok(Math.abs(label.m[13] - dy - 3.16) < 1e-6);
assert.ok(Math.abs(lintel.m[13] - label.m[13] - .1775) < 1e-6); });
test('the guided ribbon follows every section, including both tops at a stair edge', () => { const p = bridges.plans.get(527), q = (t, s) => p.point(t, s, .32), r = new Y.Geo.Geometry(); r.quad(q(0, -.9), q(0, .9), q(p.L, .9), q(p.L, -.9));
const d = T.warp('route-illustration', r).v; for (const t of [p.L - 1, p.L - 1.48]) { const heights = []; for (let i = 0; i < d.length; i += 8) if (Math.abs(p.local(d[i], d[i + 2])[0] - t) < .0001) heights.push(d[i + 1]);
assert.ok(Math.abs(Math.max(...heights) - Math.min(...heights) - .12) < .0001); } });
test('published route 1290 covers its source ribbon and both joint stones at deck height', () => { const f = Y.CAMPUS.features.find(f => f.properties.pickId === 527);
const edge = { id: 1290, source: f.properties.id, points: f.geometry.coordinates }; const ribbon = Y.Landscape42.warp(Y.Geo.ribbon(edge.points, 1.8, .32));
const raw = new Float32Array(Y.WeimingBridges310.route(Y.Water3Bridges309.route(ribbon, edge), edge).v); const digest = crypto.createHash('sha256').update(Buffer.from(raw.buffer)).digest('hex');
assert.equal(digest, '61986daba290a57de3afd1547e3528a9f8d816c498ef30dd27bcfdf029b1c831'); const triangles = v => Array.from({ length: v.length / 24 }, (_, i) => [0, 8, 16].map(k => v.slice(i * 24 + k, i * 24 + k + 8)));
const cross = (ax, az, bx, bz) => ax * bz - az * bx; const twiceArea = ([a, b, c]) => cross(b[0] - a[0], b[2] - a[2], c[0] - a[0], c[2] - a[2]); function weights(tri, x, z) { const [a, b, c] = tri, area = twiceArea(tri);
if (Math.abs(area) < 1e-10) return null; const u = cross(x - a[0], z - a[2], c[0] - a[0], c[2] - a[2]) / area; const v = cross(b[0] - a[0], b[2] - a[2], x - a[0], z - a[2]) / area;
return Math.min(1 - u - v, u, v) >= -1e-5 ? [1 - u - v, u, v] : null; }
const source = triangles(raw), covered = [0, 0, 0, 0]; const stone = ['water3-bridge309-top-527', 'water3-bridge309-joint-528-1', 'water3-bridge309-joint-529-1'].flatMap(k => triangles(fit(k))).filter(tri => tri[0][4] > .9);
const result = triangles(T.warp('route-1290', { v: raw }).v); for (const tri of result) { const centre = i => tri.reduce((n, v) => n + v[i] / 3, 0), x = centre(0), z = centre(2); const owner = source.findIndex(t => weights(t, x, z));
assert(owner >= 0); covered[owner] += Math.abs(twiceArea(tri)); const w = weights(source[owner], x, z); for (const k of [6, 7]) assert(Math.abs(centre(k) - w.reduce((sum, n, j) => sum + n * source[owner][j][k], 0)) < .0001);
const top = stone.find(t => weights(t, x, z)); assert(top); const support = weights(top, x, z).reduce((sum, n, j) => sum + n * top[j][1], 0); assert(Math.abs(centre(1) - support - .20) < .0001); }
source.forEach((tri, i) => assert(Math.abs(covered[i] - Math.abs(twiceArea(tri))) < .00015)); const altered = raw.slice(); altered[2 * 24 + 2] -= .10; assert.equal(bridges.fit('route-1290', { v: altered }, T.height), null); });
test('the Economics Bridge walk starts at the south approach junction and faces the gate', () => { const p = bridges.plans.get(529), road = p.point(p.L, 0, 0), start = bridges.approach(527);
assert.deepEqual(Array.from(start.p), [road[0], road[2]]); assert.deepEqual(Array.from(bridges.approach(1120).p), Array.from(start.p)); const gate = p.point(0, 0, 0), dx = gate[0] - start.p[0], dz = gate[2] - start.p[1];
assert.ok(dx * Math.sin(start.yaw) - dz * Math.cos(start.yaw) > .99 * Math.hypot(dx, dz)); });
test('baked bridge surfaces carry a stone material and the bank stone sits in the soil', () => { for (const [id, role] of [[527, 'top'], [710, 'shell'], [528, 'top'], [529, 'shell']]) {
const key = 'water3-bridge309-' + role + '-' + id, g = T.warp(key, { v: [] }); const data = new Float32Array(28); data.set(Y.M.identity()); data.set([7, id, 0, 0], 20); T.place(key, data, new Float32Array(5), g, true);
assert.equal(data[20], 24); }
assert.equal(bridges.bankMargin(0, 0), 0); const approach = bridges.plans.get(710), q = approach.point(0, 0, 0); assert.equal(bridges.bankMargin(q[0], q[2]), .31);
const margin = T.warp('water-edge', Y.Geo.ribbon([[q[0], q[2]], [q[0] + 1, q[2]]], 1.1, .25)).v; for (let i = 0; i < margin.length; i += 8) assert.ok(Math.abs(margin[i + 1] - T.height(margin[i], margin[i + 2]) + .06) < .001);
const stone = new Float32Array(28); stone.set(Y.M.transform([-167.13, .065, -478.97], [1, 1.1, 1])); stone[21] = 710; T.place('langrun-bank-stone-2', stone, new Float32Array(5), null, false); const soil = T.height(stone[12], stone[14]);
assert.ok(Math.abs(stone[13] - .065 - soil) < 1e-5); assert.ok(stone[13] - .39 * stone[5] < soil && stone[13] + .46 * stone[5] > soil); }); }
// --- langrun-garden ---
{ const ctx = H.createContext(); H.loadScripts(ctx, ['data', 'math', 'geometry', 'models', 'footprints', 'architecture-v30', 'landscape-v42', 'm2c1-runtime-site', 'm2c1-runtime-core']);
const Y = ctx.YY, T = Y.CampusTerrain, garden = Y.LangrunGarden; T.configure(H.readJSON('data/campus-relief.json')); Y.LangrunNameStrokes = H.readJSON('data/langrun-name-strokes.json');
const rows = new Map(); garden.emit({ add(k, g, m, c, meta) { rows.set(k, { g, m, meta }); } }); const road = Y.CAMPUS.features.find(f => f.properties.pickId === 472), [a, b] = road.geometry.coordinates;
const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; const world = (t, s = 0) => [a[0] + u[0] * t - u[1] * s, a[1] + u[1] * t + u[0] * s];
const cross = (p0, p1, p2) => (p1[0] - p0[0]) * (p2[1] - p0[1]) - (p1[1] - p0[1]) * (p2[0] - p0[0]);
test('the flat span meets both graded approaches, with continuous support on each edge', () => { const mesh = garden.surface(garden.topKey, T.height).v; for (let i = 0; i < mesh.length; i += 8) { const [x, y, z] = mesh.slice(i, i + 3);
assert.ok(Math.abs(y - garden.atDeck(x, z, T.height)) < .00004); assert.ok(mesh[i + 4] > .90); }
for (const s of [-2, 0, 2]) { for (const d of [0, L]) { const p = world(d, s); assert.ok(Math.abs(garden.atDeck(...p, T.height) - T.height(...p) - .12) < 1e-6); }
for (let d = 6.95; d <= 20.18; d += .11) assert.ok(Math.abs(garden.atDeck(...world(d, s), T.height) - 1.28) < 1e-6); }
assert.ok(garden.ownsRoute(...world(12.5))); assert.equal(garden.ownsRoute(...world(12.5, 3)), false); assert.ok(T.height(...world(L + 12, -1.4)) - T.height(...world(L)) > 1.0); });
test('ink follows each exposed rock facet and retains the photographed area of the trace', () => { const { g: rock, m } = rows.get('langrun-name-rock'), { g: ink, m: paint } = rows.get('langrun-name-pigment'); assert.equal(m, paint);
const stroke = Y.LangrunNameStrokes, points = []; for (let j = 0; j < stroke.points.length; j += 2) points.push([stroke.points[j], stroke.points[j + 1]]); let sourceArea = 0, drawArea = 0;
for (let i = 0; i < stroke.triangles.length; i += 3) sourceArea += Math.abs(cross(...stroke.triangles.slice(i, i + 3).map(k => points[k]))) / 2; const faces = []; for (let i = 0; i < rock.v.length; i += 24) {
const [a0, b0, c0] = [0, 8, 16].map(j => rock.v.slice(i + j, i + j + 3)), ar = cross(a0, b0, c0); if (ar > 0) faces.push({ a: a0, b: b0, c: c0, area: ar }); }
for (let i = 0; i < ink.v.length; i += 24) { const corners = [0, 8, 16].map(j => ink.v.slice(i + j, i + j + 3)), ar = cross(...corners) / 2; assert.ok(ar > 0); drawArea += ar;
const p = [0, 1, 2].map(j => corners.reduce((s, v) => s + v[j], 0) / 3); assert.ok(faces.some(({ a: a0, b: b0, c: c0, area: ar0 }) => { const w = [cross(b0, c0, p) / ar0, cross(c0, a0, p) / ar0, cross(a0, b0, p) / ar0];
return Math.min(...w) >= -1e-7 && Math.abs(p[2] - (w[0] * a0[2] + w[1] * b0[2] + w[2] * c0[2]) - .0028) < 1e-6; })); }
assert.ok(Math.abs(drawArea - sourceArea * .0089 * .0076) < 1e-7); });
test('the willow sits on the island side to the left of the bridge, facing the mound', () => { const s = H.readJSON('data/site-survey.json'), root = s.willowRoots.find(r => r[0] === 800504);
assert.equal(s.willows.filter(n => n === 800504).length, 1); const [, x, z, h] = root, dx0 = x - a[0], dz0 = z - a[1], along = dx0 * u[0] + dz0 * u[1], across = -dx0 * u[1] + dz0 * u[0];
assert.ok(along > L && along < L + 10 && across < -3 && across > -10); assert.equal(h, 9); const feature = id => Y.CAMPUS.features.find(f => f.properties.pickId === id);
const water = feature(3).geometry, roads = [feature(34), feature(472)]; for (let i = 0; i < 16; i++) { const ang = i * Math.PI / 8, p = [x + .075 * h * Math.cos(ang), z + .075 * h * Math.sin(ang)];
assert.ok(!Y.Footprints.inside(p, water) && T.ground(...p) > .50);
for (const rd of roads) { const line = rd.geometry.coordinates; assert.ok(line.slice(1).every((q, k) => Y.Footprints.distSegment(p, line[k], q) > rd.properties.width / 2)); } }
const g = garden.approach(false), cent = rows.get('langrun-name-rock').m, dx = cent[12] - g.p[0], dz = cent[14] - g.p[1]; assert.ok(Math.abs(Math.sin(g.yaw) * dz + Math.cos(g.yaw) * dx) < .0001);
assert.ok(Math.hypot(dx, dz) > 26); assert.ok(Math.hypot(cent[12] - garden.approach(true).p[0], cent[14] - garden.approach(true).p[1]) < 5.5); }); }
// --- langrun-north-footbridge ---
{ const context = H.createContext(); H.loadScripts(context, ['data', 'math', 'geometry', 'm2c1-runtime-site', 'm2c1-runtime-core']); const Y = context.YY, bridge = Y.LangrunNorthFootbridge, terrain = Y.CampusTerrain;
terrain.configure(H.readJSON('data/campus-relief.json')); const buckets = new Map(); bridge.emit({ add(key, g) { buckets.set(key, g.v); } }, terrain);
const vertices = v => Array.from({ length: v.length / 8 }, (_, i) => v.slice(8 * i, 8 * i + 3)); const [west, east] = bridge.ends, length = Math.hypot(east[0] - west[0], east[1] - west[1]);
const ux = (east[0] - west[0]) / length, uz = (east[1] - west[1]) / length; const station = (x, z) => (x - west[0]) * ux + (z - west[1]) * uz;
test('the two-metre deck meets the fitted approach across each complete seam', () => { const mesh = buckets.get(bridge.deckKey), points = vertices(mesh); for (const end of [0, 1]) { const [south, north] = bridge.section(end);
H.approx(Math.hypot(south[0] - north[0], south[1] - north[1]), 2, 1e-6); assert.ok(south[1] > north[1]); for (const [x, z] of [south, north, bridge.ends[end]]) {
assert.ok(bridge.onDeck(x, z)); H.approx(bridge.approachHeight(0, x, z, terrain), bridge.deckHeight, 1e-6); H.approx(bridge.approachHeight((end ? 1 : -1) * bridge.approachLength, x, z, terrain), terrain.ground(x, z) + .12, 1e-6); }
for (const [x, z] of [south, north]) assert.ok(points.some(([px, y, pz]) => Math.hypot(px - x, pz - z) < 1e-6 && Math.abs(y - bridge.deckHeight) < 1e-6)); }
const x = (west[0] + east[0]) / 2, z = (west[1] + east[1]) / 2; assert.equal(bridge.onDeck(x - 1.01 * uz, z + 1.01 * ux), false); assert.equal(bridge.onDeck(west[0] - .01 * ux, west[1] - .01 * uz), false);
for (let i = 0; i < mesh.length; i += 8) H.approx(mesh[i + 4], 1, 1e-6); });
test('the measured inlet stays open below the soffit and both bearings enter the banks', () => { const shell = buckets.get('langrun-north-footbridge-shell'), points = vertices(shell), buried = points.filter(p => p[1] < .50);
assert.ok(buried.length > 0); for (const [x, y, z] of buried) { const t = station(x, z); assert.ok(t < 1.418 || t > 7.408); assert.ok(y < terrain.ground(x, z) - .075); }
const soffit = []; for (let i = 0; i < shell.length; i += 24) { const tri = vertices(shell.slice(i, i + 24));
if (tri.every(p => Math.abs(p[1] - .60) < 1e-6)) { H.approx(shell[i + 4], -1, 1e-6); soffit.push(...tri.map(([x, , z]) => station(x, z))); } }
assert.ok(Math.min(...soffit) < 1.418 && Math.max(...soffit) > 7.408); H.approx(bridge.deckHeight - .60, .16, 1e-6); });
test('route highlights follow the deck for the bridge source in either direction', () => { const mid = [(west[0] + east[0]) / 2, (west[1] + east[1]) / 2];
const guides = bridge.guides({ edges: [{ id: 1, points: [mid, west], source: bridge.source }, { id: 2, points: [mid, east], source: bridge.source }, { id: 3, points: [mid, east], source: 'way/1568420010' }] });
assert.deepEqual(Object.keys(guides), ['1', '2']); for (const id of [1, 2]) { const v = guides[id], stations = []; for (let i = 0; i < v.length; i += 3) {
const [x, y, z] = v.slice(i, i + 3); assert.ok(bridge.onDeck(x, z)); H.approx(y, bridge.deckHeight, 1e-6); stations.push(station(x, z)); }
H.approx(Math.min(...stations), (id - 1) * length / 2, 1e-6); H.approx(Math.max(...stations), id * length / 2, 1e-6); } }); }
// --- langrun-north-path ---
{ const ctx = H.createContext(); H.loadScripts(ctx, ['data', 'math', 'geometry', 'm2c1-bake-adapters', 'm2c1-runtime-site']); const Y = ctx.YY, pathFit = Y.LangrunNorthPath, bridge = Y.LangrunNorthFootbridge;
const road = Y.CAMPUS.features.find(f => f.properties.pickId === 218), toPlain = v => JSON.parse(JSON.stringify(v));
test('the two October footways join opposite ends of the mapped bridge, keeping the public junctions', () => { const src = H.readJSON('assets/runtime-v46/scene/canopy-effective.json').campus.network, g = pathFit.extend(src);
assert.deepEqual([g.edges.length, g.nodes.length], [src.edges.length, src.nodes.length]); assert.equal(pathFit.extend(g), g); const edges = g.edges.slice(612, 635);
assert.deepEqual(toPlain(edges[8].points), toPlain(bridge.ends)); assert.equal(edges[8].source, bridge.source);
assert.deepEqual(toPlain(pathFit.plan(road).coordinates), toPlain([edges[0].points[0], ...edges.flatMap(e => e.points.slice(1))])); assert.deepEqual(g.nodes[564].p, src.nodes[564].p); assert.deepEqual(g.nodes[587].p, src.nodes[587].p);
for (const e of edges) { assert.deepEqual(toPlain(e.points[0]), toPlain(g.nodes[e.a].p)); assert.deepEqual(toPlain(e.points.at(-1)), toPlain(g.nodes[e.b].p));
const length = e.points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - e.points[i][0], p[1] - e.points[i][1]), 0);
for (const { cost } of [g.nodes[e.a], g.nodes[e.b]].map(n => n.links.find(l => l.edge === e.id))) assert(Math.abs(cost - length) < 1e-6); } });
test('both curved approaches meet the two metre deck edge to edge and blend back to the outside surface', () => { const terrain = { ground: (x, z) => .15 + (x + 125) * .006 + (z + 550) * .003 };
pathFit.emit({ add(key, g) { for (let j = 0; j < g.v.length; j += 24) assert(g.v[j + 4] > 0); } }, terrain); for (const [end, rows] of pathFit.approaches(terrain).entries()) {
assert(Math.abs(rows[0].distance) < 1e-8); assert(Math.abs(rows.at(-1).distance - 6.5) < 1e-8); rows[0].sides.forEach(([x, y, z], j) => {
assert(Math.abs(x - bridge.section(end)[j][0]) < 1e-6 && Math.abs(z - bridge.section(end)[j][1]) < 1e-6); assert.equal(y, bridge.deckHeight); });
for (const [x, y, z] of rows.at(-1).sides) assert(Math.abs(y - terrain.ground(x, z) - .12) < 1e-7); }
const v = Float32Array.from(Y.Geo.ribbon(road.geometry.coordinates, 2, .12).v), rest = pathFit.removeOriginal(v); assert.deepEqual(Array.from(rest), [...v.slice(0, 48), ...v.slice(11 * 48)]); }); }
// --- langrun-west-bank ---
{ const env = H.createContext(); H.loadScripts(env, ['data', 'math', 'geometry', 'footprints']); const Y = env.YY, water = Y.CAMPUS.features.find(f => f.properties.pickId === 3), F = Y.Footprints;
const original = { type: water.geometry.type, coordinates: [[water.geometry.coordinates[0][0].slice(), water.geometry.coordinates[0][1]]] }; H.loadScripts(env, ['m2c1-runtime-site', 'm2c1-runtime-core', 'optical-crown-data']);
const T = Y.CampusTerrain; T.configure(H.readJSON('data/campus-relief.json')); const fit = Y.LangrunWestBank, hash = v => crypto.createHash('sha256').update(v).digest('hex');
const raw = arr => Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength); const coords = [[-119.0, -534.9], [-136.1, -570.2], [-115.6, -534.9], [-110.5, -533.1]]; function sample(v, x, z) { const hits = [];
for (let i = 0; i < v.length; i += 24) { const u = v[i + 8] - v[i], p = v[i + 10] - v[i + 2], s = v[i + 16] - v[i], q = v[i + 18] - v[i + 2], det = u * q - s * p;
const a = ((x - v[i]) * q - (z - v[i + 2]) * s) / det, b = ((z - v[i + 2]) * u - (x - v[i]) * p) / det; if (a >= -1e-6 && b >= -1e-6 && a + b <= 1.000001) hits.push(v[i + 1] + a * (v[i + 9] - v[i + 1]) + b * (v[i + 17] - v[i + 1])); }
return hits; }
test('the archived two-ring pond remains reproducible and its inner shore stays in place', () => { const legacy = Float32Array.from(F.surface(original, .5).v);
assert.equal(hash(raw(legacy)), 'a7512496691f8b863f8d6d7c7ca0341b69c97c22fa65449554734d26bd827b20'); const fresh = T.warp('water-3', { v: legacy }).v; assert.equal(hash(raw(fresh)), Y.OpticalCrownData.waterDraws['water-3'][0]);
const before = original.coordinates[0], after = water.geometry.coordinates[0]; assert.equal(after[1], before[1]); assert.deepEqual(after[0].slice(0, 74), before[0].slice(0, 74)); assert.deepEqual(after[0].slice(106), before[0].slice(83));
for (const [i, p] of coords.entries()) { assert.equal(F.inside(p, water.geometry), i !== 0); assert.equal(sample(fresh, ...p).length > 0, F.inside(p, water.geometry)); }
for (let j = 1; j < fresh.length; j += 8) assert.equal(fresh[j], .5); const old = Float32Array.from(Y.Geo.ribbon(before[0], 1.1, .25, false).v), clipped = fit.trim(old);
assert.deepEqual(clipped, Float32Array.from([...old.slice(0, 72 * 48), ...old.slice(84 * 48)])); });
test('the changed pond retains the signed stems and meshes of all unrelated water draws', () => { const d = Y.OpticalCrownData, waterKey = 'water-3', waterHash = d.waterDraws[waterKey][0], chengzeHash = d.waterDraws['water-1354']?.[0];
assert(d.waterDraws['water-238'] && d.waterDraws['water-1354'] && d.water['manual/chengze-pond']); const other = (o, keys) => Object.fromEntries(Object.entries(o).filter(e => !keys.includes(e[0])).sort(([a], [b]) => a.localeCompare(b)));
const rest = [other(d.waterDraws, [waterKey, 'water-238', 'water-1354']), other(d.waterMeshes, [waterHash, chengzeHash]), other(d.water, [water.properties.id, 'manual/chengze-pond']), d.models];
assert.equal(hash(JSON.stringify(rest)), '3048370b7121e85c5c63a4a865b5037bb9cb83406d871417ce58ea53c7e9e01a'); const sites = Buffer.from(d.sites, 'base64'), ids = new Set();
assert.equal(hash(sites), '2041ca573f88ee78c67e892b8949777770b63ae774de08053561ce8dcb2c00f5'); const ring = water.geometry.coordinates[0][0]; for (let i = 0; i < sites.length; i += 36) {
ids.add(sites.readUInt32LE(i)); const a = Array.from({ length: 8 }, (_, k) => sites.readFloatLE(i + 4 + k * 4)); const p = [a[0], a[2]], radius = 26 + .75 * Math.max(Math.hypot(a[3], a[4]), Math.abs(a[5]), Math.hypot(a[6], a[7]));
assert(!F.insideRing(p, ring) && ring.slice(1).every((b, k) => F.distSegment(p, ring[k], b) >= radius)); }
assert.equal(ids.size, 772); for (const id of [800475, 800495, 800512, 800567]) assert(!ids.has(id)); });
test('ground and water use the surveyed bends on the real walking path', () => { H.loadScripts(env, ['walk-network']); H.loadAppSlice(env);
const soil = fit.surfaces(T), xyz = [], append = v => { for (let i = 0; i < v.length; i += 8) xyz.push(v[i], v[i + 1], v[i + 2]); };
Y.LangrunNorthFootbridge.emit({ add: (key, g) => { if (key === Y.LangrunNorthFootbridge.deckKey) append(g.v); } }, T); xyz.crossingEnd = xyz.length / 3; Y.LangrunNorthPath.emit({ add: (_, g) => append(g.v) }, T);
for (let i = 0; i < soil.length; i += 8) assert(soil[i + 4] > 0); append(soil); T.registerDecks(xyz); const geometry = Y.LangrunNorthPath.plan(Y.CAMPUS.features.find(f => f.properties.pickId === 218));
const road = { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: geometry.coordinates, w: 2 }] }, w = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: road });
assert(w.allowed(coords[0])); assert(!w.allowed(coords[1])); assert(!w.allowed(coords[2])); const reach = geometry.coordinates.slice(4, 17); for (const route of [reach, reach.slice().reverse()]) {
w.position = route[0]; w.supportPoint = null; for (let k = 1; k < route.length; k++) { const a = route[k - 1], b = route[k], steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .16);
for (let j = 1; j <= steps; j++) assert(w.tryStep(a.map((v, i) => v + (b[i] - v) * j / steps))); } }
for (const i of [77, 78, 79, 80, 81, 82]) { const ring = water.geometry.coordinates[0][0], a = ring[i], b = ring[i + 1], x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; assert(sample(soil, x, z).some(y => Math.abs(y - .50) < 1e-4)); } });
test('all three representative trees keep their crowns, root clearance and collision on dry land', () => { H.loadScripts(env, ['visibility', 'site-fabric']);
const site = Y.SiteFabric; site.configure(H.readJSON('data/site-survey.json'), {}, []); const p218 = Y.LangrunNorthPath.plan(Y.CAMPUS.features.find(f => f.properties.pickId === 218)).coordinates;
const legacy = H.readJSON('assets/runtime-v46/scene/canopy-effective.json').campus.trees; const p0 = water.geometry.coordinates[0][0], p1 = original.coordinates[0][0];
const toLine = (p, line) => Math.min(...line.slice(1).map((b, i) => F.distSegment(p, line[i], b)));
for (const [id, position, form] of [[800486, [-128.50, -576.50], 'upright-2'], [800556, [-132.50, -556.00], 'spreading-0'], [800589, [-144.00, -561.50], 'broad-3']]) {
const from = legacy.find(t => t.id === id), [t] = site.treesWithForms([from]); assert(!F.insideRing(from.point, p1)); assert(F.insideRing(from.point, p0) || toLine(from.point, p0) < from.trunkRadius);
assert.deepEqual(Array.from(t.point), position); assert.match(t.basis, /根位.*拟合/); for (const k of ['height', 'type', 'crownRadius', 'trunkRadius']) assert.equal(t[k], from[k]);
assert(!F.inside(t.point, water.geometry) && toLine(t.point, p0) > 2.35); assert(toLine(t.point, p218) > 3.10); assert(T.fittedPathTrunks.has(id)); for (const part of ['wood', 'light', 'shade']) {
const row = new Float32Array(28); row.set(Y.M.transform([from.point[0], 0, from.point[1]], [t.height, t.height, t.height], .53)); row[21] = id; const g = { v: Float32Array.from(Y.Geo.box().v) }, sp = Y.Visibility.prepare(row, g);
const fitRow = site.fitCrowns('tree46-' + form + '-' + part, row, sp, g); assert.equal(fitRow.data[12], position[0]); assert.equal(fitRow.data[14], position[1]);
for (let k = 0; k < 28; k++) if (k !== 12 && k !== 13 && k !== 14) assert.equal(fitRow.data[k], row[k]); assert.deepEqual(fitRow.spatial, Y.Visibility.prepare(fitRow.data, g)); } } }); }
// --- minghe-pond ---
{ const env = H.createContext(); H.loadScripts(env, ['data', 'math', 'geometry', 'footprints', 'm2c1-runtime-site', 'm2c1-runtime-core']); const Y = env.YY, T = Y.CampusTerrain, K = Y.MinghePond;
T.configure(H.readJSON('data/campus-relief.json')); const ring = Y.CAMPUS.features.find(f => f.properties.pickId === 245).geometry.coordinates[0]; const meshes = new Map(); K.emit({ add: (k, g) => meshes.set(k, g) });
const bank = T.warp(K.bankKey, meshes.get(K.bankKey)).v; const yAt = (x, z) => triTop(bank, x, z, -.0001) ?? -Infinity;
test('all sixteen mapped shores meet the horizontal water, the graded land and the existing submerged plate', () => { const row = new Float32Array(28), spatial = new Float32Array(5); row[21] = 245;
T.place('water-245', row, spatial, null, false); const water = .5 + row[13]; assert.equal(water, K.level); for (let i = 1; i < ring.length; i++) {
const a = ring[i - 1], b = ring[i], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz); for (const t of [.2, .5, .8]) { const point = r => [a[0] + t * dx - r * dz / len, a[1] + t * dz + r * dx / len], y = r => yAt(...point(r));
assert(Math.abs(y(0) - water) < .0001); assert(y(-.36) > water && y(.36) < water); assert(Math.abs(y(-.6999) - T.height(...point(-.6999)) - .02) < .0001); assert(Math.abs(y(.6999) - T.height(...point(.6999)) + .20) < .0001);
assert(!K.contains(...point(-.71)) && K.contains(...point(-.69))); } } });
test('clip only the legacy pond rim and convexly partition the full surveyed outline', () => { const original = new Float32Array(Y.Geo.ribbon(ring, 1.1, .25, false).v), far = original.slice();
for (let i = 0; i < far.length; i += 8) far[i] += 180; const input = new Float32Array([...far, ...original, ...far]); assert.equal(original.length, 32 * 24); assert.deepEqual(K.trimEdge(input), new Float32Array([...far, ...far]));
for (const poly of K.cut.cutPolygons) for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], c = poly[(i + 2) % poly.length]; assert((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) > 0); }
});
test('archived or reordered pond data leave the generic surface renderer available', () => { const src = H.readSrc('m2c1-runtime-site');
const blockStart = src.indexOf('const pond=Y.CAMPUS?.features.find(f=>f.properties.id===\'way/679485581\''); const blockEnd = src.indexOf('// 20.', blockStart);
const pondSnippet = '(function(Y){const G=Y.Geo,F=Y.Footprints;\n' + src.slice(blockStart, blockEnd) + '})(YY);'; const missing = { Geo: Y.Geo, Footprints: Y.Footprints };
vm.runInNewContext(pondSnippet, { YY: missing, Float32Array }); assert.equal(missing.MinghePond, undefined);
const reversed = { Geo: Y.Geo, Footprints: Y.Footprints, CAMPUS: { features: [{ properties: { id: 'way/679485581', pickId: 245 }, geometry: { type: 'Polygon', coordinates: [Array.from(ring).reverse()] } }] } };
vm.runInNewContext(pondSnippet, { YY: reversed, Float32Array }); assert.equal(reversed.MinghePond, undefined);
const unrelated = new Float32Array([[-425, .25, -222], [-425, .25, -221], [-424, .25, -221]].flatMap(p => [...p, 0, 1, 0, 0, 0])); assert.equal(K.trimEdge(unrelated), unrelated); });
test('the visitor descends the rendered dry soil and stops short of the water', () => { H.loadScripts(env, ['walk-network']); H.loadAppSlice(env);
const xyz = []; for (let i = 0; i < bank.length; i += 8) xyz.push(bank[i], bank[i + 1], bank[i + 2]); xyz.crossingEnd = 0; T.registerDecks(xyz);
const west = [-432, -252.737], east = [-412, -252.737], road = { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: [west, east], w: 2 }] }; const w = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: road });
assert(w.enter([-426, -252.737], Math.PI)); for (let i = 0; i < 230; i++) w.move(1, 0, .03); assert(w.position[1] > -246.4 && w.position[1] < -246.1); assert(w.allowed(w.position)); assert(!w.allowed([-426, -245.5]));
const h = yAt(...w.position); assert(Math.abs(w.supportHeight() - h) < .0001); assert(h < T.height(...w.position) + .01); assert.equal(T.walkFloor(...w.position, true), null); }); }
// --- water-crossing-contact ---
{ const ctx = H.createContext(); H.loadScripts(ctx, ['data', 'math', 'geometry', 'models', 'footprints', 'architecture-v30', 'landscape-v42', 'm2c2-bake-late', 'visibility', 'm2c2-runtime-live-east', 'm2c1-runtime-core']);
const Y = ctx.YY, T = Y.CampusTerrain, C = Y.WaterCrossingContact, W = Y.WeimingBridges310; T.configure(H.readJSON('data/campus-relief.json'));
test('the flat beam, shallow crown and pitched deck span the lake bed and carry their guides', () => { const waterY = T.objectHeight(252, 0, 0) + .5; for (const [id, edge] of [[146, 393], [276, 714], [440, 1014]]) {
const f = C.frame(id), top = C.fit('weiming310-deck-' + id, null, T.height).v; const guide = C.fit('route-' + edge, null, T.height).v, shell = C.fit('weiming310-shell-' + id, null, T.height).v;
const level = t => C.deckHeight(id, t * f.L, T.height); assert.ok(top.length && guide.length === top.length && shell.length > top.length); for (let i = 0; i < top.length; i += 8) { const [t, s] = f.local(top[i], top[i + 2]);
assert.ok(Math.abs(Math.abs(s) - f.widthAt(t) / 2) < .0001); assert.ok(Math.abs(top[i + 1] - C.deckHeight(id, t, T.height)) < .00001); assert.ok(Math.abs(guide[i + 1] - top[i + 1] - .2) < .00001); assert.ok(top[i + 4] > .9); }
for (let i = 0; i < shell.length; i += 8) { const [t] = f.local(shell[i], shell[i + 2]), drop = C.deckHeight(id, t, T.height) - shell[i + 1]; assert.ok(Math.min(Math.abs(drop), Math.abs(drop - .08)) < .00001); }
assert.ok(Math.abs(level(0) - level(1)) < .00001); if (id === 146) assert.equal(level(0), level(.5)); if (id === 276) assert.ok(level(.5) - level(0) > .35 && level(.5) - level(0) < .65);
if (id === 440) assert.ok(level(.5) - level(0) > 1.2); assert.ok(level(.5) - waterY > (id === 146 ? .8 : id === 276 ? 1.3 : 2)); } });
test('every signed approach and shell meets the crossing apron and the unchanged shore pavement', () => { for (const [id, plans] of W.approaches) for (const p of plans) {
const raw = W.split(p.raw, p).top, key = 'weiming310-approach-', src = T.warp('site-walk-test-bridge', raw); const top = C.fit(key + id + '-' + p.segment, src, T.height).v;
const shell = C.fit(key + 'shell-' + id + '-' + p.segment, T.warp('site-walk-test-bridge', W.shell(raw)), T.height).v; const frame = C.frame(p.node.bridge), lip = C.deckHeight(p.node.bridge, p.node.end * frame.L, T.height);
for (const [v, closed] of [[top, false], [shell, true]]) { let atToe = false, atLip = false; for (let i = 0; i < v.length; i += 8) { const x = v[i], z = v[i + 2], t = p.t([x, 0, z]); let level;
if (t < p.flat - .00015) { level = lip; atLip = true; }
else if (t > p.end - .00015) { level = T.height(x, z) + .12; atToe = true; }
else continue; const d = level - v[i + 1]; assert.ok(closed ? d >= -.00015 && d <= .08015 : Math.abs(d) < .00015); }
assert.ok(atToe && atLip); } }
assert.equal(C.fit('route-9000', {}, T.height), null); });
test('both shoulders of the north-going Erfen fork have paving at the height of the original apron', () => { const p = W.approaches.get(103).find(p => p.segment === 9), src = W.split(p.raw, p).top;
const mesh = C.fit('weiming310-approach-103-9', T.warp('site-walk-test-bridge', src), T.height).v; for (const [x, z] of [[-35.742, -62.334], [-36.883, -61.945]]) { const h = triTop(mesh, x, z, 0); assert.notEqual(h, null);
assert.ok(Math.abs(h - C.deckHeight(276, 0, T.height)) < .012); } });
test('the width through the stone rail returns to the mapped approach on dry ground', () => { for (const [id, width] of [[146, 2.5], [276, 2.95], [440, 3]]) {
const f = C.frame(id); assert.equal(f.width, width); assert.equal(f.widthAt(f.L / 2), width); if (id !== 440) { assert.equal(f.widthAt(0), f.pathWidth); assert.equal(f.widthAt(f.L), f.pathWidth); } }
for (const id of [441, 442]) { const p = W.approaches.get(id)[0]; assert.equal(C.approachWidth(p, 0), 3); assert.ok(Math.abs(C.approachWidth(p, p.end) - p.f.properties.width) < .00001); } });
test('baked walking support follows the rendered paving through nine shore seams and refuses the adjacent lake', { skip: !present }, () => { const scene = path.join(H.APP, 'assets/runtime-v46/scene');
const manifest = JSON.parse(fs.readFileSync(path.join(scene, 'relief-effective.json'))); T.registerDecks(JSON.parse(fs.readFileSync(path.join(scene, 'relief-walkways.json')))); H.loadScripts(ctx, ['walk-network']); H.loadAppSlice(ctx);
const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, manifest.campus), chunks = new Map(); function view(ref, Type) { const c = manifest.chunks[ref.chunk]; if (!chunks.has(c.file)) {
const data = zlib.gunzipSync(fs.readFileSync(path.join(scene, c.file))); let bytes = data;
if (c.shuffle) { bytes = Buffer.allocUnsafe(data.length); let j = 0; for (let k = 0; k < c.shuffle; k++) for (let i = k; i < data.length; i += c.shuffle) bytes[i] = data[j++]; }
chunks.set(c.file, bytes); }
const bytes = chunks.get(c.file); return new Type(bytes.buffer, bytes.byteOffset + ref.offset, ref.length * 4 / Type.BYTES_PER_ELEMENT); }
const surfaces = ['footpaths-pond-ground-cut-6', 'weiming310-approach-176-0'].map(key => { const bucket = manifest.buckets.find(b => b.key === key), m = manifest.meshes[bucket.mesh], row = view(bucket.data, Float32Array);
assert.equal(bucket.count, 1); assert.deepEqual(Array.from(row.slice(0, 16)), [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const v = view(m.buffer, Float32Array), indices = m.indices ? view(m.indices, m.indexType === 'uint16' ? Uint16Array : Uint32Array) : null; return { v, indices, count: indices?.length ?? v.length / 8 }; }); function rendered(x, z) {
let top = -Infinity; for (const { v, indices, count } of surfaces) for (let i = 0; i < count; i += 3) { const a = 8 * (indices ? indices[i] : i), b = 8 * (indices ? indices[i + 1] : i + 1), c = 8 * (indices ? indices[i + 2] : i + 2);
if (x < Math.min(v[a], v[b], v[c]) || x > Math.max(v[a], v[b], v[c]) || z < Math.min(v[a + 2], v[b + 2], v[c + 2]) || z > Math.max(v[a + 2], v[b + 2], v[c + 2])) continue;
const bx = v[b] - v[a], bz = v[b + 2] - v[a + 2], cx = v[c] - v[a], cz = v[c + 2] - v[a + 2], det = bx * cz - bz * cx; if (Math.abs(det) < 1e-9) continue;
const u = ((x - v[a]) * cz - (z - v[a + 2]) * cx) / det, s = (bx * (z - v[a + 2]) - bz * (x - v[a])) / det; if (u >= 0 && s >= 0 && u + s <= 1) top = Math.max(top, v[a + 1] + u * (v[b + 1] - v[a + 1]) + s * (v[c + 1] - v[a + 1])); }
return top; }
const pairs = [[[-200.105960, -154.281432, -.176790], [-200.176599, -154.243881, -.174764]], [[-184.088171, -172.286309, -.168039], [-184.159783, -172.253076, -.169604]],
[[-184.263070, -167.472425, -.523861], [-184.334216, -167.509007, -.518739]], [[-32.558235, -64.753167, -.126880], [-32.631897, -64.721960, -.133563]], [[-52.457460, -56.553428, -.393950], [-52.458556, -56.473435, -.395015]],
[[-56.527866, -62.060112, -.064930], [-56.605844, -62.077982, -.059868]], [[-35.482027, -58.693170, -.391101], [-35.500517, -58.769921, -.392885]], [[95.984482, -253.116806, -.113597], [95.910431, -253.144178, -.114853]],
[[74.926838, -260.891392, -.363935], [74.853081, -260.920054, -.359821]]]; const errors = []; for (const pair of pairs) for (const [x, z, original] of pair) {
const visible = rendered(x, z), feet = walker.surface(x, z), support = T.walkFloor(x, z);
if (Math.abs(visible - original) > .00003 || support == null || Math.abs(support - visible) > .0001 || Math.abs(feet - visible) > .0001) errors.push({ x, z, original, visible, support, feet }); }
const water = Y.CAMPUS.features.find(f => f.properties.pickId === 252); for (const id of [146, 276, 440]) { const f = C.frame(id), mid = f.L / 2;
const offBridge = [-1, 1].map(sign => f.point(mid, sign * 4, 0)).map(([x, , z]) => [x, z]).filter(q => Y.Footprints.inside(q, water.geometry)); assert.ok(offBridge.length);
for (const q of offBridge) { assert.equal(T.walkFloor(...q, true), null); assert.equal(walker.allowed(q), false); } }
assert.deepEqual(errors, []); }); }
// --- water392-lazy324 ---
{ const expected = ['d56948470751651347df270ad1fa8264301df8e69a1f875e14bc323bd32b4a0d', '2c4054eb4c087bc7d26f64a1516c8e743f50f0ee227cec23d57f6d7159e8f54e'];
const meshHash = g => crypto.createHash('sha256').update(Buffer.from(new Float32Array(g.v).buffer)).digest('hex'); function loadWater392() { const context = H.createContext();
H.loadScripts(context, ['math', 'geometry', 'data', 'core/builder-kit', 'footprints', 'architecture-v30', 'm2c2-bake-early']); const Y = context.YY, ribbon = Y.Geo.ribbon, audit = { calls: 0, failAt: 0 };
Y.Geo.ribbon = function (...args) { audit.calls++; if (audit.calls === audit.failAt) throw Error('injected ribbon failure'); return ribbon.apply(this, args); }; Y.Network = { build() {}, route() {}, routeEdges() {} };
const full = fs.readFileSync(process.env.PKU_WATER392_SOURCE || path.join(H.APP, 'src/m2c2-bake-late.js'), 'utf8'); const code = full.includes('// 8. water392-road316')
? full.slice(0, full.indexOf('// 1.')) + full.slice(full.indexOf('const clipEps='), full.indexOf('(function (){const plans=')) + full.slice(full.indexOf('// 8. water392-road316'), full.indexOf('// 9.')) + '})(YY);'
: full; vm.runInContext(code, context); return { Y, audit, roads: [243, 481].map(id => Y.CAMPUS.features.find(f => f.properties.pickId === id)) }; }
test('cached scene module loading skips road geometry; first use retains exact meshes and identity', () => { const { Y, audit, roads } = loadWater392(); assert.equal(audit.calls, 0);
const meshes = roads.map(f => Y.Water392Road316.roadGeometry(f)); assert.equal(audit.calls, 2); assert.deepEqual(meshes.map(meshHash), expected);
roads.forEach((f, i) => assert.equal(Y.Water392Road316.roadGeometry(f), meshes[i])); assert.equal(audit.calls, 2); });
test('first use retains module input snapshot after public path and width changes', () => { const { Y, roads } = loadWater392(); Y.Water392Road316.paths.west243[0][0] += 50; Y.Water392Road316.paths.branch481[0][1] -= 30;
roads.forEach(f => { f.properties.width += 3; }); assert.deepEqual(roads.map(f => meshHash(Y.Water392Road316.roadGeometry(f))), expected); });
test('failed pair initialization retries both roads and publishes no partial mesh', () => { const { Y, audit, roads } = loadWater392(); audit.failAt = 2;
assert.throws(() => Y.Water392Road316.roadGeometry(roads[0]), /injected ribbon failure/); assert.equal(audit.calls, 2);
const meshes = roads.map(f => Y.Water392Road316.roadGeometry(f)); assert.equal(audit.calls, 4); assert.deepEqual(meshes.map(meshHash), expected);
roads.forEach((f, i) => assert.equal(Y.Water392Road316.roadGeometry(f), meshes[i])); assert.equal(audit.calls, 4); }); }
// --- weiming-bank-return ---
{ const ctx = H.createContext(); H.loadScripts(ctx, ['data', 'math', 'geometry', 'footprints', 'm2c1-runtime-core']);
const Y = ctx.YY, T = Y.CampusTerrain, lake = Y.CAMPUS.features.find(f => f.properties.pickId === 252), ring = lake.geometry.coordinates[0];
for (const k of ['LangrunWestBank', 'CijiWillowBank', 'MinghePond', 'KangqiaoChannel']) delete Y[k]; T.configure(H.readJSON('data/campus-relief.json')); function gradedCaps() {
const source = Y.Geo.ribbon(ring, 1.1, .25), current = T.warp('water-edge', source).v, features = Y.CAMPUS.features; try { Y.CAMPUS.features = features.filter(f => f !== lake); return { original: T.warp('water-edge', source).v, current }; }
finally { Y.CAMPUS.features = features; } }
test('the five Weiming shoreline reaches retain their cap and close only its landward rim down to terrain', () => { const { original, current } = gradedCaps(); assert.deepEqual(current.subarray(0, original.length), original);
const add = current.subarray(original.length), groups = new Set(), ids = [27, 28, 29, 30, 31, 32, 33, 34, 35, 42, 43, 122, 123, 125], raw = Y.Geo.ribbon(ring, 1.1, .25).v;
const edges = ids.map(id => { const s = id * 48; return [id, raw[s], raw[s + 2], raw[s + 8], raw[s + 10]]; });
const segment = (x, z) => { for (const [id, a, b, c, d] of edges) { const dx = c - a, dz = d - b, t = ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz); if (t >= -.0001 && t <= 1.0001 && Math.hypot(x - a - dx * t, z - b - dz * t) < .0002) return id; } return null; };
assert.ok(add.length >= 4 * 48 && add.length % 24 === 0); for (let i = 0; i < add.length; i += 24) { const vx = [i, i + 8, i + 16], a = vx.map(j => add[j]), z = vx.map(j => add[j + 2]), y = vx.map(j => add[j + 1]);
const px = (a[0] + a[1] + a[2]) / 3, pz = (z[0] + z[1] + z[2]) / 3; assert.ok(!Y.Footprints.inside([px, pz], lake.geometry)); const id = segment(px, pz); assert.notEqual(id, null); groups.add(id); if (id >= 27 && id <= 35) {
const [start, end] = Y.CAMPUS.features.find(f => f.properties.pickId === 146).geometry.coordinates; for (let j = 0; j < 3; j++) assert.ok((end[0] - start[0]) * (z[j] - start[1]) - (end[1] - start[1]) * (a[j] - start[0]) > -.001); }
assert.ok(Math.abs((a[1] - a[0]) * (z[2] - z[0]) - (a[2] - a[0]) * (z[1] - z[0])) < .0002);
for (let j = 0; j < 3; j++) { const off = y[j] - T.height(a[j], z[j]); assert.ok(off >= -.0001 && off <= .2501); assert.ok(Math.abs(add[vx[j] + 4]) < 1e-6); } }
assert.deepEqual([...groups].sort((a, b) => a - b), ids); });
test('the bank closes the five pedestrian sightlines beneath the cap and leaves the eastern water view open', () => { const { original, current } = gradedCaps(), sides = current.subarray(original.length), M = Y.M;
const occludes = (eye, water) => { const dir = M.sub(water, eye); for (let i = 0; i < sides.length; i += 24) { const [a, b, c] = [i, i + 8, i + 16].map(j => sides.subarray(j, j + 3));
const e1 = M.sub(b, a), e2 = M.sub(c, a), p = M.cross(dir, e2), det = M.dot(e1, p); if (Math.abs(det) < 1e-8) continue; const s = M.sub(eye, a), q = M.cross(s, e1), u = M.dot(s, p) / det, v = M.dot(dir, q) / det, t = M.dot(e2, q) / det;
if (u >= 0 && v >= 0 && u + v <= 1 && t > 0 && t < 1) return true; }
return false; }; assert.ok(occludes([-55.071, 1.55101, -247.9176], [-56.37658, -.63, -238.98805])); assert.ok(occludes([-55.3932, 1.59406, -62.1401], [-50.39767, -.63, -68.97276]));
assert.ok(occludes([-235.16164, 1.4467, -177.76911], [-231.72141, -0.63, -184.78361])); assert.ok(occludes([-202.57372, 1.54676, -152.85479], [-198.28172, -0.63, -159.39006]));
assert.ok(occludes([-82.38515, 1.61989, -214.93847], [-74.55687, -0.63, -215.27891])); assert.equal(occludes([41.8576, 1.56997, -253.9986], [42.03876, -.63, -244.72818]), false); }); }
// --- weiming-bridge-banks ---
{ const ctx = H.createContext(); H.loadScripts(ctx, ['data', 'math', 'geometry', 'models', 'footprints', 'architecture-v30', 'landscape-v42', 'm2c2-bake-late', 'm2c1-runtime-core', 'm2c2-runtime-live-east', 'm2c2-runtime-offline-east']);
const Y = ctx.YY, T = Y.CampusTerrain, C = Y.WaterCrossingContact, W = Y.WeimingBridges310; T.configure(H.readJSON('data/campus-relief.json'));
const cells = new Map(), parts = new Map(), cell = (id, x, z) => id + '/' + Math.floor(x) + '/' + Math.floor(z); Y.WeimingBridgeBanks.emit({ add(key, mesh, matrix, colour, meta) { const v = mesh.v, id = meta[1]; parts.set(key, v);
for (let i = 0; i < v.length; i += 24) { const q = [0, 8, 16].map(j => v.slice(i + j, i + j + 3)), xs = q.map(p => p[0]), zs = q.map(p => p[2]);
for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) for (let z = Math.floor(Math.min(...zs)); z <= Math.max(...zs); z++) { const k = cell(id, x, z); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(q); } }
} }, T.height); function top(id, x, z) { let y = -Infinity; for (const [a, b, c] of cells.get(cell(id, x, z)) || []) {
const dx = x - a[0], dz = z - a[2], bx = b[0] - a[0], bz = b[2] - a[2], cx = c[0] - a[0], cz = c[2] - a[2], det = bx * cz - bz * cx; if (Math.abs(det) < 1e-9) continue; const u = (dx * cz - dz * cx) / det, v = (bx * dz - bz * dx) / det;
if (Math.min(u, v, 1 - u - v) >= -1e-7) y = Math.max(y, a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1])); }
return y; }
test('every original approach is solid under its visible top and all three water openings stay clear', () => { for (const id of [146, 276, 440]) { const frame = C.frame(id);
for (const s of [-2, 0, 2]) { const [x, , z] = frame.point(frame.L / 2, s, 0); assert.equal(top(id, x, z), -Infinity); }
for (const node of W.nodes.filter(n => n.bridge === id)) for (const p of node.plans) {
const fitted = C.fit('weiming310-approach-' + p.f.properties.pickId + '-' + p.segment, T.warp('site-walk-test-bridge', W.split(p.raw, p).top), T.height).v; for (let i = 0; i < fitted.length; i += 24) {
const a = [0, 1, 2].map(k => fitted[i + k]); for (let j = 0; j <= 4; j++) for (let k = 0; k <= 4 - j; k++) { const [x, y, z] = a.map((q, l) => q + (fitted[i + 8 + l] - q) * j / 4 + (fitted[i + 16 + l] - q) * k / 4);
const clearance = y - Math.max(top(id, x, z), T.height(x, z)); assert.ok(clearance > 0 && clearance < .081); } } } } });
test('only exposed bank triangles above the waterline can admit a walker', () => {
for (const [key, v] of parts) { const dry = key.endsWith('-dry'); for (let i = 1; i < v.length; i += 8) assert.ok(dry ? v[i] >= -.5950001 : v[i] <= -.5949999); }
const f = C.frame(440), [x, , z] = f.point(f.L + 1, -.8, 0); assert.ok(top(440, x, z) > -.10); assert.ok(Y.Footprints.inside([x, z], Y.CAMPUS.features.find(f => f.properties.pickId === 252).geometry)); }); }
// --- weiming-stone-crossings ---
{ const ctx = H.createContext(); H.loadScripts(ctx, ['data', 'math', 'geometry', 'footprints', 'm2c1-runtime-core', 'm2c2-runtime-live-east']);
const Y = ctx.YY, terrain = Y.CampusTerrain, structures = Y.WeimingStoneCrossings, contacts = Y.WaterCrossingContact; terrain.configure(H.readJSON('data/campus-relief.json')); const parts = new Map();
structures.emit({ add(key, mesh, matrix, colour, meta) { parts.set(key, { mesh, matrix, colour, meta }); } }, terrain.height); const localTriangles = (id, part) => {
const f = contacts.frame(id), v = parts.get('weiming-stone-' + id + '-' + part).mesh.v, tris = [];
for (let i = 0; i < v.length; i += 24) tris.push([0, 8, 16].map(j => { const [t, s] = f.local(v[i + j], v[i + j + 2]); return [t, v[i + j + 1], s]; })); return tris; }; const underside = (id, t) => { const floor = [];
for (const [a, b, c] of localTriangles(id, 'masonry')) { const det = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]); if (det < 1e-8) continue;
const u = ((t - a[0]) * (c[2] - a[2]) + a[2] * (c[0] - a[0])) / det, v = (-a[2] * (b[0] - a[0]) - (t - a[0]) * (b[2] - a[2])) / det;
if (u >= -1e-7 && v >= -1e-7 && u + v <= 1.0000001) floor.push(a[1] + (b[1] - a[1]) * u + (c[1] - a[1]) * v); }
return Math.min(...floor); };
test('the three fitted masonry openings have distinct real barrel sections', () => { for (const id of [146, 276, 440]) {
const f = contacts.frame(id), mid = f.L / 2, crown = underside(id, mid), h = contacts.deckHeight(id, mid, terrain.height), water = -.63; assert.ok(h - crown > .20 && h - crown < .40); assert.ok(underside(id, mid + 2.5) < water);
if (id === 146) { assert.equal(underside(id, mid + .70), crown); assert.ok(underside(id, mid + .95) < water); }
else { assert.ok(underside(id, mid + .6) < crown - .05); assert.ok(underside(id, mid + .6) > water + .45); } } });
test('submissions preserve bridge picking and leave the signed walking centreline free', () => { const footprints = structures.footprints(); assert.equal(footprints.length, 6); assert.equal(parts.size, 6);
for (const id of [146, 276, 440]) { const f = contacts.frame(id), walls = footprints.filter(item => item.id === id); for (const part of ['rail', 'masonry']) { const { meta, matrix, mesh } = parts.get('weiming-stone-' + id + '-' + part);
assert.equal(meta[1], id); assert.deepEqual(Array.from(matrix), Array.from(Y.M.identity())); assert.ok(mesh.v.every(Number.isFinite)); }
const vertices = localTriangles(id, 'rail').flat(); const highest = Math.max(...vertices.map(([t, y]) => y - contacts.deckHeight(id, t, terrain.height)));
assert.ok(id === 146 ? highest > .64 && highest < .70 : highest > 1.20 && highest < 1.37); const net = 2 * Math.min(...vertices.filter(([t, y]) => y - contacts.deckHeight(id, t, terrain.height) > .015).map(q => Math.abs(q[2])));
const range = { 146: [2.0, 2.2], 276: [2.29, 2.60], 440: [2.10, 2.50] }[id]; assert.ok(net >= range[0] && net <= range[1]);
for (const side of [-1, 1]) for (const [s, blocked] of [[0, false], [side * .60, false], [side * (f.width / 2 - .145), true]]) { const [x, , z] = f.point(f.L / 2, s, 0);
assert.equal(walls.some(item => Y.Footprints.inside([x, z], item.geometry)), blocked); } } }); }
// --- west-bridge-guides ---
{ const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry', 'm2c1-runtime-site', 'm2c1-runtime-core']); const Y = ctx.YY, T = Y.CampusTerrain, G = Y.BridgeGuides;
test('bridge guides clip the final sloping stone triangles to the width of the mapped route', () => { const a = [0, 0, -2], b = [0, 0, 2], c = [5, 1, 2], d = [5, 1, -2];
const mesh = { points: [...a, ...b, ...c, ...d], crossings: [0, 1, 2, 0, 2, 3] }; const graph = { edges: [{ source: 'way/835960151', id: 42, points: [[1, 0], [4, 0]] }, { source: 'unrelated', id: 11, points: [[1, 0], [4, 0]] }] };
const result = require('../tools/walk-guides-west.cjs').westBridgeGuides(graph, mesh); assert.deepEqual(Object.keys(result), ['42']); let area = 0; for (let i = 0; i < result[42].length; i += 9) {
const [p0, p1, p2] = [i, i + 3, i + 6].map(k => result[42].slice(k, k + 3)); for (const [x, y, z] of [p0, p1, p2]) { assert(x >= 1 && x <= 4 && Math.abs(z) <= .900001); assert(Math.abs(y - x / 5) < 1e-6); }
area += ((p1[2] - p0[2]) * (p2[0] - p0[0]) - (p1[0] - p0[0]) * (p2[2] - p0[2])) / 2; }
assert(Math.abs(area - 5.4) < 1e-6); T.registerDecks(null); assert.equal(G.fit('route-42-pond-ground-cut-6'), null); }); const scene = 'assets/runtime-v46/scene/';
test('the three prepared route strips cover their slabs from both banks at a 20 cm clearance', { skip: !present }, () => { const network = H.readJSON(scene + 'relief-effective.json').campus.network;
const walkways = H.readJSON(packet); assert(Object.keys(walkways.bridgeGuides || {}).length >= 3); T.registerDecks(walkways);
for (const id of network.edges.filter(e => ['way/835960151', 'way/970687416', 'way/1192032408'].includes(e.source)).map(e => e.id)) { assert(walkways.bridgeGuides[id]);
const { points: [a, b], length } = network.edges[id], dx = (b[0] - a[0]) / length, dz = (b[1] - a[1]) / length; const mesh = G.fit('route-' + id + '-pond-ground-cut-16').v; for (const side of [-.84, 0, .84]) for (let i = 0; i < 50; i++) {
const t = length * (i + .5) / 50, x = a[0] + t * dx - side * dz, z = a[1] + t * dz + side * dx; const floor = T.walkFloor(x, z, true); assert.notEqual(floor, null); assert(Math.abs(G.floor(id, x, z) - floor) < .00002);
const height = triTop(mesh, x, z, -1e-6) ?? -Infinity; assert(Math.abs(height - floor - .20) < .00002); } }
T.registerDecks(null); assert.equal(G.floor(42, 0, 0), null); }); }
// --- west-fish-bank-contact ---
{ const { env, Y, T } = H.loadWalkEnv(['m2c1-runtime-landmarks']); if (present) T.registerDecks(H.readJSON(packet)); const road = [-160.60957, -112.32457], shore = [-153.16180, -129.21696], dryTip = [-149.7, -130.8];
const makeWalker = p => { const graph = { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: [road, shore], w: 2 }] }; const w = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: graph });
assert(w.enterNearby(p)); assert(Math.hypot(w.position[0] - p[0], w.position[1] - p[1]) < .001); return w; }; const move = (w, p) => {
const dx = p[0] - w.position[0], dz = p[1] - w.position[1], distance = Math.hypot(dx, dz), n = Math.ceil(distance / .026); w.yaw = Math.atan2(dx, -dz); for (let i = 0; i < n; i++) w.move(1, 0, distance / n / 2.1);
return Math.hypot(p[0] - w.position[0], p[1] - w.position[1]); };
test('the dry landward fish-bank soil carries feet below the height of adjacent water', { skip: !present }, () => { const w = makeWalker(shore); for (const [x, z, y] of [[-153, -137.4, -.65203112], [-151.6, -137.4, -.59512452]]) {
assert(w.allowed([x, z])); assert.equal(T.walkFloor(x, z, true), null); assert(Math.abs(T.walkFloor(x, z) - y) < .001); assert(Math.abs(w.surface(x, z) - y) < .001); } });
test('visitors can return to path 103 from the exposed shore and cannot continue into the lake', { skip: !present }, () => { const w = makeWalker(road), p = [road, shore, [-151.4, -129.45], [-150.7, -130.3], [-150.2, -130.6], dryTip];
for (const pt of [...p.slice(1), ...p.slice(0, -1).reverse()]) assert(move(w, pt) < .001); const u = makeWalker(shore); for (const pt of p.slice(2)) assert(move(u, pt) < .001);
for (const wet of [[-149.8, -129.4], [-148.4, -130.2], [-148.6, -129.8], [-149, -129]]) { assert.equal(T.walkFloor(...wet), null); assert.equal(u.allowed(wet), false); }
assert(Math.abs(T.walkFloor(-149, -130.4) + .61912522) < .001); assert.equal(u.allowed([-149, -130.4]), false); assert(move(u, [-148.4, -130.2]) > .10); assert(u.allowed(u.position)); });
test('the inlet opposite the fish exposes the original ground and joins both ends of the lake ribbon', () => { const ring = Y.CAMPUS.features.find(f => f.properties.pickId === 252).geometry.coordinates[0];
const tip = ring.findIndex(([x, z]) => Math.hypot(x + 132.615, z + 146.810) < .02); assert(tip >= 2); const original = Y.Geo.ribbon(ring.slice(tip - 3, tip + 4), 1.1, .25), row = new Float32Array(28); row.set(Y.M.identity()); row[20] = 10;
const opened = Y.WestLakeFish.fit('water-edge', row, original).geometry; const before = T.warp('water-edge', original).v, after = T.warp('water-edge', opened).v;
let soil; Y.WestLakeFish.emit({ add(key, g) { if (key === 'site-verge-west-fish-soil') soil = T.warp(key, g).v; } }); for (const [x, z] of [[-135.1675, -146.4286], [-133.7741, -146.5391], [-132.1109, -146.8349]]) {
const rim = triTop(before, x, z); assert(rim !== null); assert(Math.abs(rim - T.height(x, z) - .25) < .001); assert.equal(triTop(after, x, z), null); assert.equal(triTop(soil, x, z), null); }
for (const end of [tip - 1, tip + 1]) { const p = ring[end], prev = ring[end - 1], next = ring[end + 1], t = Y.M.norm([next[0] - prev[0], next[1] - prev[1]]); const toward = Y.M.norm([ring[tip][0] - p[0], ring[tip][1] - p[1]]);
for (const side of [-.54, -.36, 0, .36, .54]) { const x = p[0] - t[1] * side, z = p[1] + t[0] * side; const rim = triTop(after, x - .0005 * toward[0], z - .0005 * toward[1]);
const earth = triTop(soil, x + .0005 * toward[0], z + .0005 * toward[1]); assert(rim !== null && earth !== null); assert(Math.abs(earth - rim) < .001); const tx = x + 1.28 * toward[0], tz = z + 1.28 * toward[1], toe = triTop(soil, tx, tz);
assert(toe !== null && toe < T.height(tx, tz) + .035); } } });
test('the mapped lake and the added water meet along the rays that formerly saw the undersides of the shore stones', () => {
const lake = Y.CAMPUS.features.find(f => f.properties.pickId === 252), ring = lake.geometry.coordinates[0], row = new Float32Array(28); row.set(Y.M.identity()); row[20] = 4; row[21] = 252;
const original = Y.Footprints.surface(lake.geometry, .5), wet = Y.WestLakeFish.fit('water-252', row, original).geometry.v; assert.deepEqual(wet.slice(0, original.v.length), new Float32Array(original.v));
const added = wet.subarray(original.v.length), outline = Y.FishInletWater.outline(ring); for (const p of [[-148.8133, -129.8807], [-148.8953, -129.5567], [-148.937, -129.3323], [-149.8, -129.4]]) {
assert.equal(Y.Footprints.insideRing(p, ring), false); assert(Y.Footprints.insideRing(p, outline)); assert(Math.abs(triTop(added, ...p) - .5) < .000001); }
for (const p of [shore, dryTip, [-149, -130.4]]) { assert.equal(Y.Footprints.insideRing(p, outline), false); assert.equal(triTop(added, ...p), null); } });
test('both sides of every added shoreline edge straddle the modeled water surface on the existing bed', () => { const beds = [], datum = T.objectHeight(252, 0, 0), level = .5 + datum; Y.WestLakeFish.emit({ add(key, g, m) {
if (key === 'site-verge-west-fish-soil' || key === 'site-verge-west-fish-stones') { beds.push(T.warp(key, g).v); return; }
if (!['west-fish-bank-earth', 'west-fish-bank-ledges', 'west-fish-bank-cobbles'].includes(key)) return; const v = new Float32Array(g.v);
for (let i = 0; i < v.length; i += 8) { const p = Y.M.apply(m, [v[i], v[i + 1], v[i + 2], 1]); v[i] = p[0]; v[i + 1] = p[1] + datum; v[i + 2] = p[2]; }
beds.push(v); } }); assert.equal(beds.length, 5); const height = (x, z) => Math.max(T.height(x, z) + .035, ...beds.map(v => triTop(v, x, z) ?? -Infinity));
for (const ring of Y.FishInletWater.polygons) for (let i = 1; i < ring.length - 1; i++) { const a = ring[i - 1], b = ring[i], x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2;
const dx = b[0] - a[0], dz = b[1] - a[1], scale = .002 / Math.hypot(dx, dz); const left = height(x - dz * scale, z + dx * scale), right = height(x + dz * scale, z - dx * scale);
assert(Math.min(left, right) <= level && Math.max(left, right) >= level); } }); const sha = b => crypto.createHash('sha256').update(b).digest('hex'); function bakedSurface(file) {
const dir = path.dirname(file), scene = JSON.parse(fs.readFileSync(file)), cache = new Map(); function bytes(ref) { const chunk = scene.chunks[ref.chunk]; let data = cache.get(ref.chunk); if (!data) {
const unpacked = zlib.gunzipSync(fs.readFileSync(path.join(dir, chunk.file))); data = unpacked;
if (chunk.shuffle) { data = Buffer.allocUnsafe(unpacked.length); let s = 0; for (let lane = 0; lane < chunk.shuffle; lane++) for (let i = lane; i < data.length; i += chunk.shuffle) data[i] = unpacked[s++]; }
assert.equal(sha(data), chunk.sha256); cache.set(ref.chunk, data); }
return data.subarray(ref.offset, ref.offset + ref.length * 4); }
return key => { const bucket = scene.buckets.find(b => b.key === key); assert(bucket, key); const mesh = scene.meshes[bucket.mesh]; assert.equal(mesh.vertexCount % 3, 0); const unique = bytes(mesh.buffer); let stream = unique;
if (mesh.indices) { const idx = bytes(mesh.indices), wide = mesh.indexType === 'uint32'; stream = Buffer.alloc(mesh.vertexCount * 32);
for (let i = 0; i < mesh.vertexCount; i++) { const n = wide ? idx.readUInt32LE(i * 4) : idx.readUInt16LE(i * 2); unique.copy(stream, i * 32, n * 32, (n + 1) * 32); } }
assert.equal(sha(stream), mesh.hash); return { mesh, stream, rows: bytes(bucket.data) }; }; }
test('the baked lake retains every ordered parent corner and its reflection bounds', t => { const dir = path.join(H.APP, 'assets/runtime-v46/scene'), source = path.join(dir, 'manifest.json'), fitted = path.join(dir, 'site-effective.json');
if (!fs.existsSync(source) || !fs.existsSync(fitted)) return t.skip('prepared scene assets unavailable'); const old = bakedSurface(source)('water-252'), next = bakedSurface(fitted)('water-252');
assert(old.mesh.indices); assert(next.mesh.vertexCount > old.mesh.vertexCount); assert.equal(sha(next.stream.subarray(0, old.stream.length)), old.mesh.hash); assert.deepEqual(next.mesh.waterBounds, old.mesh.waterBounds);
let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = old.mesh.vertexCount; i < next.mesh.vertexCount; i++) {
const x = next.stream.readFloatLE(i * 32), y = next.stream.readFloatLE(i * 32 + 4), z = next.stream.readFloatLE(i * 32 + 8); assert.equal(y, .5); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
assert(x0 > -152 && x1 < -148 && z0 > -132 && z1 < -124); });
test('the west bridge cap carries feet across its rounded fan seam without raising the shore below or admitting open water', { skip: !present }, () => { const feature = id => Y.CAMPUS.features.find(f => f.properties.id === id);
const bridge = feature('way/272351545').geometry.coordinates, approach = feature('way/272351547').geometry.coordinates; const join = bridge.at(-1), dx = bridge[0][0] - join[0], dz = bridge[0][1] - join[1], len = Math.hypot(dx, dz);
const unit = [dx / len, dz / len], point = (along, across) => [join[0] + unit[0] * along - unit[1] * across, join[1] + unit[1] * along + unit[0] * across]; assert.deepEqual(approach[0], join);
const network = { nodes: [{}, {}, {}], edges: [{ id: 0, a: 0, b: 1, w: 2, points: bridge }, { id: 1, a: 1, b: 2, w: 2, points: approach }] };
const bridgeWalker = p => { const walking = Y.WalkNetwork.createWalker(Y.CAMPUS, { network }); assert(walking.enter(p)); assert(Math.hypot(walking.position[0] - p[0], walking.position[1] - p[1]) < .000001); return walking; };
const load = bakedSurface(path.join(H.APP, 'assets/runtime-v46/scene/relief-effective.json')); const rendered = key => { const { stream, rows } = load(key); assert.equal(rows.length, 28 * 4);
const matrix = Array.from({ length: 16 }, (_, i) => rows.readFloatLE(i * 4)), world = new Float32Array(stream.length / 4);
for (let i = 0; i < world.length; i += 8) world.set(Y.M.apply(matrix, [stream.readFloatLE(i * 4), stream.readFloatLE((i + 1) * 4), stream.readFloatLE((i + 2) * 4), 1]).slice(0, 3), i); return (x, z) => triTop(world, x, z); };
const caps = ['weiming310-deck-146', 'weiming310-joint-146-1', 'weiming310-approach-147-0'].map(rendered); const bank = rendered('weiming-bridge-bank-146-earth-dry'), lake = rendered('water-252');
const capTop = (x, z) => Math.max(...caps.map(cap => cap(x, z) ?? -Infinity)); const w = bridgeWalker(join); for (const [x, z] of [join, [-196.28700956, -156.00360200], [-196.09004220, -155.89694694]]) {
const sides = [-1, 1].map(k => capTop(x + unit[0] * k * .00006, z + unit[1] * k * .00006)); assert(sides.every(Number.isFinite)); const top = (sides[0] + sides[1]) / 2; assert(Math.abs(w.surface(x, z) - top) < .00001);
const lower = bank(x, z); assert(Number.isFinite(lower) && lower < top - .01); assert(Math.abs(w.surface(x, z, top - .01) - lower) < .00001); }
const dry = point(3, 1.2), dryTop = bank(...dry); assert(Number.isFinite(dryTop) && dryTop > lake(...dry)); assert(w.allowed(dry)); assert(Math.abs(w.surface(...dry) - dryTop) < .00001); const water = point(3, 3.5);
assert(Number.isFinite(lake(...water))); assert.equal(bank(...water), null); assert.equal(T.walkFloor(...water, true), null); assert.equal(w.allowed(water), false); for (const destination of [bridge[0], approach[1]]) {
const len0 = Math.hypot(destination[0] - join[0], destination[1] - join[1]); const pts = Array.from({ length: 17 }, (_, i) => join.map((v, k) => v + (destination[k] - v) * i * .16 / len0));
for (const route of [pts, pts.slice().reverse()]) { const moving = bridgeWalker(route[0]); for (const p of route.slice(1)) { const prev = moving.position.slice(), oldH = moving.supportHeight(); assert(moving.tryStep(p));
const h = moving.supportHeight(), atJoin = Math.hypot(p[0] - join[0], p[1] - join[1]) < .000001; const top = atJoin ? capTop(p[0] + unit[0] * .00006, p[1] + unit[1] * .00006) : capTop(...p);
assert(Number.isFinite(top) && Math.abs(h - top) < .00001); if (atJoin || Math.hypot(prev[0] - join[0], prev[1] - join[1]) < .000001) assert(Math.abs(h - oldH) < .04); } } } }); }
// --- west-fish-reeds & west-lake-fish ---
{ const scope = H.createContext(); H.loadScripts(scope, ['data', 'math', 'geometry', 'visibility', 'west-lake-fish']); const Y = scope.YY, M = Y.M, fish = Y.WestLakeFish;
const source = H.readSrc('site-fabric'), start = source.indexOf('function emitNorthBankReeds('), end = source.indexOf('function emitBoyaPaving(', start); assert(start >= 0 && end > start);
const native = vm.runInContext('(()=>{const Y=YY,G=Y.Geo,M=Y.M;' + source.slice(start, end) + ';return emitNorthBankReeds})()', scope)({ add() {} }); const parts = new Map();
fish.emit({ add(k, g, m, c, p) { if (!parts.has(k)) parts.set(k, []); parts.get(k).push({ g, m, p }); } }, native); const world = (part, i) => M.apply(part.m, [...part.g.v.slice(i, i + 3), 1]);
const triangles = k => { const p = parts.get(k)[0], v = p.g.v, tris = []; for (let i = 0; i < v.length; i += 24) tris.push([world(p, i), world(p, i + 8), world(p, i + 16)]); return tris; }; const floorAt = (x, z, tris) => {
let y = -Infinity; for (const [a, b, c] of tris) { const u = M.sub(b, a), v = M.sub(c, a), det = u[0] * v[2] - u[2] * v[0]; if (Math.abs(det) < 1e-8) continue;
const t = ((x - a[0]) * v[2] - (z - a[2]) * v[0]) / det, r = (u[0] * (z - a[2]) - u[2] * (x - a[0])) / det; if (t >= -1e-5 && r >= -1e-5 && t + r <= 1.00001) y = Math.max(y, a[1] + t * u[1] + r * v[1]); }
return y; }; const fPt = [-141.7618, -136.41696], toFish = [11.4, -7.2], fLen = Math.hypot(...toFish); const offset = (x, z) => (-(x - fPt[0]) * toFish[1] + (z - fPt[1]) * toFish[0]) / fLen;
test('Two reed stands share the existing detailed reed mesh, root in exposed soil, and clear the view from the walking approach', () => {
const culms = parts.get('west-fish-reed-culms'), soil = triangles('west-fish-bank-earth'), rock = triangles('west-fish-bank-ledges').concat(triangles('west-fish-bank-cobbles'));
assert.equal(culms.length, 2); assert.equal(parts.get('west-fish-bank-grass-0').length + parts.get('west-fish-bank-grass-1').length, 16); for (const part of culms) {
assert.equal(part.g.plantSeasons, 7); assert.strictEqual(part.g.v, native[1].v); assert.equal(part.p[1], 252); let max = -Infinity; const basal = new Map(); for (let i = 0; i < part.g.v.length; i += 8) {
const [x, y, z] = world(part, i); assert(offset(x, z) < -.78); assert(Math.hypot(x - fPt[0], z - fPt[1]) > 5.8); if (part.g.v[i + 1] === -.5 && part.g.v[i + 7] === -12) basal.set(x + ',' + z, [x, y, z]); max = Math.max(max, y); }
assert.equal(basal.size, 30); assert(max > 1.55 && max < 2.23); for (const [x, y, z] of basal.values()) { const h = floorAt(x, z, soil); assert(h > .5); assert(h - y > .006 && h - y < .045); assert(floorAt(x, z, rock) < h + .015); } } });
test('Winter retains low broken and bent straw rooted on the same headland', () => { const part = parts.get('west-fish-reed-winter-straw')[0], soil = triangles('west-fish-bank-earth');
assert.equal(part.g.plantSeasons, 8); assert.equal(part.p[2], 0); const rootHeight = []; for (let i = 0; i < part.g.v.length; i += 8) { const [x, y, z] = world(part, i), h = floorAt(x, z, soil); assert(Number.isFinite(h));
rootHeight.push(y - h); assert(Math.hypot(x - fPt[0], z - fPt[1]) > 5.8); }
assert(Math.max(...rootHeight) < .48); assert(Math.min(...rootHeight) > -.04); assert(rootHeight.some(h => h < 0) && rootHeight.some(h => h > .14)); });
const record = (material, id) => { const row = new Float32Array(28); row.set(Y.M.identity()); row[20] = material; row[21] = id; return row; };
test('mouth rim is 42 cm wide and its independent bore has a floor below the lip', () => { const geometry = fish.fit('v10-fish-open-mouth', record(22, 1102), null).geometry; assert.ok(geometry.v instanceof Float32Array);
assert.ok(fish.fit('v10-fish-shore-rock', record(22, 1102), null).geometry.v instanceof Float32Array); const rim = [], floor = []; for (let i = 0; i < geometry.v.length; i += 8) {
const [x, y, z, nx, ny, nz, u, v] = geometry.v.slice(i, i + 8); assert.ok([x, y, z, nx, ny, nz, u, v].every(Number.isFinite)); assert.ok(Math.abs(Math.hypot(nx, ny, nz) - 1) < .0001); assert.ok(Math.abs(v - y - .03) < .000001);
if (Math.abs(x + .604) < .00001 && Math.abs(y - .63484) < .00001) rim.push(z); if (Math.abs(x + .591) < .00001 && Math.abs(z) < .00001) floor.push(y); }
assert.ok(Math.abs(Math.max(...rim) - Math.min(...rim) - .42) < .00001); assert.ok(floor.some(y => y < .27)); assert.equal(fish.fit('v10-fish-open-mouth', record(22, 92), null), null); });
test('the original lake ribbon is opened at the western bend and other shorelines remain exact', () => { const lake = Y.CAMPUS.features.find(f => f.properties.pickId === 252), ring = lake.geometry.coordinates[0];
const old = Y.Geo.ribbon(ring, 1.1, .25, false), other = Y.Geo.ribbon([[1000, 1200], [1020, 1220]], 1.1, .25, false); const v = new Float32Array([...old.v, ...other.v]), out = fish.fit('water-edge', record(10, 0), { v }).geometry.v;
const [x, z] = ring.reduce((a, b) => Math.hypot(a[0] + 141.7618, a[1] + 136.41696) < Math.hypot(b[0] + 141.7618, b[1] + 136.41696) ? a : b);
const nearCorner = array => { let count = 0; for (let i = 0; i < array.length; i += 8) if (Math.hypot(array[i] - x, array[i + 2] - z) < .56) count++; return count; }; assert.ok(nearCorner(v) > 0); assert.equal(nearCorner(out), 0);
assert.deepEqual(out.slice(-other.v.length), new Float32Array(other.v)); const strokes = new Float32Array([...record(22, 1102), ...record(22, 195), ...record(22, 1102), ...record(22, 45)]);
const rows = fish.fit('cyl8_1', strokes, other); assert.equal(rows.count, 2); assert.deepEqual([rows.data[21], rows.data[49]], [195, 45]); }); }
// --- west-shore-footpath & west-shore-litter ---
{ const c = H.createContext(); H.loadScripts(c, ['data', 'math', 'geometry', 'visibility', 'm2c1-runtime-core', 'm2c2-runtime-offline-west']); const Y = c.YY, W = Y.WestShoreFootpath, T = Y.CampusTerrain;
T.configure(H.readJSON('data/campus-relief.json')); const f = Y.CAMPUS.features.find(f => f.properties.pickId === 687), line = f.geometry.coordinates; const ribbon = Float32Array.from(Y.Geo.ribbon(line, f.properties.width, .12).v);
const original = ribbon.subarray(6 * 48, 9 * 48), rows = new Float32Array(28); rows[20] = 7; const rendered = new Map(); W.emit({ add(k, g, m, tint, meta) { rendered.set(k, { g, tint, meta }); } });
const area = v => { let s = 0; for (let i = 0; i < v.length; i += 24) s += Math.abs((v[i + 8] - v[i]) * (v[i + 18] - v[i + 2]) - (v[i + 10] - v[i + 2]) * (v[i + 16] - v[i])) / 2; return s; }; const tops = (v, x, z) => { const h = [];
for (let i = 0; i < v.length; i += 24) { const ax = v[i + 8] - v[i], az = v[i + 10] - v[i + 2], bx = v[i + 16] - v[i], bz = v[i + 18] - v[i + 2], det = ax * bz - az * bx;
const s = ((x - v[i]) * bz - (z - v[i + 2]) * bx) / det, t = (ax * (z - v[i + 2]) - az * (x - v[i])) / det; if (Math.min(s, t, 1 - s - t) >= -1e-8) h.push(v[i + 1] + s * (v[i + 9] - v[i + 1]) + t * (v[i + 17] - v[i + 1])); }
return h; };
test('only the six witnessed ribbon faces leave the common footway batch', () => { const geometry = { v: ribbon, detailWidth: 0 }, spatial = new Float32Array(5), fit = W.fit(W.sourceKey, rows, spatial, geometry);
assert.deepEqual(Array.from(fit.removedTriangles), [12, 13, 14, 15, 16, 17]); assert.deepEqual(fit.geometry.v, Float32Array.from([...ribbon.slice(0, 6 * 48), ...ribbon.slice(9 * 48)]));
assert.deepEqual(W.fit(W.sourceKey, rows, spatial, { v: Array.from(ribbon) }).geometry.v, fit.geometry.v); assert.equal(fit.data, rows); assert.equal(fit.spatial, spatial);
assert.equal(W.fit(W.sourceKey, rows, spatial, fit.geometry), null); assert.equal(W.fit('roads-pond-ground-cut-5', rows, spatial, geometry), null); const raised = ribbon.slice(); for (let i = 1; i < raised.length; i += 8) raised[i] += .1;
assert.equal(W.fit(W.sourceKey, rows, spatial, { v: raised }), null); });
test('cross flags, pebble shoulders and narrow edging partition the same sloping surface', () => { assert.equal(rendered.size, 3); assert.ok(Math.abs([...rendered.values()].reduce((n, p) => n + area(p.g.v), 0) - area(original)) < 1e-8);
const flag = rendered.get('site-walk-west-shore-flags').g.v; const fraction = Math.hypot(flag[16] - flag[8], flag[18] - flag[10]) / f.properties.width; assert.ok(fraction > .475 && fraction < .525);
const base = T.warp(W.sourceKey, { v: original }).v, parts = [...rendered].map(([key, { g, meta }]) => { assert.equal(meta[1], 687); assert.equal(meta[0], key.endsWith('pebbles') ? 55 : 21); return T.warp(key, g).v; });
for (let n = 6; n < 9; n++) { const a = line[n], b = line[n + 1], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz); for (let along = .022; along < len - .03; along += .168) for (let d = -.917; d <= .92; d += .129) {
const x = a[0] + (dx * along - dz * d) / len, z = a[1] + (dz * along + dx * d) / len, h = tops(base, x, z); if (!h.length) continue;
const top = parts.flatMap(v => tops(v, x, z)); assert.equal(top.length, 1); assert.ok(Math.abs(top[0] - h[0]) < .00005); } } });
test('only the two witnessed pebble beds request the full pebble program', () => { const context = H.createContext({ YY: { M: {}, Visibility: { prepareSingle() {} } } }); H.loadScripts(context, ['material-detail', 'engine']);
const e = Object.create(context.YY.Engine.prototype); for (const [material, owner, plain] of [[55, 154, false], [55, 687, false], [55, 686, true], [21, 687, true]]) { const data = new Float32Array(28); data[20] = material; data[21] = owner;
const bucket = { data, count: 1, uniformMaterial: material, materials: new Set([material]), vertexCount: 3, resource: {} }; e.compileBucket(bucket, {}); assert.equal(bucket.primaryOpaque, plain); } });
test('soil margins follow the three mapped sections of the photographed two-metre path', () => { const body = H.readSrc('material-detail').split('void westShoreSoil(')[1].split('\n}')[0];
const points = Array.from(body.matchAll(/\b[abcd]=vec2\(([-.\d]+),([-.\d]+)\)/g), m => [+m[1], +m[2]]); assert.deepEqual(points, Array.from(line.slice(6, 10), p => Array.from(p))); assert.equal(f.properties.width, 2); });
const litterGroups = new Map(); Y.WestShoreLitter.emit({ add(key, g, m, color, meta) { if (!litterGroups.has(key)) litterGroups.set(key, { mesh: g, items: [] }); assert.equal(litterGroups.get(key).mesh, g);
litterGroups.get(key).items.push(Float32Array.from([...m, ...Y.M.color(color), 1, ...meta, 0, 0, 1, 1])); } }, T); const walkLine = line.slice(6, 10); const distanceToWalk = (x, z) => Math.min(...walkLine.slice(1).map(([endX, endZ], i) => {
const [a, b] = walkLine[i], dx = endX - a, dz = endZ - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a - t * dx, z - b - t * dz); }));
test('autumn litter uses two shared supported leaf shapes and the projected detail gate', () => { assert.equal(litterGroups.size, 3); let onPaving = 0; for (const [name, count] of [['willow', 455], ['broad', 238]]) {
const { mesh, items } = litterGroups.get('west-shore-litter-' + name); assert.equal(mesh.plantSeasons, 4); assert.equal(mesh.v.length / 24, 6); assert.equal(items.length, count); for (const row of items) {
assert.equal(row[20], 38); assert.equal(row[21], 0); const x = row[12], z = row[14], h = row[13]; assert.ok(h >= .03699 && h < .045 || h >= .12199 && h < .13); if (h > .1) onPaving++; assert.ok(distanceToWalk(x, z) < 2.72);
const size = Y.Visibility.prepare(row, mesh)[4]; assert.ok(size > .008 && size < .054); } }
assert.equal(onPaving, 23); });
test('two unlit square posts are upright in all seasons and clear the walking ribbon', () => { const { mesh, items } = litterGroups.get('west-shore-low-posts'); assert.equal(items.length, 2); assert.equal(mesh.plantSeasons || 0, 0);
const expected = [[-139.796, -181.576], [-132.893, -187.646]]; for (const [i, row] of items.entries()) { assert.equal(row[20], 38); assert.equal(row[21], 0);
assert.ok(Math.abs(row[12] - expected[i][0]) < .00001 && Math.abs(row[14] - expected[i][1]) < .00001); assert.ok(Math.abs(row[5] - .75) < .00001 && Math.abs(row[13] - row[5] / 2 - .035) < .00001);
assert.equal(row[1], 0); assert.equal(row[9], 0); const width = Math.hypot(row[0], row[2]), depth = Math.hypot(row[8], row[10]); assert.ok(Math.abs(width - .112) < .00001 && Math.abs(depth - .127) < .00001);
assert.ok(distanceToWalk(row[12], row[14]) - Math.hypot(width, depth) / 2 > 1.25); } }); }
// --- willow-west-shore ---
{ const ctx = H.createContext();
H.loadScripts(ctx, ['data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-adapters', 'visibility', 'architecture-v30', 'landscape-v42', 'm2c2-bake-water', 'm2c1-runtime-core', 'm2c1-runtime-site', 'm2c2-runtime-offline-west', 'site-fabric']);
const Y = ctx.YY, S = Y.SiteFabric, F = Y.Footprints, T = Y.CampusTerrain, fit = H.readJSON('data/site-survey.json'); const sources = fit.willowRoots.filter(r => [800011, 800422].includes(r[0]));
const subjects = [[800249, -197.28434303155728, -147.23113510295565, 15.25], [850252, -193, -173, 18]]; const rows = [...subjects, ...sources].map(([id, x, z, height]) => ({ id, point: [x, z], height }));
const lake = Y.CAMPUS.features.find(f => f.properties.pickId === 252); const routes = Y.CAMPUS.features.filter(f => f.properties.kind === 'road' && f.geometry.type === 'LineString').flatMap(f => { const pts = f.geometry.coordinates;
return pts.slice(1).map((b, i) => ({ a: pts[i], b, r: f.properties.width / 2 + .35 })).filter(s => [s.a, s.b].some(([x, z]) => x > -235 && x < -150 && z > -200 && z < -120)); });
S.configure({ willows: rows.map(t => t.id), willowRoots: sources, court: fit.court, roofFactors: [], pavements: [], stepRuns: [], curbs: [] }, {}); T.configure(H.readJSON('data/campus-relief.json')); const native = new Map();
H.isolateSiteEmit(Y, ['CijiWillowBank', 'WillowWestShore'], () => S.emit({ add(key, geometry, matrix, col, meta) { if (!key.startsWith('site-willow-')) return;
const parts = native.get(meta[1]) || []; parts.push({ key, geometry, matrix, colour: col }); native.set(meta[1], parts); } }, rows, [])); Y.CAMPUS.features = Y.CAMPUS.features.filter(f => f === lake || f.properties.id === 'precinct/531');
test('the two stone-bank willows reuse complete existing three-tier trees about their original collars', () => { const desc = S.treesWithForms(rows); for (const [id, donor] of [[800249, 800422], [850252, 800011]]) {
const target = native.get(id), original = native.get(donor), row = rows.find(t => t.id === id), registered = desc.find(t => t.id === id); assert.equal(target.length, 3); assert.deepEqual(target.map(t => t.key), original.map(t => t.key));
assert.ok(target.every((t, i) => t.geometry === original[i].geometry && t.geometry.qualityLods.length === 2)); assert.deepEqual(registered.point, row.point); assert.equal(registered.height, row.height);
assert.equal(registered.type, 'willow'); assert.ok(registered.crownRadius > 15); for (const { matrix: m } of target) { assert.equal(m[12], Math.fround(row.point[0])); assert.equal(m[14], Math.fround(row.point[1]));
assert.equal(m[13], Math.fround(Y.Landscape42.elevation(...row.point))); assert.equal(m[5], row.height); } } });
test('only the autumn foliage of the two inlet willows uses the observed inner and outer colours', () => { for (const [id] of subjects) { const foliage = native.get(id).filter(part => !part.key.endsWith('-wood'));
assert.deepEqual(foliage.map(part => part.colour), ['#6a874d', '#809b59']); }
const renderer = H.readSrc('core/shaders'), guard = 'if(vId==800249.||vId==850252.)'; assert.equal(renderer.split(guard).length, 2);
const autumn = renderer.split('if(mat==45.){if(uSeason>1.5&&uSeason<2.5){')[1].split('if(vId==800011.)')[0]; assert.ok(autumn.indexOf('if(form==6.)') >= 0 && autumn.indexOf(guard) > autumn.indexOf('if(form==6.)'));
const inlet = autumn.split(guard)[1].split('}')[0]; for (const rgb of ['101.,116.,73.', '146.,146.,80.', '106.,120.,80.', '141.,145.,84.', '106.,135.,77.', '128.,155.,89.']) assert.ok(inlet.includes('vec3(' + rgb + ')'));
assert.ok(inlet.includes('inner=vColor.b<72./255.')); const crownRamp = renderer.match(/vColor\.rgb\*=mix\(vec3\([^,]+,[^,]+,([.\d]+)\),vec3\([^,]+,[^,]+,([.\d]+)\),crown\)/);
assert.ok(crownRamp); const endpoints = crownRamp.slice(1).map(Number); assert.ok(77 * Math.max(...endpoints) < 72 && 89 * Math.min(...endpoints) > 72); });
test('water-facing ends span several heights while all three detail levels clear the adjacent walking strip', () => { const water = T.objectHeight(252, ...lake.properties.centre) + .5; for (const [id] of subjects) {
const part = native.get(id).find(p => p.key.endsWith('-light')), m = part.matrix, ground = T.objectHeight(id, m[12], m[14]); for (const layer of [part.geometry, ...part.geometry.qualityLods]) { const wet = [], dry = [], v = layer.v;
for (let i = 0; i < v.length; i += 8) { if (v[i + 7] !== -7) continue; const [x, y, z] = Y.M.apply(m, [v[i], v[i + 1], v[i + 2], 1]), p = [x, z]; if (F.inside(p, lake.geometry)) wet.push(ground + y - water);
if (routes.some(({ a, b, r }) => F.distSegment(p, a, b) < r)) dry.push(ground + y - T.ground(x, z)); }
assert.ok(wet.length > 10); assert.ok(Math.min(...wet) > .03 && Math.min(...wet) < .65); assert.ok(Math.max(...wet) - Math.min(...wet) > 1.2); assert.ok(dry.length > 0 && Math.min(...dry) > 2.05); } } });
test('the prepared visibility sphere encloses each branch and leaf in all three detail levels', () => { for (const [id] of subjects) for (const part of native.get(id)) { const row = new Float32Array(28); row.set(part.matrix);
const [x, y, z, r] = Y.Visibility.prepare(row, part.geometry); for (const layer of [part.geometry, ...part.geometry.qualityLods]) { let farthest = 0; for (let i = 0; i < layer.v.length; i += 8) {
const p = Y.M.apply(part.matrix, [layer.v[i], layer.v[i + 1], layer.v[i + 2], 1]); farthest = Math.max(farthest, Math.hypot(p[0] - x, p[1] - y, p[2] - z)); }
assert.ok(r - farthest > 1); } } }); }
