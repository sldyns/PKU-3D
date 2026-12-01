'use strict';
const assert = require('node:assert/strict'), test = require('node:test');
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const collector = require('../tools/campus-front-steps.cjs');
const app = process.env.PKU_APP_ROOT || path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(app, file), 'utf8');

test('Changchun 60A and 63 exterior steps follow the registered openings and end at the footprint', () => {
  const context = vm.createContext({YY: {Architecture30: {render: () => ({})}}, performance, atob, Float32Array});
  for (const name of ['data', 'math', 'geometry', 'models', 'footprints', 'network', 'campus-terrain',
                      'walk-network', 'changchun871-details', 'changchun872-entry83']) {
    vm.runInContext(read('src/' + name + '.js'), context);
  }
  const viewer = read('src/app-v29.js');
  vm.runInContext(viewer.slice(0, viewer.indexOf('/* Time-based orbit transitions')), context);
  const Y = context.YY, terrain = Y.CampusTerrain, paving = [];
  terrain.configure(JSON.parse(read('data/campus-relief.json')));
  const counts = new Map();
  const engine = {add(key, geometry, matrix, color, props) {
    const row = new Float32Array(28);
    row.set(matrix); row.set(props, 20);
    row[13] += terrain.objectHeight(props[1], row[12], row[14]);
    collector.collect(key, () => geometry, row, Y, () => assert.fail('exterior only'), () => assert.fail('floors only'), tri => {
      paving.push(...tri.flat());
      counts.set(key, (counts.get(key) || 0) + 1);
    });
  }};
  const builder = Object.assign(Object.create(Y.Builder.prototype), {e: engine, cache: {}, origin: [0,0,0], rotation: 0, anim: 0});
  for (const owner of [871, 872]) Y.Architecture30.render(builder, Y.CAMPUS.features.find(f => f.properties.pickId === owner));
  assert.equal(counts.size, 31, '24 treads, six landings and the adjoining hot-water platform');
  assert([...counts.values()].every(n => n === 2));
  paving.crossingEnd = 0;
  terrain.registerDecks(paving);
  const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, {network: {nodes: [], edges: []}, trees: [], fenceRuns: []});
  const at = (entry, d) => entry.center.map((p, i) => p + d * entry.n[i]);
  function walkTo(p) {
    const start = walker.position, delta = p.map((v,i) => v-start[i]);
    const steps = Math.ceil(Math.hypot(...delta) / .05);
    for (let i = 1; i <= steps; i++) assert(walker.tryStep(start.map((v,j) => v+delta[j]*i/steps)), 'approach stays public');
  }
  for (const [owner, entries, count, tread] of [
    [871, Y.Changchun871.entries, 5, .35],
    [872, Y.Changchun872Entry83.entries.filter(e => e.stepPlanWorldPolygonXZ), 3, .30]
  ]) {
    for (const entry of entries) {
      let depth = 2.55;
      if (owner === 872) depth = Math.max(...entry.stepPlanWorldPolygonXZ.map(p =>
        p.reduce((d, v, i) => d + (v-entry.center[i])*entry.n[i], 0)));
      const datum = terrain.objectHeight(owner, ...entry.center), floor = entry.bottom;
      const street = at(entry, depth + .9);
      const route = Array.from({length: count}, (_,i) => [at(entry, depth-(i+.5)*tread), datum+floor*(i+1)/count]);
      route.push([at(entry,.38), datum+floor]);
      walker.position = street; walker.supportPoint = null;
      assert(walker.allowed(street));
      for (const [p, y] of route) {
        walkTo(p);
        assert(Math.abs(walker.supportFloor()-y) < .002, entry.key + ' ascent');
      }
      assert(!walker.allowed(at(entry, -.40)), entry.key + ' footprint still encloses the interior');
      for (const [p, y] of route.slice(0,-1).reverse()) {
        walkTo(p);
        assert(Math.abs(walker.supportFloor()-y) < .002, entry.key + ' descent');
      }
      walkTo(street);
      assert.equal(terrain.walkFloor(...street), null, 'ends outside the outermost tread');
    }
  }
  const side = Y.Changchun872Entry83.entries.find(e => e.key === 'north-hotwater-east');
  const west = Y.Changchun872Entry83.entries.find(e => e.key === 'north-hotwater-west');
  walker.position = at(west, .65); walker.supportPoint = null;
  const level = terrain.objectHeight(872, ...side.center) + side.bottom;
  const start = walker.position, end = at(side,.65);
  for (let i = 1; i <= 48; i++) {
    walkTo(start.map((p,k) => p + (end[k]-p)*i/48));
    assert(Math.abs(walker.supportFloor()-level) < .002, 'the adjoining platform keeps its fitted height');
  }
  assert(!walker.allowed(at(side, -.40)));
});
