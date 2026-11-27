'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'src/engine.js'),'utf8');
function runtime(){const q=[],cancelled=new Set();let clock=0;const c=vm.createContext({YY:{M:{frustum(){}}},WebAssembly,atob,performance:{now:()=>clock+=.1},requestIdleCallback:f=>{q.push(f);return q.length;},cancelIdleCallback:i=>cancelled.add(i)});vm.runInContext(fs.readFileSync(path.join(root,'src/visibility.js'),'utf8'),c);vm.runInContext(source.replace('return{register,schedule,close,status,context,select,end};','  Y.__highTestJob=e=>jobs.get(e);return{register,schedule,close,status,context,select,end};').replace('const pickR5Reference=','Y.__HighBatch=HighVisibilityBatch;const pickR5Reference='),c);vm.runInContext(`
 function makeBucket(n=257,seed=0){const data=new Float32Array(n*28),spatial=new Float32Array(n*5),bits=new Uint32Array(data.buffer);for(let k=0;k<n;k++){const i=k*28,j=k+seed;data[i]=data[i+5]=data[i+10]=data[i+15]=1;data[i+16]=-0;bits[i+17]=0x7fc01234;data[i+20]=[24,38,4,8,7][j%5];data[i+21]=j%7===0?0:31;data[i+23]=j%7-3;spatial.set([(j%31-15)*19,(j%13-6)*3,(j%11-5)*17,1.25,.025+j%4],k*5);}const b={data,spatial,count:n,detailWidth:.04};YY.Visibility.compile(b);return b;}
 const b=makeBucket(),epoch=Object.freeze({generation:1}),state={selected:0,isolate:0,explode:0,detailLOD:true,vegetation:true,highVisibilityBatch:true,routeEdges:new Set()},e=Object.assign(Object.create(YY.Engine.prototype),{qualityPreset:'high',buckets:new Map([['test',b]]),bucketIndex:{},bucketIndexEpoch:epoch,state,gl:new Proxy({},{get(){throw Error('CPU preparation must not access GL');}})});
 function compare(planes,eye,focal,s=state){const a={data:new Float32Array(56),used:28},z={data:new Float32Array(56),used:28};a.data.fill(-7,0,28);z.data.fill(-7,0,28);const token=YY.__HighBatch.context(planes,eye,focal,s,z,epoch,e),r=YY.Visibility.select(b,planes,eye,focal,s,a,true,true),t=YY.__HighBatch.select(b,planes,eye,focal,s,z,true,true,undefined,epoch,token);YY.__HighBatch.end(token);return{token:!!token,a:a.data.subarray(0,28+r.count*28),z:z.data.subarray(0,28+t.count*28),count:[r.count,t.count],culled:[r.culled,t.culled]};}
 `,c);return{c,q,cancelled,drain(){let i=0;while(i<q.length){assert.ok(i<2000);const id=i+1,f=q[i++];if(!cancelled.has(id))f({timeRemaining:()=>20});}return i;}};}
const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength),same=r=>{assert.deepEqual(bytes(r.z),bytes(r.a));assert.equal(r.count[0],r.count[1]);assert.equal(r.culled[0],r.culled[1]);};
test('High naturally prepares a fixed CPU-only arena during idle callbacks',()=>{const r=runtime();vm.runInContext('e.scheduleHighVisibilityBatch()',r.c);assert.equal(r.q.length,1);assert.equal(vm.runInContext('e.highVisibilityBatchStatus().ready',r.c),false);r.drain();const s=vm.runInContext('e.highVisibilityBatchStatus()',r.c);assert.equal(s.ready,true);assert.equal(s.memoryBytes,16*1024*1024);assert.equal(s.buckets,1);assert.equal(s.instances,257);assert.ok(s.usedBytes<=s.memoryBytes);});
test('group packets preserve exact record bits, detail decisions and prefix bytes',()=>{const r=runtime();vm.runInContext('e.scheduleHighVisibilityBatch()',r.c);r.drain();for(const focal of [1,87,1000])for(const distance of [0,259,260,261,1e6]){Object.assign(r.c,{focal,distance});const x=vm.runInContext('compare([[1,0,0,83],[-1,0,0,91],[0,1,0,13],[0,-1,0,17],[0,0,1,57],[0,0,-1,71]],[0,11,distance],focal)',r.c);assert.equal(x.token,true);same(x);}assert.ok(vm.runInContext('e.highVisibilityBatchStatus().batchCalls',r.c)>0);});
test('unsupported selection, isolation, explosion and vegetation retain scalar results',()=>{const r=runtime();vm.runInContext('e.scheduleHighVisibilityBatch()',r.c);r.drain();for(const mode of [{selected:31},{isolate:31},{explode:3},{vegetation:false}]){r.c.mode=mode;const x=vm.runInContext('compare([[1,0,0,83],[-1,0,0,91]],[0,11,500],1000,{...state,...mode})',r.c);assert.equal(x.token,false);same(x);}});
test('overridden ownership methods cannot admit the High packet',()=>{const r=runtime();vm.runInContext('e.scheduleHighVisibilityBatch()',r.c);r.drain();vm.runInContext('e.groupDraws=function(){}',r.c);const x=vm.runInContext('compare([[1,0,0,83]],[0,0,500],1000)',r.c);assert.equal(x.token,false);same(x);});
test('disposal during idle work cancels the queued callback without GL work',()=>{const r=runtime();vm.runInContext('e.scheduleHighVisibilityBatch();e.disposed=true',r.c);r.drain();assert.equal(vm.runInContext('e.highVisibilityBatchStatus()',r.c),null);});
test('retired metadata cannot survive an epoch or quality owner change',()=>{const r=runtime();vm.runInContext('e.scheduleHighVisibilityBatch()',r.c);r.drain();vm.runInContext('e.cancelHighVisibilityBatch()',r.c);assert.equal(vm.runInContext('e.highVisibilityBatchStatus()',r.c),null);vm.runInContext('e.qualityPreset="low";e.scheduleHighVisibilityBatch()',r.c);assert.equal(vm.runInContext('e.highVisibilityBatchStatus()',r.c),null);vm.runInContext('e.qualityPreset="high";e.bucketIndexEpoch=Object.freeze({generation:2});e.scheduleHighVisibilityBatch()',r.c);r.drain();assert.equal(vm.runInContext('e.highVisibilityBatchStatus().ready',r.c),true);const x=vm.runInContext('compare([[1,0,0,83]],[0,0,500],1000)',r.c);assert.equal(x.token,false);same(x);});
test('unsupported idle scheduling or WebAssembly keeps original scalar loading',()=>{for(const mode of ['requestIdleCallback=undefined','WebAssembly=undefined']){const r=runtime();vm.runInContext(mode+';e.scheduleHighVisibilityBatch()',r.c);r.drain();assert.equal(vm.runInContext('e.highVisibilityBatchStatus()?.ready===true',r.c),false);const x=vm.runInContext('compare([[1,0,0,83]],[0,0,500],1000)',r.c);assert.equal(x.token,false);same(x);}});
test('the SIMD kernel is fixed-size and retains the exact original group instruction body',()=>{const b=Uint8Array.from(JSON.parse(source.match(/const kernelBytes=new Uint8Array\((\[[^\]]+\])\)/)[1])),old=Buffer.from(fs.readFileSync(path.join(root,'src/visibility.js'),'utf8').match(/new WebAssembly.Module\(Uint8Array.from\(atob\('([^']+)'\)/)[1],'base64');function body(b){let p=8;function u(){let n=0,s=0,x;do{x=b[p++];n|=(x&127)<<s;s+=7;}while(x&128);return n;}while(p<b.length){const id=b[p++],size=u(),end=p+size;if(id===10){u();const n=u();return Buffer.from(b.slice(p,p+n));}p=end;}throw Error('Code absent');}assert.deepEqual(body(b),body(old));assert.equal(crypto.createHash('sha256').update(b).digest('hex'),'de1c79e69edbdad2a7e384266f228cf0cdf635dff8ef91402017a7e297cea57b');assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'tools/visibility-high-batch.wat'))).digest('hex'),'ebd11351c75e8b24943d1a15f7335c2333649926a4fd0cb1bf47d9377e4a1312');const e=new WebAssembly.Instance(new WebAssembly.Module(b),{env:{hypot3:Math.hypot}}).exports;assert.equal(e.memory.buffer.byteLength,16*1024*1024);assert.throws(()=>e.memory.grow(1),RangeError);});

test('retiring a High arena releases every typed view including group metadata bytes',()=>{const r=runtime();vm.runInContext('e.scheduleHighVisibilityBatch()',r.c);r.drain();const x=vm.runInContext('(()=>{const j=YY.__highTestJob(e),a=j.arena;e.cancelHighVisibilityBatch();return{closed:YY.__highTestJob(e)===undefined,views:[a.instance,a.buffer,a.f32,a.f64,a.u32,a.u8],failed:a.failed};})()',r.c);assert.equal(x.closed,true);assert.equal(x.failed,true);assert.ok(x.views.every(v=>v===null));});

test('CPU optimization is explicit: disabled or missing preference allocates no arena',()=>{for(const mode of ['state.highVisibilityBatch=false','delete state.highVisibilityBatch']){const r=runtime();vm.runInContext(mode+';e.scheduleHighVisibilityBatch()',r.c);assert.equal(r.q.length,0);assert.equal(vm.runInContext('e.highVisibilityBatchStatus()',r.c),null);}});
test('turning the CPU option off retires an already prepared arena immediately',()=>{const r=runtime();vm.runInContext('e.scheduleHighVisibilityBatch()',r.c);r.drain();assert.equal(vm.runInContext('e.highVisibilityBatchStatus().ready',r.c),true);vm.runInContext('state.highVisibilityBatch=false;e.scheduleHighVisibilityBatch()',r.c);assert.equal(vm.runInContext('e.highVisibilityBatchStatus()',r.c),null);});

test('High group metadata retains byte offsets and slices only partial packets',()=>{
 for(const count of [257,65537]){
  const r=runtime();r.c.rowCount=count;
  vm.runInContext(`
   Object.assign(b,makeBucket(rowCount));
   const metadata=[b.groups,b.groupDetail,b.groupRoutes].map(source=>{
    const backing=new source.constructor(source.length+4);
    backing.fill(127);const view=backing.subarray(2,2+source.length);
    view.set(source);return view;
   });
   [b.groups,b.groupDetail,b.groupRoutes]=metadata;
   const calls=[[],[],[]];
   for(const Type of [Float64Array,Uint8Array]){
    const original=Type.prototype.subarray;
    Type.prototype.subarray=function(first,end){
     const index=metadata.indexOf(this);
     if(index>=0)calls[index].push([first,end]);
     return original.apply(this,arguments);
    };
   }
   e.scheduleHighVisibilityBatch()
  `,r.c);
  r.drain();
  const x=vm.runInContext(`calls.forEach(list=>list.length=0);
   compare([[1,0,0,83],[-1,0,0,91],[0,1,0,13],[0,-1,0,17],[0,0,1,57]],[0,11,120],1000)`,r.c);
  same(x);assert(x.token);assert(vm.runInContext('e.highVisibilityBatchStatus().batchCalls',r.c)>0);
  const groups=Math.ceil(count/64),expected=count<=65536?[[],[],[]]:
   [5,4,1].map(stride=>[[0,1024*stride],[1024*stride,groups*stride]]);
  assert.deepEqual(JSON.parse(vm.runInContext('JSON.stringify(calls)',r.c)),expected);
 }
});
