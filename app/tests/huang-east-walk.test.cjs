'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const env=vm.createContext({YY:{},atob,performance,Float32Array});
for(const name of ['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','bridge-guides','science-teaching-east-steps','science-teaching-east-yard','science-teaching-east-entry','science-teaching-east-planting','water392-road316','walk-route-search','walk-network'])
 vm.runInContext(read('src/'+name+'.js'),env,{filename:name});
const visitor=read('src/app-v29.js');vm.runInContext(visitor.slice(0,visitor.indexOf('/* Time-based orbit transitions')),env);
const Y=env.YY,T=Y.CampusTerrain,point=Y.ScienceTeachingEastSteps.point;
const pathFile='assets/runtime-v46/scene/relief-walkways.json',options={skip:!fs.existsSync(path.join(root,pathFile))};
const source='way/1159305375',road=Y.CAMPUS.features.find(f=>f.properties.id===source);
const network=options.skip?null:JSON.parse(read('assets/runtime-v46/scene/relief-effective.json')).campus.network;
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function setup(){
 T.configure(JSON.parse(read('data/campus-relief.json')));T.registerDecks(JSON.parse(read(pathFile)));
 return Y.WalkNetwork.createWalker(Y.CAMPUS,{network},{clock:()=>0,immediate:()=>true});
}
function travel(w,to,check){
 const from=w.position.slice(),n=Math.ceil(distance(from,to)/.035);
 for(let i=1;i<=n;i++){
  const p=from.map((x,k)=>x+(to[k]-x)*i/n);
  assert(w.tryStep(p),'blocked at '+p+' from '+w.position);
  check?.(p,w.supportHeight());
 }
}

const target=()=>Y.ScienceTeachingEastSteps.visitorStop;
function visit(){
 const route=Y.WalkNetwork.plan({network},road.geometry.coordinates[0],target());
 assert(route&&distance(route.points.at(-1),target())<.001);
 return route;
}

test('the Science Road approach climbs the four fitted stone levels and returns without crossing the door or rails',options,()=>{
 const w=setup(),route=visit(),approach=route.points.slice(0,-1),door=target();
 assert.equal(T.buildingPorches.filter(q=>q.pickId===183).length,2,'independent west and east entrances');
 assert(T.hasFittedPath(source));assert(w.enterNearby(approach[0]));
 const datum=T.objectHeight(183,...door),levels=new Set(),sample=(p,h)=>{
  const top=T.courtFloor(183,...p);
  if(top!=null){assert(Math.abs(h-top)<.001,'feet on stone');levels.add(Math.round((top-datum)*1000));}
 };
 for(const p of approach.slice(1))travel(w,p);
 travel(w,door,sample);assert.deepEqual([...levels],[129,256,383,510]);
 const [u,v]=Y.ScienceTeachingEastEntry.local(...door);
 let denied=false;
 for(let i=1;i<=30;i++){if(!w.tryStep(point(u-i*.02,v))){denied=true;break;}}
 assert(denied);assert(distance(w.position,door)<.20,'closed glazing at the visitor stop');
 assert(T.wallHits(...point(1.74,v),datum+.90,datum+1.90,.22));
 assert(!w.allowed(point(-1,v)),'solid wing behind the mapped wall');
 levels.clear();travel(w,approach.at(-1),sample);assert.deepEqual([...levels],[510,383,256,129]);
 for(const p of approach.slice(0,-1).reverse())travel(w,p);
 for(const lane of [-3.3,2.3]){
  for(const p of approach.slice(1))travel(w,p);
  travel(w,point(7,lane));levels.clear();travel(w,point(u,lane),sample);
  assert.deepEqual([...levels],[129,256,383,510]);travel(w,point(7,lane));travel(w,approach.at(-1));
  for(const p of approach.slice(0,-1).reverse())travel(w,p);
 }
 for(const lane of [-7.02,3.52]){
  assert(T.wallHits(...point(3.5,lane),datum+.05,datum+.40,.12),'stone side');
  const rail=point(3.5,lane-Math.sign(lane)*.12);
  assert(T.wallHits(...rail,datum+.51+.3,datum+.51+1.68,.22),'rail');assert(!w.canStand(rail));
 }
 for(const p of [point(2.885,-13),point(3.09,12)]){
  const ground=T.height(...p);assert(T.wallHits(...p,ground+.25,ground+.50,.15),'stone planter wall');
  assert(!w.allowed(p),'visitors stay outside the planted bed');
 }
});

test('guided walking retains the Science Road junction and reaches the photographed east door in both directions',options,()=>{
 const w=setup(),start=road.geometry.coordinates[0],stop=target(),forward=visit();
 const base=network.edges.filter(e=>e.source===source).at(-1);
 assert(distance(base.points.at(-1),road.geometry.coordinates.at(-1))<.001,'raw public map');
 assert(distance(base.points.at(-1),stop)>1.5,'fitted visitor endpoint');
 assert(w.enterNearby(start));
 for(const route of [forward,Y.WalkNetwork.plan({network},stop,start)]){
  assert(route);const frames=Math.ceil(route.length/(2.1*.05));
  for(let i=1;i<=frames;i++)assert(w.follow(route,route.length*i/frames,.05),'guided walk at frame '+i);
  assert(distance(w.position,route.points.at(-1))<1e-6);
 }
 assert(distance(w.position,start)<1e-6);
});

test('each fitted route strip stays on the courtyard paving and the four east tread tops',options,()=>{
 const w=setup();
 const edges=Y.WalkNetwork.walkingGraph(network).edges.filter(e=>e.source===source);
 assert.equal(edges.length,2);const levels=new Set();
 const area=(v,i)=>Math.abs((v[i+8]-v[i])*(v[i+18]-v[i+2])-(v[i+10]-v[i+2])*(v[i+16]-v[i]))/2;
 for(const edge of edges){
  const guide=Y.BridgeGuides.fit('route-'+edge.id);assert(guide);
  const v=guide.v;let covered=0;
  for(let i=0;i<v.length;i+=24){
   const a=area(v,i);covered+=a;if(a<.00001)continue;
   const x=(v[i]+v[i+8]+v[i+16])/3,z=(v[i+2]+v[i+10]+v[i+18])/3;
   const h=(v[i+1]+v[i+9]+v[i+17])/3-.20,top=T.courtFloor(183,x,z);
   assert(Math.abs(h-(top??w.surface(x,z)))<.002,'guide height at '+[x,z]);
   if(top!=null)levels.add(Math.round((top-T.objectHeight(183,x,z))*1000));
  }
  const original=Y.Geo.ribbon(edge.points,1.8,.32).v;let areaBefore=0;
  for(let i=0;i<original.length;i+=24)areaBefore+=area(original,i);
  assert(Math.abs(covered-areaBefore)<.002,'highlight covers the fitted line at the native width');
 }
 assert.deepEqual([...levels].sort((a,b)=>a-b),[129,256,383,510]);
});
