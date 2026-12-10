'use strict';
const { test, assert, fs, path, vm, ...H } = require('./helpers/vm-harness.cjs');

function loadEngineEnv() {
  const ctx = H.createContext();
  H.loadScripts(ctx, ['math', 'atmosphere', 'material-detail', 'visibility', 'quality-lod', 'reflection-probe', 'engine']);
  return { ctx, Y: ctx.YY };
}

function makeBucket(YY, mat, { id = 10, count = 1, x = 0, y = 5, z = 0, r = 1, anim = 0, extraKey = '' } = {}) {
  const data = new Float32Array(count * 28), spatial = new Float32Array(count * 5);
  for (let i = 0; i < count; i++) {
    const d = i * 28, s = i * 5;
    data[d] = data[d + 5] = data[d + 10] = data[d + 15] = 1;
    data[d + 12] = x; data[d + 13] = y; data[d + 14] = z;
    data[d + 20] = mat; data[d + 21] = id; data[d + 22] = anim;
    spatial.set([x, y, z, r, 1], s);
  }
  const b = { count, data, spatial, uniformMaterial: mat, materials: new Set([mat]), vertexCount: 12, resource: {}, qualityKey: extraKey, groups: null };
  YY.Engine.prototype.compileBucket.call(Object.create(YY.Engine.prototype), b);
  return b;
}

function makeMegaArena() {
  return {
    ready: true, tableTex: 'mtable', remapTex: 'mremap', vbo: 'mvbo', ibo: 'mibo',
    dirtySlots: [], baseRemap: new Int32Array(65536), remapData: new Int32Array(65536),
    staticRows: 1, dynCap: 64, dynScratch: new Float32Array(64 * 28)
  };
}

test('Gate2-1: interaction water reflection executes at full cadence without canSkipInteractRefl throttling', () => {
  const engineSrc = H.readSrc('engine');
  assert.ok(!engineSrc.includes('canSkipInteractRefl'), 'engine.js must not contain canSkipInteractRefl throttling');
  const { Y } = loadEngineEnv();
  const gl = new Proxy({
    TRIANGLES: 4, LEQUAL: 515, DEPTH_TEST: 2929, CULL_FACE: 2884, BLEND: 3042, FRAMEBUFFER: 36160, DEPTH_BUFFER_BIT: 256,
    SCISSOR_TEST: 3089, COLOR_BUFFER_BIT: 16384
  }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  const reflDraws = [];
  const waterB = { b: makeBucket(Y, 4, { y: 0, r: 10 }), record: { vao: 'w', count: 1 } };
  waterB.b.waterMaterial = true;
  const landB = { b: makeBucket(Y, 18, { y: 8, r: 5 }), record: { vao: 'l', count: 1 } };
  const e = Object.assign(Object.create(Y.Engine.prototype), {
    gl, qualityPreset: 'high', aspect: 1.5, shadowSize: 1024, canvas: { width: 960, height: 640, clientHeight: 640 },
    water: true, reflectionProbeActive: false, sky() {}, present() {}, shadowDirty: false, lastReflection: 0,
    shadowTarget: { f: 'sf', tex: 'st' }, reflectTarget: { f: 'rf', w: 512, h: 512, tex: 'rt' },
    sceneTarget: { f: 'scf', msF: {}, tex: 'sct', w: 960, h: 640 },
    main: { p: 'main' }, shadow: { p: 'shadow' }, buckets: new Map([[0, landB.b], [1, waterB.b]]),
    syncSceneOwners() {},
    reflectionView() {
      return {
        waterLevel: 0,
        eye: [this.camera.eye[0], -this.camera.eye[1], this.camera.eye[2]],
        vp: new Float32Array([this.camera.eye[0], 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])
      };
    },
    reflectionDescriptor() { return { scissor: null, footprintPlanes: null }; },
    visibleScene() { return { hasWater: true, drawItems: [landB, waterB], drawClearStart: 1, submitted: 2, triangles: 24, culled: 0, reflectionSources: { drawItems: [waterB] } }; },
    draw(_p, vp, _eye, pass) { if (pass === 3) reflDraws.push(Array.from(vp)); }
  });
  const state = { hour: 12, season: 1, weather: 0, isolate: 0, explode: 0, interacting: true, time: 0, skyAfterOpaque: false, daylightGrade: 0 };
  for (let i = 0; i < 6; i++) {
    state.time = i * 16;
    e.render({ eye: [10 + i * 2.5, 40, 80], target: [0, 0, 0], fov: 0.8 }, state);
  }
  assert.equal(reflDraws.length, 6, 'all 6 interactive frames must render water reflections');
  assert.equal(new Set(reflDraws.map(v => v[0])).size, 6, 'refVP must update every frame during interaction');
});

test('Gate2-2: RHI probes maxVertexTexUnits and MegaArena units stay in vertex bounds with zero sampler collisions', () => {
  const { ctx, Y } = loadEngineEnv();
  const Core = ctx.YY.YanyuanCore;
  for (const vUnits of [8, 16]) {
    const caps = Core.RHI.probeCapabilities({
      MAX_TEXTURE_SIZE: 'MAX_TEX', MAX_TEXTURE_IMAGE_UNITS: 'MAX_TU',
      MAX_COMBINED_TEXTURE_IMAGE_UNITS: 'MAX_CTU', MAX_VERTEX_TEXTURE_IMAGE_UNITS: 'MAX_VTU',
      MAX_VERTEX_ATTRIBS: 'MAX_VA', MAX_FRAGMENT_UNIFORM_VECTORS: 'MAX_FU', MAX_SAMPLES: 'MAX_S',
      RENDERER: 'R', getExtension: () => null,
      getParameter: p => p === 'MAX_TU' ? 16 : p === 'MAX_CTU' ? 32 : p === 'MAX_VTU' ? vUnits : p === 'MAX_VA' ? 16 : 4096
    });
    assert.equal(caps.maxVertexTexUnits, vUnits, `RHI must probe MAX_VERTEX_TEXTURE_IMAGE_UNITS=${vUnits}`);
    const bound = new Map();
    const gl = new Proxy({ TRIANGLES: 4, TEXTURE0: 33984, TEXTURE_2D: 3553, TEXTURE_2D_ARRAY: 35866, useProgram() {}, bindVertexArray() {}, drawArraysInstanced() {}, drawElementsInstanced() {}, texSubImage2D() {} }, { get: (o, k) => (k in o ? o[k] : () => {}) });
    const b1 = makeBucket(Y, 18, { y: 10, r: 1 });
    Object.assign(b1, { megaSlot: 0, megaCount: 1, megaInstCount: 1, megaResource: b1.resource });
    const b2 = makeBucket(Y, 18, { id: 11, y: 12, r: 1 });
    Object.assign(b2, { megaSlot: 1, megaCount: 1, megaInstCount: 1, megaResource: b2.resource });
    const items = [{ b: b1, record: { vao: 'v1', count: 1 } }, { b: b2, record: { vao: 'v2', count: 1 } }];
    const mkProg = name => { const p = { p: { name } }; p._mega = { p: { name: name + '_mega' } }; return p; };
    const cached = { drawItems: items, drawClearStart: 2, submitted: 2, triangles: 24, culled: 0 };
    const e = Object.assign(Object.create(Y.Engine.prototype), {
      gl, caps: { ...caps, multiDraw: { multiDrawArraysInstancedWEBGL() {}, multiDrawElementsInstancedWEBGL() {} } },
      qualityPreset: 'high', waterLevel: 0, state: { season: 1, isolate: 0, explode: 0, skyAfterOpaque: false, specializedFoliage: false, specializedCeramic: false },
      stats: {}, shadowTarget: { tex: 'sh' }, reflectTarget: { tex: 'rf' }, dummy: 'dm', shoreTexture: 'shore', scan1119: 'scan',
      megaArena: makeMegaArena(), main: mkProg('main'), primaryOpaque: mkProg('primaryOpaque'), depthOnly: mkProg('depthOnly'),
      stateUniforms(p) { gl.useProgram(p.p); }, depthUniforms(p) { gl.useProgram(p.p); },
      sampler(p, name, unit) {
        const key = p.p.name;
        if (!bound.has(key)) bound.set(key, new Map());
        const map = bound.get(key);
        if (map.has(unit)) assert.equal(map.get(unit), name, `sampler unit ${unit} collision on ${key}: ${map.get(unit)} vs ${name}`);
        map.set(unit, name);
        if (name === 'uMegaRemap' || name === 'uMegaTable') {
          assert.ok(unit >= 0 && unit <= 15, `${name} unit ${unit} must be in 0..15`);
          assert.ok(unit < vUnits, `${name} unit ${unit} exceeds maxVertexTexUnits=${vUnits}`);
        }
      },
      visibleScene: () => cached
    });
    e.draw(e.main, new Float32Array(16), [0, 50, 0], 0);
  }
});

test('Gate2-3: shadow PCF preserves full campus distance and clearSummer retains surface & foliage detail', () => {
  const { ctx } = loadEngineEnv();
  const { gl, compiledShaders } = H.mockGL({ trackShaders: true });
  const e = Object.assign(Object.create(ctx.YY.Engine.prototype), {
    gl, caps: { maxTexUnits: 16, maxVertexTexUnits: 16, multiDraw: null }, programBatch: [], shaderCache: new Map(),
    releaseProgramStages() {}, releaseMaterialPrograms() {}, releaseCoreMaterialPrograms() {}
  });
  e.compilePrograms(true, false);
  const frags = compiledShaders.filter(s => s.includes('float shadow('));
  assert.ok(frags.length >= 10, 'expected compiled surface fragment shaders');
  for (const frag of frags) {
    assert.ok(!frag.includes('>484.') && !frag.includes('>144.'), 'shadow() must not cut off multi-tap PCF by distance');
    assert.ok(!/if\(size\.x>64\.\)\{\s*if\(true\)/.test(frag), 'shadow() must not bypass 4-tap PCF unconditionally');
  }
  const clearOpaque = compiledShaders.find(s => s.includes('campusMaterialDetail') || (s.includes('vMat') && s.includes('bumpWithDerivatives')));
  assert.ok(clearOpaque, 'surface shader must exist');
  const summerFoliage = ctx.YY.YanyuanCore.Shaders.shaderSources.get(e.summerFoliage.p)?.fragment;
  assert.ok(summerFoliage && summerFoliage.includes('crownTint') && summerFoliage.includes('clus'), 'summerFoliage shader must retain crownTint variation');
  assert.ok(!summerFoliage.includes('float shoot=1.;'), 'summerFoliage must not strip shoot noise to constant 1.');
  assert.ok(!summerFoliage.includes('if(false){'), 'summerFoliage must not strip dist<35. detail branch');
  const shadersSrc = H.readSrc('core/shaders');
  assert.ok(!/clearSummer\s*\?\s*['"]{2}\s*:\s*['"]campusMaterialDetail/.test(shadersSrc), 'clearSummer must not omit campusMaterialDetail');
  assert.ok(!e.clearPrimaryOpaque && !e.clearCorePrograms, 'quality-stripping clearPrimaryOpaque/clearCorePrograms must not be compiled');
});

test('Gate2-4: dcPlan cache invalidates on overviewMaterials.size, backfaceCull, skyAfterOpaque, and specialized flags', () => {
  const { Y } = loadEngineEnv();
  const gl = new Proxy({ TRIANGLES: 4, TEXTURE0: 33984, TEXTURE_2D: 3553, CULL_FACE: 2884, BACK: 1029, FRONT: 1028, CW: 2304, CCW: 2305, useProgram() {}, bindVertexArray() {}, drawArraysInstanced() {}, drawElementsInstanced() {}, texSubImage2D() {} }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  const b = makeBucket(Y, 45, { y: 10, r: 1 });
  Object.assign(b, { megaSlot: 0, megaCount: 1, megaInstCount: 1, megaResource: b.resource });
  const items = [{ b, record: { vao: 'v', count: 1 } }];
  const cached = { drawItems: items, drawClearStart: 1, submitted: 1, triangles: 12, culled: 0 };
  const staged = new Map();
  const mkProg = name => { const p = { p: { name } }; p._mega = { p: { name: name + '_mega' } }; return p; };
  const multiDraw = { multiDrawArraysWEBGL() {}, multiDrawElementsWEBGL() {}, multiDrawArraysInstancedWEBGL() {}, multiDrawElementsInstancedWEBGL() {} };
  const e = Object.assign(Object.create(Y.Engine.prototype), {
    gl, caps: { maxTexUnits: 16, maxVertexTexUnits: 16, multiDraw },
    megaArena: makeMegaArena(), qualityPreset: 'high', waterLevel: 0,
    state: { season: 1, weather: 0, explode: 0, isolate: 0, backfaceCull: true, skyAfterOpaque: false, specializedFoliage: true, specializedCeramic: true, specializedOrdinary: true, specializedGround: true },
    stats: {}, shadowTarget: { tex: 's' }, reflectTarget: { tex: 'r' }, dummy: 'd',
    main: mkProg('main'), foliage: mkProg('foliage'), primaryOpaque: mkProg('po'), skyProg: mkProg('sky'), sky() {},
    materialWarmup: { staged }, stateUniforms() {}, sampler() {},
    visibleScene: () => cached
  });
  const vp = new Float32Array(16);
  e.draw(e.main, vp, [0, 50, 0], 0);
  assert.ok(cached._dc && cached._dc[0], 'initial dcPlan must be populated');
  const muts = [
    ['overviewMaterials.size', () => staged.set(45, { p: 'mat45' })],
    ['backfaceCull', () => { e.state.backfaceCull = false; }],
    ['skyAfterOpaque', () => { e.state.skyAfterOpaque = true; }],
    ['specializedFoliage', () => { e.state.specializedFoliage = false; }],
    ['specializedCeramic', () => { e.state.specializedCeramic = false; }],
    ['specializedOrdinary', () => { e.state.specializedOrdinary = false; }],
    ['specializedGround', () => { e.state.specializedGround = false; }]
  ];
  for (const [label, mut] of muts) {
    const prev = cached._dc[0];
    mut();
    e.draw(e.main, vp, [0, 50, 0], 0);
    assert.notStrictEqual(cached._dc[0], prev, `dcPlan must invalidate when ${label} changes`);
  }
});

test('Gate2-5: cooperative buildVisiblePlan isolates spatial grid output across interleaved queries', () => {
  const { ctx, Y } = loadEngineEnv();
  const buckets = vm.runInContext('new Map()', ctx);
  for (let i = 0; i < 300; i++) {
    const left = i < 150;
    const x = left ? -300 - (i % 10) : 300 + (i % 10);
    const b = makeBucket(Y, 18, { id: i + 1, x, y: 5, z: 0, r: 2 });
    b.min = [x - 2, 0, -2]; b.max = [x + 2, 10, 2]; b.name = `${left ? 'L' : 'R'}_${i}`;
    b.resource = { vertexBuffer: 'vb', indexBuffer: null };
    buckets.set(b.name, b);
  }
  const e = Object.assign(Object.create(Y.Engine.prototype), {
    gl: { getParameter: () => 16 },
    buckets, bucketIndex: {}, bucketIndexEpoch: Object.freeze({ generation: 1 }),
    visibilityCaches: new Map(), qualityPreset: 'high', waterLevel: 0, stats: { visibilityBuilds: 0 },
    canvas: { clientHeight: 720 }, reflectTarget: { h: 360 }, shadowSize: 1024,
    instanceCache(_b, _s, count, stream) { const off = stream.used; stream.used += count * 28; return { offset: off, count }; }
  });
  const state = { explode: 0, isolate: 0, bucketSpatialIndex: true, staticInstanceBindings: false, vegetation: true, vegetationDensity: 'full', season: 1, outerPlates: true };
  const makeVp = cx => Y.M.multiply(Y.M.perspective(0.8, 1.5, 1, 2000), Y.M.lookAt([cx, 120, 200], [cx, 5, 0], [0, 1, 0]));
  const leftCtx = e.visiblePlanContext(makeVp(-300), 0, state, { eye: [-300, 120, 200], fov: 0.8 });
  const rightCtx = e.visiblePlanContext(makeVp(300), 1, state, { eye: [300, 120, 200], fov: 0.8 });
  const streamA = { used: 0, data: new Float32Array(300 * 28) };
  const streamB = { used: 0, data: new Float32Array(300 * 28) };
  const gen = e.buildVisiblePlan(leftCtx, streamA, true);
  let step = gen.next();
  assert.equal(step.done, false, 'first cooperative yield must pause before completion');
  const rightGen = e.buildVisiblePlan(rightCtx, streamB, false);
  let rightRes;
  while (!(rightRes = rightGen.next()).done) {}
  assert.ok(rightRes.value.drawItems.length > 0 && rightRes.value.drawItems.every(it => it.b.name.startsWith('R_')), 'right query must only see right buckets');
  while (!step.done) step = gen.next();
  const leftRes = step.value;
  assert.equal(leftRes.drawItems.length, 150, 'resumed left cooperative buildVisiblePlan must still return all 150 left buckets');
  assert.ok(leftRes.drawItems.every(it => it.b.name.startsWith('L_')), 'interleaved spatial query must not corrupt resumed cooperative output');
});

test('Gate2-6: http-lean runtime parity matches full index chain for CAMPUS features, Building018/019, and PublicBuildingDetails', async () => {
  const fullCtx = H.createContext({ window: null, navigator: { userAgent: 'Node' }, localStorage: { getItem: () => null, setItem: () => {} } });
  fullCtx.window = fullCtx;
  H.loadIndexChain(fullCtx, {
    until: 'src/app-v29.js',
    transform(file, code) {
      if (file === 'src/public-building-details.js') {
        return 'YY.__captureGrp=(orig=>list=>{YY.__pbdCount=list.length;return orig(list);})(YY.groupBuildingDetails);\n' +
          code.replace('Y.PublicBuildingDetails=Y.groupBuildingDetails(', 'Y.PublicBuildingDetails=YY.__captureGrp(');
      }
      return code;
    }
  });
  const expectedPbdCount = fullCtx.YY.__pbdCount || 95;
  assert.equal(fullCtx.YY.CAMPUS.features.length, 944);
  const expectedYingjie = fullCtx.YY.CAMPUS.features.find(f => (f.id || f.properties?.id) === 'way/444991873');
  assert.ok(expectedYingjie, 'way/444991873 Yingjie Exchange Center exists in full chain');

  const distDir = path.join(H.ROOT, 'dist');
  const distHtmlPath = path.join(distDir, 'index.html');
  if (!fs.existsSync(distHtmlPath)) return;
  const html = fs.readFileSync(distHtmlPath, 'utf8');
  const srcs = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(m => m[1]);
  let ctx;
  const mkEl = () => {
    const target = {
      src: null, hidden: true, disabled: false, checked: false, value: '', textContent: '', innerHTML: '',
      style: {}, dataset: {}, classList: { contains: () => false, add: () => {}, remove: () => {}, toggle: () => {} },
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }),
      getContext: () => null, querySelectorAll: () => [],
      append(c) {
        if (c && typeof c.src === 'string' && c.src.startsWith('https://example.test/')) {
          const rel = c.src.slice('https://example.test/'.length);
          vm.runInContext(fs.readFileSync(path.join(distDir, rel), 'utf8'), ctx, { filename: rel });
          if (c.onload) c.onload();
        }
      }
    };
    target.querySelector = () => el;
    const el = new Proxy(target, { get: (o, k) => (k in o ? o[k] : () => el) });
    return el;
  };
  ctx = H.createContext({
    URL, URLSearchParams, Blob, innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
    Worker: function () { return { terminate() {}, postMessage() {} }; },
    Event: function () {}, CustomEvent: function () {}, addEventListener: () => {}, removeEventListener: () => {},
    window: null, navigator: { userAgent: 'Node' },
    location: { protocol: 'https:', href: 'https://example.test/index.html', search: '', hostname: 'example.test' },
    localStorage: { getItem: () => null, setItem: () => {} },
    requestAnimationFrame: () => {}, cancelAnimationFrame: () => {},
    matchMedia: () => ({ matches: false, addEventListener: () => {} }),
    IntersectionObserver: function () { return { observe: () => {}, disconnect: () => {} }; },
    ResizeObserver: function () { return { observe: () => {}, disconnect: () => {} }; },
    MutationObserver: function () { return { observe: () => {}, disconnect: () => {} }; },
    fetch: () => Promise.resolve({ ok: false, status: 404 })
  });
  ctx.window = ctx;
  ctx.document = {
    baseURI: 'https://example.test/index.html', currentScript: null,
    documentElement: mkEl(), head: mkEl(), body: mkEl(), addEventListener: () => {},
    createElement: () => mkEl(), createDocumentFragment: () => mkEl(), createTextNode: () => mkEl(),
    getElementById: () => mkEl(), querySelector: () => mkEl(), querySelectorAll: () => []
  };
  for (const s of srcs) {
    ctx.document.currentScript = { src: 'https://example.test/' + s };
    vm.runInContext(fs.readFileSync(path.join(distDir, s), 'utf8'), ctx, { filename: s });
  }
  ctx.document.currentScript = null;

  assert.equal(ctx.YY.CAMPUS.features.length, 944, 'http-lean pre-BUILDER_DATA318 must expose all 944 CAMPUS features');
  assert.ok(ctx.YY.CAMPUS.features.some(f => (f.id || f.properties?.id) === 'node/14285776653'), 'http-lean must include node/14285776653 Sundial');
  assert.equal(typeof ctx.YY.Building018, 'object', 'http-lean must define YY.Building018');
  assert.equal(typeof ctx.YY.Building019, 'object', 'http-lean must define YY.Building019');

  let distPbdCount = -1;
  const origGrp = ctx.YY.groupBuildingDetails;
  ctx.YY.groupBuildingDetails = list => { distPbdCount = list.length; return origGrp(list); };
  await ctx.YY.loadBuilderData318();
  const distYingjie = ctx.YY.CAMPUS.features.find(f => (f.id || f.properties?.id) === 'way/444991873');
  assert.equal(distYingjie?.properties?.architecture?.summary, expectedYingjie.properties?.architecture?.summary, 'way/444991873 summary must not be clobbered after loadBuilderData318()');
  assert.equal(distYingjie?.properties?.scopeNote, expectedYingjie.properties?.scopeNote, 'way/444991873 scopeNote must not be clobbered after loadBuilderData318()');
  assert.equal(distPbdCount, expectedPbdCount, `PublicBuildingDetails must contain all ${expectedPbdCount} entries post-loadBuilderData318()`);
});

test('Gate2-7: MegaArena fallback in draw() never binds dynamic stream at offset 0 when _staticRecord has staticBuffer=null', () => {
  const { Y } = loadEngineEnv();
  const instanceVAOCalls = [];
  const gl = new Proxy({
    TRIANGLES: 4, UNSIGNED_INT: 5125, TEXTURE0: 33984, TEXTURE_2D: 3553,
    BUFFER_SIZE: 0x8764, ARRAY_BUFFER: 0x8892, STATIC_DRAW: 0x88E4,
    INT_2_10_10_10_REV: 0x8D9F, SHORT: 0x1402,
    getBufferParameter: () => 28 * 4
  }, { get: (o, k) => (k in o ? o[k] : () => ({})) });

  const bOther = makeBucket(Y, 3, { id: 5, y: 10, r: 5, extraKey: 'other-bucket' });
  bOther.coarse = [0, 10, 0, 5];
  bOther.passes = new Map();
  bOther.resource = { vertexBuffer: 'vb0', indexBuffer: null, vertexCount: 12 };

  // Bucket with surfaceWidths (so staticFastEligible=false, skipped by prepareStaticInstanceBindings)
  // in MegaArena (_staticRecord has staticBuffer=null, offset=0) extending below waterLevel (-1 < -0.025).
  const bTarget = makeBucket(Y, 18, { id: 10, y: 0, r: 5, extraKey: 'wall-under-water' });
  bTarget.surfaceWidths = [50];
  bTarget.coarse = [0, 0, 0, 5];
  bTarget.passes = new Map();
  bTarget.resource = { _megaIndex: 0, megaEligible: true, vertexBuffer: 'vb1', indexBuffer: null, vertexCount: 12, uniqueVertexCount: 12 };
  Y.Engine.prototype.compileBucket.call(Object.create(Y.Engine.prototype), bTarget);

  const e = Object.assign(Object.create(Y.Engine.prototype), {
    gl,
    caps: { maxTexUnits: 16, maxVertexTexUnits: 16, multiDraw: { multiDrawElementsInstancedWEBGL() {}, multiDrawElementsWEBGL() {} }, packedNormal10: true, maxTexSize: 4096 },
    qualityPreset: 'high', waterLevel: 0,
    buckets: new Map([['other', bOther], ['target', bTarget]]),
    bucketIndexEpoch: Object.freeze({ generation: 1 }),
    visibilityCaches: new Map(), instanceStreams: new Map(), staticInstanceBindings: null,
    canvas: { width: 1280, height: 720, clientWidth: 1280, clientHeight: 720 },
    camera: { eye: [0, 50, 200], target: [0, 0, 0], fov: 0.8 },
    state: { season: 1, isolate: 0, explode: 0, skyAfterOpaque: false, bucketSpatialIndex: false, staticInstanceBindings: false },
    stats: { instances: 2, triangles: 8, visibilityBuilds: 0, instanceUploadBytes: 0 },
    shadowTarget: { tex: 'sh' }, reflectTarget: { w: 640, h: 360, tex: 'rf' }, dummy: 'dm',
    main: { p: 'main', u: {} },
    primaryOpaque: { p: 'po', u: {}, _mega: { p: 'po_mega', u: {} } },
    _megaStaging: new Map([[0, { v: new Float32Array(12 * 8), idx: null }]]),
    sky() {}, stateUniforms() {}, sampler() {}, uniform() {}
  });
  e.megaArena = e.buildMegaArena();
  assert.ok(e.megaArena, 'megaArena built');

  const origInstVAO = Y.Engine.prototype.instanceVAO;
  e.instanceVAO = function (bucket, pass, stream, offset, count, bind, staticBuf) {
    if (bucket === bTarget) instanceVAOCalls.push({ pass, streamBuf: stream?.buffer, offset, count, staticBuf, streamData: stream?.data });
    return origInstVAO.call(this, bucket, pass, stream, offset, count, bind, staticBuf);
  };
  const vp = Y.M.multiply(Y.M.perspective(0.8, 1.77, 1, 2000), Y.M.lookAt([0, -50, 200], [0, 0, 0], [0, -1, 0]));
  e.draw(e.main, vp, [0, -50, 200], 3);
  assert.equal(instanceVAOCalls.length, 1, 'bTarget fell back to non-mega main draw');
  const call = instanceVAOCalls[0];
  assert.ok(call.staticBuf !== null || call.streamData[call.offset + 20] === 18,
    `bTarget fallback must not bind dynamic stream at wrong bucket offset (got mat=${call.streamData[call.offset + 20]} at offset=${call.offset})`);
});
