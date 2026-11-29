'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const scope=vm.createContext({YY:{},Float32Array,Map,Set,console});
for(const file of ['math','visibility','quality-lod','engine'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',file+'.js'),'utf8'),scope);
const {M,QualityLOD,Engine}=scope.YY,distant=QualityLOD.distant;
function sample(){
 const e=Object.assign(Object.create(Engine.prototype),{qualityPreset:'high',buckets:new Map(),canvas:{width:1000,height:1000,clientHeight:1000},reflectTarget:{w:500,h:500},qualityHistory:new Map(),visibilityCaches:new Map()});
 const depths=[45,180,500,500];
 for(const name of ['wood','shade','light']){
  const mesh=vertexCount=>({vertexCount,vertexBuffer:{},distantTreeBounds:{waterLocalBox:[0,3,0,1,3,1],rootWeight:1}});
  const key='tree46-broad-0-'+name,data=new Float32Array(28*depths.length),spatial=new Float32Array(5*depths.length);
  for(let n=0;n<depths.length;n++){
   const i=n*28;data[i]=data[i+5]=data[i+10]=data[i+15]=1;data[i+14]=-depths[n];data[i+20]=name==='wood'?6:45;data[i+21]=800010+n;data[i+22]=name==='wood'?0:1;
   spatial.set([0,3,-depths[n],16,0],n*5);
  }
  const b={qualityKey:key,qualityRole:'tree',data,spatial,resource:mesh(600),count:depths.length,vertexCount:600,passes:new Map()};
  QualityLOD.attach(b,[mesh(300),mesh(150)]);e.buckets.set(key,b);
 }
 const b=e.buckets.values().next().value,state={distantDetail:true,season:1,isolate:0,selected:800013,routeEdges:new Set(),vegetation:true,explode:0};
 const c={state,slot:0,lodEye:[0,0,0],vp:M.perspective(.9,1,.15,6500)};
 function select(context=c,bucket=b){
  const setup=distant.prepare(e,bucket,context),stream={used:28,data:new Float32Array(bucket.data.length+28)};stream.data.set(bucket.data,28);
  return {setup,parts:setup&&distant.partition(e,bucket,context,stream,bucket.count,setup),data:stream.data};
 }
 return {e,b,c,select};
}
test('distant High keeps near and selected trees intact; stable stream partition uses the two native meshes',()=>{
 const {b,e,select}=sample(),{setup,parts,data}=select();
 assert.deepEqual(Array.from(parts,p=>p.count),[2,1,1]);
 assert.deepEqual(Array.from(parts,p=>p.b.vertexCount),[600,300,150]);
 assert.deepEqual(Array.from({length:4},(_,n)=>data[28*(n+1)+21]),[800010,800013,800011,800012]);
 for(let n=0;n<4;n++){const i=(n+1)*28,j=(data[i+21]-800010)*28;assert.deepEqual(data.slice(i,i+28),b.data.slice(j,j+28));}
 assert.equal(e.qualityHistory.size,0);assert.equal(setup.views[1].passes,b.lodViews[1].passes);
 assert.equal(setup.views[1].resource.vertexBuffer,b.lodViews[1].resource.vertexBuffer);
 assert.equal(b.lodViews[1].resource.waterLocalBox,undefined);
 assert.equal(setup.views[1].worldRanges,null);assert.equal(setup.views[1].rangeAccept,null);
});
test('distant High uses the actual reflection target and preserves the original shadow, focus, selection and other quality paths',()=>{
 const {e,c,b,select}=sample();
 const mirror=select({...c,slot:3});assert.deepEqual(Array.from(mirror.parts,p=>p.count),[2,2]);assert.equal(mirror.setup.w,500);
 for(const slot of [1,2])assert.equal(select({...c,slot}).setup,null);
 for(const [key,value]of Object.entries({distantDetail:false,isolate:800011,explode:1,detailLOD:false,vegetation:false}))assert.equal(select({...c,state:{...c.state,[key]:value}}).setup,null);
 for(const value of [undefined,null,'true',1])assert.equal(select({...c,state:{...c.state,distantDetail:value}}).setup,null);
 for(const preset of ['low','medium']){e.qualityPreset=preset;assert.equal(select().setup,null);}
 e.qualityPreset='high';
 assert.equal(distant.prepare(e,{...b,qualityKey:'tree46-willow-0-wood'},c),null);
 assert.equal(distant.prepare(e,{...b,qualityKey:'tree46-spreading-6-wood'},c),null);
 assert.equal(distant.prepare(e,{...b,qualityKey:'roof-course'},c),null);
});
test('incomplete meshes, unbounded alternate branches and unmatched site-corrected transforms keep their original geometry',()=>{
 const {e,b,c,select}=sample(),far=b.lodViews[2].resource;
 far.indexType='uint16';assert.equal(select().setup,null);far.indexBuffer={};
 far.distantTreeBounds.waterLocalBox=[0,3,0,30,3,1];assert.equal(select().setup,null);
 Engine.prototype.resetDistantTrees.call(e);far.distantTreeBounds.waterLocalBox=[0,3,0,1,3,1];
 const sibling=e.buckets.get('tree46-broad-0-shade');sibling.data[2*28+12]=2;
 assert.deepEqual(Array.from(select().parts,p=>p.count),[3,1]);
 const selected=select({...c,state:{...c.state,selected:800011}});assert.equal(selected.parts[0].count,3);
 e.distantTreeActive=true;e.visibilityCaches.set(0,1).set(2,2).set(3,3);e.cancelInitialVisibility=()=>{};
 e.resetDistantTrees();assert.equal(e.distantTreeHistory,null);assert.deepEqual([...e.visibilityCaches.keys()],[2]);assert.equal(e.lastReflection,-1);
});
test('visibility cache distinguishes the optional mode only for the High main and mirror plans',()=>{
 const {e,c}=sample(),camera={eye:c.lodEye,target:[0,0,-100]};
 const key=(slot,enabled)=>e.visiblePlanContext(c.vp,slot,{...c.state,distantDetail:enabled},camera,{scissor:null,footprintPlanes:null,refVP:c.vp,mainVP:c.vp,waterLevel:.5,target:{w:500,h:500}}).key;
 for(const slot of [0,3]){assert.notEqual(key(slot,false),key(slot,true));assert.equal(key(slot,false),key(slot,undefined));}
 assert.equal(key(2,false),key(2,true));e.qualityPreset='medium';assert.equal(key(0,false),key(0,true));
});
