'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const {load, capture, APP} = require('./campus338-model-helper.cjs');
const entry = require('../tools/firstgym-entrance-walk.cjs');
const state = load(), Y = state.Y;
const {out} = capture(state,115);
const context = vm.createContext({YY:Y, performance, atob, Float32Array});
const read = f => fs.readFileSync(path.join(APP,f),'utf8');
for (const name of ['campus-terrain','walk-network']) vm.runInContext(read('src/'+name+'.js'),context);
const app = read('src/app-v29.js');
vm.runInContext(app.slice(0,app.indexOf('/* Time-based orbit transitions')),context);
const T = Y.CampusTerrain;
T.configure(JSON.parse(read('data/campus-relief.json')));
const floors = [], walls = [];
let frame;
for (const object of out) {
  if (!object.k.startsWith('firstgym-entry161-')) continue;
  const row = new Float32Array(28);
  row.set(object.m); row.set(object.p,20);
  row[13] += T.objectHeight(115,row[12],row[14]);
  if (object.k === 'firstgym-entry161-stair') frame = row;
  entry.collect(object.k,() => ({v:Float32Array.from(object.v)}),row,Y,
    (id,t) => floors.push(...t.flat()),(id,t) => walls.push(...t.flat()));
}
floors.crossingEnd = 0;
floors.courts = [[115,0,floors.length/3]];
floors.buildingPorches = entry.areas();
floors.obstacles = {version:2,regions:[{bounds:[121,-246,128,-239],mesh:walls}]};
T.registerDecks(floors);

function point(u,d) {
  const p = Y.M.apply(frame,[u,0,d,1]);
  return [p[0],p[2]];
}
function newWalker() {
  const network = {nodes:[{},{}],edges:[{a:0,b:1,w:2,points:[point(-5,10),point(5,10)]}]};
  return Y.WalkNetwork.createWalker(Y.CAMPUS,{network});
}
function walk(w,from,to,inspect=()=>{}) {
  const steps = Math.ceil(Math.hypot(to[0]-from[0],to[1]-from[1])/.045);
  for (let i=1;i<=steps;i++) {
    const local = from.map((p,j)=>p+(to[j]-p)*i/steps);
    if (!w.tryStep(point(...local))) return local;
    inspect(local,w.supportFloor());
  }
  return null;
}

test('First Gym east entrance ascends the ten stone treads and returns to the approach',()=>{
  for (const u of [-.64,0,.64]) {
    const w = newWalker(), outer=[u,10], inner=[u,-.70];
    assert(w.enterNearby(point(...outer)));
    assert(Math.hypot(...w.position.map((x,i)=>x-point(...outer)[i]))<.001);
    for (const [a,b] of [[outer,inner],[inner,outer]]) {
      const levels = new Set();
      assert.equal(walk(w,a,b,([,d],feet)=>{
        if (d >= 4.395) return;
        const level=Math.min(10,1+Math.floor((4.395-d)/.33));
        const y=frame[13]+frame[5]*(-2.25+.225*level);
        assert(Math.abs(feet-y)<.001,'contact with real tread '+level+' at '+d);
        levels.add(level);
      }),null);
      assert.equal(levels.size,10);
    }
  }
});

test('stone balustrade, stair cheek, jambs and closed recess stop the walking body',()=>{
  const routes = [
    [[0,2.5],[-2.05,2.5],[-1.32,2.5]],  // Left balustrade.
    [[2.5,3.25],[0,3.25],[1.93,3.25]], // Outside the solid right cheek.
    [[0,-.55],[1.5,-.55],[.75,-.55]], [[0,-.55],[-1.5,-.55],[-.75,-.55]],
    [[0,-.60],[0,-1.6],[0,-.80]]
  ];
  for (const [from,to,expected] of routes) {
    const w = newWalker(); w.position = point(...from);
    assert(w.allowed(w.position),'route starts on the public side '+from);
    const hit = walk(w,from,to);
    assert(hit,'expected stop from '+from+' to '+to);
    assert(Math.hypot(hit[0]-expected[0],hit[1]-expected[1])<.1,'stop at the stone edge');
  }
  const top=frame[13];
  for (const [u,d,low,high] of [
    [-1.64,2.5,top-.70,top-.32], [1.61,3.25,top-1.98,top-1.68],
    [-1.125,-.55,top+.3,top+.9], [1.125,-.55,top+.3,top+.9], [0,-1.20,top+.3,top+.9]
  ]) assert(T.wallHits(...point(u,d),low,high,.04),'actual wall face at '+[u,d]);
  for (const p of [[-1.4,-.55],[1.4,-.55],[0,-1.55]]) {
    assert.equal(T.courtFloor(115,...point(...p)),null);
    assert(!newWalker().allowed(point(...p)));
  }
});
