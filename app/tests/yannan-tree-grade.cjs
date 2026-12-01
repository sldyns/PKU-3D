'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),zlib=require('node:zlib');
const gardenReference=require('./fixtures/yannan-tree-grade.json');
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));

// Physical parent rows use its unrounded ground elevation, five buttress
// displacements in millimetres and the optional collar sink. The original
// Weixiu hashes below certify the resulting bytes and record ordering.
module.exports=function gardenGrade(app,terrainSpec,reference=gardenReference,newer){
 const scene=path.join(app,'assets/runtime-v46/scene');
 const env=vm.createContext({YY:{},Float32Array});
 for(const name of ['campus-terrain','canopy-branches','visibility']){
  vm.runInContext(fs.readFileSync(path.join(app,'src/'+name+'.js'),'utf8'),env);
 }
 const Y=env.YY,t=Y.CampusTerrain,B=Y.CanopyBranches;
 t.configure(terrainSpec);
 const source=read(path.join(scene,'site-effective.json')),relief=read(path.join(scene,'relief-effective.json'));
 const trees=new Map(reference.map(([id,x,z,old,roots,addedAt])=>[id,{id,x,z,old,roots,addedAt}]));
 const sourceTrees=new Map(source.campus.trees.map(tree=>[tree.id,tree]));
 for(const p of trees.values()){
  const tree=sourceTrees.get(p.id);
  assert.deepEqual(tree.point.map(Math.fround),[p.x,p.z],'frozen tree location '+p.id);
 }
 function reader(manifest){
  const chunks=new Map();
  function view(ref,Type=Float32Array){
   const index=ref.chunk,meta=manifest.chunks[index];
   if(!chunks.has(index)){
    const bytes=zlib.gunzipSync(fs.readFileSync(path.join(scene,meta.file)));
    let buffer=bytes;
    if(meta.shuffle){
     buffer=Buffer.alloc(bytes.length);let k=0;
     for(let lane=0;lane<meta.shuffle;lane++)for(let n=lane;n<bytes.length;n+=meta.shuffle)buffer[n]=bytes[k++];
    }
    chunks.set(index,buffer);
   }
   const b=chunks.get(index);return new Type(b.buffer,b.byteOffset+ref.offset,ref.length*4/Type.BYTES_PER_ELEMENT);
  }
  function geometry(i){
   const m=manifest.meshes[i],unique=view(m.buffer);
   if(!m.indices)return {v:unique};
   const indices=view(m.indices,m.indexType==='uint16'?Uint16Array:Uint32Array),v=new Float32Array(indices.length*8);
   for(let j=0;j<indices.length;j++)v.set(unique.subarray(indices[j]*8,indices[j]*8+8),j*8);
   return {v};
  }
  return {view,geometry};
 }
 const original=reader(source),draw=reader(relief);
 const support=require(path.join(app,'tools/tree-root-support.cjs'))();
 const sourceBuckets=new Map(source.buckets.map(b=>[b.key,b]));
 const baseRows=new Map();
 for(const b of relief.buckets){
  if(!b.key.startsWith('tree46-'))continue;
  const base=sourceBuckets.get(b.key),rows=original.view(base.data);
  const indices=[];
  for(let n=0;n<b.count;n++)if(trees.has(rows[n*28+21]))indices.push(n);
  if(!indices.length)continue;
  const wood=b.key.endsWith('-wood');
  if(wood&&B.metricBark(b.key,rows)){
   const trunk=original.geometry(base.mesh),rings=B.rootRings(trunk);
   const lower=base.lods.map((index,k)=>B.rootRings(original.geometry(index),k+1));
   for(const n of indices)support.register(rows.subarray(n*28,n*28+28),rings,t.objectHeight,B.collarCorners(trunk,rings),lower);
  }
  const bounds=wood?Y.Visibility.bounds({v:draw.view(relief.meshes[b.mesh].buffer)}):null;
  baseRows.set(b.key,{indices,rows,spatial:original.view(base.spatial),centre:bounds?.center});
 }
 // Intersect against rendered soil and bank triangles. Sphere culling only
 // dismisses geometry outside this measured stand and its root neighbourhood.
 const xs=reference.map(r=>r[1]),zs=reference.map(r=>r[2]);
 const limits=[Math.min(...xs)-4,Math.max(...xs)+4,Math.min(...zs)-4,Math.max(...zs)+4];
 for(const b of relief.buckets){
  if(!support.isSoil(b.key)&&!support.isBankGuard(b.key))continue;
  const spatial=draw.view(b.spatial),rows=draw.view(b.data);let geometry;
  for(let n=0;n<b.count;n++){
   const i=n*5,x=spatial[i],z=spatial[i+2],r=spatial[i+3];
   if(x+r<limits[0]||x-r>limits[1]||z+r<limits[2]||z-r>limits[3])continue;
   geometry??=draw.geometry(b.mesh);support.sample(rows.subarray(n*28,n*28+28),geometry,b.key);
  }
 }
 const fits=new Map(support.offsets().map(row=>[row[0],row.slice(1)]));
 // In an older replay, a more recent grade may already have reconstructed
 // the site's exact intervening state. Its physical values were verified first.
 function expectedFit(id){
  const restored=newer?.previousTree(id);
  return restored?restored.roots:fits.get(id);
 }
 function historicalRoots(roots){
  // Newly fitted rows will disappear from the parent digest. Pin their actual
  // stream positions before replay so moving them cannot pass that digest.
  for(const p of trees.values())if(p.addedAt!==undefined)assert.equal(roots[p.addedAt]?.[0],p.id);
  const checked=new Set(),out=[];
  for(const row of roots){
   const id=row[0],p=trees.get(id);if(!p){out.push(row);continue;}
   assert(!checked.has(id),'duplicate root record '+id);checked.add(id);
   assert.deepEqual(row.slice(1),expectedFit(id),'five physical sectors and collar '+id);
   if(p.roots)out.push([id,...p.roots]);
  }
  for(const p of trees.values()){
   if(checked.has(p.id))continue;
   assert(!expectedFit(p.id),'missing baked root '+p.id);
   assert(!p.roots,'formerly present root record absent '+p.id);
  }
  return out;
 }
 function rootFields(key,fit){
  const f=fit||[0,0,0,0,0],sink=f[5]||0,tag=key.includes('-willow-')?-128:-64;
  return [[19,Math.fround(tag+f[4]/1000)],[24,Math.fround(f[0]/1000)],[25,Math.fround(f[1]/1000)],
   [26,Math.fround(f[2]/1000)],[27,Math.fround(sink?8192*sink+4096+f[3]:f[3]/1000)]];
 }
 function historicalRows(key,data,spatial){
  const src=baseRows.get(key);if(!src)return;
  for(const i of src.indices){
   const row=i*28,slot=i*5,id=src.rows[row+21],p=trees.get(id);
   assert.equal(data.readFloatLE(4*(row+21)),id);
   assert.equal(data.readFloatLE(4*(row+12)),p.x);assert.equal(data.readFloatLE(4*(row+14)),p.z);
   const shift=newer?.previousTree(id)?.old??t.objectHeight(id,p.x,p.z);
   function height(ground){return Math.fround(src.rows[row+13]+ground);}
   function sphereY(ground){
    const c=src.centre;
    return c?Math.fround(src.rows[row+1]*c[0]+src.rows[row+5]*c[1]+src.rows[row+9]*c[2]+height(ground)):
     Math.fround(src.spatial[slot+1]+ground);
   }
   assert.equal(data.readFloatLE(4*(row+13)),height(shift),key+' rooted at terrain '+id);
   assert.equal(spatial.readFloatLE(4*(slot+1)),sphereY(shift),key+' visible centre '+id);
   data.writeFloatLE(height(p.old),4*(row+13));spatial.writeFloatLE(sphereY(p.old),4*(slot+1));
   if(!src.centre||src.rows[row+20]!==6)continue;
   const before=rootFields(key,p.roots);
   for(const [k,value] of rootFields(key,expectedFit(id)).entries()){
    const [field,expected]=value;
    assert.equal(data.readFloatLE(4*(row+field)),expected,key+' physical root '+id+' sector '+field);
    data.writeFloatLE(before[k][1],4*(row+field));
   }
  }
 }
 function historicalPadRow(key,index,id,oldHeight,row,sphere){
  const base=sourceBuckets.get(key),src=original.view(base.data),bounds=original.view(base.spatial);
  const n=index*28,slot=index*5;
  assert.equal(src[n+21],id);assert.equal(row.readFloatLE(84),id);
  const ground=t.objectHeight(id,src[n+12],src[n+14]);
  for(const [buffer,offset,local] of [[row,52,src[n+13]],[sphere,4,bounds[slot+1]]]){
   assert.equal(buffer.readFloatLE(offset),Math.fround(local+ground),key+' rigid datum '+id);
   buffer.writeFloatLE(Math.fround(local+oldHeight),offset);
  }
 }
 return {historicalRoots,historicalRows,historicalPadRow,previousTree:id=>trees.get(id)};
};
