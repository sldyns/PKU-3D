'use strict';
const { test, assert, fs, path, vm, crypto, zlib, ...H } = require('./helpers/vm-harness.cjs');
// --- engine-quality ---
{ function fixture({ software = false, dpr = 1, preset, rect = { left: 0, top: 0, width: 1440, height: 1000 } } = {}) { const live = new Set(), deleted = new Set(), samples = [], reads = [];
let serial = 0, checks = 0, allocations = 0, failCheck = Infinity, failAllocation = Infinity; const gl = new Proxy({
getExtension(name) { if (name === 'WEBGL_debug_renderer_info') return { UNMASKED_RENDERER_WEBGL: 'RENDERER' }; if (name === 'EXT_color_buffer_float') return {}; return null; },
getParameter(name) { return name === 'MAX_SAMPLES' ? 4 : name === 'RENDERER' ? (software ? 'SwiftShader' : 'Test hardware') : 0; }, getInternalformatParameter: () => [4], isContextLost: () => false,
checkFramebufferStatus: () => ++checks === failCheck ? 'INCOMPLETE' : 'FRAMEBUFFER_COMPLETE', renderbufferStorageMultisample(_t, count) { samples.push(count); }, readPixels(x, y, w, h, _f, _t, out) { reads.push([x, y, w, h]); out[0] = 73; }
}, { get(o, key) { if (key in o) return o[key]; if (/^[A-Z0-9_]+$/.test(key)) return key;
if (key.startsWith('create')) return () => { if (++allocations === failAllocation) return null; const v = { id: ++serial, kind: key.slice(6) }; live.add(v); return v; };
if (key.startsWith('delete')) return value => { if (!value) return; assert.ok(!deleted.has(value)); assert.ok(live.has(value)); deleted.add(value); live.delete(value); }; return () => {}; } });
const canvas = { width: 300, height: 150, clientWidth: rect.width, clientHeight: rect.height, getContext: () => gl, getBoundingClientRect: () => rect };
const c = H.createContext({ window: { devicePixelRatio: dpr } }); H.loadScripts(c, ['math', 'engine']); const e = new c.YY.Engine(canvas, { deferPrograms: true, ...(preset === undefined ? {} : { qualityPreset: preset }) });
return { e, canvas, gl, live, deleted, samples, reads, c, counts: () => ({ checks, allocations }), failCheck(n) { failCheck = checks + n; }, failAllocation(n) { failAllocation = allocations + n; }, clearFailure() { failCheck = failAllocation = Infinity; } };
}
const targets = e => ['shadowTarget', 'sceneTarget', 'pickTarget', 'reflectTarget'].map(k => e[k]);
const snapshot = e => ({ preset: e.qualityPreset, quality: e.quality, shadow: e.shadowSize, width: e.canvas.width, height: e.canvas.height, aspect: e.aspect, generation: e.reflectionTargetGeneration, targets: targets(e) });
test('HIGH preserves original hardware/software target formulas and MSAA across DPRs', () => { for (const software of [false, true]) for (const dpr of [1, 1.25, 2]) { const f = fixture({ software, dpr }), e = f.e; e.resize(1440, 1000);
const scale = Math.min(dpr, 1.5) * (software ? .66 : 1), w = Math.round(1440 * scale), h = Math.round(1000 * scale), rf = Math.min(software ? 512 : 896, w * .72) / w;
assert.equal(e.qualityPreset, 'high'); assert.equal(e.quality, software ? .66 : 1); assert.equal(e.shadowSize, software ? 768 : 2048);
assert.equal(e.canvas.width, w); assert.equal(e.canvas.height, h); assert.equal(e.reflectTarget.w, Math.round(w * rf)); assert.equal(e.reflectTarget.h, Math.round(h * rf));
assert.equal(e.msaaSamples, 4); assert.equal(e.hdr, true); assert.ok(f.samples.every(n => n === 4)); e.dispose(); assert.equal(f.live.size, 0); } });
test('resolved scene allocates exactly its sampled depth texture and two multisample attachments', () => { const { e, gl, deleted, live } = fixture(), storage = [], depthTextures = [], allocate = gl.texImage2D;
gl.renderbufferStorage = (...args) => storage.push(args); gl.texImage2D = (...args) => { if (args[2] === gl.DEPTH_COMPONENT24) depthTextures.push(args); allocate(...args); };
const before = new Set(live), oldDeleted = deleted.size, t = e.colorDepthTarget(720, 500);
assert.equal(t.depth.kind, 'Texture'); assert.equal(t.depthTexture, true); assert.equal(t.msColor.kind, 'Renderbuffer'); assert.equal(t.msDepth.kind, 'Renderbuffer');
assert.deepEqual(storage, []); assert.equal(depthTextures.length, 1); assert.deepEqual(depthTextures[0].slice(3, 5), [720, 500]); assert.equal(deleted.size, oldDeleted);
e.disposeTarget(t); assert.deepEqual(live, before); e.dispose(); assert.equal(live.size, 0); });
test('presets use the requested resolution budgets while retaining HDR/MSAA and scene state', () => { for (const software of [false, true]) for (const name of ['medium', 'low']) {
const f = fixture({ software, preset: name }), e = f.e, medium = name === 'medium'; e.resize(1440, 1000);
const scale = (software ? .66 : 1) * (medium ? .85 : .70), w = Math.round(1440 * scale), h = Math.round(1000 * scale), cap = software ? (medium ? 384 : 256) : (medium ? 672 : 448), rf = Math.min(cap, w * (medium ? .60 : .48)) / w;
assert.equal(e.canvas.width, w); assert.equal(e.canvas.height, h); assert.equal(e.shadowSize, software ? (medium ? 576 : 384) : (medium ? 1536 : 1024));
assert.equal(e.reflectTarget.w, Math.round(w * rf)); assert.equal(e.reflectTarget.h, Math.round(h * rf)); assert.equal(e.msaaSamples, 4); assert.ok(e.hdr); e.dispose(); assert.equal(f.live.size, 0); } });
test('repeated switches retire old resources, invalidate plans, and return exactly to HIGH dimensions', () => { const f = fixture(), e = f.e; e.resize(1440, 1000); const first = snapshot(e), liveCount = f.live.size;
e.state = { selected: 45, detailLOD: true }; e.camera = { eye: [1, 2, 3] }; const state = e.state, camera = e.camera, buckets = e.buckets; for (const name of ['medium', 'low', 'high', 'low', 'medium', 'high']) {
const previous = targets(e), generation = e.reflectionTargetGeneration; e.visibilityCaches.set(0, {}); e.initialVisibilityPlans = new Map([[0, {}]]); e.lastReflection = 8; e.lastReflectKey = 'old'; e.shadowDirty = false;
assert.equal(e.setQualityPreset(name), true); assert.equal(e.qualityPreset, name); assert.equal(e.visibilityCaches.size, 0);
assert.equal(e.initialVisibilityPlans, null); assert.equal(e.lastReflection, -1); assert.equal(e.lastReflectKey, null); assert.ok(e.shadowDirty); assert.equal(e.reflectionTargetGeneration, generation + 1);
assert.ok(previous.every(t => f.deleted.has(t.f))); assert.equal(f.live.size, liveCount); assert.equal(e.state, state); assert.equal(e.camera, camera); assert.equal(e.buckets, buckets); }
assert.equal(e.canvas.width, first.width); assert.equal(e.canvas.height, first.height); assert.equal(e.shadowSize, first.shadow);
assert.equal(e.quality, first.quality); assert.ok(f.samples.every(n => n === 4)); e.dispose(); assert.equal(f.live.size, 0); assert.equal(e.setQualityPreset('low'), false); });
test('same preset and identical resize reuse targets; tiny reflection dimensions remain valid', () => {
const f = fixture(), e = f.e; e.resize(1440, 1000); const initial = targets(e), count = f.live.size, generation = e.reflectionTargetGeneration;
assert.equal(e.setQualityPreset('high'), false); e.resize(1440, 1000); assert.deepEqual(targets(e), initial); assert.equal(f.live.size, count); assert.equal(e.reflectionTargetGeneration, generation);
e.resize(1, 1); for (const name of ['medium', 'low', 'high']) { e.setQualityPreset(name); assert.ok(e.reflectTarget.w >= 1 && e.reflectTarget.h >= 1); }
e.dispose(); assert.equal(f.live.size, 0); }); function switchCount(key) { const f = fixture(); f.e.resize(1440, 1000); const before = f.counts()[key]; f.e.setQualityPreset('medium');
const count = f.counts()[key] - before; f.e.dispose(); assert.equal(f.live.size, 0); assert.ok(count > 0); return count; }
test('every framebuffer failure rolls back the complete preset and deletes partial replacements', () => { const count = switchCount('checks'); for (let failure = 1; failure <= count; failure++) {
const f = fixture(), e = f.e; e.resize(1440, 1000); const before = snapshot(e), owned = new Set(f.live); f.failCheck(failure);
assert.throws(() => e.setQualityPreset('medium'), /framebuffer|Framebuffer/); assert.deepEqual(snapshot(e), before); assert.deepEqual(f.live, owned);
f.clearFailure(); assert.ok(e.setQualityPreset('medium')); e.dispose(); assert.equal(f.live.size, 0); } });
test('null allocations also roll back without leaked partial framebuffer attachments', () => { const count = switchCount('allocations'); for (let failure = 1; failure <= count; failure++) {
const f = fixture(), e = f.e; e.resize(1440, 1000); const before = snapshot(e), owned = new Set(f.live); f.failAllocation(failure);
assert.throws(() => e.setQualityPreset('medium'), /allocation failed/); assert.deepEqual(snapshot(e), before); assert.deepEqual(f.live, owned); f.clearFailure(); e.dispose(); assert.equal(f.live.size, 0); } });
test('invalid presets have predictable errors and cannot mutate a working engine', () => { const f = fixture(), e = f.e; e.resize(1440, 1000); const before = snapshot(e);
for (const name of ['bad', 'HIGH', '__proto__', null, {}, undefined]) { assert.throws(() => e.setQualityPreset(name), /Unknown quality preset/); assert.deepEqual(snapshot(e), before); }
assert.ok(Object.isFrozen(f.c.YY.Engine.qualityProfiles)); assert.ok(Object.isFrozen(f.c.YY.Engine.qualityProfiles.high)); e.dispose(); assert.equal(f.live.size, 0); });
test('pre-resize choice and restored engines retain the explicitly chosen quality', () => { const f = fixture(); assert.ok(f.e.setQualityPreset('low')); assert.equal(f.e.sceneTarget, undefined); assert.equal(f.e.shadowSize, 1024);
f.e.resize(800, 600); const before = snapshot(f.e); f.e.dispose(); assert.equal(f.live.size, 0); const restored = fixture({ preset: 'low' }); restored.e.resize(800, 600);
assert.equal(restored.e.canvas.width, before.width); assert.equal(restored.e.reflectTarget.w, before.targets[3].w); assert.equal(restored.e.shadowSize, before.shadow); restored.e.dispose(); assert.equal(restored.live.size, 0); });
test('picking maps CSS client coordinates into each preset target at the existing viewport origin', () => { const f = fixture(), e = f.e; e.resize(1440, 1000); e.camera = { eye: [0, 0, 0] }; e.state = {}; e.draw = () => {};
for (const name of ['high', 'medium', 'low']) { e.setQualityPreset(name); assert.equal(e.pick(720, 500), 73); assert.deepEqual(f.reads.at(-1), [Math.floor(e.pickTarget.w / 2), e.pickTarget.h - 1 - Math.floor(e.pickTarget.h / 2), 1, 1]); }
e.dispose(); assert.equal(f.live.size, 0); }); function probeFixture(preset = 'high') { const f = fixture({ preset }), { e, gl, c } = f; H.loadScripts(c, ['reflection-probe']);
c.YY.Atmosphere = { fog: () => 0 }; c.YY.DATA = { toWorld: () => [0, 0] }; e.resize(1440, 1000);
const state = { hour: 10, weather: 0, season: 1, time: 0, selected: 0, isolate: 0, explode: 0 }, camera = { eye: [0, 300, 50], target: [0, 0, 0] };
const visible = { hasWater: true, water: [], items: [], drawItems: [] }; visible.reflectionSources = visible;
e.main = {}; e.water = {}; e.draw = (_p, _v, _eye, pass) => { events.push('draw' + pass); if (pass === 3) draws.push(bindings.draw); };
e.sky = () => {}; e.visibleScene = () => visible; e.present = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, e.sceneTarget.depth); };
const bindings = { draw: null, read: null, texture: null }, draws = [], checked = [], events = [];
gl.bindFramebuffer = (target, fbo) => { if (target === gl.FRAMEBUFFER || target === gl.DRAW_FRAMEBUFFER) bindings.draw = fbo; if (target === gl.FRAMEBUFFER || target === gl.READ_FRAMEBUFFER) bindings.read = fbo; };
gl.bindTexture = (_t, texture) => { bindings.texture = texture; }; const oldGet = gl.getParameter, oldCheck = gl.checkFramebufferStatus; gl.getParameter = key => key === gl.DRAW_FRAMEBUFFER_BINDING ? bindings.draw : oldGet(key);
gl.checkFramebufferStatus = key => { events.push('check'); checked.push([bindings.draw, key]); return oldCheck(key); }; gl.fenceSync = () => Object.assign(gl.createSync(), { status: gl.TIMEOUT_EXPIRED });
gl.clientWaitSync = (fence, flags, timeout) => { assert.equal(flags, 0); assert.equal(timeout, 0); return fence.status; };
const tick = x => { camera.eye[0] = x; state.time += .02; if (!e.frameAvailable()) return false; e.render(camera, state); assert.ok(e.frameFences.length <= 2); return true; };
const signal = () => { for (const fence of e.frameFences) fence.status = gl.CONDITION_SATISFIED; }; return { ...f, draws, events, bindings, checked, state, visible, tick, signal }; }
test('a naturally empty frame prepares the verified aerial target before any shadow or mirror draw', () => { const { e, tick, signal, draws, events, checked, gl } = probeFixture();
assert.ok(tick(0)); assert.ok(!e.reflectionProbeActive); assert.ok(e.probeTarget); assert.deepEqual(events.slice(0, 3), ['check', 'draw2', 'draw3']); assert.equal(draws.at(-1), e.reflectTarget.f);
assert.equal(e.probeTarget.w, e.reflectTarget.w + 2 * Math.ceil(e.reflectTarget.w * .035)); assert.equal(e.probeTarget.h, e.reflectTarget.h + 2 * Math.ceil(e.reflectTarget.h * .035));
assert.deepEqual(checked, [[e.probeTarget.f, gl.FRAMEBUFFER]]); signal(); tick(1); assert.ok(e.reflectionProbeActive); assert.equal(draws.at(-1), e.probeTarget.f);
signal(); tick(1); assert.ok(!e.reflectionProbeActive); assert.equal(draws.at(-1), e.reflectTarget.f); assert.equal(checked.length, 1); });
test('continuous movement with one busy slot qualifies on its first movement without draining both frame slots', () => { const { e, tick, gl, events, checked } = probeFixture(); e.frameFences = [gl.fenceSync()];
assert.ok(tick(0)); assert.ok(!e.probeTarget); assert.equal(checked.length, 0); assert.equal(e.frameFences.length, 2); e.frameFences[0].status = gl.CONDITION_SATISFIED; events.length = 0; e.shadowDirty = true;
assert.ok(tick(1)); assert.ok(e.reflectionProbeActive); assert.equal(e.frameFences.length, 2); assert.deepEqual(events.slice(0, 3), ['check', 'draw2', 'draw3']); });
test('quality, camera altitude, visible water, weather and selection gate all early allocations', () => { for (const mode of ['low', 'medium', 'dry', 'near', 'rain', 'selected']) {
const f = probeFixture(mode === 'low' || mode === 'medium' ? mode : 'high'), { e, tick, signal, checked } = f; if (mode === 'dry') f.visible.hasWater = false; if (mode === 'rain') { f.state.weather = 1; e.particles = { p: {}, u: {} }; }
if (mode === 'selected') f.state.selected = 1; if (mode === 'near') e.reflectionLevel = () => 140; tick(0); signal(); tick(1); assert.equal(checked.length, 0); assert.ok(!e.probeTarget); assert.ok(!e.reflectionProbeActive); } });
test('resource failures leave a native mirror and retries use the replacement target and original size', () => { for (const failure of ['incomplete', 'allocation']) {
const f = probeFixture(), { e, tick, signal, checked } = f, owner = e.reflectTarget; if (failure === 'incomplete') f.failCheck(1); else f.failAllocation(2);
tick(0); assert.ok(!e.probeTarget); assert.equal(e.reflectionProbeState.failed, owner);
const n = checked.length; signal(); tick(1); assert.equal(checked.length, n); assert.ok(!e.reflectionProbeActive); assert.equal(f.draws.at(-1), owner.f);
e.resize(700, 400); signal(); tick(2); assert.notEqual(e.reflectTarget, owner); assert.ok(e.probeTarget);
const t = e.probeTarget; e.setQualityPreset('medium'); assert.ok(!e.probeTarget); assert.ok([t.f, t.tex, t.depth].every(v => f.deleted.has(v))); } });
test('aerial depth precision follows campus clearance independently of the focus target', () => { const { e } = fixture(), m = new Float32Array(28); m[0] = m[5] = m[10] = m[15] = m[19] = 1;
e.buckets = new Map([['campus land', { vertexCount: 6, count: 1, data: m, spatial: [0, 0, 0, 1600, 0], resource: { waterLocalBox: [0, 0, 0, 1200, 2, 1000] } }], ['tower', { vertexCount: 30, count: 1, data: m, spatial: [0, 90, 0, 14, 0] }], ['empty cut', { vertexCount: 0, count: 1, data: m, spatial: [NaN, NaN, NaN, NaN, 0] }]]);
const camera = { eye: [0, 1400, 0], fov: 1.25, offsetX: .7, offsetY: -.3 }; e.aspect = 16 / 9;
assert.equal(e.campusCeiling(), 112); const near = e.cameraNear(camera, {}, 100); assert.ok(near > 200); assert.equal(e.cameraNear(camera, {}, 1600), near);
const corner = Math.hypot(1, Math.tan(camera.fov / 2) * e.aspect * 1.7, Math.tan(camera.fov / 2) * 1.3); assert.ok(near * corner < camera.eye[1] - e.campusCeiling());
assert.equal(e.cameraNear({ ...camera, eye: [0, 103, 0] }, {}, 100), 1.2); assert.equal(e.cameraNear({ ...camera, depthNear: 8 }, {}, 100), 8);
assert.equal(e.cameraNear(camera, { explode: 15 }, 100), 1.2); e.buckets.get('tower').spatial[1] = 800; e.invalidateBucketIndex(); assert.equal(e.campusCeiling(), 822); });
test('panoramic and incomplete views retain a conservative near plane', () => { const { e } = fixture(), camera = { eye: [0, 550, 0], target: [10, 525, 20], fov: 1.7, offsetX: 1.4, offsetY: .6, up: [.7, .7, 0] };
e.aspect = 6; const incomplete = { count: 1, vertexCount: 3 }; e.buckets = new Map([['loading', incomplete]]); assert.equal(e.cameraNear(camera, {}, 32), .384); const m = new Float32Array(28); m[0] = m[5] = m[10] = m[15] = 1;
Object.assign(incomplete, { data: m, spatial: [0, 25, 0, 20, 0] }); const near = e.cameraNear(camera, {}, 32), t = Math.tan(.85); assert.ok(near > .384 && near * Math.hypot(1, t * 6 * 2.4, t * 1.6) < 550 - 96);
incomplete.spatial[3] = NaN; e.invalidateBucketIndex(); assert.equal(e.cameraNear(camera, {}, 32), .384); }); }
// --- high-cpu-preference ---
{ const src = H.readSrc('app-v29'), a = src.indexOf('const highCPUStorageKey='), b = src.indexOf('function changeQualityPreset()', a); assert.ok(a >= 0 && b > a); function fixture(saved, blocked = false) {
const values = new Map(saved === undefined ? [] : [['yanyuan.high.cpu', saved]]), control = { checked: false, disabled: false }, calls = [];
const c = vm.createContext({ state: { highVisibilityBatch: false }, qualityPreset: 'high', ready: true, lastVisualKey: 'old', engine: { disposed: false, scheduleHighVisibilityBatch() { calls.push('schedule'); }, cancelHighVisibilityBatch() { calls.push('cancel'); } }, $: () => control, localStorage: { getItem(k) { if (blocked) throw Error('blocked'); return values.get(k) ?? null; }, setItem(k, v) { if (blocked) throw Error('blocked'); values.set(k, v); } } });
vm.runInContext(src.slice(a, b), c); return { c, control, calls, values }; }
test('CPU preference defaults on, restores explicit off/on choices and tolerates blocked storage', () => { for (const s of [undefined, '', 'invalid', 'high']) assert.equal(fixture(s).c.readHighCPUPreference(), true);
assert.equal(fixture('1').c.readHighCPUPreference(), true); assert.equal(fixture('0').c.readHighCPUPreference(), false); assert.equal(fixture('1', true).c.readHighCPUPreference(), true); });
test('the CPU switch persists its own choice and releases work on disable', () => { const f = fixture(); f.control.checked = true; f.c.changeHighCPUPreference();
assert.equal(f.c.state.highVisibilityBatch, true); assert.equal(f.values.get('yanyuan.high.cpu'), '1'); assert.equal(f.c.lastVisualKey, ''); f.control.checked = false; f.c.changeHighCPUPreference();
assert.equal(f.c.state.highVisibilityBatch, false); assert.equal(f.values.get('yanyuan.high.cpu'), '0'); assert.deepEqual(f.calls, ['schedule', 'cancel']); });
test('lower quality, loading and disposal disable the switch without changing the saved choice', () => { for (const mode of ['lower', 'loading', 'disposed']) { const f = fixture('1'); f.c.state.highVisibilityBatch = true;
if (mode === 'lower') f.c.qualityPreset = 'low'; if (mode === 'loading') f.c.ready = false; if (mode === 'disposed') f.c.engine.disposed = true; f.control.checked = false; f.c.changeHighCPUPreference();
assert.equal(f.control.disabled, true); assert.equal(f.control.checked, true); assert.equal(f.c.state.highVisibilityBatch, true); assert.deepEqual(f.calls, []); assert.equal(f.values.get('yanyuan.high.cpu'), '1'); } });
test('CPU choice remains usable for this page when persistence is blocked', () => { const f = fixture(undefined, true); f.control.checked = true; assert.doesNotThrow(() => f.c.changeHighCPUPreference());
assert.equal(f.c.state.highVisibilityBatch, true); assert.deepEqual(f.calls, ['schedule']); }); }
// --- pedestrian-program-prewarm ---
{
const programNames = ['main', 'glass', 'membrane', 'ceramic', 'primaryCeramic', 'distantCeramic', 'foliage', 'foliage16', 'summerFoliage', 'cutout8', 'primaryCutout8', 'stone', 'mapped', 'ground', 'water', 'primaryStone', 'primaryMapped', 'primaryGround', 'primaryOpaque', 'primaryArchNoGlass', 'primaryArchGlass', 'primaryArchGround', 'primaryArchAtlasLess', 'shadow', 'depthOnly', 'skyProg', 'particles', 'post', 'postFast', 'aoProg'];
function assertProgramOrder(q, people = false) { const handles = [...programNames.map(name => q.e[name].p), ...(q.e.coreMaterialPrograms ? [...q.e.coreMaterialPrograms.values()].map(x => x.p) : [])];
assert.equal(q.e.materialPrograms, null); if (people) handles.push(q.e.peopleShadow.p); assert.deepEqual(handles, q.programs); }
function setup(fail = null) { const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'engine', 'pedestrians-v46']); const shaders = [], programs = [], events = [], deletedShaders = [], deletedPrograms = []; let num = 0; const gl = {
getExtension: () => null, isContextLost: () => false, VERTEX_SHADER: 1, FRAGMENT_SHADER: 2, COMPILE_STATUS: 3, LINK_STATUS: 4,
createShader(type) { const s = { id: ++num, type }; shaders.push(s); return s; }, shaderSource(s, src) { s.src = src; },
compileShader(s) { events.push(['compile', s.id]); }, createProgram() { const p = { id: ++num, stages: [] }; programs.push(p); return p; }, attachShader(p, s) { p.stages.push(s); }, detachShader() {},
linkProgram(p) { events.push(['link', p.id]); if (fail === 'linkThrow' && p.stages.some(s => s.src.includes('flat in vec3 planeDepth'))) throw Error('injected link submit'); },
getShaderParameter(s) { events.push(['checkShader', s.id]); return !(fail === 'compile' && s.src.includes('flat in vec3 planeDepth')); },
getProgramParameter(p) { events.push(['checkProgram', p.id]); return !(fail === 'link' && p.stages.some(s => s.src.includes('flat in vec3 planeDepth'))); },
getShaderInfoLog: () => 'injected compile', getProgramInfoLog: () => 'injected link', deleteShader(s) { deletedShaders.push(s.id); }, deleteProgram(p) { deletedPrograms.push(p.id); },
bindVertexArray() {}, deleteVertexArray() {}, deleteBuffer() {}, deleteSync() {}, deleteTexture() {}, deleteFramebuffer() {}, deleteRenderbuffer() {} };
const e = Object.assign(Object.create(ctx.YY.Engine.prototype), { gl, buckets: new Map(), visibilityCaches: new Map(), meshResources: [] });
const walker = () => Object.assign(Object.create(ctx.YY.Pedestrians46.Walkers.prototype), { engine: e, meshes: new Map() }); return { e, walker, shaders, programs, events, deletedShaders, deletedPrograms, ctx }; }
test('moves same pedestrian program into deferred batch; first walker draws compile no program', () => {
const old = setup(); old.e.compilePrograms(true, false); assertProgramOrder(old); const initial = old.programs.length; old.e.finishPrograms(); const w0 = old.walker(); w0.ensureGPU(); assert.equal(old.programs.length, initial + 1);
const cur = setup(); cur.e.compilePrograms(true, true); assertProgramOrder(cur, true); assert.equal(cur.programs.length, initial + 1); assert.ok(!cur.events.some(e => e[0].startsWith('check'))); cur.e.finishPrograms();
const before = cur.events.length, w = cur.walker(); w.ensureGPU(); assert.equal(cur.events.length, before); assert.equal(w.shadow, cur.e.peopleShadow);
const src = q => q.programs.map(p => p.stages.map(s => s.src)); assert.deepEqual(src(cur), src(old)); assert.ok(cur.events.map(e => e[0]).lastIndexOf('link') < cur.events.findIndex(e => e[0].startsWith('check'))); });
test('negative control disabled preparation preserves lazy program compilation and ownership', () => { const q = setup(); q.e.compilePrograms(true, false); q.e.finishPrograms(); const initial = q.programs.length; assertProgramOrder(q);
const before = q.events.length, w = q.walker(); w.ensureGPU(); assert.equal(q.programs.length, initial + 1); assert.ok(q.events.length > before); w.dispose(); assert.deepEqual(q.deletedPrograms, [w.shadow.p.id]); q.e.dispose();
assert.equal(new Set(q.deletedPrograms).size, q.programs.length); assert.equal(q.deletedPrograms.length, q.programs.length); });
test('engine owns prepared program even when walkers never created; no double delete when used', () => { for (const used of [false, true]) { const q = setup(); q.e.compilePrograms(true, true); q.e.finishPrograms();
if (used) { q.e.people = q.walker(); q.e.people.ensureGPU(); q.e.people.dispose(); assert.equal(q.deletedPrograms.length, 0); }
q.e.dispose(); q.e.dispose(); assert.equal(q.deletedPrograms.length, q.programs.length); assert.equal(new Set(q.deletedPrograms).size, q.programs.length);
assert.equal(q.deletedShaders.length, q.shaders.length); assert.equal(new Set(q.deletedShaders).size, q.shaders.length); } });
test('compile/link validation failures and submission failure clean all pedestrian-program resources', () => { for (const fail of ['compile', 'link', 'linkThrow']) { const q = setup(fail);
if (fail === 'linkThrow') assert.throws(() => q.e.compilePrograms(true, true), /injected/); else { q.e.compilePrograms(true, true); assert.throws(() => q.e.finishPrograms(), /injected/); }
q.e.dispose(); assert.equal(q.deletedPrograms.length, q.programs.length); assert.equal(new Set(q.deletedPrograms).size, q.programs.length);
assert.equal(q.deletedShaders.length, q.shaders.length); assert.equal(new Set(q.deletedShaders).size, q.shaders.length); } });
test('cancellation before validation releases stages; recovery uses fresh program', () => { const a = setup(), b = setup(); a.e.compilePrograms(true, true); const old = a.e.peopleShadow; a.e.dispose();
assert.equal(a.deletedPrograms.length, a.programs.length); assert.equal(a.deletedShaders.length, a.shaders.length); b.e.compilePrograms(true, true); b.e.finishPrograms(); assert.notEqual(b.e.peopleShadow, old);
const w = b.walker(); w.ensureGPU(); assert.equal(w.shadow, b.e.peopleShadow); });
test('actual app init requests preparation only for enabled nonisolated people, including recovery', async () => {
const src = H.readSrc('app-v29'), start = src.indexOf('async function init(recover=false){'), end = src.indexOf('\ncanvas.addEventListener', start); assert.ok(start >= 0 && end > start); const initSource = src.slice(start, end);
for (const recover of [false, true]) for (const people of [true, false]) for (const isolate of [0, 169]) { const calls = [], created = [], state = { people, isolate }, nodes = new Map();
const node = id => { if (!nodes.has(id)) nodes.set(id, { dataset: {}, classList: { toggle() {}, contains: () => false }, hidden: false }); return nodes.get(id); }; const canvas = {}, root = node('root'); let disposed = 0, warmed = 0;
class Engine { constructor(c, options) { assert.equal(c, canvas); assert.equal(options.deferPrograms, true); created.push(this); } resize() {} compilePrograms(...args) { calls.push(args); } dispose() {} }
const Y = { SceneCache46: { warmup() { warmed++; return { dispose() { disposed++; } }; } }, SCENE_PACKAGE46: {}, Engine, Pedestrians46: { create(e, c, s) { assert.equal(e, created[0]); assert.equal(s, state); return {}; } } };
const noop = () => {}, location = { href: 'https://campus.example/', search: '' }, browser = { location, addEventListener: noop }; node('project-version').textContent = 'test-release'; const ctx = vm.createContext({
document: { getElementById: node }, YY: Y, qualityPreset: 'high', performance, Y, state, canvas, root, $: node,
renderCatalog: noop, routeOptions: noop, credit: noop, URL, URLSearchParams, queueMicrotask, location, scenicViews: { lake: {} },
syncLightControls: noop, openScenicView: noop, localStorage: { getItem: () => null }, innerWidth: 1440, innerHeight: 1000,
syncDisclosure: noop, fitRegion: noop, renderGeneration: 0, engine: null, loadRenderResources: async () => ({}), campus: null,
ready: false, lastVisualKey: '', last: 1, lastDraw: 1, D: { features: [] }, window: browser, orbit: {}, planView: {}, mode: '3d',
select: noop, changeMode: noop, developmentReferences: false, frameRequest: 1, cancelAnimationFrame: noop, requestAnimationFrame: () => 2, tick: noop, console: { error(e) { throw e; } } }); H.loadScripts(ctx, ['place-history']);
const addressStart = src.indexOf('function restorePlaceAddress('); assert.ok(addressStart >= 0 && addressStart < start); vm.runInContext(src.slice(addressStart, start), ctx);
const helperStart = src.indexOf('/* Time-based orbit transitions.'), helperEnd = src.indexOf('/* Campus viewer */', helperStart);
assert.ok(helperStart >= 0 && helperEnd > helperStart); vm.runInContext(src.slice(helperStart, helperEnd), ctx);
for (const name of ['panelLayoutOffset', 'finishPanelOffset', 'syncHighCPUControl']) { const line = src.split('\n').find(s => s.startsWith('function ' + name + '(')); assert.ok(line); vm.runInContext(line, ctx); }
ctx.panelOffset = new ctx.YY.PanelOffset(ctx.panelLayoutOffset()); const init = vm.runInContext('(' + initSource + ')', ctx); await init(recover);
assert.equal(calls.length, 1); assert.equal(calls[0][0], true); assert.equal(calls[0][1], people && !isolate); assert.equal(warmed, 1); assert.equal(disposed, 1); assert.equal(ctx.ready, true); assert.equal(root.dataset.ready, 'true');
assert.equal(browser.Yanyuan.version, 'test-release'); } }); }
// --- program-readiness ---
{ function fixture({ extension = true, failure = null, idle = false } = {}) { let now = 0, timerId = 0, lost = false, budget = 8; const timers = new Map(), shaders = [], programs = [], queries = []; const context = H.createContext({
YY: { M: require('../src/math.js') }, performance: { now: () => now }, setTimeout(fn, delay) { const id = ++timerId; timers.set(id, { fn, at: now + delay }); return id; }, clearTimeout: id => timers.delete(id) });
if (idle) { context.requestIdleCallback = fn => context.setTimeout(() => fn({ timeRemaining: () => budget }), 1); context.cancelIdleCallback = context.clearTimeout; }
H.loadScripts(context, ['engine']); const gl = { VERTEX_SHADER: 1, FRAGMENT_SHADER: 2, COMPILE_STATUS: 3, LINK_STATUS: 4,
getExtension(name) { assert.equal(name, 'KHR_parallel_shader_compile'); return extension ? { COMPLETION_STATUS_KHR: 5 } : null; }, isContextLost: () => lost, ALREADY_SIGNALED: 6, CONDITION_SATISFIED: 7, TIMEOUT_EXPIRED: 8, WAIT_FAILED: 9,
clientWaitSync(f, flags, timeout) { assert.equal(flags, 0); assert.equal(timeout, 0); return f.status; },
createShader() { const s = { deleted: 0 }; shaders.push(s); return s; }, shaderSource(s, source) { s.source = source; }, compileShader() {},
getShaderParameter() { queries.push('compile'); if (extension) assert.ok(programs.every(p => p.complete)); return failure !== 'compile'; }, getShaderInfoLog: () => 'compile failure', deleteShader(s) { s.deleted++; },
createProgram() { const p = { complete: false, deleted: 0 }; programs.push(p); return p; }, attachShader() {}, detachShader() {}, linkProgram() {},
getProgramParameter(p, key) { if (key === 5) { queries.push('completion'); return p.complete; } queries.push('link'); if (extension) assert.ok(p.complete, 'link status queried only after completion'); return !p.failed && failure !== 'link'; },
getProgramInfoLog: () => 'link failure', deleteProgram(p) { p.deleted++; }, deleteVertexArray() {}, deleteBuffer() {}, deleteSync() {}, deleteTexture() {} };
const e = Object.assign(Object.create(context.YY.Engine.prototype), { gl, buckets: new Map(), visibilityCaches: new Map(), meshResources: [] }); e.compilePrograms(true); return {
e, shaders, programs, queries, timers, lose() { lost = true; }, advance(ms = 40) { now += ms; }, budget(ms) { budget = ms; }, complete() { for (const p of programs) p.complete = true; },
step() { assert.equal(timers.size, 1); const [id, t] = [...timers][0]; timers.delete(id); now = t.at; t.fn(); },
released() { assert.equal(timers.size, 0); assert.ok(shaders.every(s => s.deleted === 1)); assert.ok(programs.every(p => p.deleted === 1)); } }; }
test('KHR wait is shared and yields until every program completes before checking status', async () => { const f = fixture(), ready = f.e.waitForPrograms(); let settled = false; ready.then(() => settled = true);
assert.equal(f.e.waitForPrograms(), ready); assert.deepEqual(f.queries, []); f.step(); await Promise.resolve(); assert.equal(settled, false); assert.ok(f.queries.every(q => q === 'completion'));
for (const p of f.programs.slice(0, -1)) p.complete = true; f.step(); await Promise.resolve(); assert.equal(settled, false); assert.ok(f.queries.every(q => q === 'completion')); f.complete(); f.step(); await ready;
assert.equal(f.queries.filter(q => q === 'compile').length, f.shaders.length); assert.equal(f.queries.filter(q => q === 'link').length, f.programs.length);
const count = f.queries.length; await f.e.waitForPrograms(); assert.equal(f.queries.length, count); f.e.dispose(); f.e.dispose(); f.released(); });
test('extension-free fallback still validates all shaders and programs', async () => { const f = fixture({ extension: false }), ready = f.e.waitForPrograms(); f.step(); await ready;
assert.ok(!f.queries.includes('completion')); assert.equal(f.queries.filter(q => q === 'compile').length, f.shaders.length); assert.equal(f.queries.filter(q => q === 'link').length, f.programs.length); f.e.dispose(); f.released(); });
test('compile/link failure remains rejected on later waits and releases failed handles once', async () => { for (const failure of ['compile', 'link']) { const f = fixture({ failure }); f.complete();
const rejected = assert.rejects(f.e.waitForPrograms(), new RegExp(failure + ' failure')); f.step(); await rejected; await assert.rejects(f.e.waitForPrograms(), new RegExp(failure + ' failure')); assert.equal(f.e.materialPrograms, null);
f.e.dispose(); f.e.dispose(); f.released(); } });
test('timeout persists until a fresh batch, which can validate successfully', async () => { const f = fixture(), rejected = assert.rejects(f.e.waitForPrograms({ timeoutMs: 1, pollMs: 1 }), /timed out/);
f.step(); f.step(); await rejected; await assert.rejects(f.e.waitForPrograms(), /timed out/); assert.ok(f.queries.every(q => q === 'completion'));
f.e.compilePrograms(true); f.complete(); const ready = f.e.waitForPrograms(); f.step(); await ready; f.e.dispose(); f.released(); });
test('disposal, context loss and stage cancellation terminate waits without duplicate releases', async () => { for (const cause of ['dispose', 'context loss', 'stage release']) {
const f = fixture(), rejected = assert.rejects(f.e.waitForPrograms(), { name: 'AbortError' }); if (cause === 'dispose') f.e.dispose(); else if (cause === 'stage release') f.e.releaseProgramStages(); else { f.lose(); f.step(); }
await rejected; await assert.rejects(f.e.waitForPrograms(), { name: 'AbortError' }); assert.deepEqual(f.queries, []); f.e.dispose(); f.e.dispose(); f.released(); } });
const materials = [1, 2, 3, 5, 7, 9, 10, 11, 12, 13, 14, 15, 17, 18, 19, 20, 22, 23, 24, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 40, 41, 43, 55, 56, 60, 61, 62, 63], corePrograms = 71; async function readyCore(options) {
const f = fixture(options); assert.equal(f.programs.length, corePrograms); assert.equal(f.e.materialPrograms, null); f.complete(); const ready = f.e.waitForPrograms(); f.step(); await ready;
Object.assign(f.e, { state: { primaryDepth: true, distantDetail: false }, waterLevel: 4, camera: { eye: [0, 185, 0] } }); return f; }
const clearEagerForLazyTest = f => { f.e.releaseCoreMaterialPrograms(); if (f.e.summerFoliage) { f.e.gl.deleteProgram(f.e.summerFoliage.p); f.e.summerFoliage = null; } };
const present = (f, status) => { const fence = { status }; f.e.frameFences = [fence]; f.e.materialFrameFence = fence; f.e.frameAvailable(); }; const frame = f => { f.advance(); f.e.frameAvailable(); if (f.timers.size) f.step(); };
test('first GPU fence, live camera and idle budget gate one optional link per visible frame', async () => { for (const status of [6, 7]) { const f = await readyCore({ idle: true }), e = f.e; clearEagerForLazyTest(f);
present(f, e.gl.TIMEOUT_EXPIRED); assert.equal(f.timers.size, 0); e.frameFences[0].status = e.gl.WAIT_FAILED; e.frameAvailable(); assert.equal(f.timers.size, 0); present(f, status); assert.equal(f.timers.size, 1);
f.budget(.5); f.step(); assert.equal(f.programs.length, corePrograms); f.budget(8); frame(f); assert.equal(f.programs.length, corePrograms + 1); assert.equal(f.shaders.filter(s => s.deleted !== 1).length, 0);
const checked = f.queries.filter(x => x === 'link').length; frame(f); assert.equal(f.programs.length, corePrograms + 1); assert.equal(f.queries.filter(x => x === 'link').length, checked);
f.complete(); f.advance(); e.frameAvailable(); e.frameAvailable(); assert.equal(f.timers.size, 1); f.advance(61000); f.programs.at(-1).complete = false; const resumed = f.queries.length;
for (const [key, value] of [['isolate', 1], ['explode', 1], ['primaryDepth', false]]) { const prior = e.state[key]; e.state[key] = value; frame(f); assert.equal(f.queries.length, resumed); e.state[key] = prior; }
for (let i = 1; i <= materials.length; i++) { f.complete(); frame(f); assert.equal(f.programs.length, corePrograms + Math.min(materials.length, i + 1)); if (i < materials.length) assert.equal(e.materialPrograms, null); }
assert.deepEqual(Array.from(e.materialPrograms.keys()), materials); assert.equal(e.materialWarmup, null); const after = f.queries.length; for (let i = 0; i < 100; i++) frame(f);
assert.equal(f.queries.length, after); assert.equal(f.timers.size, 0); assert.ok(e.programsReady); e.dispose(); e.dispose(); f.released(); } });
test('without parallel compilation a high view stays on the already linked shared renderer', async () => { const f = await readyCore({ extension: false }); present(f, f.e.gl.ALREADY_SIGNALED); for (let i = 0; i < 100; i++) frame(f);
assert.equal(f.timers.size, 0); assert.equal(f.programs.length, corePrograms); assert.equal(f.e.materialPrograms, null); f.e.dispose(); f.released(); });
test('pending and staged optional programs retire once on failure, timeout, loss, disposal or recompilation', async () => { for (const cause of ['failed link', 'failed submission', 'timeout', 'dispose', 'recompile', 'loss']) {
const f = await readyCore(), e = f.e; clearEagerForLazyTest(f); present(f, e.gl.CONDITION_SATISFIED); f.step(); f.complete(); frame(f); assert.equal(e.materialWarmup.staged.size, 1); const handles = f.programs.slice(corePrograms);
if (cause === 'failed link') { f.complete(); handles.at(-1).failed = true; frame(f); }
if (cause === 'failed submission') { f.complete(); e.createMaterialProgram = () => { throw Error('driver allocation'); }; frame(f); }
if (cause === 'timeout') for (let i = 0; i < 1875; i++) frame(f); if (cause === 'loss') { f.lose(); frame(f); assert.equal(f.timers.size, 0); e.dispose(); }
if (cause === 'recompile' || cause === 'dispose') { f.advance(); e.frameAvailable(); assert.equal(f.timers.size, 1); if (cause === 'recompile') { e.compilePrograms(true); f.complete(); const ready = e.waitForPrograms(); f.step(); await ready; } else e.dispose(); }
if (['failed link', 'failed submission', 'timeout'].includes(cause)) { assert.ok(e.programsReady); assert.equal(e.programError, null); assert.ok(e.materialWarmupFailed); for (let i = 0; i < 50; i++) frame(f); assert.equal(f.programs.length, corePrograms + 2); assert.equal(f.timers.size, 0); }
assert.equal(e.materialPrograms, null); assert.ok(handles.every(p => p.deleted === 1)); e.dispose(); e.dispose(); f.released(); } });
test('summer foliage starts after the first completed frame, verifies the link, and releases once', async () => { for (const cause of ['completed', 'failed', 'lost during link', 'recompile after link']) {
const f = await readyCore(), e = f.e; clearEagerForLazyTest(f); Object.assign(e, { qualityPreset: 'high', hdr: true }); Object.assign(e.state, { season: 1, weather: 0 });
assert.equal(e.summerFoliage, null); assert.equal(f.programs.length, corePrograms); present(f, e.gl.CONDITION_SATISFIED); f.step(); const leaf = f.programs.at(-1);
assert.equal(f.programs.length, corePrograms + 1); assert.equal(e.summerFoliage, null); const fragment = f.shaders.at(-1).source;
for (const literal of ['const float uSelected=0.', 'const float uIsolate=0.', 'const float uSeason=1.', 'const float uWeather=0.', 'const int uPass=0;', 'const float uHDR=1.']) assert.ok(fragment.includes(literal));
assert.ok(fragment.includes('vegetation46Visible(vMat,vUV,uSeason)')); if (cause === 'lost during link') { f.lose(); frame(f); assert.equal(e.summerFoliage, null); }
else { frame(f); assert.equal(e.summerFoliage, null); leaf.complete = true; leaf.failed = cause === 'failed'; frame(f);
if (leaf.failed) { assert.equal(e.summerFoliage, null); assert.equal(e.summerFoliageFailed, true); assert.equal(leaf.deleted, 1); frame(f); f.complete(); frame(f); assert.ok(e.materialWarmup.staged.has(materials[0])); }
else { assert.equal(e.summerFoliage.p, leaf); assert.equal(leaf.deleted, 0); assert.equal(f.programs.length, corePrograms + 2); if (cause === 'recompile after link') { e.compilePrograms(true); assert.equal(leaf.deleted, 1); assert.ok(e.summerFoliage); f.complete(); const ready = e.waitForPrograms(); f.step(); await ready; } }
}
e.dispose(); e.dispose(); f.released(); } });
test('a later change into clear summer warms one leaf after all ordinary programs are active', async () => { const f = await readyCore(), e = f.e; clearEagerForLazyTest(f); Object.assign(e, { qualityPreset: 'high', hdr: true });
Object.assign(e.state, { season: 3, weather: 0 }); present(f, e.gl.CONDITION_SATISFIED); f.step(); for (let i = 0; i < materials.length; i++) { f.complete(); frame(f); }
const published = e.materialPrograms; assert.equal(published.size, materials.length); assert.equal(e.summerFoliage, null); e.state.season = 1; e.state.weather = 2; frame(f); assert.equal(e.materialWarmup, null);
e.state.weather = 0; frame(f); assert.ok(e.materialWarmup.pending); const leaf = e.materialWarmup.pending;
f.complete(); frame(f); assert.equal(e.summerFoliage, leaf); assert.equal(e.materialPrograms, published); assert.equal(e.materialWarmup, null); e.dispose(); f.released(); }); }
// --- quality-lod ---
{ const runtime = () => { const c = H.createContext(); H.loadScripts(c, ['data', 'math', 'geometry', 'footprints', 'models', 'architecture-v30', 'core/builder-kit', 'm2c2-bake-early', 'm2c2-bake-water', 'quality-lod']); return c.YY; };
const hash = v => crypto.createHash('sha256').update(Buffer.from(new Float32Array(v).buffer)).digest('hex');
test('every High tree mesh retains its original Float32 bytes; lower meshes stay bounded and finite', () => { const y = runtime(), expected = H.readJSON('tests/fixtures/tree-high-quality-hashes.json');
for (const [key, parts] of Object.entries(expected)) { const split = key.lastIndexOf('-'), bundle = y.Trees46.geometry(key.slice(0, split), Number(key.slice(split + 1))); for (const [part, digest] of Object.entries(parts)) {
const original = bundle[part]; assert.equal(hash(original.v), digest, key + ' ' + part); assert.equal(original.qualityRole, 'tree'); assert.equal(original.qualityLods.length, 2);
const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
for (let i = 0; i < original.v.length; i += 8) for (let j = 0; j < 3; j++) { lo[j] = Math.min(lo[j], original.v[i + j]); hi[j] = Math.max(hi[j], original.v[i + j]); }
let previous = original.v.length; for (const g of original.qualityLods) { assert.ok(g.v.length > 0 && g.v.length < previous); assert.equal(g.v.length % 24, 0); previous = g.v.length; assert.ok(g.v.every(Number.isFinite));
for (let i = 0; i < g.v.length; i += 8) for (let j = 0; j < 3; j++) assert.ok(g.v[i + j] >= lo[j] && g.v[i + j] <= hi[j]); } } } });
test('LOD hysteresis retains a stable band in both directions', () => { const { level } = runtime().QualityLOD; assert.equal(level(50, 'medium', 0), 0); assert.equal(level(50, 'medium', 1), 1);
assert.equal(level(70, 'medium', 1), 0); assert.equal(level(30, 'medium', 0), 1); assert.equal(level(32, 'low', 1), 1); assert.equal(level(32, 'low', 2), 2); assert.equal(level(20, 'low', 1), 2); assert.equal(level(40, 'low', 2), 1);
assert.equal(level(4, 'medium', 0, 'roof'), 0); assert.equal(level(1, 'medium', 0, 'roof'), 1); assert.equal(level(.5, 'low', 1, 'roof'), 2); });
test('curved and hip-clipped roof tiles retain High geometry and use complete reduced arc meshes', () => {
const c = H.createContext(); H.loadScripts(c, ['data', 'math', 'geometry', 'footprints', 'models', 'architecture-v30', 'core/builder-kit', 'm2c2-bake-early']);
const expected = H.readJSON('tests/fixtures/roof-high-quality-hashes.json'); let index = 0; for (const axis of [0, 1]) {
const b = { local(x, y, z, r, fn) { fn(); }, mesh(key, g, ...args) { const original = expected[index++]; assert.equal(axis, original.axis); assert.equal(key, original.key); assert.equal(hash(g.v), original.hash); assert.deepEqual(args, original.args); assert.equal(g.qualityRole, 'roof'); assert.equal(g.qualityLods.length, 2); for (const reduced of g.qualityLods) { assert.ok(reduced.v.every(Number.isFinite)); assert.ok(reduced.v.length <= g.v.length); if (g.v.length) assert.ok(reduced.v.length > 0); } } };
c.YY.RoofTiles.render(b, { axis, name: 'sample', p: [[-4, 0], [4, 0], [2, 6], [-2, 6]], y: p => 6 + .18 * p[axis] + .008 * p[axis] * p[axis] }, { origin: [0, 0], rotation: 0, key: 'sample', color: '#777777' }); }
assert.equal(index, expected.length); });
test('partition preserves every selected record, identity and per-level order; inspection restores full geometry', () => {
const y = runtime(), e = { qualityPreset: 'low', canvas: { clientHeight: 1000 }, reflectTarget: { h: 320 }, shadowSize: 1024 }, b = { vertexCount: 600, passes: new Map() };
y.QualityLOD.attach(b, [{ vertexCount: 300 }, { vertexCount: 150 }]);
const data = new Float32Array(28 * 4); for (let k = 0; k < 4; k++) { const i = k * 28; data[i] = data[i + 5] = data[i + 10] = 12; data[i + 15] = 1; data[i + 14] = [40, 300, 900, 300][k]; data[i + 21] = 800000 + k; }
const context = { slot: 0, state: { selected: 800002 }, lodEye: [0, 6, 0], focal: 1000 }; let stream = { used: 0, data: data.slice() }; const parts = y.QualityLOD.partition(e, b, context, stream, 4);
assert.deepEqual(Array.from(parts, p => p.count), [2, 2]); assert.deepEqual(Array.from({ length: 4 }, (_, k) => stream.data[k * 28 + 21]), [800000, 800002, 800001, 800003]);
for (let k = 0; k < 4; k++) { const id = stream.data[k * 28 + 21], index = id - 800000; assert.deepEqual(stream.data.slice(k * 28, k * 28 + 28), data.slice(index * 28, index * 28 + 28)); }
stream = { used: 0, data: data.slice() }; context.state = { isolate: 800001 };
const inspected = y.QualityLOD.partition(e, b, context, stream, 4); assert.equal(inspected.length, 1); assert.equal(inspected[0].b, b); assert.deepEqual(stream.data, data);
context.state = {}; context.slot = 3; context.waterLevel = 0; stream = { used: 0, data: data.slice() };
const reflected = y.QualityLOD.partition(e, b, context, stream, 4); assert.equal(reflected.reduce((n, p) => n + p.count, 0), 4); assert.ok(e.qualityHistory.has(0) && e.qualityHistory.has(3)); }); }
// --- quality-preference ---
{ const source = H.readSrc('app-v29'), start = source.indexOf('// Quality preference is independent'), end = source.indexOf('const state={labels:true', start); assert.ok(start >= 0 && end > start); function fixture(saved, options = {}) {
const control = { value: '' }, messages = [], writes = [], calls = [];
const engine = { qualityPreset: 'medium', disposed: false, setQualityPreset(value) { calls.push(value); if (options.fail || !['low', 'medium', 'high'].includes(value)) throw Error('allocation/validation failure'); this.qualityPreset = value; return true; } };
const location = new URL('https://example.test/campus/' + (options.search || '')), history = { state: null, replaceState(_s, _t, url) { location.href = url.href; } };
const context = { engine, location, history, URL, URLSearchParams, state: { highVisibilityBatch: false }, ready: true, lastVisualKey: 'old', Set, localStorage: { getItem() { if (options.blockRead) throw Error('blocked'); return saved; }, setItem(k, v) { if (options.blockWrite) throw Error('blocked'); writes.push([k, v]); } }, $: () => control, say: message => messages.push(message) };
vm.createContext(context); vm.runInContext(source.slice(start, end) + '\nglobalThis.preference=()=>qualityPreset;', context); engine.qualityPreset = context.preference();
return { context, control, messages, writes, calls, engine, change(value) { control.value = value; context.changeQualityPreset(); } }; }
test('default high and valid persisted presets survive reads', () => { for (const value of [null, '', 'unknown', 'HIGH', ' low ']) assert.equal(fixture(value).context.preference(), 'high'); for (const value of ['low', 'medium', 'high']) assert.equal(fixture(value).context.preference(), value); assert.equal(fixture('high', { blockRead: true }).context.preference(), 'high'); });
test('successful switch persists only applied preset and invalidates idle output', () => { const h = fixture('high'); h.change('low'); assert.equal(h.context.preference(), 'low'); assert.equal(h.control.value, 'low'); assert.equal(h.context.lastVisualKey, ''); assert.deepEqual(h.writes, [['yanyuan.quality.preset', 'low']]); assert.deepEqual(h.messages, []); });
test('distant detail persists independently of the high render targets and switches back to full trees', () => { const h = fixture('high'); h.change('high-distant'); assert.equal(h.engine.qualityPreset, 'high'); assert.equal(h.context.state.distantDetail, true); assert.deepEqual(h.writes, [['yanyuan.quality.preset', 'high-distant']]); assert.equal(fixture('high-distant').context.preference(), 'high'); h.change('high'); assert.equal(h.context.state.distantDetail, false); assert.equal(h.control.value, 'high'); assert.equal(h.engine.qualityPreset, 'high'); });
test('a linked preset applies to that visit and preserves the rest of the campus address', () => { const h = fixture('medium', { search: '?view=lake&quality=high-distant#map' }); assert.equal(h.context.preference(), 'high'); assert.deepEqual(h.writes, []); h.change('low'); assert.equal(h.context.location.search, '?view=lake&quality=low'); assert.equal(h.context.location.hash, '#map'); assert.equal(fixture('medium', { search: '?quality=invalid' }).context.preference(), 'medium'); });
test('failed allocation retains choice and persistence and reports failure', () => { const h = fixture('high', { fail: true }); h.change('low'); assert.equal(h.context.preference(), 'high'); assert.equal(h.engine.qualityPreset, 'high'); assert.equal(h.control.value, 'high'); assert.equal(h.context.lastVisualKey, 'old'); assert.deepEqual(h.writes, []); assert.equal(h.messages.length, 1); });
test('blocked storage does not roll back an applied quality switch', () => { const h = fixture(null, { blockWrite: true }); h.change('high'); assert.equal(h.context.preference(), 'high'); assert.equal(h.engine.qualityPreset, 'high'); assert.equal(h.control.value, 'high'); assert.equal(h.messages.length, 1); });
test('not-ready or disposed engine cannot change preference', () => { for (const state of ['not-ready', 'disposed']) { const h = fixture('high'); if (state === 'not-ready') h.context.ready = false; else h.engine.disposed = true; h.change('low'); assert.deepEqual(h.calls, []); assert.equal(h.control.value, 'high'); assert.deepEqual(h.writes, []); } });
test('invalid injected select value cannot overwrite valid preference', () => { const h = fixture('medium'); h.change('ultra'); assert.equal(h.context.preference(), 'medium'); assert.equal(h.control.value, 'medium'); assert.deepEqual(h.writes, []); });
test('startup and recovery share explicit preset before first resize; idle key includes quality', () => { assert.match(source, /new Y\.Engine\(canvas,\{deferPrograms:true,qualityPreset\}\);engine=next;next\.resize/); assert.match(source, /webglcontextrestored',\(\)=>init\(true\)/); assert.match(source, /const visualChanged=[^\n]*qualityPreset/); assert.doesNotMatch(source.slice(start, end), /browseCamera|orbit|state\.(selected|isolate)|cancelCamera/); });
test('native selector has visible label, options and disabled loading state', () => { const html = H.readApp('index.html'); assert.match(html, /<label>画质<select id="quality-preset" disabled>/); for (const [value, label] of [['low', '低 · 更流畅'], ['medium', '中 · 均衡'], ['high', '高 · 更清晰'], ['high-distant', '高 · 流畅远景']]) assert.match(html, new RegExp('<option value="' + value + '"[^>]*>' + label + '</option>')); });
}
// --- render-startup46 ---
{
const programNames = ['main', 'glass', 'membrane', 'ceramic', 'primaryCeramic', 'distantCeramic', 'foliage', 'foliage16', 'summerFoliage', 'cutout8', 'primaryCutout8', 'stone', 'mapped', 'ground', 'water', 'primaryStone', 'primaryMapped', 'primaryGround', 'primaryOpaque', 'primaryArchNoGlass', 'primaryArchGlass', 'primaryArchGround', 'primaryArchAtlasLess', 'shadow', 'depthOnly', 'skyProg', 'particles', 'post', 'postFast', 'aoProg'];
function compiler(failCompile = 0, failLink = 0) { const c = H.createContext({ YY: { M: require('../src/math.js') } }); H.loadScripts(c, ['visibility', 'engine']);
let shaderId = 0, programId = 0; const shaders = [], programs = [], events = []; const gl = { getExtension: () => null, isContextLost: () => false, VERTEX_SHADER: 1, FRAGMENT_SHADER: 2, COMPILE_STATUS: 3, LINK_STATUS: 4,
createShader(type) { const x = { id: ++shaderId, type, deleted: 0 }; shaders.push(x); return x; }, shaderSource(s, src) { s.source = src; },
compileShader() { events.push('compile'); }, getShaderParameter(s) { events.push('shader-status'); return s.id !== failCompile; }, getShaderInfoLog: () => 'compile failure', deleteShader(s) { s.deleted++; },
createProgram() { const p = { id: ++programId, deleted: 0, attached: new Set() }; programs.push(p); return p; }, attachShader(p, s) { p.attached.add(s); }, detachShader(p, s) { assert.equal(p.deleted, 0); p.attached.delete(s); },
linkProgram() { events.push('link'); }, getProgramParameter(p) { events.push('program-status'); return p.id !== failLink; }, getProgramInfoLog: () => 'link failure', deleteProgram(p) { assert.equal(p.attached.size, 0); p.deleted++; } };
const e = Object.create(c.YY.Engine.prototype); e.gl = gl; return { c, e, shaders, programs, events }; }
const resources = Y => { const source = H.readSrc('app-v29').match(/async function loadRenderResources\(next,onProgress,prepared\)\{[\s\S]*?\n\}/)[0]; const run = new Function('Y', source + ';return loadRenderResources;')(Y); return (next, ...args) => { next.loadScan1119 ??= async () => {}; next.waitForPrograms ??= async () => {}; return run(next, ...args); }; };
const deferred = () => { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; };
test('initial programs share identical stages, then release every temporary shader exactly once', () => { const { e, shaders, programs } = compiler(); e.compilePrograms(); assert.equal(e.materialPrograms, null);
const expectedPrograms = [...programNames.map(name => e[name].p), ...(e.coreMaterialPrograms ? [...e.coreMaterialPrograms.values()].map(x => x.p) : [])]; assert.deepEqual(expectedPrograms, programs);
const vertices = shaders.filter(s => s.type === e.gl.VERTEX_SHADER).length, fragments = shaders.filter(s => s.type === e.gl.FRAGMENT_SHADER).length;
assert.equal(shaders.length, vertices + fragments); assert.equal(e.shaderCache, null); assert.ok(e.membrane); assert.equal(fragments, expectedPrograms.length);
const course = ' if(iMeta.x==7.&&iMeta.y==0.&&aUV.y>2048.)vSurfaceUV=aUV-vec2(0.,4096.);\n'; const projection = shaders.filter(s => s.type === e.gl.VERTEX_SHADER && s.source.includes(course)); assert.equal(projection.length, 1);
assert.ok(shaders.some(s => s.type === e.gl.VERTEX_SHADER && s.source === projection[0].source.replace(course, ''))); assert.equal(new Set(shaders.map(s => s.type + '\0' + s.source)).size, shaders.length);
assert.ok(shaders.every(s => s.deleted === 1)); assert.ok(programs.every(p => !p.deleted && !p.attached.size));
e.program('dynamic vertex', 'dynamic fragment'); assert.equal(shaders.length, vertices + fragments + 2); assert.ok(shaders.every(s => s.deleted === 1)); });
test('compile and link failures release partial programs and shared stages without invalid detach calls', () => {
for (const [compile, link] of [[3, 0], [0, 3]]) { const { e, shaders, programs } = compiler(compile, link); assert.throws(() => e.compilePrograms(), /failure/); assert.equal(e.shaderCache, null); assert.ok(shaders.every(s => s.deleted === 1)); assert.ok(programs.every(p => p.deleted === 1)); }
});
test('instance metadata can compile before mesh upload, but readiness still requires every GPU buffer', async () => {
const { c, e } = compiler(); e.buckets = new Map([['mesh', { count: 1, detailWidth: 0, resource: { vertexCount: 3, indexType: 'uint16', vertexBuffer: null, indexBuffer: null } }]]);
e.visibilityCaches = new Map(); e.gl = { bindVertexArray() {} }; let compiled = 0; const original = e.compileBucket; e.compileBucket = function (bucket) { compiled++; return original.call(this, bucket); };
const data = new Float32Array(28), spatial = new Float32Array([0, 1, 0, 2, 1]); for (const i of [0, 5, 10, 15]) data[i] = 1; data[20] = 18; data[21] = 123;
const b = e.buckets.get('mesh'); e.preparedInstances({ key: 'mesh' }, data, spatial); assert.equal(compiled, 1); assert.equal(b.uniformId, 123);
await assert.rejects(() => e.finishPrepared(async () => {}), /Incomplete prepared scene bucket/); b.resource.vertexBuffer = {}; b.resource.indexBuffer = {}; await e.finishPrepared(async () => {});
assert.equal(compiled, 1); assert.equal(b.data, data); assert.equal(b.spatial, spatial); assert.throws(() => e.preparedInstances({ key: 'mesh' }, new Float32Array(1), spatial), /Incomplete/); assert.equal(b.data, data);
e.disposed = true; assert.throws(() => e.preparedInstances({ key: 'mesh' }, data, spatial), /interrupted/); });
test('all four startup branches gate readiness and settle before failure cleanup', async () => { for (const failed of [null, 'texture', 'scene', 'scan', 'programs']) {
const jobs = { texture: deferred(), scene: deferred(), scan: deferred(), programs: deferred() }, error = new Error(failed || 'unused'), events = [];
const load = resources({ SCENE_PACKAGE46: {}, SceneCache46: { load: () => jobs.scene.promise } }); let settled = false;
const ready = load({ loadMaterials: () => jobs.texture.promise, loadScan1119: () => jobs.scan.promise, waitForPrograms() { events.push('program-wait'); return jobs.programs.promise; } });
const checked = ready.then(() => { settled = true; assert.equal(failed, null); }, e => { settled = true; assert.equal(e, error); }); if (failed) jobs[failed].reject(error); const pending = Object.keys(jobs).filter(k => k !== failed);
for (const name of pending.slice(0, -1)) jobs[name].resolve({}); await new Promise(resolve => setImmediate(resolve)); assert.equal(settled, false); assert.deepEqual(events, ['program-wait']);
jobs[pending.at(-1)].resolve({}); await checked; assert.deepEqual(events, ['program-wait']); } });
test('texture and scene startup overlap, with readiness waiting for both', async () => { const texture = deferred(), scene = deferred(), calls = [], expected = { registry: new Map() };
const load = resources({ SCENE_PACKAGE46: {}, SceneCache46: { load() { calls.push('scene'); return scene.promise; } } });
let settled = false; const ready = load({ loadMaterials() { calls.push('texture'); return texture.promise; } }).then(x => { settled = true; return x; });
await Promise.resolve(); assert.deepEqual(calls, ['texture', 'scene']); scene.resolve(expected); await Promise.resolve(); assert.equal(settled, false); texture.resolve(); assert.equal(await ready, expected); });
test('failed startup waits for the other upload before allowing disposal', async () => { for (const failed of ['texture', 'scene']) { const texture = deferred(), scene = deferred(), error = new Error(failed); let settled = false;
const load = resources({ SCENE_PACKAGE46: {}, SceneCache46: { load: () => scene.promise } }), ready = load({ loadMaterials: () => texture.promise }); const checked = ready.catch(e => { settled = true; assert.equal(e, error); });
({ texture, scene })[failed].reject(error); await Promise.resolve(); await Promise.resolve(); assert.equal(settled, false);
({ texture, scene })[failed === 'texture' ? 'scene' : 'texture'].resolve({}); await checked; assert.equal(settled, true); } });
test('uncached scene construction remains available and propagates errors', async () => { const expected = {}, load = resources({ createMetricCampus: () => expected }); assert.equal(await load({ loadMaterials: async () => {} }), expected);
const fail = resources({ createMetricCampus() { throw new Error('scene failure'); } }); await assert.rejects(fail({ loadMaterials: async () => {} }), /scene failure/); });
test('initial program batch submits every link before synchronizing shader status', () => { const { e, events } = compiler(); e.compilePrograms(); const expected = programNames.length + (e.coreMaterialPrograms?.size || 0);
assert.equal(events.filter(x => x === 'link').length, expected);
assert.ok(events.lastIndexOf('link') < events.indexOf('shader-status')); assert.ok(events.lastIndexOf('shader-status') < events.indexOf('program-status')); assert.equal(e.programBatch, null); });
test('renderer construction failure opens the shared place in plan mode and releases its decoders', async () => {
const appSource = H.readSrc('app-v29'), text = appSource.match(/async function init\(recover=false\)\{[\s\S]*?\n\}/)[0], events = [], rootNode = { dataset: {} };
const Y = { SCENE_PACKAGE46: {}, SceneCache46: { warmup() { events.push('warmup'); return { dispose() { events.push('dispose'); } }; } }, Engine: class { constructor() { events.push('engine'); throw Error('GPU initialization failed'); } } };
vm.runInNewContext(H.readSrc('place-history'), { YY: Y, URL, URLSearchParams }); const browser = { location: new URL('https://campus.example/?place=184'), addEventListener: type => events.push(type) };
Y.placeAddress = Y.PlaceHistory.create(browser, (params, initial) => { assert.equal(rootNode.dataset.ready, 'plan-only'); assert.equal(initial, true); events.push('restore ' + params.get('place')); });
const helperStart = appSource.indexOf('/* Time-based orbit transitions.'), helperEnd = appSource.indexOf('/* Campus viewer */', helperStart); assert.ok(helperStart >= 0 && helperEnd > helperStart);
const panelFunctions = ['panelLayoutOffset', 'finishPanelOffset'].map(name => { const line = appSource.split('\n').find(s => s.startsWith('function ' + name + '(')); assert.ok(line); return line; }).join('\n');
rootNode.classList = { contains: () => true };
const run = new Function('Y', 'root', 'events', `let renderGeneration=0,ready=false;const YY={},qualityPreset='high',innerWidth=1440,canvas={},console={error(){}},$=()=>({hidden:true}),changeMode=mode=>events.push(mode);${appSource.slice(helperStart, helperEnd)};${panelFunctions};const panelOffset=new YY.PanelOffset(panelLayoutOffset());${text};return init(true);`);
await run(Y, rootNode, events); assert.deepEqual(events, ['warmup', 'engine', 'plan', 'popstate', 'restore 184', 'dispose']); assert.equal(rootNode.dataset.ready, 'plan-only'); });
test('deferred compilation issues links without blocking status queries and validates once', () => {
const { e, events, shaders } = compiler(); e.compilePrograms(true); const expected = programNames.length + (e.coreMaterialPrograms?.size || 0);
assert.equal(events.filter(x => x === 'link').length, expected); assert.equal(events.includes('shader-status'), false); assert.ok(shaders.every(s => s.deleted === 0)); e.finishPrograms(); e.finishPrograms();
assert.equal(events.filter(x => x === 'program-status').length, expected); assert.ok(shaders.every(s => s.deleted === 1)); });
test('deferred shader failures cannot pass readiness and cancelled stages release once', async () => { for (const [compile, link] of [[3, 0], [0, 3]]) { const { e, shaders, programs } = compiler(compile, link); e.compilePrograms(true);
const load = resources({ createMetricCampus: () => ({}) }); e.loadMaterials = async () => {}; e.loadScan1119 = async () => {};
await assert.rejects(load(e), /failure/); assert.ok(shaders.every(s => s.deleted === 1)); assert.ok(programs.every(p => p.deleted === 1)); }
const { e, shaders, events } = compiler(); e.compilePrograms(true); e.disposed = true; e.releaseProgramStages(); e.releaseProgramStages();
assert.ok(shaders.every(s => s.deleted === 1)); assert.throws(() => e.finishPrograms(), /interrupted/); assert.equal(events.includes('shader-status'), false); });
test('program readiness overlaps uploads but every completion order gates scene publication', async () => { for (const last of ['texture', 'scene', 'programs']) {
const jobs = { texture: deferred(), scene: deferred(), programs: deferred() }, events = [], expected = {}; let settled = false;
const load = resources({ SCENE_PACKAGE46: {}, SceneCache46: { load() { events.push('scene'); return jobs.scene.promise; } } });
const ready = load({ loadMaterials() { events.push('texture'); return jobs.texture.promise; }, waitForPrograms() { events.push('program-wait'); return jobs.programs.promise; } }).then(value => { settled = true; return value; });
await Promise.resolve(); assert.deepEqual(events, ['texture', 'program-wait', 'scene']); for (const name of Object.keys(jobs)) if (name !== last) jobs[name].resolve(expected);
await new Promise(resolve => setImmediate(resolve)); assert.equal(settled, false); jobs[last].resolve(expected); assert.equal(await ready, expected); assert.equal(settled, true); } });
test('a context recovery applies the walking bookmark on the first published scene only', async () => {
const app = H.readSrc('app-v29'), init = app.match(/async function init\(recover=false\)\{[\s\S]*?\n\}/)[0], visits = [], noop = () => {}; const context = vm.createContext({
Y: { Engine: class { resize() {} compilePrograms() {} dispose() {} }, Pedestrians46: { create: () => ({}) } },
document: { getElementById: () => null }, root: { dataset: {} }, state: {}, window: {}, D: { features: [] }, canvas: {}, campus: undefined,
qualityPreset: 'high', innerWidth: 864, innerHeight: 678, renderGeneration: 0, frameRequest: 0, orbit: {}, planView: {}, developmentReferences: false, URLSearchParams,
location: { search: '?place=195&walk=inscription' }, by: new Map([[195, { properties: { kind: 'building', pickId: 195 } }]]), selected: 0,
openPlaceWalk: (_id, visit) => visits.push(visit), select: id => visits.push(id), landmarkApproach: (id, close) => ({ id, close }), enterFirstPerson: (_, p) => visits.push(p.close ? 'inscription' : 'stairs'),
finishPanelOffset: noop, syncHighCPUControl: noop, fitRegion: noop, changeMode: noop, loadRenderResources: async () => ({ trees: [] }), cancelAnimationFrame: noop, requestAnimationFrame: noop, tick: noop, $: () => ({}), console: { error: e => { throw e; } }
}); vm.runInContext(app.slice(app.indexOf('function restorePlaceAddress('), app.indexOf('Y.placeAddress=Y.PlaceHistory.create(')), context);
context.Y.placeAddress = { start: () => context.restorePlaceAddress(new URLSearchParams(context.location.search), true) }; vm.runInContext(init, context); await context.init(true);
assert.equal(context.root.dataset.ready, 'true'); assert.deepEqual(visits, [195, 'inscription']); assert.equal(context.window.Yanyuan.version, 'development'); await context.init(true); assert.deepEqual(visits, [195, 'inscription']); });
const walkLoaderSource = H.readSrc('walk-support'); function walkingPacketHarness(protocol, gzip, options = {}) { const { createHash, webcrypto } = crypto, packet = JSON.stringify({ version: 2, tiles: [[7, { indexCount: 12 }]] });
const YY = { walkSupportFiles: { gzip: 'test.json.gz', script: 'test.js', sha256: createHash('sha256').update(packet).digest('hex') }, CampusTerrain: { registerDecks(value) { results.push(JSON.stringify(value)); } } };
const requests = [], results = [], scripts = [];
const env = vm.createContext({ YY, URL, crypto: webcrypto, DecompressionStream, TextDecoder, Uint8Array, Response, location: { protocol }, fetch: async url => { requests.push(String(url)); return new Response(gzip(packet)); }, document: { baseURI: 'file:///index.html', currentScript: { src: protocol + '//campus.example/assets/app.js' }, createElement: () => ({ remove() {} }), head: { append(s) { scripts.push(s.src); if (options.failOnce && scripts.length === 1) s.onerror(); else { YY.walkSupportPacket = JSON.parse(packet); s.onload(); } } } } });
vm.runInContext(walkLoaderSource, env); return { YY, packet, results, requests, scripts }; }
test('HTTP navigation support verifies the original bytes, shares pending reads and survives renderer recovery', async () => { const { gzipSync } = require('node:zlib'), h = walkingPacketHarness('https:', gzipSync);
const first = h.YY.loadWalkSupport(); assert.equal(first, h.YY.loadWalkSupport()); await first; await h.YY.loadWalkSupport();
assert.deepEqual(h.results, [h.packet]); assert.deepEqual(h.requests, ['https://campus.example/assets/test.json.gz']); assert.deepEqual(h.scripts, []); });
test('a different compressed packet uses the original walking file before enabling navigation', async () => { const { gzipSync } = require('node:zlib'), h = walkingPacketHarness('http:', () => gzipSync('{"version":2,"tiles":[]}'));
await h.YY.loadWalkSupport(); assert.deepEqual(h.results, [h.packet]); assert.equal(h.scripts.length, 1); assert.equal(h.YY.walkSupportPacket, undefined); });
test('file-origin walking uses the local script, can retry and never requests the network', async () => { const h = walkingPacketHarness('file:', () => { throw Error('Unexpected network read'); }, { failOnce: true });
await assert.rejects(h.YY.loadWalkSupport(), /unavailable/); assert.deepEqual(h.results, []); await h.YY.loadWalkSupport(); assert.deepEqual(h.results, [h.packet]); assert.deepEqual(h.requests, []); assert.equal(h.scripts.length, 2); });
test('prepared rendering overlaps the walk packet and waits for it before exposing the finished scene', async () => { const gate = deferred(), scene = { registry: new Map() }; let started = false, ready = false;
const load = resources({ loadWalkSupport: () => gate.promise, SCENE_PACKAGE46: {}, SceneCache46: { load() { started = true; return scene; } } });
const finished = load({ loadMaterials: async () => {} }).then(value => { ready = true; return value; }); await Promise.resolve(); assert.equal(started, true); assert.equal(ready, false); gate.resolve(); assert.equal(await finished, scene);
});
test('procedural construction receives the registered walking surfaces before it creates the campus', async () => { const gate = deferred(); let called = false;
const load = resources({ loadWalkSupport: () => gate.promise, createMetricCampus() { called = true; return 42; } }); const finished = load({ loadMaterials: async () => {} }); await Promise.resolve(); assert.equal(called, false);
gate.resolve(); assert.equal(await finished, 42); }); }
