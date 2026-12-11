'use strict';
const { test, assert, ...H } = require('./helpers/vm-harness.cjs');

const CONSTS = {
 RENDERER: 0x1F01, MAX_TEXTURE_SIZE: 0x0D33, MAX_TEXTURE_IMAGE_UNITS: 0x8872,
 MAX_COMBINED_TEXTURE_IMAGE_UNITS: 0x8B4D, MAX_VERTEX_ATTRIBS: 0x8869,
 MAX_FRAGMENT_UNIFORM_VECTORS: 0x8DFD, MAX_SAMPLES: 0x8D57, SAMPLES: 0x80A9,
 RENDERBUFFER: 0x8D41, FRAMEBUFFER: 0x8D40, READ_FRAMEBUFFER: 0x8CA8, DRAW_FRAMEBUFFER: 0x8CA9,
 FRAMEBUFFER_COMPLETE: 0x8CD5, RGBA8: 0x8058, RGBA16F: 0x881A, R11F_G11F_B10F: 0x8C3A,
 DEPTH_COMPONENT24: 0x81A6, DEPTH_COMPONENT: 0x1902, RGB: 0x1907, RGBA: 0x1908, RG: 0x8227, RG8: 0x822B,
 UNSIGNED_BYTE: 0x1401, BYTE: 0x1400, UNSIGNED_INT: 0x1405, HALF_FLOAT: 0x140B, FLOAT: 0x1406, SHORT: 0x1402,
 INT_2_10_10_10_REV: 0x8D9F, VERTEX_SHADER: 0x8B31, FRAGMENT_SHADER: 0x8B30,
 COMPILE_STATUS: 0x8B81, LINK_STATUS: 0x8B82, BUFFER_SIZE: 0x8764, ARRAY_BUFFER: 0x8892,
 TEXTURE_2D: 0x0DE1, TEXTURE_2D_ARRAY: 0x8C1A, TEXTURE0: 0x84C0, HIGH_FLOAT: 0x8DF2, NONE: 0,
 COLOR_ATTACHMENT0: 0x8CE0, DEPTH_ATTACHMENT: 0x8D00, TEXTURE_MIN_FILTER: 0x2801, TEXTURE_MAG_FILTER: 0x2800,
 TEXTURE_WRAP_S: 0x2802, TEXTURE_WRAP_T: 0x2803, TEXTURE_COMPARE_MODE: 0x884C, TEXTURE_COMPARE_FUNC: 0x884D,
 COMPARE_REF_TO_TEXTURE: 0x884E, LEQUAL: 0x0203, NEAREST: 0x2600, LINEAR: 0x2601, CLAMP_TO_EDGE: 0x812F, STATIC_DRAW: 0x88E4
};

function makeProfileGL(opts = {}) {
 const {
  renderer = 'Test GPU', maxTexSize = 16384, maxTexUnits = 16, maxCombinedTexUnits = 32,
  maxVertexAttribs = 16, maxFragUniformVectors = 1024, maxSamples = 4,
  rgba8Samples = [maxSamples], rgba16fSamples = [maxSamples], r11fSamples = [maxSamples],
  floatColor = true, halfFloatColor = true, floatLinear = true, multiDraw = true,
  parallelCompile = false, timerQuery = false, provoking = true, aniso = true,
  highpPrecision = 23, packedNormal10 = true, userAgent = 'Mozilla/5.0 (Macintosh; Intel Mac OS X)'
 } = opts;
 const live = new Set(), deleted = new Set(), texFormats = [], msFormats = [], shaders = [], programs = [];
 let id = 0, lost = false, parallelDone = true, boundBuf = null, bufSizes = new Map();
 const exts = {
  WEBGL_debug_renderer_info: { UNMASKED_RENDERER_WEBGL: 0x9246 },
  EXT_color_buffer_float: floatColor ? {} : null, EXT_color_buffer_half_float: halfFloatColor ? {} : null,
  OES_texture_float_linear: floatLinear ? {} : null,
  EXT_texture_filter_anisotropic: aniso ? { TEXTURE_MAX_ANISOTROPY_EXT: 0x84FE, MAX_TEXTURE_MAX_ANISOTROPY_EXT: 0x84FF } : null,
  WEBGL_multi_draw: multiDraw ? { multiDrawElementsInstancedWEBGL() {}, multiDrawArraysInstancedWEBGL() {}, multiDrawElementsWEBGL() {} } : null,
  KHR_parallel_shader_compile: parallelCompile ? { COMPLETION_STATUS_KHR: 0x91B1 } : null,
  EXT_disjoint_timer_query_webgl2: timerQuery ? { TIME_ELAPSED_EXT: 0x88BF, GPU_DISJOINT_EXT: 0x8FBB } : null,
  WEBGL_provoking_vertex: provoking ? { FIRST_VERTEX_CONVENTION_WEBGL: 0x8E4D, provokingVertexWEBGL() {} } : null
 };
 const gl = new Proxy({
  INT_2_10_10_10_REV: packedNormal10 ? 0x8D9F : undefined, getExtension: n => exts[n] || null,
  getParameter: p => p === 0x9246 || p === CONSTS.RENDERER ? renderer : p === CONSTS.MAX_TEXTURE_SIZE ? maxTexSize : p === CONSTS.MAX_TEXTURE_IMAGE_UNITS ? maxTexUnits : p === CONSTS.MAX_COMBINED_TEXTURE_IMAGE_UNITS ? maxCombinedTexUnits : p === CONSTS.MAX_VERTEX_ATTRIBS ? maxVertexAttribs : p === CONSTS.MAX_FRAGMENT_UNIFORM_VECTORS ? maxFragUniformVectors : p === CONSTS.MAX_SAMPLES ? maxSamples : p === 0x84FF ? 16 : 0,
  getInternalformatParameter: (_t, fmt, p) => p !== CONSTS.SAMPLES ? [] : fmt === CONSTS.RGBA8 ? rgba8Samples : fmt === CONSTS.RGBA16F ? rgba16fSamples : fmt === CONSTS.R11F_G11F_B10F ? r11fSamples : [],
  getShaderPrecisionFormat: (t, p) => ({ precision: t === CONSTS.FRAGMENT_SHADER && p === CONSTS.HIGH_FLOAT ? highpPrecision : 23, rangeMin: 127, rangeMax: 127 }),
  isContextLost: () => lost, getError: () => 0, checkFramebufferStatus: () => CONSTS.FRAMEBUFFER_COMPLETE,
  texImage2D(_t, _l, intFmt) { texFormats.push(intFmt); },
  renderbufferStorageMultisample(_t, s, intFmt) { msFormats.push([s, intFmt]); },
  bindBuffer(_t, b) { boundBuf = b; },
  bufferData(_t, data) { if (boundBuf) bufSizes.set(boundBuf, typeof data === 'number' ? data : data.byteLength); },
  getBufferParameter: (_t, p) => p === CONSTS.BUFFER_SIZE ? (bufSizes.get(boundBuf) || 0) : 0,
  shaderSource(s, src) { s.src = src; }, getShaderParameter: () => true,
  getProgramParameter: (_p, param) => param === 0x91B1 ? parallelDone : true,
  getUniformLocation: (_p, name) => ({ name }),
  createShader(type) { const s = { id: ++id, type }; live.add(s); shaders.push(s); return s; },
  createProgram() { const p = { id: ++id }; live.add(p); programs.push(p); return p; }
 }, {
  get(o, k) {
   if (k in o) return o[k]; if (k in CONSTS) return CONSTS[k];
   if (k.startsWith('create')) return () => { const v = { id: ++id, kind: k.slice(6) }; live.add(v); return v; };
   if (k.startsWith('delete')) return v => { if (!v) return; assert.ok(!deleted.has(v), 'double delete ' + k); assert.ok(live.has(v)); deleted.add(v); live.delete(v); };
   return () => {};
  }
 });
 const ctx = H.createContext({ window: { devicePixelRatio: 2 }, navigator: { userAgent } });
 H.loadScripts(ctx, ['math', 'material-detail', 'engine']);
 const canvas = { width: 300, height: 150, clientWidth: 1280, clientHeight: 720, getContext: () => gl, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }) };
 return { Y: ctx.YY, gl, canvas, live, texFormats, msFormats, shaders, setLost: v => { lost = v; }, setParallelDone: v => { parallelDone = v; } };
}

test('macOS Apple Silicon Metal profile enables HDR11F, 4x MSAA, multiDraw, packedNormal10 and 28 MiB arena', () => {
 const env = makeProfileGL({ renderer: 'ANGLE (Apple, Apple M2 Max, OpenGL 4.1)', timerQuery: true, parallelCompile: true });
 const caps = env.Y.YanyuanCore.RHI.probeCapabilities(env.gl);
 assert.equal(caps.hdr, true); assert.equal(caps.hdr11f, true); assert.equal(caps.hdrSamples, 4); assert.equal(caps.colorSamples, 4);
 assert.equal(caps.packedNormal10, true); assert.equal(caps.software, false); assert.equal(caps.mobile, false);
 assert.ok(caps.multiDraw); assert.equal(caps.staticArenaBudgetBytes, 28 * 1024 * 1024);
 const e = new env.Y.Engine(env.canvas, { deferPrograms: false });
 assert.equal(e.hdr, true); assert.equal(e.hdrSamples, 4); assert.equal(e.msaaSamples, 4);
 assert.ok(e.primaryOpaque._mega && e.depthOnly._mega);
 e.resize(1280, 720);
 assert.ok(env.texFormats.includes(CONSTS.R11F_G11F_B10F));
 assert.ok(env.msFormats.some(([s, fmt]) => s === 4 && fmt === CONSTS.R11F_G11F_B10F));
 assert.equal(env.gl.getError(), 0); e.dispose(); assert.equal(env.live.size, 0);
});

test('Windows CPU SwiftShader & iGPU (maxSamples=2, no multiDraw, KHR_parallel_shader_compile) adapt cleanly', async () => {
 for (const [renderer, isSw] of [['Google SwiftShader', true], ['ANGLE (Intel, Intel(R) UHD Graphics 630)', false]]) {
  const env = makeProfileGL({ renderer, maxSamples: 2, multiDraw: false, parallelCompile: true, r11fSamples: [2] });
  const caps = env.Y.YanyuanCore.RHI.probeCapabilities(env.gl);
  assert.equal(caps.software, isSw); assert.equal(caps.colorSamples, 2); assert.equal(caps.hdrSamples, 2); assert.equal(caps.multiDraw, null);
  env.setParallelDone(false);
  const e = new env.Y.Engine(env.canvas, { deferPrograms: true });
  assert.equal(e.software, isSw); assert.equal(e.quality, isSw ? 0.66 : 1); assert.equal(e.shadowSize, isSw ? 768 : 2048);
  e.compilePrograms(true); assert.equal(e.primaryOpaque._mega, undefined);
  let settled = false; const wait = e.waitForPrograms({ pollMs: 1, timeoutMs: 2000 }).then(() => { settled = true; });
  await new Promise(r => setTimeout(r, 15)); assert.equal(settled, false);
  env.setParallelDone(true); await wait; assert.equal(e.programsReady, true);
  e.resize(1024, 600);
  if (isSw) assert.ok(!env.texFormats.includes(CONSTS.R11F_G11F_B10F));
  assert.ok(env.msFormats.some(([s]) => s === 2));
  assert.equal(env.gl.getError(), 0); e.dispose(); assert.equal(env.live.size, 0);
 }
});

test('Windows Discrete Nvidia/AMD profile validates highp, 4x MSAA, EXT_color_buffer_float and multiDraw', () => {
 const env = makeProfileGL({ renderer: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Direct3D11)', maxSamples: 4, multiDraw: true, floatColor: true });
 const caps = env.Y.YanyuanCore.RHI.probeCapabilities(env.gl);
 assert.equal(caps.highpFragment, true); assert.equal(caps.hdr, true); assert.equal(caps.hdr11f, true);
 assert.equal(caps.d3d11, true); assert.equal(caps.packedNormal10, true); assert.equal(caps.packedNormalByte, true);
 assert.equal(caps.staticArenaBudgetBytes, 28 * 1024 * 1024);
 const e = new env.Y.Engine(env.canvas, { deferPrograms: false });
 assert.equal(e.programsReady, true);
 assert.equal(e.supportsCompactNormals(), 8, 'D3D11 must use native hardware GL_BYTE normals instead of CPU-emulated INT_2_10_10_10_REV');
 assert.equal(env.Y.YanyuanCore.GpuArena.compactVertexBytes(24, 16, 8), 3 * 16 + 4, 'D3D11 compactNormal=8 projected stride-16 must include 4B marker');
 assert.equal(env.Y.YanyuanCore.GpuArena.compactVertexBytes(24, 20, 8), 3 * 20, 'D3D11 compactNormal=8 stride-20 must not add marker');
 // Verify geometryUploadPlan + publishGeometryPage pack GL_BYTE normals (stride 20), not HALF_FLOAT stride 24
 const v0 = new Float32Array([0, 1, 2, 0, 1, 0, 0.5, 0.25, 1, 1, 2, 1, 0, 0, 0.5, 0.5, 0, 2, 2, 0, 0, 1, 1, 0]);
 const v1 = new Float32Array([3, 4, 5, 0, 1, 0, 0, 1, 4, 4, 5, 0, 1, 0, 1, 1, 3, 5, 5, 0, 1, 0, 0.5, 0]);
 const rawPage = new ArrayBuffer(v0.byteLength + v1.byteLength);
 new Float32Array(rawPage, 0, v0.length).set(v0);
 new Float32Array(rawPage, v0.byteLength, v1.length).set(v1);
 e.meshResources = [
  { vertexCount: 3, uniqueVertexCount: 3, projectedUV: 0, buffer: { offset: 0, length: v0.length } },
  { vertexCount: 3, uniqueVertexCount: 3, projectedUV: 0, buffer: { offset: v0.byteLength, length: v1.length } }
 ];
 const recs = [{ index: 0, mesh: e.meshResources[0] }, { index: 1, mesh: e.meshResources[1] }];
 const plan = e.geometryUploadPlan(recs, 0, rawPage, false);
 const run = plan.runs.get(0);
 assert.ok(run && run.compact && run.layouts.length === 2, 'D3D11 geometryUploadPlan must batch compact BYTE-normal pages');
 assert.equal(run.layouts[0].compactNormal, 8);
 assert.equal(run.layouts[0].stride, 20);
 assert.equal(run.length, 6 * 20);
 assert.equal(e.publishGeometryPage(recs, 0, rawPage, false), 2);
 assert.equal(e.meshResources[0].compactNormal, 8);
 assert.equal(e.meshResources[0].vertexByteStride, 20);
 assert.equal(e.meshResources[0].uvMarkerOffset, 0);
 assert.equal(e.meshResources[1].vertexByteOffset, 60);
 e.resize(1280, 720);
 assert.ok(!env.texFormats.includes(CONSTS.R11F_G11F_B10F), 'D3D11 must use RGBA16F instead of R11F_G11F_B10F');
 assert.ok(env.msFormats.some(([s, fmt]) => s === 4 && fmt === CONSTS.RGBA16F));
 assert.equal(env.gl.getError(), 0); e.dispose(); assert.equal(env.live.size, 0);
});

test('Android profile enforces unit<=15, sampler<=12 on specialized shaders, packedNormal10 and highp probes', () => {
 const ua = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Mobile';
 const env = makeProfileGL({ renderer: 'Adreno (TM) 740', userAgent: ua, maxTexSize: 4096, maxTexUnits: 16, maxCombinedTexUnits: 16, maxVertexAttribs: 10, floatColor: false, halfFloatColor: true, r11fSamples: [], multiDraw: false });
 const caps = env.Y.YanyuanCore.RHI.probeCapabilities(env.gl);
 assert.equal(caps.mobile, true); assert.equal(caps.lowVram, true); assert.equal(caps.hdr, true); assert.equal(caps.hdr11f, false);
 assert.equal(caps.maxSafeSamplers, 12); assert.equal(caps.packedNormal10, true); assert.equal(caps.highpFragment, true);
 assert.equal(caps.staticArenaBudgetBytes, 8 * 1024 * 1024);
 const e = new env.Y.Engine(env.canvas, { deferPrograms: false }), dist = new env.Y.YanyuanCore.Districts(e);
 assert.ok(dist.tableUnit <= 15 && dist.tableUnit >= 0);
 const countSamplers = src => new Set([...src.matchAll(/uniform\s+(?:highp\s+|mediump\s+|lowp\s+)?[iu]?sampler\w+\s+(\w+)/g)].map(m => m[1])).size;
 const shaderSources = env.Y.YanyuanCore.Shaders.shaderSources;
 for (const key of ['primaryOpaque', 'primaryArchNoGlass', 'primaryArchGlass', 'primaryArchGround', 'primaryArchAtlasLess', 'foliage', 'foliage16', 'summerFoliage', 'water', 'stone', 'mapped', 'ground', 'ceramic', 'post', 'postFast', 'aoProg', 'skyProg']) {
  const rec = shaderSources.get(e[key].p); assert.ok(rec);
  assert.ok(countSamplers(rec.fragment) <= caps.maxSafeSamplers, key + ' samplers <= 12');
 }
 for (const prog of e.coreMaterialPrograms.values()) {
  assert.ok(countSamplers(shaderSources.get(prog.p).fragment) <= caps.maxSafeSamplers);
 }
 assert.ok(countSamplers(shaderSources.get(e.main.p).fragment) <= caps.maxTexUnits);
 const lowAttrib = makeProfileGL({ renderer: 'Mali-G57', userAgent: ua, maxVertexAttribs: 9, highpPrecision: 0, floatColor: false, halfFloatColor: true });
 const lowCaps = lowAttrib.Y.YanyuanCore.RHI.probeCapabilities(lowAttrib.gl);
 assert.equal(lowCaps.packedNormal10, false); assert.equal(lowCaps.highpFragment, false);
 e.dispose(); assert.equal(env.live.size, 0);
});

test('iOS profile preserves HDR at hdrSamples=2, caps low-VRAM arena to 8 MiB and recovers context loss cleanly', async () => {
 const ua = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Mobile';
 const env = makeProfileGL({ renderer: 'Apple GPU', userAgent: ua, maxTexSize: 4096, floatColor: false, halfFloatColor: true, rgba8Samples: [4, 2], rgba16fSamples: [2], r11fSamples: [], multiDraw: false, parallelCompile: true });
 const caps = env.Y.YanyuanCore.RHI.probeCapabilities(env.gl);
 assert.equal(caps.mobile, true); assert.equal(caps.lowVram, true); assert.equal(caps.hdr, true);
 assert.equal(caps.colorSamples, 4); assert.equal(caps.hdrSamples, 2); assert.equal(caps.staticArenaBudgetBytes, 8 * 1024 * 1024);
 const e = new env.Y.Engine(env.canvas, { deferPrograms: true });
 assert.equal(e.hdr, true); assert.equal(e.hdrSamples, 2); assert.equal(e.msaaSamples, 4);
 e.resize(640, 360);
 assert.ok(env.msFormats.some(([s, fmt]) => s === 2 && fmt === CONSTS.RGBA16F));
 assert.ok(!env.msFormats.some(([s, fmt]) => s === 4 && fmt === CONSTS.RGBA16F));
 const bigData = new Float32Array(400 * 28);
 for (let i = 0; i < 220; i++) e.buckets.set('b' + i, { count: 400, staticFastEligible: true, data: bigData });
 const arena = e.prepareStaticInstanceBindings();
 assert.ok(arena && arena.bytes <= 8 * 1024 * 1024);
 env.setParallelDone(false); e.compilePrograms(true);
 const pending = e.waitForPrograms({ pollMs: 1, timeoutMs: 2000 });
 env.setLost(true); e.dispose();
 await assert.rejects(pending, /interrupted/); assert.equal(env.live.size, 0);
 const appSrc = H.readSrc('app-v29');
 assert.match(appSrc, /canvas\.addEventListener\('webglcontextlost'[\s\S]*renderGeneration\+\+[\s\S]*engine\?\.dispose\(\)/);
 assert.match(appSrc, /canvas\.addEventListener\('webglcontextrestored',\(\)=>init\(true\)\)/);
 const restored = makeProfileGL({ renderer: 'Apple GPU', userAgent: ua, maxTexSize: 4096, floatColor: false, halfFloatColor: true, rgba8Samples: [4, 2], rgba16fSamples: [2], r11fSamples: [] });
 const e2 = new restored.Y.Engine(restored.canvas, { deferPrograms: false });
 assert.equal(e2.hdr, true); assert.equal(e2.hdrSamples, 2); assert.equal(restored.gl.getError(), 0);
 e2.dispose(); assert.equal(restored.live.size, 0);
});

test('GLSL sources enforce #version 300 es, precision highp float, uProbeMode and Districts rewrite integrity', () => {
 const env = makeProfileGL({ multiDraw: true }), e = new env.Y.Engine(env.canvas, { deferPrograms: false });
 const S = env.Y.YanyuanCore.Shaders;
 for (const s of env.shaders) {
  assert.ok(s.src.startsWith('#version 300 es') && s.src.includes('precision highp float;'));
  let depth = 0;
  for (const ch of s.src) { if (ch === '{') depth++; else if (ch === '}') depth--; assert.ok(depth >= 0); }
  assert.equal(depth, 0, 'unbalanced braces in shader #' + s.id);
 }
 assert.match(S.WATERFRAG, /uniform float uProbeMode;/);
 assert.match(S.WATERFRAG, /uProbeMode>4\.5/); assert.match(S.WATERFRAG, /uProbeMode>3\.5/);
 for (const frag of [S.BLOOMF, S.AOF, S.POSTF, S.POSTF_FAST, S.DISTANT_DISTRICT_FRAG]) assert.match(frag, /precision highp float;/);
 const rewritten = e.distantDistrictProgram(src => src.replace('layout(location=3) in mat4 iMatrix;', 'layout(location=3) in float instanceRow;\nuniform highp sampler2D instanceTable;\nmat4 iMatrix;'), true);
 assert.ok(rewritten && rewritten.p);
 env.gl.deleteProgram(rewritten.p); e.dispose(); assert.equal(env.live.size, 0);
});

test('asymmetric R11F_G11F_B10F vs RGBA16F sample counts never bind unsupported MSAA samples for R11F', () => {
 const env = makeProfileGL({
  renderer: 'Asymmetric MSAA GPU', maxSamples: 4,
  rgba8Samples: [4, 2], rgba16fSamples: [2], r11fSamples: [4],
  floatColor: true, halfFloatColor: true
 });
 const e = new env.Y.Engine(env.canvas, { deferPrograms: true });
 e.resize(1280, 720);
 const bad11f = env.msFormats.filter(([s, fmt]) => fmt === CONSTS.R11F_G11F_B10F && s !== 4);
 assert.deepEqual(bad11f, [], 'R11F_G11F_B10F renderbufferStorageMultisample must only use sample counts supported by R11F_G11F_B10F');
 e.dispose(); assert.equal(env.live.size, 0);
});

test('colorDepthTarget falls back cleanly from R11F_G11F_B10F to RGBA16F to RGBA8 on FBO incompleteness', () => {
 for (const rejectFormats of [[CONSTS.R11F_G11F_B10F], [CONSTS.R11F_G11F_B10F, CONSTS.RGBA16F]]) {
  const ctx = H.createContext({ window: { devicePixelRatio: 2 }, navigator: { userAgent: 'Mozilla/5.0' } });
  H.loadScripts(ctx, ['math', 'material-detail', 'engine']);
  const live = new Set(), deleted = new Set(), fboFmt = new Map(), rboFmt = new Map(), texFmt = new Map();
  let id = 0, boundFbo = null, boundRbo = null, boundTex = null;
  const exts = {
   EXT_color_buffer_float: {}, EXT_color_buffer_half_float: {},
   WEBGL_debug_renderer_info: { UNMASKED_RENDERER_WEBGL: 0x9246 }
  };
  const gl = new Proxy({
   getExtension: n => exts[n] || null,
   getParameter: p => p === 0x9246 || p === CONSTS.RENDERER ? 'Fallback GPU' : p === CONSTS.MAX_TEXTURE_SIZE ? 8192 : p === CONSTS.MAX_TEXTURE_IMAGE_UNITS ? 16 : p === CONSTS.MAX_COMBINED_TEXTURE_IMAGE_UNITS ? 32 : p === CONSTS.MAX_VERTEX_ATTRIBS ? 16 : p === CONSTS.MAX_SAMPLES ? 4 : 0,
   getInternalformatParameter: (_t, _f, p) => p === CONSTS.SAMPLES ? [4] : [],
   getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }),
   isContextLost: () => false, getError: () => 0,
   bindFramebuffer: (_t, f) => { boundFbo = f; },
   bindRenderbuffer: (_t, r) => { boundRbo = r; },
   bindTexture: (_t, t) => { boundTex = t; },
   texImage2D: (_t, _l, intFmt) => { if (boundTex) texFmt.set(boundTex, intFmt); },
   renderbufferStorageMultisample: (_t, _s, intFmt) => { if (boundRbo) rboFmt.set(boundRbo, intFmt); },
   framebufferTexture2D: (_t, att, _tt, tex) => { if (att === CONSTS.COLOR_ATTACHMENT0 && boundFbo) fboFmt.set(boundFbo, texFmt.get(tex)); },
   framebufferRenderbuffer: (_t, att, _rt, rbo) => { if (att === CONSTS.COLOR_ATTACHMENT0 && boundFbo) fboFmt.set(boundFbo, rboFmt.get(rbo)); },
   checkFramebufferStatus: () => rejectFormats.includes(fboFmt.get(boundFbo)) ? 0x8CD6 : CONSTS.FRAMEBUFFER_COMPLETE,
   getShaderParameter: () => true, getProgramParameter: () => true, getUniformLocation: (_p, n) => ({ name: n })
  }, {
   get(o, k) {
    if (k in o) return o[k];
    if (k in CONSTS) return CONSTS[k];
    if (k.startsWith('create')) return () => { const v = { id: ++id }; live.add(v); return v; };
    if (k.startsWith('delete')) return v => { if (!v) return; assert.ok(!deleted.has(v)); deleted.add(v); live.delete(v); };
    return () => {};
   }
  });
  const canvas = { width: 300, height: 150, clientWidth: 1280, clientHeight: 720, getContext: () => gl, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }) };
  const e = new ctx.YY.Engine(canvas, { deferPrograms: true });
  e.resize(1280, 720);
  assert.ok(e.sceneTarget && e.sceneTarget.msF, 'sceneTarget must recover via HDR/RGBA8 fallback');
  if (rejectFormats.includes(CONSTS.RGBA16F)) assert.equal(e.hdr, false, 'falls back to LDR RGBA8 when RGBA16F also fails');
  e.dispose();
  assert.equal(live.size, 0);
 }
});

test('Districts.draw handles pass=3 with gameAdaptive=true when reflectTarget is null', () => {
 const env = makeProfileGL({});
 const e = new env.Y.Engine(env.canvas, { deferPrograms: true });
 e.gameAdaptive = true; e.gameDetailScale = 1; e.reflectTarget = null;
 e.camera = { eye: [0, 10, 0], fov: 0.8 }; e.state = {};
 const dist = new env.Y.YanyuanCore.Districts(e);
 dist.groups = [];
 assert.doesNotThrow(() => dist.draw(new Float32Array(16), [0, 10, 0], 3));
 dist.dispose(); e.dispose();
});
