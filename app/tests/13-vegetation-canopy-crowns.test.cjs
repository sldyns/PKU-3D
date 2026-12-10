'use strict';
const { test, fs, path, vm, crypto, zlib, ...H } = require('./helpers/vm-harness.cjs'); const rawAssert = require('node:assert/strict'); const assert = rawAssert;
// --- boya-apron-tree ---
{ const ctx = H.createContext(); H.loadScripts(ctx, ['data', 'math', 'geometry', 'models', 'visibility', 'footprints', 'architecture-v30', 'landscape-v42', 'm2c2-bake-early', 'm2c2-bake-water', 'site-fabric']);
const Y = ctx.YY, root = { id: 800309, point: [145.7615277285916, -92.45715483333731], height: 14.25, crownRadius: 7.125, trunkRadius: .38475 }; const survey = H.readJSON('data/boya-road-survey.json');
Y.SiteFabric.configure(H.readJSON('data/site-survey.json'), {}, H.readJSON('data/crown-shapes.json')); Y.Landscape42 = { elevation: (x, z) => .01 * x - .01 * z };
test('Boya Tower apron stays clear of the adjacent tree at every mesh quality', () => { const ring = [...survey.flagstoneOutline, survey.flagstoneOutline[0]]; const [tree] = Y.SiteFabric.treesWithForms([root]);
assert(Y.Footprints.insideRing(root.point, ring)); assert(!Y.Footprints.insideRing(tree.point, ring)); assert(Math.hypot(...tree.point.map((v, i) => v - root.point[i])) < root.crownRadius / 2);
const h = root.height, yaw = Y.M.rng(Y.Trees46.seedOf(root.id))() * Math.PI * 2; const geometry = Y.Trees46.geometry('broad', root.id % 6); for (const part of ['wood', 'light', 'shade']) { const row = new ctx.Float32Array(28);
row.set(Y.M.transform([root.point[0], Y.Landscape42.elevation(...root.point), root.point[1]], [h, h, h], yaw)); row[21] = root.id;
const mesh = geometry[part], fit = Y.SiteFabric.fitCrowns('tree46-broad-5-' + part, row, Y.Visibility.prepare(row, mesh), mesh); assert.equal(fit.count, 1); const expected = row.slice();
expected.set([tree.point[0], Y.Landscape42.elevation(...tree.point), tree.point[1]], 12); assert.deepEqual(fit.data, expected); assert.deepEqual(fit.spatial, Y.Visibility.prepare(expected, mesh));
if (part === 'wood') for (const lod of [mesh, ...mesh.qualityLods]) { for (let i = 0; i < lod.v.length; i += 8) { if (lod.v[i + 1] * h > 2.2) continue; const [x, , z] = Y.M.apply(expected, [...lod.v.slice(i, i + 3), 1]);
assert(!Y.Footprints.insideRing([x, z], ring)); assert(Math.min(...ring.slice(1).map((q, k) => Y.Footprints.distSegment([x, z], q, ring[k]))) > 1); } } } }); }
// --- dorm31-ginkgo ---
{ const context = H.createContext(); H.loadScripts(context, ['data', 'math', 'geometry', 'models', 'footprints', 'architecture-v30', 'landscape-v42', 'visibility', 'site-fabric', 'm2c1-runtime-core', 'walk-network']);
delete context.YY.CampusRoadVegetationPolish; delete context.YY.JiayuanStreetTrees; delete context.YY.YingjiePlazaTrees; delete context.YY.LibraryPolish; delete context.YY.NewSunPolish;
const { CAMPUS, Footprints, SiteFabric, CanopyBranches, Visibility, Geo, M } = context.YY; SiteFabric.configure(H.readJSON('data/site-survey.json'), H.readJSON('data/facade-finishes.json'));
const placements = [[816011, 'broad'], [816000, 'broad'], [817001, 'broad'], [817010, 'upright']]; const byId = id => CAMPUS.features.find(f => f.properties.pickId === id);
const distanceToLine = (p, line) => Math.min(...line.slice(1).map((b, i) => Footprints.distSegment(p, line[i], b)));
test('31 Hall ginkgos flank the mapped road and leave its door and the sculpture approaches clear', () => { const road = byId(201), points = road.geometry.coordinates, branches = [432, 734].map(id => byId(id).geometry.coordinates);
const buildings = [129, 130, 131, 132].map(id => byId(id).geometry), arms = new Set(); for (const [id] of placements) {
const p = SiteFabric.dormGinkgoRoots.get(id), i = p[1] < points[1][1] ? 0 : 1, [ax, az] = points[i], [bx, bz] = points[i + 1]; arms.add(i + ':' + Math.sign(p[0] - (ax + (bx - ax) * (p[1] - az) / (bz - az))));
const clearance = distanceToLine(p, points) - road.properties.width / 2; assert.ok(clearance > 1.5 && clearance < 4.5); for (const branch of branches) assert.ok(distanceToLine(p, branch) > 7);
for (const g of buildings) assert.ok(!Footprints.inside(p, g) && distanceToLine(p, g.coordinates[0]) > 5); }
assert.equal(arms.size, 4); });
test('the four wood and leaf fits agree with the tree catalogue and leave other courtyard trees mixed', () => { const mesh = Geo.box(), source = [-90, 543], other = 816002, neighbour = { id: other, point: source };
for (const [id, type] of placements) { const raw = { id, type, point: source, height: 10 }, [entry, unchanged] = SiteFabric.treesWithForms([raw, neighbour]); assert.equal(entry.zone, 'dorm31-frontage'); assert.equal(unchanged, neighbour);
for (const part of ['wood', 'light', 'shade']) { const key = 'tree46-' + type + '-' + (id % 6) + '-' + part, rows = new context.Float32Array(56); rows.set(M.transform([source[0], 0, source[1]], [10, 10, 10], .6)); rows[21] = id;
rows.set(rows.slice(0, 28), 28); rows[49] = other; const spatial = Visibility.prepare(rows, mesh), fit = SiteFabric.fitCrowns(key, rows, spatial, mesh); assert.equal(fit.count, 2);
assert.deepEqual([fit.data[12], fit.data[14]], Array.from(entry.point, Math.fround)); assert.deepEqual(fit.spatial, Visibility.prepare(fit.data, mesh)); assert.deepEqual(fit.data.slice(28), rows.slice(28));
CanopyBranches.appearance(key, fit.data); if (part !== 'wood') { assert.equal(fit.data[24], 16); assert.notEqual(fit.data[52], 16); } } } }); }
// --- distant-trees ---
{ const scope = H.createContext(); H.loadScripts(scope, ['math', 'visibility', 'quality-lod', 'engine']); const { M, QualityLOD, Engine } = scope.YY, distant = QualityLOD.distant; function sample() {
const e = Object.assign(Object.create(Engine.prototype), { qualityPreset: 'high', buckets: new Map(), canvas: { width: 1000, height: 1000, clientHeight: 1000 }, reflectTarget: { w: 500, h: 500 }, qualityHistory: new Map(), visibilityCaches: new Map() });
const depths = [45, 180, 500, 500]; for (const name of ['wood', 'shade', 'light']) { const mesh = vertexCount => ({ vertexCount, vertexBuffer: {}, distantTreeBounds: { waterLocalBox: [0, 3, 0, 1, 3, 1], rootWeight: 1 } });
const key = 'tree46-broad-0-' + name, data = new scope.Float32Array(28 * depths.length), spatial = new scope.Float32Array(5 * depths.length); for (let n = 0; n < depths.length; n++) {
const i = n * 28; data[i] = data[i + 5] = data[i + 10] = data[i + 15] = 1; data[i + 14] = -depths[n]; data[i + 20] = name === 'wood' ? 6 : 45; data[i + 21] = 800010 + n; data[i + 22] = name === 'wood' ? 0 : 1;
spatial.set([0, 3, -depths[n], 16, 0], n * 5); }
const b = { qualityKey: key, qualityRole: 'tree', data, spatial, resource: mesh(600), count: depths.length, vertexCount: 600, passes: new Map() }; QualityLOD.attach(b, [mesh(300), mesh(150)]); e.buckets.set(key, b); }
const b = e.buckets.values().next().value, state = { distantDetail: true, season: 1, isolate: 0, selected: 800013, routeEdges: new Set(), vegetation: true, explode: 0 };
const c = { state, slot: 0, lodEye: [0, 0, 0], vp: M.perspective(.9, 1, .15, 6500) }; function select(context = c, bucket = b) {
const setup = distant.prepare(e, bucket, context), stream = { used: 28, data: new scope.Float32Array(bucket.data.length + 28) }; stream.data.set(bucket.data, 28);
return { setup, parts: setup && distant.partition(e, bucket, context, stream, bucket.count, setup), data: stream.data }; }
return { e, b, c, select }; }
test('distant High keeps near and selected trees intact; stable stream partition uses the two native meshes', () => { const { b, e, select } = sample(), { setup, parts, data } = select();
assert.deepEqual(Array.from(parts, p => p.count), [2, 1, 1]); assert.deepEqual(Array.from(parts, p => p.b.vertexCount), [600, 300, 150]);
assert.deepEqual(Array.from({ length: 4 }, (_, n) => data[28 * (n + 1) + 21]), [800010, 800013, 800011, 800012]);
for (let n = 0; n < 4; n++) { const i = (n + 1) * 28, j = (data[i + 21] - 800010) * 28; assert.deepEqual(data.slice(i, i + 28), b.data.slice(j, j + 28)); }
assert.equal(e.qualityHistory.size, 0); assert.equal(setup.views[1].passes, b.lodViews[1].passes); assert.equal(setup.views[1].resource.vertexBuffer, b.lodViews[1].resource.vertexBuffer);
assert.equal(b.lodViews[1].resource.waterLocalBox, undefined); assert.equal(setup.views[1].worldRanges, null); assert.equal(setup.views[1].rangeAccept, null); });
test('distant High uses the actual reflection target and preserves the original shadow, focus, selection and other quality paths', () => { const { e, c, b, select } = sample();
const mirror = select({ ...c, slot: 3 }); assert.deepEqual(Array.from(mirror.parts, p => p.count), [2, 2]); assert.equal(mirror.setup.w, 500); for (const slot of [1, 2]) assert.equal(select({ ...c, slot }).setup, null);
for (const [key, value] of Object.entries({ distantDetail: false, isolate: 800011, explode: 1, detailLOD: false, vegetation: false })) assert.equal(select({ ...c, state: { ...c.state, [key]: value } }).setup, null);
for (const value of [undefined, null, 'true', 1]) assert.equal(select({ ...c, state: { ...c.state, distantDetail: value } }).setup, null);
for (const preset of ['low', 'medium']) { e.qualityPreset = preset; assert.equal(select().setup, null); }
e.qualityPreset = 'high'; assert.equal(distant.prepare(e, { ...b, qualityKey: 'tree46-willow-0-wood' }, c), null); assert.equal(distant.prepare(e, { ...b, qualityKey: 'tree46-spreading-6-wood' }, c), null);
assert.equal(distant.prepare(e, { ...b, qualityKey: 'roof-course' }, c), null); });
test('incomplete meshes, unbounded alternate branches and unmatched site-corrected transforms keep their original geometry', () => { const { e, b, c, select } = sample(), far = b.lodViews[2].resource;
far.indexType = 'uint16'; assert.equal(select().setup, null); far.indexBuffer = {}; far.distantTreeBounds.waterLocalBox = [0, 3, 0, 30, 3, 1]; assert.equal(select().setup, null);
Engine.prototype.resetDistantTrees.call(e); far.distantTreeBounds.waterLocalBox = [0, 3, 0, 1, 3, 1]; e.buckets.get('tree46-broad-0-shade').data[2 * 28 + 12] = 2; assert.deepEqual(Array.from(select().parts, p => p.count), [3, 1]);
assert.equal(select({ ...c, state: { ...c.state, selected: 800011 } }).parts[0].count, 3); e.distantTreeActive = true; e.visibilityCaches.set(0, 1).set(2, 2).set(3, 3); e.cancelInitialVisibility = () => {};
e.resetDistantTrees(); assert.equal(e.distantTreeHistory, null); assert.deepEqual([...e.visibilityCaches.keys()], [2]); assert.equal(e.lastReflection, -1); });
test('visibility cache distinguishes the optional mode only for the High main and mirror plans', () => { const { e, c } = sample(), camera = { eye: c.lodEye, target: [0, 0, -100] };
const key = (slot, enabled) => e.visiblePlanContext(c.vp, slot, { ...c.state, distantDetail: enabled }, camera, { scissor: null, footprintPlanes: null, refVP: c.vp, mainVP: c.vp, waterLevel: .5, target: { w: 500, h: 500 } }).key;
for (const slot of [0, 3]) { assert.notEqual(key(slot, false), key(slot, true)); assert.equal(key(slot, false), key(slot, undefined)); }
assert.equal(key(2, false), key(2, true)); e.qualityPreset = 'medium'; assert.equal(key(0, false), key(0, true)); }); }
// --- jiayuan-north-planting ---
test('Jiayuan north planting matches the stone rims and leaves all four stairs accessible', () => { const env = H.createContext();
H.loadScripts(env, ['data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-adapters', 'architecture-v30', 'landscape-v42', 'm2c1-runtime-core', 'walk-network', 'm2c1-runtime-site']); H.loadAppSlice(env);
const Y = env.YY, model = Y.JiayuanNorthPlanting, p = Y.JiayuanNorthTerrace.point, stone = new Set(), key = (x, z) => [x, z].map(v => v.toFixed(4)).join('/'); model.emit({ add(name, mesh, _m, _c, meta) {
assert.equal(meta[1], 181); assert(mesh.v.every(Number.isFinite)); if (name.endsWith('-rim')) for (let j = 0; j < mesh.v.length; j += 8) stone.add(key(mesh.v[j], mesh.v[j + 2])); } });
const rings = model.footprints(); assert.equal(rings.length, 6); Y.CampusTerrain.configure(H.readJSON('data/campus-relief.json'));
const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: [p(0, -6.5), p(70, -6.5)], w: 4 }] }, trees: [], fenceRuns: [] }); for (const ring of rings) {
for (const [x, z] of ring) assert(stone.has(key(x, z)), 'blocked boundary coincides with the stone'); assert(walker.blocked(ring[0].map((v, i) => (v + ring[2][i]) / 2)), 'bed excludes pedestrians'); }
for (const [u, v] of [[0, -5], [9.9, -3.6], [70.78, -5.1], [76.8, -1.88]]) assert(!walker.blocked(p(u, v)), 'clear at stair approaches'); const road = u => p(u, -6.5); assert(walker.enterNearby(road(0)));
for (let u = .1; u <= 70; u += .1) assert(walker.tryStep(road(u)), 'lane remains continuous'); });
// --- jiayuan-north-terrace ---
{ const packet = 'assets/runtime-v46/scene/relief-walkways.json';
test('Jiayuan north flights meet their raised porch and closed roadside railing', { skip: !fs.existsSync(path.join(H.APP, packet)) }, () => { const { Y, T: t } = H.loadWalkEnv(); const p = Y.JiayuanNorthTerrace.point;
t.registerDecks(H.readJSON(packet)); const datum = t.objectHeight(181, ...p(0, 0)), top = datum + 2.20;
const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: [p(-2, -7), p(70, -7)], w: 4 }] }, fenceRuns: [], trees: [] }); const routes = [
[[0, -7.3], [0, 0], [31.4, 0], [31.4, 5.10]], [[9.9, -7.2], [9.9, -3.60], [16, -3.60], [16, 0], [31.4, 0], [31.4, 5.10]], [[77.35, 1.8], [77.35, -1.88], [76.40, -1.88], [72.34, 0], [70.78, 0], [31.4, 0], [31.4, 5.10]],
[[70.78, -7.7], [70.78, 0], [31.4, 0], [31.4, 5.10]]]; for (const route of routes) { const start = p(...route[0]); assert(walker.enterNearby(start)); assert(Math.hypot(...walker.position.map((v, i) => v - start[i])) < .01);
const visited = [start]; for (let i = 1; i < route.length; i++) { const a = route[i - 1], b = route[i], count = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .065);
for (let j = 1; j <= count; j++) { const pt = p(...a.map((v, k) => v + (b[k] - v) * j / count)); assert(walker.tryStep(pt)); visited.push(pt); } }
assert(Math.abs(walker.supportHeight() - top) < .002); assert(!walker.tryStep(p(31.4, 5.48))); for (const q of visited.slice(0, -1).reverse()) assert(walker.tryStep(q)); }
for (const [count, x, z, du, dv, shelf] of [[15, 0, -4.55, 0, 3.43, .47], [13, 10.85, -3.60, 4.20, 0, 0], [13, 70.78, -4.90, 0, 3.78, 0], [13, 76.40, -1.88, -4.06, 1.88, 0]]) {
const length = du ? Math.abs(du) : dv, going = (length - shelf) / count; for (let i = 0; i < count; i++) { const fraction = ((i + .5) * going + (i >= Math.ceil(count / 2) ? shelf : 0)) / length;
const floor = t.walkFloor(...p(x + fraction * du, z + fraction * dv)), toe = x === 10.85 ? -.075 : 0; assert(floor != null && Math.abs(floor - (datum + toe + (2.2 - toe) * (i + 1) / count)) < .002); } }
for (const u of [20.593, 29.236, 46.522, 55.166]) { assert(t.wallHits(...p(u, 2.10), top + .20, top + .77, .14)); assert(t.wallHits(...p(u, 5.67), top + .22, top + .85, .22)); }
const edge = p(26, -1.12); assert(t.wallHits(...edge, top + .25, top + .70, .12)); assert(t.wallHits(...edge, datum + .25, datum + .9, .12)); assert(!t.wallHits(...p(16, -3.60), top + .25, top + .70, .12));
for (const v of [-.90, -.45, 0, .50, 1, 1.60, 2.10, 2.70]) { assert(t.wallHits(...p(-2.48, v), top + .25, top + .80, .12)); assert(!t.wallHits(...p(-1.85, v), top + .25, top + .80, .12)); }
for (const u of [-1.29, 0, 1.29]) for (let i = 0; i < 15; i++) { const v = -4.55 + (i + .5) * (3.43 - .47) / 15 + (i >= 8 ? .47 : 0);
for (const off of [-.03, 0, .03]) { const stone = t.walkFloor(...p(u + off, v)); assert(stone != null && Math.abs(stone - datum - 2.20 * (i + 1) / 15) < .002); } }
const built = H.readJSON('assets/runtime-v46/scene/relief-effective.json').campus, graph = Y.WalkNetwork.walkingGraph(built.network), visitor = Y.WalkNetwork.createWalker(Y.CAMPUS, built);
const lanes = graph.edges.filter(e => Y.JiayuanNorthTerrace.walkWays.has(e.source) || e.source === 'way/240825533' && e.points.some(([x, z]) => x > -232 && x < -152 && z > 498 && z < 507)); assert(lanes.length >= 15);
for (const e of lanes) for (const reverse of [false, true]) { const points = reverse ? e.points.slice().reverse() : e.points, route = { points, length: e.length }, entry = points[0];
visitor.position = entry; visitor.supportPoint = null; assert(visitor.allowed(entry)); for (let n = 1, steps = Math.ceil(e.length / .10); n <= steps; n++) { const before = visitor.supportFloor();
assert(visitor.follow(route, e.length * n / steps, .05)); assert(Math.abs(visitor.supportFloor() - before) < .22); } } });
test('photo-fitted stairs replace only their original street-level treads and backing lines', () => { const env = H.createContext();
H.loadScripts(env, ['data', 'math', 'geometry', 'models', 'footprints', 'architecture-v30', 'landscape-v42', 'm2c1-runtime-site', 'site-fabric', 'm2c1-runtime-core']);
const Y = env.YY, survey = H.readJSON('data/site-survey.json'), t = Y.CampusTerrain; t.configure(H.readJSON('data/campus-relief.json')); Y.SiteFabric.configure(survey, {}); for (const id of Y.JiayuanNorthTerrace.stairIds) {
const run = survey.stepRuns.findIndex(q => q[0] === id); assert(run >= 0); assert.equal(Y.SiteFabric.gradedSteps('site-steps-' + run, t.height), null); }
const ribbon = id => { const foot = Y.CAMPUS.features.find(f => f.properties.pickId === id); return Y.Geo.ribbon(foot.geometry.coordinates, foot.properties.width, .12).v; };
const key = 'footpaths-pond-ground-cut-6', eastLane = ribbon(620), reference = t.warp(key, { v: eastLane }).v; assert(reference.length > 0);
assert.deepEqual(t.warp(key, { v: eastLane.concat(...Y.JiayuanNorthTerrace.backingIds.map(ribbon)) }).v, reference); });
test('the west stair handrail meets its final upright at the landing', () => { const env = H.createContext(); H.loadScripts(env, ['data', 'math', 'geometry', 'footprints', 'm2c1-runtime-site']); const peaks = [];
env.YY.JiayuanNorthTerrace.emit({ add(key, g) { if (key !== 'jiayuan181-north-terrace-handrail') return; for (const u of [-2.47, 2.47]) { const heights = [];
for (let i = 0; i < g.v.length; i += 8) if (Math.abs(g.v[i] - u) < .032 && g.v[i + 2] > -1.35 && g.v[i + 2] < -1.12) heights.push(g.v[i + 1]); peaks.push(Math.max(...heights)); } } }); assert.equal(peaks.length, 2);
for (const h of peaks) assert(h >= 3.06 && h <= 3.09); }); }
// --- jiayuan-street-trees ---
{ const load = () => { const env = H.createContext();
H.loadScripts(env, ['data', 'math', 'geometry', 'models', 'footprints', 'architecture-v30', 'landscape-v42', 'visibility', 'm2c2-bake-early', 'm2c2-bake-water', 'm2c1-runtime-core', 'm2c1-runtime-site']);
env.YY.CampusTerrain.configure(H.readJSON('data/campus-relief.json')); return { Y: env.YY, env }; }; const heightAt = (mesh, x, z) => { let y = -Infinity; for (let i = 0; i < mesh.v.length; i += 24) {
const v = mesh.v; if (v[i + 4] < .8) continue; const ux = v[i + 8] - v[i], uz = v[i + 10] - v[i + 2], vx = v[i + 16] - v[i], vz = v[i + 18] - v[i + 2], det = ux * vz - uz * vx; if (Math.abs(det) < 1e-10) continue;
const dx = x - v[i], dz = z - v[i + 2], a = (dx * vz - dz * vx) / det, b = (ux * dz - uz * dx) / det; if (a >= -1e-6 && b >= -1e-6 && a + b <= 1.000001) y = Math.max(y, v[i + 1] + a * (v[i + 9] - v[i + 1]) + b * (v[i + 17] - v[i + 1])); }
return y; };
test('three photographed Jiayuan trunks reuse native wood and foliage at their grate centres', () => { const { Y, env } = load(), site = Y.JiayuanStreetTrees, records = site.records(), ids = records.map(t => t.id);
assert.equal(new Set(ids).size, 3); for (const tree of records) { const variant = tree.id % 6, templates = Y.Trees46.geometry(tree.type, variant), before = new env.Float32Array(28);
before.set(Y.M.identity()); before.set([.41, .62, .35, 1, 33, 800000, 8, 0, 0, 0, 1, 1], 16); let matrix; for (const part of ['wood', 'shade', 'light']) {
const key = 'tree46-' + tree.type + '-' + variant + '-' + part, g = templates[part], spatial = Y.Visibility.prepare(before, g), out = site.fit(key, before, spatial, g);
assert.deepEqual(out.data.slice(0, 28), before); assert.deepEqual(out.spatial.slice(0, 5), spatial); const row = out.data.slice(28); assert.equal(out.count, 2); assert.equal(row[21], tree.id);
if (matrix) assert.deepEqual(row.slice(0, 16), matrix); else matrix = row.slice(0, 16); assert(Math.hypot(row[12] - tree.point[0], row[14] - tree.point[1]) < .00004);
assert.equal(row[19], part === 'wood' ? before[19] : 7); assert.deepEqual(row.slice(22), before.slice(22)); assert.equal(site.fit(key, out.data, out.spatial, g), null); assert.deepEqual(out.spatial.slice(5), Y.Visibility.prepare(row, g)); }
} });
test('the pavement and square grates meet, with real openings above the soil on the street grade', () => { const { Y, env } = load(), site = Y.JiayuanStreetTrees, p = Y.JiayuanNorthTerrace.point, t = Y.CampusTerrain, meshes = {};
site.emit({ add(key, g, m, _c, meta) { assert.equal(meta[1], 181); assert(t.isSurface(key)); const warped = t.warp(key, g); assert(warped.v.every(Number.isFinite)); meshes[key.split('-').at(-1)] = warped;
let triangles = 0; const row = new env.Float32Array(28); row.set(m); site.collect(key, () => warped, row, Y, null, null, () => triangles++); assert(triangles > 0); } });
for (const [u, v] of [[13.5, -5.12], [19.93, -5.12], [32.13, -4.96]]) { const centre = p(u, v), cell = .94 / 7; assert.equal(heightAt(meshes.grates, ...centre), -Infinity); assert.equal(heightAt(meshes.paving, ...centre), -Infinity);
assert(Math.abs(heightAt(meshes.soil, ...centre) - t.height(...centre) - .165) < .001); for (const offset of [-3, -2, 2, 3]) { const vent = p(u + offset * cell, v), plate = p(u + offset * cell + .04, v);
assert.equal(heightAt(meshes.grates, ...vent), -Infinity); assert(Math.abs(heightAt(meshes.grates, ...plate) - t.height(...plate) - .195) < .001); }
for (const off of [-.48, .48]) { const pt = p(u + off, v); assert(Math.abs(heightAt(meshes.paving, ...pt) - t.height(...pt) - .195) < .001); }
const street = p(u, -6.5); for (const g of Object.values(meshes)) assert.equal(heightAt(g, ...street), -Infinity); } }); }
// --- qiudeba-lawn-tree ---
{ const ctx = H.createContext();
H.loadScripts(ctx, ['data', 'math', 'geometry', 'models', 'footprints', 'visibility', 'architecture-v30', 'landscape-v42', 'm2c2-bake-early', 'm2c2-bake-water', 'm2c1-runtime-core', 'm2c2-runtime-live-east', 'm2c2-runtime-offline-east']);
const Y = ctx.YY, tree = Y.QiudebaLawnTree.records()[0], T = Y.CampusTerrain; T.configure(H.readJSON('data/campus-relief.json'));
test('the Qiu canopy lawn root registers to two ground photographs and clears the building and stone paving', () => { assert.equal(tree.id, 839283); assert.equal(tree.species, null);
const sight = [425.909, 421.967]; assert(Math.hypot(tree.point[0] - sight[0], tree.point[1] - sight[1]) < tree.rootUncertaintyM); for (const [cx, cz, yaw, pixel] of [[423.6626, 436.4658, 5.681, 555], [430.2450, 435.8236, 343.934, 494]]) {
const angle = Math.atan2(sight[0] - cx, cz - sight[1]) - yaw * Math.PI / 180; assert(Math.abs(512 + 384 / Math.tan(26 * Math.PI / 180) * Math.tan(angle) - pixel) < 3); }
const way = Y.CAMPUS.features.find(f => f.properties.id === 'way/1149802302'); const pathMesh = Y.Geo.ribbon(way.geometry.coordinates, way.properties.width, .12), wood = Y.Trees46.geometry(tree.type, tree.id % 6).wood; let rootReach = 0;
for (let i = 0; i < wood.v.length; i += 8) if (wood.v[i + 1] < .08) rootReach = Math.max(rootReach, Math.hypot(wood.v[i], wood.v[i + 2]) * tree.crownRadius / .48418317); let oldOnPath = false;
for (let i = 0; i < pathMesh.v.length; i += 24) { const tri = [0, 8, 16].map(j => [pathMesh.v[i + j], pathMesh.v[i + j + 2]]), ring = [...tri, tri[0]]; oldOnPath ||= Y.Footprints.insideRing(sight, ring);
assert(!Y.Footprints.insideRing(tree.point, ring)); for (let j = 1; j < ring.length; j++) assert(Y.Footprints.distSegment(tree.point, ring[j - 1], ring[j]) > rootReach + .07); }
assert(oldOnPath); const building = Y.CAMPUS.features.find(f => f.properties.pickId === 2); for (const ring of [...Y.Footprints.polygons(building.geometry).flat(), ...Y.QiuNorthPlaza.cutPolygons]) {
assert(!Y.Footprints.insideRing(tree.point, [...ring, ring[0]])); for (let i = 0; i < ring.length; i++) assert(Y.Footprints.distSegment(tree.point, ring[i], ring[(i + 1) % ring.length]) > tree.crownRadius); } });
test('the one canopy and its low forks share a rooted transform, crown envelope and original distance meshes', () => {
const api = Y.QiudebaLawnTree, treeMesh = Y.Trees46.geometry('broad', 3), xyz = (m, v, i) => Y.M.apply(m, [v[i], v[i + 1], v[i + 2], 1]); let top = 0, radius = 0, wood, woodMatrix; for (const part of ['wood', 'shade', 'light']) {
const geo = treeMesh[part], key = 'tree46-broad-3-' + part, base = new ctx.Float32Array(28); base.set(Y.M.identity()); base.set([.45, .42, .38, 1, part === 'wood' ? 6 : 45, 800007, 0, 0, 0, 0, 1, 1], 16);
const spatial = Y.Visibility.prepare(base, geo), result = api.fit(key, base, spatial, geo), added = result.data.subarray(28); assert.deepEqual(result.data.subarray(0, 28), base); assert.deepEqual(result.spatial.subarray(0, 5), spatial);
assert.equal(added[21], tree.id); assert.equal(added[19], part === 'wood' ? 1 : 7); assert.deepEqual(result.spatial.subarray(5), Y.Visibility.prepare(added, geo)); assert.equal(geo.qualityLods.length, 2);
assert.equal(api.fit(key, result.data, result.spatial, geo), null); assert.equal(api.fit(key.replace('broad', 'spreading'), base, spatial, geo), null);
T.place(key, result.data, result.spatial, geo, false); assert(Math.abs(added[13] - T.ground(...tree.point)) < .001); if (part === 'wood') { wood = geo; woodMatrix = added; continue; }
for (let i = 0; i < geo.v.length; i += 8) { const p = xyz(added, geo.v, i); top = Math.max(top, p[1] - added[13]); radius = Math.max(radius, Math.hypot(p[0] - added[12], p[2] - added[14])); } }
assert(Math.abs(top - tree.height) < .001 && Math.abs(radius - tree.crownRadius) < .001); api.emit({ add(key, g, matrix, _colour, props) {
assert.equal(key, 'qiu-visitor-lawn-low-forks'); assert.equal(props[1], tree.id); assert.equal(g.v.length / 24, 96);
const row = new ctx.Float32Array(28); row.set(matrix); row.set(props, 20); T.place(key, row, Y.Visibility.prepare(row, g), g, false); assert(Math.abs(row[13] - woodMatrix[13]) < .001);
const vertices = []; for (let i = 0; i < wood.v.length; i += 8) vertices.push(xyz(woodMatrix, wood.v, i)); for (const branch of [0, 1]) {
const ends = g.v.slice(branch * 48 * 24, (branch + 1) * 48 * 24), heights = ends.filter((_, i) => i % 8 === 1); for (const y of [Math.min(...heights), Math.max(...heights)]) {
const joint = []; for (let i = 0; i < ends.length; i += 8) if (ends[i + 1] === y) joint.push(xyz(row, ends, i));
const distance = Math.min(...joint.map(p => Math.min(...vertices.map(v => Math.hypot(p[0] - v[0], p[1] - v[1], p[2] - v[2]))))); assert(distance < (y > 1 ? .05 : .30), 'low forks meet the native wood at both ends'); } } } }); }); }
// --- science-two-lawn-trees ---
{ const ctx = H.createContext();
H.loadScripts(ctx, ['data', 'math', 'geometry', 'models', 'visibility', 'footprints', 'architecture-v30', 'landscape-v42', 'm2c2-bake-early', 'm2c2-bake-water', 'm2c1-runtime-core', 'm2c2-runtime-offline-east']);
const Y = ctx.YY, A = Y.ScienceTwoLawnTrees, T = Y.CampusTerrain; T.configure(H.readJSON('data/campus-relief.json'));
test('the three identified crowns have individual roots inside the two grass areas and clear the approach', () => { const trees = A.records(); assert.deepEqual(Array.from(trees, t => t.id), [839260, 839264, 839262]);
const streets = Y.CAMPUS.features.filter(f => f.properties.kind === 'road' && f.geometry.type === 'LineString'); for (const t of trees) {
const lawn = Y.CAMPUS.landcover.find(f => f.id === t.zone); assert(Y.Footprints.insideRing(t.point, lawn.ring));
for (const f of streets) for (let i = 1, p = f.geometry.coordinates; i < p.length; i++) assert(Y.Footprints.distSegment(t.point, p[i - 1], p[i]) > (f.properties.width || 3) / 2 + t.trunkRadius);
assert(T.fittedPathTrunks.has(t.id)); assert.equal(t.species, null); } });
test('every crown uses the photographed proportions, one grounded stem and both native quality transitions', () => { const canopy = new Map();
A.emit({ add(key, geo, m, colour, meta, uv) { canopy.set(key + '-' + meta[1], { key, geo, m, colour, meta, uv }); } }); assert.equal(canopy.size, 4); for (const t of A.records()) {
const prefix = 'tree46-' + t.type + '-' + t.id % 6 + '-', native = Y.Trees46.geometry(t.type, t.id % 6); for (const part of ['wood', 'shade', 'light']) {
const geo = native[part], key = prefix + part, woody = part === 'wood', row = new ctx.Float32Array(28); row.set(Y.M.identity()); row.set([.3, .4, .2, 1, woody ? 6 : 46, 777, woody ? 0 : 1, 0, 0, 0, 1, 1], 16);
const spatial = Y.Visibility.prepare(row, geo), fit = A.fit(key, row, spatial, geo); if (!woody && t.type === 'cypress') { assert.equal(fit, null); continue; }
assert.equal(fit.count, 2); assert.deepEqual(fit.data.subarray(0, 28), row); assert.deepEqual(fit.spatial.subarray(0, 5), spatial); const added = fit.data.subarray(28);
assert.deepEqual(Array.from(added.slice(20, 23)), [woody ? 6 : 46, t.id, woody ? 0 : 1]); assert.deepEqual(fit.spatial.subarray(5), Y.Visibility.prepare(added, geo));
assert.equal(A.fit(key, fit.data, fit.spatial, geo), null); assert.equal(geo.qualityLods.length, 2); T.place(key, fit.data, fit.spatial, geo, false); assert(Math.abs(added[13] - T.ground(...t.point) - .035) < 1e-4);
if (woody) assert(Math.abs(Math.hypot(added[0], added[2]) * .027 - t.trunkRadius) < .0001); }
if (t.type !== 'cypress') continue; const inner = canopy.get('science2-lawn-evergreen-inner-' + t.id), outer = canopy.get('science2-lawn-evergreen-outer-' + t.id);
assert.deepEqual(Array.from(inner.meta), [33, t.id, 1, 0]); assert.deepEqual(Array.from(outer.meta), [46, t.id, 1, 0]); assert.deepEqual(Array.from(outer.uv), [10, 0, 1, 1]); assert.deepEqual(inner.m, outer.m);
assert(Math.abs(Math.hypot(inner.m[0], inner.m[2]) - t.crownRadius) < .001); for (const { geo } of [inner, outer]) { assert.equal(geo.qualityLods.length, 2);
assert(geo.v.length > geo.qualityLods[0].v.length && geo.qualityLods[0].v.length > geo.qualityLods[1].v.length); for (const level of [geo, ...geo.qualityLods]) assert(level.v.every(Number.isFinite)); }
const extents = (geo, lo, hi) => { let max = 0; for (let i = 0; i < geo.v.length; i += 8) if (geo.v[i + 1] >= lo && geo.v[i + 1] <= hi) max = Math.max(max, Math.hypot(geo.v[i], geo.v[i + 2])); return max; };
assert(extents(outer.geo, .18, .45) > extents(inner.geo, .18, .45) * 1.1); assert(extents(outer.geo, .92, 1) < extents(outer.geo, .18, .45) * .36); assert(extents(outer.geo, 0, .08) > .45); } }); }
// --- weixiu-canopy ---
{ function _gardenGrade(app,terrainSpec,reference=gardenReference,newer){ const scene=path.join(app,'assets/runtime-v46/scene'); const env=H.createContext();H.loadScripts(env,['visibility','m2c1-runtime-core']);
const Y=env.YY,t=Y.CampusTerrain,B=Y.CanopyBranches; t.configure(terrainSpec); const source=read(path.join(scene,'site-effective.json')),relief=read(path.join(scene,'relief-effective.json'));
const trees=new Map(reference.map(([id,x,z,old,roots,addedAt])=>[id,{id,x,z,old,roots,addedAt}])); const sourceTrees=new Map(source.campus.trees.map(tree=>[tree.id,tree])); for(const p of trees.values()){ const tree=sourceTrees.get(p.id);
assert.deepEqual(tree.point.map(Math.fround),[p.x,p.z],'frozen tree location '+p.id);}
function reader(manifest){ const chunks=new Map(); function view(ref,Type=Float32Array){ const index=ref.chunk,meta=manifest.chunks[index]; if(!chunks.has(index)){ const bytes=zlib.gunzipSync(fs.readFileSync(path.join(scene,meta.file)));
let buffer=bytes; if(meta.shuffle){ buffer=Buffer.alloc(bytes.length);let k=0; for(let lane=0;lane<meta.shuffle;lane++)for(let n=lane;n<bytes.length;n+=meta.shuffle)buffer[n]=bytes[k++];}
chunks.set(index,buffer);}
const b=chunks.get(index);return new Type(b.buffer,b.byteOffset+ref.offset,ref.length*4/Type.BYTES_PER_ELEMENT);}
function geometry(i){ const m=manifest.meshes[i],unique=view(m.buffer); if(!m.indices)return {v:unique}; const indices=view(m.indices,m.indexType==='uint16'?Uint16Array:Uint32Array),v=new Float32Array(indices.length*8);
for(let j=0;j<indices.length;j++)v.set(unique.subarray(indices[j]*8,indices[j]*8+8),j*8); return {v};}
return {view,geometry};}
const original=reader(source),draw=reader(relief); const support=require(path.join(app,'tools/tree-root-support.cjs'))(); const sourceBuckets=new Map(source.buckets.map(b=>[b.key,b])); const baseRows=new Map();
for(const b of relief.buckets){ if(!b.key.startsWith('tree46-'))continue; const base=sourceBuckets.get(b.key),rows=original.view(base.data); const indices=[]; for(let n=0;n<b.count;n++)if(trees.has(rows[n*28+21]))indices.push(n);
if(!indices.length)continue; const wood=b.key.endsWith('-wood'); if(wood&&B.metricBark(b.key,rows)){ const trunk=original.geometry(base.mesh),rings=B.rootRings(trunk);
const lower=base.lods.map((index,k)=>B.rootRings(original.geometry(index),k+1)); for(const n of indices)support.register(rows.subarray(n*28,n*28+28),rings,t.objectHeight,B.collarCorners(trunk,rings),lower);}
const bounds=wood?Y.Visibility.bounds({v:draw.view(relief.meshes[b.mesh].buffer)}):null; baseRows.set(b.key,{indices,rows,spatial:original.view(base.spatial),centre:bounds?.center});}
const xs=reference.map(r=>r[1]),zs=reference.map(r=>r[2]); const limits=[Math.min(...xs)-4,Math.max(...xs)+4,Math.min(...zs)-4,Math.max(...zs)+4]; for(const b of relief.buckets){
if(!support.isSoil(b.key)&&!support.isBankGuard(b.key))continue; const spatial=draw.view(b.spatial),rows=draw.view(b.data);let geometry; for(let n=0;n<b.count;n++){ const i=n*5,x=spatial[i],z=spatial[i+2],r=spatial[i+3];
if(x+r<limits[0]||x-r>limits[1]||z+r<limits[2]||z-r>limits[3])continue; geometry??=draw.geometry(b.mesh);support.sample(rows.subarray(n*28,n*28+28),geometry,b.key);}}
const fits=new Map(support.offsets().map(row=>[row[0],row.slice(1)])); function expectedFit(id){ const restored=newer?.previousTree(id); return restored?restored.roots:fits.get(id);}
function historicalRoots(roots){ for(const p of trees.values())if(p.addedAt!==undefined)assert.equal(roots[p.addedAt]?.[0],p.id); const checked=new Set(),out=[]; for(const row of roots){
const id=row[0],p=trees.get(id);if(!p){out.push(row);continue;}
assert(!checked.has(id),'duplicate root record '+id);checked.add(id); assert.deepEqual(row.slice(1),expectedFit(id),'five physical sectors and collar '+id); if(p.roots)out.push([id,...p.roots]);}
for(const p of trees.values()){ if(checked.has(p.id))continue; assert(!expectedFit(p.id),'missing baked root '+p.id); assert(!p.roots,'formerly present root record absent '+p.id);}
return out;}
function rootFields(key,fit){ const f=fit||[0,0,0,0,0],sink=f[5]||0,tag=key.includes('-willow-')?-128:-64; return [[19,Math.fround(tag+f[4]/1000)],[24,Math.fround(f[0]/1000)],[25,Math.fround(f[1]/1000)],
[26,Math.fround(f[2]/1000)],[27,Math.fround(sink?8192*sink+4096+f[3]:f[3]/1000)]];}
function historicalRows(key,data,spatial){ const src=baseRows.get(key);if(!src)return; for(const i of src.indices){ const row=i*28,slot=i*5,id=src.rows[row+21],p=trees.get(id); assert.equal(data.readFloatLE(4*(row+21)),id);
assert.equal(data.readFloatLE(4*(row+12)),p.x);assert.equal(data.readFloatLE(4*(row+14)),p.z); const shift=newer?.previousTree(id)?.old??t.objectHeight(id,p.x,p.z); function height(ground){return Math.fround(src.rows[row+13]+ground);}
function sphereY(ground){ const c=src.centre; return c?Math.fround(src.rows[row+1]*c[0]+src.rows[row+5]*c[1]+src.rows[row+9]*c[2]+height(ground)):
Math.fround(src.spatial[slot+1]+ground);}
assert.equal(data.readFloatLE(4*(row+13)),height(shift),key+' rooted at terrain '+id); assert.equal(spatial.readFloatLE(4*(slot+1)),sphereY(shift),key+' visible centre '+id);
data.writeFloatLE(height(p.old),4*(row+13));spatial.writeFloatLE(sphereY(p.old),4*(slot+1)); if(!src.centre||src.rows[row+20]!==6)continue; const before=rootFields(key,p.roots);
for(const [k,value] of rootFields(key,expectedFit(id)).entries()){ const [field,expected]=value; assert.equal(data.readFloatLE(4*(row+field)),expected,key+' physical root '+id+' sector '+field);
data.writeFloatLE(before[k][1],4*(row+field));}}}
function historicalPadRow(key,index,id,oldHeight,row,sphere){ const base=sourceBuckets.get(key),src=original.view(base.data),bounds=original.view(base.spatial); const n=index*28,slot=index*5;
assert.equal(src[n+21],id);assert.equal(row.readFloatLE(84),id); const ground=t.objectHeight(id,src[n+12],src[n+14]); for(const [buffer,offset,local] of [[row,52,src[n+13]],[sphere,4,bounds[slot+1]]]){
assert.equal(buffer.readFloatLE(offset),Math.fround(local+ground),key+' rigid datum '+id); buffer.writeFloatLE(Math.fround(local+oldHeight),offset);}}
return {historicalRoots,historicalRows,historicalPadRow,previousTree:id=>trees.get(id)};}; const root=path.resolve(__dirname,'..'),scene=path.join(root,'assets/runtime-v46/scene'); const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const hash=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex'); const survey=read(path.join(root,'data/weixiu-canopy.json')); const ctx=vm.createContext({YY:{},Float32Array,Map,Set});
H.loadScripts(ctx,['canopy-survey']); const teaching=read(path.join(__dirname,'fixtures/teaching-tree-changes.json')); const roadGrade=read(path.join(__dirname,'fixtures/yiyuan-tree-grade.json'));
const roadTin=read(path.join(root,'data/campus-relief.json')); const graded=hash(roadTin)!==roadGrade.priorTin; const satelliteReference=read(path.join(__dirname,'fixtures/yiyuan-satellite-tree-grade.json')); let terrain,garden,satellite;
function satelliteGrade(){ return satellite??=_gardenGrade(root,roadTin,satelliteReference);}
function gardenGrade(){ return garden??=_gardenGrade(root,roadTin,undefined,satelliteGrade());}
function verifyRoadRows(key,data,spatial){ const changes=roadGrade.changes[key]; if(!changes)return; if(!terrain){ const context=vm.createContext({YY:{}});
vm.runInContext(fs.readFileSync(path.join(root,'src/campus-terrain.js'),'utf8'),context); terrain=context.YY.CampusTerrain; terrain.configure(roadTin);}
for(const [index,id,fields] of changes){ const offset=index*112; assert.equal(data.readFloatLE(offset+84),id); const x=data.readFloatLE(offset+48),z=data.readFloatLE(offset+56);
assert.equal(data.readFloatLE(offset+52),Math.fround(gardenGrade().previousTree(id)?.old??satelliteGrade().previousTree(id)?.old??terrain.height(x,z)),key+' root '+id); for(const [slot,before,after] of fields){
assert.ok(slot===13||slot===29||(key.endsWith('-wood')&&[19,24,25,26,27].includes(slot))); const isSpatial=slot===29,buffer=isSpatial?spatial:data; const at=isSpatial?index*20+4:offset+4*slot;
assert.equal(buffer.readUInt32LE(at),after,key+' ID '+id+' field '+slot); buffer.writeUInt32LE(before,at);}}}
function previousRoadRoots(fits){ const changed=new Map(roadGrade.roots.map(([id,before,after])=>[id,{before,after}])); const previous=[]; for(const fit of fits){ const record=changed.get(fit[0]); if(!record){previous.push(fit);continue;}
assert.deepEqual(fit,record.after); changed.delete(fit[0]); if(record.before)previous.push(record.before);}
assert.equal(changed.size,0); return previous;}
const dining=read(path.join(__dirname,'fixtures/changchun-tree-rows.json')); const officeTrees=[
{id:805420,index:882,point:[-318.24,-142.36],old:[-338,-137], tree:'ac95b014548d4194cd65956e9bd8c3693565f7cb522898fd16de7febc1acf6e1',wall:'078f11fff9d8bcb85ec37631720b2d53049aae4e65d0cf4ebbdd364b86501b24'},
{id:805421,index:883,point:[-318.23,-151.13],old:[-338.3,-154.5], tree:'bdfd4f7e769f4901b7938bc88bd2709b7f7155f0ddb7b5bc56364e1f913cd145',wall:'82508cd74ddfa98dd250c095b8460973dd29f70de989f9ad9eebea9fc610b4f5'}];
const shoreTree=read(path.join(__dirname,'fixtures/shore-tree-850242.json')); const cijiBank=read(path.join(__dirname,'fixtures/ciji-bank-root-contact.json'));
const shoreWillows=read(path.join(__dirname,'fixtures/west-shore-willow-rows.json')); const willowTipFits=new Map([
[800011,[[2,-29],[3,-28],[5,-29]]], [850209,[[3,-26]]]]); const courtyardConifers=read(path.join(__dirname,'fixtures/zhai-courtyard-tree-rows.json')); function previousTreeParts(fixture,key,data,spatial){
const splice=(buf,start,size,replacement)=>Buffer.concat([buf.subarray(0,start),replacement,buf.subarray(start+size)]); for(const [i,id,digest] of fixture.remove[key]||[]){
const row=data.subarray(i*112,(i+1)*112),bounds=spatial.subarray(i*20,(i+1)*20); assert.equal(row.readFloatLE(84),id); assert.equal(crypto.createHash('sha256').update(row).update(bounds).digest('hex'),digest);
data=splice(data,i*112,112,Buffer.alloc(0));spatial=splice(spatial,i*20,20,Buffer.alloc(0));}
for(const [i,id,instance,bounds] of fixture.insert[key]||[]){ const row=Buffer.from(instance,'base64'),sphere=Buffer.from(bounds,'base64'); assert.equal(row.length,112);assert.equal(sphere.length,20);assert.equal(row.readFloatLE(84),id);
data=splice(data,i*112,0,row);spatial=splice(spatial,i*20,0,sphere);}
return [data,spatial];}
const xiaoyunTree=read(path.join(__dirname,'fixtures/xiaoyun-tree-row.json')); const boyaApronTree=read(path.join(__dirname,'fixtures/boya-apron-tree-row.json'));
const academicYard=read(path.join(__dirname,'fixtures/academic-yard-tree-rows.json')); const frontage=read(path.join(__dirname,'fixtures/southeast-frontage-tree-rows.json'));
const previousCanopy='ea342f025e195a7bc46c6165e43e6126866b7423dc0895b040a787f55192c9a4'; const hasFrontageTrees=manifest=>manifest.canopySource!==previousCanopy&&fs.existsSync(path.join(root,'data/southeast-frontage-trees.json'));
const northeast=read(path.join(__dirname,'fixtures/northeast-frontage-tree-rows.json')); const southeastOnly='150f65e97a7a35df17da35797b559a31a3c3dd775785b9d32fb15ef36f5ce29f';
const hasNortheastTrees=manifest=>hasFrontageTrees(manifest)&&manifest.canopySource!==southeastOnly&&
fs.existsSync(path.join(root,'data/northeast-frontage-trees.json')); const eastWalkRoot={ bucket:'tree46-broad-1-wood', row:[69,850193,'36fb2d9723b2da9465817144b80883cfd050aabf0491022a5b503997a1ea046a',[[24,3180423283],[27,3178879779]]],
before:[850193,-71,-71,-61,-61,-62],after:[850193,52,-71,-61,-61,-62,22]}; const hasEastWalk=manifest=>manifest.buckets.some(b=>b.key==='site-walk-east-frontage-paving');
const dormGinkgos=read(path.join(__dirname,'fixtures/dorm31-ginkgo-rows.json')); function previousFittedRows(key,data,spatial,changes){ for(const [index,id,fitted,prior] of changes){
const row=data.subarray(index*112,(index+1)*112),sphere=spatial.subarray(index*20,(index+1)*20); assert.equal(row.readFloatLE(84),id); const digest=crypto.createHash('sha256').update(row).update(sphere).digest('hex');
assert.equal(digest,fitted,key+' '+id); for(const [slot,bits] of prior){ if(slot<28)row.writeUInt32LE(bits,slot*4); else sphere.writeUInt32LE(bits,(slot-28)*4);}}}
const hasDining=fs.existsSync(path.join(root,'data/changchun-dining-tree.json')); const scienceLawnIds=[839260,839264,839262]; const isScienceLawn=id=>scienceLawnIds.includes(id);
const streetTrees=read(path.join(__dirname,'fixtures/street-tree-additions.json')); const streetTreeIds=new Set(streetTrees.trees.map(([,id])=>id));
const hasStreetTrees=manifest=>manifest.buckets.some(b=>b.key==='site-walk-jiayuan-tree-grates'); const langrunBank=read(path.join(__dirname,'fixtures/langrun-bank-tree-rows.json'));
const langrunIds=new Set(langrunBank.trees.map(([,id])=>id)); const beforeBankTrees='d9f17b6642ff4e7840d9d98c17aedb8f2187c13aa62ebabc88e15ad55f401244';
const hasLangrunTrees=m=>m.siteSource!==beforeBankTrees&&m.buckets.some(b=>b.key==='langrun-north-footbridge-deck'); const yingjieId=839273; const hasYingjiePlaza=manifest=>manifest.buckets.some(b=>b.key==='yingjie-plaza-flags');
function hasScienceApronCut(manifest){ if(!hasYingjiePlaza(manifest))return false; const grass=manifest.buckets.find(b=>b.key==='mapped-green-pond-ground-cut-4');
return manifest.meshes[grass.mesh].hash!=='ae5d9258232b943cc3df5837b87c2a8642c16c579bb3c31e8d6d301f26e84cf1';}
const yingjieNativeRows={ 'tree46-broad-5-wood':'04befbf78ada60ae8ea78d94be5e9d53358a6b887ca7d742efbeb101279709d2', 'tree46-broad-5-shade':'6be09bf7c10e6788a86af02232d19b23059b6ba218b16185840e391e44af5816',
'tree46-broad-5-light':'010ff289d19c0532874e0ee9f73dc6f02bf2b70790a087e236823711a12687be'}; function historicalTrees(trees,stage,manifest){ if(manifest&&hasStreetTrees(manifest)){ const start=trees.length-streetTrees.trees.length;
assert.deepEqual(trees.slice(start).map((t,i)=>[start+i,t.id,hash(t)]),streetTrees.trees); trees=trees.slice(0,start);}
if(manifest&&hasLangrunTrees(manifest)){ trees=trees.slice(); for(const [i,id,signature,prior] of langrunBank.trees){ assert.equal(trees[i].id,id);assert.equal(hash(trees[i]),signature); trees[i]={...trees[i],...prior};}}
if(manifest&&hasYingjiePlaza(manifest)){ assert.equal(trees.at(-1).id,yingjieId); assert.equal(hash(trees.at(-1)),'e0f3b57de0f4b2d6af8748c23c2ad3fa75400059b36802aa17eefa7c636d334f'); trees=trees.slice(0,-1);}
if(stage==='relief'){ assert.deepEqual(trees.slice(-3).map(t=>t.id),scienceLawnIds); trees=trees.slice(0,-3);}
for(const [last,count,record] of [[871012,9,northeast[stage]],[871003,2,frontage.stages[stage]]]){ if(trees.at(-1)?.id!==last)continue; assert.equal(record.trees.length,count); for(const [index,id,signature] of record.trees){
assert.equal(trees[index].id,id);assert.equal(hash(trees[index]),signature);}
trees=trees.slice(0,-count);}
const [yardIndex,yardId,yardHash]=academicYard.additions[stage].tree; if(trees.at(-1)?.id===yardId){ assert.equal(trees.length-1,yardIndex);assert.equal(hash(trees.at(-1)),yardHash); trees=trees.slice(0,-1);}
if(trees.at(-1)?.id===dining.id){ assert.equal(trees.length-1,dining.stages[stage].index); assert.equal(hash(trees.at(-1)),dining.stages[stage].treeHash); trees=trees.slice(0,-1);}
assert.equal(trees.length,1453); trees=Array.from(trees); for(const office of officeTrees){ assert.equal(trees[office.index].id,office.id); assert.equal(hash(trees[office.index]),office.tree); trees[office.index]=originals[office.index];}
if(stage==='relief')for(const [index,id,fitted] of dormGinkgos.trees){ assert.equal(trees[index].id,id);assert.equal(hash(trees[index]),fitted); assert.equal(originals[index].id,id);trees[index]=originals[index];}
if(stage==='relief')for(const [i,id,fitted,before] of [...courtyardConifers.trees,xiaoyunTree.tree,boyaApronTree.tree,...academicYard.trees,...shoreWillows.trees]){
assert.equal(trees[i].id,id);assert.equal(hash(trees[i]),fitted);trees[i]={...trees[i],...before};}
const tree=trees[teaching.treeIndex],reference=teaching.stages[stage]; assert.equal(tree.id,teaching.newId);assert.equal(hash(tree),reference.newTree); const previous=trees.filter((_,i)=>i!==teaching.treeIndex).map(t=>{
const fit=stage==='relief'&&teaching.positions[t.id]; if(!fit)return t; assert.deepEqual([...t.point],fit.new);assert.equal(t.basis,teaching.newBasis); return {...t,point:fit.old,basis:teaching.oldBasis};});
assert.equal(hash(previous),reference.trees); return previous;}
function historicalRoots(fits,manifest){ fits=fits.slice(); for(const [before,after] of cijiBank.roots){ const i=fits.findIndex(row=>row[0]===after[0]); assert.deepEqual(fits[i],after);fits[i]=before;}
if(hasStreetTrees(manifest)){ const added=fits.flatMap((r,i)=>streetTreeIds.has(r[0])?[[i,r]]:[]); assert.deepEqual(added,streetTrees.roots); fits=fits.filter(r=>!streetTreeIds.has(r[0]));}
if(hasLangrunTrees(manifest)){ fits=fits.slice(); for(const [i,prior,fitted] of langrunBank.roots){ assert.deepEqual(fits[i],fitted);fits[i]=prior;}}
if(hasScienceApronCut(manifest)){ const i=fits.findIndex(r=>r[0]===800771); assert.deepEqual(fits[i],[800771,0,-24,-32,0,0]); fits=fits.slice();fits[i]=[800771,0,0,-32,0,0];}
if(hasYingjiePlaza(manifest)){ assert.deepEqual(fits.filter(r=>r[0]===yingjieId),[[yingjieId,0,0,-14,0,0]]); fits=fits.filter(r=>r[0]!==yingjieId);}
assert.deepEqual(fits.filter(r=>isScienceLawn(r[0])).map(r=>r[0]).sort(),scienceLawnIds.slice().sort()); fits=fits.filter(r=>!isScienceLawn(r[0])); fits=fits.map(fit=>{ const tips=willowTipFits.get(fit[0]);if(!tips)return fit;
const prior=fit.slice(); for(const [sector,mm] of tips){assert.equal(fit[sector],mm);prior[sector]=0;}
return prior;}); fits=satelliteGrade().historicalRoots(fits); for(const [active,count,record] of [[hasNortheastTrees(manifest),9,northeast.relief],[hasFrontageTrees(manifest),2,frontage.stages.relief]]){ if(!active)continue;
assert.equal(record.roots.length,count); for(const [index,root] of record.roots)assert.deepEqual(fits[index],root); const ids=new Set(record.trees.map(([,id])=>id)); fits=fits.filter(row=>!ids.has(row[0]));}
if(manifest.buckets.some(b=>b.key==='site-walk-south-frontage-station')){ const index=fits.findIndex(row=>row[0]===850503); assert.ok(index>=0);assert.deepEqual(fits[index],northeast.station.after);
fits=fits.slice();fits[index]=northeast.station.before;}
if(hasEastWalk(manifest)){ const index=fits.findIndex(row=>row[0]===850193); assert.ok(index>=0);assert.deepEqual(fits[index],eastWalkRoot.after); fits=fits.slice();fits[index]=eastWalkRoot.before;}
const {before,after}=academicYard.roots; const yardIds=new Set([...before,...after].map(([,row])=>row[0])); for(const [i,row] of after)assert.deepEqual(fits[i],row); assert.equal(fits.filter(row=>yardIds.has(row[0])).length,after.length);
fits=fits.filter(row=>!yardIds.has(row[0])); for(const [i,row] of before)fits.splice(i,0,row); const [index,prior,currentRoot]=boyaApronTree.root; assert.deepEqual(fits[index],currentRoot); fits=fits.slice();fits[index]=prior;
const [oldIndex,newIndex,root]=shoreTree.root; assert.deepEqual(fits[newIndex],root);assert.equal(root[0],shoreTree.id); fits.splice(newIndex,1);fits.splice(oldIndex,0,root);
const roots=[...dormGinkgos.roots,...courtyardConifers.roots,...xiaoyunTree.roots,...shoreWillows.roots].sort((a,b)=>a[0]-b[0]); const owners=new Set(roots.map(([,prior])=>prior[0])); const current=fits.filter(row=>owners.has(row[0]));
const fitted=roots.filter(r=>r[2]).sort((a,b)=>a[3]-b[3]); assert.deepEqual(current,fitted.map(r=>r[2])); for(const [,,record,index] of fitted)assert.deepEqual(fits[index],record); fits=fits.filter(row=>!owners.has(row[0]));
for(const [index,prior] of roots)fits.splice(index,0,prior); fits=gardenGrade().historicalRoots(fits); if(hasDining){ assert.deepEqual(fits.filter(fit=>fit[0]===dining.id),[dining.fit]); fits=fits.filter(fit=>fit[0]!==dining.id);}
if(graded)fits=previousRoadRoots(fits); const updates=new Map(teaching.roots.map(r=>[r.id,r])); const previous=[]; for(const fit of fits){ const update=updates.get(fit[0]); if(!update){previous.push(fit);continue;}
assert.deepEqual(fit,update.new);updates.delete(fit[0]); if(update.old)previous.push(update.old);}
assert.equal(updates.size,0); return previous;}
function historicalWalls(walls,manifest){ if(hasStreetTrees(manifest)){ const added=walls.flatMap((r,i)=>streetTreeIds.has(r.owner)?[[i,r.owner,hash(r)]]:[]); assert.deepEqual(added,streetTrees.walls);
walls=walls.filter(r=>!streetTreeIds.has(r.owner));}
if(hasLangrunTrees(manifest)){ const added=walls.flatMap((w,i)=>langrunIds.has(w.owner)?[[i,w.owner,hash(w),w.mesh.indexCount]]:[]);
assert.deepEqual(added.map(([i,id])=>[i,id]),langrunBank.walls.map(([i,id])=>[i,id])); assert.ok(added.every(([,,,ic])=>ic>=3));
const expectedWallHashes=graded?['e029170e0e0aff690c8fc4a2ebb7eb9bfdedcd6bee3036cdb7713e0e325cc1f7','94f7d70762c3062d8b9a7a2025d4b20bad519108514974e705c10cee4f976ace','a77a7f64656a24e81df83ed181e6652e66492c59aa6e108ba4c52a5b4a9d595d']:langrunBank.walls.map(w=>w[2]);
assert.deepEqual(added.map(([,,h])=>h),expectedWallHashes); walls=walls.filter(w=>!langrunIds.has(w.owner));}
if(hasYingjiePlaza(manifest)){ const trunk=walls.filter(r=>r.owner===yingjieId); assert.deepEqual(trunk.map(hash),['6ba413ee7133e0f5211941393669bcb01c575459e520d1ec2f7a380e436d4856']); walls=walls.filter(r=>r.owner!==yingjieId);}
const courtDoors=[117,296,308,312,397]; const doorRegions=walls.filter(w=>courtDoors.includes(w.owner)); if(doorRegions.length){ assert.deepEqual(doorRegions.map(w=>w.owner),courtDoors); walls=walls.filter(w=>!courtDoors.includes(w.owner));
}
assert.deepEqual(walls.filter(w=>isScienceLawn(w.owner)).map(w=>w.owner).sort(),scienceLawnIds.slice().sort()); walls=walls.filter(w=>!isScienceLawn(w.owner)); const entryOwners=new Set([115,184,876]);
const laterEntries=walls.filter(w=>entryOwners.has(w.owner)); if(laterEntries.length){ assert.deepEqual(laterEntries.map(w=>w.owner),[115,184,876]); walls=walls.filter(w=>!entryOwners.has(w.owner));}
const entrances=new Set([138,182,200,224,389]); const inserted=walls.filter(w=>entrances.has(w.owner)); if(inserted.length){ assert.deepEqual(inserted.map(w=>w.owner),[200,389,138,182,224]); walls=walls.filter(w=>!entrances.has(w.owner));}
const posts=walls.flatMap((w,i)=>w.owner===0?[[i,hash(w)]]:[]); assert.deepEqual(posts,shoreTree.posts); const postIndices=new Set(shoreTree.posts.map(([i])=>i)); walls=walls.filter((_,i)=>!postIndices.has(i));
const shoreIds=new Set(shoreWillows.walls.map(([,id])=>id)); const fitted=walls.flatMap((w,i)=>shoreIds.has(w.owner)?[[i,w.owner,hash(w)]]:[]); assert.deepEqual(fitted,shoreWillows.walls); walls=walls.filter(w=>!shoreIds.has(w.owner));
const {tree:[,id],wall}=xiaoyunTree; assert.deepEqual(walls.filter(w=>w.owner===id).map(hash),[wall]); walls=walls.filter(w=>w.owner!==id); const targets=new Set(Object.keys(teaching.walls).map(Number));
const officeTargets=new Map(officeTrees.map(tree=>[tree.id,tree.wall])); const previous=walls.filter(wall=>{ if(officeTargets.has(wall.owner)){ assert.equal(hash(wall),officeTargets.get(wall.owner)); officeTargets.delete(wall.owner);
return false;}
if(!Object.hasOwn(teaching.walls,wall.owner))return true; assert.ok(targets.delete(wall.owner));assert.equal(hash(wall),teaching.walls[wall.owner]); return false;}); assert.equal(officeTargets.size,0);assert.equal(targets.size,0);
return previous;}
const originals=read(path.join(scene,'manifest.json')).campus.trees; const layout=weixiu=>ctx.YY.CanopySurvey.layout({heights:[],crowns:[],weixiu},originals,()=>0);
let _clearedIds; function polishClearedIds(){ if(!_clearedIds){ const pCtx=H.createContext(); H.loadScripts(pCtx,['m2c1-runtime-polish']);
_clearedIds=new Set([...pCtx.YY.LibraryPolish.clearedTreeIds,...pCtx.YY.NewSunPolish.clearedTreeIds]); assert.equal(_clearedIds.size,20); } return _clearedIds; }
test('six registered Weixiu crown groups retain their evidence, unknown species and independent IDs',()=>{ const registered=survey.trees.slice(0,6);
assert.equal(hash(registered),'aae5f80fb7ecfd985227ac13fefc6251d1ae8a2c507c38b4cbcdecf212ac6af8'); const result=layout({...survey,trees:registered}),groups=result.trees.filter(tree=>tree.zone==='weixiu-observed');
assert.equal(groups.length,6); for(const row of registered){ const group=groups.find(tree=>tree.observationKey===row.observationKey); assert.ok(group);assert.equal(group.id,row.id);assert.equal(group.species,null);
assert.equal(group.height,row.height);assert.equal(group.rootUncertaintyM,row.rootUncertainty); assert.ok(group.crownRadius*2>=row.range[0]&&group.crownRadius*2<=row.range[1]); assert.ok(group.rootEvidence.includes('canopy2019'));
assert.ok(group.rootEvidence.filter(k=>k.startsWith('sat')&&survey.sources[k]?.date).length>=2);}
const first=survey.trees[0]; assert.throws(()=>layout({...survey,trees:[first,first]}),/identifier/); assert.throws(()=>layout({...survey,trees:[{...first,evidence:['missing']}]}),/evidence/);});
test('every fitted crown has a native lower-wood obstacle and terrain root contact after the relief bake', {skip:!fs.existsSync(path.join(scene,'relief-walkways.json'))},()=>{ const manifest=read(path.join(scene,'relief-effective.json'));
const rawRegions=read(path.join(scene,'relief-walkways.json')).obstacles.regions,rawRoots=read(path.join(scene,'relief-tree-roots.json')).roots,clearedIds=polishClearedIds();
const langrunReliefHashes=['e029170e0e0aff690c8fc4a2ebb7eb9bfdedcd6bee3036cdb7713e0e325cc1f7','94f7d70762c3062d8b9a7a2025d4b20bad519108514974e705c10cee4f976ace','a77a7f64656a24e81df83ed181e6652e66492c59aa6e108ba4c52a5b4a9d595d'];
for(const [rawIdx,id,wallHash] of [[79,800589,langrunReliefHashes[0]],[90,800486,langrunReliefHashes[1]],[96,800556,langrunReliefHashes[2]]]){
const reg=rawRegions[rawIdx]; assert.equal(reg?.owner,id); assert.equal(hash(reg),wallHash); assert.ok(reg.mesh.indexCount>=3); }
const walls=historicalWalls(rawRegions,manifest); assert.ok(manifest.campus.trees.every(t=>!clearedIds.has(t.id))); assert.ok(rawRegions.every(r=>!clearedIds.has(r.owner))); assert.ok(rawRoots.every(r=>!clearedIds.has(r[0])));
assert.equal(hash(manifest.campus.trees),'1c567ae47c2d70115d6570ae2df4884466b2234549b3a2c425c9284ba5b95cd2');
assert.equal(hash(rawRoots),'e290eeb5131083e5ad785799e69aeac46e2f9d1d8ca73f490bad467ac0b90d9a');
assert.equal(hash(rawRegions),'62e5c5c9bc3d93aa19efe3dcdc8178fcd8c160be7c961cc200a34d052bdfebb2');
for(const row of survey.trees){ assert.ok(manifest.campus.trees.some(tree=>tree.id===row.id&&tree.observationKey===row.observationKey));
const owned=walls.filter(region=>region.owner===row.id); assert.equal(owned.length,1); assert.ok(owned[0].mesh.indexCount>=3);
const fitted=rawRoots.some(fit=>fit[0]===row.id); assert.equal(fitted,row.id!==870684); }});
test('four source-located bank groups follow the 1,441 registered trees in their original order',()=>{ const campus=read(path.join(root,'data/campus-canopy.json'));
const plan=ctx.YY.CanopySurvey.layout({...campus,weixiu:survey},originals,()=>0); const previous=historicalTrees(plan.trees,'canopy'); const registered=previous.slice(0,1441);
assert.equal(hash(registered),'8a97af5d18bbc6b496d652ba35b3c2667e26bdcedc1ab5817f2ea9a4183080ca'); const added=Array.from(previous.slice(registered.length,1445)); const expected=[
[870671,-591,-164,17,13.868], [870672,-573,-168,16,13.359], [870673,-588,-300.5,13,10.867], [870675,-514,-175,15,12.518],]; assert.equal(added.length,expected.length); for(const [i,[id,x,z,height,diameter]] of expected.entries()){
const tree=added[i],row=survey.trees[i+6],site=row.siteObservation; assert.equal(tree.id,id);assert.equal(row.id,id);assert.deepEqual([...tree.point],[x,z]);
assert.equal(tree.height,height);assert.ok(Math.abs(tree.crownRadius*2-diameter)<.00051); assert.equal(tree.rootUncertaintyM,4);assert.equal(tree.species,null);
assert.equal(tree.zoneLabel,'蔚秀园'+site.name);assert.equal(tree.basis,site.interpretation+site.rootBasis); assert.equal(site.tile.zoom,19);assert.equal(site.heightSourceDate,'2019-10-01');
assert.equal(site.positionLonLat.length,2);assert.ok(site.interpretation); const [lon,lat]=site.positionLonLat,worldPixels=256*2**site.tile.zoom; const u=Math.round((lon+180)/360*worldPixels);
const v=Math.round((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*worldPixels); assert.deepEqual([site.tile.column,site.tile.row,...site.tile.pixel],[Math.floor(u/256),Math.floor(v/256),u%256,v%256]);
assert.deepEqual(Object.keys(site.imageAbsoluteAccuracyM).sort(),row.evidence.filter(k=>k.startsWith('sat')).sort());}
assert.equal(new Set(survey.trees.slice(6,10).map(row=>row.template)).size,4); assert.ok(!plan.trees.some(tree=>tree.id===870674));});
test('seven mature-stand shapes preserve ten existing evidence records and use the same two verified stand boundaries',()=>{ const additions=survey.trees.slice(10);
assert.equal(hash(survey.trees.slice(0,10)),'cd0fa1f73271ff6b92381085d7b28e3e84165b7aceaee61a3f8728f50f04a64a'); assert.deepEqual(additions.map(row=>row.id),[870681,870682,870683,870684,870685,870686,870687]);
assert.deepEqual(additions.map(row=>row.height),[13,16,15,14,15,16,10]); assert.deepEqual(additions.map(row=>row.siteObservation.name),['岛内亭院东侧林分',...Array(6).fill('西南外岸林分')]); const groups=layout(survey).trees.slice(-7);
for(const [i,row] of additions.entries()){ assert.equal(groups[i].species,null);assert.equal(groups[i].rootUncertaintyM,5); assert.equal(groups[i].id,row.id);assert.ok(row.evidence.includes('sat20230914'));
assert.ok(row.siteObservation.rootBasis);assert.deepEqual([...groups[i].point],row.point);}}); function assertNaturalRootContact(manifest,wood,instance,bytes,plantedSurface){ function mesh(bucket){
const m=manifest.meshes[bucket.mesh],v=bytes(m.buffer),idx=m.indices&&bytes(m.indices); const vertex=i=>idx?(m.indexType==='uint16'?idx.readUInt16LE(2*i):idx.readUInt32LE(4*i)):i; return {m,v,vertex};}
const pos=(v,i,row)=>[0,1,2].map(axis=>row[12+axis]+[0,1,2].reduce((s,k)=>s+v.readFloatLE(4*(8*i+k))*row[4*k+axis],0)); const row=b=>Array.from({length:28},(_,k)=>b.readFloatLE(4*k));
const w=mesh(wood),tree=row(instance),probes=[],seen=new Set(); const shifts=tree.slice(24,28); if(shifts[3]>4095)shifts[3]=(Math.round(shifts[3])%8192-4096)*.001; shifts.push(tree[19]+(tree[19]<-96?128:64));
if(!plantedSurface){assert.equal(tree[21],870684);assert.deepEqual(shifts,[0,0,0,0,0]);}
for(let i=0;i<w.m.vertexCount;i++){ const j=w.vertex(i);if(seen.has(j))continue;seen.add(j); const tag=w.v.readFloatLE(4*(8*j+6)),tip=w.v.readFloatLE(4*(8*j+7)); if(tag>.5&&tag<16&&tip>1.5){
const sector=Math.round(tag)-1,p=pos(w.v,j,tree);p[1]+=shifts[sector]; probes.push({sector,p,floor:-Infinity});}}
const surfaces=[].concat(plantedSurface||['lawn-850-water866-cut','lawn-858-water866-cut','weixiu-west-ground-plate']); for(const key of surfaces){ const b=manifest.buckets.find(v=>v.key===key),ground=mesh(b),data=bytes(b.data);
for(let n=0;n<b.count;n++){ const transform=row(data.subarray(112*n)); for(let i=0;i<ground.m.vertexCount;i+=3){ const [a,c,d]=[0,1,2].map(k=>pos(ground.v,ground.vertex(i+k),transform));
const ux=c[0]-a[0],uz=c[2]-a[2],vx=d[0]-a[0],vz=d[2]-a[2],det=ux*vz-uz*vx; if(Math.abs(det)<1e-8)continue; for(const pt of probes){ const x=pt.p[0]-a[0],z=pt.p[2]-a[2],u=(x*vz-z*vx)/det,v=(z*ux-x*uz)/det;
if(u>=0&&v>=0&&u+v<=1)pt.floor=Math.max(pt.floor,a[1]+u*(c[1]-a[1])+v*(d[1]-a[1]));}}}}
assert.ok(probes.length>=15&&probes.every(q=>Number.isFinite(q.floor))); for(let k=0;k<5;k++){ const gap=Math.min(...probes.filter(q=>q.sector===k).map(q=>q.p[1]-q.floor));
assert.ok(gap>=-.034&&gap<=.018,'terminal sector '+k+' has unsupported clearance '+gap);}}
function verifyOfficeRows(manifest,bytes,stage){ const sha=()=>crypto.createHash('sha256'),other=sha(),fitted=sha(),counts=[[],[]]; const keys=['cyl8_1','cyl10_0.45','conifer42-needles-805420','conifer42-needles-805421'];
if(stage==='relief'&&manifest.buckets.some(b=>b.key==='science-court-15-lower-decks')){ const deck=manifest.buckets.find(b=>b.key==='alumnibridge1131-deck');
const fittedArches=deck&&manifest.meshes[deck.mesh].hash==='be72787840faac01257e1ee8618695b3e6b0ebd0f1899d9dbf49ddb26bf15031'; const scienceFacade=manifest.buckets.some(b=>b.key==='science2-east-elevation-base');
const yingjie=hasYingjiePlaza(manifest),outsideScience=sha(),outsideYingjie=sha(); const expected=[
yingjie?'bb23bca4b01c15df980c2e6714e06d2cabedee494df489b4737883cdb6c5ce38':scienceFacade?'16464d0b13bd52b67a7f03716475dea9a2a938de32e66705ae31bcfc1850e94b':fittedArches?'f1dd2a0bc163d48c783fb598a85823ab0ced7612d62f3911d571fe6bdadee004':'2d814f0398e949954c75e0970dbf5f1f50804b9e673ee2709d02e3fed81e04e9',
'b969736ab3e35572cc72a2e6cc397c4943fbe11cabe4a37946af881d7f6be344', 'a32145c175d4aaabd8cc93b35905dc1d82fbf269e1294463d984a6375301d996', '2fd75d68499ad46d80bd02469d583877e7a22d2f83b485d6604b1bad7c12d25a'];
const roofs=new Set([25,26,133]),unrelated=sha(); for(const [k,key] of keys.entries()){ const bucket=manifest.buckets.find(b=>b.key===key),data=bytes(bucket.data),spatial=bytes(bucket.spatial),stream=sha();
assert.equal(data.length,112*bucket.count);assert.equal(spatial.length,20*bucket.count); for(let i=0;i<bucket.count;i++){ const row=data.subarray(i*112,(i+1)*112),sphere=spatial.subarray(i*20,(i+1)*20); stream.update(row).update(sphere);
if(yingjie&&key==='cyl8_1'){ if(row.readFloatLE(84)===184)continue; outsideYingjie.update(row).update(sphere);}
if(key==='cyl8_1'&&row.readFloatLE(84)!==26)outsideScience.update(row).update(sphere); if(key!=='cyl8_1'||roofs.has(row.readFloatLE(84)))continue; if(fittedArches&&row.readFloatLE(84)===1131&&Math.abs(row.readFloatLE(92)-.54)<.001){
const matrix=Buffer.from(row),bounds=Buffer.from(sphere); matrix.writeFloatLE(0,52);bounds.writeFloatLE(0,4); unrelated.update(matrix).update(bounds);}else unrelated.update(row).update(sphere);}
assert.equal(stream.digest('hex'),expected[k],key);}
if(yingjie)assert.equal(outsideYingjie.digest('hex'),'84caa4cf77891de46d5c099666c5f55119fb10f6f62438ab3a604b297288cb38');
if(scienceFacade)assert.equal(outsideScience.digest('hex'),yingjie?'529ab8af1abc0fc068e1e3389c5b0bc9910ab11880459127a3ca2774e726aec1':'0a3113f487bf98f142d25c18ea962759ccf6cc1468e8195b017b97a3067c08ff');
assert.equal(unrelated.digest('hex'),yingjie?'4d39ece83e6bf11854928a3b2e535a6f9d06c63b2f615172e6e72246c3539fff':fittedArches?'7f24fbd2f78c674c07753b769bff5a92f73ba6b104be8ac1e9c334b12b6a0a5d':'71210bd46ab7d10cd446417fe79432a082c82428ca623ecd35aff81016cc1656');
return;}
for(const [k,key] of keys.entries()){ const bucket=manifest.buckets.find(b=>b.key===key),data=bytes(bucket.data),spatial=bytes(bucket.spatial); for(const rowCounts of counts)rowCounts[k]=0;
const moved=stage==='relief'&&key==='cyl8_1'&&manifest.buckets.some(b=>b.key==='gate766-shelter-frame'); const archive=frontage.oldGateCylinders; const oldRows=moved?zlib.gunzipSync(Buffer.from(archive.rows,'base64')):null;
if(moved)assert.equal(oldRows.length,archive.count*132); const signs=new Map(); if(stage==='relief'&&key==='cyl8_1'&&manifest.buckets.some(b=>b.key==='one-gym-177-motto-pigment'))
signs.set(3473,{owner:177,current:'887a9ad837b879bce6aa4de19ff14f938f81e4e98129f0492522baafbc63d2ae',
original:'bZ9+PAAAAADlX3m7AAAAAAAAAAC4HmlBAAAAAAAAAADlX3k7AAAAAG2ffjwAAAAAI+rmQrgexT8ELZDDAACAP9HQUD/NzEw/ubg4PwAAgD8AAOhBAAAxQwAAAAAAAAAAAAAAAAAAAAAAAIA/AACAPyPq5kIzMw1BBC2Qw8XCB0FvEgM9'});
if(stage==='relief'&&key==='cyl8_1'&&manifest.buckets.some(b=>b.key==='mei1122-weathered-inscription'))
signs.set(5665,{owner:1118,current:'d1c085223bedb80c32f47f4374f1fa8ddded41bd58f32c361b8edf15032a389b',
original:'exzFOtoOQ7wAAAAAAAAAADMzcz+PwvU9AAAAAAAAAAAAAAAAAAAAAKabRDwAAAAAnXzuw/YovD+0ecvDAACAP5STEz+enR0/hoUFPwAAgD8AACBBAMCLRAAAAAAAAAAAAAAAAAAAAAAAAIA/AACAP9A/7sMK18M/tHnLw1lN1z+mm8Q8'});
for(let i=0,j=0;j<bucket.count+(moved?archive.count:0);j++){ if(moved&&j>=archive.first&&j<archive.first+archive.count){ const row=oldRows.subarray((j-archive.first)*132,(j+1-archive.first)*132);
assert.equal(row.readFloatLE(84),766);other.update(key+'#'+j+':').update(row);continue;}
let row=data.subarray(i*112,(i+1)*112),sphere=spatial.subarray(i*20,(i+1)*20); const owner=row.readFloatLE(84); if(stage==='relief'&&key==='cyl8_1'&&i===5431){ row=Buffer.from(row);sphere=Buffer.from(sphere);
satelliteGrade().historicalPadRow(key,i,1113,4.87,row,sphere);}
const sign=signs.get(i); if(sign){ assert.equal(owner,sign.owner); assert.equal(sha().update(row).update(sphere).digest('hex'),sign.current); other.update(key+'#'+j+':').update(Buffer.from(sign.original,'base64'));i++;continue;}
const target=officeTrees.findIndex(tree=>owner===tree.id); if(target>=0)counts[target][k]++; (target>=0?fitted:other).update(key+'#'+j+':').update(row).update(sphere);i++;}}
assert.deepEqual(counts,[[54,1,1,0],[54,1,0,1]]); assert.equal(other.digest('hex'),stage==='canopy'?'b374fd247cc82c5772908c042489b3ceb9c9d38a3908870b484b7a6fe4754f8e':'94a24bd1297188f1d8e1258814f33a39967225601fbecf329f2768974b1192e2');
assert.equal(fitted.digest('hex'),stage==='canopy'?'cd5009abcd3b1f33f80c1d27a3ce5226de0e9b32d3a03a78f19baac9bce21fb5':'d62c0f5fc9bce2f5805016785fce7fb1785aaa63fb0db1dadf8245847874eec4');}
test('the Xiaoyun west fork clears the fitted trunk on both path edges', {skip:!fs.existsSync(path.join(scene,'relief-walkways.json'))},()=>{ const context=H.createContext();H.loadScripts(context,['m2c1-runtime-core']);
const terrain=context.YY.CampusTerrain,packet=read(path.join(scene,'relief-walkways.json')); const {tree:[i,id,,before]}=xiaoyunTree; const tree=read(path.join(scene,'relief-effective.json')).campus.trees[i];
const regions=packet.obstacles.regions.filter(w=>w.owner===id); assert.equal(tree.id,id);assert.equal(tree.height,13);assert.equal(tree.trunkRadius,.351); assert.equal(regions.length,1);assert.equal(regions[0].mesh.indexCount,474);
terrain.configure(roadTin);terrain.registerDecks({obstacles:{version:2,regions}}); const body=(x,z)=>{const y=terrain.height(x,z);return terrain.wallHits(x,z,y+.23,y+1.68,.22);};
assert.ok(terrain.fittedPathTrunks.has(id));assert.ok(body(tree.point[0]+.3,tree.point[1])); assert.ok(!body(...before.point)); const a=[-227.05,-91.99],b=[-212.15,-83.52],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
for(let j=0;j<=86;j++)for(const side of [-1,-.75,-.5,0,.5,.75,1]){ assert.ok(!body(a[0]+dx*j/86-dz*side/len,a[1]+dz*j/86+dx*side/len));}});
test('Beigong tree owners have native trunk walls at their fitted roots and the former sites are walkable', {skip:!fs.existsSync(path.join(scene,'relief-walkways.json'))},()=>{
const env=H.createContext({performance});H.loadScripts(env,['data','math','geometry','models','footprints','m2c1-bake-core','architecture-v30','landscape-v42','m2c1-runtime-core','walk-network']);H.loadAppSlice(env);
const Y=env.YY,T=Y.CampusTerrain,packet=read(path.join(scene,'relief-walkways.json')); T.configure(roadTin); const hit=([x,z])=>{const y=T.height(x,z);return T.wallHits(x+.1,z,y+.23,y+1.68,.22);}; for(const {id,point,old} of officeTrees){
const regions=packet.obstacles.regions.filter(r=>r.owner===id); assert.equal(regions.length,1);assert.equal(regions[0].mesh.indexCount,120); T.registerDecks({obstacles:{version:2,regions}});
assert.ok(hit(point));assert.ok(!hit(old));assert.ok(!hit([point[0]+1,point[1]]));}
T.registerDecks(packet); const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,read(path.join(scene,'relief-effective.json')).campus); for(const {point,old} of officeTrees){ assert.ok(hit(point));assert.ok(!walker.allowed(point));
assert.ok(!hit(old));assert.ok(walker.allowed(old));assert.ok(walker.enterNearby(old)); assert.deepEqual([...walker.position],old);}}); for(const [stage,previousHash] of [
['canopy','99ca5d4d02e6f7e431a50a63bfda6039158e070874d841d954b6eb484218cc61'], ['relief','9c0caf3e8582ed8a4269b3264ffec3c6de00d184bbd83bde8935d73e48080811'],]){ const file=path.join(scene,stage+'-effective.json');
test(stage+' retains the original instance and visibility bytes in all 78 tree buckets', {skip:!fs.existsSync(file)},()=>{ const manifest=read(file),chunks=new Map();
const newer=hasNortheastTrees(manifest),southern=hasFrontageTrees(manifest),yingjie=hasYingjiePlaza(manifest),cleared=stage==='relief'?polishClearedIds():new Set();
assert.equal(manifest.campus.trees.length,(hasDining?1455:1454)+(southern?2:0)+(newer?9:0)+(stage==='relief'?scienceLawnIds.length:0)+(yingjie?1:0)+(hasStreetTrees(manifest)?streetTrees.trees.length:0)-cleared.size);
const street=hasStreetTrees(manifest),bank=hasLangrunTrees(manifest);
if(stage==='canopy'){ const priorTrees=historicalTrees(manifest.campus.trees,stage,manifest);
assert.equal(hash(priorTrees.slice(0,1445)),'1654cfa2a1143d0039daa870296d695a4eb31432a3caed8169be2fa22db359b9'); }
else{ assert.equal(hash(manifest.campus.trees),'1c567ae47c2d70115d6570ae2df4884466b2234549b3a2c425c9284ba5b95cd2'); }
const digest=bytes=>crypto.createHash('sha256').update(bytes).digest('hex'); function bytes(ref){ const meta=manifest.chunks[ref.chunk]; if(!chunks.has(ref.chunk)){ const input=zlib.gunzipSync(fs.readFileSync(path.join(scene,meta.file)));
let raw=input; if(meta.shuffle){ raw=Buffer.alloc(input.length);let cursor=0; for(let lane=0;lane<meta.shuffle;lane++){ for(let i=lane;i<raw.length;i+=meta.shuffle)raw[i]=input[cursor++];}}
assert.equal(raw.length,meta.rawBytes);assert.equal(digest(raw),meta.sha256); chunks.set(ref.chunk,raw);}
return chunks.get(ref.chunk).subarray(ref.offset,ref.offset+4*ref.length);}
verifyOfficeRows(manifest,bytes,stage); if(stage==='relief'){ const willows=manifest.buckets.filter(b=>b.key.startsWith('site-willow-')).map(b=>{ const rows=Buffer.from(bytes(b.data)),bounds=Buffer.from(bytes(b.spatial));
previousFittedRows(b.key,rows,bounds,cijiBank.rows[b.key]||[]); if(b.key.endsWith('-wood'))for(let i=0;i<b.count;i++){ const start=i*112,tips=willowTipFits.get(rows.readFloatLE(start+84)); for(const [sector,mm] of tips||[]){
const offset=start+4*(sector===5?19:23+sector),tag=sector===5?-128:0; assert.equal(rows.readFloatLE(offset),Math.fround(tag+mm/1000)); rows.writeFloatLE(tag,offset);}}
const [data,spatial]=previousTreeParts(shoreWillows,b.key,rows,bounds); assert.equal(data.length/112,spatial.length/20); return [b.key,data.length/112,digest(data),digest(spatial)];});
assert.equal(willows.length,18);assert.equal(hash(willows),shoreWillows.retained);}
const transfers=new Map(),newParts=new Set(); if(stage==='relief')for(const [prior,key,index,signature,sphere,levels] of shoreTree.parts){ const b=manifest.buckets.find(item=>item.key===key);assert.equal(b.count,1);
const row=bytes(b.data),bounds=bytes(b.spatial);assert.equal(row.length,112);assert.equal(bounds.length,20); assert.equal(row.readFloatLE(84),shoreTree.id);assert.equal(digest(Buffer.concat([row,bounds])),signature);
const geometries=[b.mesh,...b.lods].map(i=>{const g=manifest.meshes[i]; return digest(g.indices?Buffer.concat([bytes(g.buffer),bytes(g.indices)]):bytes(g.buffer));}); assert.deepEqual(geometries,levels);
transfers.set(prior,{index,row,sphere:Buffer.from(sphere,'base64')});newParts.add(key);}
let rootContactCalls=0;
if(stage==='relief'){
if(yingjie)for(const [k,sig] of Object.entries(yingjieNativeRows)){const b=manifest.buckets.find(x=>x.key===k);const d=bytes(b.data),sp=bytes(b.spatial);assert.equal(d.subarray(-112).readFloatLE(84),yingjieId);assert.equal(digest(Buffer.concat([d.subarray(-112),sp.subarray(-20)])),sig);}
const findRowById=(d,cnt,id)=>{for(let i=0;i<cnt;i++)if(d.readFloatLE(i*112+84)===id)return i;return -1;};
const tree46=[],mature={1:[870681],2:[870683,870684,870686,870687],4:[870685],5:[870682]},standParts=[],bankCounts=new Map();
for(const bucket of manifest.buckets){if(!bucket.key.startsWith('tree46-'))continue;const d=bytes(bucket.data),sp=bytes(bucket.spatial);assert.equal(d.length,bucket.count*112);assert.equal(sp.length,bucket.count*20);
assert.equal(digest(d),bucket.dataHash);assert.equal(digest(sp),bucket.spatialHash);tree46.push([bucket.key,bucket.count,bucket.dataHash,bucket.spatialHash]);
for(let i=0;i<bucket.count;i++){const id=d.readFloatLE(i*112+84);assert.ok(!cleared.has(id),'cleared tree '+id+' in '+bucket.key);if(bucket.key==='tree46-broad-2-wood'&&id===870684){assertNaturalRootContact(manifest,bucket,d.subarray(i*112,(i+1)*112),bytes);rootContactCalls++;}
if([870671,870672,870673,870675].includes(id))bankCounts.set(id,(bankCounts.get(id)||0)+1);if(Object.values(mature).some(ids=>ids.includes(id)))standParts.push(id);}
if(bucket.key.endsWith('-wood')){
if(street&&streetTrees.rows[bucket.key])for(const [,id] of streetTrees.rows[bucket.key]){const idx=findRowById(d,bucket.count,id);assert.ok(idx>=0,'street tree '+id);const surface=id===839283?'campus-land-pond-ground-cut-2':['site-walk-jiayuan-tree-grates','site-walk-jiayuan-tree-soil'];assertNaturalRootContact(manifest,bucket,d.subarray(idx*112),bytes,surface);rootContactCalls++;}
if(bank&&langrunBank.rows[bucket.key])for(const [,id] of langrunBank.rows[bucket.key]){const idx=findRowById(d,bucket.count,id);assert.ok(idx>=0,'langrun tree '+id);assertNaturalRootContact(manifest,bucket,d.subarray(idx*112),bytes,'mapped-green-pond-ground-cut-4');rootContactCalls++;}
if(newer)for(const [src,surf] of [[northeast.relief.rows,'site-walk-east-verge-soil'],[northeast.station.rows,'site-walk-south-frontage-bed']])for(const [,id] of src[bucket.key]||[]){const idx=findRowById(d,bucket.count,id);assert.ok(idx>=0,'northeast tree '+id);assertNaturalRootContact(manifest,bucket,d.subarray(idx*112),bytes,surf);rootContactCalls++;}}}
assert.equal(rootContactCalls,18,'all 18 relief natural root contact probes must execute');
assert.equal(tree46.length,81);assert.equal(hash(tree46),'e7834e5392b6256a72eb7695ca2fcfae633cb4677fbb41334e4fbcb9eeda745c');
assert.deepEqual([...bankCounts.values()],[3,3,3,3]);assert.deepEqual(standParts.sort(),survey.trees.slice(10).flatMap(row=>[row.id,row.id,row.id]).sort());}
else{
const previous=[],priorTen=[],full=[],addedParts=new Map(),standParts=[]; const mature={1:[870681],2:[870683,870684,870686,870687],4:[870685],5:[870682]}; for(const bucket of manifest.buckets){
if(!bucket.key.startsWith('tree46-')||newParts.has(bucket.key))continue; const type=/^tree46-broad-(\d+)-(wood|light|shade)$/.exec(bucket.key); const standIds=(type&&mature[type[1]])||[];
const bankIds=type?.[1]==='0'?[870672,870675]:type?.[1]==='5'?[870671,870673]:[]; let data=Buffer.from(bytes(bucket.data)),spatial=Buffer.from(bytes(bucket.spatial)),count=bucket.count;
assert.equal(data.length,count*112);assert.equal(spatial.length,count*20); assert.equal(digest(data),bucket.dataHash);assert.equal(digest(spatial),bucket.spatialHash);
if(stage==='relief')previousFittedRows(bucket.key,data,spatial,cijiBank.rows[bucket.key]||[]); if(street&&streetTrees.rows[bucket.key]){ for(const [i,id,signature] of streetTrees.rows[bucket.key].slice().reverse()){ assert.equal(i,count-1);
const row=data.subarray(i*112),sphere=spatial.subarray(i*20); assert.equal(row.readFloatLE(84),id); assert.equal(digest(Buffer.concat([row,sphere])),signature); if(bucket.key.endsWith('-wood')){
const surface=id===839283?'campus-land-pond-ground-cut-2':['site-walk-jiayuan-tree-grates','site-walk-jiayuan-tree-soil']; assertNaturalRootContact(manifest,bucket,row,bytes,surface);}
count--;data=data.subarray(0,count*112);spatial=spatial.subarray(0,count*20);}}
if(bank&&langrunBank.rows[bucket.key]){ const changes=langrunBank.rows[bucket.key]; if(bucket.key.endsWith('-wood')){ const [index]=changes[0];
assertNaturalRootContact(manifest,bucket,data.subarray(index*112),bytes,'mapped-green-pond-ground-cut-4');}
previousFittedRows(bucket.key,data,spatial,changes);}
if(bucket.key==='tree46-spreading-5-wood'&&hasScienceApronCut(manifest)){ previousFittedRows(bucket.key,data,spatial,[[33,800771,'f0b36929337e58fab4bb5a4fceb101e5997910247210c346572c3ad48c1c221c',[[25,0]]]]);}
if(yingjie&&yingjieNativeRows[bucket.key]){ const tail=data.subarray(-112),sphere=spatial.subarray(-20); assert.equal(tail.readFloatLE(84),yingjieId); assert.equal(digest(Buffer.concat([tail,sphere])),yingjieNativeRows[bucket.key]);
count--;data=data.subarray(0,count*112);spatial=spatial.subarray(0,count*20);}
if(stage==='relief'&&bucket.key==='tree46-upright-0-wood'&&manifest.buckets.some(b=>b.key==='yannan53-shrub-stems')){ for(const [row,id] of [[42,800706],[65,850426]]){ assert.equal(data.readFloatLE(row*112+84),id);
assert.equal(data.readFloatLE(row*112+88),6); data.writeFloatLE(0,row*112+88);}}
if(stage==='relief'){ const id=scienceLawnIds.find(id=>bucket.key.startsWith('tree46-'+(id===839262?'pine':'cypress')+'-'+id%6+'-')); if(id!==undefined&&(id===839262||bucket.key.endsWith('-wood'))){
assert.equal(data.readFloatLE((count-1)*112+84),id); count--;data=data.subarray(0,count*112);spatial=spatial.subarray(0,count*20);}}
if(stage==='relief'&&newer&&bucket.key.endsWith('-wood')){ for(const [index] of northeast[stage].rows[bucket.key]||[])
assertNaturalRootContact(manifest,bucket,data.subarray(index*112),bytes,'site-walk-east-verge-soil'); for(const [index] of northeast.station.rows[bucket.key]||[])
assertNaturalRootContact(manifest,bucket,data.subarray(index*112),bytes,'site-walk-south-frontage-bed');}
if(stage==='relief')satelliteGrade().historicalRows(bucket.key,data,spatial); for(const [active,record] of [[newer,northeast[stage]],[southern,frontage.stages[stage]]]){ if(!active)continue;
[data,spatial]=previousTreeParts({remove:record.rows,insert:{}},bucket.key,data,spatial); count=data.length/112;}
if(stage==='relief'&&newer)previousFittedRows(bucket.key,data,spatial,northeast.station.rows[bucket.key]||[]);
if(stage==='relief'&&bucket.key===eastWalkRoot.bucket&&hasEastWalk(manifest))previousFittedRows(bucket.key,data,spatial,[eastWalkRoot.row]); if(stage==='relief')previousFittedRows(bucket.key,data,spatial,academicYard.rows[bucket.key]||[]);
const transfer=transfers.get(bucket.key); if(transfer){ const {index,row,sphere}=transfer;assert.equal(sphere.length,20);assert.ok(index<=count); data=Buffer.concat([data.subarray(0,index*112),row,data.subarray(index*112)]);
spatial=Buffer.concat([spatial.subarray(0,index*20),sphere,spatial.subarray(index*20)]); count++;transfers.delete(bucket.key);}
const yardRow=academicYard.additions[stage].rows[bucket.key]; if(yardRow){ const [index,sha]=yardRow;assert.equal(index,count-1); assert.equal(data.readFloatLE(112*index+84),871001);
assert.equal(digest(Buffer.concat([data.subarray(112*index),spatial.subarray(20*index)])),sha); data=data.subarray(0,112*index);spatial=spatial.subarray(0,20*index);count--;}
const addition=hasDining&&dining.stages[stage].patches[bucket.key]; if(addition){ assert.equal(addition.i,count-1); assert.equal(data.readFloatLE(addition.i*112+84),dining.id);
assert.equal(digest(data.subarray(addition.i*112)),addition.data); assert.equal(digest(spatial.subarray(addition.i*20)),addition.spatial); data=data.subarray(0,addition.i*112); spatial=spatial.subarray(0,addition.i*20); count--;}
if(stage==='relief'){ [data,spatial]=previousTreeParts(courtyardConifers,bucket.key,data,spatial); count=data.length/112; previousFittedRows(bucket.key,data,spatial,[...(dormGinkgos.rows[bucket.key]||[]),
...(xiaoyunTree.rows[bucket.key]||[]),...(boyaApronTree.rows[bucket.key]||[])]); gardenGrade().historicalRows(bucket.key,data,spatial); if(graded)verifyRoadRows(bucket.key,data,spatial);}
for(const change of teaching.stages[stage].patch[bucket.key]||[]){ const row=change.index; assert.equal(data.readFloatLE(112*row+84),change.id); if(change.id===teaching.newId){ assert.equal(row,count-1);
assert.equal(digest(data.subarray(112*row)),change.data); assert.equal(digest(spatial.subarray(20*row)),change.spatial); data=data.subarray(0,112*row);spatial=spatial.subarray(0,20*row);count--; continue;}
for(const [slot,prior,current] of change.changes){ const isSpatial=slot>=28,buf=isSpatial?spatial:data; const offset=4*(row*(isSpatial?5:28)+slot-(isSpatial?28:0));
assert.equal(buf.readFloatLE(offset),current,bucket.key+' ID '+change.id+' field '+slot); buf.writeFloatLE(prior,offset);}}
const record=n=>[bucket.key,n,digest(data.subarray(0,n*112)),digest(spatial.subarray(0,n*20))]; full.push(record(count)); if(!standIds.length&&!bankIds.length){ previous.push(full.at(-1));priorTen.push(full.at(-1));continue;}
const tenCount=count-standIds.length,olderCount=tenCount-bankIds.length; for(const [i,id] of standIds.entries()){ assert.equal(data.readFloatLE(4*((tenCount+i)*28+21)),id);
if(stage==='relief'&&id===870684&&type[2]==='wood')assertNaturalRootContact(manifest,bucket,data.subarray((tenCount+i)*112),bytes); standParts.push(id);}
for(const [i,id] of bankIds.entries()){ assert.equal(data.readFloatLE(4*((olderCount+i)*28+21)),id); addedParts.set(id,(addedParts.get(id)||0)+1);}
priorTen.push(record(tenCount));previous.push(record(olderCount));}
assert.equal(transfers.size,0); assert.equal(hash(full),teaching.stages[stage].retainedBuckets); assert.deepEqual([...addedParts.values()],[3,3,3,3]);
assert.deepEqual(standParts.sort(),survey.trees.slice(10).flatMap(row=>[row.id,row.id,row.id]).sort());
assert.equal(hash(priorTen),stage==='canopy'?'155e014a2bcd892fb149ecb11f9dc4a6fb5445cbb4688163e9b8829c6fbba88b':'60053feea1e4050598223afda850e59a7db62a28f64ae865bb04dead0474dba3');
assert.equal(previous.length,78);assert.equal(hash(previous),previousHash);} });}}
// --- west-path-broadleaf ---
{ const c = H.createContext({ YY: { Builder: function () {}, Landscape42: { elevation: () => -.21 } } }); H.loadScripts(c, ['math', 'geometry', 'footprints', 'm2c2-bake-early', 'm2c2-bake-water', 'm2c2-runtime-offline-east']);
const Y = c.YY, owner = 850242, tree = { id: owner, point: [-133, -189], height: 17, type: 'spreading' }, keys = ['wood', 'shade', 'light']; const saved = new Map();
Y.WestPathBroadleaf.emit({ add(k, g, m, col, meta) { saved.set(k, { g, m, col, meta }); } }, [tree, { id: 800434, height: 11.328853183468999 }]); const source = Y.Trees46.geometry('spreading', 4), levels = g => [g, ...g.qualityLods];
const range = (v, start, end, axis) => { let min = Infinity, max = -Infinity; for (let i = start + axis; i < end; i += 8) { min = Math.min(min, v[i]); max = Math.max(max, v[i]); } return [min, max]; };
test('only the existing western bend tree leaves its three original streams', () => { const data = new c.Float32Array(3 * 28), spatial = c.Float32Array.from({ length: 15 }, (_, i) => i + .5);
[800434, owner, 850237].forEach((id, i) => { data.fill(i + 1, i * 28, (i + 1) * 28); data[i * 28 + 21] = id; }); for (const part of keys) { const key = 'tree46-spreading-4-' + part, fit = Y.WestPathBroadleaf.fit(key, data, spatial);
assert.equal(fit.count, 2); assert.deepEqual(Array.from(fit.data), [...data.slice(0, 28), ...data.slice(56)]); assert.deepEqual(Array.from(fit.spatial), [...spatial.slice(0, 5), ...spatial.slice(10)]);
assert.equal(Y.WestPathBroadleaf.fit(key, fit.data, fit.spatial), null); }
assert.equal(Y.WestPathBroadleaf.fit('tree46-spreading-0-wood', data, spatial), null); });
test('matched old root, trunk collision footprint, material, wind and tree hierarchy survive at all three grades', () => { assert.equal(saved.size, 3);
const height = 17, yaw = Y.M.rng(Y.Trees46.seedOf(800434))() * Math.PI * 2, base = 11.328853183468999; const expected = Y.M.transform([-133, -.21, -189], [base, base, base], yaw); for (let i = 0; i < 12; i++) expected[i] *= height / base;
for (const part of keys) { const rec = saved.get('tree46-spreading-6-' + part); assert.deepEqual(Array.from(rec.m), Array.from(expected));
assert.deepEqual(Array.from(rec.meta), [part === 'wood' ? 6 : 45, owner, part === 'wood' ? 0 : 1, 0]); assert.equal(rec.g.qualityRole, 'tree'); assert.equal(levels(rec.g).length, 3); for (let l = 0; l < 3; l++) {
const old = levels(source[part])[l].v, now = levels(rec.g)[l].v; assert.equal(now.length % 24, 0); const oldRange = range(old, 0, old.length, 1), newRange = range(now, 0, now.length, 1); if (part !== 'wood') {
assert.equal(now.length, old.length); assert.equal(newRange[1], oldRange[1]); assert((oldRange[0] - newRange[0]) * height > 1.6);
const wood = levels(saved.get('tree46-spreading-6-wood').g)[l].v, extra = wood.slice(levels(source.wood)[l].v.length); let attached = 0; for (let i = 0; i < now.length; i += 48) {
const pt = [0, 1, 2].map(k => (now[i + k] + now[i + 16 + k]) * .5); if (pt[1] > .31) continue;
let d = Infinity; for (let j = 0; j < extra.length; j += 8) d = Math.min(d, Math.hypot(pt[0] - extra[j], pt[1] - extra[j + 1], pt[2] - extra[j + 2])); assert(d * height < .65); attached++; }
assert.equal(attached, (part === 'light' ? [15, 9, 6] : [9, 6, 3])[l]); } else { assert(now.length > old.length && now.length - old.length <= 165 * 24);
for (let i = 0; i < old.length; i += 8) if (old[i + 1] <= .065) for (let k = 0; k < 8; k++) assert.equal(now[i + k], old[i + k]);
const side = [8, 6, 4][l], trunk = l === 0 ? 10 : side, first = (5 * (3 * trunk - 2) * 3 + 5 * (3 * side - 2) * 3) * 8;
const mainFork = Array.from({ length: side }, (_, i) => now[first + 6 * i * 8 + 1]).reduce((a, b) => a + b, 0) / side * height; assert(mainFork > 4.8 && mainFork < 5.1);
const lowArm = range(now, old.length, now.length, 1); assert(lowArm[0] * height > 2.05 && lowArm[1] * height < 5.4); }
for (let i = 0; i < old.length; i += 8) { assert.equal(now[i + 6], old[i + 6]); assert.equal(now[i + 7], old[i + 7]); assert(Math.abs(Math.hypot(now[i + 3], now[i + 4], now[i + 5]) - 1) < .005); } } } }); }
// --- winter-foliage255 ---
{ let assertionCount = 0; const wAssert = new Proxy(rawAssert, { get: (o, k) => typeof o[k] === 'function' ? (...args) => { assertionCount++; return o[k](...args); } : o[k] });
const compiled = H.loadWinterFoliageEngine(H.APP), WF32 = compiled.Float32Array; let checks = 0; rawAssert.equal(compiled.candidate, compiled.Engine.prototype.draw, 'test must call the actual loaded prototype method');
function make(config = {}) { const { pass = 0, specialized = true, materials = [45, 45], shape = 'normal', state = {} } = config; const season = Object.hasOwn(config, 'season') ? config.season : 3, trace = [], g = {}; let vao = null;
for (const k of ['TRIANGLES', 'UNSIGNED_SHORT', 'UNSIGNED_INT', 'BLEND', 'SRC_ALPHA', 'ONE_MINUS_SRC_ALPHA']) g[k] = k;
for (const k of ['useProgram', 'enable', 'blendFunc', 'depthMask', 'disable']) g[k] = (...args) => trace.push([k, ...args]); g.bindVertexArray = v => { vao = v; trace.push(['bind', v]); };
for (const k of ['drawElementsInstanced', 'drawArraysInstanced']) g[k] = (...args) => trace.push([k, vao, ...args]); const data = new WF32(28 * 4);
for (let j = 0; j < 4; j++) { data[j * 28] = data[j * 28 + 5] = data[j * 28 + 10] = data[j * 28 + 15] = 1; data[j * 28 + 20] = j < 2 ? materials[j] : j === 2 ? 46 : 28; data[j * 28 + 21] = 99; data[j * 28 + 23] = 2; }
const stream = { data, used: data.length }; const b = { uniformMaterial: 45, foliageIsotropic: true, vertexCount: 60, resource: { indexBuffer: true, indexType: 'uint16' } }; const item = { b, record: { offset: 0, count: 2, vao: 'leaf' } };
if (shape === 'page') item.pageRange208 = [0, 60]; if (shape === 'ranges') item.ranges = [[0, 30], [30, 30]]; if (shape === 'arrays') b.resource.indexBuffer = false; if (shape === 'mixedHead') b.uniformMaterial = null;
if (shape === 'truncated') stream.used = 28; if (shape === 'badOffset') item.record.offset = .5; const other = { b: { ...b, uniformMaterial: 46 }, record: { offset: 56, count: 1, vao: 'evergreen' } };
const clear = { b: { ...b, uniformMaterial: 28, foliageIsotropic: false }, record: { offset: 84, count: 1, vao: 'glass' } }; const cached = { drawItems: [item, other, clear], drawClearStart: 2, submitted: 4, triangles: 80, culled: 0 };
const e = { gl: g, state: { season, specializedFoliage: specialized, specializedCeramic: specialized, ...state }, instanceStreams: new Map([[0, stream], [2, stream], [3, stream]]), stats: {}, shadowTarget: { tex: 'shadowTex' }, reflectTarget: { tex: 'reflectTex' }, dummy: 'dummy', atlas: 'atlas', materials: 'materials', shoreTexture: 'shore', people: { active: true, mask: true, metrics: { instances: 2, triangles: 5, mainCalls: 1, shadowCalls: 1 }, draw: () => trace.push(['people']) }, sky: () => trace.push(['sky']), stateUniforms: (p, vp, eye, pa) => trace.push(['uniforms', p.p, pa]), sampler: (p, k, n, t) => trace.push(['sampler', p.p, k, n, t]), visibleScene: (vp, slot) => { trace.push(['visibleScene', slot]); return cached; } };
for (const k of ['main', 'shadow', 'foliage', 'ceramic', 'glass', 'membrane', 'unknown']) e[k] = { p: k }; return { e, p: pass === 2 ? e.shadow : e.main, item, cached, stream, trace, pass }; }
const seasonTable = [['summer', 1, false], ['threshold', 2.5, false], ['belowMidpoint', 2.5 + 2 ** -24, false], ['midpointTie', 2.5 + 2 ** -23, false], ['nextFloat', 2.5 + 2 ** -22, true], ['winter', 3, true], ['negativeInfinity', -Infinity, false], ['infinity', Infinity, false], ['nan', NaN, false], ['overflow', 1e40, false], ['string', '3', false], ['undefined', undefined, false]];
const shapeTable = [['normal', true], ['page', false], ['ranges', false], ['arrays', true], ['mixedHead', false], ['truncated', false], ['badOffset', false]];
const materialTable = [[[45, 45], true], [[45, 46], false], [[46, 45], false], [[45, 16], false], [[45, NaN], false]]; const cases = [];
for (const [name, season, expectedSkip] of seasonTable) for (const pass of [0, 1, 2, 3]) for (const specialized of [false, true]) cases.push({ name, season, pass, specialized, expectedSkip });
for (const pass of [0, 1, 2, 3]) for (const [shape, shapeEligible] of shapeTable) for (const [materials, pure45] of materialTable) cases.push({ pass, shape, materials, expectedSkip: shapeEligible && pure45 });
for (const pass of [0, 1, 2, 3]) for (const state of [{ isolate: 99, selected: 99, explode: 100, time: 100, weather: 2 }, { isolate: 88, selected: 88, explode: -100, time: 0, weather: 0, skyAfterOpaque: false }]) cases.push({ pass, state, expectedSkip: true });
test('actual Engine.draw matches the independent season/material/shape/state table', () => { for (const config of cases) {
const a = make(config), b = make(config), before = Buffer.from(b.stream.data.buffer).toString('hex'), items = b.cached.drawItems, records = items.map(x => x.record); const skip = config.expectedSkip;
if (config.name === 'undefined') { wAssert.equal(a.e.state.season, undefined); wAssert.equal(b.e.state.season, undefined); }
compiled.control.call(a.e, a.p, [1, 0, 0, 1], [4, 5, 6], a.pass); compiled.candidate.call(b.e, b.p, [1, 0, 0, 1], [4, 5, 6], b.pass);
const expected = skip ? a.trace.filter(x => !(x[0] === 'bind' && x[1] === 'leaf') && !(/^draw/.test(x[0]) && x[1] === 'leaf')) : a.trace; wAssert.deepEqual(b.trace, expected, JSON.stringify(config));
if (b.pass === 0) { const expectedStats = { ...a.e.stats }; if (skip) { expectedStats.drawnInstances -= 2; expectedStats.drawnTriangles -= 40; expectedStats.drawCalls -= 1; } wAssert.deepEqual(b.e.stats, expectedStats); }
wAssert.equal(Buffer.from(b.stream.data.buffer).toString('hex'), before); wAssert.equal(b.cached.drawItems, items); for (let j = 0; j < records.length; j++) wAssert.equal(items[j].record, records[j]); checks++; } });
const layoutTable = [{ name: 'firstTransparent45', m: [46, 45, 28], clear: 1, skip: [[], [1], [1], []] }, { name: 'lastOpaque45', m: [46, 45, 28], clear: 2, skip: [[1], [1], [1], [1]] }, { name: 'allOpaqueSkipped', m: [45, 45, 45], clear: 3, skip: [[0, 1, 2], [0, 1, 2], [0, 1, 2], [0, 1, 2]] }, { name: 'noTransparent', m: [46, 45, 46, 45], clear: 4, skip: [[1, 3], [1, 3], [1, 3], [1, 3]] }, { name: 'interleavedBoundary', m: [45, 46, 45, 46, 45, 46, 45], clear: 4, skip: [[0, 2], [0, 2, 4, 6], [0, 2, 4, 6], [0, 2]] }];
function makeLayout(layout, pass, specialized, skyAfterOpaque) { const x = make({ pass, specialized, state: { skyAfterOpaque } }), data = new WF32(layout.m.length * 28);
x.cached.drawItems = layout.m.map((mat, i) => { data[i * 28] = data[i * 28 + 5] = data[i * 28 + 10] = data[i * 28 + 15] = 1; data[i * 28 + 20] = mat; return { b: { uniformMaterial: mat, foliageIsotropic: mat === 45 || mat === 46, vertexCount: 60, resource: { indexBuffer: true, indexType: 'uint16' } }, record: { offset: i * 28, count: 1, vao: 'item' + i } }; });
x.stream.data = data; x.stream.used = data.length; x.cached.drawClearStart = layout.clear; x.cached.submitted = layout.m.length; x.cached.triangles = layout.m.length * 20; return x; }
let boundaryScenarios = 0;
test('actual draw preserves opaque/transparent boundaries and end-of-opaque work', () => {
for (const layout of layoutTable) for (const pass of [0, 1, 2, 3]) for (const specialized of [false, true]) for (const skyAfterOpaque of [false, true]) {
const a = makeLayout(layout, pass, specialized, skyAfterOpaque), b = makeLayout(layout, pass, specialized, skyAfterOpaque), skip = new Set(layout.skip[pass].map(i => 'item' + i));
const before = Buffer.from(b.stream.data.buffer).toString('hex'), items = b.cached.drawItems, records = items.map(x => x.record), cached = b.cached;
compiled.control.call(a.e, a.p, [1, 0, 0, 1], [4, 5, 6], pass); compiled.candidate.call(b.e, b.p, [1, 0, 0, 1], [4, 5, 6], pass);
const expected = a.trace.filter(x => !(x[0] === 'bind' && skip.has(x[1])) && !(/^draw/.test(x[0]) && skip.has(x[1]))); wAssert.deepEqual(b.trace, expected, layout.name + ' pass ' + pass);
wAssert.deepEqual(b.trace.filter(x => /^draw/.test(x[0])).map(x => x[1]), layout.m.map((_, i) => 'item' + i).filter(k => !skip.has(k))); wAssert.equal(b.trace.filter(x => x[0] === 'people').length, pass === 0 || pass === 3 ? 1 : 0);
wAssert.equal(b.trace.filter(x => x[0] === 'sky').length, (pass === 0 || pass === 3) && skyAfterOpaque ? 1 : 0);
wAssert.equal(b.trace.filter(x => x[0] === 'enable' && x[1] === 'BLEND').length, (pass === 0 || pass === 3) && layout.clear < layout.m.length ? 1 : 0);
if (pass === 0) wAssert.deepEqual(b.e.stats, { ...a.e.stats, drawnInstances: a.e.stats.drawnInstances - skip.size, drawnTriangles: a.e.stats.drawnTriangles - skip.size * 20, drawCalls: a.e.stats.drawCalls - skip.size });
wAssert.equal(Buffer.from(b.stream.data.buffer).toString('hex'), before); wAssert.equal(b.cached, cached); wAssert.equal(b.cached.drawItems, items); for (let i = 0; i < records.length; i++) wAssert.equal(items[i].record, records[i]);
boundaryScenarios++; checks++; } }); const programTable = [['main', [true, true, false, true, false, false]], ['shadow', [false, false, true, false, false, false]], ['unknown', [false, false, false, false, false, false]]];
test('actual draw falls back for unsupported program/pass pairs', () => { for (const [name, expected] of programTable) for (const [i, pass] of [0, 1, 2, 3, 4, -1].entries()) {
const a = make({ pass }), b = make({ pass }); a.p = a.e[name]; b.p = b.e[name]; compiled.control.call(a.e, a.p, [], [], pass); compiled.candidate.call(b.e, b.p, [], [], pass);
wAssert.deepEqual(b.trace, expected[i] ? a.trace.filter(x => !(x[0] === 'bind' && x[1] === 'leaf') && !(/^draw/.test(x[0]) && x[1] === 'leaf')) : a.trace, name + ' pass ' + pass); checks++; } });
test('Float32 boundaries and shader discard ordering remain explicit', () => { wAssert.equal(Math.fround(2.5 + 2 ** -23), 2.5); wAssert.equal(Math.fround(2.5 + 2 ** -22), 2.500000238418579); checks += 2;
const src = compiled.shaderSource || compiled.engineSource; wAssert.equal((src.match(/if\(mat==45\.&&season>2\.5\)return false;/g) || []).length, 2);
wAssert.ok(src.indexOf('if((vMat==45.||vMat==46.)&&!vegetation46Visible(vMat,vUV,uSeason))discard;') < src.indexOf('if(uPass==1){int id=')); checks += 2; });
test('portable validation receipt', () => { wAssert.equal(checks, 346, 'all independent scenario groups completed'); wAssert.ok(new WF32(1) instanceof compiled.Float32Array);
const result = { sourceHash: compiled.sourceHash, checks, assertionCount, traceScenarios: cases.length + boundaryScenarios, originalMatrixScenarios: cases.length, boundaryScenarios, status: 'PASS' }; assert.equal(result.status, 'PASS'); });
}
// --- yingjie-plaza-trees ---
{ const ctx = H.createContext();
H.loadScripts(ctx, ['data', 'math', 'geometry', 'models', 'footprints', 'visibility', 'm2c1-bake-adapters', 'architecture-v30', 'landscape-v42', 'm2c2-bake-early', 'm2c2-bake-water', 'm2c1-runtime-core', 'walk-network', 'm2c2-runtime-offline-east']);
H.loadAppSlice(ctx); const Y = ctx.YY, T = Y.CampusTerrain, A = Y.YingjiePlazaTrees; T.configure(H.readJSON('data/campus-relief.json'));
test('the southwest root fits both registered crowns and clears the new plaza and its paths', () => { const [tree] = A.records(), [x, z] = tree.point; assert.equal(A.records().length, 1); assert.equal(tree.species, null);
const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: { nodes: [], edges: [] }, trees: [tree] }); assert(!walker.allowed(tree.point)); assert(walker.allowed([x + 1, z]));
for (const [cx, cz] of [[306.96, 343.92], [307.42, 342.32]]) assert(Math.hypot(cx - x, cz - z) < tree.rootUncertaintyM); Y.YingjiePlazaGround.emit({ add(_k, geo) { for (let i = 0; i < geo.v.length; i += 24) {
const tri = [0, 8, 16].map(k => [geo.v[i + k], geo.v[i + k + 2]]); assert(!Y.Footprints.insideRing(tree.point, [...tri, tri[0]]));
for (let j = 0; j < 3; j++) assert(Y.Footprints.distSegment(tree.point, tri[j], tri[(j + 1) % 3]) > tree.trunkRadius); } } }); });
test('one native row per part retains culling, LODs, grounded stem and measured crown dimensions', () => { const [tree] = A.records(), bundle = Y.Trees46.geometry(tree.type, tree.id % 6); let top = 0, radius = 0;
for (const part of ['wood', 'shade', 'light']) { const geo = bundle[part], wood = part === 'wood', key = 'tree46-broad-5-' + part, row = new ctx.Float32Array(28);
row.set(Y.M.identity()); row.set([.37, .42, .28, 1, wood ? 6 : 45, 800015, wood ? 0 : 1, 0, 2, 0, 1, 1], 16); const spatial = Y.Visibility.prepare(row, geo), fit = A.fit(key, row, spatial, geo), added = fit.data.subarray(28);
assert.equal(fit.count, 2); assert.deepEqual(fit.data.subarray(0, 28), row); assert.deepEqual(fit.spatial.subarray(0, 5), spatial);
assert.equal(added[21], tree.id); assert.equal(added[19], wood ? 1 : 7); assert.equal(added[20], row[20]); assert.deepEqual(added.subarray(22), row.subarray(22));
assert.deepEqual(fit.spatial.subarray(5), Y.Visibility.prepare(added, geo)); assert.equal(geo.qualityLods.length, 2);
assert.equal(A.fit(key, fit.data, fit.spatial, geo), null); assert.equal(A.fit(key.replace('broad', 'upright'), row, spatial, geo), null);
T.place(key, fit.data, fit.spatial, geo, false); assert(Math.abs(added[13] - T.ground(...tree.point)) < .0001); const radial = Math.hypot(added[0], added[2]); if (wood) assert(Math.abs(radial * .027 - tree.trunkRadius) < .0001);
else for (let i = 0; i < geo.v.length; i += 8) { top = Math.max(top, geo.v[i + 1] * added[5]); radius = Math.max(radius, Math.hypot(geo.v[i], geo.v[i + 2]) * radial); } }
assert(Math.abs(top - tree.height) < .001); assert(Math.abs(radius - tree.crownRadius) < .001); }); }
// --- zhai-courtyard-trees ---
{ const ctx = H.createContext(); H.loadScripts(ctx, ['data', 'math', 'geometry', 'models', 'footprints', 'architecture-v30', 'landscape-v42', 'visibility', 'm2c2-bake-early', 'm2c2-bake-water', 'm2c2-runtime-offline-east']);
const Y = ctx.YY, api = Y.ZhaiCourtyardTrees; Y.Landscape42 = { elevation: () => 1.25 }; const catalogue = H.readJSON('assets/runtime-v46/scene/canopy-effective.json').campus.trees;
const rows = (ids, material) => new ctx.Float32Array(ids.flatMap(id => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, .3, .4, .3, 1, material, id, 0, material === 46 ? 1 : 0, 0, 0, 1, 1]));
test('Jun and Bei halls keep independently pickable evergreens and the deciduous trees at the entrance', () => { api.configure(catalogue);
const untouched = catalogue.find(t => t.id === 850225); assert.equal(api.describe(untouched), untouched); for (const [id, type, variant] of [[850218, 'cypress', 2], [850219, 'pine', 3]]) {
const native = Y.Trees46.geometry(type, variant), old = catalogue.find(t => t.id === id), record = api.describe(old);
assert.equal(record.point, old.point); assert.equal(record.height, old.height); assert.equal(record.trunkRadius, old.trunkRadius); assert.equal(record.type, type); assert.equal(record.crownRadius, native.radius * record.height);
for (const part of ['wood', 'shade', 'light']) { const mat = part === 'wood' ? 6 : 46, original = rows([123], mat), spatial = Y.Visibility.prepare(original, native[part]);
const key = 'tree46-' + type + '-' + variant + '-' + part, fit = api.fit(key, original, spatial, native[part]), next = fit.data.subarray(28);
assert.equal(fit.count, 2); assert.deepEqual(fit.data.subarray(0, 28), original); assert.deepEqual(fit.spatial.subarray(0, 5), spatial); assert.equal(next[21], id); assert.equal(next[20], mat);
assert.deepEqual(Array.from(next.slice(12, 15)), [old.point[0], 1.25, old.point[1]]); assert.equal(next[5], old.height); assert.deepEqual(fit.spatial.subarray(5), Y.Visibility.prepare(next, native[part]));
assert.equal(api.fit(key, fit.data, fit.spatial, native[part]), null); assert.equal(native[part].qualityLods.length, 2); } }
for (const part of ['wood', 'shade', 'light']) { const original = rows([88, 850218, 66, 850219, 44], part === 'wood' ? 6 : 45), geometry = Y.Trees46.geometry('spreading', 4)[part];
const spatial = Y.Visibility.prepare(original, geometry), fit = api.fit('tree46-spreading-4-' + part, original, spatial, geometry); assert.deepEqual([fit.data[21], fit.data[49], fit.data[77]], [88, 66, 44]); assert.equal(fit.count, 3);
assert.equal(api.fit('tree46-spreading-4-' + part, fit.data, fit.spatial, geometry), null); } }); }
