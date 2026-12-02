const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const context = vm.createContext({YY: {}});
vm.runInContext(fs.readFileSync(path.join(__dirname, '../src/engine.js'), 'utf8'), context);

function fixture(yy = context.YY) {
  const engine = Object.create(yy.Engine.prototype);
  const events = [];
  let colour = true, vao, program;
  const gl = {
    TRIANGLES: 4, UNSIGNED_SHORT: 5123,
    useProgram(p) { program = p; },
    bindVertexArray(v) { vao = v; },
    colorMask(...channels) {
      assert.ok(channels.every(c => c === channels[0]));
      colour = channels[0];
      events.push(['mask', colour]);
    },
    drawArraysInstanced(...args) { events.push(['arrays', colour, vao, program, ...args]); },
    drawElementsInstanced(...args) { events.push(['elements', colour, vao, program, ...args]); }
  };
  const land = {
    b: {qualityKey: 'campus-land-pond-ground-cut-2', uniformMaterial: 0,
      primaryOpaque: true, groundMaterial: true, animated: false, vertexCount: 30,
      resource: {indexBuffer: {}, indexType: 'uint16', indexByteOffset: 16}},
    record: {vao: 'land', count: 1}, ranges: [[0, 6], [12, 9]]
  };
  const plate = {b: {vertexCount: 3, resource: {}}, record: {vao: 'plate', count: 1}};
  const plan = {drawItems: [plate, land], drawClearStart: 2, submitted: 2, triangles: 6, culled: 0};
  Object.assign(engine, {gl, qualityPreset: 'high', state: {specializedFoliage: false,
    specializedCeramic: false, skyAfterOpaque: false}, stats: {}, shadowTarget: {}, reflectTarget: {},
    main: {p: 'main'}, primaryOpaque: {p: 'opaque'}, primaryGround: {p: 'primary-ground'},
    ground: {p: 'ground'}, stateUniforms(p) { gl.useProgram(p.p); }, sampler() {},
    visibleScene() { return plan; }});
  const draw = (pass = 0) => engine.draw(engine.main, [], [0, 600, 0], pass);
  return {engine, land, plan, gl, events, draw};
}

test('campus land pre-fills only its original main-pass ranges and keeps colour order and totals', () => {
  const {engine, events, draw} = fixture();
  draw();
  assert.deepEqual(events, [
    ['mask', false],
    ['elements', false, 'land', 'primary-ground', 4, 6, 5123, 16, 1],
    ['elements', false, 'land', 'primary-ground', 4, 9, 5123, 40, 1],
    ['mask', true],
    ['arrays', true, 'plate', 'main', 4, 0, 3, 1],
    ['elements', true, 'land', 'primary-ground', 4, 6, 5123, 16, 1],
    ['elements', true, 'land', 'primary-ground', 4, 9, 5123, 40, 1]
  ]);
  assert.equal(engine.stats.drawCalls, 5);
  assert.equal(engine.stats.drawnTriangles, 11);
  assert.equal(engine.stats.drawnInstances, 3);
});

test('other passes, quality settings and unsupported land records retain their existing draws', () => {
  const cases = [
    f => { f.engine.qualityPreset = 'medium'; }, f => { f.engine.state.isolate = 17; },
    f => { f.engine.state.explode = 1; }, f => { f.engine.state.landDepth = false; },
    f => { f.engine.state.primaryDepth = false; }, f => { f.engine.state.specializedGround = false; },
    f => { f.land.b.animated = true; }, f => { f.land.b.primaryOpaque = false; },
    f => { f.land.b.qualityKey = 'other'; }, f => { f.land.record.count = 2; },
    f => { f.land.pageRange208 = [0, 30]; }, f => { f.land.combinedBuckets = true; },
    f => { f.land.ranges = null; }
  ];
  for (const prepare of cases) {
    const f = fixture();
    prepare(f);
    f.draw();
    assert.ok(f.events.every(event => event[0] !== 'mask' && event[1] === true));
  }
  for (const pass of [1, 2, 3]) {
    const f = fixture();
    f.draw(pass);
    assert.ok(f.events.every(event => event[0] !== 'mask' && event[1] === true));
  }
});

test('an interrupted pre-fill restores colour and a new visibility plan binds its own geometry', () => {
  const {engine, gl, events, plan, land, draw} = fixture();
  const submit = gl.drawElementsInstanced;
  gl.drawElementsInstanced = () => { throw new Error('interrupted'); };
  assert.throws(draw, /interrupted/);
  assert.deepEqual(events, [['mask', false], ['mask', true]]);
  gl.drawElementsInstanced = submit;
  const restored = {...land, record: {vao: 'restored', count: 1}, ranges: [[3, 3]]};
  engine.visibleScene = () => ({...plan, landDepthItem: undefined, drawItems: [restored], drawClearStart: 1});
  events.length = 0;
  draw();
  const geometry = events.filter(e => e[0] === 'elements');
  assert.deepEqual(geometry.map(e => [e[1], e[2], e[7]]), [[false, 'restored', 22], [true, 'restored', 22]]);
});

test('moving reflections skip only witnessed single static draws behind the submitted ground', () => {
  const ctx = vm.createContext({YY: {}, atob});
  for (const file of ['math', 'ground-reflection', 'engine']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../src', file + '.js'), 'utf8'), ctx);
  }
  const {YY} = ctx, key = 'ground-plate-0-top-pond-ground-cut-0';
  YY.GroundReflectionCells = {key, source: 'test-ground', count: 18, stride: 9,
    cell: 12, x: -240, z: -240, width: 40, height: 40, labels: [[8, 32, 0, 1]],
    grid: Buffer.from([192, 12, 1]).toString('base64')};
  YY.NongyuanFocus = {escalator: {}};
  YY.NongyuanTreads = {phase: () => 0};
  const eye = [0, -120, 10];
  const vp = YY.M.multiply(YY.M.perspective(.9, 1, .2, 1500), YY.M.lookAt(eye, [0, 16, 0], [0, 0, -1]));
  const cases = [
    ['covered', () => {}, true],
    ['ordinary mirror', f => { f.engine.probeRasterTarget = null; }],
    ['no ground', f => { f.plan.drawItems = [f.item]; }],
    ['ground drawn later', f => { f.plan.drawItems.reverse(); }],
    ['incomplete ground', f => { f.ground.ranges = [[0, 9]]; }],
    ['outside coverage', f => { f.bucket.data[12] = 650; }],
    ['missing mesh bounds', f => { delete f.bucket.resource.waterLocalBox; }],
    ['small mesh', f => { f.bucket.vertexCount = 1797; }],
    ['nonopaque', f => { f.bucket.primaryOpaque = false; }],
    ['animated', f => { f.bucket.animated = true; }],
    ['escalator treads', f => { f.bucket.escalatorTreads = true; }],
    ['static bark with deformation tag', f => { f.bucket.data[20] = 6; f.bucket.data[22] = 6; }],
    ['two bucket instances, one submitted', f => {
      f.bucket.count = 2;
      f.bucket.data = Float32Array.from([...f.bucket.data, ...f.bucket.data]);
      f.bucket.spatial = Float32Array.from([...f.bucket.spatial, ...f.bucket.spatial]);
    }],
    ['two submitted instances', f => { f.item.record.count = 2; }]
  ];
  for (const [name, prepare, skip = false] of cases) {
    const {engine, events, plan} = fixture(YY);
    const groundRow = new Float32Array(28);
    groundRow.set(YY.M.identity()); groundRow[20] = 13; groundRow[21] = 999999;
    const ground = {b: {qualityKey: key, count: 1, vertexCount: 18, resource: {hash: 'test-ground'}},
      record: {vao: 'ground', offset: 0, count: 1}};
    const data = new Float32Array(28);
    data.set(YY.M.transform([0, 18, 0]));
    const bucket = {primaryOpaque: true, count: 1, vertexCount: 1800, data,
      spatial: new Float32Array([0, 18, 0, 2, 0]), resource: {waterLocalBox: [0, 0, 0, 1, 1, 1]}};
    const item = {b: bucket, record: {vao: 'roof', count: 1}};
    plan.drawItems = [ground, item];
    Object.assign(engine, {reflectTarget: {w: 512, h: 512}, probeRasterTarget: {w: 512, h: 512},
      waterLevel: 0, instanceStreams: new Map([[3, {data: groundRow, used: 28}]]),
      treads: {p: 'treads'}, uniform() {}});
    prepare({engine, plan, ground, bucket, item});
    plan.drawClearStart = plan.drawItems.length;
    engine.draw(engine.main, vp, eye, 3);
    const drawn = events.filter(e => e[0] === 'arrays');
    assert.equal(drawn.some(e => e[2] === 'ground'), plan.drawItems.includes(ground), name);
    assert.equal(drawn.filter(e => e[2] === 'roof').length, skip ? 0 : 1, name);
    assert.equal(engine.stats.reflectionCoverage.groundTriangles, skip ? 600 : 0, name);
  }
});
