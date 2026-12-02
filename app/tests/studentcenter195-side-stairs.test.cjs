const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const app=path.resolve(__dirname,'..'),names=[...fs.readFileSync(app+'/index.html','utf8').matchAll(/script src="src\/(.*?)\.js"/g)].map(m=>m[1]);
const ctx=vm.createContext({console,document:{createElement:()=>({getContext:()=>new Proxy({measureText:s=>({width:s.length*20})},{get:(o,k)=>o[k]||(()=>{})})})}});vm.runInContext('var YY={}',ctx);
const load=n=>vm.runInContext(fs.readFileSync(app+'/src/'+n+'.js','utf8'),ctx,{filename:n});for(const n of names){if(n==='scene-v29')break;if(n!=='studentcenter195-side-stairs')load(n);}
const Y=ctx.YY,e=Object.create(Y.Engine.prototype);e.buckets=new Map();e.stats={instances:0};let rows=[];
const builder=new Y.Builder({add(k,g,m,c,p,uv){Y.Engine.prototype.add.call(e,k,g,m,c,p,uv);const v=e.buckets.get(k).geometry.v;assert.equal(v.length,g.v.length);for(let i=0;i<v.length;i++)assert.equal(v[i],Math.fround(g.v[i]));rows.push({k,v:Array.from(v),m:Array.from(m),c,p:Array.from(p),uv:uv&&Array.from(uv)});}});
function render(id){rows=[];const f=Y.CAMPUS.features.find(f=>f.properties.pickId===id);Y.Landscape42.withElevation(builder,f,()=>Y.Architecture30.render(builder,f,(k,g,c,mat,id)=>builder.e.add(k,g,Y.M.identity(),c,[mat,id,0,0])));return rows.slice();}
const before=render(195),neighbor=render(15);load('studentcenter195-side-stairs');const after=render(195),neighborAfter=render(15),spec=Y.StudentCenter195SideStairs;
const fresh=r=>r.k.startsWith('studentcenter195-side-stairs-');
function bb(r){const p=[];for(let i=0;i<r.v.length;i+=8){const w=Y.M.apply(r.m,[...r.v.slice(i,i+3),1]),q=Y.StudentCenterSouth46.local([w[0],w[2]]);p.push([q[0],w[1],q[1]]);}return[0,1,2].map(k=>[Math.min(...p.map(q=>q[k])),Math.max(...p.map(q=>q[k]))]);}
function retained(r){if(r.k==='studentcenter46-court-railings-box')return false;if(r.k==='studentcenter46-court-stone-walls-box'){const p=Y.StudentCenterSouth46.local([r.m[12],r.m[14]]);if(Math.abs(p[0]-61.07)<.001||Math.abs(p[0]-61.16)<.001)return false;}return !fresh(r);}
test('main bridge, doors, upper architecture and neighboring feature remain byte-identical',()=>{assert.deepEqual(after.filter(retained),before.filter(retained));assert.deepEqual(neighborAfter,neighbor);assert.deepEqual(render(195),after);});
test('both stairs descend monotonically and connect fitted top landings to the existing court floor',()=>{
 for(const p of spec.plans){const side=p.side<0?'north':'south',rr=after.filter(r=>r.k===`studentcenter195-side-stairs-${side}-box`&&r.p[0]===24),treads=rr.map(bb).filter(q=>Math.abs(q[2][1]-q[2][0]-spec.tread)<.0001).sort((a,b)=>p.side*((a[2][0]+a[2][1])-(b[2][0]+b[2][1])));assert.equal(treads.length,spec.steps);
  let y=spec.top;for(const q of treads){assert(q[1][1]<y+.00001);assert(Math.abs(y-q[1][1]-(spec.top-spec.floor)/spec.steps)<.00005);y=q[1][1];}assert(Math.abs(y-spec.floor)<.00001);
  const landing=rr.map(bb).find(q=>Math.abs(q[2][1]-q[2][0]-spec.landing)<.0001);assert(landing);assert(Math.abs(landing[1][1]-spec.top)<.00001);assert(Math.abs((p.side<0?landing[2][0]:landing[2][1])-p.start)<.00005);
 }
});
test('street wall, coping and guards leave both top approaches open',()=>{
 const boundary=after.filter(r=>r.k.startsWith('studentcenter195-side-stairs-boundary-')||r.k.startsWith('studentcenter195-side-stairs-street-guard-')).map(bb);
 for(const p of spec.plans){const v=(p.opening[0]+p.opening[1])/2;assert(!boundary.some(q=>q[2][0]<v&&q[2][1]>v),'no wall or rail through entrance');
  const outerRails=after.filter(r=>r.k.startsWith('studentcenter195-side-stairs-'+(p.side<0?'north':'south'))&&r.p[0]===9).map(bb);assert(!outerRails.some(q=>q[0][0]>spec.u&&q[2][0]<v&&q[2][1]>v&&q[1][1]>.5),'outer landing is not fenced shut');
 }
});
test('stairs remain inside the excavated court, with finite meshes and tread-supported posts',()=>{
 for(const r of after.filter(fresh)){assert(r.v.every(Number.isFinite));assert(r.m.every(Number.isFinite));if(r.p[0]!==9||!/^studentcenter195-side-stairs-(north|south)-/.test(r.k))continue;if(!r.k.endsWith('-box'))continue;const q=bb(r),u=(q[0][0]+q[0][1])/2,v=(q[2][0]+q[2][1])/2;assert(u>41.43&&u<61.18);assert(v>7.894&&v<49.532);const bases=after.filter(t=>fresh(t)&&t.p[0]===24).map(bb).filter(t=>u>=t[0][0]-.001&&u<=t[0][1]+.001&&v>=t[2][0]-.001&&v<=t[2][1]+.001);assert(bases.some(t=>Math.abs(t[1][1]-q[1][0])<.001),'post meets stair/landing');}
});

const sceneDirectory=path.join(app,'assets/runtime-v46/scene');
const walkwaysFile=path.join(sceneDirectory,'relief-walkways.json');
test('New Sun street descents work in both directions and keep the under-bridge court separate from the main entrance',
 {skip:!fs.existsSync(walkwaysFile)},()=>{
  ctx.atob=atob;
  for(const name of ['new-sun-north-court','new-sun-court','central-landmarks','campus-terrain','walk-route-search','walk-network'])load(name);
  const viewer=fs.readFileSync(path.join(app,'src/app-v29.js'),'utf8');
  vm.runInContext(viewer.slice(0,viewer.indexOf('/* Time-based orbit transitions')),ctx);
  const terrain=Y.CampusTerrain,model=Y.StudentCenterSouth46;
  terrain.configure(JSON.parse(fs.readFileSync(path.join(app,'data/campus-relief.json'))));
  terrain.registerDecks(JSON.parse(fs.readFileSync(walkwaysFile)));
  const campus=JSON.parse(fs.readFileSync(path.join(sceneDirectory,'relief-effective.json'))).campus;
  const graph=Y.WalkNetwork.walkingGraph(campus.network);
  const edge=(source,g=graph)=>g.edges.find(e=>e.source==='way/'+source);
  const street=edge(1157605808),descent=edge(1157605809),court=edge(1119535554);
  const main=edge(1100981979),under=edge(1157605810),beyond=edge(1119535553);
  assert.deepEqual(main.points,edge(1100981979,campus.network).points);
  assert.equal(descent.a,street.b);
  assert.equal(descent.b,court.a);
  assert.equal(under.b,beyond.a);
  const w=Y.WalkNetwork.createWalker(Y.CAMPUS,campus);
  const reset=p=>{w.position=p;w.supportPoint=null;};
  function walk(line,visit=()=>{}){
   for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i],dx=b[0]-a[0],dz=b[1]-a[1],n=Math.ceil(Math.hypot(dx,dz)/.16);
    for(let k=1;k<=n;k++){
     const p=[a[0]+dx*k/n,a[1]+dz*k/n];
     if(!w.tryStep(p))return false;
     visit(p,w.supportFloor());
    }
   }
   return true;
  }
  const north=Y.NewSunNorthCourt,upper=north.upper,centre=Y.NewSunBridge.centre;
  const datum=terrain.objectHeight(195,...main.points[0]);
  const line=[...street.points,...descent.points.slice(1),...court.points.slice(1)];
  for(const dir of [1,-1]){
   const route=dir===1?line:line.slice().reverse(),treads=new Set();
   reset(route[0]);
   const complete=walk(route,(p,height)=>{
    const [u,v]=model.local(p);
    if(u<=upper.end||u>=upper.start||v<=2*centre-upper.v1||v>=2*centre-upper.v0)return;
    const i=Math.floor((upper.start-u)/upper.tread);
    const expected=north.top-i*(north.top-north.landing)/upper.steps;
    assert.ok(Math.abs(height-datum-expected)<.005,`south tread ${i} at ${u}, ${v}`);
    treads.add(i);
   });
   assert.ok(complete,`south route stopped at ${model.local(w.position)}, height ${w.supportFloor()}`);
   assert.equal(treads.size,upper.steps);
   assert.ok(Math.abs(w.supportFloor()-w.surface(...route.at(-1)))<.001);
  }
  for(const route of [main.points,main.points.slice().reverse()]){
   reset(route[0]);assert.ok(walk(route));
   assert.ok(Math.abs(w.supportFloor()-w.surface(...route.at(-1)))<.001);
  }
  const route=edge(1119535555),raw=edge(1119535555,campus.network);
  assert.equal(raw.points.length,2);
  assert.deepEqual(route.points[0],raw.points[0]);
  assert.ok(graph.polylineEdges.has(route.id));
  assert.deepEqual(graph.nodes[route.b].p,route.points.at(-1));
  const plan=Y.CAMPUS.features.find(f=>f.properties.id===north.stairWay).properties.modelPlan.coordinates;
  assert.deepEqual(Array.from(plan,p=>Array.from(p)),Array.from(route.points,p=>Array.from(p)));
  for(const forward of [true,false]){
   const line=forward?route.points:route.points.slice().reverse(),upper=new Set(),lower=new Set();
   reset(line[0]);
   let previous=w.supportFloor();
   assert.ok(walk(line,(p,feet)=>{
    assert.ok(Math.abs(feet-previous)<.18);
    previous=feet;
    const [u,v]=model.local(p),h=feet-datum;
    if(u<north.upper.start&&u>north.upper.end){
     const index=Math.floor((north.upper.start-u)/north.upper.tread);
     const expected=north.top-(north.top-north.landing)*index/north.upper.steps;
     assert.ok(Math.abs(h-expected)<.005);upper.add(index);
    }
    if(u>north.inner.u0&&u<north.inner.u1&&v>north.inner.start&&v<north.inner.end){
     const index=Math.floor((v-north.inner.start)/north.inner.tread);
     const expected=north.landing-(north.landing-north.lower)*index/north.inner.steps;
     assert.ok(Math.abs(h-expected)<.005);lower.add(index);
    }
   }));
   assert.equal(upper.size,north.upper.steps);
   assert.equal(lower.size,north.inner.steps);
   if(forward)assert.ok(Math.abs(w.supportFloor()-datum-north.lower)<.001);
  }
  // Use the entrance resolver shared by the place card and bookmark. Walk
  // straight ahead from each camera with the same input as the movement pad.
  Object.assign(ctx,{Y,by:new Map(Y.CAMPUS.features.map(f=>[f.properties.pickId,f])),stoneCrossings:new Map(),innerWidth:390,innerHeight:844});
  vm.runInContext(viewer.slice(viewer.indexOf('function makeWalker(){'),viewer.indexOf('function enterFirstPerson(')),ctx);
  for(const south of [false,true]){
   const view=ctx.landmarkApproach(195,false,south);
   assert.ok(w.enterNearby(view.p,view.yaw));
   assert.ok(Math.hypot(w.position[0]-view.p[0],w.position[1]-view.p[1])<.001,'visit opens at its own street landing');
   const [u,v]=model.local(w.position),widthV=south?2*centre-v:v;
   assert.ok(u>=upper.start&&u<=upper.outer&&widthV>upper.v0&&widthV<upper.v1);
   assert.ok(view.pitch<0,'visitor looks down the stair');
   const steps=new Set(),distance=u-upper.end+.45;
   const count=Math.ceil(distance/.14),dt=distance/(2.1*count);
   for(let i=0;i<count;i++){
    assert.ok(w.move(1,0,dt),'forward input moves the visitor');
    const [x,z]=model.local(w.position);
    assert.ok(Math.abs(z-v)<.02,'the camera points along the broad flight');
    if(x<=upper.end||x>=upper.start)continue;
    const index=Math.floor((upper.start-x)/upper.tread);
    const h=north.top-index*(north.top-north.landing)/upper.steps;
    assert.ok(Math.abs(w.supportFloor()-datum-h)<.005,`visitor stands on tread ${index}`);
    steps.add(index);
   }
   assert.equal(steps.size,upper.steps);
   assert.ok(Math.abs(w.supportFloor()-datum-north.landing)<.005,'visitor arrives on the platform');
  }
  reset(under.points[0]);assert.ok(walk(under.points));
  const end=under.points.at(-1),courtHeight=w.supportFloor();
  assert.ok(Math.abs(courtHeight-terrain.objectHeight(195,...end)-spec.floor)<.001);
  assert.ok(w.surface(...end)-courtHeight>3.9);
  assert.equal(walk(beyond.points),false);
  reset(end);assert.ok(walk(beyond.points));
 });
