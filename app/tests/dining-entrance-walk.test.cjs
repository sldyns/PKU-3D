'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const packetPath='assets/runtime-v46/scene/relief-walkways.json';
test('Dining entrances use their actual exterior floor triangles up to the closed doors',{skip:!fs.existsSync(path.join(root,packetPath))},()=>{
 const env=vm.createContext({YY:{},performance,Float32Array,atob});
 for(const name of ['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','walk-network'])
  vm.runInContext(read('src/'+name+'.js'),env,{filename:name});
 const app=read('src/app-v29.js');
 vm.runInContext(app.slice(0,app.indexOf('/* Time-based orbit transitions')),env);
 const Y=env.YY,t=Y.CampusTerrain,packet=JSON.parse(read(packetPath));
 t.configure(JSON.parse(read('data/campus-relief.json')));t.registerDecks(packet);
 const campus={network:{nodes:[{},{}],edges:[{a:0,b:1,points:[[167,442],[168,442]],w:2}]},fenceRuns:[],trees:[]};
 const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,campus);
 for(const [id,door,out,distance] of [[133,[168.451,458.596],[-.046681,-.998910],15.7],[180,[-160.237395,610.337065],[.998535,-.054115],10],[181,[-191.668,585.084],[.028494,.999594],16.5]]){
  assert(t.hasCourt(id));
  const at=(d,lateral)=>[door[0]+d*out[0]+lateral*out[1],door[1]+d*out[1]-lateral*out[0]];
  for(const lateral of [-.55,0,.55]){
   const origin=at(distance,lateral);assert(walker.enterNearby(origin,Math.atan2(-out[0],out[1])));
   assert(Math.hypot(walker.position[0]-origin[0],walker.position[1]-origin[1])<.01);
   const visited=[origin];let reach=distance;
   for(let d=distance-.09;d>=-1;d-=.09){
    const next=at(d,lateral);if(!walker.tryStep(next))break;
    visited.push(next);reach=d;assert(Number.isFinite(walker.supportHeight()));
   }
   assert(reach>.2&&reach<.7,'close to the door on its exterior');
   for(let i=visited.length-2;i>=0;i--)assert(walker.tryStep(visited[i]),'return along the same real floor');
  }
  assert(!walker.allowed(at(-.5,0)),'closed interior');
  for(const side of [-3.5,3.5])assert(!walker.allowed(at(id===133?3:-1,side)),'adjacent building envelope '+id+' '+side);
 }
 // The west road crosses the rendered joining slab, turns up the side ramp and
 // returns past the columns on the same north platform as the broad staircase.
 const at=(x,z,dx,dz,u,d)=>[x+dz*u+dx*d,z-dx*u+dz*d];
 function roundTrip(line,atGoal){
  assert(walker.enterNearby(line[0]));const trace=[line[0]];
  for(let i=1;i<line.length;i++){
   const a=line[i-1],b=line[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.075);
   for(let j=1;j<=n;j++){const q=a.map((v,k)=>v+(b[k]-v)*j/n);assert(walker.tryStep(q));trace.push(q);}
  }
  if(atGoal)atGoal();
  for(const q of trace.slice(0,-1).reverse())assert(walker.tryStep(q));
 }
 roundTrip([[14,-1.6],[10.2,-1.6],[10.2,9.86],[0,9.86],[0,.55]].map(([u,d])=>at(168.451,458.596,-.046681,-.998910,u,d)));
 for(const u of [-3.6,3.6,7])roundTrip([16.5,.55].map(d=>at(-191.668,585.084,.028494,.999594,u,d)));
 // The western transect passes the end leaf on its east side and returns
 // to the same bay at the colonnade.
 roundTrip([[-7,16.4],[-5.45,14],[-5.45,10.2],[-7,8.8],[-7,.55]].map(([u,d])=>at(-191.668,585.084,.028494,.999594,u,d)));
 // Four ground-floor leaves face the east campus roadways. The inner
 // two approaches bend around the lower ends of the crossing escalators.
 const east=[.999593973,-.028493671];
 const galleryDoors=[
  [-164.261246,528.227661,10.48889,0],[-163.882965,541.497925,10.54236,-2.5],
  [-163.504700,554.768250,10.46419,2.5],[-163.126419,568.038513,15.94812,0]
 ];
 for(const [x,z,road,offset] of galleryDoors){
  const p=(depth,side=0)=>[x+depth*east[0]-side*east[1],z+depth*east[1]+side*east[0]];
  const turns=offset?[p(8.5,offset),p(.65,offset)]:[];
  roundTrip([p(road),p(8.5),...turns,p(.65),p(.34)],()=>{
   assert(Math.abs(walker.supportHeight()-4.832244)<.001,'rendered first-floor stone');
   assert(!walker.tryStep(p(.16)),'closed glass stops the visitor');
   assert(!walker.allowed(p(-.5)),'interior stays enclosed');
  });
 }
 for(const [x,z,standOff] of [[-159.736,548.615,.45],[-160.88,542.261,.80],[-162,555,.75]]){
  const p=d=>[x+east[0]*d,z+east[1]*d];
  assert(walker.enterNearby(p(4)));
  let remaining=4;
  for(let d=3.95;d>=0;d-=.05){if(!walker.tryStep(p(d)))break;remaining=d;}
  assert(Math.abs(remaining-standOff)<.06,'east pier or escalator side stops the visitor');
 }
 // Traverse both sides of the central approach at fine increments. A broad
 // footing under the rim must never carry the visitor beneath the visible slab.
 for(const u of [-.52,0,.52]){
  const pos=d=>at(168.451,458.596,-.046681,-.998910,u,d),start=pos(14.1);
  assert(walker.enterNearby(start));const visited=[start];
  for(let d=14.07;d>=13.05;d-=.025){const q=pos(d);assert(walker.tryStep(q));visited.push(q);
   if(d<13.765)assert(Math.abs(walker.supportHeight()-t.objectHeight(133,...q)-.12)<.002,'feet on the north apron');
  }
  for(const q of visited.slice(0,-1).reverse())assert(walker.tryStep(q));
 }
 const datum180=t.objectHeight(180,-160.237395,610.337065);
 for(const [d,h] of [[4,.15],[3.23,.265],[2.98,.38],[2.60,.495],[2.28,.61],[1.98,.725],[.70,.84]]){
  const q=at(-160.237395,610.337065,.998535,-.054115,0,d);
  assert(Math.abs(t.courtFloor(180,...q)-datum180-h)<.001,'Songlin real tread');
 }
 // Tongyuan's outdoor ramp, front stairs and platform share the hall datum.
 const x0=-296.30,z0=255.068,datum=t.objectHeight(191,x0+16.40,z0);
 const samples=[[6.30,1.06,.03],[9.925,1.06,.285],[13.55,1.06,.54],[16.40,1.06,.54]];
 for(let i=0;i<4;i++)samples.push([16.40,2.20+i*.33,.54-i*.135]);
 for(const [u,v,h] of samples){
  const y=t.walkFloor(x0+u,z0+v);assert.ok(y!=null&&Math.abs(y-datum-h)<.002,'Tongyuan tread or ramp');
 }
 assert(!walker.allowed([x0+16.40,z0-.4]),'Tongyuan inner timber doors');
 const x=169.2974,z=449.8772,y=t.courtFloor(133,x,z);
 assert(t.wallHits(x-.22,z,y+.23,y+1.68,.22),'north portico column');
});

test('both Xueyi footways reach the top landing outside their closed doors',()=>{
 const env=vm.createContext({YY:{},performance});
 for(const name of ['network','walk-network'])vm.runInContext(read('src/'+name+'.js'),env);
 const Y=env.YY;
 const roads=[['way/1159305405',[-195.908,649.951],[-196.027,646.820]],['way/1159305412',[-154.504,636.216],[-158.894,636.416]]];
 const graph=Y.Network.build(roads.map(([source,a,b])=>({source,points:[a,b],w:2})));
 for(const name of ['data','math','geometry','water392-road316'])vm.runInContext(read('src/'+name+'.js'),env);
 const fitted=Y.WalkNetwork.walkingGraph(graph);
 for(const [source,street,door] of roads){
  const edge=fitted.edges.find(e=>e.source===source),old=graph.edges.find(e=>e.source===source);
  assert.deepEqual(Array.from(old.points.at(-1)),door);
  const landing=edge.points.at(-1);
  assert(Math.abs(Math.hypot(landing[0]-door[0],landing[1]-door[1])-.5)<.002);
  assert.deepEqual(Array.from(fitted.nodes[edge.b].p),Array.from(landing));
  assert.deepEqual(Array.from(edge.points[0]),street);
 }
});

test('Songlin keeps the exposed sloping path where it crosses the level forecourt',()=>{
 const {songlinGuide}=require('../tools/dining-entrance-walk.cjs');
 // The grade rises from 0 to 2 m. A 1 m courtyard crosses that plane halfway.
 const source='way/1101754973';
 const edges=[{id:1,source},{id:2,source},{id:3,source:'other'}];
 const raw=id=>{
  const x=id===1?10:0;
  return [[x,.20,0],[x,.20,2],[x+2,2.20,0]].flatMap(p=>[...p,0,0,0,0,0]);
 };
 const walkways={points:[0,1,0,0,1,2,2,1,0],courts:new Map([[180,[0,1,2]]])};
 const guides=songlinGuide({edges},walkways,raw);
 assert.deepEqual(Object.keys(guides),['2']);
 const xyz=guides[2];let area=0,crossings=0;
 for(let i=0;i<xyz.length;i+=9){
  const [a,b,c]=[0,3,6].map(k=>xyz.slice(i+k,i+k+3));
  const x=(a[0]+b[0]+c[0])/3;
  assert(Math.abs((a[1]+b[1]+c[1])/3-Math.max(1,x))<1e-6);
  area+=Math.abs((b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]))/2;
  crossings+=[a,b,c].filter(p=>Math.abs(p[0]-1)<1e-6&&Math.abs(p[1]-1)<1e-6).length;
 }
 assert(Math.abs(area-2)<1e-6,'same highlight footprint');
 assert(crossings>=2,'level stone and sloping path meet on their true intersection');
});
