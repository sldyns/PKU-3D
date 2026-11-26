const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const context = vm.createContext({YY: {}});
vm.runInContext(fs.readFileSync(path.join(__dirname, '../src/engine.js'), 'utf8'), context);

function fixture() {
  const engine = Object.create(context.YY.Engine.prototype);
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
