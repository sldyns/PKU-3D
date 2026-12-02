'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const app = process.env.PKU_APP_ROOT || path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(app, file), 'utf8');
const packet = path.join(app, 'assets/runtime-v46/scene/relief-walkways.json');

test('Exterior stone at the South Gate station, NMR, KIAA and Jingchun 81 supports the entire round trip to the closed doors', () => {
  const ctx = vm.createContext({YY:{}, Float32Array, atob, performance});
  for (const file of ['data','math','geometry','models','footprints','network','architecture-adapter',
                      'architecture-v30','landscape-v42','campus-terrain','walk-network']) {
    vm.runInContext(read('src/'+file+'.js'), ctx, {filename:file});
  }
  const source = read('src/app-v29.js');
  vm.runInContext(source.slice(0, source.indexOf('/* Time-based orbit transitions')), ctx);
  const Y = ctx.YY, terrain = Y.CampusTerrain;
  terrain.configure(JSON.parse(read('data/campus-relief.json')));
  terrain.registerDecks(JSON.parse(fs.readFileSync(packet, 'utf8')));

  // Origin and outward normals of the placed landings. Distances are along
  // the central approach. Heights are relative to that building's own datum.
  const routes = [
    {id:137, centre:[155.024283,740.987195], outward:[.034165,.999416], start:8,
      stop:-.645, leafStop:-.70, levels:[[4.57,-.95],[4.23,-.81],[3.89,-.67],[3.55,-.53],[3.21,-.39],[2.87,-.25],[2.53,-.11],[2.19,.03],[1.85,.17],[1.51,.31],[1.17,.45],[.4,.45],[-.45,.45]],
      side:[.08,1.65], sideHeight:.45},
    {id:254, centre:[-210.209506,393.459473], outward:[-.998692,.051130], start:5.4,
      stop:-1.16, leafStop:-1.362, levels:[[3.18,.145],[2.84,.29],[2.50,.435],[2.16,.58],[1.82,.725],[0,.725]],
      side:[-.12,3.08], sideHeight:.725},
    {id:283, centre:[20.364346,-646.932373], outward:[-.966332,.257255], start:4.8,
      stop:-2.24, leafStop:-2.365, levels:[[2.85,.20],[2.32,.40],[1.80,.60],[1.28,.80],[0,.80],[-1.6,.80]],
      side:[1.375,2.36], sideHeight:.80},
    {id:401, centre:[-100.572372,-294.570251], outward:[.081249,.996694], start:2.7,
      stop:-.04, leafStop:-.025, levels:[[1.38,.08],[1.07,.16],[.76,.24],[.35,.32]],
      side:[-.09,1.06], sideHeight:.32}
  ];
  for (const r of routes) {
    const [nx,nz] = r.outward;
    const at = (d,x=0) => [r.centre[0]+d*nx+x*nz, r.centre[1]+d*nz-x*nx];
    const w = Y.WalkNetwork.createWalker(Y.CAMPUS, {network:{nodes:[],edges:[]}, trees:[], fenceRuns:[]});
    const base = terrain.objectHeight(r.id,...r.centre), trace = [at(r.start)];
    w.position = trace[0];
    const moveTo = d => {
      const from = w.position, end = at(d), steps = Math.ceil(Math.hypot(end[0]-from[0],end[1]-from[1])/.035);
      for (let i=1; i<=steps; i++) {
        const q = from.map((v,k) => v+(end[k]-v)*i/steps);
        assert(w.tryStep(q), r.id+' blocked on exterior stone at '+q);
        trace.push(q);
      }
    };
    for (const [d,h] of r.levels) {
      moveTo(d);
      assert(Math.abs(w.supportHeight()-base-h)<.002, r.id+' tread '+d);
    }
    if (r.id===137) {
      for (const lateral of [-1.18,0,1.18]) {
        const joint=at(1,lateral);
        assert(Math.abs(w.surface(...joint)-base-.45)<.002,'station landing seam');
      }
    }
    moveTo(r.stop+.03);
    const beyond = at(r.stop-.03);
    assert(!w.tryStep(beyond), r.id+' passed the closed door');
    assert(terrain.wallHits(...beyond, w.supportHeight()+.23, w.supportHeight()+1.68, .22));
    for (const q of trace.slice(0,-1).reverse()) assert(w.tryStep(q), r.id+' blocked on descent');
    // Away from the middle mullion each door leaf must still stop the capsule.
    for (const lateral of [-.55,.55]) {
      w.position = at(.45,lateral);
      w.supportPoint = null;
      let last = .45, firstBlocked;
      for (let d=.435; d>r.leafStop-.4; d-=.015) {
        const q = at(d,lateral);
        if (!w.tryStep(q)) { firstBlocked = q; break; }
        last = d;
      }
      assert(firstBlocked && Math.abs(last-r.leafStop)<.03, r.id+' leaf clearance '+last);
      assert(terrain.wallHits(...firstBlocked, w.supportHeight()+.23, w.supportHeight()+1.68, .22));
    }
    // Stone pier, painted column and side stone respectively obstruct the body.
    const side = at(...r.side);
    assert(terrain.wallHits(...side, base+r.sideHeight+.23, base+r.sideHeight+1.68, .22));
    if (r.id===283) assert(Math.abs(terrain.courtFloor(r.id,...at(-1.5))-base-.80)<.002);
  }
});
