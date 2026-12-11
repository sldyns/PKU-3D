(function(Y){
 'use strict';
 const M=Y.M;
 const Core=Y.YanyuanCore||(Y.YanyuanCore={});
 const wasmFrustum195=M?.frustum,packedMapValues206=Map.prototype.values;
 function packedIdleState206(engine){const state=Object.getOwnPropertyDescriptor(engine,'state')?.value;if(!state||(Object.getPrototypeOf(state)!==Object.prototype&&Object.getPrototypeOf(state)!==null))return false;const d=Object.getOwnPropertyDescriptor(state,'bucketSpatialIndex');return d?'value'in d&&d.value!==false:!('bucketSpatialIndex'in state);}
// High-only byte-exact visibility compaction. No GL work or mesh changes.
const originalVisibilitySelect=Y.Visibility?.select,originalSphereVisible=Y.Visibility?.sphereVisible;
// Project large ordered instance batches a group at a time. Children only
// test planes cutting their enclosing sphere. Kept records retain source order.
function groupRunProof(b){
 if(b.count<512||b.data.length!==b.count*28||b.spatial.length!==b.count*5||
    !b.groups||!b.groupDetail||!b.groupRoutes||b.essentialFlags?.length!==b.count)return false;
 for(let n=0;n<b.count;n++){
  const i=n*28,j=n*5,id=b.data[i+21],width=b.surfaceWidths?.[n]||0;
  if(!Number.isFinite(id)||id>=950000&&id<960000||!Number.isFinite(b.data[i+23])||
     !Number.isFinite(width)||width<0||!(b.spatial[j+3]>=0)||!(b.spatial[j+4]>=0)||
     !Number.isFinite(b.spatial[j+4])||Math.max(Math.abs(b.spatial[j]),Math.abs(b.spatial[j+1]),Math.abs(b.spatial[j+2]),b.spatial[j+3])>=8192)return false;
 }
 for(let q=3;q<b.groups.length;q+=5)if(!(b.groups[q]>=0&&b.groups[q]<8192))return false;
 return true;
}
function ensureLocalIdxVP(s,need){let a=s.localIdx;if(!a||a.length<need){const next=new Int32Array(Math.max(need,a?Math.ceil(a.length*1.25):4096));if(a)next.set(a);s.localIdx=a=next;}return a;}
function gatherGroups(b,planes,eye,focal,state,stream,result,cut){
 const data=b.data,sp=b.spatial,groups=b.groups,detail=b.groupDetail,flags=b.essentialFlags,selected=state.selected;
 const offset=stream.used,idxOff=offset/28,trackLi=!!stream.trackLocalIdx,omit=!!(trackLi&&stream.omitData);let out=stream.data;
 if(!omit&&data.buffer===out.buffer)return null;
 result.count=0;result.culled=0;result.dataOmitted=false;
 if(!Y.Visibility.sphereVisible(planes,b.coarse[0],b.coarse[1],b.coarse[2],b.coarse[3]))return result;
 const enabled=state.detailLOD!==false,ownsSelected=b.ids.has(selected);
 let kept=0,culled=0,run=-1,end=0,written=0;
 const flush=()=>{
  if(run<0)return;
  const n=end-run;
  if(!omit){
   const needed=offset+(written+n)*28;
   if(needed>out.length){
    const length=Math.max(needed,Math.ceil(out.length*1.25));
    if(typeof out.buffer.transfer==='function'&&!out.byteOffset&&out.byteLength===out.buffer.byteLength)out=new Float32Array(out.buffer.transfer(length*4));
    else{const grown=new Float32Array(length);grown.set(out);out=grown;}
    stream.data=out;
   }
   out.set(data.subarray(run*28,end*28),offset+written*28);
  }
  if(trackLi){const li=ensureLocalIdxVP(stream,idxOff+written+n);for(let t=0;t<n;t++)li[idxOff+written+t]=run+t;}
  written+=n;run=-1;
 };
 for(let k=0,q=0,d=0;k<b.count;k+=64,q+=5,d+=4){
  const gx=groups[q],gy=groups[q+1],gz=groups[q+2],r=groups[q+3];
  let planeCount=0,outside=false;
  for(let i=0;i<planes.length;i++){
   const p=planes[i],dist=p[0]*gx+p[1]*gy+p[2]*gz+p[3];
   if(dist< -r){outside=true;break;}
   // The scalar comparison uses the full group when fully inside. A small
   // margin retains near-tangent planes for partially intersecting groups.
   if(dist<r+.002)cut[planeCount++]=p;
  }
  if(outside)continue;
  const stop=Math.min(k+64,b.count),distance=Math.hypot(gx-eye[0],gy-eye[1],gz-eye[2]),far=distance+r,near=Math.max(0,distance-r);
  const fullDetail=!enabled||((far<260||far<detail[d]*focal/1.6)&&Math.max(1,far)<detail[d+1]*focal/.85);
  if(!planeCount){
   if(enabled&&((near>=260&&!ownsSelected&&near>detail[d+2]*focal/1.6)||Math.max(1,near)>detail[d+3]*focal/.85)){culled+=stop-k;continue;}
   if(fullDetail){if(run>=0&&end!==k)flush();if(run<0)run=k;end=stop;kept+=stop-k;continue;}
  }
  for(let n=k;n<stop;n++){
   const i=n*28,j=n*5,x=sp[j],y=sp[j+1],z=sp[j+2],radius=sp[j+3];let shown=true;
   for(let c=0;c<planeCount;c++){const a=cut[c];if(a[0]*x+a[1]*y+a[2]*z+a[3]<-radius){shown=false;break;}}
   if(!shown)continue;
   if(!fullDetail){
    const dx=x-eye[0],dy=y-eye[1],dz=z-eye[2],ds=dx*dx+dy*dy+dz*dz;
    const width=data[i+20]===38?sp[j+4]:(b.surfaceWidths?b.surfaceWidths[n]:0),surface=width*focal/.85;
    if(width&&Math.max(1,ds)>surface*surface){culled++;continue;}
    if(data[i+21]!==selected&&!flags[n]&&ds>=260*260){const limit=sp[j+4]*focal/1.6;if(ds>limit*limit){culled++;continue;}}
   }
   if(run>=0&&end!==n)flush();if(run<0)run=n;end=n+1;kept++;
  }
 }
 flush();result.count=kept;result.culled=culled;result.trackedLi=trackLi;result.dataOmitted=omit;return result;
}
function selectSmallTracked(b,planes,eye,focal,state,stream,result){
 const data=b.data,sp=b.spatial,n=b.count,offset=stream.used,idxOff=offset/28,omit=!!stream.omitData;
 result.count=0;result.culled=0;result.trackedLi=false;result.dataOmitted=false;
 if(n<2||(!omit&&data.buffer===stream.data.buffer))return null;
 const coarse=b.coarse;
 if(!Y.Visibility.sphereVisible(planes,coarse[0],coarse[1],coarse[2],coarse[3]))return result;
 const enabled=state.detailLOD!==false,selected=state.selected,surface=b.surfaceWidths,flags=b.essentialFlags,only=b.uniformId;
 const vegOff=state.vegetation===false,routes=state.routeEdges;
 if(only!==null&&vegOff&&only>=800000&&only<900000)return result;
 let out=stream.data,kept=0,culled=0;
 const li=ensureLocalIdxVP(stream,idxOff+n);
 if(!omit&&offset+n*28>out.length){
  const len=Math.max(offset+n*28,Math.ceil(out.length*1.25));
  if(typeof out.buffer.transfer==='function'&&!out.byteOffset&&out.byteLength===out.buffer.byteLength)out=new Float32Array(out.buffer.transfer(len*4));
  else{const g=new Float32Array(len);g.set(out);out=g;}
  stream.data=out;
 }
 const pLen=planes.length,fast6=pLen===6;
 let p00=0,p01=0,p02=0,p03=0,p10=0,p11=0,p12=0,p13=0,p20=0,p21=0,p22=0,p23=0,p30=0,p31=0,p32=0,p33=0,p40=0,p41=0,p42=0,p43=0,p50=0,p51=0,p52=0,p53=0;
 if(fast6){
  const q0=planes[0],q1=planes[1],q2=planes[2],q3=planes[3],q4=planes[4],q5=planes[5];
  p00=q0[0];p01=q0[1];p02=q0[2];p03=q0[3];p10=q1[0];p11=q1[1];p12=q1[2];p13=q1[3];
  p20=q2[0];p21=q2[1];p22=q2[2];p23=q2[3];p30=q3[0];p31=q3[1];p32=q3[2];p33=q3[3];
  p40=q4[0];p41=q4[1];p42=q4[2];p43=q4[3];p50=q5[0];p51=q5[1];p52=q5[2];p53=q5[3];
 }
 const ex=eye[0],ey=eye[1],ez=eye[2],f85=focal/.85,f16=focal/1.6,noRoute=!b.hasRouteId;
 let run=-1,runEnd=0,written=0;
 const flushRun=()=>{
  if(run<0)return;
  const cnt=runEnd-run;
  if(!omit){
   if(cnt===1){
    const s=run*28,d=offset+written*28;
    for(let t=0;t<28;t++)out[d+t]=data[s+t];
   }else out.set(data.subarray(run*28,runEnd*28),offset+written*28);
  }
  written+=cnt;run=-1;
 };
 for(let k=0,i=0,j=0;k<n;k++,i+=28,j+=5){
  let id=only;
  if(id===null){
   id=data[i+21];
   if((vegOff&&id>=800000&&id<900000)||(!noRoute&&id>=950000&&id<960000&&!routes?.has(id-950000)))continue;
  }else if(!noRoute&&id>=950000&&id<960000&&!routes?.has(id-950000))continue;
  const x=sp[j],y=sp[j+1],z=sp[j+2],r=sp[j+3],nr=-r;
  if(fast6){
   if(p00*x+p01*y+p02*z+p03<nr||p10*x+p11*y+p12*z+p13<nr||p20*x+p21*y+p22*z+p23<nr||p30*x+p31*y+p32*z+p33<nr||p40*x+p41*y+p42*z+p43<nr||p50*x+p51*y+p52*z+p53<nr)continue;
  }else{
   let vis=true;
   for(let pi=0;pi<pLen;pi++){const pl=planes[pi];if(pl[0]*x+pl[1]*y+pl[2]*z+pl[3]<nr){vis=false;break;}}
   if(!vis)continue;
  }
  if(enabled){
   const dx=x-ex,dy=y-ey,dz=z-ez,ds=dx*dx+dy*dy+dz*dz,w=data[i+20]===38?sp[j+4]:(surface?surface[k]:0);
   if(w){const sl=w*f85;if((ds>1?ds:1)>sl*sl){culled++;continue;}}
   if(ds>=67600&&id!==selected&&!flags[k]){const lim=sp[j+4]*f16;if(ds>lim*lim){culled++;continue;}}
  }
  li[idxOff+kept]=k;kept++;
  if(!omit){
   if(run>=0&&runEnd!==k)flushRun();
   if(run<0)run=k;
   runEnd=k+1;
  }
 }
 if(!omit)flushRun();
 result.count=kept;result.culled=culled;result.trackedLi=true;result.dataOmitted=omit;return result;
}
let highBatchHasProof=()=>false;
const HighVisibilityBatch=(()=>{
 const kernelBytes=new Uint8Array([0,97,115,109,1,0,0,0,1,47,5,96,7,127,127,127,127,127,127,127,1,127,96,3,124,124,124,1,124,96,4,127,127,127,127,1,127,96,8,127,127,127,127,127,127,127,127,1,127,96,5,127,127,127,127,127,0,2,14,1,3,101,110,118,6,104,121,112,111,116,51,0,1,3,5,4,0,2,3,4,5,6,1,1,128,2,128,2,7,37,4,6,109,101,109,111,114,121,2,0,5,103,114,111,117,112,0,1,5,98,97,116,99,104,0,3,8,99,108,97,115,115,105,102,121,0,4,10,130,12,4,239,4,2,9,127,11,123,2,64,3,64,32,7,32,3,79,13,1,32,0,32,2,32,7,106,65,2,116,106,33,8,32,0,32,1,65,6,108,106,32,2,32,7,106,65,3,116,106,33,9,32,8,253,93,2,0,253,95,33,16,32,8,32,1,106,253,93,2,0,253,95,33,17,32,8,32,1,65,2,108,106,253,93,2,0,253,95,33,18,32,8,32,1,65,3,108,106,253,93,2,0,253,95,33,19,253,12,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,33,20,32,7,65,1,106,32,3,79,4,64,253,12,255,255,255,255,255,255,255,255,0,0,0,0,0,0,0,0,33,20,11,32,4,69,4,64,65,0,33,10,2,64,3,64,32,10,32,6,65,5,116,79,13,1,32,20,32,10,43,3,0,253,20,32,16,253,242,1,32,10,43,3,8,253,20,32,17,253,242,1,253,240,1,32,10,43,3,16,253,20,32,18,253,242,1,253,240,1,32,10,43,3,24,253,20,253,240,1,32,19,253,237,1,253,73,253,79,33,20,32,20,253,83,69,13,1,32,10,65,32,106,33,10,12,0,11,11,11,32,20,253,196,1,33,12,32,5,32,12,65,0,71,113,4,64,32,16,65,128,8,43,3,0,253,20,253,241,1,33,21,32,17,65,136,8,43,3,0,253,20,253,241,1,33,22,32,18,65,144,8,43,3,0,253,20,253,241,1,33,23,32,21,32,21,253,242,1,32,22,32,22,253,242,1,253,240,1,32,23,32,23,253,242,1,253,240,1,33,24,32,9,253,0,3,0,33,25,32,25,65,152,8,43,3,0,253,20,253,242,1,68,51,51,51,51,51,51,235,63,253,20,253,243,1,33,26,32,20,32,25,68,0,0,0,0,0,0,0,0,253,20,253,72,68,0,0,0,0,0,0,240,63,253,20,32,24,253,245,1,32,26,32,26,253,242,1,253,74,253,78,253,79,33,20,32,8,32,1,65,4,108,106,253,93,2,0,253,95,65,152,8,43,3,0,253,20,253,242,1,68,154,153,153,153,153,153,249,63,253,20,253,243,1,33,26,32,20,32,8,32,1,65,5,108,106,253,93,2,0,253,95,68,0,0,0,0,0,0,0,0,253,20,253,71,32,24,68,0,0,0,0,0,129,240,64,253,20,253,76,32,24,32,26,32,26,253,242,1,253,74,253,78,253,78,253,79,33,20,11,32,20,253,196,1,33,11,32,15,32,12,105,32,11,105,107,106,33,15,32,7,65,32,73,4,64,32,13,32,11,32,7,116,114,33,13,5,32,14,32,11,32,7,65,32,107,116,114,33,14,11,32,7,65,2,106,33,7,12,0,11,11,65,128,16,32,13,54,2,0,65,132,16,32,14,54,2,0,32,15,11,84,1,1,127,32,1,4,64,32,0,32,1,65,1,107,65,3,116,106,33,4,32,4,40,2,0,32,4,40,2,4,106,32,2,70,4,64,32,4,32,4,40,2,4,32,3,106,54,2,4,32,1,15,11,11,32,0,32,1,65,3,116,106,33,4,32,4,32,2,54,2,0,32,4,32,3,54,2,4,32,1,65,1,106,11,223,2,1,13,127,2,64,3,64,32,8,32,3,79,13,1,32,3,32,8,107,33,10,32,10,65,192,0,75,4,64,65,192,0,33,10,11,32,6,32,9,65,2,116,106,40,2,0,33,11,65,0,33,12,65,0,33,13,32,11,65,2,70,4,64,32,20,32,10,106,33,20,11,32,11,65,1,70,4,64,32,10,65,32,79,4,64,65,127,33,12,5,65,1,32,10,116,65,1,107,33,12,11,32,10,65,32,75,4,64,32,10,65,192,0,70,4,64,65,127,33,13,5,65,1,32,10,65,32,107,116,65,1,107,33,13,11,11,11,32,11,65,3,79,4,64,32,20,32,0,32,1,32,2,32,8,106,32,10,32,11,65,3,70,32,4,32,5,16,1,106,33,20,65,128,16,40,2,0,33,12,65,132,16,40,2,0,33,13,11,65,0,33,14,2,64,3,64,32,14,65,2,79,13,1,32,14,4,127,32,13,5,32,12,11,33,15,2,64,3,64,32,15,69,13,1,32,15,104,33,16,32,15,32,16,118,65,127,115,104,33,17,32,7,32,18,32,2,32,8,106,32,14,65,5,116,32,16,106,106,32,17,16,2,33,18,32,19,32,17,106,33,19,32,16,32,17,106,65,32,79,4,127,65,0,5,32,15,65,127,32,16,32,17,106,116,113,11,33,15,12,0,11,11,32,14,65,1,106,33,14,12,0,11,11,32,8,65,192,0,106,33,8,32,9,65,1,106,33,9,12,0,11,11,65,136,16,32,18,54,2,0,65,140,16,32,19,54,2,0,32,20,11,216,3,2,7,127,9,124,65,152,8,43,3,0,33,20,2,64,3,64,32,5,32,0,79,13,1,65,128,192,16,32,5,65,40,108,106,33,7,32,7,43,3,0,33,12,32,7,43,3,8,33,13,32,7,43,3,16,33,14,32,7,43,3,24,68,0,0,0,0,0,0,0,0,32,7,43,3,32,162,160,33,15,65,1,33,9,65,0,33,10,65,0,33,6,2,64,3,64,32,6,32,1,79,13,1,32,6,65,32,108,33,7,32,7,43,3,0,32,12,162,32,7,43,3,8,32,13,162,160,32,7,43,3,16,32,14,162,160,32,7,43,3,24,160,33,16,32,16,32,15,154,99,4,64,65,1,33,10,12,2,11,32,16,32,15,99,4,64,65,0,33,9,11,32,6,65,1,106,33,6,12,0,11,11,65,3,65,4,32,9,27,33,11,32,10,4,64,65,0,33,11,5,32,9,32,3,113,65,128,128,21,32,5,106,45,0,0,69,113,4,64,65,128,128,19,32,5,65,32,108,106,33,8,32,12,65,128,8,43,3,0,161,32,13,65,136,8,43,3,0,161,32,14,65,144,8,43,3,0,161,16,0,33,17,32,17,32,15,160,33,19,68,0,0,0,0,0,0,0,0,32,17,32,15,161,165,33,18,32,2,32,18,68,0,0,0,0,0,64,112,64,102,32,4,69,113,32,18,32,8,43,3,16,32,20,162,68,154,153,153,153,153,153,249,63,163,100,113,68,0,0,0,0,0,0,240,63,32,18,165,32,8,43,3,24,32,20,162,68,51,51,51,51,51,51,235,63,163,100,114,113,4,64,65,2,33,11,5,32,2,69,32,19,68,0,0,0,0,0,64,112,64,99,32,19,32,8,43,3,0,32,20,162,68,154,153,153,153,153,153,249,63,163,99,114,68,0,0,0,0,0,0,240,63,32,19,165,32,8,43,3,8,32,20,162,68,51,51,51,51,51,51,235,63,163,99,113,114,4,64,65,1,33,11,11,11,11,11,65,128,32,32,5,65,4,108,106,32,11,54,2,0,32,5,65,1,106,33,5,12,0,11,11,11]);
 const jobs=new WeakMap(),wasmProofs195=new WeakMap(),wasmContexts195=new WeakSet();
 const wasmArrayIterator195=Array.prototype[Symbol.iterator],wasmMapIterator195=Map.prototype[Symbol.iterator];
 let module,wasmEngineMethods195;
 const little=new Uint8Array(new Uint32Array([1]).buffer)[0]===1;
 const values=Map.prototype.values,visibility=Y.Visibility||{},scalarSelect=visibility.select,indexed=visibility.indexedBuckets,sphereVisible=visibility.sphereVisible;
 function* prepareWasm195(bucket,epoch,arena){
  wasmProofs195.delete(bucket);
  const count=Object.getOwnPropertyDescriptor(bucket,'count')?.value;
  if(!epoch||!Number.isInteger(count)||count<128)return;
  const own=k=>Object.getOwnPropertyDescriptor(bucket,k)?.value;
  const data=own('data'),sp=own('spatial'),groups=own('groups'),flags=own('essentialFlags'),surface=own('surfaceWidths'),n=count;
  if(!(data instanceof Float32Array)||!(sp instanceof Float32Array)||!(groups instanceof Float64Array)||!(flags instanceof Uint8Array)||(surface!==null&&!(surface instanceof Float64Array))||data.length!==n*28||sp.length!==n*5||flags.length!==n||surface&&surface.length!==n||groups.length!==Math.ceil(n/64)*5)return;
  if([data,sp,groups,flags,surface].some(a=>a&&(Object.getPrototypeOf(a.buffer)!==ArrayBuffer.prototype||a.buffer.resizable)))return;
  if(!arena||arena.failed)return;
  const padded=(n+1)&~1,stride=padded*4,base=arena.used,next=base+stride*8;
  if(!Number.isSafeInteger(next)||next>arena.buffer.byteLength)return;
  // Reserve before yielding. Invalid records leave a bounded unused reservation;
  // they never rewind past another concurrent builder's published allocation.
  arena.used=next;const f=arena.f32,offset=base/4,widthOffset=(base+stride*6)/8;
  try{for(let k=0;k<n;k++){
   const j=k*5,i=k*28,id=data[i+21],x=sp[j],y=sp[j+1]+(id===0?0*data[i+23]:0),z=sp[j+2],r=sp[j+3],size=sp[j+4],width=data[i+20]===38?size:(surface?surface[k]:0);
   // Hundreds of thousands of instances pass through here during idle warm-up.
   if(!Number.isFinite(id)||!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(z)||
      !Number.isFinite(r)||!Number.isFinite(size)||!Number.isFinite(width)||r<0||(id>=950000&&id<960000))return;
   f[offset+k]=x;f[offset+padded+k]=y;f[offset+padded*2+k]=z;f[offset+padded*3+k]=r;f[offset+padded*4+k]=size;f[offset+padded*5+k]=flags[k]?1:0;arena.f64[widthOffset+k]=width;
    // Original binary32 fields and Boolean only; width stays binary64.
    // Effective Y includes the original signed-zero addition.
    if(!Object.is(f[offset+padded+k],y))return;
   if((k&63)===63){yield;if(arena.failed)return;}
  }}catch{return;}
  wasmProofs195.set(bucket,{epoch,data,sp,groups,flags,surface,count:n,arena,base,stride,lo:0,hi:0});arena.buckets++;arena.instances+=n;
 }

 function enabled(e){const state=Object.getOwnPropertyDescriptor(e,'state')?.value,d=state&&Object.getOwnPropertyDescriptor(state,'highVisibilityBatch');return !!d&&'value'in d&&d.value===true;}
 function context(planes,eye,focal,state,scratch,epoch,engine){
  if(!enabled(engine)||state.highVisibilityBatch!==true)return null;
  const j=jobs.get(engine),arena=j?.arena,trusted=wasmEngineMethods195;if(typeof scalarSelect!=="function"||!j||j.epoch!==epoch||j.failed||!packedIdleState206(engine))return null;
  if(!trusted||Y.Visibility.preparePacked206!==trusted.prepare||!arena||arena.failed||Object.getPrototypeOf(engine)!==trusted.proto||Object.getOwnPropertyDescriptor(Y.Visibility,'select')?.value!==trusted.select||Object.getOwnPropertyDescriptor(Y.Visibility,'packedSelect195')?.value!==trusted.packed||Object.getOwnPropertyDescriptor(Y.Visibility,'indexedBuckets')?.value!==trusted.indexed||!Number.isFinite(focal))return null;
  for(const[k,v]of Object.entries(trusted.methods)){const d=Object.getOwnPropertyDescriptor(engine,k)||Object.getOwnPropertyDescriptor(trusted.proto,k);if(d?.value!==v)return null;}
  const buckets=Object.getOwnPropertyDescriptor(engine,'buckets')?.value,data=Object.getOwnPropertyDescriptor(scratch,'data')?.value;
  if(!(buckets instanceof Map)||Object.getPrototypeOf(buckets)!==Map.prototype||Object.getOwnPropertyDescriptor(buckets,Symbol.iterator)||Map.prototype[Symbol.iterator]!==wasmMapIterator195||Array.prototype[Symbol.iterator]!==wasmArrayIterator195||!(data instanceof Float32Array)||Object.getPrototypeOf(scratch)!==Object.prototype)return null;
  const stateKeys=['selected','isolate','explode','vegetation','detailLOD'];
  if(Object.getPrototypeOf(state)!==Object.prototype&&Object.getPrototypeOf(state)!==null)return null;
  const values={};for(const k of stateKeys){const d=Object.getOwnPropertyDescriptor(state,k);if(d&&!('value'in d)||!d&&k in state)return null;values[k]=d?.value;}
  if(values.selected!==0||values.isolate!==0||values.explode!==0||values.vegetation!==true||![undefined,true,false].includes(values.detailLOD))return null;
  const vd=Object.getOwnPropertyDescriptor(state,'vegetationDensity');
  if(vd&&!('value'in vd)||!vd&&'vegetationDensity'in state)return null;
  if(vd?.value!==undefined&&vd.value!=='full')return null;
  if(!Array.isArray(eye)||Object.getPrototypeOf(eye)!==Array.prototype||eye.length!==3)return null;
  const xyz=[];for(let k=0;k<3;k++){const x=Object.getOwnPropertyDescriptor(eye,String(k))?.value;if(!Number.isFinite(x))return null;xyz.push(x);}
  if(!Array.isArray(planes)||Object.getPrototypeOf(planes)!==Array.prototype||planes.length<1||planes.length>32||Object.getOwnPropertyDescriptor(planes,Symbol.iterator))return null;
  const coefficients=[];for(let k=0;k<planes.length;k++){
   const p=Object.getOwnPropertyDescriptor(planes,String(k))?.value;
   if(!Array.isArray(p)||Object.getPrototypeOf(p)!==Array.prototype||p.length!==4)return null;
   for(let j=0;j<4;j++){const value=Object.getOwnPropertyDescriptor(p,String(j))?.value;if(!Number.isFinite(value))return null;coefficients.push(value);}
  }
  const token={planes,eye,focal,state,scratch,epoch,arena,xyz,coefficients,detailLOD:values.detailLOD,enabled:values.detailLOD!==false,vegetationDensity:vd?.value};wasmContexts195.add(token);return token;
 }

 function wasmProof195(bucket,data,sp,groups,planes,eye,focal,state,out,epoch,token){
  if(!token||!wasmContexts195.has(token)||token.epoch!==epoch||token.planes!==planes||token.eye!==eye||token.focal!==focal||token.state!==state||token.scratch.data!==out||token.arena.failed)return null;
  if(state.selected!==0||state.isolate!==0||state.explode!==0||state.vegetation!==true||state.detailLOD!==token.detailLOD||state.vegetationDensity!==token.vegetationDensity||(state.vegetationDensity!==undefined&&state.vegetationDensity!=='full'))return null;
  const proof=wasmProofs195.get(bucket);
  if(!proof||proof.epoch!==epoch||proof.arena!==token.arena||proof.data!==data||proof.sp!==sp||proof.groups!==groups||proof.flags!==bucket.essentialFlags||proof.surface!==bucket.surfaceWidths||proof.count!==bucket.count||data.length!==proof.count*28||sp.length!==proof.count*5||groups.length!==Math.ceil(proof.count/64)*5||proof.flags.length!==proof.count||proof.surface&&proof.surface.length!==proof.count)return null;
  if(data.buffer===out.buffer||sp.buffer===out.buffer||groups.buffer===out.buffer||proof.flags.buffer===out.buffer||proof.surface&&proof.surface.buffer===out.buffer)return null;
  return proof;
 }

 function register(proto){
  const names=['buildVisiblePlan','visibleRanges','instanceCache','groupDraws','mergePage208','schedulePackedVisibility206','cancelPackedVisibility206','scheduleHighVisibilityBatch','cancelHighVisibilityBatch'];
  wasmEngineMethods195={proto,methods:Object.fromEntries(names.map(k=>[k,proto[k]])),select:scalarSelect,packed:visibility.packedSelect195,indexed,prepare:visibility.preparePacked206};
 }
 function close(e){const j=jobs.get(e);if(!j)return;j.failed=true;if(j.idle!==undefined&&typeof cancelIdleCallback==='function')cancelIdleCallback(j.idle);j.steps?.return();j.entries?.return?.();if(j.arena){j.arena.failed=true;j.arena.token=null;j.arena.instance=j.arena.buffer=j.arena.f32=j.arena.f64=j.arena.u32=j.arena.u8=null;}jobs.delete(e);}
 function schedule(e){
  if(!enabled(e)){close(e);return;}
  if(typeof scalarSelect!=='function'||e.disposed||e.qualityPreset!=='high'||!packedIdleState206(e)||!e.bucketIndex||!e.bucketIndexEpoch||typeof requestIdleCallback!=='function'||!little)return;
  const existing=jobs.get(e);if(existing?.epoch===e.bucketIndexEpoch)return;if(existing)close(e);
  const buckets=e.buckets;if(!(buckets instanceof Map)||Object.getPrototypeOf(buckets)!==Map.prototype||Object.hasOwn(buckets,'values')||Map.prototype.values!==values)return;
  const j={epoch:e.bucketIndexEpoch,index:e.bucketIndex,buckets,entries:values.call(buckets),steps:null,idle:undefined,ready:false,failed:false,arena:null};jobs.set(e,j);
  const tick=deadline=>{
   if(jobs.get(e)!==j)return;j.idle=undefined;
   if(typeof scalarSelect!=='function'||e.disposed||!enabled(e)||e.qualityPreset!=='high'||!packedIdleState206(e)||e.bucketIndexEpoch!==j.epoch||e.bucketIndex!==j.index||e.buckets!==buckets){close(e);return;}
   const end=performance.now()+5;
   try{
    if(!j.arena){if(module===undefined){try{module=new WebAssembly.Module(kernelBytes);}catch{module=false;}}if(!module){j.failed=true;return;}const instance=new WebAssembly.Instance(module,{env:{hypot3:Math.hypot}}),buffer=instance.exports.memory.buffer;if(buffer.byteLength!==16777216)throw Error('High visibility arena size');j.arena={instance,buffer,f32:new Float32Array(buffer),f64:new Float64Array(buffer),u32:new Uint32Array(buffer),u8:new Uint8Array(buffer),classifyCalls:0,used:528384,buckets:0,instances:0,failed:false,token:null,batchCalls:0,spans:0};}
    while(deadline.timeRemaining()>.5&&performance.now()<end){if(!j.steps){const next=j.entries.next();if(next.done){j.ready=true;j.entries=null;return;}j.steps=prepareWasm195(next.value,j.epoch,j.arena);}if(j.steps.next().done)j.steps=null;}
    j.idle=requestIdleCallback(tick);
   }catch{if(j.arena)j.arena.failed=true;j.failed=true;}
  };j.idle=requestIdleCallback(tick);
 }
 function status(e){const j=jobs.get(e);if(!j)return null;const a=j.arena;return{memoryBytes:a?.buffer?.byteLength||0,usedBytes:a?.used||0,buckets:a?.buckets||0,instances:a?.instances||0,ready:j.ready,preparing:!j.ready&&!j.failed,failed:j.failed||!!a?.failed,batchCalls:a?.batchCalls||0,classifyCalls:a?.classifyCalls||0,spans:a?.spans||0};}
 function select(bucket,planes,eye,focal,state,scratch,ownedScratch,appendToStream,result={count:0,culled:0},epoch,token){
  const data=bucket.data,sp=bucket.spatial,groups=bucket.groups,out=scratch?.data,proof=ownedScratch&&appendToStream&&groups&&wasmProof195(bucket,data,sp,groups,planes,eye,focal,state,out,epoch,token);
  if(!proof)return scalarSelect(bucket,planes,eye,focal,state,scratch,ownedScratch,appendToStream,result,epoch);
  result.count=0;result.culled=0;const coarse=bucket.coarse;
  if(!sphereVisible(planes,coarse[0],coarse[1],coarse[2],coarse[3]+Math.abs(state.explode||0)*bucket.maxPart))return result;
  const a=proof.arena,enabled=state.detailLOD!==false,offset=scratch.used,n=data.length/28;let output=out,count=0,culled=0;
  try{
   if(a.token!==token){a.f64.set(token.coefficients,0);a.f64.set([...token.xyz,token.focal],128);a.token=token;}
   for(let start=0;start<n;start+=65536){
    const length=Math.min(65536,n-start),ng=Math.ceil(length/64);
    if(bucket.groupDetail instanceof Float64Array&&bucket.groupDetail.length===Math.ceil(n/64)*4&&bucket.groupRoutes instanceof Uint8Array&&bucket.groupRoutes.length===Math.ceil(n/64)){
     // Most buckets fit one batch. Keep the original views and their byte offsets.
     const first=start>>6,end=first+ng,whole=start===0&&length===n;
     a.f64.set(whole?groups:groups.subarray(first*5,end*5),33792);
     a.f64.set(whole?bucket.groupDetail:bucket.groupDetail.subarray(first*4,end*4),38912);
     a.u8.set(whole?bucket.groupRoutes:bucket.groupRoutes.subarray(first,end),344064);
     a.instance.exports.classify(ng,planes.length,enabled?1:0,1,bucket.ids.has(state.selected)?1:0);a.classifyCalls++;
    }else{
    for(let g=0;g<ng;g++){
     const k=start+g*64,q=(k>>6)*5,r=groups[q+3]+Math.abs(state.explode||0)*groups[q+4];let outside=false,inside=true,classification;
     for(const p of planes){const distance=p[0]*groups[q]+p[1]*groups[q+1]+p[2]*groups[q+2]+p[3];if(distance< -r){outside=true;break;}if(distance<r)inside=false;}
     if(outside)classification=0;
     else{
      classification=inside?3:4;
      if(inside&&!state.isolate&&state.vegetation!==false&&bucket.groupDetail&&!bucket.groupRoutes[k>>6]){
       const d=(k>>6)*4,distance=Math.hypot(groups[q]-eye[0],groups[q+1]-eye[1],groups[q+2]-eye[2]),far=distance+r,near=Math.max(0,distance-r);
       if(enabled&&((near>=260&&!bucket.ids.has(state.selected)&&near>bucket.groupDetail[d+2]*focal/1.6)||Math.max(1,near)>bucket.groupDetail[d+3]*focal/.85))classification=2;
       else if(!enabled||((far<260||far<bucket.groupDetail[d]*focal/1.6)&&Math.max(1,far)<bucket.groupDetail[d+1]*focal/.85))classification=1;
      }
     }a.u32[1024+g]=classification;
    }
    }
    culled+=a.instance.exports.batch(proof.base,proof.stride,start,length,enabled?1:0,planes.length,4096,8192);a.batchCalls++;
    const runs=a.u32[514],selected=a.u32[515],omit=!!(scratch.trackLocalIdx&&scratch.omitData);if(runs>32768||selected>length)throw Error('High visibility span bounds');
    if(!omit){const needed=offset+(count+selected)*28;if(needed>output.length){const capacity=Math.max(needed,Math.ceil(output.length*1.25));if(output.byteOffset===0&&output.byteLength===output.buffer.byteLength&&typeof output.buffer.transfer==='function')output=new Float32Array(output.buffer.transfer(capacity*4));else{const next=new Float32Array(capacity);next.set(output);output=next;}scratch.data=output;}}
    const li=scratch.trackLocalIdx?ensureLocalIdxVP(scratch,offset/28+count+selected):null,idxOff=offset/28;
    const before=count;for(let i=0;i<runs;i++){const first=a.u32[2048+i*2],size=a.u32[2049+i*2];if(!size||first<start||first+size>start+length)throw Error('High visibility span range');if(!omit)output.set(data.subarray(first*28,(first+size)*28),offset+count*28);if(li)for(let t=0;t<size;t++)li[idxOff+count+t]=first+t;count+=size;}if(count-before!==selected)throw Error('High visibility selected count');a.spans+=runs;
   }
   result.count=count;result.culled=culled;result.trackedLi=!!scratch.trackLocalIdx;result.dataOmitted=!!(scratch.trackLocalIdx&&scratch.omitData);return result;
  }catch{a.failed=true;return scalarSelect(bucket,planes,eye,focal,state,scratch,ownedScratch,appendToStream,result,epoch);}
 }
 highBatchHasProof=(bucket,epoch)=>{const p=wasmProofs195.get(bucket);return !!(p&&p.epoch===epoch&&!p.arena?.failed);};
 function end(token){if(token)wasmContexts195.delete(token);}
 return{register,schedule,close,status,context,select,end};
})();
const pickR5Reference=(()=>{const module={exports:{}};
'use strict';
// PRIVATE conditional arithmetic only. This module does not authorize a GL skip.
const TAU=2**-126,CAP=2**20,U=2**-23,N=256;
const bits=new DataView(new ArrayBuffer(8));
function step(x,up){
 if(typeof x!=='number'||Number.isNaN(x))return NaN;
 if(x===(up?Infinity:-Infinity))return x;
 if(x===0)return up?Number.MIN_VALUE:-Number.MIN_VALUE;
 bits.setFloat64(0,x,false);let hi=bits.getUint32(0,false),lo=bits.getUint32(4,false);
 if((x>0)===up){lo=(lo+1)>>>0;if(lo===0)hi=(hi+1)>>>0;}
 else{if(lo===0)hi=(hi-1)>>>0;lo=(lo-1)>>>0;}
 bits.setUint32(0,hi,false);bits.setUint32(4,lo,false);return bits.getFloat64(0,false);
}
const up=x=>step(x,true),down=x=>step(x,false),point=x=>[x,x];
const add=(a,b)=>[down(a[0]+b[0]),up(a[1]+b[1])],neg=a=>[-a[1],-a[0]],sub=(a,b)=>add(a,neg(b));
function mul(a,b){const xs=[a[0]*b[0],a[0]*b[1],a[1]*b[0],a[1]*b[1]];return[down(Math.min(...xs)),up(Math.max(...xs))];}
function divpositive(a,b){if(!(b[0]>0))throw RangeError('positive interval required');return mul(a,[down(1/b[1]),up(1/b[0])]);}
function isum(xs){let r=point(0);for(const x of xs)r=add(r,x);return r;}
function matvec(m,x){return Array.from({length:4},(_,k)=>isum(Array.from({length:4},(_,j)=>mul(point(m[j*4+k]),x[j]))));}
function envelope(box,m,vp){
 const x=[...box.map(v=>[...v]),point(1)],c=matvec(vp,matvec(m,x)),a=x.map(v=>Math.max(...v.map(Math.abs)));
 const p=Array.from({length:4},(_,k)=>isum(Array.from({length:16},(_,n)=>{const j=Math.floor(n/4),i=n%4;return mul(mul(point(Math.abs(vp[j*4+k])),point(Math.abs(m[i*4+j]))),point(a[i]));})));
 const g=mul(mul(add(point(1),isum(vp.map(y=>point(Math.abs(y))))),add(point(1),isum(m.map(y=>point(Math.abs(y)))))),add(point(1),isum(a.map(point))));
 const den=sub(point(1),point(N*U)),gamma=divpositive(point(N*U),den),ftz=divpositive(mul(point(N*TAU),g),den),e=p.map(y=>add(mul(gamma,y),ftz)[1]);
 return {q:c.map((v,k)=>[down(v[0]-e[k]),up(v[1]+e[k])]),e};
}
function vector(v,n){return (Array.isArray(v)||v instanceof Float32Array||v instanceof Float64Array)&&v.length===n&&Array.from(v).every(x=>typeof x==='number'&&Number.isFinite(x));}
function validate(box,m,vp,width,height,px,py){
 if(!Array.isArray(box)||box.length!==3||!box.every(v=>vector(v,2)&&v[0]<=v[1])||!vector(m,16)||!vector(vp,16))return 'keep_input';
 if(m[3]!==0||m[7]!==0||m[11]!==0||m[15]!==1)return 'keep_affine';
 if([...box.flatMap(v=>Array.from(v)),...m,...vp].some(y=>Math.abs(y)>CAP||(0<Math.abs(y)&&Math.abs(y)<TAU)))return 'keep_cap_or_subnormal';
 if(![width,height,px,py].every(Number.isSafeInteger)||!(width>0&&width<=32768&&height>0&&height<=32768&&px>=0&&px<width&&py>=0&&py<height))return 'keep_viewport';
 return null;
}
function pixels(q,width,height,px,py){const ndc=(n,size)=>sub(divpositive(point(2*n),point(size)),point(1)),l=ndc(px-1,width),r=ndc(px+2,width),b=ndc(py-1,height),t=ndc(py+2,height);return[sub(q[0],mul(l,q[3])),sub(mul(r,q[3]),q[0]),sub(q[1],mul(b,q[3])),sub(mul(t,q[3]),q[1])];}
function classify(box,m,vp,width,height,px,py){
 try{
 const invalid=validate(box,m,vp,width,height,px,py);if(invalid)return{stage:invalid};
 // Normalize typed-array inputs to avoid TypedArray.map coercing interval arrays.
 m=Array.from(m);vp=Array.from(vp);const {q,e}=envelope(box,m,vp);
 if(![...q.flat(),...e].every(Number.isFinite))return{stage:'keep_envelope'};
 const out={stage:'numeric',q,e};
 if(q[3][0]<2**-10||!q.slice(0,3).every(v=>-q[3][0]<v[0]&&v[1]<q[3][0]))return{...out,reason:'clipping_or_w'};
 out.stage='no_clipping';out.planeUpper=pixels(q,width,height,px,py).map(p=>p[1]);
 if(!out.planeUpper.every(Number.isFinite))return{stage:'keep_envelope'};
 if(out.planeUpper.some(x=>x<0))out.stage='conditional_skip';return out;
 }catch{return{stage:'keep_input'};}
}
const names=['w+x','w-x','w+y','w-y','w+z','w-z'];
function clippingPlanes(box,m,vp,e){const x=[...box.map(v=>[...v]),point(1)],planes=[];for(let k=0;k<3;k++)for(const sign of [1,-1]){const row=Array.from({length:4},(_,j)=>add(point(vp[j*4+3]),point(sign*vp[j*4+k]))),coef=Array.from({length:4},(_,i)=>isum(Array.from({length:4},(_,j)=>mul(row[j],point(m[i*4+j]))))),exact=isum(coef.map((v,i)=>mul(v,x[i]))),err=up(e[3]+e[k]);planes.push([down(exact[0]-err),up(exact[1]+err)]);}return planes;}
function classifyV2(box,m,vp,width,height,px,py){
 try{const old=classify(box,m,vp,width,height,px,py);if(old.stage.startsWith('keep_'))return old;const {q,e}=old,planes=clippingPlanes(box,m,vp,e);
 if(!planes.flat().every(Number.isFinite))return{stage:'keep_envelope'};
 const out={stage:'numeric',q,e,clipPlaneLower:planes.map(p=>p[0]),v1FailedPlanes:names.filter((name,i)=>(i%2===0?q[3][0]+q[Math.floor(i/2)][0]:q[3][0]-q[Math.floor(i/2)][1])<=0),failedPlanes:names.filter((name,i)=>planes[i][0]<=0)};
 if(q[3][0]<2**-10||out.failedPlanes.length)return{...out,reason:'clipping_or_w'};
 out.stage='no_clipping';out.planeUpper=pixels(q,width,height,px,py).map(p=>p[1]);if(!out.planeUpper.every(Number.isFinite))return{stage:'keep_envelope'};
 if(out.planeUpper.some(x=>x<0))out.stage='conditional_skip';return out;
 }catch{return{stage:'keep_input'};}
}
function localBox(mesh,first,count){try{if(!mesh||!Number.isSafeInteger(mesh.vertexCount)||!Array.isArray(mesh.ranges)||!mesh.ranges.length||![first,count].every(Number.isSafeInteger))return null;let end=0;for(const r of mesh.ranges){if(!vector(r,8)||!Number.isSafeInteger(r[0])||!Number.isSafeInteger(r[1])||r[0]!==end||r[0]%3||r[1]<=0||r[1]%3||[0,1,2].some(i=>r[i+2]>r[i+5]))return null;end+=r[1];if(!Number.isSafeInteger(end))return null;}if(end!==mesh.vertexCount||first<0||count<=0||first%3||count%3||first+count>end)return null;const rr=mesh.ranges.filter(r=>r[0]>=first&&r[0]+r[1]<=first+count);if(!rr.length||rr[0][0]!==first||rr.at(-1)[0]+rr.at(-1)[1]!==first+count)return null;return[0,1,2].map(i=>[Math.min(...rr.map(r=>r[i+2])),Math.max(...rr.map(r=>r[i+5]))]);}catch{return null;}}
module.exports={TAU,CAP,U,N,up,down,point,add,neg,sub,mul,divpositive,isum,matvec,envelope,clippingPlanes,classify,classifyV2,localBox};

return module.exports;})();
const pickR5Arithmetic=(()=>{const module={exports:{}};const require=name=>{if(name==='../pick-classifier-js/classifier.cjs')return pickR5Reference;throw Error('Unknown private dependency');};
'use strict';
// Private per-call arithmetic optimization. All original numerical contracts remain conditional.
const reference=require('../pick-classifier-js/classifier.cjs');
const {up,down,TAU,CAP,U,N}=reference;
const names=['w+x','w-x','w+y','w-y','w+z','w-z'];
// Per-active-call scratch frames protect against reentrant input accessors.
const pool=[];let depth=0;
const B=0,M=6,V=22,W=38,C=46,A=54,P=58,DEN=66,INV=68,GAMMA=70,FTZ=72,G=74,T=76,ROW=78,COEF=86,CLIP=94,Q=106,E=114,NDC=118,PIX=126;
function mul(s,o,al,ah,bl,bh){const a=al*bl,b=al*bh,c=ah*bl,d=ah*bh;s[o]=down(Math.min(a,b,c,d));s[o+1]=up(Math.max(a,b,c,d));}
function sumAbs(s,o,base,n){let lo=0,hi=0;for(let i=0;i<n;i++){const x=Math.abs(s[base+i]);lo=down(lo+x);hi=up(hi+x);}s[o]=down(1+lo);s[o+1]=up(1+hi);}
function matvec(s,o,mat,x,xyz){for(let k=0;k<4;k++){let lo=0,hi=0;for(let j=0;j<4;j++){const a=s[mat+j*4+k],xl=xyz&&j===3?1:s[x+j*2],xh=xyz&&j===3?1:s[x+j*2+1];mul(s,T,a,a,xl,xh);lo=down(lo+s[T]);hi=up(hi+s[T+1]);}s[o+k*2]=lo;s[o+k*2+1]=hi;}}
function arrayLike(x,n){return(Array.isArray(x)||x instanceof Float32Array||x instanceof Float64Array)&&x.length===n;}
function snapshot(s,box,m,vp,width,height,px,py){
 if(!Array.isArray(box)||box.length!==3||!arrayLike(m,16)||!arrayLike(vp,16))return'keep_input';
 for(let i=0;i<3;i++){const v=box[i];if(!arrayLike(v,2))return'keep_input';const lo=v[0],hi=v[1];if(typeof lo!=='number'||typeof hi!=='number'||!Number.isFinite(lo)||!Number.isFinite(hi)||lo>hi)return'keep_input';s[B+i*2]=lo;s[B+i*2+1]=hi;}
 for(let i=0;i<16;i++){const a=m[i],b=vp[i];if(typeof a!=='number'||typeof b!=='number'||!Number.isFinite(a)||!Number.isFinite(b))return'keep_input';s[M+i]=a;s[V+i]=b;}
 if(s[M+3]!==0||s[M+7]!==0||s[M+11]!==0||s[M+15]!==1)return'keep_affine';
 for(let i=B;i<V+16;i++){const a=Math.abs(s[i]);if(a>CAP||(a>0&&a<TAU))return'keep_cap_or_subnormal';}
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||!Number.isSafeInteger(px)||!Number.isSafeInteger(py)||!(width>0&&width<=32768&&height>0&&height<=32768&&px>=0&&px<width&&py>=0&&py<height))return'keep_viewport';
 return null;
}
function envelope(s){
 matvec(s,W,M,B,true);matvec(s,C,V,W,false);
 for(let i=0;i<3;i++)s[A+i]=Math.max(Math.abs(s[B+i*2]),Math.abs(s[B+i*2+1]));s[A+3]=1;
 for(let k=0;k<4;k++){let lo=0,hi=0;for(let j=0;j<4;j++)for(let i=0;i<4;i++){
  const a=Math.abs(s[V+j*4+k]),b=Math.abs(s[M+i*4+j]);mul(s,T,a,a,b,b);mul(s,T,s[T],s[T+1],s[A+i],s[A+i]);lo=down(lo+s[T]);hi=up(hi+s[T+1]);
 }s[P+k*2]=lo;s[P+k*2+1]=hi;}
 sumAbs(s,G,V,16);sumAbs(s,T,M,16);mul(s,G,s[G],s[G+1],s[T],s[T+1]);sumAbs(s,T,A,4);mul(s,G,s[G],s[G+1],s[T],s[T+1]);
 s[DEN]=down(1-N*U);s[DEN+1]=up(1-N*U);s[INV]=down(1/s[DEN+1]);s[INV+1]=up(1/s[DEN]);
 mul(s,GAMMA,N*U,N*U,s[INV],s[INV+1]);mul(s,FTZ,N*TAU,N*TAU,s[G],s[G+1]);mul(s,FTZ,s[FTZ],s[FTZ+1],s[INV],s[INV+1]);
 for(let k=0;k<4;k++){mul(s,T,s[GAMMA],s[GAMMA+1],s[P+k*2],s[P+k*2+1]);s[E+k]=up(s[T+1]+s[FTZ+1]);s[Q+k*2]=down(s[C+k*2]-s[E+k]);s[Q+k*2+1]=up(s[C+k*2+1]+s[E+k]);}
}
function clip(s){for(let k=0;k<3;k++)for(let n=0;n<2;n++){const sign=n===0?1:-1;
 for(let j=0;j<4;j++){const a=s[V+j*4+3],b=sign*s[V+j*4+k];s[ROW+j*2]=down(a+b);s[ROW+j*2+1]=up(a+b);}
 for(let i=0;i<4;i++){let lo=0,hi=0;for(let j=0;j<4;j++){const m=s[M+i*4+j];mul(s,T,s[ROW+j*2],s[ROW+j*2+1],m,m);lo=down(lo+s[T]);hi=up(hi+s[T+1]);}s[COEF+i*2]=lo;s[COEF+i*2+1]=hi;}
 let lo=0,hi=0;for(let i=0;i<4;i++){mul(s,T,s[COEF+i*2],s[COEF+i*2+1],i===3?1:s[B+i*2],i===3?1:s[B+i*2+1]);lo=down(lo+s[T]);hi=up(hi+s[T+1]);}
 const err=up(s[E+3]+s[E+k]),o=CLIP+(k*2+n)*2;s[o]=down(lo-err);s[o+1]=up(hi+err);
}}
function ndc(s,o,n,size){mul(s,T,2*n,2*n,down(1/size),up(1/size));s[o]=down(s[T]-1);s[o+1]=up(s[T+1]-1);}
function pixel(s,width,height,px,py){ndc(s,NDC,px-1,width);ndc(s,NDC+2,px+2,width);ndc(s,NDC+4,py-1,height);ndc(s,NDC+6,py+2,height);
 for(let i=0;i<4;i++){mul(s,T,s[NDC+i*2],s[NDC+i*2+1],s[Q+6],s[Q+7]);const q=Q+Math.floor(i/2)*2;let lo,hi;if(i%2===0){lo=s[q]+(-s[T+1]);hi=s[q+1]+(-s[T]);}else{lo=s[T]+(-s[q+1]);hi=s[T+1]+(-s[q]);}s[PIX+i*2]=down(lo);s[PIX+i*2+1]=up(hi);}
}
function classifyV2(box,m,vp,width,height,px,py){
 const index=depth++;let s=pool[index];if(!s)s=pool[index]=new Float64Array(134);
 try{const invalid=snapshot(s,box,m,vp,width,height,px,py);if(invalid)return{stage:invalid};envelope(s);
 for(let i=Q;i<E+4;i++)if(!Number.isFinite(s[i]))return{stage:'keep_envelope'};
 clip(s);for(let i=CLIP;i<CLIP+12;i++)if(!Number.isFinite(s[i]))return{stage:'keep_envelope'};
 const q=[[s[Q],s[Q+1]],[s[Q+2],s[Q+3]],[s[Q+4],s[Q+5]],[s[Q+6],s[Q+7]]],e=[s[E],s[E+1],s[E+2],s[E+3]],clipPlaneLower=[],v1FailedPlanes=[],failedPlanes=[];
 for(let i=0;i<6;i++){const lower=s[CLIP+i*2];clipPlaneLower.push(lower);if((i%2===0?s[Q+6]+s[Q+Math.floor(i/2)*2]:s[Q+6]-s[Q+Math.floor(i/2)*2+1])<=0)v1FailedPlanes.push(names[i]);if(lower<=0)failedPlanes.push(names[i]);}
 const out={stage:'numeric',q,e,clipPlaneLower,v1FailedPlanes,failedPlanes};if(s[Q+6]<2**-10||failedPlanes.length)return{...out,reason:'clipping_or_w'};
 pixel(s,width,height,px,py);out.stage='no_clipping';out.planeUpper=[];for(let i=0;i<4;i++){const upper=s[PIX+i*2+1];if(!Number.isFinite(upper))return{stage:'keep_envelope'};out.planeUpper.push(upper);if(upper<0)out.stage='conditional_skip';}return out;
 }catch{return{stage:'keep_input'};}finally{depth--;}
}
module.exports={...reference,classifyV2};

return module.exports;})();
// Engine-owned prepared-scene range qualification; ordinary picking is the fallback.
const pickR5States=new WeakMap(),pickR5Prepared=new WeakMap(),pickR5Ready=new WeakSet(),pickR5Epoch=new WeakMap(),pickR5Jobs=new WeakMap();
function pickR5Invalidate(e,reason){pickR5Epoch.set(e,(pickR5Epoch.get(e)||0)+1);e.pickCullNeedsFrame=false;const job=pickR5Jobs.get(e);if(job){cancelIdleCallback(job.id);job.resolve(false);pickR5Jobs.delete(e);}const s=pickR5States.get(e);if(s){s.enabled=false;s.active=null;s.reason=reason;}return false;}
function pickR5Publication(e,reason){if(pickR5Ready.has(e))pickR5Prepared.delete(e);pickR5Ready.delete(e);return pickR5Invalidate(e,reason);}
function pickR5Prepare(e,manifest){pickR5Publication(e,'scene-publication');pickR5Prepared.set(e,manifest);}
function pickR5AfterFrame(e){if(pickR5Ready.has(e)&&e.programsReady&&!e.disposed)e.pickCullNeedsFrame=true;}
function pickR5Idle(e,epoch){return new Promise(resolve=>{if(typeof requestIdleCallback!=='function'||pickR5Epoch.get(e)!==epoch){resolve(false);return;}const job={resolve,id:0};const tick=deadline=>{if(pickR5Epoch.get(e)!==epoch||e.disposed){pickR5Jobs.delete(e);resolve(false);return;}if(deadline.timeRemaining()<3){job.id=requestIdleCallback(tick);return;}pickR5Jobs.delete(e);resolve(true);};job.id=requestIdleCallback(tick);pickR5Jobs.set(e,job);});}
async function pickR5Hash(text){const bytes=new TextEncoder().encode(text);return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(x=>x.toString(16).padStart(2,'0')).join('');}
function pickR5EqualRanges(a,b){return Array.isArray(a)&&a.length===b.length&&a.every((r,i)=>Array.isArray(r)&&r.length===8&&r.every((v,k)=>Number.isFinite(v)&&v===b[i][k]));}
function pickR5MatchResource(m,c){return !!m&&!m.page208&&m.hash===c.hash&&m.vertexCount===c.vertexCount&&m.uniqueVertexCount===c.uniqueVertexCount&&m.indexType===c.indexType&&JSON.stringify(m.buffer)===JSON.stringify(c.buffer)&&JSON.stringify(m.indices||null)===JSON.stringify(c.indices||null)&&pickR5EqualRanges(m.ranges,c.ranges);}
function pickR5MeshDescriptor(m,meshIndex){return{meshIndex,hash:m.hash,vertexCount:m.vertexCount,uniqueVertexCount:m.uniqueVertexCount,indexType:m.indexType??null,buffer:{...m.buffer},indices:m.indices?{...m.indices}:null,ranges:m.ranges.map(r=>r.slice())};}
async function pickR5Qualify(e){
 pickR5Invalidate(e,'qualification-pending');const epoch=pickR5Epoch.get(e),current=()=>pickR5Epoch.get(e)===epoch&&!e.disposed;
 const started=performance.now();let descriptorCpuMs=0;pickR5States.set(e,{enabled:false,reason:'not-qualified',certified:new Map(),active:null,last:null});
 try{
  if(!await pickR5Idle(e,epoch))return false;
  const policy=Y.PICK_RANGE_CULL;if(!policy||policy.version!==1||!globalThis.isSecureContext||!globalThis.crypto?.subtle||!navigator.userAgentData?.getHighEntropyValues||!pickR5Ready.has(e)||!e.programsReady)return false;
  const c=JSON.parse(JSON.stringify(policy)),g=e.gl,manifest=pickR5Prepared.get(e),main=e.main?.p,source=Core.Shaders?.shaderSources?.get(main);
  if(!manifest||manifest!==Y.SCENE_PACKAGE46||manifest.sourceHash!==c.sourceHash||manifest.chunks.length!==c.chunkCount||!source||!g.getProgramParameter(main,g.LINK_STATUS)||g.isContextLost())return false;
  const ua=await navigator.userAgentData.getHighEntropyValues(['fullVersionList']);if(!current()||!ua.fullVersionList?.some(b=>b.brand==='Google Chrome'&&b.version===c.backend.browserVersion))return false;
  const ext=g.getExtension('WEBGL_debug_renderer_info'),high=g.getShaderPrecisionFormat(g.VERTEX_SHADER,g.HIGH_FLOAT);
  if(!ext||g.getParameter(ext.UNMASKED_RENDERER_WEBGL)!==c.backend.renderer||g.getParameter(ext.UNMASKED_VENDOR_WEBGL)!==c.backend.vendor||g.getParameter(g.VERSION)!==c.backend.version||g.getParameter(g.SHADING_LANGUAGE_VERSION)!==c.backend.shadingLanguage||!high||high.precision<23||high.rangeMin<127||high.rangeMax<127||g.getParameter(g.SUBPIXEL_BITS)<4)return false;
  const vertexHash=await pickR5Hash(source.vertex);if(!current()||vertexHash!==c.shaders.vertex)return false;const fragmentHash=await pickR5Hash(source.fragment);if(!current()||fragmentHash!==c.shaders.fragment)return false;
  // Copy only qualified descriptors; never freeze or trust mutable public range arrays.
  const meshes=[],chunkIds=new Set();let checkpoint=performance.now();for(const meshIndex of c.meshIndices){if(!current())return false;const m=manifest.meshes[meshIndex];if(!m?.ranges)return false;const begin=performance.now(),copy=pickR5MeshDescriptor(m,meshIndex);meshes.push(copy);chunkIds.add(m.buffer.chunk);if(m.indices)chunkIds.add(m.indices.chunk);descriptorCpuMs+=performance.now()-begin;if(performance.now()-checkpoint>=2){if(!await pickR5Idle(e,epoch))return false;checkpoint=performance.now();}}
  const chunks=[...chunkIds].sort((a,b)=>a-b).map(index=>{const x=manifest.chunks[index];return{index,sha256:x.sha256,rawBytes:x.rawBytes};});
  if(!await pickR5Idle(e,epoch))return false;const begin=performance.now(),encoded=JSON.stringify({sourceHash:manifest.sourceHash,chunks,meshes});descriptorCpuMs+=performance.now()-begin;const descriptorHash=await pickR5Hash(encoded);if(!current()||descriptorHash!==c.descriptorSHA256)return false;
  for(const m of meshes){Object.freeze(m.buffer);if(m.indices)Object.freeze(m.indices);for(const r of m.ranges)Object.freeze(r);Object.freeze(m.ranges);Object.freeze(m);}
  const t=e.pickTarget;if(!t||!Number.isSafeInteger(t.w)||!Number.isSafeInteger(t.h)||t.w<=0||t.h<=0||t.w>32768||t.h>32768||!t.f||!t.tex||!t.depth)return false;
  const oldDraw=g.getParameter(g.DRAW_FRAMEBUFFER_BINDING);let targetOK=false;
  try{g.bindFramebuffer(g.DRAW_FRAMEBUFFER,t.f);targetOK=g.checkFramebufferStatus(g.DRAW_FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE&&g.getParameter(g.SAMPLES)===0&&g.getFramebufferAttachmentParameter(g.DRAW_FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE)===g.TEXTURE&&g.getFramebufferAttachmentParameter(g.DRAW_FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.FRAMEBUFFER_ATTACHMENT_OBJECT_NAME)===t.tex&&g.getFramebufferAttachmentParameter(g.DRAW_FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE)===g.RENDERBUFFER&&g.getFramebufferAttachmentParameter(g.DRAW_FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.FRAMEBUFFER_ATTACHMENT_OBJECT_NAME)===t.depth;}finally{g.bindFramebuffer(g.DRAW_FRAMEBUFFER,oldDraw);}
  if(!targetOK)return false;
  const certified=new Map();for(const item of meshes){const m=e.meshResources[item.meshIndex];if(!pickR5MatchResource(m,item)||!m.vertexBuffer||!m.vertexPublication||(m.indexType&&!m.indexBuffer))continue;certified.set(m,{certificate:item,meshIndex:item.meshIndex,vertexBuffer:m.vertexBuffer,indexBuffer:m.indexBuffer,vertexPublication:m.vertexPublication,ranges:m.ranges});}
  if(!current()||!certified.size||e.main?.p!==main||e.pickTarget!==t||pickR5Prepared.get(e)!==manifest||!pickR5Ready.has(e))return false;
  pickR5States.set(e,{enabled:true,main,manifest,target:t,targetFrame:t.f,targetTexture:t.tex,targetDepth:t.depth,width:t.w,height:t.h,certified,active:null,last:null,reason:null});return true;
 }catch{return false;}finally{if(current())e.stats.pickQualification={wallMs:performance.now()-started,descriptorCpuMs,enabled:!!pickR5States.get(e)?.enabled};}
}
function pickR5Begin(e,t,px,py){
 const s=pickR5States.get(e),previous=s?.active||null;if(!s)return null;s.active=null;
 try{
  const state=e.state;if(state.pickRangeCull===false||!s.enabled||e.disposed||e.main?.p!==s.main||pickR5Prepared.get(e)!==s.manifest||!pickR5Ready.has(e)||t!==s.target||t.f!==s.targetFrame||t.tex!==s.targetTexture||t.depth!==s.targetDepth||t.w!==s.width||t.h!==s.height||![px,py].every(Number.isSafeInteger)||px<0||py<0||px>=t.w||py>=t.h)return previous;
  if(state.selected!==0||state.isolate!==0||!Number.isFinite(state.explode)||Math.fround(state.explode)!==0||state.inspectionMask||!e.vp||e.vp.length!==16)return previous;
  const vp=Array.from(new Float32Array(e.vp));if(!vp.every(Number.isFinite))return previous;
  s.active={vp,px,py,width:t.w,height:t.h,cache:null,logical:null,validated:new Map(),tested:0,skipped:0,skippedElements:0,kept:0};
 }catch{s.active=null;}return previous;
}
function pickR5End(e,previous){const s=pickR5States.get(e);if(!s)return;if(s.active)s.last={tested:s.active.tested,skipped:s.active.skipped,skippedElements:s.active.skippedElements,kept:s.active.kept};s.active=previous;}
function pickR5ShouldSkip(e,p,vp,cached,b,record,ranges,first,count){
 const s=pickR5States.get(e),q=s?.active;if(!s?.enabled||!q||p!==e.main||p.p!==s.main)return false;
 const keep=()=>{q.kept++;return false;};
 try{
  if(e.state.selected!==0||e.state.isolate!==0||Math.fround(e.state.explode)!==0||e.state.inspectionMask||b.count!==1||record.count!==1||!ranges||b.resource?.page208||!Number.isSafeInteger(first)||!Number.isSafeInteger(count)||first<0||count<=0||first%3||count%3)return keep();
  const uploaded=e.main.values?.uVP;if(e.main.values?.uPass!==1||!uploaded||uploaded.length!==16||vp.length!==16||q.vp.some((v,i)=>!Object.is(v,Math.fround(uploaded[i]))||!Object.is(v,Math.fround(vp[i]))))return keep();
  if(q.cache!==cached){q.cache=cached;q.logical=new Map(cached.items.map(item=>[item.record,item]));}
  const item=q.logical.get(record);if(!item||item.b!==b||item.ranges!==ranges||item.pageRange208)return keep();
  const m=b.resource,cert=s.certified.get(m);if(!cert||e.meshResources[cert.meshIndex]!==m||m.vertexBuffer!==cert.vertexBuffer||m.indexBuffer!==cert.indexBuffer||m.vertexPublication!==cert.vertexPublication||m.ranges!==cert.ranges||m.page208)return keep();
  if(!q.validated.has(m))q.validated.set(m,pickR5MatchResource(m,cert.certificate));if(!q.validated.get(m))return keep();
  const d=b.data,stream=e.instanceStreams.get(0);if(!(d instanceof Float32Array)||d.length!==28||!stream||!(stream.data instanceof Float32Array)||!Number.isSafeInteger(record.offset)||record.offset<0||!Number.isSafeInteger(stream.used)||record.offset+28>stream.used||stream.used>stream.data.length)return keep();
  const words=new Uint32Array(d.buffer,d.byteOffset,28),actual=new Uint32Array(stream.data.buffer,stream.data.byteOffset+record.offset*4,28);
  for(let i=0;i<28;i++)if(!Number.isFinite(d[i])||words[i]!==actual[i])return keep();
  if(d[22]!==0||d[3]!==0||d[7]!==0||d[11]!==0||d[15]!==1)return keep();
  const box=pickR5Arithmetic.localBox(cert.certificate,first,count);if(!box)return keep();q.tested++;
  const decision=pickR5Arithmetic.classifyV2(box,Array.from(d.subarray(0,16)),q.vp,q.width,q.height,q.px,q.py);
  if(decision.stage!=='conditional_skip')return keep(decision.reason||decision.stage);q.skipped++;q.skippedElements+=count;return true;
 }catch{return keep();}
}
const ReflectionCoverage=(()=>{
 const step=7,columns=96,rows=64,epsilon=2**-23;
 function patches(xz,indices){
  const count=indices?indices.length:xz.length/2;
  if(!count||count%3)return null;
  let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
  for(let i=0;i<xz.length;i+=2){
   x0=Math.min(x0,xz[i]);x1=Math.max(x1,xz[i]);z0=Math.min(z0,xz[i+1]);z1=Math.max(z1,xz[i+1]);
  }
  if(!(x1>x0&&z1>z0)||![x0,x1,z0,z1].every(Number.isFinite))return null;
  const nx=Math.min(96,Math.ceil((x1-x0)/step)),nz=Math.min(96,Math.ceil((z1-z0)/step));
  const sx=(x1-x0)/nx,sz=(z1-z0)/nz,used=new Uint8Array(nx*nz);
  for(let i=0;i<count;i+=3){
   const a=2*(indices?indices[i]:i),b=2*(indices?indices[i+1]:i+1),c=2*(indices?indices[i+2]:i+2);
   if(a+1>=xz.length||b+1>=xz.length||c+1>=xz.length)return null;
   const ax=xz[a],az=xz[a+1],bx=xz[b],bz=xz[b+1],cx=xz[c],cz=xz[c+1];
   const xmin=Math.max(0,Math.floor((Math.min(ax,bx,cx)-x0)/sx)-1),xmax=Math.min(nx-1,Math.floor((Math.max(ax,bx,cx)-x0)/sx)+1);
   const zmin=Math.max(0,Math.floor((Math.min(az,bz,cz)-z0)/sz)-1),zmax=Math.min(nz-1,Math.floor((Math.max(az,bz,cz)-z0)/sz)+1);
   // A separating edge must exclude the whole slightly enlarged cell.
   const winding=(bx-ax)*(cz-az)-(bz-az)*(cx-ax),sign=winding>=0?1:-1;
   const edges=[[ax,az,bx,bz],[bx,bz,cx,cz],[cx,cz,ax,az]].map(([x,z,X,Z])=>{
    const dx=-(Z-z)*sign,dz=(X-x)*sign;
    return [dx,dz,-dx*x-dz*z+Math.abs(dx)*(sx*.5+.01)+Math.abs(dz)*(sz*.5+.01)];
   });
   for(let z=zmin;z<=zmax;z++)for(let x=xmin;x<=xmax;x++){
    const idx=z*nx+x;if(used[idx])continue;
    const px=x0+(x+.5)*sx,pz=z0+(z+.5)*sz;
    if(edges.every(edge=>edge[0]*px+edge[1]*pz+edge[2]>=-.00001))used[idx]=1;
   }
  }
  // Keep the shore cells narrow, then combine filled neighbours into disjoint
  // rectangles. A patch never spans an empty cell. Bound its side length so
  // projecting its box still follows inlets when seen at an oblique angle.
  const result=[];
  for(let z=0;z<nz;z++)for(let x=0;x<nx;x++){
   if(!used[z*nx+x])continue;
   let width=Math.min(8,nx-x),bestWidth=1,bestHeight=1,bestArea=1;
   for(let zz=z;zz<Math.min(z+8,nz);zz++){
    let w=0;while(w<width&&used[zz*nx+x+w])w++;
    if(!w)break;
    width=w;
    const height=zz-z+1,area=width*height;
    if(area>bestArea){bestArea=area;bestWidth=width;bestHeight=height;}
   }
   for(let zz=z;zz<z+bestHeight;zz++)used.fill(0,zz*nx+x,zz*nx+x+bestWidth);
   result.push([x0+x*sx,z0+z*sz,x0+(x+bestWidth)*sx,z0+(z+bestHeight)*sz]);
  }
  return result.length?result:null;
 }
 function publish(resource,vertices,indices){
  if(!resource.waterBounds)return;
  if(vertices){
   resource.waterXZ=null;
   if(resource.reflectionFootprint){
    const xz=new Float32Array(vertices.length/4);
    for(let i=0;i<vertices.length;i+=8){xz[i/4]=vertices[i];xz[i/4+1]=vertices[i+2];}
    resource.waterXZ=xz;
   }
  }
  if(indices)resource.waterIndices=indices.slice();
  resource.waterPatches=null;
  if(resource.waterXZ&&(!(resource.page208?resource.originalIndexed208:resource.indexType)||resource.waterIndices))
   resource.waterPatches=patches(resource.waterXZ,resource.waterIndices);
 }
 // Matrices on a horizontal plane map (world x,z,1) to (clip x,y,w).
 function plane(m,y){return [m[0],m[8],m[4]*y+m[12],m[1],m[9],m[5]*y+m[13],m[3],m[11],m[7]*y+m[15]];}
 function transfer(main,mirror,y){
  const [a,b,c,d,e,f,g,h,i]=plane(main,y),r=plane(mirror,y);
  const adj=[e*i-f*h,c*h-b*i,b*f-c*e,f*g-d*i,a*i-c*g,c*d-a*f,d*h-e*g,b*g-a*h,a*e-b*d];
  const det=a*adj[0]+b*adj[3]+c*adj[6],scale=Math.max(...plane(main,y).map(Math.abs));
  if(!Number.isFinite(det)||Math.abs(det)<=1e-13*Math.max(1,scale**3))return null;
  // Keep the adjugate's common scale. Each resulting coefficient is affine
  // in y, including between the two outward-rounded water heights.
  return r.map((_,n)=>{const row=n-n%3,k=n%3;return r[row]*adj[k]+r[row+1]*adj[3+k]+r[row+2]*adj[6+k];});
 }
 function worldPieces(b){
  const r=b.resource,m=b.data;
  if(!r||!m||b.count!==1||b.uniformMaterial!==4||m.length!==28||m[22]!==0||
     m[1]||m[9]||m[3]||m[7]||m[11]||m[15]!==1)return null;
  // Late site meshes and procedural uploads may only have bounds measured from
  // the submitted vertices. Zero vertical extent proves a horizontal surface.
  const footprint=r.reflectionFootprint,box=footprint?null:r.waterLocalBox;
  if(!footprint&&(!b.waterMaterial||m[20]!==4||!box||box[4]!==0||!(box[3]>0&&box[5]>0)))return null;
  const source=footprint||box,localY=footprint?footprint.y:box[1],patches=footprint?r.waterPatches:null;
  if(!Number.isFinite(localY))return null;
  let saved=b.waterPieceCache;
  if(saved&&saved.source===source&&saved.patches===patches&&saved.matrix.every((v,k)=>v===m[k]))return saved;
  if(!m.every(Number.isFinite))return null;
  let pieces=box?[[box[0]-box[3],box[2]-box[5],box[0]+box[3],box[2]+box[5]]]:patches;
  if(!pieces){
   if(!footprint.polygon?.length)return null;
   const xs=footprint.polygon.map(p=>p[0]),zs=footprint.polygon.map(p=>p[1]);
   pieces=[[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]];
  }
  const y=m[5]*localY+m[13],padY=.05+32*epsilon*(Math.abs(m[5]*localY)+Math.abs(m[13])+1),rects=[];
  for(const [x0,z0,x1,z1] of pieces){
   const x=(x0+x1)*.5,z=(z0+z1)*.5,ex=(x1-x0)*.5,ez=(z1-z0)*.5;
   const X=m[0]*x+m[8]*z+m[4]*localY+m[12],Z=m[2]*x+m[10]*z+m[6]*localY+m[14];
   const px=.05+32*epsilon*(Math.abs(m[0])*(Math.abs(x)+ex)+Math.abs(m[8])*(Math.abs(z)+ez)+Math.abs(m[4]*localY)+Math.abs(m[12])+1);
   const pz=.05+32*epsilon*(Math.abs(m[2])*(Math.abs(x)+ex)+Math.abs(m[10])*(Math.abs(z)+ez)+Math.abs(m[6]*localY)+Math.abs(m[14])+1);
   rects.push([X,y,Z,Math.abs(m[0])*ex+Math.abs(m[8])*ez+px,padY,Math.abs(m[2])*ex+Math.abs(m[10])*ez+pz]);
  }
  if(!rects.every(r=>r.every(Number.isFinite)))return null;
  saved={source,patches,matrix:m.slice(0,16),rects,y,padY};b.waterPieceCache=saved;return saved;
 }
 // Clip source boxes crossing the eye before perspective division. Target
 // boxes with ambiguous depth keep the full screen as a conservative bound.
 function crossingBox(m,b,out){
  const corners=[];
  for(let n=0;n<8;n++){
   const x=b[0]+(n&1?b[3]:-b[3]),y=b[1]+(n&2?b[4]:-b[4]),z=b[2]+(n&4?b[5]:-b[5]);
   corners.push([m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[3]*x+m[7]*y+m[11]*z+m[15]]);
  }
  out[0]=out[1]=Infinity;out[2]=out[3]=-Infinity;
  // Every forward ray intersecting a finite box exits through an original
  // face. Clip those six faces in homogeneous coordinates before dividing.
  const faces=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]];
  for(const face of faces){
   let polygon=face.map(n=>corners[n]);
   for(let k=0;k<5&&polygon.length;k++){
    const distance=k===0?p=>p[2]-.0001:k===1?p=>2*p[2]+p[0]:k===2?p=>2*p[2]-p[0]:k===3?p=>2*p[2]+p[1]:p=>2*p[2]-p[1];
    const next=[];let previous=polygon[polygon.length-1],d0=distance(previous);
    for(const v of polygon){const d1=distance(v);
     if((d0>=0)!==(d1>=0)){const t=d0/(d0-d1);next.push(previous.map((a,i)=>a+t*(v[i]-a)));}
     if(d1>=0)next.push(v);previous=v;d0=d1;
    }polygon=next;
   }
   for(const v of polygon){const x=v[0]/v[2],y=v[1]/v[2];out[0]=Math.min(out[0],x);out[1]=Math.min(out[1],y);out[2]=Math.max(out[2],x);out[3]=Math.max(out[3],y);}
  }
  return out[0]<=out[2];
 }
 function project(m,b,out,clipEye=false){
  const x=b[0],y=b[1],z=b[2],ex=b[3],ey=b[4],ez=b[5];
  const w=m[3]*x+m[7]*y+m[11]*z+m[15],dw=Math.abs(m[3])*ex+Math.abs(m[7])*ey+Math.abs(m[11])*ez;
  if(w-dw<.01){if(clipEye)return crossingBox(m,b,out);out[0]=out[1]=-1.01;out[2]=out[3]=1.01;return w+dw>=.00001;}
  for(let k=0;k<2;k++){
   const mid=m[k]*x+m[4+k]*y+m[8+k]*z+m[12+k],r=Math.abs(m[k])*ex+Math.abs(m[4+k])*ey+Math.abs(m[8+k])*ez;
   const low=mid-r,high=mid+r;
   out[k]=low/(low<0?w-dw:w+dw);out[k+2]=high/(high>0?w-dw:w+dw);
  }
  return true;
 }
 function fillUV(field,xmin,ymin,xmax,ymax,padX,padY){
  const clamp=x=>Math.min(.999,Math.max(.001,x));
  const x0=Math.max(0,Math.floor((clamp(xmin)-padX)*columns)),x1=Math.min(columns,1+Math.floor((clamp(xmax)+padX)*columns));
  const y0=Math.max(0,Math.floor((clamp(ymin)-padY)*rows)),y1=Math.min(rows,1+Math.floor((clamp(ymax)+padY)*rows));
  for(let y=y0;y<y1;y++)field.fill(1,y*columns+x0,y*columns+x1);
 }
 // A stepped pool spans several heights and has almost vertical spill faces.
 // Project its complete decoded mesh box. The water program also binds this
 // window, so extrapolation at an MSAA edge cannot read an unwritten texel.
 function gardenWindow(visible,mirror,target,state,calmId){
  if(state.reflectionCoverage===false||state.specializedWater===false||state.isolate||state.explode||
     !(target?.w>0&&target.h>0)||!Number.isFinite(calmId)||!visible.water?.length)return null;
  let pool=null;
  for(const b of visible.water)if(b.uniformId===calmId){if(pool)return null;pool=b;}
  if(!pool?.waterMaterial||pool.resource?.reflectionFootprint||!pool.resource?.waterLocalBox||pool.count!==1||
     !visible.drawItems?.some(item=>item.b===pool&&!item.combinedBuckets&&!item.pageRange208))return null;
  if(visible.items.some(({b})=>b.materials.has(4)&&(b.uniformMaterial!==4||b.count!==1)))return null;
  const m=pool.data,local=pool.resource.waterLocalBox;
  if(m?.length!==28||m[21]!==calmId||m[22]!==0||m[3]||m[7]||m[11]||m[15]!==1||local.length!==6)return null;
  // Use the current instance transform even if the scene has republished it.
  const box=new Float64Array(6);
  for(let k=0;k<3;k++){
   const x=m[k]*local[0],y=m[4+k]*local[1],z=m[8+k]*local[2];
   const radius=Math.abs(m[k])*local[3]+Math.abs(m[4+k])*local[4]+Math.abs(m[8+k])*local[5];
   const rounding=32*epsilon*(Math.abs(x)+Math.abs(y)+Math.abs(z)+Math.abs(m[12+k])+radius+1);
   box[k]=x+y+z+m[12+k];box[3+k]=radius+rounding+.10;
  }
  if(!box.every(Number.isFinite))return null;
  const w=mirror[3]*box[0]+mirror[7]*box[1]+mirror[11]*box[2]+mirror[15];
  const radius=Math.abs(mirror[3])*box[3]+Math.abs(mirror[7])*box[4]+Math.abs(mirror[11])*box[5];
  if(!(w-radius>.01))return null;
  const clip=new Float64Array(4);
  if(!project(mirror,box,clip)||!clip.every(Number.isFinite))return null;
  // Include all physically projected samples, ripple distortion and a generous
  // edge apron for interpolation. The mask adds a separate filter footprint.
  const padX=.003+8/target.w,padY=.003+8/target.h,clamp=x=>Math.max(.001,Math.min(.999,x));
  const uv=new Float32Array([clamp(clip[0]*.5+.5-padX),clamp(clip[1]*.5+.5-padY),
   clamp(clip[2]*.5+.5+padX),clamp(clip[3]*.5+.5+padY)]);
  return {bucket:pool,uv};
 }
 function mark(field,rect,left,right,padX,padY){
  let xmin=Infinity,ymin=Infinity,xmax=-Infinity,ymax=-Infinity,sign=0;
  for(const h of [left,right])for(let j=0;j<4;j++){
   const x=rect[(j&1)*2],y=rect[1+(j&2)];
   const w=h[6]*x+h[7]*y+h[8],margin=64*epsilon*(Math.abs(h[6]*x)+Math.abs(h[7]*y)+Math.abs(h[8]));
   if(!Number.isFinite(w)||Math.abs(w)<=margin||sign&&Math.sign(w)!==sign)return false;
   sign=Math.sign(w);const u=(h[0]*x+h[1]*y+h[2])/w*.5+.5,v=(h[3]*x+h[4]*y+h[5])/w*.5+.5;
   if(!Number.isFinite(u)||!Number.isFinite(v))return false;
   xmin=Math.min(xmin,u);xmax=Math.max(xmax,u);ymin=Math.min(ymin,v);ymax=Math.max(ymax,v);
  }
  fillUV(field,xmin,ymin,xmax,ymax,padX,padY);
  return true;
 }
 function build(visible,main,mirror,canvas,target,state,store,garden=null){
  if(state.reflectionCoverage===false||state.isolate||state.explode||!visible.water?.length||
     !(canvas.width>=8&&canvas.height>=8&&target.w>0&&target.h>0))return null;
  const sources=[];
  if(visible.items.some(({b})=>b.materials.has(4)&&(b.uniformMaterial!==4||b.count!==1)))return null;
  for(const b of visible.water){if(b===garden?.bucket)continue;const s=worldPieces(b);if(!s)return null;sources.push(s);}
  if(store.last&&store.last.visible===visible&&store.last.sources.length===sources.length&&
     store.last.garden?.bucket===garden?.bucket&&(!garden||garden.uv.every((n,i)=>n===store.last.garden.uv[i]))&&
     sources.every((s,i)=>s===store.last.sources[i])&&store.last.main.every((n,i)=>n===main[i])&&
     store.last.mirror.every((n,i)=>n===mirror[i])&&store.last.dimensions===canvas.width+','+canvas.height+','+target.w+','+target.h)return store.last.mask;
  const field=store.field||(store.field=new Uint8Array(columns*rows));field.fill(0);
  const guard=Core.Hooks?.mirror?.guardBand(store,0)??(store?.guard||0);
   const rx=2*guard+4/canvas.width+64*epsilon,ry=2*guard+4/canvas.height+64*epsilon,rect=new Float64Array(4);
  const padX=guard+.003+3/target.w+64*epsilon,padY=guard+.003+3/target.h+64*epsilon;
  const transfers=new Map();store.last=null;
  if(garden)fillUV(field,...garden.uv,3/target.w+64*epsilon,3/target.h+64*epsilon);
  for(const s of sources){
   let h=transfers.get(s.y);
   if(!h||h.padY!==s.padY){
    h={lo:transfer(main,mirror,s.y-s.padY),hi:transfer(main,mirror,s.y+s.padY),padY:s.padY};
    if(!h.lo||!h.hi)return null;transfers.set(s.y,h);
   }
   for(const b of s.rects){
    if(!project(main,b,rect,true))continue;
    rect[0]=Math.max(-1-rx,rect[0]-rx);rect[1]=Math.max(-1-ry,rect[1]-ry);
    rect[2]=Math.min(1+rx,rect[2]+rx);rect[3]=Math.min(1+ry,rect[3]+ry);
    if(rect[0]>rect[2]||rect[1]>rect[3])continue;
    if(!mark(field,rect,h.lo,h.hi,padX,padY))return null;
   }
  }
  const stride=columns+1,table=store.table||(store.table=new Uint16Array(stride*(rows+1)));
  for(let y=0;y<rows;y++){let n=0;for(let x=0;x<columns;x++){n+=field[y*columns+x];table[(y+1)*stride+x+1]=table[y*stride+x+1]+n;}}
  const occupied=table[table.length-1],mask=occupied<columns*rows?{table,occupied,padX:3/target.w,padY:3/target.h}:null;
  store.last={visible,sources,garden,main:Array.from(main),mirror:Array.from(mirror),dimensions:canvas.width+','+canvas.height+','+target.w+','+target.h,mask};
  return mask;
 }
 // Tighten the original scissor and reject large holes before fragment shading.
 // The prefix table certifies whole 4x4-cell tiles as empty. Clearing depth
 // only inside those tiles leaves every possible water sample untouched.
 function rasterWindow(mask,scissor,target){
  if(!mask)return null;
  const t=mask.table,stride=columns+1,width=target.w,height=target.h;
  const sum=(x,y,X,Y)=>t[Y*stride+X]-t[y*stride+X]-t[Y*stride+x]+t[y*stride+x];
  const sx=scissor||[0,0,width,height];
  let l=0,r=columns,u=rows,d=0;
  while(l<r&&!sum(l,0,l+1,rows))l++;
  while(r>l&&!sum(r-1,0,r,rows))r--;
  while(d<u&&!sum(0,d,columns,d+1))d++;
  while(u>d&&!sum(0,u-1,columns,u))u--;
  const x=Math.max(sx[0],Math.floor(l*width/columns)),y=Math.max(sx[1],Math.floor(d*height/rows));
  const X=Math.min(sx[0]+sx[2],Math.ceil(r*width/columns)),Y=Math.min(sx[1]+sx[3],Math.ceil(u*height/rows));
  const rect=[x,y,Math.max(0,X-x),Math.max(0,Y-y)],holes=[];
  let previous=new Map();
  for(let j=d;j<u;j+=4){
   const end=Math.min(j+4,u),next=new Map();
   for(let i=l;i<r;){
    if(sum(i,j,Math.min(i+4,r),end)){i+=4;continue;}
    const first=i;
    do{i=Math.min(i+4,r);}while(i<r&&!sum(i,j,Math.min(i+4,r),end));
    const key=first*stride+i;
    let hole=previous.get(key);
    if(hole)hole[3]=end;else{hole=[first,j,i,end];holes.push(hole);}
    next.set(key,hole);
   }
   previous=next;
  }
  const clipped=[];
  for(const h of holes){
   const left=Math.max(x,Math.ceil(h[0]*width/columns)),bottom=Math.max(y,Math.ceil(h[1]*height/rows));
   const right=Math.min(X,Math.floor(h[2]*width/columns)),top=Math.min(Y,Math.floor(h[3]*height/rows));
   if(right>left&&top>bottom&&(right-left)*(top-bottom)>rect[2]*rect[3]*.018)
    clipped.push([left,bottom,right-left,top-bottom]);
  }
  clipped.sort((a,b)=>b[2]*b[3]-a[2]*a[3]);
  return {rect,holes:clipped.slice(0,8)};
 }
 function meshBounds(vertices,resource){
  let xmin=Infinity,ymin=Infinity,zmin=Infinity,xmax=-Infinity,ymax=-Infinity,zmax=-Infinity;
  let rootWeight=1;
  for(let i=0;i<vertices.length;i+=8){
   const x=vertices[i],y=vertices[i+1],z=vertices[i+2];
   xmin=Math.min(xmin,x);ymin=Math.min(ymin,y);zmin=Math.min(zmin,z);xmax=Math.max(xmax,x);ymax=Math.max(ymax,y);zmax=Math.max(zmax,z);
   // Collar vertices blend two root shifts with fract(U) and V. The outer
   // buttress ring uses one shift. Read the actual submitted mesh at each LOD.
   if(vertices[i+6]>=16)rootWeight=Math.max(rootWeight,Math.abs(vertices[i+6]%1)+Math.abs(vertices[i+7]));
  }
  resource.rootWeight=rootWeight;
  const a=[(xmin+xmax)*.5,(ymin+ymax)*.5,(zmin+zmax)*.5,(xmax-xmin)*.5,(ymax-ymin)*.5,(zmax-zmin)*.5];
  return a.every(Number.isFinite)?a:null;
 }
 function boundsFromRows(m,offset,count,resource,s,range,groupSize,includeWind=false){
  const local=resource?.waterLocalBox;
  const all=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity],block=all.slice(),blocks=[];
  const box=a=>[(a[0]+a[3])*.5,(a[1]+a[4])*.5,(a[2]+a[5])*.5,(a[3]-a[0])*.5+.10,(a[4]-a[1])*.5+.10,(a[5]-a[2])*.5+.10];
  for(let n=0;n<count;n++){
   const i=offset+n*28,j=n*5,staticBark=m[i+20]===6&&m[i+22]===6;
   // VERT adds wind in world space after transforming the leaf vertex. Its
   // complete orbit fits this envelope for every time and instance scale.
   const crown=includeWind&&local&&m[i+22]===1&&(m[i+20]===45||m[i+20]===46);
   const tip=crown?Math.max(0,local[1]+local[4]+.5):0;
   if(crown)range=null;
   if((m[i+22]!==0&&!staticBark&&!crown)||m[i+3]!==0||m[i+7]!==0||m[i+11]!==0||m[i+15]!==1)return null;
   let rootReach=0;
   if(local&&m[i+20]===6&&m[i+19]<-32){
    const w=m[i+27],packed=w>4095;
    const shifts=Math.max(Math.abs(m[i+24]),Math.abs(m[i+25]),Math.abs(m[i+26]),
     Math.abs(packed?(w%8192-4096)*.001:w),Math.abs(m[i+19]+(m[i+19]<-96?128:64)));
    rootReach=shifts*resource.rootWeight+(packed?Math.floor(w/8192)*.001:0);
    if(!Number.isFinite(rootReach))return null;
    if(rootReach)range=null;
   }
   for(let k=0;k<3;k++){
    const c=local?m[i+k]*local[0]+m[i+4+k]*local[1]+m[i+8+k]*local[2]+m[i+12+k]:s[j+k];
    const r=local?Math.abs(m[i+k])*local[3]+Math.abs(m[i+4+k])*local[4]+Math.abs(m[i+8+k])*local[5]+(k===1?rootReach:tip*(k===0?.4:.25))*(1+32*epsilon):s[j+3];
    const safety=local?32*epsilon*(Math.abs(m[i+k])*(Math.abs(local[0])+local[3])+Math.abs(m[i+4+k])*(Math.abs(local[1])+local[4])+Math.abs(m[i+8+k])*(Math.abs(local[2])+local[5])+Math.abs(m[i+12+k])+1):.05;
    const lo=c-r-safety,hi=c+r+safety;
    all[k]=Math.min(all[k],lo);all[k+3]=Math.max(all[k+3],hi);
    if(local){block[k]=Math.min(block[k],lo);block[k+3]=Math.max(block[k+3],hi);}
   }
   if(local&&((n+1)%groupSize===0||n===count-1)){
    const first=n-n%groupSize;
    blocks.push({first,count:n-first+1,bounds:box(block)});
    for(let k=0;k<3;k++){block[k]=Infinity;block[k+3]=-Infinity;}
   }
  }
  const a=range||all;
  if(!all.every(Number.isFinite)||!a.every(Number.isFinite)||all.slice(0,3).some((v,k)=>v>all[k+3]))return null;
  return {bounds:box(a),blocks:blocks.length>1?blocks:null};
 }
 function staticBounds(b){
  const local=b.resource?.waterLocalBox;
  if(b.waterDrawBounds!==undefined&&b.waterBoundSource===local)return b.waterDrawBounds;
  if(!b.data||!b.spatial||b.data.length!==28*b.count||b.spatial.length!==5*b.count)return null;
  const measured=boundsFromRows(b.data,0,b.count,b.resource,b.spatial,b.rangeAccept?.bounds,8);
  b.waterBoundSource=local;b.waterDrawBlocks=measured?.blocks||null;
  return b.waterDrawBounds=measured?.bounds||null;
 }
 function submittedBounds(item,stream,ground=false){
  const local=item.b.resource.waterLocalBox,{offset,count}=item.record;
  if(!local||!stream||!Number.isInteger(count)||count<2||offset<0||!Number.isInteger(offset)||
     offset+count*28>Math.min(stream.used,stream.data.length))return null;
  // The compact stream contains the exact matrices bound for this draw, even
  // after frustum selection or merging adjacent buckets sharing the same mesh.
  // Each visibility plan owns its draw items; a new plan has new offsets.
  const key=ground?'groundSubmission':'waterSubmission';
  let saved=item[key];
  if(!saved||saved.local!==local||saved.data!==stream.data||saved.offset!==offset||saved.count!==count){
   const group=ground&&count>256?8:1;
   const measured=boundsFromRows(stream.data,offset,count,item.b.resource,null,null,group,ground);
   saved=item[key]={local,data:stream.data,offset,count,measured};
  }
  return saved.measured;
 }
 function submittedRuns(mask,vp,item,stream,rect){
  const measured=submittedBounds(item,stream);
  if(!measured)return null;
  if(misses(mask,vp,measured.bounds,rect))return {kept:[],removed:item.record.count};
  return runs(mask,vp,measured.blocks,rect);
 }
 function misses(mask,m,bounds,rect){
  if(!bounds||!project(m,bounds,rect))return false;
  const x0=Math.max(0,Math.min(columns,Math.floor(((rect[0]+1)*.5-mask.padX)*columns)));
  const x1=Math.max(0,Math.min(columns,1+Math.floor(((rect[2]+1)*.5+mask.padX)*columns)));
  const y0=Math.max(0,Math.min(rows,Math.floor(((rect[1]+1)*.5-mask.padY)*rows)));
  const y1=Math.max(0,Math.min(rows,1+Math.floor(((rect[3]+1)*.5+mask.padY)*rows)));
  const t=mask.table,w=columns+1;
  return t[y1*w+x1]-t[y0*w+x1]-t[y1*w+x0]+t[y0*w+x0]===0;
 }
 function runs(mask,m,blocks,rect){
  const kept=[];let removed=0;
  for(const part of blocks){
   if(misses(mask,m,part.bounds,rect)){removed+=part.count;continue;}
   const last=kept[kept.length-1];if(last&&last[0]+last[1]===part.first)last[1]+=part.count;else kept.push([part.first,part.count]);
  }
  return removed&&kept.length<=8?{kept,removed}:null;
 }
 function ranges(mask,m,b,original,rect){
  const result=[],spans=original||[[0,b.vertexCount]],bounds=new Float64Array(6);
  const expected=spans.reduce((n,r)=>n+r[1],0);
  let cursor=0,removed=0,covered=0,end=-1;
  for(const r of b.worldRanges){
   if(r[0]<end||r[1]<0)return null;
   end=r[0]+r[1];
   while(cursor<spans.length&&spans[cursor][0]+spans[cursor][1]<=r[0])cursor++;
   if(cursor===spans.length)break;
   if(spans[cursor][0]>=end)continue;
   for(let k=0;k<6;k++)bounds[k]=r[k+2];
   const omit=misses(mask,m,bounds,rect);
   for(let i=cursor;i<spans.length&&spans[i][0]<end;i++){
    const first=Math.max(r[0],spans[i][0]),count=Math.min(end,spans[i][0]+spans[i][1])-first;
    if(count<=0)continue;
    covered+=count;
    if(omit){removed+=count;continue;}
    const last=result[result.length-1];
    if(last&&last[0]+last[1]===first)last[1]+=count;else result.push([first,count]);
   }
  }
  return covered===expected&&removed>=3072&&result.length<=(original?.length||1)+10?{kept:result,removed}:null;
 }
 function actorVisible(mask,scissor,matrix,target,bounds,rect){
  if(!bounds||(!mask&&!scissor))return true;
  if(mask&&misses(mask,matrix,bounds,rect))return false;
  if(!scissor||!target||!(target.w>0&&target.h>0))return true;
  if(!project(matrix,bounds,rect))return false;
  // GL clips the mirror at this exact pixel rectangle. Include an additional
  // pixel on every edge for raster sample positions and projection rounding.
  const [x,y,w,h]=scissor,halfW=target.w*.5,halfH=target.h*.5;
  return (rect[2]+1)*halfW>=x-1&&(rect[0]+1)*halfW<=x+w+1&&
         (rect[3]+1)*halfH>=y-1&&(rect[1]+1)*halfH<=y+h+1;
 }
 function completeWindow(visible,m,target){
   let x0=1,y0=1,x1=-1,y1=-1;
   const q=new Float64Array(4);
   for(const b of visible.water){const source=worldPieces(b);
    if(!source)return [0,0,target.w,target.h];
    for(const box of source.rects){
     if(!project(m,box,q)||q.some(n=>!Number.isFinite(n)))return [0,0,target.w,target.h];
     x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[2]);y1=Math.max(y1,q[3]);
    }
   }
   const edge=(n,dim)=>Math.max(0,Math.min(dim,(.5+n*.5)*dim));
   const px=4+Math.ceil(.012*target.w),py=4+Math.ceil(.012*target.h);
   const x=Math.max(0,Math.floor(edge(x0,target.w))-px),y=Math.max(0,Math.floor(edge(y0,target.h))-py);
   return [x,y,Math.min(target.w,Math.ceil(edge(x1,target.w))+px)-x,Math.min(target.h,Math.ceil(edge(y1,target.h))+py)-y];
  }
  return {actorVisible,completeWindow,build,misses,runs,submittedBounds,submittedRuns,ranges,rasterWindow,staticBounds,meshBounds,publish,patches,gardenWindow,columns,rows};
})();
const courtWalls=new Set(['026-north-body-0','026-west-core-2','shouren43-grey-brick-416','shouren43-plinth-416']);
function courtDetail(name){return name.startsWith('teaching-court-')||name==='site-walk-teaching-court';}
function wallPanels(b){
 const r=b.resource,v=r.wallVertices,ix=r.wallIndices,m=b.data;
 if(!v||(r.indexType&&!ix)||b.count!==1||m[22]!==0||!b.primaryOpaque||
    (b.uniformMaterial!==10&&b.uniformMaterial!==18&&b.uniformMaterial!==24))return [];
 const cache=b.wallPanelCache;
 if(cache&&cache.v===v&&cache.ix===ix&&cache.m===m)return cache.panels;
 const panels=[],vertex=j=>{const i=(ix?ix[j]:j)*8;return M.apply(m,[v[i],v[i+1],v[i+2],1]).slice(0,3);};
 const same=(p,q)=>p.every((x,k)=>x===q[k]);
 for(let i=0;i+5<r.vertexCount;i+=6){
  const a=vertex(i),b=vertex(i+1),c=vertex(i+2),d=vertex(i+5);
  if(!same(a,vertex(i+3))||!same(c,vertex(i+4)))continue;
  // Two triangles with a common diagonal must form one unbroken vertical rectangle.
  if(a[1]!==b[1]||c[1]!==d[1]||c[1]<=a[1]||a[0]!==d[0]||a[2]!==d[2]||b[0]!==c[0]||b[2]!==c[2])continue;
  panels.push([a,b,c,d]);
 }
 b.wallPanelCache={v,ix,m,panels};return panels;
}
function wallCone(points,eye,vp,clipFloor){
 const [a,b,c]=points,normal=M.norm(M.cross(M.sub(b,a),M.sub(c,a)));
 // Only a front face entirely beyond the near plane and above the reflection
 // discard plane can cover samples in this pass. Stay clear of coplanar depth.
 if(M.dot(normal,M.sub(eye,a))<=.50||points.some(p=>p[1]<clipFloor+.10||
    (vp[2]+vp[3])*p[0]+(vp[6]+vp[7])*p[1]+(vp[10]+vp[11])*p[2]+vp[14]+vp[15]<.20))return null;
 const centre=M.mul(M.add(a,c),.5),planes=[[-normal[0],-normal[1],-normal[2],M.dot(normal,a)-.50]];
 for(let i=0;i<4;i++){
  const s=M.sub(points[i],eye),t=M.sub(points[(i+1)%4],eye),n=M.norm(M.cross(s,t));
  if(M.dot(n,M.sub(centre,eye))<0)for(let k=0;k<3;k++)n[k]*=-1;
  planes.push([n[0],n[1],n[2],-M.dot(n,eye)-.08]);
 }
 return planes;
}
function behindWall(box,cone){
 return cone.every(([x,y,z,d])=>x*box[0]+y*box[1]+z*box[2]+d>
  Math.abs(x)*box[3]+Math.abs(y)*box[4]+Math.abs(z)*box[5]);
}
// Broad, closed masonry bodies resolve the sightlines along Wusi Road and
// the lake path. A name identifies a possible witness, never a hidden draw.
const landmarkWalls=new Map([['v30-box',45],['studentcenter46-atrium-rear-support-box',195],
 ['065-face-south-box',226],['v37-nong-main-wall',133]]);
const opaqueWallMaterials=new Set([2,14,18,21,24]);
function markLandmarkWall(b,name){
 const owner=landmarkWalls.get(name);
 if(owner){b.landmarkWallOwner=owner;b.resource.roofSource=true;b.resource.measureWaterBounds=true;}
}
function landmarkWallCones(item,stream,eye,vp,clipFloor,cones){
 const {b,record}=item,data=stream.data,limit=record.offset+28*record.count;
 if(item.ranges||!Number.isSafeInteger(record.offset)||record.offset<0||!Number.isSafeInteger(record.count)||record.count<=0||
    !Number.isSafeInteger(stream.used)||limit>Math.min(data.length,stream.used)||!Y.RoofCourses?.closedCube(b.resource))return;
 const cube=Y.Geo.box().v;
 for(let i=record.offset;i<limit;i+=28){
  if(data[i+21]!==b.landmarkWallOwner||!opaqueWallMaterials.has(data[i+20])||data[i+22]||
     data[i+3]||data[i+7]||data[i+11]||data[i+15]!==1||data[i+1]||data[i+4]||data[i+6]||data[i+9]||
     data[i+5]<2.35||data[i]*data[i+10]-data[i+2]*data[i+8]<=0)continue;
  const width=Math.hypot(data[i],data[i+2]),depth=Math.hypot(data[i+8],data[i+10]);
  const area=Math.max(width,depth)*data[i+5],distance2=(data[i+12]-eye[0])**2+(data[i+13]-eye[1])**2+(data[i+14]-eye[2])**2;
  if(area<100||area<.0006*distance2)continue;
  const m=data.subarray(i,i+16);
  for(let face=0;face<6;face++){
   const points=[0,1,2,5].map(j=>{const k=(6*face+j)*8;return M.apply(m,[cube[k],cube[k+1],cube[k+2],1]).slice(0,3);});
   const cone=wallCone(points,eye,vp,clipFloor);if(cone)cones.push(cone);
  }
 }
}
function hideBehindLandmarks(walls,items,stream,eye,vp,clipFloor){
 const cones=[];
 for(const wall of walls)landmarkWallCones(wall,stream,eye,vp,clipFloor,cones);
 let count=0,triangles=0,kept=0;
 if(cones.length){
  for(const item of items){
   const {b,record}=item,work=record.count*b.vertexCount/3;
   // staticBounds encloses every original instance, including rows left out
   // of the submitted stream. Only complete, stationary opaque draws qualify.
   if(work>=4800&&!item.ranges&&!b.landmarkWallOwner&&!b.animated&&b.primaryOpaque&&b.resource.waterLocalBox){
    const box=ReflectionCoverage.staticBounds(b);
    if(box&&cones.some(cone=>behindWall(box,cone))){count+=record.count;triangles+=work;continue;}
   }
   items[kept++]=item;
  }
  items.length=kept;
 }
 return {count,triangles};
}
function courtBounds(b){
 const tight=b.resource?.waterLocalBox&&ReflectionCoverage.staticBounds(b);
 if(tight)return tight;
 // Animated foliage uses the per-instance spheres with their wind allowance.
 const s=b.spatial;if(!s||s.length!==5*b.count)return null;
 if(b.courtSphereSource===s)return b.courtSphereBox;
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(let j=0;j<s.length;j+=5)for(let k=0;k<3;k++){
  lo[k]=Math.min(lo[k],s[j+k]-s[j+3]);hi[k]=Math.max(hi[k],s[j+k]+s[j+3]);
 }
 b.courtSphereSource=s;
 return b.courtSphereBox=[...lo.map((x,k)=>(x+hi[k])/2),...lo.map((x,k)=>(hi[k]-x)/2+.10)];
}
function staticAboveFloor(b,floor){
 if(b.opaqueSpatialFloor>=floor)return true;
 if(!b.resource?.waterLocalBox)return false;
 const box=ReflectionCoverage.staticBounds(b);
 return !!box&&box[1]-box[4]>=floor;
}
 class VisibilityMethods {
 prepareRanges(b){
  b.rangeAccept=null;
  // Only static single-instance meshes qualify; moving vegetation remains unchanged.
  if(b.count!==1||b.data[22]!==0||b.escalatorTreads)return;
  const m=b.data;if(m[3]||m[7]||m[11]||m[15]!==1)return;
  const transform=r=>{const c=[(r[2]+r[5])/2,(r[3]+r[6])/2,(r[4]+r[7])/2],e=[(r[5]-r[2])/2,(r[6]-r[3])/2,(r[7]-r[4])/2],out=[r[0],r[1]];
   for(let k=0;k<3;k++)out.push(m[k]*c[0]+m[4+k]*c[1]+m[8+k]*c[2]+m[12+k]);
   for(let k=0;k<3;k++)out.push(Math.abs(m[k])*e[0]+Math.abs(m[4+k])*e[1]+Math.abs(m[8+k])*e[2]+.05);
   return out;
  };
  if(b.resource.ranges){
   b.worldRanges=b.resource.ranges.map(transform);
   // A full-range acceptance proof can reuse the exact original-order merges.
   // Ambiguous planes still use the unchanged per-range tests below.
   const bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity],merged=[];
   let valid=b.worldRanges.length>0;
   for(const r of b.worldRanges){
    if(!r.every(Number.isFinite)||r[5]<0||r[6]<0||r[7]<0)valid=false;
    for(let k=0;k<3;k++){bounds[k]=Math.min(bounds[k],r[k+2]-r[k+5]);bounds[k+3]=Math.max(bounds[k+3],r[k+2]+r[k+5]);}
    const last=merged[merged.length-1];if(last&&last[0]+last[1]===r[0])last[1]+=r[1];else merged.push([r[0],r[1]]);
   }
   if(valid&&bounds.every(Number.isFinite))b.rangeAccept={bounds,merged,scale:[0,1,2].map(k=>Math.max(Math.abs(bounds[k]),Math.abs(bounds[k+3])))};
  }
  if(b.uniformMaterial===4&&b.resource.waterBounds)b.waterRanges=[transform([0,b.vertexCount,...b.resource.waterBounds])];
 }
 visibleRanges(b,planes,slot,state=this.state,waterLevel=this.waterLevel){
  if(!b.worldRanges||state.meshCulling===false)return null;
  const out=[],lift=b.data[21]===state.selected?state.explode*b.data[23]:0,clip=slot===2?(Y.CampusTerrain?.shadowFloor??.48):slot===3?waterLevel-.025:-Infinity;
  const accept=b.rangeAccept;
  if(accept){
   const a=accept.bounds,scale=accept.scale,verticalScale=scale[1]+Math.abs(lift),roundoff=32*Number.EPSILON;
   let inside=Number.isFinite(lift)&&(clip===-Infinity||(a[1]+lift-clip)>roundoff*(verticalScale+Math.abs(clip)));
   if(inside)for(const p of planes){
    const lower=p[0]*a[p[0]<0?3:0]+p[1]*(a[p[1]<0?4:1]+lift)+p[2]*a[p[2]<0?5:2]+p[3];
    const error=roundoff*(Math.abs(p[0])*scale[0]+Math.abs(p[1])*verticalScale+Math.abs(p[2])*scale[2]+Math.abs(p[3]));
    if(!(lower>error)){inside=false;break;}
   }
   if(inside)return accept.merged;
  }
  for(const r of b.worldRanges){const x=r[2],y=r[3]+lift,z=r[4];if(y+r[6]<clip)continue;
   let visible=true;for(const p of planes)if(p[0]*x+p[1]*y+p[2]*z+p[3]+Math.abs(p[0])*r[5]+Math.abs(p[1])*r[6]+Math.abs(p[2])*r[7]<0){visible=false;break;}
   if(!visible)continue;const last=out[out.length-1];if(last&&last[0]+last[1]===r[0])last[1]+=r[1];else out.push([r[0],r[1]]);
  }return out;
 }
 // Merge only adjacent, opaque, full-mesh draws with byte-contiguous instances.
 // Keep original visibility records intact for inspection and later cache rebuilds.
 groupDraws(items,clearStart,water=null){
  const drawItems=[];let drawClearStart=0;
  // Main-plan reflection consumers only inspect buckets which contain water.
  // Gather their final item order, including mixed-material fallback cases.
  const waterItems=water?[]:null,waterIndices=water?[]:null;
  for(let i=0;i<items.length;i++){
   const item=items[i],last=drawItems[drawItems.length-1];
   const pageCombined=i<clearStart&&last&&last.b.resource.page208&&this.mergePage208(last,item);
   if(pageCombined)drawItems[drawItems.length-1]=pageCombined;
   else if(i<clearStart&&last&&!last.pageRange208&&!last.record.staticBuffer&&!item.record.staticBuffer&&!last.b.megaCount&&!item.b.megaCount&&!!last.b.foliageIsotropic===!!item.b.foliageIsotropic&&!!last.b.groundMaterial===!!item.b.groundMaterial&&(last.b.ordinaryMaterial||0)===(item.b.ordinaryMaterial||0)&&(last.b.uniformMaterial===25)===(item.b.uniformMaterial===25)&&last.b.singleMaterial===item.b.singleMaterial&&!!last.b.primaryOpaque===!!item.b.primaryOpaque&&!!last.b.cullBackSafe===!!item.b.cullBackSafe&&!last.ranges&&!item.ranges&&last.b.resource===item.b.resource&&last.b.plantSeasons===item.b.plantSeasons&&last.b.vertexCount===item.b.vertexCount&&last.record.offset+last.record.count*28===item.record.offset){
    const combined=last===items[i-1]?{...last,combinedBuckets:true,record:{...last.record}}:last;
    combined.record.count+=item.record.count;drawItems[drawItems.length-1]=combined;
   }else drawItems.push(item);
   if(water&&item.b.materials.has(4)){
    waterItems.push(item);
    const drawIndex=drawItems.length-1;
    if(!waterIndices.length||waterIndices[waterIndices.length-1]!==drawIndex)waterIndices.push(drawIndex);
   }
   if(i+1===clearStart)drawClearStart=drawItems.length;
  }
  // A later merge may replace its group head. Resolve indices only after grouping.
  const reflectionSources=water?{water,items:waterItems,drawItems:waterIndices.map(i=>drawItems[i])}:null;
  return{drawItems,drawClearStart,reflectionSources};
 }
 reflectionPlanes(vp,rect,state=this.state,target=this.reflectTarget){
  if(!rect||state.reflectionFrustum===false)return M.frustum(vp);
  // Crop only the culling volume, never the raster projection. One extra
  // texel protects coverage at the scissor edge from floating point error.
  const {w,h}=target,left=Math.max(0,rect[0]-1)/w*2-1,right=Math.min(w,rect[0]+rect[2]+1)/w*2-1;
  const bottom=Math.max(0,rect[1]-1)/h*2-1,top=Math.min(h,rect[1]+rect[3]+1)/h*2-1;
  if(!(right>left&&top>bottom))return M.frustum(vp);
  const crop=Array.from(vp),sx=2/(right-left),sy=2/(top-bottom),ox=(right+left)/(right-left),oy=(top+bottom)/(top-bottom);
  for(let i=0;i<16;i+=4){crop[i]=vp[i]*sx-vp[i+3]*ox;crop[i+1]=vp[i+1]*sy-vp[i+3]*oy;}
  return M.frustum(crop);
 }
 // Only this engine's compiled-scene epoch may use indexed traversal. Any
 // supported geometry or Map membership/order edit must invalidate it first.
 resetDistantTrees(){
  if(!this.distantTreeFamilies)return;
  this.distantTreeFamilies=null;this.distantTreeHistory=null;
  if(this.distantTreeActive){
   this.visibilityCaches?.delete(0);this.visibilityCaches?.delete(3);
   this.cancelInitialVisibility?.(true);this.lastReflection=-1;
  }
 }
 invalidateBucketIndex(){this.aerialCeiling=undefined;this.resetDistantTrees?.();pickR5Publication(this,'scene-mutation');this.cancelHighVisibilityBatch?.();this.cancelPackedVisibility206?.();
  // CPU-only collectors also borrow this invalidation method.
  this.cancelInitialVisibility?.(true);
  this.bucketIndex=null;this.bucketIndexGeneration=(this.bucketIndexGeneration||0)+1;this.bucketIndexEpoch=null;
  if(this.bucketIndexIdle!==undefined&&typeof cancelIdleCallback==='function')cancelIdleCallback(this.bucketIndexIdle);
  this.bucketIndexIdle=undefined;this.bucketIndexJob=null;
 }
 // Private lower-tier metadata preparation. Original scene/index/GL work is unchanged.
 scheduleHighVisibilityBatch(){HighVisibilityBatch.schedule(this);}
 cancelHighVisibilityBatch(){HighVisibilityBatch.close(this);}
 highVisibilityBatchStatus(){return HighVisibilityBatch.status(this);}
 cancelPackedVisibility206(){
  const job=this.packedWarmup206,ready=this.packedWarmupReady206,failed=this.packedWarmupFailed206;
  if(!job&&!ready&&!failed)return;
  this.packedWarmup206=null;this.packedWarmupReady206=null;this.packedWarmupFailed206=null;
  if(job?.idle!==undefined&&typeof cancelIdleCallback==='function')cancelIdleCallback(job.idle);
  job?.steps?.return();job?.entries?.return?.();
  Y.Visibility.releaseWasm195(job?.epoch||ready||failed);
 }
 schedulePackedVisibility206(){
  if(this.disposed||!['low','medium'].includes(this.qualityPreset)||!packedIdleState206(this)||!this.bucketIndex||!this.bucketIndexEpoch||typeof requestIdleCallback!=='function')return;
  const visibility=Y.Visibility;
  if(typeof visibility?.preparePacked206!=='function'||typeof visibility.releaseWasm195!=='function')return;
  const epoch=this.bucketIndexEpoch,index=this.bucketIndex,buckets=this.buckets;
  if(this.packedWarmup206||this.packedWarmupReady206===epoch||this.packedWarmupFailed206===epoch)return;
  if(!(buckets instanceof Map)||Object.getPrototypeOf(buckets)!==Map.prototype||Object.hasOwn(buckets,'values')||Map.prototype.values!==packedMapValues206)return;
  const job={epoch,index,buckets,entries:packedMapValues206.call(buckets),steps:null,idle:undefined};this.packedWarmup206=job;
  const tick=deadline=>{
   if(this.packedWarmup206!==job)return;
   job.idle=undefined;
   if(this.disposed||!['low','medium'].includes(this.qualityPreset)||!packedIdleState206(this)||this.bucketIndexEpoch!==epoch||this.bucketIndex!==index||this.buckets!==buckets){this.cancelPackedVisibility206();return;}
   const end=performance.now()+2;
   try{
    while(deadline.timeRemaining()>.5&&performance.now()<end){
     if(!job.steps){const next=job.entries.next();if(next.done){this.packedWarmup206=null;this.packedWarmupReady206=epoch;return;}job.steps=Y.Visibility.preparePacked206(next.value,epoch);}
     if(job.steps.next().done)job.steps=null;
    }
    job.idle=requestIdleCallback(tick);
   }catch(error){this.cancelPackedVisibility206();this.packedWarmupFailed206=epoch;}
  };
  job.idle=requestIdleCallback(tick);
 }
 scheduleBucketIndex(){
  // No timer fallback: first frames and busy browsers retain original traversal.
  if(this.bucketIndex||this.bucketIndexJob||typeof requestIdleCallback!=='function')return;
  this.cancelPackedVisibility206?.();
  const epoch=this.bucketIndexEpoch=Object.freeze({generation:this.bucketIndexGeneration||0}),buckets=this.buckets,job=this.bucketIndexJob=Y.Visibility.buildBucketIndexSteps(buckets,epoch);
  const tick=deadline=>{
   this.bucketIndexIdle=undefined;
   if(this.disposed||this.bucketIndexEpoch!==epoch||this.buckets!==buckets||this.state.bucketSpatialIndex===false){if(this.bucketIndexJob===job)this.bucketIndexJob=null;return;}
   const end=performance.now()+5;
   while(deadline.timeRemaining()>.5&&performance.now()<end){const step=job.next();if(step.done){this.bucketIndex=step.value;this.bucketIndexJob=null;if(this.qualityPreset==='low'||this.qualityPreset==='medium')this.schedulePackedVisibility206();else if(this.qualityPreset==='high')this.scheduleHighVisibilityBatch?.();this.cancelInitialVisibility(true);for(const[slot,cache]of this.visibilityCaches)if(cache.generation!==epoch.generation)this.visibilityCaches.delete(slot);return;}}
   this.bucketIndexIdle=requestIdleCallback(tick);
  };
  this.bucketIndexIdle=requestIdleCallback(tick);
 }
 // A plan owns only CPU arrays/records. Real drawing remains the sole GL owner.
 visibilityViewport(){return[this.aspect,this.canvas.width,this.canvas.height,this.canvas.clientWidth,this.canvas.clientHeight,this.reflectTarget?.w,this.reflectTarget?.h].join(',');}
 visiblePlanContext(vp,slot,state=this.state,camera=this.camera,reflection=null){
  const hidden=state.inspectionMask?.objectId===state.isolate?state.inspectionMask.buckets:null;
  const lodEye=camera.eye,focal=(Core.Hooks?.detailHeight(this,slot,this.canvas.clientHeight)??this.canvas.clientHeight)/(2*Math.tan((camera.fov||.80)/2));
  if(slot===3&&!reflection)reflection={mainVP:this.vp,refVP:vp,waterLevel:this.waterLevel,scissor:this.reflectionCullRect,footprintPlanes:this.reflectionFootprintPlanes,target:this.probeRasterTarget||{w:this.reflectTarget?.w,h:this.reflectTarget?.h}};
  const waterLevel=slot===3?reflection.waterLevel:this.waterLevel;
  let stateKey=String(this.qualityPreset)+','+state.selected+','+state.isolate+','+state.explode+','+(state.detailLOD!==false)+','+(state.vegetation!==false)+','+(state.season>2.5)+','+(state.meshCulling!==false)+','+(state.deferredInstanceVAO!==false)+','+(state.bucketSpatialIndex!==false)+','+(slot===3?waterLevel:0);
  let baseKey=stateKey;
  if(slot===3&&state.reflectionFrustum!==false&&reflection.scissor){const s=reflection.scissor;stateKey+=','+s[0]+','+s[1]+','+s[2]+','+s[3];}else stateKey+=',';
  if(slot===3&&reflection.footprintPlanes){for(const fp of reflection.footprintPlanes)stateKey+=','+fp[0]+','+fp[1]+','+fp[2]+','+fp[3];}else stateKey+=',';
  if(state.routeEdges?.size){const r=','+[...state.routeEdges].join('/');stateKey+=r;baseKey+=r;}else{stateKey+=',';baseKey+=',';}
  if(hidden?.size){const h=','+[...hidden].join('/');stateKey+=h;baseKey+=h;}else{stateKey+=',';baseKey+=',';}
  // Both paths bind the complete reflection descriptor, including null fallbacks.
  if(this.qualityPreset==='high'&&state.distantDetail===true&&(slot===0||slot===3)){stateKey+='|distant-trees';baseKey+='|distant-trees';}
  if(slot===0&&this.qualityPreset==='high'&&state.distantDetail!==true){const o='|optical-crowns:'+!!state.firstPerson+':'+!!this.opticalPicking+':'+this.canvas.width+'x'+this.canvas.height;stateKey+=o;baseKey+=o;}
  if(state.courtyardOcclusion===false){stateKey+='|open-court';baseKey+='|open-court';}
  if(state.roofCourseOcclusion===false){stateKey+='|full-roofs';baseKey+='|full-roofs';}
  if(state.landmarkOcclusion===false){stateKey+='|open-landmarks';baseKey+='|open-landmarks';}
  if(state.vegetationDensity&&state.vegetationDensity!=='full'){const v='|veg:'+state.vegetationDensity;stateKey+=v;baseKey+=v;}
  let key=String(this.qualityPreset);
  for(let i=0;i<16;i++)key+=','+vp[i];
  key+=','+lodEye[0]+','+lodEye[1]+','+lodEye[2]+','+focal+','+stateKey;
  if(slot===3){
   key+='|';
   if(reflection.mainVP)for(let i=0;i<reflection.mainVP.length;i++)key+=(i?',':'')+reflection.mainVP[i];
   key+=';';
   for(let i=0;i<reflection.refVP.length;i++)key+=(i?',':'')+reflection.refVP[i];
   key+=';'+waterLevel+';'+(reflection.scissor?reflection.scissor.join(','):'null')+';'+(reflection.footprintPlanes?reflection.footprintPlanes.map(fp=>fp.join(',')).join('/'):'null')+';'+reflection.target.w+';'+reflection.target.h+';'+(state.reflectionScissor!==false)+';'+(state.reflectionFrustum!==false)+';'+(state.reflectionFootprint!==false);
  }
  return{vp,slot,state,hidden,lodEye,focal,key,nonCameraKey:stateKey,padNonCameraKey:baseKey,waterLevel,reflection};
 }
 sceneBounds(){
  const gen=this.bucketIndexGeneration||0;
  if(this._sceneBounds&&this._sceneBounds.gen===gen)return this._sceneBounds.box;
  let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity,any=false;
  for(const b of this.buckets?.values()||[]){
   if(!b.count)continue;
   const c=b.coarse;
   if(c&&c.length===4&&Number.isFinite(c[3])){
    x0=Math.min(x0,c[0]-c[3]);y0=Math.min(y0,c[1]-c[3]);z0=Math.min(z0,c[2]-c[3]);
    x1=Math.max(x1,c[0]+c[3]);y1=Math.max(y1,c[1]+c[3]);z1=Math.max(z1,c[2]+c[3]);any=true;
   }else if(b.spatial?.length>=5){
    const sp=b.spatial;
    for(let i=0;i<sp.length;i+=5){
     const r=sp[i+3];if(!Number.isFinite(r))continue;
     x0=Math.min(x0,sp[i]-r);y0=Math.min(y0,sp[i+1]-r);z0=Math.min(z0,sp[i+2]-r);
     x1=Math.max(x1,sp[i]+r);y1=Math.max(y1,sp[i+1]+r);z1=Math.max(z1,sp[i+2]+r);any=true;
    }
   }else{this._sceneBounds={gen,box:null};return null;}
  }
  const box=any?[x0,y0,z0,x1,y1,z1]:null;
  this._sceneBounds={gen,box};return box;
 }
 frustumInsidePlanes(vp,planes,rayOrigin=null,maxRayDist=Infinity){
  const inv=this.inverseVP(vp),useClamp=!!rayOrigin&&Number.isFinite(maxRayDist);
  const ox=useClamp?rayOrigin[0]:0,oy=useClamp?rayOrigin[1]:0,oz=useClamp?rayOrigin[2]:0;
  for(let cz=-1;cz<=1;cz+=2)for(let cy=-1;cy<=1;cy+=2)for(let cx=-1;cx<=1;cx+=2){
   const w=inv[3]*cx+inv[7]*cy+inv[11]*cz+inv[15];
   if(!Number.isFinite(w)||Math.abs(w)<1e-8)return false;
   const iw=1/w;let x=(inv[0]*cx+inv[4]*cy+inv[8]*cz+inv[12])*iw,y=(inv[1]*cx+inv[5]*cy+inv[9]*cz+inv[13])*iw,z=(inv[2]*cx+inv[6]*cy+inv[10]*cz+inv[14])*iw;
   if(useClamp&&cz===1){
    const rx=x-ox,ry=y-oy,rz=z-oz,len=Math.hypot(rx,ry,rz);
    if(len>maxRayDist){const s=maxRayDist/len;x=ox+rx*s;y=oy+ry*s;z=oz+rz*s;}
   }
   for(let k=0;k<planes.length;k++){
    const p=planes[k];
    if(p[0]*x+p[1]*y+p[2]*z+p[3]<0)return false;
   }
  }
  return true;
 }
 *buildVisiblePlan(context,stream,cooperative=false){
  const{vp,slot,state,hidden,lodEye,focal,waterLevel,reflection}=context,planes=context.cullPlanes||(slot===3?[...this.reflectionPlanes(vp,reflection.scissor,state,reflection.target),...(reflection.footprintPlanes||[])]:M.frustum(vp)),items=[],clear=[],water=[],selectionResult={count:0,culled:0};let submitted=0,triangles=0,culled=0,hasWater=false;
   // Gather the original water buckets as the visible list is produced. The
   // reflection plane uses only uniform, single-instance meshes in that order.
   function recordWater(b){
    if(b.uniformMaterial===4){hasWater=true;if(b.count===1)water.push(b);}
    else if(!hasWater&&b.uniformMaterial==null&&b.materials.has(4))hasWater=true;
   }
   const fullVeg=!state.vegetationDensity||state.vegetationDensity==='full';
   const mega=this.megaArena,megaReady=!!(!cooperative&&mega?.ready&&this.caps?.multiDraw);
   stream.trackLocalIdx=!!(!cooperative&&mega?.ready&&(slot===0||slot===2||slot===3));
   stream.omitData=false;
   const canOmitPass=!!(megaReady&&stream.trackLocalIdx&&fullVeg&&!state.isolate&&!state.explode&&state.deferredInstanceVAO!==false&&!this.opticalPicking&&!this.groundWitness&&(slot===0||(slot===2&&state.shadowFastPath!==false&&!!this.depthOnly)||(slot===3&&state.interacting)));
   let megaIdxLeft=mega?.idxCap||196608;
   const seenOmitSlots=canOmitPass?(this._omitSlots||(this._omitSlots=new Set())):null;seenOmitSlots?.clear();
   const fastContext195=fullVeg&&!cooperative&&(this.qualityPreset==='low'||this.qualityPreset==='medium')&&M.frustum===wasmFrustum195?Y.Visibility.wasmContext195?.(planes,lodEye,focal,state,stream,this.bucketIndexEpoch,this):null;
   const highContext=!cooperative&&this.qualityPreset==='high'&&M.frustum===wasmFrustum195?HighVisibilityBatch.context(planes,lodEye,focal,state,stream,this.bucketIndexEpoch,this):null;
   const wholeRuns=state.compactGroupPlanes!==false&&!fastContext195&&state.explode===0&&!state.isolate&&state.vegetation!==false&&(!state.vegetationDensity||state.vegetationDensity==='full')&&
    Y.Visibility.select===originalVisibilitySelect&&Y.Visibility.sphereVisible===originalSphereVisible&&M.frustum===wasmFrustum195&&
    Object.getPrototypeOf(this)===Y.Engine.prototype&&Number.isFinite(focal)&&focal>0&&
    planes.every(p=>Number.isFinite(p[3])&&Math.abs(p[3])<1e7&&Math.hypot(p[0],p[1],p[2])<=1.0000002);
   const crossingPlanes=[];
   const scenery=this.activeScenery?.(),sceneryDepth=context.isPadded?null:scenery?.walls?.forView(context),sceneryBatches=scenery?.batches,sceneryBatchFlags=sceneryBatches?.active(context);
   const interactSkipCull=!!state.interacting;
   const courtCheck=state.courtyardOcclusion!==false&&state.meshCulling!==false&&!state.isolate&&!state.explode&&!hidden&&
    this.qualityPreset==='high'&&(slot===0||slot===3)&&!interactSkipCull;
   const roofParts=Y.RoofCourses&&state.roofCourseOcclusion!==false&&state.meshCulling!==false&&
    !state.isolate&&!state.explode&&!hidden&&this.qualityPreset==='high'&&(slot===0||slot===3)&&!interactSkipCull?new Map():null;
   const sightWalls=Y.RoofCourses&&state.landmarkOcclusion!==false&&state.meshCulling!==false&&!hidden&&!state.isolate&&!state.explode&&
    this.qualityPreset==='high'&&(slot===0||slot===3)&&!interactSkipCull&&Math.abs(lodEye?.[1])<65?[]:null;
   const wallItems=[],courtItems=[];
   const staticArena=!cooperative&&!state.explode&&!state.isolate&&fullVeg&&state.vegetation!==false&&state.staticInstanceBindings!==false&&state.deferredInstanceVAO!==false?(this.staticInstanceBindings===undefined?this.prepareStaticInstanceBindings():this.staticInstanceBindings):null;
   const clipFloor=slot===3?waterLevel-.025:slot===2?(Y.CampusTerrain?.shadowFloor??.48):-Infinity;
   const plantSeason=1<<Math.min(3,Math.max(0,Math.round(state.season??1)));
   let batch=0;try{
   for(const[name,b]of (state.bucketSpatialIndex===false?this.buckets:querySpatialGrid64(this,planes,state,cooperative?[]:null))){
    if(cooperative&&++batch%16===0)yield;
    if((this.sceneStreaming46&&(!b.preparedCompiled||!b.resource?.vertexBuffer||(b.resource.indexType&&!b.resource.indexBuffer)))||this.skippedChunks46?.has(b.resource?.buffer?.chunk))continue;
    if(sceneryBatchFlags){
     let bid=b._distBatchOwner===sceneryBatches&&b._distBatchSelf===b?b._distBatchId:undefined;
     if(bid===undefined){bid=sceneryBatches.owners.get(b)??-1;b._distBatchOwner=sceneryBatches;b._distBatchSelf=b;b._distBatchId=bid;}
     if(bid>=0&&sceneryBatchFlags[bid]===1)continue;
    }
    if(sceneryDepth&&scenery.walls.hidden(b,sceneryDepth))continue;
    if((state.vegetation===false||state.vegetationDensity==='off')&&b.isVegetationBucket){culled+=b.count;continue;}
    if(b.plantSeasons&&!(b.plantSeasons&plantSeason)){culled+=b.count;continue;}
    if(state.vegetationDensity==='low'&&b.isUnderstoryBucket){culled+=b.count;continue;}
    if(state.outerPlates!==true&&(name==='ground-plate-0-top-pond-ground-cut-0'||name==='ground-plate-0-sides'||name==='weixiu-west-ground-plate'||name==='geographic-basemap-pond-ground-cut-1')){culled+=b.count;continue;}
    if(b.uniformId===1343){
     if(b.uniformMaterial===4&&state.season>2.5)continue;
     const local=b.resource?.waterLocalBox,m=b.data;
     // The running film clears the stone by only 3 mm. Its underside must
     // never fill the mirror through the lake shader's 25 mm clip tolerance.
     if(slot===3&&local&&b.count===1&&!m[1]&&!m[9]&&!state.explode&&
        m[13]+m[5]*local[1]+Math.abs(m[5])*local[4]+.0001<waterLevel)continue;
    }
    if(hidden?.has(name)||(slot===2&&(b.uniformMaterial===4||b.uniformMaterial===8||b.uniformMaterial===44||b.uniformMaterial===47))||(slot===3&&b.uniformMaterial===4))continue;
    // The source box encloses the authored vertices after their actual instance
    // transforms. Padding includes shader arithmetic error. An animated or
    // alternate mesh retains its normal visibility and fragment clipping path.
    const distant=state.distantDetail===true&&b.lodViews&&b.qualityRole==='tree'&&Y.QualityLOD?.distant?.prepare(this,b,context);
    if((slot===0||slot===3||(slot===2&&b.shadowOpaqueSafe))&&state.staticInstanceBindings!==false&&b.megaCount>0&&b.resource===b.megaResource&&b._staticRecord?.staticBuffer&&b.uniformMaterial!==44&&b.uniformMaterial!==47&&!b.ranges&&!b.worldRanges&&!b.hasRouteId&&b.uniformMaterial!==17&&!state.explode&&!state.isolate&&!(courtCheck&&(b.resource?.courtWall||b.uniformId===92))&&!(roofParts&&b.roofRole)&&!(sightWalls&&b.landmarkWallOwner)){
     const lodChoice=scenery?.records?scenery.fastView(b,context):null;
     if(lodChoice!==undefined){
      const tb=lodChoice||b;
      if(tb.megaCount>0&&tb.resource===tb.megaResource&&tb._staticRecord?.staticBuffer){
       const c=tb.coarse,instCount=tb.megaInstCount||1;
       if(c[1]+c[3]<clipFloor){culled+=instCount;continue;}
       if(!(instCount>1&&c[1]-c[3]<clipFloor)){
        let outside=false,inside=true;
        for(let pi=0;pi<planes.length;pi++){const p=planes[pi],d=p[0]*c[0]+p[1]*c[1]+p[2]*c[2]+p[3];if(d<-c[3]){outside=true;break;}if(instCount>1&&d<c[3]+.002)inside=false;}
        if(outside){culled+=instCount;continue;}
        if(instCount===1||(!b.lodViews&&(inside||instCount<=4))){
         const dx=c[0]-lodEye[0],dy=c[1]-lodEye[1],dz=c[2]-lodEye[2],distSq=dx*dx+dy*dy+dz*dz;
         let needPerInst=false;
         if(state.detailLOD!==false){
          const sw=tb.surfaceWidths?.[0]||(tb.uniformMaterial===38?tb.spatial?.[4]:0);
          if(sw&&Math.max(1,distSq)>(sw*focal/.85)**2){if(instCount===1){culled++;continue;}needPerInst=true;}
          const farDist=Math.sqrt(distSq)+c[3],nearDist=Math.max(0,Math.sqrt(distSq)-c[3]);
          if(!tb.allEssential&&tb.uniformId!==state.selected&&farDist>=260&&(tb.minDetailSize*focal/1.6<=farDist)){
           if(nearDist>=260&&tb.maxDetailSize>0&&tb.maxDetailSize*focal/1.6<=nearDist){culled+=instCount;continue;}
           if(instCount===1){culled++;continue;}
           if(tb.minDetailSize>0)needPerInst=true;
          }
         }
         if(!needPerInst){
          items.push({b:tb,record:tb._staticRecord,ranges:null});
          submitted+=instCount;triangles+=tb.vertexCount/3*instCount;
          continue;
         }
        }
       }
      }
     }
    }
    if(!distant&&!state.explode&&b.resource?.waterLocalBox&&(b.count<=256||b.waterDrawBounds)&&
       (this.qualityPreset==='high'||!b.lodViews)){
     const box=ReflectionCoverage.staticBounds(b);
     if(box){
      let outside=box[1]+box[4]<clipFloor;
      for(let i=0;!outside&&i<planes.length;i++){
       const p=planes[i];
       outside=p[0]*box[0]+p[1]*box[1]+p[2]*box[2]+p[3]+
        Math.abs(p[0])*box[3]+Math.abs(p[1])*box[4]+Math.abs(p[2])*box[5]<-.01;
      }
      if(outside){culled+=b.count;continue;}
     }
    }
    const staticEntry=staticArena&&b.staticFastEligible&&!distant&&!b.lodViews&&!b.resource?.page208&&!b.resource?.opticalCrowns&&!b.resource?.opticalStems?.indices&&!b.roofRole&&!b.landmarkWallOwner&&!b.waterMaterial&&!b.groundMaterial&&!(courtCheck&&(b.resource?.courtWall||b.uniformId===92))&&!(scenery?.records&&b.count>1)?(b._staticEntry||staticArena.entries.get(b)):null;
    if(staticEntry&&staticEntry.count===b.count){
     const c=b.coarse;
     let outside=false,inside=true;
     for(let pi=0;pi<planes.length;pi++){
      const p=planes[pi],dist=p[0]*c[0]+p[1]*c[1]+p[2]*c[2]+p[3];
      if(dist<-c[3]){outside=true;break;}
      if(dist<c[3]+.002)inside=false;
     }
     if(outside){culled+=b.count;continue;}
     if(inside||b.count<=16){
      const farDist=Math.hypot(c[0]-lodEye[0],c[1]-lodEye[1],c[2]-lodEye[2])+c[3];
      if(state.detailLOD===false||b.allEssential||farDist<260||(b.minDetailSize*focal/1.6>farDist)){
       const ranges=scenery?.terrain?.visible(b,planes,slot,state)??this.visibleRanges(b,planes,slot,state,waterLevel);
       if(ranges&&!ranges.length)continue;
       if(!ranges&&!(scenery?.records&&scenery.prepare(b))){
        const record={offset:staticEntry.offset,count:b.count,staticBuffer:staticEntry.buffer,vao:null},item={b,record,ranges:null};
        recordWater(b);
        if(b.uniformMaterial===44||b.uniformMaterial===47){
         const x=b.spatial[0],y=b.spatial[1],z=b.spatial[2];
         item.depth=(vp[2]*x+vp[6]*y+vp[10]*z+vp[14])/(vp[3]*x+vp[7]*y+vp[11]*z+vp[15]);clear.push(item);
        }else items.push(item);
        submitted+=b.count;triangles+=b.vertexCount/3*b.count;
        continue;
       }
      }
     }
    }
    const prevStreamUsed=stream.used;
    selectionResult.trackedLi=false;selectionResult.dataOmitted=false;
    const scOpt=scenery?.records?scenery.prepare(b):null;
    const scOmitOk=!scOpt||(scOpt.mid?.megaSlot>=0&&(scOpt.distantTrunk||scOpt.far)?.megaSlot>=0);
    const omitBucket=!!(canOmitPass&&b.count>=2&&megaIdxLeft>=8192&&b.megaCount>0&&b.resource===b.megaResource&&b.megaSlot>=0&&!seenOmitSlots.has(b.megaSlot)&&!b.opticalCrown&&!b.escalatorTreads&&!b.waterMaterial&&b.uniformMaterial!==47&&!b.lodViews&&!b.resource?.opticalCrowns&&!b.resource?.opticalStems?.indices&&!(roofParts&&b.roofRole)&&!(sightWalls&&b.landmarkWallOwner)&&!b.ranges&&!b.worldRanges&&!(slot===3&&b.hasSpecialMixed)&&!(slot===0&&b.distantRoofFit)&&!(slot===2&&!this.shadow?._mega&&(!b.shadowOpaqueSafe||!staticAboveFloor(b,clipFloor)))&&scOmitOk);
    stream.omitData=omitBucket;
    const result=(highContext&&highBatchHasProof(b,this.bucketIndexEpoch)?HighVisibilityBatch.select(b,planes,lodEye,focal,state,stream,true,true,selectionResult,this.bucketIndexEpoch,highContext):null)||(wholeRuns&&b.groupRunEligible?gatherGroups(b,planes,lodEye,focal,state,stream,selectionResult,crossingPlanes):null)||(stream.trackLocalIdx&&!state.isolate&&!state.explode&&b.megaSlot>=0&&b.count>=2?selectSmallTracked(b,planes,lodEye,focal,state,stream,selectionResult):null)||(fastContext195?Y.Visibility.packedSelect195(b,planes,lodEye,focal,state,stream,true,true,selectionResult,this.bucketIndexEpoch,fastContext195):Y.Visibility.select(b,planes,lodEye,focal,state,stream,true,true,selectionResult,this.bucketIndexEpoch));
    stream.omitData=false;
    if(result.count&&!fullVeg&&(state.vegetationDensity==='medium'||state.vegetationDensity==='low'))culled+=Y.QualityLOD?.filterDensity?.(b,state,stream,result)||0;
    culled+=result.culled;if(!result.count){stream.used=prevStreamUsed;continue;}
    const sceneryParts=scenery?.select(b,context,result.count,stream,result.trackedLi,result.dataOmitted);
    const optical=sceneryParts||(!result.dataOmitted&&(b.resource?.opticalCrowns||b.resource?.opticalStems?.indices)&&(!state.vegetationDensity||state.vegetationDensity==='full')&&Y.OpticalCrowns?.partition(this,b,context,stream,result.count));
    const qualityParts=!optical&&!result.dataOmitted&&(distant?Y.QualityLOD.distant.partition(this,b,context,stream,result.count,distant):
     (state.vegetationDensity==='medium'||state.vegetationDensity==='low')&&b.lodViews&&b.qualityRole==='tree'?Y.QualityLOD?.partitionDensity?.(this,b,context,stream,result.count):
     b.lodViews&&!state.isolate&&!state.explode?Y.QualityLOD.partition(this,b,context,stream,result.count):null);
    const parts=optical||qualityParts;
    if(parts){
     const preserveLi=!!(result.trackedLi&&(sceneryParts||(qualityParts&&!distant)));
     let allStatic=state.staticInstanceBindings!==false;
     for(const part of parts){
      recordWater(part.b);const pb=part.b;
      const usePartStatic=state.staticInstanceBindings!==false&&pb.megaCount>0&&pb.resource===pb.megaResource&&pb._staticRecord?.staticBuffer&&part.count===(pb.megaInstCount||1);
      if(!usePartStatic)allStatic=false;
      const record=usePartStatic?pb._staticRecord:this.instanceCache(pb,slot,part.count,stream,null,state.deferredInstanceVAO!==false);
      if(!usePartStatic&&preserveLi){record.hasLocalIdx=true;if(result.dataOmitted){record._dataOmitted=true;megaIdxLeft-=part.count;}}
      items.push({b:pb,record,ranges:null});submitted+=part.count;triangles+=pb.vertexCount/3*part.count;
     }
     if(result.dataOmitted&&parts.length===1&&parts[0].b.megaSlot>=0)seenOmitSlots.add(parts[0].b.megaSlot);
     if(allStatic)stream.used=prevStreamUsed;
     continue;
    }
    const ranges=scenery?.terrain?.visible(b,planes,slot,state)??this.visibleRanges(b,planes,slot,state,waterLevel);if(ranges&&!ranges.length){stream.used=prevStreamUsed;continue;}
    const useMegaStatic=state.staticInstanceBindings!==false&&(!ranges||b.count===1)&&b.megaCount>0&&b.resource===b.megaResource&&b._staticRecord?.staticBuffer&&result.count===(b.megaInstCount||1)&&!state.explode&&!state.isolate&&!(courtCheck&&(b.resource?.courtWall||b.uniformId===92))&&!(roofParts&&b.roofRole)&&!(sightWalls&&b.landmarkWallOwner);
    if(useMegaStatic)stream.used=prevStreamUsed;
    const record=useMegaStatic?b._staticRecord:this.instanceCache(b,slot,result.count,stream,null,state.deferredInstanceVAO!==false),item={b,record,ranges};recordWater(b);
    if(!useMegaStatic&&result.trackedLi){record.hasLocalIdx=true;if(result.dataOmitted){record._dataOmitted=true;seenOmitSlots.add(b.megaSlot);megaIdxLeft-=result.count;}}
    if(sightWalls&&b.landmarkWallOwner&&!ranges)sightWalls.push(item);
    if(roofParts&&b.roofRole&&!ranges)roofParts.set(name,item);
    if(courtCheck&&!ranges){
     if(b.resource?.courtWall&&record.count===1&&courtWalls.has(name))wallItems.push(b);
     else if(b.uniformId===92&&b.uniformMaterial!==44&&b.uniformMaterial!==47&&courtDetail(name))courtItems.push(item);
    }
    if(b.uniformMaterial===44||b.uniformMaterial===47){
     // One pane per bucket, sorted only when the visibility cache changes.
     const x=b.spatial[0],y=b.spatial[1]+(b.data[21]===state.selected?(state.explode||0)*b.data[23]:0),z=b.spatial[2];
     item.depth=(vp[2]*x+vp[6]*y+vp[10]*z+vp[14])/(vp[3]*x+vp[7]*y+vp[11]*z+vp[15]);clear.push(item);
    }else items.push(item);
    submitted+=result.count;triangles+=(ranges?ranges.reduce((s,r)=>s+r[1],0):b.vertexCount)/3*result.count;
   }
   const roofHidden=roofParts?.size?Y.RoofCourses.apply(roofParts,stream,
    slot===3?[lodEye[0],2*waterLevel-lodEye[1],lodEye[2]]:lodEye,vp,clipFloor):0;
   triangles-=roofHidden;
   let courtHidden=0;
   if(courtItems.length&&wallItems.length){
    const eye=slot===3?[lodEye[0],2*waterLevel-lodEye[1],lodEye[2]]:lodEye;
    const panels=wallItems.flatMap(wallPanels),cones=[];
    // An opaque plinth and its brick wall can certify one continuous face
    // only when both submitted quads share the complete horizontal edge.
    const brick=this.buckets.get('shouren43-grey-brick-416'),plinth=this.buckets.get('shouren43-plinth-416');
    if(wallItems.includes(brick)&&wallItems.includes(plinth)){
     for(const low of wallPanels(plinth))for(const high of wallPanels(brick)){
      if(low[3].every((x,k)=>x===high[0][k])&&low[2].every((x,k)=>x===high[1][k]))
       panels.push([low[0],low[1],high[2],high[3]]);
     }
    }
    for(const panel of panels){
     const cone=wallCone(panel,eye,vp,clipFloor);if(cone)cones.push(cone);
    }
    const hiddenItems=new Set();
    if(cones.length)for(const item of courtItems){
     const box=courtBounds(item.b);
     if(box&&cones.some(cone=>behindWall(box,cone))){
      hiddenItems.add(item);const n=item.record.count;courtHidden+=n;culled+=n;submitted-=n;triangles-=n*item.b.vertexCount/3;
     }
    }
    if(hiddenItems.size){
     let kept=0;for(const item of items)if(!hiddenItems.has(item))items[kept++]=item;
     items.length=kept;
    }
   }
   let landmarkHidden=0;
   if(sightWalls?.length){
    const eye=slot===3?[lodEye[0],2*waterLevel-lodEye[1],lodEye[2]]:lodEye;
    const result=hideBehindLandmarks(sightWalls,items,stream,eye,vp,clipFloor);
    landmarkHidden=result.triangles;triangles-=landmarkHidden;culled+=result.count;submitted-=result.count;
   }
   const clearStart=items.length;clear.sort((a,b)=>b.depth-a.depth);items.push(...clear);
   // The gallery is baked after the campus shell. From the north lane its
   // opaque frontage covers most of the screen. Submit these visible records
   // first so depth testing can reject the campus behind them. Keep the saved
   // visibility records, instance-buffer offsets and sorted clear pass intact.
   let drawOrder=items;
   if(slot===0&&!state.isolate&&!state.explode&&lodEye?.[1]<24&&
      lodEye[0]>-246&&lodEye[0]<-141&&lodEye[2]>469&&lodEye[2]<516){
    const front=[],rest=[];
    for(let i=0;i<clearStart;i++){
     const item=items[i];
     if(item.b.qualityKey?.startsWith('jiayuan181-focus-north-'))front.push(item);
     else rest.push(item);
    }
    if(front.length)drawOrder=front.concat(rest,items.slice(clearStart));
   }
   const grouped=this.groupDraws(drawOrder,clearStart,slot===0&&hasWater?water:null);
   if((slot===0||slot===3)&&!state.isolate&&!state.explode&&state.shaderDrawSort!==false&&grouped.drawClearStart>1){
    const dItems=grouped.drawItems,dClear=grouped.drawClearStart;
    const gx=lodEye[0],gy=slot===3?2*waterLevel-lodEye[1]:lodEye[1],gz=lodEye[2];
    const nearDistOf=it=>{
     const b=it.b,w=b.waterDrawBounds;
     if(w){const dx=Math.max(0,Math.abs(gx-w[0])-w[3]),dy=Math.max(0,Math.abs(gy-w[1])-w[4]),dz=Math.max(0,Math.abs(gz-w[2])-w[5]);return Math.hypot(dx,dy,dz);}
     const c=b.coarse;
     return c?Math.max(0,Math.hypot(c[0]-gx,c[1]-gy,c[2]-gz)-c[3]):0;
    };
    const shaderRank=it=>{
     const b=it.b;if(b._shaderRank!==undefined&&(slot!==3&&!(slot===0&&lodEye?.[1]>100)))return b._shaderRank;
     const u=b.uniformMaterial;
     if(b.waterMaterial)return 100;
     if(b.foliageMaterial||u===45||u===46)return b.foliageIsotropic?200:201;
     if(u===16)return 202;
     if(u===8)return 208;
     if(slot===3&&this.megaArena?.ready&&this.caps?.multiDraw&&this.reflectOpaque?._mega&&!b.hasSpecialMixed&&b.megaCount>0&&b.resource===b.megaResource&&!b.opticalCrown&&!b.escalatorTreads&&!it.combinedBuckets&&!it.pageRange208)return 90;
     if(u===25)return (slot===0&&b.distantRoofFit&&this.distantCeramic&&state.distantCeramic!==false&&!state.isolate&&!state.explode&&Core.Shaders.distantCeramic(b,lodEye))?9:10;
     if(b.ordinaryMaterial===21)return 11;
     if(b.ordinaryMaterial===6)return 12;
     if(b.groundMaterial)return 13;
     if(b.primaryOpaque&&b.singleMaterial!==null){
      if(slot===3&&(it.combinedBuckets||it.pageRange208||!staticAboveFloor(b,waterLevel-.025)))return 96;
      const sm=b.singleMaterial;
      if((slot===3||lodEye?.[1]>100)&&sm>=18&&sm!==21&&sm!==25&&sm!==28&&sm!==31&&sm!==40&&sm!==55&&sm!==56&&sm<60)return 94;
      if((slot===3||lodEye?.[1]>260)&&sm!==0&&sm!==3&&sm!==6&&sm!==15&&sm!==21&&sm!==25&&sm!==28&&sm!==31&&sm!==40&&sm!==55&&sm!==56&&sm<60)return 91;
      return 20+sm;
     }
     if(slot===3&&b.primaryOpaque&&(it.combinedBuckets||it.pageRange208||!staticAboveFloor(b,waterLevel-.025)))return 96;
     return b.primaryOpaque?(b.hasSpecialMixed?95:90+(b.archMixedTier||0)):96;
    };
    const isFullMega=it=>!it.combinedBuckets&&!it.pageRange208&&(!it.ranges||it.b.count===1)&&it.b.megaCount>0&&it.b.resource===it.b.megaResource&&!it.b.opticalCrown&&it.b.megaSlot>=0&&!it.b.escalatorTreads&&!(slot===0&&it.b.distantRoofFit)?0:1;
    const nearSolids=[],farSolids=[],groundLayer=[],waterLayer=[],cutoutLayer=[];
    const overviewCutout=slot===3||(lodEye?.[1]>60);
    for(let i=0;i<dClear;i++){
     const it=dItems[i],b=it.b,u=b.uniformMaterial;
     if(b.waterMaterial)waterLayer.push(it);
     else if(u===45||u===46||u===16||u===8||u===3){
      const s=u===3?199:shaderRank(it),c=b.cullBackSafe?1:0,m=isFullMega(it),d=overviewCutout?0:Math.min(16383,Math.floor(nearDistOf(it)/12));
      it._sortKey=(s<<16)|(c<<15)|(m<<14)|d;cutoutLayer.push(it);
     }else if(b._isGroundLayer??Core.GpuArena.GROUND_LAYER_RE.test(b.qualityKey||'')){
      const s=shaderRank(it),c=b.cullBackSafe?1:0,m=isFullMega(it);
      it._sortKey=(s<<16)|(c<<15)|(m<<14);groundLayer.push(it);
     }else{
      const nd=nearDistOf(it),s=shaderRank(it),c=b.cullBackSafe?1:0,m=isFullMega(it);
      if(slot===0&&nd<65){it._sortKey=(s<<16)|(c<<15)|(m<<14)|Math.min(16383,Math.floor(nd/25));nearSolids.push(it);}
      else{it._sortKey=(s<<16)|(c<<15)|(m<<14)|Math.min(16383,Math.floor(nd/70));farSolids.push(it);}
     }
    }
    const bySortKey=(a,b)=>a._sortKey-b._sortKey;
    nearSolids.sort(bySortKey);farSolids.sort(bySortKey);groundLayer.sort(bySortKey);cutoutLayer.sort(bySortKey);
    let write=0,opaqueSolidEnd=dClear;
    if(slot===3){
     for(let i=0;i<groundLayer.length;i++)dItems[write++]=groundLayer[i];
     for(let i=0;i<farSolids.length;i++)dItems[write++]=farSolids[i];
     for(let i=0;i<waterLayer.length;i++)dItems[write++]=waterLayer[i];
     for(let i=0;i<cutoutLayer.length;i++)dItems[write++]=cutoutLayer[i];
    }else{
     for(let i=0;i<nearSolids.length;i++)dItems[write++]=nearSolids[i];
     for(let i=0;i<farSolids.length;i++)dItems[write++]=farSolids[i];
     for(let i=0;i<groundLayer.length;i++)dItems[write++]=groundLayer[i];
     for(let i=0;i<waterLayer.length;i++)dItems[write++]=waterLayer[i];
     for(let i=0;i<cutoutLayer.length;i++)dItems[write++]=cutoutLayer[i];
    }
    opaqueSolidEnd=write;
    grouped.opaqueSolidEnd=opaqueSolidEnd;
   }
  return{items,clearStart,...grouped,submitted,triangles:Math.round(triangles),culled,courtHidden,roofHidden,landmarkHidden,hasWater,water,stream,sceneryBatchFlags:sceneryBatchFlags?new Uint8Array(sceneryBatchFlags):null};
  }finally{stream.omitData=false;if(fastContext195)Y.Visibility.endWasmContext195(fastContext195);HighVisibilityBatch.end(highContext);}
 }
 cancelInitialVisibility(clearPlans=false){
  if(this.initialVisibilityIdle!==undefined&&typeof cancelIdleCallback==='function')cancelIdleCallback(this.initialVisibilityIdle);
  this.initialVisibilityIdle=undefined;
  if(this.initialVisibilityJob||this.initialReflectionWait){this.initialVisibilityJob?.steps?.return();this.initialVisibilityJob=null;this.initialReflectionWait=null;if(this.initialVisibilityStats)this.initialVisibilityStats.cancelled=true;}
  if(clearPlans){this.initialVisibilityPlans=null;if(this.initialVisibilityStats)this.initialVisibilityStats.retainedBytes=0;}
 }
 cancelInitialReflection(){
  const job=this.initialVisibilityJob;
  if(job?.reflection){
   if(this.initialVisibilityIdle!==undefined&&typeof cancelIdleCallback==='function')cancelIdleCallback(this.initialVisibilityIdle);
   this.initialVisibilityIdle=undefined;job.steps?.return();this.initialVisibilityJob=null;
  }
  this.initialReflectionWait=null;this.initialVisibilityPlans?.delete(3);
  if(this.initialVisibilityStats){this.initialVisibilityStats.reflectionCancelled=true;this.initialVisibilityStats.retainedBytes=(this.initialVisibilityJob?.stream?.data.byteLength||0)+[...(this.initialVisibilityPlans?.values()||[])].reduce((bytes,item)=>bytes+item.plan.stream.data.byteLength,0);}
 }
 preparedVertexPublished(resource){
  // This runs only after the actual mesh publication succeeds, including page208.
  resource.vertexPublication=(resource.vertexPublication||0)+1;
  const wait=this.initialReflectionWait;
  if(wait?.pending.delete(resource)){
   if(this.initialVisibilityStats)this.initialVisibilityStats.reflectionWaitingResources=wait.pending.size;
   try{if(!wait.pending.size)this.resumeInitialReflection();}catch(error){if(this.initialVisibilityStats)this.initialVisibilityStats.reflectionFailed=String(error);this.cancelInitialReflection();}
  }
 }
 waitInitialReflection(job,main){
  if(!main.hasWater)return;
  const bindings=main.items.filter(({b})=>b.materials.has(4)).map(({b})=>({bucket:b,resource:b.resource})),resources=new Set(bindings.map(({resource})=>resource));
  // Unknown resources are not a ready-null footprint. Ordinary render remains safe.
  if(resources.has(undefined)||resources.has(null))return;
  const pending=new Set([...resources].filter(m=>!m.vertexPublication));
  this.initialReflectionWait={main,bindings,resources,pending,frame:job.frame,view:job.view,state:job.state,canvas:job.canvas,target:job.target,epoch:job.epoch,viewport:job.viewport,reflectionTarget:job.reflectionTarget};
  this.initialVisibilityStats.reflectionWaitingResources=pending.size;
 }
 resumeInitialReflection(){
  const wait=this.initialReflectionWait;
  if(!wait||wait.pending.size||this.initialVisibilityJob)return;
  if(this.disposed||wait.epoch!==(this.bucketIndexGeneration||0)||wait.viewport!==this.visibilityViewport()||wait.reflectionTarget!==this.reflectTarget){this.cancelInitialVisibility(true);return;}
  if(!wait.bindings.every(({bucket,resource})=>bucket.resource===resource)){this.cancelInitialReflection();return;}
  this.initialReflectionWait=null;
  this.initialVisibilityStats.reflectionReadyAt=performance.now();
  // No hull/scissor work in the loader callback; the idle slice owns setup too.
  try{this.queueInitialVisibility({contexts:[],index:0,steps:null,epoch:wait.epoch,viewport:wait.viewport,reflectionTarget:wait.reflectionTarget,reflection:wait});}catch(error){this.initialVisibilityStats.reflectionFailed=String(error);this.cancelInitialReflection();}
 }
 prepareInitialVisibility(camera,state){
  this.cancelInitialVisibility(true);
  if(this.disposed||typeof requestIdleCallback!=='function'||state.deferredInstanceVAO===false||this.preparedInstanceCount!==this.buckets.size)return;
  // Mutable UI sets/arrays cannot be shared with a job that yields.
  const snapshot={...state,routeEdges:new Set(state.routeEdges||[]),inspectionMask:state.inspectionMask?{...state.inspectionMask,buckets:state.inspectionMask.buckets?new Set(state.inspectionMask.buckets):undefined}:undefined};
  const view={...camera,eye:Array.from(camera.eye),target:Array.from(camera.target),up:camera.up?Array.from(camera.up):undefined};
  const frame=this.frameMatrices(view,snapshot),epoch=this.bucketIndexGeneration||0,viewport=this.visibilityViewport();
  const contexts=[this.visiblePlanContext(frame.vp,0,snapshot,view),this.visiblePlanContext(frame.lightVP,2,snapshot,view)];
  this.initialVisibilityStats={startedAt:performance.now(),slices:0,cpuMs:0,maxSliceMs:0,retainedBytes:0,peakRetainedBytes:0,completed:0,adopted:0,discarded:0,adoptedMask:0,cancelled:false};
  this.initialVisibilityPlans=new Map();
  this.queueInitialVisibility({contexts,index:0,steps:null,epoch,viewport,reflectionTarget:this.reflectTarget,frame,view,state:snapshot,canvas:{width:this.canvas.width,height:this.canvas.height},target:{w:this.reflectTarget?.w,h:this.reflectTarget?.h}});
 }
 initialReflectionSourcesValid(sources){return !sources||sources.every(({bucket,resource,publication,footprint})=>bucket.resource===resource&&resource.vertexPublication===publication&&resource.reflectionFootprint===footprint);}
 queueInitialVisibility(job){
  this.initialVisibilityJob=job;const stats=this.initialVisibilityStats;
  const tick=deadline=>{
   if(this.initialVisibilityJob!==job)return;
   this.initialVisibilityIdle=undefined;
   if(this.disposed||job.epoch!==(this.bucketIndexGeneration||0)||job.viewport!==this.visibilityViewport()||job.reflectionTarget!==this.reflectTarget){this.cancelInitialVisibility(true);return;}
   if(!this.initialReflectionSourcesValid(job.reflectionSources)||(job.reflection&&!job.reflection.bindings.every(({bucket,resource})=>bucket.resource===resource))){this.cancelInitialReflection();return;}
   const started=performance.now(),end=started+2;
   try{
    if(job.reflection&&!job.contexts.length){
     if(deadline.timeRemaining()<=.5){this.initialVisibilityIdle=requestIdleCallback(tick);return;}
     const r=job.reflection,view=this.reflectionView(r.main,r.view,r.state,r.frame.projection);
     const descriptor=this.reflectionDescriptor(r.main,r.frame.vp,view.vp,view.waterLevel,r.canvas,r.target,r.state,new WeakMap());
     job.reflectionSources=r.bindings.map(({bucket,resource})=>({bucket,resource,publication:resource.vertexPublication,footprint:resource.reflectionFootprint}));
     job.contexts.push(this.visiblePlanContext(view.vp,3,r.state,r.view,descriptor));stats.reflectionStartedAt=started;
    }
    while(deadline.timeRemaining()>.5&&performance.now()<end){
     const context=job.contexts[job.index];
     if(!job.steps){job.stream={data:new Float32Array(65536),used:0};job.steps=this.buildVisiblePlan(context,job.stream,true);}
     const step=job.steps.next();
     if(step.done){
      this.initialVisibilityPlans.set(context.slot,{key:context.key,epoch:job.epoch,viewport:job.viewport,reflectionTarget:job.reflectionTarget,reflectionSources:job.reflectionSources,plan:step.value});stats.completed++;job.steps=null;job.stream=null;
      if(context.slot===0)this.waitInitialReflection(job,step.value);
      if(++job.index===job.contexts.length){this.initialVisibilityJob=null;stats.completedAt=performance.now();if(job.reflection)stats.reflectionCompletedAt=stats.completedAt;else{stats.mainShadowCompletedAt=stats.completedAt;this.resumeInitialReflection();}return;}
     }
    }
    this.initialVisibilityIdle=requestIdleCallback(tick);
   }catch(error){if(job.reflection){stats.reflectionFailed=String(error);this.cancelInitialReflection();}else{stats.failed=String(error);this.cancelInitialVisibility(true);}}
   finally{const duration=performance.now()-started;stats.slices++;stats.cpuMs+=duration;stats.maxSliceMs=Math.max(stats.maxSliceMs,duration);stats.retainedBytes=(this.initialVisibilityJob?.stream?.data.byteLength||0)+[...(this.initialVisibilityPlans?.values()||[])].reduce((bytes,item)=>bytes+item.plan.stream.data.byteLength,0);stats.peakRetainedBytes=Math.max(stats.peakRetainedBytes,stats.retainedBytes);}
  };
  this.initialVisibilityIdle=requestIdleCallback(tick);
 }
 visibleScene(vp,slot,deferDrawBindings=false){
  if(this.qualityPreset==='high')this.scheduleHighVisibilityBatch?.();
  const context=this.visiblePlanContext(vp,slot),{key,state}=context;let cached=this.visibilityCaches.get(slot);
  const canPad=(slot===0&&vp===this.vp&&this.view||slot===3&&(state.interacting||!!(this.megaArena?.ready&&this.caps?.multiDraw))&&vp===this.refVP)&&this.projection&&this.camera?.eye&&!this.opticalPicking&&!state.isolate&&!state.explode&&state.paddedFrustumCache!==false&&this.projection[11]===-1&&this.projection[0]>0&&this.projection[5]>0;
  let hit=!!(cached&&cached.key===key);
  if(!hit&&canPad&&cached?.paddedPlanes&&cached.padNonCameraKey===context.padNonCameraKey&&cached.generation===(this.bucketIndexGeneration||0)){
   const pe=cached.paddedEye,ce=context.lodEye,dx=ce[0]-pe[0],dy=ce[1]-pe[1],dz=ce[2]-pe[2],md=cached.paddedMaxDrift;
   const tgt=this.camera?.target,ceDist=tgt?Math.hypot(ce[0]-tgt[0],ce[1]-tgt[1],ce[2]-tgt[2]):Math.abs(ce[1]-(this.waterLevel||0));
   const distTol=state.interacting?Math.max(36,cached.paddedTargetDist*.38):Math.max(14,cached.paddedTargetDist*.14);
   if(dx*dx+dy*dy+dz*dz<=md*md&&Math.abs(ceDist-cached.paddedTargetDist)<=distTol&&Math.abs(context.focal-cached.paddedFocal)<=cached.paddedFocal*(state.interacting?.25:.03)){
    const sb=this.sceneBounds(),ro=slot===3?[ce[0],2*context.waterLevel-ce[1],ce[2]]:ce;
    const maxRay=sb?Math.hypot(Math.max(Math.abs(ro[0]-sb[0]),Math.abs(ro[0]-sb[3])),Math.max(Math.abs(ro[1]-sb[1]),Math.abs(ro[1]-sb[4])),Math.max(Math.abs(ro[2]-sb[2]),Math.abs(ro[2]-sb[5]))):Infinity;
    if(this.frustumInsidePlanes(vp,cached.paddedPlanes,ro,maxRay))hit=true;
   }
  }
  if(!hit){
   const pending=this.initialVisibilityPlans?.get(slot);let plan;
   if(pending){this.initialVisibilityPlans.delete(slot);
    if(pending.epoch===(this.bucketIndexGeneration||0)&&pending.key===key&&pending.viewport===this.visibilityViewport()&&pending.reflectionTarget===this.reflectTarget&&this.initialReflectionSourcesValid(pending.reflectionSources)){plan=pending.plan;this.initialVisibilityStats.adopted++;this.initialVisibilityStats.adoptedMask|=1<<slot;}
    else this.initialVisibilityStats.discarded++;
    this.initialVisibilityStats.retainedBytes=Math.max(0,this.initialVisibilityStats.retainedBytes-pending.plan.stream.data.byteLength);
   }
   const stream=this.instanceStream(slot,plan?.stream.data);
   if(state.bucketSpatialIndex!==false)this.scheduleBucketIndex();
   let paddedMeta=null;
   if(plan){stream.data=plan.stream.data;stream.used=plan.stream.used;}
   else{
    if(canPad){
     const ce=context.lodEye,tgt=this.camera?.target;
     const targetDist=tgt?Math.hypot(ce[0]-tgt[0],ce[1]-tgt[1],ce[2]-tgt[2]):Math.abs(ce[1]-(this.waterLevel||0));
     const padProj=this._padProj||(this._padProj=new Float32Array(16));
     const prePadIdle=(slot===0||slot===3)&&!state.interacting&&!!(this.megaArena?.ready&&this.caps?.multiDraw);
     const padScaleX=state.interacting?(slot===3?1.62:1.58):(prePadIdle?1.20:1.0);
     const padScaleY=state.interacting?(slot===3?1.54:1.50):(prePadIdle?1.18:1.0);
     padProj.set(this.projection);padProj[0]=Math.max(.34,this.projection[0]/padScaleX);padProj[5]=Math.max(.40,this.projection[5]/padScaleY);
     padProj[8]=this.projection[8]/padScaleX;padProj[9]=this.projection[9]/padScaleY;
     const padView=slot===3?M.lookAt([this.camera.eye[0],2*context.waterLevel-this.camera.eye[1],this.camera.eye[2]],[this.camera.target[0],2*context.waterLevel-this.camera.target[1],this.camera.target[2]],[0,-1,0]):this.view;
     const padVP=M.multiply(padProj,padView),padPlanes=M.frustum(padVP);
     const maxDrift=state.interacting?Math.min(520,Math.max(32,targetDist*(slot===3?.42:.40))):(prePadIdle?Math.min(180,Math.max(12,targetDist*.16)):0.0);
     const sideExpand=maxDrift>0?Math.min(42,maxDrift*.28):0;
     const nearExpand=maxDrift>0?Math.min(16,maxDrift*.14):0;
     const farExpand=maxDrift>0?Math.min(160,maxDrift*.90):0;
     for(let k=0;k<padPlanes.length;k++)padPlanes[k][3]+=(k<4?sideExpand:(k===4?nearExpand:farExpand));
     context.cullPlanes=padPlanes;context.isPadded=maxDrift>0;
     paddedMeta={isPadded:maxDrift>0,paddedPlanes:padPlanes,paddedEye:[ce[0],ce[1],ce[2]],paddedFocal:context.focal,paddedMaxDrift:maxDrift,paddedTargetDist:targetDist,nonCameraKey:context.nonCameraKey,padNonCameraKey:context.padNonCameraKey};
    }
    plan=this.buildVisiblePlan(context,stream).next().value;
   }
   const{stream:cpuStream,...records}=plan;
   // Compact only non-MegaArena dynamic records into stream.vboData
   // so huge MegaArena buckets (box, v30-box, foliage) are not uploaded redundantly to
   // an unused VBO; pick() and fallback draws call ensureFullInstanceBuffer() if needed.
   const mega=this.megaArena;
   const shadowCompact=slot===2&&!!this.depthOnly&&!state.isolate&&!state.explode&&state.shadowFastPath!==false;
   const shadowFloorCompact=shadowCompact?(Y.CampusTerrain?.shadowFloor??.48):-Infinity;
   if(mega?.ready&&this.caps?.multiDraw&&((slot===0||slot===3)||shadowCompact)&&stream.used>0&&state.deferredInstanceVAO!==false&&!this.opticalPicking&&!this.groundWitness){
    let megaBudget=slot===3?(mega.dynCap3||0):(slot===2?(mega.dynCap2||0):(mega.dynCap0??mega.dynCap??0)),megaIdxBudget=mega.idxCap||196608;
    const seenMega=this._vboSkipSlots||(this._vboSkipSlots=new Set());seenMega.clear();
    let vboNeed=0;
    const vboItems=[],omittedRecs=[];
    for(const item of records.drawItems){
     const rec=item.record,b=item.b;
     if(!rec||rec.staticBuffer||rec.count<=0)continue;
     const rc=rec.count;
     const useIdx=!!(rec.hasLocalIdx&&stream.localIdx&&rc<=megaIdxBudget);
     const megaOwn=!b.opticalCrown&&!b.escalatorTreads&&!b.waterMaterial&&b.uniformMaterial!==47&&!(slot===3&&b.hasSpecialMixed)&&!(slot===2&&!this.shadow?._mega&&(!b.shadowOpaqueSafe||!staticAboveFloor(b,shadowFloorCompact)))&&b.megaCount>0&&b.resource===b.megaResource&&b.megaSlot>=0&&!item.pageRange208&&!item.combinedBuckets&&(!item.ranges||b.count===1)&&!(slot===0&&b.distantRoofFit)&&!(slot===3&&(b.qualityKey==='ground-plate-0-top-pond-ground-cut-0'||b.qualityKey==='campus-land-pond-ground-cut-2'||(b.ceramicExtent&&b.count*b.vertexCount>=90000)))&&!seenMega.has(b.megaSlot)&&(rc===(b.megaInstCount||1)||useIdx||(!rec._dataOmitted&&rc<=megaBudget));
     if(megaOwn){
      seenMega.add(b.megaSlot);
      if(rc!==(b.megaInstCount||1)){if(useIdx)megaIdxBudget-=rc;else megaBudget-=rc;}
      omittedRecs.push(rec);
     }else{
      if(rec._dataOmitted&&stream.localIdx){
       const need=rec.offset+rc*28;
       if(need>stream.data.length){const g=new Float32Array(Math.max(need,Math.ceil(stream.data.length*1.25)));g.set(stream.data);stream.data=g;}
       const srcOff=rec.offset/28,bd=b.data,sd=stream.data,li=stream.localIdx;
       for(let k=0;k<rc;k++){const s=li[srcOff+k]*28,d=rec.offset+k*28;for(let t=0;t<28;t++)sd[d+t]=bd[s+t];}
       rec._dataOmitted=false;
      }
      vboItems.push(item);vboNeed+=rc*28;
     }
    }
    if(omittedRecs.length&&vboNeed<stream.used){
     if(!stream.vboData||stream.vboData.length<vboNeed)stream.vboData=new Float32Array(Math.max(vboNeed,65536));
     let dst=0;
     for(const item of vboItems){
      const rec=item.record,len=rec.count*28;
      stream.vboData.set(stream.data.subarray(rec.offset,rec.offset+len),dst);
      rec.vboOffset=dst;rec._vboOmitted=false;dst+=len;
     }
     for(const rec of omittedRecs)rec._vboOmitted=true;
     stream.vboUsed=dst;
    }
   }
   // Only emitted draw heads need VAOs; retain every logical stream segment.
   // High can bind a head at its actual draw, after pass-specific culling.
   // Other consumers receive the original immediately usable VAOs.
   this.prepareInstancePool239?.(stream,slot,state);
   if(state.deferredInstanceVAO!==false){
    if(deferDrawBindings&&this.qualityPreset==='high'&&(slot===0||slot===3||(slot===2&&this.megaArena?.ready&&this.caps?.multiDraw)))
     records.pendingDrawBindings=stream;
    else for(const item of records.drawItems)item.record.vao=this.instanceVAO(item.b,slot,stream,item.record.vboOffset??item.record.offset,item.record.count,false,item.record.staticBuffer).vao;
   }
   this.uploadInstances(stream);cached={key,generation:this.bucketIndexGeneration||0,lodEye:context.lodEye?[context.lodEye[0],context.lodEye[1],context.lodEye[2]]:null,...(paddedMeta||{}),...records};this.recordInstancePoolPlan239?.(cached,stream);this.visibilityCaches.set(slot,cached);this.stats.visibilityBuilds++;
  }
  if(!deferDrawBindings&&cached.pendingDrawBindings){
   const stream=cached.pendingDrawBindings;
   for(const {b,record} of cached.drawItems)if(!record.vao)
    record.vao=this.instanceVAO(b,slot,stream,record.vboOffset??record.offset,record.count,false,record.staticBuffer).vao;
   delete cached.pendingDrawBindings;
  }
  return cached;
 }
 reflectedActorVisible(vp,bounds){
  const rect=this.actorScreenBounds||(this.actorScreenBounds=new Float64Array(4));
  return ReflectionCoverage.actorVisible(this.activeWaterMask,this.reflectionCullRect,vp,this.probeRasterTarget||this.reflectTarget,bounds,rect);
 }
 reflectionLevel(water,camera,state){
  let level=.5,best=Infinity;
  for(const b of water){const sp=b.spatial,id=b.uniformId;
   // A distant six-metre fountain cannot claim the campus-wide lake mirror.
   // A plaza visit or an isolated fountain uses the inkstone's own level.
   if(id===1343&&water.length>1&&id!==state.isolate&&
      Math.hypot(camera.eye[0]-sp[0],camera.eye[2]-sp[2])>55)continue;
   const selected=id===state.isolate||id===state.selected;
   const score=selected?-1:Math.max(0,Math.hypot(camera.target[0]-sp[0],camera.target[2]-sp[2])-Math.max(0,sp[3]-1.2));
   if(score<best){best=score;level=sp[1]+(id===state.selected?state.explode*b.data[23]:0);}
  }return level;
 }
 reflectionScissor(visible,vp,state=this.state,target=this.reflectTarget){
  if(state.reflectionScissor===false)return null;
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
  const livePlanes=visible.isPadded&&this.vp?M.frustum(this.vp):null;
  for(const {b} of visible.items){
   if(!b.materials.has(4))continue;
   // Unknown/mixed or animated water falls back to the full target. Only
   // single-instance static meshes have conservative world-space range boxes.
   if(b.uniformMaterial!==4||b.count!==1||!b.waterRanges?.length)return null;
   const lift=b.data[21]===state.selected?(state.explode||0)*b.data[23]:0;
   for(const r of b.waterRanges){
    if(livePlanes){
     let vis=true;
     for(let pi=0;pi<livePlanes.length;pi++){const pl=livePlanes[pi];if(pl[0]*r[2]+pl[1]*(r[3]+lift)+pl[2]*r[4]+pl[3]+Math.abs(pl[0])*r[5]+Math.abs(pl[1])*r[6]+Math.abs(pl[2])*r[7]<-.05){vis=false;break;}}
     if(!vis)continue;
    }
    for(const sx of[-1,1])for(const sy of[-1,1])for(const sz of[-1,1]){
     const x=r[2]+sx*r[5],y=r[3]+lift+sy*r[6],z=r[4]+sz*r[7];
     const w=vp[3]*x+vp[7]*y+vp[11]*z+vp[15];
     if(!(w>1e-5))return null; // Bounds cross the eye plane.
     const u=(vp[0]*x+vp[4]*y+vp[8]*z+vp[12])/w*.5+.5;
     const v=(vp[1]*x+vp[5]*y+vp[9]*z+vp[13])/w*.5+.5;
     if(!Number.isFinite(u)||!Number.isFinite(v))return null;
     x0=Math.min(x0,u);x1=Math.max(x1,u);y0=Math.min(y0,v);y1=Math.max(y1,v);
    }
   }
  }
  if(!Number.isFinite(x0))return null;
  // Lake ripples are bounded by .0029 UV; pool ripples stay below .002592.
  // Pad by .003 plus two texels for linear filtering and roundoff. Clamp to
  // the shader's sampling interval, including water projected off screen.
  const {w,h}=target,padX=.003+2/w,padY=.003+2/h;
  const clamp=v=>Math.max(.001,Math.min(.999,v));
  const left=Math.max(0,Math.floor((clamp(x0)-padX)*w)),bottom=Math.max(0,Math.floor((clamp(y0)-padY)*h));
  const right=Math.min(w,Math.ceil((clamp(x1)+padX)*w)),top=Math.min(h,Math.ceil((clamp(y1)+padY)*h));
  return[left,bottom,right-left,top-bottom];
 }
 reflectionView(visible,camera,state,projection){
  const waterLevel=this.reflectionLevel(visible.water,camera,state),eye=[camera.eye[0],waterLevel*2-camera.eye[1],camera.eye[2]],target=[camera.target[0],waterLevel*2-camera.target[1],camera.target[2]];
  return{waterLevel,eye,vp:M.multiply(projection,M.lookAt(eye,target,[0,-1,0]))};
 }
 reflectionDescriptor(visible,mainVP,refVP,waterLevel,canvas,target,state,worldCache){
  const scissor=this.reflectionScissor(visible,refVP,state,target),footprintPlanes=scissor&&Y.ReflectionFootprint?Y.ReflectionFootprint.planes(visible,mainVP,refVP,canvas,target,state,worldCache):null;
  return{mainVP,refVP,waterLevel,scissor,footprintPlanes,target:{w:target.w,h:target.h}};
 }
 // Interactions can change protected LOD rows, displaced parts, and route ribbons.
 // Check all original caster buckets, including those omitted from the last draw.
 sceneOwnersInView(owners,vp,shadow,state){
  if(!vp||state.explode||state.isolate||!this.buckets||Y.Visibility?.select!==originalVisibilitySelect||
     !originalSphereVisible||M.frustum!==wasmFrustum195)return true;
  const planes=M.frustum(vp),eye=this.camera?.eye,previous=this.shadowDetailView;
  const focal=this.canvas?.clientHeight/(2*Math.tan((this.camera?.fov||.80)/2));
  const keepsDetail=(x,y,z,size,eye,focal)=>{
   const dx=x-eye[0],dy=y-eye[1],dz=z-eye[2],d2=dx*dx+dy*dy+dz*dz,limit=size*focal/1.6;
   return d2<260*260||d2<=limit*limit;
  };
  for(const b of this.buckets.values()){
   if(shadow&&(b.uniformMaterial===4||b.uniformMaterial===8||b.uniformMaterial===44||b.uniformMaterial===47))continue;
   if(!b.ids||!b.coarse)return true;
   let match=false;for(const id of owners)if(b.ids.has(id)){match=true;break;}
   if(!match)continue;
   const c=b.coarse;
   if(c.length!==4||!Number.isFinite(c[0]+c[1]+c[2]+c[3])||c[3]<0)return true;
   if(!originalSphereVisible(planes,c[0],c[1],c[2],c[3]+.01))continue;
   // A shared mesh may contain rows on opposite sides of campus.
   const data=b.data,sp=b.spatial;
   if(!data||!sp||data.length!==28*b.count||sp.length!==5*b.count)return true;
   for(let n=0;n<b.count;n++){
    const id=data[n*28+21];
    if(!owners.has(id))continue;
    // Without explosion, selection cannot alter the depth of an essential,
    // fixed-LOD row. Route membership still changes whether a ribbon exists.
    const j=n*5,r=sp[j+3];
    if(shadow&&!(id>=950000&&id<960000)&&!(this.qualityPreset!=='high'&&b.lodViews)){
     if(state.detailLOD===false||b.essentialFlags?.[n]===1)continue;
     // Check both the recorded and current view of the shadow visibility pass.
     const x=sp[j],y=sp[j+1],z=sp[j+2],size=sp[j+4];
     if(previous&&eye&&keepsDetail(x,y,z,size,previous,previous[3])&&keepsDetail(x,y,z,size,eye,focal))continue;
    }
    if(!(r>=0)||originalSphereVisible(planes,sp[j],sp[j+1],sp[j+2],r+.01))return true;
   }
  }
  return false;
 }
 syncSceneOwners(state){
  const selected=state.selected??0,routes=state.routeEdges,previous=this.drawnSceneOwners;
  if(previous&&previous.selected===selected&&previous.routes.size===(routes?.size||0)){
   let same=true;if(routes?.size)for(const id of routes)if(!previous.routes.has(id)){same=false;break;}
   if(same)return;
  }
  const next=new Set(routes);
  this.drawnSceneOwners={selected,routes:next};
  if(!previous)return;
  const owners=new Set();
  if(previous.selected!==selected){owners.add(previous.selected);owners.add(selected);}
  for(const id of previous.routes)if(!next.has(id))owners.add(950000+id);
  for(const id of next)if(!previous.routes.has(id))owners.add(950000+id);
  if(!this.shadowDirty&&this.sceneOwnersInView(owners,this.lightVP,true,state))this.shadowDirty=true;
  // The old mirror may contain these casters, or show a changed shadow from them.
  if(this.lastReflection>=0&&(this.shadowDirty||this.sceneOwnersInView(owners,this.refVP,false,state)))this.lastReflection=-1;
 }
 // Large horizontal terrain meshes have kilometre-wide culling spheres.
 // Use their transformed mesh boxes to bound vertical clearance independently.
 campusCeiling(){
  if(this.aerialCeiling!==undefined)return this.aerialCeiling;
  if(!this.buckets?.size)return Infinity;
  let ceiling=96;
  for(const b of this.buckets.values()){
   if(b.vertexCount===0)continue;
   if(!b.spatial||!b.data)return Infinity;
   if(b.coarse&&b.coarse[1]+b.coarse[3]<=ceiling)continue;
   const local=b.resource?.waterLocalBox;
   for(let n=0;n<b.count;n++){
    const j=n*5,i=n*28,m=b.data;
    let top=b.spatial[j+1]+b.spatial[j+3];
    if(top<=ceiling)continue;
    if(local&&!b.lodResources&&m[i+22]===0&&m[i+19]>=-32){
     const centre=m[i+13]+m[i+1]*local[0]+m[i+5]*local[1]+m[i+9]*local[2];
     const extent=Math.abs(m[i+1])*local[3]+Math.abs(m[i+5])*local[4]+Math.abs(m[i+9])*local[5];
     top=Math.min(top,centre+extent);
    }
    ceiling=Math.max(ceiling,top);
   }
  }
  // Allow for moving people, foliage and fittings above the rigid bounds.
  return this.aerialCeiling=ceiling+8;
 }
 cameraNear(camera,state,range){
  const ordinary=M.clamp(range*.012,.15,18);
  // A rig with independent foreground geometry supplies its own safe near plane.
  const nearMin=Core.Hooks?Core.Hooks.clampCameraNear(ordinary,camera):(camera.depthNear>0?Math.max(ordinary,camera.depthNear):ordinary);
  if(nearMin>ordinary||camera.depthNear>0)return nearMin;
  if(camera.eye[1]<=104||state.explode)return ordinary;
  const clearance=camera.eye[1]-this.campusCeiling();
  if(!(clearance>0))return ordinary;
  // The longest ray at unit view depth bounds every corner, including rolled,
  // off-axis and wide landscape cameras.
  const tangent=Math.tan((camera.fov||.80)*.5);
  const ray=Math.hypot(1,tangent*this.aspect*(1+Math.abs(camera.offsetX||0)),tangent*(1+Math.abs(camera.offsetY||0)));
  return Math.max(ordinary,Math.min(1600,clearance*.65/ray));
 }
 }
 function install(Engine){
  for(const k of Object.getOwnPropertyNames(VisibilityMethods.prototype)){
   if(k!=='constructor')Engine.prototype[k]=VisibilityMethods.prototype[k];
  }
  Engine.__registerHighVisibilityBatch=()=>{HighVisibilityBatch.register(Engine.prototype);delete Engine.__registerHighVisibilityBatch;};
  Engine.reflectionMeshBounds=ReflectionCoverage.meshBounds;
 }
 function installDescriptorCache(YTarget){
  const P=YTarget.Engine.prototype,original=P.reflectionDescriptor,scissor=P.reflectionScissor,footprint=YTarget.ReflectionFootprint,planes=footprint?.planes,slots=new WeakMap();
 function numeric(a,n){if(!(Array.isArray(a)||a instanceof Float32Array||a instanceof Float64Array)||a.length!==n)return false;for(let k=0;k<n;k++)if(!Number.isFinite(a[k]))return false;return true;}
 // A tape contains only reference tokens and exact scalar values. Comparing it
 // allocates no per-water/per-point arrays. Full values detect in-place edits.
 // Input objects use WeakRef tokens; a dormant no-water slot cannot retain an
 // old visibility plan, bucket, resource, target, or scene after replacement.
 function inputKey(e,visible,mainVP,refVP,waterLevel,canvas,target,state,old){
  if(!Array.isArray(visible?.items)||!numeric(mainVP,16)||!numeric(refVP,16)||!Number.isFinite(waterLevel)||!canvas||!target||!state)return null;
  if(!Number.isFinite(canvas.width)||!Number.isFinite(canvas.height)||!Number.isFinite(target.w)||!Number.isFinite(target.h)||canvas.width<=0||canvas.height<=0||target.w<=0||target.h<=0)return null;
  const selected=state.selected??0,explode=state.explode??0;
  if(!Number.isInteger(selected)||Math.fround(selected)!==selected||!Number.isFinite(explode)||!Number.isFinite(Math.fround(explode)))return null;
  let i=0,ok=true,water=0;const out=old||[],put=value=>{if(old){const prior=old[i];if(!Object.is(prior instanceof WeakRef?prior.deref():prior,value))ok=false;}else out.push(value!==null&&(typeof value==='object'||typeof value==='function')?new WeakRef(value):value);i++;};
  put(e.gl);put(e.buckets);put(e.bucketIndexGeneration);put(e.bucketIndexEpoch);put(canvas);put(target);put(target.f);put(target.tex);put(canvas.width);put(canvas.height);put(target.w);put(target.h);put(waterLevel);
  put(state.reflectionScissor);put(state.reflectionFootprint);
  for(let k=0;k<16;k++)put(mainVP[k]);for(let k=0;k<16;k++)put(refVP[k]);
  if(old&&!ok)return null;
  for(let j=0;j<visible.items.length;j++){
   const b=visible.items[j]?.b;if(!b||!(b.materials instanceof Set)||b.materials.has!==Set.prototype.has)return null;
   const isWater=b.materials.has(4);if(!isWater)continue;water++;put(b);
   const r=b.resource,s=r?.reflectionFootprint,m=b.data,w=b.reflectionFootprintWorld;
   if(b.uniformMaterial!==4||b.count!==1||!numeric(m,28)||m[22]!==0||m[3]||m[7]||m[11]||m[15]!==1||m[1]||m[9]||!Number.isInteger(m[21])||!s||!Number.isFinite(s.y)||!Array.isArray(s.polygon)||s.polygon.length<3||!Array.isArray(b.waterRanges)||!b.waterRanges.length)return null;
   // The two projections use the effective offset of each water source.
   put(m[21]===state.selected?(state.explode||0)*m[23]:0);
   put(m[21]===selected&&selected>.5?Math.fround(explode)*m[23]:0);
   put(r);put(r.vertexPublication);put(r.vertexBuffer);put(s);put(s.y);put(b.uniformMaterial);put(b.count);put(m);
   for(let k=0;k<28;k++)put(m[k]);
   put(s.polygon.length);for(let k=0;k<s.polygon.length;k++){if(!numeric(s.polygon[k],2))return null;put(s.polygon[k][0]);put(s.polygon[k][1]);}
   put(b.waterRanges.length);for(let k=0;k<b.waterRanges.length;k++){const a=b.waterRanges[k];if(!numeric(a,8))return null;for(let n=0;n<8;n++)put(a[n]);}
   // The original planes() may consume this already-cached world polygon.
   // Include it rather than treating source/matrix equality as immutability.
   put(w);if(w){if(!numeric(w.matrix,16)||!Array.isArray(w.footprint)||!Number.isFinite(w.y)||!Number.isFinite(w.padY))return null;put(w.source);put(w.y);put(w.padY);for(let k=0;k<16;k++)put(w.matrix[k]);put(w.footprint.length);for(let k=0;k<w.footprint.length;k++){if(!numeric(w.footprint[k],2))return null;put(w.footprint[k][0]);put(w.footprint[k][1]);}}
   if(old&&!ok)return null;
  }
  put(water);return water&&ok&&(!old||i===old.length)?out:null;
 }
 function copyResult(d,mainVP,refVP,waterLevel,target){return{mainVP,refVP,waterLevel,scissor:d.scissor.slice(),footprintPlanes:d.footprintPlanes.map(p=>p.slice()),target:{w:target.w,h:target.h}};}
 P.reflectionDescriptor=function(visible,mainVP,refVP,waterLevel,canvas,target,state,worldCache){
  if(typeof WeakRef!=='function'||worldCache!==undefined||this.disposed||state?.reflectionDescriptorCache===false||this.reflectionScissor!==scissor||Y.ReflectionFootprint!==footprint||footprint?.planes!==planes){slots.delete(this);return original.apply(this,arguments);}
  // Keep external planners and overridden reflection methods on their full input.
  if(visible&&visible===this.visibilityCaches?.get(0)&&visible.generation===(this.bucketIndexGeneration||0)&&visible.reflectionSources)
   visible=visible.reflectionSources;
  const cached=slots.get(this);
  if(cached&&inputKey(this,visible,mainVP,refVP,waterLevel,canvas,target,state,cached.key))return copyResult(cached.value,mainVP,refVP,waterLevel,target);
  slots.delete(this);
  const value=original.call(this,visible,mainVP,refVP,waterLevel,canvas,target,state,worldCache);
  // Cache only ordinary successful descriptors. All uncertain/null paths retain
  // the original method on every call, including job-owned world-cache writes.
  if(numeric(value.scissor,4)&&Array.isArray(value.footprintPlanes)&&value.footprintPlanes.length===8&&value.footprintPlanes.every(p=>numeric(p,4))){
   const key=inputKey(this,visible,mainVP,refVP,waterLevel,canvas,target,state);
   if(key)slots.set(this,{key,value:{scissor:value.scissor.slice(),footprintPlanes:value.footprintPlanes.map(p=>p.slice())}});
  }
  return value;
 };
 }
 const gridEntriesCache=new WeakMap();
 function buildSpatialGrid64(buckets,epoch){
  const entries=[];const cellMap=new Map(),global=[];let idx=0;
  for(const [name,b] of buckets){
   const e=[name,b];entries.push(e);
   const c=b.coarse,anim=b.animated?1:0;
   if(!c||c.length<4||!Number.isFinite(c[0])||!Number.isFinite(c[3])||c[3]>128||anim){global.push(idx);idx++;continue;}
   const cx=Math.floor(c[0]/64),cz=Math.floor(c[2]/64),key=(cx+512)*1024+(cz+512);
   let cell=cellMap.get(key);
   if(!cell){cell={cx,cz,a:[Infinity,Infinity,Infinity],z:[-Infinity,-Infinity,-Infinity],list:[]};cellMap.set(key,cell);}
   const r=c[3];
   cell.a[0]=Math.min(cell.a[0],c[0]-r);cell.a[1]=Math.min(cell.a[1],c[1]-r);cell.a[2]=Math.min(cell.a[2],c[2]-r);
   cell.z[0]=Math.max(cell.z[0],c[0]+r);cell.z[1]=Math.max(cell.z[1],c[1]+r);cell.z[2]=Math.max(cell.z[2],c[2]+r);
   cell.list.push(idx);idx++;
  }
  const macroMap=new Map();
  for(const cell of cellMap.values()){
   const mx=Math.floor(cell.cx/4),mz=Math.floor(cell.cz/4),mKey=(mx+256)*512+(mz+256);
   let m=macroMap.get(mKey);
   if(!m){m={a:[Infinity,Infinity,Infinity],z:[-Infinity,-Infinity,-Infinity],cells:[]};macroMap.set(mKey,m);}
   for(let k=0;k<3;k++){m.a[k]=Math.min(m.a[k],cell.a[k]);m.z[k]=Math.max(m.z[k],cell.z[k]);}
   m.cells.push(cell);
  }
  return{epoch,buckets,size:buckets.size,entries,global,macros:[...macroMap.values()],bits:new Uint32Array(Math.ceil(entries.length/32)),out:[]};
 }
 function aabbFrustumState(a,z,planes){
  let inside=true;
  for(let k=0;k<planes.length;k++){
   const p=planes[k],px=p[0],py=p[1],pz=p[2],pw=p[3];
   const maxD=px*(px<0?a[0]:z[0])+py*(py<0?a[1]:z[1])+pz*(pz<0?a[2]:z[2])+pw;
   if(maxD<-.02)return 0;
   if(inside){
    const minD=px*(px<0?z[0]:a[0])+py*(py<0?z[1]:a[1])+pz*(pz<0?z[2]:a[2])+pw;
    if(minD<0)inside=false;
   }
  }
  return inside?2:1;
 }
 function querySpatialGrid64(engine,planes,state,dest=null){
  if(!engine.bucketIndex||!engine.bucketIndexEpoch||!(engine.buckets instanceof Map)||engine.buckets.size<256||state.explode!==0||engine.buckets[Symbol.iterator]!==Map.prototype[Symbol.iterator]){
   return Y.Visibility.indexedBuckets(engine.bucketIndex,engine.buckets,planes,state,engine.bucketIndexEpoch);
  }
  let g=gridEntriesCache.get(engine.buckets);
  if(!g||g.epoch!==engine.bucketIndexEpoch||g.size!==engine.buckets.size){
   g=buildSpatialGrid64(engine.buckets,engine.bucketIndexEpoch);
   gridEntriesCache.set(engine.buckets,g);
  }
  const bits=g.bits,out=dest||g.out;bits.fill(0);out.length=0;
  for(let i=0;i<g.global.length;i++){const id=g.global[i];bits[id>>>5]|=1<<(id&31);}
  const macros=g.macros;
  for(let mi=0;mi<macros.length;mi++){
   const m=macros[mi],ms=aabbFrustumState(m.a,m.z,planes);
   if(ms===0)continue;
   const cells=m.cells;
   if(ms===2){
    for(let ci=0;ci<cells.length;ci++){const list=cells[ci].list;for(let li=0;li<list.length;li++){const id=list[li];bits[id>>>5]|=1<<(id&31);}}
   }else{
    for(let ci=0;ci<cells.length;ci++){
     const cell=cells[ci];
     if(aabbFrustumState(cell.a,cell.z,planes)===0)continue;
     const list=cell.list;for(let li=0;li<list.length;li++){const id=list[li];bits[id>>>5]|=1<<(id&31);}
    }
   }
  }
  const entries=g.entries;
  for(let w=0;w<bits.length;w++){
   let mask=bits[w];
   while(mask){const bit=31-Math.clz32(mask&-mask);out.push(entries[w*32+bit]);mask=(mask&(mask-1))>>>0;}
  }
  return out;
 }
 Core.VisibilityPlanner={
  install,installDescriptorCache,groupRunProof,HighVisibilityBatch,ReflectionCoverage,packedIdleState206,staticAboveFloor,
  courtWalls,landmarkWalls,markLandmarkWall,courtBounds,hideBehindLandmarks,
  pickR5Invalidate,pickR5Prepare,pickR5AfterFrame,pickR5Publication,pickR5Qualify,pickR5Begin,pickR5End,pickR5ShouldSkip,
  pickR5States,pickR5Ready,pickR5Prepared
 };
})(YY);
