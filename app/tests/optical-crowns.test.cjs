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
for(const name of ['data','optical-crown-data','optical-crowns']){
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
 e.buckets.set(key,out);opt.waterInstances(e,key,out);return out;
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
