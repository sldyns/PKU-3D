'use strict';
const { test, assert, fs, path, vm, crypto, zlib, ...H } = require('./helpers/vm-harness.cjs'); const approx = H.approx; const packet = path.join(H.APP, 'assets/runtime-v46/scene/relief-walkways.json');
// --- campus-land-depth ---
{ const ctx = H.createContext(); H.loadScripts(ctx, ['engine']); function landDepthFixture(yy = ctx.YY) { const engine = Object.create(yy.Engine.prototype), events = []; let colour = true, vao, program; const gl = {
TRIANGLES: 4, UNSIGNED_SHORT: 5123, useProgram(p) { program = p; }, bindVertexArray(v) { vao = v; }, colorMask(...channels) { assert.ok(channels.every(c => c === channels[0])); colour = channels[0]; events.push(['mask', colour]); },
drawArraysInstanced(...args) { events.push(['arrays', colour, vao, program, ...args]); }, drawElementsInstanced(...args) { events.push(['elements', colour, vao, program, ...args]); } }; const land = {
b: { qualityKey: 'campus-land-pond-ground-cut-2', uniformMaterial: 0, primaryOpaque: true, groundMaterial: true, animated: false, vertexCount: 30, resource: { indexBuffer: {}, indexType: 'uint16', indexByteOffset: 16 } },
record: { vao: 'land', count: 1 }, ranges: [[0, 6], [12, 9]] }; const plate = { b: { vertexCount: 3, resource: {} }, record: { vao: 'plate', count: 1 } };
const plan = { drawItems: [plate, land], drawClearStart: 2, submitted: 2, triangles: 6, culled: 0 }; Object.assign(engine, { gl, qualityPreset: 'high', state: { specializedFoliage: false, specializedCeramic: false, skyAfterOpaque: false },
stats: {}, shadowTarget: {}, reflectTarget: {}, main: { p: 'main' }, primaryOpaque: { p: 'opaque' }, primaryGround: { p: 'primary-ground' }, ground: { p: 'ground' },
stateUniforms(p) { gl.useProgram(p.p); }, sampler() {}, visibleScene() { return plan; } }); const draw = (pass = 0) => engine.draw(engine.main, [], [0, 600, 0], pass); return { engine, land, plan, gl, events, draw }; }
test('campus land pre-fills only its original main-pass ranges and keeps colour order and totals', () => { const { engine, events, draw } = landDepthFixture(); draw(); assert.deepEqual(events, [
['mask', false], ['elements', false, 'land', 'primary-ground', 4, 6, 5123, 16, 1], ['elements', false, 'land', 'primary-ground', 4, 9, 5123, 40, 1],
['mask', true], ['arrays', true, 'plate', 'main', 4, 0, 3, 1], ['elements', true, 'land', 'primary-ground', 4, 6, 5123, 16, 1], ['elements', true, 'land', 'primary-ground', 4, 9, 5123, 40, 1]]);
assert.equal(engine.stats.drawCalls, 5); assert.equal(engine.stats.drawnTriangles, 11); assert.equal(engine.stats.drawnInstances, 3); });
test('other passes, quality settings and unsupported land records retain their existing draws', () => { const cases = [f => { f.engine.qualityPreset = 'medium'; }, f => { f.engine.state.isolate = 17; },
f => { f.engine.state.explode = 1; }, f => { f.engine.state.landDepth = false; }, f => { f.engine.state.primaryDepth = false; }, f => { f.engine.state.specializedGround = false; },
f => { f.land.b.animated = true; }, f => { f.land.b.primaryOpaque = false; }, f => { f.land.b.qualityKey = 'other'; }, f => { f.land.record.count = 2; }, f => { f.land.pageRange208 = [0, 30]; }, f => { f.land.combinedBuckets = true; },
f => { f.land.ranges = null; }]; for (const prepare of cases) { const f = landDepthFixture(); prepare(f); f.draw(); assert.ok(f.events.every(e => e[0] !== 'mask' && e[1] === true)); }
for (const pass of [1, 2, 3]) { const f = landDepthFixture(); f.draw(pass); assert.ok(f.events.every(e => e[0] !== 'mask' && e[1] === true)); } });
test('an interrupted pre-fill restores colour and a new visibility plan binds its own geometry', () => { const { engine, gl, events, plan, land, draw } = landDepthFixture();
const submit = gl.drawElementsInstanced; gl.drawElementsInstanced = () => { throw new Error('interrupted'); }; assert.throws(draw, /interrupted/); assert.deepEqual(events, [['mask', false], ['mask', true]]);
gl.drawElementsInstanced = submit; const restored = { ...land, record: { vao: 'restored', count: 1 }, ranges: [[3, 3]] }; engine.visibleScene = () => ({ ...plan, landDepthItem: undefined, drawItems: [restored], drawClearStart: 1 });
events.length = 0; draw(); const geometry = events.filter(e => e[0] === 'elements'); assert.deepEqual(geometry.map(e => [e[1], e[2], e[7]]), [[false, 'restored', 22], [true, 'restored', 22]]); });
test('moving reflections skip only witnessed single static draws behind the submitted ground', () => { const c = H.createContext(); H.loadScripts(c, ['math', 'ground-reflection', 'engine']);
const { YY } = c, key = 'ground-plate-0-top-pond-ground-cut-0';
YY.GroundReflectionCells = { key, source: 'test-ground', count: 18, stride: 9, cell: 12, x: -240, z: -240, width: 40, height: 40, labels: [[8, 32, 0, 1]], grid: Buffer.from([192, 12, 1]).toString('base64') };
YY.NongyuanFocus = { escalator: {} }; YY.NongyuanTreads = { phase: () => 0 }; const eye = [0, -120, 10], vp = YY.M.multiply(YY.M.perspective(.9, 1, .2, 1500), YY.M.lookAt(eye, [0, 16, 0], [0, 0, -1])); const cases = [
['covered', () => {}, true], ['ordinary mirror', f => { f.engine.probeRasterTarget = null; }], ['no ground', f => { f.plan.drawItems = [f.item]; }], ['ground drawn later', f => { f.plan.drawItems.reverse(); }],
['incomplete ground', f => { f.ground.ranges = [[0, 9]]; }], ['outside coverage', f => { f.bucket.data[12] = 650; }],
['missing mesh bounds', f => { delete f.bucket.resource.waterLocalBox; }], ['small mesh', f => { f.bucket.vertexCount = 1797; }], ['nonopaque', f => { f.bucket.primaryOpaque = false; }], ['animated', f => { f.bucket.animated = true; }],
['escalator treads', f => { f.bucket.escalatorTreads = true; }], ['static bark with deformation tag', f => { f.bucket.data[20] = 6; f.bucket.data[22] = 6; }],
['two bucket instances, one submitted', f => { f.bucket.count = 2; f.bucket.data = Float32Array.from([...f.bucket.data, ...f.bucket.data]); f.bucket.spatial = Float32Array.from([...f.bucket.spatial, ...f.bucket.spatial]); }],
['two submitted instances', f => { f.item.record.count = 2; }]]; for (const [name, prepare, skip = false] of cases) { const { engine, events, plan } = landDepthFixture(YY);
const groundRow = new Float32Array(28); groundRow.set(YY.M.identity()); groundRow[20] = 13; groundRow[21] = 999999;
const ground = { b: { qualityKey: key, count: 1, vertexCount: 18, resource: { hash: 'test-ground' } }, record: { vao: 'ground', offset: 0, count: 1 } }; const data = new Float32Array(28); data.set(YY.M.transform([0, 18, 0]));
const bucket = { primaryOpaque: true, count: 1, vertexCount: 1800, data, spatial: new Float32Array([0, 18, 0, 2, 0]), resource: { waterLocalBox: [0, 0, 0, 1, 1, 1] } };
const item = { b: bucket, record: { vao: 'roof', count: 1 } }; plan.drawItems = [ground, item];
Object.assign(engine, { reflectTarget: { w: 512, h: 512 }, probeRasterTarget: { w: 512, h: 512 }, waterLevel: 0, instanceStreams: new Map([[3, { data: groundRow, used: 28 }]]), treads: { p: 'treads' }, uniform() {} });
prepare({ engine, plan, ground, bucket, item }); plan.drawClearStart = plan.drawItems.length; engine.draw(engine.main, vp, eye, 3); const drawn = events.filter(e => e[0] === 'arrays');
assert.equal(drawn.some(e => e[2] === 'ground'), plan.drawItems.includes(ground), name); assert.equal(drawn.filter(e => e[2] === 'roof').length, skip ? 0 : 1, name);
assert.equal(engine.stats.reflectionCoverage.groundTriangles, skip ? 600 : 0, name); } }); }
// --- campus-surface-depth ---
{ const ctx = H.createContext(); H.loadScripts(ctx, ['engine']); function surfaceDepthFixture() { const engine = Object.create(ctx.YY.Engine.prototype), events = []; let vao, mask = true;
const item = (key, n, material = 0) => ({ b: { qualityKey: key, vertexCount: n, groundMaterial: material === 0, primaryOpaque: true, uniformMaterial: material, resource: {}, animated: false }, record: { count: 1, vao: key } });
const plate = item('ground-plate', 12, 13), land = item('campus-land-pond-ground-cut-2', 30); land.ranges = [[3, 6], [12, 9]]; const roof = item('v30-flat-roof-17-hospital', 18, 9), road = item('roads-pond-ground-cut-5', 21, 7);
const plan = { drawItems: [plate, land, roof, road], drawClearStart: 4, submitted: 4, triangles: 22, culled: 0 }; Object.assign(engine, {
gl: { TRIANGLES: 4, useProgram() {}, bindVertexArray(v) { vao = v; }, colorMask(...v) { assert.ok(v.every(c => c === v[0])); mask = v[0]; events.push(mask); }, drawArraysInstanced(m, start, n, count) { events.push([mask, vao, start, n, count]); }, drawElementsInstanced(m, n, type, offset, count) { events.push([mask, vao, offset, n, count]); } },
qualityPreset: 'high', state: { specializedFoliage: false, specializedCeramic: false, skyAfterOpaque: false },
stats: {}, shadowTarget: {}, reflectTarget: {}, main: { p: 'main' }, primaryOpaque: { p: 'opaque' }, primaryGround: { p: 'ground' }, ground: { p: 'normalGround' }, stateUniforms() {}, sampler() {}, visibleScene: () => plan });
const vp = new Float32Array(16), eye = [0, 600, 0]; vp[7] = -0.9; return { engine, plan, plate, land, roof, road, events, vp, eye, draw: () => engine.draw(engine.main, vp, eye, 0) }; }
test('surface pre-fill keeps original ranges and colours, with one mask interval for the complete pass', () => { const { draw, events, engine, roof, road, land, plate } = surfaceDepthFixture(); draw();
const row = (visible, item, offset, count) => [visible, item.record.vao, offset, count, 1];
assert.deepEqual(events, [false, row(false, land, 3, 6), row(false, land, 12, 9), row(false, roof, 0, 18), row(false, road, 0, 21), true, row(true, plate, 0, 12), row(true, land, 3, 6), row(true, land, 12, 9), row(true, roof, 0, 18), row(true, road, 0, 21)]);
assert.equal(engine.stats.drawnTriangles, 40); assert.equal(engine.stats.drawnInstances, 7); assert.equal(engine.stats.drawCalls, 9); });
test('an original ground-only pre-fill survives the switch, unsupported geometry and an absent ground plan', () => {
for (const prepare of [f => { f.engine.state.primarySurfaceDepth = false; }, f => { f.eye[1] = 40; }, f => { f.vp[7] = -0.3; }, f => { f.road.combinedBuckets = true; f.roof.b.animated = true; }, f => { f.road.b.primaryOpaque = false; f.roof.b.vertexCount = 4203; }, f => { f.roof.pageRange208 = [0, 18]; f.road.record.count = 2; }]) {
const f = surfaceDepthFixture(); prepare(f); f.draw(); assert.deepEqual(f.events.filter(r => Array.isArray(r) && !r[0]).map(r => r[1]), [f.land.record.vao, f.land.record.vao]); }
const f = surfaceDepthFixture(); f.land.b.qualityKey = 'different-surface'; f.draw(); assert.ok(f.events.every(r => Array.isArray(r) && r[0])); });
test('a replacement visibility plan reuses only its newly published surface records', () => { const f = surfaceDepthFixture(); f.draw(); const replacement = { ...f.roof, record: { count: 1, vao: 'restored-roof' } };
f.engine.visibleScene = () => ({ drawItems: [f.plate, f.land, replacement], drawClearStart: 3, submitted: 3, triangles: 15, culled: 0 }); f.events.length = 0; f.draw();
assert.deepEqual(f.events.filter(r => Array.isArray(r) && !r[0]).map(r => r[1]), [f.land.record.vao, f.land.record.vao, 'restored-roof']); }); }
// --- campus-relief ---
{ const c = H.createContext(); H.loadScripts(c, ['data', 'math', 'geometry', 'models', 'footprints', 'architecture-v30', 'landscape-v42', 'visibility', 'site-fabric', 'm2c1-runtime-core']);
const Y = c.YY, T = Y.CampusTerrain, grid = H.readJSON('data/campus-relief.json'), site = H.readJSON('data/site-survey.json'); T.configure(grid); Y.SiteFabric.configure(site, {}, []);
test('31 Hall facade reveals meet the aperture edges and refresh their visibility bounds exactly once', () => { const document = { createElement: () => ({ getContext: () => ({ scale() {} }) }) };
const local = H.createContext({ YY: { M: Y.M, Footprints: Y.Footprints, Geo: Y.Geo, Visibility: Y.Visibility }, document }); H.loadScripts(local, ['data', 'models', 'architecture-v30', 'm2b-buildings-west-central', 'm2c1-runtime-core']);
const { Building036, CampusTerrain } = local.YY, groups = new Map(), building = Y.CAMPUS.features.find(f => f.properties.id === Building036.id);
const builder = new local.YY.Builder({ add(key, mesh, matrix, color, params, uv = [0, 0, 1, 1]) { if (!key.startsWith('036-facade-') || !key.endsWith('-box')) return; if (!groups.has(key)) groups.set(key, []);
groups.get(key).push([...matrix, ...Y.M.color(color), 1, ...params, ...uv]); } }); Building036.render(builder, building, () => {});
CampusTerrain.configure({ version: 1, vertices: [0, 0, 0, 1, 0, 0, 0, 1, 0], triangles: [0, 1, 2], anchors: [[129, 0], [130, 0]] }); const box = Y.Geo.box(); let apertures = 0, balconyEnds = 0; for (const [key, source] of groups) {
const data = Float32Array.from(source.flat()), original = data.slice(), spatial = Y.Visibility.prepare(data, box); assert.equal(data.length, source.length * 28);
CampusTerrain.place(key, data, spatial, box, false); assert.deepEqual(spatial, Y.Visibility.prepare(data, box)); for (let i = 0; i < data.length; i += 28) { const depth = Math.hypot(original[i + 8], original[i + 10]);
if (key === '036-facade-south-court-box' && data[i + 12] !== original[i + 12] && Math.abs(depth - .4) > .0001) { assert.ok([.22, .94, .06].some(h => Math.abs(original[i + 5] - h) < .0001));
approx(original[i], 1.512); approx(original[i + 2], -.055); approx(Math.hypot(data[i], data[i + 2]), Math.hypot(original[i], original[i + 2]) - .035);
for (const axis of [0, 2]) approx(data[i + 12 + axis] + data[i + axis] / 2, original[i + 12 + axis] + original[i + axis] / 2); assert.deepEqual(data.slice(i + 16, i + 28), original.slice(i + 16, i + 28)); balconyEnds++; continue; }
if (Math.abs(depth - .4) > .0001) { assert.deepEqual(data.slice(i, i + 28), original.slice(i, i + 28)); continue; }
const right = i + 28, sill = i + 56, head = i + 84, span = Math.hypot(original[sill], original[sill + 2]); for (const axis of [0, 2]) { const along = original[sill + axis] / span;
approx(data[i + 12 + axis] - .0275 * along, original[i + 12 + axis]); approx(data[right + 12 + axis] + .0275 * along, original[right + 12 + axis]);
approx(data[sill + axis], (span - .11) * along); approx(data[head + axis], data[sill + axis]); }
approx(data[sill + 13] - .0275, original[sill + 13]); approx(data[head + 13] + .0275, original[head + 13]); for (const row of [i, right, sill, head]) assert.deepEqual(data.slice(row + 16, row + 28), original.slice(row + 16, row + 28));
apertures++; i = head; }
const fitted = data.slice(); CampusTerrain.place(key, data, spatial, box, false); assert.deepEqual(data, fitted); for (let i = 21; i < original.length; i += 28) original[i] = 130;
const other = original.slice(); CampusTerrain.place(key, other, Y.Visibility.prepare(other, box), box, false); assert.deepEqual(other, original); }
assert.equal(apertures, 333); assert.equal(balconyEnds, 18); });
test('the History Museum approach meets the level forecourt and the pond footpath across its full width', () => { H.loadScripts(c, ['m2c1-bake-late']); const start = [-350.941, .3945], end = [-360.577, 9.331], width = 2.2;
const raw = Y.JianEntry238.pavement([start, end], width), mesh = T.warp('history240-shell-history240-road-connector', raw); const dx = end[0] - start[0], dz = end[1] - start[1], length = Math.hypot(dx, dz); function top(x, z) {
let h = -Infinity; for (let i = 0; i < mesh.v.length; i += 24) { const v = mesh.v; if (v[i + 4] < .7) continue; const a = v[i + 8] - v[i], b = v[i + 10] - v[i + 2], d = v[i + 16] - v[i], e = v[i + 18] - v[i + 2], det = a * e - b * d;
const u = ((x - v[i]) * e - (z - v[i + 2]) * d) / det, t = (a * (z - v[i + 2]) - b * (x - v[i])) / det; if (u >= -1e-5 && t >= -1e-5 && u + t < 1.00001) h = Math.max(h, v[i + 1] + u * (v[i + 9] - v[i + 1]) + t * (v[i + 17] - v[i + 1])); }
return h; }
const eastOfApronEdge = (x, z) => x >= -351.260884 + (z + 22.603260) * (.27280742 / 28.498693); for (let lane = -1.099; lane <= 1.10; lane += .025) for (let along = -2; along <= 1.01; along += .015) {
const x = start[0] + (along * dx - lane * dz) / length, z = start[1] + (along * dz + lane * dx) / length; const apron = eastOfApronEdge(x, z) ? T.objectHeight(57, x, z) + .12 : -Infinity;
approx(Math.max(apron, top(x, z)), T.objectHeight(57, x, z) + .122, .0021); }
for (const across of [-1.08, 0, 1.08]) { let prev = null; for (let i = 0; i <= 52; i++) { const t = .0001 + i * .9998 / 52, x = start[0] + dx * t - across * dz / length, z = start[1] + dz * t + across * dx / length;
const h = top(x, z); assert.ok(Number.isFinite(h)); if (t * length < .96) approx(h, T.objectHeight(57, x, z) + .122, .001); if (t * length > 4.05) approx(h, T.height(x, z) + .122, .001);
if (prev !== null) assert.ok(Math.abs(h - prev) < .055); prev = h; } } });
test('a graded garden stone shares its crown and rim only within its own fan, on both wall faces', () => { const shape = new Y.Geo.Geometry(), rim = [[-71, .3, 493], [-70.6, .27, 493], [-70.58, .68, 493], [-71, .74, 493]];
for (const side of [-1, 1]) { const centre = [-70.8, .51, 493 + side * .09]; for (let i = 0; i < rim.length; i++) { const a = rim[i], b = rim[(i + 1) % rim.length]; shape.tri(centre, side > 0 ? a : b, side > 0 ? b : a); } }
const input = Array.from(shape.v), plain = T.warp('yannan319-mortar', shape).v, stone = T.warp('yannan319-stone-0', shape).v; assert.deepEqual(Array.from(shape.v), input); const crowns = [], stride = 8; for (let fan = 0; fan < 2; fan++) {
const shared = new Map(); for (let j = 0; j < rim.length * 3; j++) { const i = (fan * rim.length * 3 + j) * stride, position = Array.from(stone.slice(i, i + 3)), key = position.join(',');
assert.deepEqual(position, Array.from(plain.slice(i, i + 3))); const attributes = Array.from(stone.slice(i + 3, i + 8)); approx(Math.hypot(...attributes.slice(0, 3)), 1); assert.deepEqual(attributes.slice(3), [j % 3 === 0 ? 0 : 1, 0]);
if (shared.has(key)) assert.deepEqual(attributes, shared.get(key)); else shared.set(key, attributes); if (j === 0) crowns.push(attributes); }
assert.equal(shared.size, rim.length + 1); }
assert.ok(crowns[0][2] * crowns[1][2] < -.99); });
test('walking cells retain both grades, the diagonal and clamped edges after a new survey', () => { const local = H.createContext(); H.loadScripts(local, ['data', 'math', 'geometry', 'm2c1-runtime-core']);
const t = local.YY.CampusTerrain, vertices = [0, 0, 0, 8, 0, 0, 0, 8, 800, 8, 8, 1600]; for (const offset of [0, 100]) {
t.configure({ version: 1, vertices: vertices.map((v, i) => i % 3 === 2 ? v + offset : v), triangles: [0, 1, 2, 1, 3, 2], anchors: [] });
for (const [cx, cz] of [[0, 0], [4, 0], [4, 4], [0, 4], [-2, 8], [8, -2], [0, 0]]) for (const [dx, dz] of [[0, 0], [2, 2], [1, 3], [3, 1], [3.5, 1.5], [.5, .25]]) {
const x = Math.max(0, Math.min(8, cx + dx)), z = Math.max(0, Math.min(8, cz + dz)); approx(t.walkHeight(cx + dx, cz + dz), (x + z <= 8 ? z : x + 2 * z - 8) + offset / 100);
assert.equal(t.walkHeight(cx + dx, cz + dz), t.height(cx + dx, cz + dz)); } } });
test('the stadium turf stops at the shot-put sector in its rotated local frame', () => { const ring = Y.CAMPUS.features.find(f => f.properties.pickId === 759).geometry.coordinates[0];
const box = [[230, 680], [305, 680], [305, 715], [230, 715], [230, 680]], local = ([x, z]) => [700 - z, x - 260]; const source = Y.Footprints.surface({ type: 'Polygon', coordinates: [box.map(local)] }, .18);
const row = new Float32Array(28); row.set([0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 260, 0, 700, 1]); row[21] = 248; const cut = T.stadiumInfield(source, row).v; let area = 0; for (let j = 0; j < cut.length; j += 24) {
const p = [0, 8, 16].map(i => [260 + cut[j + i + 2], 700 - cut[j + i]]); area += Math.abs(Y.Footprints.area([...p, p[0]])); assert(!Y.Footprints.insideRing([p.reduce((s, q) => s + q[0], 0) / 3, p.reduce((s, q) => s + q[1], 0) / 3], ring));
approx(cut[j + 1], .18); }
approx(area, 75 * 35 - Math.abs(Y.Footprints.area(ring)), .002); });
test('the New Sun map stair lines stay addressable without extra grade-level treads over the entrance court', () => { Y.SiteFabric.configure(site, {}, []); for (const [i, run] of site.stepRuns.entries()) {
if (![505, 564, 565, 629].includes(run[0])) continue; assert.ok(Y.CAMPUS.features.some(f => f.properties.pickId === run[0] && f.properties.tags.highway === 'steps'));
assert.equal(Y.SiteFabric.gradedSteps('site-steps-' + i, T.height), null); }
assert.ok(Y.SiteFabric.gradedSteps('site-steps-31', T.height).v.length > 0); });
test('the published sports slabs agree with the fitted track and the held-out northern court', () => { const controls = H.readJSON('data/campus-laser-controls.json').samples, groups = { fit: [], check: [] };
for (const s of controls) { if (!groups[s.role]) continue; groups[s.role].push(grid.datum + T.objectHeight(s.support, s.x, s.z) + s.surfaceOffset - s.egm2008); }
assert.equal(groups.fit.length, 3); assert.equal(groups.check.length, 1); assert.ok(groups.fit.every(e => Math.abs(e) < .03)); assert.ok(Math.abs(groups.check[0]) < .09); });
test('the east pitches, training platform and tennis courts agree with their withheld laser segments', () => { const samples = H.readJSON('data/campus-laser-controls.json').samples.filter(s => s.role.startsWith('court-'));
assert.deepEqual([...new Set(samples.map(s => s.support))].sort((a, b) => a - b), [49, 50, 768]); assert.equal(samples.filter(s => s.role === 'court-check').length, 4); for (const s of samples) {
const floor = T.objectHeight(s.support, s.x, s.z); approx(grid.datum + floor + s.surfaceOffset, s.egm2008, s.role === 'court-fit' ? .006 : .095); assert.ok(T.height(s.x, s.z) < floor + s.surfaceOffset); }
approx(T.objectHeight(177, 114.5, -291), T.objectHeight(768, 138, -294)); const apron = Y.CAMPUS.features.find(f => f.properties.pickId === 177); const mesh = T.warp('sport-177', Y.Footprints.surface(apron.geometry, .2)).v, levels = [];
for (let i = 0; i < mesh.length; i += 8) { approx(mesh[i + 1], T.height(mesh[i], mesh[i + 2]) + .20, .00003); levels.push(mesh[i + 1]); }
assert.ok(Math.max(...levels) - Math.min(...levels) > .5); });
test('the path between the First Gym and the East Field follows the two slab edges across grid columns', () => { const p210 = Y.CAMPUS.features.find(f => f.properties.pickId === 210).geometry.coordinates;
const [[ax, az], [bx, bz]] = p210.slice(1, 3), length = Math.hypot(bx - ax, bz - az); const floor = s => T.height(ax + s * (bx - ax) / length, az + s * (bz - az) / length);
for (let station = 13; station <= 66; station++) approx(floor(station), (floor(station - 7) + floor(station + 7)) * .5, .025); });
test('the dated Weiming surface links the island and the hills to the independently fitted plateau', () => { const samples = H.readJSON('data/campus-laser-controls.json').samples.filter(s => s.role === 'seasonal-water' && s.place === 252);
const date = samples.map(s => s.granule.slice(6, 14)).sort().at(-1), latest = samples.filter(s => s.granule.slice(6, 14) === date); const shift = T.objectHeight(252, -109, -107);
for (const s of latest) approx(grid.datum + shift + s.surfaceOffset, s.egm2008, .03); approx(T.shadowFloor, shift + .5 - .02); for (const id of [143, 849, 1102, 1110]) approx(T.objectHeight(id, -80, -194), shift);
for (const [id, x, z] of [[1109, -192, -125], [96, 152.4, -71.4], [154, -81.6, -29.4], [248, 266, 631]]) assert.ok(T.objectHeight(id, x, z) - shift > 3); assert.ok(T.objectHeight(248, 266, 631) - T.height(-23, -225) > 4);
for (const f of Y.CAMPUS.features.filter(f => f.properties.kind === 'water' && f.properties.pickId !== 252)) assert.equal(T.objectHeight(f.properties.pickId, ...f.properties.centre), 0); });
test('building slabs, independent roots and long sloping masonry preserve their individual supports', () => { const geom = { v: new Float32Array(Y.Geo.box().v) }, rows = new Float32Array(56);
for (const [i, id] of [[0, 1109], [28, 800001]]) { rows.set(Y.M.transform([-192 + i, 2, -125], [1, 1, 1], 0), i); rows[i + 21] = id; }
const spatial = Y.Visibility.prepare(rows, geom); T.place('box', rows, spatial, geom, false); approx(rows[13], 2 + T.objectHeight(1109, -192, -125)); approx(rows[41], 2 + T.height(-164, -125));
const cap = new Float32Array(28); cap.set(Y.M.transform([-170, 2, -127], [8, .25, .42], 0)); const bounds = Y.Visibility.prepare(cap, geom); T.place('site-wall-coping', cap, bounds, geom, false);
approx(cap[1], T.height(-166, -127) - T.height(-174, -127)); assert.ok(Math.abs(cap[1]) > .1); });
test('visible dry surfaces follow independent classified photons at the Hall and Tianyuan lawn', () => { for (const o of H.readJSON('data/campus-laser-controls.json').dryGround.observations) {
assert.equal(o.sourceRows.reduce((n, [first, last]) => n + last - first + 1, 0), o.photons); const visible = grid.datum + T.height(o.x, o.z) + o.surfaceOffset;
const tolerance = o.area === 'west-road' ? .25 : o.role === 'check' ? .11 : .035; assert.ok(Math.abs(visible - o.egm2008) < tolerance); } });
test('the Hall and Tianyuan survey edges preserve the adjacent terrain planes for walking', () => {
for (const [x, z, h] of [[109 + 1 / 3, 441 + 1 / 3, 4.7522633745], [288 + 2 / 3, -97 - 5 / 12, 1.0846527778], [237 + 1 / 3, -58, 1.4016666667], [366 + 2 / 3, -74 - 2 / 3, 1.4385555556], [348, 50 + 2 / 3, 2.1743197279]]) {
approx(T.height(x, z), h, 1e-8); approx(T.walkHeight(x, z), h, 1e-8); } });
test('Shaoyuan Road and its west verge share the measured grade with the connected guesthouse entrance', () => { const { observations } = H.readJSON('data/campus-laser-controls.json').shaoyuanRoad;
for (const pt of observations.filter(v => v.role === 'fit')) approx(grid.datum + T.height(pt.x, pt.z) + pt.surfaceOffset, pt.egm2008, .035); const middle = observations.find(v => v.role === 'check');
approx(grid.datum + T.height(middle.x, middle.z) + .035, middle.egm2008, .21); approx(T.objectHeight(125, 0, 0) - T.objectHeight(126, 0, 0), .22, .001); approx(T.objectHeight(50, 0, 0), 2.90, .001); });
test('the Wusi Road ground track calibrates the visible surface while keeping the neighbouring foundations', () => { const survey = H.readJSON('data/campus-laser-controls.json').wusiRoad;
const median = a => { a.sort((x, y) => x - y); return (a[(a.length - 1) >> 1] + a[a.length >> 1]) / 2; }; const limits = { fit: .025, check: .23, 'short-check': .3, 'scatter-check': .3 }, used = new Set();
for (const s of survey.observations) { const residuals = s.points.map(([x, z, h, surf, row]) => { assert.ok(!used.has(row)); used.add(row); return h - (grid.datum + T.height(x, z) + survey.surfaces[surf].offset); });
approx(median(residuals), 0, limits[s.role]); }
assert.equal(used.size, 40); for (const [id, corner, anchor] of [[178, 2.6100475, 2.64], [185, 3.0035625, 3.03], [186, 3.3660138, 3.42], [188, 2.301945, 2.27]]) {
const f = Y.CAMPUS.features.find(f => f.properties.pickId === id), [x, z] = f.geometry.coordinates[0][0]; approx(T.height(x, z), corner, .001); approx(T.objectHeight(id, x, z), anchor, .001); }
const grade = (from, to) => { const dx = (to[0] - from[0]) / 100, dz = (to[1] - from[1]) / 100; let last = T.height(...from), worst = 0;
for (let i = 1; i <= 100; i++) { const h = T.height(from[0] + i * dx, from[1] + i * dz); worst = Math.max(worst, Math.abs(h - last) / Math.hypot(dx, dz)); last = h; }
return worst; }; assert.ok(grade([88.803, 104.55], [94.841, 199.04]) < .06); assert.ok(grade([64, 146], [114, 146]) < .07); });
test('the Shaoyuan ramp meets the mapped paving across its width and holds the doorway level', () => { const portico = Y.ShaoyuanPortico, frame = new Float32Array(28);
frame.set([0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, -320.2, 0, 324, 1]); frame[20] = 10; frame[21] = 125; const g = new Y.Geo.Geometry(); g.quad([8.5, .475, 3.41], [8.5, 0, 6.5], [9.9, 0, 6.5], [9.9, .475, 3.41]);
const mesh = portico.fitRamp('shaoyuan125-entry164-north-ramp', g, frame), anchor = T.objectHeight(125, 0, 0); for (let i = 0; i < mesh.v.length; i += 8) { const x = frame[12] + mesh.v[i + 2], z = frame[14] - mesh.v[i];
if (mesh.v[i + 2] > 6) approx(anchor + mesh.v[i + 1], T.height(x, z) + portico.paving, 1e-6); else approx(mesh.v[i + 1], .475, 1e-6); approx(Math.hypot(...mesh.v.slice(i + 3, i + 6)), 1, 1e-6); }
assert.equal(portico.fitRamp('box', g, frame), null); });
test('shared railing panels pitch across the full authored width and uprights remain plumb', () => { const x = -170, z = -127, geom = { v: new Float32Array(Y.Geo.box().v) };
for (const key of ['perimeter335-rubble-2-0', 'north336-rail-panel', 'perimeter336-east-tile-coping', 'north336-rail-post']) { const row = new Float32Array(28); row.set(Y.M.transform([x, .16, z], [.93, 1, 1], .24));
const dx = row[0] * 1.2, dz = row[2] * 1.2, gradient = T.height(x + dx, z + dz) - T.height(x - dx, z - dz); assert.ok(Math.abs(gradient) > .005); const space = Y.Visibility.prepare(row, geom); T.place(key, row, space, geom, false);
approx(row[1] * 2.4, key.endsWith('post') ? 0 : gradient); } });
test('a wall spanning a grade break carries both its rails and its individual coping stones', () => { const local = H.createContext(); H.loadScripts(local, ['data', 'math', 'geometry', 'visibility', 'm2c1-runtime-core']);
delete local.YY.Perimeter337Southwest; delete local.YY.Perimeter335; const t = local.YY.CampusTerrain, geom = { v: new Float32Array(Y.Geo.box().v) };
t.configure({ version: 1, vertices: [0, 0, 0, 4, 0, 400, 8, 0, 0, 0, 8, 0, 4, 8, 400, 8, 8, 0], triangles: [0, 1, 3, 1, 4, 3, 1, 2, 4, 2, 5, 4], anchors: [] }); const fences = [{ campus: true, style: 'masonry', a: [1, 4], c: [7, 4] }];
function placed(key, x, length) { const row = new Float32Array(28); row.set(Y.M.transform([x, 2, 4], [length, .16, .45], 0)); const bounds = Y.Visibility.prepare(row, geom); t.place(key, row, bounds, geom, false, fences);
assert.deepEqual(bounds, Y.Visibility.prepare(row, geom)); return row; }
const rail = placed('box', 4, 6); approx(rail[13], 3); approx(rail[1], 0); for (const x of [5.6, 2.4, 4]) { const cap = placed('site-wall-coping', x, .92); approx(cap[13], 3); approx(cap[1], 0); }
const kerb = placed('site-kerb', 4, .4); approx(kerb[13], 5.8); approx(kerb[1], 0); });
test('foundations meet the rendered slope while their top edges and unrelated cubes retain their heights', () => { const geom = { v: new Float32Array(Y.Geo.box().v) }, data = new Float32Array(56);
data.set(Y.M.transform([2, .30, 1], [2.35, .28, .52], 0)); data[20] = 10; data.set(Y.M.transform([2, 2, 1], [.1, 4, .15], 0), 28); const untouched = data.slice(28), top = data[13] + data[5] / 2;
const floor = x => .02 + .06 * x, fit = require('../tools/ground-footings.cjs')(x => ({ floor: floor(x) })); fit.register('box', data, () => geom); const entries = fit.corrections(), space = Y.Visibility.prepare(data, geom);
assert.equal(entries.box.length, 3); T.fitFootings('box', data, space, geom, entries); approx(data[13] + data[5] / 2, top); assert.deepEqual(data.slice(28), untouched);
assert.ok(data[13] - data[5] / 2 <= floor(2 - 2.35 / 2) - .011); assert.deepEqual(space, Y.Visibility.prepare(data, geom)); const sampler = require('../tools/tree-root-support.cjs')();
assert.equal(sampler.isSoil('route-1489'), false); assert.ok(sampler.isSoil('site-walk-student-east-asphalt') && sampler.isSoil('sport-49')); });
test('a road crossing the bell hill is split on the same surface used by walkers, with original UVs and area', () => {
const g = new Y.Geo.Geometry(); for (const tri of [[[-226, -150], [-164, -106], [-164, -150]], [[-226, -150], [-226, -106], [-164, -106]]]) g.tri(...tri.map(([x, z]) => [x, .12, z]), tri);
const { v } = T.warp('route-test', g); let area = 0; assert.ok(v.length > g.v.length); for (let i = 0; i < v.length; i += 24) { const [a, b, h] = [0, 8, 16].map(j => Array.from(v.slice(i + j, i + j + 8)));
for (const p of [a, b, h]) { approx(p[1], T.height(p[0], p[2]) + .12); approx(p[6], p[0]); approx(p[7], p[2]); }
area += Math.abs((b[0] - a[0]) * (h[2] - a[2]) - (b[2] - a[2]) * (h[0] - a[0])) * .5; }
approx(area, 62 * 44, .02); });
test('temple landing covers the mapped promontory and graded stair treads are level and walkable', () => { approx(Y.SiteFabric.courtHeight(23, -99), T.objectHeight(site.court.id, 23, -99) + site.court.surface);
assert.ok(Y.SiteFabric.courtHeight(23, -99) > (.5 + T.objectHeight(252, 23, -99)) + .1); assert.equal(Y.SiteFabric.courtHeight(23, -112), null);
const g = Y.SiteFabric.gradedSteps('site-steps-31', T.height); let count = 0, apron = 0, lo = Infinity, hi = -Infinity; for (let i = 0; i < g.v.length; i += 24) {
const a = g.v.slice(i, i + 8), b = g.v.slice(i + 8, i + 16), h = g.v.slice(i + 16, i + 24); if (Math.abs(a[4]) < .99) continue; approx((a[1] + b[1] + h[1]) / 3, Y.SiteFabric.treadHeight((a[0] + b[0] + h[0]) / 3, (a[2] + b[2] + h[2]) / 3));
if (i >= g.v.length - 8 * 48) { apron++; continue; }
approx(a[1], b[1]); approx(a[1], h[1]); count++; lo = Math.min(lo, a[1]); hi = Math.max(hi, a[1]); }
assert.equal(apron, 16); assert.ok(count > 30 && hi - lo > .1); });
test('the scene catalogue retains every primary and quality mesh while excluding superseded geometry', () => {
const b = [{ key: 'dry', mesh: 3, lods: [2, 0] }, { key: 'wet', mesh: 3 }], q = T.liveMeshes({ meshes: ['low', 'retired', 'medium', 'full'], buckets: b });
assert.deepEqual(Array.from(q.meshes), ['low', 'medium', 'full']); assert.deepEqual(Array.from(q.buckets[0].lods), [1, 0]); assert.equal(q.buckets[1].mesh, 2); assert.equal(b[0].mesh, 3); });
const overlappingWalkFloors = 'gICAgAyAgID8A4CAgIAMAACAgICADICAgIAMAICAgIAMgICAgAyAgID8BwAAAICAgIAMgICAgAwAgICAgAwAAgICAgI=';
test('walking decodes only visited floor tiles and retains local court and bridge ranges', () => { let local = 0, distant = 0;
const mesh = { version: 1, vertices: 6, crossingEnd: 3, indexCount: 6, courts: [[195, 3, 6]], get payload() { local++; return overlappingWalkFloors; } };
const remote = { version: 1, vertices: 0, crossingEnd: 0, indexCount: 0, get payload() { distant++; return ''; } }; T.registerDecks({ version: 2, tileSize: 32, courtIds: [195], tiles: [[-65537, mesh], [2, remote]] });
assert.ok(T.hasCourt(195)); assert.equal(T.courtFloor(195, 33, 1), null); assert.equal(local + distant, 0); assert.equal(T.walkFloor(-1.5, -1.5, true), 1); assert.equal(T.courtFloor(195, -1.5, -1.5), 2);
assert.equal(T.courtFloor(195, -1.5, -1.5, 1.5), null); assert.equal(T.walkFloor(-1.5, -1.5), 1); assert.equal(local, 1); assert.equal(distant, 0); assert.equal(T.walkFloor(64, 1), null); assert.equal(distant, 1);
T.registerDecks([]); assert.equal(T.hasCourt(195), false); assert.equal(T.walkFloor(-1.5, -1.5), null); });
test('a quay or path above a crossing cannot open the channel to a walker', () => { T.registerDecks({ version: 1, vertices: 6, crossingEnd: 3, indexCount: 6, payload: overlappingWalkFloors });
assert.equal(T.walkFloor(-1.5, -1.5), 2); assert.equal(T.walkFloor(-1.5, -1.5, true), 1); assert.equal(T.walkFloor(-.4, -.4), null);
T.registerDecks({ version: 1, vertices: 6, crossingEnd: 0, indexCount: 6, payload: overlappingWalkFloors }); assert.equal(T.walkFloor(-1.5, -1.5, true), null); assert.equal(T.walkFloor(-1.5, -1.5), 2);
T.registerDecks([]); assert.equal(T.walkFloor(-80.775, -194.4), null); });
test('only the two fixed soil receivers may share vertices across authored UV seams', () => { const rows = new Float32Array(28); rows[21] = 849;
assert.ok(T.metricGround('island42-relief', rows)); rows[20] = 8; assert.equal(T.metricGround('island42-relief', rows), false); rows[20] = 0; rows[21] = 390; assert.ok(T.metricGround('xiaojing42-hill-pond-ground-cut-3', rows));
rows[22] = 1; assert.equal(T.metricGround('xiaojing42-hill-pond-ground-cut-3', rows), false); const original = { v: new Float32Array([1, 2, 3, 0, 1, 0, .25, .75]) }, draw = T.groundDrawMesh(original);
assert.deepEqual([...draw.v], [1, 2, 3, 0, 1, 0, 0, 0]); assert.deepEqual([...original.v], [1, 2, 3, 0, 1, 0, .25, .75]); });
test('the indexed island profile agrees with the authored profile on shores, paths, the bridge and the hill', () => {
const iso = H.createContext(); H.loadScripts(iso, ['data', 'math', 'geometry', 'models', 'footprints', 'architecture-v30', 'landscape-v42']); const reference = iso.YY.Landscape42.elevation, bridge = iso.YY.Landscape42.walkElevation;
H.loadScripts(iso, ['m2c1-runtime-site']); const points = []; for (let z = -206; z <= -114; z += 1.37) for (let x = -102; x <= -6; x += 1.43) points.push([x, z]); const bounds = iso.YY.Landscape42.sourceIsland.coordinates[0];
for (let i = 1; i < bounds.length; i++) { const a = bounds[i - 1], b = bounds[i], dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz);
for (const epsilon of [-.0000011, -.0000009, 0, .0000009, .0000011]) points.push([(a[0] + b[0]) / 2 - epsilon * dz / d, (a[1] + b[1]) / 2 + epsilon * dx / d]); }
points.push([-80.775, -194.4], [-80.775, -190.75], [-296.4, -330.4], [-312, -328], [18, 22]);
for (const [x, z] of points) { assert.equal(iso.YY.Landscape42.elevation(x, z), reference(x, z)); assert.equal(iso.YY.Landscape42.walkElevation(x, z), bridge(x, z)); } });
test('Luce west paving and the north boat deck share the measured rise while the bridge keeps its datum', () => { const o = H.readJSON('data/island-terrace-observation.json'), p = o.westPaving;
const north = o.northDeck.reduce((a, b) => a + b.modelDeckMetres / o.northDeck.length, 0); const rise = o.metresPerUnit * (p.viewerXYZMedian[1] - o.northDeck[0].viewerXYZ[1]);
const [x, z] = p.modelXZ, h = Y.Landscape42.elevation(x, z), src = Float32Array.from([x, h + .04, z, 0, 1, 0, .5, .75]); const fitted = T.metricDrawMesh({ v: src }, 'island42-relief').v;
approx(fitted[1] + T.objectHeight(849, x, z), T.ground(x, z) + .04); approx(T.ground(x, z) + .04 - north, rise, .07); approx(T.walkHeight(x, z), T.height(x, z));
approx(T.objectHeight(144, x, z), T.height(x, z)); approx(T.height(-80.775, -194.4), grid.islandGrade.baseCM / 100);
approx(T.height(...o.northDeck[0].modelXZ), grid.islandGrade.baseCM / 100); assert.equal(src[6], .5); assert.equal(src[7], .75); });
test('the Luce south bank follows its two-metre survey cells across their shared row', () => { const controls = [[-37.4479166666, -127.5625], [-37.8003472222, -128.03125], [-38.0052083333, -128.34375], [-37.7239583333, -128.15625]];
const datum = grid.islandGrade.baseCM / 100, source = new Map();
const controlHeight = (x, z) => { const key = x + ',' + z; if (!source.has(key)) { const raised = (Y.Landscape42.elevation(x, z) - .80) / 3.85; source.set(key, datum + Math.round(-110 * raised) / 100); } return source.get(key); };
const surveyed = (x, z) => { const a = Math.floor(x / 2) * 2, b = Math.floor(z / 2) * 2, u = (x - a) / 2, v = (z - b) / 2; return (1 - v) * ((1 - u) * controlHeight(a, b) + u * controlHeight(a + 2, b)) + v * ((1 - u) * controlHeight(a, b + 2) + u * controlHeight(a + 2, b + 2)); };
for (const [a, b, c0] of [[0, 1, 2], [0, 2, 3]].map(ids => ids.map(i => controls[i]))) for (let i = 0; i <= 40; i++) for (let j = 0; j <= 40 - i; j++) {
const u = i / 40, v = j / 40, x = a[0] + u * (b[0] - a[0]) + v * (c0[0] - a[0]), z = a[1] + u * (b[1] - a[1]) + v * (c0[1] - a[1]); approx(T.height(x, z), surveyed(x, z), .03001); assert.equal(T.walkHeight(x, z), T.height(x, z)); } });
test('the procedural west porch uses uploadable meshes, with its door aligned over the approach', () => { const local = H.createContext(); H.loadScripts(local, ['math', 'geometry', 'visibility', 'm2c1-runtime-site']);
const { LuceCourt: L, M } = local.YY, rows = new Float32Array(28); rows.set(M.identity()); rows[20] = 10; rows[21] = 144; for (const key of [...L.plinthKeys.keys(), 'v30-footprint-base-144']) {
const f = L.fit(key, rows); assert.ok(f.geometry.v instanceof Float32Array); assert.ok(f.geometry.v.length >= 24 && f.geometry.v.every(Number.isFinite)); assert.equal(f.data[21], 144); assert.equal(f.count, 1); }
const door = new Float32Array(rows); door.set(M.transform([-38.78, 8.56, -153.30])); assert.ok(L.fitFrame('v30-luce297-entry-box', door, 0)); assert.ok(door[12] < -43.8); approx(door[14], -155.09, .1);
const approach = L.approach(), portrait = L.approach(.46); assert.ok(approach.p[0] < door[12] - 7); assert.ok(portrait.p[0] < approach.p[0] - 3.9); approx(portrait.p[1], -155.29, .01); });
test('registered island soil normals follow the local TIN and preserve the original corner buffer', () => { const x = -74.625, z = -159.625, y = Y.Landscape42.elevation(x, z) + .04, dx = .002;
const orig = Float32Array.from([x, y, z, 0, 1, 0, 0, 0]), draw = T.metricDrawMesh({ v: orig }, 'island42-relief').v;
const slopeX = (T.height(x + dx, z) - T.height(x - dx, z)) / (2 * dx), slopeZ = (T.height(x, z + dx) - T.height(x, z - dx)) / (2 * dx);
assert.ok(Math.hypot(slopeX, slopeZ) > .001); approx(-draw[3] / draw[4], slopeX); approx(-draw[5] / draw[4], slopeZ); approx(Math.hypot(...draw.slice(3, 6)), 1); assert.deepEqual(Array.from(orig.slice(3, 6)), [0, 1, 0]); });
test('island soil weights interpolate across cells without introducing new corner seams', () => { T.configure(grid, {}, { origin: [-80, -165], step: 2, columns: 2, rows: 2, weights: '035c' }); try {
const v = Float32Array.from([-79, 3, -164, 0, 1, 0, 1, 0, -79, 3, -164, 0, 1, 0, 0, 1]); const draw = T.metricDrawMesh({ v }, 'island42-relief').v;
assert.deepEqual([...draw.slice(0, 8)], [...draw.slice(8)]); approx(draw[6], (0 + 3 + 5 + 12) / 60); assert.equal(draw[7], -16); const other = T.metricDrawMesh({ v }, 'xiaojing42-hill-pond-ground-cut-3').v;
assert.equal(other[6], 0); assert.equal(other[7], 0); assert.equal(v[6], 1); } finally { T.configure(grid); } });
test('every iron panel must use the static metric finish before corner UVs can be shared', () => { const a = new Float32Array(56), key = 'north336-rail-panel'; a[20] = a[48] = 29;
assert.ok(T.usesMetricCorners(key, a)); a[48] = 8; assert.equal(T.usesMetricCorners(key, a), false); a[48] = 29; a[50] = 1; assert.equal(T.metricRail(key, a), false); a[50] = 0;
assert.equal(T.metricRail('box', a), false); assert.equal(T.metricRail(key, a.subarray(1)), false); });
test('only complete bark records opt into the metric projection at every tree quality', () => { const B = Y.CanopyBranches, rows = new Float32Array(56), key = 'tree46-spreading-2-wood'; rows[20] = rows[48] = 6;
assert.ok(B.metricBark(key, rows)); assert.ok(B.metricBark('site-willow-1-wood', rows)); assert.equal(B.metricBark(key, rows.subarray(0, 45)), false); assert.equal(B.metricBark('tree46-spreading-2-light', rows), false);
rows[48] = 45; assert.equal(B.metricBark(key, rows), false); const tree = { v: new Float32Array(Y.Geo.box().v) }; for (const lod of [0, 1, 2]) { const authored = B.wood(key, tree, lod), draw = T.metricDrawMesh(authored);
assert.equal(draw.v.length, authored.v.length); assert.ok(authored.v.some((val, i) => i % 8 >= 6 && val !== 0)); assert.ok(draw.v.every((val, i) => i % 8 < 6 ? Object.is(val, authored.v[i]) : val === 0)); } });
test('five buttress terminal rings keep their junctions and follow the highest ground triangle under each ring', () => { const B = Y.CanopyBranches; H.loadScripts(c, ['m2c2-bake-water']);
const tree = Y.Trees46.geometry('broad', 2).wood, row = new Float32Array(28); row.set(Y.M.transform([-12, 0, -9], [12, 12, 12], .73)); row[20] = 6; row[21] = 850001;
const sampler = require('../tools/tree-root-support.cjs')(), rings = B.rootRings(tree, 0); assert.equal(rings.length, 5); sampler.register(row, rings, () => 0);
const face = new Y.Geo.Geometry(), height = (x, z) => .15 + .57 * (x + 12) - .30 * (z + 9); const vertices = [[-15, -12], [-9, -12], [-9, -6], [-15, -6]].map(([x, z]) => [x, height(x, z), z]); face.quad(...vertices);
const identity = new Float32Array(28); identity.set(Y.M.identity()); sampler.sample(identity, face); sampler.sample(identity, new Y.Geo.Geometry().quad(...vertices.map(([x, y, z]) => [x, y - .7, z])));
const fits = sampler.offsets(); assert.equal(fits.length, 1); Y.BarkSupport = { roots: fits, willowNormals: {} }; const bounds = Y.Visibility.prepare(row, tree); B.fitRoots(row, bounds); for (const [k, ring] of rings.entries()) {
const delta = k === 4 ? row[19] + 64 : row[24 + k]; const gap = Math.min(...ring.ring.map(([x, y, z]) => { const p = Y.M.apply(row, [x, y, z, 1]); return p[1] + delta - height(p[0], p[2]); })); assert.ok(gap >= -.0341 && gap <= .0181); }
for (const [level, g] of [tree, ...tree.qualityLods].entries()) { const draw = B.barkDrawMesh(g, level), slots = B.rootRings(g, level); assert.equal(slots.length, 5); for (const [k, slot] of slots.entries()) {
for (let j = 0; j < slot.count; j++) { const a = (slot.first + j) * 8; assert.equal(Math.round(draw.v[a + 6]), k + 1); assert.equal(draw.v[a + 7] > 0, j >= slot.sides * 6 || j % 6 === 2 || j % 6 >= 4); }
assert.equal(draw.v[(slot.first + slot.count - 1) * 8 + 7] > 0, true); }
assert.ok(draw.v[6] >= 16 && draw.v[6] < 21); assert.equal(draw.v.at(-2), 0); }
delete Y.BarkSupport; });
test('rotated vertical triangles clip both ends of their projected segment to the body height', () => { const a = [0, 0, 0], b = [0, 2, 0], c0 = [4, 4, 3]; for (const order of [[a, b, c0], [c0, b, a], [b, c0, a]]) {
const floor = []; floor.obstacles = order.flat(); T.registerDecks(floor); assert.equal(T.wallHits(2, 1.5, 2.05, 2.95, .14), true); assert.equal(T.wallHits(2, 1.5, .2, 1.6, .14), false);
assert.equal(T.wallHits(2.4, 1.8, 3.5, 3.7, .14), false); assert.equal(T.wallHits(2.4, 1.8, 3.15, 3.25, .14), true); assert.equal(T.wallHits(2.2, 1.25, 1, 3, .14), false); }
T.registerDecks([]); });
test('two entrance levels can share plan coordinates and the wall test follows the height of the body', () => { const patch = h => [0, h, 0, 2, h, 0, 0, h, 2], surface = [...patch(.12), ...patch(3.1)];
surface.obstacles = [...patch(2.86), 0, 0, 1, 2, 0, 1, 0, 2.4, 1, 2, 0, 1, 2, 2.4, 1, 0, 2.4, 1]; T.registerDecks(surface); approx(T.walkFloor(.4, .4), 3.1); approx(T.walkFloor(.4, .4, false, .38), .12);
assert.equal(T.wallHits(.4, .4, .35, 1.8, .22), false); assert.equal(T.wallHits(.4, .4, 2.80, 3.0, .14), true); assert.equal(T.wallHits(.4, .85, .35, 1.8, .22), true); assert.equal(T.wallHits(.4, .85, 3.4, 4.8, .22), false);
T.registerDecks([]); assert.equal(T.wallHits(.4, .85, .35, 1.8, .22), false); });
test('the dense floor index retains negative-cell boundaries, overlapping heights and slivers', () => { const faces = []; for (let j = 0; j < 60; j++) { const y = j * .05; faces.push(-3.9999998, y, -3, -1, y, -3, -1, y, -1); }
T.registerDecks(faces); approx(T.walkFloor(-2, -2), 2.95); approx(T.walkFloor(-2, -2, false, 1.01), 1); approx(T.walkFloor(-3, -3), 2.95); approx(T.walkFloor(-1, -1), 2.95); assert.equal(T.walkFloor(-3.9, -1.1), null); T.registerDecks([]);
});
test('courtyard support separates the basin, deck, open water and ordinary bridge ranges', () => { const tri = (x, y) => [x, y, 0, x + 2, y, 0, x, y, 2];
const surface = [...tri(10, .2), ...tri(0, -2.65), ...tri(0, 1.34), ...tri(3, -3.3), ...tri(3, -3.11)]; surface.crossingEnd = 0; surface.courts = [[195, 3, 9], [286, 9, 12], [-286, 12, 15]]; T.registerDecks(surface);
assert.equal(T.hasCourt(195), true); assert.equal(T.hasCourt(19), false); approx(T.courtFloor(195, .3, .3), 1.34); approx(T.courtFloor(195, .3, .3, -2.4), -2.65);
assert.equal(T.courtFloor(195, .3, .3, -3), null); assert.equal(T.courtFloor(286, 3.3, .3), null); assert.equal(T.walkFloor(.3, .3), null); assert.equal(T.walkFloor(.3, .3, true), null);
approx(T.walkFloor(10.3, .3), .2); T.registerDecks([]); assert.equal(T.hasCourt(195), false); });
test('a wall region decodes only when visited and adjacent regions retain independent walls', () => { const wall = x => [x, 0, 0, x, 2, 0, x, 0, 2]; let reads = 0;
const distant = wall(101), first = distant[0]; Object.defineProperty(distant, 0, { get() { reads++; return first; } });
const surface = []; surface.obstacles = { version: 2, regions: [{ owner: 195, bounds: [-.3, -.3, .3, 2.3], mesh: wall(0) }, { owner: 286, bounds: [100.7, -.3, 101.3, 2.3], mesh: distant }] }; T.registerDecks(surface);
assert.equal(T.hasWalkWalls(50, .4), false); assert.equal(reads, 0); assert.equal(T.wallHits(.11, .4, .2, 1.7, .22), true); assert.equal(reads, 0);
assert.equal(T.wallHits(101.1, .4, .2, 1.7, .22), true); const once = reads; assert.ok(once > 0); assert.equal(T.wallHits(101.1, .4, 2.2, 3.7, .22), false); assert.equal(reads, once);
T.registerDecks([]); assert.equal(T.hasWalkWalls(101, .4), false); });
test('the hotel stair meets its sloping rim and the two garden overflows keep continuous pools', () => { const bits = new Float32Array(28); bits.set(Y.M.identity()); bits[21] = 286;
const bank = new Y.Geo.Geometry(); bank.quad([57.2, -3.3, 101.6], [91.3, -3.3, 102.6], [91.3, .12, 102.6], [57.2, .12, 101.6]); const g = Y.SiteFabric.fitCourtyard('080-court-retaining-wall', bits, bank).geometry;
let landing = 0, crossing = 0; for (let i = 0; i < g.v.length; i += 24) { const x = [g.v[i], g.v[i + 8], g.v[i + 16]];
if (Math.min(...x) < 81 && Math.max(...x) > 81) { if (Math.min(g.v[i + 1], g.v[i + 9], g.v[i + 17]) < -.1) crossing++; else landing++; } }
assert.equal(crossing, 0); assert.equal(landing, 2); const pond = Y.Geo.ribbon([[35, 80], [42, 77], [48, 69], [48, 60], [46, 52], [44, 45], [48, 39], [55, 35], [58, 32]], 3.5, -3.11);
const water = Y.SiteFabric.fitCourtyard('080-garden-pool', bits, pond).geometry.v, levels = new Set(); let films = 0;
for (let i = 0; i < water.length; i += 24) { if (Math.abs(water[i + 4]) > .995) levels.add(water[i + 1].toFixed(2)); else films++; }
assert.deepEqual([...levels].sort(), ['-2.54', '-2.81', '-3.11']); assert.ok(films >= 12); });
test('only the three static Huaixin ceramic roofs share unused corner UVs', () => { const rows = new Float32Array(28); rows[20] = 25; rows[21] = 23;
for (const key of ['huaixin46-second-through-hall-roof', 'huaixin46-west-covered-gallery-roof', 'huaixin46-internal-low-links-roof']) { assert.equal(T.metricRoof(key, rows), true);
for (const [at, value] of [[20, 22], [21, 24], [22, 1]]) { const changed = rows.slice(); changed[at] = value; assert.equal(T.metricRoof(key, changed), false); }
assert.equal(T.metricRoof(key, new Float32Array(56)), false); }
assert.equal(T.metricRoof('huaixin46-second-through-hall-wall', rows), false); });
test('the east lakeside road and its verge meet the registered ground returns across the width of the asphalt', () => {
const survey = H.readJSON('data/boya-road-survey.json'), road = H.readJSON('data/campus.json').features.find(f => f.properties.pickId === 33); const target = survey.laser.find(r => r.role === 'road-fit').egm2008;
for (const row of survey.laser) approx(grid.datum + T.height(row.x, row.z) + (row.surfaceOffset ?? .12), row.egm2008, .055); for (const [i, a] of road.geometry.coordinates.slice(0, -1).entries()) {
const b = road.geometry.coordinates[i + 1], length = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let j = 0; j < length; j++) {
const u = j / length, x = a[0] + u * (b[0] - a[0]), z = a[1] + u * (b[1] - a[1]); if (z < -120 || z > -47) continue;
for (const side of [-1.65, 0, 1.65]) approx(T.height(x - side * (b[1] - a[1]) / length, z + side * (b[0] - a[0]) / length) + .12 + grid.datum, target, .055); } }
const plaza = survey.aerial.pavement.find(r => r.surface === 'plaza'); approx(grid.datum + T.height(...plaza.xzMedian) + .14, target + .30, .05); approx(T.height(90, -76), -1.13); approx(T.objectHeight(96, 152.42, -71.40), 4.52); });
test('the earthen shoulder lights continuously across a shared grade edge while the paved surface keeps its face normals', () => { const local = H.createContext(); H.loadScripts(local, ['data', 'math', 'geometry', 'm2c1-runtime-core']);
const t = local.YY.CampusTerrain, x = 146, z = -75; t.configure({ version: 1, anchors: [], vertices: [x, z, 0, x + 8, z, 0, x, z + 8, 0, x + 8, z + 8, 400], triangles: [0, 1, 2, 2, 1, 3] });
const v = (xx, zz) => [xx, 0, zz, 0, 1, 0, 0, 0], p = v(x + 4, z + 4); const g = { v: new Float32Array([...p, ...v(x + 2, z + 3), ...v(x + 3, z + 2), ...p, ...v(x + 6, z + 5), ...v(x + 5, z + 6)]) };
const earth = t.warp('mapped-green', g).v, paving = t.warp('roads-pond', g).v, normals = []; assert.equal(earth.length, paving.length);
for (let k = 0; k < earth.length; k += 8) { assert.deepEqual(Array.from(earth.slice(k, k + 3)), Array.from(paving.slice(k, k + 3))); if (earth[k] === p[0] && earth[k + 2] === p[2]) normals.push(k); }
assert.equal(normals.length, 2); const [i, j] = normals; assert.deepEqual(Array.from(earth.slice(i + 3, i + 6)), Array.from(earth.slice(j + 3, j + 6)));
assert.ok(Math.abs(paving[i + 3] - paving[j + 3]) > .2); approx(Math.hypot(...earth.slice(i + 3, i + 6)), 1); });
test('the passage west of Residence 23 fits one pass and retains the independent date and footing checks', () => {
const survey = H.readJSON('data/campus-laser-controls.json').courierPassage, expected = { fit: .524, 'segment-check': .725, 'short-check': .401, 'date-check': .703 };
assert.equal(survey.passes.length, 2); assert.notEqual(survey.passes[0].granule, survey.passes[1].granule); assert.notEqual(survey.passes[0].beam, survey.passes[1].beam);
assert.ok(survey.passes[1].observations.every(o => o.role === 'date-check')); for (const pass of survey.passes) for (const { role, points } of pass.observations) {
const errors = points.map(([x, z, h, index]) => h - grid.datum - T.height(x, z) - survey.surfaces[index].offset).sort((a, b) => a - b); approx((errors[(errors.length - 1) >> 1] + errors[errors.length >> 1]) / 2, expected[role], .015); }
for (const [id, x, z, clearance] of [[11, 83.43268, 668.95739, -.0465855], [12, 86.2461, 737.6424, -.0052962], [14, 54.49233, 690.32899, -.0476557], [83, 5.51879, 684.28375, -.03884], [760, 124.391, 747.262, -.0216151]]) {
approx(T.objectHeight(id, x, z) - T.height(x, z), clearance, .00005); }
for (const [x, z, h] of [[117.941, 733.087, 4.77289724], [133.24, 734.64, 4.78288571], [110.49, 741.79, 4.77118571]]) approx(T.height(x, z), h, .00005); approx(T.height(35, 754), 4.751583, .00005); });
test('Hospital service road and rail verge follow ground returns between two fixed aprons', () => { const survey = H.readJSON('data/campus-laser-controls.json').hospitalServiceRoad;
assert.deepEqual(survey.passes.map(v => [v.granule.slice(6, 14), v.beam, v.observations[0].role, v.observations[0].points.length]), [['20230705', 'gt1l', 'fit', 7], ['20251229', 'gt1l', 'date-check', 10]]);
for (const [i, v] of survey.passes.entries()) { const rec = v.observations[0]; assert.equal(rec.extentSegment, 779875);
const errors = rec.points.map(([x, z, h, surf]) => h - grid.datum - T.height(x, z) - survey.surfaces[surf].offset).sort((a, b) => a - b); approx((errors[(errors.length - 1) >> 1] + errors[errors.length >> 1]) / 2, [.2563, .2858][i], .012);
}
for (const [x, z, h] of [[313.06, -409.42, .8337167], [343.39, -418, .7678557], [317.36293, -428.97061, .7331474], [310, -438, .7134821], [342.17, -421.509, .7662794]]) approx(T.height(x, z), h, .00005);
const road = Y.CAMPUS.features.find(f => f.properties.pickId === 197), [a, b] = road.geometry.coordinates.slice(7, 9); const len = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / len, tz = (b[1] - a[1]) / len;
const foot = (s, n) => T.height(a[0] + s * tx - n * tz, a[1] + s * tz + n * tx); for (let s = .25; s < len; s += .25) for (let n = -2; n < 2; n += .25) {
assert(Math.abs(foot(s, n) - foot(s, n + .25)) < .25 * .031); assert(Math.abs(foot(s, n) - foot(s - .25, n)) < .25 * .026); } });
test('Southeast Gate junction fits the southern track and preserves the Science 5 apron', () => { const survey = H.readJSON('data/campus-laser-controls.json').southeastJunction;
assert.deepEqual(survey.observations.map(v => [v.role, v.extentSegment, v.points.length]), [['fit', 221887, 5], ['along-track-check', 221888, 5]]); for (const [i, v] of survey.observations.entries()) {
const errors = v.points.map(([x, z, h, layer]) => h - grid.datum - T.height(x, z) - survey.surfaces[layer].offset); approx(errors.sort((a, b) => a - b)[2], [.62072, .48015][i], .002); }
for (const [x, z, h] of [[411.24, 373.657, 4.40438], [418.658, 380.937, 4.4198433], [405.1, 391.11, 4.46], [464.315, 355.599, 4.1670065]]) approx(T.height(x, z), h, .00005);
for (const x of [414, 416, 418, 420, 422, 424]) assert(T.height(x, 356) < T.height(x, 368) && T.height(x, 368) < T.height(x, 375)); });
test('Xiaoping grants water clearance only on its original two-metre slab', () => { H.loadScripts(c, ['m2c2-bake-late']); const W = Y.Water280, [a, b] = W.bridge.geometry.coordinates, length = Math.hypot(b[0] - a[0], b[1] - a[1]);
const dx = (b[0] - a[0]) / length, dz = (b[1] - a[1]) / length, point = (s, side) => [a[0] + dx * s - dz * side, a[1] + dz * s + dx * side];
const rims = W.features.flatMap(f => f.geometry.coordinates[0]), xs = rims.map(p => p[0]), zs = rims.map(p => p[1]); const x0 = Math.min(...xs) - 1, x1 = Math.max(...xs) + 1, z0 = Math.min(...zs) - 1, z1 = Math.max(...zs) + 1;
W.descriptors[0].begin(); W.descriptors[0].observe(new Y.Geo.Geometry().quad([x0, 0, z0], [x0, 0, z1], [x1, 0, z1], [x1, 0, z0])); W.render(W.features[0], () => {}); W.renderRoad(W.bridge); const selected = [], crossing = [];
W.finish((key, g) => { if (!T.deckTop(key)) return; selected.push(key); for (let k = 0; k < g.v.length; k += 8) crossing.push(g.v[k], g.v[k + 1], g.v[k + 2]); });
assert.deepEqual(selected, ['water280-flat-bridge-top']); assert.equal(T.deckTop('water280-flat-bridge-under'), false);
const paths = Y.CAMPUS.features.filter(f => [281, 297].includes(f.properties.pickId)), mesh = crossing.slice(); mesh.crossingEnd = crossing.length / 3;
for (const f of paths) { const g = Y.Geo.ribbon(f.geometry.coordinates, f.properties.width, .12); for (let i = 0; i < g.v.length; i += 8) mesh.push(...g.v.slice(i, i + 3)); }
T.registerDecks(mesh); try { for (const side of [-.68, 0, .68]) for (let s = .01; s < length; s += .21) approx(T.walkFloor(...point(s, side), true), W.H.deck);
for (const side of [-1.01, 1.01]) assert.equal(T.walkFloor(...point(length / 2, side), true), null); for (const s of [-.12, length + .12]) { approx(T.walkFloor(...point(s, 0)), .12); assert.equal(T.walkFloor(...point(s, 0), true), null); }
} finally { T.registerDecks([]); } });
test('Xiaoping east paving fills only its dry outside corner and meets its existing slab', () => { const road = Y.CAMPUS.features.find(f => f.properties.pickId === 281), bridge = Y.CAMPUS.features.find(f => f.properties.pickId === 298);
const lake = Y.CAMPUS.features.filter(f => [35, 280].includes(f.properties.pickId)); const [a, b] = bridge.geometry.coordinates, from = road.geometry.coordinates.at(-2);
const norm = (p, q) => { const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz); return [-dz / l, dx / l]; }; const roadNormal = norm(from, a), boardNormal = norm(a, b), deck = .12 + T.objectHeight(298, 0, 0);
const roadTip = a.map((v, i) => v + roadNormal[i]), boardTip = a.map((v, i) => v + boardNormal[i]); const g = T.warp('footpaths-pond-ground-cut-6', Y.Geo.ribbon(road.geometry.coordinates, road.properties.width, .12));
const vertices = [0, 8, 16].map(off => [...g.v.slice(g.v.length - 24 + off, g.v.length - 21 + off)]); for (const [i, p] of [a, roadTip, boardTip].entries()) {
approx(vertices[i][0], p[0], .00003); approx(vertices[i][1], deck); approx(vertices[i][2], p[1], .00003); assert.ok(lake.every(f => !Y.Footprints.inside(p, f.geometry))); }
const floors = []; for (let i = 0; i < g.v.length; i += 8) floors.push(...g.v.slice(i, i + 3)); floors.crossingEnd = 0; T.registerDecks(floors); try { for (let t = .01; t < 1; t += .005) for (const side of [.02, .35, .60, .75, .95]) {
const p = a.map((v, i) => v + side * (t * roadNormal[i] + (1 - t) * boardNormal[i])); approx(T.walkFloor(...p), deck); assert.equal(T.walkFloor(...p, true), null); }
assert.equal(T.walkFloor(a[0] + .1 * boardNormal[1] - .7 * boardNormal[0], a[1] - .1 * boardNormal[0] - .7 * boardNormal[1]), null); } finally { T.registerDecks([]); } });
test('Kexue Road follows the screened cross-track photons between two unchanged classroom aprons', () => { const survey = H.readJSON('data/campus-laser-controls.json').scienceRoad;
assert.deepEqual(survey.observations.map(r => [r.extentSegment, r.role, r.points.length]), [[779903, 'fit', 5], [779904, 'along-track-check', 7]]);
const errors = survey.observations.map(r => r.points.map(([x, z, h, layer]) => h - grid.datum - T.height(x, z) - survey.surfaces[layer].offset).sort((a, b) => a - b)); approx(errors[0][2], .173, .008); approx(errors[1][3], -.020, .008);
for (const [x, z, h] of [[255.588852, 123.517222, 2.460], [257.297961, 157.437715, 3.248445], [226.698117, 144.596055, 2.859261], [286.605193, 141.258063, 2.841720]]) approx(T.height(x, z), h, .00005);
const centre = [256.651655, 142.927059], dir = [.99845127, -.05563321], height = (s, n) => T.height(centre[0] + s * dir[0] - n * dir[1], centre[1] + s * dir[1] + n * dir[0]);
for (let s = -25; s < 25; s += .5) for (let n = -2.5; n < 2.5; n += .5) { assert(Math.abs(height(s + .5, n) - height(s, n)) < .5 * .054); assert(Math.abs(height(s, n + .5) - height(s, n)) < .5 * .042); } });
test('small floating buttress caps meet planted soil at all three qualities and skip hard surfaces', () => { const makeSampler = require('../tools/tree-root-support.cjs');
const local = H.createContext(); H.loadScripts(local, ['math', 'geometry', 'models', 'm2c2-bake-water', 'm2c1-runtime-core']); const { M, Geo, Trees46, CanopyBranches: B } = local.YY;
const tree = Trees46.geometry('broad', 1).wood, rings = [tree, ...tree.qualityLods].map((g, k) => B.rootRings(g, k)); const row = new Float32Array(28); row.set(M.transform([0, 0, 0], [11, 11, 11], 0)); row[21] = 850530;
const soil = new Float32Array(28); soil.set(M.identity()); const plane = y => new Geo.Geometry().quad([-3, y, -3], [-3, y, 3], [3, y, 3], [3, y, -3]); function solve(key, mat, guard) {
const s = makeSampler(); s.register(row, rings[0], () => 0, [], rings.slice(1)); soil[20] = mat; s.sample(soil, plane(.040), key); if (guard) s.sample(soil, plane(.045), 'site-island-outcrop-0'); return s.offsets(); }
const [result] = solve('island42-relief', 0, false); for (const [i, mm] of result.slice(1).entries()) for (const tier of rings) { const gap = Math.min(...tier[i].ring.map(p => p[1] * 11 - .040));
assert.ok(gap > .001 && mm < 0 && gap + mm / 1000 < -.005 && gap + mm / 1000 >= -.018); }
assert.equal(solve('footpaths-pond-ground-cut-6', 7, false).length, 0); assert.equal(solve('island42-relief', 7, false).length, 0); assert.equal(solve('island42-relief', 0, true).length, 0);
const touching = makeSampler(); touching.register(row, rings[0], () => 0, [], rings.slice(1)); soil[20] = 0; touching.sample(soil, plane(.069), 'island42-relief'); assert.equal(touching.offsets().length, 0); });
test('Weixiu pond backing clears both bridge channels while the west plate keeps its surrounding datum', () => { const key = 'weixiu-west-ground-plate', g = Y.Geo.box(), input = new Float32Array(56);
input.set(Y.M.transform([-887.5, -1.1, -170], [745, 1.8, 620], 0), 28); input.set([13, 999999, 0, 0], 48); input.set([0, 0, 1, 1], 52); input[21] = 866; assert.equal(T.westPlateRow(input), 28);
const kept = Y.SiteFabric.fitCourtyard('box', input, g); assert.equal(kept.count, 1); assert.deepEqual(kept.data, input.slice(0, 28)); let count = 0; T.emitWestPlate({ add(k, geom, m, col, meta) {
assert.equal(k, key); assert.equal(col, '#e2e3d8'); assert.equal(meta[1], 999999); count++; const output = T.warp(k, geom), row = input.slice(28), sp = Y.Visibility.prepare(row, output);
assert.ok(output.v instanceof Float32Array); assert.equal(Buffer.from(output.v.buffer, output.v.byteOffset, output.v.byteLength).length, output.v.length * 4);
T.place(k, row, sp, output, true); assert.deepEqual(sp, Y.Visibility.prepare(row, output));
const surface = []; for (let i = 0; i < output.v.length; i += 24) if (output.v[i + 4] > .999) surface.push([0, 8, 16].map(j => Y.M.apply(row, [...output.v.slice(i + j, i + j + 3), 1])));
const hAt = (x, z) => { for (const [a, b, c0] of surface) { const bx = b[0] - a[0], bz = b[2] - a[2], cx = c0[0] - a[0], cz = c0[2] - a[2], det = bx * cz - bz * cx; if (Math.abs(det) < 1e-12) continue; const u = ((x - a[0]) * cz - (z - a[2]) * cx) / det, v = (bx * (z - a[2]) - bz * (x - a[0])) / det; if (u >= 0 && v >= 0 && u + v <= 1) return a[1]; } return NaN; };
for (const [x, z] of [[-600, -265], [-541, -199], [-590, -248]]) approx(hAt(x, z), -.20); for (const [x, z] of [[-1230, -378], [-700, -280], [-518, 44]]) approx(hAt(x, z), T.height(-887.5, -170) - .20); } }, input); assert.equal(count, 1);
const pond = Y.CAMPUS.features.find(f => f.properties.pickId === 866), source = Y.Footprints.surface(pond.geometry, -.2);
const patch = Y.Footprints.surface({ type: 'Polygon', coordinates: [[[-545, -260], [-510, -260], [-510, -160], [-545, -160], [-545, -260]]] }, -.2);
const east = T.warp('ground-plate-0-top-pond-ground-cut-0', patch); assert.ok(east.v.length && source.v.length); for (let i = 0; i < east.v.length; i += 24) {
const centre = [(east.v[i] + east.v[i + 8] + east.v[i + 16]) / 3, (east.v[i + 2] + east.v[i + 10] + east.v[i + 18]) / 3]; assert.ok(!Y.Footprints.insideRing(centre, pond.geometry.coordinates[0])); } });
test('Laozi shares one photographed west-wall placement across the plinth, pick shape and culling', () => { const local = H.createContext(); H.loadScripts(local, ['data', 'math', 'geometry', 'footprints', 'visibility']);
const y = local.YY, feature = y.CAMPUS.features.find(f => f.properties.pickId === 1116), original = Array.from(feature.properties.centre); H.loadScripts(local, ['m2c1-runtime-core']);
const terrain = y.CampusTerrain, mesh = { v: new Float32Array([-0.5, 0, -0.5, 0, 1, 0, 0, 0, .5, 1, .5, 0, 1, 0, 1, 1]) }; terrain.configure(grid);
const trials = [1116, 1104].flatMap(id => [1.62, 0, 0, 0, 0, .16, 0, 0, 0, 0, 1.35, 0, original[0], .18, original[1], 1, 1, 1, 1, 1, 10, id, 0, 0, 0, 0, 1, 1]);
function apply() { const data = new Float32Array(trials), spatial = y.Visibility.prepare(data, mesh); terrain.place('box', data, spatial, mesh, false); return { data, spatial }; }
const savedLaozi = y.LaoziWestGate; delete y.LaoziWestGate; const old = apply(); y.LaoziWestGate = savedLaozi; const placed = apply(), p = feature.properties; assert.deepEqual(Array.from(p.centre), [366.258, 479.078]);
assert(p.westRoadView.landscape.p[0] < p.centre[0] && p.westRoadView.portrait.p[0] < p.centre[0]); assert.deepEqual(Array.from(p.westRoadView.portrait.p), [348.168, 487]); assert(Math.abs(p.westRoadView.portrait.yaw - 1.078509) < 1e-6);
assert(p.focusObservation46.bounds[2] < 475.564 && p.focusObservation46.bounds[5] > p.centre[1]); assert(y.Footprints.inside(p.centre, feature.geometry) && !y.Footprints.inside(original, feature.geometry));
approx(placed.data[12], p.centre[0]); approx(placed.data[14], p.centre[1]); approx(placed.data[13] - placed.data[5] / 2, terrain.objectHeight(1116, ...p.centre)); approx(p.height, 3.58); approx(p.width, 1.35); approx(placed.data[5], 1.18);
approx(Math.hypot(placed.data[0], placed.data[2]), 1.35); approx(Math.hypot(placed.data[8], placed.data[10]), .78); assert(placed.data[8] < -.77); assert.deepEqual(Array.from(placed.data.slice(28)), Array.from(old.data.slice(28)));
assert.deepEqual(Array.from(placed.spatial.slice(5)), Array.from(old.spatial.slice(5))); assert.deepEqual(Array.from(placed.spatial.slice(0, 5)), Array.from(y.Visibility.prepare(placed.data, mesh).slice(0, 5)));
assert(p.bounds[0] < p.centre[0] && p.bounds[2] > p.centre[0]); assert(Math.hypot(p.walkApproach.p[0] - p.centre[0], p.walkApproach.p[1] - p.centre[1]) > 3); });
test('west-road statue removes only the historic cylindrical tier and its label', () => { const rows = new Float32Array(3 * 28), bounds = new Float32Array(3 * 5);
for (let i = 0; i < 3; i++) { rows[i * 28 + 21] = [1115, 1116, 1117][i]; bounds[i * 5] = i + 3; }
for (const key of ['plane', 'cyl32_1']) { const fit = Y.SiteFabric.filterPosts(key, rows, bounds); assert.equal(fit.count, 2); assert.deepEqual([...fit.data], [...rows.slice(0, 28), ...rows.slice(56)]);
assert.deepEqual([...fit.spatial], [...bounds.slice(0, 5), ...bounds.slice(10)]); assert.equal(Y.SiteFabric.filterPosts(key, fit.data, fit.spatial), null); }
assert.equal(Y.SiteFabric.filterPosts('sphereSmooth', rows, bounds), null); });
test('the Wusi track apron retains its ordered vertices in the native relief bake', () => { for (const key of ['site-walk-wusi-track-apron', 'site-walk-wusi-track-insets']) {
const expected = new Float32Array(Y.WusiTrackApron.surface(key, T.objectHeight).v), { v, detailWidth } = T.warp(key, { v: expected }); assert.ok(v instanceof Float32Array); assert.equal(detailWidth, 0); assert.ok(expected.length > 0);
assert.deepEqual(Buffer.from(v.buffer, v.byteOffset, v.byteLength), Buffer.from(expected.buffer)); } });
test('Zhihua east terraces occupy opposite ends of the uninterrupted lawn', () => { const zSite = Y.ZhihuaEastCourt; const surface = (key, u, v) => { const point = zSite.world(u, v), mesh = T.warp(key, { v: [] }).v, hits = [];
for (let i = 0; i < mesh.length; i += 24) { const [a, b, d] = [i, i + 8, i + 16].map(k => Array.from(mesh.slice(k, k + 3)));
const ax = b[0] - a[0], az = b[2] - a[2], bx = d[0] - a[0], bz = d[2] - a[2], det = ax * bz - az * bx; if (det >= -1e-8) continue; const x = point[0] - a[0], z = point[1] - a[2], s = (x * bz - z * bx) / det, t = (ax * z - az * x) / det;
if (s >= 0 && t >= 0 && s + t <= 1) hits.push(a[1] + s * (b[1] - a[1]) + t * (d[1] - a[1]) - T.height(...point)); }
return hits.length ? Math.max(...hits) : null; }; assert.equal(surface('zh38-east-deck', 35, -2.1), null); approx(surface('zh38-east-lawn', 35, -2.1), .061, .014); for (const [u, v] of [[32, -14.1], [35, 3.2]]) {
assert.equal(surface('zh38-east-lawn', u, v), null); const top = surface('zh38-east-deck', u, v); assert(top > .035 && top < .10); }
for (const [key, u, v] of [['zh38-east-low-retaining-wall', 29.22, 3], ['zhihua187-timber-seats', 37.44, -15.3], ['zhihua187-timber-seats', 33.4, 6.8]]) approx(surface(key, u, v), .515, .018);
assert.equal(surface('zh38-east-low-retaining-wall', 31.25, -17.8), null); assert.equal(surface('zh38-east-hedge', 31.25, -18.7), null); const soil = 'zhihua187-planted-soil', hedge = T.warp('zh38-east-hedge', { v: [] }).v;
assert.equal(surface(soil, 39.5, 8.8), null); assert.equal(surface(soil, 34, 8.75), null); approx(surface(soil, 35.32, 7.52), .094, .014); approx(surface(soil, 28.43, -17.71), .375, .014); const peaks = [0, 0], types = new Set();
for (let i = 0; i < hedge.length; i += 8) { const [u, v] = zSite.local(hedge[i], hedge[i + 2]), uv = hedge[i + 7]; types.add(uv < 0 ? 'stem' : 'cutout');
if (v > 7.15 && v < 7.94) { const y = hedge[i + 1] - T.height(hedge[i], hedge[i + 2]); if (u > 35.12 && u < 35.59) peaks[0] = Math.max(peaks[0], y); if (u > 32.3 && u < 33.8) peaks[1] = Math.max(peaks[1], y); } }
assert.deepEqual([...types].sort(), ['cutout', 'stem']); assert(peaks[0] > .12 && peaks[0] < .32 && peaks[1] > .47);
for (const [key, count] of [['zh38-east-lawn', 2], ['zh38-east-deck', 1], ['zh38-east-path', 2], ['zh38-east-low-retaining-wall', 2], ['zh38-east-hedge', 2]]) {
const rows = new Float32Array(count * 28); for (let i = 0; i < count; i++) rows[i * 28 + 21] = 187;
const fitted = zSite.fit(key, rows); assert.equal(fitted.count, 1); assert.equal(fitted.data[21], 187); assert.equal(fitted.spatial.length, 5); rows[21] = 189; assert.throws(() => zSite.fit(key, rows), /Unexpected Zhihua/); } }); }
// --- mapped-stair-geometry ---
{ const ctx = H.createContext(); H.loadScripts(ctx, ['data', 'math', 'geometry', 'models', 'footprints', 'architecture-v30', 'landscape-v42', 'site-fabric', 'm2c1-runtime-core']);
const Y = ctx.YY, site = H.readJSON('data/site-survey.json'), T = Y.CampusTerrain; for (const k of Object.keys(Y)) {
if (!['CAMPUS', 'M', 'Geo', 'Footprints', 'CampusTerrain', 'Landscape42', 'Builder', 'Architecture30', 'Visibility', 'SiteFabric'].includes(k)) delete Y[k]; }
T.configure(H.readJSON('data/campus-relief.json')); Y.SiteFabric.configure(site, {}, []); const grade = (x, z) => Y.Landscape42.walkElevation(x, z) + T.height(x, z); const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, `${a} vs ${b}`);
const faces = v => { const q = []; for (let i = 0; i < v.length; i += 48) q.push([0, 8, 16, 40].map(k => v.slice(i + k, i + k + 8))); return q; };
test('mapped stair nosings face the descending side and do not alter the fitted tread levels', () => { let descending = 0, rising = 0; for (const [i, [id, , line]] of site.stepRuns.entries()) {
const mesh = Y.SiteFabric.gradedSteps('site-steps-' + i, T.height); if (!mesh) continue; const quads = faces(mesh.v);
for (const q of quads.filter(q => Math.abs(q[0][4]) < .01)) for (const p of q) assert.equal(p[7], p[1] === Math.max(...q.map(v => v[1])) ? 0 : 1); const tops = quads.filter(q => q[0][4] > .99); let index = 0;
for (let k = 1; k < line.length; k++) { const a = line[k - 1], b = line[k], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), count = Math.max(1, Math.round(len / (id === 438 ? .60 : .34)));
const endFit = Y.SiteFabric.stairStreetEnd(id), stop = endFit ? endFit.stop - 1 : count; for (let j = 0; j < stop; j++) {
const q = tops[index++], start = grade(a[0] + dx * j / count, a[1] + dz * j / count), end = grade(a[0] + dx * (j + 1) / count, a[1] + dz * (j + 1) / count); for (const p of q) close(p[1], Math.max(start, end) + .139);
if (Math.abs(end - start) < 1e-9) continue; const edge = q.filter(p => p[7] === 0); assert.equal(edge.length, 2); const t = end < start ? (j + 1) / count : j / count;
close((edge[0][0] + edge[1][0]) / 2, a[0] + t * dx); close((edge[0][2] + edge[1][2]) / 2, a[1] + t * dz); if (end < start) descending++; else rising++; } }
assert.equal(index, tops.length - (Y.SiteFabric.stairStreetEnd(id) ? 8 : 0)); }
assert.ok(descending > 100 && rising > 100); });
test('both outside edges and the walking floor meet at the 28-degree turn west of Lui Che Woo Building', () => { const i = site.stepRuns.findIndex(run => run[0] === 518), [, width, [a, b, c]] = site.stepRuns[i];
const len = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]), unit = (p, q) => [(q[0] - p[0]) / len(p, q), (q[1] - p[1]) / len(p, q)];
const prev = unit(a, b), next = unit(b, c), dot = prev[0] * next[0] + prev[1] * next[1], half = width / 2 - .035; const miter = [-(prev[1] + next[1]) * half / (1 + dot), (prev[0] + next[0]) * half / (1 + dot)];
const tops = faces(Y.SiteFabric.gradedSteps('site-steps-' + i, T.height).v).filter(q => q[0][4] > .99), joint = Math.round(len(a, b) / .34); for (const sign of [-1, 1]) { const x = b[0] + sign * miter[0], z = b[1] + sign * miter[1];
for (const q of [tops[joint - 1], tops[joint]]) assert.ok(q.some(v => Math.hypot(v[0] - x, v[2] - z) < 1e-7)); }
for (let j = -19; j <= 19; j++) { const lateral = j / 20; for (const [q, d, sign] of [[tops[joint - 1], prev, -1], [tops[joint], next, 1]]) {
close(Y.SiteFabric.treadHeight(b[0] + lateral * miter[0] + sign * .012 * d[0], b[1] + lateral * miter[1] + sign * .012 * d[1]), q[0][1]); } } });
test('the three backed flights keep their shoulders outside the level tread edges', () => {
const area = mesh => { let sum = 0; for (let i = 0; i < mesh.v.length; i += 24) { const v = mesh.v; sum += Math.abs((v[i + 8] - v[i]) * (v[i + 18] - v[i + 2]) - (v[i + 10] - v[i + 2]) * (v[i + 16] - v[i])) / 2; } return sum; };
for (const id of [581, 582, 590]) { const f = Y.CAMPUS.features.find(f => f.properties.pickId === id), [a, b] = f.geometry.coordinates;
const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), width = f.properties.width, key = 'footpaths-pond-ground-cut-6'; const sides = T.warp(key, Y.Geo.ribbon([a, b], width, .12)), tris = sides.v;
assert.ok(Math.abs(area(sides) - .07 * len) < .002); for (let i = 0; i < tris.length; i += 24) { const offsets = [0, 8, 16].map(j => (-dz * (tris[i + j] - a[0]) + dx * (tris[i + j + 2] - a[1])) / len);
assert.ok(offsets.every(x => x >= width / 2 - .0351) || offsets.every(x => x <= -width / 2 + .0351)); }
assert.ok(Math.abs(area(T.warp(key, Y.Geo.ribbon([a, b], width, .42))) - width * len) < .002); } });
test('the Faculty Club sidewalk opens onto the tread edge and the mapped upper-level bridge keeps its landing', () => { const feature = id => Y.CAMPUS.features.find(f => f.properties.pickId === id);
const mesh = id => { const f = feature(id); return T.warp('footpaths-pond-ground-cut-6', Y.Geo.ribbon(f.geometry.coordinates, f.properties.width, .12)); }; const covers = (g, x, z) => { for (let i = 0; i < g.v.length; i += 24) {
const v = g.v, dx = v[i + 8] - v[i], dz = v[i + 10] - v[i + 2], ex = v[i + 16] - v[i], ez = v[i + 18] - v[i + 2], det = dx * ez - dz * ex; if (Math.abs(det) < 1e-8) continue;
const px = x - v[i], pz = z - v[i + 2], u = (px * ez - pz * ex) / det, w = (dx * pz - dz * px) / det; if (u >= 0 && w >= 0 && u + w <= 1) return true; }
return false; }; const [x, z] = feature(704).geometry.coordinates[0], sidewalk = mesh(551);
assert.equal(covers(sidewalk, x + .40, z + .60), false); assert.equal(covers(sidewalk, x - .40, z + .60), true); assert.equal(covers(sidewalk, x + .40, z + 1.20), true);
const bridge = feature(583), [bx, bz] = bridge.geometry.coordinates[0]; assert.equal(bridge.properties.tags.layer, '1'); assert.equal(covers(mesh(583), bx - .40, bz + .50), true); });
test('five mapped stairs meet their paving before the street edge and give the full carriageway to traffic', () => { const key = 'footpaths-pond-ground-cut-6'; const height = (mesh, x, z) => { let top = null;
for (let i = 0; i < mesh.v.length; i += 24) { const v = mesh.v, dx = v[i + 8] - v[i], dz = v[i + 10] - v[i + 2], ex = v[i + 16] - v[i], ez = v[i + 18] - v[i + 2], det = dx * ez - dz * ex; if (Math.abs(det) < 1e-8) continue;
const px = x - v[i], pz = z - v[i + 2], u = (px * ez - pz * ex) / det, w = (dx * pz - dz * px) / det;
if (u >= -1e-6 && w >= -1e-6 && u + w <= 1.000001) top = Math.max(top ?? -Infinity, v[i + 1] + u * (v[i + 9] - v[i + 1]) + w * (v[i + 17] - v[i + 1])); }
return top; }; for (const [id, roadId] of [[506, 205], [513, 77], [621, 77], [704, 27], [714, 158]]) { const get = k => Y.CAMPUS.features.find(f => f.properties.pickId === k), f = get(id), road = get(roadId);
const index = site.stepRuns.findIndex(r => r[0] === id), [a, b] = site.stepRuns[index][2];
const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len, point = (s, w) => [a[0] + ux * s - uz * w, a[1] + uz * s + ux * w]; const step = Y.SiteFabric.gradedSteps('site-steps-' + index, T.height);
const pth = T.warp(key, Y.Geo.ribbon(f.geometry.coordinates, f.properties.width, .12)); const street = T.warp('roads-pond-ground-cut-5', Y.Geo.ribbon(road.geometry.coordinates, road.properties.width, .12));
const total = Math.round(len / .34), end = Y.SiteFabric.stairStreetEnd(id).stop * len / total; for (const w of [-.94, -.64, -.3, 0, .3, .64, .94]) {
assert.ok(Math.abs(height(step, ...point(end - .0001, w)) - height(pth, ...point(end + .0001, w))) < .0015); let previous = null; for (let s = end + .002; s < len; s += .021) {
const q = point(s, w), roadH = height(street, ...q), walkH = height(pth, ...q); assert.equal(height(step, ...q), null); assert.equal(roadH !== null, walkH === null);
const now = roadH ?? walkH; if (previous !== null) assert.ok(Math.abs(now - previous) < .006); previous = now; } }
if (id === 704) for (const w of [-.999, -.98, .98, .999]) { const q = point(end - .70, w); assert.notEqual(height(step, ...q), null); assert.equal(height(pth, ...q), null); } } }); }
// --- paving-overlap & road-surface-materials & sculpted-ground-walk ---
{ const c = H.createContext(); H.loadScripts(c, ['data', 'math', 'geometry', 'm2c1-runtime-core']); const Y = c.YY, terrain = Y.CampusTerrain, { trimAsphalt } = terrain; for (const k of Object.keys(Y)) {
if (!['CAMPUS', 'M', 'Geo', 'Footprints', 'CampusTerrain', 'Landscape42', 'Builder', 'Architecture30', 'Visibility'].includes(k)) delete Y[k]; }
terrain.configure(H.readJSON('data/campus-relief.json')); const mesh = (...points) => ({ v: Float32Array.from(points.flatMap(([x, z, y = 0]) => [x, y, z, 0, 1, 0, 2 * x + z, z - x])), detailWidth: 5 });
const triangles = geometry => { const v = geometry.v, f = []; for (let i = 0; i < v.length; i += 24) f.push([v.slice(i, i + 8), v.slice(i + 8, i + 16), v.slice(i + 16, i + 24)]); return f; };
const triArea = ([a, b, c0]) => ((b[0] - a[0]) * (c0[2] - a[2]) - (b[2] - a[2]) * (c0[0] - a[0])) / 2;
test('stone spanning a grid boundary cuts its footprint once, regardless of face winding', () => { const road = mesh([10, 0], [18, 0], [10, 8]), square = [[11, 1], [13, 1], [13, 3], [11, 3]];
for (const indices of [[0, 1, 2, 0, 2, 3], [2, 1, 0, 3, 2, 0]]) { const stone = mesh(...indices.map(i => square[i])), fitted = trimAsphalt(road, stone);
assert.equal(fitted.detailWidth, road.detailWidth); assert.equal(trimAsphalt(fitted, stone), fitted); const faces = triangles(fitted); assert.ok(Math.abs(faces.reduce((total, f) => total + triArea(f), 0) - 28) < 1e-5);
for (const face of faces) { assert.ok(triArea(face) > 0); for (const [x, y, z, nx, ny, nz, u, v] of face) { assert.deepEqual([y, nx, ny, nz], [0, 0, 1, 0]); assert.equal(u, 2 * x + z); assert.equal(v, z - x); } } } });
test('only the near-coplanar strip is removed across a grade break', () => { const road = mesh([0, 0, -.024], [4, 0, .024], [0, 4, -.024]), cut = trimAsphalt(road, mesh([0, 0], [4, 0], [0, 4])), faces = triangles(cut);
assert.ok(Math.abs(faces.reduce((total, f) => total + triArea(f), 0) - 4) < 1e-6); for (const f of faces) for (const [x, y] of f) assert.ok(Math.abs(y - (.012 * x - .024)) < 1e-7); });
test('edge-only contact and a deck above the road preserve the original buffer', () => { const road = mesh([0, 0], [2, 0], [0, 2]); assert.equal(trimAsphalt(road, mesh([0, 2], [2, 0], [2, 2])), road);
assert.equal(trimAsphalt(road, mesh([0, 0, .5], [2, 0, .5], [0, 2, .5])), road); assert.equal(trimAsphalt(road, road).v.length, 0); }); const feature = id => Y.CAMPUS.features.find(f => f.properties.pickId === id);
const ribbon = (id, y = .12) => { const f = feature(id); return Y.Geo.ribbon(f.geometry.coordinates, f.properties.width, y); }; function compare(key, id, marker) {
const g = ribbon(id), p = feature(id).properties, setting = id === 160 ? 'surface' : 'highway'; const classified = terrain.warp(key, g).v, value = p.tags[setting]; let ordinary;
try { p.tags[setting] = 'unclassified'; ordinary = terrain.warp(key, g).v; } finally { p.tags[setting] = value; }
assert.equal(classified.length, ordinary.length); assert.ok(classified.length >= g.v.length); for (let i = 0; i < classified.length; i++) {
if (i % 8 === 7) { assert.equal(classified[i], marker); assert.ok(ordinary[i] >= 0 && ordinary[i] <= 1); } else assert.equal(classified[i], ordinary[i]); }
const elevated = terrain.warp(key, ribbon(id, 2.12)).v; for (let i = 7; i < elevated.length; i += 8) assert.ok(elevated[i] >= 0); }
test('the concrete connector and both photographed teaching streets retain their graded geometry and mark only the ground ribbon', () => {
compare('footpaths-pond-ground-cut-6', 160, -160); compare('roads-pond-ground-cut-5', 36, -36); compare('roads-pond-ground-cut-5', 88, -36); });
test('ordinary carriageways, annotated paved paths and a shifted copy touching the concrete path remain unmarked', () => { for (const id of [31, 37, 75, 585]) {
const v = terrain.warp(id === 585 ? 'footpaths-pond-ground-cut-6' : 'roads-pond-ground-cut-5', ribbon(id)).v; for (let i = 7; i < v.length; i += 8) assert.ok(v[i] >= 0 && v[i] <= 1); }
const src = ribbon(160); for (let i = 16; i < src.v.length; i += 24) src.v[i] += .002; const v = terrain.warp('footpaths-pond-ground-cut-6', src).v; for (let i = 7; i < v.length; i += 8) assert.ok(v[i] >= 0); });
test('road atlas filtering retains the mineral mip and integrates unresolved random paving courses', () => { const c3 = H.createContext(); H.loadScripts(c3, ['material-detail', 'engine']);
const engine = Object.assign(Object.create(c3.YY.Engine.prototype), { gl: { isContextLost: () => false, getExtension: () => null }, program: (vertex, fragment) => ({ vertex, fragment }) }); engine.compilePrograms(true);
const shader = engine.main.fragment.replace(/\/\/[^\n]*/g, ''); const atlas = shader.slice(shader.indexOf('bool asphalt='), shader.indexOf('campusMaterialDetail(mat,st,dist,base,n,rough);'));
assert.match(atlas, /base\*=\(asphalt\|\|paving\)\?t\.rgb:mix\(/); assert.equal([...atlas.matchAll(/\bmaterial\(layer,uv,offset\)/g)].length, 1); const pitch = atlas.match(/span=\(abs\(dx\)\+abs\(dy\)\)\/vec2\(([.\d]+),([.\d]+)\)/);
assert.ok(pitch); assert.deepEqual(pitch.slice(1).map(Number), [2.4 / 4, 2.4 / 8]); const mean = atlas.match(/t\.rgb=mix\(t\.rgb,vec3\(([.\d]+)\/255\.\),unresolved\)/); assert.ok(mean && Math.abs(Number(mean[1]) - 221.61) < 1);
const fade = atlas.match(/covered=smoothstep\(vec2\(([.\d]+)\),vec2\(([.\d]+)\),span\)/); assert.ok(fade); const [start, end] = fade.slice(1).map(Number); assert.ok(start >= .5 && start < 1 && end >= 1 && end <= 3);
const edge = atlas.match(/unresolved=mix\(min\(covered.x,covered.y\),max\(covered.x,covered.y\),([.\d]+)\)/); assert.ok(edge && Number(edge[1]) > 0 && Number(edge[1]) < .5);
const face = atlas.match(/float face=smoothstep\(([.\d]+)\/255\.,([.\d]+)\/255\.,t\.r\)/); assert.ok(face); const [low, high] = face.slice(1).map(Number); assert.ok(157 < low && low < high && high < 204);
assert.match(atlas, /t\.a=\.24\*mix\(face,1\.,smoothstep\([^)]*,courses\)\)/);
const finishes = program => [program.fragment.includes('westShoreSoil(vWorld.xz,dist,base)'), program.fragment.includes('chemistryCentreLine(vWorld.xz,dist)'), program.fragment.includes('t.rgb=mix(t.rgb,vec3(222./255.),unresolved)')];
for (const program of [engine.main, engine.primaryOpaque, engine.createMaterialProgram(88)]) assert.deepEqual(finishes(program), [true, true, true]);
for (const program of [engine.ground, engine.primaryGround]) assert.deepEqual(finishes(program), [true, false, false]); assert.deepEqual(finishes(engine.createMaterialProgram(7)), [false, false, true]);
assert.deepEqual(finishes(engine.createMaterialProgram(15)), [false, true, false]); const usesCourseChart = p => p.vertex.includes('aUV.y>2048.)vSurfaceUV=aUV-vec2(0.,4096.)');
for (const p of [engine.main, engine.primaryOpaque, engine.createMaterialProgram(7)]) assert.ok(usesCourseChart(p));
for (const p of [engine.ground, engine.primaryGround, engine.stone, engine.water, engine.mapped, engine.shadow, engine.createMaterialProgram(15), engine.createMaterialProgram(9)]) assert.ok(!usesCourseChart(p));
for (const program of [engine.water, engine.mapped, engine.stone, engine.glass, engine.createMaterialProgram(9)]) assert.deepEqual(finishes(program), [false, false, false]); }); const contains = (v, x, z) => {
for (let i = 0; i < v.length; i += 24) { const ax = v[i + 8] - v[i], az = v[i + 10] - v[i + 2], bx = v[i + 16] - v[i], bz = v[i + 18] - v[i + 2], det = ax * bz - az * bx; if (Math.abs(det) < 1e-9) continue;
const s = ((x - v[i]) * bz - (z - v[i + 2]) * bx) / det, t = (ax * (z - v[i + 2]) - az * (x - v[i])) / det; if (Math.min(s, t, 1 - s - t) > -1e-8) return true; }
return false; }; const area = v => { let n = 0; for (let i = 0; i < v.length; i += 24) n += Math.abs((v[i + 8] - v[i]) * (v[i + 18] - v[i + 2]) - (v[i + 10] - v[i + 2]) * (v[i + 16] - v[i])) / 2; return n; };
test('two ground-level footway mouths end at the asphalt edge, with uninterrupted surface support', () => { const key = 'footpaths-pond-ground-cut-6';
for (const [id, roads, probe, expected] of [[299, [87, 88], [218.34, 428.24], 5.5], [619, [75], [-245.20, 547.40], 4]]) { const f = feature(id), [start, next] = f.geometry.coordinates, src = ribbon(id);
const paving = terrain.warp(key, src).v, asphalt = roads.map(n => terrain.warp('roads-pond-ground-cut-5', ribbon(n)).v); assert.ok(Math.abs(area(src.v) - area(paving) - expected) < .03);
assert.ok(contains(src.v, ...probe)); assert.ok(!contains(paving, ...probe)); const dx = next[0] - start[0], dz = next[1] - start[1], len = Math.hypot(dx, dz);
for (let along = .017; along < 7; along += .111) for (let side = -.91; side < .91; side += .127) { const x = start[0] + (dx * along - dz * side) / len, z = start[1] + (dz * along + dx * side) / len;
assert.equal(Number(contains(paving, x, z)) + Number(asphalt.some(v => contains(v, x, z))), 1); }
assert.ok(contains(terrain.warp(key, ribbon(id, 2.12)).v, ...probe)); } });
test('complete footways follow the paving atlas in both archived unit-UV formats', () => {
const key = 'footpaths-pond-ground-cut-6', id = 220, source = ribbon(id), authored = terrain.warp(key, source).v, cut = { v: Float32Array.from(source.v) };
for (let j = 24; j < cut.v.length; j += 48) for (const k of [6, 7, 14, 15, 22, 23]) cut.v[j + k] = cut.v[j - 24 + k]; assert.deepEqual(terrain.warp(key, cut).v, authored);
for (let i = 7; i < authored.length; i += 8) assert.ok(authored[i] > 2048); const tagged = feature(id).properties.tags, old = tagged.surface; let plain;
try { tagged.surface = 'gravel'; plain = terrain.warp(key, source).v; } finally { if (old === undefined) delete tagged.surface; else tagged.surface = old; }
assert.equal(authored.length, plain.length); for (let i = 0; i < authored.length; i++) if (i % 8 < 6) assert.equal(authored[i], plain[i]);
for (const mesh0 of [{ v: source.v.slice(24) }, ribbon(id, 2.12)]) { const v = terrain.warp(key, mesh0).v; for (let i = 7; i < v.length; i += 8) assert.ok(v[i] <= 1); }
cut.v[7] = .25; const untouched = terrain.warp(key, cut).v; for (let i = 7; i < untouched.length; i += 8) assert.ok(untouched[i] <= 1); });
test('the chart meets retained paving on the same stone, then turns with the path', () => { const key = 'footpaths-pond-ground-cut-6';
const findChart = (v, x, z) => { const found = []; for (let i = 0; i < v.length; i += 8) if (v[i + 7] > 2048 && Math.hypot(v[i] - x, v[i + 2] - z) < .0002) found.push([v[i + 6], v[i + 7] - 4096]); assert.ok(found.length); return found; };
for (const [id, join, neighbor] of [[221, 8, 8], [462, 2, 1], [476, 2, 2], [507, 2, 1], [576, 6, 5]]) { const src = ribbon(id), v = terrain.warp(key, src).v, at = neighbor * 48, ends = join === neighbor ? [0, 40] : [8, 16];
for (const k of ends) for (const [u, w] of findChart(v, src.v[at + k], src.v[at + k + 2])) assert.ok(Math.hypot(u - src.v[at + k], w - src.v[at + k + 2]) < .00035); }
const id = 587, src = ribbon(id), v = terrain.warp(key, src).v; for (let j = 0; j < v.length; j += 24) { assert.ok(v[j + 7] > 2048);
for (const [a, b] of [[0, 8], [8, 16], [16, 0]]) assert.ok(Math.abs(Math.hypot(v[j + a] - v[j + b], v[j + a + 2] - v[j + b + 2]) - Math.hypot(v[j + a + 6] - v[j + b + 6], v[j + a + 7] - v[j + b + 7])) < .0006); }
assert.ok(src.v.length === 96); });
test('the two mapped campus parking courts reach their source margins without covering the intervening walk', () => { const key = 'roads-pond-ground-cut-5';
for (const [street, expectedArea, centre, outside] of [[28, 885.666, [-267.9, -277.1], [-291, -277]], [496, 696.112, [414.5, -44.7], [424, -44.7]]]) {
const src = ribbon(street), graded = terrain.warp(key, src).v, original = terrain.warp('roads-pond-control', src).v; assert.deepEqual(graded.slice(0, original.length), original); const parking = graded.slice(original.length);
assert.ok(Math.abs(area(parking) - expectedArea) < .01); assert.ok(contains(parking, ...centre)); assert.ok(!contains(parking, ...outside));
for (let i = 0; i < parking.length; i += 8) { assert.ok(Math.abs(parking[i + 1] - terrain.height(parking[i], parking[i + 2]) - .055) < .00001); assert.ok(parking[i + 4] > .94); }
if (street === 496) { const walk = ribbon(552).v; assert.ok(contains(walk, 410.3, -34)); assert.ok(!contains(parking, 410.3, -34)); } } });
const sample = require('../tools/sculpted-ground-contact.cjs'), empty = { version: 2, tileSize: 32, tiles: [], courtIds: [] }; const vertexArray = tris => new Float32Array(tris.flatMap(t => t.flatMap(p => [...p, 0, 1, 0, 0, 0])));
test('the local contact preserves a clipped dry edge, rejects steep faces and never grants a water crossing', () => { const xs = [0, .113, .4], ys = [0, .14, 0], faces = [];
for (let i = 1; i < xs.length; i++) { const a = [xs[i - 1], ys[i - 1], 0], b = [xs[i - 1], ys[i - 1], .46], c0 = [xs[i], ys[i], .46], d = [xs[i], ys[i], 0]; faces.push([a, b, c0], [a, c0, d]); }
faces.push([[1, 0, 0], [1, 0, .5], [1.1, 1, 0]]); const m = Array.from(Y.M.identity()); m[12] = -312; m[13] = .33; m[14] = -331;
const g = sample(vertexArray(faces), m); assert(g.fine[0] > 0); terrain.registerDecks({ ...empty, sculpted: [g] });
for (const x of [.04, .09, .113, .15, .19, .24, .32]) { const vis = x <= .113 ? .14 * x / .113 : .14 * (.4 - x) / (.4 - .113); assert(Math.abs(terrain.sculptedFloor(-312 + x, -330.8) - (.33 + vis)) < .022); }
assert.equal(terrain.sculptedFloor(-311.59, -330.8), null); assert.equal(terrain.sculptedFloor(-310.95, -330.9), null);
assert.equal(terrain.walkFloor(-311.8, -330.8, true), null); terrain.registerDecks(empty); assert.equal(terrain.sculptedFloor(-311.8, -330.8), null); });
test('prepared contacts meet the published Xiaojing west shoulder and the eastern island bend', { skip: !fs.existsSync(packet) }, () => { terrain.registerDecks(JSON.parse(fs.readFileSync(packet)));
for (const [x, z, expected] of [[-312.18, -331.06, .835909], [-22.7848, -179.1954, .536883]]) {
const soil = terrain.sculptedFloor(x, z); assert(Number.isFinite(soil) && Math.abs(soil - expected) < .011); assert.equal(terrain.walkFloor(x, z, true), null); }
assert.equal(terrain.sculptedFloor(-318, -338), null); assert.equal(terrain.sculptedFloor(-80.775, -194.4), null); assert(terrain.walkFloor(-80.775, -194.4, true) != null); });
test('Stone Boat path rejects the uphill rock face and follows the open soil shoulder', { skip: !fs.existsSync(packet) }, () => { terrain.registerDecks(JSON.parse(fs.readFileSync(packet)));
const bodyHits = (x, z) => terrain.wallHits(x, z, -.293 + .23, -.293 + 1.68, .22); assert(bodyHits(-21.229, -161.214)); assert(bodyHits(-21.799, -159.694));
assert.equal(bodyHits(-19.45, -161.214), false); assert.equal(bodyHits(-14.5, -166.313), false); const soil = terrain.walkFloor(-22.939, -178.694); assert(Number.isFinite(soil) && Math.abs(soil - .86989) < .001);
assert.equal(terrain.walkFloor(-22.939, -178.694, true), null); assert(Number.isFinite(terrain.walkFloor(-14.5, -166.313, true))); }); }
// --- site-fabric ---
{ const c = H.createContext(); H.loadScripts(c, ['math', 'geometry', 'visibility', 'site-fabric']); const S = c.YY.SiteFabric, fit = H.readJSON('data/site-survey.json'), finishes = H.readJSON('data/facade-finishes.json');
const record = (id, mat, hex) => { const a = new Float32Array(28); a[0] = a[5] = a[10] = a[15] = 1; a.set([...c.YY.M.color(hex), 1, mat, id], 16); return a; };
test('the middle West Gate hinge stones alone leave the shared box stream', () => { const positions = [7, -1, 4, -7, 1, -4], rows = new Float32Array(28 * positions.length), spatial = new Float32Array(5 * positions.length);
for (const [i, x] of positions.entries()) { const row = record(54, 10, 'aaa79a'); row[0] = .43 * .62689834; row[5] = .43 * .96902876; row[10] = .67 * .84859166; row[12] = x; rows.set(row, i * 28); spatial.fill(i, i * 5, i * 5 + 5); }
const res = S.fitWestGateStones(rows, { v: [] }, spatial);
assert.equal(res.count, 4); assert.deepEqual(Array.from({ length: 4 }, (_, i) => res.data[i * 28 + 12]), [7, 4, -7, -4]); assert.deepEqual(Array.from({ length: 4 }, (_, i) => res.spatial[i * 5]), [0, 2, 3, 5]); });
test('only the two photographed west-facing fields replace their diamonds and centre marks', () => {
const mesh = c.YY.Geo.box(), row = (x, z, part, id = 54) => { const m = record(id, 20, '888888'); m[0] = .013; m[2] = 1; m[8] = -1; m[10] = .013; m[12] = x; m[13] = 3.9246; m[14] = z; m[23] = part; return m; };
const passage = [-464.66, -138.51], win = [-464.61, -134.88], back = [-457.82, -138.60], next = [-464.64, -136.70], pack = rows => Float32Array.from(rows.flatMap(r => Array.from(r)));
const kept = [row(...back, 1.48), row(...next, 1.49), row(...passage, 1.48, 55)], diamonds = pack([kept[0], row(...passage, 1.48), row(...passage, 1.49), kept[1], row(...win, 1.48), row(...win, 1.49), kept[2]]);
const f0 = S.fitCourtyard('v30-v9-painted-diamond', diamonds, mesh); assert.deepEqual(f0.data, pack(kept)); assert.equal(f0.count, 3);
const gold = [row(...passage, 1.50), row(...win, 1.50)], other = [row(...back, 1.50), row(...next, 1.50), row(...passage, 1.46)], source = pack([other[0], gold[0], other[1], gold[1], other[2]]);
const bounds = Float32Array.from({ length: 25 }, (_, i) => i), boxes = S.fitSharedBoxes(source, mesh, bounds);
assert.deepEqual(boxes.data, pack(other)); assert.deepEqual([...boxes.spatial], [...bounds.slice(0, 5), ...bounds.slice(10, 15), ...bounds.slice(20)]);
const fields = rows => { const out = []; S.emitWestGateFields({ add(key, g, m, colour, meta) { out.push({ key, g, m, colour, meta }); } }, rows); return out; };
const out = fields(source); assert.equal(out.length, 4); assert.equal(new Set(out.map(r => r.key)).size, 1); assert.equal(new Set(out.map(r => r.g)).size, 1);
assert.deepEqual(out.map(r => Array.from(r.m)), fields(Array.from(source)).map(r => Array.from(r.m))); assert.ok(out.every(r => r.meta[1] === 54 && r.m[8] < -.99)); assert.equal(fields(pack(other)).length, 0);
for (const [rim, face] of [[out[0], out[1]], [out[2], out[3]]]) { assert.ok(face.m[12] < rim.m[12]); assert.ok(Math.abs(face.m[13] - 3.9246) < 1e-5); const v = face.g.v; assert.equal(v.length / 24, 20);
const rowWidth = y => { const xs = []; for (let i = 0; i < v.length; i += 8) { assert.equal(v[i + 2], 0); assert.ok(v[i + 5] > .999); if (v[i + 1] === y) xs.push(v[i]); } return Math.max(...xs) - Math.min(...xs); };
assert.ok(Math.abs(rowWidth(.25) / rowWidth(0) - .95) < 1e-6); assert.ok(Math.abs(rowWidth(-.25) / rowWidth(0) - .95) < 1e-6); } });
test('separate West Gate paintings keep their left-right order, normal and colours in one shared bucket', () => { const passage = record(54, 20, '888888'), lattice = passage.slice();
for (const [r, x, z] of [[passage, -464.66, -138.51], [lattice, -464.61, -134.88]]) { r[0] = 0; r[2] = 1; r[8] = -1; r[10] = 0; r[12] = x; r[13] = 3.9246; r[14] = z; r[23] = 1.5; }
const out = [], data = Float32Array.from([...passage, ...lattice]);
const fields = { passage: { background: '#727a70', layers: [{ color: '#183535', triangles: [[.1, .2, .6, .22, .4, .5]] }] }, lattice: { background: '#948366', layers: [{ color: '#796440', triangles: [[.7, .2, .6, .6, .8, .45]] }] } };
c.YY.WestGatePaintedScenes = { fields }; try { S.emitWestGateFields({ add(key, g, m, colour) { out.push({ key, g, m, colour }); } }, data); } finally { delete c.YY.WestGatePaintedScenes; }
const art = out.filter(r => r.key === 'west-gate-painted-scenes'); assert.deepEqual(art.map(r => r.colour), ['#183535', '#796440']); assert.equal(art[0].g, art[1].g); assert.equal(art[0].g.v.length, 24);
for (const [i, field] of Object.values(fields).entries()) { const face = out.find(r => r.colour === field.background).m, m = art[i].m, t = field.layers[0].triangles[0];
const at = (x, y) => [0, 1, 2].map(k => face[k + 12] + face[k] * (x - .5) + face[k + 4] * (y - .5) + .002 * face[k + 8]); const exp = [at(t[0], t[1]), at(t[2], t[3]), at(t[4], t[5])];
for (const [x, y] of [[0, 0], [1, 0], [0, 1]]) { const p = [0, 1, 2].map(k => m[k + 12] + x * m[k] + y * m[k + 4]); assert.ok(exp.some(q => q.every((v, k) => Math.abs(v - p[k]) < 4e-5))); }
assert.ok((m[1] * m[6] - m[2] * m[5]) < 0 && m[8] === -1); } });
test('both photographed paint fields stay inside their own gilt rims', () => { const fields = H.readJSON('data/west-gate-painted-scenes.json').fields; const edge = [[0, .431], [.07, .453], [.17, .460], [.25, .475], [.37, .495], [.50, .50]];
assert.deepEqual(Object.keys(fields).sort(), ['lattice', 'passage']); assert.notEqual(fields.lattice.source, fields.passage.source); for (const field of Object.values(fields)) {
assert.match(field.background, /^#[a-f0-9]{6}$/i); assert.ok(field.layers.length); for (const layer of field.layers) { assert.match(layer.color, /^#[a-f0-9]{6}$/i); assert.ok(layer.triangles.length); for (const t of layer.triangles) {
assert.equal(t.length, 6); for (let i = 0; i < 6; i += 2) { const x = t[i], y = t[i + 1], h = Math.min(y, 1 - y); assert.ok(Number.isFinite(x) && h >= 0);
const j = edge.findIndex(([height]) => height >= h), [a, w] = edge[Math.max(0, j - 1)], [b, W] = edge[j]; assert.ok(Math.abs(x - .5) <= w + (W - w) * (b === a ? 0 : (h - a) / (b - a))); } } } } });
test('the six East Gate piers share a stone cap with a raised corner and recessed collar', () => { const piers = new Float32Array(6 * 28); for (let i = 0; i < 6; i++) piers.set(record(764, 10, 'd0d1c6'), i * 28);
const result = S.fitCourtyard('gate40-cap', piers, { v: [] }), v = result.geometry.v; assert.equal(result.data, piers); assert.equal(result.count, 6); assert.equal(result.spatial.length, 30);
const at = (x, z, y) => { for (let i = 0; i < v.length; i += 8) if (Math.abs(v[i] - x) < 1e-5 && Math.abs(v[i + 2] - z) < 1e-5 && Math.abs(v[i + 1] - y) < 1e-5) return true; return false; }; assert.ok(at(0, -.50, 0) && at(.50, -.50, .046));
const collar = Array.from({ length: v.length / 8 }, (_, i) => v[8 * i + 1]).filter(y => y > 1.1); assert.ok(Math.abs(Math.max(...collar) - 1.21) < 1e-5);
const other = piers.slice(); other[21] = 765; assert.throws(() => S.fitCourtyard('gate40-cap', other, { v: [] }), /east gate/); });
test('the stadium tint reaches the track and both grass surfaces while retaining lines and the shot-put sector', () => { S.configure(fit, finishes);
for (const [key, id, mat, before, after] of [['sport-248', 248, 22, 'b79078', 'b45556'], ['track40-infield', 248, 0, '88a58a', '6c9657'], ['sport-488', 488, 0, '91aa93', '6c9657'], ['sport-759', 759, 0, '91aa93', '91aa93'], ['track40-lanes', 248, 10, 'ece9d9', 'ece9d9']]) {
const row = record(id, mat, before), expected = record(id, mat, after); S.paint(key, row); assert.deepEqual(row, expected); } });
test('calibration is per owner, original pigment and material, and safe under repeated publication', () => { S.configure(fit, finishes);
const arr = new Float32Array(84); arr.set(record(44, 5, '526e67')); arr.set(record(244, 5, '526e67'), 28); arr.set(record(44, 5, '020304'), 56); const untouched = arr.slice(28, 56); S.paint('013-east-windows-box', arr);
assert.deepEqual([...arr.slice(16, 19)], Array.from(new Float32Array(c.YY.M.color('506978')))); assert.equal(arr[19], 6); assert.deepEqual(arr.slice(28, 56), untouched); assert.equal(arr[72], Math.fround(2 / 255));
const once = arr.slice(); S.paint('013-east-windows-box', arr); assert.deepEqual(arr, once); });
test('northern common posts require identical 28-word transform and finish, ID and five bounds words', () => { const a = record(67, 9, '696969'), rows = new Float32Array(4 * 28); for (let i = 0; i < 4; i++) rows.set(a, i * 28);
rows[2 * 28 + 21] = 68; const sp = new Float32Array(20); sp[15] = -0; const res = S.filterPosts('north336-rail-post', rows, sp); assert.equal(res.count, 3); assert.deepEqual([...res.data.filter((_, i) => i % 28 === 21)], [67, 68, 67]);
assert(Object.is(res.spatial[10], -0)); assert.equal(S.filterPosts('other', rows, sp), null); });
test('profiled original boxes retain outside extents and outward winding', () => { const rows = record(44, 5, '526e67'); rows[0] = .08; rows[5] = 3; rows[10] = 3.8;
const spec = S.bevelSpec('013-east-windows-box', rows); assert(spec && spec[2] <= .012 / 3.8 + 1e-8); assert.equal(S.bevelSpec('013-east-windows-box', record(48, 5, '526e67')), null); const v = S.bevelBox(spec).v;
for (let axis = 0; axis < 3; axis++) { const pts = v.filter((_, i) => i % 8 === axis); assert.equal(Math.min(...pts), -.5); assert.equal(Math.max(...pts), .5); }
for (let i = 0; i < v.length; i += 24) { const center = [0, 1, 2].map(k => (v[i + k] + v[i + 8 + k] + v[i + 16 + k]) / 3); assert(c.YY.M.dot(center, v.slice(i + 3, i + 6)) > 0); } });
test('the two adjoining mapped roads, outdoor stair segments, selected crowns and conservative roof samples are registered separately', () => { assert.deepEqual([...new Set(fit.pavements.map(s => s[0]))].sort((a, b) => a - b), [36, 88]);
assert.deepEqual([...new Set(fit.curbs.map(s => s[0]))].sort((a, b) => a - b), [36, 88]); assert.equal(new Set(fit.stepRuns.map(a => a[0])).size, 34);
assert.deepEqual(fit.willows, [800011, 800153, 800200, 800249, 800366, 800422, 800504, 850209, 850210, 850240, 850243, 850247, 850248, 850252, 850260, 850292, 800583, 800574]);
assert.equal(new Set(fit.roofFactors.map(a => a[0])).size, 127); for (const row of fit.roofFactors) assert(row.slice(1).every(n => Number.isInteger(n) && n >= 890 && n <= 1160)); });
test('a fitted canopy keeps its root and measured height across wood and leaves, with new native bounds', () => { S.configure(fit, finishes, [[812345, 2048, 860, 1219]]);
const a = record(812345, 45, '64804d'); a[0] = a[5] = a[10] = 10; a.set([25, 1, 11], 12); const geom = c.YY.Geo.box(), sp = c.YY.Visibility.prepare(a, geom), f = S.fitCrowns('tree46-broad-1-light', a, sp, geom);
assert.equal(f.data[5], 10); assert.deepEqual(f.data.slice(12, 16), a.slice(12, 16)); assert.deepEqual(f.spatial, c.YY.Visibility.prepare(f.data, geom)); assert.equal(f.data[19], 7); assert.equal(a[19], 1);
assert(Math.abs(Math.hypot(f.data[0], f.data[2]) - 10 * 860 / 1024) < .00001); });
test('ordered group compaction preserves full source words, LOD counts, selection and tangent plane cases', () => {
const src = H.readSrc('core/visibility-planner'), f = src.slice(src.indexOf('function groupRunProof'), src.indexOf('const HighVisibilityBatch='));
vm.runInContext('(function(Y){' + f + ';YY.groupTest={groupRunProof,gatherGroups};})(YY)', c); const n = 608, rows = new Float32Array(n * 28), sp = new Float32Array(n * 5); for (let k = 0; k < n; k++) {
const a = record(k % 19 === 0 ? 0 : 12, k % 8 === 0 ? 38 : k % 5 === 0 ? 21 : 18, '82957d'); a[12] = (k % 64) * .4 + Math.floor(k / 64) * 18; a[13] = k % 3; a[14] = k % 13; rows.set(a, k * 28);
sp.set([a[12], a[13], a[14], 1 + k % 6, .05 + (k % 9) * .46], k * 5); }
const b = { count: n, data: rows, spatial: sp, detailWidth: 0 }; c.YY.Visibility.compile(b); assert(c.YY.groupTest.groupRunProof(b)); for (const d of [1, 7.9999, 24, 31.9999, 78, 193]) {
const planes = [[1, 0, 0, -d], [-1, 0, 0, d + 64], [0, 0, 1, -5]], eye = [d + 10, 4, 280]; for (const selected of [0, 12]) for (const focal of [72, 360]) {
const s = { explode: 0, isolate: 0, selected, vegetation: true, detailLOD: true }, a = { data: new Float32Array(84), used: 28 }, z = { data: new Float32Array(84), used: 28 };
const orig = c.YY.Visibility.select(b, planes, eye, focal, s, a, true, true), result = {}; assert.equal(c.YY.groupTest.gatherGroups(b, planes, eye, focal, s, z, result, []), result);
assert.equal(orig.count, result.count); assert.equal(orig.culled, result.culled); assert.deepEqual(z.data.slice(0, 28 + orig.count * 28), a.data.slice(0, 28 + orig.count * 28)); } }
rows[21] = 950035; assert.equal(c.YY.groupTest.groupRunProof(b), false); });
test('the science east entrance retains the open portal and a continuous walkable forecourt', () => { const scope = H.createContext(); H.loadScripts(scope, ['math', 'geometry', 'site-fabric', 'm2c1-runtime-core']);
const y = scope.YY; y.CAMPUS = { features: [] }; y.Landscape42 = { ...y.Landscape42, elevation: () => 0 }; y.Science3EastLettering = H.readJSON('data/science3-east-lettering.json'); assert.equal(y.Science3EastLettering.text, '地球与空间科学学院');
y.SiteFabric.configure({ roofFactors: [], pavements: [], stepRuns: [], curbs: [], willows: [] }, {});
const rows = []; H.isolateSiteEmit(y, [], () => y.SiteFabric.emit({ add: (key, g, m, colour, meta) => rows.push({ key, g, m, meta }) }, [], []));
const name = rows.find(r => r.key === 'site-science3-name'); assert.ok(name && name.g.v.length > 2400 && rows.every(r => r.meta[1] === 8));
for (let j = 0; j < name.g.v.length; j += 8) assert.ok(name.g.v[j + 1] > 4.85 && name.g.v[j + 1] < 5.45); const paving = rows.filter(r => r.key.startsWith('site-walk-science3-')); assert.equal(paving.length, 2); let area = 0;
for (const { key, g } of paving) { assert.ok(y.CampusTerrain.deckTop(key) && y.CampusTerrain.isSurface(key)); for (let j = 0; j < g.v.length; j += 24) {
const [a, b, c0] = [0, 8, 16].map(k => g.v.slice(j + k, j + k + 3)), normal = y.M.cross(y.M.sub(b, a), y.M.sub(c0, a)); assert.ok(normal[1] > 0); area += normal[1] / 2; } }
assert.ok(Math.abs(area - 17.3 * (14.25 - 4)) < .001); });
test('the island footbridge has five open lintels, six coursed supports and adjoining banks', () => { const scope = H.createContext(); H.loadScripts(scope, ['math', 'geometry', 'visibility', 'm2c1-runtime-landmarks', 'site-fabric']);
const y = scope.YY, rows = []; y.CAMPUS = { features: [{ properties: { id: 'heritage/lake-flat-bridge', pickId: 1110, centre: [-80.775, -194.399] } }] }; y.Landscape42 = { elevation: () => 0 };
y.SiteFabric.configure({ roofFactors: [], pavements: [], stepRuns: [], curbs: [], willows: [] }, {});
H.isolateSiteEmit(y, ['IslandBridgeStonework'], () => y.SiteFabric.emit({ add: (key, g, m, col, meta) => rows.push({ key, g, m, id: meta[1] }) }, [], [])); const lintels = rows.filter(r => r.key === 'site-flat-bridge-lintel');
assert.equal(lintels.length, 5); assert.equal(rows.filter(r => r.key === 'site-flat-bridge-scroll').length, 5); assert.equal(rows.filter(r => r.key === 'site-flat-bridge-pier-course').length, 18);
assert.ok(rows.some(r => r.key === 'site-walk-island-abutments') && rows.some(r => r.key === 'site-flat-bridge-banks')); assert.ok(rows.every(r => r.id === 1110));
for (let i = 1; i < 5; i++) assert.ok(Math.abs(lintels[i].m[14] - lintels[i - 1].m[14] - 1.43) < .0001); for (const { g } of lintels) for (let i = 1; i < g.v.length; i += 8) assert.ok(g.v[i] > .94 && g.v[i] < 1.3); });
test('the bridge-side forsythia grows on island land and opens its flowers before its leaves', () => {
const scope = H.createContext(); H.loadScripts(scope, ['data', 'math', 'geometry', 'models', 'footprints', 'architecture-v30', 'landscape-v42', 'site-fabric']);
const y = scope.YY, island = y.CAMPUS.features.find(f => f.properties.id === 'precinct/531'), bridge = y.CAMPUS.features.find(f => f.properties.id === 'heritage/lake-flat-bridge'), p304 = y.CAMPUS.features.find(f => f.properties.id === 'way/304218700');
y.CAMPUS = { features: [island, bridge] }; y.SiteFabric.configure({ roofFactors: [], pavements: [], stepRuns: [], curbs: [], willows: [] }, {}); const groups = new Map(); y.SiteFabric.emit({ add(key, g, m, col, meta) {
if (!key.startsWith('site-forsythia-')) return; assert.equal(meta[1], island.properties.pickId); assert.ok(y.Footprints.inside([m[12], m[14]], island.geometry));
assert.ok(m[12] > bridge.properties.centre[0]); assert.ok(Math.abs(m[13] - y.Landscape42.elevation(m[12], m[14]) - .018) < .0001); const line = p304.geometry.coordinates, p = [m[12], m[14]];
assert.ok(Math.min(...line.slice(1).map((b, i) => y.Footprints.distSegment(p, line[i], b))) > p304.properties.width / 2); if (!groups.has(key)) groups.set(key, []); groups.get(key).push([m[12], m[14], g.plantSeasons]); } }, [], []);
const parts = ['canes', 'flowers', 'leaves'].map(k => groups.get('site-forsythia-' + k)); assert.ok(parts.every(p => p.length === 5));
for (let i = 0; i < 5; i++) { assert.deepEqual(parts.map(p => p[i].slice(0, 2)), [parts[0][i].slice(0, 2), parts[0][i].slice(0, 2), parts[0][i].slice(0, 2)]); assert.deepEqual(parts.map(p => p[i][2]), [15, 1, 6]); } });
test('the registered island willow has low, over-water shoots in each canopy detail level', () => {
const scope = H.createContext(); H.loadScripts(scope, ['data', 'math', 'geometry', 'models', 'footprints', 'm2c2-bake-water', 'site-fabric']); const y = scope.YY, island = y.CAMPUS.features.find(f => f.properties.id === 'precinct/531');
y.CAMPUS = { features: [island] }; y.Landscape42 = { elevation: () => .8 }; y.SiteFabric.configure({ roofFactors: [], pavements: [], stepRuns: [], curbs: [], willows: [800011], willowRoots: [[800011, -17.84, -188.16, 11.8]] }, {});
const entry = { id: 800011, height: 12.3, point: [-17.84, -188.16], type: 'broad' }, rows = []; y.SiteFabric.emit({ add: (key, g, m, col, meta) => rows.push({ key, g, m, meta }) }, [entry], []);
const leaf = rows.find(r => r.key === 'site-willow-3-light'); assert.equal(leaf.meta[1], 800011);
assert.equal(rows.filter(r => r.key.startsWith('site-willow-')).length, 3); assert.ok(y.Footprints.inside([leaf.m[12], leaf.m[14]], island.geometry)); for (const g of [leaf.g, ...leaf.g.qualityLods]) { let low = Infinity, landward = 0;
for (let i = 0; i < g.v.length; i += 8) { if (g.v[i + 7] > -6 || g.v[i + 1] > .3) continue; const q = y.M.apply(leaf.m, [g.v[i], g.v[i + 1], g.v[i + 2], 1]);
if (y.Footprints.inside([q[0], q[2]], island.geometry)) landward++; else low = Math.min(low, q[1] - .5); }
assert.ok(low > .015 && low < .35); assert.ok(landward > 0); } });
test('north-bank reed roots stay inside the lake below water with stable wind anchors', () => { const scope = H.createContext(); H.loadScripts(scope, ['data', 'math', 'geometry', 'models', 'footprints', 'site-fabric']);
const y = scope.YY, lake = y.CAMPUS.features.find(f => f.properties.id === 'way/838526031'); y.CAMPUS = { features: [lake] }; y.Landscape42 = { elevation: () => 0 };
y.SiteFabric.configure({ roofFactors: [], pavements: [], stepRuns: [], curbs: [], willows: [] }, {}); const rows = []; y.SiteFabric.emit({ add: (key, g, m, col, meta) => rows.push({ key, g, m, meta }) }, [], []);
assert.ok(rows.length > 20 && rows.every(r => r.key.startsWith('site-north-reeds-'))); assert.equal(new Set(rows.map(r => r.g)).size, 3); for (const { g, m, meta } of rows) {
assert.deepEqual([...meta], [3, 252, 1, 0]); assert.ok(y.Footprints.inside([m[12], m[14]], lake.geometry)); assert.ok(m[14] < -240 && m[14] > -248 && m[12] > -21 && m[12] < 20); assert.ok(Math.abs(m[13] - .5 * m[5] - .16) < 1e-5); }
for (const g of new Set(rows.map(r => r.g))) { const bands = new Set(); let lo = Infinity, hi = -Infinity; for (let i = 0; i < g.v.length; i += 8) { bands.add(g.v[i + 7]); lo = Math.min(lo, g.v[i + 1]); hi = Math.max(hi, g.v[i + 1]); }
assert.deepEqual([...bands].sort((a, b) => a - b), [-12, -8, -5, -4.7, -4]); assert.equal(lo, -.5); assert.ok(hi > .6); } });
test('irregular flagstones stay on the mapped eastern island path and leave open joints', () => { const scope = H.createContext(); H.loadScripts(scope, ['math', 'geometry', 'visibility', 'site-fabric']);
const y = scope.YY, road = H.readJSON('data/campus.json').features.find(f => f.properties.id === 'way/304218700'); y.CAMPUS = { features: [road] }; y.Landscape42 = { elevation: () => .8 };
y.SiteFabric.configure({ roofFactors: [], pavements: [], stepRuns: [], curbs: [], willows: [] }, {});
const collect = () => { const g = []; y.SiteFabric.emit({ add: (key, gm, m, col, meta) => g.push({ key, g: gm, id: meta[1] }) }, [], []); return g; };
const groups = collect(); assert.equal(groups.length, 4); assert.ok(groups.every(r => r.id === 175));
const areaFn = rows => rows.reduce((sum, { g }) => { for (let i = 0; i < g.v.length; i += 24) { const [a, b, c0] = [0, 8, 16].map(k => g.v.slice(i + k, i + k + 3)); if (a[1] !== b[1] || a[1] !== c0[1]) continue; sum += y.M.cross(y.M.sub(b, a), y.M.sub(c0, a))[1] / 2; } return sum; }, 0);
const bed = areaFn(groups.slice(0, 1)), paved = areaFn(groups.slice(1)); assert.ok(bed > 59 && bed < 61 && paved / bed > .85 && paved / bed < .95); road.geometry.coordinates.reverse(); assert.equal(areaFn(collect()), areaFn(groups)); });
test('the island crown keeps one root, tilt and picking location for every original wood and foliage part', () => { const scope = H.createContext(); H.loadScripts(scope, ['math', 'geometry', 'visibility', 'site-fabric']);
const y = scope.YY, s = y.SiteFabric, land = (x, z) => 1 + .01 * (x - z); y.Landscape42 = { elevation: land }; s.configure(fit, finishes, []);
const old = { id: 800001, height: 10.89, type: 'broad', point: [-30.3, -166.13], crownRadius: 5.3 }, [mapped] = s.treesWithForms([old]), [x, z] = mapped.point; assert.notDeepEqual([...mapped.point], old.point); const records = [];
for (const [part, material] of [['wood', 6], ['light', 45], ['shade', 45]]) {
const row = record(old.id, material, '789460'); row.set(y.M.transform([old.point[0], land(...old.point), old.point[1]], [old.height, old.height, old.height], .42));
const mesh = y.Geo.box(), sp = y.Visibility.prepare(row, mesh), out = s.fitCrowns('tree46-broad-3-' + part, row, sp, mesh), m = out.data; records.push([...m.subarray(0, 16)]);
assert.ok(Math.abs(m[12] - x) < 1e-5 && Math.abs(m[14] - z) < 1e-5 && Math.abs(m[13] - land(x, z)) < 1e-5);
assert.ok(m[4] > 3.5 && m[5] > 9 && Math.abs(Math.hypot(m[4], m[5], m[6]) - old.height) < 1e-5 && Math.abs(m[0] * m[4] + m[1] * m[5] + m[2] * m[6]) < 1e-4);
assert.deepEqual([...out.spatial], [...y.Visibility.prepare(m, mesh)]); assert.equal(m[21], old.id); }
assert.deepEqual(records[0], records[1]); assert.deepEqual(records[1], records[2]); assert.deepEqual(old.point, [-30.3, -166.13]); });
test('the island verge stays on land beside the mapped path and leaves the boat landing open', () => {
const scope = H.createContext(); H.loadScripts(scope, ['data', 'math', 'geometry', 'models', 'footprints', 'architecture-v30', 'landscape-v42', 'site-fabric']);
const y = scope.YY, island = y.CAMPUS.features.find(f => f.properties.id === 'precinct/531'), boat = y.CAMPUS.features.find(f => f.properties.pickId === 143);
const road = y.CAMPUS.features.find(f => f.properties.id === 'way/304218700'), line = road.geometry.coordinates;
y.CAMPUS = { features: [island, road, boat] }; y.SiteFabric.configure({ roofFactors: [], pavements: [], stepRuns: [], curbs: [], willows: [] }, {});
const rows = []; y.SiteFabric.emit({ add: (key, g, m, col, meta, uv) => { if (/^site-(island-|verge-)/.test(key)) rows.push({ key, g, m, meta, uv }); } }, [{ id: 800001, height: 10.89 }], []);
const ground = rows.find(r => r.key === 'site-verge-island-soil'); assert.equal(ground.meta[1], 849); assert.equal(ground.uv[1], -16);
assert.ok(ground.g.v.some((n, i) => i % 8 === 6 && n === 0) && ground.g.v.some((n, i) => i % 8 === 6 && n === 1)); const plants = rows.filter(r => r.key.startsWith('site-island-shore-')); assert.ok(plants.length > 20);
for (const r of rows.filter(r => r !== ground && r.meta[1] === 849)) { const p = [r.m[12], r.m[14]]; assert.ok(y.Footprints.inside(p, island.geometry)); assert.equal(r.meta[1], 849);
assert.ok(Math.min(...line.slice(1).map((b, i) => y.Footprints.distSegment(p, line[i], b))) > road.properties.width / 2); if (p[0] > -19.7) assert.ok(Math.abs(p[1] - boat.properties.centre[1]) > 2.44); }
for (const r of plants.filter(r => r.key.includes('shore-leaves'))) { assert.equal(r.meta[0], 45); assert.ok(plants.some(q => q.key === r.key.replace('shore-leaves', 'shore-twigs') && q.m.every((n, i) => n === r.m[i]))); }
const folded = plants.find(r => r.key.includes('shore-leaves')).g.v, verts = []; for (let i = 0; i < 18 * 8; i += 8) verts.push(folded.slice(i, i + 8).join(','));
assert.equal(new Set(verts).size, 7); assert.equal(folded.length % (18 * 8), 0); const bough = rows.find(r => r.key === 'site-island-bank-bough'), sprays = rows.find(r => r.key === 'site-island-bank-sprays');
assert.equal(bough.meta[1], 800001); assert.equal(sprays.meta[1], 800001); assert.equal(sprays.meta[0], 45); assert.deepEqual([...bough.m], [...sprays.m]); assert.ok(bough.g.v.every(Number.isFinite) && sprays.g.v.every(Number.isFinite));
const east = []; for (let i = 0; i < bough.g.v.length; i += 8) if (bough.g.v[i] > 4) east.push(bough.g.v[i + 1]); assert.ok(east.length > 0 && Math.min(...east) > 3.5);
const rocks = rows.filter(r => r.key.includes('outcrop')); assert.ok(rocks.length > 15); assert.equal(new Set(rocks.map(r => r.g)).size, 3); });
test('the Wusi approach keeps each surveyed stem, its root flares and both distance meshes', () => {
const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry', 'models', 'm2c2-bake-water', 'm2c2-runtime-live-west', 'site-fabric', 'm2c1-runtime-core']);
const y = ctx.YY, W = y.WusiCrowns, B = y.CanopyBranches, canopy = H.readJSON('data/campus-canopy.json'); y.StudentCenterSouth46 = { world: point => point }; y.SiteFabric.configure(fit, finishes);
const trees = Array.from(W.profiles, ([id, profile]) => { const [source, x, z, height] = canopy.crowns[id - 850000]; assert.equal(profile.source, source); return { id, type: source === 814000 ? 'broad' : 'upright', point: [x, z], height: height / 4 }; });
const meshes = new Map(), parts = new Map(), radii = new Map(); W.emit({ add(key, mesh, matrix, colour, meta) { const id = meta[1], tree = trees.find(t => t.id === id), info = B.keyForm(key); assert.ok(tree && info);
const seen = parts.get(id) || new Set(); assert.ok(!seen.has(info.part)); seen.add(info.part); parts.set(id, seen); assert.deepEqual([matrix[12], matrix[14]], Array.from(W.point(tree), Math.fround)); assert.equal(matrix[5], tree.height);
if (meshes.has(key)) { assert.equal(mesh, meshes.get(key)); return; }
meshes.set(key, mesh); assert.equal(mesh.qualityRole, 'tree'); assert.equal(mesh.qualityLods.length, 2); const profile = W.profiles.get(id); for (const [lod, g] of [mesh, ...mesh.qualityLods].entries()) {
if (info.part === 'wood') { assert.equal(B.rootRings(g, lod).length, 5); continue; }
for (let i = 0; i < g.v.length; i += 8) assert.ok(Number.isFinite(g.v[i + 1]) && g.v[i + 6] >= 0 && g.v[i + 6] <= 1);
if (lod === 0) { let radius = 0; for (let i = 0; i < g.v.length; i += 8) radius = Math.max(radius, Math.hypot(g.v[i], g.v[i + 2])); assert.ok(radius <= profile.radius); radii.set(profile, Math.max(radius, radii.get(profile) || 0)); } }
} }, trees, () => 0); for (const [profile, radius] of radii) assert.ok(profile.radius - radius < .001); assert.equal(W.eastern.size, 7); assert.equal(parts.size, 10); assert.equal(meshes.size, 9);
for (const seen of parts.values()) assert.equal(seen.size, 3); assert.deepEqual(Array.from(W.point(trees.find(t => t.id === W.entrancePit.id))), [65.32, 16.5]); });
test('the exposed History Museum paving edges reach the sloping TIN and keep the apron join open', () => {
const scope = H.createContext(); H.loadScripts(scope, ['data', 'math', 'geometry', 'models', 'footprints', 'architecture-v30', 'landscape-v42', 'site-fabric', 'm2c1-runtime-core']);
const y = scope.YY, terrain = y.CampusTerrain; terrain.configure(H.readJSON('data/campus-relief.json')); y.CAMPUS = { features: y.CAMPUS.features.filter(f => f.properties.pickId === 57) };
y.SiteFabric.configure({ roofFactors: [], pavements: [], stepRuns: [], curbs: [], willows: [] }, {}); const cap = 'site-walk-museum-plaza', side = 'museum-plaza-bedding', out = new Map();
H.isolateSiteEmit(y, [], () => y.SiteFabric.emit({ add(key, g) { if (key === cap || key === side) out.set(key, terrain.warp(key, g).v); } }, [], [])); const top = out.get(cap), wall = out.get(side), capEdges = new Set();
const point = (v, i) => [v[i], v[i + 1], v[i + 2]], edge = (a, b) => [a.join(','), b.join(',')].sort().join('|');
for (let i = 0; i < top.length; i += 24) for (let k = 0; k < 3; k++) capEdges.add(edge(point(top, i + 8 * k), point(top, i + 8 * ((k + 1) % 3)))); let upperLength = 0, lowerLength = 0, min = Infinity, max = -Infinity;
for (let i = 0; i < wall.length; i += 24) for (let k = 0; k < 3; k++) { const j = i + 8 * k, next = i + 8 * ((k + 1) % 3), a = point(wall, j), b = point(wall, next);
assert.equal(wall[j + 4], 0); const length = Math.hypot(b[0] - a[0], b[2] - a[2]); if (capEdges.has(edge(a, b))) upperLength += length; const buried = p => Math.abs(p[1] - terrain.height(p[0], p[2]) + .01) < .00002;
if (!buried(a) || !buried(b)) continue; lowerLength += length;
for (const t of [0, .25, .5, .75, 1]) { const x = a[0] + (b[0] - a[0]) * t, h = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t; assert.ok(Math.abs(h - terrain.height(x, z) + .01) < .00002); min = Math.min(min, h); max = Math.max(max, h); }
}
assert.ok(Math.abs(upperLength - 71.344) < .002); assert.ok(Math.abs(lowerLength - 71.344) < .002); assert.ok(max - min > 1); });
test('the Li Dazhao forecourt has two broad stone shoulders seated between the path and the original plinth', () => {
const ctx = H.createContext(); H.loadScripts(ctx, ['data', 'math', 'geometry', 'models', 'footprints', 'architecture-v30', 'landscape-v42', 'm2c1-runtime-core', 'm2c1-runtime-landmarks']);
const y = ctx.YY, terrain = y.CampusTerrain, feature = y.CAMPUS.features.find(f => f.properties.pickId === 1111); terrain.configure(H.readJSON('data/campus-relief.json'), H.readJSON('data/terrain-ground-faces.json'));
const { centre: [cx, cz], rotation } = feature.properties, cs = Math.cos(rotation), s = Math.sin(rotation), paving = [], spans = new Map(); y.LiMemorialCourt.emit({ add(key, geometry) {
if (!key.startsWith('site-walk-') && !key.startsWith('site-steps-')) return; const v = terrain.warp(key, geometry).v, u = [], z = [];
for (let i = 0; i < v.length; i += 8) { const dx = v[i] - cx, dz = v[i + 2] - cz; u.push(cs * dx - s * dz); z.push(s * dx + cs * dz); }
for (let i = 0; i < v.length; i += 24) { const face = [0, 8, 16].map(k => Array.from(v.subarray(i + k, i + k + 3))), normal = y.M.cross(y.M.sub(face[1], face[0]), y.M.sub(face[2], face[0])); if (normal[1] > .25 * Math.hypot(...normal)) paving.push(...face.flat()); }
spans.set(key, [Math.min(...u), Math.max(...u), Math.min(...z), Math.max(...z)]); } });
for (const [name, width, depth] of [['outer', 3.62, 3.44], ['inner', 2.82, 2.54]]) { const b = spans.get('site-steps-li1111-' + name); [-width / 2, width / 2, -depth / 2, depth / 2].forEach((n, i) => assert.ok(Math.abs(b[i] - n) < .01)); }
terrain.registerDecks(paving); const world = v => [cx + s * v, cz + cs * v], floor = v => terrain.walkFloor(...world(v));
const pth = floor(3.1), outer = floor(1.58), inner = floor(1.12), aboveRoad = pth - terrain.ground(...world(3.1)) - .12;
assert.ok(aboveRoad > .003 && aboveRoad < .02); assert.ok(outer - pth > .07 && outer - pth < .11 && inner - outer > .09 && inner - outer < .12);
const oldToe = terrain.objectHeight(1111, cx, cz) + .12 + .20; assert.ok(floor(0) > oldToe && floor(0) < oldToe + .04); });
test('the ringed office ginkgo alone has two low forks and retains its root and distal rings at every quality', () => {
const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry', 'models', 'm2c2-bake-water', 'site-fabric', 'm2c1-runtime-core']); const { SiteFabric: s, Trees46: T, CanopyBranches: B } = ctx.YY;
const key = 'tree46-broad-3-wood', privateKey = 'office-ginkgo-broad-3-wood'; s.configure(fit, finishes, [[850266, -14476, 1219, 1024]]); const rows = new Float32Array(56); rows[21] = 850266; rows[49] = 850265;
assert.equal(s.filterTrees(key, rows, new Float32Array(10)).data[21], 850265); assert.equal(s.filterTrees('tree46-broad-3-light', rows, new Float32Array(10)), null);
assert.equal(s.filterTrees('tree46-broad-3-shade', rows, new Float32Array(10)), null); const original = T.geometry('broad', 3).wood; for (const [lod, src] of [original, ...original.qualityLods].entries()) {
const base = B.wood(key, src, lod).v, wood = B.wood(privateKey, src, lod).v, n = [8, 6, 4][lod], t = lod ? n : 10, len = k => (3 * k - 2) * 3 * 8; let oldCut = 0, newCut = 0; for (const [limb, expected] of [1.59, 1.785].entries()) {
const start = 5 * (len(t) + len(n)) + limb * 4 * len(n), extra = [8, 6, 4][lod], offset = extra * 6 * n * 8, first = start + limb * offset; assert.deepEqual(wood.subarray(newCut, first), base.subarray(oldCut, start));
const y = Array.from({ length: n }, (_, i) => wood[first + i * 6 * 8 + 1]).reduce((a, b) => a + b) / n; assert.ok(Math.abs(15 * y - expected) < .001);
for (let i = 0; i < n; i++) assert.deepEqual(wood.slice(first + (extra * 6 * n + 6 * i + 5) * 8, first + (extra * 6 * n + 6 * i + 5) * 8 + 3), base.slice(start + (6 * i + 5) * 8, start + (6 * i + 5) * 8 + 3));
oldCut = start + 6 * n * 8; newCut = oldCut + (limb + 1) * offset; }
assert.deepEqual(wood.subarray(newCut), base.subarray(oldCut)); } });
test('Weixiu No. 29 has a terrain-following public parking surface east of the annex', () => { const scope = H.createContext(); H.loadScripts(scope, ['math', 'geometry', 'site-fabric', 'm2c1-runtime-core']);
const y = scope.YY, t = y.CampusTerrain; y.CAMPUS = { features: H.readJSON('data/campus.json').features.filter(f => f.properties.pickId === 864) };
y.Landscape42 = { ...y.Landscape42, elevation: () => 0 }; t.configure(H.readJSON('data/campus-relief.json')); y.SiteFabric.configure({ roofFactors: [], pavements: [], stepRuns: [], curbs: [], willows: [] }, {});
const contacts = []; let draws = 0, area = 0; H.isolateSiteEmit(y, [], () => y.SiteFabric.emit({ add(key, g, matrix, colour, meta) { if (key !== 'site-walk-weixiu29-parking') return;
draws++; assert.equal(meta[0], 55); assert.equal(meta[1], 0); const v = t.warp(key, g).v; for (let i = 0; i < v.length; i += 24) {
const dx = v[i + 8] - v[i], dz = v[i + 10] - v[i + 2], ex = v[i + 16] - v[i], ez = v[i + 18] - v[i + 2], faceArea = (dz * ex - dx * ez) / 2; assert.ok(faceArea > 0); area += faceArea;
for (const j of [i, i + 8, i + 16]) { assert.ok(v[j] > -539 && v[j] < -525 && v[j + 2] >= -335 && v[j + 2] < -311); assert.ok(Math.abs(v[j + 1] - t.height(v[j], v[j + 2]) - .092) < .0001); contacts.push(v[j], v[j + 1], v[j + 2]); } }
} }, [], [])); assert.equal(draws, 1); assert.ok(area > 230 && area < 235); contacts.crossingEnd = 0; t.registerDecks(contacts);
for (const [x, z] of [[-533, -333], [-529, -325], [-534, -314]]) { assert.ok(Math.abs(t.walkFloor(x, z) - (t.height(x, z) + .092)) < .0001); assert.equal(t.walkFloor(x, z, true), null); }
assert.equal(t.walkFloor(-526, -314), null); });
test('the short southwest Shaohai planting pairs four low crowns with twig bases in dry soil', () => { const scope = H.createContext(); H.loadScripts(scope, ['math', 'geometry', 'visibility', 'm2c1-runtime-core', 'site-fabric']);
const y = scope.YY, t = y.CampusTerrain; y.CAMPUS = { features: H.readJSON('data/campus.json').features.filter(f => f.properties.pickId === 246) };
y.Landscape42 = { ...y.Landscape42, elevation: () => 0 }; t.configure(H.readJSON('data/campus-relief.json')); y.SiteFabric.configure({ roofFactors: [], pavements: [], stepRuns: [], curbs: [], willows: [] }, {});
const wood = [], leaves = []; H.isolateSiteEmit(y, [], () => y.SiteFabric.emit({ add(key, g, matrix, colour, meta, uv) { if (!key.startsWith('site-island-shore-') || meta[1] !== 0) return;
const woodKey = key === 'site-island-shore-twigs-0'; assert.ok(woodKey || key === 'site-island-shore-leaves-0'); assert.equal(meta[0], woodKey ? 6 : 45); if (!woodKey) assert.deepEqual(Array.from(uv), [2, -2, 1, 1]);
const row = new Float32Array(28); row.set(matrix); row[20] = meta[0]; t.place(key, row, y.Visibility.prepare(row, g), g); const [x, , z] = row.slice(12, 15); assert.ok(x >= -426 && x <= -420 && z >= 92 && z <= 97);
(woodKey ? wood : leaves).push(Array.from(row.slice(0, 16))); if (!woodKey) return; const foot = new Set();
for (let i = 0; i < g.v.length; i += 8) if (g.v[i + 1] < .03) { const [wx, wy, wz] = y.M.apply(row, [g.v[i], g.v[i + 1], g.v[i + 2], 1]); const cover = t.height(wx, wz) + .02 - wy; assert.ok(cover > 0 && cover < .065); foot.add([g.v[i], g.v[i + 1], g.v[i + 2]].join(',')); }
assert.equal(foot.size, 44); } }, [], [])); assert.equal(wood.length, 4); assert.deepEqual(leaves, wood); });
test('the east straight flag platform carries three concentric pole shoes on one level surface', () => {
const scope = H.createContext(); H.loadScripts(scope, ['math', 'geometry', 'visibility', 'm2c2-runtime-offline-west', 'm2c1-runtime-core', 'site-fabric']);
const y = scope.YY; y.CAMPUS = { features: H.readJSON('data/campus.json').features.filter(f => f.properties.pickId === 248) }; y.Landscape42 = { ...y.Landscape42, elevation: () => 0 };
const centre = [320.8, 628.6], t = y.CampusTerrain; t.configure(H.readJSON('data/campus-relief.json')); const surfaceHeight = y.WusiTrackApron.heightAt, grade = surfaceHeight(...centre, t.objectHeight);
assert.ok(Math.abs(grade - 6.4576) < .0001); y.WusiTrackApron.heightAt = (x, z, getHeight) => { assert.ok(Math.hypot(x - centre[0], z - centre[1]) < .0001); assert.equal(getHeight, t.objectHeight); return surfaceHeight(x, z, getHeight); };
y.SiteFabric.configure({ roofFactors: [], pavements: [], stepRuns: [], curbs: [], willows: [] }, {}); const pieces = new Map(); H.isolateSiteEmit(y, [], () => y.SiteFabric.emit({ add(key, g, matrix, colour, meta) {
if (!key.startsWith('wusi248-flag-')) return; assert.equal(meta[1], 248); assert.equal(meta[0], key.endsWith('metal') ? 29 : 10);
const row = new Float32Array(28); row.set(matrix); row.set(meta, 20); t.place(key, row, y.Visibility.prepare(row, g), g);
const xyz = []; for (let i = 0; i < g.v.length; i += 8) xyz.push(y.M.apply(row, [...g.v.slice(i, i + 3), 1]).slice(0, 3)); pieces.set(key.slice('wusi248-flag-'.length), { v: g.v, row, xyz }); } }, [], [])); assert.equal(pieces.size, 3);
const cap = pieces.get('cap'), metal = pieces.get('metal'), top = grade + .40; assert.equal(cap.xyz.length, 6); assert.ok(cap.xyz.every(p => Math.abs(p[1] - top) < .00001));
const dx = cap.xyz[1][0] - cap.xyz[0][0], dz = cap.xyz[1][2] - cap.xyz[0][2]; assert.ok(Math.abs(Math.hypot(dx, dz) - 11.4) < .00001 && Math.abs(dx / dz - .05 / .99875) < 1e-7);
assert.ok(Math.abs(Math.hypot(cap.xyz[2][0] - cap.xyz[1][0], cap.xyz[2][2] - cap.xyz[1][2]) - 2.4) < .00001); const at = (depth, along) => y.M.apply(cap.row, [depth, 0, along, 1]), surfaces = cap.xyz.flat();
surfaces.obstacles = [...pieces.get('sides').xyz, ...metal.xyz].flat(); t.registerDecks(surfaces); for (const [along, h] of [[-4.07, 11.3], [0, 12.2], [4.07, 11.3]]) { const [x, , z] = at(0, along), rings = new Map();
for (let i = 0; i < metal.v.length; i += 8) { const rad = Math.hypot(metal.v[i], metal.v[i + 2] - along); if (rad > .319) continue; const k = metal.v[i + 1] - .40; rings.set(k, Math.max(rad, rings.get(k) || 0)); }
assert.ok(Math.abs(Math.max(...rings.keys()) - h) < .00001); assert.deepEqual([...new Set([...rings.values()].map(r => Math.round(r * 1000)))].sort((a, b) => a - b), [34, 165, 315]);
assert.ok(Math.abs(t.walkFloor(x, z) - top) < .00001); assert.ok(t.wallHits(x, z, top + .23, top + 1.68, .22)); }
const testHit = (d, s, feet) => { const [x, , z] = at(d, s); return t.wallHits(x, z, feet + .23, feet + 1.68, .22); };
for (const side of [-1, 1]) { assert.ok(testHit(side * 1.25, 1, grade)); assert.ok(testHit(.6, side * 5.76, grade)); assert.equal(testHit(side * 1.55, 1, grade), false); assert.equal(testHit(.6, side * 6.04, grade), false); }
assert.equal(testHit(.65, 1, top), false); }); }
// --- snow-mound ---
{ const ctx = H.createContext();
H.loadScripts(ctx, ['data', 'math', 'geometry', 'models', 'footprints', 'architecture-v30', 'heritage-data', 'm2c1-bake-adapters', 'm2c2-bake-mid', 'm2c2-runtime-offline-west', 'landscape-v42', 'visibility', 'm2c1-runtime-site', 'site-fabric', 'm2c1-runtime-core']);
const Y = ctx.YY, T = Y.CampusTerrain, survey = H.readJSON('data/site-survey.json'); Y.SiteFabric.configure(survey, {}, []); T.configure(H.readJSON('data/campus-relief.json'));
const tomb = Y.CAMPUS.features.find(f => f.properties.pickId === 1105);
test('the gate-side entrance faces fifteen level treads up to the Snow memorial crest', () => { const index = survey.stepRuns.findIndex(r => r[0] === 438), [foot, top] = survey.stepRuns[index][2], entry = Y.CijiGate.tombApproach();
const dx = top[0] - foot[0], dz = top[1] - foot[1], length = Math.hypot(dx, dz), gap = Math.hypot(entry.p[0] - foot[0], entry.p[1] - foot[1]); assert.ok(gap > .95 && gap < 1.15);
assert.ok((foot[0] - entry.p[0]) * Math.sin(entry.yaw) - (foot[1] - entry.p[1]) * Math.cos(entry.yaw) > .999 * gap); assert.ok((dx * Math.sin(entry.yaw) - dz * Math.cos(entry.yaw)) / length > .999);
const v = T.warp('site-steps-' + index, { v: [] }).v, levels = []; for (let i = 0; i < v.length; i += 24) { if (v[i + 4] < .99) continue; assert.ok(Math.abs(v[i + 1] - v[i + 9]) < 1e-5 && Math.abs(v[i + 1] - v[i + 17]) < 1e-5);
const x = (v[i] + v[i + 8] + v[i + 16]) / 3, z = (v[i + 2] + v[i + 10] + v[i + 18]) / 3; assert.ok(Math.abs(Y.SiteFabric.treadHeight(x, z) - v[i + 1]) < .001); if (!levels.includes(v[i + 1])) levels.push(v[i + 1]); }
assert.equal(levels.length, 15); assert.ok(levels.at(-1) - levels[0] > 1.80); assert.ok(levels.slice(1).every((h, i) => h - levels[i] > .07 && h - levels[i] < .17)); const centre = tomb.properties.centre;
assert.ok(Math.abs(T.objectHeight(1105, ...centre) - T.height(...centre)) < .04); assert.ok(T.height(...centre) - T.height(...entry.p) > 1.9); }); function renderTomb() {
const rows = [], ink = new Proxy({ measureText(t) { return { width: 40 * t.length }; } }, { get: (o, k) => k in o ? o[k] : () => {} });
const builder = Object.assign(Object.create(Y.Builder.prototype), { cache: {}, ctx: ink, signs: new Map(), nSigns: 0, e: { add(key, g, m, c0, meta) { const data = new Float32Array(28); data.set(m); data.set(Y.M.color(c0), 16); data.set(meta, 20); rows.push({ key, g, data }); } } });
Y.Heritage31.render(builder, tomb); Y.SnowMemorial.emit(builder.e); return rows; }
const world = (m, x, y, z) => Y.M.apply(m, [x, y, z, 1]);
const placeTomb = row => { const { key, data, g } = row, shape = T.warp(key, g) || g, sp = Y.Visibility.prepare(data, shape); T.place(key, data, sp, shape, shape !== g); return shape; };
test('a single hewn stone seats the gate-facing tablet and the two visitor flags follow soil', () => {
const rows = renderTomb(), base = rows.find(r => r.key === 'snow1105-hewn-base'), boxes = rows.filter(r => r.key === 'box'), earth = rows.find(r => r.key === 'site-walk-snow-earth');
assert.equal(boxes.length, 3); const ink = rows.filter(r => r.key === 'plane'); assert.equal(ink.length, 6); const support = require('../tools/ground-footings.cjs')((x, z) => ({ floor: T.height(x, z) + .035 }));
support.register(base.key, base.data, () => base.g); const soilMesh = placeTomb(earth); placeTomb(base); for (const r of boxes.concat(ink)) placeTomb(r);
const tablet = boxes.find(r => r.data[5] > .3), d = tablet.data, top = base.data[13] + base.data[5] / 2; assert.ok(Math.abs(Math.abs(d[0]) / d[5] - 1.77) < .02); assert.ok(Math.abs(d[10]) > .22);
assert.ok(Math.abs(d[13] - d[5] / 2 - top) < .0001); const fits = support.corrections(); assert.ok(fits[base.key][1] > 0 && fits[base.key][1] < 160); T.fitFootings(base.key, base.data, Y.Visibility.prepare(base.data, base.g), base.g, fits);
const seatVertices = new Set(), seatTriangles = [];
for (let i = 0; i < base.g.v.length; i += 24) { const v = base.g.v; if ([i, i + 8, i + 16].every(j => v[j + 1] === .5)) seatTriangles.push([i, i + 8, i + 16].map(j => world(base.data, v[j], .5, v[j + 2]))); }
for (let i = 0; i < base.g.v.length; i += 8) { const v = base.g.v, p = world(base.data, v[i], v[i + 1], v[i + 2]); if (v[i + 1] === -.5) assert.ok(p[1] <= T.height(p[0], p[2]) + .035);
if (v[i + 1] === .5) { seatVertices.add(v[i] + ',' + v[i + 2]); assert.ok(Math.abs(p[1] - top) < .0001); } }
assert.ok(seatVertices.size >= 10); const inside = (p, tri) => tri.every((a, i) => { const b = tri[(i + 1) % 3]; return (b[0] - a[0]) * (p[2] - a[2]) - (b[2] - a[2]) * (p[0] - a[0]) <= 1e-6; });
for (const x of [-.5, .5]) for (const z of [-.5, .5]) assert.ok(seatTriangles.some(t => inside(world(d, x, -.5, z), t))); for (const row of ink) {
const m = row.data; assert.ok(m[10] < -.99); assert.ok(Math.abs(m[12] - d[12]) + Math.abs(m[0] / 2) < Math.abs(d[0] / 2));
assert.ok(Math.abs(m[13] - d[13]) + m[5] / 2 < d[5] / 2); assert.ok(Math.abs(d[14] - Math.abs(d[10]) / 2 - m[14] - .003) < .001); }
for (const r of boxes.filter(r => r !== tablet)) { const m = r.data; assert.ok(Math.abs(m[5] - .024) < .001); assert.ok(m[14] < base.data[14] - .6);
for (const u of [-.5, .5]) for (const v of [-.5, .5]) { const p = world(m, u, .5, v), gap = p[1] - T.height(p[0], p[2]); assert.ok(gap > .13 && gap < .164); } }
assert.ok(soilMesh.v.length > 100); });
test('archived podium cubes and atlas rows match the corrected visitor geometry', () => { const [cx, cz] = tomb.properties.centre; for (const [i, [height, depth]] of [[1, .24], [.28, 3.4], [.22, 1.65]].entries()) {
const old = new Float32Array(28); old[5] = height; old[10] = -depth; old[21] = 1105; Y.SnowMemorial.fitLegacyBox(old, 0); assert.ok(Math.abs(old[5] - [.70, .024, .024][i]) < 1e-5);
const once = old.slice(); Y.SnowMemorial.fitLegacyBox(old, 0); assert.deepEqual(old, once); }
const old = new Float32Array(28); old[0] = -1; old[5] = .075; old[10] = -1; old[12] = cx; old[13] = 1.27; old[14] = cz + .603; old[20] = 8; old[21] = 1105;
assert.ok(Y.SnowMemorial.fitLegacyLabel(old, 0)); assert.ok(Math.abs(old[13] - 1.029) < .001); assert.equal(Y.SnowMemorial.fitLegacyLabel(old, 0), false); }); }
