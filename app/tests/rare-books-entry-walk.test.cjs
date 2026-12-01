'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const {correctedIncline} = require('../tools/campus-front-steps.cjs');
const app = process.env.PKU_APP_ROOT || path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(app, name), 'utf8');
const packet = 'assets/runtime-v46/scene/relief-walkways.json';

test('final library incline has two lit upward faces with the registered stone UVs', () => {
  const document = {createElement: () => ({getContext: () => ({scale() {}})})};
  const ctx = vm.createContext({YY: {}, document});
  for (const name of ['data', 'math', 'geometry', 'models', 'footprints', 'architecture-adapter',
                      'architecture-v30', 'building064-v46']) {
    vm.runInContext(read('src/' + name + '.js'), ctx);
  }
  const Y = ctx.YY, expectedKey = '064-entry-approach-064-entrance-incline';
  const feature = Y.CAMPUS.features.find(f => f.properties.pickId === 224);
  let area = 0, triangles = 0;
  Y.Building064.render(new Y.Builder({add(key, source, matrix, colour, params) {
    if (key !== expectedKey) return;
    const row = new Float32Array(28);
    row.set(matrix); row.set(params, 20);
    const draw = correctedIncline(key, row, () => source) || source;
    for (let j = 0; j < draw.v.length; j += 24) {
      const corners = [0, 8, 16].map(k => Array.from(draw.v.slice(j + k, j + k + 8)));
      const [a, b, c] = corners;
      const normal = Y.M.cross(Y.M.sub(b, a), Y.M.sub(c, a));
      const unit = normal.map(x => x / Math.hypot(...normal));
      assert(unit[1] > .98);
      for (const p of corners) {
        assert(Math.hypot(...unit.map((n, axis) => p[axis + 3] - n)) < .00001);
        const original = [0, 8, 16].map(k => source.v.slice(j + k, j + k + 8))
          .find(q => p.slice(0, 3).every((v, axis) => Math.abs(v - q[axis]) < .00001));
        assert(original && p[6] === original[6] && p[7] === original[7]);
      }
      area += normal[1] / 2; triangles++;
    }
  }}), feature);
  assert.equal(triangles, 2);
  assert(Math.abs(area - 26.95) < .0001);
});

test('ancient books library south footway, stone ramp and porch carry a walker to the revolving door and back',
  {skip: !fs.existsSync(path.join(app, packet))}, () => {
  const ctx = vm.createContext({YY: {}, performance, Float32Array, atob});
  for (const name of ['data', 'math', 'geometry', 'models', 'footprints', 'network', 'architecture-adapter',
                      'architecture-v30', 'building064-v46', 'landscape-v42', 'campus-terrain', 'walk-network']) {
    vm.runInContext(read('src/' + name + '.js'), ctx, {filename: name});
  }
  const source = read('src/app-v29.js');
  vm.runInContext(source.slice(0, source.indexOf('/* Time-based orbit transitions')), ctx);
  const Y = ctx.YY, b = Y.Building064, terrain = Y.CampusTerrain;
  terrain.configure(JSON.parse(read('data/campus-relief.json')));
  terrain.registerDecks(JSON.parse(read(packet)));
  const way = Y.CAMPUS.features.find(f => f.properties.pickId === 688);
  const network = Y.Network.build([{points: way.geometry.coordinates, w: way.properties.width}]);
  const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, {network, trees: [], fenceRuns: []});
  const at = (offset, distance) => b.world(b.ENTRY + offset, b.D + distance);
  const datum = terrain.objectHeight(224, ...at(0, 3));

  // The centre footway stands ten centimetres above the surrounding soil.
  // It intersects the lower part of the stone. Above the joint, the actual
  // sloping face carries both the centre and the unpaved shoulders.
  for (const offset of [-2.9, 0, 2.9]) {
    const trace = [], finish = offset === 0 ? 1.85 : 1.1;
    const count = Math.ceil((9 - finish) / .05);
    for (let i = 0; i <= count; i++) {
      const distance = 9 - (9 - finish) * i / count, point = at(offset, distance);
      if (!i) {
        walker.position = point;
        walker.supportPoint = null;
        assert(walker.allowed(point) && walker.canStand(point));
      } else {
        assert(walker.tryStep(point), 'approach at ' + [offset, distance]);
      }
      const path = terrain.ground(...point) + (offset === 0 ? .12 : .02);
      const incline = distance <= 7 ? datum + .04 + (7 - distance) * (.58 - .04) / 3.5 : -Infinity;
      const expected = distance <= 3.62 ? datum + .58 : Math.max(path, incline);
      assert(Math.abs(walker.supportHeight() - expected) < .003, 'foot support at ' + [offset, distance]);
      trace.push([point, expected]);
    }
    for (const [point, expected] of trace.slice(0, -1).reverse()) {
      assert(walker.tryStep(point), 'return along the approach');
      assert(Math.abs(walker.supportHeight() - expected) < .003);
    }
  }
  assert(!walker.canStand(at(3.85, 5.25)), 'ramp handrail');
  assert(!walker.canStand(at(4.3, 3.2)), 'porch pier');
  assert(!walker.canStand(at(.8, .30)), 'static revolving door leaf');
  assert(!walker.allowed(at(0, -.6)), 'closed building envelope');
});
