'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
function load(names){
 const env=vm.createContext({YY:{},Float32Array,performance,atob});
 for(const name of names)vm.runInContext(read('src/'+name+'.js'),env,{filename:name});
 return env;
}
test('the two teaching elevations retain independent window layouts and five north-roof upstands',()=>{
 const {YY:Y}=load(['math','geometry','teaching-court-facades']);
 const q=new Map(),collector={add(key,g,m,c,p){
  assert.ok(g.v.length>0&&g.v.length%24===0);
  assert.ok(g.v.every(Number.isFinite)&&m.every(Number.isFinite));
  if(!q.has(key))q.set(key,[]);
  q.get(key).push(p[1]);
 }};
 Y.TeachingThreeCourt.emit(collector);Y.TeachingFourCourt.emit(collector);
 assert.equal(q.get('teaching91-court-clerestory-0-glass').length,8);
 assert.deepEqual(q.get('teaching91-court-roof-upstands'),[91,91,91,91,91]);
 assert.equal(q.get('teaching90-court-north-end-0-glass').length,1);
 for(const side of ['southwest','southeast'])assert.equal(q.get('teaching91-'+side+'-step').length,4);
 assert.equal(q.get('teaching90-court-paired-sash').length,24);
 const rows=new Float32Array(28*3),bounds=new Float32Array(5*3),geometry={};
 for(let i=0;i<3;i++){
  rows[i*28+12]=321.96;rows[i*28+13]=14.865875;rows[i*28+14]=457.7567;
  rows[i*28+21]=[90,91,92][i];bounds[i*5]=i;
 }
 const fit=Y.TeachingThreeCourt.fit('v30-recessFrametrue',rows,bounds,geometry);
 assert.equal(fit.count,2);assert.equal(fit.geometry,geometry);
 assert.equal(fit.data[21],90);assert.equal(fit.data[49],92);
 assert.deepEqual([...fit.spatial],[0,0,0,0,0,2,0,0,0,0]);
 assert.equal(Y.TeachingThreeCourt.fit('v30-recessFrametrue',fit.data,fit.spatial,geometry),null);
});
const packet='assets/runtime-v46/scene/relief-walkways.json';
test('the two mapped southern entrances, both older corner thresholds and the east stair of Teaching No. 4 support return walks', {skip:!fs.existsSync(path.join(root,packet))},()=>{
 const env=load(['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','teaching-court-facades','walk-network']);
 const app=read('src/app-v29.js');vm.runInContext(app.slice(0,app.indexOf('/* Time-based orbit transitions')),env);
 const Y=env.YY,t=Y.CampusTerrain;
 t.configure(JSON.parse(read('data/campus-relief.json')));t.registerDecks(JSON.parse(read(packet)));
 const campus={network:{nodes:[{},{}],edges:[{a:0,b:1,points:[[361.6,438],[362,458]],w:3}]},trees:[],fenceRuns:[]};
 const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,campus);
 // Three north approaches stop at the built annex. Keep the public strip and east walk open.
 for(const [x,faceZ] of [[342,421.03],[349,420.51],[352.30,420.27]]){
  walker.position=[x,417];walker.supportPoint=null;
  for(let z=417.04;z<faceZ+.4;z+=.04)if(!walker.tryStep([x,z]))break;
  assert.ok(walker.position[1]>=faceZ-.34&&walker.position[1]<faceZ, 'stop just outside the stone face');
  assert.ok(walker.snapBlocked([x,faceZ+.4]), 'a road snap cannot place a visitor inside the low wing');
 }
 for(const [a,b] of [[[341,419.3],[359,419.3]],[[358,417],[358,430]]]){
  walker.position=a;walker.supportPoint=null;
  const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.1);
  for(let k=1;k<=n;k++)assert.ok(walker.tryStep(a.map((v,j)=>v+(b[j]-v)*k/n)), 'adjacent footway stays open');
 }

 for(const [owner,start,through,expected] of [
  [90,[361.60,436.93],[356.35,437.32],[.1201,.2401,.3602]],
  [91,[362,458.52],[353.68,458.83],[.12]],
  [91,[351.32,454.2],[351.42,456.65],[.12]],
  [91,[300.31,491.70],[299.75,483.57],[.413,.533,.653,.773]],
  [91,[348.32,489.10],[347.68,480.48],[.295,.415,.535,.655]]
 ]){
  assert.ok(t.hasCourt(owner));const heights=[],visited=[start],datum=t.objectHeight(owner,...through);
  walker.position=start;walker.supportPoint=null;
  const count=Math.ceil(Math.hypot(through[0]-start[0],through[1]-start[1])/.035);
  for(let i=1;i<=count;i++){
   const q=start.map((x,j)=>x+(through[j]-x)*i/count);
   if(!walker.tryStep(q))break;
   visited.push(q);heights.push(walker.supportHeight()-datum);
  }
  for(const level of expected)assert.ok(heights.some(v=>Math.abs(v-level)<.002),owner+' actual floor '+level);
  assert.ok(Math.abs(heights.at(-1)-expected.at(-1))<.002);
  assert.ok(!walker.allowed(through)||!walker.canStand(through),'closed entrance');
  for(const q of visited.slice(0,-1).reverse())assert.ok(walker.tryStep(q),'return across the same landing');
 }
});

test('Teaching No. 3 southwest steps share a level turn with the railed southern ramp', {skip:!fs.existsSync(path.join(root,packet))},()=>{
 const env=load(['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','walk-network']);
 const app=read('src/app-v29.js');vm.runInContext(app.slice(0,app.indexOf('/* Time-based orbit transitions')),env);
 const Y=env.YY,t=Y.CampusTerrain;
 t.configure(JSON.parse(read('data/campus-relief.json')));t.registerDecks(JSON.parse(read(packet)));
 const stair=[299.904,485.654],head=[299.819,484.355],turn=[301.903,484.188],tip=[302.125,487.608],street=[302.19,488.61];
 const campus={network:{nodes:[{},{}],edges:[{a:0,b:1,points:[head,turn,tip],w:2}]},trees:[],fenceRuns:[]};
 const w=Y.WalkNetwork.createWalker(Y.CAMPUS,campus),datum=t.objectHeight(91,...head);
 function takeRoute(points){
  w.position=points[0];w.supportPoint=null;
  const ys=[w.supportFloor()];
  for(let j=1;j<points.length;j++){
   const a=points[j-1],b=points[j],dx=b[0]-a[0],dz=b[1]-a[1],n=Math.ceil(Math.hypot(dx,dz)/.03);
   for(let i=1;i<=n;i++){
    if(!w.tryStep([a[0]+dx*i/n,a[1]+dz*i/n]))return {ok:false,ys};
    ys.push(w.supportFloor());
   }
  }
  return {ok:true,ys};
 }
 for(const p of [[street,tip,turn,head,stair],[stair,head,turn,tip,street]])assert.ok(takeRoute(p).ok);
 const landing=takeRoute([head,turn]),ramp=takeRoute([turn,tip]);
 assert.ok(landing.ys.every(y=>Math.abs(y-datum-.773)<.002));
 assert.ok(ramp.ys.at(-1)<datum+.32);
 assert.ok(ramp.ys.every((y,i)=>!i||y<=ramp.ys[i-1]+.003&&ramp.ys[i-1]-y<.025),'continuous descent');
 assert.ok(!takeRoute([[302.012,486.015],[300.535,486.112]]).ok,'rail stops a sideways crossing');
 assert.ok(!takeRoute([[302.929,484.402],[301.831,484.474]]).ok,'solid ramp side stops a low approach');
});
