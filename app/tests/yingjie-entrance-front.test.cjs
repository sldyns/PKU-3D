'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {APP,load,capture}=require('./campus338-model-helper.cjs');
const entry=require('../tools/yingjie-entrance-walk.cjs');
const state=load(),Y=state.Y,scene=capture(state,184);
const context=vm.createContext({YY:Y,Float32Array,atob,performance});
const read=file=>fs.readFileSync(path.join(APP,file),'utf8');
for(const name of ['visibility','campus-terrain','walk-network','yingjie-entrance-front'])vm.runInContext(read('src/'+name+'.js'),context);
const viewer=read('src/app-v29.js');
vm.runInContext(viewer.slice(0,viewer.indexOf('/* Time-based orbit transitions')),context);
const terrain=Y.CampusTerrain,model=Y.YingjieEntranceFront;
terrain.configure(JSON.parse(read('data/campus-relief.json')));
const components=new Map();
model.emit({add(k,g,m,c,p){assert.equal(p[1],184);components.set(k,{k,v:g.v,m,p});}});
const frame=components.get('yingjie-front-doors').m;
const point=(x,z)=>{const p=Y.M.apply(frame,[x,0,z,1]);return[p[0],p[2]];};
const floors=[],walls=[];
for(const {k,v,m,p} of [...scene.out,...components.values()]){
 const row=new Float32Array(28);row.set(m);row.set(p,20);
 const surface=terrain.warp(k,{v});
 if(!surface)row[13]+=terrain.objectHeight(184,m[12],m[14]);
 entry.collect(k,()=>surface||{v},row,Y,(id,t)=>floors.push(...t.flat()),(id,t)=>walls.push(...t.flat()),()=>{});
}
floors.crossingEnd=0;
floors.buildingPorches=[model.walkArea];floors.obstacles=walls;
const road=Y.CAMPUS.features.find(f=>f.properties.pickId===755);
const gradedPath=terrain.warp('footpaths-pond-ground-cut-6',Y.Geo.ribbon(road.geometry.coordinates,road.properties.width,.12)).v;
const pathFloor=[];
for(let i=0;i<gradedPath.length;i+=8)pathFloor.push(...gradedPath.subarray(i,i+3));
floors.unshift(...pathFloor);floors.courts=[[184,pathFloor.length/3,floors.length/3]];
floors.fittedPathSources=[road.properties.id];
terrain.registerDecks(floors);
const network={nodes:[],edges:[]};
function walker(){return Y.WalkNetwork.createWalker(Y.CAMPUS,{network});}
function move(w,x,from,to){
 const steps=Math.ceil(Math.abs(to-from)/.01),levels=new Set();
 for(let i=1;i<=steps;i++){
  const z=from+(to-from)*i/steps;
  if(!w.tryStep(point(x,z)))return {stop:z,levels};
  levels.add(Math.round((w.supportFloor()-terrain.objectHeight(184,...point(x,z)))*100));
 }
 return {levels};
}
test('only the central bay of the native entrance body is recessed and its neighbours survive',()=>{
 const original=scene.out.find(o=>o.k==='v19-entrance-body'),g={v:original.v};
 const rows=new Float32Array(56);rows.set(original.m);rows[21]=184;rows.set(original.m,28);rows[49]=25;
 const fit=model.fit(original.k,rows,Y.Visibility.prepare(rows,g),g);
 assert.equal(fit.count,4);assert.deepEqual(Array.from(fit.data.slice(84)),Array.from(rows.slice(28)));
 const lengths=[0,28,56].map(i=>Math.hypot(fit.data[i],fit.data[i+2]));
 assert(Math.abs(lengths[1]-18.33)<.001);assert(Math.abs(lengths.reduce((a,b)=>a+b)-47)<.001);
 assert(Math.abs(Math.hypot(fit.data[36],fit.data[38])-13.05)<.001);
 for(const key of ['v19-lobby-glass','v19-lobby-mullion'])assert.equal(model.fit(key,rows,null,g).count,1);
 assert.equal(model.handles('academic-entrance-yingjie-silver'),false);
 const glass=components.get('yingjie-front-mirror'),door=components.get('yingjie-front-doors');
 assert(door.v[2]<glass.v[2]-.5);assert(door.v[1]<glass.v[1]);assert(door.v[5]>.99);
 assert([...components.values()].every(p=>p.v.every(Number.isFinite)));
});
test('three approaches cross the open forecourt, use four tread heights, stop at the glazing and return',()=>{
 for(const x of [-6.11,0,6.11]){
  const w=walker();w.position=point(x,17);w.supportPoint=null;
  const inward=move(w,x,17,-.12);
  assert.equal(inward.stop,undefined,'approach '+x+' blocked at '+inward.stop);
  for(const cm of [34,44,54,64])assert(inward.levels.has(cm),'missing tread '+cm);
  const {stop}=move(w,x,-.12,-1);
  assert(stop>-.38&&stop<-.12,'must hit the closed door at capsule distance, station '+stop);
  const z=(w.position[0]-frame[12])*frame[8]+(w.position[1]-frame[14])*frame[10];
  assert.equal(move(w,x,z,17).stop,undefined);
 }
});
test('the back of the closed foyer stays sealed, and the two planted beds obstruct a capsule',()=>{
 const w=walker();assert(!w.allowed(point(0,-.78)));
 for(const x of [-19.74,19.74]){
  const p=point(x,4.70),y=terrain.objectHeight(184,...p);
  assert(!w.canStand(p)||terrain.wallHits(...point(x,7.13),y+.23,y+1.68,.22));
 }
});

test('the apron meets the original slab and the sloping ground across its full width',()=>{
 const anchor=terrain.objectHeight(184,...point(0,0));
 for(let x=-23.4;x<=23.4;x+=.25){
  const p=point(x,15.999);
  const top=terrain.courtFloor(184,...p),expected=terrain.height(...p)+.02;
  assert.ok(Number.isFinite(top)&&Math.abs(top-expected)<.001,'outer contact at '+x);
  const inner=terrain.courtFloor(184,...point(x,13.549));
  assert.ok(Math.abs(inner-anchor-.315)<.001,'keep the native slab at '+x);
 }
 for(const x of [-22,0,22]){
  const w=walker();w.position=point(x,16.1);w.supportPoint=null;
  let prev=w.supportFloor();
  for(const z of [16.05,15.995,15.95,15.995,16.05,16.1]){
   assert.ok(w.tryStep(point(x,z)));const next=w.supportFloor();
   assert.ok(Math.abs(next-prev)<.015,'unexpected step at '+x+', '+z);prev=next;
  }
 }
});

test('the original path descends before the plaza, the soil stops under its end and lateral travel is continuous',()=>{
 function top(mesh,x,z){
  let y=-Infinity;
  for(let i=0;i<mesh.length;i+=24){
   const ax=mesh[i],ay=mesh[i+1],az=mesh[i+2],bx=mesh[i+8]-ax,bz=mesh[i+10]-az,cx=mesh[i+16]-ax,cz=mesh[i+18]-az;
   const det=bx*cz-bz*cx;if(det>=-1e-8)continue;
   const dx=x-ax,dz=z-az,b=(dx*cz-dz*cx)/det,c=(bx*dz-bz*dx)/det;
   if(b>=-1e-6&&c>=-1e-6&&b+c<=1.000001)y=Math.max(y,ay+b*(mesh[i+9]-ay)+c*(mesh[i+17]-ay));
  }
  return y;
 }
 const corners=[[-10,12],[-10,24],[1,24],[1,12]].map(p=>{const [x,z]=point(...p);return [x,.02,z];});
 const soil=terrain.warp('campus-land-pond-ground-cut-2',new Y.Geo.Geometry().quad(...corners)).v;
 for(const z of [16.03,16.5,17,18,19.25,21.25,22]){
  const p=point(-4.16,z),path=top(gradedPath,...p),blend=Math.max(0,Math.min(1,(z-17.25)/4));
  assert.ok(Math.abs(path-terrain.height(...p)-.02-.10*blend)<.001,'height of the original path at '+z);
  if(z<21.24)assert.equal(top(soil,...p),-Infinity,'clear the overlapping soil');
  assert.ok(Number.isFinite(top(soil,...point(-6,z))),'retain the soil beside the path');
 }
 assert.equal(top(gradedPath,...point(-4.16,15.97)),-Infinity,'original road terminates at the apron edge');
 for(const z of [17,16.01,15.99,15.5,15,14.5,14,13.6,13.54]){
  const w=walker();w.position=point(-7,z);w.supportPoint=null;
  for(const [start,end] of [[-7,-1],[-1,-7]]){
   let previous=w.supportFloor();
   for(let j=1;j<=300;j++){
    const p=point(start+(end-start)*j/300,z);assert.ok(w.tryStep(p),'clear lateral travel');
    const y=w.supportFloor();assert.ok(Math.abs(y-previous)<.002,'vertical ledge at '+[z,j]);previous=y;
   }
  }
 }
});
