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
 row[13]+=terrain.objectHeight(184,m[12],m[14]);
 entry.collect(k,()=>({v}),row,Y,(id,t)=>floors.push(...t.flat()),(id,t)=>walls.push(...t.flat()),()=>{});
}
floors.crossingEnd=0;floors.courts=[[184,0,floors.length/3]];
floors.buildingPorches=[model.walkArea];floors.obstacles=walls;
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
