'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const context=vm.createContext({YY:{},ArrayBuffer,Float32Array,Uint32Array,Uint16Array,Uint8Array,performance});
for(const name of ['vertex-uv','engine'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/'+name+'.js'),'utf8'),context);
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
test('dedicated half-UV staging ends with the upload and leaves both decoded and shared storage usable',()=>{
 const resource={halfUV:true},q=fixture([resource]),source=new Float32Array(17000*8);
 const upload=q.gl.bufferData.bind(q.gl);let staging;
 q.gl.bufferData=(target,data,usage)=>{staging=data.buffer;upload(target,data,usage);};
 q.e.preparedVertices(0,source);
 const packedBytes=17000*28;
 assert.equal(staging.byteLength,typeof staging.transfer==='function'?0:packedBytes);
 assert.equal(q.stored.get(resource.vertexBuffer).byteLength,packedBytes);
 assert.equal(source.byteLength,17000*32);
 q.e.preparedVertices(0,source.subarray(0,24));
 assert.equal(staging,q.e.vertexUploadScratch);assert.equal(staging.byteLength,524288);
 q.gl.bufferData=(target,data)=>{staging=data.buffer;throw Error('upload interrupted');};
 assert.throws(()=>q.e.uploadMeshVertices(resource,source),/upload interrupted/);
 assert.equal(staging.byteLength,typeof staging.transfer==='function'?0:packedBytes);
 assert.equal(source.byteLength,17000*32);assert.equal(q.e.vertexUploadScratch.byteLength,524288);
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

test('position projections prove the original UV words, including normal ties and signed zero',()=>{
 const uv=context.YY.VertexUV;
 const rows=new Float32Array([
  3,-0,8,-1,1,1,8,-0, // equal magnitudes choose the X face, including -0 in V
  7,11,13,0,1,-1,7,13,
  -0,17,19,0,0,-1,-0,17
 ]);
 assert.equal(uv.projection(rows),2);
 const packed=uv.pack(rows,2),original=new Uint32Array(rows.buffer);
 for(let i=0;i<3;i++)assert.deepEqual([...packed.subarray(6*i,6*i+6)],[...original.subarray(8*i,8*i+6)]);
 assert.deepEqual([...new Uint8Array(packed.buffer,72,4)],[0,0,2,0]);
 rows[7]=0;assert.equal(uv.projection(rows),0);assert.equal(uv.pack(rows,2),null);
 rows[7]=-0;rows[3]=2**-149;rows[4]=rows[5]=0;assert.equal(uv.projection(rows),0);
 rows[3]=1;rows[6]=Infinity;assert.equal(uv.projection(rows),0);assert.equal(uv.pack(rows,2),null);
 const horizontal=new Float32Array([3,7,-0,1,0,0,3,-0]);assert.equal(uv.projection(horizontal),1);
 horizontal[7]=0;assert.equal(uv.pack(horizontal,1),null);
});

test('mixed projected, half and float uploads preserve their exact offsets on retry and replacement',()=>{
 const rows=new Float32Array([2,4,6,0,1,0,2,6, 1,3,5,1,0,0,5,3, 3,5,7,0,1,0,.5,-0, 7,11,13,0,0,1,1/3,1/7]);
 const meshes=[{projectedUV:1},{projectedUV:2},{halfUV:true},{}].map((m,i)=>({...m,buffer:{offset:i*32,length:8}}));
 const q=fixture(meshes);assert.equal(q.e.publishGeometryPage(q.records,0,rows.buffer,false),4);
 const bytes=q.stored.get(meshes[0].vertexBuffer);assert.equal(bytes.byteLength,116);
 assert.deepEqual(meshes.map(m=>m.vertexByteOffset),[0,28,56,84]);assert.deepEqual(meshes.map(m=>m.vertexByteStride),[24,24,28,32]);
 assert.deepEqual([...bytes.slice(24,28)],[0,0,1,0]);assert.deepEqual([...bytes.slice(52,56)],[0,0,2,0]);
 assert.deepEqual(bytes.slice(84),new Uint8Array(rows.buffer).slice(96));
 const bad=rows.slice(8,16);bad[7]=1/3;q.e.preparedVertices(1,bad);
 assert.equal(meshes[1].vertexByteStride,32);assert.deepEqual(q.stored.get(meshes[1].vertexBuffer),new Uint8Array(bad.buffer));
 const single={projectedUV:1},f=fixture([single]);f.e.preparedVertices(0,rows.subarray(0,8));
 const bucket={resource:single,passes:new Map([[0,{vao:'old-marker'}]])};f.e.buckets.set('roof',bucket);
 f.e.preparedVertices(0,new Float32Array([...rows.subarray(0,8),...rows.subarray(0,8)]));
 assert.equal(single.uvMarkerOffset,48);assert.deepEqual(f.vaos,['old-marker']);
 const stale=fixture([{projectedUV:2,buffer:{offset:0,length:8}},{buffer:{offset:32,length:8}}]);
 const unfit=rows.slice(0,16);unfit[7]=.25;assert.equal(stale.e.publishGeometryPage(stale.records,0,unfit.buffer,false),0);assert.equal(stale.stored.size,0);
});

test('a large projected mesh streams through one bounded scratch and a late mismatch restores every source byte',()=>{
 const count=70000,source=new Float32Array(count*8);
 for(let i=0;i<count;i++)source.set([i,2,-i,0,1,0,i,-i],i*8);
 const mesh={projectedUV:1},q=fixture([mesh]),sub=q.gl.bufferSubData.bind(q.gl),updates=[];
 q.gl.bufferSubData=(target,at,view)=>{updates.push([at,view.byteLength,view.buffer]);sub(target,at,view);};
 q.e.preparedVertices(0,source);
 assert.equal(mesh.vertexByteStride,24);assert.equal(mesh.uvMarkerOffset,24*count);
 const gpu=q.stored.get(mesh.vertexBuffer),words=new Float32Array(gpu.buffer,0,count*6);
 assert.equal(gpu.length,24*count+4);assert(updates.length>2);
 let end=0;for(const [at,length,storage] of updates){assert.equal(at,end);assert(length<=524288);assert.equal(storage,q.e.vertexUploadScratch);end+=length;}
 assert.equal(end,gpu.length);assert.deepEqual([...gpu.slice(-4)],[0,0,1,0]);
 for(let i=0;i<count;i+=117)assert.deepEqual([...words.subarray(6*i,6*i+6)],[...source.subarray(8*i,8*i+6)]);
 source[source.length-1]=1/3;q.e.preparedVertices(0,source);
 assert.equal(mesh.vertexByteStride,32);assert.deepEqual(q.stored.get(mesh.vertexBuffer),new Uint8Array(source.buffer));
});

test('verified page publications forward the chunk identity and a direct replacement recomputes bounds',()=>{
 const digest='cd'.repeat(32),vertices=new Float32Array(16);
 const meshes=[0,1].map((i)=>{
  vertices[i*8]=3+i;
  return {buffer:{offset:i*32,length:8},uniqueVertexCount:1,measureWaterBounds:true,
   bakedWaterBounds:[digest,i*32,8,3+i,0,0,0,0,0,1]};
 });
 const {e,records,ready}=fixture(meshes),digests=[],measure=e.measureWaterMesh;
 e.measureWaterMesh=function(resource,view,verifiedHash){digests.push(verifiedHash);measure.call(this,resource,view,verifiedHash);};
 assert.ok(meshes.every(m=>m.waterLocalBox===undefined));
 assert.equal(e.publishGeometryPage(records,0,vertices.buffer,false,digest),2);assert.deepEqual(ready,meshes);
 const shifted=vertices.slice(8);shifted[0]=19;e.preparedVertices(1,shifted);
 assert.deepEqual(digests,[digest,digest,undefined]);assert.equal(meshes[0].waterLocalBox[0],3);assert.equal(meshes[1].waterLocalBox[0],19);
});
test('corner UV runs preserve raw lanes and scratch boundaries across the first general pair',()=>{
 const input=new Uint32Array(new ArrayBuffer(6*32+8),8,6*8);
 const one=0x3f800000;
 const pairs=[[one,0],[0,one],[one,one],[0,0],[0x80000000,0x3f000000],[one,0]];
 const half=[[0x3c00,0],[0,0x3c00],[0x3c00,0x3c00],[0,0],[0x8000,0x3800],[0x3c00,0]];
 for(let i=0;i<pairs.length;i++)input.set([0x7f800001,0xffc01111,0x80000000,i,0x7f800000,0xffffffff,...pairs[i]],i*8);
 const scratch=new Uint8Array(12+6*28+8).fill(0xa5),original=input.slice();
 const pack=context.YY.Engine.packVertexUV;
 const output=pack(input,scratch.buffer,12);
 assert.equal(output.byteOffset,12);
 const uvs=new Uint16Array(scratch.buffer,12);
 for(let i=0;i<pairs.length;i++){
  assert.deepEqual(output.slice(i*7,i*7+6),input.slice(i*8,i*8+6));
  assert.deepEqual(Array.from(uvs.slice(i*14+12,i*14+14)),half[i]);
 }
 assert.deepEqual(input,original);
 assert.ok(scratch.slice(0,12).every(x=>x===0xa5)&&scratch.slice(-8).every(x=>x===0xa5));
 input[4*8+7]=0x3f800001;scratch.fill(0xa5);
 assert.equal(pack(input,scratch.buffer,12),null);
 assert.ok(scratch.subarray(12+4*28).every(x=>x===0xa5));
});

test('cloned shared storage retains the native write order for overlapping views',()=>{
 function pack(clone){
  const buffer=new SharedArrayBuffer(288),words=new Uint32Array(buffer,8,48);
  for(let i=0;i<words.length;i+=8)words.set([0x7f800001,0xff800005,0x80000000,1,0x7fffffff,0x12345678,0x3f800000,0],i);
  assert.ok(context.YY.Engine.packVertexUV(words,clone?structuredClone(buffer):buffer,24));
  return new Uint8Array(buffer);
 }
 assert.deepEqual(pack(true),pack(false));
});
