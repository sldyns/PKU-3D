'use strict';
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const assert = require('node:assert/strict');

const APP = process.env.PKU_APP_ROOT || path.resolve(__dirname, '../..');
const ROOT = path.resolve(APP, '..');
const CORE_ENGINE_DEPS = [
  'core/rhi', 'core/occlusion', 'core/terrain-ranges', 'core/districts',
  'core/scenery-pipeline', 'core/hooks', 'core/shaders',
  'core/visibility-planner', 'core/gpu-arena', 'core/post-pipeline', 'core/builder-kit'
];

const fileCache = new Map();
const scriptCache = new Map();

function readApp(rel) {
  const clean = rel.replace(/^\/+/, '').replace(/^app\//, '');
  if (!fileCache.has(clean)) fileCache.set(clean, fs.readFileSync(path.join(APP, clean), 'utf8'));
  return fileCache.get(clean);
}

function readSrc(name) {
  const clean = name.replace(/^\/+/, '').replace(/^app\//, '').replace(/^src\//, '').replace(/\.js$/, '') + '.js';
  return readApp('src/' + clean);
}

function readJSON(rel) {
  return JSON.parse(readApp(rel));
}

function readEngineAndCore() {
  return [...CORE_ENGINE_DEPS, 'engine'].map(readSrc).join('\n');
}

function getScript(rel, code) {
  if (code !== undefined) return new vm.Script(code, { filename: rel });
  if (!scriptCache.has(rel)) scriptCache.set(rel, new vm.Script(readApp(rel), { filename: rel }));
  return scriptCache.get(rel);
}

function mockCanvas2D({ measureWidth = 20, recordOps = false } = {}) {
  const ops = [], stack = [];
  const ctx2d = new Proxy({
    ops, stack, globalAlpha: 1, fillStyle: '#000',
    measureText: s => ({ width: s.length * measureWidth }),
    fillRect(...args) { if (recordOps) ops.push({ args, alpha: this.globalAlpha, color: this.fillStyle }); },
    save() { if (recordOps) stack.push([this.globalAlpha, this.fillStyle]); },
    restore() { if (recordOps && stack.length) [this.globalAlpha, this.fillStyle] = stack.pop(); },
    scale() {}
  }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  return { createElement: () => ({ getContext: () => ctx2d }) };
}

function createContext(extra = {}) {
  const base = {
    YY: {}, Float32Array, Float64Array, Uint8Array, Uint16Array, Uint32Array,
    Int16Array, Int32Array, Map, Set,
    WebAssembly, TextEncoder, TextDecoder, performance, console, setTimeout, clearTimeout,
    atob: s => Buffer.from(s, 'base64').toString('binary'),
    btoa: s => Buffer.from(s, 'binary').toString('base64'),
    ...extra
  };
  if (!('document' in base)) base.document = mockCanvas2D();
  const ctx = vm.createContext(base);
  ctx.__loadedScripts = new Set();
  return ctx;
}

function needsBuilderKit(clean) {
  return /^(clusters\/|m2b-|m2c1-|m2c2-|site-fabric|architecture-v30|landscape-v42|yannan-perimeter|science3-|yiyuan46-|changchun8|foreign389-|cai1104-|westgate-|willow1119-|gutters1121-)/.test(clean);
}

function loadScripts(ctx, names, { transform } = {}) {
  if (!ctx.__loadedScripts) ctx.__loadedScripts = new Set();
  const run = (clean) => {
    if (ctx.__loadedScripts.has(clean)) return;
    if (clean === 'engine.js') {
      for (const dep of CORE_ENGINE_DEPS) run(dep + '.js');
    } else if (clean === 'architecture-v30.js') {
      if (!ctx.YY?.M) run('math.js');
      if (!ctx.YY?.Geo) run('geometry.js');
      if (!ctx.YY?.Footprints) run('footprints.js');
      if (!ctx.YY?.Builder) run('models.js');
      if (!ctx.YY?.ArchitectureAdapter) run('m2c1-bake-core.js');
    } else if (clean === 'landscape-v42.js') {
      if (!ctx.YY?.CAMPUS) run('data.js');
      if (!ctx.YY?.M) run('math.js');
      if (!ctx.YY?.Geo) run('geometry.js');
      if (!ctx.YY?.Footprints) run('footprints.js');
      if (!ctx.YY?.Architecture30) run('architecture-v30.js');
    } else if (/^m2c2-runtime-(live|offline)-/.test(clean)) {
      if (!ctx.YY?.BuilderKit) run('core/builder-kit.js');
      if (!ctx.YY?.CAMPUS) run('data.js');
      if (!ctx.YY?.Water280) run('m2c2-bake-late.js');
      if (clean === 'm2c2-runtime-offline-east.js') {
        const f = ctx.YY?.CAMPUS?.features?.find(x => x.properties?.id === 'node/10729924621');
        if (f) f.properties.references ||= [];
      }
      run('m2c2-runtime-kit.js');
      if (clean === 'm2c2-runtime-live-west.js') {
        if (!ctx.YY?.Building053) run('m2b-buildings-east-south.js');
        if (!ctx.YY?.YannanPerimeter319) run('yannan-perimeter319.js');
      } else if (clean === 'm2c2-runtime-live-east.js' && !ctx.YY?.QiuNorthFacade) {
        run('m2c2-runtime-offline-west.js');
      }
    } else if (clean === 'm2b-stage1-details.js') {
      if (!ctx.YY?.BuilderKit) run('core/builder-kit.js');
      if (!ctx.YY?.Heritage31) run('m2c1-bake-heritage.js');
    } else if (clean === 'm2b-buildings-east-south.js') {
      if (!ctx.YY?.BuilderKit) run('core/builder-kit.js');
      if (!ctx.YY?.Architecture30) run('architecture-v30.js');
    } else if (/^m2c1-bake-(heritage|hall45|adapters|late)\.js$/.test(clean)) {
      if (!ctx.YY?.BuilderKit) run('core/builder-kit.js');
      if (!ctx.YY?.Architecture30) run('architecture-v30.js');
      if (clean === 'm2c1-bake-heritage.js') {
        if (!ctx.YY?.HERITAGE) run('heritage-data.js');
        if (!ctx.YY?.LANDMARKS) run('legacy/landmarks.js');
      }
      run('m2c1-bake-core.js');
      if (clean === 'm2c1-bake-late.js') {
        if (!ctx.YY?.Heritage31) run('m2c1-bake-heritage.js');
        if (!ctx.YY?.Landscape42) run('landscape-v42.js');
        if (!ctx.YY?.SCIENCE_LINK35) run('m2c2-bake-early.js');
        if (!ctx.YY?.Refinements41) run('clusters/zone-02-core-hooks.js');
        if (!ctx.YY?.ArchitectureAdapter) run('m2c1-bake-adapters.js');
        if (!ctx.YY?.Water244) run('m2c2-bake-water.js');
      }
    } else if (clean === 'm2c1-bake-core.js') {
      if (!ctx.YY?.CAMPUS) run('data.js');
      if (!ctx.YY?.Footprints) run('footprints.js');
      if (!ctx.YY?.BuilderKit) run('core/builder-kit.js');
      if (!ctx.YY?.Builder) run('models.js');
    } else if (clean === 'walk-network.js') {
      if (!ctx.YY?.Footprints) run('footprints.js');
    } else if (clean === 'm2c2-bake-early.js') {
      if (!ctx.YY?.BuilderKit) run('core/builder-kit.js');
      if (!ctx.YY?.Architecture30) run('architecture-v30.js');
      if (!ctx.YY?.Districts37) run('m2c1-bake-core.js');
    } else if (/^m2c2-bake-(mid|water|late)\.js$/.test(clean)) {
      if (!ctx.YY?.Architecture30) run('architecture-v30.js');
      if (!ctx.YY?.M2c2BakeKit) run('m2c2-bake-early.js');
      if (clean === 'm2c2-bake-mid.js' && !ctx.YY?.Heritage31) run('m2c1-bake-heritage.js');
      if (clean === 'm2c2-bake-late.js') {
        if (!ctx.YY?.CAMPUS) run('data.js');
        if (!ctx.YY?.Engine) run('engine.js');
        if (!ctx.YY?.StudentCenterSouth46) run('m2c2-bake-mid.js');
        if (!ctx.YY?.Water244) run('m2c2-bake-water.js');
      }
    } else if (clean === 'm2c1-runtime-site.js') {
      if (!ctx.YY?.BuilderKit) run('core/builder-kit.js');
      if (!ctx.YY?.Landscape42) run('landscape-v42.js');
      if (!ctx.YY?.Hall45Entry) run('m2c1-bake-hall45.js');
      if (!ctx.YY?.Building050) run('m2b-buildings-east-south.js');
    } else if (clean === 'm2c1-runtime-core.js') {
      if (!ctx.YY?.BuilderKit) run('core/builder-kit.js');
      if (!ctx.YY?.Landscape42) run('landscape-v42.js');
      for (const dep of ['m2c2-runtime-live-west', 'm2c2-runtime-live-east', 'm2c1-runtime-site', 'm2c1-runtime-polish', 'wangli-south-porch', 'shouren-centre-stone']) run(dep + '.js');
    } else if (clean === 'site-fabric.js') {
      if (!ctx.YY?.M2c2RuntimeKit) run('m2c2-runtime-kit.js');
    } else if (needsBuilderKit(clean) && !ctx.YY?.BuilderKit) {
      run('core/builder-kit.js');
    }
    ctx.__loadedScripts.add(clean);
    const rel = 'src/' + clean;
    const code = transform ? transform(rel, readApp(rel)) : undefined;
    getScript(rel, code).runInContext(ctx);
  };
  for (const raw of names) {
    const clean = raw.replace(/^\/+/, '').replace(/^app\//, '').replace(/^src\//, '').replace(/\.js$/, '') + '.js';
    run(clean);
  }
  return ctx.YY;
}

function indexScripts(until = 'scene-v29.js') {
  const html = readApp('index.html');
  const all = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(m => m[1]);
  if (!until) return all;
  const target = until.startsWith('src/') ? until : 'src/' + (until.endsWith('.js') ? until : until + '.js');
  const idx = all.indexOf(target);
  return idx >= 0 ? all.slice(0, idx) : all;
}

function loadIndexChain(ctxOrOpts = {}, maybeOpts) {
  const isOpts = ctxOrOpts && !ctxOrOpts.YY;
  const opts = (isOpts ? ctxOrOpts : maybeOpts) || {};
  const ctx = isOpts ? createContext({ window: {}, location: {}, navigator: {}, document: mockCanvas2D({ measureWidth: 30 }) }) : ctxOrOpts;
  if (!ctx.YY) vm.runInContext('var YY={};', ctx);
  const { until = 'scene-v29.js', skip = [], transform } = opts;
  const skipSet = new Set(skip.map(s => s.startsWith('src/') ? s : 'src/' + (s.endsWith('.js') ? s : s + '.js')));
  const scripts = indexScripts(null);
  const target = until ? (until.startsWith('src/') ? until : 'src/' + (until.endsWith('.js') ? until : until + '.js')) : null;
  const loaded = [];
  for (const file of scripts) {
    if (file === target) break;
    if (skipSet.has(file)) continue;
    const code = transform ? transform(file, readApp(file)) : undefined;
    getScript(file, code).runInContext(ctx);
    ctx.__loadedScripts?.add(file.replace(/^src\//, ''));
    loaded.push(file);
  }
  return { Y: ctx.YY, ctx, scripts, loaded };
}

function captureModel(state, pick) {
  const { Y } = state;
  const f = Y.CAMPUS.features.find(f => f.properties.pickId === pick);
  assert.ok(f, `pick ${pick} exists`);
  const before = JSON.stringify(Y.CAMPUS.features), out = [];
  const b = new Y.Builder({
    add(k, g, m, c, p, uv) {
      out.push({ k, v: Array.from(g.v), m: Array.from(m), c, p: Array.from(p), uv: uv && Array.from(uv) });
    }
  });
  const result = Y.Architecture30.render(b, f, (k, g, c, mat, id) => b.e.add(k, g, Y.M.identity(), c, [mat, id, 0, 0]));
  assert.equal(JSON.stringify(Y.CAMPUS.features), before, 'render does not mutate features');
  return { out, result, f, b };
}

function mockGL({ software = false, hdr = true, maxSamples = 4, trackShaders = false } = {}) {
  const live = new Set(), deleted = new Set(), samples = [], reads = [], compiledShaders = [];
  let serial = 0, checks = 0, allocations = 0, failCheck = Infinity, failAllocation = Infinity;
  const gl = new Proxy({
    getExtension(name) {
      if (name === 'WEBGL_debug_renderer_info') return { UNMASKED_RENDERER_WEBGL: 'RENDERER' };
      if (name === 'EXT_color_buffer_float') return hdr ? {} : null;
      return null;
    },
    getParameter(name) { return name === 'MAX_SAMPLES' ? maxSamples : name === 'RENDERER' ? (software ? 'SwiftShader' : 'Test hardware') : 0; },
    getInternalformatParameter() { return hdr ? [maxSamples] : []; },
    isContextLost() { return false; },
    checkFramebufferStatus() { return ++checks === failCheck ? 'INCOMPLETE' : 'FRAMEBUFFER_COMPLETE'; },
    renderbufferStorageMultisample(_t, count) { samples.push(count); },
    readPixels(x, y, w, h, _f, _t, out) { reads.push([x, y, w, h]); out[0] = 73; },
    getShaderParameter() { return true; },
    getProgramParameter() { return true; },
    shaderSource(_s, src) { if (trackShaders) compiledShaders.push(src); }
  }, {
    get(o, key) {
      if (key in o) return o[key];
      if (/^[A-Z0-9_]+$/.test(key)) return key;
      if (key.startsWith('create')) return () => {
        if (++allocations === failAllocation) return null;
        const v = { id: ++serial, kind: key.slice(6) };
        live.add(v);
        return v;
      };
      if (key.startsWith('delete')) return v => {
        if (!v) return;
        assert.ok(!deleted.has(v), 'resource deleted twice');
        assert.ok(live.has(v), 'deleted unknown resource');
        deleted.add(v);
        live.delete(v);
      };
      return () => {};
    }
  });
  return {
    gl, live, deleted, samples, reads, compiledShaders,
    counts: () => ({ checks, allocations }),
    failCheck: n => { failCheck = checks + n; },
    failAllocation: n => { failAllocation = allocations + n; },
    clearFailure: () => { failCheck = failAllocation = Infinity; }
  };
}

function loadEngineEnv({ scripts = ['math', 'material-detail', 'engine'], extra = {}, glOpts = {}, dpr = 1, rect = { left: 0, top: 0, width: 1440, height: 1000 }, engineOpts = null } = {}) {
  const mgl = mockGL(glOpts);
  const canvas = { width: 300, height: 150, clientWidth: rect.width, clientHeight: rect.height, getContext: () => mgl.gl, getBoundingClientRect: () => rect };
  const ctx = createContext({ window: { devicePixelRatio: dpr }, ...extra });
  loadScripts(ctx, scripts);
  const e = engineOpts ? new ctx.YY.Engine(canvas, engineOpts) : Object.create(ctx.YY.Engine.prototype);
  return { Y: ctx.YY, ctx, e, canvas, ...mgl };
}

function readWalkAudit() {
  return readApp('tests/helpers/walk-surface-audit.js');
}

function loadAppSlice(ctx, startMarker = null, endMarker = '/* Time-based orbit transitions', inclusiveEnd = false) {
  let src = readSrc('app-v29');
  let start = startMarker ? src.indexOf(startMarker) : 0;
  let end = endMarker ? src.indexOf(endMarker, start) : src.length;
  if (start < 0 || end <= start) {
    src = readWalkAudit();
    start = startMarker ? src.indexOf(startMarker) : 0;
    end = endMarker ? src.indexOf(endMarker, start) : src.length;
  }
  assert.ok(start >= 0 && end > start, `app-v29 slice ${startMarker}..${endMarker}`);
  if (inclusiveEnd) end += endMarker.length;
  vm.runInContext(src.slice(start, end), ctx, { filename: 'app-v29-slice.js' });
}

function loadWalkEnv(scripts = [], { withAppSlice = true, configureRelief = true } = {}) {
  const { ctx, Y } = loadIndexChain({ until: 'src/scene-v29.js' });
  const base = [
    'm2c2-runtime-kit', 'm2c2-runtime-live-west', 'm2c2-runtime-offline-west', 'm2c2-runtime-offline-east',
    'm2b-monuments-pavilion', 'm2c1-runtime-landmarks', 'teaching-courtyard', 'west-lake-fish',
    'm2c2-runtime-live-east', 'cai-portrait-surface', 'office-qilin-carving', 'm2b-signs-inscriptions', 'wangli-south-porch', 'shouren-centre-stone',
    'm2c1-runtime-site', 'm2c1-runtime-signs', 'm2c1-runtime-polish',
    'm2c1-runtime-core', 'public-building-details', 'site-fabric', 'walk-route-search', 'walk-network'
  ];
  loadScripts(ctx, [...new Set([...base, ...scripts])]);
  if (withAppSlice) loadAppSlice(ctx, null, '/* Time-based orbit transitions');
  if (configureRelief && Y.CampusTerrain?.configure) Y.CampusTerrain.configure(readJSON('data/campus-relief.json'));
  return { Y, ctx, T: Y.CampusTerrain, buildLocalNetwork: Y.Network?.build };
}

function approx(actual, expected, eps = 1e-4, msg) {
  assert.ok(Math.abs(actual - expected) < eps, msg || `${actual} !~= ${expected} (eps=${eps})`);
}

function loadWinterFoliageEngine(appRoot = APP) {
  const fixture = require('../fixtures/winter-foliage255-original-draw.json');
  const sha = s => crypto.createHash('sha256').update(s).digest('hex');
  assert.equal(fixture.engineSourceSHA256, '39290e84053d69118d0f8e0222a1e22591de273cd8221de6c711fb7cb0ddce87');
  assert.equal(fixture.drawSHA256, 'b7f24dbbfc43452ab30e7f729527a502b374506552de48601f20264fb9cf0f55');
  assert.equal(sha(fixture.source), fixture.drawSHA256, 'original draw fixture integrity');
  const context = createContext();
  loadScripts(context, ['engine']);
  const engineSource = fs.readFileSync(path.join(appRoot, 'src/engine.js'), 'utf8');
  const shaderSource = fs.readFileSync(path.join(appRoot, 'src/core/shaders.js'), 'utf8');
  const candidate = context.YY.Engine.prototype.draw;
  const originalControl = vm.runInContext('({' + fixture.source + '}).draw', context, { filename: 'fixtures/winter-foliage255-original-draw.json' });
  function control(...args) {
    const sampler = this.sampler;
    this.sampler = function (program, name, ...rest) {
      const result = sampler.call(this, program, name, ...rest);
      if (name === 'uShoreDistance') sampler.call(this, program, 'uScan1119', 5, this.scanTexture1119);
      return result;
    };
    try { return originalControl.apply(this, args); } finally { this.sampler = sampler; }
  }
  const Float32ArrayCtor = vm.runInContext('Float32Array', context);
  return {
    candidate, control, Float32Array: Float32ArrayCtor, engineSource, shaderSource,
    sourceHash: sha(engineSource), baselineEngineHash: fixture.engineSourceSHA256,
    baselineDrawHash: fixture.drawSHA256, candidateDrawHash: sha(candidate.toString()),
    Engine: context.YY.Engine
  };
}

function buildRawNetwork(roads) {
  const c = createContext();
  loadScripts(c, ['m2c1-bake-adapters']);
  return c.YY.Network.build(roads);
}

function isolateSiteEmit(Y, keep, fn) {
  const allow = new Set(keep), saved = [];
  for (const [k, v] of Object.entries(Y)) {
    if (!v || typeof v !== 'object' || k === 'SiteFabric' || allow.has(k)) continue;
    for (const method of ['emit', 'emitCourt', 'westGarden']) {
      if (typeof v[method] === 'function') { saved.push([v, method, v[method]]); v[method] = () => {}; }
    }
  }
  try { return fn(); } finally { for (const [v, method, orig] of saved) v[method] = orig; }
}

module.exports = {
  test, assert, fs, path, vm, crypto, zlib,
  APP, ROOT, CORE_ENGINE_DEPS, readApp, readSrc, readWalkAudit, readJSON, readEngineAndCore,
  getScript, mockCanvas2D, createContext, loadScripts, indexScripts, loadIndexChain,
  captureModel, mockGL, loadEngineEnv, loadAppSlice, loadWalkEnv, approx,
  loadWinterFoliageEngine, buildRawNetwork, isolateSiteEmit
};
