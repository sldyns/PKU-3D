'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const stair = require('../tools/market-west-stair.cjs');
const app = process.env.PKU_APP_ROOT || path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(app, name), 'utf8');

test('market west stair carries both directions over 16 native treads to the solid wall and blocks its flanks', () => {
  const canvas = {getContext: () => ({scale() {}})};
  const ctx = vm.createContext({YY:{}, Float32Array, atob, document:{createElement: () => canvas}});
  for (const name of ['data','math','geometry','models','footprints','network','architecture-v30',
                      'building151-v46','landscape-v42','campus-terrain','walk-network']) {
    vm.runInContext(read('src/'+name+'.js'), ctx);
  }
  const viewer = read('src/app-v29.js');
  vm.runInContext(viewer.slice(0, viewer.indexOf('/* Time-based orbit transitions')), ctx);
  const Y = ctx.YY, terrain = Y.CampusTerrain;
  terrain.configure(JSON.parse(read('data/campus-relief.json')));
  const buckets = new Map(), owner = 876;
  const feature = Y.CAMPUS.features.find(f => f.properties.pickId === owner);
  const builder = new Y.Builder({add(key, geo, matrix, color, params) {
    if (!buckets.has(key)) buckets.set(key, {geo, rows:[]});
    const row = new Float32Array(28);
    row.set(matrix); row[20] = params[0]; row[21] = params[1];
    buckets.get(key).rows.push(...row);
  }});
  Y.Building151.render(builder, feature);
  const floors = [], walls = [], native = [], xs = [], zs = [];
  for (const [key, bucket] of buckets) {
    const rows = Float32Array.from(bucket.rows);
    assert.equal(stair.fitSteps(key, rows, Y), key === '151-west-exterior-stair-box');
    assert.equal(stair.fitSteps(key, rows, Y), false, 'an already fitted packet remains stable');
    for (let i = 0; i < rows.length; i += 28) {
      rows[i+13] += terrain.objectHeight(owner, rows[i+12], rows[i+14]);
      if (key === '151-west-exterior-stair-box' && rows[i+20] === 24) {
        native.push(rows[i+13] + rows[i+5]/2);
        xs.push(rows[i+12]); zs.push(rows[i+14]);
      }
    }
    stair.collect(key, () => bucket.geo, rows, Y, () => assert.fail('external stair'),
      (id, tri) => {assert.equal(id, owner); walls.push(...tri.flat());},
      tri => floors.push(...tri.flat()));
  }
  assert.equal(native.length, 16);
  assert.equal(floors.length, 16*2*9, 'only the treads support feet');
  assert(Math.abs(native.at(-1) - 4.37) < .0001);
  assert.deepEqual(stair.areas(), []);
  floors.crossingEnd = 0; floors.obstacles = walls;
  terrain.registerDecks(floors);
  const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, {network:{nodes:[],edges:[]},trees:[],fenceRuns:[]});
  // Establish the local axes from the first two rendered tread centres.
  const d = Math.hypot(xs[1]-xs[0], zs[1]-zs[0]), dx = (xs[1]-xs[0])/d, dz = (zs[1]-zs[0])/d;
  function point(lateral, longitudinal) {
    const offset = longitudinal - (3.65 + 7/32);
    return [xs[0] + dx*offset + dz*lateral, zs[0] + dz*offset - dx*lateral];
  }
  const path = [point(0, 2.95), ...xs.map((x,i) => [x,zs[i]]), point(0, 10.82)];
  function walk(route, levels) {
    walker.position = route[0]; walker.supportPoint = null;
    for (let i = 1; i < route.length; i++) {
      const a = route[i-1], b = route[i];
      const steps = Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.045);
      for (let n = 1; n <= steps; n++) {
        const p = a.map((v,j) => v+(b[j]-v)*n/steps);
        assert(walker.tryStep(p), 'blocked at '+p+' from '+walker.supportFloor());
      }
      if (levels[i] != null) assert(Math.abs(walker.supportHeight()-levels[i]) < .0001);
    }
  }
  const levels = [null, ...native, native.at(-1)];
  walk(path, levels);
  assert.equal(walker.tryStep(point(0,11.25)), false, 'closed return at the head');
  assert(terrain.wallHits(...point(0,11.192),native.at(-1)+.23,native.at(-1)+1.68,.22));
  walk(path.slice().reverse(), levels.slice().reverse());
  for (const side of [-.75,.72]) {
    const y = native[7], p = point(side,6.93);
    assert(terrain.wallHits(...p,y+.23,y+1.68,.22), 'handrail');
    assert(terrain.wallHits(...p,1.08,2.4,.22), 'solid stair body');
    assert.equal(walker.canStand(p), false);
  }
});

test('bare market approaches follow the same terrain faces as the walker and meet the surrounding plate', () => {
  const ctx = vm.createContext({YY:{}, Float32Array});
  for (const name of ['data','math','geometry','footprints','visibility','campus-terrain']) {
    vm.runInContext(read('src/'+name+'.js'), ctx);
  }
  const Y = ctx.YY, terrain = Y.CampusTerrain, key = 'weixiu-west-ground-plate';
  terrain.configure(JSON.parse(read('data/campus-relief.json')));
  const geo = terrain.warp(key, Y.Geo.box());
  const row = new Float32Array(28);
  row.set(Y.M.transform([-887.5,-1.1,-170],[745,1.8,620],0));
  row[20] = 13; row[21] = 999999;
  terrain.place(key,row,Y.Visibility.prepare(row,geo),geo,true);
  const tops = [];
  for (let i = 0; i < geo.v.length; i += 24) {
    const [a,b,c] = [0,8,16].map(j => Y.M.apply(row,[...geo.v.slice(i+j,i+j+3),1]));
    const bx = b[0]-a[0], bz = b[2]-a[2], cx = c[0]-a[0], cz = c[2]-a[2], det = bx*cz-bz*cx;
    if (det < -1e-8) tops.push({a,b,c,bx,bz,cx,cz,det});
  }
  function top(x,z) {
    let highest = -Infinity;
    for (const {a,b,c,bx,bz,cx,cz,det} of tops) {
      const dx = x-a[0], dz = z-a[2], u = (dx*cz-dz*cx)/det, v = (bx*dz-bz*dx)/det;
      if (u >= -1e-7 && v >= -1e-7 && u+v <= 1.0000001) {
        highest = Math.max(highest,a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]));
      }
    }
    return highest;
  }
  for (const [a,b] of [
    [[-802.1084,-176.4634],[-815.181,-136.742]], // bare interval after leaving lawn 850
    [[-820.35,-129.363],[-818.917,-129.395]]    // west approach to lawn 851
  ]) {
    for (let i = 0; i <= 128; i++) {
      const [x,z] = a.map((v,j) => v+(b[j]-v)*i/128);
      assert(Math.abs(top(x,z)-(terrain.walkHeight(x,z)+.02)) < .00001);
    }
  }
  const original = terrain.objectHeight(999999,-887.5,-170)-.20;
  assert(Math.abs(top(-826.01,-151)-original) < .00001);
  const first = top(-825.99,-151), middle = top(-824,-151), last = top(-822,-151);
  assert(first >= original && middle > first && last > middle);
  assert(first-original < .002);
});
