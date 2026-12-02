'use strict';
const assert = require('node:assert/strict'), test = require('node:test');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const entries = require('../tools/campus-front-steps.cjs');
const app = process.env.PKU_APP_ROOT || path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(app,name),'utf8');
const context = vm.createContext({YY:{},performance,Float32Array,atob});
for (const name of ['data','math','geometry','visibility','models','footprints','network','architecture-adapter',
                    'architecture-v30','landscape-v42','campus-terrain','walk-network','legacy/districts-v9','weili199-volume',
                    'jingyuan165-details','jingyuan166-gate159','jingyuan169-details','old-yard-signs','building144-v46']) {
  vm.runInContext(read('src/'+name+'.js'),context,{filename:name});
  // The site detail builders wrap this entry point. The harness captures only
  // those meshes, while the path uses the production landscape deformation.
  if(name==='architecture-v30')context.YY.Architecture30.render=()=>({});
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
  if (properties[1]===165) T.place(key,row,Y.Visibility.prepare(row,geometry),geometry,false,[]);
  else row[13] += T.objectHeight(properties[1],row[12],row[14]);
  if (!buckets.has(key)) buckets.set(key,{geometry,rows:[]});
  buckets.get(key).rows.push(...row);
}};
const builder = Object.assign(Object.create(Y.Builder.prototype),{
  e:engine,cache:{},origin:[0,0,0],rotation:0,anim:0,solidAreas:[],mapBuildings:[],v9Lattice(){},lettering(){}
});
for (const owner of [199,165,166,169,869]) {
  const feature = Y.CAMPUS.features.find(f=>f.properties.pickId===owner);
  Y.Architecture30.render(builder,feature,()=>{});
}
Y.OldYardSigns.emitFifthSteps(engine);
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
test('the open gates of Jingyuan One and Five admit passage between their solid piers',()=>{
  const one=Y.Jingyuan165Details.frame();
  // Recover the finished centre from the two 4.08 m brick piers.
  const boxes=buckets.get('jingyuan165-gate-box').rows,piers=[];
  for(let i=0;i<boxes.length;i+=28)if(Math.abs(boxes[i+5]-4.08)<.001)piers.push([boxes[i+12],boxes[i+14]]);
  assert.equal(piers.length,2);
  one.centre=piers[0].map((v,k)=>(v+piers[1][k])/2);
  const [a,b]=Y.CAMPUS.features.find(f=>f.properties.pickId===744).geometry.coordinates;
  const pathZ=a[1]+(b[1]-a[1])*(one.centre[0]-a[0])/(b[0]-a[0]);
  assert(Math.abs(one.centre[1]-pathZ)<.001,'the mapped approach passes through the middle of the gate');
  const rawCentre=Y.Jingyuan165Details.frame().centre;
  Y.OldYardSigns.emit({add(key,g,m,colour,params) {
    if(key==='old-yard-169-court-plate'){
      const {centre,r}=Y.Jingyuan169Details.frame(),x=m[12]-centre[0],z=m[14]-centre[1];
      assert(Math.abs(x*Math.cos(r)-z*Math.sin(r)-1.63)<.00003);
      assert(Math.abs(x*Math.sin(r)+z*Math.cos(r)-Math.hypot(m[8],m[10])/2-.46)<.00003);
    }
    if(params[1]!==165) return;
    const row=new Float32Array(28); row.set(m); row.set(params,20);
    const bounds=Y.Visibility.prepare(row,g);
    T.place(key,row,bounds,g,false,[]);
    // Boards and individual ink layers share their pier's displacement.
    // The department sign is on the main hall at the far end of the path.
    const hall=key.startsWith('old-yard-165-department-');
    for(const [index,axis] of [[12,0],[14,1]]) {
      const delta=hall?0:one.centre[axis]-rawCentre[axis];
      assert(Math.abs(row[index]-m[index]-delta)<.00003,key);
    }
    assert.deepEqual(bounds,Y.Visibility.prepare(row,g),key+' visibility');
  }});
  for (const [id,layout,pier] of [[165,one,1.51],[169,Y.Jingyuan169Details.frame(),1.63]]) {
    const point=frame(layout.centre,layout.r), datum=T.objectHeight(id,...layout.centre);
    for (const u of [-.62,0,.62]) {
      start(point(u,1.4));
      assert(walk(point(u,0)));
      if(id===169) assert(Math.abs(walker.supportFloor()-datum-.628)<.001);
      assert(walk(point(u,-1.4)));
      assert(walk(point(u,1.4)));
    }
    for (const u of [-pier,pier,...(id===169?[-7,-4,4,7]:[])]) {
      for(const side of [-1,1]) {
        start(point(u,side*2.3));
        assert(!walk(point(u,-side*2.3)),'pier or flanking brick wall at '+u);
      }
    }
  }
  assert(!stones.has('jingyuan169-gate-box'));
  const five=frame(Y.Jingyuan169Details.frame().centre,Y.Jingyuan169Details.frame().r);
  const datum=T.objectHeight(169,...five(0,0));
  for(const x of [-.64,0,.64]){
    const route=[[1.65,null],[1.10,.256],[.62,.45],[.045,.628],[-.28,.45],[-.54,.45],[-2.34,null],[-2.55,null]];
    for(const way of [route,route.slice().reverse()]){
      start(five(x,way[0][0]));
      for(const [z,top] of way.slice(1)){
        assert(walk(five(x,z)));
        if(top!=null)assert(Math.abs(walker.supportFloor()-datum-top)<.001);
      }
    }
  }
  assert(!stones.has('jingyuan165-gate-box'));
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
test('the fifth courtyard route selects the same stair and sill planes as the feet',()=>{
  const road=Y.CAMPUS.features.find(f=>f.properties.pickId===748);
  const edge={id:1657,source:road.properties.id,points:road.geometry.coordinates};
  const route=Y.Geo.ribbon(edge.points,1.8,.32);
  const graph={edges:[edge]},walkways={points:paving,paving:Array.from({length:paving.courts[0][1]},(_,i)=>i)};
  const xyz=entries.fifthGateGuide(graph,walkways,()=>T.warp('route-1657',route).v)[edge.id];
  const gate=Y.Jingyuan169Details.frame(),point=frame(gate.centre,gate.r),base=T.objectHeight(169,...gate.centre);
  for(const u of [-.65,0,.65])for(const [z,top] of [[1.10,.256],[.61,.45],[.047,.628],[-.32,.45],[-1.5,null]]){
    const q=point(u,z),hits=[];
    for(let i=0;i<xyz.length;i+=9){
      const [a,b,c]=[0,3,6].map(k=>xyz.slice(i+k,i+k+3));
      const dx=q[0]-a[0],dz=q[1]-a[2],v=Y.M.sub(b,a),w=Y.M.sub(c,a),det=v[0]*w[2]-v[2]*w[0];
      const s=(dx*w[2]-dz*w[0])/det,t=(v[0]*dz-v[2]*dx)/det;
      if(s>=-1e-5&&t>=-1e-5&&s+t<=1+1e-5)hits.push(a[1]+s*v[1]+t*w[1]);
    }
    assert(hits.length&&hits.every(h=>Math.abs(h-T.walkFloor(...q))<.0001));
    if(top!==null)assert(Math.abs(hits[0]-base-top)<.0001);
  }
});
