'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const zlib=require('node:zlib'),crypto=require('node:crypto');
const local=path.resolve(__dirname,'..'),app=process.env.PKU_APP_ROOT||local;
const scene=path.join(app,'assets/runtime-v46/scene');
const context=vm.createContext({YY:{},Float32Array});
for(const name of ['math','geometry','visibility','cervantes-manuscript','east-lion-collar','ceremonial-gate-stonework']){
 const file=path.join('src',name+'.js');
 vm.runInContext(fs.readFileSync(path.join(fs.existsSync(path.join(local,file))?local:app,file),'utf8'),context);
}
const Y=context.YY;
const digest=value=>crypto.createHash('sha256').update(Buffer.from(value.buffer,value.byteOffset,value.byteLength)).digest('hex');
function read(name){
 const manifest=JSON.parse(fs.readFileSync(path.join(scene,name+'.json'))),cache=new Map();
 function view(ref,Type=Float32Array){
  if(!cache.has(ref.chunk)){
   const meta=manifest.chunks[ref.chunk],packed=zlib.gunzipSync(fs.readFileSync(path.join(scene,meta.file)));
   let raw=packed;
   if(meta.shuffle){
    raw=Buffer.allocUnsafe(packed.length);let j=0;
    for(let lane=0;lane<meta.shuffle;lane++)for(let i=lane;i<raw.length;i+=meta.shuffle)raw[i]=packed[j++];
   }
   cache.set(ref.chunk,raw);
  }
  const raw=cache.get(ref.chunk);return new Type(raw.buffer,raw.byteOffset+ref.offset,ref.length*4/Type.BYTES_PER_ELEMENT);
 }
 function get(key){
  const bucket=manifest.buckets.find(b=>b.key===key),m=manifest.meshes[bucket.mesh],source=view(m.buffer);
  let v=source;
  if(m.indices){
   const indices=view(m.indices,m.indexType==='uint16'?Uint16Array:Uint32Array);v=new Float32Array(m.vertexCount*8);
   for(let i=0;i<m.vertexCount;i++)v.set(source.subarray(indices[i]*8,indices[i]*8+8),8*i);
  }
  return {data:view(bucket.data),spatial:view(bucket.spatial),geometry:{v}};
 }
 return {get};
}
const base=read('canopy-effective');
const revised=read('site-effective');
for(const [model,key,owner] of [[Y.CervantesManuscript,'cerv34-left-forearm',1112],[Y.EastLionCollar,'east-lion-ball',764]]){
 test(key+' preserves its native sculpt, adds an owned relief and refreshes visibility',()=>{
  const b=base.get(key),f=model.fit(key,b.data,b.spatial,b.geometry);
  assert.equal(f.count,1);assert.equal(f.data[21],owner);
  assert.deepEqual(f.geometry.v.slice(0,b.geometry.v.length),b.geometry.v);
  const extra=f.geometry.v.subarray(b.geometry.v.length);assert(extra.length>0&&extra.length%24===0);
  let minX=Infinity,minY=Infinity,maxY=-Infinity;
  for(let i=0;i<extra.length;i+=8){
   minX=Math.min(minX,extra[i]);minY=Math.min(minY,extra[i+1]);maxY=Math.max(maxY,extra[i+1]);
   assert(Math.abs(Math.hypot(extra[i+3],extra[i+4],extra[i+5])-1)<.0001);
  }
  if(owner===1112){assert(minX<-.93&&minY<.91&&maxY>1.02);}
  else {assert(minY>1.91&&maxY>2.32&&minX<-.55);}
  assert.deepEqual(f.spatial,Y.Visibility.prepare(f.data,f.geometry));
  assert.equal(model.fit(key,f.data,f.spatial,f.geometry),null);
  const packed=revised.get(key);assert.equal(digest(packed.geometry.v),digest(f.geometry.v));
  assert.deepEqual(packed.spatial,f.spatial);
 });
}
for(const [key,count] of [['box',1],['sphereSmooth',2]]){
 test('only the superseded Cervantes '+key+' props leave the shared native streams',()=>{
  const b=base.get(key),f=Y.CervantesManuscript.fit(key,b.data,b.spatial,b.geometry);
  assert.equal(f.count,b.data.length/28-count);
  for(let i=0,j=0;i<b.data.length/28;i++){
   const row=b.data.slice(i*28,i*28+28),x=row[12],z=row[14],near=(a,b)=>Math.abs(a-b)<.001;
   if(row[21]===1112&&((key==='box'&&near(x,-354.36868)&&near(z,60.06538))||
    (key==='sphereSmooth'&&(near(x,-354.51868)||near(x,-354.21869))&&near(z,60.07538)&&near(row[5],.035))))continue;
   let bounds=b.spatial.subarray(i*5,i*5+5);
   if(key==='box'&&row[21]===1112&&near(row[0],1.55)&&near(row[5],.18)&&near(row[10],1.30)){
    const top=row[13]+row[5]/2;row[5]+=.16;row[13]-=.08;
    assert(Math.abs(row[13]+row[5]/2-top)<1e-6);bounds=Y.Visibility.prepare(row,b.geometry);
   }
   assert.deepEqual(f.data.subarray(j*28,j*28+28),row);
   assert.deepEqual(f.spatial.subarray(j*5,j*5+5),bounds);j++;
  }
  const owned=d=>{const rows=[];for(let i=0;i<d.length;i+=28)if(d[i+21]===1112)rows.push(d.slice(i,i+28));return rows;};
  assert.deepEqual(owned(revised.get(key).data),owned(f.data));
  assert.equal(Y.CervantesManuscript.fit(key,f.data,f.spatial,f.geometry),null);
 });
}

test('only the north East Gate footing extends into the ground, retaining the top and the south plinth',()=>{
 const b=base.get('box'),model=Y.EastLionCollar,f=model.fit('box',b.data,b.spatial,b.geometry);
 assert.equal(f.count,b.data.length/28);assert.equal(f.geometry,b.geometry);
 const changed=[];for(let i=0;i<b.data.length;i++)if(f.data[i]!==b.data[i])changed.push(i);
 assert.equal(changed.length,2);const start=changed[0]-5;assert.equal(changed[1],start+13);
 assert.equal(start%28,0);assert.equal(f.data[start+21],764);
 assert(Math.abs(f.data[start+12]-455.289)<.0003&&Math.abs(f.data[start+14]-121.197)<.0003);
 const top=d=>d[start+13]+d[start+5]/2;
 assert(Math.abs(top(f.data)-top(b.data))<.000001);
 assert(Math.abs(f.data[start+5]-.395)<.000001);
 const i=start/28*5;
 assert.deepEqual(f.spatial.subarray(0,i),b.spatial.subarray(0,i));
 assert.deepEqual(f.spatial.subarray(i+5),b.spatial.subarray(i+5));
 assert.deepEqual(f.spatial.subarray(i,i+5),Y.Visibility.prepare(f.data.subarray(start,start+28),b.geometry));
 assert.equal(model.fit('box',f.data,f.spatial,f.geometry),null);
 const packed=revised.get('box'),owned=d=>{
  const a=[];for(let j=0;j<d.length;j+=28)if(d[j+21]===764)a.push(d.slice(j,j+28));return a;
 };
 const expected=owned(f.data),former=row=>Y.CeremonialGateStonework.isFormerTablet(row,0);
 // The dedicated wordmark now has its own fitted stone tablet. Compare
 // every other gate box in order, including both lion footings.
 assert.equal(expected.filter(former).length,1);
 assert.deepEqual(owned(packed.data),expected.filter(row=>!former(row)));
});
