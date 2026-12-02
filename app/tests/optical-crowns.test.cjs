'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const path=require('node:path'),vm=require('node:vm'),zlib=require('node:zlib');
const local=path.resolve(__dirname,'..'),app=process.env.PKU_APP_ROOT||local,scene=path.join(app,'assets/runtime-v46/scene');
const manifest=JSON.parse(fs.readFileSync(path.join(scene,'relief-effective.json'))),chunks=new Map();
function data(ref,Type=Float32Array){
 if(!chunks.has(ref.chunk)){
  const spec=manifest.chunks[ref.chunk],compressed=zlib.gunzipSync(fs.readFileSync(path.join(scene,spec.file)));
  let buffer=compressed;
  if(spec.shuffle){buffer=Buffer.allocUnsafe(compressed.length);let at=0;
   for(let channel=0;channel<spec.shuffle;channel++)for(let k=channel;k<buffer.length;k+=spec.shuffle)buffer[k]=compressed[at++];}
  chunks.set(ref.chunk,buffer);
 }
 const b=chunks.get(ref.chunk);return new Type(b.buffer,b.byteOffset+ref.offset,ref.length*4/Type.BYTES_PER_ELEMENT);
}
const Y={};
for(const name of ['data','langrun-west-bank','optical-crown-data','optical-stems','optical-crowns']){
 const file='src/'+name+'.js';
 vm.runInNewContext(fs.readFileSync(path.join(fs.existsSync(path.join(local,file))?local:app,file),'utf8'),{YY:Y,atob});
}
const opt=Y.OpticalCrowns,spec=Y.OpticalCrownData;
function glMock(){
 const gl={ARRAY_BUFFER:1,ELEMENT_ARRAY_BUFFER:2,STATIC_DRAW:3,BUFFER_SIZE:4,deleted:[],vaos:[],bound:{},active:{},creates:0,
  createBuffer(){this.creates++;return this.creates===this.failCreate?null:{};},
  bindVertexArray(vao){this.active=vao;},bindBuffer(target,b){this.bound[target]=b;if(this.active&&target===2)this.active.element=b;},
  bufferData(target,v){if(target===this.failUpload)throw Error('upload failed');this.bound[target].data=v;},
  getBufferParameter(target){return this.shortSize?0:this.bound[target].data.byteLength;},
  deleteBuffer(b){this.deleted.push(b);},deleteVertexArray(v){this.vaos.push(v);}
 };return gl;
}
function engine(){return {gl:glMock(),buckets:new Map(),canvas:{width:1440,height:1000},visibilityCaches:new Map(),qualityPreset:'high'};}
function bucket(e,key){
 const b=manifest.buckets.find(x=>x.key===key),r={...manifest.meshes[b.mesh],vertexBuffer:{original:true},indexBuffer:{original:true}};
 const original=data(b.data),out={qualityKey:key,resource:r,count:b.count,data:original,materials:new Set([original[20]]),passes:new Map()};
 opt.vertices(e,r,data(r.buffer));if(r.indices)opt.indices(e,r,data(r.indices,r.indexType==='uint16'?Uint16Array:Uint32Array));
 e.buckets.set(key,out);opt.waterInstances(e,key,out);Y.OpticalStems.instances(e,key,out);return out;
}
function setup(){
 const e=engine();for(const key of Object.keys(spec.waterDraws))bucket(e,key);
 const b=bucket(e,'tree46-broad-0-light');e.preparedInstanceCount=e.buckets.size;
 const available=new Set(),s=Buffer.from(spec.sites,'base64');
 for(let i=0;i<s.length;i+=36)available.add(s.readUInt32LE(i));
 const i=Array.from({length:b.count},(_,k)=>k*28).find(i=>available.has(b.data[i+21]));assert.notEqual(i,undefined);
 const row=b.data.slice(i,i+28),state={season:1,selected:0},vp=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1000];
 const run=(changes={},target=b,source=row)=>opt.partition(e,target,{slot:0,state,vp,lodEye:[row[12],650,row[14]],...changes},{data:source,used:0},source.length/28);
 return {e,b,row,state,run};
}
test('36 physical original leaf meshes have exact source sheets and valid independent EBO ranges',()=>{
 const e=engine();assert.equal(Object.keys(spec.models).length,36);
 for(const model of Object.values(spec.models)){
  const b=bucket(e,model.key),r=b.resource,derived=r.opticalCrowns;assert(r.opticalIndexMatches);assert(derived);
  const native=data(r.buffer),codes=Buffer.from(model.levels,'base64'),cards=model.unique/4;
  for(const [tier,view] of derived.ranges.entries()){
   assert(view.vertexCount<r.vertexCount&&view.vertexCount>0);
   const first=view.vertexByteOffset/32,iv=view.indexByteOffset/2;
   let retained=0;
   for(let sheet=0;sheet<cards;sheet++)if(codes[tier*cards+sheet]){
    for(let corner=0;corner<4;corner++){
     const from=(sheet*4+corner)*8,to=(first+retained*4+corner)*8;
     for(let lane=3;lane<8;lane++)assert.equal(view.vertexBuffer.data[to+lane],native[from+lane]);
    }
    const k=iv+retained*6;assert.deepEqual(Array.from(view.indexBuffer.data.slice(k,k+6)),[0,1,2,0,2,3].map(j=>retained*4+j));retained++;
   }
   assert.equal(view.vertexCount,retained*6);
  }
 }
});
test('actual signed water shapes and roots allow only distant High ordinary primary colour',()=>{
 const {e,b,row,run,state}=setup();const derived=run();assert(derived&&derived[0].b.opticalCrown);
 assert.equal(Object.getPrototypeOf(derived[0].b),b);
 for(const stateChange of [{season:3},{firstPerson:true},{selected:row[21]},{isolate:row[21]},{explode:1},{detailLOD:false},{vegetation:false},{inspectionMask:{objectId:9}},{distantDetail:true}])assert.equal(run({state:{...state,...stateChange}}),null);
 for(const slot of [1,2,3])assert.equal(run({slot}),null);
 for(const eye of [[row[12],60,row[14]],[row[12],90,row[14]]])assert.equal(run({lodEye:eye}),null);
 assert.equal(run({vp:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,180]}),null);
 e.opticalPicking=true;assert.equal(run(),null);e.opticalPicking=false;
 e.qualityPreset='balanced';assert.equal(run(),null);e.qualityPreset='high';
 for(const index of [0,2,5,12,13,14,20,21]){const changed=row.slice();changed[index]+=.5;assert.equal(run({},b,changed),null);}
 const unregistered={...b};assert.equal(run({},unregistered),null);e.buckets.set(b.qualityKey,unregistered);
 const other=run({},unregistered)[0].b;assert.equal(Object.getPrototypeOf(other),unregistered);assert.notEqual(other,derived[0].b);
 const vao={};other.passes.set(0,{vao});e.visibilityCaches.set(0,{});opt.release(e,b.resource);
 assert.equal(e.visibilityCaches.size,0);assert.deepEqual(e.gl.vaos,[vao]);assert(b.resource.vertexBuffer.original);
});
test('water and source drift fail closed independently of unrelated changes',()=>{
 const {e,b,run}=setup();assert(run());const original=Y.CAMPUS.features;
 try{
  Y.CAMPUS.features=[...original,{properties:{kind:'building',id:'future-building'}}];assert(run());
  const wi=original.findIndex(f=>f.properties.kind==='water'),water=structuredClone(original[wi]);
  const ring=water.geometry.type==='Polygon'?water.geometry.coordinates[0]:water.geometry.coordinates[0][0];ring[0][0]+=.005;
  Y.CAMPUS.features=original.map((f,i)=>i===wi?water:f);assert.equal(run(),null);
  Y.CAMPUS.features=[...original,{...water,properties:{...water.properties,id:'future-water'}}];assert.equal(run(),null);
 }finally{Y.CAMPUS.features=original;}
 assert(run());const key='alumni-spring-water',w=e.buckets.get(key),old=w.data;
 w.data=old.slice();w.data[12]+=.02;opt.waterInstances(e,key,w);assert.equal(run(),null);
 w.data=old;opt.waterInstances(e,key,w);assert(run());
 const originalVerts=data(w.resource.buffer),replacement=originalVerts.slice();replacement[0]+=.03;
 opt.vertices(e,w.resource,replacement);assert.equal(run(),null);opt.vertices(e,w.resource,originalVerts);assert(run());
 const extra={...w};opt.waterInstances(e,'future-draw',extra);assert.equal(run(),null);
 extra.materials=new Set([1]);opt.waterInstances(e,'future-draw',extra);assert(run());
 opt.indices(e,b.resource,new Uint16Array(b.resource.vertexCount));assert.equal(run(),null);assert(b.resource.indexBuffer.original);
});
test('optional GPU resource staging leaves original buffers and preceding VAO intact on allocation and upload failures',()=>{
 const e=engine(),b=bucket(e,'tree46-broad-0-light'),r=b.resource,source=data(r.buffer);
 for(const config of [{failCreate:1},{failCreate:2},{failUpload:1},{failUpload:2},{shortSize:true}]){
  opt.release(e,r);const gl=e.gl=Object.assign(glMock(),config),native={element:r.indexBuffer};gl.active=native;
  opt.vertices(e,r,source);assert(!r.opticalCrowns);assert.equal(native.element,r.indexBuffer);
  assert(!gl.deleted.includes(r.indexBuffer)&&!gl.deleted.includes(r.vertexBuffer));
  assert.equal(gl.deleted.length,config.failCreate?1:2);
 }
 e.gl=glMock();opt.vertices(e,r,source);assert(r.opticalCrowns);
 const altered=source.slice();altered[4]+=.01;opt.vertices(e,r,altered);assert(!r.opticalCrowns);
});

test('page208 water geometry publishes both real source streams after successful page upload',()=>{
 const name='src/engine.js',source=fs.readFileSync(path.join(fs.existsSync(path.join(local,name))?local:app,name),'utf8');
 const start=source.indexOf('function releaseIndices208(p)'),end=source.indexOf('P.finishPrepared=',start);
 assert(start>=0&&end>start);
 const ordinary=[],seen=[],P={},gl=glMock(),engine={gl},Y={OpticalCrowns:{
  vertices(e,r,v){assert.equal(e,engine);assert(r.vertexBuffer);seen.push(['v',v]);},
  indices(e,r,v){assert.equal(e,engine);assert(r.indexBuffer);seen.push(['i',v]);}
 }};
 vm.runInNewContext(source.slice(start,end),{P,Y,Float32Array,Uint16Array,vertices:{call(){ordinary.push('v');}},indices:{call(){ordinary.push('i');}}});
 const member={originalIndexed208:true,uniqueVertexCount:4,vertexCount:6,pageMember208:0,pageVertexBase208:0,indexByteOffset208:0,buffer:{length:32,offset:0}};
 const page={members:[member],vertexBytes:128,indexBytes:12,indexRemaining208:1,vertexSeen:[false],indexSeen:[false]};member.page208=page;engine.meshResources=[member];
 const v=new Float32Array(32),i=Uint16Array.of(0,1,2,0,2,3);
 P.preparedVertices.call(engine,0,v);P.preparedIndices.call(engine,0,i);
 assert.deepEqual(seen,[['v',v],['i',i]]);assert.deepEqual(ordinary,[]);
 assert.throws(()=>P.preparedVertices.call(engine,0,v));assert.equal(seen.length,2);
 engine.meshResources=[{}];P.preparedVertices.call(engine,0,v);P.preparedIndices.call(engine,0,i);
 assert.deepEqual(ordinary,['v','i']);assert.equal(seen.length,2);
});

test('18 native stem EBOs preserve collars and caps and match the calibrated rim-section bytes',()=>{
 const e=engine(),hash=require('node:crypto').createHash('sha256');
 const rows=manifest.buckets.filter(b=>/^tree46-(broad|spreading|upright)-[0-5]-wood$/.test(b.key)).sort((a,b)=>a.key<b.key?-1:1);
 assert.equal(rows.length,18);let triangles=0;
 for(const source of rows){
  const r=bucket(e,source.key).resource,s=r.opticalStems;
  assert(s?.vertexReady&&s.indices);const out=s.indices.data,original=data(r.indices,Uint16Array);
  assert.equal(Object.getPrototypeOf(s.ranges[0]),r);assert.equal(s.ranges[0].vertexBuffer,r.vertexBuffer);
  assert.equal(s.ranges[0].indexBuffer,s.indices);assert.deepEqual(Array.from(out.subarray(0,750)),Array.from(original.subarray(0,750)));
  // The bark shader reads the instance's terrain-fit offsets only when the
  // vertex's encoded U exceeds .5. Every such corner uses the unchanged prefix.
  const vertices=data(r.buffer);
  for(const index of original.subarray(750,r.vertexCount))assert(vertices[8*index+6]<=.5);
  for(let j=0;j<28;j++){
   const start=750+j*42+24,native=750+j*66+48;
   assert.deepEqual(Array.from(out.subarray(start,start+18)),Array.from(original.subarray(native,native+18)));
  }
  triangles+=out.length/3;hash.update(Buffer.from(out.buffer,out.byteOffset,out.byteLength));
 }
 assert.equal(triangles,18420);assert.equal(hash.digest('hex'),'9b888c965b4ff38aa708acf9e55155eb0cfabad591f457103e307fcc767c938a');
 const willow=bucket(e,manifest.buckets.find(b=>b.key.includes('willow')&&b.key.endsWith('-wood')).key);assert(!willow.resource.opticalStems);
});

test('frontage trees stay native and every original signed stem keeps its own draw',()=>{
 const {e}=setup(),sites=new Map(),bytes=Buffer.from(spec.sites,'base64');
 for(let at=0;at<bytes.length;at+=36)sites.set(bytes.readUInt32LE(at),Array.from({length:8},(_,i)=>bytes.readFloatLE(at+4+4*i)));
 const frontage=new Set();
 for(const side of ['northeast','southeast']){
  const {trees}=JSON.parse(fs.readFileSync(path.join(local,'data',side+'-frontage-trees.json')));
  for(const tree of trees)frontage.add(tree.id);
 }
 const groups=['broad-0','broad-2','upright-0','upright-1','upright-3','upright-4','upright-5'].map(form=>bucket(e,'tree46-'+form+'-wood'));
 e.preparedInstanceCount=e.buckets.size;
 const context={slot:0,state:{season:1,selected:0},vp:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,2000],lodEye:[0,900,0]};
 const nativeFrontage=new Set(),gardenLimewash=new Set([800706,850426]);let signedCount=0,originalCount=0;
 for(const b of groups){
  assert(b.stemOwners);originalCount+=b.stemOwners.size;
  const stream={used:0,data:b.data.slice()},parts=opt.partition(e,b,context,stream,b.count);
  assert(parts);
  let at=0;
  for(const part of parts)for(let i=0;i<part.count;i++,at+=28){
   const id=stream.data[at+21],site=sites.get(id);
   const originalSite=!!site&&[12,13,14,0,2,5,8,10].every((j,k)=>stream.data[at+j]===site[k]);
   // The photographed limewashed trunks keep their native bark material.
   const painted=gardenLimewash.has(id)&&stream.data[at+22]===6;
   assert.equal(part.b!==b,originalSite&&!painted,String(id));
   if(originalSite&&!painted)signedCount++;
   if(frontage.has(id)){assert(!b.stemOwners.has(id));assert.equal(part.b,b);nativeFrontage.add(id);}
  }
  assert.equal(at,stream.data.length);
 }
 assert(signedCount>0);
 assert.equal(originalCount,625);
 if(groups.reduce((sum,b)=>sum+b.count,0)>originalCount)assert.deepEqual(nativeFrontage,frontage);

 // Exercise both bake layouts even with only one release's assets installed.
 // These two new rows precede the last existing upright-0 owner.
 const b=groups.find(b=>b.qualityKey==='tree46-upright-0-wood'),original=[];
 for(let i=0;i<b.data.length;i+=28)if(!frontage.has(b.data[i+21])&&b.data[i+21]!==839280)original.push(b.data.slice(i,i+28));
 function publish(rows){
  b.count=rows.length;b.data=new Float32Array(28*b.count);rows.forEach((row,i)=>b.data.set(row,i*28));
  Y.OpticalStems.instances(e,b.qualityKey,b);return b.stemOwners;
 }
 const owners=publish(original);assert(owners);
 const additions=[871005,871008].map(id=>{const row=original[0].slice();row[21]=id;return row;});
 const inserted=[...original.slice(0,70),...additions,...original.slice(70)];
 assert.deepEqual(publish(inserted),owners);
 assert.equal(publish([...original,...additions]),null);
 assert.equal(publish([...original.slice(0,70),additions[0],additions[0],...original.slice(70)]),null);
 const changed=inserted.slice();[changed[0],changed[1]]=[changed[1],changed[0]];
 assert.equal(publish(changed),null);assert.deepEqual(publish(original),owners);
});

test('surveyed street stems stay native without disabling the original aerial stem draw',()=>{
 const e=engine();
 for(const [form,id] of [['upright-0',839280],['upright-1',839281],['upright-2',839282],['broad-3',839283]]){
  const key='tree46-'+form+'-wood',b=bucket(e,key);
  assert(b.stemOwners);const owners=b.stemOwners;
  assert(!owners.has(id));
  const tail=b.data.slice(-28);tail[21]=id;
  const previous=b.data[b.data.length-7]===id?b.data.slice(0,-28):b.data;
  function publish(rows){
   b.data=Float32Array.from(rows);b.count=b.data.length/28;
   Y.OpticalStems.instances(e,key,b);return b.stemOwners;
  }
  assert.deepEqual(publish(previous),owners);
  assert.deepEqual(publish([...previous,...tail]),owners);
  assert.equal(publish([...previous,...tail,...tail]),null);
  tail[21]=839299;
  assert.equal(publish([...previous,...tail]),null);
 }
});

test('stems share actual signed water, original tree matrices and colour-pass protection',()=>{
 const {e}=setup(),available=new Set(),signed=Buffer.from(spec.sites,'base64');
 for(let i=0;i<signed.length;i+=36)available.add(signed.readUInt32LE(i));
 const b=bucket(e,'tree46-broad-0-wood');e.preparedInstanceCount=e.buckets.size;
 const find=signedRoot=>Array.from({length:b.count},(_,k)=>k*28).find(i=>available.has(b.data[i+21])===signedRoot);
 const i=find(true),j=find(false);assert(i!==undefined&&j!==undefined);
 const row=b.data.slice(i,i+28),protectedRow=b.data.slice(j,j+28),vp=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1000];
 const context={slot:0,state:{season:1,selected:0},vp,lodEye:[row[12],650,row[14]]};
 const run=(changes={},source=row)=>opt.partition(e,b,{...context,...changes},{used:0,data:source.slice()},source.length/28);
 assert.equal(run()[0].b.resource,b.resource.opticalStems.ranges[0]);assert.equal(run({},protectedRow),null);
 for(const slot of [1,2,3])assert.equal(run({slot}),null);
 for(const state of [{season:3},{firstPerson:true},{selected:row[21]},{isolate:row[21]},{explode:1},{detailLOD:false},{vegetation:false},{distantDetail:true},{inspectionMask:{objectId:9}}])assert.equal(run({state:{...context.state,...state}}),null);
 for(const eye of [[row[12],65,row[14]],[row[12],100,row[14]]])assert.equal(run({lodEye:eye}),null);
 assert.equal(run({vp:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,150]}),null);
 for(const k of [0,2,5,8,10,12,13,14,20,21,22]){const changed=row.slice();changed[k]+=.25;assert.equal(run({},changed),null);}
 e.opticalPicking=true;assert.equal(run(),null);e.opticalPicking=false;e.qualityPreset='medium';assert.equal(run(),null);e.qualityPreset='high';
 const other=bucket(e,'tree46-spreading-1-wood');e.preparedInstanceCount=e.buckets.size;
 const outsider=Array.from({length:other.count},(_,k)=>28*k).find(i=>available.has(other.data[i+21]));
 assert(outsider!==undefined);assert.equal(run({},other.data.slice(outsider,outsider+28)),null);
 const original=b.data;b.data=original.slice();b.data[21]=original[49];
 Y.OpticalStems.instances(e,b.qualityKey,b);assert.equal(run(),null);
 b.data=original;Y.OpticalStems.instances(e,b.qualityKey,b);assert(run());
 const w=e.buckets.get('alumni-spring-water');w.resource.opticalWaterVertices=false;assert.equal(run(),null);
});

test('stem republication, failed allocations and context recreation fall back to native buffers',()=>{
 const {e}=setup(),b=bucket(e,'tree46-broad-0-wood'),r=b.resource,gl=e.gl;
 const v=data(r.buffer),ix=data(r.indices,Uint16Array),stem=Y.OpticalStems,first=r.opticalStems.indices;
 const vao={};r.opticalStems.byBucket.set(b,[{passes:new Map([[0,{vao}]])}]);e.visibilityCaches.set(0,{});
 const wrong=v.slice();wrong[4]+=.01;opt.vertices(e,r,wrong);assert(!r.opticalStems.vertexReady);
 assert.equal(e.visibilityCaches.size,0);assert(gl.vaos.includes(vao));assert.equal(r.opticalStems.indices,first);
 opt.vertices(e,r,v);assert(r.opticalStems.vertexReady);
 for(const k of [0,750,1967,ix.length-1]){
  const changed=ix.slice();changed[k]^=1;opt.indices(e,r,changed);assert(!r.opticalStems.indices);
  assert(r.vertexBuffer.original&&r.indexBuffer.original);opt.indices(e,r,ix);assert(r.opticalStems.indices);
 }
 for(const fail of [{failCreate:1},{failUpload:2},{shortSize:true}]){
  stem.release(e,r);const fresh=e.gl=Object.assign(glMock(),fail),native={element:r.indexBuffer};fresh.bindVertexArray(native);
  opt.indices(e,r,ix);opt.vertices(e,r,v);assert(!r.opticalStems.indices);assert.equal(native.element,r.indexBuffer);
  assert(!fresh.deleted.includes(r.vertexBuffer)&&!fresh.deleted.includes(r.indexBuffer));
  assert.equal(fresh.deleted.length,fail.failCreate?0:1);
 }
 // The context-loss handler calls Engine.dispose. Restored contexts rebuild
 // resources from scratch and may receive the index bytes before the vertices.
 stem.release(e,r);assert.equal(r.opticalStems,null);const restored=e.gl=glMock();
 opt.indices(e,r,ix);assert(!r.opticalStems.vertexReady);const rebuilt=r.opticalStems.indices;assert(rebuilt&&rebuilt!==first);
 opt.vertices(e,r,v);assert(r.opticalStems.vertexReady);stem.release(e,r);assert.deepEqual(restored.deleted,[rebuilt]);assert.equal(r.opticalStems,null);
 assert(!gl.deleted.includes(r.vertexBuffer)&&!gl.deleted.includes(r.indexBuffer));
});

test('Engine disposal deletes alternate GPU objects once alongside their native resources',()=>{
 const src=fs.readFileSync(path.join(local,'src/engine.js'),'utf8');
 const start=src.indexOf(" dispose(){pickR5Publication(this,'dispose')"),end=src.indexOf(' setQualityPreset(name)',start);
 assert(start>=0&&end>start);
 const dispose=vm.runInNewContext('({'+src.slice(start,end)+'}).dispose',{Y,pickR5Publication(){}});
 const e=engine(),b=bucket(e,'tree46-broad-0-wood'),r=b.resource,s=r.opticalStems,vao={},eb=s.indices;
 s.byBucket.set(b,[{passes:new Map([[0,{vao}]])}]);
 Object.assign(e,{meshResources:[r],releaseProgramStages(){},releaseMaterialPrograms(){},disposeTarget(){},invalidateBucketIndex(){}});
 dispose.call(e);dispose.call(e);
 for(const buffer of [eb,r.indexBuffer,r.vertexBuffer])assert.equal(e.gl.deleted.filter(v=>v===buffer).length,1);
 assert.equal(e.gl.vaos.filter(v=>v===vao).length,1);assert.equal(r.opticalStems,null);
});
