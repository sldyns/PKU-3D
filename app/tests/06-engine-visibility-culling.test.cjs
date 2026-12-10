'use strict';
const { test, assert, fs, path, vm, crypto, zlib, ...H } = require('./helpers/vm-harness.cjs');
// --- optical-crowns ---
{ const scene = path.join(H.APP, 'assets/runtime-v46/scene'); const manifest = H.readJSON('assets/runtime-v46/scene/relief-effective.json'), chunks = new Map(); function data(ref, Type = Float32Array) { if (!chunks.has(ref.chunk)) {
const spec = manifest.chunks[ref.chunk], compressed = zlib.gunzipSync(fs.readFileSync(path.join(scene, spec.file))); let buffer = compressed; if (spec.shuffle) { buffer = Buffer.allocUnsafe(compressed.length); let at = 0;
for (let channel = 0; channel < spec.shuffle; channel++) for (let k = channel; k < buffer.length; k += spec.shuffle) buffer[k] = compressed[at++]; }
chunks.set(ref.chunk, buffer); }
const b = chunks.get(ref.chunk); return new Type(b.buffer, b.byteOffset + ref.offset, ref.length * 4 / Type.BYTES_PER_ELEMENT); }
const { ctx: ocCtx } = H.loadIndexChain({ until: 'src/scene-v29.js' }); H.loadScripts(ocCtx, ['m2c1-runtime-landmarks', 'm2c1-runtime-site', 'optical-crown-data', 'optical-stems', 'optical-crowns']);
const Y = ocCtx.YY, opt = Y.OpticalCrowns, spec = Y.OpticalCrownData; function glMock() { return { ARRAY_BUFFER: 1, ELEMENT_ARRAY_BUFFER: 2, STATIC_DRAW: 3, BUFFER_SIZE: 4, deleted: [], vaos: [], bound: {}, active: {}, creates: 0,
createBuffer() { this.creates++; return this.creates === this.failCreate ? null : {}; }, bindVertexArray(vao) { this.active = vao; },
bindBuffer(target, b) { this.bound[target] = b; if (this.active && target === 2) this.active.element = b; }, bufferData(target, v) { if (target === this.failUpload) throw Error('upload failed'); this.bound[target].data = v; },
getBufferParameter(target) { return this.shortSize ? 0 : this.bound[target].data.byteLength; }, deleteBuffer(b) { this.deleted.push(b); }, deleteVertexArray(v) { this.vaos.push(v); } }; }
const engine = () => ({ gl: glMock(), buckets: new Map(), canvas: { width: 1440, height: 1000 }, visibilityCaches: new Map(), qualityPreset: 'high' }); function bucket(e, key) {
const b = manifest.buckets.find(x => x.key === key), r = { ...manifest.meshes[b.mesh], vertexBuffer: { original: true }, indexBuffer: { original: true } };
const original = data(b.data), out = { qualityKey: key, resource: r, count: b.count, data: original, materials: new Set([original[20]]), passes: new Map() }; opt.vertices(e, r, data(r.buffer));
if (r.indices) opt.indices(e, r, data(r.indices, r.indexType === 'uint16' ? Uint16Array : Uint32Array)); e.buckets.set(key, out); opt.waterInstances(e, key, out); Y.OpticalStems.instances(e, key, out); return out; }
function setup() { const e = engine(); for (const key of Object.keys(spec.waterDraws)) bucket(e, key); const b = bucket(e, 'tree46-broad-0-light'); e.preparedInstanceCount = e.buckets.size;
const available = new Set(), s = Buffer.from(spec.sites, 'base64'); for (let i = 0; i < s.length; i += 36) available.add(s.readUInt32LE(i));
const i = Array.from({ length: b.count }, (_, k) => k * 28).find(i => available.has(b.data[i + 21])); assert.notEqual(i, undefined);
const row = b.data.slice(i, i + 28), state = { season: 1, selected: 0 }, vp = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1000];
const run = (changes = {}, target = b, source = row) => opt.partition(e, target, { slot: 0, state, vp, lodEye: [row[12], 650, row[14]], ...changes }, { data: source, used: 0 }, source.length / 28); return { e, b, row, state, run }; }
test('36 physical original leaf meshes have exact source sheets and valid independent EBO ranges', () => { const e = engine(); assert.equal(Object.keys(spec.models).length, 36); for (const model of Object.values(spec.models)) {
const b = bucket(e, model.key), r = b.resource, derived = r.opticalCrowns; assert.ok(r.opticalIndexMatches); assert.ok(derived); const native = data(r.buffer), codes = Buffer.from(model.levels, 'base64'), cards = model.unique / 4;
for (const [tier, view] of derived.ranges.entries()) { assert.ok(view.vertexCount < r.vertexCount && view.vertexCount > 0); const first = view.vertexByteOffset / 32, iv = view.indexByteOffset / 2; let retained = 0;
for (let sheet = 0; sheet < cards; sheet++) if (codes[tier * cards + sheet]) { for (let corner = 0; corner < 4; corner++) { const from = (sheet * 4 + corner) * 8, to = (first + retained * 4 + corner) * 8;
for (let lane = 3; lane < 8; lane++) assert.equal(view.vertexBuffer.data[to + lane], native[from + lane]); }
const k = iv + retained * 6; assert.deepEqual(Array.from(view.indexBuffer.data.slice(k, k + 6)), [0, 1, 2, 0, 2, 3].map(j => retained * 4 + j)); retained++; }
assert.equal(view.vertexCount, retained * 6); } } });
test('actual signed water shapes and roots allow only distant High ordinary primary colour', () => { const { e, b, row, run, state } = setup(), derived = run();
assert.ok(derived && derived[0].b.opticalCrown); assert.equal(Object.getPrototypeOf(derived[0].b), b);
for (const sc of [{ season: 3 }, { firstPerson: true }, { selected: row[21] }, { isolate: row[21] }, { explode: 1 }, { detailLOD: false }, { vegetation: false }, { inspectionMask: { objectId: 9 } }, { distantDetail: true }]) assert.equal(run({ state: { ...state, ...sc } }), null);
for (const slot of [1, 2, 3]) assert.equal(run({ slot }), null); for (const eye of [[row[12], 60, row[14]], [row[12], 90, row[14]]]) assert.equal(run({ lodEye: eye }), null);
assert.equal(run({ vp: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 180] }), null); e.opticalPicking = true; assert.equal(run(), null); e.opticalPicking = false;
e.qualityPreset = 'balanced'; assert.equal(run(), null); e.qualityPreset = 'high'; for (const index of [0, 2, 5, 12, 13, 14, 20, 21]) { const changed = row.slice(); changed[index] += .5; assert.equal(run({}, b, changed), null); }
const unregistered = { ...b }; assert.equal(run({}, unregistered), null); e.buckets.set(b.qualityKey, unregistered);
const other = run({}, unregistered)[0].b; assert.equal(Object.getPrototypeOf(other), unregistered); assert.notEqual(other, derived[0].b);
const vao = {}; other.passes.set(0, { vao }); e.visibilityCaches.set(0, {}); opt.release(e, b.resource); assert.equal(e.visibilityCaches.size, 0); assert.deepEqual(e.gl.vaos, [vao]); assert.ok(b.resource.vertexBuffer.original); });
test('water and source drift fail closed independently of unrelated changes', () => { const { e, b, run } = setup(); assert.ok(run()); const original = Y.CAMPUS.features; try {
Y.CAMPUS.features = [...original, { properties: { kind: 'building', id: 'future-building' } }]; assert.ok(run()); const wi = original.findIndex(f => f.properties.kind === 'water'), water = structuredClone(original[wi]);
const ring = water.geometry.type === 'Polygon' ? water.geometry.coordinates[0] : water.geometry.coordinates[0][0]; ring[0][0] += .005; Y.CAMPUS.features = original.map((f, i) => i === wi ? water : f); assert.equal(run(), null);
Y.CAMPUS.features = [...original, { ...water, properties: { ...water.properties, id: 'future-water' } }]; assert.equal(run(), null); } finally { Y.CAMPUS.features = original; }
assert.ok(run()); const key = 'alumni-spring-water', w = e.buckets.get(key), old = w.data; w.data = old.slice(); w.data[12] += .02; opt.waterInstances(e, key, w); assert.equal(run(), null);
w.data = old; opt.waterInstances(e, key, w); assert.ok(run()); const originalVerts = data(w.resource.buffer), replacement = originalVerts.slice(); replacement[0] += .03;
opt.vertices(e, w.resource, replacement); assert.equal(run(), null); opt.vertices(e, w.resource, originalVerts); assert.ok(run()); const extra = { ...w }; opt.waterInstances(e, 'future-draw', extra); assert.equal(run(), null);
extra.materials = new Set([1]); opt.waterInstances(e, 'future-draw', extra); assert.ok(run()); opt.indices(e, b.resource, new Uint16Array(b.resource.vertexCount)); assert.equal(run(), null); assert.ok(b.resource.indexBuffer.original); });
test('optional GPU resource staging leaves original buffers and preceding VAO intact on allocation and upload failures', () => { const e = engine(), b = bucket(e, 'tree46-broad-0-light'), r = b.resource, source = data(r.buffer);
for (const config of [{ failCreate: 1 }, { failCreate: 2 }, { failUpload: 1 }, { failUpload: 2 }, { shortSize: true }]) {
opt.release(e, r); const gl = e.gl = Object.assign(glMock(), config), native = { element: r.indexBuffer }; gl.active = native; opt.vertices(e, r, source); assert.ok(!r.opticalCrowns); assert.equal(native.element, r.indexBuffer);
assert.ok(!gl.deleted.includes(r.indexBuffer) && !gl.deleted.includes(r.vertexBuffer)); assert.equal(gl.deleted.length, config.failCreate ? 1 : 2); }
e.gl = glMock(); opt.vertices(e, r, source); assert.ok(r.opticalCrowns); const altered = source.slice(); altered[4] += .01; opt.vertices(e, r, altered); assert.ok(!r.opticalCrowns); });
test('page208 water geometry publishes both real source streams after successful page upload', () => {
const source = H.readSrc('engine'), start = source.indexOf('function releaseIndices208(p)'), end = source.indexOf('P.finishPrepared=', start); assert.ok(start >= 0 && end > start);
const ordinary = [], seen = [], P = {}, gl = glMock(), eng = { gl }, yStub = { OpticalCrowns: { vertices(e, r, v) { assert.equal(e, eng); assert.ok(r.vertexBuffer); seen.push(['v', v]); },
indices(e, r, v) { assert.equal(e, eng); assert.ok(r.indexBuffer); seen.push(['i', v]); } } };
vm.runInNewContext(source.slice(start, end), { P, Y: yStub, Float32Array, Uint16Array, vertices: { call() { ordinary.push('v'); } }, indices: { call() { ordinary.push('i'); } } });
const member = { originalIndexed208: true, uniqueVertexCount: 4, vertexCount: 6, pageMember208: 0, pageVertexBase208: 0, indexByteOffset208: 0, buffer: { length: 32, offset: 0 } };
const page = { members: [member], vertexBytes: 128, indexBytes: 12, indexRemaining208: 1, vertexSeen: [false], indexSeen: [false] }; member.page208 = page; eng.meshResources = [member];
const v = new Float32Array(32), i = Uint16Array.of(0, 1, 2, 0, 2, 3); P.preparedVertices.call(eng, 0, v); P.preparedIndices.call(eng, 0, i); assert.deepEqual(seen, [['v', v], ['i', i]]); assert.deepEqual(ordinary, []);
assert.throws(() => P.preparedVertices.call(eng, 0, v)); assert.equal(seen.length, 2); eng.meshResources = [{}]; P.preparedVertices.call(eng, 0, v); P.preparedIndices.call(eng, 0, i);
assert.deepEqual(ordinary, ['v', 'i']); assert.equal(seen.length, 2); });
test('18 native stem EBOs preserve collars and caps and match the calibrated rim-section bytes', () => { const e = engine(), hash = crypto.createHash('sha256');
const rows = manifest.buckets.filter(b => /^tree46-(broad|spreading|upright)-[0-5]-wood$/.test(b.key)).sort((a, b) => a.key < b.key ? -1 : 1); assert.equal(rows.length, 18); let triangles = 0; for (const source of rows) {
const r = bucket(e, source.key).resource, s = r.opticalStems; assert.ok(s?.vertexReady && s.indices); const out = s.indices.data, original = data(r.indices, Uint16Array);
assert.equal(Object.getPrototypeOf(s.ranges[0]), r); assert.equal(s.ranges[0].vertexBuffer, r.vertexBuffer);
assert.equal(s.ranges[0].indexBuffer, s.indices); assert.deepEqual(Array.from(out.subarray(0, 750)), Array.from(original.subarray(0, 750))); const vertices = data(r.buffer);
for (const index of original.subarray(750, r.vertexCount)) assert.ok(vertices[8 * index + 6] <= .5); for (let j = 0; j < 28; j++) { const start = 750 + j * 42 + 24, native = 750 + j * 66 + 48;
assert.deepEqual(Array.from(out.subarray(start, start + 18)), Array.from(original.subarray(native, native + 18))); }
triangles += out.length / 3; hash.update(Buffer.from(out.buffer, out.byteOffset, out.byteLength)); }
assert.equal(triangles, 18420); assert.equal(hash.digest('hex'), '9b888c965b4ff38aa708acf9e55155eb0cfabad591f457103e307fcc767c938a');
const willow = bucket(e, manifest.buckets.find(b => b.key.includes('willow') && b.key.endsWith('-wood')).key); assert.ok(!willow.resource.opticalStems); });
test('frontage trees stay native and every original signed stem keeps its own draw', () => { const { e } = setup(), sites = new Map(), bytes = Buffer.from(spec.sites, 'base64');
for (let at = 0; at < bytes.length; at += 36) sites.set(bytes.readUInt32LE(at), Array.from({ length: 8 }, (_, i) => bytes.readFloatLE(at + 4 + 4 * i))); const frontage = new Set();
for (const side of ['northeast', 'southeast']) for (const tree of H.readJSON(`data/${side}-frontage-trees.json`).trees) frontage.add(tree.id);
const groups = ['broad-0', 'broad-2', 'upright-0', 'upright-1', 'upright-3', 'upright-4', 'upright-5'].map(form => bucket(e, 'tree46-' + form + '-wood')); e.preparedInstanceCount = e.buckets.size;
const context = { slot: 0, state: { season: 1, selected: 0 }, vp: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 2000], lodEye: [0, 900, 0] };
const nativeFrontage = new Set(), gardenLimewash = new Set([800706, 850426]); let signedCount = 0, originalCount = 0; for (const b of groups) { assert.ok(b.stemOwners); originalCount += b.stemOwners.size;
const stream = { used: 0, data: b.data.slice() }, parts = opt.partition(e, b, context, stream, b.count); assert.ok(parts); let at = 0; for (const part of parts) for (let i = 0; i < part.count; i++, at += 28) {
const id = stream.data[at + 21], site = sites.get(id); const originalSite = !!site && [12, 13, 14, 0, 2, 5, 8, 10].every((j, k) => stream.data[at + j] === site[k]); const painted = gardenLimewash.has(id) && stream.data[at + 22] === 6;
assert.equal(part.b !== b, originalSite && !painted, String(id)); if (originalSite && !painted) signedCount++; if (frontage.has(id)) { assert.ok(!b.stemOwners.has(id)); assert.equal(part.b, b); nativeFrontage.add(id); } }
assert.equal(at, stream.data.length); }
assert.ok(signedCount > 0); assert.equal(originalCount, 619); if (groups.reduce((sum, b) => sum + b.count, 0) > originalCount) assert.deepEqual(nativeFrontage, frontage);
const b = groups.find(b => b.qualityKey === 'tree46-upright-0-wood'), original = []; for (let i = 0; i < b.data.length; i += 28) if (!frontage.has(b.data[i + 21]) && b.data[i + 21] !== 839280) original.push(b.data.slice(i, i + 28));
const publish = rows => { b.count = rows.length; b.data = new Float32Array(28 * b.count); rows.forEach((row, i) => b.data.set(row, i * 28)); Y.OpticalStems.instances(e, b.qualityKey, b); return b.stemOwners; };
const owners = publish(original); assert.ok(owners); const additions = [871005, 871008].map(id => { const row = original[0].slice(); row[21] = id; return row; });
const inserted = [...original.slice(0, 70), ...additions, ...original.slice(70)]; assert.deepEqual(publish(inserted), owners); assert.equal(publish([...original, ...additions]), null);
assert.equal(publish([...original.slice(0, 70), additions[0], additions[0], ...original.slice(70)]), null); const changed = inserted.slice(); [changed[0], changed[1]] = [changed[1], changed[0]];
assert.equal(publish(changed), null); assert.deepEqual(publish(original), owners); });
test('surveyed street stems stay native without disabling the original aerial stem draw', () => { const e = engine(); for (const [form, id] of [['upright-0', 839280], ['upright-1', 839281], ['upright-2', 839282], ['broad-3', 839283]]) {
const key = 'tree46-' + form + '-wood', b = bucket(e, key); assert.ok(b.stemOwners); const owners = b.stemOwners; assert.ok(!owners.has(id)); const tail = b.data.slice(-28); tail[21] = id;
const previous = b.data[b.data.length - 7] === id ? b.data.slice(0, -28) : b.data; const publish = rows => { b.data = Float32Array.from(rows); b.count = b.data.length / 28; Y.OpticalStems.instances(e, key, b); return b.stemOwners; };
assert.deepEqual(publish(previous), owners); assert.deepEqual(publish([...previous, ...tail]), owners); assert.equal(publish([...previous, ...tail, ...tail]), null); tail[21] = 839299; assert.equal(publish([...previous, ...tail]), null); }
});
test('stems share actual signed water, original tree matrices and colour-pass protection', () => { const { e } = setup(), available = new Set(), signed = Buffer.from(spec.sites, 'base64');
for (let i = 0; i < signed.length; i += 36) available.add(signed.readUInt32LE(i)); const b = bucket(e, 'tree46-broad-0-wood'); e.preparedInstanceCount = e.buckets.size;
const find = signedRoot => Array.from({ length: b.count }, (_, k) => k * 28).find(i => available.has(b.data[i + 21]) === signedRoot); const i = find(true), j = find(false); assert.ok(i !== undefined && j !== undefined);
const row = b.data.slice(i, i + 28), protectedRow = b.data.slice(j, j + 28), vp = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1000]; const context = { slot: 0, state: { season: 1, selected: 0 }, vp, lodEye: [row[12], 650, row[14]] };
const run = (changes = {}, source = row) => opt.partition(e, b, { ...context, ...changes }, { used: 0, data: source.slice() }, source.length / 28);
assert.equal(run()[0].b.resource, b.resource.opticalStems.ranges[0]); assert.equal(run({}, protectedRow), null); for (const slot of [1, 2, 3]) assert.equal(run({ slot }), null);
for (const st of [{ season: 3 }, { firstPerson: true }, { selected: row[21] }, { isolate: row[21] }, { explode: 1 }, { detailLOD: false }, { vegetation: false }, { distantDetail: true }, { inspectionMask: { objectId: 9 } }]) assert.equal(run({ state: { ...context.state, ...st } }), null);
for (const eye of [[row[12], 65, row[14]], [row[12], 100, row[14]]]) assert.equal(run({ lodEye: eye }), null); assert.equal(run({ vp: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 150] }), null);
for (const k of [0, 2, 5, 8, 10, 12, 13, 14, 20, 21, 22]) { const changed = row.slice(); changed[k] += .25; assert.equal(run({}, changed), null); }
e.opticalPicking = true; assert.equal(run(), null); e.opticalPicking = false; e.qualityPreset = 'medium'; assert.equal(run(), null); e.qualityPreset = 'high';
const other = bucket(e, 'tree46-spreading-1-wood'); e.preparedInstanceCount = e.buckets.size; const outsider = Array.from({ length: other.count }, (_, k) => 28 * k).find(i => available.has(other.data[i + 21]));
assert.ok(outsider !== undefined); assert.equal(run({}, other.data.slice(outsider, outsider + 28)), null); const original = b.data; b.data = original.slice(); b.data[21] = original[49];
Y.OpticalStems.instances(e, b.qualityKey, b); assert.equal(run(), null); b.data = original; Y.OpticalStems.instances(e, b.qualityKey, b); assert.ok(run());
const w = e.buckets.get('alumni-spring-water'); w.resource.opticalWaterVertices = false; assert.equal(run(), null); });
test('stem republication, failed allocations and context recreation fall back to native buffers', () => { const { e } = setup(), b = bucket(e, 'tree46-broad-0-wood'), r = b.resource, gl = e.gl;
const v = data(r.buffer), ix = data(r.indices, Uint16Array), stem = Y.OpticalStems, first = r.opticalStems.indices; const vao = {}; r.opticalStems.byBucket.set(b, [{ passes: new Map([[0, { vao }]]) }]); e.visibilityCaches.set(0, {});
const wrong = v.slice(); wrong[4] += .01; opt.vertices(e, r, wrong); assert.ok(!r.opticalStems.vertexReady); assert.equal(e.visibilityCaches.size, 0); assert.ok(gl.vaos.includes(vao)); assert.equal(r.opticalStems.indices, first);
opt.vertices(e, r, v); assert.ok(r.opticalStems.vertexReady); for (const k of [0, 750, 1967, ix.length - 1]) { const changed = ix.slice(); changed[k] ^= 1; opt.indices(e, r, changed); assert.ok(!r.opticalStems.indices);
assert.ok(r.vertexBuffer.original && r.indexBuffer.original); opt.indices(e, r, ix); assert.ok(r.opticalStems.indices); }
for (const fail of [{ failCreate: 1 }, { failUpload: 2 }, { shortSize: true }]) { stem.release(e, r); const fresh = e.gl = Object.assign(glMock(), fail), native = { element: r.indexBuffer }; fresh.bindVertexArray(native);
opt.indices(e, r, ix); opt.vertices(e, r, v); assert.ok(!r.opticalStems.indices); assert.equal(native.element, r.indexBuffer); assert.ok(!fresh.deleted.includes(r.vertexBuffer) && !fresh.deleted.includes(r.indexBuffer));
assert.equal(fresh.deleted.length, fail.failCreate ? 0 : 1); }
stem.release(e, r); assert.equal(r.opticalStems, null); const restored = e.gl = glMock(); opt.indices(e, r, ix); assert.ok(!r.opticalStems.vertexReady); const rebuilt = r.opticalStems.indices; assert.ok(rebuilt && rebuilt !== first);
opt.vertices(e, r, v); assert.ok(r.opticalStems.vertexReady); stem.release(e, r); assert.deepEqual(restored.deleted, [rebuilt]); assert.equal(r.opticalStems, null);
assert.ok(!gl.deleted.includes(r.vertexBuffer) && !gl.deleted.includes(r.indexBuffer)); });
test('Engine disposal deletes alternate GPU objects once alongside their native resources', () => { const src = H.readSrc('engine'), start = src.indexOf(' dispose(){'); const end = src.indexOf(' add(key,geometry', start);
assert.ok(start >= 0 && end > start); const dispose = vm.runInNewContext('({' + src.slice(start, end) + '}).dispose', { Y, Core: { VisibilityPlanner: { pickR5Publication() {} } } });
const e = engine(), b = bucket(e, 'tree46-broad-0-wood'), r = b.resource, s = r.opticalStems, vao = {}, eb = s.indices; s.byBucket.set(b, [{ passes: new Map([[0, { vao }]]) }]);
Object.assign(e, { meshResources: [r], releaseProgramStages() {}, releaseMaterialPrograms() {}, disposeTarget() {}, invalidateBucketIndex() {} }); dispose.call(e); dispose.call(e);
for (const buffer of [eb, r.indexBuffer, r.vertexBuffer]) assert.equal(e.gl.deleted.filter(v => v === buffer).length, 1); assert.equal(e.gl.vaos.filter(v => v === vao).length, 1); assert.equal(r.opticalStems, null); }); }
// --- pick-range-cull ---
{ const hash = x => crypto.createHash('sha256').update(x).digest('hex'); function fixture({ supported = true } = {}) { const idle = new Map(); let next = 0; const context = vm.createContext({
YY: { M: require('../src/math.js') }, performance, TextEncoder, crypto: crypto.webcrypto, isSecureContext: true,
navigator: { userAgentData: { getHighEntropyValues: async () => ({ fullVersionList: [{ brand: 'Google Chrome', version: '1.2.3.4' }] }) } },
requestIdleCallback(fn) { idle.set(++next, fn); return next; }, cancelIdleCallback(id) { idle.delete(id); } }); H.loadScripts(context, ['engine']); const Y = context.YY, VP = Y.YanyuanCore.VisibilityPlanner;
Y.testPick = { qualify: VP.pickR5Qualify, begin: VP.pickR5Begin, end: VP.pickR5End, skip: VP.pickR5ShouldSkip };
const C = vm.runInContext('({Float32Array,Map})', context), backend = { browserVersion: '1.2.3.4', renderer: 'fixture renderer', vendor: 'fixture vendor', version: 'fixture WebGL 2', shadingLanguage: 'fixture GLSL' }, target = { w: 100, h: 100, f: {}, tex: {}, depth: {} };
const constants = ['VERTEX_SHADER', 'FRAGMENT_SHADER', 'COMPILE_STATUS', 'LINK_STATUS', 'HIGH_FLOAT', 'UNMASKED_RENDERER_WEBGL', 'UNMASKED_VENDOR_WEBGL', 'VERSION', 'SHADING_LANGUAGE_VERSION', 'SUBPIXEL_BITS', 'DRAW_FRAMEBUFFER_BINDING', 'DRAW_FRAMEBUFFER', 'FRAMEBUFFER_COMPLETE', 'SAMPLES', 'COLOR_ATTACHMENT0', 'DEPTH_ATTACHMENT', 'FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE', 'FRAMEBUFFER_ATTACHMENT_OBJECT_NAME', 'TEXTURE', 'RENDERBUFFER', 'ARRAY_BUFFER', 'STATIC_DRAW'];
const gl = Object.fromEntries(constants.map((k, i) => [k, i + 1]));
Object.assign(gl, { getExtension: () => gl, isContextLost: () => false, getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }), getParameter: k => ({ [gl.UNMASKED_RENDERER_WEBGL]: supported ? backend.renderer : 'unsupported renderer', [gl.UNMASKED_VENDOR_WEBGL]: backend.vendor, [gl.VERSION]: backend.version, [gl.SHADING_LANGUAGE_VERSION]: backend.shadingLanguage, [gl.SUBPIXEL_BITS]: 4, [gl.SAMPLES]: 0 }[k] ?? null), getProgramParameter: () => true, getShaderParameter: () => true, createShader: () => ({}), shaderSource() {}, compileShader() {}, createProgram: () => ({}), attachShader() {}, detachShader() {}, deleteShader() {}, linkProgram() {}, createBuffer: () => ({}), bindBuffer() {}, bufferData() {}, bindVertexArray() {}, bindFramebuffer() {}, checkFramebufferStatus: () => gl.FRAMEBUFFER_COMPLETE, getFramebufferAttachmentParameter: (_, attachment, key) => key === gl.FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE ? (attachment === gl.DEPTH_ATTACHMENT ? gl.RENDERBUFFER : gl.TEXTURE) : (attachment === gl.DEPTH_ATTACHMENT ? target.depth : target.tex) });
const mesh = { hash: 'b'.repeat(64), vertexCount: 3, uniqueVertexCount: 3, indexType: null, buffer: { chunk: 0, offset: 0, length: 24 }, ranges: [[0, 3, -.125, -.125, .125, .125, .125, .125]] };
const manifest = { version: 3, normalTransformFormat194: 2, sourceHash: 'a'.repeat(64), stats: {}, meshes: [mesh], buckets: [], chunks: [{ sha256: 'c'.repeat(64), rawBytes: 96 }] };
const descriptor = { sourceHash: manifest.sourceHash, chunks: [{ index: 0, sha256: manifest.chunks[0].sha256, rawBytes: 96 }], meshes: [{ meshIndex: 0, hash: mesh.hash, vertexCount: 3, uniqueVertexCount: 3, indexType: null, buffer: mesh.buffer, indices: null, ranges: mesh.ranges }] };
Y.SCENE_PACKAGE46 = manifest;
Y.PICK_RANGE_CULL = { version: 1, sourceHash: manifest.sourceHash, chunkCount: 1, backend, shaders: { vertex: hash('fixture vertex'), fragment: hash('fixture fragment') }, meshIndices: [0], descriptorSHA256: hash(JSON.stringify(descriptor)) };
const e = Object.assign(Object.create(Y.Engine.prototype), { gl, stats: {}, programsReady: true, visibilityCaches: new C.Map(), buckets: new C.Map(), meshResources: [], pickTarget: target, state: { selected: 0, isolate: 0, explode: 0 } });
e.main = e.program('fixture vertex', 'fixture fragment'); const publish = async () => { e.beginPrepared(manifest); e.preparedVertices(0, new C.Float32Array(24)); await e.finishPrepared(async () => {}); e.preparedSceneComplete(manifest); };
const settle = async promise => { let done = false; promise.then(() => done = true, () => done = true); for (let i = 0; !done && i < 1000; i++) { for (const [id, fn] of [...idle]) { idle.delete(id); fn({ timeRemaining: () => 8 }); } await new Promise(setImmediate); } assert.ok(done, 'finite qualification settled'); return promise; };
const qualify = async () => settle(Y.testPick.qualify(e)); const classify = () => { const data = new C.Float32Array(28); data[0] = data[5] = data[10] = data[15] = 1;
const vp = new C.Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); e.vp = vp; e.main.values = { uPass: 1, uVP: vp }; e.instanceStreams = new C.Map([[0, { data: data.slice(), used: 28 }]]);
const b = { count: 1, data, resource: e.meshResources[0] }, record = { count: 1, offset: 0 }, ranges = [[0, 3]], cache = { items: [{ b, record, ranges }] }; const previous = Y.testPick.begin(e, target, 99, 50);
try { return Y.testPick.skip(e, e.main, vp, cache, b, record, ranges, 0, 3); } finally { Y.testPick.end(e, previous); } }; return { e, Y, mesh, manifest, idle, publish, qualify, settle, classify, C }; }
test('qualified tiny scene skips only proven noncontributing range and retains off switch', async () => { const f = fixture(); await f.publish(); assert.equal(f.e.pickCullStatus().enabled, false); assert.equal(f.idle.size, 0);
assert.ok(await f.qualify()); assert.equal(f.e.pickCullStatus().certifiedMeshes, 1); assert.equal(f.classify(), true); f.e.state.pickRangeCull = false; assert.equal(f.classify(), false); });
test('public range mutation cannot contaminate the private certified snapshot', async () => { const f = fixture(); await f.publish(); assert.ok(await f.qualify()); f.mesh.ranges[0][2] = -.25; assert.equal(f.classify(), false); });
test('republished data rejects old completion; only new complete prepared load restores eligibility', async () => {
const f = fixture(); await f.publish(); assert.ok(await f.qualify()); f.e.preparedSceneComplete(f.manifest); assert.equal(f.e.pickCullNeedsFrame, false);
f.e.preparedVertices(0, new f.C.Float32Array(24)); f.e.preparedSceneComplete(f.manifest); assert.equal(f.e.pickCullNeedsFrame, false);
assert.equal(f.e.pickCullStatus().enabled, false); assert.equal(await f.qualify(), false); await f.publish(); assert.ok(await f.qualify()); });
test('publication cancels pending asynchronous qualification', async () => { const f = fixture(); await f.publish(); const pending = f.Y.testPick.qualify(f.e); assert.equal(f.idle.size, 1);
f.e.preparedVertices(0, new f.C.Float32Array(24)); assert.equal(f.idle.size, 0); assert.equal(await f.settle(pending), false); assert.equal(f.e.pickCullStatus().enabled, false); });
test('unsupported renderer preserves ordinary picking', async () => { const f = fixture({ supported: false }); await f.publish(); assert.equal(await f.qualify(), false); assert.equal(f.classify(), false); }); }
// --- visibility-direct-stream46 ---
{ function runtime(fallback) { const c = H.createContext(); if (fallback) vm.runInContext('ArrayBuffer.prototype.transfer=undefined', c); H.loadScripts(c, ['visibility', 'engine']); return c; }
const planes = [[1, 0, 0, 25], [-1, 0, 0, 25], [0, 1, 0, 25], [0, -1, 0, 25], [0, 0, 1, 25], [0, 0, -1, 25]]; const state = { selected: 0, isolate: 0, explode: 0, detailLOD: true, vegetation: true, routeEdges: new Set([1, 12]) };
const bucket = (c, n) => { c.N = n; return vm.runInContext(`(()=>{const data=new Float32Array(N*28),spatial=new Float32Array(N*5);for(let k=0;k<N;k++){const i=k*28;data[i]=data[i+5]=data[i+10]=data[i+15]=1;data[i+20]=[24,38,4,8,7][k%5];data[i+21]=[188,186,800001,950001,950999,999999][k%6];data[i+23]=k%7-3;spatial.set([k%31-15,k%13-6,k%11-5,1,.08+k%4],k*5);}return{data,spatial,count:N,detailWidth:.04};})()`, c); };
const bytes = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength); for (const fallback of [false, true]) test('direct append preserves byte order, mode filtering, prefixes and independent phases; fallback=' + fallback, () => {
const c = runtime(fallback), V = c.YY.Visibility, gl = { createBuffer: () => ({}), createVertexArray: () => ({}), bindVertexArray() {}, bindBuffer() {}, enableVertexAttribArray() {}, vertexAttribPointer() {}, vertexAttribDivisor() {} };
const e = Object.assign(Object.create(c.YY.Engine.prototype), { gl }); for (const pass of [0, 2, 3]) for (const mode of [{}, { isolate: 188, selected: 188 }, { selected: 186, explode: 7 }, { vegetation: false }, { detailLOD: false }]) {
const stream = e.instanceStream(pass), s = { ...state, ...mode }, expected = []; for (const n of [1, 73, 4097, 9, 7001, 4, 129]) {
const b = bucket(c, n); V.compile(b); Object.assign(b, { resource: { vertexBuffer: {} }, passes: new Map() }); const copy = Buffer.from(bytes(b.data)), scratch = { data: null };
const old = V.select(b, planes, [0, 0, 300], 1000, s, scratch, true), want = scratch.data?.subarray(0, old.count * 28); expected.push(Buffer.from(want ? bytes(want) : []));
const prefix = Buffer.from(bytes(stream.data.subarray(0, stream.used))), result = V.select(b, planes, [0, 0, 300], 1000, s, stream, true, true);
assert.deepEqual(result, old); assert.deepEqual(bytes(stream.data.subarray(0, stream.used)), prefix); assert.deepEqual(bytes(b.data), copy); if (result.count) e.instanceCache(b, pass, result.count, stream, null);
assert.deepEqual(bytes(stream.data.subarray(0, stream.used)), Buffer.concat(expected)); } }
assert.notEqual(e.instanceStreams.get(0).data.buffer, e.instanceStreams.get(2).data.buffer); });
test('rejected ranges can discard an appended candidate without advancing the stream', () => { const c = runtime(false), V = c.YY.Visibility, b = bucket(c, 900); V.compile(b);
const stream = { data: new Float32Array(280), used: 28 }; stream.data.fill(7, 0, 28); const prefix = Buffer.from(bytes(stream.data.subarray(0, 28)));
V.select(b, planes, [0, 0, 300], 1000, state, stream, true, true); assert.equal(stream.used, 28); assert.deepEqual(bytes(stream.data.subarray(0, 28)), prefix); const small = bucket(c, 1); V.compile(small);
const r = V.select(small, planes, [0, 0, 300], 1000, { ...state, detailLOD: false }, stream, true, true); assert.equal(r.count, 1); assert.deepEqual(bytes(stream.data.subarray(28, 56)), bytes(small.data)); });
for (const fallback of [false, true]) test('long accepted spans survive stream growth and rejected runs; fallback=' + fallback, () => {
const c = runtime(fallback), V = c.YY.Visibility, b = bucket(c, 8193); b.detailWidth = 0; const accepted = []; for (let k = 0; k < b.count; k++) {
b.data[k * 28 + 21] = 188; b.spatial[k * 5] = k >= 2048 && k < 4096 ? 1000 : 0; b.spatial[k * 5 + 1] = b.spatial[k * 5 + 2] = 0; if (k < 2048 || k >= 4096) accepted.push(...b.data.subarray(k * 28, (k + 1) * 28)); }
V.compile(b); c.b = b; const stream = vm.runInContext('({data:new Float32Array(56),used:28})', c); stream.data.fill(-17, 0, 28); const result = V.select(b, planes, [0, 0, 100], 1000, { ...state, detailLOD: false }, stream, true, true);
assert.equal(result.count, 6145); assert.equal(stream.used, 28); assert.deepEqual(Array.from(stream.data.subarray(0, 28)), Array(28).fill(-17)); assert.deepEqual(Array.from(stream.data.subarray(28, 28 + result.count * 28)), accepted); }); }
// --- visibility-groups46 ---
{ const runtime = rel => { const c = H.createContext(); vm.runInContext(H.readApp(rel), c); return c.YY.Visibility; }; const current = runtime('src/visibility.js'), fixed = runtime('tests/fixtures/visibility-fixed46.js');
function bucket(n, position) { const data = new Float32Array(n * 28), spatial = new Float32Array(n * 5);
for (let k = 0; k < n; k++) { let i = k * 28, j = k * 5; data[i] = data[i + 5] = data[i + 10] = data[i + 15] = 1; data[i + 20] = 24; data[i + 21] = 188; const p = position(k); spatial.set([...p, 1, 1], j); data[i + 12] = p[0]; data[i + 13] = p[1]; data[i + 14] = p[2]; }
return { data, spatial, count: n, detailWidth: 0 }; }
const planes = [[1, 0, 0, 10], [-1, 0, 0, 10], [0, 1, 0, 10], [0, -1, 0, 10], [0, 0, 1, 10], [0, 0, -1, 10]]; const state = { selected: 0, isolate: 0, explode: 0, detailLOD: true, vegetation: true, routeEdges: new Set([1, 12]) };
const compare = (b, p, s, eye = [0, 0, 100]) => { const a = { ...b }, z = { ...b }; current.compile(a); fixed.compile(z); const x = current.select(a, p, eye, 1000, s), y = fixed.select(z, p, eye, 1000, s); assert.equal(x.count, y.count); assert.equal(x.culled, y.culled); assert.deepEqual(Array.from(a.visible?.subarray(0, x.count * 28) || []), Array.from(z.visible?.subarray(0, y.count * 28) || [])); };
test('separated instance clusters avoid per-instance plane checks without changing visible bytes', () => { const b = bucket(1024, k => [k < 128 ? 0 : (k < 576 ? -1000 : 1000), 0, 0]); let reads = 0;
const counted = planes.map(p => new Proxy(p, { get(t, k) { if (k === '0') reads++; return t[k]; } })); current.compile(b); const result = current.select(b, counted, [0, 0, 100], 1000, state);
assert.equal(result.count, 128); assert.ok(reads < 200); compare(b, planes, state); });
test('grouped filtering preserves all selected matrices and cull counts across modes and boundaries', () => { let seed = 21973; const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
for (let scene = 0; scene < 12; scene++) { const b = bucket(513, k => [(Math.floor(k / 64) % 3 - 1) * 18 + (rand() - .5) * 15, (rand() - .5) * 26, (rand() - .5) * 26]); b.detailWidth = scene % 2 ? .04 : 0;
for (let k = 0; k < b.count; k++) { const i = k * 28, j = k * 5; b.data[i + 20] = [24, 38, 4, 8, 7][k % 5]; b.data[i + 21] = [188, 186, 800001, 950001, 950999, 999999][k % 6]; b.data[i + 23] = (rand() - .5) * 8; b.spatial[j + 3] = .1 + rand() * 3; b.spatial[j + 4] = rand() * 2; }
for (const mode of [{}, { selected: 188, isolate: 188 }, { selected: 186, explode: 7 }, { selected: 188, explode: -9 }, { vegetation: false }, { detailLOD: false }]) compare(b, planes, { ...state, ...mode }, [scene % 2 ? 1000 : 0, 100, 300]);
} });
test('tangent spheres, tiny buckets and positive or negative exploded parts remain visible', () => {
for (const n of [1, 63, 64, 65, 128, 129, 256]) { const b = bucket(n, k => [k % 2 ? 11 : -11, 0, 0]); for (let k = 0; k < n; k++) b.data[k * 28 + 23] = k % 2 ? 2 : -2; for (const explode of [-8, 0, 8]) compare(b, planes, { ...state, selected: 188, explode, detailLOD: false }); }
});
test('fully accepted groups copy exact records without rereading every instance sphere', () => { const b = bucket(513, k => [(k % 7 - 3) * .1, 0, 0]); current.compile(b); let reads = 0;
b.spatial = new Proxy(b.spatial, { get(t, k) { if (/^\d+$/.test(String(k))) reads++; return Reflect.get(t, k, t); } }); const result = current.select(b, planes, [0, 0, 100], 1000, state);
assert.equal(result.count, 513); assert.equal(result.culled, 0); assert.ok(reads < 10); assert.deepEqual(Array.from(b.visible.subarray(0, 513 * 28)), Array.from(b.data)); });
test('group acceptance remains conservative near projected detail limits and route filtering', () => { for (const distance of [1, 259.9999, 260, 260.0001, 400, 625, 625.0001, 1200]) for (const detailWidth of [0, .02, .34, 1]) {
const b = bucket(257, k => [(k % 7 - 3) * .1, 0, 0]); b.detailWidth = detailWidth; for (let k = 0; k < b.count; k++) { b.data[k * 28 + 20] = k % 4 === 0 ? 38 : 24; b.spatial[k * 5 + 4] = k % 5 === 0 ? .2 : 1; }
for (const mode of [{}, { detailLOD: false }, { selected: 188, explode: 1 }, { isolate: 188 }]) compare(b, planes, { ...state, ...mode }, [0, 0, distance]); for (let k = 0; k < b.count; k += 64) b.data[k * 28 + 21] = 950999;
compare(b, planes, state, [0, 0, distance]); } });
test('fully rejected detail groups retain cull accounting and selected-object exemptions', () => { const b = bucket(513, k => [(k % 7 - 3) * .1, 0, 0]); current.compile(b); let reads = 0;
b.spatial = new Proxy(b.spatial, { get(t, k) { if (/^\d+$/.test(String(k))) reads++; return Reflect.get(t, k, t); } }); const r = current.select(b, planes, [0, 0, 1200], 1000, state);
assert.equal(r.count, 0); assert.equal(r.culled, 513); assert.ok(reads < 10); const selected = current.select(b, planes, [0, 0, 1200], 1000, { ...state, selected: 188 }); assert.equal(selected.count, 513); assert.equal(selected.culled, 0);
assert.deepEqual(Array.from(b.visible.subarray(0, 513 * 28)), Array.from(b.data)); compare(bucket(513, k => [(k % 7 - 3) * .1, 0, 0]), planes, state, [0, 0, 1200]); });
test('one-pass metadata preserves fixed bucket bounds, flags and insertion order', () => { for (const n of [0, 1, 63, 64, 65, 127, 128, 129, 513, 4097]) {
const b = bucket(n, k => [(k % 31 - 15) * 1.7, (k % 19 - 9) * .7, (k % 11 - 5) * 2.3]); b.detailWidth = .12;
for (let k = 0; k < n; k++) { b.data[k * 28 + 20] = [4, 38, 24, 7, 3][k % 5]; b.data[k * 28 + 21] = [800001, 188, 950012][k % 3]; b.data[k * 28 + 23] = k % 13 - 6; }
const a = { ...b }, z = { ...b }; current.compile(a); fixed.compile(z); for (const key of ['coarse', 'ids', 'materials', 'surfaceWidths', 'essentialFlags']) assert.deepEqual(Array.from(a[key]), Array.from(z[key]), key + ' n=' + n);
for (const key of ['uniformMaterial', 'uniformId', 'maxPart']) assert.equal(a[key], z[key]); } }); }
// --- visibility-high-packed ---
{ const plannerSrc = H.readSrc('core/visibility-planner'); function runtime() { const q = [], cancelled = new Set(); let clock = 0; const c = vm.createContext({
YY: { M: { frustum() {} } }, WebAssembly, atob: s => Buffer.from(s, 'base64').toString('binary'), performance: { now: () => clock += .1 }, requestIdleCallback: f => { q.push(f); return q.length; }, cancelIdleCallback: i => cancelled.add(i)
}); H.loadScripts(c, ['visibility'], {}); H.loadScripts(c, ['engine'], { transform: (rel, code) => rel.endsWith('visibility-planner.js')
? code.replace('return{register,schedule,close,status,context,select,end};', '  Y.__highTestJob=e=>jobs.get(e);return{register,schedule,close,status,context,select,end};')
: code }); c.YY.__HighBatch = c.YY.YanyuanCore.VisibilityPlanner.HighVisibilityBatch;
    vm.runInContext(`
      function makeBucket(n=257,seed=0){const data=new Float32Array(n*28),spatial=new Float32Array(n*5),bits=new Uint32Array(data.buffer);for(let k=0;k<n;k++){const i=k*28,j=k+seed;data[i]=data[i+5]=data[i+10]=data[i+15]=1;data[i+16]=-0;bits[i+17]=0x7fc01234;data[i+20]=[24,38,4,8,7][j%5];data[i+21]=j%7===0?0:31;data[i+23]=j%7-3;spatial.set([(j%31-15)*19,(j%13-6)*3,(j%11-5)*17,1.25,.025+j%4],k*5);}const b={data,spatial,count:n,detailWidth:.04};YY.Visibility.compile(b);return b;}
      const b=makeBucket(),epoch=Object.freeze({generation:1}),state={selected:0,isolate:0,explode:0,detailLOD:true,vegetation:true,highVisibilityBatch:true,routeEdges:new Set()},e=Object.assign(Object.create(YY.Engine.prototype),{qualityPreset:'high',buckets:new Map([['test',b]]),bucketIndex:{},bucketIndexEpoch:epoch,state,gl:new Proxy({},{get(){throw Error('CPU preparation must not access GL');}})});
      function compare(planes,eye,focal,s=state){const a={data:new Float32Array(56),used:28},z={data:new Float32Array(56),used:28};a.data.fill(-7,0,28);z.data.fill(-7,0,28);const token=YY.__HighBatch.context(planes,eye,focal,s,z,epoch,e),r=YY.Visibility.select(b,planes,eye,focal,s,a,true,true),t=YY.__HighBatch.select(b,planes,eye,focal,s,z,true,true,undefined,epoch,token);YY.__HighBatch.end(token);return{token:!!token,a:a.data.subarray(0,28+r.count*28),z:z.data.subarray(0,28+t.count*28),count:[r.count,t.count],culled:[r.culled,t.culled]};}
    `, c);
return { c, q, cancelled, drain() { let i = 0; while (i < q.length) { assert.ok(i < 2000); const id = i + 1, f = q[i++]; if (!cancelled.has(id)) f({ timeRemaining: () => 20 }); } return i; } }; }
const bytes = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength), same = r => { assert.deepEqual(bytes(r.z), bytes(r.a)); assert.equal(r.count[0], r.count[1]); assert.equal(r.culled[0], r.culled[1]); };
test('High naturally prepares a fixed CPU-only arena during idle callbacks', () => { const r = runtime(); vm.runInContext('e.scheduleHighVisibilityBatch()', r.c);
assert.equal(r.q.length, 1); assert.equal(vm.runInContext('e.highVisibilityBatchStatus().ready', r.c), false); r.drain(); const s = vm.runInContext('e.highVisibilityBatchStatus()', r.c);
assert.equal(s.ready, true); assert.equal(s.memoryBytes, 16 * 1024 * 1024); assert.equal(s.buckets, 1); assert.equal(s.instances, 257); assert.ok(s.usedBytes <= s.memoryBytes); });
test('group packets preserve exact record bits, detail decisions and prefix bytes', () => { const r = runtime(); vm.runInContext('e.scheduleHighVisibilityBatch()', r.c); r.drain();
for (const focal of [1, 87, 1000]) for (const distance of [0, 259, 260, 261, 1e6]) { Object.assign(r.c, { focal, distance });
const x = vm.runInContext('compare([[1,0,0,83],[-1,0,0,91],[0,1,0,13],[0,-1,0,17],[0,0,1,57],[0,0,-1,71]],[0,11,distance],focal)', r.c); assert.equal(x.token, true); same(x); }
assert.ok(vm.runInContext('e.highVisibilityBatchStatus().batchCalls', r.c) > 0); });
test('unsupported selection, isolation, explosion and vegetation retain scalar results', () => { const r = runtime(); vm.runInContext('e.scheduleHighVisibilityBatch()', r.c); r.drain();
for (const mode of [{ selected: 31 }, { isolate: 31 }, { explode: 3 }, { vegetation: false }]) { r.c.mode = mode; const x = vm.runInContext('compare([[1,0,0,83],[-1,0,0,91]],[0,11,500],1000,{...state,...mode})', r.c);
assert.equal(x.token, false); same(x); } });
test('overridden ownership methods cannot admit the High packet', () => { const r = runtime(); vm.runInContext('e.scheduleHighVisibilityBatch()', r.c); r.drain(); vm.runInContext('e.groupDraws=function(){}', r.c);
const x = vm.runInContext('compare([[1,0,0,83]],[0,0,500],1000)', r.c); assert.equal(x.token, false); same(x); });
test('disposal during idle work cancels the queued callback without GL work', () => { const r = runtime(); vm.runInContext('e.scheduleHighVisibilityBatch();e.disposed=true', r.c); r.drain();
assert.equal(vm.runInContext('e.highVisibilityBatchStatus()', r.c), null); });
test('retired metadata cannot survive an epoch or quality owner change', () => { const r = runtime(); vm.runInContext('e.scheduleHighVisibilityBatch()', r.c); r.drain();
vm.runInContext('e.cancelHighVisibilityBatch()', r.c); assert.equal(vm.runInContext('e.highVisibilityBatchStatus()', r.c), null);
vm.runInContext('e.qualityPreset="low";e.scheduleHighVisibilityBatch()', r.c); assert.equal(vm.runInContext('e.highVisibilityBatchStatus()', r.c), null);
vm.runInContext('e.qualityPreset="high";e.bucketIndexEpoch=Object.freeze({generation:2});e.scheduleHighVisibilityBatch()', r.c); r.drain(); assert.equal(vm.runInContext('e.highVisibilityBatchStatus().ready', r.c), true);
const x = vm.runInContext('compare([[1,0,0,83]],[0,0,500],1000)', r.c); assert.equal(x.token, false); same(x); });
test('unsupported idle scheduling or WebAssembly keeps original scalar loading', () => { for (const mode of ['requestIdleCallback=undefined', 'WebAssembly=undefined']) {
const r = runtime(); vm.runInContext(mode + ';e.scheduleHighVisibilityBatch()', r.c); r.drain(); assert.equal(vm.runInContext('e.highVisibilityBatchStatus()?.ready===true', r.c), false);
const x = vm.runInContext('compare([[1,0,0,83]],[0,0,500],1000)', r.c); assert.equal(x.token, false); same(x); } });
test('the SIMD kernel is fixed-size and retains the exact original group instruction body', () => { const b = Uint8Array.from(JSON.parse(plannerSrc.match(/const kernelBytes=new Uint8Array\((\[[^\]]+\])\)/)[1]));
const old = Buffer.from(H.readSrc('visibility').match(/new WebAssembly\.Module\(Uint8Array\.from\(atob\('([^']+)'\)/)[1], 'base64'); const body = buf => {
let p = 8; const u = () => { let n = 0, s = 0, x; do { x = buf[p++]; n |= (x & 127) << s; s += 7; } while (x & 128); return n; };
while (p < buf.length) { const id = buf[p++], size = u(), end = p + size; if (id === 10) { u(); const n = u(); return Buffer.from(buf.slice(p, p + n)); } p = end; }
throw Error('Code absent'); }; assert.deepEqual(body(b), body(old)); assert.equal(crypto.createHash('sha256').update(b).digest('hex'), 'de1c79e69edbdad2a7e384266f228cf0cdf635dff8ef91402017a7e297cea57b');
assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(H.APP, 'tools/visibility-high-batch.wat'))).digest('hex'), 'ebd11351c75e8b24943d1a15f7335c2333649926a4fd0cb1bf47d9377e4a1312');
const e = new WebAssembly.Instance(new WebAssembly.Module(b), { env: { hypot3: Math.hypot } }).exports; assert.equal(e.memory.buffer.byteLength, 16 * 1024 * 1024); assert.throws(() => e.memory.grow(1), RangeError); });
test('retiring a High arena releases every typed view including group metadata bytes', () => { const r = runtime(); vm.runInContext('e.scheduleHighVisibilityBatch()', r.c); r.drain();
const x = vm.runInContext('(()=>{const j=YY.__highTestJob(e),a=j.arena;e.cancelHighVisibilityBatch();return{closed:YY.__highTestJob(e)===undefined,views:[a.instance,a.buffer,a.f32,a.f64,a.u32,a.u8],failed:a.failed};})()', r.c);
assert.equal(x.closed, true); assert.equal(x.failed, true); assert.ok(x.views.every(v => v === null)); });
test('CPU optimization is explicit: disabled or missing preference allocates no arena', () => { for (const mode of ['state.highVisibilityBatch=false', 'delete state.highVisibilityBatch']) {
const r = runtime(); vm.runInContext(mode + ';e.scheduleHighVisibilityBatch()', r.c); assert.equal(r.q.length, 0); assert.equal(vm.runInContext('e.highVisibilityBatchStatus()', r.c), null); } });
test('turning the CPU option off retires an already prepared arena immediately', () => { const r = runtime(); vm.runInContext('e.scheduleHighVisibilityBatch()', r.c); r.drain();
assert.equal(vm.runInContext('e.highVisibilityBatchStatus().ready', r.c), true); vm.runInContext('state.highVisibilityBatch=false;e.scheduleHighVisibilityBatch()', r.c);
assert.equal(vm.runInContext('e.highVisibilityBatchStatus()', r.c), null); });
test('High group metadata retains byte offsets and slices only partial packets', () => { for (const count of [257, 65537]) { const r = runtime(); r.c.rowCount = count;
      vm.runInContext(`
        Object.assign(b,makeBucket(rowCount));
        const metadata=[b.groups,b.groupDetail,b.groupRoutes].map(source=>{const backing=new source.constructor(source.length+4);backing.fill(127);const view=backing.subarray(2,2+source.length);view.set(source);return view;});
        [b.groups,b.groupDetail,b.groupRoutes]=metadata;const calls=[[],[],[]];
        for(const Type of [Float64Array,Uint8Array]){const original=Type.prototype.subarray;Type.prototype.subarray=function(first,end){const index=metadata.indexOf(this);if(index>=0)calls[index].push([first,end]);return original.apply(this,arguments);};}
        e.scheduleHighVisibilityBatch();
      `, r.c);
r.drain(); const x = vm.runInContext('calls.forEach(list=>list.length=0);compare([[1,0,0,83],[-1,0,0,91],[0,1,0,13],[0,-1,0,17],[0,0,1,57]],[0,11,120],1000)', r.c);
same(x); assert.ok(x.token); assert.ok(vm.runInContext('e.highVisibilityBatchStatus().batchCalls', r.c) > 0);
const groups = Math.ceil(count / 64), expected = count <= 65536 ? [[], [], []] : [5, 4, 1].map(stride => [[0, 1024 * stride], [1024 * stride, groups * stride]]);
assert.deepEqual(JSON.parse(vm.runInContext('JSON.stringify(calls)', r.c)), expected); } }); }
// --- visibility-index ---
{ function fixture({ idle = true } = {}) { let tick = 0, handle = 0; const callbacks = new Map(); const context = vm.createContext({ YY: {}, performance: { now: () => ++tick / 4 } });
if (idle) { context.requestIdleCallback = fn => { callbacks.set(++handle, fn); return handle; }; context.cancelIdleCallback = id => callbacks.delete(id); }
H.loadScripts(context, ['math', 'visibility', 'engine']); const C = vm.runInContext('({Array, Map, Set, Float32Array})', context), V = context.YY.Visibility, P = context.YY.Engine.prototype;
const planes = values => C.Array.from(values, p => C.Array.from(p)); function bucket(id, x, count = 1) { const data = new C.Float32Array(count * 28), spatial = new C.Float32Array(count * 5);
for (let i = 0; i < count; i++) { const d = i * 28, q = i * 5; data[d] = data[d + 5] = data[d + 10] = data[d + 15] = 1; data[d + 12] = x + i / 10; data[d + 20] = 0; data[d + 21] = id; data[d + 23] = i % 3; spatial.set([x + i / 10, 0, 0, .1, 1], q); }
const b = { data, spatial, count, vertexCount: 3, detailWidth: 0, passes: new C.Map(), tag: id }; V.compile(b); return b; }
const scene = () => { const map = new C.Map(); for (let i = 0; i < 96; i++) map.set(`bucket-${i}`, bucket(i + 1, (i - 48) / 4, i % 9 === 0 ? 3 : 1)); return map; };
const state = { selected: 0, isolate: 0, explode: 0, detailLOD: false, vegetation: true }; const stream = (entries, ps, changes = {}) => { const scratch = { data: new C.Float32Array(28), used: 0 }, order = []; let culled = 0;
for (const [name, b] of entries) { const result = V.select(b, ps, [0, 0, 20], 900, { ...state, ...changes }, scratch, false, true); culled += result.culled; if (result.count) order.push([name, result.count]); scratch.used += result.count * 28; }
return { order, culled, bytes: Buffer.from(scratch.data.buffer, 0, scratch.used * 4) }; };
const engine = (buckets = scene()) => Object.assign(Object.create(P), { buckets, state: { ...state }, visibilityCaches: new C.Map(), stats: { instances: 0, visibilityBuilds: 0 }, gl: { deleteSync() {}, deleteVertexArray() {}, deleteBuffer() {}, deleteTexture() {}, deleteProgram() {} } });
const runIdle = (deadline = 10) => { const [id, fn] = callbacks.entries().next().value; callbacks.delete(id); fn({ timeRemaining: () => deadline }); };
return { C, V, P, context, callbacks, planes, bucket, scene, state, stream, engine, runIdle }; }
test('generic mutable maps never acquire implicit ownership; stale epochs are rejected', () => { const f = fixture(), ps = f.planes([[1, 0, 0, 0]]); for (const mutation of ['replace', 'coarse', 'reinsert']) {
const map = f.scene(), epoch = Object.freeze({ generation: 1 }), index = f.V.buildBucketIndex(map, epoch); assert.equal(f.V.buildBucketIndex(map), null); if (mutation === 'replace') map.set('bucket-0', f.bucket(1000, 10));
if (mutation === 'coarse') map.get('bucket-0').coarse[0] = 10; if (mutation === 'reinsert') { const b = map.get('bucket-70'); map.delete('bucket-70'); map.set('bucket-70', b); }
assert.equal(f.V.indexedBuckets(index, map, ps, f.state), map); assert.equal(f.V.indexedBuckets(index, map, ps, f.state, { generation: 2 }), map);
assert.deepEqual(f.stream(f.V.indexedBuckets(index, map, ps, f.state), ps), f.stream(map, ps)); }
const e = f.engine(), oldEpoch = Object.freeze({ generation: 1 }); e.bucketIndexEpoch = oldEpoch; e.bucketIndex = f.V.buildBucketIndex(e.buckets, oldEpoch); const stale = e.bucketIndex; e.invalidateBucketIndex();
assert.equal(e.bucketIndex, null); assert.equal(e.bucketIndexEpoch, null); assert.equal(e.bucketIndexGeneration, 1); assert.equal(f.V.indexedBuckets(stale, e.buckets, ps, e.state, e.bucketIndexEpoch), e.buckets); });
test('owned candidates preserve current Map insertion order and exact accepted record bytes', () => { const f = fixture(), map = f.scene(), epoch = Object.freeze({ generation: 1 }), moved = map.get('bucket-80');
map.delete('bucket-80'); map.set('bucket-80', moved); const index = f.V.buildBucketIndex(map, epoch);
for (const [ps, changes] of [[f.planes([[1, 0, 0, 0], [-1, 0, 0, 7]]), {}], [f.planes([[3, 0, 0, 0], [-.2, 0, 0, 1.4]]), { explode: -2, selected: 70 }], [f.planes([[1, 0, 0, 0]]), { isolate: 81 }], [f.planes([[1, 0, 0, 0]]), { detailLOD: true }]]) {
const candidates = f.V.indexedBuckets(index, map, ps, { ...f.state, ...changes }, epoch);
assert.notEqual(candidates, map); assert.ok(candidates.length < map.size); assert.deepEqual(f.stream(candidates, ps, changes), f.stream(map, ps, changes)); } });
test('nonstandard planes, Maps and invalid numerical input conservatively use original traversal', () => { const f = fixture(), map = f.scene(), epoch = {}, ps = f.planes([[1, 0, 0, 0]]), index = f.V.buildBucketIndex(map, epoch);
const customPlanes = f.planes([[1, 0, 0, 0]]); customPlanes[Symbol.iterator] = function* () { yield [-1, 0, 0, 0]; };
for (const value of [customPlanes, { 0: [1, 0, 0, 0], length: 1 }, f.planes([[NaN, 0, 0, 0]]), f.planes([[Infinity, 0, 0, 0]])]) assert.equal(f.V.indexedBuckets(index, map, value, f.state, epoch), map);
for (const explode of [undefined, null, '2', NaN, Infinity]) assert.equal(f.V.indexedBuckets(index, map, ps, { ...f.state, explode }, epoch), map);
const customMap = new f.C.Map(map); customMap[Symbol.iterator] = function* () { yield* map; }; assert.equal(f.V.buildBucketIndex(customMap, epoch), null); assert.equal(f.V.indexedBuckets(index, customMap, ps, f.state, epoch), customMap);
map.set('invalid-bounds', { ...f.bucket(2000, 1), coarse: [NaN, 0, 0, 1] }); const candidates = f.V.indexedBuckets(f.V.buildBucketIndex(map, epoch), map, f.planes([[1, 0, 0, -10000]]), f.state, epoch);
assert.ok(Array.from(candidates).some(([name]) => name === 'invalid-bounds')); });
test('idle build yields, cancels on invalidation/disposal and cannot publish a stale callback', () => { const f = fixture(), e = f.engine(); e.scheduleBucketIndex(); assert.equal(e.bucketIndex, undefined); assert.equal(f.callbacks.size, 1);
f.runIdle(0); assert.equal(e.bucketIndex, undefined); assert.equal(f.callbacks.size, 1); const cancelled = f.callbacks.values().next().value; e.invalidateBucketIndex(); assert.equal(f.callbacks.size, 0);
cancelled({ timeRemaining: () => 10 }); assert.equal(e.bucketIndex, null); assert.equal(f.callbacks.size, 0);
e.scheduleBucketIndex(); let turns = 0; while (f.callbacks.size) { f.runIdle(); assert.ok(++turns < 1000); } assert.ok(e.bucketIndex);
e.invalidateBucketIndex(); e.scheduleBucketIndex(); const disposedCallback = f.callbacks.values().next().value; e.dispose(); assert.equal(e.disposed, true); assert.equal(f.callbacks.size, 0); assert.equal(e.bucketIndex, null);
disposedCallback({ timeRemaining: () => 10 }); assert.equal(e.bucketIndex, null); assert.equal(f.callbacks.size, 0); });
test('supported scene mutation methods invalidate ownership and cancel pending construction', () => { const f = fixture();
for (const mutate of [e => e.compileBucket(e.buckets.values().next().value), e => e.add('new-bucket', { v: [] }, f.context.YY.M.identity(), [1, 1, 1]), e => e.beginPrepared({ version: 2, meshes: [], buckets: [], stats: {} })]) {
const e = f.engine(); e.scheduleBucketIndex(); const epoch = e.bucketIndexEpoch; mutate(e);
assert.equal(e.bucketIndexEpoch, null); assert.equal(e.bucketIndexGeneration, 1); assert.equal(f.callbacks.size, 0); assert.notEqual(e.bucketIndexEpoch, epoch); } });
test('without requestIdleCallback the engine keeps original traversal', () => { const f = fixture({ idle: false }), e = f.engine(); e.scheduleBucketIndex(); assert.equal(e.bucketIndex, undefined); assert.equal(e.bucketIndexJob, undefined);
});
test('reflection extra planes and index flag invalidate cache while preserving exact draw records', () => { const f = fixture({ idle: false }), e = f.engine(), base = f.planes([[0, 1, 0, 100], [0, -1, 0, 100]]), epoch = {};
Object.assign(e, { bucketIndexEpoch: epoch, bucketIndex: f.V.buildBucketIndex(e.buckets, epoch), camera: { eye: [0, 0, 20], fov: .8 }, canvas: { clientHeight: 1000 }, waterLevel: .5,
reflectionFootprintPlanes: f.planes([[1, 0, 0, 0]]), reflectionPlanes: () => base, instanceStream: () => ({ data: new f.C.Float32Array(28), used: 0 }), visibleRanges: () => null,
instanceCache(b, slot, count, stream) { const record = { offset: stream.used, count }; stream.used += count * 28; return record; }, instanceVAO: () => ({ vao: {} }), groupDraws: items => ({ drawItems: items }),
uploadInstances(stream) { this.bytes = Buffer.from(stream.data.buffer, 0, stream.used * 4); } }); const select = f.V.select, indexed = f.V.indexedBuckets; let indexedCalls = 0;
const checkPlanes = ps => assert.deepEqual(Array.from(ps, p => Array.from(p)), [...Array.from(base, p => Array.from(p)), ...Array.from(e.reflectionFootprintPlanes, p => Array.from(p))]);
f.V.select = (b, ps, ...args) => { checkPlanes(ps); return select(b, ps, ...args); }; f.V.indexedBuckets = (index, map, ps, ...args) => { checkPlanes(ps); indexedCalls++; return indexed(index, map, ps, ...args); };
const run = enabled => { e.state.bucketSpatialIndex = enabled; const cache = e.visibleScene(f.context.YY.M.identity(), 3); return { cache, result: { items: Array.from(cache.items, ({ b, record }) => [b.tag, record.count]), bytes: e.bytes, culled: cache.culled } }; };
const linear = run(false), accelerated = run(true); assert.notEqual(linear.cache.key, accelerated.cache.key); assert.deepEqual(linear.result, accelerated.result); assert.equal(run(true).cache, accelerated.cache);
e.reflectionFootprintPlanes = f.planes([[-1, 0, 0, 0]]); const changed = run(true), reference = run(false); assert.notEqual(changed.cache.key, accelerated.cache.key); assert.notDeepEqual(changed.result.items, accelerated.result.items);
assert.deepEqual(changed.result, reference.result); assert.equal(indexedCalls, 2); });
test('index publication preserves only current-generation completed caches', () => { const f = fixture(), e = f.engine(); e.bucketIndexGeneration = 7;
const current = { key: 'current', generation: 7 }, old = { key: 'old', generation: 6 }, unknown = { key: 'unknown' }; e.visibilityCaches.set(0, current); e.visibilityCaches.set(2, old); e.visibilityCaches.set(3, unknown);
e.scheduleBucketIndex(); let turns = 0; while (f.callbacks.size) { f.runIdle(); assert.ok(++turns < 1000); }
assert.equal(e.visibilityCaches.size, 1); assert.equal(e.visibilityCaches.get(0), current); e.invalidateBucketIndex(); assert.equal(e.bucketIndexGeneration, 8); e.scheduleBucketIndex();
while (f.callbacks.size) { f.runIdle(); assert.ok(++turns < 2000); }
assert.equal(e.visibilityCaches.size, 0); });
test('inherited plane masks preserve partial certificates and planes beyond bit 30', () => { const f = fixture(), map = f.scene(), epoch = Object.freeze({ generation: 11 }), index = f.V.buildBucketIndex(map, epoch);
const freezeNode = node => { if (!node) return; if (node.children) { for (const child of node.children) freezeNode(child); Object.freeze(node.children); } freezeNode(node.left); freezeNode(node.right); Object.freeze(node.a); Object.freeze(node.z); if (node.ids) Object.freeze(node.ids); Object.freeze(node); };
freezeNode(index.root); const sourceBytes = Array.from(map, ([key, b]) => [key, Buffer.from(new Uint8Array(b.data.buffer, b.data.byteOffset, b.data.byteLength))]); const views = [[[0, 1, 0, 0], [1, 0, 0, 0], [-1, 0, 0, 7]]];
for (const count of [31, 32, 33, 40]) views.push(Array.from({ length: count }, (_, i) => i === count - 1 ? [1, 0, 0, 0] : [0, 0, 0, 1])); for (const values of views) {
const ps = f.planes(values); for (const p of ps) Object.freeze(p); Object.freeze(ps); for (const changes of [{}, { explode: -2, selected: 70 }, { isolate: 81 }, { vegetation: false }, { detailLOD: true }]) {
const state = { ...f.state, ...changes }, entries = f.V.indexedBuckets(index, map, ps, state, epoch); if (changes.explode === undefined) assert.notEqual(entries, map);
assert.deepEqual(f.stream(entries, ps, changes), f.stream(map, ps, changes)); } }
for (const [key, before] of sourceBytes) { const b = map.get(key); assert.deepEqual(Buffer.from(b.data.buffer, b.data.byteOffset, b.data.byteLength), before); } });
test('plane mask finite and extreme arithmetic agrees with native ordered full scans', () => { const f = fixture(), map = f.scene(), epoch = Object.freeze({ generation: 12 });
let seed = 0x13579bdf; const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296); for (const [key, b] of map) {
for (let k = 0; k < b.count; k++) { const scale = Number(key.slice(7)) % 5 === 0 ? 1e30 : 100; const x = (random() - .5) * scale, y = (random() - .5) * scale, z = (random() - .5) * scale; b.spatial.set([x, y, z], k * 5); b.data.set([x, y, z], k * 28 + 12); }
f.V.compile(b); }
for (const [id, radius] of [[1001, -1], [1002, NaN], [1003, Infinity]]) { const b = f.bucket(id, 0); b.coarse[3] = radius; map.set(`invalid-${id}`, b); }
const index = f.V.buildBucketIndex(map, epoch); assert.equal(index.fallback.length, 3);
const views = [[], [[0, 0, 0, -0]], [[Number.MIN_VALUE, 0, 0, -Number.MIN_VALUE]], [[1e308, -1e308, 1e308, -1e308]], [[NaN, 0, 0, 0]], [[Infinity, 0, 0, 0]], [[1, 1, -1, 0]]];
for (let i = 0; i < 24; i++) views.push(Array.from({ length: i % 3 === 0 ? 37 : 6 }, () => { const scale = 10 ** (random() * 600 - 300); return [(random() - .5) * scale, (random() - .5) * scale, (random() - .5) * scale, (random() - .5) * scale]; }));
for (const values of views) { const ps = f.planes(values); for (const explode of [0, -2, 1e308, Infinity, NaN]) { const changes = { explode }, entries = f.V.indexedBuckets(index, map, ps, { ...f.state, ...changes }, epoch); assert.deepEqual(f.stream(entries, ps, changes), f.stream(map, ps, changes)); } }
}); }
// --- visibility-result224 ---
{ const vrCtx = H.createContext(); H.loadScripts(vrCtx, ['visibility']); const V = vrCtx.YY.Visibility; const state = { isolate: 0, selected: 0, explode: 0, detailLOD: true, vegetation: true, routeEdges: new Set() };
const planes = [[1, 0, 0, 10], [-1, 0, 0, 10], [0, 1, 0, 10], [0, -1, 0, 10], [0, 0, 1, 10], [0, 0, -1, 10]];
const bucket = (id = 181, x = 0, size = 1) => { const data = new Float32Array(28), spatial = new Float32Array([x, 0, 0, 1, size]); data[0] = data[5] = data[10] = data[15] = 1; data[20] = 24; data[21] = id; data[12] = x; const b = { data, spatial, count: 1, detailWidth: 0 }; V.compile(b); return b; };
const run = (b, statePatch = {}, eye = [0, 0, 20], ps = planes, slot) => V.select(b, ps, eye, 100, { ...state, ...statePatch }, { data: new Float32Array(112), used: 0 }, false, true, slot);
test('ordinary callers keep fresh stable result identity', () => { const b = bucket(), a = run(b), z = run(b, { isolate: 2 }); assert.notEqual(a, z); assert.equal(a.count, 1); assert.equal(z.count, 0);
const a2 = run(b); assert.notEqual(a, a2); assert.equal(a.count, 1); });
test('caller-owned slot reset across accepted, culled and every early exit', () => {
const slot = { count: 9, culled: 9 }, cases = [['accept', bucket(), {}, [0, 0, 20], planes, 1, 0], ['detail', bucket(181, 0, .001), {}, [0, 0, 400], planes, 0, 1], ['isolate', bucket(), { isolate: 2 }, [0, 0, 20], planes, 0, 0], ['vegetation', bucket(800001), { vegetation: false }, [0, 0, 20], planes, 0, 0], ['route', bucket(950001), {}, [0, 0, 20], planes, 0, 0], ['single', bucket(181, 100), {}, [0, 0, 20], planes, 0, 0], ['coarse', bucket(181, 100), { explode: 1 }, [0, 0, 20], planes, 0, 0]];
for (const [name, b, s, eye, ps, count, culled] of cases) { slot.count = 9; slot.culled = 9; const r = run(b, s, eye, ps, slot); assert.equal(r, slot, name); assert.equal(r.count, count, name); assert.equal(r.culled, culled, name); } });
test('exception clears stale result counts before touching malformed bucket', () => {
const slot = { count: 99, culled: 88 }; assert.throws(() => V.select(null, planes, [0, 0, 0], 100, state, null, false, false, slot)); assert.deepEqual(slot, { count: 0, culled: 0 }); });
test('interleaved owned slots do not alias default calls or another pass', () => { const a = { count: 0, culled: 0 }, b = { count: 0, culled: 0 }, bucketA = bucket();
run(bucketA, {}, [0, 0, 20], planes, a); run(bucketA, { isolate: 2 }, [0, 0, 20], planes, b); const ordinary = run(bucketA); assert.equal(a.count, 1); assert.equal(b.count, 0); assert.notEqual(ordinary, a); assert.notEqual(ordinary, b); });
}
// --- visibility-scratch46 ---
{ const runtime = rel => { const c = H.createContext(); vm.runInContext(H.readApp(rel), c); return c.YY.Visibility; }; const current = runtime('src/visibility.js'), fixed = runtime('tests/fixtures/visibility-fixed46.js');
const planes = [[1, 0, 0, 25], [-1, 0, 0, 25], [0, 1, 0, 25], [0, -1, 0, 25], [0, 0, 1, 25], [0, 0, -1, 25]], state = { selected: 0, isolate: 0, explode: 0, detailLOD: true, vegetation: true, routeEdges: new Set([1, 12]) };
const bucket = n => { const data = new Float32Array(n * 28), spatial = new Float32Array(n * 5); for (let k = 0; k < n; k++) { const i = k * 28, j = k * 5; data[i] = data[i + 5] = data[i + 10] = data[i + 15] = 1; data[i + 20] = [24, 38, 4, 8, 7][k % 5]; data[i + 21] = [188, 186, 800001, 950001, 950999, 999999][k % 6]; data[i + 23] = k % 7 - 3; const p = [k % 31 - 15, k % 13 - 6, k % 11 - 5]; spatial.set([...p, 1, .08 + k % 4], j); data.set(p, i + 12); } return { data, spatial, count: n, detailWidth: .04 }; };
test('one scratch buffer preserves selected bytes and cull counts while alternating small and large buckets', () => { const scratch = { data: null }, saved = [];
for (const n of [1, 73, 1900, 9, 4097, 4, 129]) for (const mode of [{}, { isolate: 188, selected: 188 }, { selected: 186, explode: 7 }, { vegetation: false }, { detailLOD: false }]) {
const a = bucket(n), z = { ...a }; current.compile(a); fixed.compile(z); const s = { ...state, ...mode }; const x = current.select(a, planes, [0, 0, 300], 1000, s, scratch), y = fixed.select(z, planes, [0, 0, 300], 1000, s);
assert.equal(x.count, y.count); assert.equal(x.culled, y.culled); assert.equal(a.visible, undefined);
const expected = Array.from(z.visible?.subarray(0, y.count * 28) || []), actual = Array.from(scratch.data?.subarray(0, x.count * 28) || []);
assert.deepEqual(actual, expected); const copy = new Float32Array(actual); saved.push({ copy, expected }); for (const v of saved) assert.deepEqual(Array.from(v.copy), v.expected); }
assert.ok(scratch.data.length <= 4097 * 28 * 2); });
test('phase instance streams own copies before the shared selection scratch is overwritten', () => { const ctx = H.createContext(); H.loadScripts(ctx, ['engine']);
const gl = { createBuffer: () => ({}), createVertexArray: () => ({}), bindVertexArray() {}, bindBuffer() {}, enableVertexAttribArray() {}, vertexAttribPointer() {}, vertexAttribDivisor() {} };
const e = Object.assign(Object.create(ctx.YY.Engine.prototype), { gl }), scratch = { data: null }, stream = e.instanceStream(0), expected = []; for (const n of [9, 4097, 73, 1]) {
const b = bucket(n); current.compile(b); Object.assign(b, { resource: { vertexBuffer: {} }, passes: new Map() });
const selected = current.select(b, planes, [0, 0, 300], 1000, { ...state, detailLOD: false }, scratch), visible = Array.from(scratch.data.subarray(0, selected.count * 28));
expected.push(...visible); e.instanceCache(b, 0, selected.count, stream, scratch.data); }
scratch.data.fill(-9); assert.deepEqual(Array.from(stream.data.subarray(0, stream.used)), expected); assert.notEqual(stream.data.buffer, scratch.data.buffer); }); }
// --- visibility-singleton-copy ---
{ function fixture() { const c = H.createContext(); H.loadScripts(c, ['visibility']);
const b = vm.runInContext('(()=>{const data=new Float32Array(28),words=new Uint32Array(data.buffer);for(let i=0;i<28;i++)words[i]=[0x80000000,0x7fc12345,0x7f812345,1][i%4];data[20]=29;data[21]=188;data[23]=2;return{data,spatial:new Float32Array([0,0,0,1,10]),count:1,detailWidth:0};})()', c);
c.YY.Visibility.compile(b); return { c, b, V: c.YY.Visibility }; }
const bytes = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength), state = { selected: 0, isolate: 0, explode: 0, detailLOD: false, vegetation: true };
for (const transfer of [true, false]) test('singleton append preserves raw float bits and existing prefix during growth; transfer=' + transfer, () => {
const { c, b, V } = fixture(); if (!transfer) vm.runInContext('ArrayBuffer.prototype.transfer=undefined', c); const stream = vm.runInContext('({data:new Float32Array(28),used:28})', c); stream.data.fill(-17);
const prefix = Buffer.from(bytes(stream.data)), source = Buffer.from(bytes(b.data)), result = { count: 99, culled: 99 }; assert.equal(V.select(b, [], [0, 0, 100], 1000, state, stream, true, true, result), result);
assert.equal(result.count, 1); assert.equal(result.culled, 0); assert.equal(stream.used, 28);
assert.deepEqual(bytes(stream.data.subarray(0, 28)), prefix); assert.deepEqual(bytes(stream.data.subarray(28, 56)), source); assert.deepEqual(bytes(b.data), source); });
test('singleton rejection clears the result without writing the stream', () => { const { b, V } = fixture(), stream = { data: new Float32Array(56).fill(-17), used: 28 }, before = Buffer.from(bytes(stream.data));
for (const mode of [{ isolate: 99 }, { selected: 188, explode: 5 }]) { const result = { count: 99, culled: 99 }; V.select(b, [[0, -1, 0, 2]], [0, 0, 100], 1000, { ...state, ...mode }, stream, false, true, result);
assert.equal(result.count, 0); assert.equal(result.culled, 0); assert.equal(stream.used, 28); assert.deepEqual(bytes(stream.data), before); }
const result = V.select(b, [], [0, 0, 1000], 1, { ...state, detailLOD: true }, stream, false, true); assert.equal(result.count, 0); assert.equal(result.culled, 1); assert.deepEqual(bytes(stream.data), before); });
test('singleton source/output alias retains safe generic growth and source bytes', () => { const { b, V } = fixture(), source = Buffer.from(bytes(b.data)), stream = { data: b.data, used: 28 };
const result = V.select(b, [], [0, 0, 100], 1000, state, stream, false, true); assert.equal(result.count, 1); assert.equal(stream.used, 28);
assert.deepEqual(bytes(stream.data.subarray(0, 28)), source); assert.deepEqual(bytes(stream.data.subarray(28, 56)), source); assert.deepEqual(bytes(b.data), source); }); }
// --- visibility-small-index ---
{ const context = H.createContext(); H.loadScripts(context, ['visibility']); const V = context.YY.Visibility;
const bytes = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength), state = { selected: 0, isolate: 0, explode: 0, detailLOD: true, vegetation: true, routeEdges: new Set() }, planes = [[1, 0, 0, 100]];
function fixture({ n = 8, material = 25, width = 0, size = 2, ids, part = 2 } = {}) { const data = new Float32Array(n * 28), spatial = new Float32Array(n * 5);
for (let k = 0; k < n; k++) { const i = k * 28; data[i] = data[i + 5] = data[i + 10] = data[i + 15] = 1; data[i + 20] = material; data[i + 21] = ids?.[k] ?? 17; data[i + 23] = part; const words = new Uint32Array(data.buffer); words[i + 18] = 0x80000000; words[i + 19] = 0x7fc01234; spatial.set([0, 0, 0, 1, size], k * 5); }
const b = { data, spatial, count: n, detailWidth: width }; V.compile(b); return b; }
const prepare = (b, epoch) => { const iterator = V.buildBucketIndexSteps(new Map([['fixture', b]]), epoch); let step; do { step = iterator.next(); } while (!step.done); assert.equal(step.value.epoch, epoch); assert.equal(step.value.size, 1); };
function compare(options = {}, expected = { count: 8, culled: 0 }) { const { bucket = {}, mode = 'ample', changes = {}, eye = [0, 0, 0], focal = 800, pa = planes, epochMode = 'current', mutate } = options, snapshots = [];
for (const optimized of [false, true]) { const b = fixture(bucket), epoch = {}; prepare(b, epoch); if (mutate) mutate(b);
const sourceBefore = Buffer.from(bytes(b.data)), out = mode === 'alias' ? b.data : new Float32Array(mode === 'grow' ? 29 : 28 + b.data.length + 28).fill(-77); const stream = { data: out, used: 28 }, result = { count: 99, culled: 99 };
const activeEpoch = optimized ? (epochMode === 'current' ? epoch : epochMode === 'wrong' ? {} : null) : null; assert.equal(V.select(b, pa, eye, focal, { ...state, ...changes }, stream, false, true, result, activeEpoch), result);
assert.equal(result.count, expected.count); assert.equal(result.culled, expected.culled); assert.equal(stream.used, 28);
assert.deepEqual(bytes(b.data), sourceBefore); snapshots.push({ count: result.count, culled: result.culled, output: Buffer.from(bytes(stream.data)), source: sourceBefore }); }
assert.deepEqual(snapshots[1], snapshots[0]); return snapshots[1]; }
test('no epoch retains scalar plane/detail traversal; indexed epoch preserves nonempty raw copy', () => { const b = fixture(), epoch = {}; prepare(b, epoch); let eyeReads = 0, planeReads = 0;
const eye = new Proxy([0, 0, 0], { get(t, k) { if (['0', '1', '2'].includes(k)) eyeReads++; return t[k]; } }); const plane = new Proxy(planes[0], { get(t, k) { if (['0', '1', '2', '3'].includes(k)) planeReads++; return t[k]; } });
const r = V.select(b, [plane], eye, 800, state, { data: new Float32Array(280).fill(-77), used: 28 }, false, true, undefined, null);
assert.equal(r.count, 8); assert.equal(r.culled, 0); assert.equal(eyeReads, 24); assert.equal(planeReads, 36); const checked = compare(); assert.deepEqual(checked.output.subarray(28 * 4, 9 * 28 * 4), checked.source);
assert.deepEqual(checked.output.subarray(0, 28 * 4), bytes(new Float32Array(28).fill(-77))); assert.deepEqual(checked.output.subarray(9 * 28 * 4), bytes(new Float32Array(28).fill(-77))); });
test('LOD, surface and material38 thresholds preserve equality and neighbours', () => { for (const [b, limit] of [[{ size: 2 }, 1000], [{ material: 4, width: .85 }, 800], [{ material: 38, size: 2 }, 2 * 800 / .85]])
for (const scale of [1 - 1e-10, 1, 1 + 1e-10]) compare({ bucket: b, changes: b.material === 38 ? { selected: 17 } : {}, eye: [limit * scale, 0, 0] }, scale > 1 ? { count: 0, culled: 8 } : { count: 8, culled: 0 });
for (const distance of [259.999999, 260, 260.000001]) compare({ bucket: { size: 0 }, eye: [distance, 0, 0] }, distance < 260 ? { count: 8, culled: 0 } : { count: 0, culled: 8 }); });
test('route, vegetation, isolate, selected and explode filters keep exact counts', () => { compare({ bucket: { ids: [950001, 17, 17, 17, 17, 17, 17, 17] } }, { count: 7, culled: 0 });
compare({ bucket: { ids: [950001, 17, 17, 17, 17, 17, 17, 17] }, changes: { routeEdges: new Set([1]) } }); compare({ bucket: { ids: [800001, 17, 17, 17, 17, 17, 17, 17] }, changes: { vegetation: false } }, { count: 7, culled: 0 });
compare({ changes: { isolate: 17 } }); compare({ changes: { isolate: 99 } }, { count: 0, culled: 0 }); compare({ changes: { selected: 17 }, eye: [2000, 0, 0] });
compare({ changes: { selected: 17, explode: 2 }, pa: [[0, -1, 0, 1]] }, { count: 0, culled: 0 }); });
test('capacity growth and source/output alias retain generic copy semantics', () => { compare({ mode: 'grow' }); compare({ mode: 'alias' }); for (const n of [7, 8, 127, 128]) compare({ bucket: { n } }, { count: n, culled: 0 }); });
test('invalidated epoch and replaced source identities do not reuse stale acceptance', () => { for (const epochMode of ['none', 'wrong']) compare({ epochMode, mutate: b => { b.data[21] = 950001; } }, { count: 7, culled: 0 });
compare({ mutate: b => { b.data = new Float32Array(b.data); b.data[21] = 950001; } }, { count: 7, culled: 0 }); compare({ mutate: b => { b.spatial = new Float32Array(b.spatial); b.spatial[0] = -200; } }, { count: 7, culled: 0 });
const b = fixture(), oldEpoch = {}; prepare(b, oldEpoch); b.data[21] = 950001; V.compile(b); const nextEpoch = {}; prepare(b, nextEpoch);
const result = V.select(b, planes, [0, 0, 0], 800, state, { data: new Float32Array(280), used: 28 }, false, true, undefined, nextEpoch); assert.equal(result.count, 7); assert.equal(result.culled, 0); }); }
