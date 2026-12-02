'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(app,file),'utf8');
test('Jiayuan north planting matches the stone rims and leaves all four stairs accessible',()=>{
 const env=vm.createContext({YY:{},atob,performance,Float32Array});
 for(const name of ['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','walk-network','jiayuan-north-terrace','jiayuan-north-planting'])
  vm.runInContext(read('src/'+name+'.js'),env,{filename:name});
 const shell=read('src/app-v29.js');
 vm.runInContext(shell.slice(0,shell.indexOf('/* Time-based orbit transitions')),env);
 const Y=env.YY,model=Y.JiayuanNorthPlanting,p=Y.JiayuanNorthTerrace.point,stone=new Set(),key=(x,z)=>[x,z].map(v=>v.toFixed(4)).join('/');
 model.emit({add(name,mesh,m,c,meta){
  assert.equal(meta[1],181);assert(mesh.v.every(Number.isFinite));
  if(name.endsWith('-rim'))for(let j=0;j<mesh.v.length;j+=8)stone.add(key(mesh.v[j],mesh.v[j+2]));
 }});
 const rings=model.footprints();assert.equal(rings.length,6);
 Y.CampusTerrain.configure(JSON.parse(read('data/campus-relief.json')));
 const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:{nodes:[{},{}],edges:[{a:0,b:1,points:[p(0,-6.5),p(70,-6.5)],w:4}]},trees:[],fenceRuns:[]});
 for(const ring of rings){
  for(const [x,z] of ring)assert(stone.has(key(x,z)),'blocked boundary coincides with the stone');
  const middle=ring[0].map((v,i)=>(v+ring[2][i])/2);
  assert(walker.blocked(middle),'bed excludes pedestrians');
 }
 for(const [u,v] of [[0,-5],[9.9,-3.6],[70.78,-5.1],[76.8,-1.88]])assert(!walker.blocked(p(u,v)),'clear at stair approaches');
 const road=u=>p(u,-6.5);
 assert(walker.enterNearby(road(0)));
 for(let u=.1;u<=70;u+=.1)assert(walker.tryStep(road(u)),'lane remains continuous');
});
