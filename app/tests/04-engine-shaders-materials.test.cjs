'use strict';
const { test, assert, fs, path, vm, crypto, zlib, ...H } = require('./helpers/vm-harness.cjs');
// --- adjacent-draw46 ---
{ const { e } = H.loadEngineEnv({ scripts: ['engine'] }); const a = {}, b = {}; const item = (resource, offset, count, ranges = null, vertexCount = 36) => ({ b: { resource, vertexCount }, record: { offset, count, vao: {} }, ranges });
const expand = items => Array.from(items).flatMap(x => Array.from({ length: x.record.count }, (_, i) => ({ resource: x.b.resource, offset: x.record.offset + i * 28, ranges: x.ranges, vertexCount: x.b.vertexCount })));
test('adjacent draws preserve the exact mesh and instance sequence without mutating original records', () => {
const items = [item(a, 0, 2), item(a, 56, 3), item(a, 140, 1), item(b, 168, 2), item(a, 224, 1)], before = items.map(x => ({ ...x.record })); const g = e.groupDraws(items, 5);
assert.equal(g.drawItems.length, 3); assert.equal(g.drawClearStart, 3); assert.equal(g.drawItems[0].record.vao, items[0].record.vao); assert.deepEqual(expand(g.drawItems), expand(items)); assert.deepEqual(items.map(x => x.record), before);
});
test('ranges, gaps, different meshes, geometry lengths and transparent boundary remain separate', () => {
const items = [item(a, 0, 1), item(a, 56, 1), item(a, 84, 1, [[0, 12]]), item(a, 112, 1), item(b, 140, 1), item(b, 168, 1, null, 72), item(b, 196, 1, null, 72), item(b, 224, 1, null, 72)]; const g = e.groupDraws(items, 6);
assert.equal(g.drawItems.length, 8); assert.equal(g.drawClearStart, 6); assert.deepEqual(expand(g.drawItems), expand(items));
const clear = e.groupDraws(items, 0); assert.equal(clear.drawClearStart, 0); assert.equal(clear.drawItems.length, items.length);
const empty = e.groupDraws([], 0); assert.equal(empty.drawItems.length, 0); assert.equal(empty.drawClearStart, 0); });
test('visibility rebuilds use newly changed instance counts, not old merged records', () => { const items = [item(a, 0, 1), item(a, 28, 2)]; assert.equal(e.groupDraws(items, 2).drawItems[0].record.count, 3); items[1].record.count = 1;
assert.equal(e.groupDraws(items, 2).drawItems[0].record.count, 2); assert.equal(items[0].record.count, 1); });
test('identical meshes cannot merge across the specialized leaf shader boundary', () => { const items = [item(a, 0, 1), item(a, 28, 1), item(a, 56, 1), item(a, 84, 1)];
[true, true, false, true].forEach((leaf, i) => items[i].b.foliageIsotropic = leaf); const g = e.groupDraws(items, 4);
assert.equal(g.drawItems.length, 3); assert.equal(g.drawItems[0].record.count, 2); assert.deepEqual(expand(g.drawItems), expand(items)); });
test('adjacent geometry cannot merge across the ceramic shader boundary in either order', () => { for (const materials of [[25, 25, 18, 25], [18, 25, 25, null], [25, null, 24, 18]]) {
const items = materials.map((mat, i) => { const x = item(a, i * 28, 1); x.b.uniformMaterial = mat; return x; }); const grouped = e.groupDraws(items, items.length); assert.deepEqual(expand(grouped.drawItems), expand(items));
for (const draw of grouped.drawItems) { const start = draw.record.offset / 28;
for (let i = 0; i < draw.record.count; i++) assert.equal(draw.b.uniformMaterial === 25, materials[start + i] === 25, 'merged draw changed the shader of an instance'); }
const expected = 1 + materials.slice(1).filter((m, i) => (m === 25) !== (materials[i] === 25)).length; assert.equal(grouped.drawItems.length, expected); } });
test('reflection inputs preserve mixed water and the final merged group heads in original order', () => { const wet = item(a, 0, 1), dry = item(a, 28, 1), other = item(b, 56, 1), mixed = item(b, 84, 1), plain = item({}, 112, 1);
for (const [i, materials] of [[wet, [4]], [dry, [18]], [other, [18]], [mixed, [4, 18]], [plain, [18]]]) i.b.materials = new Set(materials);
const items = [wet, dry, other, mixed, plain], water = [wet.b], full = e.groupDraws(items, items.length); const grouped = e.groupDraws(items, items.length, water), sources = grouped.reflectionSources;
assert.deepEqual(expand(grouped.drawItems), expand(full.drawItems)); assert.equal(sources.water, water); assert.deepEqual(Array.from(sources.items), [wet, mixed]);
assert.deepEqual(Array.from(sources.drawItems), [grouped.drawItems[0], grouped.drawItems[1]]); assert.equal(sources.drawItems[0].combinedBuckets, true); assert.equal(sources.drawItems[1].b, other.b); });
test('native range submission preserves geometry order, byte offsets, instance VAOs and the picking fallback', () => { const { Y } = H.loadEngineEnv({ scripts: ['engine'] }), proto = Y.Engine.prototype, ranges = [[9, 3], [0, 6], [21, 3]];
function render(pass, indexType, extension, base = 48) { const calls = [], groups = [], queries = []; let vao; const gl = { TRIANGLES: 4, UNSIGNED_SHORT: 5123, UNSIGNED_INT: 5125, useProgram() {}, bindVertexArray(x) { vao = x; },
drawArraysInstanced(mode, first, n, instances) { calls.push([vao, first, n, instances]); }, drawElementsInstanced(mode, n, type, offset, instances) { calls.push([vao, offset, n, instances, type]); } }; const multi = {
multiDrawArraysInstancedWEBGL(mode, first, fo, counts, co, ninst, io, num) { groups.push(num); for (let i = 0; i < num; i++) gl.drawArraysInstanced(mode, first[fo + i], counts[co + i], ninst[io + i]); },
multiDrawElementsInstancedWEBGL(mode, counts, co, type, first, fo, ninst, io, num) { groups.push(num); for (let i = 0; i < num; i++) gl.drawElementsInstanced(mode, counts[co + i], type, first[fo + i], ninst[io + i]); } };
if (extension !== 'absent API') gl.getExtension = name => { queries.push(name); return extension === 'both' ? multi : extension === 'arraysOnly' ? { multiDrawArraysInstancedWEBGL: multi.multiDrawArraysInstancedWEBGL } : null; };
const resource = indexType ? { indexBuffer: {}, indexType, indexByteOffset: base } : {}; const rows = ['a', 'b'].map((v, i) => ({ b: { resource, count: 3, vertexCount: 36 }, ranges, record: { offset: i * 84, count: i + 2, vao: v } }));
const engine = Object.assign(Object.create(proto), { gl, state: { skyAfterOpaque: false, specializedFoliage: false, specializedCeramic: false, specializedGround: false, specializedOrdinary: false },
main: { p: 'main' }, shadow: { p: 'shadow' }, shadowTarget: {}, reflectTarget: {}, stats: {}, stateUniforms() {}, sampler() {}, visibleScene() { return { drawItems: rows, drawClearStart: 2, submitted: 5, culled: 0, triangles: 20 }; } });
engine.draw(pass === 2 ? engine.shadow : engine.main, [], [0, 0, 0], pass); return { calls, groups, queries }; }
for (const pass of [0, 1, 2, 3]) for (const type of [null, 'uint16', 'uint32']) { const direct = render(pass, type, 'absent API'), batched = render(pass, type, 'both'); assert.equal(direct.calls.length, 6);
assert.deepEqual(batched.calls, direct.calls); assert.deepEqual(batched.groups, pass === 1 ? [] : [3, 3]); assert.deepEqual(batched.queries, pass === 1 ? [] : ['WEBGL_multi_draw']);
assert.deepEqual(render(pass, type, 'no extension').calls, direct.calls); if (type) { assert.deepEqual(render(pass, type, 'arraysOnly').groups, []); assert.deepEqual(render(pass, type, 'arraysOnly').calls, direct.calls);
const large = render(pass, type, 'both', 0x80000000); assert.deepEqual(large.groups, []); assert.deepEqual(large.calls, render(pass, type, 'absent API', 0x80000000).calls); } } }); }
// --- atlas-bump-derivatives ---
{ const { Y } = H.loadEngineEnv({ scripts: ['material-detail', 'engine'] }); const engine = Object.assign(Object.create(Y.Engine.prototype), {
gl: { isContextLost: () => false, getExtension: () => null }, program: (vertex, fragment) => ({ vertex, fragment }) }); engine.compilePrograms(true); const source = engine.main.fragment.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
const block = start => { assert.ok(start >= 0, 'GLSL block exists'); const open = source.indexOf('{', start); let depth = 1, end = open + 1; for (; depth; end++) { if (source[end] === '{') depth++; if (source[end] === '}') depth--; assert.ok(end < source.length, 'balanced shader braces'); } return source.slice(open + 1, end - 1); };
const atlas = block(source.indexOf('if(mat<18.')); const functions = new Map(); for (const m of source.matchAll(/\b(?:vec[234]|float|bool|void)\s+(\w+)\([^{};]*\)\s*\{/g)) functions.set(m[1], block(m.index));
const calls = s => [...s.matchAll(/\b(\w+)\s*\(/g)].map(m => m[1]);
const reachable = (body, seen = new Set()) => { for (const name of calls(body)) { if (seen.has(name)) continue; seen.add(name); if (functions.has(name)) reachable(functions.get(name), seen); } return seen; };
const branch = atlas.match(/if\(dist<260\.\)([^;]+);/);
test('distance-controlled atlas normal path has no direct or transitive derivative calls', () => { assert.ok(branch, 'preserve the existing distant bump-work cutoff'); const invoked = reachable(branch[1]);
for (const name of ['dFdx', 'dFdy', 'fwidth', 'texture', 'textureGrad']) assert.ok(!invoked.has(name), `${name} executes under the nonuniform distance branch`); const prior = atlas.slice(0, branch.index);
assert.ok(prior.includes('dFdx(vWorld)') && prior.includes('dFdy(vWorld)'), 'world derivatives dominate distance branch');
assert.ok(prior.includes('dFdx(height)') && prior.includes('dFdy(height)'), 'height derivatives dominate distance branch'); });
test('far atlas pixels still skip cross products and normalization, with no extra texture lookup', () => { assert.ok(branch); const invoked = reachable(branch[1]); assert.ok(invoked.has('cross')); assert.ok(invoked.has('normalize'));
assert.equal(calls(atlas).filter(n => n === 'material').length, 1); const outside = atlas.slice(0, branch.index) + atlas.slice(branch.index + branch[0].length), outsideCalls = reachable(outside);
assert.ok(!outsideCalls.has('cross')); assert.ok(!outsideCalls.has('normalize')); });
test('near atlas perturbation retains the original bump equation and relief amplitude', () => { const helper = functions.get('bumpWithDerivatives'), original = functions.get('bump'); assert.ok(helper);
const equation = s => s.match(/return\s+([^;]+);/)[1].replace(/\s+/g, ''); assert.equal(equation(helper), equation(original).replaceAll('dFdx(height)', 'dh.x').replaceAll('dFdy(height)', 'dh.y'));
assert.match(atlas, /float height=t\.a\*relief/); assert.match(atlas, /if\(mat==13\.\|\|mat==9\.\|\|mat==0\.\)relief=\.006/); assert.match(branch[1], /n=bumpWithDerivatives\(n,surfaceDx,surfaceDy,heightGradient\)/); }); }
// --- atlas-material164 ---
{ const corrections = { 'src/m2b-buildings-west-central.js': ["b.cyl(-width/2+.8+i*(width-1.6)/8,3.15,1.65,.10,.08,'#c7c8b8',24,1,24)", "b.cyl(-width/2+.8+i*(width-1.6)/8,3.15,1.65,.10,.08,'#c7c8b8',24,1,8)"],
'src/m2b-buildings-east-south.js': ['b.sphere(q[0]+sign*2.15,floor+.3,q[1],.72,.42,1.0,C.stone,10,.18,true)', 'b.sphere(q[0]+sign*2.15,floor+.3,q[1],.72,.42,1.0,C.stone,8,.18,true)'] }; function capture(fixed, pick) {
const { Y } = H.loadIndexChain({ until: 'src/scene-v29.js', transform: (rel, code) => { if (!corrections[rel]) return code; const [a, b] = corrections[rel]; assert.equal(code.split(a).length - 1, 1, 'exact source call ' + rel);
return fixed ? code : code.replace(a, b); } }); const f = Y.CAMPUS.features.find(f => f.properties.pickId === pick), e = Object.create(Y.Engine.prototype), out = []; e.buckets = new Map(); e.stats = { instances: 0 };
const b = new Y.Builder({ add(k, g, m, c, p, uv) { const first = e.buckets.get(k)?.geometry; Y.Engine.prototype.add.call(e, k, g, m, c, p, uv); const cached = e.buckets.get(k).geometry;
assert.deepEqual(Array.from(cached.v), Array.from(g.v, Math.fround), 'first-key Float32 ' + k); if (first) assert.equal(first, cached);
out.push({ k, v: Array.from(cached.v), m: Array.from(m), c, p: Array.from(p), uv: uv && Array.from(uv) }); } });
const run = () => Y.Landscape42.withElevation(b, f, () => Y.Architecture30.render(b, f, (k, g, c, mat, id) => b.e.add(k, g, Y.M.identity(), c, [mat, id, 0, 0])));
run(); const saved = out.slice(); out.length = 0; run(); assert.deepEqual(saved, out, 'repeat cache'); return { out, Y }; }
const pairs = [41, 286].map(id => ({ id, before: capture(false, id), after: capture(true, id) }));
test('only the 9 entrance discs and 18 garden rocks change exact material metadata', () => { for (const { id, before, after } of pairs) { assert.equal(after.out.length, before.out.length); let changed = 0;
for (let i = 0; i < before.out.length; i++) { const a = before.out[i], b = after.out[i]; if (JSON.stringify(a) === JSON.stringify(b)) continue;
changed++; assert.equal(a.p[0], 8); assert.equal(a.p[1], id); assert.equal(b.p[0], id === 41 ? 24 : 10); assert.equal(a.k, id === 41 ? 'cyl24_1' : '080-garden-stones-sphereSmooth'); assert.equal(a.c, id === 41 ? '#c7c8b8' : '#aaa995');
assert.deepEqual({ ...b, p: [8, ...b.p.slice(1)] }, a, 'all vertex/matrix/color/UV/order and remaining metadata remain identical'); }
assert.equal(changed, id === 41 ? 9 : 18); } });
test('changed non-sign meshes really used full-domain vertex UVs; all actual sign records remain unchanged', () => { for (const { id, before, after } of pairs) { let count = 0; for (let i = 0; i < before.out.length; i++) {
const a = before.out[i], b = after.out[i]; if (a.p[0] === b.p[0]) { if (a.p[0] === 8) assert.deepEqual(a, b); continue; }
count++; const u = [], v = []; for (let j = 0; j < a.v.length; j += 8) { u.push(a.v[j + 6]); v.push(a.v[j + 7]); }
assert.deepEqual([Math.min(...u), Math.min(...v), Math.max(...u), Math.max(...v)], [0, 0, 1, 1]); assert.ok(!a.uv || JSON.stringify(a.uv) === '[0,0,1,1]'); assert.notEqual(b.p[0], 8); }
assert.equal(count, id === 41 ? 9 : 18); } });
test('other explicit renderer IDs remain full-stream delegates', () => { for (const id of [40, 285]) assert.deepEqual(capture(false, id).out, capture(true, id).out); }); }
// --- canopy-shader-family ---
{ const { Y } = H.loadEngineEnv({ scripts: ['material-detail', 'engine'], extra: { YY: { M: {}, Visibility: { prepareSingle() {} } } } }); const P = Y.Engine.prototype; function item(rows, advertised = 45, combined = false) {
const data = new Float32Array(rows.length * 28); rows.forEach(([mat, sx, code = 1], i) => { const j = i * 28; data[j] = sx; data[j + 5] = data[j + 10] = data[j + 15] = 1; data[j + 19] = code; data[j + 20] = mat; data[j + 22] = 1; });
const b = { count: rows.length, data, uniformMaterial: advertised, materials: new Set(rows.map(r => r[0])), vertexCount: 3, resource: {} }; P.compileBucket.call(Object.create(P), b, {});
return { b, record: { offset: 0, count: b.count, vao: {} }, combinedBuckets: combined ? 2 : 0 }; }
test('the leaf program needs an actual homogeneous instance stream and chooses the original normal formula', () => {
const mixed = item([[45, 1], [6, 1]]).b, ordinary = item([[45, 1]]).b, scaled = item([[46, 2]], 46).b, tagged = item([[45, 2, 7]]).b; assert.equal(ordinary.foliageMaterial, true); assert.equal(ordinary.foliageIsotropic, true);
assert.equal(scaled.foliageMaterial, true); assert.equal(scaled.foliageIsotropic, false); assert.equal(tagged.foliageMaterial, true); assert.equal(tagged.foliageIsotropic, true);
assert.equal(mixed.foliageMaterial, false); assert.equal(mixed.foliageIsotropic, false); ordinary.count = 2; P.compileBucket.call(Object.create(P), ordinary, {}); assert.equal(ordinary.foliageMaterial, false);
const engine = Object.assign(Object.create(P), { gl: { isContextLost: () => false, getExtension: () => null }, program: (v, f) => ({ p: {}, v, f }) }); engine.compilePrograms();
assert.match(engine.foliage.v, /uGeneralCrownNormal>.5\|\|iColor.a==7./); assert.match(engine.foliage.v, /nx\*aNormal\.x\/dot\(nx,nx\)/); assert.match(engine.foliage.v, /mat3\(iMatrix\)\*aNormal/);
assert.match(engine.foliage.f, /vegetation46Visible\(vMat,vUV,uSeason\)/); assert.doesNotMatch(engine.foliage.f, /uMaterials|uReflectionMap|uBarkBroad|vSurfaceUV|vReflection/);
const course = ' if(iMeta.x==7.&&iMeta.y==0.&&aUV.y>2048.)vSurfaceUV=aUV-vec2(0.,4096.);\n'; assert.ok(engine.main.v.includes(course)); assert.equal(engine.main.v.replace(course, ''), engine.shadow.v);
assert.equal(engine.main.v, engine.primaryOpaque.v); assert.equal(engine.shadow.v, engine.water.v); });
test('switching colour and reflected buckets restores normals and keeps mixed, merged, pick and shadow paths generic', () => { let active; const drawn = [], modes = [];
const items = [item([[45, 1]]), item([[45, 2]]), item([[45, 3]]), item([[45, 1], [6, 1]]), item([[45, 1, 7]]), item([[45, 2]], 45, true)];
const gl = { useProgram(p) { active = p; }, bindVertexArray() {}, drawArraysInstanced() { drawn.push(active); }, enable() {}, disable() {}, blendFunc() {}, depthMask() {} }; const e = Object.assign(Object.create(P), {
gl, state: { season: 1, specializedCeramic: false, specializedOrdinary: false, specializedGround: false, skyAfterOpaque: false }, stats: {}, shadowTarget: { tex: {} }, reflectTarget: { tex: {} }, dummy: {},
stateUniforms(p) { active = p.p; }, sampler() {}, uniform(p, key, value) { assert.equal(active, p.p); assert.equal(key, 'uGeneralCrownNormal'); modes.push(value); },
visibleScene() { return { drawItems: items, drawClearStart: items.length, submitted: items.length, culled: 0, triangles: 20 }; } }); for (const key of ['main', 'foliage', 'shadow']) e[key] = { p: key }; for (const pass of [0, 3, 1, 2]) {
modes.length = drawn.length = 0; e.draw(pass === 2 ? e.shadow : e.main, [], [0, 0, 0], pass);
if (pass === 0 || pass === 3) { assert.deepEqual(drawn, ['foliage', 'foliage', 'foliage', 'main', 'foliage', 'main']); assert.deepEqual(modes, [1, 0]); }
else { assert.deepEqual(drawn, Array(items.length).fill(pass === 1 ? 'main' : 'shadow')); assert.deepEqual(modes, []); } }
e.state.specializedFoliage = false; drawn.length = 0; e.draw(e.main, [], [0, 0, 0], 0); assert.deepEqual(drawn, Array(items.length).fill('main')); });
test('only clear summer HDR overview leaves in the main pass use the linked summer program', () => { let active, count; const gl = { useProgram(p) { active = p; }, bindVertexArray() {}, drawArraysInstanced() { count = active; } };
const leaves = [item([[45, 1]])]; const state = { season: 1, weather: 0, selected: 0, isolate: 0, specializedOrdinary: false, specializedGround: false, specializedCeramic: false, skyAfterOpaque: false };
const e = Object.assign(Object.create(P), { gl, state, waterLevel: 4, qualityPreset: 'high', hdr: true, stats: {}, shadowTarget: {}, reflectTarget: {},
stateUniforms(p) { active = p.p; }, sampler() {}, visibleScene() { return { drawItems: leaves, drawClearStart: 1, submitted: 1, culled: 0, triangles: 1 }; } });
for (const n of ['primaryOpaque', 'main', 'summerFoliage', 'foliage', 'shadow']) e[n] = { p: n }; const drawn = (pass = 0, height = 186) => { e.draw(pass === 2 ? e.shadow : e.main, [], [0, height, 0], pass); return count; };
assert.equal(drawn(), 'summerFoliage'); assert.equal(drawn(0, 184), 'summerFoliage');
for (const [key, value] of [['selected', 7], ['isolate', 7], ['explode', 1], ['season', 0], ['season', 2], ['season', 3], ['weather', 1], ['weather', 2], ['weather', 3]]) {
const original = state[key]; state[key] = value; assert.equal(drawn(), 'foliage'); state[key] = original; }
for (const [key, value] of [['qualityPreset', 'medium'], ['hdr', false], ['summerFoliage', null]]) { const original = e[key]; e[key] = value; assert.equal(drawn(), 'foliage'); e[key] = original; }
assert.equal(drawn(1), 'main'); assert.equal(drawn(2), 'shadow'); assert.equal(drawn(3), 'foliage'); }); }
// --- compact-normals ---
{ function makeGL() { const SHORT = 0x1402, FLOAT = 0x1406, HALF_FLOAT = 0x140b, UNSIGNED_BYTE = 0x1401; const ARRAY_BUFFER = 0x8892, ELEMENT_ARRAY_BUFFER = 0x8893, STATIC_DRAW = 0x88e4, BUFFER_SIZE = 0x8764;
const bound = new Map(), stored = new Map(), vaos = new Map(), retired = [], retiredVAOs = []; let activeVao = null; const gl = { SHORT, FLOAT, HALF_FLOAT, UNSIGNED_BYTE, ARRAY_BUFFER, ELEMENT_ARRAY_BUFFER, STATIC_DRAW, BUFFER_SIZE,
createBuffer() { return {}; }, createVertexArray() { const v = { attrs: {}, divisors: {} }; vaos.set(v, v); return v; }, bindVertexArray(v) { activeVao = v; }, bindBuffer(target, buf) { bound.set(target, buf); },
bufferData(target, view) { const b = bound.get(target); stored.set(b, typeof view === 'number' ? new Uint8Array(view) : new Uint8Array(view.buffer, view.byteOffset, view.byteLength).slice()); },
bufferSubData(target, offset, view) { stored.get(bound.get(target)).set(new Uint8Array(view.buffer, view.byteOffset, view.byteLength), offset); },
getBufferParameter(target, pname) { return pname === BUFFER_SIZE ? stored.get(bound.get(target)).length : 0; }, enableVertexAttribArray(a) { if (activeVao) activeVao.attrs[a] = activeVao.attrs[a] || {}; },
vertexAttribPointer(a, size, type, normalized, stride, offset) { if (activeVao) activeVao.attrs[a] = { buffer: bound.get(ARRAY_BUFFER), size, type, normalized, stride, offset }; },
vertexAttribDivisor(a, div) { if (activeVao) activeVao.divisors[a] = div; }, deleteBuffer(b) { retired.push(b); }, deleteVertexArray(v) { retiredVAOs.push(v); } }; return { gl, stored, retired, retiredVAOs }; }
function createEngine() { const ctx = H.createContext(); H.loadScripts(ctx, ['vertex-uv', 'engine']); const mgl = makeGL(), e = Object.create(ctx.YY.Engine.prototype);
Object.assign(e, { gl: mgl.gl, stats: {}, meshResources: [], buckets: new Map(), visibilityCaches: new Map(), state: {}, preparedVertexPublished() {} }); return { e, ctx, ...mgl }; }
const makeMesh = (count, fill) => { const v = new Float32Array(count * 8); for (let i = 0; i < count; i++) fill(i, v, i * 8); return v; };
test('unit-normal 28B full-UV, 24B half-UV and 20B projected-UV layouts pack accurately and bind exact VAOs', () => { const { e, gl, stored } = createEngine();
const fullUVMesh = makeMesh(6, (i, v, o) => { const a = i * .4; v.set([i, i + .25, -i, Math.cos(a), Math.sin(a) * .6, Math.sin(a) * .8, 1 / 3 + i * .1, 2 / 7], o); });
const halfUVMesh = makeMesh(6, (i, v, o) => { v.set([i * 2, -1, i, 0, 1, 0, i % 2 ? .5 : 0, (i + 1) % 2 ? 1 : .25], o); });
const proj2Mesh = makeMesh(6, (i, v, o) => { const x = i + 1.5, y = i * .5 - .25, z = -(i + .75); v.set([x, y, z, 0, 0, 1, x, y], o); }); e.meshResources = [{ vertexCount: 6, uniqueVertexCount: 6, vertexBuffer: gl.createBuffer() },
{ vertexCount: 6, uniqueVertexCount: 6, vertexBuffer: gl.createBuffer(), halfUV: true }, { vertexCount: 6, uniqueVertexCount: 6, vertexBuffer: gl.createBuffer(), projectedUV: 2 }];
e.uploadMeshVertices(e.meshResources[0], fullUVMesh, false); e.uploadMeshVertices(e.meshResources[1], halfUVMesh, false); e.uploadMeshVertices(e.meshResources[2], proj2Mesh, false);
assert.equal(e.meshResources[0].vertexByteStride, 28); assert.equal(e.meshResources[0].compactNormal, true); assert.equal(e.meshResources[0].gpuVertexBytes, 6 * 28);
const dv0 = new DataView(stored.get(e.meshResources[0].vertexBuffer).buffer);
assert.equal(dv0.byteLength, 6 * 28); assert.ok(Math.abs(dv0.getFloat32(0, true) - fullUVMesh[0]) === 0); assert.ok(Math.abs(dv0.getFloat32(12, true) - fullUVMesh[6]) === 0);
for (let k = 0; k < 3; k++) assert.ok(Math.abs(dv0.getInt16(20 + k * 2, true) / 32767 - fullUVMesh[3 + k]) <= 1 / 32767 + 1e-7);
assert.equal(e.meshResources[1].vertexByteStride, 24); assert.equal(e.meshResources[1].compactNormal, true); assert.equal(stored.get(e.meshResources[1].vertexBuffer).byteLength, 6 * 24);
assert.equal(e.meshResources[2].vertexByteStride, 20); assert.equal(e.meshResources[2].compactNormal, true); assert.equal(e.meshResources[2].uvMarkerOffset, 6 * 20);
const buf2 = stored.get(e.meshResources[2].vertexBuffer); assert.equal(buf2.byteLength, 6 * 20 + 4); assert.deepEqual(Array.from(buf2.slice(6 * 20)), [0, 0, 2, 0]);
const stream = { buffer: gl.createBuffer(), data: new Float32Array(28), used: 28 }, buckets = e.meshResources.map(r => ({ resource: r, passes: new Map() })); const vao0 = e.instanceVAO(buckets[0], 0, stream, 0, 1).vao;
assert.deepEqual(vao0.attrs[1], { buffer: e.meshResources[0].vertexBuffer, size: 3, type: gl.SHORT, normalized: true, stride: 28, offset: 20 });
assert.deepEqual(vao0.attrs[2], { buffer: e.meshResources[0].vertexBuffer, size: 2, type: gl.FLOAT, normalized: false, stride: 28, offset: 12 }); const vao1 = e.instanceVAO(buckets[1], 0, stream, 0, 1).vao;
assert.deepEqual(vao1.attrs[1], { buffer: e.meshResources[1].vertexBuffer, size: 3, type: gl.SHORT, normalized: true, stride: 24, offset: 12 });
assert.deepEqual(vao1.attrs[2], { buffer: e.meshResources[1].vertexBuffer, size: 2, type: gl.HALF_FLOAT, normalized: false, stride: 24, offset: 18 }); const vao2 = e.instanceVAO(buckets[2], 0, stream, 0, 1).vao;
assert.deepEqual(vao2.attrs[1], { buffer: e.meshResources[2].vertexBuffer, size: 3, type: gl.SHORT, normalized: true, stride: 20, offset: 12 });
assert.deepEqual(vao2.attrs[2], { buffer: e.meshResources[2].vertexBuffer, size: 3, type: gl.UNSIGNED_BYTE, normalized: false, stride: 0, offset: 120 }); assert.equal(vao2.divisors[2], 0x7fffffff); });
test('non-unit normals and 45-degree projectedUV axis ties safely fall back to float32 normals', () => { const { e, gl, stored } = createEngine(); const nonUnit = makeMesh(3, (i, v, o) => v.set([i, 0, 0, 0, 2, 0, 0, 0], o));
const tieMesh = makeMesh(3, (i, v, o) => { const x = i + 1.25, y = i + .5, z = i + 3.5; v.set([x, y, z, 0.707100, 0.707110, 0, x, z], o); });
e.meshResources = [{ vertexCount: 3, uniqueVertexCount: 3, vertexBuffer: gl.createBuffer() }, { vertexCount: 3, uniqueVertexCount: 3, vertexBuffer: gl.createBuffer(), projectedUV: 2 }];
e.uploadMeshVertices(e.meshResources[0], nonUnit, false); e.uploadMeshVertices(e.meshResources[1], tieMesh, true); assert.equal(e.meshResources[0].compactNormal, false); assert.equal(e.meshResources[0].vertexByteStride, 32);
assert.deepEqual(stored.get(e.meshResources[0].vertexBuffer), new Uint8Array(nonUnit.buffer)); assert.equal(e.meshResources[1].compactNormal, false); assert.equal(e.meshResources[1].vertexByteStride, 24);
assert.equal(stored.get(e.meshResources[1].vertexBuffer).byteLength, 3 * 24 + 4); });
test('large compact uploads stream through the single 512 KiB scratch buffer via bufferSubData', () => { const { e, gl, stored } = createEngine(), subCalls = [], origSub = gl.bufferSubData.bind(gl);
gl.bufferSubData = (target, offset, view) => { subCalls.push({ offset, bytes: view.byteLength }); origSub(target, offset, view); };
const large = makeMesh(30000, (i, v, o) => { const x = i * .25, z = -(i % 17); v.set([x, 1.5, z, 0, 1, 0, x, z], o); }); const r = { vertexCount: 30000, uniqueVertexCount: 30000, vertexBuffer: gl.createBuffer(), projectedUV: 1 };
e.meshResources = [r]; e.uploadMeshVertices(r, large, false); assert.equal(r.compactNormal, true); assert.equal(r.vertexByteStride, 20); assert.equal(r.uvMarkerOffset, 30000 * 20);
assert.ok(subCalls.length >= 1 && subCalls.every(s => s.bytes <= 524288)); const gpu = stored.get(r.vertexBuffer); assert.equal(gpu.byteLength, 30000 * 20 + 4); assert.deepEqual(Array.from(gpu.slice(30000 * 20)), [0, 0, 1, 0]); });
test('publishGeometryPage mixes compact and non-unit meshes and invalidates VAOs on format change', () => { const { e, gl, retiredVAOs } = createEngine(); const m0 = makeMesh(3, (i, v, o) => v.set([i, 0, 1, 0, 1, 0, 0, .5], o));
const m1 = makeMesh(3, (i, v, o) => v.set([i, 1, 2, 0, 1.5, 0, 1 / 3, 2 / 3], o)); const m2 = makeMesh(3, (i, v, o) => v.set([i, 2, 3, 0, 0, 1, 1 / 3, 2 / 3], o));
const raw = Buffer.concat([Buffer.from(m0.buffer), Buffer.from(m1.buffer), Buffer.from(m2.buffer)]); const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
e.meshResources = [{ vertexCount: 3, uniqueVertexCount: 3, halfUV: true }, { vertexCount: 3, uniqueVertexCount: 3 }, { vertexCount: 3, uniqueVertexCount: 3 }];
const records = [{ index: 0, mesh: { buffer: { offset: 0, length: 24 } } }, { index: 1, mesh: { buffer: { offset: 96, length: 24 } } }, { index: 2, mesh: { buffer: { offset: 192, length: 24 } } }];
assert.equal(e.publishGeometryPage(records, 0, ab, false), 3); assert.equal(e.meshResources[0].compactNormal, true); assert.equal(e.meshResources[0].vertexByteStride, 24); assert.equal(e.meshResources[0].vertexByteOffset, 0);
assert.equal(e.meshResources[1].compactNormal, false); assert.equal(e.meshResources[1].vertexByteStride, 32); assert.equal(e.meshResources[1].vertexByteOffset, 72);
assert.equal(e.meshResources[2].compactNormal, true); assert.equal(e.meshResources[2].vertexByteStride, 28); assert.equal(e.meshResources[2].vertexByteOffset, 168);
const stream = { buffer: gl.createBuffer(), data: new Float32Array(28), used: 28 }, b0 = { resource: e.meshResources[0], passes: new Map() }; e.buckets.set('b0', b0); const oldVao = e.instanceVAO(b0, 0, stream, 0, 1).vao;
e.preparedVertices(0, m1); assert.deepEqual(retiredVAOs, [oldVao]); assert.equal(b0.passes.size, 0); assert.equal(e.meshResources[0].compactNormal, false); assert.equal(e.meshResources[0].vertexByteStride, 32); }); }
// --- deferred-vao170 ---
{ function fixture(deferred) { const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'visibility', 'engine']); const Y = ctx.YY; let serial = 0, vao = null, array = null; const events = [], trace = [], gl = {
ARRAY_BUFFER: 1, ELEMENT_ARRAY_BUFFER: 2, FLOAT: 3, DYNAMIC_DRAW: 4, TRIANGLES: 5, UNSIGNED_SHORT: 6, UNSIGNED_INT: 7, createBuffer() { return { id: ++serial }; },
createVertexArray() { const v = { id: ++serial, a: {} }; events.push(['create', v.id]); return v; }, bindVertexArray(v) { vao = v; }, bindBuffer(t, b) { if (t === 1) array = b; else if (vao) vao.index = b; },
enableVertexAttribArray() {}, vertexAttribDivisor() {}, vertexAttribPointer(a, n, t, norm, stride, offset) { vao.a[a] = { buffer: array, offset, stride }; events.push(['pointer', a]); },
bufferData(t, size) { array.bytes = new Uint8Array(size); events.push(['upload']); }, bufferSubData(t, o, data, start, len) { array.bytes.set(new Uint8Array(data.buffer, data.byteOffset + start * 4, len * 4), o); },
deleteVertexArray(v) { if (v) events.push(['delete', v.id]); }, deleteBuffer() {}, deleteTexture() {}, deleteProgram() {}, useProgram() {}, enable() {}, disable() {}, depthMask() {}, blendFunc() {},
drawElementsInstanced(mode, count, type, offset, instances) { trace.push({ count, type, offset, instances, a: Object.fromEntries(Object.entries(vao.a).map(([k, v]) => [k, { offset: v.offset, stride: v.stride, buffer: v.buffer.name || 'stream' }])), index: vao.index.name }); },
drawArraysInstanced(mode, first, count, instances) { trace.push({ first, count, instances }); } }; const e = Object.assign(Object.create(Y.Engine.prototype), {
gl, state: { deferredInstanceVAO: deferred, staticInstanceBindings: false, selected: 0, isolate: 0, explode: 0, detailLOD: true, meshCulling: true, vegetation: true, routeEdges: new Set(), specializedCeramic: false, specializedFoliage: false, skyAfterOpaque: false },
camera: { eye: [0, 0, 10], fov: .8 }, canvas: { clientHeight: 1000 }, buckets: new Map(), visibilityCaches: new Map(), stats: { visibilityBuilds: 0, instanceUploadBytes: 0 },
reflectTarget: { w: 100, h: 100, tex: {} }, shadowTarget: { tex: {} }, main: { p: 1 }, glass: { p: 2 }, meshResources: [], uniform() {}, sampler() {}, stateUniforms() {}, disposeTarget() {} });
const resource = { vertexBuffer: { name: 'vertices' }, indexBuffer: { name: 'indices' }, indexType: 'uint16' }; for (let i = 0; i < 5; i++) {
const data = new Float32Array(28); data.set(Y.M.identity()); data[20] = i === 4 ? 44 : 24; data[21] = i + 1; data.set([0, 0, 1, 1], 24);
const b = { resource, vertexCount: 6, data, count: 1, spatial: new Float32Array([0, 0, 0, 1, 1]), passes: new Map() }; Y.Visibility.compile(b); e.buckets.set('b' + i, b); }
const ranged = e.buckets.get('b3'); e.visibleRanges = b => b === ranged ? [[0, 3]] : null; e.reflectionPlanes = vp => Y.M.frustum(vp); return { e, Y, events, trace, vp: Y.M.identity() }; }
const snapshot = (f, slot) => { f.trace.length = 0; const c = f.e.visibleScene(f.vp, slot); f.e.draw(f.e.main, f.vp, f.e.camera.eye, slot === 0 ? 0 : slot);
return { trace: f.trace.slice(), stream: Array.from(f.e.instanceStreams.get(slot).data.slice(0, f.e.instanceStreams.get(slot).used)), items: Array.from(c.items, x => ({ count: x.record.count, offset: x.record.offset })), heads: Array.from(c.drawItems, x => ({ count: x.record.count, offset: x.record.offset, ranges: x.ranges && Array.from(x.ranges, r => Array.from(r)) })) };
};
test('actual visibility and draw preserve ordered bytes, attributes, ranges, transparent draws across passes and changing heads', () => { const a = fixture(false), b = fixture(true); for (const slot of [0, 3, 2]) {
assert.deepEqual(snapshot(b, slot), snapshot(a, slot)); const count = b.events.length; assert.deepEqual(snapshot(b, slot), snapshot(a, slot)); assert.equal(b.events.length, count, 'cache hit emits no pointer updates or upload'); }
for (const f of [a, b]) { f.e.buckets.get('b0').spatial[0] = 100; f.e.visibilityCaches.clear(); }
assert.deepEqual(snapshot(b, 0), snapshot(a, 0)); assert.ok(b.events.filter(x => x[0] === 'pointer').length < a.events.filter(x => x[0] === 'pointer').length); });
test('external instanceCache remains immediate and growth retains exact bytes; feature toggle invalidates cache', () => {
const f = fixture(true), b = f.e.buckets.get('b0'), stream = { buffer: f.e.gl.createBuffer(), data: new Float32Array(1), used: 0 }; const r = f.e.instanceCache(b, 9, 1, stream, b.data);
assert.ok(r.vao); assert.equal(r.count, 1); assert.deepEqual(Array.from(stream.data.slice(0, 28)), Array.from(b.data));
const first = f.e.visibleScene(f.vp, 0); f.e.state.deferredInstanceVAO = false; assert.notEqual(f.e.visibleScene(f.vp, 0), first); });
test('dispose deletes only materialized VAOs once and fresh prepared context uses new records', () => { const f = fixture(true); snapshot(f, 0); const created = f.events.filter(x => x[0] === 'create').map(x => x[1]);
f.e.dispose(); assert.deepEqual(f.events.filter(x => x[0] === 'delete').map(x => x[1]), created); assert.equal(new Set(created).size, created.length); assert.deepEqual(snapshot(fixture(true), 0), snapshot(fixture(false), 0)); });
test('selected displacement, empty visibility, isolation and head return preserve every pass', () => { const a = fixture(false), b = fixture(true);
for (const state of [{ selected: 2, explode: 3 }, { selected: 0, explode: 0, isolate: 2 }, { isolate: 999 }, { isolate: 0 }]) { for (const f of [a, b]) { Object.assign(f.e.state, state); f.e.visibilityCaches.clear(); }
for (const slot of [0, 3, 2]) assert.deepEqual(snapshot(b, slot), snapshot(a, slot)); }
for (const f of [a, b]) { f.e.buckets.get('b0').spatial[0] = 100; f.e.visibilityCaches.clear(); }
snapshot(a, 0); snapshot(b, 0); for (const f of [a, b]) { f.e.buckets.get('b0').spatial[0] = 0; f.e.visibilityCaches.clear(); }
assert.deepEqual(snapshot(b, 0), snapshot(a, 0)); });
test('deferred pointers finish before the single upload and bytes include signed zero', () => { for (const enabled of [false, true]) { const f = fixture(enabled); f.e.buckets.get('b1').data[24] = -0;
const stream = f.e.instanceStream(0); stream.data = new Float32Array(1); snapshot(f, 0); const lastPointer = f.events.findLastIndex(x => x[0] === 'pointer'), upload = f.events.findIndex(x => x[0] === 'upload');
assert.ok(lastPointer < upload); assert.equal(f.events.filter(x => x[0] === 'upload').length, 1); assert.ok(Object.is(stream.data[28 + 24], -0)); } }); }
// --- material-routing46 ---
{ const ctx = H.createContext({ YY: { Visibility: { compile() {} } } }); H.loadScripts(ctx, ['engine']); const e = Object.create(ctx.YY.Engine.prototype); function classify(columns, material = 45, rowMaterial = material) {
const data = new Float32Array(28); columns.forEach((v, i) => data.set(v, i * 4)); data[15] = 1; data[19] = 1; data[20] = rowMaterial; const b = { data, count: 1, uniformMaterial: material, materials: new Set([material]) };
e.compileBucket(b); return b.foliageIsotropic; }
test('the simple leaf normal requires a verified leaf material and orthogonal similarity transform', () => { assert.equal(classify([[1, 0, 0], [0, 1, 0], [0, 0, 1]], 45, 6), false);
assert.equal(classify([[2, 0, 0], [0, 2, 0], [0, 0, 2]]), true); const a = .47, c = Math.cos(a) * 7, s = Math.sin(a) * 7; assert.equal(classify([[c, 0, -s], [0, 7, 0], [s, 0, c]], 46), true);
assert.equal(classify([[2, 0, 0], [0, 3, 0], [0, 0, 2]]), false); assert.equal(classify([[1, 0, 0], [.6, .8, 0], [0, 0, 1]]), false); assert.equal(classify([[0, 0, 0], [0, 0, 0], [0, 0, 0]]), false); });
test('non-leaf and mixed-material geometry always retains the general shader', () => {
for (const material of [0, 4, 18, 24, 44, null]) { if (material === 44) continue; assert.equal(classify([[1, 0, 0], [0, 1, 0], [0, 0, 1]], material), false); } });
test('first opaque draw and subsequent material switches use the actual bound program', () => {
for (const pass of [0, 3]) for (const ceramic of [true, false]) for (const materials of [[18, null, 24], [25, 18, 25, 45, 24], [45, 18, 25, 24]]) { const engine = Object.create(ctx.YY.Engine.prototype), draws = []; let bound;
for (const name of ['main', 'ceramic', 'foliage', 'glass']) engine[name] = { p: name }; engine.waterLevel = .5; engine.state = { specializedCeramic: ceramic, skyAfterOpaque: false };
engine.stats = {}; engine.shadowTarget = { tex: {} }; engine.reflectTarget = { tex: {} }; engine.gl = { useProgram(p) { bound = p; }, bindVertexArray() {}, drawArraysInstanced() { draws.push(bound); } };
engine.stateUniforms = function (p) { this.gl.useProgram(p.p); }; engine.sampler = () => {};
const drawItems = materials.map(mat => ({ b: { ceramicFloor: 4, uniformMaterial: mat, foliageIsotropic: mat === 45, vertexCount: 3, resource: {} }, record: { count: 1, vao: {} }, ranges: null }));
engine.visibleScene = () => ({ drawItems, drawClearStart: drawItems.length, submitted: materials.length, triangles: materials.length, culled: 0 }); engine.draw(engine.main, [], [], pass);
assert.deepEqual(draws, materials.map(mat => mat === 25 && ceramic ? 'ceramic' : mat === 45 ? 'foliage' : 'main')); } });
test('discard-free ceramic draws retain isolation and the reflecting water clip plane', () => { const engine = Object.create(ctx.YY.Engine.prototype), bucket = { uniformMaterial: 25, vertexCount: 3, resource: {} };
for (const name of ['main', 'ceramic', 'foliage', 'glass']) engine[name] = { p: name }; let bound, drawn; engine.waterLevel = .5; engine.shadowTarget = {}; engine.reflectTarget = {}; engine.stats = {};
engine.gl = { useProgram(p) { bound = p; }, bindVertexArray() {}, drawArraysInstanced() { drawn = bound; } }; engine.stateUniforms = function (p) { this.gl.useProgram(p.p); }; engine.sampler = () => {};
const drawItems = [{ b: bucket, record: { count: 1, vao: {} }, ranges: null }]; engine.visibleScene = () => ({ drawItems, drawClearStart: 1, submitted: 1, triangles: 1, culled: 0 }); for (const [floor, pass, isolate, explode, expected] of [
[undefined, 3, 0, 0, 'main'], [.4, 3, 0, 0, 'main'], [2, 3, 0, 1, 'main'], [2, 3, 54, 0, 'main'], [2, 0, 54, 0, 'main'], [.475, 3, 0, 0, 'ceramic'], [-1, 0, 0, 0, 'ceramic']]) {
bucket.ceramicFloor = floor; engine.state = { isolate, explode, skyAfterOpaque: false }; engine.draw(engine.main, [], [], pass); assert.equal(drawn, expected, JSON.stringify([floor, pass, isolate, explode])); } });
test('distant ceramic requires an entire static source extent beyond the appearance endpoint', () => {
const engine = Object.create(ctx.YY.Engine.prototype), b = { uniformMaterial: 25, vertexCount: 3, resource: {}, materials: new Set([25]), data: new Float32Array(56), count: 2, spatial: new Float32Array([0, 10, 0, 2, 0, 8, 10, 0, 2, 0]) };
b.data[20] = b.data[48] = 25; engine.compileBucket(b); assert.deepEqual(Array.from(b.ceramicExtent), [-2, 8, -2, 10, 12, 2]); for (const name of ['main', 'ceramic', 'distantCeramic', 'foliage', 'glass']) engine[name] = { p: name };
engine.waterLevel = .5; engine.stats = {}; engine.shadowTarget = {}; engine.reflectTarget = {}; let active, drawn; const samplers = new Set();
engine.gl = { useProgram(p) { active = p; }, bindVertexArray() {}, drawArraysInstanced() { drawn = active; } };
engine.sampler = (p, n) => { if (p === engine.distantCeramic) samplers.add(n); }; engine.stateUniforms = p => engine.gl.useProgram(p.p);
const item = { b, record: { count: 1, vao: {} }, ranges: null }; engine.visibleScene = () => ({ drawItems: [item], drawClearStart: 1, submitted: 1, triangles: 1, culled: 0 });
for (const pass of [0, 3]) for (const [x, overrides, expected] of [[136, {}, 'ceramic'], [137, {}, 'distantCeramic'], [137, { weather: 3 }, 'distantCeramic'], [137, { distantCeramic: false }, 'ceramic'], [137, { isolate: 321 }, 'main'], [137, { explode: 1 }, pass === 3 ? 'main' : 'ceramic']]) {
engine.state = { skyAfterOpaque: false, ...overrides }; engine.draw(engine.main, [], [x, 10, 0], pass); assert.equal(drawn, expected); }
assert.ok(samplers.has('uShadowMap') && samplers.has('uMaterials'));
b.data[22] = 1; engine.compileBucket(b); assert.equal(b.ceramicExtent, null); b.data[22] = 0; b.data[48] = 24; engine.compileBucket(b); assert.equal(b.ceramicExtent, null); }); }
// --- texture-state ---
{ const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; const tsCtx = H.createContext({ YY: { M: { inverse: m => m } }, clearTimeout }); H.loadScripts(tsCtx, ['engine']); const P = tsCtx.YY.Engine.prototype;
const samplerNames = ['uShadowMap', 'uReflectionMap', 'uAtlas', 'uMaterials', 'uShoreDistance', 'uScan1119']; const programNames = ['main', 'ceramic', 'foliage', 'stone', 'mapped', 'ground', 'glass', 'membrane', 'shadow', 'skyProg'];
function tsFixture({ transparent = true } = {}) { const gl = { TEXTURE0: 33984, TEXTURE_2D: 3553, TEXTURE_2D_ARRAY: 35866, TRIANGLES: 4, active: 33991, bindings: new Map(), calls: [], draws: [], program: null, vao: null, serial: 0,
activeTexture(unit) { this.active = unit; this.calls.push(['active', unit]); }, bindTexture(target, texture) { this.bindings.set(this.active + ':' + target, texture ?? null); this.calls.push(['bind', this.active, target, texture]); },
getUniformLocation(p, name) { return { p, name }; }, uniform1i(location, unit) { location.p.units[location.name] = unit; this.calls.push(['uniform', location.p.name, location.name, unit]); },
useProgram(p) { this.program = p; }, bindVertexArray(v) { this.vao = v; }, snapshot() { return { active: this.active, bindings: new Map(this.bindings), program: this.program?.name, vao: this.vao }; },
drawArraysInstanced(...args) { this.draws.push({ kind: 'surface', args, ...this.snapshot() }); }, drawArrays(...args) { this.draws.push({ kind: 'sky', args, ...this.snapshot() }); },
createTexture() { return { name: 'published-' + ++this.serial }; } }; for (const name of ['enable', 'disable', 'blendFunc', 'depthMask', 'texImage2D', 'pixelStorei', 'generateMipmap', 'texParameteri']) gl[name] = () => {};
const e = Object.assign(Object.create(P), { gl, stats: {}, state: { season: 1, specializedFoliage: false, specializedOrdinary: false, specializedGround: false, skyAfterOpaque: false },
shadowTarget: { tex: { name: 'shadow' } }, reflectTarget: { tex: { name: 'reflection' } }, dummy: { name: 'dummy' },
atlas: { name: 'atlas' }, materials: { name: 'materials' }, shoreTexture: { name: 'shore' }, scan1119: { name: 'scan' }, emptyVAO: { name: 'sky-vao' },
people: null, lighting: { solar: [0, 1, 0], day: 1 }, uniform() {}, stateUniforms(p) { gl.useProgram(p.p); } }); for (const name of programNames) e[name] = { p: { name, units: {} }, u: {} };
const mats = transparent ? [9, 25, 44, 47, 44] : [9, 25];
const plan = { drawItems: mats.map((mat, i) => ({ b: { uniformMaterial: mat, vertexCount: 3, resource: {} }, record: { count: 1, vao: { name: 'vao-' + i } } })), drawClearStart: 2, submitted: mats.length, triangles: mats.length, culled: 0 };
e.visibleScene = () => plan; const requests = []; e.sampler = function (...args) { requests.push(args.slice(0, 4)); return P.sampler.apply(this, args); };
return { e, gl, requests, draw(pass = 0) { e.draw(e.main, identity, [0, 0, 1], pass); } }; }
const binds = gl => gl.calls.filter(c => c[0] === 'bind'); const expectedBindings = (e, pass = 0) => [e.shadowTarget.tex, pass === 3 ? e.dummy : e.reflectTarget.tex, e.atlas || e.dummy, e.materials || e.dummy, e.shoreTexture, e.scan1119];
const assertSurfaceState = (f, pass = 0) => { const expected = expectedBindings(f.e, pass), draws = f.gl.draws.filter(d => d.kind === 'surface'); assert.ok(draws.length > 0); for (const draw of draws) {
assert.equal(draw.active, f.gl.TEXTURE0 + 5, 'original last requested active unit');
for (let unit = 0; unit < expected.length; unit++) { const target = unit === 3 || unit === 5 ? f.gl.TEXTURE_2D_ARRAY : f.gl.TEXTURE_2D; assert.equal(draw.bindings.get((f.gl.TEXTURE0 + unit) + ':' + target), expected[unit], draw.program + ' unit ' + unit); }
} };
const pollute = f => { const { gl } = f; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, { name: 'external-2d' }); gl.activeTexture(gl.TEXTURE0 + 5); gl.bindTexture(gl.TEXTURE_2D_ARRAY, { name: 'external-array' }); gl.activeTexture(gl.TEXTURE0 + 7); };
test('first null or undefined binding is emitted; repeated binding still initializes each program sampler', () => { for (const texture of [null, undefined]) {
const { e, gl } = tsFixture(), state = []; e.sampler(e.main, 'uAtlas', 2, texture, state); e.sampler(e.glass, 'uAtlas', 2, texture, state); assert.equal(binds(gl).length, 1); assert.equal(binds(gl)[0][3], texture);
assert.equal(e.main.p.units.uAtlas, 2); assert.equal(e.glass.p.units.uAtlas, 2); assert.equal(gl.calls.filter(c => c[0] === 'uniform').length, 2); assert.equal(gl.active, gl.TEXTURE0 + 2); } });
test('unit, target and texture object identity determine binding; targets on one unit remain independent', () => { const { e, gl } = tsFixture(), state = [], a = { name: 'a' }, b = { name: 'b' };
e.sampler(e.main, 'uAtlas', 0, a, state); e.sampler(e.main, 'uAtlas', 0, b, state); e.sampler(e.main, 'uMaterials', 0, a, state); e.sampler(e.main, 'uAtlas', 1, b, state); e.sampler(e.main, 'uAtlas', 0, b, state);
assert.equal(gl.bindings.get(gl.TEXTURE0 + ':' + gl.TEXTURE_2D), b); assert.equal(gl.bindings.get(gl.TEXTURE0 + ':' + gl.TEXTURE_2D_ARRAY), a);
assert.equal(gl.bindings.get((gl.TEXTURE0 + 1) + ':' + gl.TEXTURE_2D), b); assert.equal(gl.active, gl.TEXTURE0); assert.equal(e.main.p.units.uAtlas, 0); assert.equal(e.main.p.units.uMaterials, 0);
assert.ok(binds(gl).some(c => c[1] === gl.TEXTURE0 && c[2] === gl.TEXTURE_2D && c[3] === b)); const before = binds(gl).length; e.sampler(e.main, 'uAtlas', 0, b, state); assert.equal(binds(gl).length, before); });
test('real draw skips repeated bindings across programs and preserves all six sampler uniforms and draw states', () => {
const f = tsFixture(); f.draw(); assertSurfaceState(f); assert.equal(f.gl.draws.filter(d => d.kind === 'surface').length, 5); assert.ok(binds(f.gl).length < f.requests.length, 'repeated sampler requests must remove actual GL binds');
for (const name of ['main', 'ceramic', 'glass', 'membrane']) assert.deepEqual(f.e[name].p.units, Object.fromEntries(samplerNames.map((n, i) => [n, i]))); assert.equal(f.gl.active, f.gl.TEXTURE0 + 5); });
test('people and sky callbacks can mutate GL directly; transparent draws rebuild the binding snapshot', () => { for (const boundary of ['people', 'sky', 'both']) { const f = tsFixture(); let peopleCalls = 0, skyCalls = 0;
if (boundary !== 'sky') f.e.people = { draw() { peopleCalls++; pollute(f); const before = binds(f.gl).length; f.e.sampler(f.e.main, 'uAtlas', 2, f.e.atlas); assert.equal(binds(f.gl).length, before + 1, 'four-argument callback sampler remains uncached'); } };
if (boundary !== 'people') { f.e.state.skyAfterOpaque = true; f.e.sky = function (...args) { skyCalls++; pollute(f); return P.sky.apply(this, args); }; }
f.draw(); assertSurfaceState(f); assert.equal(peopleCalls, boundary === 'sky' ? 0 : 1); assert.equal(skyCalls, boundary === 'people' ? 0 : 1); assert.equal(f.gl.active, f.gl.TEXTURE0 + 5); } });
test('end-of-opaque callback preserves its final active unit; the next draw starts with fresh state', () => { const f = tsFixture({ transparent: false }); let calls = 0; f.e.people = { draw() { calls++; pollute(f); } };
f.draw(); assertSurfaceState(f); assert.equal(calls, 1); assert.equal(f.gl.active, f.gl.TEXTURE0 + 7);
f.e.people = null; f.gl.draws = []; f.gl.calls = []; f.draw(); assertSurfaceState(f); assert.equal(binds(f.gl).length, 6); assert.equal(f.gl.active, f.gl.TEXTURE0 + 5); });
test('resource publication between draws cannot leave a stale sampler binding', () => { const f = tsFixture(); f.draw(); f.gl.activeTexture(f.gl.TEXTURE0); f.e.atlas = null; f.e.setAtlas({}); const published = f.e.atlas;
assert.equal(f.gl.bindings.get(f.gl.TEXTURE0 + ':' + f.gl.TEXTURE_2D), published, 'actual setAtlas writes the currently active unit'); f.gl.draws = []; f.gl.calls = []; f.draw(3); assertSurfaceState(f, 3);
assert.equal(f.gl.bindings.get((f.gl.TEXTURE0 + 2) + ':' + f.gl.TEXTURE_2D), published); });
test('a callback exception discards pass-local state before a subsequent draw', () => { const f = tsFixture(); f.e.people = { draw() { pollute(f); throw Error('callback interrupted'); } };
assert.throws(() => f.draw(), /callback interrupted/); assert.equal(f.gl.vao, null, 'existing draw cleanup still executes');
f.e.people = null; f.gl.draws = []; f.gl.calls = []; f.draw(); assertSurfaceState(f); assert.equal(f.gl.active, f.gl.TEXTURE0 + 5); });
test('sampler calls outside a draw remain unconditional after a rendered pass', () => { const f = tsFixture(); f.draw(); f.gl.calls = []; f.e.sampler(f.e.main, 'uAtlas', 2, f.e.atlas); f.e.sampler(f.e.main, 'uAtlas', 2, f.e.atlas);
assert.equal(binds(f.gl).length, 2); assert.equal(f.gl.active, f.gl.TEXTURE0 + 2); });
test('appearance bitmaps keep their source channels and release decoded memory on upload or disposal', async () => { async function load(mode) {
const closed = [], images = [], uploads = [], sources = [], filters = new Map(), mipped = new Set(), maxLevel = new Map(); let bound, e; const scope = H.createContext({ location: { protocol: mode === 'offline' ? 'file:' : 'http:' },
fetch: async source => { sources.push(source); return { ok: true, blob: async () => source }; }, createImageBitmap: async (source, options) => {
assert.equal(options.premultiplyAlpha, 'none'); assert.equal(options.colorSpaceConversion, 'none'); if (mode === 'unsupported') throw Error('Unavailable for this decoder'); if (mode === 'dispose') e.disposed = true;
return { source, close() { closed.push(source); } }; }, Image: class { async decode() { images.push(this.src); } } }); H.loadScripts(scope, ['engine']); const gl = {
TEXTURE_MIN_FILTER: 10241, TEXTURE_MAX_LEVEL: 33085, LINEAR: 9729, LINEAR_MIPMAP_LINEAR: 9987, createTexture: () => ({}), bindTexture(target, tex) { bound = tex; }, getParameter() {}, pixelStorei() {},
texParameteri(target, key, value) { if (key === this.TEXTURE_MIN_FILTER) filters.set(bound, value); if (key === this.TEXTURE_MAX_LEVEL) maxLevel.set(bound, value); }, generateMipmap() { mipped.add(bound); },
texImage2D(...args) { if (args.length === 6) uploads.push(args[5]); } }; e = { gl, applyTextureAnisotropy() {} }; await scope.YY.Engine.prototype.loadAppearance.call(e); if (mode !== 'dispose') {
for (const key of Object.keys(e.appearanceStatus)) { const lowerLevels = !['facadeEnvironment', 'mountainProfile', 'campusShelter'].includes(key); assert.equal(mipped.has(e[key]), lowerLevels, key);
assert.equal(maxLevel.get(e[key]), key === 'canopyMask' ? 4 : undefined, key); assert.equal(filters.get(e[key]), lowerLevels ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR, key); } }
return { closed, uploads, images, sources, states: Object.values(e.appearanceStatus) }; }
const online = await load('online'); assert.equal(online.closed.length, 11); assert.equal(online.images.length, 0); assert.deepEqual(online.closed.slice().sort(), online.uploads.map(v => v.source).sort());
assert.ok(online.states.every(s => s === 'ready')); const cancelled = await load('dispose'); assert.equal(cancelled.closed.length, 11); assert.equal(cancelled.uploads.length, 0); for (const mode of ['offline', 'unsupported']) {
const fallback = await load(mode); assert.equal(fallback.closed.length, 0); assert.equal(fallback.images.length, 11); assert.equal(fallback.uploads.length, 11); if (mode === 'offline') assert.equal(fallback.sources.length, 0);
assert.ok(fallback.states.every(s => s === 'ready')); } });
test('linked scene and sky shaders only request level zero of the shelter and mountain maps', () => { const { Y } = H.loadEngineEnv({ scripts: ['material-detail', 'engine'] });
const stages = new Set(), e = Object.create(Y.Engine.prototype); e.gl = { isContextLost: () => false, getExtension: () => null }; e.program = (vertex, fragment) => { stages.add(vertex); stages.add(fragment); return {}; };
e.compilePrograms(true); for (const name of ['uCampusShelter', 'uMountainProfile']) { let calls = 0; for (const shader of stages) { const code = shader.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
for (const match of code.matchAll(new RegExp('\\b' + name + '\\b', 'g'))) { const before = code.slice(0, match.index); if (/\buniform\s+(?:highp\s+)?sampler2D\s+$/.test(before)) continue; assert.match(before, /\btextureLod\s*\(\s*$/);
const start = match.index + name.length; let depth = 0, comma = -1, commas = 0, end = start; for (; end < code.length; end++) { const c = code[end]; if (c === '(') depth++; if (c === ')') { if (depth === 0) break; depth--; }
if (c === ',' && depth === 0) { comma = end; commas++; } }
assert.equal(commas, 2, name); assert.ok(comma > start && end < code.length, name); assert.match(code.slice(comma + 1, end).trim(), /^0(?:\.0*)?$/); calls++; } }
assert.ok(calls > 0, name); } });
test('leaf coverage and winter removal agree in the primary, reflected, picking and shadow programs', () => { const { Y } = H.loadEngineEnv({ scripts: ['material-detail', 'engine'] }); const e = Object.create(Y.Engine.prototype);
e.gl = { isContextLost: () => false, getExtension: () => null }; e.program = (vertex, fragment) => ({ fragment }); e.compilePrograms(true); const functionSource = (shader, name) => {
const start = shader.indexOf('bool ' + name + '('); assert.ok(start >= 0, name + ' missing'); const open = shader.indexOf('{', start); assert.ok(open >= 0); let depth = 1;
for (let end = open + 1; end < shader.length; end++) { if (shader[end] === '{') depth++; if (shader[end] === '}' && --depth === 0) return shader.slice(start, end + 1); }
assert.fail('Incomplete ' + name); }; const shaders = [e.main, e.foliage, e.shadow].map(program => program.fragment); for (const shader of shaders) {
for (const fn of ['willowCurtain', 'canopySpray', 'coniferScale', 'leafSilhouette', 'vegetation46Visible'])
assert.equal(functionSource(shader, fn), functionSource(shaders[0], fn)); const main = shader.slice(shader.indexOf('void main(){')); const cut = main.indexOf('!vegetation46Visible(vMat,vUV,uSeason))discard;');
assert.ok(cut >= 0, 'the active fragment path applies the common leaf predicate'); if (shader === shaders[0]) assert.ok(cut < main.indexOf('if(uPass==1)'), 'picking rejects holes before emitting IDs');
assert.match(shader, /textureLod\(uCanopyMask,at,lod\)/); assert.match(shader, /if\(mat==46\.\)return coniferScale\(r,uv\)/); assert.match(shader, /mat!=45\.\|\|season<=2\.5/); } }); }
// --- uniform-cache46 ---
{ function engine() { const c = H.createContext(); H.loadScripts(c, ['engine']); const calls = [], gl = new Proxy({ getUniformLocation: (p, n) => n === 'absent' ? null : p + ':' + n, TEXTURE0: 10, TEXTURE_2D: 20, TEXTURE_2D_ARRAY: 30 }, {
get: (o, k) => k in o ? o[k] : (...args) => calls.push([k, ...args.map(v => ArrayBuffer.isView(v) ? Array.from(v) : v)]) }); return { e: Object.assign(Object.create(c.YY.Engine.prototype), { gl }), calls }; }
test('uniform values are per program; mutable vectors and signed zero still upload changes', () => { const { e, calls } = engine(), a = { p: 'a', u: {} }, b = { p: 'b', u: {} };
e.uniform(a, 'uTime', 0); e.uniform(a, 'uTime', 0); e.uniform(a, 'uTime', -0); e.uniform(a, 'uPass', 3); e.uniform(a, 'uPass', 3); assert.equal(calls.length, 3); assert.equal(calls[2][0], 'uniform1i'); assert.ok(Object.is(calls[1][2], -0));
for (const n of [2, 3, 4, 16]) { const v = new Float32Array(n); v.fill(2); e.uniform(a, 'v' + n, v); const count = calls.length; e.uniform(a, 'v' + n, Array.from(v)); assert.equal(calls.length, count);
v[n - 1] = 3; e.uniform(a, 'v' + n, v); assert.equal(calls.length, count + 1); assert.equal(calls.at(-1).at(-1)[n - 1], 3); }
const count = calls.length; e.uniform(b, 'uTime', 0); e.uniform(a, 'uTime', -0); e.uniform(a, 'absent', 4); assert.equal(calls.length, count + 1); e.uniform({ p: 'restored', u: {} }, 'uTime', -0); assert.equal(calls.length, count + 2); });
test('sampler unit assignments are cached but every texture is still rebound across passes', () => { const { e, calls } = engine(), p = { p: 'a', u: {} };
e.sampler(p, 'uAtlas', 2, 'first'); e.sampler(p, 'uAtlas', 2, 'second'); e.sampler(p, 'uAtlas', 1, 'third'); e.sampler(p, 'uMaterials', 3, 'array');
assert.deepEqual(calls.filter(c => c[0] === 'bindTexture').map(c => c.slice(1)), [[20, 'first'], [20, 'second'], [20, 'third'], [30, 'array']]);
assert.equal(calls.filter(c => c[0] === 'uniform1i').length, 3); assert.equal(calls.filter(c => c[0] === 'activeTexture').length, 4); }); }
// --- water-detail46 ---
{ const c = H.createContext(); H.loadScripts(c, ['water-detail', 'engine']); const field = c.YY.WATER_SHORE; function upload(value) {
c.YY.WATER_SHORE = value; c.YY.CAMPUS = { features: [{ properties: { id: field.feature, pickId: 876 } }] }; let image; const e = Object.create(c.YY.Engine.prototype);
e.gl = { createTexture: () => ({}), bindTexture() {}, texParameteri() {}, texImage2D(...args) { image = { width: args[3], height: args[4], bytes: args.at(-1) }; } }; e.initShore(); return { e, image }; }
test('mapped bank field uploads original metric samples and resolves the current feature ID', () => { const { e, image } = upload(field); assert.equal(e.shoreId, 876); assert.equal(image.bytes.length, field.width * field.height * 2);
assert.equal(image.width, 512); assert.equal(image.height, 384); const campus = H.readJSON('data/campus.json'), ring = campus.features.find(f => f.properties.id === field.feature).geometry.coordinates[0];
const [xmin, zmin, xscale, zscale] = field.bounds, stepX = 1 / (xscale * field.width), stepZ = 1 / (zscale * field.height); const tolerance = Math.hypot(stepX, stepZ) / 2 + field.range / 255; for (const [x, z] of ring) {
if ((x >= -92 && x <= -70 && z >= -197.9 && z <= -191) || (x >= -157 && x <= -140 && z >= -146 && z <= -112)) continue; const col = Math.floor((x - xmin) * xscale * field.width), row = Math.floor((z - zmin) * zscale * field.height);
assert.ok(image.bytes[2 * (row * field.width + col)] / 255 * field.range <= tolerance); }
assert.ok(image.bytes.some(v => v === 255), 'open water retains the saturated, unchanged range'); });
test('missing water detail retains a complete neutral fallback texture', () => { const { e, image } = upload(undefined); assert.equal(e.shoreId, -1); assert.equal(image.width, 1); assert.deepEqual(Array.from(image.bytes), [255, 255]); });
test('malformed, overflowing or truncated bank packets fail before texture upload', () => { for (const raw of [[0, 4], [255, 2], [1], [1, 2]]) { const value = { ...field, width: 2, height: 1, rle: Buffer.from(raw).toString('base64') };
assert.throws(() => upload(value), /water-bank field/); } });
test('upwind open-water distance distinguishes the island lee from the unobstructed basin', () => { const { image } = upload(field), [west, north, sx, sz] = field.bounds;
const fetch = (x, z) => { const col = Math.floor((x - west) * sx * field.width), row = Math.floor((z - north) * sz * field.height); return image.bytes[2 * (row * field.width + col) + 1] * field.fetch.metres / 255; };
assert.ok(Math.abs(fetch(-8, -155) - 7.4) < 4); assert.ok(Math.abs(fetch(32, -165) - 47.7) < 4); assert.equal(fetch(76, -176), 64); });
test('the island channel and west shoal drive distance and exposure at real wet texels', () => { const bank = upload(field).image.bytes, packet = field.fetch, packed = Buffer.from(packet.rle, 'base64'), exposure = [];
for (let i = 0; i < packed.length; i += 2) for (let n = 0; n < packed[i]; n++) exposure.push(packed[i + 1]); const [west, north, sx, sz] = field.bounds;
const texel = (x, z, w, h) => Math.floor((x - west) * sx * w) + w * Math.floor((z - north) * sz * h); const distance = (x, z) => field.range / 255 * bank[2 * texel(x, z, field.width, field.height)];
const fetch = (x, z) => packet.metres / 255 * exposure[texel(x, z, packet.width, packet.height)]; assert.ok(Math.abs(distance(-78.889, -191.274) - .274) < .02); assert.ok(distance(-84.516, -194.432) > 2.9);
assert.ok(Math.abs(fetch(-142.941, -135.876) - 4.024) < .13); assert.ok(Math.abs(fetch(-61.076, -187.342) - 30.068) < .13); }); }
