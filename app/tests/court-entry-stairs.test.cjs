'use strict';
const assert = require('node:assert/strict'), test = require('node:test');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const entries = require('../tools/campus-front-steps.cjs');
const app = process.env.PKU_APP_ROOT || path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(app,name),'utf8');
const context = vm.createContext({YY:{Architecture30:{render:()=>({})}},performance,Float32Array,atob});
for (const name of ['data','math','geometry','models','footprints','network','architecture-adapter',
                    'campus-terrain','walk-network','weili199-volume','jingyuan166-gate159','building144-v46']) {
  vm.runInContext(read('src/'+name+'.js'),context,{filename:name});
}
const viewer = read('src/app-v29.js');
vm.runInContext(viewer.slice(0,viewer.indexOf('/* Time-based orbit transitions')),context);
const Y = context.YY, T = Y.CampusTerrain;
T.configure(JSON.parse(read('data/campus-relief.json')));
const paving = [], court = [], walls = new Map(), stones = new Map();
const buckets = new Map();
const engine = {add(key,geometry,matrix,color,properties) {
  const row = new Float32Array(28);
  row.set(matrix); row.set(properties,20);
  row[13] += T.objectHeight(properties[1],row[12],row[14]);
  if (!buckets.has(key)) buckets.set(key,{geometry,rows:[]});
  buckets.get(key).rows.push(...row);
}};
const builder = Object.assign(Object.create(Y.Builder.prototype),{
  e:engine,cache:{},origin:[0,0,0],rotation:0,anim:0,v9Lattice(){},lettering(){}
});
for (const owner of [199,166,869]) {
  const feature = Y.CAMPUS.features.find(f=>f.properties.pickId===owner);
  Y.Architecture30.render(builder,feature,()=>{});
}
for (const [key,{geometry,rows}] of buckets) {
  entries.collectCourtyardEntries(key,()=>geometry,Float32Array.from(rows),Y,(_,t)=>court.push(...t.flat()),(owner,t)=>{
    if (!walls.has(owner)) walls.set(owner,[]);
    walls.get(owner).push(...t.flat());
  },t=>{
    paving.push(...t.flat());
    if (!stones.has(key)) stones.set(key,[]);
    stones.get(key).push(t);
  });
}
paving.courts = [[199,paving.length/3,(paving.length+court.length)/3]];
paving.push(...court); paving.crossingEnd = 0; paving.buildingPorches = entries.areas();
paving.obstacles = {version:2, regions:[...walls.values()].map(mesh=>{
  const xs = mesh.filter((_,i)=>i%3===0), zs = mesh.filter((_,i)=>i%3===2);
  return {bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],mesh};
})};
T.registerDecks(paving);
const walker = Y.WalkNetwork.createWalker(Y.CAMPUS,{network:{edges:[],nodes:[]},trees:[],fenceRuns:[]});
const frame = (p,r)=>(x,z)=>[p[0]+x*Math.cos(r)+z*Math.sin(r),p[1]-x*Math.sin(r)+z*Math.cos(r)];
const weili = frame(Y.Weili199Volume.doorOrigin,Y.Weili199Volume.doorAngle);
const gate = Y.Jingyuan166Gate159.layout, two = frame(gate.centre,gate.r);
const dorm = (x,z)=>{const p=Y.Building144.P(61.38+x,z,0); return [p[0],p[2]];};
function start(p) {
  walker.position=p; walker.supportPoint=null;
  assert(walker.allowed(p)&&walker.canStand(p),'legal start at '+p);
}
function walk(end) {
  const p=walker.position, n=Math.ceil(Math.hypot(end[0]-p[0],end[1]-p[1])/.025);
  for (let i=1;i<=n;i++) if (!walker.tryStep(p.map((v,k)=>v+(end[k]-v)*i/n))) return false;
  return true;
}
function roundTrip(owner,route,closed) {
  const datum=T.objectHeight(owner,...route[0][0]); start(route[0][0]);
  const check=([p,y])=>{
    assert(walk(p),'blocked en route to '+p);
    if (y!=null) assert(Math.abs(walker.supportFloor()-datum-y)<.001,'walking height at '+p);
  };
  for (const point of route.slice(1)) check(point);
  assert(!walk(closed),'closed leaf stops visitor');
  for (const point of route.slice(0,-1).reverse()) check(point);
}
test('Weili south and Changchun 61A north admit each stone tread in both directions up to the closed doors',()=>{
  for (const x of [-.55,0,.55]) {
    roundTrip(199,[[weili(x,3.8)],...[ [2.91,.06],[2.14,.18],[1.82,.34],[1.50,.50],[1.18,.66],
      [.86,.82],[.35,.82],[.22,.82] ].map(([z,y])=>[weili(x,z),y])],weili(x,-.35));
    roundTrip(869,[[dorm(x,-2.2)],...[ [-1.65,.07],[-1.32,.134],[-.99,.198],[-.66,.262],[-.46,.326] ]
      .map(([z,y])=>[dorm(x,z),y])],dorm(x,.10));
  }
  start(weili(1.9,.38)); assert(!walk(weili(0,.38)),'the exposed landing side blocks a body below the deck');
});
test('Jingyuan Two admits its outside flight and its two-triangle inside ramp independently',()=>{
  for (const x of [-.38,0,.38]) {
    roundTrip(166,[[two(x,2.1)],...[ [1.35,.28],[1.01,.44],[.67,.60],[.49,.60] ]
      .map(([z,y])=>[two(x,z),y])],two(x,-.3));
  }
  const back=two(0,-.75), a=gate.pathEnd, d=a.map((v,i)=>back[i]-v);
  const rampFoot=a.map((v,i)=>v-.35*d[i]),mid=a.map((v,i)=>v+.48*d[i]);
  roundTrip(166,[[rampFoot],[mid],[two(0,-.70),.60],[two(0,-.25),.60]],two(0,.40));
  assert.equal(stones.get('jingyuan166-gate159-court-walk').length,2);
  start(two(2.35,.8)); assert(!walk(two(2.35,-.8)),'flanking masonry is solid');
});
test('only the Weili apron removes the green finish inside its rotated footprint',()=>{
  const src=new Y.Geo.Geometry();
  const point=(x,z)=>{const q=weili(x,z);return [q[0],.035,q[1]];};
  src.quad(point(-3,1.5),point(-3,4.1),point(3,4.1),point(3,1.5));
  const draw=T.warp('mapped-green-pond-ground-cut-4',src);
  const onDraw=(p)=>{
    for(let i=0;i<draw.v.length;i+=24){
      const tri=[0,8,16].map(k=>[draw.v[i+k],draw.v[i+k+2]]);
      if(Y.Footprints.inside(p,{type:'Polygon',coordinates:[[...tri,tri[0]]]}))return true;
    }
    return false;
  };
  for(const x of [-1.699,0,1.699])for(const z of [2.301,2.9,3.499]) assert(!onDraw(weili(x,z)));
  for(const [x,z] of [[-1.701,2.9],[1.701,2.9],[0,2.299],[0,3.501]]) assert(onDraw(weili(x,z)));
});
