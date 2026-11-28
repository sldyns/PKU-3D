'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const packet='assets/runtime-v46/scene/relief-walkways.json';

test('Changchun east and both Yannan vestibules support their exterior treads and stop at the doors',{skip:!fs.existsSync(path.join(root,packet))},()=>{
 const env=vm.createContext({YY:{},performance,Float32Array,atob});
 for(const name of ['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','walk-network'])
  vm.runInContext(read('src/'+name+'.js'),env,{filename:name});
 const code=read('src/app-v29.js');
 vm.runInContext(code.slice(0,code.indexOf('/* Time-based orbit transitions')),env);
 const Y=env.YY,t=Y.CampusTerrain;
 t.configure(JSON.parse(read('data/campus-relief.json')));t.registerDecks(JSON.parse(read(packet)));
 const campus={network:{nodes:[{},{}],edges:[{a:0,b:1,points:[[0,290],[0,291]],w:2}]},fenceRuns:[],trees:[]};
 const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,campus);
 const buildings=[
  {id:854,origin:[-526.617,-112.489],r:Math.atan2(-68.641,7.507),u:21.60,treads:[[-3.20,.15],[-2.52,.30],[-1.11,.45]]},
  {id:196,origin:[-5.731,297.939],r:Math.atan2(.911,30.925),u:5.35,treads:[[-3.61,.15],[-3.27,.30],[-2.93,.45]]}
 ];
 for(const {id,origin:[x,z],r,u,treads} of buildings){
  const at=(v,offset)=>[x+(u+offset)*Math.cos(r)+v*Math.sin(r),z-(u+offset)*Math.sin(r)+v*Math.cos(r)];
  const datum=t.objectHeight(id,x,z);
  for(const lateral of [-.85,0,.85]){
   const p=at(-7,lateral),q=at(0,lateral);
   assert(walker.enterNearby(p,Math.atan2(q[0]-p[0],p[1]-q[1])));
   assert(Math.hypot(walker.position[0]-p[0],walker.position[1]-p[1])<.01);
   let lastV=-7,visited=[p],seen=0;
   for(let cm=-697;cm<=0;cm+=3){
    const v=cm/100,pt=at(v,lateral);if(!walker.tryStep(pt))break;
    lastV=v;visited.push(pt);
    for(const [station,h] of treads)if(Math.abs(station-v)<.0151){
     assert(Math.abs(walker.supportHeight()-datum-h)<.002,id+' landed on rendered tread');seen++;
    }
   }
   const centralPier=id===196&&lateral===0;
   assert.equal(seen,centralPier?2:3);
   const door=id===854?0:centralPier?-2.925:-2.595;
   assert(door-lastV>.19&&door-lastV<.34,id+' stops on the outside');
   for(let i=visited.length-2;i>=0;i--)assert(walker.tryStep(visited[i]),id+' returns along the same treads');
  }
 }
 // Three pairs of closed leaves face the east forecourt. The centre and the
 // two flanking pairs have separate physical panes in the shared mesh.
 const middle=[27.751,310.928],out=[.998696,-.051053];
 const eastPoint=(distance,across)=>[middle[0]+distance*out[0]-across*out[1],middle[1]+distance*out[1]+across*out[0]];
 const eastDatum=t.objectHeight(196,...middle);
 for(const across of [-3.283,0,3.283]){
  const origin=eastPoint(4,across);
  assert(walker.enterNearby(origin,Math.atan2(-out[0],out[1])));
  assert(Math.hypot(walker.position[0]-origin[0],walker.position[1]-origin[1])<.01);
  const visited=[origin];let last=4,seen=0;
  for(let cm=397;cm>=-25;cm-=3){
   const distance=cm/100,pt=eastPoint(distance,across);
   if(!walker.tryStep(pt))break;
   visited.push(pt);last=distance;
   for(const [station,h] of [[1.03,.15],[.67,.30],[.34,.45]]){
    if(Math.abs(distance-station)<.014){
     assert(Math.abs(walker.supportHeight()-eastDatum-h)<.002,'east visible tread at '+station);seen++;
    }
   }
  }
  assert.equal(seen,3);
  assert(last>.19&&last<.26,'east glass blocks the exterior walking capsule');
  for(let i=visited.length-2;i>=0;i--)assert(walker.tryStep(visited[i]),'return from east glass');
 }

});
