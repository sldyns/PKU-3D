'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), zlib = require('node:zlib');
const entries = require('../tools/campus-front-steps.cjs');
const app = process.env.PKU_APP_ROOT || path.resolve(__dirname, '..');
const scene = path.join(app, 'assets/runtime-v46/scene');
const read = name => fs.readFileSync(path.join(app, name), 'utf8');

test('residential, dining and classroom entrance solids carry the walker up and down their actual treads', {
  skip: !fs.existsSync(path.join(scene, 'site-effective.json'))
}, () => {
  const context = vm.createContext({YY: {}, performance, Float32Array, atob});
  for (const name of ['data', 'math', 'geometry', 'models', 'footprints', 'network', 'architecture-adapter',
                      'architecture-v30', 'building025-v46', 'landscape-v42', 'campus-terrain', 'walk-network']) {
    vm.runInContext(read('src/' + name + '.js'), context);
  }
  const viewer = read('src/app-v29.js');
  vm.runInContext(viewer.slice(0, viewer.indexOf('/* Time-based orbit transitions')), context);
  const Y = context.YY, terrain = Y.CampusTerrain;
  terrain.configure(JSON.parse(read('data/campus-relief.json')));
  const source = JSON.parse(fs.readFileSync(path.join(scene, 'site-effective.json'))), chunks = new Map();
  function rows(ref) {
    if (!chunks.has(ref.chunk)) {
      const chunk = source.chunks[ref.chunk], packed = zlib.gunzipSync(fs.readFileSync(path.join(scene, chunk.file)));
      const raw = chunk.shuffle ? Buffer.alloc(packed.length) : packed;
      if (chunk.shuffle) {
        let i = 0;
        for (let lane = 0; lane < chunk.shuffle; lane++) {
          for (let j = lane; j < raw.length; j += chunk.shuffle) raw[j] = packed[i++];
        }
      }
      chunks.set(ref.chunk, raw);
    }
    const raw = chunks.get(ref.chunk);
    return new Float32Array(raw.buffer, raw.byteOffset + ref.offset, ref.length).slice();
  }
  const cube = Y.Geo.box(), paving = [], court = [];
  const floors = [
    '025-separate-narrow-stair-box', '020-entrance-41-box', '020-entrance-42-box', '020-entrance-42-020-entrance-42-north-steps-box',
    'v37-nong-south-entry-step', 'science3-entry8-apron', 'science3-entry8-step', 'science3-entry8-landing',
    '061-entrance-061-entry-steps-box', 'v30-foreign104-entry-restored-v16-west-flank-step', 'v30-foreign104-entry-landing-box'
  ];
  for (const key of floors) {
    const batch = source.buckets.find(b => b.key === key), data = rows(batch.data);
    const bounds = rows(batch.spatial);
    terrain.place(key, data, bounds, cube, false);
    const initial = paving.length;
    entries.collect(key, () => cube, data, Y, (id, tri) => {
      assert.equal(id, 104); court.push(...tri.flat());
    }, () => assert.fail('horizontal support only'), tri => paving.push(...tri.flat()));
    if (key === '025-separate-narrow-stair-box') assert.equal(paving.length - initial, 8 * 2 * 9);
    // Only the three stone slabs in this 27-instance batch support feet.
    if (key === '061-entrance-061-entry-steps-box') assert.equal(paving.length - initial, 3 * 2 * 9);
  }
  const support = paving.concat(court);
  support.crossingEnd = 0;
  support.courts = [[104, paving.length / 3, support.length / 3]];
  support.buildingPorches = entries.areas();
  terrain.registerDecks(support);
  const campus = {network: {nodes: [{}, {}], edges: [{a: 0, b: 1, points: [[167,442],[168,442]], w: 2}]}, trees: [], fenceRuns: []};
  const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, campus);
  const dorm44 = Y.Building025.world;
  for (const [owner, start, target, rises, closed] of [
    [81, [-261.254,724], [-261.098,728.1], [.10,.20,.30,.40,.50,.60]],
    [81, [-275.447,695.84], [-275.34,698.9], [.10,.20,.30,.40,.50,.60]],
    [86, dorm44(26.15,-5.45), dorm44(26.15,-1.3), [.15,.30,.45,.60,.75]],
    // The four stone treads under the low canopy face east, beside the northeast cafe.
    [133, [210.798,465.007], [207.698,465.148], [.15,.30,.45,.60]],
    [8, [413.4,172.225], [409.35,172.41], [.12,.24,.36]],
    [193, [-348.17,147.7], [-348.336,144.61], [.14,.28,.42]],
    [104, [-355.63,-180.6], [-355.722,-185.6], [.20,.41,.62,.83,1.04], true]
  ]) {
    const datum = terrain.objectHeight(owner, ...start);
    const levels = rises.map(rise => datum + rise);
    walker.position = start; walker.supportPoint = null;
    const history = [start], heights = [walker.supportHeight()];
    const n = Math.ceil(Math.hypot(target[0] - start[0], target[1] - start[1]) / .035);
    for (let i = 1; i <= n; i++) {
      const next = start.map((value, j) => value + (target[j] - value) * i / n);
      if (!walker.tryStep(next)) break;
      history.push(next); heights.push(walker.supportHeight());
    }
    for (const expected of levels) assert(heights.some(y => Math.abs(y - expected) < .008), 'missing elevation ' + expected);
    if (closed) {
      assert(history.length <= n && !walker.allowed(target), 'stop at the south door frame');
      assert(Math.hypot(...target.map((v, j) => v - history.at(-1)[j])) < .5);
    } else assert.equal(history.length, n + 1);
    const descending = [walker.supportHeight()];
    for (const p of history.slice(0, -1).reverse()) {
      assert(walker.tryStep(p), 'return to pavement');
      descending.push(walker.supportHeight());
    }
    for (const expected of levels) assert(descending.some(y => Math.abs(y - expected) < .008), 'missing return elevation ' + expected);
  }
});
