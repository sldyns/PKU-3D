'use strict';
const { test, assert, fs, path, vm, crypto, zlib, ...H } = require('./helpers/vm-harness.cjs'); const plain = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
// --- initial-reflection ---
{ function fixture({ waterCount = 2, mixed = false, noBounds = false, animated = false } = {}) { let clock = 0, id = 0, gpu = 0, failUpload = false; const idle = new Map(), glCalls = [], draws = []; const context = vm.createContext({
YY: {}, performance: { now: () => clock += .25 }, requestIdleCallback: fn => { idle.set(++id, fn); return id; }, cancelIdleCallback: key => idle.delete(key) });
H.loadScripts(context, ['math', 'visibility', 'reflection-footprint', 'engine']); const C = vm.runInContext('({Map,Set,Float32Array,Uint16Array,WeakMap})', context), Y = context.YY;
Y.Atmosphere = { fog: () => [0, 0, 0, 0] }; Y.DATA = { toWorld: () => [0, 0] }; const gl = new Proxy({}, { get(target, name) { if (name in target) return target[name]; if (/^[A-Z_0-9]+$/.test(name)) return target[name] = String(name);
return target[name] = () => { glCalls.push(name); if (name === 'bufferData' && failUpload) throw Error('upload failed'); if (['createBuffer', 'createVertexArray', 'fenceSync'].includes(name)) return { gpu: ++gpu }; if (name === 'isContextLost') return false; };
} }); const e = Object.assign(Object.create(Y.Engine.prototype), { gl, canvas: { width: 1440, height: 1000, clientWidth: 1440, clientHeight: 1000 }, aspect: 1.44,
shadowSize: 2048, buckets: new C.Map(), visibilityCaches: new C.Map(), stats: { instances: 64, triangles: 64, visibilityBuilds: 0, instanceUploadBytes: 0 },
meshResources: [], shadowDirty: true, frameFences: [], shadowTarget: { f: {} }, reflectTarget: { f: {}, w: 896, h: 622 }, sceneTarget: { msF: {} }, shadow: {}, main: {}, lastReflection: -1, frame: 0 });
const waters = [], vertices = new C.Float32Array([-2, 0, -2, 0, 1, 0, 0, 0, 2, 0, -2, 0, 1, 0, 0, 0, -2, 0, 2, 0, 1, 0, 0, 0]); for (let i = 0; i < 64; i++) { const water = i < waterCount, count = water && mixed && i === 0 ? 2 : 1;
const data = new C.Float32Array(28 * count), spatial = new C.Float32Array(5 * count), x = i % 15 - 7, z = Math.floor(i / 15) - 2; for (let j = 0; j < count; j++) {
const d = j * 28, s = j * 5; data[d] = data[d + 5] = data[d + 10] = data[d + 15] = 1; data[d + 12] = x; data[d + 13] = water ? i * .5 : 2; data[d + 14] = z;
data[d + 20] = water && j === 0 ? 4 : i % 17 === 0 ? 44 : 0; data[d + 21] = i === 3 ? 950001 : i + 1; data[d + 22] = water && animated ? 1 : 0; data[d + 23] = 1.5; spatial.set([x, data[d + 13], z, 3, 1], s); }
const resource = { vertexCount: 3, vertexBuffer: {}, indexBuffer: null, vertexPublication: water ? 0 : 1 }; if (water && !noBounds) resource.waterBounds = [0, 0, 0, 2, 0, 2]; e.meshResources.push(resource);
const b = { data, spatial, count, vertexCount: 3, detailWidth: 0, passes: new C.Map(), resource, tag: i }; Y.Visibility.compile(b); e.prepareRanges(b); b.preparedCompiled = true; e.buckets.set('b' + i, b);
if (water) waters.push({ b, resource, index: i }); }
e.preparedInstanceCount = e.buckets.size;
e.draw = function (program, vp, eye, pass) { draws.push({ pass, vp: plain(vp), eye: plain(eye), scissor: plain(this.reflectionCullRect), planes: plain(this.reflectionFootprintPlanes) }); this.visibleScene(vp, pass === 1 ? 0 : pass); };
e.sky = () => {}; e.present = () => {}; e.frameAvailable = () => true; const camera = { eye: [0, 40, 50], target: [0, 0, 0], fov: .8, offsetX: -.18, offsetY: .07 };
const state = { hour: 10.5, season: 1, weather: 0, time: 0, selected: 0, isolate: 0, explode: 0, detailLOD: false, vegetation: true, routeEdges: new C.Set([1]), bucketSpatialIndex: false };
const step = (budget = 8) => { assert.ok(idle.size); const [key, fn] = idle.entries().next().value; idle.delete(key); const before = glCalls.length; fn({ timeRemaining: typeof budget === 'function' ? budget : () => budget }); assert.equal(glCalls.length, before); };
const finishIdle = () => { let n = 0; while (idle.size) { assert.ok(++n < 100); step(); } }; const publish = (i = 0, invalid = false) => { const v = vertices.slice(); if (invalid) v[9] = 1; e.preparedVertices(waters[i].index, v); };
const publishAll = (invalid = false) => { for (let i = 0; i < waters.length; i++) publish(i, invalid); }; function render() { e.render(camera, state);
const visibility = [...e.visibilityCaches].sort((a, b) => a[0] - b[0]).map(([slot, c]) => ({ slot, key: c.key, items: c.items.map(i => [i.b.tag, i.record.offset, i.record.count, i.ranges]),
drawItems: c.drawItems.map(i => [i.b.tag, i.record.offset, i.record.count, i.pageRange208]), clearStart: c.clearStart, drawClearStart: c.drawClearStart, submitted: c.submitted, triangles: c.triangles, culled: c.culled,
bytes: Buffer.from(e.instanceStreams.get(slot).data.buffer, 0, e.instanceStreams.get(slot).used * 4).toString('hex') }));
return plain({ visibility, draws, vp: e.vp, lightVP: e.lightVP, projection: e.projection, refVP: e.refVP, sun: e.sun, waterLevel: e.waterLevel, shadowCenter: e.shadowCenter, shadowRadius: e.shadowRadius }); }
return { e, C, Y, context, camera, state, waters, vertices, idle, glCalls, draws, step, finishIdle, publish, publishAll, render, prepare() { e.prepareInitialVisibility(camera, state); }, ready() { publishAll(); this.prepare(); finishIdle(); }, failUploads() { failUpload = true; } };
}
const released = f => { assert.equal(f.idle.size, 0); assert.equal(f.e.initialVisibilityJob, null); assert.equal(f.e.initialReflectionWait, null); assert.equal(f.e.initialVisibilityPlans, null); assert.equal(f.e.initialVisibilityStats.retainedBytes, 0); };
const reflectionOnly = f => f.draws.find(d => d.pass === 3);
test('main/shadow finish without water; final successful water event queues slot3 once', async () => { const f = fixture(), ordinary = fixture(); f.prepare(); f.finishIdle();
assert.deepEqual([...f.e.initialVisibilityPlans.keys()], [0, 2]); assert.equal(f.e.initialVisibilityJob, null); assert.equal(f.e.initialReflectionWait.pending.size, 2); assert.equal(f.idle.size, 0);
f.publish(0); assert.equal(f.idle.size, 0); assert.equal(f.e.initialReflectionWait.pending.size, 1); const live = [f.e.state, f.e.camera, f.e.waterLevel, f.e.refVP, f.e.reflectionCullRect, f.e.reflectionFootprintPlanes];
f.publish(1); assert.equal(f.idle.size, 1); assert.equal(f.e.initialVisibilityStats.reflectionStartedAt, undefined); f.finishIdle(); assert.deepEqual([...f.e.initialVisibilityPlans.keys()], [0, 2, 3]);
assert.deepEqual([f.e.state, f.e.camera, f.e.waterLevel, f.e.refVP, f.e.reflectionCullRect, f.e.reflectionFootprintPlanes], live); assert.ok(f.waters.every(({ b }) => !b.reflectionFootprintWorld));
assert.equal(f.e.initialVisibilityStats.failed, undefined); assert.equal(f.e.initialVisibilityStats.reflectionFailed, undefined); await f.e.finishPrepared(async () => {}); ordinary.publishAll();
assert.deepEqual(f.render(), ordinary.render()); assert.equal(f.e.initialVisibilityStats.adoptedMask, 13); assert.equal(f.e.initialVisibilityStats.adopted, 3); assert.equal(reflectionOnly(f).planes.length, 8);
assert.ok(f.waters.every(({ b }) => b.reflectionFootprintWorld)); released(f); });
test('water already ready and water arriving during main/shadow both schedule one later reflection job', () => { for (const timing of ['before', 'during']) { const f = fixture(); if (timing === 'before') f.publishAll(); f.prepare();
if (timing === 'during') { while (!f.e.initialVisibilityPlans.has(0)) f.step(); const mainJob = f.e.initialVisibilityJob; f.publishAll(); assert.equal(f.e.initialVisibilityJob, mainJob); assert.equal(f.idle.size, 1); }
f.finishIdle(); assert.equal(f.e.initialVisibilityStats.completed, 3); assert.equal(f.idle.size, 0); f.render(); assert.equal(f.e.initialVisibilityStats.adoptedMask, 13); released(f); } });
test('completed-null footprint is ready; never confuse shared buffer or bounds with publication', () => { const f = fixture(), ordinary = fixture(); f.prepare(); f.finishIdle();
assert.ok(f.waters.every(({ resource, b }) => resource.vertexBuffer && b.waterRanges)); assert.equal(f.e.initialVisibilityStats.completed, 2);
f.publishAll(true); ordinary.publishAll(true); assert.ok(f.waters.every(({ resource }) => resource.vertexPublication === 1 && resource.reflectionFootprint === null)); f.finishIdle(); assert.equal(f.e.initialVisibilityStats.completed, 3);
assert.deepEqual(f.render(), ordinary.render()); assert.equal(reflectionOnly(f).planes, null); assert.equal(f.e.initialVisibilityStats.adoptedMask, 13); });
test('no water queues no reflection wait/job', () => { const f = fixture({ waterCount: 0 }); f.prepare(); f.finishIdle(); assert.equal(f.e.initialVisibilityStats.completed, 2);
assert.ok(!f.e.initialReflectionWait); assert.equal(f.idle.size, 0); f.render(); assert.ok(!reflectionOnly(f)); });
test('explicit main matrix participates in slot3 key even with unchanged reflected matrix', () => { const f = fixture(); f.ready(); const context = f.e.initialVisibilityPlans.get(3), jobSources = context.reflectionSources;
assert.ok(jobSources.every(s => s.bucket.resource === s.resource)); const frame = f.e.frameMatrices(f.camera, f.state), view = f.e.reflectionView(f.e.initialVisibilityPlans.get(0).plan, f.camera, f.state, frame.projection);
const descriptor = f.e.reflectionDescriptor(f.e.initialVisibilityPlans.get(0).plan, frame.vp, view.vp, view.waterLevel, f.e.canvas, f.e.reflectTarget, f.state, new f.C.WeakMap());
const first = f.e.visiblePlanContext(view.vp, 3, f.state, f.camera, descriptor).key, mainVP = frame.vp.slice(); mainVP[12] += .001;
assert.notEqual(f.e.visiblePlanContext(view.vp, 3, f.state, f.camera, { ...descriptor, mainVP }).key, first); });
test('first real render cancels waiting and queued slot3; late publication cannot resurrect work', () => { for (const queued of [false, true]) { const f = fixture(); f.prepare(); f.finishIdle(); if (queued) f.publishAll();
const stale = f.idle.values().next().value; f.render(); released(f); if (!queued) f.publishAll(); if (stale) stale({ timeRemaining: () => 8 }); released(f); } });
test('optional footprint failure preserves finished main/shadow plans', () => { const f = fixture(), ordinary = fixture(); f.prepare(); f.finishIdle(); f.publishAll(); ordinary.publishAll();
const planes = f.Y.ReflectionFootprint.planes; f.Y.ReflectionFootprint.planes = () => { throw Error('optional footprint failure'); }; f.finishIdle(); f.Y.ReflectionFootprint.planes = planes;
assert.match(f.e.initialVisibilityStats.reflectionFailed, /optional footprint failure/); assert.equal(f.e.initialVisibilityStats.failed, undefined);
assert.deepEqual([...f.e.initialVisibilityPlans.keys()], [0, 2]); assert.deepEqual(f.render(), ordinary.render()); assert.equal(f.e.initialVisibilityStats.adoptedMask, 5); released(f); });
test('source drift between reflection slices cancels only slot3', () => { const f = fixture(); f.prepare(); f.finishIdle(); f.publishAll(); let deadlines = 0; f.step(() => ++deadlines <= 2 ? 8 : 0);
assert.ok(f.e.initialVisibilityJob?.reflection); f.waters[0].resource.reflectionFootprint = { ...f.waters[0].resource.reflectionFootprint };
f.finishIdle(); assert.deepEqual([...f.e.initialVisibilityPlans.keys()], [0, 2]); assert.equal(f.e.initialVisibilityStats.reflectionCancelled, true); f.render(); assert.equal(f.e.initialVisibilityStats.adoptedMask, 5); released(f); });
test('failed vertex upload never declares readiness', () => { const f = fixture(); f.prepare(); f.finishIdle(); f.failUploads(); assert.throws(() => f.publish(0), /upload failed/); assert.equal(f.waters[0].resource.vertexPublication, 0);
assert.equal(f.e.initialReflectionWait.pending.size, 2); assert.equal(f.idle.size, 0); });
test('page208 successful logical publication, not aliased VBO, releases readiness', () => { const f = fixture(); f.prepare(); f.finishIdle();
const members = f.waters.map(w => w.resource), arr = new f.C.Float32Array(48); arr.set(f.vertices, 0); arr.set(f.vertices, 24);
const page = { members, vertexBytes: 192, indexBytes: 12, vertexSeen: [false, false], indexSeen: [false, false], indexRemaining208: 2, packedIndices208: null };
members.forEach((m, i) => Object.assign(m, { page208: page, pageMember208: i, pageVertexBase208: i * 3, indexByteOffset208: i * 6, buffer: { offset: i * 96, length: 24 }, originalIndexed208: false }));
f.e.pages208 = [page]; f.e.preparedVertices(0, new f.C.Float32Array(arr.buffer, 0, 24)); assert.ok(members[1].vertexBuffer); assert.equal(members[0].vertexPublication, 1); assert.equal(members[1].vertexPublication, 0);
assert.equal(f.e.initialReflectionWait.pending.size, 1); assert.equal(f.idle.size, 0); f.e.preparedVertices(1, new f.C.Float32Array(arr.buffer, 96, 24)); assert.equal(members[1].vertexPublication, 1); assert.equal(f.idle.size, 1);
f.finishIdle(); assert.equal(f.e.initialVisibilityStats.completed, 3); assert.throws(() => f.e.preparedVertices(1, new f.C.Float32Array(arr.buffer, 96, 24)), /Invalid/); assert.equal(members[1].vertexPublication, 1); });
test('empty idle budget defers reflection descriptor setup and preserves one callback', () => { const f = fixture(); f.prepare(); f.finishIdle(); f.publishAll(); f.step(0);
assert.equal(f.e.initialVisibilityStats.reflectionStartedAt, undefined); assert.equal(f.idle.size, 1); assert.ok(f.waters.every(({ b }) => !b.reflectionFootprintWorld)); f.finishIdle(); assert.equal(f.e.initialVisibilityStats.completed, 3);
});
test('reflection-only cancellation never consumes a main/shadow idle callback', () => { const f = fixture(); f.prepare(); while (!f.e.initialVisibilityPlans.has(0)) f.step();
const job = f.e.initialVisibilityJob, callback = f.idle.values().next().value; assert.ok(job && !job.reflection);
f.e.cancelInitialReflection(); assert.equal(f.e.initialVisibilityJob, job); assert.equal(f.idle.values().next().value, callback);
f.finishIdle(); assert.deepEqual([...f.e.initialVisibilityPlans.keys()], [0, 2]); f.publishAll(); assert.equal(f.idle.size, 0); });
test('a stale slot3 callback cannot publish or cancel a newer main/shadow job', () => { const f = fixture(); f.prepare(); f.finishIdle(); f.publishAll(); const stale = f.idle.values().next().value;
f.prepare(); const job = f.e.initialVisibilityJob; stale({ timeRemaining: () => 8 }); assert.equal(f.e.initialVisibilityJob, job); assert.equal(f.idle.size, 1);
f.finishIdle(); assert.equal(f.e.initialVisibilityStats.completed, 3); f.render(); assert.equal(f.e.initialVisibilityStats.adoptedMask, 13); released(f); });
test('water bucket replacement while waiting cancels reflection only', () => { const f = fixture(); f.prepare(); f.finishIdle(); f.waters[0].b.resource = { ...f.waters[0].resource }; f.publishAll();
assert.deepEqual([...f.e.initialVisibilityPlans.keys()], [0, 2]); assert.equal(f.idle.size, 0); assert.equal(f.e.initialVisibilityStats.reflectionCancelled, true); });
test('mixed, unbounded and animated water retain conservative fallback after every required publication', () => { for (const options of [{ mixed: true }, { noBounds: true }, { animated: true }]) {
const f = fixture(options), ordinary = fixture(options); f.prepare(); f.finishIdle(); assert.equal(f.e.initialReflectionWait.pending.size, 2); f.publish(1); assert.equal(f.idle.size, 0); f.publish(0); ordinary.publishAll(); f.finishIdle();
assert.deepEqual(f.render(), ordinary.render()); assert.equal(reflectionOnly(f).planes, null); assert.equal(f.e.initialVisibilityStats.adoptedMask, 13); released(f); } });
test('changed input or reflection target/switches discard stale slot3 and match synchronous render', () => {
const changes = [f => { f.camera.eye[0] += 2; }, f => { f.e.reflectTarget.w = 512; }, f => { f.e.reflectTarget = { ...f.e.reflectTarget }; }, f => { f.state.reflectionScissor = false; }, f => { f.state.reflectionFrustum = false; }, f => { f.state.reflectionFootprint = false; }];
for (const change of changes) { const f = fixture(), ordinary = fixture(); f.ready(); ordinary.publishAll(); change(f); change(ordinary);
assert.deepEqual(f.render(), ordinary.render()); assert.equal(f.e.initialVisibilityStats.adoptedMask & 8, 0); assert.ok(f.e.initialVisibilityStats.discarded > 0); released(f); } });
test('epoch, recompile, disposal and target replacement clear waiting or queued reflection work', () => { const actions = [f => f.e.invalidateBucketIndex(), f => f.e.compileBucket(f.waters[0].b), f => f.e.dispose()];
for (const action of actions) for (const queued of [false, true]) { const f = fixture(); f.prepare(); f.finishIdle(); if (queued) f.publishAll(); const stale = f.idle.values().next().value;
action(f); released(f); if (stale) stale({ timeRemaining: () => 8 }); released(f); }
const f = fixture(); f.prepare(); f.finishIdle(); f.e.reflectTarget = { ...f.e.reflectTarget }; f.publishAll(); released(f); assert.equal(f.e.initialVisibilityStats.reflectionStartedAt, undefined); });
test('publication, footprint and bucket-resource identity changes reject only stale reflection plans', () => {
const mutations = [f => f.e.preparedVertexPublished(f.waters[0].resource), f => { f.waters[0].resource.reflectionFootprint = { ...f.waters[0].resource.reflectionFootprint }; }, f => { f.waters[0].b.resource = { ...f.waters[0].resource }; }];
for (const mutate of mutations) { const f = fixture(), ordinary = fixture(); f.ready(); ordinary.publishAll(); mutate(f); assert.deepEqual(f.render(), ordinary.render()); assert.equal(f.e.initialVisibilityStats.adoptedMask, 5);
assert.equal(f.e.initialVisibilityStats.discarded, 1); released(f); } });
test('new scene initialization resets resource publication readiness', () => { const f = fixture(); f.e.beginPrepared({ version: 2, meshes: [{ vertexCount: 3, vertexPublication: 9 }], buckets: [], stats: {} });
assert.equal(f.e.meshResources[0].vertexPublication, 0); }); }
// --- initial-visibility ---
{ function fixture() { let clock = 0, id = 0, gpu = 0; const idle = new Map(), glCalls = [], draws = [];
const context = vm.createContext({ YY: {}, performance: { now: () => clock += .25 }, requestIdleCallback: fn => { idle.set(++id, fn); return id; }, cancelIdleCallback: key => idle.delete(key) });
H.loadScripts(context, ['math', 'visibility', 'engine']); const C = vm.runInContext('({Map,Set,Float32Array})', context), Y = context.YY; Y.Atmosphere = { fog: () => [0, 0, 0, 0] }; Y.DATA = { toWorld: () => [0, 0] };
const gl = new Proxy({}, { get(target, name) { if (name in target) return target[name]; if (/^[A-Z_0-9]+$/.test(name)) return target[name] = String(name); return target[name] = () => { glCalls.push(name); if (['createBuffer', 'createVertexArray', 'fenceSync'].includes(name)) return { gpu: ++gpu }; if (name === 'isContextLost') return false; }; } });
const e = Object.assign(Object.create(Y.Engine.prototype), { gl, canvas: { width: 1440, height: 1000, clientWidth: 1440, clientHeight: 1000 }, aspect: 1.44, shadowSize: 2048, buckets: new C.Map(), visibilityCaches: new C.Map(), stats: { instances: 64, triangles: 64, visibilityBuilds: 0, instanceUploadBytes: 0 }, meshResources: [], shadowDirty: true, frameFences: [], shadowTarget: { f: {} }, reflectTarget: { f: {}, w: 100, h: 80 }, sceneTarget: { msF: {} }, shadow: {}, main: {}, lastReflection: -1, frame: 0 });
const meshes = []; for (let i = 0; i < 64; i++) { const data = new C.Float32Array(28), spatial = new C.Float32Array(5), x = i % 15 - 7, z = Math.floor(i / 15) - 2;
data[0] = data[5] = data[10] = data[15] = 1; data[12] = x; data[13] = 2; data[14] = z; data[20] = i % 19 === 0 ? 4 : i % 17 === 0 ? 44 : 0; data[21] = i === 3 ? 950001 : i + 1; data[23] = i % 3; spatial.set([x, 2, z, 1, 1]);
const resource = meshes[i >> 1] || (meshes[i >> 1] = { vertexCount: 3, vertexBuffer: {}, indexBuffer: null }); const b = { data, spatial, count: 1, vertexCount: 3, detailWidth: 0, passes: new C.Map(), resource, tag: i };
Y.Visibility.compile(b); e.prepareRanges(b); b.preparedCompiled = true; e.buckets.set('b' + i, b); }
e.preparedInstanceCount = e.buckets.size; e.draw = function (program, vp, eye, pass) { draws.push({ pass, vp: plain(vp), eye: plain(eye) }); this.visibleScene(vp, pass === 1 ? 0 : pass); };
e.sky = () => {}; e.present = () => {}; e.frameAvailable = () => true; e.reflectionScissor = () => null; const camera = { eye: [0, 40, 50], target: [0, 0, 0], fov: .8, offsetX: -.18, offsetY: 0 };
const state = { hour: 10.5, season: 1, weather: 0, time: 0, selected: 0, isolate: 0, explode: 0, detailLOD: false, vegetation: true, routeEdges: new C.Set([1]), bucketSpatialIndex: false };
const finishIdle = () => { let count = 0; while (idle.size) { assert.ok(++count < 100); const [key, fn] = idle.entries().next().value; idle.delete(key); fn({ timeRemaining: () => 8 }); } assert.ok(!e.initialVisibilityStats?.failed); };
function render() { e.render(camera, state); const visibility = [...e.visibilityCaches].sort((a, b) => a[0] - b[0]).map(([slot, c]) => ({ slot, key: c.key, items: c.items.map(i => [i.b.tag, i.record.offset, i.record.count, i.ranges]),
draws: c.drawItems.map(i => [i.b.tag, i.record.offset, i.record.count, i.pageRange208]), clearStart: c.clearStart, drawClearStart: c.drawClearStart, submitted: c.submitted, triangles: c.triangles, culled: c.culled,
bytes: Buffer.from(e.instanceStreams.get(slot).data.buffer, 0, e.instanceStreams.get(slot).used * 4).toString('hex') }));
return plain({ visibility, draws, vp: e.vp, lightVP: e.lightVP, projection: e.projection, refVP: e.refVP, sun: e.sun, shadowCenter: e.shadowCenter, shadowRadius: e.shadowRadius }); }
return { e, C, camera, state, idle, glCalls, draws, finishIdle, render, prepare() { e.prepareInitialVisibility(camera, state); }, ready() { this.prepare(); finishIdle(); } }; }
const released = f => { assert.equal(f.idle.size, 0); assert.equal(f.e.initialVisibilityJob, null); assert.equal(f.e.initialVisibilityPlans, null); assert.equal(f.e.initialVisibilityStats.retainedBytes, 0); };
test('CPU plans survive final geometry validation and match ordinary main/shadow/reflection render', async () => { const ordinary = fixture(), early = fixture(), e = early.e, before = [e.state, e.camera, e.shadowCenter, e.shadowDirty];
early.ready(); assert.equal(early.glCalls.length, 0); assert.deepEqual([e.state, e.camera, e.shadowCenter, e.shadowDirty], before); assert.deepEqual([...e.initialVisibilityPlans.keys()], [0, 2]); await e.finishPrepared(async () => {});
assert.equal(e.initialVisibilityPlans.size, 2); assert.deepEqual(early.render(), ordinary.render()); assert.deepEqual(early.draws.map(d => d.pass), [2, 3, 0]); assert.ok(early.draws.every(d => Object.values(d.vp).every(Number.isFinite)));
assert.notDeepEqual(early.draws[1].vp, early.draws[2].vp); assert.ok(Math.abs(e.projection[8] - early.camera.offsetX) < 1e-6); assert.equal(e.initialVisibilityStats.adopted, 2); assert.equal(e.initialVisibilityStats.adoptedMask, 5);
assert.ok(e.initialVisibilityStats.peakRetainedBytes > 0); released(early); });
for (const [name, change] of Object.entries({ camera: f => { f.camera.eye[0] += 1; }, 'CSS viewport': f => { f.e.canvas.clientHeight = 900; }, 'drawing viewport': f => { f.e.canvas.width = 1500; f.e.aspect = 1.5; }, route: f => { f.state.routeEdges.clear(); }, isolation: f => { f.state.isolate = 9; f.state.selected = 9; }, sunlight: f => { f.state.hour = 16; }, inspection: f => { f.state.inspectionMask = { objectId: 0, buckets: new f.C.Set(['b2']) }; } })) {
test(name + ' change discards stale plans and produces the ordinary frame', () => { const ordinary = fixture(), early = fixture(); early.ready(); change(ordinary); change(early);
assert.deepEqual(early.render(), ordinary.render()); assert.ok(early.e.initialVisibilityStats.discarded > 0); released(early); }); }
test('yielding captures camera arrays and route sets instead of sharing mutable UI state', () => { const ordinary = fixture(), early = fixture(); early.prepare(); early.state.routeEdges.clear(); early.camera.eye[0] = 200;
early.finishIdle(); early.state.routeEdges.add(1); early.camera.eye[0] = 0; assert.deepEqual(early.render(), ordinary.render()); assert.equal(early.e.initialVisibilityStats.adopted, 2); });
test('first render cancels pending work and stale callbacks cannot affect a newer job', () => { const f = fixture(); f.prepare(); const stale = f.idle.values().next().value; f.prepare(); const current = f.e.initialVisibilityJob;
stale({ timeRemaining: () => 8 }); assert.equal(f.e.initialVisibilityJob, current); assert.equal(f.idle.size, 1); assert.deepEqual(f.render(), fixture().render()); assert.equal(f.e.initialVisibilityStats.adopted, 0); released(f);
stale({ timeRemaining: () => 8 }); released(f); });
for (const [name, action] of Object.entries({ invalidation: f => f.e.invalidateBucketIndex(), recompilation: f => f.e.compileBucket(f.e.buckets.values().next().value), disposal: f => f.e.dispose() })) {
test(name + ' releases both queued and completed plans', () => {
for (const complete of [false, true]) { const f = fixture(); f.prepare(); const stale = f.idle.values().next().value; if (complete) f.finishIdle(); action(f); released(f); stale({ timeRemaining: () => 8 }); released(f); } }); }
test('generation guard rejects completed plans even if invalidation cleanup was bypassed', () => { const f = fixture(); f.ready(); f.e.bucketIndexGeneration = (f.e.bucketIndexGeneration || 0) + 1;
assert.deepEqual(f.render(), fixture().render()); assert.equal(f.e.initialVisibilityStats.adopted, 0); assert.equal(f.e.initialVisibilityStats.discarded, 2); released(f); });
test('generation guard stops an in-flight callback before it can publish', () => { const f = fixture(); f.prepare(); f.e.bucketIndexGeneration = (f.e.bucketIndexGeneration || 0) + 1; f.finishIdle();
assert.equal(f.e.initialVisibilityStats.completed, 0); released(f); });
test('only unique successful metadata publications signal readiness, once per scene', () => { const f = fixture(), e = f.e; let publications = 0;
const manifest = { version: 2, meshes: [{ vertexCount: 3 }], buckets: [{ key: 'one', mesh: 0, count: 1 }, { key: 'two', mesh: 0, count: 1 }], stats: {} };
e.onInstanceDataReady = () => { publications++; assert.ok([...e.buckets.values()].every(b => b.preparedCompiled)); };
const data = new f.C.Float32Array(28), spatial = new f.C.Float32Array([0, 2, 0, 1, 1]); data[0] = data[5] = data[10] = data[15] = 1; for (let scene = 1; scene <= 2; scene++) {
e.beginPrepared(manifest); assert.equal(e.preparedInstanceCount, 0); assert.throws(() => e.preparedInstances({ key: 'one' }, new f.C.Float32Array(0), spatial), /Incomplete/); assert.equal(e.preparedInstanceCount, 0);
e.preparedInstances({ key: 'one' }, data, spatial); e.preparedInstances({ key: 'one' }, data, spatial); assert.equal(publications, scene - 1);
e.preparedInstances({ key: 'two' }, data, spatial); e.preparedInstances({ key: 'two' }, data, spatial); assert.equal(publications, scene); assert.equal(e.preparedInstanceCount, 2); } });
test('borrowed add remains usable by a CPU-only collector without renderer lifecycle methods', () => { const context = H.createContext(); H.loadScripts(context, ['math', 'visibility', 'engine']);
const Y = context.YY, collector = { buckets: new Map(), stats: { instances: 0 }, invalidateBucketIndex: Y.Engine.prototype.invalidateBucketIndex }; assert.equal(collector.cancelInitialVisibility, undefined);
const geometry = { v: [.1, .2, .3, 0, 1, 0, 0, 0], detailWidth: 2 }, matrix = Y.M.identity(); Y.Engine.prototype.add.call(collector, 'mesh', geometry, matrix, '#ffffff', [0, 7, 0, 0]);
const bucket = collector.buckets.get('mesh'), firstGeometry = bucket.geometry; assert.deepEqual(Array.from(firstGeometry.v), geometry.v.map(Math.fround)); assert.equal(bucket.detailWidth, 2); assert.equal(bucket.instances.length, 28);
Y.Engine.prototype.add.call(collector, 'mesh', { v: [99] }, matrix, [.2, .3, .4], [0, 8, 0, 0]); assert.equal(bucket.geometry, firstGeometry); assert.equal(bucket.instances.length, 56);
assert.equal(collector.stats.instances, 2); assert.equal(collector.bucketIndexGeneration, 2); assert.equal(collector.bucketIndex, null); assert.equal(collector.bucketIndexJob, null);
collector.visibilityCaches = new Map(); Y.Engine.prototype.beginPrepared.call(collector, { version: 2, meshes: [], buckets: [], stats: {} }); assert.equal(collector.buckets.size, 0); assert.equal(collector.preparedInstanceCount, 0); });
test('adopted and synchronous caches both record the current geometry generation', () => { const early = fixture(), ordinary = fixture(); early.e.bucketIndexGeneration = 7; ordinary.e.bucketIndexGeneration = 7;
early.ready(); early.render(); ordinary.render(); assert.equal(early.e.initialVisibilityStats.adoptedMask, 5); for (const f of [early, ordinary]) for (const slot of [0, 2, 3]) assert.equal(f.e.visibilityCaches.get(slot).generation, 7); });
}
// --- reflection-descriptor-cache ---
{ function fixture() { const c = H.createContext(); H.loadScripts(c, ['math', 'reflection-footprint']); let calls = 0; const original = c.YY.ReflectionFootprint.planes;
c.YY.ReflectionFootprint.planes = function (...args) { calls++; return original.apply(this, args); }; H.loadScripts(c, ['engine']); const C = vm.runInContext('({Set,Map,WeakMap,Float32Array})', c), Y = c.YY, M = Y.M;
const e = Object.assign(Object.create(Y.Engine.prototype), { gl: {}, buckets: new C.Map(), bucketIndexGeneration: 0, bucketIndexEpoch: {} });
const data = new C.Float32Array(28); data[0] = data[5] = data[10] = data[15] = 1; data[20] = 4; data[21] = 1; data[23] = 1; const vertices = new C.Float32Array([-2, 0, -2, 0, 1, 0, 0, 0, 2, 0, -2, 0, 1, 0, 0, 0, -2, 0, 2, 0, 1, 0, 0, 0]);
const resource = { waterBounds: [0, 0, 0, 2, 0, 2], vertexCount: 3, vertexBuffer: {}, vertexPublication: 1, reflectionFootprint: Y.ReflectionFootprint.prepare(vertices) };
const b = { data, resource, count: 1, uniformMaterial: 4, materials: new C.Set([4]), vertexCount: 3 }; e.prepareRanges(b); e.buckets.set('water', b);
const visible = { items: [{ b }] }, canvas = { width: 1440, height: 1000 }, target = { w: 896, h: 622, f: {} }, state = { selected: 0, explode: 0 }; const projection = M.perspective(.8, 1.44, .1, 6500);
let main = M.multiply(projection, M.lookAt([0, 40, 50], [0, 0, 0], [0, 1, 0])), ref = M.multiply(projection, M.lookAt([0, -40, 50], [0, 0, 0], [0, -1, 0]));
const call = worldCache => { const a = main.slice(), z = ref.slice(), d = e.reflectionDescriptor(visible, a, z, 0, canvas, target, state, worldCache); assert.equal(d.mainVP, a); assert.equal(d.refVP, z); return d; };
return { e, b, Y, C, resource, canvas, target, state, visible, call, calls: () => calls, camera() { main = M.multiply(projection, M.lookAt([1, 40, 50], [0, 0, 0], [0, 1, 0])); }, reflect() { ref[12] += .1; } }; }
const warm = f => { const a = f.call(); assert.equal(a.footprintPlanes.length, 8); assert.equal(a.scissor.length, 4); assert.deepEqual(plain(f.call()), plain(a)); return a; };
const originalResult = f => { f.state.reflectionDescriptorCache = false; const d = f.call(); delete f.state.reflectionDescriptorCache; return plain(d); };
test('equal-value cloned VP matrices reuse geometry and preserve current VP references', () => { const f = fixture(); warm(f); for (let k = 0; k < 4; k++) { f.state.time = k; f.call(); } assert.equal(f.calls(), 1);
f.state.reflectionDescriptorCache = false; f.call(); f.call(); assert.equal(f.calls(), 3); });
test('caller deep mutation cannot change later cached descriptor outputs', () => {
const f = fixture(), expected = plain(warm(f)), bad = f.call(); bad.scissor[0] = -99; bad.footprintPlanes[0][0] = Infinity; bad.footprintPlanes.push([1, 2, 3, 4]); bad.target.w = 0;
const next = f.call(); assert.deepEqual(plain(next), expected); assert.notEqual(next.scissor, bad.scissor); assert.notEqual(next.footprintPlanes[0], bad.footprintPlanes[0]); assert.equal(f.calls(), 1); });
test('camera, reflection matrix, viewport and target changes invalidate descriptor reuse', () => {
for (const mutate of [f => f.camera(), f => f.reflect(), f => f.canvas.width = 900, f => f.target.w = 600, f => f.target.f = {}, f => f.e.bucketIndexGeneration++]) {
const f = fixture(); warm(f); mutate(f); const n = f.calls(), d = f.call(); assert.equal(f.calls(), n + 1); assert.deepEqual(plain(d), originalResult(f)); } });
test('source matrix, source polygon and existing world-cache mutations invalidate reuse', () => {
for (const mutate of [f => f.b.data[12] += .2, f => f.resource.reflectionFootprint.polygon[0][0] -= .2, f => f.b.reflectionFootprintWorld.footprint[0][0] -= .2, f => f.b.reflectionFootprintWorld.y += .1, f => { delete f.b.reflectionFootprintWorld; }]) {
const f = fixture(); warm(f); mutate(f); const n = f.calls(), d = f.call(); assert.equal(f.calls(), n + 1); assert.deepEqual(plain(d), originalResult(f)); } });
test('supplied WeakMap always runs original planes and receives job-owned world cache', () => { const f = fixture(); warm(f); delete f.b.reflectionFootprintWorld;
for (let k = 0; k < 2; k++) { const cache = new f.C.WeakMap(), n = f.calls(), d = f.call(cache); assert.equal(f.calls(), n + 1); assert.ok(cache.has(f.b)); assert.equal(f.b.reflectionFootprintWorld, undefined); assert.equal(d.footprintPlanes.length, 8); }
});
test('unsafe and mixed water retain conservative fallback on repeated calls', () => { for (const mutate of [f => f.b.uniformMaterial = null, f => f.b.data[22] = 1, f => f.resource.reflectionFootprint = null, f => f.b.waterRanges = null]) {
const f = fixture(); warm(f); mutate(f); for (let k = 0; k < 2; k++) { const d = f.call(); assert.equal(d.footprintPlanes, null); assert.deepEqual(plain(d), originalResult(f)); }
delete f.state.reflectionDescriptorCache; } });
test('runtime planes replacement bypasses cached descriptors', () => { const f = fixture(); warm(f); const old = f.Y.ReflectionFootprint.planes; let replacements = 0;
f.Y.ReflectionFootprint.planes = function (...args) { replacements++; const p = old.apply(this, args); p[0][3] += .01; return p; };
const a = f.call(), b = f.call(); assert.equal(replacements, 2); assert.deepEqual(plain(a), plain(b)); assert.deepEqual(plain(a), originalResult(f)); });
test('runtime scissor replacement bypasses cached descriptors', () => { const f = fixture(); warm(f); const old = f.e.reflectionScissor; let replacements = 0;
f.e.reflectionScissor = function (...args) { replacements++; const s = old.apply(this, args); s[0]++; return s; };
const a = f.call(), b = f.call(); assert.equal(replacements, 2); assert.deepEqual(plain(a), plain(b)); assert.deepEqual(plain(a), originalResult(f)); });
test('only the current main plan can supply compact inputs to the original reflection methods', () => { const f = fixture(), plan = f.visible, expected = plain(f.call()); plan.generation = 0; plan.reflectionSources = { items: [] };
f.e.visibilityCaches = new f.C.Map([[0, plan]]); assert.equal(f.call().scissor, null); f.e.bucketIndexGeneration++; assert.deepEqual(plain(f.call()), expected);
f.e.bucketIndexGeneration = 0; f.e.visibilityCaches.clear(); assert.deepEqual(plain(f.call()), expected); f.e.visibilityCaches.set(0, plan); const scissor = f.e.reflectionScissor;
f.e.reflectionScissor = function (visible, ...rest) { assert.equal(visible, plan); return scissor.call(this, visible, ...rest); }; assert.deepEqual(plain(f.call()), expected); });
test('unrelated selection, isolation and explosion reuse the original water descriptor', () => { const f = fixture(), d = plain(warm(f));
for (const id of [133, 1343, 801234, 0]) { Object.assign(f.state, { selected: id, isolate: id, explode: 13.9 }); assert.deepEqual(plain(f.call()), d); }
assert.equal(f.calls(), 1); f.state.selected = 1; f.state.explode = .0123456789; const lifted = plain(f.call()); assert.equal(f.calls(), 2); assert.deepEqual(lifted, originalResult(f)); });
test('changes in visible water membership still bypass the previous descriptor', () => { const f = fixture(); warm(f); f.visible.items = []; f.state.isolate = 133; assert.deepEqual(plain(f.call()), originalResult(f)); });
test('shadow and mirror owner changes use original buckets beyond the previous draw list', () => { const id = 133, routeId = 950003, vis = H.createContext(); H.loadScripts(vis, ['math', 'visibility', 'engine']);
const en = Object.create(vis.YY.Engine.prototype), vp = vis.YY.M.identity(), state = { selected: 31, explode: 0, isolate: 0, routeEdges: new Set() };
const far = { ids: new Set([id, 31]), coarse: [60, 0, 0, 4] }, near = { ids: new Set([routeId, 22]), coarse: [0, 0, 0, 1] };
Object.assign(en, { buckets: new Map([['initially-culled', far], ['route', near]]), lightVP: vp, refVP: vp, lastReflection: 42, shadowDirty: false });
en.syncSceneOwners(state); state.selected = id; en.syncSceneOwners(state); assert.equal(en.shadowDirty, false); assert.equal(en.lastReflection, 42);
state.routeEdges.add(3); en.syncSceneOwners(state); assert.equal(en.shadowDirty, true); assert.equal(en.lastReflection, -1); en.shadowDirty = false; en.lastReflection = 45; en.syncSceneOwners(state); assert.equal(en.shadowDirty, false);
state.routeEdges.delete(3); state.routeEdges.add(8); en.syncSceneOwners(state); assert.equal(en.shadowDirty, true); en.shadowDirty = false; state.selected = 22; en.syncSceneOwners(state); assert.equal(en.shadowDirty, true);
en.shadowDirty = false; state.selected = 31; en.syncSceneOwners(state); assert.equal(en.shadowDirty, true); en.shadowDirty = false; state.explode = 1; state.selected = id; en.syncSceneOwners(state); assert.equal(en.shadowDirty, true); });
test('protected shadow detail checks prior focus, mixed rows and both quality paths', () => { const c = H.createContext(); H.loadScripts(c, ['math', 'visibility', 'engine']);
const e = Object.create(c.YY.Engine.prototype), vp = c.YY.M.identity(), owner = new Set([0]), state = { selected: 133, isolate: 0, explode: 0, detailLOD: true };
const b = { count: 2, data: new Float32Array(56), spatial: new Float32Array([0, 0, 0, .1, .001, 200, 0, 0, .1, .001]) }; b.data[21] = 0; b.data[49] = 133; b.data[20] = b.data[48] = 33; c.YY.Visibility.compile(b);
Object.assign(e, { qualityPreset: 'high', camera: { eye: [0, 0, 0] }, canvas: { clientHeight: 1000 }, buckets: new Map([['mixed', b]]), shadowDetailView: [0, 0, 0, 1000] }); assert.equal(e.sceneOwnersInView(owner, vp, true, state), false);
assert.equal(e.sceneOwnersInView(new Set([133]), vp, false, state), false); b.essentialFlags[0] = 0; e.shadowDetailView[0] = 300; assert.equal(e.sceneOwnersInView(owner, vp, true, state), true);
e.shadowDetailView[0] = 0; e.camera.eye[0] = 300; assert.equal(e.sceneOwnersInView(owner, vp, true, state), true);
e.camera.eye[0] = 0; e.qualityPreset = 'medium'; b.lodViews = [{}, {}, {}]; assert.equal(e.sceneOwnersInView(owner, vp, true, state), true); assert.equal(e.sceneOwnersInView(owner, vp, false, state), true); }); }
// --- reflection-footprint ---
{ const { prepare, planes } = require('../src/reflection-footprint.js'), M = require('../src/math.js'); const canvas = { width: 1440, height: 1000 }, target = { w: 896, h: 622 };
function water(points = [[-35, -25], [40, -20], [-20, 45]], height = 0, id = 1) { const vertices = new Float32Array(points.flatMap(([x, z]) => [x, height, z, 0, 1, 0, 0, 0]));
const data = new Float32Array(28); data.set(M.identity()); data[20] = 4; data[21] = id; data[23] = 1.5; return { vertices, data, resource: { reflectionFootprint: prepare(vertices) }, uniformMaterial: 4, count: 1, materials: new Set([4]) };
}
const scene = buckets => ({ items: buckets.map(b => ({ b })) }); const query = (buckets, main, reflection, state = {}) => planes(scene(buckets), main, reflection, canvas, target, state);
const project = (matrix, point) => { const q = M.apply(matrix, [...point, 1]); return [q[0] / q[3] * .5 + .5, q[1] / q[3] * .5 + .5]; };
const cameras = (eye, look, level) => { const p = M.perspective(.8, canvas.width / canvas.height, .15, 6500); p[8] = .12; p[9] = -.08; return { main: M.multiply(p, M.lookAt(eye, look)), reflection: M.multiply(p, M.lookAt([eye[0], 2 * level - eye[1], eye[2]], [look[0], 2 * level - look[1], look[2]], [0, -1, 0])) }; };
function worldAtScreen(m, y, [u, v]) { const x = 2 * u - 1, z = 2 * v - 1, a = m[0] - x * m[3], b = m[8] - x * m[11], c = x * (m[7] * y + m[15]) - m[4] * y - m[12];
const d = m[1] - z * m[3], e = m[9] - z * m[11], f = z * (m[7] * y + m[15]) - m[5] * y - m[13], det = a * e - b * d; assert.ok(Math.abs(det) > 1e-12); return [(c * e - b * f) / det, y, (a * f - c * d) / det]; }
function inverse4(m) { const rows = Array.from({ length: 4 }, (_, r) => Array.from({ length: 8 }, (_, c) => c < 4 ? m[c * 4 + r] : +(c - 4 === r))); for (let c = 0; c < 4; c++) {
let pivot = c; for (let r = c + 1; r < 4; r++) if (Math.abs(rows[r][c]) > Math.abs(rows[pivot][c])) pivot = r; [rows[c], rows[pivot]] = [rows[pivot], rows[c]]; const scale = rows[c][c]; assert.ok(Math.abs(scale) > 1e-12);
for (let k = 0; k < 8; k++) rows[c][k] /= scale; for (let r = 0; r < 4; r++) if (r !== c) { const factor = rows[r][c]; for (let k = 0; k < 8; k++) rows[r][k] -= factor * rows[c][k]; } }
return Array.from({ length: 16 }, (_, i) => rows[i % 4][4 + Math.floor(i / 4)]); }
function assertTextureTaps(accepted, inverse, uv) { for (const dx of [-.002592, .002592]) for (const dy of [-.002592, .002592]) {
const x = Math.max(.001, Math.min(.999, uv[0] + dx)) * target.w - .5, y = Math.max(.001, Math.min(.999, uv[1] + dy)) * target.h - .5; for (let ix of [Math.floor(x), Math.ceil(x)]) for (let iy of [Math.floor(y), Math.ceil(y)]) {
ix = Math.max(0, Math.min(target.w - 1, ix)); iy = Math.max(0, Math.min(target.h - 1, iy)); const q = M.apply(inverse, [(ix + .5) / target.w * 2 - 1, (iy + .5) / target.h * 2 - 1, 0, 1]), point = q.slice(0, 3).map(v => v / q[3]);
for (const p of accepted) assert.ok(M.dot(p.slice(0, 3), point) + p[3] >= -1e-7); } } }
test('planar source metadata preserves uploaded vertices and rejects uncertain geometry', () => {
const b = water(), before = Array.from(b.vertices); assert.ok(b.resource.reflectionFootprint); assert.deepEqual(Array.from(b.vertices), before); const nonplanar = b.vertices.slice(); nonplanar[9] = 1; assert.equal(prepare(nonplanar), null);
const invalid = b.vertices.slice(); invalid[0] = NaN; assert.equal(prepare(invalid), null); assert.equal(prepare(water([[0, 0], [1, 1], [2, 2]]).vertices), null); });
test('eight support planes retain clamp-fold intersections and maximum ripple/filter taps', () => { const main = new Float32Array([.01, 0, 0, 0, 0, 0, .01, 0, 0, .01, 0, 0, 0, 0, 0, 1]), b = water([[-90, -90], [90, -90], [-90, 90]]);
for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const reflection = main.slice(); reflection[12] = sx * .8; reflection[13] = sy * .8; const accepted = query([b], main, reflection); assert.ok(accepted); assert.equal(accepted.length, 8);
const inverse = inverse4(reflection); for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12 - i; j++) assertTextureTaps(accepted, inverse, project(reflection, [-90 + 180 * i / 12, 0, -90 + 180 * j / 12])); } });
test('non-centroid MSAA positions remain covered across heights, transforms and explosion', () => { const { main, reflection } = cameras([120, 150, 200], [-10, 0, -40], 3), state = { selected: 2, explode: 4 };
const buckets = [water(undefined, -3, 1), water(undefined, 12, 2), water(undefined, 0, 3)]; buckets[2].data.set(M.transform([20, -4, -30], [-1.2, 1, 1.4], .65));
const accepted = query(buckets, main, reflection, state); assert.ok(accepted); assert.equal(accepted.length, 8); const inverse = inverse4(reflection); for (const b of buckets) {
const world = []; for (let i = 0; i < b.vertices.length; i += 8) { const p = M.apply(b.data, [...b.vertices.slice(i, i + 3), 1]); if (b.data[21] === state.selected) p[1] += state.explode * b.data[23]; world.push(p.slice(0, 3)); }
for (let i = 0; i < world.length; i++) for (const t of [0, .25, .5, .75, 1]) { const point = world[i].map((v, k) => v + (world[(i + 1) % world.length][k] - v) * t), covered = project(main, point);
assert.ok(covered.every(v => v > 0 && v < 1));
for (const dx of [-.5, .5]) for (const dy of [-.5, .5]) { const center = [covered[0] + dx / canvas.width, covered[1] + dy / canvas.height]; assertTextureTaps(accepted, inverse, project(reflection, worldAtScreen(main, point[1], center))); }
} } });
test('near-horizon, different-height MSAA counterexample fails open', () => { const eye = [0, .1, 0], look = [0, .1, -1], p = M.perspective(.8, canvas.width / canvas.height, .15, 6500);
const main = M.multiply(p, M.lookAt(eye, look)), reflection = M.multiply(p, M.lookAt([0, 5.9, 0], [0, 5.9, -1], [0, -1, 0])); const covered = [720.375 / canvas.width, 499.875 / canvas.height];
const triangle = [[-.02, -.02], [.02, -.02], [0, .03]].map(([dx, dy]) => worldAtScreen(main, 0, [covered[0] + dx / canvas.width, covered[1] + dy / canvas.height]));
assert.equal(query([water(triangle.map(v => [v[0], v[2]]))], main, reflection), null); assert.equal(query([water(undefined, 1e20)], main, reflection), null);
const level = cameras([0, 0, 100], [0, 0, 0], 0); assert.equal(query([water()], level.main, level.reflection), null); });
test('mixed, animated, tilted or missing water metadata retains original culling', () => { const { main, reflection } = cameras([120, 150, 200], [-10, 0, -40], 3);
for (const mutate of [b => { b.uniformMaterial = null; b.materials.add(8); }, b => b.count = 2, b => b.data[22] = 1, b => b.data[1] = .01, b => b.data[9] = .01, b => b.resource.reflectionFootprint = null]) {
const b = water(); mutate(b); assert.equal(query([b], main, reflection), null); }
for (const state of [{ reflectionFootprint: false }, { selected: 1.05 }, { selected: 16777217, explode: 1 }, { explode: Infinity }]) assert.equal(query([water()], main, reflection, state), null);
assert.equal(query([water()], new Float32Array(16), reflection), null); });
test('static metadata reuse agrees with fresh queries after transform and selection changes', () => { const { main, reflection } = cameras([120, 150, 200], [-10, 0, -40], 3), cached = water(); assert.ok(query([cached], main, reflection));
cached.data[12] = 22; for (const state of [{}, { selected: 1, explode: 3 }]) { const fresh = water(); fresh.data.set(cached.data); assert.deepEqual(query([cached], main, reflection, state), query([fresh], main, reflection, state)); }
const replacement = water([[-50, -20], [25, -30], [0, 65]]); cached.resource.reflectionFootprint = replacement.resource.reflectionFootprint; replacement.data.set(cached.data);
assert.deepEqual(query([cached], main, reflection), query([replacement], main, reflection)); }); }
// --- reflection-motion-budget ---
{ const sourceHash = '8bd9a5df8820d6bd8257f0c5198e320cca9dc6b4db9dc162b8ec874f0ad42059', payloadHash = '531aefb9220bac5c09dd58ecff05c4a608e57e4e02ba0728c637cf0c72936df2';
function fixture({ hash = payloadHash, source = sourceHash, people = false, longLimb = false, skinned = false } = {}) { const c = H.createContext(); c.globalThis = c; H.loadScripts(c, ['math', 'reflection-probe']);
const { M, ReflectionProbe: p } = c.YY, scene = { sourceHash: source }; p.registerScene(scene, hash); const target = [20, .01, -100], water = -.63, cap = { w: 950, h: 660 };
const e = { camera: { target, eye: [], fov: .8 }, aspect: 1.44, state: { weather: 0 }, qualityPreset: 'high', bucketIndexGeneration: 4, waterLevel: water, probeTarget: cap };
const reflected = [20, -631.836, -100 + 297.472], focus = [20, 2 * water - .01, -100], projection = M.perspective(.8, 1.44, 8, 6500), padded = projection.slice(); padded[0] /= 1.07; padded[5] /= 1.07; if (people) {
class Walkers {} c.YY.Pedestrians46 = { Walkers }; const actor = e.people = new Walkers(); actor.active = true; actor.version = 1; actor.mask = 3;
actor.routes = [{ bound: [20, 2, -170], boundRadius: 5 }, { bound: [10000, 2, 10000], boundRadius: 5 }];
const data = new Float32Array(56); for (let i = 0; i < 56; i += 28) { data[i] = data[i + 5] = data[i + 10] = data[i + 15] = 1; data[i + 20] = 47; data[i + 12] = -30; data[i + 14] = -165; }
actor.meshes = new Map([['body', { vertices: new Float32Array([longLimb ? 2 : .7, .8, .7, 0, 0, 0, 0, 0]), ranges: [{ start: 0, count: 1 }, { start: 1, count: 1 }], data, count: 2 }]]); }
if (skinned) { const layer = e.people; layer.meshes.clear(); layer.actorPoses = [0, 1].map(ri => ({ ri, model: 'visitor', pack: true, tier: 2, rows: new Float32Array([1, 0, 0, -30, 0, 1, 0, 1, 0, 0, 1, -165]) }));
layer.actorRenderer = { appearanceVersion: 1, tier: pr => pr.tier, pose: pr => ({ rows: pr.rows, local: [{ min: [-1, 0, -.2], max: [1, 2, .3] }] }) }; }
const store = {}, capVP = M.multiply(padded, M.lookAt(reflected, focus, [0, -1, 0])); const step = (t, a, options = {}) => { const eye = [20 + 297.472 * Math.sin(a), reflected[1], -100 + 297.472 * Math.cos(a)];
e.camera.eye = [eye[0], 2 * water - eye[1], eye[2]]; e.vp = M.multiply(projection, M.lookAt(e.camera.eye, target, [0, 1, 0]));
return p.decide(store, options.key || 'lake', t, eye, cap, !!options.force, 12, e, 'scene' in options ? options.scene : scene, M.multiply(projection, M.lookAt(eye, focus, [0, -1, 0]))); };
step(0, 0); p.record(store, 'lake', 0, reflected, capVP, cap, e, scene); step(.05, .0075); step(.1, .015); return { step, store, p, e, scene }; }
test('the guarded interval requires the published full payload and its original scene generation', () => { const a = fixture(); assert.equal(a.step(.3, .024), false);
for (const [args, expected] of [[{}, true], [{ hash: 'changed' }, false], [{ source: 'changed' }, false]]) { const b = fixture(args); b.step(.2, .029); assert.equal(b.step(.28, .041), expected); }
for (const change of [v => v.e.bucketIndexGeneration++, v => v.e.disposed = true, v => v.e.state.weather = 1, v => v.e.state.distantDetail = true]) { const b = fixture(); b.step(.2, .029); change(b); assert.equal(b.step(.28, .041), false); }
for (const params of [{ scene: null }, { scene: { sourceHash } }, { key: 'new target' }, { force: true }]) { const b = fixture(); b.step(.2, .029); assert.equal(b.step(.28, .041, params), false); } });
test('reversal, fast motion, a stop and long residence retain the original refresh policy', () => {
for (const [t, yaw] of [[.28, .015], [.28, .029], [.28, .065], [.62, .042]]) { const b = fixture(); b.step(.2, .029); assert.equal(b.step(t, yaw), false); } });
test('reachable poses are compared over their true mesh extents and distant routes are omitted', () => { for (const [axis, delta, expected] of [[12, .05, true], [12, 8, false], [0, 8, false], [40, 90, true]]) {
const b = fixture({ people: true }); b.step(.2, .029); const m = b.e.people.meshes.get('body');
assert.equal(b.store.live.actors.meshes.get(m).blocks.filter(Boolean).length, 1); m.data[axis] += delta; b.e.people.version++; assert.equal(b.step(.28, .041), expected); }
const b = fixture({ people: true }); b.step(.2, .029); b.e.people.mask |= 4; assert.equal(b.step(.28, .041), false); });
test('screen-space pose bounds use the real walker depth and retain fast shoreline motion', () => {
const attempt = (axis, delta) => { const b = fixture({ people: true }); b.step(.2, .029); const mesh = b.e.people.meshes.get('body'); mesh.data[axis] += delta; b.e.people.version++; return b.step(.28, .041); };
assert.equal(attempt(12, .85), true); assert.equal(attempt(12, 3), false); assert.equal(attempt(0, 5), false); assert.equal(attempt(13, NaN), false);
const turn = fixture({ people: true, longLimb: true }); turn.step(.2, .029); const mesh = turn.e.people.meshes.get('body'); mesh.data[0] = 0; mesh.data[2] = -1; mesh.data[8] = 1; mesh.data[10] = 0; turn.e.people.version++;
assert.equal(turn.step(.28, .041), false); });
test('skinned shoreline actors invalidate on joint motion, mesh detail or texture changes', () => {
const run = update => { const f = fixture({ people: true, skinned: true }); f.step(.2, .029); update(f.e.people); return f.step(.28, .041); }; assert.equal(run(l => { l.actorPoses[0].rows[3] += .01; l.version++; }), true);
assert.equal(run(l => { l.actorPoses[1].rows[3] += 90; l.version++; }), true); assert.equal(run(l => { l.actorPoses[0].rows[1] += 5; l.version++; }), false); assert.equal(run(l => { l.actorPoses[0].tier = 1; }), false);
assert.equal(run(l => { l.actorRenderer.appearanceVersion++; }), false); assert.equal(run(l => { l.actorPoses[0].pack = false; }), false); }); }
// --- reflection-plane46 ---
{ const c = H.createContext(); H.loadScripts(c, ['engine']); const e = Object.create(c.YY.Engine.prototype);
const water = (id, x, y, z, radius, part = 0) => { const data = new Float32Array(28); data[23] = part; return { uniformId: id, spatial: new Float32Array([x, y, z, radius, 1]), data }; };
const lake = water(252, -74.72, .5, -131.587, 225), pool = water(286, 312.437, -3.11, -502, 31.53), state = { selected: 0, isolate: 0, explode: 0 };
test('reflection follows the visible water plane, including the sunken garden', () => { assert.equal(e.reflectionLevel([lake, pool], { target: [-80, 0, -160] }, state), .5);
assert.ok(Math.abs(e.reflectionLevel([lake, pool], { target: [312, 0, -502] }, state) + 3.11) < 1e-6); assert.equal(e.reflectionLevel([], { target: [577, 0, 474] }, state), .5);
assert.equal(e.reflectionLevel([lake], { target: [577, 0, 474] }, { ...state, selected: 21, isolate: 21 }), .5); });
test('inspected water wins over proximity, and explosion uses its actual part offset', () => { assert.ok(Math.abs(e.reflectionLevel([lake, pool], { target: [-80, 0, -160] }, { ...state, isolate: 286 }) + 3.11) < 1e-6);
const raised = water(999, 0, 2, 0, 10, .25), saved = Array.from(raised.data); assert.equal(e.reflectionLevel([raised], { target: [0, 0, 0] }, { ...state, selected: 999, explode: 4 }), 3); assert.deepEqual(Array.from(raised.data), saved);
}); }
// --- reflection-probe ---
{ const P = require('../src/reflection-probe.js'); const e = { qualityPreset: 'high', waterLevel: -.63, daylightGrade: 1, bucketIndexGeneration: 7, aspect: 1.44, reflectTarget: { w: 896, h: 624 }, canvas: { width: 1440, height: 1000 } };
const c = { eye: [20, 600, 80], target: [20, 0, -100], fov: .8 }, s = { distantDetail: true, weather: 0, hour: 10.5, season: 1, people: true, vegetation: true, selected: 0, detailLOD: true }, v = { hasWater: true };
test('only high, clear, unselected aerial views qualify', () => { assert.ok(P.eligible(e, c, s, v)); assert.ok(P.eligible(e, c, { ...s, distantDetail: false }, v));
for (const delta of [{ weather: 1 }, { weather: 2 }, { weather: 3 }, { selected: 133 }, { isolate: 1 }, { explode: 1 }]) assert.ok(!P.eligible(e, c, { ...s, ...delta }, v));
for (const dc of [{ eye: [0, 2, 15] }, { offsetX: .1 }, { offsetY: -.03 }, { up: [0, 0, 1] }]) assert.ok(!P.eligible(e, { ...c, ...dc }, s, v));
assert.ok(!P.eligible({ ...e, qualityPreset: 'medium' }, c, s, v)); assert.ok(!P.eligible(e, c, s, { hasWater: false })); });
test('motion reuse never erases refresh for age, stop, time reversal, teleport, scene or target replacement', () => { const st = {}, eye = [0, 600, 0], vp = new Float32Array(16), key = P.sceneKey(e, c, s), t = e.reflectTarget;
assert.ok(!P.decide(st, key, 1, eye, t, false, 6)); P.record(st, key, 1, eye, vp, t); eye[0] = 2; vp[0] = 9; assert.equal(st.live.eye[0], 0); assert.equal(st.live.vp[0], 0);
assert.ok(P.decide(st, key, 1.08, eye, t, false, 6)); assert.ok(!P.decide(st, key, 1.12, eye, t, false, 6));
for (const [time, x, which, force] of [[1.3, 3, t, false], [.9, 2, t, false], [1.2, 124, t, false], [1.1, 3, {}, false], [1.17, 2, t, true]])
assert.ok(!P.decide(st, key, time, [x, 600, 0], which, force, 6));
for (const ds of [{ distantDetail: false }, { hour: 11 }, { season: 3 }, { people: false }, { vegetation: false }, { detailLOD: false }]) assert.notEqual(P.sceneKey(e, c, { ...s, ...ds }), key);
for (const de of [{ bucketIndexGeneration: 8 }, { daylightGrade: .5 }, { canvas: { width: 390, height: 844 } }, { reflectTarget: { w: 450, h: 350 } }]) assert.notEqual(P.sceneKey({ ...e, ...de }, c, s), key); }); }
// --- reflection-scissor ---
{ const c = H.createContext(); H.loadScripts(c, ['engine']); const e = Object.create(c.YY.Engine.prototype); e.state = { selected: 0, explode: 0 }; e.reflectTarget = { w: 896, h: 620 };
const vp = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; const bucket = () => ({ materials: new Set([4]), uniformMaterial: 4, count: 1, data: new Float32Array(28), waterRanges: [[0, 6, 0, 0, 0, .2, .1, .3]] });
const scene = b => ({ items: [{ b }] });
test('water sampling remains inside scissor including maximum ripple and filter footprint', () => { const b = bucket(); for (const shift of [-2, -.6, 0, .6, 2]) for (const tilt of [-.4, 0, .4]) {
const m = vp.slice(); m[12] = shift; m[7] = tilt; m[11] = tilt; const rect = e.reflectionScissor(scene(b), m); assert.ok(rect); for (let i = 0; i < 100; i++) {
const x = Math.sin(i * 1.7) * .2, y = Math.sin(i * 2.9) * .1, z = Math.cos(i * .7) * .3, w = m[7] * y + m[11] * z + 1; for (const sign of [-1, 1]) {
const u = Math.max(.001, Math.min(.999, ((x + shift) / w * .5 + .5) + sign * .002592)), v = Math.max(.001, Math.min(.999, (y / w * .5 + .5) + sign * .002592));
assert.ok(Math.max(0, u * 896 - 1) >= rect[0] && Math.min(896, u * 896 + 1) <= rect[0] + rect[2]); assert.ok(Math.max(0, v * 620 - 1) >= rect[1] && Math.min(620, v * 620 + 1) <= rect[1] + rect[3]); } } } });
test('eye-plane crossing, mixed materials, missing bounds and diagnostic switch use full reflection', () => { const b = bucket(), m = vp.slice(); m[15] = .01; m[11] = 1; assert.equal(e.reflectionScissor(scene(b), m), null);
b.uniformMaterial = null; assert.equal(e.reflectionScissor(scene(b), vp), null); b.uniformMaterial = 4; delete b.waterRanges; assert.equal(e.reflectionScissor(scene(b), vp), null);
e.state.reflectionScissor = false; assert.equal(e.reflectionScissor(scene(bucket()), vp), null); delete e.state.reflectionScissor; });
test('selected exploded water expands in its shifted projection without mutating bounds', () => { const b = bucket(); b.data[21] = 9; b.data[23] = .2; e.state = { selected: 9, explode: 2 };
const before = JSON.stringify(b.waterRanges), r = e.reflectionScissor(scene(b), vp); assert.ok(r[1] > 360); assert.equal(JSON.stringify(b.waterRanges), before); e.state = { selected: 0, explode: 0 }; });
test('prepared water bounds include affine rotation, mirrored scale and safety padding', () => { const b = bucket(); b.data.set([0, 0, -2, 0, 0, 1, 0, 0, -3, 0, 0, 0, 10, -3, 20, 1]);
b.resource = { waterBounds: [-1, 0, -2, 1, 0, 2] }; b.vertexCount = 6; e.prepareRanges(b); const r = b.waterRanges[0]; assert.deepEqual(Array.from(r.slice(2, 5)), [10, -3, 20]);
assert.ok(Math.abs(r[5] - 6.05) < 1e-8 && Math.abs(r[6] - .05) < 1e-8 && Math.abs(r[7] - 2.05) < 1e-8); assert.equal(b.worldRanges, undefined); });
test('cropped reflection frustum retains every pixel within the scissor and clips outside geometry', () => { const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'engine']);
const engine = Object.create(ctx.YY.Engine.prototype); engine.state = {}; engine.reflectTarget = { w: 100, h: 100 };
const rect = [30, 20, 40, 30], planes = engine.reflectionPlanes(vp, rect), visible = (x, y, z) => ctx.YY.M.sphereVisible(planes, [x, y, z], 0);
for (let x = -.4; x <= .4; x += .02) for (let y = -.6; y <= 0; y += .02) assert.ok(visible(x, y, 0)); assert.equal(visible(.8, 0, 0), false); assert.equal(visible(0, .7, 0), false); assert.equal(visible(0, -.3, 2), false);
assert.deepEqual(Array.from(vp), [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); engine.state.reflectionFrustum = false; assert.equal(ctx.YY.M.sphereVisible(engine.reflectionPlanes(vp, rect), [.8, 0, 0], 0), true); });
test('off-centre perspective crop preserves scissor-interior points across depth', () => { const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'engine']);
const { M } = ctx.YY, engine = Object.create(ctx.YY.Engine.prototype); engine.state = {}; engine.reflectTarget = { w: 896, h: 620 }; const projection = M.perspective(.8, 896 / 620, .15, 6500); projection[8] = .22; projection[9] = -.34;
const matrix = M.multiply(projection, M.lookAt([300, -160, 440], [20, 0, -100], [0, -1, 0])), inverse = M.inverse(matrix), planes = engine.reflectionPlanes(matrix, [110, 90, 510, 310]);
for (const u of [110 / 896, .4, 620 / 896]) for (const v of [90 / 620, .4, 400 / 620]) for (const depth of [-.9, 0, .9, .999]) {
const q = [u * 2 - 1, v * 2 - 1, depth, 1], world = [0, 1, 2, 3].map(i => q.reduce((s, a, j) => s + a * inverse[j * 4 + i], 0)); assert.ok(M.sphereVisible(planes, world.slice(0, 3).map(a => a / world[3]), .0001)); } });
const coverage = c.YY.YanyuanCore.VisibilityPlanner.ReflectionCoverage;
const planeWater = (x, z) => { const b = bucket(), m = b.data; m[0] = m[5] = m[10] = m[15] = 1; m[12] = x; m[14] = z; b.resource = { reflectionFootprint: { y: 0, polygon: [[-5, -5], [5, -5], [5, 5], [-5, 5]] }, waterPatches: [[-5, -5, 5, 5]] }; return b; };
const horizontalCamera = () => { const m = vp.slice(); m[0] = .01; m[5] = 0; m[9] = .01; m[6] = 1; m[10] = 0; return m; }; const canvas = { width: 1440, height: 1000 }, target = { w: 896, h: 620 };
test('a stepped garden keeps every water sample and filter tap inside the marked reflection region', () => { const pool = planeWater(34, -17), matrix = pool.data, mirror = horizontalCamera(); mirror[4] = .0009; mirror[5] = .0017;
pool.resource = { waterLocalBox: [0, .7, 0, 3, .42, 6] }; pool.waterMaterial = true; pool.uniformId = matrix[21] = 286;
const lake = planeWater(-32, 8), visible = { items: [{ b: pool }, { b: lake }], drawItems: [{ b: pool }, { b: lake }], water: [pool, lake] };
const winFn = () => coverage.gardenWindow(visible, mirror, target, {}, 286), initial = winFn(); assert.equal(initial.bucket, pool);
const mask = coverage.build(visible, mirror, mirror, canvas, target, {}, {}, initial); assert.ok(mask && mask.occupied < coverage.columns * coverage.rows / 2);
for (const u of [initial.uv[0], initial.uv[2]]) for (const v of [initial.uv[1], initial.uv[3]]) for (const dx of [-1, 1]) for (const dy of [-1, 1]) { const x = (u + dx / target.w - .5) * 200, z = (v + dy / target.h - .5) * 200;
assert.equal(coverage.misses(mask, mirror, [x, 0, z, 0, 0, 0], new Float64Array(4)), false); }
for (const x of [-3, 3]) for (const y of [-.42, .42]) for (const z of [-6, 6]) { const height = .7 + y, u = ((matrix[12] + x) * mirror[0] + height * mirror[4]) * .5 + .5, v = ((matrix[14] + z) * mirror[9] + height * mirror[5]) * .5 + .5;
assert.ok(u - .003 >= initial.uv[0] && u + .003 <= initial.uv[2] && v - .003 >= initial.uv[1] && v + .003 <= initial.uv[3]); }
matrix[12] += 23; assert.ok(winFn().uv[0] > initial.uv[0] + .1);
for (const state of [{ reflectionCoverage: false }, { specializedWater: false }, { explode: 1 }, { isolate: 286 }]) assert.equal(coverage.gardenWindow(visible, mirror, target, state, 286), null);
visible.drawItems[0].combinedBuckets = true; assert.equal(winFn(), null); delete visible.drawItems[0].combinedBuckets; visible.water.push(pool); assert.equal(winFn(), null); visible.water.pop();
matrix[22] = 1; assert.equal(winFn(), null); matrix[22] = 0; const crossing = mirror.slice(); crossing[3] = 1; crossing[15] = -matrix[12];
assert.equal(coverage.gardenWindow(visible, crossing, target, {}, 286), null); assert.equal(coverage.build(visible, mirror, mirror, canvas, target, {}, {}), null); });
const hardwareMask = (water, main = horizontalCamera(), mirror = main, store = {}, state = {}) => coverage.build({ items: water.map(b => ({ b })), water }, main, mirror, canvas, target, state, store);
test('a later flat pool without a baked hull preserves the lake mask and every pool sample', () => { const lake = planeWater(-55, 18), pool = planeWater(51, -27), camera = horizontalCamera();
pool.waterMaterial = true; pool.data[20] = 4; pool.data[0] = 0; pool.data[2] = -2; pool.data[8] = 1.5; pool.data[10] = 0;
const vertices = new Float32Array([[-3.02, -2.94], [3.02, -2.94], [3.02, 2.94], [-3.02, 2.94]].flatMap(([x, z]) => [x, .603, z, 0, 1, 0, x, z]));
const xs = vertices[8], zs = vertices[18], polygon = [[-xs, -zs], [xs, -zs], [xs, zs], [-xs, zs]]; pool.resource = { reflectionFootprint: { y: vertices[1], polygon }, waterPatches: [[-xs, -zs, xs, zs]] };
const visible = { items: [{ b: lake }, { b: pool }], water: [lake, pool] }, store = {}; const mask = () => coverage.build(visible, camera, camera, canvas, target, {}, store);
const expected = mask(); assert.ok(expected && expected.occupied < coverage.columns * coverage.rows / 2); const expectedField = Array.from(expected.table); pool.resource = {}; e.measureWaterMesh(pool.resource, vertices);
assert.deepEqual(Array.from(mask().table), expectedField); assert.equal(mask(), mask()); const shifted = vertices.slice(); for (let i = 0; i < shifted.length; i += 8) shifted[i + 2] -= 25;
e.measureWaterMesh(pool.resource, shifted); assert.notDeepEqual(Array.from(mask().table), expectedField); shifted[1] += .001; e.measureWaterMesh(pool.resource, shifted); assert.equal(mask(), null);
e.measureWaterMesh(pool.resource, vertices); pool.data[1] = .01; assert.equal(mask(), null); pool.data[1] = 0; pool.data[22] = 1; assert.equal(mask(), null); pool.data[22] = 0;
pool.data[20] = 8; assert.equal(mask(), null); pool.data[20] = 4; pool.waterMaterial = false; assert.equal(mask(), null); });
test('disjoint water samples, ripple offsets and bilinear neighbours survive an off-axis reflection', () => { const b = planeWater(-52, 8), c = planeWater(54, -17), main = horizontalCamera(), mirror = main.slice();
main[3] = .001; main[7] = .001; mirror[11] = -.001; mirror[12] = .18; mirror[13] = -.11; const mask = hardwareMask([b, c], main, mirror); assert.ok(mask && mask.occupied > 0 && mask.occupied < coverage.columns * coverage.rows / 2);
for (const body of [b, c]) for (let i = 0; i < 65; i++) { const x = body.data[12] + 5 * Math.sin(i * .87), z = body.data[14] + 5 * Math.cos(i * .69), w = 1 + mirror[11] * z;
for (const side of [-1, 1]) { const clipX = (mirror[0] * x + mirror[12]) / w + side * (.006 + 2 / target.w), clipY = (mirror[9] * z + mirror[13]) / w - side * (.006 + 2 / target.h); assert.equal(coverage.misses(mask, horizontalCamera(), [clipX * 100, 0, clipY * 100, 0, 0, 0], new Float64Array(4)), false); }
}
assert.equal(coverage.misses(mask, mirror, [0, 0, 0, 1, 1, 1], new Float64Array(4)), true); const raster = coverage.rasterWindow(mask, [11, 13, 850, 590], target); assert.ok(raster.rect[2] < 850 && raster.holes.length > 0);
for (const [x, y, width, height] of raster.holes) for (let j = y; j < y + height; j++) for (let i = x; i < x + width; i++) {
const col = Math.floor((i + .5) / target.w * coverage.columns), row = Math.floor((j + .5) / target.h * coverage.rows), a = row * (coverage.columns + 1) + col, t = mask.table, stride = coverage.columns + 1;
assert.equal(t[a + stride + 1] - t[a + stride] - t[a + 1] + t[a], 0); } });
test('merged and partially visible mesh runs follow the matrices actually submitted in order', () => {
const camera = horizontalCamera(), mask = hardwareMask([planeWater(52, 0)], camera, camera), stream = { data: new Float32Array(7 * 28), used: 7 * 28 }, rect = new Float64Array(4);
for (const [n, x] of [-42, 52, -60, 51, 53, -64, 52].entries()) stream.data.set([.9, 0, .3, 0, 0, 1, 0, 0, -.3, 0, .9, 0, x, 2, 0, 1], 28 * n);
const mesh = { waterLocalBox: [0, 0, 0, 1, 1, 1] }, item = { b: { resource: mesh }, record: { offset: 28, count: 5 } }, use = () => coverage.submittedRuns(mask, camera, item, stream, rect);
assert.deepEqual(Array.from(use().kept, r => Array.from(r)), [[0, 1], [2, 2]]); assert.equal(use().removed, 2); item.record.offset = 56; assert.deepEqual(Array.from(use().kept, r => Array.from(r)), [[1, 2], [4, 1]]);
mesh.waterLocalBox = [0, 0, 0, 300, 1, 1]; assert.equal(use(), null); mesh.waterLocalBox = [0, 0, 0, 1, 1, 1]; stream.data = stream.data.slice(); stream.data[2 * 28 + 22] = 1; assert.equal(use(), null);
stream.data[2 * 28 + 22] = 0; stream.data = stream.data.slice(); stream.data[2 * 28 + 3] = NaN; assert.equal(use(), null); item.record.count = 9; assert.equal(use(), null); });
test('a water culling box encloses the displaced root rings and the sunk trunk collar', () => { const b = planeWater(0, 0), v = new Float32Array([0, 1, 0, 0, 1, 0, 16.75, 1.25, 1, 2, 1, 0, 1, 0, 1, 2]);
b.resource = {}; e.measureWaterMesh(b.resource, v); b.spatial = new Float32Array([0, 1, 0, 5, 0]); b.data[20] = 6; b.data[19] = -64; b.data[24] = -1.2; b.data[25] = -.8; b.data[27] = 8192 * 425 + 4096 + 350;
const box = coverage.staticBounds(b), collarY = 1 + .75 * b.data[24] + 1.25 * b.data[25] - .425; assert.ok(box[1] - box[4] <= collarY && box[1] + box[4] >= 2 + .350);
v[7] = 3; e.measureWaterMesh(b.resource, v); assert.ok(coverage.staticBounds(b)[1] - coverage.staticBounds(b)[4] < box[1] - box[4] - 1); });
test('mixed, moving, non-planar, degenerate and tiny viewport cases keep the original draws', () => { const b = planeWater(0, 0), main = horizontalCamera(), visible = { items: [{ b }], water: [b] };
for (const state of [{ isolate: 1 }, { explode: 1 }, { reflectionCoverage: false }]) assert.equal(hardwareMask([b], main, main, {}, state), null);
assert.equal(coverage.build(visible, main, main, { width: 4, height: 2 }, target, {}, {}), null); assert.equal(hardwareMask([b], new Array(16).fill(0), main), null); b.data[22] = 1; assert.equal(hardwareMask([b]), null); b.data[22] = 0;
b.data[1] = .1; assert.equal(hardwareMask([b]), null); b.data[1] = 0; b.uniformMaterial = null; assert.equal(hardwareMask([b]), null); });
test('water cells accept either publication order and preserve open space between actual triangles', () => { const vertices = new Float32Array(6 * 8), xz = [[-65, -6], [-55, -6], [-60, 7], [56, -4], [66, -4], [61, 7]];
xz.forEach(([x, z], i) => { vertices[i * 8] = x; vertices[i * 8 + 2] = z; }); const indices = new Uint16Array([0, 1, 2, 3, 4, 5]); for (const indexFirst of [true, false]) {
const m = { waterBounds: true, page208: true, originalIndexed208: true, reflectionFootprint: { y: 0 } }; const publish = index => coverage.publish(m, index ? null : vertices, index ? indices : null);
publish(indexFirst); assert.equal(m.waterPatches, null); publish(!indexFirst); assert.ok(m.waterPatches.length && m.waterPatches.every(rect => rect[2] < 0 || rect[0] > 0));
const old = m.waterPatches; coverage.publish(m, null, new Uint16Array([0, 1, 2])); assert.notEqual(m.waterPatches, old); } });
test('cache keys include the source transform and target size; partial ranges retain their original indices', () => { const b = planeWater(-52, 0), m = horizontalCamera(), v = { items: [{ b }], water: [b] }, store = {};
const build = t => coverage.build(v, m, m, canvas, t, {}, store), a = build(target); assert.equal(build(target), a); assert.notEqual(build({ w: 512, h: 512 }), a);
b.data[12] = 52; const mask = build(target); assert.equal(coverage.misses(mask, m, [52, 0, 0, 1, 1, 1], new Float64Array(4)), false);
const spans = { vertexCount: 9000, worldRanges: [[0, 6000, -52, 0, 0, 1, 1, 1], [6000, 3000, 52, 0, 0, 1, 1, 1]] }; const use = coverage.ranges(mask, m, spans, [[1500, 6000]], new Float64Array(4));
assert.equal(use.removed, 4500); assert.deepEqual(Array.from(use.kept, r => Array.from(r)), [[6000, 1500]]); spans.worldRanges[0][1] = 3000; assert.equal(coverage.ranges(mask, m, spans, [[1500, 6000]], new Float64Array(4)), null); });
test('only certified static geometry is rejected at the water plane or outside the camera', () => { const planes = [[1, 0, 0, 5]]; let selected = 0;
const runtime = H.createContext({ YY: { M: { frustum: () => planes }, Visibility: { select() { selected++; return { count: 0, culled: 0 }; } } } }); H.loadScripts(runtime, ['engine']);
const engine = Object.assign(Object.create(runtime.YY.Engine.prototype), { reflectionPlanes: () => planes, groupDraws: () => ({}) });
const reachesSelector = ({ slot = 3, x = 0, y = 0, animate = 0, explode = 0, alternative = false, box = true } = {}) => { const data = new Float32Array(28); data.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, 0, 1]); data[22] = animate;
const b = { data, count: 1, spatial: new Float32Array([x, y, 0, 999, 0]), resource: { waterLocalBox: box ? [0, 0, 0, 1, .01, 1] : null }, lodViews: alternative ? [{}] : null };
engine.buckets = new Map([['pavement', b]]); engine.qualityPreset = alternative ? 'medium' : 'high'; selected = 0;
engine.buildVisiblePlan({ vp, slot, waterLevel: .5, state: { bucketSpatialIndex: false, explode }, reflection: {} }, {}, true).next(); return selected !== 0; };
assert.equal(reachesSelector(), false); assert.equal(reachesSelector({ slot: 2 }), false); assert.equal(reachesSelector({ y: .37 }), true); assert.equal(reachesSelector({ slot: 0 }), true);
assert.equal(reachesSelector({ slot: 0, x: -9, y: 3 }), false); assert.equal(reachesSelector({ slot: 0, x: -5.9, y: 3 }), true);
for (const uncertain of [{ animate: 1 }, { explode: 1 }, { alternative: true }, { box: false }]) assert.equal(reachesSelector(uncertain), true); });
test('landmark occlusion requires a drawn opaque face between the eye and the entire static draw', () => { const rt = H.createContext(); H.loadScripts(rt, ['math', 'geometry', 'roof-courses']); const Y = rt.YY, M = Y.M;
Y.Visibility = { select(b, planes, eye, focal, state, stream) { const start = stream.used; stream.data.set(b.data, start); stream.used += b.data.length; return { count: b.count, culled: 0 }; } }; H.loadScripts(rt, ['engine']);
const run = ({ x = 0, material = 18, owner = 195, changedMesh = false, wallRange = null, explode = 0, slot = 0, enabled = true, skip = false } = {}) => {
const eye = [0, 4, 12], vp = M.multiply(M.perspective(.95, 1, .2, 900), M.lookAt(eye, [0, 4, -20]));
const bucket = (at, scale, mat, id, vertices) => { const data = new Float32Array(28); data.set(M.transform(at, scale)); data[20] = mat; data[21] = id; return { uniformMaterial: mat, uniformId: id, primaryOpaque: true, count: 1, data, spatial: new Float32Array([...at, 16, 1]), vertexCount: vertices, resource: { vertexCount: vertices, waterLocalBox: [0, 0, 0, .5, .5, .5] } }; };
const wall = bucket([0, 4, 0], [11, 11, .5], material, owner, 36), roof = bucket([x, 4, -20], [2, 2, 2], 25, 345, 18000);
wall.landmarkWallOwner = 195; wall.resource.roofVertices = new Float32Array(Y.Geo.box().v); if (changedMesh) wall.resource.roofVertices[0] += .03;
const engine = Object.assign(Object.create(Y.Engine.prototype), { qualityPreset: 'high', buckets: new Map([['wall', wall], ['roof', roof]]), visibleRanges: b => b === wall ? wallRange : null, groupDraws: () => ({}), instanceCache(_b, _s, n, stream) { return { offset: stream.used - 28 * n, count: n }; } });
const context = { vp, slot, waterLevel: 0, lodEye: eye, focal: 200, hidden: skip ? new Set(['wall']) : null, state: { bucketSpatialIndex: false, compactGroupPlanes: false, explode, isolate: 0, landmarkOcclusion: enabled } };
const plan = engine.buildVisiblePlan(context, { data: new Float32Array(56), used: 0 }, true).next().value; return [plan.items.some(i => i.b === roof), plan.landmarkHidden]; }; assert.deepEqual(run(), [false, 6000]);
for (const options of [{ x: 15.5 }, { owner: 196 }, { material: 44 }, { changedMesh: true }, { wallRange: [[0, 12]] }, { enabled: false }, { skip: true }, { slot: 2 }, { explode: 1 }]) assert.deepEqual(run(options), [true, 0]); });
test('submitted crown bounds enclose the full wind orbit in world space for every instance', () => { const data = new Float32Array(3 * 28), local = [0, 1, -2, 2, 3, 1], stream = { data, used: data.length };
for (let i = 0; i < 3; i++) { data.set([0, 0, -2, 0, 0, .5, 0, 0, 3, 0, 0, 0, 30 + i, 5, -20, 1], i * 28); data[i * 28 + 20] = 45 + i % 2; data[i * 28 + 22] = 1; }
const item = { b: { resource: { waterLocalBox: local } }, record: { offset: 28, count: 2 } }; assert.equal(coverage.submittedBounds(item, stream), null); const measured = coverage.submittedBounds(item, stream, true);
for (const [i, part] of measured.blocks.entries()) { const box = part.bounds; for (const x of [-2, 2]) for (const y of [-2, 4]) for (const z of [-3, -1]) for (const phase of [-1, 1]) {
const tip = Math.max(0, y + .5), p = [31 + i + 3 * z + phase * .4 * tip, 5 + .5 * y, -20 - 2 * x - phase * .25 * tip]; assert.ok(p.every((v, k) => v >= box[k] - box[k + 3] && v <= box[k] + box[k + 3])); } }
stream.data = data.slice(); stream.data[2 * 28 + 22] = 5; assert.equal(coverage.submittedBounds(item, stream, true), null); });
test('baked water bounds require a verified vertex range and preserve wall and roof publication', () => { const hash = 'ab'.repeat(32), v = new Float32Array(new ArrayBuffer(96), 32, 16);
v.set([-2, -0, 3, 0, 0, 0, 16.25, -3, 4, +0, -1, 0, 0, 0, 1, 0]); const measured = {}, box = c.YY.Engine.reflectionMeshBounds(v, measured), hint = [hash, v.byteOffset, v.length, ...box, measured.rootWeight];
const resource = { buffer: { offset: v.byteOffset, length: v.length }, uniqueVertexCount: 2, bakedWaterBounds: hint, roofSource: true, courtWall: true };
let published = 0; const engine = Object.assign(Object.create(c.YY.Engine.prototype), { occluderPublished() { published++; } }); assert.equal(resource.waterLocalBox, undefined); engine.measureWaterMesh(resource, v, hash);
assert.deepEqual(Array.from(resource.waterLocalBox), Array.from(box)); assert.equal(resource.rootWeight, 3.25); assert.notEqual(resource.wallVertices.buffer, v.buffer); assert.notEqual(resource.roofVertices.buffer, v.buffer);
assert.deepEqual(resource.wallVertices, v); assert.deepEqual(resource.roofVertices, v); assert.equal(published, 2);
v[0] = -18; v[7] = -5; const changed = {}, expected = c.YY.Engine.reflectionMeshBounds(v, changed), missing = hint.slice(); delete missing[4];
for (const [certificate, digest] of [[hint, undefined], [hint, 'cd'.repeat(32)], [null, hash], [hint.map((x, i) => i === 1 ? 0 : x), hash], [hint.map((x, i) => i === 2 ? 24 : x), hash], [hint.map((x, i) => i === 3 ? NaN : x), hash], [hint.map((x, i) => i === 4 ? null : x), hash], [hint.map((x, i) => i === 6 ? -1 : x), hash], [hint.map((x, i) => i === 9 ? 0 : x), hash], [missing, hash]]) {
resource.bakedWaterBounds = certificate; engine.measureWaterMesh(resource, v, digest); assert.deepEqual(Array.from(resource.waterLocalBox), Array.from(expected)); assert.equal(resource.rootWeight, 5.25);
assert.deepEqual(resource.wallVertices, v); assert.deepEqual(resource.roofVertices, v); } });
test('fine water patches enclose both banks and leave a narrow dry channel open', () => { const positions = [], indices = [];
const waterRect = (x0, x1, z0, z1) => { const first = positions.length / 2; positions.push(x0, z0, x1, z0, x1, z1, x0, z1); indices.push(first, first + 1, first + 2, first, first + 2, first + 3); };
waterRect(0, 34, 0, 147); waterRect(55, 141, 0, 147); const patches = coverage.patches(new Float32Array(positions), new Uint16Array(indices)), covers = (x, z) => patches.some(([a, b, c, d]) => x >= a && x <= c && z >= b && z <= d);
for (const x of [0, 13, 34, 55, 121, 141]) for (const z of [0, 35, 66, 100, 147]) assert.ok(covers(x, z)); for (const z of [2, 19, 65, 95, 145]) assert.ok(!covers(44, z)); assert.ok(patches.length < 30);
for (let i = 0; i < patches.length; i++) for (const p of patches.slice(i + 1)) { const q = patches[i]; assert.ok(p[2] <= q[0] || p[0] >= q[2] || p[3] <= q[1] || p[1] >= q[3]); } }); }
// --- sky-order ---
{ function fixture(clearStart, count, pass = 0, enabled = true) { const c = H.createContext(); H.loadScripts(c, ['engine']); const e = Object.create(c.YY.Engine.prototype), events = []; let current;
const gl = { useProgram() {}, bindVertexArray(v) { current = v; }, drawArraysInstanced() { events.push(current); }, enable() {}, disable() {}, depthMask() {}, blendFunc() {} };
const items = Array.from({ length: count }, (_, i) => ({ b: { resource: {}, vertexCount: 3 }, record: { vao: 'mesh-' + i, count: 1 } }));
Object.assign(e, { gl, main: { p: {} }, glass: { p: {} }, state: { specializedFoliage: false, skyAfterOpaque: enabled }, stats: {}, shadowTarget: {}, reflectTarget: {}, stateUniforms() {}, sampler() {}, visibleScene: () => ({ drawItems: items, drawClearStart: clearStart }), people: { draw() { events.push('people'); } }, sky(_vp, _eye, behindOpaque) { assert.equal(behindOpaque, true); events.push('sky'); } });
e.draw(e.main, [], [], pass); return events; }
test('opaque geometry and people precede sky, which precedes every transparent pane', () => { for (const pass of [0, 3]) assert.deepEqual(fixture(2, 4, pass), ['mesh-0', 'mesh-1', 'people', 'sky', 'mesh-2', 'mesh-3']); });
test('empty, entirely opaque and entirely transparent scenes each receive one sky pass', () => { assert.deepEqual(fixture(0, 0), ['people', 'sky']); assert.deepEqual(fixture(2, 2), ['mesh-0', 'mesh-1', 'people', 'sky']);
assert.deepEqual(fixture(0, 2), ['people', 'sky', 'mesh-0', 'mesh-1']); });
test('picking and shadow passes never draw sky; diagnostic legacy ordering remains available', () => { for (const pass of [1, 2]) assert.deepEqual(fixture(1, 2, pass), ['mesh-0', 'mesh-1']);
assert.deepEqual(fixture(1, 2, 0, false), ['mesh-0', 'people', 'mesh-1']); }); }
