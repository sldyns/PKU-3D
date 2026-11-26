const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const context = vm.createContext({YY: {}});
vm.runInContext(fs.readFileSync(path.join(__dirname, '../src/engine.js'), 'utf8'), context);

function fixture() {
  const engine = Object.create(context.YY.Engine.prototype);
  const events = [];
  let vao, mask = true;
  const item = (key, n, material = 0) => ({
    b: {qualityKey: key, vertexCount: n, groundMaterial: material === 0,
      primaryOpaque: true, uniformMaterial: material, resource: {}, animated: false},
    record: {count: 1, vao: key}
  });
  const plate = item('ground-plate', 12, 13);
  const land = item('campus-land-pond-ground-cut-2', 30);
  land.ranges = [[3, 6], [12, 9]];
  const roof = item('v30-flat-roof-17-hospital', 18, 9);
  const road = item('roads-pond-ground-cut-5', 21, 7);
  const plan = {drawItems: [plate, land, roof, road], drawClearStart: 4, submitted: 4, triangles: 22, culled: 0};
  Object.assign(engine, {
    gl: {TRIANGLES: 4, useProgram() {}, bindVertexArray(v) { vao = v; },
      colorMask(...v) { assert.ok(v.every(c => c === v[0])); mask = v[0]; events.push(mask); },
      drawArraysInstanced(mode, start, n, count) { events.push([mask, vao, start, n, count]); },
      drawElementsInstanced(mode, n, type, offset, count) { events.push([mask, vao, offset, n, count]); }},
    qualityPreset: 'high', state: {specializedFoliage: false, specializedCeramic: false, skyAfterOpaque: false},
    stats: {}, shadowTarget: {}, reflectTarget: {}, main: {p: 'main'}, primaryOpaque: {p: 'opaque'},
    primaryGround: {p: 'ground'}, ground: {p: 'normalGround'}, stateUniforms() {}, sampler() {}, visibleScene: () => plan
  });
  const vp = new Float32Array(16), eye = [0, 600, 0];
  vp[7] = -0.9;
  return {engine, plan, plate, land, roof, road, events, vp, eye, draw: () => engine.draw(engine.main, vp, eye, 0)};
}

test('surface pre-fill keeps original ranges and colours, with one mask interval for the complete pass', () => {
  const {draw, events, engine, roof, road, land, plate} = fixture();
  draw();
  const row = (visible, item, offset, count) => [visible, item.record.vao, offset, count, 1];
  assert.deepEqual(events, [false, row(false, land, 3, 6), row(false, land, 12, 9),
    row(false, roof, 0, 18), row(false, road, 0, 21), true, row(true, plate, 0, 12),
    row(true, land, 3, 6), row(true, land, 12, 9), row(true, roof, 0, 18), row(true, road, 0, 21)]);
  assert.equal(engine.stats.drawnTriangles, 40);
  assert.equal(engine.stats.drawnInstances, 7);
  assert.equal(engine.stats.drawCalls, 9);
});

test('an original ground-only pre-fill survives the switch, unsupported geometry and an absent ground plan', () => {
  for (const prepare of [
    f => { f.engine.state.primarySurfaceDepth = false; },
    f => { f.eye[1] = 40; }, f => { f.vp[7] = -0.3; },
    f => { f.road.combinedBuckets = true; f.roof.b.animated = true; },
    f => { f.road.b.primaryOpaque = false; f.roof.b.vertexCount = 4203; },
    f => { f.roof.pageRange208 = [0, 18]; f.road.record.count = 2; }
  ]) {
    const f = fixture();
    prepare(f);
    f.draw();
    assert.deepEqual(f.events.filter(r => Array.isArray(r) && !r[0]).map(r => r[1]),
      [f.land.record.vao, f.land.record.vao]);
  }
  const f = fixture();
  f.land.b.qualityKey = 'different-surface';
  f.draw();
  assert.ok(f.events.every(r => Array.isArray(r) && r[0]));
});

test('a replacement visibility plan reuses only its newly published surface records', () => {
  const f = fixture();
  f.draw();
  const replacement = {...f.roof, record: {count: 1, vao: 'restored-roof'}};
  const plan = {drawItems: [f.plate, f.land, replacement], drawClearStart: 3, submitted: 3, triangles: 15, culled: 0};
  f.engine.visibleScene = () => plan;
  f.events.length = 0;
  f.draw();
  assert.deepEqual(f.events.filter(r => Array.isArray(r) && !r[0]).map(r => r[1]),
    [f.land.record.vao, f.land.record.vao, 'restored-roof']);
});
