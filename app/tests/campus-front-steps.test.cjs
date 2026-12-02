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
                      'architecture-v30', 'building025-v46', 'building061-v46', 'landscape-v42', 'visibility', 'campus-terrain', 'walk-network']) {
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
  const apronKey = '061-entrance-approach-paving';
  const apronBucket = source.buckets.find(b => b.key === apronKey);
  const apron = terrain.warp(apronKey, {v: rows(source.meshes[apronBucket.mesh].buffer)});
  const apronRows = rows(apronBucket.data);
  terrain.place(apronKey, apronRows, rows(apronBucket.spatial), apron, true);
  entries.collect(apronKey, () => apron, apronRows, Y, () => {}, () => {}, tri => paving.push(...tri.flat()));
  const approach = Y.Building061.entranceApproach(Y.CAMPUS.features.find(f => f.properties.pickId === 665));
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
  // Compare the actual graded walk surface across the full diagonal join.
  for (let i = 0; i <= 32; i++) {
    const q = approach.edge[0].map((v, j) => {
      const seam = v + (approach.edge[1][j] - v) * i / 32;
      const centre = (approach.front[0][j] + approach.front[1][j]) / 2;
      return seam + (centre - seam) * .002;
    });
    const pavement = terrain.walkFloor(...q);
    assert.ok(Number.isFinite(pavement) && Math.abs(pavement - terrain.height(...q) - .12) < .001);
  }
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
    [193, [-348.17,147.7], [-348.336,144.61], [.280,.350,.42]],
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

test('both exterior flights of dormitory 43 meet the turn and the closed door landing', () => {
  const dorm = require('../tools/dorm43-east-ramp.cjs');
  const canvas = {getContext: () => new Proxy({}, {get: () => () => {}})};
  const ctx = vm.createContext({YY:{}, document:{createElement: () => canvas}});
  for (const name of ['math','geometry','models','footprints','legacy/landmarks','architecture-adapter','architecture-v30','building055-v46']) {
    vm.runInContext(read('src/'+name+'.js'), ctx);
  }
  const Y=ctx.YY, B=Y.Building055, floors=[], walls=[], areas=new Map();
  let correctedFlights=0, correctedLandings=0;
  Y.CampusTerrain={objectHeight:()=>0};
  const builder = new Y.Builder({add(key, g, m, color, pick) {
    if (!key.startsWith(dorm.prefix)) return;
    const row = new Float32Array(28);
    row.set(m); row[20]=pick[0]; row[21]=pick[1];
    if (dorm.fitLanding(key, row)) correctedLandings++;
    assert.equal(dorm.fitLanding(key, row), false, 'second fit preserves the landing');
    const corrected=entries.correctedIncline(key,row,()=>g);
    if (corrected) correctedFlights++;
    const draw=corrected || g;
    assert.equal(entries.correctedIncline(key,row,()=>draw), null, 'second fit preserves both tread faces');
    entries.collect(key,()=>draw,row,Y,()=>{},(_,tri)=>walls.push(tri),tri=>{
      floors.push(tri);
      const n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0]));
      areas.set(key,(areas.get(key)||0)+n[1]/2);
    });
  }});
  B.render(builder,{properties:{pickId:182}},()=>{});
  assert.equal(correctedFlights,2);
  assert.equal(correctedLandings,1);
  for (const start of ['0.2','1.96']) assert(Math.abs(areas.get(dorm.prefix+'055-ramp-3.3-'+start)-7.8)<.001);
  const stairs = 4*5.6*.35, turn = 1.28*3.06, landing = 6.1*1.64;
  assert(Math.abs(areas.get(dorm.prefix+'box')-(stairs+turn+landing))<.001);
  assert.equal(dorm.areas().length,3);
  assert(dorm.areas().every(p=>p.pickId===182 && p.ring.length===5));
  assert.equal(floors.length,16);
  assert(walls.some(tri=>tri.every(p=>p[1]>1)), 'raised handrails stop a sideways crossing');
});

test('Foreign Languages north and west flights support each tread and stop at the closed doors and rails', () => {
  const canvas = {getContext: () => ({scale() {}})};
  const ctx = vm.createContext({YY: {Architecture30: {render() {}}}, document: {createElement: () => canvas}, Float32Array, atob});
  for (const name of ['data', 'math', 'geometry', 'models', 'footprints', 'network', 'campus-terrain',
                      'walk-network', 'foreign389-entry63', 'foreign389-north133']) {
    vm.runInContext(read('src/' + name + '.js'), ctx);
  }
  const viewer = read('src/app-v29.js');
  vm.runInContext(viewer.slice(0, viewer.indexOf('/* Time-based orbit transitions')), ctx);
  const Y = ctx.YY, terrain = Y.CampusTerrain, floors = [], walls = [], treadTops = new Map();
  terrain.configure(JSON.parse(read('data/campus-relief.json')));
  const builder = new Y.Builder({add(key, geometry, matrix, color, params) {
    const row = new Float32Array(28);
    row.set(matrix); row[20] = params[0]; row[21] = params[1];
    row[13] += terrain.objectHeight(389, row[12], row[14]);
    entries.collect(key, () => geometry, row, Y,
      () => assert.fail('both approaches are exterior to the envelope'),
      (owner, tri) => { assert.equal(owner, 389); walls.push(...tri.flat()); },
      tri => { floors.push(...tri.flat()); treadTops.set(key, tri[0][1]); });
  }});
  Y.Architecture30.render(builder, Y.CAMPUS.features.find(f => f.properties.pickId === 389));
  assert.equal(treadTops.size, 24, '10 west and 12 north treads plus the two landings');
  floors.crossingEnd = 0;
  floors.obstacles = walls;
  terrain.registerDecks(floors);
  const campus = {network: {nodes: [], edges: []}, trees: [], fenceRuns: []};
  const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, campus);
  const north = Y.Foreign389North133.frame(), west = Y.Foreign389Entry.frame();
  function point(frame, u, v) {
    const [x, , z] = frame.world(u, 0, v);
    return [x, z];
  }
  function traverse(route) {
    walker.position = route[0]; walker.supportPoint = null;
    for (let i = 1; i < route.length; i++) {
      const [x, z] = route[i-1], dx = route[i][0] - x, dz = route[i][1] - z;
      const steps = Math.ceil(Math.hypot(dx, dz) / .055);
      for (let j = 1; j <= steps; j++) {
        assert(walker.tryStep([x + dx*j/steps, z + dz*j/steps]), 'approach and return through the same steps');
      }
      if (route[i].top !== undefined) assert(Math.abs(walker.supportFloor() - route[i].top) < .0001);
    }
  }
  for (const [frame, prefix, count, street, tread, landing] of [
    [west, 'f389-', 10, [[.61,10.93],[0,6]], i => [0,1.92+(9-i)*.34], [0,.31]],
    [north, 'f389-n133-', 12, [[29.37,3.02],[29.37,2.24],[-5.85,2.24],[-5.85,.9]],
      i => [-5.2+(i+.5)*4.7/12,.9], [.75,.31]]
  ]) {
    const route = street.map(([u,v]) => point(frame, u, v));
    for (let i = 0; i < count; i++) {
      const p = point(frame, ...tread(i));
      p.top = treadTops.get(prefix + 'step-' + (frame === west ? 9-i : i));
      route.push(p);
    }
    if (frame === north) route.push(point(frame,.75,.9));
    const end = point(frame, ...landing);
    end.top = treadTops.get(prefix + 'landing'); route.push(end);
    traverse(route);
    traverse(route.slice().reverse());
    const pane = point(frame, landing[0], -.13);
    assert(terrain.wallHits(...pane, end.top+.4, end.top+1.6, .22), 'closed glass physically blocks passage');
    assert.equal(walker.allowed(point(frame, landing[0], -.5)), false, 'the rest of the footprint stays closed');
  }
  for (const [frame, u, v, key] of [[north,.75,1.76,'f389-n133-landing'],
                                      [north,-3,1.76,'f389-n133-step-5'],[west,3.53,3,'f389-step-3']]) {
    const q = point(frame, u, v), y = treadTops.get(key);
    assert(terrain.wallHits(...q, y+.23, y+1.68, .22), 'flight and landing rails block sideways travel');
  }
});
