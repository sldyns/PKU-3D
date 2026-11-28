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
 const env=load(['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','walk-network']);
 const app=read('src/app-v29.js');vm.runInContext(app.slice(0,app.indexOf('/* Time-based orbit transitions')),env);
 const Y=env.YY,t=Y.CampusTerrain;
 t.configure(JSON.parse(read('data/campus-relief.json')));t.registerDecks(JSON.parse(read(packet)));
 const campus={network:{nodes:[{},{}],edges:[{a:0,b:1,points:[[361.6,438],[362,458]],w:3}]},trees:[],fenceRuns:[]};
 const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,campus);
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
