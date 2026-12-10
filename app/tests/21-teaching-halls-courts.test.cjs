'use strict';
const { test, assert, fs, path, vm, crypto, zlib, ...H } = require('./helpers/vm-harness.cjs'); const walkCentral = require('../tools/walk-guides-central.cjs'); const huangEastWalk = walkCentral.huangEastWalk;
const teachOneCollector = walkCentral.teachingOneWalk; const libTeachFit = walkCentral.libraryTeachingEntranceGuides; const teachWest = walkCentral.teachingWestWalk; const teachHealthCompile = require('../tools/teaching-health-guides.cjs');
const bakeWalkAccess = require('../tools/bake-walk-access.cjs'); const packet = 'assets/runtime-v46/scene/relief-walkways.json'; const hasPacket = fs.existsSync(path.join(H.APP, packet));
// === classroom-road-route ===
{ const { Y } = H.loadWalkEnv(['m2c1-bake-adapters', 'walk-route-search', 'walk-network', 'm2c1-runtime-core']); const stop = [361.4700, 436.9392], p = (dx, dz) => [stop[0] + dx, stop[1] + dz];
const a = p(-8, 0), b = p(12, 0), q = p(-8, 14), r = p(12, 14); const network = H.buildRawNetwork([[a, b], [a, q], [q, r], [r, b]].map((points, i) => ({ points, source: i ? 'way/' + i : 'way/595592769', w: 4, kind: 'service' })));
const edge = network.edges.find(e => e.source === 'way/595592769'), campus = { network, walkAccess: [] };
const at = (from, mask = 0) => Y.CampusArrivals.planClassroom({ ...campus, walkAccess: mask ? [(edge.id << 2) | mask] : [] }, from, stop, 90);
const length = points => points.slice(1).reduce((d, v, i) => d + Math.hypot(v[0] - points[i][0], v[1] - points[i][1]), 0);
test('either junction approaches the station without travelling the rest of its mapped edge', () => { for (const [from, expected, id] of [[a, 8, 9706], [b, 12, 9707]]) { const route = at(from); assert.equal(route.length, expected);
assert.equal(route.arrivalOverlay, id); assert.equal(route.nodeIds.length, 1); assert.deepEqual([...route.points.at(-1)], stop); assert.deepEqual(Array.from(Y.Network.pathEdges(network, route.nodeIds)), []);
assert(Math.abs(length(route.points) - route.length) < 1e-6); assert.deepEqual([...Y.Network.sample(route.points, route.length).point], stop); } });
test('a directional closure may require the opposite junction, while blocked ends keep the existing arrival', () => { for (const [start, mask, overlay, dist] of [[a, 1, 9707, 60], [b, 2, 9706, 56]]) { const route = at(start, mask);
assert.equal(route.arrivalOverlay, overlay); assert.equal(route.length, dist); assert.equal(length(route.points), dist); assert.ok(!Y.Network.pathEdges(network, route.nodeIds).includes(edge.id));
assert.equal(new Set(route.points.map(v => v.join(','))).size, route.points.length); }
const blocked = at(b, 3); assert.equal(blocked.arrivalOverlay, undefined); assert.ok(blocked.points.every(v => Math.hypot(v[0] - stop[0], v[1] - stop[1]) > 1));
const duplicate = at(stop); assert.equal(duplicate.length, 0); assert.equal(duplicate.arrivalOverlay, undefined); const old = Y.WalkNetwork.plan, sentinel = { mapOnly: true, points: [a, b], nodeIds: [0, 1], length: 20 };
try { Y.WalkNetwork.plan = () => sentinel; assert.equal(at(a), sentinel); } finally { Y.WalkNetwork.plan = old; } });
test('the two coloured pieces occupy complementary lengths of the same road and have their own pick IDs', () => { const savedWarp = Y.Landscape42?.warp; Y.Landscape42 = { ...Y.Landscape42, warp: g => g }; const pieces = [];
try { Y.CampusArrivals.emit({ add(key, g, m, col, meta) { if (key === 'route-9706' || key === 'route-9707') pieces.push({ key, g, meta }); } }, network); }
finally { if (savedWarp) Y.Landscape42.warp = savedWarp; }
assert.equal(pieces.length, 2); for (const [i, { key, g, meta }] of pieces.entries()) { assert.equal(key, 'route-' + (9706 + i)); assert.equal(meta[1], 950000 + 9706 + i);
const xs = []; for (let j = 0; j < g.v.length; j += 8) xs.push(g.v[j]); assert(Math.abs(Math.min(...xs) - (i ? stop[0] : a[0])) < 1e-5); assert(Math.abs(Math.max(...xs) - (i ? b[0] : stop[0])) < 1e-5); } }); }
// === geology-teaching-walk ===
test('Old Geology Hall keeps both stairs continuous to their landings and stops at the closed doors', { skip: !hasPacket }, () => { const { Y, T: t } = H.loadWalkEnv(); t.registerDecks(H.readJSON(packet));
const network = { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: [[147, 154], [148, 154]], w: 2 }] }; const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, { network, trees: [], fenceRuns: [] }); assert(t.hasCourt(185));
for (const [x, z, direction] of [[149.227104515, 181.859385445, 1], [148.324491984, 165.424152236, -1]]) { const r = Math.atan2(3.453, 62.874), ux = Math.sin(r) * direction, uz = Math.cos(r) * direction;
const at = (d, offset) => [x + ux * d + uz * offset, z + uz * d - ux * offset], base = t.objectHeight(185, x, z); for (const offset of [0, -.8, .8]) {
for (const [d, h] of [[1.45, .18], [1.08, .36], [.76, .54], [.35, .54]]) assert(Math.abs(t.courtFloor(185, ...at(d, offset)) - base - h) < .001, 'grounded step ' + [d, h]);
const origin = at(4, offset); assert(walker.enterNearby(origin)); assert(Math.hypot(walker.position[0] - origin[0], walker.position[1] - origin[1]) < .01); const trace = [origin];
for (let i = 1; i <= 61; i++) { const next = at(4 - i * .06, offset); assert(walker.tryStep(next), 'approach ' + [direction, offset, i]); trace.push(next); }
for (const q of trace.slice(0, -1).reverse()) assert(walker.tryStep(q), 'return down three treads'); }
assert(!walker.allowed(at(-.35, 0)), 'closed inner door'); assert(!walker.allowed(at(.1, 4.3)), 'solid adjacent wall'); assert.equal(t.courtFloor(185, ...at(-1, 0)), null, 'no support inside the building'); } });
// === huang-east-walk ===
{ const { Y, T } = H.loadWalkEnv(); const options = { skip: !hasPacket }, point = Y.ScienceTeachingEastSteps.point, source = 'way/1159305375', road = Y.CAMPUS.features.find(f => f.properties.id === source);
const network = hasPacket ? H.readJSON('assets/runtime-v46/scene/relief-effective.json').campus.network : null; const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const setup = () => { T.configure(H.readJSON('data/campus-relief.json')); T.registerDecks(H.readJSON(packet)); return Y.WalkNetwork.createWalker(Y.CAMPUS, { network }, { clock: () => 0, immediate: () => true }); };
const travel = (w, to, check) => { const from = w.position.slice(), n = Math.ceil(distance(from, to) / .035); for (let i = 1; i <= n; i++) { const p = from.map((x, k) => x + (to[k] - x) * i / n); assert(w.tryStep(p), 'blocked at ' + p + ' from ' + w.position); check?.(p, w.supportHeight()); } };
const target = () => Y.ScienceTeachingEastSteps.visitorStop;
const visit = () => { const route = Y.WalkNetwork.plan({ network }, road.geometry.coordinates[0], target()); assert(route && distance(route.points.at(-1), target()) < .001); return route; };
test('the Science Road approach climbs the four fitted stone levels and returns without crossing the door or rails', options, () => { const w = setup(), route = visit(), approach = route.points.slice(0, -1), door = target();
assert.equal(T.buildingPorches.filter(q => q.pickId === 183).length, 2, 'independent west and east entrances'); assert(T.hasFittedPath(source)); assert(w.enterNearby(approach[0]));
const datum = T.objectHeight(183, ...door), levels = new Set(), sample = (p, h) => { const top = T.courtFloor(183, ...p); if (top != null) { assert(Math.abs(h - top) < .001, 'feet on stone'); levels.add(Math.round((top - datum) * 1000)); } };
for (const p of approach.slice(1)) travel(w, p); travel(w, door, sample); assert.deepEqual([...levels], [129, 256, 383, 510]); const [u, v] = Y.ScienceTeachingEastEntry.local(...door); let denied = false;
for (let i = 1; i <= 30; i++) if (!w.tryStep(point(u - i * .02, v))) { denied = true; break; }
assert(denied); assert(distance(w.position, door) < .20, 'closed glazing at the visitor stop'); assert(T.wallHits(...point(1.74, v), datum + .90, datum + 1.90, .22)); assert(!w.allowed(point(-1, v)), 'solid wing behind the mapped wall');
levels.clear(); travel(w, approach.at(-1), sample); assert.deepEqual([...levels], [510, 383, 256, 129]); for (const p of approach.slice(0, -1).reverse()) travel(w, p); for (const lane of [-3.3, 2.3]) {
for (const p of approach.slice(1)) travel(w, p); travel(w, point(7, lane)); levels.clear(); travel(w, point(u, lane), sample); assert.deepEqual([...levels], [129, 256, 383, 510]); travel(w, point(7, lane)); travel(w, approach.at(-1));
for (const p of approach.slice(0, -1).reverse()) travel(w, p); }
for (const lane of [-7.02, 3.52]) { assert(T.wallHits(...point(3.5, lane), datum + .05, datum + .40, .12), 'stone side'); const rail = point(3.5, lane - Math.sign(lane) * .12); assert(T.wallHits(...rail, datum + .51 + .3, datum + .51 + 1.68, .22), 'rail'); assert(!w.canStand(rail)); }
for (const p of [point(2.885, -13), point(3.09, 12)]) { const ground = T.height(...p); assert(T.wallHits(...p, ground + .25, ground + .50, .15), 'stone planter wall'); assert(!w.allowed(p)); } });
test('guided walking retains the Science Road junction and reaches the photographed east door in both directions', options, () => { const w = setup(), start = road.geometry.coordinates[0], stop = target(), forward = visit();
const base = network.edges.filter(e => e.source === source).at(-1); assert(distance(base.points.at(-1), road.geometry.coordinates.at(-1)) < .001); assert(distance(base.points.at(-1), stop) > 1.5); assert(w.enterNearby(start));
for (const route of [forward, Y.WalkNetwork.plan({ network }, stop, start)]) { assert(route); const frames = Math.ceil(route.length / (2.1 * .05));
for (let i = 1; i <= frames; i++) assert(w.follow(route, route.length * i / frames, .05), 'guided walk at frame ' + i); assert(distance(w.position, route.points.at(-1)) < 1e-6); }
assert(distance(w.position, start) < 1e-6); });
test('each fitted route strip stays on the courtyard paving and the four east tread tops', options, () => { const w = setup(), edges = Y.WalkNetwork.walkingGraph(network).edges.filter(e => e.source === source);
assert.equal(edges.length, 2); const levels = new Set(); const area = (v, i) => Math.abs((v[i + 8] - v[i]) * (v[i + 18] - v[i + 2]) - (v[i + 10] - v[i + 2]) * (v[i + 16] - v[i])) / 2; for (const edge of edges) {
const guide = Y.BridgeGuides.fit('route-' + edge.id); assert(guide); const v = guide.v; let covered = 0; for (let i = 0; i < v.length; i += 24) { const a = area(v, i); covered += a; if (a < .00001) continue;
const x = (v[i] + v[i + 8] + v[i + 16]) / 3, z = (v[i + 2] + v[i + 10] + v[i + 18]) / 3; const h = (v[i + 1] + v[i + 9] + v[i + 17]) / 3 - .20, top = T.courtFloor(183, x, z);
assert(Math.abs(h - (top ?? w.surface(x, z))) < .002, 'guide height at ' + [x, z]); if (top != null) levels.add(Math.round((top - T.objectHeight(183, x, z)) * 1000)); }
const original = Y.Geo.ribbon(edge.points, 1.8, .32).v; let areaBefore = 0; for (let i = 0; i < original.length; i += 24) areaBefore += area(original, i); assert(Math.abs(covered - areaBefore) < .002); }
assert.deepEqual([...levels].sort((a, b) => a - b), [129, 256, 383, 510]); }); }
// === teaching-court-entries ===
{
test('the two teaching elevations retain independent window layouts and five north-roof upstands', () => { const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry', 'm2c2-runtime-live-east']); const Y = ctx.YY, q = new Map();
const collector = { add(key, g, m, c, p) { assert.ok(g.v.length > 0 && g.v.length % 24 === 0 && g.v.every(Number.isFinite) && m.every(Number.isFinite)); if (!q.has(key)) q.set(key, []); q.get(key).push(p[1]); } };
Y.TeachingThreeCourt.emit(collector); Y.TeachingFourCourt.emit(collector); assert.equal(q.get('teaching91-court-clerestory-0-glass').length, 8); assert.deepEqual(q.get('teaching91-court-roof-upstands'), [91, 91, 91, 91, 91]);
assert.equal(q.get('teaching90-court-north-end-0-glass').length, 1); for (const side of ['southwest', 'southeast']) assert.equal(q.get('teaching91-' + side + '-step').length, 4);
assert.equal(q.get('teaching90-court-paired-sash').length, 24); const rows = new Float32Array(28 * 3), bounds = new Float32Array(5 * 3), geometry = {};
for (let i = 0; i < 3; i++) { rows[i * 28 + 12] = 321.96; rows[i * 28 + 13] = 14.865875; rows[i * 28 + 14] = 457.7567; rows[i * 28 + 21] = [90, 91, 92][i]; bounds[i * 5] = i; }
const fit = Y.TeachingThreeCourt.fit('v30-recessFrametrue', rows, bounds, geometry); assert.equal(fit.count, 2); assert.equal(fit.geometry, geometry); assert.equal(fit.data[21], 90); assert.equal(fit.data[49], 92);
assert.deepEqual([...fit.spatial], [0, 0, 0, 0, 0, 2, 0, 0, 0, 0]); assert.equal(Y.TeachingThreeCourt.fit('v30-recessFrametrue', fit.data, fit.spatial, geometry), null); });
test('the two mapped southern entrances, both older corner thresholds and the east stair of Teaching No. 4 support return walks', { skip: !hasPacket }, () => { const { Y, T: t } = H.loadWalkEnv(); t.registerDecks(H.readJSON(packet));
const campus = { network: { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: [[361.6, 438], [362, 458]], w: 3 }] }, trees: [], fenceRuns: [] }; const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, campus);
for (const [x, faceZ] of [[342, 421.03], [349, 420.51], [352.30, 420.27]]) { walker.position = [x, 417]; walker.supportPoint = null; for (let z = 417.04; z < faceZ + .4; z += .04) if (!walker.tryStep([x, z])) break;
assert.ok(walker.position[1] >= faceZ - .34 && walker.position[1] < faceZ); assert.ok(walker.snapBlocked([x, faceZ + .4])); }
for (const [a, b] of [[[341, 419.3], [359, 419.3]], [[358, 417], [358, 430]]]) { walker.position = a; walker.supportPoint = null; const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .1);
for (let k = 1; k <= n; k++) assert.ok(walker.tryStep(a.map((v, j) => v + (b[j] - v) * k / n))); }
for (const [owner, start, through, expected] of [[90, [361.60, 436.93], [356.35, 437.32], [.1201, .2401, .3602]], [91, [362, 458.52], [353.68, 458.83], [.12]], [91, [351.32, 454.2], [351.42, 456.65], [.12]],
[91, [300.31, 491.70], [299.75, 483.57], [.413, .533, .653, .773]], [91, [348.32, 489.10], [347.68, 480.48], [.295, .415, .535, .655]]]) {
assert.ok(t.hasCourt(owner)); const heights = [], visited = [start], datum = t.objectHeight(owner, ...through); walker.position = start; walker.supportPoint = null;
const count = Math.ceil(Math.hypot(through[0] - start[0], through[1] - start[1]) / .035);
for (let i = 1; i <= count; i++) { const q = start.map((x, j) => x + (through[j] - x) * i / count); if (!walker.tryStep(q)) break; visited.push(q); heights.push(walker.supportHeight() - datum); }
for (const level of expected) assert.ok(heights.some(v => Math.abs(v - level) < .002), owner + ' actual floor ' + level); assert.ok(Math.abs(heights.at(-1) - expected.at(-1)) < .002);
assert.ok(!walker.allowed(through) || !walker.canStand(through)); for (const q of visited.slice(0, -1).reverse()) assert.ok(walker.tryStep(q)); } });
test('Teaching No. 3 southwest steps share a level turn with the railed southern ramp', { skip: !hasPacket }, () => { const { Y, T: t } = H.loadWalkEnv(); t.registerDecks(H.readJSON(packet));
const stair = [299.904, 485.654], head = [299.819, 484.355], turn = [301.903, 484.188], tip = [302.125, 487.608], street = [302.19, 488.61];
const campus = { network: { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: [head, turn, tip], w: 2 }] }, trees: [], fenceRuns: [] }; const w = Y.WalkNetwork.createWalker(Y.CAMPUS, campus), datum = t.objectHeight(91, ...head);
const takeRoute = points => { w.position = points[0]; w.supportPoint = null; const ys = [w.supportFloor()];
for (let j = 1; j < points.length; j++) { const a = points[j - 1], b = points[j], dx = b[0] - a[0], dz = b[1] - a[1], n = Math.ceil(Math.hypot(dx, dz) / .03); for (let i = 1; i <= n; i++) { if (!w.tryStep([a[0] + dx * i / n, a[1] + dz * i / n])) return { ok: false, ys }; ys.push(w.supportFloor()); } }
return { ok: true, ys }; }; for (const p of [[street, tip, turn, head, stair], [stair, head, turn, tip, street]]) assert.ok(takeRoute(p).ok); const landing = takeRoute([head, turn]), ramp = takeRoute([turn, tip]);
assert.ok(landing.ys.every(y => Math.abs(y - datum - .773) < .002) && ramp.ys.at(-1) < datum + .32); assert.ok(ramp.ys.every((y, i) => !i || y <= ramp.ys[i - 1] + .003 && ramp.ys[i - 1] - y < .025));
assert.ok(!takeRoute([[302.012, 486.015], [300.535, 486.112]]).ok && !takeRoute([[302.929, 484.402], [301.831, 484.474]]).ok); }); }
// === teaching-court-route ===
test('the original footway, stair and exterior footway meet at both ends of the fitted flight', () => { const { Y } = H.loadWalkEnv(['m2c1-bake-adapters', 'walk-route-search', 'teaching-courtyard', 'walk-network', 'm2c2-bake-late']);
const ways = new Set(['way/240825558', 'way/240825559', 'way/1157605800', 'way/1157605801', 'way/1157605802']); const roads = Y.CAMPUS.features.filter(f => ways.has(f.properties.id));
const network = H.buildRawNetwork(roads.map(f => ({ points: f.geometry.coordinates, source: f.properties.id, kind: f.properties.tags.highway, w: f.properties.width })));
const court = Y.TeachingCourtyard, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); const original = JSON.stringify(network), g = Y.WalkNetwork.walkingGraph(network);
const parts = g.edges.filter(e => court.bridgeLeg(e) >= 0).sort((a, b) => court.bridgeLeg(a) - court.bridgeLeg(b)); assert.deepEqual(Array.from(parts, e => e.kind), ['footway', 'steps', 'footway', 'footway', 'footway']);
const [bridge, steps, outside, returnPath, east] = parts, stair = court.bridgeStair;
assert(dist(bridge.points[0], court.entry) < 1e-5 && dist(bridge.points.at(-1), steps.points[0]) < 1e-5 && dist(steps.points.at(-1), outside.points[0]) < 1e-5);
const [head, foot] = steps.points.map(q => court.local(...q)), u = (stair.west + stair.east) / 2;
assert(Math.abs(head[0] - u) < 1e-5 && Math.abs(foot[0] - u) < 1e-5 && head[1] <= stair.head && stair.head - head[1] < .04 && Math.abs(foot[1] - stair.head - stair.count * stair.going) < 1e-5);
assert(dist(returnPath.points[0], outside.points.at(-1)) < 1e-5 && dist(east.points[0], outside.points.at(-1)) < 1e-5);
assert(dist(returnPath.points[1], network.edges[returnPath.id].points[0]) < 1e-5 && dist(returnPath.points.at(-1), network.edges[returnPath.id].points.at(-1)) < 1e-5);
assert(Math.abs(court.local(...outside.points.at(-1))[0] - 13.8) < 1e-5); const beyond = g.edges.filter(e => e.source === outside.source && e !== outside && e !== returnPath);
assert(beyond.length > 0 && beyond.every(e => e === network.edges[e.id])); const expected = [...bridge.points, ...steps.points.slice(1), ...outside.points.slice(1)]; for (const route of [expected, expected.slice().reverse()]) {
const r = Y.WalkNetwork.plan({ network }, route[0], route.at(-1)); assert(r && !r.mapOnly); assert.equal(r.points.length, route.length); assert(r.points.every((p, i) => dist(p, route[i]) < 1e-5));
assert(Math.abs(r.length - route.slice(1).reduce((sum, p, i) => sum + dist(p, route[i]), 0)) < 1e-5); }
assert.equal(JSON.stringify(network), original); });
// === teaching-courtyard ===
{ const { ctx, Y } = (() => { const c = H.createContext(); H.loadScripts(c, ['data', 'math', 'geometry', 'footprints', 'teaching-courtyard', 'm2c1-runtime-core']); return { ctx: c, Y: c.YY }; })();
const c = Y.TeachingCourtyard, t = Y.CampusTerrain, G = Y.Geo;
test('the two surveyed classroom walls share an invertible metre frame', () => { const r = c.feature.geometry.coordinates[0];
for (const [u, v, reference] of [[0, 0, r[3]], [0, c.length, r[4]], [Math.hypot(r[2][0] - r[3][0], r[2][1] - r[3][1]), 0, r[2]]]) { const p = c.world(u, v), back = c.local(...p);
assert.ok(Math.hypot(p[0] - reference[0], p[1] - reference[1]) < 1e-8); assert.ok(Math.hypot(back[0] - u, back[1] - v) < 1e-8); } });
test('a covering ground triangle loses exactly the stepped well and retains the upper garden', () => { t.configure({ version: 1, vertices: [0, 0, 0, 2000, 0, 0, 0, 2000, 0], triangles: [0, 1, 2], anchors: [] });
const g = new G.Geometry(); g.tri([140, 0, 300], [220, 0, 630], [540, 0, 370]); const mesh = t.warp('mapped-green-test', g).v, area = (ax, az, bx, bz, cx, cz) => (bx - ax) * (cz - az) - (bz - az) * (cx - ax); const contains = (u, v) => {
const [x, z] = c.world(u, v);
for (let i = 0; i < mesh.length; i += 24) { const sides = [[0, 8], [8, 16], [16, 0]].map(([a, b]) => area(mesh[i + a], mesh[i + a + 2], mesh[i + b], mesh[i + b + 2], x, z)); if (Math.min(...sides) > -1e-6 || Math.max(...sides) < 1e-6) return true; }
return false; }; for (const p of [[40, 4], [18, 10], [12, 15], [5, 24]]) assert.equal(contains(...p), false); for (const p of [[40, 9], [23, 10], [15.5, 15], [9, 24], [5, 29]]) assert.equal(contains(...p), true);
let remaining = 0; for (let i = 0; i < mesh.length; i += 24) remaining += Math.abs(area(mesh[i], mesh[i + 2], mesh[i + 8], mesh[i + 10], mesh[i + 16], mesh[i + 18])) / 2;
const original = Math.abs(area(140, 300, 220, 630, 540, 370)) / 2, removed = c.strips.reduce((sum, [a, b, d, e]) => sum + (b - a) * (e - d) * c.det, 0); assert.ok(Math.abs(original - removed - remaining) < .03); });
test('only the south opening descends from the eastern bridge deck, with the court clear below', () => { const meshes = new Map(), tree = G.box(); Y.Trees46 = { geometry: () => ({ wood: tree, shade: tree, light: tree }) };
Y.TeachingCourtModel.emit({ add(key, g) { meshes.set(key, g.v); } }); const s = c.bridgeStair; const surface = (key, u, v) => { const mesh = meshes.get('teaching-court-' + key); let highest = -Infinity;
for (let i = 0; i < mesh.length; i += 24) { const a = mesh.slice(i, i + 3), b = mesh.slice(i + 8, i + 11), d = mesh.slice(i + 16, i + 19), area = (b[0] - a[0]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[0] - a[0]); if (Math.abs(area) < 1e-8) continue; const dx = u - a[0], dz = v - a[2], f = (dx * (d[2] - a[2]) - dz * (d[0] - a[0])) / area, g = ((b[0] - a[0]) * dz - (b[2] - a[2]) * dx) / area; if (f >= -1e-6 && g >= -1e-6 && f + g <= 1 + 1e-6) highest = Math.max(highest, a[1] + f * (b[1] - a[1]) + g * (d[1] - a[1])); }
return highest; }; for (const u of [s.west + .4, (s.west + s.east) / 2, s.east - .4]) { assert.equal(surface('bridge', u, s.head - .1), c.bridge); for (let i = 0; i < s.count; i++) { const v = s.head + (i + .5) * s.going;
assert.equal(surface('bridge', u, v), -Infinity); assert.ok(Math.abs(surface('stairs', u, v) - (c.bridge - (c.bridge - c.rim) * (i + 1) / s.count)) < 1e-6);
assert.equal(surface('deck', u, v), c.floor); assert.equal(surface('rails', u, v), -Infinity); }
assert.ok(Math.abs(surface('stairs', u, s.landingEnd + .005) - c.rim) < 1e-6); assert.ok(surface('retaining', u, s.landingEnd) < c.rim); }
for (const v of [12.2, 14.3, 16.2]) assert.ok(surface('rails', s.east - .07, v) > c.bridge + .4); assert.ok(surface('rails', 8.5, 17.26) > c.bridge + .8); assert.equal(surface('stairs', s.east + .2, 14.5), -Infinity); });
test('the outer approach follows stone beside the planting and joins the original cross-path', () => { const patches = new Map(), tree = G.box(); Y.Trees46 = { geometry: () => ({ wood: tree, shade: tree, light: tree }) };
Y.TeachingCourtModel.emit({ add(key, g) { if (key === 'site-walk-teaching-court' || key === 'teaching-court-bed-soil-upper') patches.set(key, g.v); } });
const stone = patches.get('site-walk-teaching-court'), soil = patches.get('teaching-court-bed-soil-upper');
const contains = (mesh, u, v) => { const [x, z] = c.world(u, v); for (let i = 0; i < mesh.length; i += 24) { const sides = [[0, 8], [8, 16], [16, 0]].map(([a, b]) => (mesh[i + b] - mesh[i + a]) * (z - mesh[i + a + 2]) - (mesh[i + b + 2] - mesh[i + a + 2]) * (x - mesh[i + a])); if (Math.min(...sides) > -1e-7 || Math.max(...sides) < 1e-7) return true; } return false; };
for (const [u, v] of [[12.125, 17.8], [14.3, 21], [14.3, 26], [14.1, 35.5], [13.8, 39.11], [9.8, 35.5]]) { assert.ok(contains(stone, u, v)); assert.ok(!contains(soil, u, v)); }
for (const [u, v] of [[9.7, 23], [10.2, 29], [9.2, 33], [17, 15]]) { assert.ok(contains(soil, u, v)); assert.ok(!contains(stone, u, v)); }
assert.ok(t.isSurface('teaching-court-bed-soil-upper')); });
test('the long upper bed carries paired bamboo with closed roots, seated on its own grade', () => { const tree = G.box(), sets = new Map(); Y.Trees46 = { geometry: () => ({ wood: tree, shade: tree, light: tree }) };
Y.TeachingCourtModel.emit({ add(key, g, m, col, props) { if (!key.startsWith('teaching-court-bamboo-upper-')) return; const rows = sets.get(key) || []; rows.push({ g, m, props }); sets.set(key, rows); } });
const culms = sets.get('teaching-court-bamboo-upper-culms'), leaves = sets.get('teaching-court-bamboo-upper-leaves'); assert.equal(sets.size, 2); assert.equal(culms.length, 69); assert.equal(leaves.length, culms.length);
t.configure(H.readJSON('data/campus-relief.json')); const transform = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
for (let j = 0; j < culms.length; j++) { const culm = culms[j], foliage = leaves[j]; assert.deepEqual(culm.m, foliage.m); for (const [key, part] of [['culms', culm], ['leaves', foliage]]) {
assert.equal(part.g, sets.get('teaching-court-bamboo-upper-' + key)[0].g); assert.equal(part.g.plantSeasons, 15); assert.equal(part.props[1], 92); const row = new Float32Array(28); row.set(part.m); row.set(part.props, 20);
t.place('teaching-court-bamboo-upper-' + key, row, new Float32Array(5), part.g); assert.ok(Math.abs(row[13] - (t.height(row[12], row[14]) + .144)) < 1e-5);
for (let i = 0; i < part.g.v.length; i += 8) { const [x, y, z] = transform(row, part.g.v[i], part.g.v[i + 1], part.g.v[i + 2]), [u, v] = c.local(x, z); assert.ok(u > 8.8 && u < 10.9 && v > 21.9 && v < 33.6); if (key === 'culms' && i < 6 * 24) assert.ok(y < t.height(x, z) + .158 - .010); }
} } });
test('only the upper bridge slab receives the diagonal paving finish', () => { H.loadScripts(ctx, ['architecture-v30', 'm2c1-bake-adapters', 'site-fabric']); Y.SiteFabric.configure({ stepRuns: [], roofFactors: [], willows: [] }, {});
for (const key of ['teaching-court-bridge', 'teaching-court-stairs', 'site-walk-teaching-court', 'teaching-court-bridge-fascia']) { const rows = new Float32Array(28); rows[19] = 1; rows[20] = 55; rows[21] = 92;
const original = rows.slice(); Y.SiteFabric.paint(key, rows); if (key === 'teaching-court-bridge') original[19] = 16; assert.deepEqual(rows, original); } }); }
// === teaching-health-walk ===
{ const c = H.createContext(); H.loadScripts(c, ['data', 'math', 'geometry', 'm2c2-runtime-live-east']); const walk = c.YY.TeachingHealthWalk, meshes = new Map(); walk.emit({ add: (k, g, m, col, meta) => meshes.set(k, { g: g.v, meta }) });
const cuts = (key, z) => { const { g } = meshes.get(key), xs = [];
for (let i = 0; i < g.length; i += 24) for (let j = 0; j < 3; j++) { const a = i + j * 8, b = i + ((j + 1) % 3) * 8; if ((g[a + 2] > z) === (g[b + 2] > z)) continue; xs.push(g[a] + (g[b] - g[a]) * (z - g[a + 2]) / (g[b + 2] - g[a + 2])); }
return xs.sort((a, b) => a - b); };
test('the three red sheets meet the local grade and keep the through roads open', () => {
for (const [id, lo, hi] of walk.spans) for (let z = lo + .17; z < hi; z += .5) { const xs = cuts('site-walk-health-' + id + '-surface', z); assert.ok(xs.length && Math.abs(xs.at(-1) - xs[0] - 1.56) < 1e-5); }
for (const [id, z] of [[36, 146], [36, 368], [88, 370]]) assert.equal(cuts('site-walk-health-' + id + '-surface', z).length, 0); for (const [id, z] of [[36, 313.99], [88, 428.11]]) {
const key = 'site-walk-health-' + id + '-surface', g = meshes.get(key).g, ys = []; for (let i = 0; i < g.length; i += 8) if (Math.abs(g[i + 2] - z) < 1.45) ys.push(g[i + 1]); assert.ok(ys.length && ys.every(h => Math.abs(h - .145) < 1e-6));
const view = walk.approach(id), xs = cuts(key, view.p[1]); assert.ok(view.p[0] > xs[0] && view.p[0] < xs.at(-1)); }
assert.equal(cuts('site-walk-health-88-guide', 428.1).length, 0); assert.ok(cuts('site-walk-health-88-line', 428.1).length > 0); });
test('the yellow lines follow the asphalt edge and break at every surveyed driveway', () => { const survey = H.readJSON('data/site-survey.json');
walk.emitKerbLines({ add: (key, g, m, col, meta) => meshes.set(key, { g: g.v, meta }) }, survey.curbs);
for (const [id, gaps, samples] of [[36, [58, 126, 146, 185, 269, 314, 368], [52, 80, 130, 173, 200, 300, 340]], [88, [370, 428.1], [411, 448]]]) {
const key = 'site-verge-teaching-kerb-line-' + id, { g, meta } = meshes.get(key); assert.equal(meta[1], id); for (let i = 0; i < g.length; i += 8) { assert.ok(g[i + 4] > .999); assert.equal(g[i + 1], .125); }
for (const z of gaps) assert.deepEqual(cuts(key, z), [], id + ' driveway at ' + z);
for (const z of samples) { const xs = cuts(key, z), width = xs.at(-1) - xs[0]; assert.ok(width >= .119 && width < .123 && xs.at(-1) < cuts('site-walk-health-' + id + '-surface', z)[0]); } } });
test('east paving replaces the former narrow slabs and preserves the opposite sidewalk', () => { const survey = H.readJSON('data/site-survey.json');
assert.deepEqual(survey.pavements.flatMap(([id, rings], i) => walk.replaces(id, rings[0]) ? [i] : []), [7, 8, 9, 10, 11, 12, 13, 14, 15]);
for (const [k, { g }] of meshes) for (let i = 0; i < g.length; i += 24) { if (!k.endsWith('-edge')) assert.ok(g[i + 4] > .97, k); assert.ok(g.slice(i, i + 24).every(Number.isFinite), k); } });
test('the Old Chemistry west edge follows the surveyed kerb only beside the photographed centre dashes', () => { const { curbs } = H.readJSON('data/site-survey.json');
const collect = runs => { const lines = new Map(); walk.emitKerbLines({ add: (key, g) => lines.set(key, Array.from(g.v)) }, runs); return lines; };
const both = collect(curbs), east = collect(curbs.filter(([id, line]) => walk.replaces(id, line))); assert.deepEqual([...both.keys()], [...east.keys()]);
const key = 'site-verge-teaching-kerb-line-36', westOnly = collect(curbs.filter(([id, line]) => !walk.replaces(id, line))); assert.deepEqual([...westOnly.keys()], [key]); const strip = westOnly.get(key); assert.equal(strip.length, 48);
assert.equal(both.get(key).length, east.get(key).length + strip.length); assert.deepEqual(both.get('site-verge-teaching-kerb-line-88'), east.get('site-verge-teaching-kerb-line-88'));
const [start, end] = curbs.find(([id, line]) => id === 36 && line[0][1] === 242.901)[1], dx = start[0] - end[0], dz = start[1] - end[1], length = Math.hypot(dx, dz), stations = [], offsets = [];
for (let i = 0; i < strip.length; i += 8) { const x = strip[i] - end[0], z = strip[i + 2] - end[1]; stations.push((x * dx + z * dz) / length); offsets.push((x * dz - z * dx) / length); assert.equal(strip[i + 1], .125); assert.ok(strip[i + 4] > .999 && strip[i + 2] > 203.42 && strip[i + 2] < 228.80); }
assert.ok(Math.abs(Math.max(...stations) - Math.min(...stations) - 25.4) < .02 && Math.abs(Math.min(...offsets) - .09) < .0001 && Math.abs(Math.max(...offsets) - .21) < .0001); });
test('the west entrance remains open between both paved courts and the tree wells expose soil', () => { const g = meshes.get('site-walk-health-88-paving').g;
const covers = (x, z) => { for (let i = 0; i < g.length; i += 24) { let sign = 0, inside = true; for (let j = 0; j < 3; j++) { const a = i + j * 8, b = i + ((j + 1) % 3) * 8, side = (g[b] - g[a]) * (z - g[a + 2]) - (g[b + 2] - g[a + 2]) * (x - g[a]); if (Math.abs(side) < 1e-8) continue; if (sign && Math.sign(side) !== sign) inside = false; sign = Math.sign(side); } if (inside && sign) return true; } return false; };
assert.ok(covers(229.0, 394.0) && covers(233.0, 447.0)); for (const p of [[224.12, 398.86], [225.14, 407.83], [225.9, 388.9], [229.5, 442.75], [231.0, 428.1]]) assert.equal(covers(...p), false); });
test('verified transverse approaches join three separate strips without renumbering the mapped roads', () => { const roads = c.YY.CAMPUS.features.filter(f => f.properties.kind === 'road' && f.geometry.type === 'LineString');
const before = H.buildRawNetwork(roads.map(f => ({ points: f.geometry.coordinates, w: f.properties.width, source: f.properties.id })));
const oldEdgeCount = before.edges.length, oldNodes = before.nodes.length, oldDegrees = before.nodes.map(n => n.links.length); const graph = walk.extend(before), extra = graph.edges.slice(oldEdgeCount);
assert.equal(walk.extend(graph), graph); assert.equal(extra.length, 20); assert(before.edges.every((edge, i) => graph.edges[i] === edge)); assert.deepEqual(before.nodes.map(n => n.links.length), oldDegrees);
assert(before.nodes.every((n, i) => n.links.every((link, j) => graph.nodes[i].links[j] === link))); const arms = extra.filter(e => e.via != null), lanes = extra.filter(e => e.via == null);
assert.equal(arms.length, 11); assert.equal(lanes.length, 9);
for (const edge of extra) { assert.equal(edge.points[0], graph.nodes[edge.a].p); assert.equal(edge.points.at(-1), graph.nodes[edge.b].p); assert(graph.nodes[edge.a].links.some(link => link.to === edge.b && link.edge === edge.id)); assert(graph.nodes[edge.b].links.some(link => link.to === edge.a && link.edge === edge.id)); }
const blocked = arms.filter(e => before.edges[e.via].source === 'way/993418137'); assert.equal(blocked.length, 1); assert(blocked[0].points[0][0] < blocked[0].points[1][0]);
for (const [id, lo, hi] of walk.spans) { const section = lanes.filter(e => e.points[0][1] >= lo && e.points.at(-1)[1] <= hi); assert.equal(section[0].points[0][1], lo); assert.equal(section.at(-1).points.at(-1)[1], hi); assert(section.every((edge, i) => !i || section[i - 1].b === edge.a)); assert.equal(graph.nodes[section[0].a].links.length, 1); assert.equal(graph.nodes[section.at(-1).b].links.length, 1); }
for (const id of [36, 88]) { const p = walk.arrival(id), node = c.YY.Network.nearest(graph, p); assert(node.id >= oldNodes && node.links.length === 4 && Math.hypot(node.p[0] - p[0], node.p[1] - p[1]) < 1e-6); } });
test('a joined guide follows the native exterior court and keeps ordinary pavement at the dry end', () => { const points = [0, 1, 0, 2, 1, 0, 0, 1, 2, 0, 1.35, 0, 1, 1.35, 0, 0, 1.35, 1];
const old = { id: 0, a: 1, b: 0 }, arm = { id: 1, a: 1, b: 2, healthWalk: true, via: 0 }, g = { edges: [old, arm] };
const repeat = p => [...p, 0, 1, 0, 0, 0], graded = [...repeat([0, 1.2, 0]), ...repeat([2, 1.2, 0]), ...repeat([0, 1.2, 2])];
const y = { CampusTerrain: { height: () => 0 }, ScienceOneForecourt: { passage: e => e === old ? { jointNode: 1 } : null } };
const result = teachHealthCompile(y, g, { points, paving: [0, 1, 2], courts: new Map([[15, [3, 4, 5]]]) }, () => graded)[1]; assert(result.length > 9); const area = {};
for (let i = 0; i < result.length; i += 9) { const [x, a, z, X, b, Z, u, c0, v] = result.slice(i, i + 9); assert.equal(a, b); assert.equal(a, c0); const h = a.toFixed(2); area[h] = (area[h] || 0) + Math.abs((X - x) * (v - z) - (Z - z) * (u - x)) / 2; }
assert.equal(area['1.35'], .5); assert.equal(area['1.00'], 1.5); });
test('the two bicycle courts join the retained half of footway 578 at its real finished height', () => { H.loadScripts(c, ['m2c1-runtime-core']); const { CampusTerrain: T, Geo } = c.YY; T.configure(H.readJSON('data/campus-relief.json'));
const footway = c.YY.CAMPUS.features.find(f => f.properties.pickId === 578), source = Geo.ribbon(footway.geometry.coordinates, footway.properties.width, .12);
const retained = T.warp('footpaths-pond-ground-cut-6', source).v, fitted = T.warp('site-walk-health-88-paving', { v: meshes.get('site-walk-health-88-paving').g }).v;
const axis = c.YY.CAMPUS.features.find(f => f.properties.pickId === 88).geometry.coordinates;
const roadX = z => { const i = axis.findIndex((p, i) => i && z >= Math.min(p[1], axis[i - 1][1]) && z <= Math.max(p[1], axis[i - 1][1])), a = axis[i - 1], b = axis[i]; return a[0] + (z - a[1]) * (b[0] - a[0]) / (b[1] - a[1]); };
const top = (v, x, z) => { let h = -Infinity; for (let i = 0; i < v.length; i += 24) { const a = v[i + 8] - v[i], b = v[i + 10] - v[i + 2], d = v[i + 16] - v[i], e = v[i + 18] - v[i + 2], det = a * e - b * d; if (Math.abs(det) < 1e-8) continue; const dx = x - v[i], dz = z - v[i + 2], u = (dx * e - dz * d) / det, w = (a * dz - b * dx) / det; if (u >= -1e-8 && w >= -1e-8 && u + w <= 1.00000001) h = Math.max(h, v[i + 1] + u * (v[i + 9] - v[i + 1]) + w * (v[i + 17] - v[i + 1])); } return h; };
const check = (x, z, inCourt) => { const y = T.height(x, z) + .12, a = top(fitted, x, z), b = top(retained, x, z); assert.ok(Math.abs((inCourt ? a : b) - y) < .0001, 'joint height at ' + [x, z]); assert.equal(inCourt ? b : a, -Infinity); };
for (const [lo, hi, edge] of [[376, 409, 18.6], [433.9, 457.1, 19.5]]) {
let exterior = 0; for (let z = lo + .1; z < hi; z += .33) { const east = roadX(z) + edge; check(east - .025, z, true); if (Number.isFinite(top(source.v, east + .025, z))) { check(east + .025, z, false); exterior++; } }
assert.ok(exterior > 5); for (const [end, sign] of [[lo, 1], [hi, -1]]) { const x = roadX(end) + 18.35; check(x, end + .012 * sign, true); check(x, end - .012 * sign, false); } } }); }
// === teaching-one-entry ===
{ const setup = () => { const { Y, T } = H.loadWalkEnv(['visibility']); const dir = path.join(H.APP, 'assets/runtime-v46/scene'), source = JSON.parse(fs.readFileSync(path.join(dir, 'canopy-effective.json'), 'utf8')), chunks = new Map();
const floats = ref => {
if (!chunks.has(ref.chunk)) { const c = source.chunks[ref.chunk], b = require('node:zlib').gunzipSync(fs.readFileSync(path.join(dir, c.file))); let raw = b; if (c.shuffle) { raw = Buffer.alloc(b.length); let n = 0; for (let lane = 0; lane < c.shuffle; lane++) for (let i = lane; i < b.length; i += c.shuffle) raw[i] = b[n++]; } chunks.set(ref.chunk, raw); }
const b = chunks.get(ref.chunk); return new Float32Array(b.buffer, b.byteOffset + ref.offset, ref.length); }; return { Y, T, rows: key => floats(source.buckets.find(b => b.key === key).data) }; };
test('the north door replaces one classroom window, preserves the south recess and exposes two stone plinth ends', () => {
const { Y, rows } = setup(), part = Y.TeachingOneNorth, g = Y.Geo.box(), fit = key => part.fit(key, rows(key), null, g); const w = fit('015-long-windows-box'), p = fit('015-waist-and-panels-box'), b = fit('015-door-back-body');
assert.equal(w.count, 532 - 7 + 30); assert.equal(w.count * 28, w.data.length); assert.equal(p.count, 26); assert.equal(p.count * 28, p.data.length);
for (const [key, result] of [['015-long-windows-box', w], ['015-waist-and-panels-box', p], ['015-door-back-body', b]]) assert.equal(part.fit(key, result.data, result.spatial, result.geometry), null);
const front = part.world(30.3, 0), south = part.world(30.3, 17.8); const depth = xz => { const point = Y.M.apply(b.data, [xz[0], 0, xz[1], 1]); return part.local(point[0], point[2])[1]; };
assert(Math.abs(depth(front) - .40) < 1e-5 && Math.abs(depth(south) - 17.8) < 1e-5);
for (let i = 0; i < w.data.length; i += 28) { const [u, v] = part.local(w.data[i + 12], w.data[i + 14]); assert(!(Math.abs(u - 30.3) < 1.3 && v < 0 && w.data[i + 13] < 3.5)); } });
test('ground movement follows the actual tileside ramp and the original south stair to both closed doors', () => { const { Y, T, rows } = setup(), part = Y.TeachingOneNorth, p = part.world, base = T.objectHeight(48, ...p(30.3, 0));
const deck = [], walls = [], box = Y.Geo.box(), floor = (id, tri) => deck.push(...tri.flat()), wall = (id, tri) => walls.push(...tri.flat());
const collect = (key, g, raw) => { const placed = new Float32Array(raw); for (let i = 0; i < placed.length; i += 28) placed[i + 13] += base; teachOneCollector.collect(key, () => g, placed, Y, floor, wall); };
for (const key of ['015-south-front-stairs-box', '015-south-three-bay-porch-box', '015-south-door-box']) collect(key, box, rows(key));
part.emit({ add(key, g, m, t, meta) { collect(key, g, [...m, ...Y.M.color(t), 1, ...meta, 0, 0, 1, 1]); } });
deck.obstacles = walls; deck.courts = [[48, 0, deck.length / 3]]; deck.crossingEnd = 0; deck.buildingPorches = teachOneCollector.areas(); T.registerDecks(deck);
const graph = { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: [p(22, 26), p(40, 26)], w: 2 }] }; const walker = start => { const w = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: graph }); w.position = start; return w; };
const move = (w, end) => { const a = w.position.slice(), length = Math.hypot(end[0] - a[0], end[1] - a[1]), n = Math.ceil(length / .06); w.yaw = Math.atan2(end[0] - a[0], a[1] - end[1]); for (let i = 0; i < n; i++) w.move(1, 0, length / n / 2.1); return Math.hypot(end[0] - w.position[0], end[1] - w.position[1]); };
const entry = [37.857, 38.756], platform = [28.201, 39.758], n = walker(entry), yaw = Math.atan2(platform[0] - entry[0], entry[1] - platform[1]);
assert(n.enterNearby(entry, yaw) && Math.hypot(n.position[0] - entry[0], n.position[1] - entry[1]) < .001); assert(move(n, platform) < .008 && Math.abs(n.supportHeight() - base - .31) < .001);
assert(move(n, p(30.3, 1.1)) > .8 && move(n, p(30.3, -.87)) < .008 && move(n, entry) < .008); const south = walker(p(30.3, 25));
for (const [v, h] of [[23.96, .15], [23.60, .30], [23.24, .45], [22.88, .60], [20.7, .60], [18.45, .60]]) { assert(move(south, p(30.3, v)) < .008); assert(Math.abs(south.supportHeight() - base - h) < .002); }
assert(move(south, p(30.3, 17.2)) > .7 && move(south, p(30.3, 25)) < .008); });
test('the upper link east of Teaching Building 1 is separate from the ground footway', () => {
const { Y } = setup(), upper = 'way/628032102', lower = 'way/876533992', ways = [upper, lower].map(id => Y.CAMPUS.features.find(f => f.properties.id === id)); assert.equal(ways[0].properties.tags.layer, '1');
const ribbons = ways.map(f => Float32Array.from(Y.Geo.ribbon(f.geometry.coordinates, f.properties.width, .12).v));
assert.deepEqual(Array.from(Y.ChangchunFootbridge.removeSourceRibbon(Float32Array.from([...ribbons[0], ...ribbons[1]]))), Array.from(ribbons[1]));
const raw = H.buildRawNetwork(ways.map(f => ({ source: f.properties.id, points: f.geometry.coordinates, w: f.properties.width }))), graph = Y.SiteFabric.walkNetwork(raw), campus = { network: graph };
const ids = source => graph.edges.filter(e => e.source === source).map(e => e.id), above = ids(upper), below = ids(lower); assert.equal(above.length, 3); assert.equal(below.length, 2); assert.equal(graph.nodes.length, raw.nodes.length + 1);
assert.equal(Y.SiteFabric.walkNetwork(graph), graph);
for (const n of graph.nodes) { assert.equal(new Set(n.links.map(l => graph.edges[l.edge].source)).size, 1); for (const l of n.links) assert(graph.nodes[l.to].links.some(back => back.to === n.id && back.edge === l.edge)); }
campus.walkAccess = bakeWalkAccess(Y, campus); assert.deepEqual(Array.from(campus.walkAccess), Array.from(above, id => id * 4 + 3)); const upperEnds = ways[0].geometry.coordinates, groundEnds = ways[1].geometry.coordinates;
assert(Y.WalkNetwork.plan({ network: graph }, upperEnds[0], upperEnds.at(-1)).mapOnly);
for (const [a, b] of [groundEnds, Array.from(groundEnds).reverse()]) { const route = Y.WalkNetwork.plan(campus, a, b); assert(route && !route.mapOnly); assert.deepEqual(Array.from(Y.Network.pathEdges(graph, route.nodeIds)).sort(), Array.from(below).sort()); }
for (const tip of [upperEnds[0], upperEnds.at(-1)]) { assert.equal(Y.WalkNetwork.plan(campus, groundEnds[0], tip), null); assert.equal(Y.WalkNetwork.plan(campus, tip, groundEnds[1]), null); }
assert(Y.WalkNetwork.plan(campus, upperEnds[0], upperEnds.at(-1)).mapOnly); const w = Y.WalkNetwork.createWalker(Y.CAMPUS, campus); assert(w.enter(upperEnds[0]));
assert(Math.hypot(w.position[0] - upperEnds[0][0], w.position[1] - upperEnds[0][1]) > 6);
const mask = above.slice(0, -1).map(id => id * 4 + 3), partial = Y.WalkNetwork.plan({ network: graph, walkAccess: mask }, upperEnds[0], upperEnds.at(-1));
assert(partial && !partial.mapOnly); assert.deepEqual(Array.from(partial.nodeIds), [graph.edges[above.at(-1)].a, graph.edges[above.at(-1)].b]); }); }
// === teaching-porch-surfaces ===
test('three historical public approaches support feet up to their real entrance boundaries', { skip: !hasPacket }, () => { const { Y, T } = H.loadWalkEnv(['m2b-buildings-west-central', 'm2b-buildings-east-south']);
T.registerDecks(H.readJSON(packet)); const network = { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, w: 2, points: [[0, 0], [1, 0]] }] }; const w = Y.WalkNetwork.createWalker(Y.CAMPUS, { network, trees: [], fenceRuns: [] });
const walk = (owner, point, from, to, heights, behind) => { const at = point(from), stops = [at], base = T.objectHeight(owner, ...at); assert(w.enterNearby(at) && Math.hypot(w.position[0] - at[0], w.position[1] - at[1]) < .005);
const count = Math.round(Math.abs(to - from) / .05);
for (let i = 1; i <= count; i++) { const d = from + (to - from) * i / count, p = point(d); assert(w.tryStep(p), 'blocked ' + [owner, d]); stops.push(p); const expected = heights(d); if (expected != null) assert(Math.abs(w.supportHeight() - base - expected) < .001); }
for (let i = stops.length - 2; i >= 0; i--) assert(w.tryStep(stops[i]), 'descent ' + owner); assert(!w.allowed(point(behind)) || !w.canStand(point(behind)), 'closed threshold ' + owner); };
const court = Y.Building010.world, daya = Y.Building016.world, arc = Y.Building027.entryArc;
for (const lateral of [-.30, 0, .30]) walk(24, v => court(19.4 + lateral, v), 63.01, 36.76, v => v > 61.05 ? null : v >= 60.45 ? .15 : v > 39.55 ? .04 : v > 39.10 ? .18 : v > 38.65 ? .32 : .46, 36.35);
assert(!w.canStand(court(20.43, 60.65)) || !w.allowed(court(20.43, 60.65))); assert.equal(T.courtFloor(24, ...court(15, 33)), null);
for (const lateral of [-1, 0, 1]) walk(55, v => daya(Y.Building016.entrance.u + lateral, v), -3.01, .69, v => v < -2.195 ? null : Math.min(5, 1 + Math.floor((v + 2.195) / .38)) * .15, 1.18); assert(!w.canStand(daya(29.888 + 1.91, -1.05)));
for (let i = 0; i < arc.length - 1; i++) { const a = arc[i], b = arc[i + 1], length = Math.hypot(b[0] - a[0], b[1] - a[1]), pt = d => [(a[0] + b[0]) / 2 - d * (b[1] - a[1]) / length, (a[1] + b[1]) / 2 + d * (b[0] - a[0]) / length];
walk(100, pt, 4.607, .307, d => d > 2.6 ? null : Math.min(6, 1 + Math.floor((2.6 - d) / .34)) * .14, -.35); assert(w.surface(...pt(.58)) < T.objectHeight(100, ...pt(.58)) + 1); } });
// === teaching-two-west-walk ===
{
test('the west five tread tops reach the closed Teaching Two doors and the eastern bridge still enters its recess', { skip: !hasPacket }, () => { const { Y, T } = H.loadWalkEnv(); const east = Y.TeachingCourtyard;
T.registerDecks(H.readJSON(packet)); const graph = { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, w: 3, points: [[236.492, 427.216], [251.066, 425.903]] }] };
const w = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: graph, fenceRuns: [], trees: [] });
const centre = [251.06569778, 425.90320950], ux = .04749, uz = .998872, world = (s, d) => [centre[0] + ux * s - uz * d, centre[1] + uz * s + ux * d]; const datum = T.objectHeight(92, ...centre); for (const lateral of [-2.5, 0, 2.5]) {
const start = world(lateral, 6), visited = [start], levels = new Set(); let last = 6; assert(w.enterNearby(start, Math.atan2(uz, ux))); for (let i = 1; i < 365; i++) { const d = 6 - i * .03, q = world(lateral, d); if (!w.tryStep(q)) break;
visited.push(q); last = d; if (d < 2.09 && d > .46) levels.add(Math.round((w.supportHeight() - datum) * 1000)); if (d < -.15) assert(Math.abs(w.supportHeight() - datum - .68) < .002); }
assert.deepEqual([...levels].sort((a, b) => a - b), [136, 272, 408, 544, 680]); assert(last < -3.3 && last > -3.7); for (let i = visited.length - 2; i >= 0; i--) assert(w.tryStep(visited[i])); }
const p = east.world(.8, 12.5); assert(w.enterNearby(p)); for (let i = 1; i <= 80; i++) assert(w.tryStep(east.world(.8 - i * .05, 12.5))); assert(Math.abs(w.supportHeight() - datum - east.bridge) < .01); assert(!w.allowed(world(12, -1)));
});
test('entrance guides use only the local library and west teaching landings', () => { const points = [], courts = new Map();
const top = (owner, x, y) => { const start = points.length / 3; points.push(x, y, 0, x, y, 1, x + 1, y, 0); if (!courts.has(owner)) courts.set(owner, []); courts.get(owner).push(start, start + 1, start + 2); };
top(1, 0, 2); top(1, 0, 2.3); top(92, 20, 3.1); top(92, 20, 3.4); top(92, 60, 3.77); top(92, 60, 0);
const edges = [['way/1101490161', 0], ['way/970687417', 20], ['way/1160812196', 20], ['way/1101490161', -10], ['way/1157605800', 60]].map(([source, x], id) => ({ source, id, x }));
const raw = id => { const x = edges[id].x; return [[x, 1, 0], [x, 1, 1], [x + 1, 1, 0]].flatMap(p => [...p, 0, 0, 0, 0, 0]); }; const strips = libTeachFit({ edges }, { points, courts }, raw);
assert.deepEqual(Object.keys(strips), ['0', '1', '2']); for (const [id, y] of [[0, 2.3], [1, 3.4], [2, 3.4]]) { assert.equal(strips[id].length, 9); for (let i = 1; i < 9; i += 3) assert(Math.abs(strips[id][i] - y) < 1e-6); } }); }
// === teaching-two-west ===
{ const ctx = H.createContext(); ctx.YY.Architecture30 = { render() {} };
H.loadScripts(ctx, ['data', 'math', 'geometry', 'models', 'footprints', 'visibility', 'm2b-buildings-west-central', 'teaching-courtyard', 'm2c2-runtime-offline-west']);
const Y = ctx.YY, f = Y.TeachingCourtyard.feature, p = Y.Building026.plan(f), model = Y.TeachingTwoWest, records = [];
const sourceBuilder = new Y.Builder({ add(key, g, m, color, meta, uv = [0, 0, 1, 1]) { if (key === 'box') records.push([...m, ...Y.M.color(color), 1, ...meta, ...uv]); } }); Y.Building026.render(sourceBuilder, f, () => {});
const rows = new Float32Array(records.flat()), cube = Y.Geo.box(), spatial = Y.Visibility.prepare(rows, cube), fit = model.fit('box', rows, spatial, cube), added = [];
model.emit({ add(key, g, m, color, meta) { added.push({ key, g, m, color, meta }); } }); const origin = f.geometry.coordinates[0][0], far = f.geometry.coordinates[0][5], len = Math.hypot(far[0] - origin[0], far[1] - origin[1]);
const ux = (far[0] - origin[0]) / len, uz = (far[1] - origin[1]) / len; const local = (x, z) => [(x - origin[0]) * ux + (z - origin[1]) * uz, -(x - origin[0]) * uz + (z - origin[1]) * ux];
const point = q => local(q.m[12], q.m[14]), ne = f.geometry.coordinates[0][1], se = f.geometry.coordinates[0][2];
const edge = (a, b, x, z) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; return [(x - a[0]) * dx + (z - a[1]) * dz, -(x - a[0]) * dz + (z - a[1]) * dx]; };
test('only the measured north, east and west window bays replace generic components', () => { assert.ok(fit && rows.length / 28 - fit.count > 80);
const kept = new Set(); for (let i = 0; i < fit.data.length; i += 28) kept.add([...fit.data.subarray(i, i + 28)].join(',')); for (let i = 0; i < rows.length; i += 28) {
const [s, d] = local(rows[i + 12], rows[i + 14]), x = rows[i + 12], y = rows[i + 13], z = rows[i + 14], [n, nd] = edge(ne, origin, x, z), [e, ed] = edge(ne, se, x, z);
const north = n > .05 && n < 11.5 && Math.abs(nd) < .23 && y < 14, east = Math.abs(ed) < .23 && ((e > .05 && e < 5.6 && y < 3.6) || (e > 11.6 && e < 16.9 && y > 3.5 && y < 14));
if ((d < -.20 || s > 30 && s < 49) && !north && !east || ![28, 29].includes(rows[i + 20])) assert.ok(kept.has([...rows.subarray(i, i + 28)].join(',')));
if (north && [28, 29].includes(rows[i + 20])) assert.ok(!kept.has([...rows.subarray(i, i + 28)].join(','))); }
assert.deepEqual(fit.spatial, Y.Visibility.prepare(fit.data, cube)); assert.equal(model.fit('box', fit.data, fit.spatial, cube), null); });
test('the lower forewing has six tall glazed fields and a separate storey behind the terrace', () => {
const glazing = added.filter(q => q.key.endsWith('-glass')), tall = glazing.filter(q => point(q)[0] > 49 && point(q)[1] > 0 && q.m[5] > 7 && Math.hypot(q.m[0], q.m[2]) > 1.5);
assert.equal(tall.length, 6); const stations = tall.map(q => point(q)[0]).sort((a, b) => a - b); assert.ok(stations[1] - stations[0] < stations[2] - stations[1]);
for (const q of tall) assert.equal(added.filter(v => v.key.endsWith('-frame') && Math.abs(point(v)[0] - point(q)[0]) < .02 && v.m[5] < .11).length, 7);
assert.ok(glazing.filter(q => point(q)[0] > 49 && point(q)[1] < -3.9 && q.m[13] > 11.5).length >= 7); });
test('all additions belong to building 92 and leave the west steps, bridge and lower court clear', () => { const [s] = local(...Y.Building026.point(p.west, 0, .26)); for (const q of added) { assert.equal(q.meta[1], 92);
for (let i = 0; i < q.g.v.length; i += 8) { const [x, y, z] = Y.M.apply(q.m, [...q.g.v.slice(i, i + 3), 1]), [a, b] = local(x, z); assert.ok(Number.isFinite(x + y + z)); assert.ok(!(Math.abs(a - s) < 5 && b >= -3.65 && b <= 2.15 && y < 4));
if (q.key.startsWith('teaching92-north-')) { const [u, dn] = edge(ne, origin, x, z); assert.ok(u > -.2 && u < 10.4 && Math.abs(dn) < .65); }
else if (q.key.startsWith('teaching92-east-')) { const [u, de] = edge(ne, se, x, z); assert.ok(u > -.2 && u < 17.1 && Math.abs(de) < 1.5); }
else assert.ok(x < 260, 'enters the courtyard'); } }
assert.ok(added.some(q => q.key.endsWith('roof-soffit')) && added.some(q => q.key.endsWith('raised-name') && q.g.v.length > 24 * 200)); });
test('four tall west garden windows occupy the former name wall below four separate upper lights', () => { const localGlass = added.filter(q => q.key === 'teaching92-west-glass' && point(q)[0] < 16.6);
assert.deepEqual(localGlass.filter(q => q.m[5] > 7).map(q => point(q)[0].toFixed(2)), ['2.02', '5.79', '9.63', '14.38']);
assert.deepEqual(localGlass.filter(q => q.m[13] > 10).map(q => point(q)[0].toFixed(2)), ['3.38', '5.96', '8.73', '14.49']); assert.ok(!added.some(q => q.key === 'teaching92-west-raised-name')); }); }
// === teaching-west-entries ===
{ const { Y, T: terrain } = H.loadWalkEnv(['m2c2-runtime-offline-west']);
test('only the Wenshi waist-course rows change material colour, once', () => { const part = Y.TeachingStreetDetails, rows = new Float32Array(4 * 28), bounds = new Float32Array(4 * 5), geo = Y.Geo.box();
for (let n = 0; n < 4; n++) { rows.set(Y.M.transform([118, 4.36, 124], [16, .18, .31], 0), n * 28); rows[n * 28 + 21] = n === 1 ? 183 : 178; }
rows[28 * 2 + 13] = 4.5; rows[28 * 3 + 5] = .55; const fit = part.fit('052-face-3-box', rows, bounds, geo); assert.equal(fit.count, 4); assert.equal(fit.spatial, bounds); assert.equal(fit.geometry, geo);
const changed = rows.reduce((a, q, i) => q === fit.data[i] ? a : a.concat(i), []); assert.deepEqual(changed, [16, 17, 18]); assert.equal(part.fit('052-face-3-box', fit.data, bounds, geo), null); });
test('Wenshi and the Science Teaching Building both climb their drawn west flights to the doorway and back', { skip: !hasPacket }, () => { terrain.configure(H.readJSON('data/campus-relief.json')); terrain.registerDecks(H.readJSON(packet));
const campus = { network: { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: [[109.08, 124.38], [109.08, 126.38]], w: 2 }] }, trees: [], fenceRuns: [] };
for (const [id, start, door, levels] of [[178, [109.08, 124.38], [116.85, 124.38], [.16, .32, .48, .64]], [183, [216.7973, 183.6087], [232.781, 182.885], Array.from({ length: 11 }, (_, i) => (i + 1) * 1.38 / 11)]]) {
const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, campus, { clock: () => 0, immediate: () => true }); assert(terrain.hasCourt(id) && walker.enterNearby(start, Math.atan2(door[0] - start[0], start[1] - door[1])));
const base = terrain.objectHeight(id, ...door), seen = new Set(), distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
for (let n = 0; n < 250 && distance(walker.position, door) > .28; n++) { walker.move(1, 0, .05); levels.forEach((h, i) => { if (Math.abs(walker.supportHeight() - base - h) < .002) seen.add(i); }); }
assert.equal(seen.size, levels.length); assert(distance(walker.position, door) < .29); for (let n = 0; n < 230 && distance(walker.position, start) > .18; n++) walker.move(-1, 0, .05); assert(distance(walker.position, start) < .19); } });
test('the west door route climbs all eleven stone levels while the adjoining footway stays outside its guide', () => {
const start = [223.186, 184.062], end = [232.811, 183.529], walkways = { points: [], paving: [], courts: new Map([[183, []]]) }; const edge = { id: 1412, source: 'way/1159305374', points: [start, end] };
const localVM = H.createContext(); H.loadScripts(localVM, ['math', 'geometry', 'm2c1-runtime-site', 'm2c1-runtime-core']); const scene = localVM.YY; scene.CampusTerrain.configure(H.readJSON('data/campus-relief.json'));
const geo = scene.Geo.box(), rows = [], axis = -Math.atan2(8.128, .368), c = Math.cos(axis), s = Math.sin(axis); const origin = [232.781, 182.885], point = (u, v) => [origin[0] + u * c + v * s, origin[1] - u * s + v * c];
const stone = (v, depth, y) => { const [x, z] = point(0, v), m = new Float32Array(28); m.set(scene.M.transform([x, y / 2, z], [12.6, y, depth], axis)); m[21] = 183; rows.push(...m); };
for (let i = 0; i < 11; i++) stone(5.11 - .33 * i, .34, 3.25 + (i + 1) * 1.38 / 11); stone(.70, 2, 4.63);
teachWest.collect('s183-stair', () => geo, Float32Array.from(rows), scene, (_id, tri) => { for (const p of tri) { walkways.courts.get(183).push(walkways.points.length / 3); walkways.points.push(...p); } }, () => {});
const next = teachWest.guides(scene, { edges: [edge, { ...edge, id: 1411, source: 'way/1159305373' }] }, walkways); assert.deepEqual(Object.keys(next), ['1412']);
scene.CampusTerrain.registerDecks({ version: 2, tiles: [], courtIds: [], tileSize: 32, bridgeGuides: next });
for (const u of [-.12, .61, 1.28]) for (let i = 0; i < 11; i++) assert(Math.abs(scene.BridgeGuides.floor(1412, ...point(u, 5.11 - .33 * i)) - (3.25 + (i + 1) * 1.38 / 11)) < 1e-5);
assert(Math.abs(scene.BridgeGuides.floor(1412, ...end) - 4.63) < 1e-5); });
test('Teaching Three keeps each south ramp above underlying paving and follows the slanted end of the mapped path', () => { const edge = { id: 1476, source: 'way/1159607773', points: [[0, 0], [4, 0]] };
const localVM = H.createContext(); H.loadScripts(localVM, ['math', 'geometry', 'm2c1-runtime-site', 'm2c1-runtime-core']);
const scene = localVM.YY; scene.CAMPUS = { features: [{ geometry: { type: 'LineString', coordinates: [[0, 0], [4, 0], [4, 6]] }, properties: { id: edge.source, kind: 'road', width: 2, bounds: [0, 0, 4, 6] } }] };
const walkways = { points: [], paving: [], courts: new Map() };
for (const [lo, hi, yl, yh] of [[1, 3, .12, .12], [1, 3, .20, .60]]) { const first = walkways.points.length / 3; walkways.points.push(lo, yl, -.8, lo, yl, .8, hi, yh, .8, hi, yh, -.8); walkways.paving.push(...[0, 1, 2, 0, 2, 3].map(i => first + i)); }
const terrain = scene.CampusTerrain, compiler = { ...scene, CampusTerrain: { warp: (key, mesh) => mesh, height: () => 0 } }; const guides = teachWest.guides(compiler, { edges: [edge, { ...edge, id: 99, source: 'another-way' }] }, walkways);
terrain.registerDecks({ version: 2, tiles: [], courtIds: [], tileSize: 32, bridgeGuides: guides }); assert.deepEqual(Object.keys(guides), ['1476']); const floor = (x, z) => scene.BridgeGuides.floor(1476, x, z);
for (const z of [-.70, 0, .70]) { assert(Math.abs(floor(.6, z) - .12) < 1e-5); assert(Math.abs(floor(2, z) - .40) < 1e-5); }
assert(Math.abs(floor(4, -.88) - .02) < 1e-5); }); }
