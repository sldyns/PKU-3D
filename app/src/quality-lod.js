/* Screen-space selection of the authored tree and roof meshes. */
(function(Y){'use strict';
 function level(pixels,preset,previous=0,role='tree'){
  const a=role==='roof'?(preset==='low'?3:preset==='high'?1.45:2):(preset==='low'?90:preset==='high'?68:55);
  const b=preset==='low'?(role==='roof'?1.1:32):(preset==='high'?(role==='roof'?0.65:26):0);
  if(previous===0&&pixels>=a*.9)return 0;
  if(previous>0&&pixels>a*1.1)return 0;
  if(b&&(previous===2?pixels<b*1.1:pixels<b*.9))return 2;
  return 1;
 }
 function attach(bucket,resources){
  bucket.lodViews=[bucket,...resources.map(resource=>Object.assign(Object.create(bucket),{resource,vertexCount:resource.vertexCount,passes:new Map(),rangeBounds:null,lodViews:null,_staticEntry:null,_staticRecord:bucket._staticRecord?{offset:bucket._staticRecord.offset,count:bucket._staticRecord.count,staticBuffer:bucket._staticRecord.staticBuffer,vao:null}:null}))];
 }
 function reorderByLod(engine,b,stream,count,levels,totals){
  const views=b.lodViews;
  const pick=lod=>{const v=views[lod]||views[views.length-1];return (!engine.sceneStreaming46||(v?.resource?.vertexBuffer&&(!v.resource.indexType||v.resource.indexBuffer)))?v:views[0];};
  for(let lod=0;lod<3;lod++)if(totals[lod]===count)return[{b:pick(lod),count}];
  const size=count*28,offset=stream.used,data=stream.data;
  if(!engine.qualityScratch||engine.qualityScratch.length<size)engine.qualityScratch=new Float32Array(size);
  const source=engine.qualityScratch;
  source.set(data.subarray(offset,offset+size));
  const liOff=offset/28;
  const li=stream.trackLocalIdx&&stream.localIdx&&liOff+count<=stream.localIdx.length?stream.localIdx:null;
  let liSrc=null,liWrite=0;
  if(li){
   liWrite=liOff;
   if(!engine.qualityLiScratch||engine.qualityLiScratch.length<count)engine.qualityLiScratch=new Int32Array(count);
   liSrc=engine.qualityLiScratch;liSrc.set(li.subarray(liOff,liOff+count));
  }
  let write=offset;const parts=[];
  for(let lod=0;lod<3;lod++){
   if(!totals[lod])continue;
   for(let k=0;k<count;){
    if(levels[k]!==lod){k++;continue;}
    let end=k+1;while(end<count&&levels[end]===lod)end++;
    const runLen=(end-k)*28;
    data.set(source.subarray(k*28,k*28+runLen),write);
    if(li){li.set(liSrc.subarray(k,end),liWrite);liWrite+=end-k;}
    write+=runLen;k=end;
   }
   parts.push({b:pick(lod),count:totals[lod]});
  }
  return parts;
 }
 function partition(engine,b,context,stream,count){
  const offset=stream.used,data=stream.data;
  if(!engine.qualityLevels||engine.qualityLevels.length<count)engine.qualityLevels=new Uint8Array(count);
  const levels=engine.qualityLevels,state=context.state,preset=engine.qualityPreset,isRoof=b.qualityRole==='roof';
  engine.qualityHistory ||= new Map();let history=engine.qualityHistory.get(context.slot);
  if(!history){history=new Map();engine.qualityHistory.set(context.slot,history);}
  let roofHistory=isRoof?history.get(b.qualityKey):null;
  if(isRoof&&!roofHistory){roofHistory=new Map();history.set(b.qualityKey,roofHistory);}
  const idHistory=isRoof?roofHistory:history;
  const totals=[0,0,0],eye=context.lodEye,vp=context.vp;
  const roofScale=context.slot===2?(isRoof?Math.max(Math.hypot(vp[0],vp[1]),Math.hypot(vp[4],vp[5]),Math.hypot(vp[8],vp[9])):Math.hypot(vp[4],vp[5])):0;
  const reflectScale=context.slot===3?Math.min(1,engine.reflectTarget.h/engine.canvas.clientHeight):1;
  const eyeY=context.slot===3?2*context.waterLevel-eye[1]:eye[1];
  for(let k=0,i=offset;k<count;k++,i+=28){
   const id=data[i+21],height=Math.hypot(data[i+4],data[i+5],data[i+6])*(b.qualityMetric||1);let value=0;
   if(!state.isolate&&id!==state.selected&&state.detailLOD!==false){
    let pixels;
    if(context.slot===2)pixels=height*roofScale*engine.shadowSize*.28;
    else{const distance=Math.max(1,Math.hypot(data[i+12]-eye[0],data[i+13]+height*.5-eyeY,data[i+14]-eye[2]));pixels=height*context.focal/distance;if(context.slot===3)pixels*=reflectScale*.65;}
    value=level(pixels,preset,idHistory.get(id)||0,b.qualityRole);idHistory.set(id,value);
   }
   levels[k]=value;totals[value]++;
  }
  return reorderByLod(engine,b,stream,count,levels,totals);
 }
 function partitionDensity(engine,b,context,stream,count){
  if(!b.lodViews||!b.lodViews.length||count<=0)return null;
  const state=context.state,density=state.vegetationDensity;
  if(density!=='medium'&&density!=='low')return null;
  if(state.isolate||state.explode)return[{b:b.lodViews[0],count}];
  const offset=stream.used,data=stream.data;
  if(!engine.qualityLevels||engine.qualityLevels.length<count)engine.qualityLevels=new Uint8Array(count);
  const levels=engine.qualityLevels,totals=[0,0,0],eye=context.lodEye;
  const eyeY=context.slot===3?2*(context.waterLevel||0)-eye[1]:eye[1];
  const lowMode=density==='low';
  for(let k=0,i=offset;k<count;k++,i+=28){
   const id=data[i+21];let value=0;
   if(id!==state.selected){
    const dx=data[i+12]-eye[0],dy=data[i+13]-eyeY,dz=data[i+14]-eye[2],d2=dx*dx+dy*dy+dz*dz;
    value=lowMode?(d2<18*18?1:2):(d2<28*28?0:(d2<75*75?1:2));
   }
   levels[k]=value;totals[value]++;
  }
  return reorderByLod(engine,b,stream,count,levels,totals);
 }
 function filterDensity(b,state,stream,result){
  const vd=state.vegetationDensity;
  if((vd!=='medium'&&vd!=='low')||!result.count)return 0;
  const only=b.uniformId;
  if(only!==null&&(only<800000||only>=900000))return 0;
  const limit=vd==='low'?64:128,sel=state.selected,iso=state.isolate,offset=stream.used,data=stream.data;
  const liOff=offset/28,li=stream.trackLocalIdx&&stream.localIdx&&liOff+result.count<=stream.localIdx.length?stream.localIdx:null;
  let kept=0,dropped=0;
  for(let k=0;k<result.count;k++){
   const src=offset+k*28,id=data[src+21];
   if(id>=800000&&id<900000&&id!==sel&&id!==iso&&((Math.imul(id|0,2654435761)>>>24)>=limit)){dropped++;continue;}
   if(kept!==k){data.set(data.subarray(src,src+28),offset+kept*28);if(li)li[liOff+kept]=li[liOff+k];}
   kept++;
  }
  result.count=kept;result.culled+=dropped;
  return dropped;
 }
 // Optional High mode uses only the authored ordinary deciduous tree families.
 const eligible=/^tree46-(?:broad|upright|spreading)-[0-5]-(?:wood|light|shade)$/;
 const treeParts=['wood','light','shade'];
 function fittedRootReach(rows,i,weight){
  if(rows[i+19]>=-32)return 0;
  const word=rows[i+27],packed=word>4095;
  const shift=Math.max(Math.abs(rows[i+24]),Math.abs(rows[i+25]),Math.abs(rows[i+26]),
   Math.abs(packed?(word%8192-4096)*.001:word),Math.abs(rows[i+19]+(rows[i+19]<-96?128:64)));
  return shift*weight+(packed?Math.floor(word/8192)*.001:0);
 }
 function family(engine,b){
  if(!eligible.test(b.qualityKey)||!b.lodViews)return null;
  const byName=engine.distantTreeFamilies ||= new Map();
  const group=b.qualityKey.slice(0,b.qualityKey.lastIndexOf('-')+1);
  if(byName.has(group))return byName.get(group);
  const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
  let rootWeight=1;const alternatives=new Map();
  for(const part of treeParts){
   const source=engine.buckets.get(group+part),views=source?.lodViews;
   if(!source?.data?.length||source.data.length!==source.count*28||source.spatial?.length!==source.count*5||
      source.qualityRole!=='tree'||!views||views.length!==3)return null;
   const box=views[0].resource.distantTreeBounds?.waterLocalBox;if(!box)return null;
   let extendsHigh=false;
   for(const view of views){
    const r=view.resource,a=r.distantTreeBounds?.waterLocalBox;if(!a||!Number.isFinite(r.distantTreeBounds.rootWeight)||!r.vertexBuffer||r.indexType&&!r.indexBuffer)return null;
    rootWeight=Math.max(rootWeight,r.distantTreeBounds.rootWeight);
    for(let k=0;k<3;k++){
     const lo=a[k]-a[k+3],hi=a[k]+a[k+3];
     if(!Number.isFinite(lo+hi)){byName.set(group,null);return null;}
     if(lo<box[k]-box[k+3]-1e-8||hi>box[k]+box[k+3]+1e-8)extendsHigh=true;
     low[k]=Math.min(low[k],lo);high[k]=Math.max(high[k],hi);
    }
   }
   // The lower tree's authored branches occasionally extend beyond its High
   // box. Keep the cut if all eight alternate-box corners remain inside
   // the original spatial sphere for each instance.
   if(extendsHigh){
    for(const view of views.slice(1)){
     const a=view.resource.distantTreeBounds.waterLocalBox,m=source.data,sp=source.spatial;
     for(let i=0,j=0;i<m.length;i+=28,j+=5){
      const root=fittedRootReach(m,i,rootWeight);
      const margin=part==='wood'?root:Math.max(0,a[1]+a[4]+.5)*.48;
      for(let corner=0;corner<8;corner++){
       const x=a[0]+(corner&1?a[3]:-a[3]),y=a[1]+(corner&2?a[4]:-a[4]),z=a[2]+(corner&4?a[5]:-a[5]);
       const dx=m[i]*x+m[i+4]*y+m[i+8]*z+m[i+12]-sp[j],dy=m[i+1]*x+m[i+5]*y+m[i+9]*z+m[i+13]-sp[j+1],dz=m[i+2]*x+m[i+6]*y+m[i+10]*z+m[i+14]-sp[j+2];
       if(!(Math.hypot(dx,dy,dz)+margin+.001<sp[j+3])){byName.set(group,null);return null;}
      }
     }
    }
   }
   // Each alternate has its own geometric bounds. Share the native mesh's
   // buffers and the existing LOD view's VAOs (including their disposal).
   // Indexed ranges and block caches from a different mesh cannot be reused.
   alternatives.set(source,[source,...views.slice(1).map(view=>{
    const resource=Object.assign(Object.create(view.resource),view.resource.distantTreeBounds);
    return Object.assign(Object.create(view),{resource,rangeAccept:null,worldRanges:null,
     waterDrawBounds:undefined,waterDrawBlocks:null,waterBoundSource:undefined});
   })]);
  }
  const wood=engine.buckets.get(group+'wood').data,rootPadding=new Map();
  const woodRows=new Map();
  for(let i=0;i<wood.length;i+=28){
   const id=wood[i+21];
   if(woodRows.has(id)){rootPadding.delete(id);continue;}
   woodRows.set(id,i);rootPadding.set(id,fittedRootReach(wood,i,rootWeight));
  }
  // A site correction can replace just one part of a tree. Only unify the
  // three-part bounds when the original affine instance transforms agree.
  for(const [bucket]of alternatives){
   const data=bucket.data,isWood=bucket.qualityKey.endsWith('-wood');
   for(let i=0;i<data.length;i+=28){
    const id=data[i+21],j=woodRows.get(id);
    if(!rootPadding.has(id))continue;
    const material=data[i+20],animation=data[i+22];
    if((isWood?material!==6||animation!==0&&animation!==6:(material!==45&&material!==46)||animation!==1)||
       !Number.isSafeInteger(id)||data[i+3]||data[i+7]||data[i+11]||data[i+15]!==1){rootPadding.delete(id);continue;}
    for(let k=0;k<16;k++)if(!Number.isFinite(data[i+k])||data[i+k]!==wood[j+k]){rootPadding.delete(id);break;}
   }
  }
  const f={alternatives,rootPadding,center:low.map((n,k)=>(n+high[k])*.5),half:low.map((n,k)=>(high[k]-n)*.5),wind:Math.max(0,high[1]+.5)*.4,rootWeight};
  byName.set(group,f);return f;
 }
 function prepare(engine,b,context){
  const {slot,state}=context;
  if(state.distantDetail!==true||engine.qualityPreset!=='high'||slot!==0&&slot!==3||
     state.isolate||state.explode||state.detailLOD===false||state.vegetation===false||!eligible.test(b.qualityKey))return null;
  const f=family(engine,b);if(!f||!f.alternatives.has(b))return null;
  // One projection for each bucket, normalized to physical render-target pixels.
  const w=slot===3?engine.reflectTarget?.w:engine.canvas.width,h=slot===3?engine.reflectTarget?.h:engine.canvas.height;
  if(!Number.isFinite(w*h)||w<=0||h<=0)return null;
  return {f,w,h,views:f.alternatives.get(b)};
 }
 function projected(d,i,s,c){
  const {f,w,h}=s,{vp:m}=c,x=d[i+12],y=d[i+13],z=d[i+14],v=c.lodEye;
  // A nearby tree stays High in its reflected image as well as in the main scene.
  if((x-v[0])**2+(z-v[2])**2+(y-v[1])**2<65**2)return Infinity;
  const a=f.center,b=f.half,root=f.rootPadding.get(d[i+21]);if(!Number.isFinite(root))return Infinity;
  const cx=d[i]*a[0]+d[i+4]*a[1]+d[i+8]*a[2]+x,cy=d[i+1]*a[0]+d[i+5]*a[1]+d[i+9]*a[2]+y,cz=d[i+2]*a[0]+d[i+6]*a[1]+d[i+10]*a[2]+z;
  const ex=Math.abs(d[i])*b[0]+Math.abs(d[i+4])*b[1]+Math.abs(d[i+8])*b[2]+f.wind+.01;
  const ey=Math.abs(d[i+1])*b[0]+Math.abs(d[i+5])*b[1]+Math.abs(d[i+9])*b[2]+root+.01;
  const ez=Math.abs(d[i+2])*b[0]+Math.abs(d[i+6])*b[1]+Math.abs(d[i+10])*b[2]+f.wind+.01;
  const cw=m[3]*cx+m[7]*cy+m[11]*cz+m[15],rw=Math.abs(m[3])*ex+Math.abs(m[7])*ey+Math.abs(m[11])*ez,near=cw-rw;
  if(!(near>1))return Infinity;
  const sx=(Math.abs(m[0])*ex+Math.abs(m[4])*ey+Math.abs(m[8])*ez+Math.abs((m[0]*cx+m[4]*cy+m[8]*cz+m[12])/cw)*rw)*w;
  const sy=(Math.abs(m[1])*ex+Math.abs(m[5])*ey+Math.abs(m[9])*ez+Math.abs((m[1]*cx+m[5]*cy+m[9]*cz+m[13])/cw)*rw)*h;
  return Math.max(sx,sy)/near;
 }
 function partitionDistant(engine,b,context,stream,count,setup){
  let history=engine.distantTreeHistory?.get(context.slot);
  if(!history){engine.distantTreeHistory||=new Map();history=new Map();engine.distantTreeHistory.set(context.slot,history);}
  if(!engine.qualityLevels||engine.qualityLevels.length<count)engine.qualityLevels=new Uint8Array(count);
  const levels=engine.qualityLevels,offset=stream.used,source=stream.data,leaf=!b.qualityKey.endsWith('-wood'),modeBit=leaf?2:1;
  const farBit=leaf?8:4,counts=[0,0,0];
  for(let k=0,i=offset;k<count;k++,i+=28){
   const id=source[i+21];let level=0;
   if(id!==context.state.selected){
    const size=projected(source,i,setup,context),bits=history.get(id)||0;
    if(size<120*((bits&modeBit)?1:.85))level=1;
    if(size<40*((bits&farBit)?1:.85))level=2;
    history.set(id,(bits&~(modeBit|farBit))|(level?modeBit:0)|(level===2?farBit:0));
   }
   levels[k]=level;counts[level]++;
  }
  if(counts[0]===count)return null;
  const single=counts.indexOf(count);if(single>=0)return [{b:setup.views[single],count}];
  if(!engine.qualityScratch||engine.qualityScratch.length<count*28)engine.qualityScratch=new Float32Array(count*28);
  const tmp=engine.qualityScratch;tmp.set(source.subarray(offset,offset+count*28));
  const cursor=[offset,offset+counts[0]*28,offset+(counts[0]+counts[1])*28];
  for(let start=0;start<count;){const tier=levels[start];let end=start+1;
   while(end<count&&levels[end]===tier)end++;
   source.set(tmp.subarray(start*28,end*28),cursor[tier]);cursor[tier]+=(end-start)*28;start=end;
  }
  return counts.flatMap((n,tier)=>n?[{b:setup.views[tier],count:n}]:[]);
 }
 Y.QualityLOD={level,attach,partition,partitionDensity,filterDensity,distant:{eligible:key=>eligible.test(key),prepare,partition:partitionDistant}};
})(YY);
