'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {webcrypto,createHash}=require('node:crypto'),{gzipSync}=require('node:zlib');
const producer=require('../../scripts/build-startup-codec.cjs'),hash=b=>createHash('sha256').update(b).digest('hex');
const source=fs.readFileSync(path.join(__dirname,'../src/scene-cache46.js'),'utf8'),anchor=' Y.SceneCache46={warmup,load,receive,textureSource,decodeOrder};',outer={YY:{}};
vm.runInNewContext(source.replace(anchor,' Y.__worker=workerSource;Y.__kernel=deltaKernelBytes;\n'+anchor),outer);
function fixture(codec,rows=8192){
 const {unit,lanes}=producer.definitions[codec],bytes=new Uint8Array(rows*unit*lanes),view=new DataView(bytes.buffer),edges=[0,0xffffffff,0x80000000,0x7f800000,0xff800000,0x7fc01234,0x80000001,1,0x7fff,0x8000,0xffff];let random=73;
 for(let i=0;i<bytes.length/unit;i++){random=(Math.imul(random,1664525)+1013904223)>>>0;const v=i<edges.length?edges[i]:random;if(unit===2)view.setUint16(i*unit,v&65535,true);else view.setUint32(i*unit,v,true);}
 return bytes;
}
for(const codec of Object.keys(producer.definitions)){
 test(codec+' independent producer inverse retains every bit including wraps, signed zero and NaN payloads',()=>{const raw=fixture(codec),planes=producer.encodeRaw(raw,codec),restored=producer.decodeRaw(planes,codec);assert.deepEqual(Buffer.from(restored),Buffer.from(raw));assert.equal(planes.length,raw.length);});
 for(const dataViewFallback of [false,true])test(codec+' actual worker '+(dataViewFallback?'DataView fallback':'native typed arrays')+' exactly restores all original words',async()=>{
  const raw=fixture(codec,8193),planes=producer.encodeRaw(raw,codec),packed=gzipSync(planes),posts=[],requests=[],scope={Blob,Response,DecompressionStream,ReadableStream,Uint8Array,Uint16Array,Uint32Array,Float32Array,Float64Array,DataView,ArrayBuffer,Map,Set,WebAssembly,crypto:webcrypto,atob,setTimeout,clearTimeout};scope.self=scope;scope.compileVisibility=()=>{};scope.fetch=async u=>{requests.push(u);throw Error('Unexpected fallback');};scope.postMessage=r=>posts.push(r);
  let worker=outer.YY.__worker;if(dataViewFallback){const a='const little=new Uint8Array(new Uint32Array([1]).buffer)[0]===1;';assert.equal(worker.split(a).length,2);worker=worker.replace(a,'const little=false;');}vm.runInNewContext(worker,scope);
  await scope.onmessage({data:{index:0,url:'https://scene.test/original.gz',rawBytes:raw.length,sha256:hash(raw),shuffle:0,buckets:[],transport:{codec,bytes:packed.length,buffer:Uint8Array.from(packed).buffer}}});assert.equal(posts.length,1);assert.equal(posts[0].codec,codec);assert.equal(posts[0].error,undefined);assert.deepEqual(Buffer.from(posts[0].buffer),Buffer.from(raw));assert.deepEqual(requests,[]);
 });
}
for(const codec of Object.keys(producer.definitions))test(codec+' corruption falls back once to original checked legacy and publishes once',async()=>{
 const raw=fixture(codec),planes=producer.encodeRaw(raw,codec),original=gzipSync(raw),posts=[],requests=[];
 const indices=producer.definitions[codec].lanes===1;
 if(indices)planes[0]^=1; // Valid gzip, wrong reconstructed index words.
 const packed=gzipSync(planes);
 if(!indices)packed[packed.length-5]^=128;
 const scope={Blob,Response,DecompressionStream,ReadableStream,Uint8Array,Uint16Array,Uint32Array,Float32Array,Float64Array,DataView,ArrayBuffer,Map,Set,WebAssembly,crypto:webcrypto,atob,setTimeout,clearTimeout};scope.self=scope;scope.compileVisibility=()=>{};scope.fetch=async u=>{requests.push(u);return new Response(original);};scope.postMessage=r=>posts.push(r);vm.runInNewContext(outer.YY.__worker,scope);
 await scope.onmessage({data:{index:0,url:'https://scene.test/original.gz',rawBytes:raw.length,sha256:hash(raw),shuffle:0,buckets:[],transport:{codec,bytes:packed.length,buffer:Uint8Array.from(packed).buffer}}});assert.equal(posts.length,1);assert.equal(posts[0].codec,'legacy');assert.ok(posts[0].fallbackReason);assert.deepEqual(Buffer.from(posts[0].buffer),Buffer.from(raw));assert.deepEqual(requests,['https://scene.test/original.gz']);
});
test('integer SIMD kernel provenance, imported arena and three-tile carry/reset are exact',async()=>{
 assert.equal(hash(outer.YY.__kernel),'25917253b40594f0de75aa2103903f6bc5ff1fc37bae482de6e9513884b46750');
 assert.equal(hash(fs.readFileSync(path.join(__dirname,'../tools/scene-startup-delta.wat'))),'16cc643a15a837ebe4fc3c7a03466e953b239eb68d4432fcccdf9aef7aa1178a');
 const module=new WebAssembly.Module(outer.YY.__kernel);assert.deepEqual(WebAssembly.Module.imports(module),[{module:'env',name:'memory',kind:'memory'}]);assert.deepEqual(WebAssembly.Module.exports(module).map(x=>x.name),['reset','undo']);
 const codec='gzip-u32x8-zigzag-v1',scope={Blob,Response,DecompressionStream,ReadableStream,Uint8Array,Uint16Array,Uint32Array,Float32Array,Float64Array,DataView,ArrayBuffer,Map,Set,WebAssembly,crypto:webcrypto,atob,setTimeout,clearTimeout};scope.self=scope;scope.compileVisibility=()=>{};scope.fetch=()=>{throw Error('Unexpected fallback');};scope.postMessage=r=>{scope.last=r;};
 vm.runInNewContext(outer.YY.__worker+'\nself.inspect=()=>({active:!!deltaKernelState,bytes:wasm32State.instance.exports.memory.buffer.byteLength,memory:wasm32State.instance.exports.memory});',scope);
 for(const rows of [16385,8193]){const raw=fixture(codec,rows);raw[0]=rows&255;const packed=gzipSync(producer.encodeRaw(raw,codec));await scope.onmessage({data:{index:0,url:'https://scene.test/a.gz',rawBytes:raw.length,sha256:hash(raw),shuffle:32,buckets:[],transport:{codec,bytes:packed.length,buffer:Uint8Array.from(packed).buffer}}});assert.equal(scope.last.codec,codec);assert.deepEqual(Buffer.from(scope.last.buffer),Buffer.from(raw));assert.equal(scope.inspect().active,true);assert.equal(scope.inspect().bytes,524288);}
 assert.throws(()=>scope.inspect().memory.grow(1),RangeError);
});

test('column startup restores both record strides, untouched padding and opaque bits in the actual worker',async()=>{
 const {shuffle4,reorder}=require('../tools/bake-instance-columns.cjs');
 const raw=Buffer.alloc(292*4);
 for(let i=0;i<292;i++)raw.writeUInt32LE(Math.imul(i+1,0x6c8e9cf5)>>>0,i*4);
 for(const [i,word] of [0x80000000,0x7fc01234,0x7fffffff,0xffffffff].entries())raw.writeUInt32LE(word,(10+i)*4);
 const record=(count,data,spatial)=>({count,detailWidth:0,data:{offset:data*4,length:28*count},spatial:{offset:spatial*4,length:5*count}});
 const buckets=[record(2,205,275),record(6,3,173)];
 const spans=buckets.flatMap(b=>[{...b.data,width:28},{...b.spatial,width:5}]).sort((a,b)=>a.offset-b.offset);
 const encoded=reorder(raw,spans,true),packed=gzipSync(shuffle4(encoded,true));
 assert.deepEqual(reorder(encoded,spans,false),raw);
 for(const corrupt of [false,true]){
  const scope={Blob,Response,DecompressionStream,ReadableStream,Uint8Array,Uint16Array,Uint32Array,Float32Array,Float64Array,DataView,ArrayBuffer,Map,Set,WebAssembly,crypto:webcrypto,setTimeout,clearTimeout};
  const visibility={YY:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/visibility.js'),'utf8'),visibility);
  scope.self=scope;scope.compileVisibility=visibility.YY.Visibility.compile;const posts=[],calls=[];
  scope.fetch=async url=>{calls.push(url);return new Response(gzipSync(shuffle4(raw,true)));};
  scope.postMessage=x=>posts.push(x);vm.runInNewContext(outer.YY.__worker,scope);
  const input=Uint8Array.from(packed);if(corrupt)input[input.length-5]^=2;
  await scope.onmessage({data:{index:0,url:'https://scene.test/instances.gz',rawBytes:raw.length,sha256:hash(raw),shuffle:4,buckets,transport:{codec:'gzip-instance-columns-v1',bytes:input.byteLength,buffer:input.buffer}}});
  assert.equal(posts.length,1);assert.equal(posts[0].error,undefined);assert.deepEqual(Buffer.from(posts[0].buffer),raw);
  assert.equal(posts[0].codec,corrupt?'legacy':'gzip-instance-columns-v1');assert.equal(calls.length,corrupt?1:0);
 }
});

test('a clean bake recovers only exact approved delta bytes', t => {
 const {restoreMissing} = require('../../scripts/restore-startup-delta.cjs');
 const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'approved-delta-'));
 t.after(() => fs.rmSync(dir, {recursive:true, force:true}));
 const raw = Buffer.from(fixture('gzip-u16-zigzag-v1', 1000));
 const input = gzipSync(producer.shuffle(raw, 2), {level:9});
 const file = 'chunk-' + hash(input).slice(0,24) + '.bin.gz';
 const chunk = {file, rawBytes:raw.length, sha256:hash(raw), kind:'mesh', shuffle:2};
 const manifest = Buffer.from(JSON.stringify({sourceHash:'fixture', chunks:[chunk]}));
 const codec = producer.codecFor(chunk);
 const packed = gzipSync(producer.encodeRaw(raw, codec), {level:9});
 const row = {index:0, file:'startup-delta-' + hash(packed).slice(0,24) + '.bin.gz', codec,
              bytes:packed.length, sha256:hash(packed), rawSHA256:hash(raw), sourceFile:file, sourceSHA256:hash(input)};
 const encoder = fs.readFileSync(require.resolve('../../scripts/build-startup-codec.cjs'));
 const approval = {schema:1, sourceHash:'fixture', parentManifestSHA256:hash(manifest), encoderSHA256:hash(encoder), chunks:[row]};
 const receipt = path.join(dir,'approval.json'), output = path.join(dir,row.file);
 fs.writeFileSync(path.join(dir,'manifest.json'),manifest);
 fs.writeFileSync(path.join(dir,file),input);
 fs.writeFileSync(receipt,JSON.stringify({...approval,parentManifestSHA256:'other'}));
 assert.equal(restoreMissing(dir,receipt),0);
 assert.equal(fs.existsSync(output),false);
 fs.writeFileSync(receipt,JSON.stringify(approval));
 assert.equal(restoreMissing(dir,receipt),1);
 assert.deepEqual(fs.readFileSync(output),packed);
 assert.equal(restoreMissing(dir,receipt),0);
 fs.unlinkSync(output);
 fs.writeFileSync(path.join(dir,file),'damaged input');
 assert.throws(() => restoreMissing(dir,receipt),/checksum/);
 assert.equal(fs.existsSync(output),false);
});

test('final span packing retains implicit, split, overlapping and empty views and protects other consumers', t => {
 const os=require('node:os'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'scene-spans-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const {compact}=require('../tools/compact-instance-spans.cjs');
 const {shuffle4}=require('../tools/bake-instance-columns.cjs');
 const chunk=(index,size=96*1024)=>{
  const raw=Buffer.alloc(size);
  for(let k=0;k<size;k++)raw[k]=size===32?0:(k*59+index*7)&255;
  const gzip=gzipSync(raw,{level:6}),key=hash(gzip).slice(0,24),file='chunk-'+key+'.bin.gz',fallback='chunk-'+key+'.js';
  fs.writeFileSync(path.join(dir,file),gzip);
  fs.writeFileSync(path.join(dir,fallback),'YY.SceneCache46.receive("'+key+'","'+gzip.toString('base64')+'");');
  return {kind:'instances',key,file,fallback,bytes:gzip.length,rawBytes:size,shuffle:0,sha256:hash(raw)};
 };
 const view=(chunk,offset,length)=>chunk===undefined?{offset,length}:{chunk,offset,length};
 const chunks=Array.from({length:8},(_,i)=>chunk(i,i===7?32:undefined));
 chunks[4].alternative={codec:'opaque-to-packer'};chunks[7].kind='mesh';
 const buckets=[
  {count:1,data:view(0,512,28),spatial:view(undefined,528,5)},
  {count:1,data:view(0,3072,28),spatial:view(1,2048,5)},
  {count:0,data:view(0,8096,0),spatial:view(undefined,8096,0)}
 ];
 const scene={chunks,buckets,meshes:[{buffer:view(3,0,8)}],futureConsumer:{opaque:view(2,3072,28)},codecProvenance:{selectedIndices:[6]}};
 const before=structuredClone(scene),result=compact(dir,scene,shuffle4);
 assert.deepEqual(result.changes.map(([index])=>index),[0,1,5]);
 assert.equal(chunks[0].rawBytes,224);assert.equal(chunks[1].rawBytes,20);
 assert.equal(chunks[5].file,chunks[7].file);assert.equal(chunks[5].rawBytes,32);
 assert.equal(buckets[0].spatial.offset,16);assert.equal(buckets[1].data.offset,112);
 assert.equal(buckets[2].spatial.offset,224);assert(!Object.hasOwn(buckets[0].spatial,'chunk'));
 const read=(s,b,field)=>{const r=b[field],c=s.chunks[r.chunk??b.data.chunk];
  return require('node:zlib').gunzipSync(fs.readFileSync(path.join(dir,c.file))).subarray(r.offset,r.offset+r.length*4);};
 for(let i=0;i<buckets.length;i++)for(const field of ['data','spatial'])
  assert.deepEqual(read(before,before.buckets[i],field),read(scene,buckets[i],field));
 const bad=structuredClone(before);bad.buckets[0].dataHash='invalid';
 assert.throws(()=>compact(dir,bad,shuffle4));
});
