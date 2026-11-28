'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(app,file),'utf8');
const packet='assets/runtime-v46/scene/relief-walkways.json';

test('Jiayuan’s dressed plaza carries the feet and its leaf dividers block the body',{skip:!fs.existsSync(path.join(app,packet))},()=>{
 const env=vm.createContext({YY:{},atob,performance,Float32Array});
 for(const name of ['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','walk-network']){
  vm.runInContext(read('src/'+name+'.js'),env,{filename:name});
 }
 const shell=read('src/app-v29.js');
 vm.runInContext(shell.slice(0,shell.indexOf('/* Time-based orbit transitions')),env);
 const Y=env.YY,t=Y.CampusTerrain;
 t.configure(JSON.parse(read('data/campus-relief.json')));t.registerDecks(JSON.parse(read(packet)));
 const campus={network:{nodes:[{},{}],edges:[{a:0,b:1,points:[[-192,601],[-190,601]],w:3}]},trees:[],fenceRuns:[]};
 const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,campus);
 const plaza=(u,v)=>[-191.668+u*.999594+v*.028494,585.084-u*.028494+v*.999594];
 for(const u of [-3.6,0,7]){
  const start=plaza(u,16.4),visited=[start];
  assert(walker.enterNearby(start));assert(Math.hypot(...start.map((x,i)=>x-walker.position[i]))<.01);
  for(let d=16.35;d>.65;d-=.05){
   const p=plaza(u,d);assert(walker.tryStep(p),'visitor can approach the south doors '+u+' '+d);
   if(d>2.4&&d<12.6){
    const stone=t.walkFloor(...p);assert(stone!=null,'rendered stone is also in the paving packet');
    assert(Math.abs(stone-walker.supportHeight())<.002,'recessed porch uses the same stone as the open plaza');
   }
   visited.push(p);
  }
  for(const q of visited.slice(0,-1).reverse())assert(walker.tryStep(q));
 }
 // Approach one broad leaf, one fan, and the relocated plane leaf from the open side.
 for(const [x,z] of [[-205.56,588.31],[-205.07,589.99],[-203.40,595.31]]){
  const first=[x+2.15,z];assert(walker.enterNearby(first));
  const visited=[first];let stopped=false;
  for(let dx=2.1;dx>=0;dx-=.05){
   const p=[x+dx,z];if(!walker.tryStep(p)){stopped=true;break;}
   visited.push(p);
   const stone=t.walkFloor(...p);assert(stone!=null&&Math.abs(stone-walker.supportHeight())<.002,'leaf is not a step');
  }
  assert(stopped&&visited.length>8,'leaf wall stops contact from the aisle');
  for(const q of visited.slice(0,-1).reverse())assert(walker.tryStep(q));
 }
});
