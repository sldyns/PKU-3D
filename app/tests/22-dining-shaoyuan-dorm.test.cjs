'use strict';
const { test, assert, fs, path, vm, crypto, zlib, ...H } = require('./helpers/vm-harness.cjs'); const walkWest = require('../tools/walk-guides-west.cjs'); const walkNorth = require('../tools/walk-guides-north.cjs');
const walkSouth = require('../tools/walk-guides-south.cjs');
// === changchun-dining-pavement ===
{ const { partition, asphaltKey } = walkWest.changchunDiningPavement; const points = [[-560.531, -85.130], [-555.108, -47.823]]; const edge = { source: 'way/1150086655', points, w: 2.4, length: Math.hypot(5.423, 37.307) };
const network = { edges: [edge] }; const p = [[-561.616455, -84.468491], [-561.643860, -84.449287], [-556.291931, -48.018864], [-553.924072, -47.627136], [-560.708252, -85.104225], [-559.343506, -85.302689]];
const sourceFaces = [[0, 1, 2], [0, 2, 3], [4, 0, 3], [4, 3, 5]]; const vertex = ([x, z]) => [x, .003 * x - .001 * z + 3, z, .01, .999, .003, x * .25, z * .25]; const area = v => { let total = 0; for (let i = 0; i < v.length; i += 24) {
const ax = v[i + 8] - v[i], az = v[i + 10] - v[i + 2], bx = v[i + 16] - v[i], bz = v[i + 18] - v[i + 2]; total += Math.abs(ax * bz - az * bx) / 2; }
return total; };
test('Changchun south aisle partitions solid coverage and preserves neighbouring geometry', () => { const adjacent = [[-557, -49], [-567, -48], [-566, -46]].flatMap(vertex);
const target = sourceFaces.flatMap(t => t.flatMap(j => vertex(p[j]))), input = Float32Array.from([...adjacent, ...target, ...adjacent]); const { path: kept, asphalt } = partition({ v: input }, network);
assert.equal(asphalt.v.length, 5 * 24); assert.equal(kept.v.length, (7 + 2) * 24); assert.deepEqual(kept.v.subarray(0, 24), input.subarray(0, 24)); assert.deepEqual(kept.v.subarray(-24), input.subarray(-24));
assert.ok(Math.abs(area(asphalt.v) - 45.632) < .003); assert.ok(Math.abs(area(kept.v) + area(asphalt.v) - area(input)) < .001); const cut = []; for (const [geom, newFinish] of [[kept.v.subarray(24, -24), false], [asphalt.v, true]]) {
const join = new Set(); cut.push(join); for (let i = 0; i < geom.length; i += 8) { const x = geom[i], z = geom[i + 2], station = ((x - points[0][0]) * 5.423 + (z - points[0][1]) * 37.307) / edge.length;
assert.ok(newFinish ? station > 17.9999 : station < 18.0001); assert.ok(Math.abs(geom[i + 1] - (.003 * x - .001 * z + 3)) < 1e-6); assert.ok(Math.abs(geom[i + 6] - x * .25) < 1e-5 && Math.abs(geom[i + 7] - z * .25) < 1e-5);
if (Math.abs(station - 18) < .0001) join.add(Array.from(geom.subarray(i, i + 8)).join(',')); } }
assert.deepEqual(cut[0], cut[1]); });
test('A renamed route or missing native span requires fresh registration', () => { assert.throws(() => partition({ v: new Float32Array() }, network), /delivered triangles/);
assert.throws(() => partition({ v: new Float32Array() }, { edges: [{ ...edge, source: 'other' }] }), /mapped Changchun/); });
test('Offline relief restores the asphalt row, its spatial record and the edited path together', () => { const c = H.createContext(); H.loadScripts(c, ['math', 'footprints', 'm2c1-runtime-core']);
const base = { sourceHash: 'prior', meshes: [{ hash: 'old' }], chunks: [{ key: 'old' }], buckets: [{ key: 'path', mesh: 0, count: 1 }] };
const row = { key: asphaltKey, mesh: 2, count: 1, data: { chunk: 1, offset: 0, length: 28 }, spatial: { chunk: 1, offset: 112, length: 5 } };
const patch = { parent: 'prior', hash: 'next', chunks: [{ key: 'both', fallback: 'chunk-both.js' }], meshes: [{ hash: 'path' }, { hash: 'asphalt' }],
replacements: [], updates: [[0, { key: 'path', mesh: 1 }]], newBuckets: [row], stats: { instances: 2 }, packedStats: {} }; const restored = c.YY.CampusTerrain.apply(base, patch);
assert.equal(restored.buckets.length, 2); assert.equal(restored.meshes[restored.buckets[0].mesh].hash, 'path'); assert.equal(restored.meshes[restored.buckets[1].mesh].hash, 'asphalt');
assert.equal(restored.chunks[restored.buckets[1].spatial.chunk].fallback, 'chunk-both.js'); assert.equal(restored.buckets[1].data.offset, 0); assert.equal(restored.buckets[1].spatial.offset, 112);
assert.equal(c.YY.CampusTerrain.apply(base, { ...patch, newBuckets: undefined }).buckets.length, 1); }); }
// === changchun-dining-west ===
{ const Y = H.createContext(), rows = []; H.loadScripts(Y, ['data', 'math', 'geometry', 'm2c1-runtime-site']); const hall = Y.YY.ChangchunDiningWest; hall.emit({ add(key, g, m, col, meta) { rows.push({ key, g, m, col, meta }); } });
const campus = H.readJSON('data/campus.json'), feature = id => campus.features.find(f => f.properties.pickId === id); const origin = hall.coordinate(0, 0, 0), uAxis = hall.coordinate(1, 0, 0), vAxis = hall.coordinate(0, 0, 1);
const local = (x, y, z) => [(uAxis[0] - origin[0]) * (x - origin[0]) + (uAxis[2] - origin[2]) * (z - origin[2]), y, (vAxis[0] - origin[0]) * (x - origin[0]) + (vAxis[2] - origin[2]) * (z - origin[2])];
const vertices = r => { const out = [], v = r.g.v; for (let i = 0; i < v.length; i += 8) out.push(local(v[i], v[i + 1], v[i + 2])); return out; }; const part = k => rows.find(r => r.key === 'changchun854-west-' + k);
test('Only the central west frontage projects beyond the retained dining hall footprint', () => { assert.equal(rows.length, 6); const source = feature(854), p = source.geometry.coordinates[0];
assert.deepEqual([p[1][0], p[1][1]], [origin[0], origin[2]]); let tri = 0; for (const r of rows) { assert.equal(r.meta[1], 854); const vs = vertices(r); tri += vs.length / 3;
for (const [u, y, v] of vs) assert(u > 31.35 && u < 49.45 && v > 27.67 && v < 32.61 && y <= 14.581 && y >= -.401);
for (let i = 0; i < vs.length; i += 3) { const [a, b, c] = vs.slice(i, i + 3), Ymath = Y.YY.M; assert(Math.hypot(...Ymath.cross(Ymath.sub(b, a), Ymath.sub(c, a))) > 1e-7); } }
assert(tri <= 400); assert(source.properties.height > 14.58); const bowGlass = vertices(part('glass')).filter(p => p[1] > 4 && p[1] < 10); assert(Math.abs(Math.min(...bowGlass.map(p => p[0])) - 35.8) < .001);
assert(Math.abs(Math.max(...bowGlass.map(p => p[0])) - 48) < .001); assert(Math.abs(Math.max(...bowGlass.map(p => p[2])) - 32.55) < .001); const upper = vertices(part('glass')).filter(p => p[1] > 11);
assert(upper.every(p => Math.abs(p[2] - 30.885) < .001)); });
test('Closed west leaves and four lower slots belong to the same ground-floor wall; the asphalt lane remains clear', () => { const leaves = vertices(part('door'));
assert(leaves.every(([u, y, v]) => u >= 40.169 && u <= 43.311 && Math.abs(v - 30.875) < .001)); assert.equal(Math.min(...leaves.map(p => p[1])), -.4); assert.equal(Math.max(...leaves.map(p => p[1])), 3.34);
const slots = vertices(part('glass')).filter(p => p[1] < 4); assert.equal(slots.length, 4 * 6); for (const k of ['body', 'skirt', 'door', 'glass']) assert(hall.wall(part(k).key));
for (const k of ['frame', 'sill']) assert(!hall.wall(part(k).key)); assert(!hall.wall('854-unverified-glass-4')); const uv = feature(915).geometry.coordinates.map(([x, z]) => local(x, 0, z)); const [a, b] = uv.slice(2, 4);
for (let u = 31.4; u <= 49.4; u += .1) { const centre = a[2] + (b[2] - a[2]) * (u - a[0]) / (b[0] - a[0]); assert(centre - 1.2 - 30.92 > 3.3); } }); }
// === changchun-exterior-steps ===
test('Changchun 60A and 63 exterior steps follow the registered openings and end at the footprint', () => { const collector = walkNorth.campusFrontSteps; const context = H.createContext();
H.loadScripts(context, ['data', 'math', 'geometry', 'models', 'footprints', 'architecture-v30']); context.YY.Architecture30.render = () => ({});
H.loadScripts(context, ['m2c1-bake-adapters', 'landscape-v42', 'm2c1-runtime-core', 'walk-network']); context.YY.M2c1BakeAdapters.installChangchun('changchun871-details');
context.YY.M2c1BakeAdapters.installChangchun('changchun872-entry83'); H.loadAppSlice(context); const Y = context.YY, terrain = Y.CampusTerrain, paving = []; terrain.configure(H.readJSON('data/campus-relief.json')); const counts = new Map();
const engine = { add(key, geometry, matrix, color, props) { const row = new Float32Array(28); row.set(matrix); row.set(props, 20); row[13] += terrain.objectHeight(props[1], row[12], row[14]);
collector.collect(key, () => geometry, row, Y, () => assert.fail('exterior only'), () => assert.fail('floors only'), tri => { paving.push(...tri.flat()); counts.set(key, (counts.get(key) || 0) + 1); }); } };
const builder = Object.assign(Object.create(Y.Builder.prototype), { e: engine, cache: {}, origin: [0, 0, 0], rotation: 0, anim: 0 });
for (const owner of [871, 872]) Y.Architecture30.render(builder, Y.CAMPUS.features.find(f => f.properties.pickId === owner)); assert.equal(counts.size, 31, '24 treads, six landings and the adjoining hot-water platform');
assert([...counts.values()].every(n => n === 2)); paving.crossingEnd = 0; terrain.registerDecks(paving); const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: { nodes: [], edges: [] }, trees: [], fenceRuns: [] });
const at = (entry, d) => entry.center.map((p, i) => p + d * entry.n[i]); const walkTo = p => { const start = walker.position, delta = p.map((v, i) => v - start[i]), steps = Math.ceil(Math.hypot(...delta) / .05);
for (let i = 1; i <= steps; i++) assert(walker.tryStep(start.map((v, j) => v + delta[j] * i / steps)), 'approach stays public'); };
for (const [owner, entries, count, tread] of [[871, Y.Changchun871.entries, 5, .35], [872, Y.Changchun872Entry83.entries.filter(e => e.stepPlanWorldPolygonXZ), 3, .30]]) { for (const entry of entries) { let depth = 2.55;
if (owner === 872) depth = Math.max(...entry.stepPlanWorldPolygonXZ.map(p => p.reduce((d, v, i) => d + (v - entry.center[i]) * entry.n[i], 0)));
const datum = terrain.objectHeight(owner, ...entry.center), floor = entry.bottom, street = at(entry, depth + .9); const route = Array.from({ length: count }, (_, i) => [at(entry, depth - (i + .5) * tread), datum + floor * (i + 1) / count]);
route.push([at(entry, .38), datum + floor]); walker.position = street; walker.supportPoint = null; assert(walker.allowed(street));
for (const [p, y] of route) { walkTo(p); assert(Math.abs(walker.supportFloor() - y) < .002, entry.key + ' ascent'); }
assert(!walker.allowed(at(entry, -.40)), entry.key + ' footprint still encloses the interior'); for (const [p, y] of route.slice(0, -1).reverse()) { walkTo(p); assert(Math.abs(walker.supportFloor() - y) < .002, entry.key + ' descent'); }
walkTo(street); assert.equal(terrain.walkFloor(...street), null, 'ends outside the outermost tread'); } }
const side = Y.Changchun872Entry83.entries.find(e => e.key === 'north-hotwater-east'), west = Y.Changchun872Entry83.entries.find(e => e.key === 'north-hotwater-west'); walker.position = at(west, .65); walker.supportPoint = null;
const level = terrain.objectHeight(872, ...side.center) + side.bottom, start = walker.position, end = at(side, .65);
for (let i = 1; i <= 48; i++) { walkTo(start.map((p, k) => p + (end[k] - p) * i / 48)); assert(Math.abs(walker.supportFloor() - level) < .002, 'the adjoining platform keeps its fitted height'); }
assert(!walker.allowed(at(side, -.40))); });
// === changchun-footbridge ===
{ const env = H.createContext(); H.loadScripts(env, ['data', 'math', 'geometry', 'footprints', 'm2c1-bake-core', 'm2c1-runtime-site', 'm2c1-runtime-core']); const Y = env.YY, B = Y.ChangchunFootbridge, T = Y.CampusTerrain;
T.configure(H.readJSON('data/campus-relief.json')); const way = Y.CAMPUS.features.find(f => f.properties.id === B.source), points = way.geometry.coordinates;
test('both returns reach the ground and the full-width deck clears Yiheyuan Road', () => { let deck; B.emit({ add(key, g) { if (key === B.deckKey) deck = g.v; } }, T); assert.equal(deck.length, 3 * 48 * (points.length - 1));
for (let i = 0; i < deck.length; i += 8) assert.ok(deck[i + 4] > .95); for (const [index, offset] of [[0, 0], [points.length - 1, deck.length - 8]]) {
const [x, z] = points[index]; assert.ok(Math.abs(deck[offset + 1] - T.ground(x, z) - .12) < 1e-5); }
const marked = H.buildRawNetwork([{ points, w: 2, kind: 'footway', source: B.source }]); const strips = B.guides(marked, T); assert.equal(Object.keys(strips).length, marked.edges.length); for (const e of marked.edges) {
const xyz = strips[e.id]; assert.equal(xyz.length, 18); if (e.points.every(p => p[0] > -489 && p[0] < -420) && e.length > 35)
for (let i = 0; i < xyz.length; i += 3) assert.ok(xyz[i + 1] - T.ground(xyz[i], xyz[i + 2]) > 5); }
const old = Float32Array.from(Y.Geo.ribbon(points, 2, .12).v), other = Float32Array.from(Y.Geo.ribbon([[-465, 240], [-462, 275]], 2, .12).v);
assert.deepEqual(Array.from(B.removeSourceRibbon(Float32Array.from([...old, ...other]))), Array.from(other)); });
test('internal plan intersections do not allow a turn from the bridge to the street underneath', () => { const roads = Y.CAMPUS.features.filter(f => [B.source, 'way/240832230', 'way/1160812193'].includes(f.properties.id)).map(f => ({
source: f.properties.id, points: f.geometry.coordinates, w: f.properties.width, kind: f.properties.tags.highway })); const plan = H.buildRawNetwork(roads), g = B.splitLevels(plan); assert.equal(g.nodes.length, plan.nodes.length + 2);
for (const n of g.nodes) { const upper = n.links.filter(l => g.edges[l.edge].source === B.source); if (upper.length && upper.length < n.links.length) assert.deepEqual(Array.from(n.p), Array.from(points.at(-1)));
for (const l of n.links) assert.ok(g.nodes[l.to].links.some(b => b.to === n.id && b.edge === l.edge)); }
assert.equal(B.splitLevels(g), g); });
test('the two avenue surfaces meet the earlier road ends and keep each carriageway under the bridge', () => { const bands = [];
const at = (line, z) => { const i = line.findIndex(([next], j) => j > 0 && next >= z), a = line[i - 1], b = line[i]; return a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]); };
B.approachStreet((key, ring) => bands.push({ key, ring }), at);
const extent = z => bands.filter(b => b.key === 'asphalt' && b.ring.some(p => p[1] === z)).map(b => b.ring.filter(p => p[1] === z).map(p => p[0]).sort((a, b) => a - b)).sort((a, b) => a[0] - b[0]);
const north = extent(105), south = extent(555); assert.equal(north.length, 2); assert.equal(north[0][1], north[1][0]); assert.ok(Math.abs(north[0][0] - (-457.945 - 4.05)) < 1e-6); assert.ok(Math.abs(north[1][1] - (-457.945 + 4.05)) < 1e-6);
assert.equal(south.length, 2); for (const [i, expected] of [[0, [-432.210 - 4.8, -432.210 + 4.8]], [1, [-407.273 - 5.36, -407.273 + 5.36]]])
assert.ok(south[i].every((x, j) => Math.abs(x - expected[j]) < 1e-6)); for (const [x, key] of [[-467, 'asphalt'], [-454, 'median'], [-444, 'asphalt']]) {
const matches = bands.filter(b => b.key !== 'paint' && b.ring[0][1] <= 255 && b.ring[1][1] > 255).filter(({ ring: [a, b, c, d] }) => { const t = (255 - a[1]) / (b[1] - a[1]), lo = a[0] + (b[0] - a[0]) * t, hi = d[0] + (c[0] - d[0]) * t;
return x >= lo && x <= hi; }); assert.deepEqual(matches.map(v => v.key), [key]); } });
test('route access, seeking, feet and both cameras retain the selected overpass or street storey', { skip: !fs.existsSync(path.join(H.APP, 'assets/runtime-v46/scene/relief-walkways.json')) }, () => {
const scene = 'assets/runtime-v46/scene/'; const { ctx: wEnv, Y: wY, T: wT } = H.loadWalkEnv(['m2c1-runtime-site']); wEnv.Y = wY; H.loadAppSlice(wEnv, 'const browseBridgeSources=', 'function planRoute(');
wT.registerDecks(H.readJSON(scene + 'relief-walkways.json')); const underWays = ['way/240832230', 'way/1160812193']; const roads = wY.CAMPUS.features.filter(f => f.properties.id === B.source || underWays.includes(f.properties.id));
const graph = wY.ChangchunFootbridge.splitLevels(H.buildRawNetwork(roads.map(f => ({ source: f.properties.id, points: f.geometry.coordinates, w: f.properties.width, kind: f.properties.tags.highway }))));
const campus = { ...H.readJSON(scene + 'relief-effective.json').campus, network: graph }; campus.walkAccess = require('../tools/bake-walk-access.cjs')(wY, campus); const walk = () => wY.WalkNetwork.createWalker(wY.CAMPUS, campus);
const close = (a, b) => assert(Math.abs(a - b) < .002, `${a} differs from ${b}`); const route = (a, b) => { const r = wY.WalkNetwork.plan(campus, a, b); assert(r && !r.mapOnly);
r.browseBridgeSpans = wEnv.browseBridgeSpans(graph, r, wY.Network.pathEdges(graph, r.nodeIds)); return r; }; for (const line of [points, points.slice().reverse()]) { const r = route(line[0], line.at(-1)), w = walk();
assert.equal(r.browseBridgeSpans.length, 13); assert(w.enter(line[0])); for (let d = 0; d < r.length + .105; d += .105) {
const station = Math.min(d, r.length), p = wY.Network.sample(r.points, station).point, deck = wT.walkFloor(...p, true); assert(w.follow(r, station, .05));
close(w.supportHeight(), deck); close(w.camera().eye[1], deck + 1.68); close(wEnv.browseRouteFloor(r, station, p), deck); }
for (const [start, end] of r.browseBridgeSpans) { const d = (start + end) / 2, p = wY.Network.sample(r.points, d).point, deck = wT.walkFloor(...p, true); assert(w.enter(p)); assert(w.supportHeight() < deck - .30);
assert(w.follow(r, d)); close(w.supportHeight(), deck); close(w.thirdCamera().target[1], deck + 1.35); for (const side of [-.09, .09]) { const x = p[0] + side * Math.cos(w.yaw), z = p[1] + side * Math.sin(w.yaw);
close(w.footSurface(x, z), wT.walkFloor(x, z, true)); }
assert(w.follow(r, d + .105, .05)); close(w.supportHeight(), wT.walkFloor(...w.position, true)); } }
for (const source of underWays) { const crossing = graph.nodes.find(n => n.links.length === 2 && n.links.every(l => graph.edges[l.edge].source === source) &&
graph.nodes.some(other => other !== n && other.p === n.p && other.links.every(l => graph.edges[l.edge].source === B.source))); assert(crossing); const [a, b] = crossing.links.map(l => graph.nodes[l.to].p);
for (const [start, end] of [[a, b], [b, a]]) { const r = route(start, end), w = walk(), station = Math.hypot(start[0] - crossing.p[0], start[1] - crossing.p[1]); assert.equal(r.browseBridgeSpans.length, 0);
assert(w.enter(crossing.p)); assert(w.follow(r, station)); assert(w.follow(r, station + .105, .05)); close(w.supportHeight(), w.surface(...w.position)); assert(wT.walkFloor(...w.position, true) > w.camera().eye[1] + 4); } }
const w = walk(); assert(w.enterNearby([-434.5, 252])); assert(w.tryStep([-435, 252])); assert(w.crosses(w.position, [-439, 252])); assert(!w.tryStep([-439, 252]));
const [a, b] = points.slice(2, 4), p = a.map((v, i) => (v + b[i]) / 2), length = Math.hypot(b[0] - a[0], b[1] - a[1]); const side = [(a[1] - b[1]) / length, (b[0] - a[0]) / length]; for (const sign of [-1, 1]) {
assert(wY.ChangchunFootbridge.enterDeck(w, p, wT)); let blocked = false; for (let i = 1; i <= 25; i++) { if (!w.tryStep(p.map((v, j) => v + sign * side[j] * i * .1))) { blocked = true; break; } }
assert(blocked); const previous = w.position, feet = w.supportHeight(); assert(!wY.ChangchunFootbridge.enterDeck(w, p.map((v, j) => v + sign * side[j] * 1.67), wT)); assert.equal(w.position, previous); close(w.supportHeight(), feet); } });
}
// === changchun-residential-gate ===
{ const c = H.createContext(); H.loadScripts(c, ['data', 'math', 'geometry', 'footprints', 'm2c1-runtime-core', 'm2c1-runtime-signs']); const Y = c.YY, rows = [], t = Y.CampusTerrain;
Y.ChangchunResidentialGate.emit({ add: (key, g, m, color, meta) => rows.push({ key, g, m, color, meta }) }); const get = name => rows.find(r => r.key.endsWith('-' + name));
const points = row => { const p = []; for (let i = 0; i < row.g.v.length; i += 8) p.push(row.g.v.slice(i, i + 3)); return p; };
test('one plaque faces Changchun Road from the updated west pier, within its footprint', () => { assert.equal(rows.filter(r => r.key.endsWith('-plate')).length, 1); assert(rows.every(r => r.meta[1] === 851));
assert.equal(get('window').meta[0], 5); assert.equal(get('plate').meta[0], 9); const plate = get('plate'), m = plate.m, p = points(plate), piers = points(get('piers'));
assert(Math.abs(m[12] + 587.70) < .01 && Math.abs(m[14] - 66.16) < .01); assert(m[10] > .995 && m[8] > .05 && m[8] < .07); assert(p.every(([x, y, z]) => x > -2.42 && x < -1.74 && y > 0 && y < 2.68 && z >= .36));
assert(piers.some(([x, y, z]) => x === -2.08 + .34 && y === 2.68 && z === .36)); const v = get('relief').g.v, zmax = Math.max(...p.map(v => v[2])), runs = new Set(); for (let i = 0; i < v.length; i += 8) {
assert(v[i] > -2.24 && v[i] < -1.92 && v[i + 1] > .78 && v[i + 1] < 2.07); assert(v[i + 2] > zmax && v[i + 2] - zmax < .004 && v[i + 5] > .99); runs.add(Math.floor((2.07 - v[i + 1]) / 1.29 * 4)); }
assert.equal(runs.size, 4); });
test('all rows remain registered together through both native grade configurations', () => { for (const relief of [null, H.readJSON('data/campus-relief.json')]) { if (relief) t.configure(relief); for (const r of rows) {
const d = new Float32Array(28), s = new Float32Array(5); d.set(r.m); d[21] = 851; t.place(r.key, d, s, r.g, false); assert(Math.abs(d[13] - t.height(d[12], d[14])) < 1e-5); if (relief) assert(d[13] > 1.8 && d[13] < 1.9); } } }); }
// === dining-entrance-walk ===
{ const packetPath = 'assets/runtime-v46/scene/relief-walkways.json';
test('Dining entrances use their actual exterior floor triangles up to the closed doors', { skip: !fs.existsSync(path.join(H.APP, packetPath)) }, () => { const { Y, T: t } = H.loadWalkEnv(); t.registerDecks(H.readJSON(packetPath));
const campus = { network: { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: [[167, 442], [168, 442]], w: 2 }] }, fenceRuns: [], trees: [] }; const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, campus);
for (const [id, door, out, distance] of [[133, [168.451, 458.596], [-.046681, -.998910], 15.7], [180, [-160.237395, 610.337065], [.998535, -.054115], 10], [181, [-191.668, 585.084], [.028494, .999594], 16.5]]) { assert(t.hasCourt(id));
const at = (d, lateral) => [door[0] + d * out[0] + lateral * out[1], door[1] + d * out[1] - lateral * out[0]]; for (const lateral of [-.55, 0, .55]) {
const origin = at(distance, lateral); assert(walker.enterNearby(origin, Math.atan2(-out[0], out[1]))); assert(Math.hypot(walker.position[0] - origin[0], walker.position[1] - origin[1]) < .01); const visited = [origin]; let reach = distance;
for (let d = distance - .09; d >= -1; d -= .09) { const next = at(d, lateral); if (!walker.tryStep(next)) break; visited.push(next); reach = d; assert(Number.isFinite(walker.supportHeight())); }
assert(reach > .2 && reach < .7, 'close to the door on its exterior'); for (let i = visited.length - 2; i >= 0; i--) assert(walker.tryStep(visited[i]), 'return along the same real floor'); }
assert(!walker.allowed(at(-.5, 0)), 'closed interior'); for (const side of [-3.5, 3.5]) assert(!walker.allowed(at(id === 133 ? 3 : -1, side)), 'adjacent building envelope ' + id + ' ' + side); }
const at = (x, z, dx, dz, u, d) => [x + dz * u + dx * d, z - dx * u + dz * d]; const roundTrip = (line, atGoal) => { assert(walker.enterNearby(line[0])); const trace = [line[0]]; for (let i = 1; i < line.length; i++) {
const a = line[i - 1], b = line[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .075); for (let j = 1; j <= n; j++) { const q = a.map((v, k) => v + (b[k] - v) * j / n); assert(walker.tryStep(q)); trace.push(q); } }
if (atGoal) atGoal(); for (const q of trace.slice(0, -1).reverse()) assert(walker.tryStep(q)); }; roundTrip([[14, -1.6], [10.2, -1.6], [10.2, 9.86], [0, 9.86], [0, .55]].map(([u, d]) => at(168.451, 458.596, -.046681, -.998910, u, d)));
for (const u of [-3.6, 3.6, 7]) roundTrip([16.5, .55].map(d => at(-191.668, 585.084, .028494, .999594, u, d)));
roundTrip([[-7, 16.4], [-5.45, 14], [-5.45, 10.2], [-7, 8.8], [-7, .55]].map(([u, d]) => at(-191.668, 585.084, .028494, .999594, u, d))); const east = [.999593973, -.028493671];
const galleryDoors = [[-164.261246, 528.227661, 10.48889, 0], [-163.882965, 541.497925, 10.54236, -2.5], [-163.504700, 554.768250, 10.46419, 2.5], [-163.126419, 568.038513, 15.94812, 0]]; for (const [x, z, road, offset] of galleryDoors) {
const p = (depth, side = 0) => [x + depth * east[0] - side * east[1], z + depth * east[1] + side * east[0]]; const turns = offset ? [p(8.5, offset), p(.65, offset)] : []; roundTrip([p(road), p(8.5), ...turns, p(.65), p(.34)], () => {
assert(Math.abs(walker.supportHeight() - 4.832244) < .001, 'rendered first-floor stone'); assert(!walker.tryStep(p(.16)), 'closed glass stops the visitor'); assert(!walker.allowed(p(-.5)), 'interior stays enclosed'); }); }
for (const [x, z, standOff] of [[-159.736, 548.615, .45], [-160.88, 542.261, .80], [-162, 555, .75]]) { const p = d => [x + east[0] * d, z + east[1] * d]; assert(walker.enterNearby(p(4))); let remaining = 4;
for (let d = 3.95; d >= 0; d -= .05) { if (!walker.tryStep(p(d))) break; remaining = d; }
assert(Math.abs(remaining - standOff) < .06, 'east pier or escalator side stops the visitor'); }
for (const u of [-.52, 0, .52]) { const pos = d => at(168.451, 458.596, -.046681, -.998910, u, d), start = pos(14.1); assert(walker.enterNearby(start)); const visited = [start]; for (let d = 14.07; d >= 13.05; d -= .025) {
const q = pos(d); assert(walker.tryStep(q)); visited.push(q); if (d < 13.765) assert(Math.abs(walker.supportHeight() - t.objectHeight(133, ...q) - .12) < .002, 'feet on the north apron'); }
for (const q of visited.slice(0, -1).reverse()) assert(walker.tryStep(q)); }
const datum180 = t.objectHeight(180, -160.237395, 610.337065); for (const [d, h] of [[4, .15], [3.23, .265], [2.98, .38], [2.60, .495], [2.28, .61], [1.98, .725], [.70, .84]]) {
const q = at(-160.237395, 610.337065, .998535, -.054115, 0, d); assert(Math.abs(t.courtFloor(180, ...q) - datum180 - h) < .001, 'Songlin real tread'); }
const x0 = -296.30, z0 = 255.068, datum = t.objectHeight(191, x0 + 16.40, z0); const samples = [[6.30, 1.06, .03], [9.925, 1.06, .285], [13.55, 1.06, .54], [16.40, 1.06, .54]];
for (let i = 0; i < 4; i++) samples.push([16.40, 2.20 + i * .33, .54 - i * .135]); for (const [u, v, h] of samples) { const y = t.walkFloor(x0 + u, z0 + v); assert.ok(y != null && Math.abs(y - datum - h) < .002, 'Tongyuan tread or ramp'); }
assert(!walker.allowed([x0 + 16.40, z0 - .4]), 'Tongyuan inner timber doors'); const x = 169.2974, z = 449.8772, y = t.courtFloor(133, x, z); assert(t.wallHits(x - .22, z, y + .23, y + 1.68, .22), 'north portico column'); });
test('both Xueyi footways reach the top landing outside their closed doors', () => { const env = H.createContext(); H.loadScripts(env, ['data', 'math', 'geometry', 'm2c1-bake-core', 'walk-network']); const Y = env.YY;
const roads = [['way/1159305405', [-195.908, 649.951], [-196.027, 646.820]], ['way/1159305412', [-154.504, 636.216], [-158.894, 636.416]]]; const graph = H.buildRawNetwork(roads.map(([source, a, b]) => ({ source, points: [a, b], w: 2 })));
H.loadScripts(env, ['m2c2-bake-late']); const fitted = Y.WalkNetwork.walkingGraph(graph); for (const [source, street, door] of roads) {
const edge = fitted.edges.find(e => e.source === source), old = graph.edges.find(e => e.source === source); assert.deepEqual(Array.from(old.points.at(-1)), door); const landing = edge.points.at(-1);
assert(Math.abs(Math.hypot(landing[0] - door[0], landing[1] - door[1]) - .5) < .002); assert.deepEqual(Array.from(fitted.nodes[edge.b].p), Array.from(landing)); assert.deepEqual(Array.from(edge.points[0]), street); } });
test('Songlin keeps the exposed sloping path where it crosses the level forecourt', () => { const { songlinGuide } = walkSouth.diningEntranceWalk;
const source = 'way/1101754973', edges = [{ id: 1, source }, { id: 2, source }, { id: 3, source: 'other' }];
const raw = id => { const x = id === 1 ? 10 : 0; return [[x, .20, 0], [x, .20, 2], [x + 2, 2.20, 0]].flatMap(p => [...p, 0, 0, 0, 0, 0]); }; const walkways = { points: [0, 1, 0, 0, 1, 2, 2, 1, 0], courts: new Map([[180, [0, 1, 2]]]) };
const guides = songlinGuide({ edges }, walkways, raw); assert.deepEqual(Object.keys(guides), ['2']); const xyz = guides[2]; let area = 0, crossings = 0; for (let i = 0; i < xyz.length; i += 9) {
const [a, b, c] = [0, 3, 6].map(k => xyz.slice(i + k, i + k + 3)), x = (a[0] + b[0] + c[0]) / 3; assert(Math.abs((a[1] + b[1] + c[1]) / 3 - Math.max(1, x)) < 1e-6);
area += Math.abs((b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2])) / 2; crossings += [a, b, c].filter(p => Math.abs(p[0] - 1) < 1e-6 && Math.abs(p[1] - 1) < 1e-6).length; }
assert(Math.abs(area - 2) < 1e-6, 'same highlight footprint'); assert(crossings >= 2, 'level stone and sloping path meet on their true intersection'); }); }
// === dining-focus-models ===
{ const digest = values => crypto.createHash('sha256').update(Buffer.from(Float32Array.from(values).buffer)).digest('hex');
test('the five dining halls emit the same owned facade and plaza geometry for the fallback and prepared scene', () => { const env = H.createContext();
H.loadScripts(env, ['data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-adapters', 'architecture-v30', 'm2b-buildings-east-south', 'm2c1-runtime-site', 'm2c2-runtime-live-west', 'm2c1-runtime-core']);
const Y = env.YY, groups = new Map(); Y.DiningFocus.emit({ add(key, geometry, matrix, tone, params, uv = [0, 0, 1, 1]) { if (!groups.has(key)) groups.set(key, { mesh: digest(geometry.v), owner: params[1], rows: [] });
const group = groups.get(key); assert.equal(digest(geometry.v), group.mesh, key); assert.equal(params[1], group.owner, key); group.rows.push(...matrix, ...Y.M.color(tone), 1, ...params, ...uv); } }); const counts = new Map();
for (const group of groups.values()) counts.set(group.owner, (counts.get(group.owner) || 0) + 1); assert.deepEqual([...counts].sort((a, b) => a[0] - b[0]), [[128, 9], [133, 17], [179, 2], [181, 23], [196, 9]]);
const effective = path.join(H.APP, 'assets/runtime-v46/scene/site-effective.json'); if (!fs.existsSync(effective)) return; const manifest = JSON.parse(fs.readFileSync(effective));
const prepared = new Map(manifest.buckets.map(b => [b.key, b])); for (const [key, group] of groups) { const bucket = prepared.get(key); assert.ok(bucket, key); assert.equal(bucket.count, group.rows.length / 28, key);
assert.equal(bucket.dataHash, digest(group.rows), key); assert.equal(manifest.meshes[bucket.mesh].hash, group.mesh, key); } }); }
// === dining-north-walk ===
{ const packet = 'assets/runtime-v46/scene/relief-walkways.json';
test('Changchun east and both Yannan vestibules support their exterior treads and stop at the doors', { skip: !fs.existsSync(path.join(H.APP, packet)) }, () => { const { Y, T: t } = H.loadWalkEnv(); t.registerDecks(H.readJSON(packet));
const campus = { network: { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: [[0, 290], [0, 291]], w: 2 }] }, fenceRuns: [], trees: [] }; const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, campus); const buildings = [
{ id: 854, origin: [-526.617, -112.489], r: Math.atan2(-68.641, 7.507), u: 21.60, treads: [[-3.20, .15], [-2.52, .30], [-1.11, .45]] },
{ id: 196, origin: [-5.731, 297.939], r: Math.atan2(.911, 30.925), u: 5.35, treads: [[-3.61, .15], [-3.27, .30], [-2.93, .45]] }]; for (const { id, origin: [x, z], r, u, treads } of buildings) {
const at = (v, offset) => [x + (u + offset) * Math.cos(r) + v * Math.sin(r), z - (u + offset) * Math.sin(r) + v * Math.cos(r)]; const datum = t.objectHeight(id, x, z); for (const lateral of [-.85, 0, .85]) {
const p = at(-7, lateral), q = at(0, lateral); assert(walker.enterNearby(p, Math.atan2(q[0] - p[0], p[1] - q[1]))); assert(Math.hypot(walker.position[0] - p[0], walker.position[1] - p[1]) < .01); let lastV = -7, visited = [p], seen = 0;
for (let cm = -697; cm <= 0; cm += 3) { const v = cm / 100, pt = at(v, lateral); if (!walker.tryStep(pt)) break; lastV = v; visited.push(pt);
for (const [station, h] of treads) if (Math.abs(station - v) < .0151) { assert(Math.abs(walker.supportHeight() - datum - h) < .002, id + ' landed on rendered tread'); seen++; } }
const centralPier = id === 196 && lateral === 0; assert.equal(seen, centralPier ? 2 : 3); const door = id === 854 ? 0 : centralPier ? -2.925 : -2.595; assert(door - lastV > .19 && door - lastV < .34, id + ' stops on the outside');
for (let i = visited.length - 2; i >= 0; i--) assert(walker.tryStep(visited[i]), id + ' returns along the same treads'); } }
const middle = [27.751, 310.928], out = [.998696, -.051053]; const eastPoint = (distance, across) => [middle[0] + distance * out[0] - across * out[1], middle[1] + distance * out[1] + across * out[0]];
const eastDatum = t.objectHeight(196, ...middle); for (const across of [-3.283, 0, 3.283]) { const origin = eastPoint(4, across); assert(walker.enterNearby(origin, Math.atan2(-out[0], out[1])));
assert(Math.hypot(walker.position[0] - origin[0], walker.position[1] - origin[1]) < .01); const visited = [origin]; let last = 4, seen = 0; for (let cm = 397; cm >= -25; cm -= 3) {
const distance = cm / 100, pt = eastPoint(distance, across); if (!walker.tryStep(pt)) break; visited.push(pt); last = distance;
for (const [station, h] of [[1.03, .15], [.67, .30], [.34, .45]]) if (Math.abs(distance - station) < .014) { assert(Math.abs(walker.supportHeight() - eastDatum - h) < .002, 'east visible tread at ' + station); seen++; } }
assert.equal(seen, 3); assert(last > .19 && last < .26, 'east glass blocks the exterior walking capsule'); for (let i = visited.length - 2; i >= 0; i--) assert(walker.tryStep(visited[i]), 'return from east glass'); } });
test('Yannan north side door is reached from the street around the rail ends, up the paving and back', { skip: !fs.existsSync(path.join(H.APP, packet)) }, () => { const { Y, T: t } = H.loadWalkEnv(); const side = Y.YannanFocus.sidePoint;
t.registerDecks(H.readJSON(packet)); const { campus } = H.readJSON('assets/runtime-v46/scene/relief-effective.json'); const raw = campus.network.edges.find(e => e.source === 'way/1192032389');
const edge = Y.WalkNetwork.walkingGraph(campus.network).edges[raw.id], street = raw.points[0], stop = side(.44, 0); const w = Y.WalkNetwork.createWalker(Y.CAMPUS, campus, { clock: () => 0, immediate: () => true });
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), close = (a, b, eps = .001) => assert(Math.abs(a - b) < eps, [a, b]); assert(t.hasFittedPath(raw.source)); assert(dist(raw.points.at(-1), stop) > 1.5);
assert(dist(edge.points[0], street) < .001 && dist(edge.points.at(-1), stop) < .001); const datum = t.objectHeight(196, ...stop); const travel = pt => { const from = w.position, n = Math.ceil(dist(from, pt) / .035);
for (let i = 1; i <= n; i++) assert(w.tryStep(from.map((v, k) => v + (pt[k] - v) * i / n)), JSON.stringify({ from: w.position, to: pt })); }; for (const lane of [-.43, 0, .43]) { assert(w.enterNearby(street));
const approach = edge.points.slice(1, -1); for (const pt of approach) travel(pt); travel(side(6.5, lane)); for (const [out, h] of [[5.9, .035], [4.795, .13875], [3.69, .2425], [2.585, .34625], [1.48, .45], [.32, .45]]) {
travel(side(out, lane)); close(w.supportHeight(), datum + h, .002); }
assert(!w.tryStep(side(.16, lane)), 'closed side glazing'); travel(side(6.5, lane)); for (const pt of approach.reverse()) travel(pt); travel(street); }
for (const out of [1, 3.5, 5]) for (const across of [-1.045, 1.045]) { const p = side(out, across), h = t.walkFloor(...p); assert(t.wallHits(...p, h + .21, h + 1.68, .22), 'continuous guard'); }
for (const [a, b] of [[street, stop], [stop, street]]) { const route = Y.WalkNetwork.plan(campus, a, b); assert(route && dist(route.points.at(-1), b) < .001); const frames = Math.ceil(route.length / .105);
for (let i = 1; i <= frames; i++) assert(w.follow(route, route.length * i / frames, .05), 'guided frame ' + i); assert(dist(w.position, b) < 1e-5); }
const guide = Y.BridgeGuides.fit('route-' + edge.id); assert(guide); let rampFaces = 0; for (let i = 0; i < guide.v.length; i += 24) { const pts = [0, 8, 16].map(k => Array.from(guide.v.slice(i + k, i + k + 3)));
const cross = Y.M.cross(Y.M.sub(pts[1], pts[0]), Y.M.sub(pts[2], pts[0])); if (Math.abs(cross[1]) < 1e-5) continue; const [x, h, z] = pts[0].map((_, k) => pts.reduce((n, p) => n + p[k], 0) / 3), floor = t.walkFloor(x, z);
if (floor !== null) { close(h - .20, floor, .004); if (floor > datum + .2) rampFaces++; } }
assert(rampFaces > 1, 'highlight covers the inclined and level entrance paving'); }); }
// === dining-plaza-walk ===
{ const packet = 'assets/runtime-v46/scene/relief-walkways.json';
test('Jiayuan’s dressed plaza carries the feet and its leaf dividers block the body', { skip: !fs.existsSync(path.join(H.APP, packet)) }, () => { const { Y, T: t } = H.loadWalkEnv(); t.registerDecks(H.readJSON(packet));
const campus = { network: { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: [[-192, 601], [-190, 601]], w: 3 }] }, trees: [], fenceRuns: [] }; const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, campus);
const plaza = (u, v) => [-191.668 + u * .999594 + v * .028494, 585.084 - u * .028494 + v * .999594]; for (const u of [-3.6, 0, 7]) { const start = plaza(u, 16.4), visited = [start];
assert(walker.enterNearby(start)); assert(Math.hypot(...start.map((x, i) => x - walker.position[i])) < .01); for (let d = 16.35; d > .65; d -= .05) {
const p = plaza(u, d); assert(walker.tryStep(p), 'visitor can approach the south doors ' + u + ' ' + d); if (d > 2.4 && d < 12.6) { const stone = t.walkFloor(...p); assert(stone != null, 'rendered stone is also in the paving packet');
assert(Math.abs(stone - walker.supportHeight()) < .002, 'recessed porch uses the same stone as the open plaza'); }
visited.push(p); }
for (const q of visited.slice(0, -1).reverse()) assert(walker.tryStep(q)); }
for (const [x, z] of [[-205.56, 588.31], [-205.07, 589.99], [-203.40, 595.31]]) { const first = [x + 2.15, z]; assert(walker.enterNearby(first)); const visited = [first]; let stopped = false; for (let dx = 2.1; dx >= 0; dx -= .05) {
const p = [x + dx, z]; if (!walker.tryStep(p)) { stopped = true; break; }
visited.push(p); const stone = t.walkFloor(...p); assert(stone != null && Math.abs(stone - walker.supportHeight()) < .002, 'leaf is not a step'); }
assert(stopped && visited.length > 8, 'leaf wall stops contact from the aisle'); for (const q of visited.slice(0, -1).reverse()) assert(walker.tryStep(q)); } }); }
// === dining-restaurant-fronts ===
{ const context = H.createContext(); H.loadScripts(context, ['data', 'math', 'geometry', 'models', 'footprints', 'architecture-v30']); context.YY.Architecture30.render = () => {};
H.loadScripts(context, ['visibility', 'm2b-buildings-west-central', 'm2b-stage1-details', 'm2c2-runtime-offline-west', 'm2c1-runtime-site']); const walk = walkWest.shaoyuanRestaurantWalk, Y = context.YY;
const rows = (m, owner, mat) => new Float32Array([...m, 1, 1, 1, 1, mat, owner, 0, 0, 0, 0, 1, 1]); const almost = (a, b) => Math.abs(a - b) < .0001;
test('four Shaoyuan restaurant nosings clear the sloped arrival and the visible runner carries feet', () => { const plan = Y.Building032RestaurantCandidate, front = Y.ShaoyuanRestaurantFront;
const data = rows(Y.M.identity(), 124, 24), floors = new Map(), walls = new Map(); const check = (key, g, matrix) => { const next = front.fit(key, matrix, null, g), actual = next?.geometry || g;
if (next) assert.equal(front.fit(key, matrix, next.spatial, actual), null); walk.collect(key, () => actual, matrix, Y, () => assert.fail('ordinary exterior paving'), (owner, t) => {
assert.equal(owner, 124); walls.set(key, (walls.get(key) || 0) + 1); }, t => { const hs = floors.get(key) || new Set(); hs.add(+t[0][1].toFixed(3)); floors.set(key, hs); }); };
plan.annex(plan.frame(), (key, g) => check('032-restaurant-candidate-' + key, g, data)); front.emit({ add(key, g, m, c, meta) { check(key, g, rows(m, meta[1], meta[0])); } });
assert.deepEqual([...floors.get('032-restaurant-candidate-steps')], [.424, .496, .568, .64]); assert.deepEqual([...floors.get('032-restaurant-candidate-runner')], [.44, .512, .584, .656]);
assert.deepEqual([...floors.get('032-restaurant-candidate-landing')], [.64]); assert(walls.has('032-restaurant-candidate-glass')); assert.equal(walls.get('shaoyuan124-planter'), 16); });
test('the five Chengfuyuan letter faces turn around the canopy and stand on the canopy cap', () => { const title = 'hospital17-canteen-title', model = Y.ChengfuEntranceLetters;
const matrix = Y.M.transform([353.486, 4, -406.764], [5, .64, 1], -2.39); const source = rows(matrix, 17, 8), f = model.fit(title, source, null, Y.Geo.plane());
assert.equal(f.data[21], 17); assert.equal(f.data[20], 29); assert(almost(f.data[13], 0)); assert.equal(model.fit(title, f.data, f.spatial, f.geometry), null);
const vertices = f.geometry.v, centres = [-1.98, -.99, 0, .99, 1.98], hits = centres.map(() => []); for (let i = 0; i < vertices.length; i += 8) { const x = vertices[i], j = Math.round(x / .99) + 2; assert(j >= 0 && j < 5);
const y = vertices[i + 1], z = vertices[i + 2]; assert(y >= 3.589 && y <= 4.251); hits[j].push(z); }
assert(hits.every(v => v.length > 30)); assert(Math.max(...hits[2]) > Math.max(...hits[0]) + .1); const feet = []; model.emit({ add(key, g, m) { if (key === 'chengfu17-letter-feet') feet.push(m); } });
assert.equal(feet.length, 5); assert(feet.every(m => almost(m[13] - m[5] / 2, 3.487))); }); }
// === dining-south-entrances-walk ===
{ const packet = process.env.PKU_DINING_WALK_PACKET || path.join(H.APP, 'assets/runtime-v46/scene/relief-walkways.json');
test('the two single landings and both Xueyi flights support feet to their closed entrances', { skip: !fs.existsSync(packet) }, () => {
const { Y, T } = H.loadWalkEnv(['m2b-buildings-east-south', 'm2b-buildings-west-central', 'yiyuan46-details']); T.registerDecks(JSON.parse(fs.readFileSync(packet, 'utf8'))); const B = Y.Building053, I = Y.Yiyuan46, W = Y.Building035;
const hall = Y.CAMPUS.features.find(f => f.properties.id === W.id), ring = Y.Footprints.polygons(hall.geometry)[0][0]; const i = ring.findIndex((p, idx) => idx && (W.local(ring[idx - 1])[0] + W.local(p)[0]) / 2 > 40);
const mid = ring[i].map((x, k) => (ring[i - 1][k] + x) / 2), east = W.world(1, 0).map((v, k) => v - W.world(0, 0)[k]); const sides = [
{ id: 46, p: (u, v) => { const [x, , z] = I.world(u, 0, v); return [x, z]; }, lanes: [-2.15, -1.32, 1.32, 2.15], top: .30, glass: -.035 },
{ id: 128, p: (u, v) => [mid[0] + east[0] * v + east[1] * u, mid[1] + east[1] * v - east[0] * u], lanes: [-4, 0, 4], top: .20, glass: -.29 },
{ id: 179, p: (u, v) => B.world(B.W / 2 + u, B.D - B.I + v), lanes: [-2.5, 0, 2.5], top: .85, glass: -.145, steps: [1.91, .33] },
{ id: 179, p: (u, v) => B.world(B.W - B.I + v, B.D / 2 - u), lanes: [-1.55, 1.55], top: .85, glass: -.145, steps: [2.00, .34], rail: true }]; for (const { id, p, lanes, top, glass, steps, rail } of sides) {
const datum = T.objectHeight(id, ...p(0, 0)), graph = { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: [p(-7, 5), p(7, 5)], w: 2 }] }; const walker = () => Y.WalkNetwork.createWalker(Y.CAMPUS, { network: graph });
const move = (w, q) => { const from = w.position, dx = q[0] - from[0], dz = q[1] - from[1], length = Math.hypot(dx, dz), n = Math.ceil(length / .04); w.yaw = Math.atan2(dx, -dz); const heights = [w.supportHeight()];
for (let j = 0; j < n; j++) { w.move(1, 0, length / n / 2.1); heights.push(w.supportHeight()); }
return { heights, gap: Math.hypot(q[0] - w.position[0], q[1] - w.position[1]) }; }; for (const u of lanes) { const w = walker(), start = p(u, 5), level = p(u, .75);
assert(w.enterNearby(start)); assert(Math.hypot(w.position[0] - start[0], w.position[1] - start[1]) < .001); const up = move(w, level); assert(up.gap < .001 && Math.abs(w.supportHeight() - datum - top) < .001);
for (const v of [.65, 1.05, 1.45]) assert(Math.abs(T.walkFloor(...p(u, v)) - datum - top) < .001); const glassPoint = p(u, glass);
for (const dv of [-.065, .065]) { const [x, z] = p(u, glass + dv); assert(T.wallHits(x, z, datum + 1.42, datum + 1.65, .12), 'both sides of closed glazing ' + id); }
move(w, p(u, -.85)); const normal = p(u, glass + 1).map((x, k) => x - glassPoint[k]); assert(normal[0] * (w.position[0] - glassPoint[0]) + normal[1] * (w.position[1] - glassPoint[1]) > .15); assert(w.blocked(p(u, -1)));
const down = move(w, start); assert(down.gap < .001 && w.supportHeight() < datum + top - .05); if (steps) for (let k = 0; k < 5; k++) { const y = datum + .17 * (5 - k), point = p(u, steps[0] + k * steps[1]);
assert(Math.abs(T.walkFloor(...point) - y) < .001); for (const leg of [up, down]) assert(leg.heights.some(h => Math.abs(h - y) < .001)); } }
if (rail) { const w = walker(); assert(w.enterNearby(p(1.55, 5))); assert(move(w, p(1.55, 1.35)).gap < .001); assert(move(w, p(-1.55, 1.35)).gap > 1.5, 'central rail stops a sideways crossing'); } } }); }
// === dining-south-facades ===
test('four photographed dining facades preserve cube streams, pick owners and spatial bounds', () => { const hash = v => crypto.createHash('sha256').update(Buffer.from(v.buffer, v.byteOffset, v.byteLength)).digest('hex');
const c = H.createContext(); H.loadScripts(c, ['data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-adapters', 'architecture-v30', 'visibility']); const Y = c.YY; Y.Architecture30.render = () => ({});
H.loadScripts(c, ['m2b-buildings-west-central', 'm2b-buildings-east-south', 'yiyuan46-details', 'm2c1-runtime-site']); const groups = new Map(), fits = Y.DiningSouthFacades; for (const id of [46, 128, 179, 180]) {
const f = Y.CAMPUS.features.find(f => f.properties.pickId === id); const b = new Y.Builder({ add(key, g, m, col, meta, uv = [0, 0, 1, 1]) { if (!fits.groups.has(key)) return;
const group = groups.get(key) || { rows: [], geometry: g }; groups.set(key, group); group.rows.push(...m, ...Y.M.color(col), 1, ...meta, ...uv); } }); Y.Architecture30.render(b, f, () => {}); }
const hashes = { 'yiyuan46-pier-inlay-box': '7e90c5552c6f16aab758857890230add81873d3f09b40ea5efc2e78ccb069984', 'yiyuan46-canopy-box': '8e6c917f9734ea9be5876053703b33266d9f7cda8d90adcc98687d04698f4838',
'035-east-main-box': '3403ddc1c6c23ccd31de94271ec59d2d2a5485c6dc2b1fdbbf7ba06f68810cb4', '053-face-2-box': '0551fa874abf5f693c32069c100447307cee9c4a04016e72c2d343cfa552a8e8',
'054-hanging-garden-sign-box': '8743234f550c5c1993a53bd9bd0712964dc703c3eb109e21bb10d4e2dff20e1d' }; assert.equal(groups.size, Object.keys(hashes).length); for (const [key, { rows, geometry }] of groups) {
const original = Float32Array.from(rows), fit = fits.fit(key, original, geometry); assert.equal(hash(fit.data), hashes[key], key + ' native candidate readback');
assert.equal(fit.geometry, geometry); assert.equal(fit.count * 28, fit.data.length); assert.deepEqual(fit.spatial, Y.Visibility.prepare(fit.data, geometry)); assert.equal(fits.fit(key, fit.data, geometry), null);
const owner = original[21]; for (let n = 21; n < fit.data.length; n += 28) assert.equal(fit.data[n], owner); original[0] += .25; assert.throws(() => fits.fit(key, original, geometry), /Unexpected source/); } });
// === market-west-stair ===
{ const stair = walkWest.marketWestStair;
test('market west stair carries both directions over 16 native treads to the solid wall and blocks its flanks', () => { const { Y, T: terrain } = H.loadWalkEnv(['m2b-buildings-east-south']);
const buckets = new Map(), owner = 876, feature = Y.CAMPUS.features.find(f => f.properties.pickId === owner); const builder = new Y.Builder({ add(key, geo, matrix, color, params) { if (!buckets.has(key)) buckets.set(key, { geo, rows: [] });
const row = new Float32Array(28); row.set(matrix); row[20] = params[0]; row[21] = params[1]; buckets.get(key).rows.push(...row); } }); Y.Building151.render(builder, feature); const floors = [], walls = [], native = [], xs = [], zs = [];
for (const [key, bucket] of buckets) { const rows = Float32Array.from(bucket.rows); assert.equal(stair.fitSteps(key, rows, Y), key === '151-west-exterior-stair-box');
assert.equal(stair.fitSteps(key, rows, Y), false, 'an already fitted packet remains stable'); for (let i = 0; i < rows.length; i += 28) { rows[i + 13] += terrain.objectHeight(owner, rows[i + 12], rows[i + 14]);
if (key === '151-west-exterior-stair-box' && rows[i + 20] === 24) { native.push(rows[i + 13] + rows[i + 5] / 2); xs.push(rows[i + 12]); zs.push(rows[i + 14]); } }
stair.collect(key, () => bucket.geo, rows, Y, () => assert.fail('external stair'), (id, tri) => { assert.equal(id, owner); walls.push(...tri.flat()); }, tri => floors.push(...tri.flat())); }
assert.equal(native.length, 16); assert.equal(floors.length, 16 * 2 * 9, 'only the treads support feet'); assert(Math.abs(native.at(-1) - 4.37) < .0001); assert.deepEqual(stair.areas(), []);
floors.crossingEnd = 0; floors.obstacles = walls; terrain.registerDecks(floors); const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: { nodes: [], edges: [] }, trees: [], fenceRuns: [] });
const d = Math.hypot(xs[1] - xs[0], zs[1] - zs[0]), dx = (xs[1] - xs[0]) / d, dz = (zs[1] - zs[0]) / d;
const point = (lateral, longitudinal) => { const offset = longitudinal - (3.65 + 7 / 32); return [xs[0] + dx * offset + dz * lateral, zs[0] + dz * offset - dx * lateral]; };
const pathPts = [point(0, 2.95), ...xs.map((x, i) => [x, zs[i]]), point(0, 10.82)]; const walk = (route, levels) => { walker.position = route[0]; walker.supportPoint = null; for (let i = 1; i < route.length; i++) {
const a = route[i - 1], b = route[i], steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .045);
for (let n = 1; n <= steps; n++) { const p = a.map((v, j) => v + (b[j] - v) * n / steps); assert(walker.tryStep(p), 'blocked at ' + p + ' from ' + walker.supportFloor()); }
if (levels[i] != null) assert(Math.abs(walker.supportHeight() - levels[i]) < .0001); } }; const levels = [null, ...native, native.at(-1)]; walk(pathPts, levels);
assert.equal(walker.tryStep(point(0, 11.25)), false, 'closed return at the head'); assert(terrain.wallHits(...point(0, 11.192), native.at(-1) + .23, native.at(-1) + 1.68, .22)); walk(pathPts.slice().reverse(), levels.slice().reverse());
for (const side of [-.75, .72]) { const y = native[7], p = point(side, 6.93); assert(terrain.wallHits(...p, y + .23, y + 1.68, .22), 'handrail'); assert(terrain.wallHits(...p, 1.08, 2.4, .22), 'solid stair body');
assert.equal(walker.canStand(p), false); } });
test('bare market approaches follow the same terrain faces as the walker and meet the surrounding plate', () => {
const ctx = H.createContext(); H.loadScripts(ctx, ['data', 'math', 'geometry', 'footprints', 'visibility', 'm2c1-runtime-core']); const Y = ctx.YY, terrain = Y.CampusTerrain, key = 'weixiu-west-ground-plate';
terrain.configure(H.readJSON('data/campus-relief.json')); const geo = terrain.warp(key, Y.Geo.box()), row = new Float32Array(28); row.set(Y.M.transform([-887.5, -1.1, -170], [745, 1.8, 620], 0)); row[20] = 13; row[21] = 999999;
terrain.place(key, row, Y.Visibility.prepare(row, geo), geo, true); const tops = []; for (let i = 0; i < geo.v.length; i += 24) { const [a, b, c] = [0, 8, 16].map(j => Y.M.apply(row, [...geo.v.slice(i + j, i + j + 3), 1]));
const bx = b[0] - a[0], bz = b[2] - a[2], cx = c[0] - a[0], cz = c[2] - a[2], det = bx * cz - bz * cx; if (det < -1e-8) tops.push({ a, b, c, bx, bz, cx, cz, det }); }
const top = (x, z) => { let highest = -Infinity; for (const { a, b, c, bx, bz, cx, cz, det } of tops) { const dx = x - a[0], dz = z - a[2], u = (dx * cz - dz * cx) / det, v = (bx * dz - bz * dx) / det;
if (u >= -1e-7 && v >= -1e-7 && u + v <= 1.0000001) highest = Math.max(highest, a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1])); }
return highest; }; for (const [a, b] of [[[-802.1084, -176.4634], [-815.181, -136.742]], [[-820.35, -129.363], [-818.917, -129.395]]]) {
for (let i = 0; i <= 128; i++) { const [x, z] = a.map((v, j) => v + (b[j] - v) * i / 128); assert(Math.abs(top(x, z) - (terrain.walkHeight(x, z) + .02)) < .00001); } }
const original = terrain.objectHeight(999999, -887.5, -170) - .20; assert(Math.abs(top(-826.01, -151) - original) < .00001); const first = top(-825.99, -151), middle = top(-824, -151), last = top(-822, -151);
assert(first >= original && middle > first && last > middle); assert(first - original < .002); }); }
// === shaoyuan-east-portico ===
{ const c = H.createContext(); H.loadScripts(c, ['data', 'math', 'geometry', 'footprints', 'visibility', 'm2c2-runtime-live-west']); const { ShaoyuanEastPortico: P, Geo: G, M } = c.YY, parts = new Map();
P.emit({ add: (k, g, m) => parts.set(k, { g, m }) }); const part = n => parts.get('shaoyuan125-south-' + n), near = (a, b, tol = 7e-5) => assert.ok(Math.abs(a - b) < tol, `${a} differs from ${b}`); const height = (g, x, z) => {
let top = -Infinity; for (let i = 0; i < g.v.length; i += 24) { const [a, b, v] = [0, 8, 16].map(j => g.v.slice(i + j, i + j + 3)), det = (b[0] - a[0]) * (v[2] - a[2]) - (b[2] - a[2]) * (v[0] - a[0]); if (Math.abs(det) < 1e-10) continue;
const u = ((x - a[0]) * (v[2] - a[2]) - (z - a[2]) * (v[0] - a[0])) / det, t = ((b[0] - a[0]) * (z - a[2]) - (b[2] - a[2]) * (x - a[0])) / det;
if (u >= -1e-7 && t >= -1e-7 && u + t <= 1.0000001) top = Math.max(top, a[1] + (b[1] - a[1]) * u + (v[1] - a[1]) * t); }
return top; };
test('photographed south opening and its perpendicular return preserve the northern iron panel', () => {
const key = 'shaoyuan7-125-fretwork', frame = part('landing').m, old = M.transform([-320.2, 0, 324], [1, 1, 1], Math.PI / 2), r = new Float32Array(56);
for (const [i, x] of [[0, -5.8], [28, 5.8]]) { r.set(M.multiply(old, M.transform([x, 0, 3.05])), i); r[i + 21] = 125; }
const original = Array.from(r), g = G.box(), f = P.fit(key, r, g); assert.equal(f.geometry, g); assert.deepEqual(Array.from(r), original); assert.equal(f.count, 2);
const local = m => M.multiply(M.inverse(frame), m), a = local(f.data.subarray(0, 16)), b = local(f.data.subarray(28, 44)); near(a[12], -8); near(a[14], 2.11); near(a[0], 0); near(Math.abs(a[2]) * 3.82, 1.98);
near(b[12], 6.595); near(b[0] * 3.82, 2.23); near(b[14], 3.05); const south = part('glass').g.v; assert.ok(south.some((x, i) => i % 8 === 2 && x < 0)); assert.equal(P.collision('shaoyuan125-south-glass'), 'wall'); });
test('curved drive connects both edges to the real terrain and both edges of the raised stone landing', () => { const a = part('ramp'), row = new Float32Array(28); row.set(a.m); row[21] = 125;
const ground = (x, z) => 1.81 + .008 * (x + 320.2) + .035 * (324 - z + 13), anchor = 1.9, g = P.fitRamp(P.rampKey, a.g, row, ground, anchor); assert.equal(P.collision(P.rampKey), 'solid'); for (const f of [.01, .5, .99]) { let prev = NaN;
for (let n = 0; n <= 120; n++) { const t = n / 120, x = -17 + 9 * t, b = (1 - t) ** 2, z = (-2.18 + 3.68 * b) * (1 - f) + (1.12 + 4.38 * b) * f;
const y = height(g, x, z); assert.ok(Number.isFinite(y)); assert.ok(M.pointInPoly([x + .00001, z], P.ring()) || n === 120); if (n === 0) near(y + anchor, ground(...P.world([x, z])) + .04);
if (n === 120) { near(y, .475); near(height(part('landing').g, x + .0001, z), .475); }
if (Number.isFinite(prev)) assert.ok(Math.abs(y - prev) < .02); prev = y; } }
const f = part('landing').g; near(height(f, -5.65, 2), .475); near(height(f, -5.65, 3.41), .475); assert.equal(height(f, -6, -10.2), -Infinity); assert.equal(P.collision('shaoyuan125-south-landing'), 'solid'); });
test('the glass and its frame let a visitor turn from all three driveway tracks, then stop at the doors', () => { H.loadScripts(c, ['m2c1-runtime-core']); const T = c.YY.CampusTerrain, walls = []; for (const [key, { g, m }] of parts) {
if (P.collision(key) !== 'wall') continue; for (let i = 0; i < g.v.length; i += 8) walls.push(...M.apply(m, [...g.v.slice(i, i + 3), 1]).slice(0, 3)); }
T.registerDecks({ obstacles: walls }); const blocked = ([x, z]) => T.wallHits(...P.world([x, z]), .475 + .23, .475 + 1.68, .22); for (const f of [.18, .5, .8]) {
const z = -2.18 + 3.3 * f, track = [[-8, z], [-7.72, z + (f > .6 ? 0 : .15)], [-7.28, Math.max(-.67, z + .34)], [-6.83, .07], [-6.1, .72], [-5.65, -9.05]]; for (let i = 1; i < track.length; i++) {
const [a, b] = track[i - 1], [x, y] = track[i], n = Math.ceil(Math.hypot(x - a, y - b) / .025); for (let j = 0; j <= n; j++) assert.equal(blocked([a + (x - a) * j / n, b + (y - b) * j / n]), false); } }
assert.equal(blocked([-5.65, -9.15]), false); assert.equal(blocked([-5.65, -9.52]), true); });
test('the numbered porch is on the straight five-window range, with its north end screen outside the raised fascia', () => { const screen = P.world([0, 3.1]); near(screen[0], -314.83, .08); near(screen[1], 297.53, .08);
assert.ok(Math.hypot(screen[0] + 317.1, screen[1] - 324) > 26); const old = M.transform([-320.2, 0, 324], [1, 1, 1], Math.PI / 2);
const make = (u, y, v, w, h, d, mat) => { const r = new Float32Array(28); r.set(M.multiply(old, M.transform([u, y, v], [w, h, d]))); r[20] = mat; r[21] = 125; return r; };
const edge = make(0, 4.8, 1.8, 18.5, .4, 4.1, 29), cap = make(0, 5.03, 1.8, 18.8, .1, 4.3, 29); for (const r of [edge, cap]) assert.equal(P.fitRow('box', r, 0), true); near(edge[13] - edge[5] / 2, 4.14); near(cap[13] + cap[5] / 2, 4.83);
const roofHalf = Math.hypot(cap[0], cap[2]) / (2 * P.scale), roofCentre = P.local([cap[12], cap[14]])[0]; assert.ok(roofCentre + roofHalf > 5.48 && roofCentre + roofHalf < 5.75); for (const x of [-8, -3.6, 3.6, 8]) {
const r = make(x, 2.3, 3.1, .58, 4.6, .65, 24); assert.ok(P.fitRow('box', r, 0)); assert.ok(P.isPier('box', r, 0)); near(r[13] - r[5] / 2, 0); near(r[13] + r[5] / 2, edge[13] - edge[5] / 2); }
for (let i = 0; i < 4; i++) { const r = make(0, .08 + i * .105, 5.02 - i * .37, 17, .16, 1, 10); assert.equal(P.isTread(r, 0), i); P.fitRow('box', r, 0); assert.equal(P.isTread(r, 0), i); }
const oldWall = c.YY.Footprints.walls(c.YY.CAMPUS.features.find(f => f.properties.pickId === 125).geometry, .25, 12.2); const rr = new Float32Array(28); rr.set(M.identity()); rr[21] = 125;
assert.deepEqual(P.fit('shaoyuan125-entry164-cut-1', rr, G.box()).geometry.v, oldWall.v); const court = new Map(); P.emitCourt({ add: (k, g) => court.set(k, g) }); const paving = court.get('site-walk-shaoyuan-paving');
for (const [u, v] of [[-22, 6], [-7, 7], [10.2, 10]]) { const q = P.world([u, v]); assert.ok(Number.isFinite(height(paving, ...q)), [u, v].join(',')); assert.ok(P.forecourtHeight(u, v) !== null); }
for (const u of [-14, 0, 16]) { assert.equal(height(paving, ...P.world([u, 9])), -Infinity); assert.equal(P.forecourtHeight(u, 9), null); } });
test('the rooftop name reuses both atlas halves at equal stroke scale, with both character feet on the roof', () => { const r = new Float32Array(28); r.set(M.transform([-322.50, 13.95, 324], [4.71579, 1.178947, 1], Math.PI / 2));
r[20] = 8; r[21] = 125; r.set([.125, .65625, .125, .03125], 24); assert.ok(P.fitRow('plane', r, 0));
let second = null; P.emit({ add: (key, g, m, color, meta, uv) => { if (key === 'shaoyuan125-range-roof-yuan') second = { m, meta, uv }; } });
assert.ok(second); near(r[24] + r[26], second.uv[0]); near(r[26], second.uv[2]); near(second.uv[0] + second.uv[2], .25); near(Math.hypot(r[0], r[2]), 5.94); near(r[5], 2.97); near(second.m[5], r[5]);
near(Math.hypot(r[12] - second.m[12], r[14] - second.m[14]), 7.27); near(r[13] + 2.4 * (15.0883 - 15.41), 14.78, .04); near(second.m[13] + 2.4 * (15.0906 - 15.41), 14.78, .04); });
test('the four front treads share the rise from the new forecourt and leave a paved lane in front of the flower bed', () => { H.loadScripts(c, ['m2c1-runtime-core']);
const T = c.YY.CampusTerrain; T.configure(H.readJSON('data/campus-relief.json')); const old = M.transform([-320.2, 0, 324], [1, 1, 1], Math.PI / 2), tops = []; for (let k = 0; k < 4; k++) {
const r = new Float32Array(28); r.set(M.multiply(old, M.transform([0, .08 + k * .105, 5.02 - k * .37], [17, .16, 1]))); r[20] = 10; r[21] = 125;
assert.ok(P.fitRow('box', r, 0)); tops.push(r[13] + r[5] / 2 + T.objectHeight(125, r[12], r[14])); near(P.local([r[12], r[14]])[1], 4.22 - k * .37); }
const toe = P.world([0, 4.73]), bed = T.height(...toe) + .04, top = T.objectHeight(125, ...toe) + .475, rise = (top - bed) / 4; near(tops[3], top); assert.ok(rise > .13 && rise < .17);
for (let k = 0; k < 4; k++) near(tops[k], bed + rise * (k + 1)); for (const u of [-6.2, -5.65, -4.0]) for (const v of [4.98, 5.25, 5.56]) assert.notEqual(P.forecourtHeight(u, v), null); }); }
// === shaoyuan-four-lobby ===
{ const context = H.createContext(); H.loadScripts(context, ['data', 'math', 'geometry', 'footprints', 'models', 'visibility', 'architecture-v30', 'm2c1-runtime-core', 'm2b-buildings-west-central', 'm2c2-runtime-offline-west']);
const Y = context.YY, entrance = Y.ShaoyuanFourLobby, owner = 117, lobby = Y.Building031; Y.CampusTerrain.configure(H.readJSON('data/campus-relief.json')); const collector = () => { const buckets = new Map();
return { buckets, add(key, g, m, c, meta) { if (!buckets.has(key)) buckets.set(key, { g, rows: [] }); buckets.get(key).rows.push(...m, ...Y.M.color(c), 1, ...meta, 0, 0, 1, 1); } }; };
test('the photographed curtain wall replaces the same opaque hall and preserves its roof, west return and room partition', () => {
const e = collector(), builder = Object.assign(Object.create(Y.Builder.prototype), { e, cache: {}, origin: [0, 0, 0], rotation: 0, id: owner, anim: 0 });
lobby.render(builder, Y.CAMPUS.features.find(f => f.properties.pickId === owner), () => {}); const walls = [], datum = Y.CampusTerrain.objectHeight(owner, 0, 0);
const key = '031-single-storey-south-lobby-box', partition = '031-single-storey-south-lobby-031-lobby-plan-partition-box'; assert(!entrance.handles(partition)); assert.equal(e.buckets.get(partition).rows.length, 4 * 28);
for (const [k, input] of e.buckets) { if (!entrance.handles(k)) continue; const src = new Float32Array(input.rows), fit = entrance.fit(k, src, null, input.g); assert.equal(entrance.fit(k, fit.data, fit.spatial, input.g), null);
const relief = fit.data.slice(); for (let i = 0; i < relief.length; i += 28) relief[i + 13] += datum; entrance.collect(k, () => input.g, relief, Y, null, (id, tri) => { assert.equal(id, owner); walls.push(...tri.flat()); }, () => {});
const rows = Array.from({ length: fit.count }, (_, i) => fit.data.subarray(i * 28, i * 28 + 28)); assert(rows.every(r => r[21] === owner)); if (k === key) {
assert.deepEqual(rows[0], src.subarray(0, 28)); assert.deepEqual(rows[1], src.subarray(28, 56)); assert(!rows.some(r => Math.abs(Math.hypot(r[0], r[2]) - 6.8) < .001 && Math.abs(r[5] - 3.1) < .001));
assert(rows.filter(r => r[20] === 28).length >= 8); } }
const paving = []; paving.obstacles = walls; Y.CampusTerrain.registerDecks(paving); const blocked = (u, v) => Y.CampusTerrain.wallHits(...lobby.world(u, v), datum + .76, datum + 2.21, .22);
for (const v of [13.65, 14.45, 14.85, 15.25, 16.55]) { assert(!blocked(36.1, v)); assert(blocked(35.60, v)); }
for (const u of [30.5, 32.75, 34.9]) { assert(!blocked(u, 17.85)); assert(blocked(u, 17.47)); } });
test('four rises, the level door landing and adjacent ramp have the same visible and walkable tops', () => { const e = collector(); entrance.emit(e); const terrain = Y.CampusTerrain, datum = terrain.objectHeight(owner, 0, 0), walk = [];
for (const [key, { g, rows }] of e.buckets) { const raised = new Float32Array(rows); for (let i = 0; i < raised.length; i += 28) raised[i + 13] += datum;
entrance.collect(key, () => g, raised, Y, null, () => {}, tri => walk.push(...tri.flat())); }
terrain.registerDecks(walk); const floor = (u, v) => terrain.walkFloor(...lobby.world(u, v)); const s = [38.4, 38.05, 37.70, 37.35, 35.48].map(u => floor(u, 14.85) - datum);
for (let i = 0; i < 4; i++) assert(Math.abs(s[i] - (.14 + i * .13)) < .002); assert(Math.abs(s[4] - s[3]) < .001); const rampV = 12.57, top = floor(37.35, rampV), mid = floor(41.50, rampV), toe = floor(45.57, rampV);
assert(Math.abs(top - datum - .53) < .001 && top > mid && mid > toe); assert(Math.abs(toe - floor(45.63, rampV)) < .012);
for (const u of [29, 32.4, 35.7, 38.5, 43.3, 46.8]) for (const v of [17.31, 18.5, 20, 21.5]) assert(Number.isFinite(floor(u, v)), u + ' / ' + v); const kerb = lobby.world(37, 21.899);
assert(Math.abs(terrain.walkFloor(...kerb) - terrain.height(...kerb) - .202) < .012);
for (const [u, v] of [[28.82, 21.98], [47.01, 21.792]]) { const p = lobby.world(u, v); assert(Math.abs(terrain.walkFloor(...p) - terrain.height(...p) - .12) < .01); } }); }
// === shaoyuan-restaurant-approach ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['data', 'math', 'geometry', 'm2c1-bake-core', 'm2c2-runtime-live-east', 'walk-network']);
const Y = ctx.YY, site = Y.ShaoyuanRestaurantApproach, distance = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
test('the mapped west restaurant approach turns onto the runner and ends outside the glazing', () => { const old = site.way.geometry.coordinates, line = site.passage(site.source, old), last = line.at(-1);
const local = ([x, z]) => { const r = Math.atan2(2.676, 53.096); return [(x + 392.448) * Math.cos(r) - (z - 256.756) * Math.sin(r), (x + 392.448) * Math.sin(r) + (z - 256.756) * Math.cos(r)]; }; assert.strictEqual(old[0], line[0]);
assert.ok(distance(local(line[1]), [5.65, -6.25]) < .001 && distance(local(last), [5.65, -4.09]) < .001); assert.ok(distance(local(site.paving.at(-1)), [5.65, -5.15]) < .001);
assert.deepEqual(site.passage(site.source, old.slice().reverse()), line.slice().reverse()); assert.equal(site.passage('way/128753717', old), null); assert.deepEqual(site.way.properties.modelPlan.coordinates, line);
const nodes = old.map((p, id) => ({ id, p, links: [{ edge: 0, to: 1 - id, cost: distance(...old) }] })); const edges = [{ id: 0, a: 0, b: 1, points: old, source: site.source, length: distance(...old) }];
const graph = Y.WalkNetwork.walkingGraph({ nodes, edges }); assert.ok(graph.polylineEdges.has(0)); assert.deepEqual(graph.nodes[1].p, last); assert.equal(graph.nodes[0].links[0].cost, distance(line[0], line[1]) + distance(line[1], last));
assert.deepEqual(Array.from(nodes[1].p), [-382.993, 256.279]); });
test('the only replaced surface is the original two-metre footway and its paving stops at the toe', () => { const make = line => Float32Array.from(Y.Geo.ribbon(line, 2, .12).v);
const old = make(site.way.geometry.coordinates), near = make([[-384, 249], [-377, 256]]), src = new Float32Array([...old, ...near]); const output = Y.WalkNetwork.fitPavedWays(src), fitted = make(site.paving);
assert.equal(output.length, fitted.length + near.length); assert.deepEqual(output.slice(fitted.length), near); for (let i = 0; i < fitted.length; i += 8) { assert.equal(output[i], fitted[i]); assert.equal(output[i + 2], fitted[i + 2]); }
assert.strictEqual(Y.WalkNetwork.fitPavedWays(near), near); }); }
// === shaoyuan119-landing326 ===
{ const fullLate = H.readSrc('m2c2-bake-late'), f = { properties: { pickId: 119, id: 'way/240832231' } };
const s119 = fullLate.slice(fullLate.indexOf("K.wrapRender(A,'render',f=>f.properties.pickId===119"), fullLate.indexOf('// 10. union338')); const makeKit = () => ({
wrapRender(obj, name, match, fn) { const prev = obj[name]; obj[name] = function (b, feat, add) { return match(feat) ? fn.call(this, b, feat, add, prev) : prev.call(this, b, feat, add); }; },
withProp(obj, prop, make, fn) { const own = Object.hasOwn(obj, prop), orig = obj[prop]; obj[prop] = make(); try { return fn(); } finally { if (own) obj[prop] = orig; else delete obj[prop]; } } });
test('landing wrapper preserves original exceptions and restores add ownership', () => { for (const own of [true, false]) {
const original = () => {}, engine = own ? { add: original } : Object.create({ add: original }), failure = new Error('renderer-original'); const ctx = vm.createContext({ YY: { Architecture30: { render() { throw failure; } } } });
ctx.Y = ctx.YY; ctx.A = ctx.YY.Architecture30; ctx.K = makeKit(); vm.runInContext(s119, ctx); assert.throws(() => ctx.YY.Architecture30.render({ e: engine }, f), e => e === failure);
assert.equal(engine.add, original); assert.equal(Object.hasOwn(engine, 'add'), own); }
const engine = { add() {} }, original = engine.add, ctx = vm.createContext({ YY: { Architecture30: { render() { return 'completed'; } } } }); ctx.Y = ctx.YY; ctx.A = ctx.YY.Architecture30; ctx.K = makeKit(); vm.runInContext(s119, ctx);
assert.throws(() => ctx.YY.Architecture30.render({ e: engine }, f), /Expected one existing top tread/); assert.equal(engine.add, original);
assert.equal(ctx.YY.Architecture30.render({ e: engine }, { properties: { pickId: 0 } }), 'completed'); });
test('complete chain changes exactly one existing landing instance and preserves cached meshes', () => { function capture(skip) { const { Y } = H.loadIndexChain({ until: 'src/scene-v29.js',
transform: (rel, src) => (skip && rel === 'src/m2c2-bake-late.js') ? src.replace(s119, '') : src }); const e = Object.assign(Object.create(Y.Engine.prototype), { buckets: new Map(), stats: { instances: 0 } }), rows = [], original = e.add;
e.add = function (k, g, m, c, p, uv) { original.call(this, k, g, m, c, p, uv); const v = this.buckets.get(k).geometry.v;
rows.push({ k, hash: crypto.createHash('sha256').update(Buffer.from(v.buffer, v.byteOffset, v.byteLength)).digest('hex'), m: Array.from(m), c, p: Array.from(p), uv: uv && Array.from(uv) }); };
const b = new Y.Builder(e), feat = Y.CAMPUS.features.find(f => f.properties.pickId === 119);
const result = Y.Landscape42.withElevation(b, feat, () => Y.Architecture30.render(b, feat, (k, g, c, mat, id) => e.add(k, g, Y.M.identity(), c, [mat, id, 0, 0]))); return { rows, datum: Y.Shaoyuan119Landing326, result }; }
const a = capture(true), b = capture(false); assert.equal(a.rows.length, 563); assert.equal(b.rows.length, a.rows.length); assert.deepEqual(JSON.parse(JSON.stringify(a.result)), JSON.parse(JSON.stringify(b.result))); const changes = [];
for (let i = 0; i < a.rows.length; i++) { assert.deepEqual({ ...a.rows[i], m: null }, { ...b.rows[i], m: null }); if (JSON.stringify(a.rows[i].m) !== JSON.stringify(b.rows[i].m)) changes.push(i); }
assert.deepEqual(changes, [529]); assert.ok(b.datum.gap > .3 && b.datum.gap < .5); assert.equal(b.datum.base, .045); assert.ok(Math.abs(b.datum.top - b.datum.backingBottom) < 1e-6);
assert.ok(Math.abs(b.datum.newDepth - b.datum.depth - b.datum.gap) < 1e-8); }); }
