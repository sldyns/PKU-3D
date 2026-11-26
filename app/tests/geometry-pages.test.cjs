'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const context=vm.createContext({YY:{},Float32Array,Uint32Array,Uint16Array,Uint8Array,performance});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/engine.js'),'utf8'),context);
function fixture(meshes){
 const e=Object.create(context.YY.Engine.prototype),bound=new Map(),stored=new Map(),retired=[],vaos=[],ready=[];
 const gl={ARRAY_BUFFER:1,ELEMENT_ARRAY_BUFFER:2,STATIC_DRAW:3,BUFFER_SIZE:4,createBuffer(){return {};},bindVertexArray(){},
  bindBuffer(target,buffer){bound.set(target,buffer);},bufferData(target,view){stored.set(bound.get(target),typeof view==='number'?new Uint8Array(view):new Uint8Array(view.buffer,view.byteOffset,view.byteLength).slice());},
  bufferSubData(target,offset,view){stored.get(bound.get(target)).set(view,offset);},
  getBufferParameter(target){return stored.get(bound.get(target)).length;},deleteBuffer(b){retired.push(b);},deleteVertexArray(v){vaos.push(v);}};
 Object.assign(e,{gl,stats:{},meshResources:meshes,buckets:new Map(),visibilityCaches:new Map(),preparedVertexPublished(m){ready.push(m);}});
 const records=meshes.map((mesh,index)=>({index,mesh}));return {e,gl,records,stored,retired,vaos,ready};
}
function raw(n){const bytes=new Uint8Array(n);for(let i=0;i<n;i++)bytes[i]=(i*31+5)%256;return bytes;}
test('verified vertex slices retain their local origin, exact bytes and individual publication',()=>{
 const a={buffer:{offset:12,length:8}},b={buffer:{offset:52,length:16}},bytes=raw(128),{e,records,stored,ready}=fixture([a,b]);
 assert.equal(e.publishGeometryPage(records,0,bytes.buffer,false),2);assert.equal(a.vertexBuffer,b.vertexBuffer);
 assert.deepEqual(ready,[a,b]);assert.deepEqual([a.vertexByteOffset,b.vertexByteOffset],[0,40]);
 assert.deepEqual(stored.get(b.vertexBuffer),bytes.slice(12,116));assert.equal(a.vertexPage.users,2);
 assert.equal(e.stats.geometryPages.largestUpload,104);
});
test('uint16 and uint32 element slices preserve units, local indices and four-byte-aligned storage',()=>{
 const a={indices:{offset:6,length:2},vertexCount:4,indexType:'uint16'},b={indices:{offset:16,length:3},vertexCount:3,indexType:'uint32'},bytes=raw(32),{e,records,stored}=fixture([a,b]);
 assert.equal(e.publishGeometryPage(records,0,bytes.buffer,true),2);assert.equal(a.indexBuffer,b.indexBuffer);
 assert.deepEqual([a.indexByteOffset,b.indexByteOffset],[2,12]);assert.deepEqual(stored.get(a.indexBuffer),bytes.slice(4,28));
});
test('page assembly respects original owners, bounds and each bounded slice of the upload schedule',()=>{
 for(const excluded of [{page208:{}},{vertexBuffer:{}}]){const {e,records,stored}=fixture([{buffer:{offset:0,length:8}},{...excluded,buffer:{offset:32,length:8}}]);assert.equal(e.publishGeometryPage(records,0,raw(64).buffer,false),0);assert.equal(stored.size,0);}
 for(const [offset,length] of [[64,8],[30,8],[32,140000],[32,100]]){const {e,records}=fixture([{buffer:{offset:0,length:8}},{buffer:{offset,length}}]);assert.equal(e.publishGeometryPage(records,0,raw(length===140000?600000:64).buffer,false),0);}
 const {e,records}=fixture(Array.from({length:100},(_,i)=>({buffer:{offset:i*32,length:8}})));const bytes=raw(3200).buffer;
 assert.equal(e.publishGeometryPage(records,0,bytes,false),96);assert.equal(e.publishGeometryPage(records,96,bytes,false),100);
 assert.equal(e.geometryPages.size,1);assert.equal(e.stats.geometryPages.largestUpload,96*32);
});
test('a failed upload leaves all resources eligible for their original individual publication',()=>{
 const a={buffer:{offset:0,length:8}},b={buffer:{offset:32,length:8}},bytes=raw(64),{e,gl,records,stored,retired,ready}=fixture([a,b]);gl.getBufferParameter=()=>0;
 assert.equal(e.publishGeometryPage(records,0,bytes.buffer,false),0);assert.equal(retired.length,1);assert.equal(ready.length,0);
 assert.equal(e.publishGeometryPage(records,0,bytes.buffer,false),0);assert.equal(a.vertexBuffer,undefined);assert.equal(b.vertexBuffer,undefined);
 records.forEach(({mesh,index})=>e.preparedVertices(index,new Float32Array(bytes.buffer,mesh.buffer.offset,mesh.buffer.length)));
 assert.notEqual(a.vertexBuffer,b.vertexBuffer);assert.deepEqual(stored.get(b.vertexBuffer),bytes.slice(32));assert.deepEqual(ready,[a,b]);
});
test('republication invalidates all VAOs using that resource and retires a page only after its last owner',()=>{
 const a={buffer:{offset:0,length:8}},b={buffer:{offset:32,length:8}},bytes=raw(64),{e,records,retired,vaos}=fixture([a,b]);e.publishGeometryPage(records,0,bytes.buffer,false);
 const old=a.vertexBuffer,vao={},sibling={},view={resource:a,passes:new Map([[0,{vao}]])},other={resource:b,passes:new Map([[0,{vao:sibling}]])};e.buckets.set('roofs',{lodViews:[view,other]});e.visibilityCaches.set(0,{});
 e.preparedVertices(0,new Float32Array(8));assert.deepEqual(vaos,[vao]);assert.equal(view.passes.size,0);assert.equal(other.passes.size,1);assert.equal(e.visibilityCaches.size,0);assert.equal(b.vertexBuffer,old);assert.deepEqual(retired,[]);
 e.preparedVertices(1,new Float32Array(8));assert.deepEqual(retired,[old]);assert.equal(e.geometryPages.size,0);assert.equal(a.vertexByteOffset,0);
});

test('disjoint upload runs skip the intervening mesh and share compact, correctly aligned storage',()=>{
 const mesh=(offset,count)=>({indices:{offset},vertexCount:count,indexType:'uint16'});
 const meshes=[mesh(6,4),mesh(14,3),{...mesh(28,30),page208:{}},mesh(120,3),mesh(126,5)];
 const bytes=raw(160),{e,records,stored}=fixture(meshes);
 assert.equal(e.publishGeometryPage(records,0,bytes.buffer,true),2);assert.equal(e.publishGeometryPage(records,2,bytes.buffer,true),2);
 assert.equal(e.publishGeometryPage(records,3,bytes.buffer,true),5);const packed=stored.get(meshes[0].indexBuffer);
 assert.equal(meshes[1].indexBuffer,meshes[4].indexBuffer);assert.equal(meshes[2].indexBuffer,undefined);assert.equal(packed.length,32);
 for(const m of [meshes[0],meshes[1],meshes[3],meshes[4]])assert.deepEqual(packed.slice(m.indexByteOffset,m.indexByteOffset+m.vertexCount*2),bytes.slice(m.indices.offset,m.indices.offset+m.vertexCount*2));
});

test('allocation caps split large runs while the loader can resume after every bounded upload',()=>{
 const part=262144,n=12,meshes=Array.from({length:n},(_,i)=>({buffer:{offset:i*part,length:part/4}}));
 const bytes=raw(part*n),{e,records}=fixture(meshes);for(let i=0;i<n;i+=2)assert.equal(e.publishGeometryPage(records,i,bytes.buffer,false),i+2);
 assert.equal(e.geometryPages.size,2);assert.equal(e.stats.geometryPages.largestUpload,524288);assert.equal(e.stats.geometryPages.largestAllocation,2097152);
});

test('dedicated uploads preserve every normal binary16 UV and every position and normal bit',()=>{
 const encodings=[0,0x8000];
 for(let i=0x0400;i<0x7c00;i++)encodings.push(i,i|0x8000);
 const count=Math.ceil(encodings.length/2),vertices=new Float32Array(count*8),words=new Uint32Array(vertices.buffer);
 function numeric(h){
  const sign=h&0x8000?-1:1;
  return h&0x7fff?sign*(1+(h&1023)/1024)*2**(((h>>>10)&31)-15):sign*0;
 }
 for(let i=0;i<count;i++){
  for(let k=0;k<6;k++)words[i*8+k]=[0x80000000,0x7fc01111,0x7f800000,0x3f800000,0xff800000,i][k];
  vertices[i*8+6]=numeric(encodings[2*i]);vertices[i*8+7]=numeric(encodings[2*i+1]);
 }
 const resource={},q=fixture([resource]);
 q.e.preparedVertices(0,vertices);
 const gpu=q.stored.get(resource.vertexBuffer),full=new Uint32Array(gpu.buffer),uv=new Uint16Array(gpu.buffer);
 assert.equal(resource.vertexByteStride,28);assert.equal(gpu.byteLength,28*count);
 for(let i=0;i<count;i++){
  for(let k=0;k<6;k++)assert.equal(full[7*i+k],words[8*i+k]);
  assert.equal(uv[14*i+12],encodings[2*i]);assert.equal(uv[14*i+13],encodings[2*i+1]);
 }
 const old=resource.vertexBuffer,used={passes:new Map([['main',{vao:'held'}]]),resource};q.e.buckets.set('mesh',used);
 vertices[vertices.length-1]=1+2**-23;
 q.e.preparedVertices(0,vertices);
 assert.equal(resource.vertexByteStride,32);assert.deepEqual(q.stored.get(resource.vertexBuffer),new Uint8Array(vertices.buffer));
 assert.equal(resource.vertexBuffer,old);assert.deepEqual(q.retired,[]);assert.deepEqual(q.vaos,['held']);assert.equal(used.passes.size,0);
});
test('inexact UVs, half subnormals, nonfinite values and arena-sized views keep the float layout',()=>{
 const vertices=new Float32Array(16385*8);
 for(const value of [1/3,1+2**-23,2**-24,65536,Infinity,NaN]){
  vertices[vertices.length-1]=value;assert.equal(context.YY.Engine.packVertexUV(vertices),null);
 }
 assert.equal(context.YY.Engine.packVertexUV(new Float32Array(16384*8)),null);
});

test('mixed vertex pages retain the full float slice between two exact half-UV slices',()=>{
 const source=new Float32Array(4*8);
 for(let i=0;i<4;i++)source.set([i+.1,-i,7,0,1,0,.5,-0],i*8);
 source[14]=1/3;
 const meshes=[{halfUV:true,buffer:{offset:0,length:8}},{buffer:{offset:32,length:16}},{halfUV:true,buffer:{offset:96,length:8}}];
 const {e,records,ready,stored}=fixture(meshes);
 assert.equal(e.publishGeometryPage(records,0,source.buffer,false),3);
 const bytes=stored.get(meshes[0].vertexBuffer),original=new Uint8Array(source.buffer);
 assert.deepEqual(ready,meshes);assert.deepEqual(meshes.map(m=>m.vertexByteOffset),[0,28,92]);
 assert.deepEqual(meshes.map(m=>m.vertexByteStride),[28,32,28]);assert.equal(bytes.length,120);
 assert.deepEqual(bytes.slice(28,92),original.slice(32,96));
 for(const [m,index] of [[meshes[0],0],[meshes[2],3]]){
  assert.deepEqual(bytes.slice(m.vertexByteOffset,m.vertexByteOffset+24),original.slice(index*32,index*32+24));
  assert.deepEqual([...new Uint16Array(bytes.buffer,m.vertexByteOffset+24,2)],[0x3800,0x8000]);
 }
 const replacement=source.slice(24);replacement[7]=1/3;
 e.preparedVertices(2,replacement);assert.equal(meshes[2].vertexByteStride,32);
 assert.equal(meshes[2].vertexByteOffset,0);assert.equal(meshes[0].vertexPage.users,2);
});

test('a stale half-UV hint cannot publish an inexact vertex page or poison its fallback',()=>{
 const source=new Float32Array(16);source[7]=2**-24;
 const meshes=[{halfUV:true,buffer:{offset:0,length:8}},{buffer:{offset:32,length:8}}];
 const {e,records,stored,ready}=fixture(meshes);
 assert.equal(e.publishGeometryPage(records,0,source.buffer,false),0);assert.equal(stored.size,0);assert.equal(ready.length,0);
 for(let i=0;i<2;i++)e.preparedVertices(i,source.subarray(i*8,(i+1)*8));
 for(let i=0;i<2;i++)assert.deepEqual(stored.get(meshes[i].vertexBuffer),new Uint8Array(source.buffer,i*32,32));
});

test('successive mixed and dedicated uploads reuse one scratch and retain independent GPU bytes',async()=>{
 const src=new Float32Array(4*8);
 const meshes=Array.from({length:4},(_,i)=>({halfUV:true,buffer:{offset:i*32,length:8}}));
 const {e,records,stored}=fixture(meshes);
 assert.equal(e.publishGeometryPage(records.slice(0,2),0,src.buffer,false),2);
 const first=meshes[0].vertexBuffer,copy=stored.get(first).slice(),scratch=e.vertexUploadScratch;
 assert.equal(scratch.byteLength,524288);
 src[16]=11;src[30]=.75;
 assert.equal(e.publishGeometryPage(records.slice(2),0,src.buffer,false),2);
 assert.equal(e.vertexUploadScratch,scratch);assert.deepEqual(stored.get(first),copy);
 src[0]=19;e.preparedVertices(3,src.subarray(0,8));assert.equal(e.vertexUploadScratch,scratch);
 assert.deepEqual(stored.get(first),copy);
 await e.finishPrepared(()=>Promise.resolve());assert.equal(e.vertexUploadScratch,null);
});
