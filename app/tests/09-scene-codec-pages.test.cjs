'use strict';
const { test, assert, fs, path, vm, crypto, zlib, ...H } = require('./helpers/vm-harness.cjs');
// --- geometry-pages ---
{ const context = H.createContext(); H.loadScripts(context, ['vertex-uv', 'engine']); function fixture(meshes) {
const e = Object.create(context.YY.Engine.prototype), bound = new Map(), stored = new Map(), retired = [], vaos = [], ready = []; const gl = {
ARRAY_BUFFER: 1, ELEMENT_ARRAY_BUFFER: 2, STATIC_DRAW: 3, BUFFER_SIZE: 4, createBuffer: () => ({}), bindVertexArray() {}, bindBuffer(target, buffer) { bound.set(target, buffer); },
bufferData(target, view) { stored.set(bound.get(target), typeof view === 'number' ? new Uint8Array(view) : new Uint8Array(view.buffer, view.byteOffset, view.byteLength).slice()); },
bufferSubData(target, offset, view) { stored.get(bound.get(target)).set(view, offset); }, getBufferParameter: target => stored.get(bound.get(target)).length, deleteBuffer: b => retired.push(b), deleteVertexArray: v => vaos.push(v) };
Object.assign(e, { gl, stats: {}, meshResources: meshes, buckets: new Map(), visibilityCaches: new Map(), preparedVertexPublished(m) { ready.push(m); } });
return { e, gl, records: meshes.map((mesh, index) => ({ index, mesh })), stored, retired, vaos, ready }; }
const raw = n => { const bytes = new Uint8Array(n); for (let i = 0; i < n; i++) bytes[i] = (i * 31 + 5) % 256; return bytes; };
test('verified vertex slices retain their local origin, exact bytes and individual publication', () => {
const a = { buffer: { offset: 12, length: 8 } }, b = { buffer: { offset: 52, length: 16 } }, bytes = raw(128), { e, records, stored, ready } = fixture([a, b]);
assert.equal(e.publishGeometryPage(records, 0, bytes.buffer, false), 2); assert.equal(a.vertexBuffer, b.vertexBuffer); assert.deepEqual(ready, [a, b]); assert.deepEqual([a.vertexByteOffset, b.vertexByteOffset], [0, 40]);
assert.deepEqual(stored.get(b.vertexBuffer), bytes.slice(12, 116)); assert.equal(a.vertexPage.users, 2); assert.equal(e.stats.geometryPages.largestUpload, 104); });
test('uint16 and uint32 element slices preserve units, local indices and four-byte-aligned storage', () => {
const a = { indices: { offset: 6, length: 2 }, vertexCount: 4, indexType: 'uint16' }, b = { indices: { offset: 16, length: 3 }, vertexCount: 3, indexType: 'uint32' }, bytes = raw(32), { e, records, stored } = fixture([a, b]);
assert.equal(e.publishGeometryPage(records, 0, bytes.buffer, true), 2); assert.equal(a.indexBuffer, b.indexBuffer);
assert.deepEqual([a.indexByteOffset, b.indexByteOffset], [2, 12]); assert.deepEqual(stored.get(a.indexBuffer), bytes.slice(4, 28)); });
test('page assembly respects original owners, bounds and each bounded slice of the upload schedule', () => {
for (const excluded of [{ page208: {} }, { vertexBuffer: {} }]) { const { e, records, stored } = fixture([{ buffer: { offset: 0, length: 8 } }, { ...excluded, buffer: { offset: 32, length: 8 } }]); assert.equal(e.publishGeometryPage(records, 0, raw(64).buffer, false), 0); assert.equal(stored.size, 0); }
for (const [offset, length] of [[64, 8], [30, 8], [32, 140000], [32, 100]]) { const { e, records } = fixture([{ buffer: { offset: 0, length: 8 } }, { buffer: { offset, length } }]); assert.equal(e.publishGeometryPage(records, 0, raw(length === 140000 ? 600000 : 64).buffer, false), 0); }
const { e, records } = fixture(Array.from({ length: 100 }, (_, i) => ({ buffer: { offset: i * 32, length: 8 } }))), bytes = raw(3200).buffer;
assert.equal(e.publishGeometryPage(records, 0, bytes, false), 96); assert.equal(e.publishGeometryPage(records, 96, bytes, false), 100); assert.equal(e.geometryPages.size, 1); assert.equal(e.stats.geometryPages.largestUpload, 96 * 32); });
test('a failed upload leaves all resources eligible for their original individual publication', () => {
const a = { buffer: { offset: 0, length: 8 } }, b = { buffer: { offset: 32, length: 8 } }, bytes = raw(64), { e, gl, records, stored, retired, ready } = fixture([a, b]); gl.getBufferParameter = () => 0;
assert.equal(e.publishGeometryPage(records, 0, bytes.buffer, false), 0); assert.equal(retired.length, 1); assert.equal(ready.length, 0);
assert.equal(e.publishGeometryPage(records, 0, bytes.buffer, false), 0); assert.equal(a.vertexBuffer, undefined); assert.equal(b.vertexBuffer, undefined);
records.forEach(({ mesh, index }) => e.preparedVertices(index, new Float32Array(bytes.buffer, mesh.buffer.offset, mesh.buffer.length)));
assert.notEqual(a.vertexBuffer, b.vertexBuffer); assert.deepEqual(stored.get(b.vertexBuffer), bytes.slice(32)); assert.deepEqual(ready, [a, b]); });
test('republication invalidates all VAOs using that resource and retires a page only after its last owner', () => {
const a = { buffer: { offset: 0, length: 8 } }, b = { buffer: { offset: 32, length: 8 } }, bytes = raw(64), { e, records, retired, vaos } = fixture([a, b]); e.publishGeometryPage(records, 0, bytes.buffer, false);
const old = a.vertexBuffer, vao = {}, sibling = {}, view = { resource: a, passes: new Map([[0, { vao }]]) }, other = { resource: b, passes: new Map([[0, { vao: sibling }]]) };
e.buckets.set('roofs', { lodViews: [view, other] }); e.visibilityCaches.set(0, {});
e.preparedVertices(0, new Float32Array(8)); assert.deepEqual(vaos, [vao]); assert.equal(view.passes.size, 0); assert.equal(other.passes.size, 1); assert.equal(e.visibilityCaches.size, 0); assert.equal(b.vertexBuffer, old); assert.deepEqual(retired, []);
e.preparedVertices(1, new Float32Array(8)); assert.deepEqual(retired, [old]); assert.equal(e.geometryPages.size, 0); assert.equal(a.vertexByteOffset, 0); });
test('disjoint upload runs skip the intervening mesh and share compact, correctly aligned storage', () => { const mesh = (offset, count) => ({ indices: { offset }, vertexCount: count, indexType: 'uint16' });
const meshes = [mesh(6, 4), mesh(14, 3), { ...mesh(28, 30), page208: {} }, mesh(120, 3), mesh(126, 5)], bytes = raw(160), { e, records, stored } = fixture(meshes);
assert.equal(e.publishGeometryPage(records, 0, bytes.buffer, true), 2); assert.equal(e.publishGeometryPage(records, 2, bytes.buffer, true), 2); assert.equal(e.publishGeometryPage(records, 3, bytes.buffer, true), 5);
const packed = stored.get(meshes[0].indexBuffer); assert.equal(meshes[1].indexBuffer, meshes[4].indexBuffer); assert.equal(meshes[2].indexBuffer, undefined); assert.equal(packed.length, 32);
for (const m of [meshes[0], meshes[1], meshes[3], meshes[4]]) assert.deepEqual(packed.slice(m.indexByteOffset, m.indexByteOffset + m.vertexCount * 2), bytes.slice(m.indices.offset, m.indices.offset + m.vertexCount * 2)); });
test('allocation caps split large runs while the loader can resume after every bounded upload', () => {
const part = 262144, n = 12, meshes = Array.from({ length: n }, (_, i) => ({ buffer: { offset: i * part, length: part / 4 } })), bytes = raw(part * n), { e, records } = fixture(meshes);
for (let i = 0; i < n; i += 2) assert.equal(e.publishGeometryPage(records, i, bytes.buffer, false), i + 2);
assert.equal(e.geometryPages.size, 2); assert.equal(e.stats.geometryPages.largestUpload, 524288); assert.equal(e.stats.geometryPages.largestAllocation, 2097152); });
test('dedicated uploads preserve every normal binary16 UV and every position and normal bit', () => { const encodings = [0, 0x8000]; for (let i = 0x0400; i < 0x7c00; i++) encodings.push(i, i | 0x8000);
const count = Math.ceil(encodings.length / 2), vertices = new Float32Array(count * 8), words = new Uint32Array(vertices.buffer);
const numeric = h => { const sign = h & 0x8000 ? -1 : 1; return h & 0x7fff ? sign * (1 + (h & 1023) / 1024) * 2 ** (((h >>> 10) & 31) - 15) : sign * 0; };
for (let i = 0; i < count; i++) { for (let k = 0; k < 6; k++) words[i * 8 + k] = [0x80000000, 0x7fc01111, 0x7f800000, 0x3f800000, 0xff800000, i][k]; vertices[i * 8 + 6] = numeric(encodings[2 * i]); vertices[i * 8 + 7] = numeric(encodings[2 * i + 1]); }
const resource = {}, q = fixture([resource]); q.e.preparedVertices(0, vertices); const gpu = q.stored.get(resource.vertexBuffer), full = new Uint32Array(gpu.buffer), uv = new Uint16Array(gpu.buffer);
assert.equal(resource.vertexByteStride, 28); assert.equal(gpu.byteLength, 28 * count);
for (let i = 0; i < count; i++) { for (let k = 0; k < 6; k++) assert.equal(full[7 * i + k], words[8 * i + k]); assert.equal(uv[14 * i + 12], encodings[2 * i]); assert.equal(uv[14 * i + 13], encodings[2 * i + 1]); }
const old = resource.vertexBuffer, used = { passes: new Map([['main', { vao: 'held' }]]), resource }; q.e.buckets.set('mesh', used); vertices[vertices.length - 1] = 1 + 2 ** -23; q.e.preparedVertices(0, vertices);
assert.equal(resource.vertexByteStride, 32); assert.deepEqual(q.stored.get(resource.vertexBuffer), new Uint8Array(vertices.buffer));
assert.equal(resource.vertexBuffer, old); assert.deepEqual(q.retired, []); assert.deepEqual(q.vaos, ['held']); assert.equal(used.passes.size, 0); });
test('dedicated half-UV staging ends with the upload and leaves both decoded and shared storage usable', () => {
const resource = { halfUV: true }, q = fixture([resource]), source = new Float32Array(17000 * 8), upload = q.gl.bufferData.bind(q.gl); let staging;
q.gl.bufferData = (target, data, usage) => { staging = data.buffer; upload(target, data, usage); }; q.e.preparedVertices(0, source); const packedBytes = 17000 * 28;
assert.equal(staging.byteLength, typeof staging.transfer === 'function' ? 0 : packedBytes); assert.equal(q.stored.get(resource.vertexBuffer).byteLength, packedBytes); assert.equal(source.byteLength, 17000 * 32);
q.e.preparedVertices(0, source.subarray(0, 24)); assert.equal(staging, q.e.vertexUploadScratch); assert.equal(staging.byteLength, 524288); q.gl.bufferData = (target, data) => { staging = data.buffer; throw Error('upload interrupted'); };
assert.throws(() => q.e.uploadMeshVertices(resource, source), /upload interrupted/); assert.equal(staging.byteLength, typeof staging.transfer === 'function' ? 0 : packedBytes);
assert.equal(source.byteLength, 17000 * 32); assert.equal(q.e.vertexUploadScratch.byteLength, 524288); });
test('inexact UVs, half subnormals, nonfinite values and arena-sized views keep the float layout', () => { const vertices = new Float32Array(16385 * 8);
for (const value of [1 / 3, 1 + 2 ** -23, 2 ** -24, 65536, Infinity, NaN]) { vertices[vertices.length - 1] = value; assert.equal(context.YY.Engine.packVertexUV(vertices), null); }
assert.equal(context.YY.Engine.packVertexUV(new Float32Array(16384 * 8)), null); });
test('mixed vertex pages retain the full float slice between two exact half-UV slices', () => { const source = new Float32Array(4 * 8); for (let i = 0; i < 4; i++) source.set([i + .1, -i, 7, 0, 1, 0, .5, -0], i * 8); source[14] = 1 / 3;
const meshes = [{ halfUV: true, buffer: { offset: 0, length: 8 } }, { buffer: { offset: 32, length: 16 } }, { halfUV: true, buffer: { offset: 96, length: 8 } }];
const { e, records, ready, stored } = fixture(meshes); assert.equal(e.publishGeometryPage(records, 0, source.buffer, false), 3); const bytes = stored.get(meshes[0].vertexBuffer), original = new Uint8Array(source.buffer);
assert.deepEqual(ready, meshes); assert.deepEqual(meshes.map(m => m.vertexByteOffset), [0, 28, 92]); assert.deepEqual(meshes.map(m => m.vertexByteStride), [28, 32, 28]); assert.equal(bytes.length, 120);
assert.deepEqual(bytes.slice(28, 92), original.slice(32, 96));
for (const [m, index] of [[meshes[0], 0], [meshes[2], 3]]) { assert.deepEqual(bytes.slice(m.vertexByteOffset, m.vertexByteOffset + 24), original.slice(index * 32, index * 32 + 24)); assert.deepEqual([...new Uint16Array(bytes.buffer, m.vertexByteOffset + 24, 2)], [0x3800, 0x8000]); }
const replacement = source.slice(24); replacement[7] = 1 / 3; e.preparedVertices(2, replacement); assert.equal(meshes[2].vertexByteStride, 32); assert.equal(meshes[2].vertexByteOffset, 0); assert.equal(meshes[0].vertexPage.users, 2); });
test('a stale half-UV hint cannot publish an inexact vertex page or poison its fallback', () => { const source = new Float32Array(16); source[7] = 2 ** -24;
const meshes = [{ halfUV: true, buffer: { offset: 0, length: 8 } }, { buffer: { offset: 32, length: 8 } }], { e, records, stored, ready } = fixture(meshes);
assert.equal(e.publishGeometryPage(records, 0, source.buffer, false), 0); assert.equal(stored.size, 0); assert.equal(ready.length, 0); for (let i = 0; i < 2; i++) e.preparedVertices(i, source.subarray(i * 8, (i + 1) * 8));
for (let i = 0; i < 2; i++) assert.deepEqual(stored.get(meshes[i].vertexBuffer), new Uint8Array(source.buffer, i * 32, 32)); });
test('successive mixed and dedicated uploads reuse one scratch and retain independent GPU bytes', async () => {
const src = new Float32Array(4 * 8), meshes = Array.from({ length: 4 }, (_, i) => ({ halfUV: true, buffer: { offset: i * 32, length: 8 } })), { e, records, stored } = fixture(meshes);
assert.equal(e.publishGeometryPage(records.slice(0, 2), 0, src.buffer, false), 2); const first = meshes[0].vertexBuffer, copy = stored.get(first).slice(), scratch = e.vertexUploadScratch; assert.equal(scratch.byteLength, 524288);
src[16] = 11; src[30] = .75; assert.equal(e.publishGeometryPage(records.slice(2), 0, src.buffer, false), 2); assert.equal(e.vertexUploadScratch, scratch); assert.deepEqual(stored.get(first), copy);
src[0] = 19; e.preparedVertices(3, src.subarray(0, 8)); assert.equal(e.vertexUploadScratch, scratch); assert.deepEqual(stored.get(first), copy); await e.finishPrepared(() => Promise.resolve()); assert.equal(e.vertexUploadScratch, null); });
test('position projections prove the original UV words, including normal ties and signed zero', () => {
const uv = context.YY.VertexUV, rows = new Float32Array([3, -0, 8, -1, 1, 1, 8, -0, 7, 11, 13, 0, 1, -1, 7, 13, -0, 17, 19, 0, 0, -1, -0, 17]);
assert.equal(uv.projection(rows), 2); const packed = uv.pack(rows, 2), original = new Uint32Array(rows.buffer); for (let i = 0; i < 3; i++) assert.deepEqual([...packed.subarray(6 * i, 6 * i + 6)], [...original.subarray(8 * i, 8 * i + 6)]);
assert.deepEqual([...new Uint8Array(packed.buffer, 72, 4)], [0, 0, 2, 0]); rows[7] = 0; assert.equal(uv.projection(rows), 0); assert.equal(uv.pack(rows, 2), null);
rows[7] = -0; rows[3] = 2 ** -149; rows[4] = rows[5] = 0; assert.equal(uv.projection(rows), 0); rows[3] = 1; rows[6] = Infinity; assert.equal(uv.projection(rows), 0); assert.equal(uv.pack(rows, 2), null);
const horizontal = new Float32Array([3, 7, -0, 1, 0, 0, 3, -0]); assert.equal(uv.projection(horizontal), 1); horizontal[7] = 0; assert.equal(uv.pack(horizontal, 1), null); });
test('mixed projected, half and float uploads preserve their exact offsets on retry and replacement', () => {
const rows = new Float32Array([2, 4, 6, 0, 1, 0, 2, 6, 1, 3, 5, 1, 0, 0, 5, 3, 3, 5, 7, 0, 1, 0, .5, -0, 7, 11, 13, 0, 0, 1, 1 / 3, 1 / 7]);
const meshes = [{ projectedUV: 1 }, { projectedUV: 2 }, { halfUV: true }, {}].map((m, i) => ({ ...m, buffer: { offset: i * 32, length: 8 } })), q = fixture(meshes); assert.equal(q.e.publishGeometryPage(q.records, 0, rows.buffer, false), 4);
const bytes = q.stored.get(meshes[0].vertexBuffer); assert.equal(bytes.byteLength, 116); assert.deepEqual(meshes.map(m => m.vertexByteOffset), [0, 28, 56, 84]); assert.deepEqual(meshes.map(m => m.vertexByteStride), [24, 24, 28, 32]);
assert.deepEqual([...bytes.slice(24, 28)], [0, 0, 1, 0]); assert.deepEqual([...bytes.slice(52, 56)], [0, 0, 2, 0]); assert.deepEqual(bytes.slice(84), new Uint8Array(rows.buffer).slice(96));
const bad = rows.slice(8, 16); bad[7] = 1 / 3; q.e.preparedVertices(1, bad); assert.equal(meshes[1].vertexByteStride, 32); assert.deepEqual(q.stored.get(meshes[1].vertexBuffer), new Uint8Array(bad.buffer));
const single = { projectedUV: 1 }, f = fixture([single]); f.e.preparedVertices(0, rows.subarray(0, 8)); const bucket = { resource: single, passes: new Map([[0, { vao: 'old-marker' }]]) }; f.e.buckets.set('roof', bucket);
f.e.preparedVertices(0, new Float32Array([...rows.subarray(0, 8), ...rows.subarray(0, 8)])); assert.equal(single.uvMarkerOffset, 48); assert.deepEqual(f.vaos, ['old-marker']);
const stale = fixture([{ projectedUV: 2, buffer: { offset: 0, length: 8 } }, { buffer: { offset: 32, length: 8 } }]), unfit = rows.slice(0, 16);
unfit[7] = .25; assert.equal(stale.e.publishGeometryPage(stale.records, 0, unfit.buffer, false), 0); assert.equal(stale.stored.size, 0); });
test('a large projected mesh streams through one bounded scratch and a late mismatch restores every source byte', () => {
const count = 70000, source = new Float32Array(count * 8); for (let i = 0; i < count; i++) source.set([i, 2, -i, 0, 1, 0, i, -i], i * 8);
const mesh = { projectedUV: 1 }, q = fixture([mesh]), sub = q.gl.bufferSubData.bind(q.gl), updates = []; q.gl.bufferSubData = (target, at, view) => { updates.push([at, view.byteLength, view.buffer]); sub(target, at, view); };
q.e.preparedVertices(0, source); assert.equal(mesh.vertexByteStride, 24); assert.equal(mesh.uvMarkerOffset, 24 * count); const gpu = q.stored.get(mesh.vertexBuffer), words = new Float32Array(gpu.buffer, 0, count * 6);
assert.equal(gpu.length, 24 * count + 4); assert.ok(updates.length > 2);
let end = 0; for (const [at, length, storage] of updates) { assert.equal(at, end); assert.ok(length <= 524288); assert.equal(storage, q.e.vertexUploadScratch); end += length; }
assert.equal(end, gpu.length); assert.deepEqual([...gpu.slice(-4)], [0, 0, 1, 0]); for (let i = 0; i < count; i += 117) assert.deepEqual([...words.subarray(6 * i, 6 * i + 6)], [...source.subarray(8 * i, 8 * i + 6)]);
source[source.length - 1] = 1 / 3; q.e.preparedVertices(0, source); assert.equal(mesh.vertexByteStride, 32); assert.deepEqual(q.stored.get(mesh.vertexBuffer), new Uint8Array(source.buffer)); });
test('verified page publications forward the chunk identity and a direct replacement recomputes bounds', () => { const digest = 'cd'.repeat(32), vertices = new Float32Array(16);
const meshes = [0, 1].map(i => { vertices[i * 8] = 3 + i; return { buffer: { offset: i * 32, length: 8 }, uniqueVertexCount: 1, measureWaterBounds: true, bakedWaterBounds: [digest, i * 32, 8, 3 + i, 0, 0, 0, 0, 0, 1] }; });
const { e, records, ready } = fixture(meshes), digests = [], measure = e.measureWaterMesh; e.measureWaterMesh = function (resource, view, verifiedHash) { digests.push(verifiedHash); measure.call(this, resource, view, verifiedHash); };
assert.ok(meshes.every(m => m.waterLocalBox === undefined)); assert.equal(e.publishGeometryPage(records, 0, vertices.buffer, false, digest), 2); assert.deepEqual(ready, meshes);
const shifted = vertices.slice(8); shifted[0] = 19; e.preparedVertices(1, shifted); assert.deepEqual(digests, [digest, digest, undefined]); assert.equal(meshes[0].waterLocalBox[0], 3); assert.equal(meshes[1].waterLocalBox[0], 19); });
test('corner UV runs preserve raw lanes and scratch boundaries across the first general pair', () => { const input = new Uint32Array(new ArrayBuffer(6 * 32 + 8), 8, 6 * 8), one = 0x3f800000;
const pairs = [[one, 0], [0, one], [one, one], [0, 0], [0x80000000, 0x3f000000], [one, 0]]; const half = [[0x3c00, 0], [0, 0x3c00], [0x3c00, 0x3c00], [0, 0], [0x8000, 0x3800], [0x3c00, 0]];
for (let i = 0; i < pairs.length; i++) input.set([0x7f800001, 0xffc01111, 0x80000000, i, 0x7f800000, 0xffffffff, ...pairs[i]], i * 8);
const scratch = new Uint8Array(12 + 6 * 28 + 8).fill(0xa5), original = input.slice(), pack = context.YY.Engine.packVertexUV, output = pack(input, scratch.buffer, 12);
assert.equal(output.byteOffset, 12); const uvs = new Uint16Array(scratch.buffer, 12);
for (let i = 0; i < pairs.length; i++) { assert.deepEqual(output.slice(i * 7, i * 7 + 6), input.slice(i * 8, i * 8 + 6)); assert.deepEqual(Array.from(uvs.slice(i * 14 + 12, i * 14 + 14)), half[i]); }
assert.deepEqual(input, original); assert.ok(scratch.slice(0, 12).every(x => x === 0xa5) && scratch.slice(-8).every(x => x === 0xa5)); input[4 * 8 + 7] = 0x3f800001; scratch.fill(0xa5); assert.equal(pack(input, scratch.buffer, 12), null);
assert.ok(scratch.subarray(12 + 4 * 28).every(x => x === 0xa5)); });
test('cloned shared storage retains the native write order for overlapping views', () => {
const pack = clone => { const buffer = new SharedArrayBuffer(288), words = new Uint32Array(buffer, 8, 48); for (let i = 0; i < words.length; i += 8) words.set([0x7f800001, 0xff800005, 0x80000000, 1, 0x7fffffff, 0x12345678, 0x3f800000, 0], i); assert.ok(context.YY.Engine.packVertexUV(words, clone ? structuredClone(buffer) : buffer, 24)); return new Uint8Array(buffer); };
assert.deepEqual(pack(true), pack(false)); }); }
// --- Shared scene-cache46 worker extraction ---
const sceneCacheSrc = H.readSrc('scene-cache46'); const exportAnchor = ' Y.SceneCache46={warmup,load,receive,textureSource,decodeOrder};'; assert.equal(sceneCacheSrc.split(exportAnchor).length, 2);
const scOuter = { YY: {}, location: { protocol: 'https:', origin: 'https://scene.test' }, URL, crypto: crypto.webcrypto, WebAssembly, console };
vm.runInNewContext(sceneCacheSrc.replace(exportAnchor, ' Y.__codecTest={workerSource,codecOptions,localCodecURL};Y.__worker=workerSource;Y.__kernel=deltaKernelBytes;Y.__stream={createTransport,workerSource};\n' + exportAnchor), scOuter);
const workerSource = scOuter.YY.__worker; new vm.Script(workerSource); const hash = b => crypto.createHash('sha256').update(Buffer.from(b)).digest('hex');
// --- scene-codec ---
{ const { gzipSync } = zlib, { webcrypto } = crypto; const raw = Uint8Array.from({ length: 64 }, (_, i) => (i * 17 + 5) % 256), packed = gzipSync(raw);
const legacy = 'https://scene.test/cache/chunk.bin.gz', modern = 'https://scene.test/cache/chunk.meshopt-v1.bin.gz', decoderURL = 'https://scene.test/cache/meshopt_decoder.mjs';
const descriptor = { codec: 'gzip-meshopt-attributes-v1', url: modern, bytes: packed.length, sha256: hash(packed), decodedBytes: raw.length, stride: 4, count: 16 };
const message = (extra = {}) => ({ index: 7, url: legacy, rawBytes: raw.length, sha256: hash(raw), shuffle: 0, buckets: [], decoderURL, alternative: { ...descriptor }, ...extra }); function worker(opts = {}) {
const posts = [], fetches = [], imports = [], decodes = [], aborted = []; const ctx = { Blob, Response, DecompressionStream, ReadableStream, Uint8Array, Uint32Array, Float32Array, Float64Array, ArrayBuffer, Map, Set, URL, AbortController,
WebAssembly: opts.noWasm ? undefined : WebAssembly, crypto: opts.crypto || (opts.noSubtle ? {} : webcrypto),
atob: s => Buffer.from(s, 'base64').toString('binary'), clearTimeout, setTimeout: opts.timeout ? (fn => setTimeout(fn, 1)) : setTimeout, console };
ctx.self = ctx; ctx.compileVisibility = () => {}; ctx.postMessage = (data, transfers) => posts.push({ data, transfers }); ctx.fetch = async (url, init) => {
fetches.push(url); if (init?.signal) init.signal.addEventListener('abort', () => aborted.push(url));
if (opts.responses && Object.hasOwn(opts.responses, url)) { const x = opts.responses[url]; return typeof x === 'function' ? x() : new Response(x.body, { status: x.status || 200 }); }
return new Response(packed); }; ctx.__importDecoder = async url => { imports.push(url); if (opts.importFailure) throw Error('Import rejected');
return { MeshoptDecoder: { supported: true, ready: opts.timeout ? new Promise(() => {}) : opts.readyFailure ? Promise.reject(Error('Ready rejected')) : Promise.resolve(), decodeVertexBuffer(...args) { decodes.push(args); if (opts.decodeFailure) throw Error('Decode rejected'); args[0].set(opts.badRaw ? new Uint8Array(raw.length) : args[3]); } } };
}; const patched = workerSource.replace('import(url)', '__importDecoder(url)'); assert.notEqual(patched, workerSource); vm.runInNewContext(patched, ctx);
return { ctx, posts, fetches, imports, decodes, aborted, async send(m) { const before = posts.length; await ctx.onmessage({ data: m }); assert.equal(posts.length, before + 1); return posts.at(-1).data; } }; }
test('modern success publishes verified bytes; one decoder import; prefetch reused', async () => { const w = worker(), nextModern = modern + '-2', nextLegacy = legacy + '-2';
const a = await w.send(message({ shuffle: 32, prefetchURL: nextLegacy, prefetchAlternative: { ...descriptor, url: nextModern } }));
assert.equal(a.verifiedHash, hash(raw)); assert.equal(a.codec, descriptor.codec); assert.equal(a.fallbackReason, undefined); assert.deepEqual(new Uint8Array(a.buffer), raw); assert.equal(w.decodes[0].length, 4);
const b = await w.send(message({ index: 8, url: nextLegacy, alternative: { ...descriptor, url: nextModern } })); assert.equal(b.codec, descriptor.codec); assert.equal(w.imports.length, 1); assert.deepEqual(w.fetches, [modern, nextModern]);
}); for (const [name, opts, override] of [['import failure', { importFailure: true }], ['ready rejection', { readyFailure: true }], ['ready timeout', { timeout: true }],
['HTTP error', { responses: { [modern]: { status: 404, body: 'missing' } } }], ['gzip corruption', { responses: { [modern]: { body: new Uint8Array(packed.length) } } }],
['transport length mismatch', {}, { alternative: { ...descriptor, bytes: packed.length + 1 } }], ['inflated stream length mismatch', {}, { alternative: { ...descriptor, decodedBytes: raw.length + 1 } }],
['decode exception', { decodeFailure: true }], ['raw checksum mismatch', { badRaw: true }], ['count stride mismatch', {}, { alternative: { ...descriptor, count: 15 } }],
['bounded length descriptor', {}, { alternative: { ...descriptor, decodedBytes: 65 * 1024 * 1024 } }]]) test(name + ' falls back once and disables modern for this worker', async () => {
const w = worker(opts), r = await w.send(message(override)); assert.equal(r.codec, 'legacy'); assert.equal(typeof r.fallbackReason, 'string'); assert.deepEqual(new Uint8Array(r.buffer), raw);
const modernFetches = w.fetches.filter(x => x === modern).length, importCount = w.imports.length; const again = await w.send(message()); assert.equal(again.codec, 'legacy'); assert.equal(w.imports.length, importCount);
assert.equal(w.fetches.filter(x => x === modern).length, modernFetches); assert.equal(w.fetches.filter(x => x === legacy).length, 2); });
test('legacy failure after modern failure remains terminal', async () => { const w = worker({ importFailure: true, responses: { [legacy]: { body: gzipSync(new Uint8Array(raw.length)) } } }), r = await w.send(message());
assert.match(r.error, /checksum mismatch/); assert.equal(r.buffer, undefined); assert.deepEqual(w.fetches, [legacy]); });
test('prefetched modern response is aborted after raw verification failure', async () => { const w = worker({ badRaw: true }), nextModern = modern + '-next', nextLegacy = legacy + '-next';
const r = await w.send(message({ prefetchURL: nextLegacy, prefetchAlternative: { ...descriptor, url: nextModern } }));
assert.equal(r.codec, 'legacy'); assert.deepEqual(w.aborted, [nextModern]); assert.deepEqual(w.fetches, [modern, nextModern, legacy, nextLegacy]);
const again = await w.send(message({ url: nextLegacy, alternative: { ...descriptor, url: nextModern } })); assert.equal(again.codec, 'legacy'); assert.deepEqual(w.fetches, [modern, nextModern, legacy, nextLegacy]); });
test('legacy without extension; unknown extension; no WASM; no subtle', async () => {
for (const [opts, extra] of [[{}, { alternative: null }], [{}, { alternative: { ...descriptor, codec: 'unknown' } }], [{ noWasm: true }, {}], [{ noSubtle: true }, {}]]) { const w = worker(opts), r = await w.send(message(extra));
assert.equal(r.codec, 'legacy'); assert.equal(r.fallbackReason, undefined); assert.equal(w.imports.length, 0); assert.deepEqual(w.fetches, [legacy]); assert.equal(r.verifiedHash, opts.noSubtle ? undefined : hash(raw)); } });
test('file protocol uses retained encoded legacy without import or fetch', async () => { const w = worker(), r = await w.send(message({ url: 'file:///scene/chunk.gz', encoded: Buffer.from(packed).toString('base64') }));
assert.equal(r.codec, 'legacy'); assert.equal(w.imports.length, 0); assert.equal(w.fetches.length, 0); assert.deepEqual(new Uint8Array(r.buffer), raw); });
test('same-origin local resource selection and absent/unknown extensions', () => { const { localCodecURL, codecOptions } = scOuter.YY.__codecTest, base = 'https://scene.test/cache/';
assert.equal(localCodecURL(base, 'meshopt_decoder.mjs'), decoderURL); for (const file of ['https://other.test/x', '/x', '../x', '%2e%2e/x', '%2e%2e%2fx', 'x?y', 'x#y', 'x\\y']) assert.equal(localCodecURL(base, file), null, file);
const options = codecOptions({ codecResources: { decoder: { file: 'meshopt_decoder.mjs' } } }, base); assert.equal(options({ alternative: { ...descriptor, file: 'modern.gz' } }).url, base + 'modern.gz');
assert.equal(options({}), null); assert.equal(options({ alternative: { codec: 'unknown', file: 'a' } }), null); assert.equal(codecOptions({}, base)({ alternative: descriptor }), null); });
test('modern and legacy final raw SHA failure never publishes a buffer', async () => { const w = worker(), r = await w.send(message({ sha256: '0'.repeat(64) }));
assert.match(r.error, /checksum mismatch/); assert.equal(r.buffer, undefined); assert.equal(w.posts.length, 1); assert.deepEqual(w.fetches, [modern, legacy]); });
test('modern chunk can prefetch a following legacy chunk', async () => { const w = worker(), nextLegacy = legacy + '2', a = await w.send(message({ prefetchURL: nextLegacy, prefetchAlternative: null }));
assert.equal(a.codec, descriptor.codec); const b = await w.send(message({ url: nextLegacy, alternative: null })); assert.equal(b.codec, 'legacy'); assert.deepEqual(w.fetches, [modern, nextLegacy]); assert.equal(w.imports.length, 1); });
test('legacy chunk can prefetch a following supported modern chunk', async () => { const w = worker(), a = await w.send(message({ alternative: null, prefetchURL: legacy + '2', prefetchAlternative: { ...descriptor, url: modern + '2' } }));
assert.equal(a.codec, 'legacy'); const b = await w.send(message({ url: legacy + '2', alternative: { ...descriptor, url: modern + '2' } })); assert.equal(b.codec, descriptor.codec); assert.deepEqual(w.fetches, [legacy, modern + '2']); });
test('warmup remains exactly two workers and dispose terminates idempotently', () => { const made = [], revoked = [];
class MockWorker { constructor(url) { this.url = url; this.terminated = 0; made.push(this); } terminate() { this.terminated++; } }
const host = { YY: { Visibility: { essentialMaterials: [], compile() {} } }, Blob, Worker: MockWorker, URL: { createObjectURL: () => 'blob:worker', revokeObjectURL: url => revoked.push(url) } };
vm.runInNewContext(sceneCacheSrc, host); const pool = host.YY.SceneCache46.warmup();
assert.equal(made.length, 2); pool.dispose(); pool.dispose(); assert.deepEqual(made.map(w => w.terminated), [1, 1]); assert.deepEqual(revoked, ['blob:worker']); });
test('partial worker construction failure disposes the existing slot', () => { const made = [], revoked = [];
class MockWorker { constructor() { if (made.length) throw Error('blocked second worker'); this.terminated = 0; made.push(this); } terminate() { this.terminated++; } }
const host = { YY: { Visibility: { essentialMaterials: [], compile() {} } }, Blob, Worker: MockWorker, URL: { createObjectURL: () => 'blob:worker', revokeObjectURL: url => revoked.push(url) } };
vm.runInNewContext(sceneCacheSrc, host); assert.throws(() => host.YY.SceneCache46.warmup(), /blocked/); assert.equal(made.length, 1); assert.equal(made[0].terminated, 1); assert.equal(revoked.length, 1); });
test('decode scheduling preserves stable instance/geometry order and does not mutate records', () => {
const chunks = [{ rawBytes: 10 }, { rawBytes: 50 }, { rawBytes: 20 }, { rawBytes: 50 }], content = [{ buckets: [] }, { buckets: [{}] }, { buckets: [] }, { buckets: [{}] }], before = JSON.stringify({ chunks, content });
assert.deepEqual(Array.from(scOuter.YY.SceneCache46.decodeOrder(chunks, content)), [1, 0, 3, 2]); assert.equal(JSON.stringify({ chunks, content }), before);
assert.deepEqual(Array.from(scOuter.YY.SceneCache46.decodeOrder(chunks, content.map(() => ({ buckets: [] })))), [0, 1, 2, 3]); assert.deepEqual(Array.from(scOuter.YY.SceneCache46.decodeOrder([], [])), []); });
test('modern records cannot publish until the final raw digest resolves', async () => { let startDigest, releaseDigest; const began = new Promise(r => startDigest = r), gate = new Promise(r => releaseDigest = r);
const w = worker({ crypto: { subtle: { async digest(...args) { startDigest(); await gate; return webcrypto.subtle.digest(...args); } } } }), pending = w.send(message());
await began; assert.equal(w.posts.length, 0); releaseDigest(); const result = await pending; assert.equal(result.codec, descriptor.codec); assert.deepEqual(new Uint8Array(result.buffer), raw); });
test('digest rejection triggers one same-job legacy attempt and publishes no bytes if it also fails', async () => {
let digestCalls = 0; const w = worker({ crypto: { subtle: { async digest() { digestCalls++; throw Error('Digest unavailable'); } } } });
const result = await w.send(message()); assert.match(result.error, /Digest unavailable/); assert.equal(result.buffer, undefined); assert.equal(digestCalls, 2); assert.deepEqual(w.fetches, [modern, legacy]); assert.equal(w.posts.length, 1);
});
test('decoder startup failure in one worker does not disable another worker', async () => { const failed = worker({ importFailure: true }), healthy = worker(); assert.equal((await failed.send(message())).codec, 'legacy');
assert.equal((await healthy.send(message())).codec, descriptor.codec); assert.equal((await failed.send(message())).codec, 'legacy'); assert.equal(failed.imports.length, 1); assert.equal(healthy.imports.length, 1); }); }
// --- scene-format194 ---
{ function context(version, format, capability) { const manifest = { version, normalTransformFormat194: format, base: './scene/', chunks: [], meshes: [], buckets: [], stats: {} };
const Y = { SCENE_PACKAGE46: manifest, Engine: { normalTransformFormat194: capability } }; vm.runInNewContext(sceneCacheSrc, { YY: Y, URL, performance: { now: () => 0 }, document: { baseURI: 'http://localhost/' } }); return Y; }
test('v2 and both known marked formats reach prepared upload only with sufficient known capability', async () => { for (const [version, format, capability] of [[2, undefined, 1], [2, undefined, 2], [3, 1, 1], [3, 1, 2], [3, 2, 2]]) {
const Y = context(version, format, capability), reached = new Error('prepared upload reached'); let calls = 0, releases = 0;
await assert.rejects(Y.SceneCache46.load({ beginPrepared() { calls++; throw reached; } }, () => {}, { workers: [], dispose() { releases++; } }), error => error === reached); assert.equal(calls, 1); assert.equal(releases, 1); } });
test('format2 rejects old decoder and all unknown or missing marked versions before upload', async () => {
for (const [version, format, capability] of [[3, undefined, 2], [3, 3, 2], [3, 2, 1], [3, 2, undefined], [3, 1, undefined], [3, 1, 0], [3, 1, 3], [3, 2, 3], [4, 2, 2]]) {
const Y = context(version, format, capability); let calls = 0, releases = 0; await assert.rejects(Y.SceneCache46.load({ beginPrepared() { calls++; } }, () => {}, { workers: [], dispose() { releases++; } }), /incompatible/);
assert.equal(calls, 0); assert.equal(releases, 0); } });
test('engine advertises format2 while retaining door format and accepts only known prepared normal metadata', () => { const c = H.createContext(); H.loadScripts(c, ['engine']); const Y = c.YY;
assert.equal(Y.Engine.normalProjectionFormat54, 1); assert.equal(Y.Engine.normalTransformFormat194, 2); for (const format of [1, 2]) {
const e = { visibilityCaches: new Map(), stats: {}, invalidateBucketIndex: Y.Engine.prototype.invalidateBucketIndex };
Y.Engine.prototype.beginPrepared.call(e, { version: 3, normalTransformFormat194: format, meshes: [], buckets: [], stats: {} }); assert.equal(e.buckets.size, 0); }
for (const format of [undefined, 0, 3]) assert.throws(() => Y.Engine.prototype.beginPrepared.call({}, { version: 3, normalTransformFormat194: format }), /Unsupported normal transform/); }); }
// --- scene-simd237 ---
{
const worker = (wa = WebAssembly, extra = {}) => { const c = vm.createContext({ Uint8Array, Uint32Array, Float32Array, Float64Array, ArrayBuffer, atob: s => Buffer.from(s, 'base64').toString('binary'), Blob, Response, DecompressionStream, ReadableStream, WebAssembly: wa, self: {}, ...extra }); vm.runInNewContext(workerSource, c); return c; };
const arranged = (bytes, width) => { const out = new Uint8Array(bytes.length); let q = 0; for (let lane = 0; lane < width; lane++) for (let i = lane; i < bytes.length; i += width) out[q++] = bytes[i]; return out.buffer; };
const pattern = n => Uint8Array.from({ length: n }, (_, i) => (i * 197 + (i >>> 7) * 89) & 255);
test('production embedded SIMD module matches retained WAT provenance and hard memory limit', () => { const bytes = Buffer.from(workerSource.match(/const encoded='([^']+)'/)[1], 'base64');
assert.equal(hash(bytes), '711a5061844f1c287a81ea1627e00289e29a9040815c755da2986b66ce7c3ad5');
assert.equal(hash(fs.readFileSync(path.join(H.APP, 'tools/scene-transpose237.wat'))), '08f55fdef6ebc77caa8e097e5bdf96bc53dd01f7da3a145678e0d43a8de7cbb8'); const m = new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports.memory;
assert.equal(m.buffer.byteLength, 512 * 1024); assert.throws(() => m.grow(1), RangeError); });
test('tile tails, uneven lanes and endian fallback preserve integer and NaN payload bits', () => { const c = worker(); for (const rows of [0, 1, 15, 16, 17, 8191, 8192, 8193, 16385]) {
const bits = new Uint32Array(rows * 8), values = [0x7fc12345, 0xffc76543, 0x80000000, 0x7f800000, 0xff800000, 0xffffffff, 0, 0x12345678]; for (let i = 0; i < bits.length; i++) bits[i] = values[i % values.length];
const raw = new Uint8Array(bits.buffer), input = arranged(raw, 32), copy = new Uint8Array(input).slice(); assert.deepEqual(new Uint8Array(c.unshuffle(input, 32)), raw); assert.deepEqual(new Uint8Array(input), copy); }
for (const width of [2, 4, 7, 32]) for (const length of [1, 31, 33, 511, 513]) for (const little of [false, true]) { const raw = pattern(length); assert.deepEqual(new Uint8Array(c.unshuffle(arranged(raw, width), width, little)), raw); } });
test('production helper compiles lazily and permanently falls back on absent or denied WASM', () => { for (const mode of ['absent', 'denied']) { let calls = 0, decoded = 0;
const wa = mode === 'absent' ? undefined : { Module: function () { calls++; throw Error('compile denied'); } }; const c = worker(wa, { WebAssembly: wa, atob: s => { decoded++; return Buffer.from(s, 'base64').toString('binary'); } });
const raw = pattern(96), input = arranged(raw, 32), copy = new Uint8Array(input).slice(); assert.equal(vm.runInContext('wasm32State', c), undefined); c.unshuffle(arranged(pattern(33), 32), 32); assert.equal(decoded, 0);
for (let i = 0; i < 2; i++) assert.deepEqual(new Uint8Array(c.unshuffle(input, 32)), raw);
assert.deepEqual(new Uint8Array(input), copy); assert.equal(vm.runInContext('wasm32State', c), false); assert.equal(decoded, 1); assert.equal(calls, mode === 'absent' ? 0 : 1); } });
test('trap after a completed tile recovers original full input and transfers only output', () => { let modules = 0, kernels = 0;
const wa = { Module: function (b) { modules++; return new WebAssembly.Module(b); }, Instance: function (m) { const real = new WebAssembly.Instance(m); return { exports: { memory: real.exports.memory, transpose32(n) { if (++kernels === 2) throw Error('late tile trap'); real.exports.transpose32(n); } } }; } };
const c = worker(wa), raw = pattern(8193 * 32), input = arranged(raw, 32), copy = new Uint8Array(input).slice(); for (let i = 0; i < 2; i++) {
const output = c.unshuffle(input, 32), received = structuredClone(output, { transfer: [output] }); assert.equal(output.byteLength, 0); assert.deepEqual(new Uint8Array(received), raw); assert.deepEqual(new Uint8Array(input), copy); }
assert.equal(modules, 1); assert.equal(kernels, 2); assert.equal(vm.runInContext('wasm32State', c), false); });
test('actual worker awaits checksum before publishing, preserves metadata and offline decoding', async () => { const vis = H.createContext(); H.loadScripts(vis, ['visibility']);
const n = 128, raw = pattern(n * 33 * 4), input = arranged(raw, 32), packed = zlib.gzipSync(new Uint8Array(input)), digest = crypto.createHash('sha256').update(raw).digest(), good = [];
for (const offline of [false, true]) for (const valid of [false, true]) { let release, started, reply, fetches = 0; const pending = new Promise(r => release = r), called = new Promise(r => started = r);
const subtle = { digest: () => { started(); return pending; } };
const c = worker(WebAssembly, { crypto: { subtle }, self: { crypto: { subtle }, postMessage: (r, t) => { reply = { data: structuredClone(r, { transfer: t || [] }), count: t?.length || 0 }; } }, fetch: async () => { fetches++; return new Response(packed); } });
vm.runInContext('const essential=new Set(' + JSON.stringify(vis.YY.Visibility.essentialMaterials) + ');self.compileVisibility=' + vis.YY.Visibility.compile.toString() + ';', c);
const request = { index: 7, url: 'chunk', rawBytes: raw.length, shuffle: 32, sha256: digest.toString('hex'), buckets: [{ count: n, data: { offset: 0, length: n * 28 }, spatial: { offset: n * 112, length: n * 5 }, detailWidth: .5 }], ...(offline ? { encoded: packed.toString('base64') } : {}) };
const task = c.self.onmessage({ data: request }); await called; assert.equal(reply, undefined); release(valid ? digest : new Uint8Array(32)); await task; assert.equal(fetches, offline ? 0 : 1);
if (valid) { assert.deepEqual(new Uint8Array(reply.data.buffer), raw); assert.equal(reply.count, 2); assert.equal(reply.data.compiled.length, 1); good.push(reply.data); }
else { assert.match(reply.data.error, /checksum mismatch/); assert.equal(reply.data.buffer, undefined); assert.equal(reply.count, 0); } }
assert.deepEqual(good[0], good[1]); }); }
// --- scene-startup-codec ---
{ const { webcrypto } = crypto, { gzipSync } = zlib, producer = require('../../scripts/build-startup-codec.cjs'); function fixture(codec, rows = 8192) {
const { unit, lanes } = producer.definitions[codec], bytes = new Uint8Array(rows * unit * lanes), view = new DataView(bytes.buffer), edges = [0, 0xffffffff, 0x80000000, 0x7f800000, 0xff800000, 0x7fc01234, 0x80000001, 1, 0x7fff, 0x8000, 0xffff];
let random = 73;
for (let i = 0; i < bytes.length / unit; i++) { random = (Math.imul(random, 1664525) + 1013904223) >>> 0; const v = i < edges.length ? edges[i] : random; if (unit === 2) view.setUint16(i * unit, v & 65535, true); else view.setUint32(i * unit, v, true); }
return bytes; }
for (const codec of Object.keys(producer.definitions)) {
test(codec + ' independent producer inverse retains every bit including wraps, signed zero and NaN payloads', () => { const raw = fixture(codec), planes = producer.encodeRaw(raw, codec), restored = producer.decodeRaw(planes, codec);
assert.deepEqual(Buffer.from(restored), Buffer.from(raw)); assert.equal(planes.length, raw.length); });
for (const dataViewFallback of [false, true]) test(codec + ' actual worker ' + (dataViewFallback ? 'DataView fallback' : 'native typed arrays') + ' exactly restores all original words', async () => {
const raw = fixture(codec, 8193), planes = producer.encodeRaw(raw, codec), packed = gzipSync(planes), posts = [], requests = [];
const scope = { Blob, Response, DecompressionStream, ReadableStream, Uint8Array, Uint16Array, Uint32Array, Float32Array, Float64Array, DataView, ArrayBuffer, Map, Set, WebAssembly, crypto: webcrypto, atob: s => Buffer.from(s, 'base64').toString('binary'), setTimeout, clearTimeout };
scope.self = scope; scope.compileVisibility = () => {}; scope.fetch = async u => { requests.push(u); throw Error('Unexpected fallback'); }; scope.postMessage = r => posts.push(r); let worker = workerSource;
if (dataViewFallback) { const a = 'const little=new Uint8Array(new Uint32Array([1]).buffer)[0]===1;'; assert.equal(worker.split(a).length, 2); worker = worker.replace(a, 'const little=false;'); }
vm.runInNewContext(worker, scope);
await scope.onmessage({ data: { index: 0, url: 'https://scene.test/original.gz', rawBytes: raw.length, sha256: hash(raw), shuffle: 0, buckets: [], transport: { codec, bytes: packed.length, buffer: Uint8Array.from(packed).buffer } } });
assert.equal(posts.length, 1); assert.equal(posts[0].codec, codec); assert.equal(posts[0].error, undefined); assert.deepEqual(Buffer.from(posts[0].buffer), Buffer.from(raw)); assert.deepEqual(requests, []); });
test(codec + ' corruption falls back once to original checked legacy and publishes once', async () => {
const raw = fixture(codec), planes = producer.encodeRaw(raw, codec), original = gzipSync(raw), posts = [], requests = [], indices = producer.definitions[codec].lanes === 1;
if (indices) planes[0] ^= 1; const packed = gzipSync(planes); if (!indices) packed[packed.length - 5] ^= 128;
const scope = { Blob, Response, DecompressionStream, ReadableStream, Uint8Array, Uint16Array, Uint32Array, Float32Array, Float64Array, DataView, ArrayBuffer, Map, Set, WebAssembly, crypto: webcrypto, atob: s => Buffer.from(s, 'base64').toString('binary'), setTimeout, clearTimeout };
scope.self = scope; scope.compileVisibility = () => {}; scope.fetch = async u => { requests.push(u); return new Response(original); }; scope.postMessage = r => posts.push(r); vm.runInNewContext(workerSource, scope);
await scope.onmessage({ data: { index: 0, url: 'https://scene.test/original.gz', rawBytes: raw.length, sha256: hash(raw), shuffle: 0, buckets: [], transport: { codec, bytes: packed.length, buffer: Uint8Array.from(packed).buffer } } });
assert.equal(posts.length, 1); assert.equal(posts[0].codec, 'legacy'); assert.ok(posts[0].fallbackReason); assert.deepEqual(Buffer.from(posts[0].buffer), Buffer.from(raw)); assert.deepEqual(requests, ['https://scene.test/original.gz']); });
}
test('integer SIMD kernel provenance, imported arena and three-tile carry/reset are exact', async () => { assert.equal(hash(scOuter.YY.__kernel), '25917253b40594f0de75aa2103903f6bc5ff1fc37bae482de6e9513884b46750');
assert.equal(hash(fs.readFileSync(path.join(H.APP, 'tools/scene-startup-delta.wat'))), '16cc643a15a837ebe4fc3c7a03466e953b239eb68d4432fcccdf9aef7aa1178a'); const module = new WebAssembly.Module(scOuter.YY.__kernel);
assert.deepEqual(WebAssembly.Module.imports(module), [{ module: 'env', name: 'memory', kind: 'memory' }]); assert.deepEqual(WebAssembly.Module.exports(module).map(x => x.name), ['reset', 'undo']);
const codec = 'gzip-u32x8-zigzag-v1', scope = { Blob, Response, DecompressionStream, ReadableStream, Uint8Array, Uint16Array, Uint32Array, Float32Array, Float64Array, DataView, ArrayBuffer, Map, Set, WebAssembly, crypto: webcrypto, atob: s => Buffer.from(s, 'base64').toString('binary'), setTimeout, clearTimeout };
scope.self = scope; scope.compileVisibility = () => {}; scope.fetch = () => { throw Error('Unexpected fallback'); }; scope.postMessage = r => { scope.last = r; };
vm.runInNewContext(workerSource + '\nself.inspect=()=>({active:!!deltaKernelState,bytes:wasm32State.instance.exports.memory.buffer.byteLength,memory:wasm32State.instance.exports.memory});', scope); for (const rows of [16385, 8193]) {
const raw = fixture(codec, rows); raw[0] = rows & 255; const packed = gzipSync(producer.encodeRaw(raw, codec));
await scope.onmessage({ data: { index: 0, url: 'https://scene.test/a.gz', rawBytes: raw.length, sha256: hash(raw), shuffle: 32, buckets: [], transport: { codec, bytes: packed.length, buffer: Uint8Array.from(packed).buffer } } });
assert.equal(scope.last.codec, codec); assert.deepEqual(Buffer.from(scope.last.buffer), Buffer.from(raw)); assert.equal(scope.inspect().active, true); assert.equal(scope.inspect().bytes, 524288); }
assert.throws(() => scope.inspect().memory.grow(1), RangeError); });
test('column startup restores both record strides, untouched padding and opaque bits in the actual worker', async () => { const { shuffle4, reorder } = require('../tools/bake-instance-columns.cjs'), raw = Buffer.alloc(292 * 4);
for (let i = 0; i < 292; i++) raw.writeUInt32LE(Math.imul(i + 1, 0x6c8e9cf5) >>> 0, i * 4); for (const [i, word] of [0x80000000, 0x7fc01234, 0x7fffffff, 0xffffffff].entries()) raw.writeUInt32LE(word, (10 + i) * 4);
const record = (count, data, spatial) => ({ count, detailWidth: 0, data: { offset: data * 4, length: 28 * count }, spatial: { offset: spatial * 4, length: 5 * count } });
const buckets = [record(2, 205, 275), record(6, 3, 173)], spans = buckets.flatMap(b => [{ ...b.data, width: 28 }, { ...b.spatial, width: 5 }]).sort((a, b) => a.offset - b.offset);
const encoded = reorder(raw, spans, true), packed = gzipSync(shuffle4(encoded, true)); assert.deepEqual(reorder(encoded, spans, false), raw); for (const corrupt of [false, true]) {
const scope = { Blob, Response, DecompressionStream, ReadableStream, Uint8Array, Uint16Array, Uint32Array, Float32Array, Float64Array, DataView, ArrayBuffer, Map, Set, WebAssembly, crypto: webcrypto, atob: s => Buffer.from(s, 'base64').toString('binary'), setTimeout, clearTimeout };
const visibility = H.createContext(); H.loadScripts(visibility, ['visibility']); scope.self = scope; scope.compileVisibility = visibility.YY.Visibility.compile; const posts = [], calls = [];
scope.fetch = async url => { calls.push(url); return new Response(gzipSync(shuffle4(raw, true))); }; scope.postMessage = x => posts.push(x); vm.runInNewContext(workerSource, scope);
const input = Uint8Array.from(packed); if (corrupt) input[input.length - 5] ^= 2;
await scope.onmessage({ data: { index: 0, url: 'https://scene.test/instances.gz', rawBytes: raw.length, sha256: hash(raw), shuffle: 4, buckets, transport: { codec: 'gzip-instance-columns-v1', bytes: input.byteLength, buffer: input.buffer } } });
assert.equal(posts.length, 1); assert.equal(posts[0].error, undefined); assert.deepEqual(Buffer.from(posts[0].buffer), raw);
assert.equal(posts[0].codec, corrupt ? 'legacy' : 'gzip-instance-columns-v1'); assert.equal(calls.length, corrupt ? 1 : 0); } });
test('a clean bake recovers only exact approved delta bytes', t => { const { restoreMissing } = require('../../scripts/restore-startup-delta.cjs'), dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'approved-delta-'));
t.after(() => fs.rmSync(dir, { recursive: true, force: true })); const raw = Buffer.from(fixture('gzip-u16-zigzag-v1', 1000)), input = gzipSync(producer.shuffle(raw, 2), { level: 9 }), file = 'chunk-' + hash(input).slice(0, 24) + '.bin.gz';
const chunk = { file, rawBytes: raw.length, sha256: hash(raw), kind: 'mesh', shuffle: 2 }, manifest = Buffer.from(JSON.stringify({ sourceHash: 'fixture', chunks: [chunk] }));
const codec = producer.codecFor(chunk), packed = gzipSync(producer.encodeRaw(raw, codec), { level: 9 });
const row = { index: 0, file: 'startup-delta-' + hash(packed).slice(0, 24) + '.bin.gz', codec, bytes: packed.length, sha256: hash(packed), rawSHA256: hash(raw), sourceFile: file, sourceSHA256: hash(input) };
const encoder = fs.readFileSync(require.resolve('../../scripts/build-startup-codec.cjs')), approval = { schema: 1, sourceHash: 'fixture', parentManifestSHA256: hash(manifest), encoderSHA256: hash(encoder), chunks: [row] };
const receipt = path.join(dir, 'approval.json'), output = path.join(dir, row.file); fs.writeFileSync(path.join(dir, 'manifest.json'), manifest); fs.writeFileSync(path.join(dir, file), input);
fs.writeFileSync(receipt, JSON.stringify({ ...approval, parentManifestSHA256: 'other' })); assert.equal(restoreMissing(dir, receipt), 0); assert.equal(fs.existsSync(output), false);
fs.writeFileSync(receipt, JSON.stringify(approval)); assert.equal(restoreMissing(dir, receipt), 1); assert.deepEqual(fs.readFileSync(output), packed); assert.equal(restoreMissing(dir, receipt), 0);
fs.unlinkSync(output); fs.writeFileSync(path.join(dir, file), 'damaged input'); assert.throws(() => restoreMissing(dir, receipt), /checksum/); assert.equal(fs.existsSync(output), false); });
test('final span packing retains implicit, split, overlapping and empty views and protects other consumers', t => { const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'scene-spans-'));
t.after(() => fs.rmSync(dir, { recursive: true, force: true })); const { compact } = require('../tools/compact-instance-spans.cjs'), { shuffle4 } = require('../tools/bake-instance-columns.cjs');
const mkChunk = (index, size = 96 * 1024) => { const r = Buffer.alloc(size); for (let k = 0; k < size; k++) r[k] = size === 32 ? 0 : (k * 59 + index * 7) & 255;
const gz = gzipSync(r, { level: 6 }), key = hash(gz).slice(0, 24), file = 'chunk-' + key + '.bin.gz', fallback = 'chunk-' + key + '.js';
fs.writeFileSync(path.join(dir, file), gz); fs.writeFileSync(path.join(dir, fallback), 'YY.SceneCache46.receive("' + key + '","' + gz.toString('base64') + '");');
return { kind: 'instances', key, file, fallback, bytes: gz.length, rawBytes: size, shuffle: 0, sha256: hash(r) }; }; const view = (chunk, offset, length) => chunk === undefined ? { offset, length } : { chunk, offset, length };
const chunks = Array.from({ length: 8 }, (_, i) => mkChunk(i, i === 7 ? 32 : undefined)); chunks[4].alternative = { codec: 'opaque-to-packer' }; chunks[7].kind = 'mesh';
const buckets = [{ count: 1, data: view(0, 512, 28), spatial: view(undefined, 528, 5) }, { count: 1, data: view(0, 3072, 28), spatial: view(1, 2048, 5) }, { count: 0, data: view(0, 8096, 0), spatial: view(undefined, 8096, 0) }];
const scene = { chunks, buckets, meshes: [{ buffer: view(3, 0, 8) }], futureConsumer: { opaque: view(2, 3072, 28) }, codecProvenance: { selectedIndices: [6] } }; const before = structuredClone(scene), result = compact(dir, scene, shuffle4);
assert.deepEqual(result.changes.map(([index]) => index), [0, 1, 5]); assert.equal(chunks[0].rawBytes, 224); assert.equal(chunks[1].rawBytes, 20); assert.equal(chunks[5].file, chunks[7].file); assert.equal(chunks[5].rawBytes, 32);
assert.equal(buckets[0].spatial.offset, 16); assert.equal(buckets[1].data.offset, 112); assert.equal(buckets[2].spatial.offset, 224); assert.ok(!Object.hasOwn(buckets[0].spatial, 'chunk'));
const read = (s, b, field) => { const r = b[field], c = s.chunks[r.chunk ?? b.data.chunk]; return zlib.gunzipSync(fs.readFileSync(path.join(dir, c.file))).subarray(r.offset, r.offset + r.length * 4); };
for (let i = 0; i < buckets.length; i++) for (const field of ['data', 'spatial']) assert.deepEqual(read(before, before.buckets[i], field), read(scene, buckets[i], field));
const bad = structuredClone(before); bad.buckets[0].dataHash = 'invalid'; assert.throws(() => compact(dir, bad, shuffle4)); }); }
// --- scene-stream ---
{ const { webcrypto } = crypto, { gzipSync } = zlib; function host(fetch) {
const ctx = { YY: {}, URL, Uint8Array, ArrayBuffer, AbortController, ReadableStream, DecompressionStream, WebAssembly, crypto: webcrypto, location: { protocol: 'https:', origin: 'https://scene.test' }, fetch };
vm.runInNewContext(sceneCacheSrc.replace(exportAnchor, ' Y.__stream={createTransport,workerSource};\n' + exportAnchor), ctx); return ctx; }
function fixture(options = {}) { const bodies = [Uint8Array.from([1, 2, 3, 4, 5]), Uint8Array.from([6, 7, 8])], calls = [];
const m = { sourceHash: 'same-source', chunks: [{ bytes: 3 }, { bytes: 2 }, { bytes: 3 }], transport: { version: 1, sourceHash: 'same-source', parts: [{ file: 'startup-' + 'a'.repeat(24) + '.bin', bytes: 5, entries: [{ index: 0, bytes: 3, codec: 'legacy' }, { index: 1, bytes: 2, codec: 'legacy' }] }, { file: 'startup-' + 'b'.repeat(24) + '.bin', bytes: 3, entries: [{ index: 2, bytes: 3, codec: 'legacy' }] }] } };
const ctx = host(async (url, init) => { const index = calls.length; calls.push({ url, init }); return options.fetch ? options.fetch(index, init) : new Response(bodies[index]); });
return { ctx, m, calls, create: () => ctx.YY.__stream.createTransport(m, 'https://scene.test/cache/', [0, 1, 2], () => null) }; }
test('stream reproduces ordered opaque chunks over part/read boundaries and remains demand driven', async () => { const f = fixture(), s = f.create(); assert.ok(await s.start()); assert.equal(f.calls.length, 1);
const second = s.get(1), first = await s.get(0); assert.deepEqual([...new Uint8Array(first.buffer)], [1, 2, 3]); s.release(first.bytes);
const b = await second; assert.deepEqual([...new Uint8Array(b.buffer)], [4, 5]); s.release(b.bytes); assert.equal(f.calls.length, 1);
const c = await s.get(2); assert.deepEqual([...new Uint8Array(c.buffer)], [6, 7, 8]); s.release(c.bytes); await s.finish();
assert.equal(f.calls.length, 2); assert.equal(s.stats.bytes, 8); assert.equal(s.stats.chunks, 3); assert.equal(s.stats.heldBytes, 0);
assert.ok(s.stats.peakCompressedBytes <= 10); assert.ok(s.stats.byobReads >= 3); assert.equal(s.stats.byobTransfers, s.stats.byobReads); s.dispose(); assert.equal(s.stats.disposed, true); });
test('untrusted descriptor paths, size/order/codec/source mismatch keep original transport without fetching', () => {
for (const edit of [m => m.transport.sourceHash = 'other', m => m.transport.parts[0].file = '../x', m => m.transport.parts[0].bytes++, m => m.transport.parts[0].entries[0].bytes++, m => m.transport.parts[0].entries[0].codec = 'unknown', m => m.transport.parts[0].entries.reverse(), m => m.transport.parts.pop()]) {
const f = fixture(); edit(f.m); assert.equal(f.create(), null); assert.equal(f.calls.length, 0); } });
test('local-file and unsupported streaming capabilities use original transport', () => {
for (const feature of ['file', 'ReadableStream', 'DecompressionStream', 'crypto']) { const f = fixture(); if (feature === 'file') f.ctx.location.protocol = 'file:'; else f.ctx[feature] = undefined; assert.equal(f.create(), null); } });
test('first pack unavailable falls back before a chunk or decoder is published', async () => { const f = fixture({ fetch: () => new Response('', { status: 404 }) }), s = f.create(); assert.equal(await s.start(), false); assert.equal(s.stats.mode, 'legacy'); assert.equal(s.stats.chunks, 0); s.dispose(); });
test('truncation rejects the waiting chunk and the full completion barrier', async () => { const f = fixture({ fetch: () => new Response(Uint8Array.of(1, 2)) }), s = f.create(); await s.start(); await assert.rejects(s.get(0), /Incomplete/); await assert.rejects(s.finish(), /Incomplete/); s.dispose(); });
test('extra bytes cannot pass the final readiness barrier', async () => { const f = fixture({ fetch: () => new Response(Uint8Array.of(1, 2, 3, 4, 5, 6)) }), s = f.create(); await s.start(); for (const i of [0, 1]) { const r = await s.get(i); s.release(r.bytes); } await assert.rejects(s.finish(), /Unexpected/); s.dispose(); });
test('disposal aborts a stalled body and rejects pending decoder demand', async () => { let cancelled = 0; const f = fixture({ fetch: () => new Response(new ReadableStream({ type: 'bytes', cancel() { cancelled++; } })) }), s = f.create(); await s.start(); const pending = s.get(0); s.dispose(); await assert.rejects(pending, /interrupted/); await assert.rejects(s.get(1), /interrupted/); assert.equal(cancelled, 1); assert.equal(s.stats.disposed, true); });
test('non-byte response retains the original transport before any publication', async () => { const f = fixture({ fetch: () => new Response(new ReadableStream({ start(c) { c.close(); } })) }), s = f.create(); assert.equal(await s.start(), false); assert.equal(s.stats.mode, 'legacy'); assert.equal(s.stats.chunks, 0); s.dispose(); });
test('a second part failure stays terminal without cross-job or script retries', async () => { const f = fixture({ fetch: i => i ? new Response('', { status: 503 }) : new Response(Uint8Array.of(1, 2, 3, 4, 5)) }), s = f.create(); await s.start(); for (const i of [0, 1]) { const r = await s.get(i); s.release(r.bytes); } await assert.rejects(s.get(2), /HTTP 503/); await assert.rejects(s.finish(), /HTTP 503/); assert.equal(f.calls.length, 2); s.dispose(); });
test('actual worker decodes transferred legacy bytes, verifies raw SHA and makes no chunk fetch', async () => {
const ctx = host(() => {}), raw = Uint8Array.from({ length: 64 }, (_, i) => i), packed = gzipSync(raw), posts = [], requests = [];
const scope = { Blob, Response, DecompressionStream, ReadableStream, Uint8Array, Uint32Array, Float32Array, Float64Array, ArrayBuffer, Map, Set, WebAssembly, crypto: webcrypto, atob: s => Buffer.from(s, 'base64').toString('binary'), setTimeout, clearTimeout };
scope.self = scope; scope.compileVisibility = () => {}; scope.fetch = async u => { requests.push(u); throw Error('Unexpected fetch'); }; scope.postMessage = r => posts.push(r); vm.runInNewContext(ctx.YY.__stream.workerSource, scope);
await scope.onmessage({ data: { index: 0, url: 'https://scene.test/a.gz', rawBytes: raw.length, sha256: hash(raw), shuffle: 0, buckets: [], transport: { codec: 'legacy', buffer: Uint8Array.from(packed).buffer } } });
assert.equal(posts.length, 1); assert.equal(posts[0].codec, 'legacy'); assert.deepEqual([...new Uint8Array(posts[0].buffer)], [...raw]); assert.deepEqual(requests, []); });
for (const corrupt of [false, true]) test('actual worker stream modern ' + (corrupt ? 'SHA failure falls back to original legacy exactly once' : 'decodes verified bytes without a chunk fetch'), async () => {
const ctx = host(() => {}), raw = Uint8Array.from({ length: 64 }, (_, i) => i), good = gzipSync(raw), packed = gzipSync(corrupt ? new Uint8Array(raw.length) : raw), posts = [], requests = [];
const scope = { Blob, Response, DecompressionStream, ReadableStream, Uint8Array, Uint32Array, Float32Array, Float64Array, ArrayBuffer, Map, Set, WebAssembly, crypto: webcrypto, atob: s => Buffer.from(s, 'base64').toString('binary'), setTimeout, clearTimeout };
scope.self = scope; scope.compileVisibility = () => {}; scope.fetch = async u => { requests.push(u); return new Response(good); }; scope.postMessage = r => posts.push(r);
scope.__decoder = async () => ({ MeshoptDecoder: { supported: true, ready: Promise.resolve(), decodeVertexBuffer(out, _c, _s, input) { out.set(input); } } });
vm.runInNewContext(ctx.YY.__stream.workerSource.replace('import(url)', '__decoder(url)'), scope); const codec = 'gzip-meshopt-attributes-v1', url = 'https://scene.test/original.gz';
await scope.onmessage({ data: { index: 0, url, rawBytes: raw.length, sha256: hash(raw), shuffle: 0, buckets: [], decoderURL: 'https://scene.test/decoder.mjs', alternative: { codec, url: 'https://scene.test/modern.gz', bytes: packed.length, decodedBytes: raw.length, count: 16, stride: 4, sha256: 'a'.repeat(64) }, transport: { codec, buffer: Uint8Array.from(packed).buffer } } });
assert.equal(posts.length, 1); assert.equal(posts[0].codec, corrupt ? 'legacy' : codec); assert.deepEqual([...new Uint8Array(posts[0].buffer)], [...raw]); assert.deepEqual(requests, corrupt ? [url] : []); if (corrupt) assert.match(posts[0].fallbackReason, /checksum/);
}); }
// --- scene-unshuffle46 ---
{ const decoder = () => { const worker = vm.createContext({ self: {}, Uint8Array, Uint32Array }); vm.runInContext(workerSource, worker); return worker.unshuffle; };
const arrange = (bytes, width) => { const out = new Uint8Array(bytes.length); let q = 0; for (let lane = 0; lane < width; lane++) for (let i = lane; i < bytes.length; i += width) out[q++] = bytes[i]; return out.buffer; };
test('scene byte restoration preserves every bit, including uneven lanes and big-endian fallback', () => { const restore = decoder(); assert.equal(typeof restore, 'function');
for (const width of [1, 2, 3, 4, 7, 8, 16, 28, 32, 64]) for (let length = 0; length < 1100; length++) {
const bytes = Uint8Array.from({ length }, (_, i) => (i * 197 + (i >> 3) * 89 + length) & 255), shuffled = arrange(bytes, width), encodedBefore = new Uint8Array(shuffled).slice();
for (const little of [true, false]) assert.deepEqual(new Uint8Array(restore(shuffled, width, little)), bytes); assert.deepEqual(new Uint8Array(shuffled), encodedBefore); } });
test('the worker hashes restored original bytes and transfers them only after verification', async () => {
const { gzipSync } = zlib, raw = Uint8Array.from({ length: 68 }, (_, i) => (i * 197 + 89) & 255), packed = gzipSync(new Uint8Array(arrange(raw, 4))); for (const matches of [true, false]) {
let release, hashStarted, hashInput, reply, transferCount = 0; const gatedHash = new Promise(r => release = r), started = new Promise(r => hashStarted = r);
const c_crypto = { subtle: { digest(algorithm, buffer) { assert.equal(algorithm, 'SHA-256'); hashInput = new Uint8Array(buffer).slice(); hashStarted(); return gatedHash; } } };
const c = vm.createContext({ Uint8Array, Uint32Array, Blob, Response, DecompressionStream, ReadableStream, atob: s => Buffer.from(s, 'base64').toString('binary'), crypto: c_crypto, self: { crypto: c_crypto, postMessage(data, transfers) { transferCount = transfers?.length || 0; reply = structuredClone(data, { transfer: transfers || [] }); } } });
vm.runInNewContext(workerSource, c); const pending = c.self.onmessage({ data: { index: 7, encoded: packed.toString('base64'), rawBytes: raw.length, shuffle: 4, sha256: '00'.repeat(32) } });
await Promise.race([started, pending.then(() => { throw Error('Worker finished before reaching raw SHA verification'); })]); assert.deepEqual(hashInput, raw); assert.equal(reply, undefined);
release(new Uint8Array(32).fill(matches ? 0 : 1).buffer); await pending;
if (matches) { assert.equal(reply.index, 7); assert.equal(reply.error, undefined); assert.equal(transferCount, 1); assert.deepEqual(new Uint8Array(reply.buffer), raw); }
else { assert.match(reply.error, /checksum mismatch/); assert.equal(reply.buffer, undefined); assert.equal(transferCount, 0); } } });
test('network stream and offline chunk decode the same bytes and reject damaged data', async () => {
const { gzipSync } = zlib, { webcrypto } = crypto, bytes = Uint8Array.from({ length: 4099 }, (_, i) => (i * 197 + (i >> 3) * 89) & 255), packed = gzipSync(new Uint8Array(arrange(bytes, 32))), digest = hash(bytes);
async function run(options = {}) { let reply, wholeBodyReads = 0, fetches = 0; const data = options.corrupt ? packed.subarray(0, packed.length - 8) : packed;
const c = vm.createContext({ Uint8Array, Uint32Array, Blob, Response, DecompressionStream, ReadableStream, atob: s => Buffer.from(s, 'base64').toString('binary'), crypto: webcrypto, self: { crypto: webcrypto, postMessage: r => { reply = r; } }, fetch: async () => { fetches++; const response = new Response(data, { status: options.status || 200 }); return { ok: response.ok, status: response.status, get body() { throw Error('Compressed response must be consumed once before decompression'); }, arrayBuffer() { wholeBodyReads++; return response.arrayBuffer(); } }; } });
vm.runInNewContext(workerSource, c);
await c.self.onmessage({ data: { index: 7, url: 'https://fixture/chunk.gz', rawBytes: options.rawBytes || bytes.length, shuffle: 32, sha256: options.digest || digest, ...(options.offline ? { encoded: packed.toString('base64') } : {}) } });
assert.equal(wholeBodyReads, options.offline || options.status === 404 ? 0 : 1); assert.equal(fetches, options.offline ? 0 : 1); return reply; }
for (const offline of [false, true]) { const r = await run({ offline }); assert.equal(r.index, 7); assert.equal(r.error, undefined); assert.deepEqual(new Uint8Array(r.buffer), bytes); }
assert.match((await run({ rawBytes: bytes.length + 1 })).error, /Incomplete scene chunk/); assert.match((await run({ digest: 'wrong' })).error, /checksum mismatch/); assert.match((await run({ status: 404 })).error, /HTTP 404/);
assert.ok((await run({ corrupt: true })).error); });
test('worker visibility compilation preserves every metadata field and transfers original ordered records', async () => {
const { gzipSync } = zlib, { webcrypto } = crypto, vis = H.createContext(); H.loadScripts(vis, ['visibility']); const V = vis.YY.Visibility;
for (const count of [1, 63, 128, 193]) for (const detailWidth of [0, .025]) for (const offline of [false, true]) {
const raw = new ArrayBuffer(count * 33 * 4), data = new Float32Array(raw, 0, count * 28), spatial = new Float32Array(raw, count * 28 * 4, count * 5);
for (let k = 0; k < count; k++) { const i = k * 28, j = k * 5; data[i] = 1 + k % 3; data[i + 5] = 2; data[i + 10] = .5; data[i + 15] = 1; data[i + 20] = [8, 38, 45, 6][k % 4]; data[i + 21] = k % 9 === 0 ? 950002 : 55; data[i + 23] = k % 5 - 2; spatial.set([k * 1.3, 2 - k % 7, -k, 1 + k % 4, k % 2 ? .02 : 2], j); }
const expected = { data, spatial, detailWidth }; V.compile(expected); delete expected.data; delete expected.spatial; delete expected.detailWidth;
const bytes = new Uint8Array(raw), packed = gzipSync(new Uint8Array(arrange(bytes, 32))), sha256 = hash(bytes); let reply, transferCount;
const c = vm.createContext({ Uint8Array, Uint32Array, Float32Array, Float64Array, ArrayBuffer, Blob, Response, DecompressionStream, ReadableStream, atob: s => Buffer.from(s, 'base64').toString('binary'), crypto: webcrypto, self: { crypto: webcrypto, postMessage: (r, transfer) => { transferCount = transfer?.length; reply = structuredClone(r, { transfer: transfer || [] }); } }, fetch: async () => new Response(packed) });
vm.runInNewContext(workerSource + '\nconst essential=new Set(' + JSON.stringify(V.essentialMaterials) + ');self.compileVisibility=' + V.compile.toString() + ';', c);
await c.self.onmessage({ data: { index: 1, url: 'https://fixture/chunk.gz', rawBytes: raw.byteLength, shuffle: 32, sha256, buckets: [{ count, detailWidth, data: { offset: 0, length: count * 28 }, spatial: { offset: count * 28 * 4, length: count * 5 } }], ...(offline ? { encoded: packed.toString('base64') } : {}) } });
assert.equal(reply.error, undefined); assert.deepEqual(new Uint8Array(reply.buffer), bytes); assert.deepEqual(reply.compiled[0], structuredClone(expected)); assert.ok(transferCount >= 2); } });
test('metadata may overlap hashing but neither records nor metadata escape before verification', async () => { const { gzipSync } = zlib; for (const matches of [true, false]) {
let release, compiled, reply; const hashReady = new Promise(r => release = r), metadataReady = new Promise(r => compiled = r), vis = H.createContext(); H.loadScripts(vis, ['visibility']);
const c_crypto = { subtle: { digest: () => hashReady } }, raw = new Uint8Array(132), packed = gzipSync(raw);
const c = vm.createContext({ Uint8Array, Uint32Array, Float32Array, ArrayBuffer, Blob, Response, DecompressionStream, ReadableStream, atob: s => Buffer.from(s, 'base64').toString('binary'), crypto: c_crypto, self: { crypto: c_crypto, compileVisibility(bucket, allocate) { vis.YY.Visibility.compile(bucket, allocate); compiled(); }, postMessage: r => { reply = r; } }, fetch: async () => new Response(packed) });
vm.runInNewContext(workerSource, c);
const pending = c.self.onmessage({ data: { index: 1, url: 'https://fixture/chunk.gz', rawBytes: 132, shuffle: 0, sha256: '00'.repeat(32), buckets: [{ count: 1, detailWidth: 0, data: { offset: 0, length: 28 }, spatial: { offset: 112, length: 5 } }] } });
await metadataReady; assert.equal(reply, undefined); release(new Uint8Array(32).fill(matches ? 0 : 1).buffer); await pending;
if (matches) { assert.equal(reply.error, undefined); assert.deepEqual(new Uint8Array(reply.buffer), raw); } else { assert.match(reply.error, /checksum mismatch/); assert.equal(reply.buffer, undefined); assert.equal(reply.compiled, undefined); }
} });
test('one response is prefetched during decoding and reused only after its own verification', async () => {
const { gzipSync } = zlib, { webcrypto } = crypto, bytes = new Uint8Array(64).fill(17), packed = gzipSync(bytes), digest = hash(bytes); for (const failure of [null, 'checksum', 'http', 'network']) {
let release, hashStarted, hashes = 0; const firstHash = new Promise(r => release = r), started = new Promise(r => hashStarted = r), fetches = [], replies = [];
const c_crypto = { subtle: { digest(...args) { hashes++; if (hashes === 1) { hashStarted(); return firstHash; } return webcrypto.subtle.digest(...args); } } };
const c = vm.createContext({ Uint8Array, Uint32Array, Blob, Response, DecompressionStream, ReadableStream, AbortController, atob: s => Buffer.from(s, 'base64').toString('binary'), crypto: c_crypto, self: { crypto: c_crypto, postMessage: r => replies.push(r) }, fetch: async url => { fetches.push(url); if (url === 'second' && failure === 'network') throw Error('prefetch network failure'); return new Response(url === 'second' && failure === 'checksum' ? gzipSync(new Uint8Array(64).fill(18)) : packed, { status: url === 'second' && failure === 'http' ? 404 : 200 }); } });
vm.runInNewContext(workerSource, c); const message = (index, url, prefetchURL) => ({ data: { index, url, prefetchURL, rawBytes: bytes.length, shuffle: 0, sha256: digest } }); const active = c.self.onmessage(message(0, 'first', 'second'));
await Promise.race([started, active.then(() => { throw Error('Worker finished before the first checksum'); })]); assert.deepEqual(fetches, ['first', 'second']); assert.equal(hashes, 1); assert.equal(replies.length, 0);
release(await webcrypto.subtle.digest('SHA-256', bytes)); await active; await c.self.onmessage(message(1, 'second', undefined)); assert.deepEqual(fetches, ['first', 'second']); assert.deepEqual(new Uint8Array(replies[0].buffer), bytes);
if (failure) { assert.ok(replies[1].error); assert.equal(replies[1].buffer, undefined); } else assert.deepEqual(new Uint8Array(replies[1].buffer), bytes); } });
test('restoration preserves special 32-bit payloads without numeric conversion', () => {
const restore = decoder(), bytes = new Uint8Array(new Uint32Array([0, 0x80000000, 0x7fffffff, 0xffffffff, 0x7fc00001, 0xffc01234, 0x0000ffff, 0xffff0000]).buffer);
for (const width of [2, 4, 16, 32]) for (const little of [true, false]) assert.deepEqual(new Uint8Array(restore(arrange(bytes, width), width, little)), bytes); }); }
// --- scene-upload-budget46 ---
{ async function load(chunks, cost, options = {}) { let clock = 0, yields = 0, workers = 0, terminated = 0, vertices = 0, indices = 0, instances = 0, finished = false; const progress = [];
const manifest = { version: 2, base: './scene/', atlas: 'atlas.png', chunks: Array.from({ length: chunks }, (_, i) => ({ file: i + '.bin', rawBytes: 64 })), meshes: Array.from({ length: chunks }, (_, i) => ({ buffer: { chunk: i, offset: 0, length: 8 }, indices: { chunk: i, offset: 32 }, indexType: 'uint16', vertexCount: 3 })), buckets: Array.from({ length: chunks }, (_, i) => ({ mesh: i, data: { chunk: i, offset: 0, length: 1 }, spatial: { offset: 4, length: 1 } })), campus: { registryIds: [] }, packedStats: { compressedBytes: 1 }, sourceHash: 'fixture' };
if (options.meshOnly) manifest.buckets = []; const buffers = [], copiedVertices = [], copiedIndices = [], retained = [];
const engine = { beginPrepared() {}, preparedVertices(_i, v) { copiedVertices.push(Array.from(v)); vertices++; clock += cost; }, preparedIndices(_i, v) { copiedIndices.push(Array.from(v)); indices++; clock += cost; }, preparedInstances(_r, v) { retained.push(v); instances++; clock += cost; }, setAtlas() {}, async finishPrepared() { finished = true; } };
const Y = { SCENE_PACKAGE46: manifest, CAMPUS: { features: [] } }; class Worker { constructor() { workers++; }
postMessage(m) { assert.ok(!this.active); this.active = true; if (this.prefetchURL) assert.equal(m.url, this.prefetchURL); this.prefetchURL = m.prefetchURL;
const buffer = new ArrayBuffer(64); new Float32Array(buffer, 0, 8).set([1, 2, 3, 4, 5, 6, 7, 8]); new Uint16Array(buffer, 32, 3).set([2, 1, 0]); if (options.withoutTransfer) Object.defineProperty(buffer, 'transfer', { value: undefined });
buffers.push(buffer); queueMicrotask(() => { clock += options.decodeWait || 0; this.active = false; this.onmessage({ data: { index: m.index, buffer, compiled: m.buckets.map(() => ({})) } }); }); }
terminate() { terminated++; } }
class Image { set src(_v) { queueMicrotask(() => this.onload()); } }
const c = vm.createContext({ YY: Y, location: { protocol: 'http:' }, document: { baseURI: 'http://localhost/' }, URL, Blob, Worker, Image, performance: { now: () => clock }, requestAnimationFrame(cb) { yields++; clock += 16; queueMicrotask(() => cb(clock)); }, queueMicrotask });
H.loadScripts(c, ['visibility', 'scene-cache46']); const prepared = options.prewarm ? Y.SceneCache46.warmup() : undefined; if (prepared) { assert.equal(workers, 2); assert.equal(vertices, 0); }
await Y.SceneCache46.load(engine, (n, total) => progress.push([n, total]), prepared); prepared?.dispose(); assert.equal(workers, 2); assert.equal(terminated, 2); assert.equal(vertices, chunks); assert.equal(indices, chunks);
assert.equal(instances, options.meshOnly ? 0 : chunks); assert.equal(finished, true); assert.deepEqual(progress.map(x => x[0]).sort((a, b) => a - b), Array.from({ length: chunks }, (_, i) => i + 1));
return options.inspect ? { buffers, copiedVertices, copiedIndices, retained } : yields; }
test('small completed chunks do not each force an idle frame', async () => assert.equal(await load(6, .1), 0));
test('upload work still yields when the seven millisecond budget is exhausted', async () => { const yields = await load(12, 2); assert.ok(yields > 0 && yields < 12 * 3); });
test('split instance rows and bounds reach visibility together in either worker completion order', async () => { for (const first of [0, 1]) {
const jobs = [], published = [], record = { mesh: 0, count: 1, data: { chunk: 0, offset: 0, length: 28 }, spatial: { chunk: 1, offset: 0, length: 5 }, finishRuns: [0, 1, 0] };
const manifest = { version: 2, base: './', atlas: 'atlas.png', meshes: [{ buffer: { chunk: 0, offset: 0, length: 8 } }], chunks: [{ file: 'rows', rawBytes: 112 }, { file: 'bounds', rawBytes: 20 }], buckets: [record], siteColours: [[1, 2, 3, 4]], campus: { registryIds: [] }, packedStats: { compressedBytes: 1 } };
class Worker { postMessage(m) { assert.equal(m.buckets.length, 0); if (m.index === 0) { assert.deepEqual([...m.splitFinishes[0].finishRuns], [0, 1, 0]); assert.equal(m.siteColours, manifest.siteColours); } const buffer = new ArrayBuffer(m.rawBytes); new Float32Array(buffer).fill(m.index ? 37 : 11); jobs[m.index] = () => this.onmessage({ data: { buffer, compiled: [] } }); if (jobs[0] && jobs[1]) { queueMicrotask(jobs[first]); queueMicrotask(jobs[1 - first]); } } terminate() {} }
class Image { set src(_) { queueMicrotask(() => this.onload()); } }
const Y = { SCENE_PACKAGE46: manifest, CAMPUS: { features: [] }, Visibility: { essentialMaterials: [], compile() {} } };
vm.runInNewContext(sceneCacheSrc, { YY: Y, document: { baseURI: 'http://localhost/' }, location: { protocol: 'http:' }, URL, Blob, Worker, Image, performance: { now: () => 0 } });
await Y.SceneCache46.load({ beginPrepared() {}, preparedVertices() {}, setAtlas() {}, finishPrepared() {}, preparedInstances(b, rows, bounds, compiled, painted) { published.push({ b, rows, bounds, compiled, painted }); } });
assert.equal(published.length, 1); const v = published[0]; assert.equal(v.b, record); assert.equal(v.compiled, null); assert.equal(v.painted, true);
assert.deepEqual([...v.rows], Array(28).fill(11)); assert.deepEqual([...v.bounds], Array(5).fill(37)); } });
test('geometry backing buffers detach only after both GPU uploads, while instance views stay live', async () => { const mesh = await load(4, 2, { meshOnly: true, inspect: true }); assert.ok(mesh.buffers.every(b => b.byteLength === 0));
for (const v of mesh.copiedVertices) assert.deepEqual(v, [1, 2, 3, 4, 5, 6, 7, 8]); for (const v of mesh.copiedIndices) assert.deepEqual(v, [2, 1, 0]);
const mixed = await load(4, 2, { inspect: true }); assert.ok(mixed.buffers.every(b => b.byteLength === 64)); assert.ok(mixed.retained.every(v => v[0] === 1));
const fallback = await load(2, 2, { meshOnly: true, inspect: true, withoutTransfer: true }); assert.ok(fallback.buffers.every(b => b.byteLength === 64)); assert.deepEqual(fallback.copiedIndices[0], [2, 1, 0]); });
test('instance-heavy chunks start early without changing manifest or dropping mesh chunks', () => { const Y = {}; vm.runInNewContext(sceneCacheSrc, { YY: Y });
const chunks = [{ rawBytes: 100 }, { rawBytes: 90 }, { rawBytes: 80 }, { rawBytes: 140 }, { rawBytes: 20 }], contents = [[], [], [{}], [{}], []].map(buckets => ({ buckets })), before = JSON.stringify({ chunks, contents });
assert.deepEqual(Array.from(Y.SceneCache46.decodeOrder(chunks, contents)), [3, 0, 2, 1, 4]); assert.equal(JSON.stringify({ chunks, contents }), before);
assert.deepEqual(Array.from(Y.SceneCache46.decodeOrder(chunks, contents.map(() => ({ buckets: [] })))), [0, 1, 2, 3, 4]); assert.deepEqual(Array.from(Y.SceneCache46.decodeOrder([], [])), []); });
test('decoder waiting does not spend the upload budget or add idle frames', async () => { assert.equal(await load(6, .1, { decodeWait: 100 }), 0); assert.ok(await load(12, 2, { decodeWait: 100 }) > 0); });
test('warmed decoders are reused and idempotent cleanup terminates only two workers', async () => assert.equal(await load(6, .1, { prewarm: true }), 0));
test('partial decoder warmup failure releases the first worker and object URL', () => { let created = 0, terminated = 0, revoked = 0; const Y = { Visibility: { essentialMaterials: [], compile() {} } };
vm.runInNewContext(sceneCacheSrc, { YY: Y, Blob, URL: { createObjectURL: () => 'blob:fixture', revokeObjectURL() { revoked++; } }, Worker: class { constructor() { if (++created === 2) throw Error('worker startup failure'); } terminate() { terminated++; } } });
assert.throws(() => Y.SceneCache46.warmup(), /worker startup failure/); assert.equal(terminated, 1); assert.equal(revoked, 1); }); }
// --- scene-worker-descriptor ---
{ const visibility = H.readSrc('visibility'); const messageLines = sceneCacheSrc.split('\n').filter(line => line.includes('worker.postMessage({index,url:base+chunk.file,encoded,')); assert.equal(messageLines.length, 1);
const strictFields = value => value === null || typeof value !== 'object' ? value : new Proxy(value, { get(target, key) { assert.ok(Object.hasOwn(target, key)); return strictFields(target[key]); } }); function prepare(src) {
const visibilityHost = H.createContext(); H.loadScripts(visibilityHost, ['visibility']); const ctx = { Uint8Array, Uint32Array, Float32Array, Float64Array, ArrayBuffer, Map, Set, crypto: crypto.webcrypto };
ctx.self = ctx; ctx.compileVisibility = visibilityHost.YY.Visibility.compile; vm.runInNewContext(src, ctx); return ctx.prepare; }
function fixture(count, detailWidth) { const raw = new ArrayBuffer(count * 33 * 4), data = new Float32Array(raw, 0, count * 28), spatial = new Float32Array(raw, count * 28 * 4, count * 5);
for (let i = 0; i < count; i++) { const d = i * 28, s = i * 5; data[d] = data[d + 5] = data[d + 10] = data[d + 15] = 1; data[d + 20] = i % 2 ? 38 : 4; data[d + 21] = i % 3 ? 100 : 950001; data[d + 23] = i % 5; spatial.set([i, i % 4, i % 7, 1.5, 2], s); }
const record = { mesh: 0, count, data: { chunk: 0, offset: 0, length: count * 28 }, spatial: { chunk: 0, offset: count * 28 * 4, length: count * 5 }, key: 'fixture', dataHash: 'unused', spatialHash: 'unused', lods: [], qualityRole: 'unused' };
const chunk = { rawBytes: raw.byteLength, sha256: hash(raw), file: 'fixture.gz', shuffle: 0 }; let message;
vm.runInNewContext(messageLines[0], { index: 0, chunk, base: 'https://scene.test/', encoded: undefined, prefetchURL: undefined, prefetchAlternative: undefined, alternative: null, transport: undefined, chunks: [{ buckets: [record] }], m: { meshes: [{ detailWidth }] }, worker: { postMessage(value) { message = value; } } });
message.buckets = message.buckets.map(strictFields); return { raw, message }; }
test('actual worker prepare reads only fields supplied by the actual message', async () => { const run = prepare(workerSource);
for (const count of [1, 129]) for (const detailWidth of [0, 2]) { const { raw, message } = fixture(count, detailWidth), result = await run(raw, message, false); assert.equal(result.buffer, raw); assert.equal(result.compiled.length, 1); }
}); }
