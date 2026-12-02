'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const context=vm.createContext({YY:{Architecture30:{}},Float32Array});
for(const name of ['data','math','geometry','footprints','models','visibility','campus-terrain','building031-v46','shaoyuan-four-lobby'])
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'),context,{filename:name});
const Y=context.YY,entrance=Y.ShaoyuanFourLobby,owner=117,lobby=Y.Building031;
Y.CampusTerrain.configure(require('../data/campus-relief.json'));
function collector(){
 const buckets=new Map();
 return {buckets,add(key,g,m,c,meta){
  if(!buckets.has(key))buckets.set(key,{g,rows:[]});
  buckets.get(key).rows.push(...m,...Y.M.color(c),1,...meta,0,0,1,1);
 }};
}
test('the photographed curtain wall replaces the same opaque hall and preserves its roof, west return and room partition',()=>{
 const e=collector(),builder=Object.assign(Object.create(Y.Builder.prototype),{e,cache:{},origin:[0,0,0],rotation:0,id:owner,anim:0});
 lobby.render(builder,Y.CAMPUS.features.find(f=>f.properties.pickId===owner),()=>{});
 const walls=[],datum=Y.CampusTerrain.objectHeight(owner,0,0);
 const key='031-single-storey-south-lobby-box',partition='031-single-storey-south-lobby-031-lobby-plan-partition-box';
 assert(!entrance.handles(partition));assert.equal(e.buckets.get(partition).rows.length,4*28);
 for(const [k,input] of e.buckets){
  if(!entrance.handles(k))continue;
  const src=new Float32Array(input.rows),fit=entrance.fit(k,src,null,input.g);
  assert.equal(entrance.fit(k,fit.data,fit.spatial,input.g),null);
  const relief=fit.data.slice();
  for(let i=0;i<relief.length;i+=28)relief[i+13]+=datum;
  entrance.collect(k,()=>input.g,relief,Y,null,(id,tri)=>{assert.equal(id,owner);walls.push(...tri.flat());},()=>{});
  const rows=Array.from({length:fit.count},(_,i)=>fit.data.subarray(i*28,i*28+28));
  assert(rows.every(r=>r[21]===owner));
  if(k===key){
   assert.deepEqual(rows[0],src.subarray(0,28));assert.deepEqual(rows[1],src.subarray(28,56));
   assert(!rows.some(r=>Math.abs(Math.hypot(r[0],r[2])-6.8)<.001&&Math.abs(r[5]-3.1)<.001));
   assert(rows.filter(r=>r[20]===28).length>=8);
  }
 }
 const paving=[];paving.obstacles=walls;Y.CampusTerrain.registerDecks(paving);
 const blocked=(u,v)=>Y.CampusTerrain.wallHits(...lobby.world(u,v),datum+.76,datum+2.21,.22);
 for(const v of [13.65,14.45,14.85,15.25,16.55]){
  assert(!blocked(36.1,v));assert(blocked(35.60,v));
 }
 for(const u of [30.5,32.75,34.9]){
  assert(!blocked(u,17.85));assert(blocked(u,17.47));
 }
});
test('four rises, the level door landing and adjacent ramp have the same visible and walkable tops',()=>{
 const e=collector();entrance.emit(e);
 const terrain=Y.CampusTerrain,datum=terrain.objectHeight(owner,0,0),walk=[];
 for(const [key,{g,rows}] of e.buckets){
  const raised=new Float32Array(rows);
  for(let i=0;i<raised.length;i+=28)raised[i+13]+=datum;
  entrance.collect(key,()=>g,raised,Y,null,()=>{},tri=>walk.push(...tri.flat()));
 }
 terrain.registerDecks(walk);
 const floor=(u,v)=>terrain.walkFloor(...lobby.world(u,v));
 const s=[38.4,38.05,37.70,37.35,35.48].map(u=>floor(u,14.85)-datum);
 for(let i=0;i<4;i++)assert(Math.abs(s[i]-(.14+i*.13))<.002);
 assert(Math.abs(s[4]-s[3])<.001);
 const rampV=12.57,top=floor(37.35,rampV),mid=floor(41.50,rampV),toe=floor(45.57,rampV);
 assert(Math.abs(top-datum-.53)<.001&&top>mid&&mid>toe);
 assert(Math.abs(toe-floor(45.63,rampV))<.012);
 for(const u of [29,32.4,35.7,38.5,43.3,46.8]){
  for(const v of [17.31,18.5,20,21.5])assert(Number.isFinite(floor(u,v)),u+' / '+v);
 }
 const kerb=lobby.world(37,21.899);
 assert(Math.abs(terrain.walkFloor(...kerb)-terrain.height(...kerb)-.202)<.012);
 for(const [u,v] of [[28.82,21.98],[47.01,21.792]]){
  const p=lobby.world(u,v);assert(Math.abs(terrain.walkFloor(...p)-terrain.height(...p)-.12)<.01);
 }
});
