'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const context=vm.createContext({YY:{},performance,Float32Array,Uint32Array,Map,Set});
for(const file of ['math.js','visibility.js','engine.js']){
 const source=path.join(__dirname,'../src',file);
 vm.runInContext(fs.readFileSync(source,'utf8'),context,{filename:file});
}
const P=context.YY.Engine.prototype;

function fixture(quality='high'){
 const owner={},events=[],deleted=new Set(),engine=Object.create(P);
 let bound=null,buffer=null,serial=0;
 const gl=new Proxy({
  createBuffer(){return {owner};},
  createVertexArray(){return {owner,id:++serial,instance:null};},
  bindVertexArray(vao){if(vao){assert.equal(vao.owner,owner);assert(!deleted.has(vao));}bound=vao;},
  bindBuffer(_,next){buffer=next;},
  vertexAttribPointer(a,size,type,norm,stride,offset){if(a===3){bound.instance=buffer;bound.offset=offset;}},
  bufferData(_,size){buffer.bytes=size;},
  bufferSubData(_,offset,data,first,n){buffer.values=data.slice(first,first+n);},
  drawArraysInstanced(_,first,n,count){
   assert(bound?.instance);const word=bound.offset/4;
   events.push([first,n,count,bound.instance.values[word]]);
  },
  deleteVertexArray(vao){if(vao){assert.equal(vao.owner,owner);deleted.add(vao);}},
 },{get:(o,k)=>k in o?o[k]:typeof k==='string'&&k===k.toUpperCase()?k:()=>{}});
 const state={season:1,staticInstanceBindings:false,bucketSpatialIndex:false,specializedFoliage:false,specializedCeramic:false,
  specializedOrdinary:false,specializedGround:false,specializedWater:false,primaryDepth:false,skyAfterOpaque:false};
 const buckets=[1,2,3].map(id=>({count:1,passes:new Map(),vertexCount:3,resource:{vertexBuffer:{owner}},data:new Float32Array(28),plantSeasons:id===2?1:0}));
 Object.assign(engine,{gl,state,qualityPreset:quality,stats:{instanceUploadBytes:0,visibilityBuilds:0},buckets:new Map(buckets.map((b,i)=>[i,b])),
  visibilityCaches:new Map(),main:{p:'main'},shadowTarget:{},reflectTarget:{},camera:{eye:[0,100,0]},stateUniforms(){},sampler(){},
  scheduleHighVisibilityBatch(){},visiblePlanContext(vp){return {key:vp,state};},
  *buildVisiblePlan(c,stream){
   stream.used=84;const items=buckets.map((b,i)=>{stream.data[i*28]=i+11;return {b,record:{offset:i*28,count:1}};});
   return {stream,items,drawItems:items,drawClearStart:3,submitted:3,triangles:3,culled:0};
  }});
 return {engine,buckets,events,deleted};
}
test('High binds only surviving records on the first colour pass and preserves repeated draws',()=>{
 for(const slot of [0,3]){
  const {engine:e,events}=fixture(),vp=[1];
  const plan=e.visibleScene(vp,slot,true);
  assert.ok(plan.pendingDrawBindings);assert(plan.drawItems.every(i=>!i.record.vao));
  e.draw(e.main,vp,[0,100,0],slot);e.draw(e.main,vp,[0,100,0],slot);
  assert.deepEqual(events,[[0,3,1,11],[0,3,1,13],[0,3,1,11],[0,3,1,13]]);
  assert.equal(plan.drawItems[1].record.vao,undefined);
  assert.equal(e.visibleScene(vp,slot),plan);
  assert(plan.drawItems.every(i=>i.record.vao));assert(!plan.pendingDrawBindings);
 }
});
test('picking materializes an eager main plan and lower tiers and shadows retain immediate VAOs',()=>{
 const {engine:e}=fixture(),vp=[2],plan=e.visibleScene(vp,0,true);
 e.draw({p:'pick'},vp,[0,100,0],1);
 assert(plan.drawItems.every(i=>i.record.vao));assert(!plan.pendingDrawBindings);
 for(const [quality,slot] of [['high',2],['medium',0],['low',3]]){
  const {engine}=fixture(quality),p=engine.visibleScene(vp,slot,true);
  assert(p.drawItems.every(i=>i.record.vao));assert(!p.pendingDrawBindings);
 }
});
test('unmaterialized plans allocate no VAOs and restored engines build bindings on the new context',()=>{
 const vp=[3],a=fixture(),b=fixture();
 const p=a.engine.visibleScene(vp,0,true);
 a.engine.draw(a.engine.main,vp,[0,100,0],0);
 const old=p.drawItems.filter(i=>i.record.vao).map(i=>i.record.vao);
 assert.equal(old.length,2);a.engine.dispose();assert(old.every(v=>a.deleted.has(v)));
 const restored=b.engine.visibleScene(vp,0,true);
 b.engine.draw(b.engine.main,vp,[0,100,0],0);
 assert.equal(restored.drawItems[1].record.vao,undefined);
 assert(restored.drawItems.filter(i=>i.record.vao).every(i=>!old.includes(i.record.vao)));
 assert.deepEqual(a.events,b.events);
});
