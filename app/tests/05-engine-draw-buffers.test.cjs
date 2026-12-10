'use strict';
const { test, assert, fs, path, vm, crypto, zlib, ...H } = require('./helpers/vm-harness.cjs');
// --- depth-shadow-fastpath ---
{ const loadEngine = () => { const c = H.createContext(); H.loadScripts(c, ['math', 'material-detail', 'visibility', 'engine']); return c.YY; };
function makeBucket(YY, mat, { id = 10, count = 1, y = 5, r = 1, anim = 0, extraKey = '' } = {}) { const data = new Float32Array(count * 28), spatial = new Float32Array(count * 5); for (let i = 0; i < count; i++) {
const d = i * 28, s = i * 5; data[d] = data[d + 5] = data[d + 10] = data[d + 15] = 1; data[d + 13] = y; data[d + 20] = mat; data[d + 21] = id; data[d + 22] = anim; spatial.set([0, y, 0, r, 1], s); }
const b = { count, data, spatial, uniformMaterial: mat, materials: new Set([mat]), vertexCount: 12, resource: {}, qualityKey: extraKey, groups: null }; YY.Engine.prototype.compileBucket.call(Object.create(YY.Engine.prototype), b); return b;
}
test('depthOnly pre-pass routes land and surface pre-fill without binding samplers and restores colorMask', () => { const YY = loadEngine(), events = [], depthUniformCalls = []; let mask = true, vao, prog;
const gl = { TRIANGLES: 4, TEXTURE0: 33984, TEXTURE_2D: 3553, TEXTURE_2D_ARRAY: 35866, useProgram(p) { prog = p.name; }, bindVertexArray(v) { vao = v; }, colorMask(...c) { mask = c[0]; events.push(['mask', mask]); }, drawArraysInstanced(_m, _f, n, count) { events.push(['draw', mask, prog, vao, n, count]); }, drawElementsInstanced() {} };
const land = { b: makeBucket(YY, 0, { y: 1, r: 0.2, extraKey: 'campus-land-pond-ground-cut-2' }), record: { vao: 'land-vao', count: 1 }, ranges: [[0, 6]] };
const road = { b: makeBucket(YY, 7, { y: 1, r: 0.2, extraKey: 'roads-pond-ground-cut-1' }), record: { vao: 'road-vao', count: 1 } }; const plan = { drawItems: [road, land], drawClearStart: 2, submitted: 2, triangles: 6, culled: 0 };
const e = Object.assign(Object.create(YY.Engine.prototype), { gl, qualityPreset: 'high', waterLevel: 0, state: { specializedFoliage: false, specializedCeramic: false, skyAfterOpaque: false, season: 1 },
stats: {}, shadowTarget: { tex: 'shadow' }, reflectTarget: { tex: 'reflect' }, dummy: 'dummy',
main: { p: { name: 'main' } }, ground: { p: { name: 'ground' } }, primaryOpaque: { p: { name: 'primaryOpaque' } }, primaryGround: { p: { name: 'primaryGround' } }, depthOnly: { p: { name: 'depthOnly' } },
depthUniforms(p) { gl.useProgram(p.p); depthUniformCalls.push(p.p.name); }, stateUniforms(p) { gl.useProgram(p.p); }, sampler(p) { events.push(['sampler', p.p.name, mask]); }, visibleScene: () => plan });
const vp = new Float32Array(16); vp[7] = -0.9; e.draw(e.main, vp, [0, 600, 0], 0); assert.deepEqual(depthUniformCalls, ['depthOnly']);
const prepassDraws = events.filter(ev => ev[0] === 'draw' && ev[1] === false), colorDraws = events.filter(ev => ev[0] === 'draw' && ev[1] === true);
assert.equal(prepassDraws.length, 2); assert.ok(prepassDraws.every(d => d[2] === 'depthOnly')); assert.deepEqual(colorDraws.map(d => [d[2], d[3]]), [['primaryOpaque', 'road-vao'], ['primaryGround', 'land-vao']]);
const samplerEvents = events.filter(ev => ev[0] === 'sampler'); assert.ok(samplerEvents.length > 0 && samplerEvents.every(ev => ev[1] !== 'depthOnly' && ev[2] === true)); });
test('shadow pass fast path groups discard-free casters into depthOnly before generic casters', () => { const YY = loadEngine(), drawn = []; let prog;
const gl = { TRIANGLES: 4, useProgram(p) { prog = p.name; }, bindVertexArray() {}, drawArraysInstanced() { drawn.push(prog); }, drawElementsInstanced() {} };
const safeHigh = { b: makeBucket(YY, 21, { id: 10, y: 10, r: 1 }), record: { vao: 'high', count: 1 } }; const lowStone = { b: makeBucket(YY, 21, { id: 11, y: 0.2, r: 1 }), record: { vao: 'low', count: 1 } };
const mat54Id124 = { b: makeBucket(YY, 54, { id: 124, y: 10, r: 1 }), record: { vao: 'id124', count: 1 } }; const animStone = { b: makeBucket(YY, 21, { id: 12, y: 10, r: 1, anim: 1 }), record: { vao: 'anim', count: 1 } };
const foliage = { b: makeBucket(YY, 45, { id: 13, y: 10, r: 1, anim: 1 }), record: { vao: 'leaf', count: 1 } }; const safeHigh2 = { b: makeBucket(YY, 18, { id: 14, y: 15, r: 1 }), record: { vao: 'high2', count: 1 } };
const items = [lowStone, safeHigh, mat54Id124, foliage, animStone, safeHigh2], stateUniformCalls = [], depthUniformCalls = []; const e = Object.assign(Object.create(YY.Engine.prototype), {
gl, qualityPreset: 'high', waterLevel: 0, state: { season: 1, isolate: 0, explode: 0 }, stats: {}, shadowTarget: { tex: 's' }, reflectTarget: { tex: 'r' }, shadow: { p: { name: 'shadow' } }, depthOnly: { p: { name: 'depthOnly' } },
depthUniforms(p) { gl.useProgram(p.p); depthUniformCalls.push(p.p.name); }, stateUniforms(p) { gl.useProgram(p.p); stateUniformCalls.push(p.p.name); }, sampler() { assert.fail('shadow pass should not bind textures'); },
visibleScene: () => ({ drawItems: items, drawClearStart: items.length, submitted: items.length, triangles: 24, culled: 0 }) }); e.draw(e.shadow, new Float32Array(16), [0, 50, 0], 2);
assert.deepEqual(drawn, ['depthOnly', 'depthOnly', 'shadow', 'shadow', 'shadow', 'shadow']); assert.deepEqual(depthUniformCalls, ['depthOnly']); assert.deepEqual(stateUniformCalls, ['shadow']);
drawn.length = 0; depthUniformCalls.length = 0; stateUniformCalls.length = 0; e.state.isolate = 10; e.draw(e.shadow, new Float32Array(16), [0, 50, 0], 2);
assert.deepEqual(drawn, Array(6).fill('shadow')); assert.deepEqual(depthUniformCalls, []); });
test('reflection pass routes static above-water opaque buckets to discard-free primary shaders', () => { const YY = loadEngine(), drawn = []; let prog;
const gl = { TRIANGLES: 4, TEXTURE0: 33984, TEXTURE_2D: 3553, TEXTURE_2D_ARRAY: 35866, useProgram(p) { prog = p.name; }, bindVertexArray() {}, drawArraysInstanced() { drawn.push(prog); }, drawElementsInstanced() {} };
const aboveStone = { b: makeBucket(YY, 21, { y: 5, r: 1 }), record: { vao: 'a', count: 1 } }; const straddleStone = { b: makeBucket(YY, 21, { y: 0.8, r: 1.5 }), record: { vao: 'b', count: 1 } };
const aboveOpaque = { b: makeBucket(YY, 18, { y: 3, r: 1 }), record: { vao: 'c', count: 1 } }; const animAbove = { b: makeBucket(YY, 18, { y: 5, r: 1, anim: 1 }), record: { vao: 'd', count: 1 } };
const items = [aboveStone, straddleStone, aboveOpaque, animAbove]; const e = Object.assign(Object.create(YY.Engine.prototype), {
gl, qualityPreset: 'high', waterLevel: 0.5, state: { season: 1, isolate: 0, explode: 0, specializedFoliage: false, specializedCeramic: false, skyAfterOpaque: false },
stats: {}, shadowTarget: { tex: 's' }, reflectTarget: { tex: 'r' }, dummy: 'd', main: { p: { name: 'main' } }, stone: { p: { name: 'stone' } }, primaryStone: { p: { name: 'primaryStone' } }, primaryOpaque: { p: { name: 'primaryOpaque' } },
stateUniforms(p) { gl.useProgram(p.p); }, sampler() {}, visibleScene: () => ({ drawItems: items, drawClearStart: items.length, submitted: items.length, triangles: 16, culled: 0 }) }); e.draw(e.main, new Float32Array(16), [0, -2, 0], 3);
assert.deepEqual(drawn, ['primaryStone', 'stone', 'primaryOpaque', 'main']); });
test('QualityLOD.partition uses zero-copy fast path for single-tier and integer history for roofs', () => { const c = H.createContext(); H.loadScripts(c, ['quality-lod']);
const b = { vertexCount: 100, qualityRole: 'roof', qualityKey: 'roof-a', passes: new Map() }; c.YY.QualityLOD.attach(b, [{ vertexCount: 50 }, { vertexCount: 25 }]); const data = new Float32Array(28 * 3);
for (let k = 0; k < 3; k++) { const i = k * 28; data[i] = data[i + 5] = data[i + 10] = 10; data[i + 15] = 1; data[i + 14] = 500; data[i + 21] = 100 + k; }
const e = { qualityPreset: 'low', canvas: { clientHeight: 1000 }, reflectTarget: { h: 320 }, shadowSize: 1024 }; const stream = { used: 0, data: data.slice() };
const parts = c.YY.QualityLOD.partition(e, b, { slot: 0, state: {}, lodEye: [0, 6, 0], focal: 1000 }, stream, 3); assert.equal(parts.length, 1); assert.equal(parts[0].count, 3);
assert.equal(e.qualityScratch, undefined, 'single-tier fast path avoids scratch copy allocation'); const slotHistory = e.qualityHistory.get(0), vmMap = vm.runInContext('Map', c);
assert.ok(slotHistory.get('roof-a') instanceof vmMap, 'roof history uses nested Map keyed by integer id'); assert.equal(slotHistory.get('roof-a').get(100), 0); }); }
// --- instance-transfer46 ---
{ function setup(fallback = false) { const ctx = vm.createContext({}); vm.runInContext('var YY={M:{}};' + (fallback ? 'ArrayBuffer.prototype.transfer=undefined;' : ''), ctx);
for (const d of [...H.CORE_ENGINE_DEPS, 'engine']) vm.runInContext(H.readSrc(d), ctx);
const calls = [], gl = new Proxy({ createBuffer: () => ({}), createVertexArray: () => ({}), bufferSubData: (t, o, data, start, length) => calls.push(Buffer.from(data.buffer, data.byteOffset + start * 4, length * 4)) }, { get: (o, k) => k in o ? o[k] : () => {} });
const e = Object.create(ctx.YY.Engine.prototype); e.gl = gl; e.stats = { instanceUploadBytes: 0 }; return { e, calls, array: n => vm.runInContext(`new Float32Array(${n})`, ctx) }; }
const fill = (a, seed) => { const u = new Uint32Array(a.buffer, a.byteOffset, a.length); for (let i = 0; i < u.length; i++) u[i] = (seed + i) % 17 === 0 ? 0x7fc00123 : ((seed + i) * 12347981) >>> 0; return Buffer.from(u.buffer, u.byteOffset, u.byteLength); };
for (const fallback of [false, true]) test('instance stream growth keeps exact bytes ' + (fallback ? 'with the older-browser copy fallback' : 'and immediately detaches discarded native storage'), () => {
const { e, array } = setup(fallback), s = e.instanceStream(0), expected = []; let expansions = 0; for (const [i, count] of [1500, 700, 800, 1200, 2600].entries()) {
const v = array(count * 28), bytes = Buffer.from(fill(v, i * 500)), old = s.data.buffer, capacity = s.data.length, offset = s.used; const b = { passes: new Map(), resource: { vertexBuffer: {}, indexBuffer: null } }; expected.push(bytes);
const record = e.instanceCache(b, 0, count, s, v); assert.ok(s.data.length <= Math.max(65536, Math.ceil(s.used * 1.25)), 'CPU reserve should stay within 25 percent of peak use');
assert.equal(record.offset, offset); assert.equal(record.count, count); assert.deepEqual(Buffer.from(v.buffer), bytes, 'input is never detached or changed');
if (offset + count * 28 > capacity) { expansions++; assert.equal(old.byteLength === 0, !fallback, 'native resize must release old backing storage without waiting for GC'); } }
assert.ok(expansions >= 2); assert.deepEqual(Buffer.from(s.data.buffer, 0, s.used * 4), Buffer.concat(expected)); });
test('transferred streams remain independent by phase and reuse their capacity on the next frame', () => {
const { e, calls, array } = setup(), a = e.instanceStream(0), b = e.instanceStream(2), v = array(280), bytes = Buffer.from(fill(v, 21)); const bucket = { passes: new Map(), resource: { vertexBuffer: {}, indexBuffer: null } };
e.instanceCache(bucket, 0, 10, a, v); e.instanceCache(bucket, 2, 10, b, v); assert.notEqual(a.data.buffer, b.data.buffer); e.uploadInstances(a); e.uploadInstances(b); assert.deepEqual(calls, [bytes, bytes]);
const old = a.data.buffer; assert.equal(e.instanceStream(0), a); assert.equal(a.used, 0);
e.instanceCache(bucket, 0, 10, a, v); assert.equal(a.data.buffer, old); assert.equal(b.used, 280); assert.equal(e.stats.instanceUploadBytes, bytes.length * 2); }); }
// --- late-draw-bindings ---
{ function fixture(quality = 'high') { const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'visibility', 'engine']); const P = ctx.YY.Engine.prototype, owner = {}, events = [], deleted = new Set(), engine = Object.create(P);
let bound = null, buffer = null, serial = 0; const gl = new Proxy({ createBuffer() { return { owner }; }, createVertexArray() { return { owner, id: ++serial, instance: null }; },
bindVertexArray(vao) { if (vao) { assert.equal(vao.owner, owner); assert.ok(!deleted.has(vao)); } bound = vao; }, bindBuffer(_, next) { buffer = next; },
vertexAttribPointer(a, size, type, norm, stride, offset) { if (a === 3) { bound.instance = buffer; bound.offset = offset; } }, bufferData(_, size) { buffer.bytes = size; },
bufferSubData(_, offset, data, first, n) { buffer.values = data.slice(first, first + n); }, drawArraysInstanced(_, first, n, count) { assert.ok(bound?.instance); events.push([first, n, count, bound.instance.values[bound.offset / 4]]); },
deleteVertexArray(vao) { if (vao) { assert.equal(vao.owner, owner); deleted.add(vao); } } }, { get: (o, k) => k in o ? o[k] : typeof k === 'string' && k === k.toUpperCase() ? k : () => {} });
const state = { season: 1, staticInstanceBindings: false, bucketSpatialIndex: false, specializedFoliage: false, specializedCeramic: false, specializedOrdinary: false, specializedGround: false, specializedWater: false, primaryDepth: false, skyAfterOpaque: false };
const buckets = [1, 2, 3].map(id => ({ count: 1, passes: new Map(), vertexCount: 3, resource: { vertexBuffer: { owner } }, data: new Float32Array(28), plantSeasons: id === 2 ? 1 : 0 })); Object.assign(engine, {
gl, state, qualityPreset: quality, stats: { instanceUploadBytes: 0, visibilityBuilds: 0 }, buckets: new Map(buckets.map((b, i) => [i, b])),
visibilityCaches: new Map(), main: { p: 'main' }, shadowTarget: {}, reflectTarget: {}, camera: { eye: [0, 100, 0] }, stateUniforms() {}, sampler() {}, scheduleHighVisibilityBatch() {}, visiblePlanContext(vp) { return { key: vp, state }; },
*buildVisiblePlan(c, stream) { stream.used = 84; const items = buckets.map((b, i) => { stream.data[i * 28] = i + 11; return { b, record: { offset: i * 28, count: 1 } }; }); return { stream, items, drawItems: items, drawClearStart: 3, submitted: 3, triangles: 3, culled: 0 }; }
}); return { engine, buckets, events, deleted }; }
test('High binds only surviving records on the first colour pass and preserves repeated draws', () => { for (const slot of [0, 3]) { const { engine: e, events } = fixture(), vp = [1], plan = e.visibleScene(vp, slot, true);
assert.ok(plan.pendingDrawBindings); assert.ok(plan.drawItems.every(i => !i.record.vao)); e.draw(e.main, vp, [0, 100, 0], slot); e.draw(e.main, vp, [0, 100, 0], slot);
assert.deepEqual(events, [[0, 3, 1, 11], [0, 3, 1, 13], [0, 3, 1, 11], [0, 3, 1, 13]]); assert.equal(plan.drawItems[1].record.vao, undefined); assert.equal(e.visibleScene(vp, slot), plan);
assert.ok(plan.drawItems.every(i => i.record.vao)); assert.ok(!plan.pendingDrawBindings); } });
test('picking materializes an eager main plan and lower tiers and shadows retain immediate VAOs', () => { const { engine: e } = fixture(), vp = [2], plan = e.visibleScene(vp, 0, true); e.draw({ p: 'pick' }, vp, [0, 100, 0], 1);
assert.ok(plan.drawItems.every(i => i.record.vao)); assert.ok(!plan.pendingDrawBindings); for (const [quality, slot] of [['high', 2], ['medium', 0], ['low', 3]]) {
const { engine } = fixture(quality), p = engine.visibleScene(vp, slot, true); assert.ok(p.drawItems.every(i => i.record.vao)); assert.ok(!p.pendingDrawBindings); } });
test('unmaterialized plans allocate no VAOs and restored engines build bindings on the new context', () => { const vp = [3], a = fixture(), b = fixture(), p = a.engine.visibleScene(vp, 0, true);
a.engine.draw(a.engine.main, vp, [0, 100, 0], 0); const old = p.drawItems.filter(i => i.record.vao).map(i => i.record.vao); assert.equal(old.length, 2); a.engine.dispose(); assert.ok(old.every(v => a.deleted.has(v)));
const restored = b.engine.visibleScene(vp, 0, true); b.engine.draw(b.engine.main, vp, [0, 100, 0], 0); assert.equal(restored.drawItems[1].record.vao, undefined);
assert.ok(restored.drawItems.filter(i => i.record.vao).every(i => !old.includes(i.record.vao))); assert.deepEqual(a.events, b.events); }); }
// --- provoking-vertex46 ---
{
const programNames = ['main', 'glass', 'membrane', 'ceramic', 'primaryCeramic', 'distantCeramic', 'foliage', 'foliage16', 'summerFoliage', 'cutout8', 'primaryCutout8', 'stone', 'mapped', 'ground', 'water', 'primaryStone', 'primaryMapped', 'primaryGround', 'primaryOpaque', 'primaryArchNoGlass', 'primaryArchGlass', 'primaryArchGround', 'primaryArchAtlasLess', 'shadow', 'depthOnly', 'skyProg', 'particles', 'post', 'postFast', 'aoProg'];
function renderer(supported) { const calls = [], shaders = [], ext = { FIRST_VERTEX_CONVENTION_WEBGL: 0x8e4d, provokingVertexWEBGL(mode) { calls.push(['mode', mode]); } };
const gl = new Proxy({ getExtension(name) { calls.push(['extension', name]); return name === 'WEBGL_provoking_vertex' && supported ? ext : null; } }, { get: (o, k) => k in o ? o[k] : () => {} });
const ctx = H.createContext({ YY: { M: { rng: () => () => .5 } } }); H.loadScripts(ctx, ['engine']);
ctx.YY.Engine.prototype.program = function (v, f) { calls.push(['program']); shaders.push(v, f); return { p: { index: shaders.length / 2 - 1 } }; }; ctx.YY.Engine.prototype.target = () => ({});
return { engine: new ctx.YY.Engine({ getContext: () => gl }), calls, shaders }; }
test('native flat-shading convention is configured before programs on every new context', () => { for (let restored = 0; restored < 2; restored++) { const { calls } = renderer(true), mode = calls.findIndex(c => c[0] === 'mode');
assert.ok(mode >= 0); assert.equal(calls[mode][1], 0x8e4d); assert.ok(mode < calls.findIndex(c => c[0] === 'program')); } });
test('an unsupported extension retains the WebGL default and all surface programs', () => { const { engine, calls, shaders } = renderer(false);
assert.equal(calls.filter(c => c[0] === 'mode').length, 0); assert.equal(engine.materialPrograms, null);
const indices = programNames.map(name => engine[name].p.index), eagerCount = engine.coreMaterialPrograms ? engine.coreMaterialPrograms.size : 0;
assert.equal(shaders.length, (indices.length + eagerCount) * 2); assert.deepEqual(indices, Array.from({ length: indices.length }, (_, i) => i)); assert.ok(calls.some(c => c[1] === 'WEBGL_provoking_vertex')); });
test('all flat outputs are constant per instance, so first and last vertices have identical values', () => { const { shaders } = renderer(true), combined = H.readEngineAndCore(); for (const vertex of shaders.filter((_, i) => i % 2 === 0)) {
for (const [, name] of vertex.matchAll(/flat\s+out\s+\w+\s+(\w+)\s*;/g)) { const assignments = [...vertex.matchAll(new RegExp('\\b' + name + '\\s*=([^;]+);', 'g'))];
assert.equal(assignments.length, 1, 'audit newly assigned flat output ' + name); assert.match(assignments[0][1], /^iMeta\.[xy]$/, 'flat outputs must not depend on individual vertex data'); } }
assert.match(combined, /layout\(location=8\) in vec4 iMeta/); assert.match(combined, /for\(let a=3;a<=9;a\+\+\).*?vertexAttribDivisor\(a,1\)/s); }); }
// --- resolve-discard ---
{
test('discard only transient multisample attachments after resolve, preserving post-process inputs', () => { const c = H.createContext(); H.loadScripts(c, ['engine']);
const e = Object.create(c.YY.Engine.prototype), events = [], bindings = {}, ms = {}, resolved = {}, color = {}, depth = {}; const gl = {
READ_FRAMEBUFFER: 1, DRAW_FRAMEBUFFER: 2, FRAMEBUFFER: 3, COLOR_BUFFER_BIT: 4, DEPTH_BUFFER_BIT: 8, COLOR_ATTACHMENT0: 9, DEPTH_ATTACHMENT: 10, NEAREST: 11,
bindFramebuffer(t, f) { if (t === this.FRAMEBUFFER) bindings[1] = bindings[2] = f; else bindings[t] = f; },
blitFramebuffer(...a) { assert.equal(bindings[1], ms); assert.equal(bindings[2], resolved); assert.equal(a[8], e.state.contact === false ? 4 : 12); events.push('resolved'); },
invalidateFramebuffer(t, a) { assert.equal(events[0], 'resolved'); assert.equal(t, this.READ_FRAMEBUFFER); assert.equal(bindings[t], ms); assert.deepEqual(Array.from(a), [9, 10]); events.push('discarded'); },
viewport() {}, disable() {}, depthMask() {}, useProgram() {}, bindVertexArray() {}, drawArrays() { events.push('presented'); }, enable() {} };
Object.assign(e, { gl, post: { p: {} }, sceneTarget: { msF: ms, f: resolved, tex: color, depth, w: 20, h: 20 }, canvas: { width: 20, height: 20 }, projection: new Float32Array(16).fill(1), state: {}, sampler(p, n, u, t) { assert.equal(t, n === 'uSceneColor' ? color : depth); }, uniform() {} });
for (const enabled of [true, false, true]) { events.length = 0; e.state.contact = enabled; e.present(); assert.deepEqual(events, ['resolved', 'discarded', 'presented']); } });
test('reflection pass discards only depth after drawing and clears it before reuse', () => { const c = H.createContext({ YY: { Atmosphere: { fog: () => 0 }, DATA: { toWorld: () => [0, 0] } } }); H.loadScripts(c, ['math', 'engine']);
const e = Object.create(c.YY.Engine.prototype), events = [], reflection = {}, main = {}, shadow = {}; let bound; const gl = {
FRAMEBUFFER: 1, DEPTH_ATTACHMENT: 2, DEPTH_BUFFER_BIT: 4, bindFramebuffer(t, f) { bound = f; }, viewport() {}, enable() {}, disable() {}, depthFunc() {},
clear(mask) { if (bound === reflection) { assert.equal(mask, 4); events.push('clear'); } },
invalidateFramebuffer(t, a) { assert.equal(bound, reflection); assert.equal(t, 1); assert.deepEqual(Array.from(a), [2]); assert.equal(events.at(-1), 'draw'); events.push('discard-depth'); }, fenceSync() { return {}; }, flush() {} };
Object.assign(e, { gl, aspect: 1, canvas: { width: 100, height: 100 }, shadowSize: 2048, shadowTarget: { f: shadow }, reflectTarget: { f: reflection, w: 80, h: 80 }, sceneTarget: { msF: main },
frameFences: [], parallelShaderCompile: {}, frame: 0, lastReflection: -1, visibleScene() { return { hasWater: true, water: [], items: [] }; }, sky() {}, draw(p, v, eye, pass) { if (pass === 3) events.push('draw'); }, present() {}, frameAvailable() {}
}); const camera = { eye: [0, 20, 50], target: [0, 0, 0] }, state = { hour: 10.5, weather: 0, time: 0 }; e.render(camera, state); const first = e.frameFences[0]; assert.ok(first); assert.equal(e.materialFrameFence, first);
e.render({ ...camera, eye: [1, 20, 50] }, state); assert.equal(e.frameFences.length, 2); assert.equal(e.materialFrameFence, first, 'a later presentation must not supersede the first pending GPU fence');
assert.deepEqual(events, ['clear', 'draw', 'discard-depth', 'clear', 'draw', 'discard-depth']); }); }
// --- static-instance-bindings ---
{ const bytes = a => Buffer.from(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)); const words = a => new Uint32Array(a.buffer, a.byteOffset, a.length); function fakeGL() { let serial = 0, vao = null, array = null;
const trace = [], deletedBuffers = [], deletedVAOs = [], counts = { creates: 0, instancePointers: 0, uploads: 0 }; function draw(kind, args, instances) {
assert.ok(vao, 'a draw must bind a VAO'); const first = vao.attrs[3]; assert.ok(first?.buffer.bytes, 'instance buffer must be uploaded');
for (let a = 3; a <= 9; a++) { const p = vao.attrs[a]; assert.equal(p.buffer, first.buffer); assert.equal(p.offset, first.offset + (a - 3) * 16); assert.equal(p.stride, 112); assert.equal(p.size, 4); assert.equal(p.divisor, 1); }
const end = first.offset + instances * 112; assert.ok(end <= first.buffer.bytes.length, 'instance fetch stays in bounds');
trace.push({ kind, args, instances, index: vao.index?.name || null, vertices: [0, 1, 2].map(a => { const p = vao.attrs[a]; return [p.buffer.name, p.size, p.type, p.normalized, p.stride, p.offset]; }), bytes: Buffer.from(first.buffer.bytes.subarray(first.offset, end)) });
}
const gl = new Proxy({ createBuffer() { counts.creates++; return { id: ++serial }; }, createVertexArray() { return { id: ++serial, attrs: {}, divisors: {} }; },
bindVertexArray(v) { vao = v; }, bindBuffer(target, b) { if (target === 'ARRAY_BUFFER') array = b; else if (target === 'ELEMENT_ARRAY_BUFFER' && vao) vao.index = b; }, vertexAttribDivisor(a, n) { vao.divisors[a] = n; },
vertexAttribPointer(a, size, type, normalized, stride, offset) { vao.attrs[a] = { buffer: array, size, type, normalized, stride, offset, divisor: vao.divisors[a] || 0 }; if (a >= 3) counts.instancePointers++; },
bufferData(target, data) { array.bytes = typeof data === 'number' ? new Uint8Array(data) : new Uint8Array(bytes(data)); counts.uploads++; }, getBufferParameter() { return array?.bytes?.length || 0; },
bufferSubData(target, offset, data, start = 0, length = data.length - start) { array.bytes.set(new Uint8Array(data.buffer, data.byteOffset + start * data.BYTES_PER_ELEMENT, length * data.BYTES_PER_ELEMENT), offset); counts.uploads++; },
drawArraysInstanced(mode, first, count, instances) { draw('arrays', [mode, first, count], instances); }, drawElementsInstanced(mode, count, type, offset, instances) { draw('indexed', [mode, count, type, offset], instances); },
deleteBuffer(b) { if (b) deletedBuffers.push(b); }, deleteVertexArray(v) { if (v) deletedVAOs.push(v); } }, { get: (o, k) => k in o ? o[k] : typeof k === 'string' && k === k.toUpperCase() ? k : () => {} });
return { gl, trace, deletedBuffers, deletedVAOs, counts }; }
function fixture({ shared = false, deferred = true, enabled = true, count = 3, hiddenMiddle = false } = {}) { const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'visibility', 'engine']);
const Y = ctx.YY, mock = fakeGL(), buckets = new Map(), resources = []; for (let i = 0; i < count; i++) {
const resource = shared && resources[0] || { vertexBuffer: { name: 'vertices-' + i }, indexBuffer: { name: 'indices-' + i }, indexType: 'uint16' };
resources.push(resource); const data = new Float32Array(28); data.set(Y.M.identity()); data[20] = 24; data[21] = i + 1; data.set([0, 0, 1, 1], 24);
const b = { count: 1, data, resource, vertexCount: 6, spatial: new Float32Array([hiddenMiddle && i === 1 ? 100 : 0, 0, 0, 1, 1]), passes: new Map() }; Y.Visibility.compile(b); buckets.set('b' + i, b); }
const e = Object.assign(Object.create(Y.Engine.prototype), { gl: mock.gl, buckets, visibilityCaches: new Map(), instanceStreams: new Map(),
state: { deferredInstanceVAO: deferred, staticInstanceBindings: enabled, selected: 0, isolate: 0, explode: 0, detailLOD: false, meshCulling: true, vegetation: true, bucketSpatialIndex: false, specializedCeramic: false, specializedFoliage: false, specializedOrdinary: false, specializedGround: false, skyAfterOpaque: false },
qualityPreset: 'high', camera: { eye: [0, 0, 10], fov: .8 }, canvas: { clientHeight: 1000 }, stats: { visibilityBuilds: 0, instanceUploadBytes: 0 },
main: { p: {} }, glass: { p: {} }, membrane: { p: {} }, shadowTarget: { tex: {} }, reflectTarget: { w: 100, h: 100, tex: {} }, meshResources: [], uniform() {}, sampler() {}, stateUniforms() {}, disposeTarget() {}, releaseProgramStages() {}
}); return { e, mock, bs: [...buckets.values()], vp: Y.M.identity() }; }
const snapshot = (f, slot = 0) => { const { e, mock, vp } = f; mock.trace.length = 0; const plan = e.visibleScene(vp, slot); e.draw(e.main, vp, e.camera.eye, slot); const stream = e.instanceStreams.get(slot);
return { trace: mock.trace.slice(), stream: bytes(stream.data.subarray(0, stream.used)), logical: Array.from(plan.items, x => [x.record.offset, x.record.count]), heads: Array.from(plan.drawItems, x => [x.record.offset, x.record.count]) };
}; const compact = (f, b = f.bs[0], pass = 9) => { const s = f.e.instanceStream(pass); s.data = new Float32Array(28); f.e.instanceCache(b, pass, 1, s, b.data, true); return s; };
const boundDraw = (f, b, stream, offset = 0, count = 1, pass = 9) => { const r = f.e.instanceVAO(b, pass, stream, offset, count); f.e.uploadInstances(stream); f.mock.gl.bindVertexArray(r.vao); f.mock.gl.drawArraysInstanced(f.mock.gl.TRIANGLES, 0, b.vertexCount, count); return r; };
test('deferred singleton heads preserve draws across passes and retain static pointers when compact offsets move', () => { const f = fixture(), ordinary = fixture({ enabled: false }); for (const slot of [0, 2, 3]) {
assert.deepEqual(snapshot(f, slot), snapshot(ordinary, slot)); for (const b of f.bs) assert.equal(b.passes.get(slot).instanceBuffer, f.e.staticInstanceBindings.buffer);
const before = { ...f.mock.counts }; snapshot(f, slot); assert.deepEqual(f.mock.counts, before, 'cached visibility changes no pointers or uploads'); }
const before = f.mock.counts.instancePointers; for (const x of [f, ordinary]) { x.e.state.isolate = 2; x.e.visibilityCaches.clear(); }
assert.deepEqual(snapshot(f), snapshot(ordinary)); const record = f.bs[1].passes.get(0); assert.equal(record.offset, 0, 'public offset follows the compact stream'); assert.equal(record.instanceOffset, 28);
assert.equal(f.mock.counts.instancePointers, before, 'unchanged static bytes need no new attribute pointers'); }); for (const deferred of [false, true]) test('shared-mesh A/C grouped draw skips arena B; deferred=' + deferred, () => {
const f = fixture({ shared: true, deferred, hiddenMiddle: true }); f.e.prepareStaticInstanceBindings(); const result = snapshot(f), stream = f.e.instanceStreams.get(0);
assert.deepEqual(result.logical, [[0, 1], [28, 1]], 'grouping leaves logical counts intact'); assert.deepEqual(result.heads, [[0, 2]]); assert.equal(result.trace.length, 1);
assert.deepEqual(result.trace[0].bytes, Buffer.concat([bytes(f.bs[0].data), bytes(f.bs[2].data)])); assert.equal(f.bs[0].passes.get(0).instanceBuffer, stream.buffer, 'grouped head binds the live stream');
if (!deferred) { const b = f.bs[0], external = compact(f, b, 8), record = f.e.instanceCache(b, 8, 1, { ...external, used: 0 }, b.data); assert.equal(record.instanceBuffer, external.buffer, 'external immediate calls stay on the ordinary path'); }
});
test('changed source and independently changed compact bytes fall back and can return to the immutable binding', () => {
const f = fixture({ count: 1 }), b = f.bs[0], stream = compact(f, b), first = boundDraw(f, b, stream), arena = f.e.staticInstanceBindings, original = bytes(b.data);
assert.equal(first.instanceBuffer, arena.buffer); words(b.data)[24] = 0x80000000; assert.ok(f.e.staticInstanceBindingSource(b, 1, stream, 0)); stream.used = 0; f.e.instanceCache(b, 9, 1, stream, b.data, true);
let record = boundDraw(f, b, stream); assert.equal(record.instanceBuffer, stream.buffer); assert.deepEqual(f.mock.trace.at(-1).bytes, bytes(b.data));
new Uint8Array(b.data.buffer).set(original); stream.used = 0; f.e.instanceCache(b, 9, 1, stream, b.data, true);
record = boundDraw(f, b, stream); assert.equal(record.instanceBuffer, arena.buffer, 'same numeric offset must still rebind the buffer'); words(stream.data)[25] = 0x3f800001;
record = boundDraw(f, b, stream); assert.equal(record.instanceBuffer, stream.buffer); assert.deepEqual(f.mock.trace.at(-1).bytes, bytes(stream.data));
assert.deepEqual(bytes(b.data), original); assert.deepEqual(bytes(arena.words), original); });
test('signed zero and distinct NaN payloads survive packing, nonzero views, admission and draw reads', () => { const f = fixture({ count: 1 }), b = f.bs[0], source = new Float32Array(32); b.data = source.subarray(2, 30);
words(b.data).set([0, 0x80000000, 0x7fc12345, 0x7fc54321, 0x7f812345, 0x7f800000, 0xff800000, 1]); const stream = compact(f, b), storage = new Float32Array(36); storage.set(stream.data, 4); stream.data = storage.subarray(4, 32);
boundDraw(f, b, stream); const arena = f.e.staticInstanceBindings; assert.deepEqual(bytes(arena.words), bytes(b.data)); assert.deepEqual(f.mock.trace.at(-1).bytes, bytes(b.data));
for (const [index, value] of [[0, 0x80000000], [2, 0x7fc12346]]) { const old = words(stream.data)[index]; words(stream.data)[index] = value;
const record = boundDraw(f, b, stream); assert.equal(record.instanceBuffer, stream.buffer); assert.deepEqual(f.mock.trace.at(-1).bytes, bytes(stream.data));
words(stream.data)[index] = old; assert.equal(boundDraw(f, b, stream).instanceBuffer, arena.buffer); } });
test('unsupported counts, buckets and out-of-range compact offsets refuse admission', () => { const f = fixture({ count: 1 }), b = f.bs[0], stream = compact(f, b); assert.ok(f.e.staticInstanceBindingSource(b, 1, stream, 0));
for (const count of [undefined, 0, 2, -1]) assert.equal(f.e.staticInstanceBindingSource(b, count, stream, 0), null);
for (const offset of [-1, .5, 1, 28, NaN, Infinity]) assert.equal(f.e.staticInstanceBindingSource(b, 1, stream, offset), null); assert.equal(f.e.staticInstanceBindingSource({ ...b }, 1, stream, 0), null, 'unregistered bucket');
b.count = 2; assert.equal(f.e.staticInstanceBindingSource(b, 1, stream, 0), null); b.count = 1; stream.used = 27; assert.equal(f.e.staticInstanceBindingSource(b, 1, stream, 0), null); });
test('diagnostic disable and reenable rebind after explicit visibility-cache invalidation', () => { const f = fixture(), ordinary = fixture({ enabled: false }); snapshot(f); const arena = f.e.staticInstanceBindings;
for (const enabled of [false, true]) { f.e.state.staticInstanceBindings = enabled; f.e.visibilityCaches.clear(); ordinary.e.visibilityCaches.clear(); assert.deepEqual(snapshot(f), snapshot(ordinary));
const stream = f.e.instanceStreams.get(0); for (const b of f.bs) assert.equal(b.passes.get(0).instanceBuffer, enabled ? arena.buffer : stream.buffer); } });
test('real stream growth preserves bytes and refreshes aliases, including empty uploads and changed views', () => {
const f = fixture({ count: 1 }), b = f.bs[0], stream = compact(f, b); assert.ok(f.e.staticInstanceBindingSource(b, 1, stream, 0)); const old = stream.staticInstanceBindingWords, expected = bytes(stream.data);
Object.defineProperty(stream.data.buffer, 'transfer', { value: undefined, configurable: true }); f.e.instanceCache(b, 9, 1, stream, b.data, true);
assert.notEqual(stream.data.buffer, old.buffer); assert.deepEqual(bytes(stream.data), Buffer.concat([expected, expected]));
assert.ok(f.e.staticInstanceBindingSource(b, 1, stream, 28)); assert.equal(stream.staticInstanceBindingWords.buffer, stream.data.buffer); stream.data = stream.data.subarray(28); stream.used = 28;
assert.ok(f.e.staticInstanceBindingSource(b, 1, stream, 0)); assert.equal(stream.staticInstanceBindingWords.byteOffset, stream.data.byteOffset); assert.equal(stream.staticInstanceBindingWords.length, 28);
stream.data = new Float32Array(28); stream.used = 0; const uploads = f.mock.counts.uploads; f.e.uploadInstances(stream); assert.equal(stream.staticInstanceBindingWords, null); assert.equal(f.mock.counts.uploads, uploads); });
for (const failure of ['null', 'undersized', 'oversized', 'upload-throws', 'size-query-throws']) test('optional allocation failure stays on the ordinary path: ' + failure, () => {
const f = fixture({ count: 1 }), b = f.bs[0], stream = compact(f, b), g = f.mock.gl; const saved = { createBuffer: g.createBuffer, bufferData: g.bufferData, getBufferParameter: g.getBufferParameter }; let attempts = 0;
g.createBuffer = () => { attempts++; return failure === 'null' ? null : saved.createBuffer(); }; if (failure === 'undersized' || failure === 'oversized') g.getBufferParameter = () => failure === 'undersized' ? 108 : 116;
if (failure === 'upload-throws') g.bufferData = () => { throw Error('synthetic allocation failure'); }; if (failure === 'size-query-throws') g.getBufferParameter = () => { throw Error('synthetic size query failure'); };
assert.equal(f.e.staticInstanceBindingSource(b, 1, stream, 0), null); assert.equal(f.e.staticInstanceBindings, null); assert.equal(f.mock.deletedBuffers.length, failure === 'null' ? 0 : 1);
if (failure.endsWith('throws')) assert.match(f.e.staticInstanceBindingsError, /synthetic/); assert.equal(f.e.staticInstanceBindingSource(b, 1, stream, 0), null); assert.equal(attempts, 1, 'failed optional arena is not retried');
Object.assign(g, saved); assert.equal(boundDraw(f, b, stream).instanceBuffer, stream.buffer); assert.deepEqual(f.mock.trace.at(-1).bytes, bytes(b.data));
f.e.dispose(); f.e.dispose(); assert.equal(new Set(f.mock.deletedBuffers).size, f.mock.deletedBuffers.length, 'failed allocation is deleted only once'); });
test('more than 4 MiB of eligible records is rejected before allocation without a large scene fixture', () => { const f = fixture({ count: 1 }), data = f.bs[0].data, overCap = Math.floor(4 * 1024 * 1024 / 112) + 1;
f.e.buckets = { *values() { for (let i = 0; i < overCap; i++) yield { count: 1, data }; } }; const before = f.mock.counts.creates; assert.equal(f.e.prepareStaticInstanceBindings(), null);
assert.equal(f.mock.counts.creates, before); assert.equal(f.mock.counts.uploads, 0); });
test('empty eligibility allocates nothing; dispose releases one arena and a fresh engine owns independent storage', () => {
const empty = fixture({ count: 0 }); assert.equal(empty.e.prepareStaticInstanceBindings(), null); assert.equal(empty.mock.counts.creates, 0); const f = fixture(), fresh = fixture(); assert.deepEqual(snapshot(f), snapshot(fresh));
const arena = f.e.staticInstanceBindings, next = fresh.e.staticInstanceBindings; for (const key of ['buffer', 'words', 'entries']) assert.notEqual(arena[key], next[key]); assert.deepEqual(bytes(arena.words), bytes(next.words));
const vaos = f.bs.map(b => b.passes.get(0).vao); f.e.dispose(); f.e.dispose();
assert.equal(f.mock.deletedBuffers.filter(b => b === arena.buffer).length, 1); assert.equal(arena.entries.size, 0); assert.equal(f.e.staticInstanceBindings, null);
assert.equal(f.mock.deletedVAOs.length, vaos.length); for (const vao of vaos) assert.equal(f.mock.deletedVAOs.filter(v => v === vao).length, 1);
assert.equal(fresh.mock.deletedBuffers.length, 0); assert.deepEqual(snapshot(fresh).trace, snapshot(fixture()).trace); }); }
// --- visual-leap ---
{ function loadRuntime({ hdr = true, withData = false } = {}) { const live = new Set(), deleted = new Set(), compiledShaders = []; let serial = 0; const gl = new Proxy({
getExtension(name) { return name === 'EXT_color_buffer_float' && hdr ? {} : null; }, getParameter(name) { return name === 'MAX_SAMPLES' ? 4 : 0; }, getInternalformatParameter() { return hdr ? [4] : []; },
isContextLost: () => false, checkFramebufferStatus: () => 'FRAMEBUFFER_COMPLETE', getShaderParameter: () => true, getProgramParameter: () => true, shaderSource(s, src) { compiledShaders.push(src); } }, { get(o, key) {
if (key in o) return o[key]; if (/^[A-Z0-9_]+$/.test(key)) return key; if (key.startsWith('create')) return () => { const v = { id: ++serial, kind: key.slice(6) }; live.add(v); return v; };
if (key.startsWith('delete')) return v => { if (!v) return; assert.ok(live.has(v), 'deleting live ' + key); deleted.add(v); live.delete(v); }; return () => {}; } });
const canvas = { width: 1440, height: 1000, clientWidth: 1440, clientHeight: 1000, getContext: () => gl }; const c = H.createContext({ window: { devicePixelRatio: 1 } });
H.loadScripts(c, ['math', 'footprints', ...(withData ? ['data'] : []), 'material-detail', 'engine']); return { Y: c.YY, gl, canvas, live, deleted, compiledShaders }; }
test('campusLight yields sunlit contrast ratio, golden sunset key, and rain diffuse fill', () => {
const { Y, canvas } = loadRuntime(), e = new Y.Engine(canvas, { deferPrograms: true }), cam = { eye: [0, 32, 135], target: [0, 16, 0], fov: 0.8 };
const noon = e.frameMatrices(cam, { hour: 12.25, season: 1, weather: 0, isolate: 0 }).lighting; assert.ok(noon.sunColor[0] / noon.ambientSky[0] > 10); assert.ok(noon.ambientSky[2] > noon.ambientSky[0]);
const sunset = e.frameMatrices(cam, { hour: 18.75, season: 1, weather: 0, isolate: 0 }).lighting; assert.ok(sunset.sunColor[0] > sunset.sunColor[2] * 2.2);
const rain = e.frameMatrices(cam, { hour: 9, season: 1, weather: 1, isolate: 0 }).lighting; assert.ok(rain.direct < noon.direct); e.dispose(); });
test('POSTF omits cross-filter blur and lazy 3-mip Kawase bloom allocates and disposes cleanly', () => { const { Y, canvas, live, compiledShaders } = loadRuntime({ hdr: true }), e = new Y.Engine(canvas);
e.resize(1440, 1000); e.projection = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, -1, 0, 0, -0.2, 0]; e.state = { contact: true, isolate: 0 }; e.lighting = { direct: 1, overcast: 0 };
const postShader = compiledShaders.find(s => s.includes('contactShade')); assert.ok(postShader && !postShader.includes('edge*.28')); assert.ok(postShader.includes('uHasBloom') && postShader.includes('uBloom'));
assert.equal(e.bloomTargets, null); e.present(); assert.ok(e.bloomProg && e.bloomTargets && e.bloomTargets.mips.length === 2); e.resize(800, 600); assert.equal(e.bloomTargets, null); e.present(); assert.equal(e.bloomTargets.w, 800);
e.dispose(); assert.equal(live.size, 0); });
test('CampusMicroDetail keeps 3D tufts off buildings/roads/water and disposes GL resources', () => { const { Y, canvas, live, compiledShaders } = loadRuntime({ hdr: true, withData: true }), e = new Y.Engine(canvas);
e.resize(1440, 1000); const md = Y.CampusMicroDetail.create(e, Y.CAMPUS); assert.ok(md); const lib = Y.CAMPUS.features.find(f => f.properties.pickId === 1), lake = Y.CAMPUS.features.find(f => f.properties.pickId === 252);
let totalTufts = 0; for (let cx = -12; cx <= 8; cx++) for (let cz = -16; cz <= 12; cz++) { const pts = md.cellPoints(cx, cz); totalTufts += pts.length / 4;
for (let i = 0; i < pts.length; i += 4) { const p = [pts[i], pts[i + 2]]; assert.equal(Y.Footprints.inside(p, lib.geometry), false); assert.equal(Y.Footprints.inside(p, lake.geometry), false); } }
assert.ok(totalTufts > 100);
Object.assign(e, { microDetail: md, state: { time: 1.5, season: 1, weather: 0, vegetation: true, isolate: 0, explode: 0 }, lighting: { solar: [0.3, 0.8, 0.4], horizonGlow: [0, 0, 0] }, lightVP: new Float32Array(16), sun: [0.3, 0.8, 0.4], fogSky: [0.5, 0.6, 0.7], ambientSky: [0.2, 0.3, 0.5], ambientGround: [0.1, 0.1, 0.08], sunColor: [2, 1.9, 1.7], day: 1, fog: 0.0002, daylightGrade: 1 });
md.draw(new Float32Array(16), [0, 80, 0], 0); assert.ok(!compiledShaders.some(s => s.includes('vTip'))); md.draw(new Float32Array(16), [-164, 2.0, 176], 0);
const grassFrag = compiledShaders.find(s => s.includes('vTip') && s.includes('uCampusShelter')); assert.ok(grassFrag && /textureLod\s*\(\s*uCampusShelter\s*,[^,]+,\s*0\.\s*\)/.test(grassFrag)); e.dispose(); assert.equal(live.size, 0); });
test('present retains full 4x MSAA, AO, and Bloom during interaction without invoking dead interactive target paths', () => { const { Y, canvas, live } = loadRuntime({ hdr: true }), e = new Y.Engine(canvas);
e.projection = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, -1, 0, 0, -0.2, 0]; const calls = [], samplers = [], origUniform = e.uniform.bind(e), origSampler = e.sampler.bind(e);
e.uniform = (p, n, v) => { calls.push([n, v]); return origUniform(p, n, v); }; e.sampler = (p, n, u, t) => { samplers.push([n, t]); return origSampler(p, n, u, t); }; e.resize(1440, 1000); assert.equal(e.interactiveTarget, undefined);
let interactiveCalls = 0; if (typeof e.ensureInteractiveTarget === 'function') { const origIT = e.ensureInteractiveTarget; e.ensureInteractiveTarget = (...args) => { interactiveCalls++; return origIT.apply(e, args); }; }
e.state = { hour: 10.5, season: 1, weather: 0, contact: true, isolate: 0, interacting: true }; e.lighting = { direct: 1, overcast: 0 }; e.present(); assert.equal(interactiveCalls, 0); assert.equal(e.interactiveTarget, undefined);
for (const m of e.bloomTargets?.mips || []) e.disposeTarget(m); e.bloomTargets = null; if (e.aoTarget) { e.disposeTarget(e.aoTarget); e.aoTarget = null; }
calls.length = 0; samplers.length = 0; e.present(); assert.equal(interactiveCalls, 0); assert.equal(e._interactiveFrame, null); assert.ok(e.bloomTargets && e.aoTarget);
assert.equal(samplers.find(([n]) => n === 'uSceneColor')?.[1], e.sceneTarget.tex); assert.equal(samplers.find(([n]) => n === 'uAO')?.[1], e.aoTarget.tex); assert.equal(samplers.find(([n]) => n === 'uBloom')?.[1], e.bloomTargets.mips[0].tex); assert.equal(calls.find(([n]) => n === 'uContact')?.[1], 1);
const f1 = e.frameMatrices({ eye: [0, 80, 140], target: [0, 0, 0], fov: 0.8 }, { hour: 10.5, season: 1, weather: 0, isolate: 0, interacting: false }); e.shadowCenter = f1.shadowCenter; e.shadowRadius = f1.shadowRadius;
assert.equal(e.frameMatrices({ eye: [10, 80, 150], target: [10, 0, 10], fov: 0.8 }, { hour: 10.5, season: 1, weather: 0, isolate: 0, interacting: true }).shadowChanged, false);
assert.equal(e.frameMatrices({ eye: [10, 80, 150], target: [10, 0, 10], fov: 0.8 }, { hour: 10.5, season: 1, weather: 0, isolate: 0, interacting: false }).shadowChanged, true);
e.resize(800, 600); assert.equal(e.bloomTargets, null); assert.equal(e.aoTarget, null); e.present(); assert.equal(e.bloomTargets.w, 800); e.dispose(); assert.equal(live.size, 0); });
test('uTreeSway uniforms and shader equations guard wind sway across VERT, FOLIAGEVERT, DEPTH_VERT, and CampusMicroDetail', () => { const { Y, canvas, compiledShaders, gl } = loadRuntime({ hdr: true, withData: true });
const origProgram = Y.Engine.prototype.program, e = new Y.Engine(canvas, { deferPrograms: true }); e.program = function (v, f, defer) { const out = origProgram.call(this, v, f, defer); out.v = v; out.f = f; return out; };
e.resize(1440, 1000); e.compilePrograms(); const course = ' if(iMeta.x==7.&&iMeta.y==0.&&aUV.y>2048.)vSurfaceUV=aUV-vec2(0.,4096.);\n';
assert.equal(e.main.v.replace(course, ''), e.shadow.v); assert.equal(e.main.v, e.primaryOpaque.v); assert.equal(e.shadow.v, e.water.v);
for (const prog of [e.main, e.shadow, e.foliage, e.depthOnly, e.ceramic]) assert.ok(prog.v.includes('uniform float uTreeSway;')); for (const prog of [e.main, e.shadow, e.foliage, e.depthOnly]) {
assert.ok(prog.v.includes('if(uTreeSway>0.5&&iMeta.z>0.5&&iMeta.z<1.5)')); assert.ok(prog.v.includes('*tip*.4*uTreeSway') && prog.v.includes('*tip*.25*uTreeSway')); }
const uniformCalls = [], origUniform = e.uniform.bind(e); e.uniform = (p, name, val) => { uniformCalls.push([p, name, val]); return origUniform(p, name, val); }; Object.assign(e, {
state: { time: 2.5, selected: 0, isolate: 0, explode: 0, season: 1, weather: 0, treeSway: true }, lighting: { solar: [0.3, 0.8, 0.4], horizonGlow: [0, 0, 0], zenith: [0.1, 0.2, 0.4], overcast: 0 },
lightVP: new Float32Array(16), refVP: new Float32Array(16), sun: [0.3, 0.8, 0.4], skyColor: [0.5, 0.6, 0.7], fogSky: [0.5, 0.6, 0.7],
ambientSky: [0.2, 0.3, 0.5], ambientGround: [0.1, 0.1, 0.08], sunColor: [2, 1.9, 1.7], day: 1, fog: 0.0002, daylightGrade: 1, shoreBounds: [0, 0, 1, 1], shoreId: -1, shoreRange: 8, calmWaterId: -1 });
e.depthUniforms(e.depthOnly, new Float32Array(16)); e.stateUniforms(e.main, new Float32Array(16), [0, 2, 10], 0, []); assert.equal(uniformCalls.find(([p, n]) => p === e.depthOnly && n === 'uTreeSway')?.[2], 1);
assert.equal(uniformCalls.find(([p, n]) => p === e.main && n === 'uTreeSway')?.[2], 1); uniformCalls.length = 0; e.state.treeSway = false;
e.depthUniforms(e.depthOnly, new Float32Array(16)); e.stateUniforms(e.main, new Float32Array(16), [0, 2, 10], 0, []); assert.equal(uniformCalls.find(([p, n]) => p === e.depthOnly && n === 'uTreeSway')?.[2], 0);
assert.equal(uniformCalls.find(([p, n]) => p === e.main && n === 'uTreeSway')?.[2], 0); assert.equal(uniformCalls.find(([p, n]) => p === e.main && n === 'uTime')?.[2], 2.5); const md = Y.CampusMicroDetail.create(e, Y.CAMPUS);
for (let cx = -13; cx <= -9; cx++) for (let cz = -17; cz <= -14; cz++) md.cellPoints(cx, cz); uniformCalls.length = 0; md.draw(new Float32Array(16), [-180, 2.0, -250], 0);
const grassVert = compiledShaders.find(s => s.includes('vTip') && s.includes('swayZ')); assert.ok(grassVert && grassVert.includes('uniform float uTreeSway;') && grassVert.includes('*uTreeSway'));
assert.equal(uniformCalls.find(([, n]) => n === 'uTreeSway')?.[2], 0); e.state.treeSway = true; uniformCalls.length = 0; md.draw(new Float32Array(16), [-180, 2.0, -250], 0);
assert.equal(uniformCalls.find(([, n]) => n === 'uTreeSway')?.[2], 1); const instDraws = []; gl.drawArraysInstanced = (_m, _f, _c, instanceCount) => instDraws.push(instanceCount);
e.state.vegetationDensity = 'full'; md.draw(new Float32Array(16), [-176, 2.0, -250], 0); const fullCount = instDraws.at(-1); assert.ok(fullCount > 0);
e.state.vegetationDensity = 'medium'; md.draw(new Float32Array(16), [-176, 2.0, -250], 0); const mediumCount = instDraws.at(-1); assert.ok(mediumCount > 0 && mediumCount < fullCount && Math.abs(mediumCount - fullCount / 2) <= 20);
const prevDraws = instDraws.length; e.state.vegetationDensity = 'low'; md.draw(new Float32Array(16), [-176, 2.0, -250], 0); e.state.vegetationDensity = 'off'; md.draw(new Float32Array(16), [-176, 2.0, -250], 0);
assert.equal(instDraws.length, prevDraws); e.dispose(); });
test('QualityLOD.filterDensity deterministic vegetation thinning keeps trunk+leaf parity, selected exemption, and fast-path gates', () => { const idleQ = [], ctx = vm.createContext({
YY: { M: { frustum() {} } }, WebAssembly, atob: s => Buffer.from(s, 'base64').toString('binary'), performance, console, setTimeout, clearTimeout,
requestIdleCallback: f => { idleQ.push(f); return idleQ.length; }, cancelIdleCallback: () => {} }); H.loadScripts(ctx, ['visibility', 'quality-lod', 'engine']); const { Visibility: V, QualityLOD, YanyuanCore } = ctx.YY;
ctx.YY.__HighBatch = YanyuanCore.VisibilityPlanner.HighVisibilityBatch; const planes = [[1, 0, 0, 500], [-1, 0, 0, 500], [0, 1, 0, 500], [0, -1, 0, 500], [0, 0, 1, 500], [0, 0, -1, 500]]; const treeBucket = (ids, mat) => {
const n = ids.length, data = new Float32Array(n * 28), spatial = new Float32Array(n * 5);
for (let k = 0; k < n; k++) { const i = k * 28; data[i] = data[i + 5] = data[i + 10] = data[i + 15] = 1; data[i + 20] = mat; data[i + 21] = ids[k]; spatial.set([0, 0, 0, 1, 2], k * 5); }
const b = { count: n, data, spatial, detailWidth: 0 }; V.compile(b); return b; }; const ids = [188, ...Array.from({ length: 200 }, (_, k) => 800000 + k)]; const wood = treeBucket(ids, 6), leaves = treeBucket(ids, 45);
const droppedInLow = ids.find(id => id >= 800000 && ((Math.imul(id | 0, 2654435761) >>> 24) >= 128)); assert.ok(droppedInLow !== undefined);
const keptIds = (b, state) => { const scratch = { data: null, used: 0 }, r = V.select(b, planes, [0, 0, 50], 1000, state, scratch); QualityLOD.filterDensity(b, state, scratch, r); return Array.from({ length: r.count }, (_, k) => scratch.data[k * 28 + 21]); };
const base = { selected: 0, isolate: 0, explode: 0, detailLOD: true, vegetation: true, routeEdges: new Set() }; assert.equal(keptIds(wood, { ...base, vegetationDensity: 'full' }).length, 201);
const medWood = keptIds(wood, { ...base, vegetationDensity: 'medium' }), medLeaves = keptIds(leaves, { ...base, vegetationDensity: 'medium' });
assert.deepEqual(medWood, medLeaves); assert.equal(medWood[0], 188); assert.ok(medWood.length > 75 && medWood.length < 130);
const lowWood = keptIds(wood, { ...base, vegetationDensity: 'low' }), lowLeaves = keptIds(leaves, { ...base, vegetationDensity: 'low' });
assert.deepEqual(lowWood, lowLeaves); assert.equal(lowWood[0], 188); assert.ok(lowWood.length > 30 && lowWood.length < 75); assert.ok(lowWood.filter(id => id >= 800000).every(id => medWood.includes(id)));
assert.ok(keptIds(wood, { ...base, selected: droppedInLow, vegetationDensity: 'low' }).includes(droppedInLow)); assert.deepEqual(keptIds(wood, { ...base, vegetation: false, vegetationDensity: 'off' }), [188]);
    vm.runInContext(`
      const fastEpoch = Object.freeze({ generation: 1 });
      const fastState = { selected: 0, isolate: 0, explode: 0, vegetation: true, detailLOD: true, highVisibilityBatch: true };
      const fastBucket = { count: 201, data: new Float32Array(201 * 28), spatial: new Float32Array(201 * 5), detailWidth: 0 };
      for (let k = 0; k < 201; k++) { const i = k * 28; fastBucket.data[i] = fastBucket.data[i+5] = fastBucket.data[i+10] = fastBucket.data[i+15] = 1; fastBucket.data[i+21] = 800000 + k; fastBucket.spatial[k*5+3] = 1; }
      YY.Visibility.compile(fastBucket);
      const fastEngine = Object.assign(Object.create(YY.Engine.prototype), { qualityPreset: 'high', buckets: new Map([['wood', fastBucket]]), bucketIndex: {}, bucketIndexEpoch: fastEpoch, state: fastState });
      fastEngine.scheduleHighVisibilityBatch();
      globalThis.__runFastCtx = () => {
        const planes = [[1,0,0,500]], eye = [0,0,50], scratch = { data: new Float32Array(28), used: 0 };
        return [undefined, 'full', 'medium', 'low', 'off'].map(vd => {
          const s = vd === undefined ? { ...fastState } : { ...fastState, vegetationDensity: vd };
          const t = YY.__HighBatch.context(planes, eye, 1000, s, scratch, fastEpoch, fastEngine);
          YY.__HighBatch.end(t); return !!t;
        });
      };
      globalThis.__cancelFast = () => fastEngine.cancelHighVisibilityBatch();
    `, ctx);
while (idleQ.length) idleQ.shift()({ timeRemaining: () => 20 }); assert.deepEqual(Array.from(ctx.__runFastCtx()), [true, true, false, false, false]); ctx.__cancelFast(); });
test('QualityLOD.partitionDensity, compileBucket tags, and visiblePlanContext behave per 4-tier spec', () => { const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'material-detail', 'visibility', 'quality-lod', 'engine']);
const { Engine, QualityLOD } = ctx.YY; const b = { vertexCount: 600, qualityRole: 'tree', qualityKey: 'tree46-broad-0-light', passes: new Map() }; QualityLOD.attach(b, [{ vertexCount: 360 }, { vertexCount: 192 }]);
const distances = [10, 50, 100, 100], data = new Float32Array(28 * 4); for (let k = 0; k < 4; k++) { const i = k * 28; data[i] = data[i + 5] = data[i + 10] = data[i + 15] = 1; data[i + 14] = -distances[k]; data[i + 21] = 800010 + k; }
const e = Object.assign(Object.create(Engine.prototype), { qualityPreset: 'high', buckets: new Map(), visibilityCaches: new Map(), canvas: { width: 1280, height: 800, clientWidth: 1280, clientHeight: 800 }, reflectTarget: { w: 640, h: 400 }, waterLevel: 0.5 });
let stream = { used: 0, data: data.slice() }; let parts = QualityLOD.partitionDensity(e, b, { slot: 0, state: { vegetationDensity: 'medium', selected: 800013 }, lodEye: [0, 0, 0] }, stream, 4);
assert.deepEqual(Array.from(parts, p => [p.b.vertexCount, p.count]), [[600, 2], [360, 1], [192, 1]]); assert.deepEqual([0, 1, 2, 3].map(k => stream.data[k * 28 + 21]), [800010, 800013, 800011, 800012]);
stream = { used: 0, data: data.slice() }; parts = QualityLOD.partitionDensity(e, b, { slot: 0, state: { vegetationDensity: 'low', selected: 800013 }, lodEye: [0, 0, 0] }, stream, 4);
assert.deepEqual(Array.from(parts, p => [p.b.vertexCount, p.count]), [[600, 1], [360, 1], [192, 2]]); assert.deepEqual([0, 1, 2, 3].map(k => stream.data[k * 28 + 21]), [800013, 800010, 800011, 800012]);
stream = { used: 0, data: data.slice() }; const isoParts = QualityLOD.partitionDensity(e, b, { slot: 0, state: { vegetationDensity: 'low', isolate: 800011 }, lodEye: [0, 0, 0] }, stream, 4);
assert.deepEqual(Array.from(isoParts, p => [p.b.vertexCount, p.count]), [[600, 4]]); assert.deepEqual(stream.data, data);
const compiled = key => { const row = new Float32Array(28); row[0] = row[5] = row[10] = row[15] = 1; row[20] = 6; row[21] = 10; const bucket = { count: 1, data: row, spatial: new Float32Array([0, 0, 0, 1, 1]), qualityKey: key, qualityRole: key.startsWith('tree46-') ? 'tree' : null, plantSeasons: 0, vertexCount: 3, resource: {} }; e.compileBucket(bucket); return bucket; };
assert.equal(compiled('site-island-shore-leaves').isVegetationBucket, true); assert.equal(compiled('site-island-shore-leaves').isUnderstoryBucket, true);
assert.equal(compiled('centennial-pines').isVegetationBucket, true); assert.equal(compiled('centennial-pines').isUnderstoryBucket, false);
assert.equal(compiled('east-iron-leaf').isVegetationBucket, false); assert.equal(compiled('east-iron-leaf').isUnderstoryBucket, false);
assert.equal(compiled('cyl8_1').isVegetationBucket, false); assert.equal(compiled('cyl8_1').isUnderstoryBucket, false); const cam = { eye: [0, 80, 140], target: [0, 0, 0], fov: 0.8 }, vp = new Float32Array(16);
const ctxKey = extra => e.visiblePlanContext(vp, 0, { selected: 0, isolate: 0, explode: 0, vegetation: true, season: 1, routeEdges: new Set(), ...extra }, cam).key;
assert.equal(ctxKey({}), ctxKey({ vegetationDensity: 'full' })); assert.notEqual(ctxKey({ vegetationDensity: 'full' }), ctxKey({ vegetationDensity: 'medium' }));
assert.notEqual(ctxKey({ vegetationDensity: 'medium' }), ctxKey({ vegetationDensity: 'low' })); assert.notEqual(ctxKey({ vegetationDensity: 'low' }), ctxKey({ vegetationDensity: 'off' }));
const treeRow = new Float32Array(28); treeRow[0] = treeRow[5] = treeRow[10] = treeRow[15] = 1; treeRow[14] = -50; treeRow[20] = 45;
const keepTree = Array.from({ length: 100 }, (_, k) => 800000 + k).find(id => (Math.imul(id | 0, 2654435761) >>> 24) < 64); treeRow[21] = keepTree; const makeTestBucket = (key, mat, id, role = null, lods = null) => {
const r = new Float32Array(28); r.set(treeRow); r[20] = mat; r[21] = id;
const bucket = { count: 1, data: r, spatial: new Float32Array([0, 0, -50, 2, 5]), qualityKey: key, qualityRole: role, plantSeasons: 0, vertexCount: 600, resource: { vertexBuffer: {} }, passes: new Map() };
if (lods) QualityLOD.attach(bucket, lods.map(v => ({ vertexCount: v, vertexBuffer: {} }))); e.compileBucket(bucket); return bucket; };
e.gl = { createBuffer: () => ({}), createVertexArray: () => ({}), bindVertexArray() {}, bindBuffer() {}, bufferData() {}, bufferSubData() {}, enableVertexAttribArray() {}, vertexAttribPointer() {}, vertexAttribDivisor() {} };
e.buckets = new Map([['site-island-shore-leaves', makeTestBucket('site-island-shore-leaves', 45, 50)], ['centennial-pines', makeTestBucket('centennial-pines', 45, 51)], ['east-iron-leaf', makeTestBucket('east-iron-leaf', 21, 52)], ['tree46-broad-0-light', makeTestBucket('tree46-broad-0-light', 45, keepTree, 'tree', [360, 192])]]);
const planFor = density => { const planState = { selected: 0, isolate: 0, explode: 0, detailLOD: true, vegetation: density !== 'off', vegetationDensity: density, season: 1, routeEdges: new Set(), bucketSpatialIndex: false, deferredInstanceVAO: false }; const c = e.visiblePlanContext(ctx.YY.M.perspective(0.8, 1.6, 0.5, 500), 0, planState, { eye: [0, 5, 0], target: [0, 0, -50], fov: 0.8 }); return e.buildVisiblePlan(c, { data: new Float32Array(256), used: 0 }).next().value; };
assert.deepEqual(Array.from(planFor('medium').items, it => [it.b.qualityKey, it.b.vertexCount]), [['site-island-shore-leaves', 600], ['centennial-pines', 600], ['east-iron-leaf', 600], ['tree46-broad-0-light', 360]]);
assert.deepEqual(Array.from(planFor('low').items, it => [it.b.qualityKey, it.b.vertexCount]), [['centennial-pines', 600], ['east-iron-leaf', 600], ['tree46-broad-0-light', 192]]);
assert.deepEqual(Array.from(planFor('off').items, it => it.b.qualityKey), ['east-iron-leaf']); });
test('UI markup, reflection probe keys, and paused redraw wiring for #tree-sway and #vegetation-density', () => { const html = H.readApp('index.html'); assert.match(html, /<input id="tree-sway" type="checkbox" checked>树叶摆动/);
assert.match(html, /<select id="vegetation-density">/); assert.doesNotMatch(html, /id="vegetation"/);
for (const [val, label] of [['full', '完整'], ['medium', '适中'], ['low', '精简'], ['off', '关闭']]) assert.match(html, new RegExp(`<option value="${val}"[^>]*>${label}`)); const probe = require('../src/reflection-probe.js');
const pe = { qualityPreset: 'high', waterLevel: -0.63, daylightGrade: 1, bucketIndexGeneration: 1, aspect: 1.4, reflectTarget: { w: 800, h: 600 }, canvas: { width: 1200, height: 900 } };
const pc = { eye: [0, 400, 0], target: [0, 0, 0], fov: 0.8 }, ps = { weather: 0, hour: 10.5, season: 1, vegetation: true, vegetationDensity: 'full', treeSway: true, people: true, detailLOD: true, distantDetail: false };
const fullKey = probe.sceneKey(pe, pc, ps); assert.notEqual(probe.sceneKey(pe, pc, { ...ps, vegetationDensity: 'medium' }), fullKey); assert.notEqual(probe.sceneKey(pe, pc, { ...ps, treeSway: false }), fullKey);
const appSrc = H.readSrc('app-v29'); assert.match(appSrc, /vegetationDensity:'full',treeSway:true/); assert.match(appSrc, /\$\('vegetation-density'\)\.onchange=/); assert.match(appSrc, /\$\('tree-sway'\)\.onchange=/);
assert.match(appSrc, /lv\.vegDensity!==state\.vegetationDensity\|\|lv\.sway!==state\.treeSway/);
const rendered = [], elements = { 'vegetation-density': { value: 'full', onchange: null }, 'tree-sway': { checked: true, onchange: null }, environment: { hidden: true }, 'route-panel': { hidden: true } }; const tc = {
YY: {}, qualityPreset: 'high', Math, performance: { now: () => 100 }, innerWidth: 1440, innerHeight: 1000,
state: { firstPerson: false, time: 0, hour: 18.5, season: 1, weather: 0, selected: 0, isolate: 0, explode: 0, contact: true, detailLOD: true, vegetation: true, vegetationDensity: 'full', treeSway: true, people: true, routeEdges: new Set() },
orbit: { target: [0, 0, 0], distance: 400, yaw: 0, elevation: 0.5 }, root: { classList: { contains: () => true }, querySelector: () => null },
document: { hidden: false }, $: id => elements[id] || { hidden: true }, canvas: { width: 1440, height: 1000, clientWidth: 1440, clientHeight: 1000 },
ready: true, mode: '3d', last: 0, lastInput: null, lastDraw: 0, frameRequest: 0, animation: false, routePlaying: false, route: null, routeDistance: 0, labelTick: 0, labelsPending: false,
lastVisualKey: '', lastLabelCameraKey: '', browseMotion: { matches: false }, pendingWheelDelta: 0, orbitInertia: { vyaw: 0, velev: 0, lastAt: 0 }, clearOrbitInertia() {}, zoom() {}, gesture: null, orbitMinElevation: () => 0, requestAnimationFrame: () => 1, drawLabels() {}, syncCompass() {},
engine: { software: false, shadowDirty: false, lastReflection: 1, visibilityCaches: new Map([[0, {}]]), frameAvailable: () => true, render: view => rendered.push(view) } }; tc.Y = tc.YY; vm.createContext(tc);
vm.runInContext(appSrc.slice(appSrc.indexOf('/* Time-based orbit transitions.'), appSrc.indexOf('/* Campus viewer */')), tc);
for (const name of ['panelLayoutOffset', 'finishPanelOffset']) vm.runInContext(appSrc.split('\n').find(s => s.startsWith('function ' + name + '(')), tc);
vm.runInContext(appSrc.slice(appSrc.indexOf('function camera(){'), appSrc.indexOf('function el(tag)')), tc);
tc.panelOffset = new tc.YY.PanelOffset(tc.panelLayoutOffset()); tc.browseCamera = new tc.YY.BrowseCamera(tc.orbit, { clock: () => 100, immediate: () => false });
vm.runInContext(appSrc.slice(appSrc.indexOf('const noWalkRoute=new Set();'), appSrc.indexOf('\nasync function loadRenderResources')), tc); tc.tick(100); assert.equal(rendered.length, 1); tc.tick(116); assert.equal(rendered.length, 1);
tc.state.treeSway = false; tc.tick(132); assert.equal(rendered.length, 2); tc.state.vegetationDensity = 'medium'; tc.tick(148); assert.equal(rendered.length, 3); }); }
