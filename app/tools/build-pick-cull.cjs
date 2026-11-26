'use strict';
// Qualify existing prepared bytes. This tool never rewrites geometry or ranges.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function pickR5MeshDescriptor(m,meshIndex){return{meshIndex,hash:m.hash,vertexCount:m.vertexCount,uniqueVertexCount:m.uniqueVertexCount,indexType:m.indexType??null,buffer:{...m.buffer},indices:m.indices?{...m.indices}:null,ranges:m.ranges.map(r=>r.slice())};}
function build(root,profileFile=path.join(root,'data/pick-cull-profile.json'),effectiveFile){const base=path.join(root,'assets/runtime-v46/scene'),manifestBytes=fs.readFileSync(path.join(base,'manifest.json')),manifest=JSON.parse(manifestBytes),policy=JSON.parse(fs.readFileSync(profileFile));
 // The proof covers immutable mesh-local coordinates. Qualified vertex and index
 // chunks stay identical. Instance positions come from the active scene.
 const effective=effectiveFile?JSON.parse(fs.readFileSync(effectiveFile)):manifest;
 // Only the named base and the measured relief renderer may use this second proof.
 const baseHash=hash(manifestBytes),relief=policy.reliefProfile;
 const profile=effectiveFile&&effective.sourceHash!==manifest.sourceHash&&baseHash===relief?.manifestSHA256
  ? {...relief,backend:{...policy.backend,browserVersion:relief.browserVersion}}
  : baseHash===policy.manifestSHA256?policy:null;
 if(!profile)return null;
 const byHash=new Map(effective.meshes.map((m,i)=>[m.hash,i]));
 const selected=profile.meshIndices.flatMap(i=>{
  const original=manifest.meshes[i],n=byHash.get(original.hash);if(n===undefined)return [];
  // Storage hints apply after decoding the certified positions and ranges.
  const {halfUV,projectedUV,bakedWaterBounds,...stored}=effective.meshes[n];assert(halfUV===undefined||halfUV===true);
  assert(projectedUV===undefined||projectedUV===1||projectedUV===2);
  // Reflection bounds describe the authenticated vertex slice. Picking still
  // certifies the original positions, indices and every ordered draw range.
  if(bakedWaterBounds!==undefined){
   assert(Array.isArray(bakedWaterBounds)&&bakedWaterBounds.length===10);
   const [digest,offset,words,...values]=bakedWaterBounds;
   assert.equal(digest,effective.chunks[stored.buffer.chunk].sha256);
   assert.equal(offset,stored.buffer.offset);assert.equal(words,stored.buffer.length);
   assert(values.every(Number.isFinite)&&values.slice(3,6).every(n=>n>=0)&&values[6]>=1);
  }
  assert.deepEqual(stored,original);return [n];
 });
 const decode=index=>{const c=effective.chunks[index],packed=fs.readFileSync(path.join(base,c.file));assert.equal(packed.length,c.bytes);const inflated=zlib.gunzipSync(packed);assert.equal(inflated.length,c.rawBytes);let raw=inflated;if(c.shuffle){assert([2,4,32].includes(c.shuffle));raw=Buffer.allocUnsafe(inflated.length);let q=0;for(let lane=0;lane<c.shuffle;lane++)for(let i=lane;i<raw.length;i+=c.shuffle)raw[i]=inflated[q++];assert.equal(q,raw.length);}assert.equal(hash(raw),c.sha256);return raw;};
 const meshes=selected.map(index=>pickR5MeshDescriptor(effective.meshes[index],index)),vertexChunks=new Map(),indexChunks=new Set(),chunkIds=new Set();for(const m of meshes){const ci=m.buffer.chunk;if(!vertexChunks.has(ci))vertexChunks.set(ci,[]);vertexChunks.get(ci).push(m);chunkIds.add(ci);if(m.indices){indexChunks.add(m.indices.chunk);chunkIds.add(m.indices.chunk);}}
 const indices=new Map([...indexChunks].map(i=>[i,decode(i)]));for(const[ci,group]of vertexChunks){const raw=indices.get(ci)||decode(ci);for(const m of group){const ref=m.buffer,bytes=ref.length*4;assert(Number.isSafeInteger(ref.offset)&&ref.offset>=0&&ref.offset%4===0&&bytes===m.uniqueVertexCount*32&&ref.offset+bytes<=raw.length);const vertices=raw.subarray(ref.offset,ref.offset+bytes),floats=new Float32Array(vertices.buffer,vertices.byteOffset,vertices.byteLength/4);let ix=null;if(m.indices){assert(['uint16','uint32'].includes(m.indexType));const b=indices.get(m.indices.chunk),size=m.indexType==='uint16'?2:4;assert(Number.isSafeInteger(m.indices.offset)&&m.indices.offset>=0&&m.indices.offset%size===0&&m.indices.length*4===m.vertexCount*size&&m.indices.offset+m.indices.length*4<=b.length);ix=m.indexType==='uint16'?new Uint16Array(b.buffer,b.byteOffset+m.indices.offset,m.vertexCount):new Uint32Array(b.buffer,b.byteOffset+m.indices.offset,m.vertexCount);}else{assert.equal(m.indexType,null);assert.equal(m.uniqueVertexCount,m.vertexCount);}const restoredHash=crypto.createHash('sha256');let end=0;for(const r of m.ranges){assert.equal(r.length,8);assert(r.every(Number.isFinite));assert(Number.isSafeInteger(r[0])&&Number.isSafeInteger(r[1])&&r[0]===end&&r[1]>0&&r[0]%3===0&&r[1]%3===0);assert([0,1,2].every(k=>r[2+k]<=r[5+k]));end+=r[1];assert(end<=m.vertexCount);const restored=Buffer.allocUnsafe(r[1]*32);for(let i=r[0];i<end;i++){const vi=ix?ix[i]:i;assert(vi<m.uniqueVertexCount);vertices.copy(restored,(i-r[0])*32,vi*32,vi*32+32);for(let k=0;k<3;k++){const v=floats[vi*8+k];assert(Number.isFinite(v)&&v>=r[2+k]&&v<=r[5+k],'range does not enclose original vertex');}}restoredHash.update(restored);}assert.equal(end,m.vertexCount);assert.equal(restoredHash.digest('hex'),m.hash);}}
 const chunks=[...chunkIds].sort((a,b)=>a-b).map(index=>{const x=effective.chunks[index];return{index,sha256:x.sha256,rawBytes:x.rawBytes};}),descriptorSHA256=hash(JSON.stringify({sourceHash:effective.sourceHash,chunks,meshes}));return{version:1,sourceHash:effective.sourceHash,chunkCount:effective.chunks.length,backend:profile.backend,shaders:profile.shaders,meshIndices:selected,descriptorSHA256};}
module.exports={build,pickR5MeshDescriptor};if(require.main===module){const root=process.argv[2]||path.resolve(__dirname,'..');process.stdout.write(JSON.stringify(build(root,process.argv[3],process.argv[4])));}
