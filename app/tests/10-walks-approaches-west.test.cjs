'use strict';
const { test, assert, fs, path, vm, crypto, zlib, ...H } = require('./helpers/vm-harness.cjs');
// --- centennial-plaza-guides ---
{ const compile = require('../tools/walk-guides-south.cjs').centennialPlazaGuides; const { pavingFaces } = require('../tools/red-lake-guides.cjs').surfaceGeometry;
test('Hall route crosses the road, continuous stone field, gallery and porch without changing width', () => { const terrain = { height: (x, z) => 4 + .01 * x + .02 * z, objectHeight: () => 4 };
const Y = { CampusTerrain: terrain, AlumniSpring: { world: (x, z) => [x, z] }, CentennialPorch: { plaza: { height: .205, boundary: [[2, -2], [7, -2], [7, 2], [2, 2]] } }, NewSunNorthCourt: { top: .22 } };
const pkt = { points: [], paving: [], courts: new Map([[45, []], [195, []]]) }; const slab = (indices, x, X, z, Z, height) => { const i = pkt.points.length / 3;
for (const [a, b] of [[x, z], [X, z], [X, Z], [x, Z]]) pkt.points.push(a, height(a, b), b); indices.push(i, i + 1, i + 2, i, i + 2, i + 3); }; const raised = h => (x, z) => terrain.height(x, z) + h;
slab(pkt.paving, 0, 10, -1, 1, raised(.12)); slab(pkt.paving, 6, 8, -1, 1, raised(.224)); slab(pkt.courts.get(45), 7.5, 9, .3, .9, raised(.55)); slab(pkt.paving, 0, 10, 3, 5, raised(.155));
slab(pkt.courts.get(195), 3, 6, 3, 5, () => 4.22); slab(pkt.courts.get(195), 3, 6, 3, 5, () => 5.85);
const graph = { edges: [{ id: 1490, source: 'way/1160812166', points: [[0, 0], [10, 0]] }, { id: 1371, source: 'way/1157605811', points: [[0, 4], [10, 4]] }, { id: 1489, source: 'way/1160812166', points: [[0, 0], [10, 0]] }] };
const meshes = compile(Y, graph, pkt, id => { const z = id === 1371 ? 4 : 0, r = .9; return [[0, z - r], [10, z - r], [10, z + r], [0, z - r], [10, z + r], [0, z + r]].flatMap(([x, z]) => [x, terrain.height(x, z) + .32, z, 0, 1, 0, 0, 0]);
}); assert.deepEqual(Object.keys(meshes), ['1371', '1490']); const floor = (id, x, z) => { const points = meshes[id], paving = Array.from({ length: points.length / 3 }, (_, i) => i);
const values = pavingFaces({ points, paving }, [x, z, x, z]).filter(({ tri }) => { const cr = tri.map((p, i) => { const q = tri[(i + 1) % 3]; return (q[0] - p[0]) * (z - p[2]) - (q[2] - p[2]) * (x - p[0]); });
return cr.every(v => v >= -1e-9) || cr.every(v => v <= 1e-9); }).map(face => face.height([x, 0, z])); return values.length ? Math.max(...values) : null; };
for (const [x, z, h] of [[1, 0, .12], [3, 0, .205], [6.5, 0, .224], [7.8, 0, .224], [7.8, .6, .55], [9.3, 0, .12]]) assert.ok(Math.abs(floor(1490, x, z) - terrain.height(x, z) - h) < .000002); assert.equal(floor(1490, 3, 1.1), null);
assert.ok(Math.abs(floor(1371, 2, 4) - raised(.155)(2, 4)) < .000002); assert.ok(Math.abs(floor(1371, 4, 4) - 4.22) < .000002); }); const scene = path.join(H.APP, 'assets/runtime-v46/scene/manifest.json');
const floors = path.join(H.APP, 'assets/runtime-v46/scene/relief-walkways.json');
test('mapped Hall paths, their shared turn and swept walks clear the stone beds and east piers in both directions', { skip: !fs.existsSync(scene) || !fs.existsSync(floors) }, () => {
const { Y, T } = H.loadWalkEnv(['m2c1-bake-hall45', 'm2c2-bake-mid', 'm2c2-bake-late', 'm2c1-runtime-landmarks']); const { campus } = JSON.parse(fs.readFileSync(scene)); T.registerDecks(JSON.parse(fs.readFileSync(floors)));
const graph = Y.WalkNetwork.walkingGraph(campus.network), walker = Y.WalkNetwork.createWalker(Y.CAMPUS, campus); function walk(line) { walker.position = line[0]; walker.supportPoint = null; if (!walker.canStand(line[0])) return false;
for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .08); for (let k = 1; k <= n; k++) if (!walker.tryStep(a.map((v, j) => v + (b[j] - v) * k / n))) return false;
}
return true; }
for (const id of [1375, 1376, 1489]) { const raw = campus.network.edges[id], edge = graph.edges[id], f = Y.CAMPUS.features.find(f => f.properties.id === edge.source);
const mapped = f.properties.modelPlan.coordinates, expected = Y.CentennialPorch.passage(raw.source, raw.points);
assert.deepEqual(edge.points, expected); assert.deepEqual(graph.nodes[edge.a].p, edge.points[0]); assert.deepEqual(graph.nodes[edge.b].p, edge.points.at(-1));
for (const p of expected) assert(mapped.some(q => q[0] === p[0] && q[1] === p[1])); for (const line of [edge.points, edge.points.slice().reverse()]) assert(walk(line), String(id)); assert.equal(walk(raw.points), false); }
const garden = [...graph.edges[1375].points, ...graph.edges[1376].points.slice(1), ...graph.edges[1377].points.slice(1)]; const gallery = [...graph.edges[1489].points, ...graph.edges[1490].points.slice(1)];
for (const joined of [garden, gallery]) assert(walk(joined) && walk(joined.slice().reverse())); }); }
// --- climbing-wall-inscription ---
{ const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry', 'footprints', 'visibility', 'm2b-signs-inscriptions']); const Y = ctx.YY, F = Y.ClimbingWallInscription, r = .24012303081, c = Math.cos(r), s = Math.sin(r);
const record = (u, z, y, scale, id = 177) => [...Y.M.transform([114.5 + c * u + s * z, y, -291 - s * u + c * z], scale, r), .3, .4, .5, 1, 29, id, 0, 0, 0, 0, 1, 1];
test('four photo-traced columns run down the east face and the four eagle forms retain their separate ink', () => { const meshes = {};
F.emit({ add(k, g, m, col, meta) { assert.equal(meta[1], 177); assert(g.v.every(Number.isFinite)); meshes[k.split('-').pop()] = g; } }); const occupied = { ink: new Set(), eagles: new Set() }; for (const k of ['ink', 'eagles']) {
const g = meshes[k]; for (let i = 0; i < g.v.length; i += 8) { const [u, y, z, n] = g.v.slice(i, i + 4); if (Math.abs(u - (k === 'eagles' ? .133 : .13)) > 1e-6) continue;
assert(n > .999); const col = Math.floor((4.70 - z) * 4 / 2.92), row = Math.floor((12.45 - y) * 7 / 5.11); assert(col >= 0 && col < 4 && row >= 0 && row < 7); occupied[k].add(4 * row + col); } }
assert.equal(occupied.ink.size, 24); assert.deepEqual([...occupied.eagles].sort(), [4, 5, 6, 7]); assert(meshes.traces.v.length && meshes.pigment.v.length);
assert(Math.min(...meshes.traces.v.filter((_, i) => i % 8 === 0)) < Math.min(...meshes.pigment.v.filter((_, i) => i % 8 === 0))); for (let i = 0; i < meshes.seal.v.length; i += 8) assert(meshes.seal.v[i + 5] > .999); });
test('only native climbing holds in the inscription cells and the one intersecting rope are adjusted', () => { const sphere = Y.Geo.sphere(), beam = Y.Geo.cylinder(), holds = [], segments = [[-9.5, 9, 12.8], [0, 10, 15], [9.5, 9, 12.8]];
for (const [z, w, h] of segments) for (let row = 0; row < Math.ceil(h / 2); row++) for (let col = 0; col < 3; col++) for (let j = 0; j < 5; j++) {
const hh = Math.min(2, h - row * 2), u = .20 + (col === 1 && row > 2 ? .42 : 0), v = z + (col - 1) * w / 3 + Math.sin(row * 9 + col * 7 + j) * w * .105;
holds.push(record(u, v, 1.26 + .42 + row * 2 + j * (hh - .35) / 5, [.10, .10 + j * .016, .13])); }
holds.push(holds[160].slice()); holds.at(-1)[21] = 768; const a = new Float32Array(holds.flat()), sp = Y.Visibility.prepare(a, sphere), g = F.fit('crown', a, sp, sphere);
assert.equal(g.count, holds.length - 13); assert.equal(g.data.at(-7), 768); assert.equal(F.fit('crown', g.data, g.spatial, sphere), null); assert.deepEqual(g.spatial, Y.Visibility.prepare(g.data, sphere));
const rods = new Float32Array([record(.3, 2.8, 1.54, [.016, 14.57, .016]), record(.3, -2.8, 1.54, [.016, 14.57, .016])].flat()); const f = F.fit('cyl8_1', rods, Y.Visibility.prepare(rods, beam), beam);
assert.equal(f.count, 2); assert.deepEqual(f.data.slice(28), rods.slice(28)); const b = Y.Visibility.prepare(f.data, beam); assert(f.spatial.every((v, i) => Math.abs(v - b[i]) < .00004));
assert.equal(F.fit('cyl8_1', f.data, f.spatial, beam), null); }); }
// --- huabiao-enclosures ---
test('each huabiao retains its own carving inside a shared guard and four-post stone enclosure', () => { const context = H.createContext();
H.loadScripts(context, ['data', 'math', 'geometry', 'models', 'm2c1-bake-adapters', 'heritage-data', 'm2b-stage1-details', 'm2c2-bake-mid']); const Y = context.YY, rows = new Map();
const builder = Object.assign(Object.create(Y.Builder.prototype), { cache: {}, origin: [0, 0, 0], rotation: 0, id: 0, anim: 0, solidAreas: [], mapBuildings: [], noPlant() {}, e: { add(key, g, matrix, color, meta) { const id = meta[1]; if (!rows.has(id)) rows.set(id, new Map()); rows.get(id).set(key, { g, matrix, color, material: meta[0] }); } } });
for (const [pickId, id] of [[1107, 'node/8074560691'], [1106, 'node/4754165059']]) { const site = Y.HERITAGE31.find(v => v.id === id);
Y.Heritage31.render(builder, { properties: { pickId, id, centre: site.centre, rotation: site.rotation } }); }
const north = rows.get(1107), south = rows.get(1106); assert(north.has('northhuabiao1107-dragon-shaft') && north.has('heritage1107-cloud-closed')); assert(south.has('v9-huabiao-cloud') && south.has('southhuabiao1106-lotus-band'));
for (const key of ['huabiao-stone-enclosure', 'huabiao-twin-guard']) { assert.strictEqual(north.get(key).g, south.get(key).g); assert.notEqual(north.get(key).matrix[0], south.get(key).matrix[0]); }
for (const [id, group] of rows) { assert(group.has('huabiao-west-panel-' + id)); const guard = group.get('huabiao-twin-guard'), m = guard.matrix, centre = [m[12], m[14]], polygon = Y.HuabiaoEnclosures.footprint(id, centre);
const visual = Math.max(...guard.g.v.filter((_, i) => i % 8 === 0)) * m[0]; const collision = Math.max(...polygon.coordinates[0].map(p => p[0])) - centre[0];
assert(Math.abs(collision - visual) < 1e-5); assert.equal(guard.material, 9); assert.equal(group.get('huabiao-stone-enclosure').material, 10); } });
// --- new-sun-south-guides ---
{ const compile = require('../tools/walk-guides-south.cjs').newSunSouthGuides; const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry']);
const Y = { ...ctx.YY, StudentCenterSouth46: { world: p => p, local: p => p, heights: { entrance: 1.85 } }, StudentCenter195SideStairs: { top: .22 }, NewSunBridge: { front: 61.01 }, CampusTerrain: { height: () => 4.82, objectHeight: () => 4.82 }, WalkNetwork: { walkingGraph: g => g } };
const floor = (xyz, x, z) => { for (let i = 0; i < xyz.length; i += 9) { const [a, y, b, c, yy, d, e, h, f] = xyz.slice(i, i + 9), det = (c - a) * (f - b) - (d - b) * (e - a);
const u = ((x - a) * (f - b) - (z - b) * (e - a)) / det, v = ((c - a) * (z - b) - (d - b) * (x - a)) / det; if (u >= -1e-6 && v >= -1e-6 && u + v <= 1.000001) return y + (yy - y) * u + (h - y) * v; }
return null; };
test('New Sun separates the two bridge levels and projects the south guide onto the broad stair stones', () => { const court = [], pkt = { points: [], paving: [], courts: new Map([[195, court]]) };
const slab = (indices, x, X, z, Z, y) => { const i = pkt.points.length / 3; pkt.points.push(x, y, z, x, y, Z, X, y, Z, X, y, z); indices.push(i, i + 1, i + 2, i, i + 2, i + 3); };
slab(court, 41, 61, 25, 42, 2.17); slab(court, 41, 58, 24, 34, 6.67); slab(court, 61, 61.6, 35, 47, 5.04); const area = [[60, 61, .22], [59, 60, .06], [58, 59, -.10]];
for (const [left, right, level] of area) slab(court, left, right, 35, 47, 4.82 + level - .004);
const runtime = { ...Y, NewSunNorthCourt: { guideFaces(south) { assert.equal(south, true); return area.map(([left, right, h]) => [[right, h, 35], [left, h, 35], [left, h, 47], [right, h, 47]]); } } }; slab(pkt.paving, 58, 65, 24, 45, 4.96);
const edge = (id, source, points) => ({ id, source: 'way/' + source, points });
const graph = { edges: [edge(1100, 1100981979, [[55, 30], [42, 30]]), edge(1221, 1119535553, [[55, 31], [42, 31]]), edge(1222, 1119535554, [[52, 31], [52, 40]]), edge(1369, 1157605809, [[62, 39], [57.5, 39], [52, 40]]), edge(1468, 1159305417, [[69, 28], [62, 28]]), edge(1469, 1159305417, [[62, 28], [57, 28]]), edge(1370, 1157605810, [[52, 40], [52, 31]])] };
const strips = compile(runtime, graph, pkt); assert.deepEqual(Object.keys(strips), ['1100', '1221', '1222', '1369', '1469']);
for (const [id, z] of [[1100, 30], [1221, 31]]) { assert.ok(Math.abs(floor(strips[id], 52, z) - 6.67) < .00001); assert.ok(Math.abs(floor(strips[1222], 52, 32) - 2.17) < .00001); }
for (const [x, z, y] of [[61.8, 39, 4.96], [61.3, 39, 5.04], [60.5, 39, 5.04], [59.5, 39, 4.88], [58.5, 39, 4.72], [57.5, 39, 2.17], [55, 39.5, 2.17]]) assert.ok(Math.abs(floor(strips[1369], x, z) - y) < .00001);
assert.equal(floor(strips[1369], 57, 37), null); }); }
// --- sackler-south-steps ---
{ const { Y, T } = H.loadWalkEnv(); const road = Y.CAMPUS.features.find(f => f.properties.pickId === 330), museum = Y.CAMPUS.features.find(f => f.properties.pickId === 106);
const [a, b] = road.geometry.coordinates, source = road.properties.id;
const graph = { nodes: [{ id: 0, p: a, links: [{ edge: 0, to: 1 }] }, { id: 1, p: b, links: [{ edge: 0, to: 0 }] }], edges: [{ id: 0, a: 0, b: 1, source, w: 2, points: [a, b] }] };
const campus = { network: graph }, packet = 'assets/runtime-v46/scene/relief-walkways.json'; const make = () => Y.WalkNetwork.createWalker(Y.CAMPUS, campus);
const pt = (u, z) => [-357.550018 + .677645683 * u + .025399778 * z, -244.334274 - .014605567 * u + 1.17845821 * z]; const wrap = (w, to) => { const [x, z] = w.position, d = Math.hypot(to[0] - x, to[1] - z), n = Math.ceil(d / .025), y = [];
w.yaw = Math.atan2(to[0] - x, z - to[1]); for (let i = 0; i < n; i++) { w.move(1, 0, d / n / 2.1); y.push(w.supportHeight()); }
return { y, gap: Math.hypot(w.position[0] - to[0], w.position[1] - to[1]) }; };
test('the museum arrival uses the registered southern footway and both camera poses stand on it', () => { for (const aspect of [.46, 1.7]) { const q = Y.CampusArrivals.approach(campus, 106, aspect);
assert(Y.Footprints.distSegment(q.p, a, b) < .002); assert(Math.abs(q.yaw - Math.atan2(-357.55 - q.p[0], q.p[1] + 244.33)) < .002); } });
test('walk the five native south treads from the mapped footway and back; the inner glass and side walls stop the capsule', { skip: !fs.existsSync(path.join(H.APP, packet)) }, () => {
T.registerDecks(H.readJSON(packet)); assert(T.hasCourt(106)); const origin = Y.CampusArrivals.approach(campus, 106).p, levels = [1.077369, 1.294739, 1.512109, 1.729479, 1.946849];
const riseProfile = trace => { for (const expected of levels) assert(trace.some(h => Math.abs(h - expected) < .002)); }; for (const side of [-2.1, 0, 2.1]) { const w = make(); assert(w.enterNearby(origin)); assert(wrap(w, b).gap < .001);
assert(Math.abs(w.supportHeight() - .980241) < .002); assert(wrap(w, pt(side, 4.13)).gap < .001); const landing = pt(side, 1.61); assert(Y.Footprints.inside(landing, museum.geometry));
const up = wrap(w, landing); assert(up.gap < .001); riseProfile(up.y); if (!side) { const door = wrap(w, pt(0, -1.45)); assert(door.gap > .65 && door.gap < 1.1); assert(wrap(w, landing).gap < .001);
const cheek = wrap(w, pt(5.3, 1.61)); assert(cheek.gap > 1); assert(wrap(w, landing).gap < .001); }
const down = wrap(w, pt(side, 4.13)); assert(down.gap < .001); riseProfile(down.y); assert(wrap(w, b).gap < .001); assert(wrap(w, origin).gap < .001); }
assert.equal(T.courtFloor(106, ...pt(0, -2.3)), null); assert(!make().allowed(pt(0, -2.3))); }); }
// --- sculpture-manuscript-collar ---
{ const scene = path.join(H.APP, 'assets/runtime-v46/scene'); const context = H.createContext(); H.loadScripts(context, ['math', 'geometry', 'visibility', 'm2c1-runtime-site', 'm2b-monuments-pavilion']);
const Y = context.YY, digest = v => crypto.createHash('sha256').update(Buffer.from(v.buffer, v.byteOffset, v.byteLength)).digest('hex'); function readScene(name) {
const manifest = JSON.parse(fs.readFileSync(path.join(scene, name + '.json'))), cache = new Map(); function view(ref, Type = Float32Array) { if (!cache.has(ref.chunk)) {
const meta = manifest.chunks[ref.chunk], packed = zlib.gunzipSync(fs.readFileSync(path.join(scene, meta.file))); let raw = packed;
if (meta.shuffle) { raw = Buffer.allocUnsafe(packed.length); let j = 0; for (let lane = 0; lane < meta.shuffle; lane++) for (let i = lane; i < raw.length; i += meta.shuffle) raw[i] = packed[j++]; }
cache.set(ref.chunk, raw); }
const raw = cache.get(ref.chunk); return new Type(raw.buffer, raw.byteOffset + ref.offset, ref.length * 4 / Type.BYTES_PER_ELEMENT); }
return { get(key) { const bucket = manifest.buckets.find(b => b.key === key), m = manifest.meshes[bucket.mesh], source = view(m.buffer); let v = source;
if (m.indices) { const indices = view(m.indices, m.indexType === 'uint16' ? Uint16Array : Uint32Array); v = new Float32Array(m.vertexCount * 8); for (let i = 0; i < m.vertexCount; i++) v.set(source.subarray(indices[i] * 8, indices[i] * 8 + 8), 8 * i); }
return { data: view(bucket.data), spatial: view(bucket.spatial), geometry: { v } }; } }; }
const base = readScene('canopy-effective'), revised = readScene('site-effective'); for (const [model, key, owner] of [[Y.CervantesManuscript, 'cerv34-left-forearm', 1112], [Y.EastLionCollar, 'east-lion-ball', 764]]) {
test(key + ' preserves its native sculpt, adds an owned relief and refreshes visibility', () => { const b = base.get(key), f = model.fit(key, b.data, b.spatial, b.geometry); assert.equal(f.count, 1); assert.equal(f.data[21], owner);
assert.deepEqual(f.geometry.v.slice(0, b.geometry.v.length), b.geometry.v); const extra = f.geometry.v.subarray(b.geometry.v.length); assert(extra.length > 0 && extra.length % 24 === 0);
let minX = Infinity, minY = Infinity, maxY = -Infinity;
for (let i = 0; i < extra.length; i += 8) { minX = Math.min(minX, extra[i]); minY = Math.min(minY, extra[i + 1]); maxY = Math.max(maxY, extra[i + 1]); assert(Math.abs(Math.hypot(extra[i + 3], extra[i + 4], extra[i + 5]) - 1) < .0001); }
if (owner === 1112) assert(minX < -.93 && minY < .91 && maxY > 1.02); else assert(minY > 1.91 && maxY > 2.32 && minX < -.55);
assert.deepEqual(f.spatial, Y.Visibility.prepare(f.data, f.geometry)); assert.equal(model.fit(key, f.data, f.spatial, f.geometry), null);
const packed = revised.get(key); assert.equal(digest(packed.geometry.v), digest(f.geometry.v)); assert.deepEqual(packed.spatial, f.spatial); }); }
for (const [key, count] of [['box', 1], ['sphereSmooth', 2]]) {
test('only the superseded Cervantes ' + key + ' props leave the shared native streams', () => { const b = base.get(key), f = Y.CervantesManuscript.fit(key, b.data, b.spatial, b.geometry); assert.equal(f.count, b.data.length / 28 - count);
for (let i = 0, j = 0; i < b.data.length / 28; i++) { const row = b.data.slice(i * 28, i * 28 + 28), x = row[12], z = row[14], near = (a, b) => Math.abs(a - b) < .001;
if (row[21] === 1112 && ((key === 'box' && near(x, -354.36868) && near(z, 60.06538)) || (key === 'sphereSmooth' && (near(x, -354.51868) || near(x, -354.21869)) && near(z, 60.07538) && near(row[5], .035)))) continue;
let bounds = b.spatial.subarray(i * 5, i * 5 + 5); if (key === 'box' && row[21] === 1112 && near(row[0], 1.55) && near(row[5], .18) && near(row[10], 1.30)) {
const top = row[13] + row[5] / 2; row[5] += .16; row[13] -= .08; assert(Math.abs(row[13] + row[5] / 2 - top) < 1e-6); bounds = Y.Visibility.prepare(row, b.geometry); }
assert.deepEqual(f.data.subarray(j * 28, j * 28 + 28), row); assert.deepEqual(f.spatial.subarray(j * 5, j * 5 + 5), bounds); j++; }
const owned = d => { const r = []; for (let i = 0; i < d.length; i += 28) if (d[i + 21] === 1112) r.push(d.slice(i, i + 28)); return r; };
assert.deepEqual(owned(revised.get(key).data), owned(f.data)); assert.equal(Y.CervantesManuscript.fit(key, f.data, f.spatial, f.geometry), null); }); }
test('only the north East Gate footing extends into the ground, retaining the top and the south plinth', () => { const b = base.get('box'), model = Y.EastLionCollar, f = model.fit('box', b.data, b.spatial, b.geometry);
assert.equal(f.count, b.data.length / 28); assert.equal(f.geometry, b.geometry); const changed = []; for (let i = 0; i < b.data.length; i++) if (f.data[i] !== b.data[i]) changed.push(i);
assert.equal(changed.length, 2); const start = changed[0] - 5; assert.equal(changed[1], start + 13); assert.equal(start % 28, 0); assert.equal(f.data[start + 21], 764);
assert(Math.abs(f.data[start + 12] - 455.289) < .0003 && Math.abs(f.data[start + 14] - 121.197) < .0003); const top = d => d[start + 13] + d[start + 5] / 2;
assert(Math.abs(top(f.data) - top(b.data)) < .000001); assert(Math.abs(f.data[start + 5] - .395) < .000001); const i = start / 28 * 5;
assert.deepEqual(f.spatial.subarray(0, i), b.spatial.subarray(0, i)); assert.deepEqual(f.spatial.subarray(i + 5), b.spatial.subarray(i + 5));
assert.deepEqual(f.spatial.subarray(i, i + 5), Y.Visibility.prepare(f.data.subarray(start, start + 28), b.geometry)); assert.equal(model.fit('box', f.data, f.spatial, f.geometry), null);
const packed = revised.get('box'), owned = d => { const a = []; for (let j = 0; j < d.length; j += 28) if (d[j + 21] === 764) a.push(d.slice(j, j + 28)); return a; };
const expected = owned(f.data), former = row => Y.CeremonialGateStonework.isFormerTablet(row, 0); assert.equal(expected.filter(former).length, 1); assert.deepEqual(owned(packed.data), expected.filter(row => !former(row))); }); }
// --- stone-inscription-faces ---
{ const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry', 'footprints', 'visibility', 'm2b-signs-inscriptions']); const Y = ctx.YY, S = Y.StoneInscriptionFaces;
test('rotate the Half-Moon stone and its attachments about the existing centre, including visibility', () => { const c = [-476.493541, -407.096813], g = new Y.Geo.Geometry().tri([-.5, -.5, -.5], [.5, .5, -.5], [.5, -.5, .5]);
for (const key of ['box', 'cyl8_1', 'halfmoon1118-shallow-cloud-relief']) { assert.ok(S.handles(key)); const rows = new Float32Array(56); rows.set(Y.M.transform([c[0] + .45, 1.34, c[1] + .15], [.035, 1.84, .027], 0));
rows[20] = 10; rows[21] = 1118; rows.set(rows.slice(0, 28), 28); rows[49] = 1122; const old = Y.Visibility.prepare(rows, g), out = S.fit(key, rows, old, g);
assert.equal(out.count, 2); assert.ok(out.data[8] > .026 && Math.abs(out.data[10]) < .001); assert.ok(Math.abs(out.data[12] - (c[0] + .1401)) < .001); assert.ok(Math.abs(out.data[14] - (c[1] - .4532)) < .001);
assert.deepEqual(out.spatial, Y.Visibility.prepare(out.data, g)); assert.deepEqual(out.data.slice(28), rows.slice(28)); assert.equal(S.fit(key, rows.slice(28), old.slice(5), g), null); }
assert.equal(S.handles('poem-stele-steps'), false); });
test('weathered Plum and Rock marks fit the original stone face and retain the figure and two text fields', () => { const rows = []; S.emit({ add: (...args) => rows.push(args) }); assert.equal(rows.length, 1);
const [key, g, m, colour, params] = rows[0]; assert.equal(key, 'mei1122-weathered-inscription'); assert.deepEqual(Array.from(params), [10, 1122, 0, 0]); assert.equal(colour, '#aeb1a3');
assert.ok(Math.abs(m[12] + 189.391515) < .001 && Math.abs(m[14] - 4.441379) < .001); assert.ok(Math.abs(m[13] - .1) < 1e-6 && m[10] > .999); const field = [0, 0, 0]; for (let i = 0; i < g.v.length; i += 8) {
const [x, y, z, , ny, nz] = g.v.slice(i, i + 6); assert.ok(Math.abs(x) < .715 && y > .57 && y < 2.53); assert.ok(z > .18 && z < .183 && nz > .999 && Math.abs(ny) < .001);
if (y > 2.15) field[0]++; else if (x > .4 && y > 1.28 && y < 1.65) field[1]++; else if (x < 0 && y < 1.47) field[2]++; }
assert.ok(field.every(n => n > 120)); assert.ok(g.v.length / 24 < 20000); });
test('the Clock Pavilion tablet, pedestal, relief and guarded seating stone share the surveyed east-west face normal', () => { H.loadScripts(ctx, ['data', 'm2c1-runtime-core', 'm2b-monuments-pavilion']);
const site = Y.QianlongStele, terrain = Y.CampusTerrain; terrain.configure(H.readJSON('data/campus-relief.json')); const parts = new Map(); site.emit({ add: (key, g, m) => parts.set(key, { g, m }) });
for (const key of ['slab', 'plinth', 'relief']) { const m = parts.get('poem-stele-' + key).m; assert.ok(m[8] < -.999 && Math.abs(m[10]) < .006); assert.ok(Math.abs(m[12] + 208.8) < .0001 && Math.abs(m[14] + 138.5) < .0001); }
const paving = site.fit('poem-stele-paving', terrain.height).v; for (const u of [-1.38, 1.38]) for (const v of [-.49, .49]) { const [x, z] = site.world(u, v); let supported = false;
for (let i = 0; i < paving.length; i += 8) if (Math.hypot(paving[i] - x, paving[i + 2] - z) < .0001 && Math.abs(paving[i + 1] - site.stoneDatum(terrain.height)) < .0001) supported = true; assert.ok(supported); }
const [cx, cz] = site.feature.properties.centre; for (const aspect of [1.48, 390 / 844]) { const { p } = site.approach(aspect), distance = Math.hypot(p[0] - cx, p[1] - cz); assert.ok(distance > 4 && (cx - p[0]) / distance > .55); } }); }
// --- wenshi-eave ---
{ const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry', 'visibility', 'site-fabric', 'm2c2-runtime-offline-west']);
const Y = ctx.YY, E = Y.WenshiEave, g = Y.Geo.box(), rotation = Math.atan2(3.497, 66.282), c = Math.cos(rotation), s = Math.sin(rotation); const row = (station, h, id) => {
const u = station + 1.65, v = 17.99 + .46, r = new Float32Array(28); r.set(Y.M.transform([114.689 + u * c + v * s, h, 114.665 - u * s + v * c], [.23, .17, .51], rotation)); r[20] = 24; r[21] = id; return r; };
test('the two prepared south-eave streams lose only the recorded brackets', () => { for (const key of E.keys) { const rows = [], kept = [], box = key.endsWith('-box');
for (let k = 0; k < 39; k++) for (const h of (box ? [10.90, 11.06, 10.99] : [10.84, 10.84])) { const r = row(.60 + 1.61 * k, h, 178); rows.push(r); if (k === 0 || k > 14) kept.push(r); }
for (const r of [row(4, 11.60, 178), row(5, 10.90, 185), row(8, 11.12, 178)]) { rows.push(r); kept.push(r); }
const pack = rs => new Float32Array(rs.flatMap(r => Array.from(r))), src = pack(rows); const fit = Y.SiteFabric.fitCourtyard(key, src, g); assert.equal(fit.count, rows.length - (box ? 42 : 28)); assert.deepEqual(fit.data, pack(kept));
assert.equal(fit.spatial.length, 5 * kept.length); assert.equal(E.fit(key.replace('face-2', 'face-0'), src, g), null); } });
test('seven individually placed, closed corbels meet the purlin and reuse the two-sided paint meshes', () => { const groups = new Map();
E.emit({ add(key, mesh, m, colour, meta) { assert.equal(meta[1], 178); if (!groups.has(key)) groups.set(key, { mesh, rows: [] }); assert.equal(groups.get(key).mesh, mesh); groups.get(key).rows.push(m); } });
const { mesh, rows } = groups.get('wenshi-south-eave-corbel'); assert.equal(rows.length, 7); assert.equal(groups.get('wenshi-south-eave-edge').rows.length, 7); assert.equal(groups.get('wenshi-south-eave-line').rows.length, 7);
const purlin = groups.get('wenshi-south-eave-purlin'); assert.equal(purlin.rows.length, 1); const verts = gm => Array.from({ length: gm.v.length / 8 }, (_, i) => gm.v.slice(8 * i, 8 * i + 3));
const rail = verts(purlin.mesh), railFoot = rail.reduce((lo, p) => p[1] < lo[1] ? p : lo); const top = verts(mesh).filter(p => Math.abs(p[2] - railFoot[2]) < .06).map(p => p[1]);
assert.ok(Math.max(...top) >= railFoot[1] && Math.max(...top) < railFoot[1] + .03); assert.ok(Math.abs(Math.hypot(rows[0][12] - purlin.rows[0][12], rows[0][14] - purlin.rows[0][14]) - 1.55) < .001); const edges = new Map(), v = mesh.v;
for (let i = 0; i < v.length; i += 24) { const p = [0, 8, 16].map(k => v.slice(i + k, i + k + 3).join(',')); for (let j = 0; j < 3; j++) { const key = [p[j], p[(j + 1) % 3]].sort().join('|'); edges.set(key, (edges.get(key) || 0) + 1); } }
assert.ok([...edges.values()].every(n => n === 2)); for (let i = 1; i < rows.length; i++) assert.ok(Math.hypot(rows[i][12] - rows[i - 1][12], rows[i][14] - rows[i - 1][14]) > 3); });
test('the two painted bands remain separate around the upturned tip on both faces', () => { const meshes = new Map(); E.emit({ add(key, gm) { meshes.set(key, gm); } }); const stripe = (name, side, y) => {
const v = meshes.get('wenshi-south-eave-' + name).v, hits = []; for (let i = 0; i < v.length; i += 24) { if (Math.sign(v[i]) !== side) continue; assert.ok(side * v[i + 3] > .999);
const vs = [0, 8, 16].map(j => [v[i + j + 1], v[i + j + 2]]);
for (let j = 0; j < 3; j++) { const [ya, za] = vs[j], [yb, zb] = vs[(j + 1) % 3]; if ((ya <= y) === (yb <= y)) continue; const z = za + (zb - za) * (y - ya) / (yb - ya); if (z > .70) hits.push(z); } }
assert.ok(hits.length > 1); return [Math.min(...hits), Math.max(...hits)]; }; for (const side of [-1, 1]) for (const y of [.315, .335, .355, .375]) { const edge = stripe('edge', side, y), gold = stripe('line', side, y);
assert.ok(edge[0] - gold[1] > .001 && edge[0] - gold[1] < .005); assert.ok(edge[1] - edge[0] > .046 && gold[1] - gold[0] > .017); } }); }
