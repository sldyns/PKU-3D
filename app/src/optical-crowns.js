/* Native ordinary deciduous crowns for the aerial High colour pass. Each retained
   sheet keeps its normal, seasonal material, original UV and authored colour layer. */
(function(Y){'use strict';
 const qualified=Y.OpticalCrownData,decoded=new Map();
 let positions;
 function bytes(text){
  const binary=atob(text),out=new Uint8Array(binary.length);
  for(let k=0;k<binary.length;k++)out[k]=binary.charCodeAt(k);
  return out;
 }
 function model(resource){
  const plan=qualified?.models?.[resource?.hash];
  return plan&&
   resource.indexType==='uint16'&&resource.vertexCount===plan.indices&&
   resource.uniqueVertexCount===plan.unique?plan:null;
 }
 function cardLevels(plan){
  let levels=decoded.get(plan);if(levels)return levels;
  levels=bytes(plan.levels);if(levels.length*4!==plan.unique*3)return null;
  decoded.set(plan,levels);return levels;
 }
 function site(owner){
  if(!positions){
   positions=new Map();const data=bytes(qualified.sites),words=new DataView(data.buffer);
   if(data.length%36)return null;
   for(let i=0;i<data.length;i+=36){
    const row=Array.from({length:8},(_,k)=>words.getFloat32(i+4+k*4,true));
    row.push(Math.max(Math.hypot(row[3],row[4]),Math.abs(row[5]),Math.hypot(row[6],row[7])));
    positions.set(words.getUint32(i,true),row);
   }
  }
  return positions.get(owner);
 }
 // This certificate depends on the water geometry, independent of unrelated
 // scene, building, actor, material or campus-feature updates.
 function watersMatch(engine){
  const features=Y.CAMPUS?.features;if(!Array.isArray(features)||!qualified?.water)return false;
  if(engine.opticalWaterCheck?.features===features)return engine.opticalWaterCheck.match;
  const wanted=qualified.water,seen=new Set();let match=true;
  for(const feature of features){
   if(feature.properties?.kind!=='water')continue;
   const id=feature.properties.id,ref=wanted[id],g=feature.geometry;
   if(!ref||seen.has(id)||g?.type!==ref.type){match=false;break;}seen.add(id);
   const polygons=g.type==='Polygon'?[g.coordinates]:g.coordinates;
   const raw=bytes(ref.mm),mm=new DataView(raw.buffer);let at=0;
   if(!Array.isArray(polygons)||polygons.length!==ref.rings.length){match=false;break;}
   for(let p=0;p<polygons.length&&match;p++){
    const polygon=polygons[p],counts=ref.rings[p];if(!Array.isArray(polygon)||polygon.length!==counts.length){match=false;break;}
    for(let j=0;j<counts.length&&match;j++){
     const ring=polygon[j];if(!Array.isArray(ring)||ring.length!==counts[j]){match=false;break;}
     for(const point of ring){
      if(point?.length!==2||at+8>mm.byteLength||point[0]!==mm.getInt32(at,true)/1000||point[1]!==mm.getInt32(at+4,true)/1000){match=false;break;}
      at+=8;
     }
    }
   }
   if(at!==mm.byteLength||!match){match=false;break;}
  }
  match=match&&seen.size===Object.keys(wanted).length;engine.opticalWaterCheck={features,match};return match;
 }
 function fingerprint(input){
  let value=2166136261;for(const word of input)value=Math.imul(value^word,16777619)>>>0;return value;
 }
 function invalidate(engine){
  engine.visibilityCaches?.clear();engine.cancelInitialVisibility?.(true);
 }
 function waterGeometry(engine,r,input,index){
  const expected=qualified?.waterMeshes?.[r.hash];if(!expected)return;
  const key=index?'opticalWaterIndices':'opticalWaterVertices';
  const words=index?input:new Uint32Array(input.buffer,input.byteOffset,input.length);
  const valid=words.length===expected[index?2:0]&&fingerprint(words)===expected[index?3:1];
  if(r[key]!==undefined&&r[key]!==valid)invalidate(engine);r[key]=valid;
 }
 function waterInstances(engine,key,b){
  const spec=qualified?.waterDraws;if(!spec)return;
  const expected=spec[key],hasWater=b.materials?.has(4);
  let known=engine.opticalWaterDraws;
  if(!expected&&!hasWater&&!known?.has(key))return;
  if(!known)known=engine.opticalWaterDraws=new Map();
  const before=known.get(key);
  if(!expected&&!hasWater){known.delete(key);invalidate(engine);return;}
  const valid=!!expected&&hasWater&&b.count===expected[2]&&b.resource.hash===expected[0]&&
    b.data.length===28*b.count&&fingerprint(new Uint32Array(b.data.buffer,b.data.byteOffset,b.data.length))===expected[1];
  known.set(key,{resource:b.resource,valid});
  if(before&&(before.valid!==valid||before.resource!==b.resource))invalidate(engine);
 }
 function waterDrawsReady(engine,context){
  if(context.opticalWaterReady!==undefined)return context.opticalWaterReady;
  const draws=engine.opticalWaterDraws,expected=qualified?.waterDraws;
  let ready=!!draws&&!!expected&&draws.size===Object.keys(expected).length&&engine.preparedInstanceCount===engine.buckets.size;
  if(ready)for(const [key,entry]of draws){
   const r=entry.resource,certificate=qualified.waterMeshes[r.hash];
   if(!expected[key]||!entry.valid||!r.opticalWaterVertices||!certificate||
      (certificate[3]!==null&&!r.opticalWaterIndices)){ready=false;break;}
  }
  return context.opticalWaterReady=ready;
 }
 function release(engine,resource){
  const buffers=resource.opticalCrowns;if(!buffers)return;
  const gl=engine.gl;
  for(const views of buffers.byBucket.values())for(const view of views)for(const record of view.passes.values())gl.deleteVertexArray(record.vao);
  gl.deleteBuffer(buffers.vertices);gl.deleteBuffer(buffers.indices);resource.opticalCrowns=null;
  engine.visibilityCaches?.clear();engine.cancelInitialVisibility?.(true);
 }
 function indices(engine,resource,input){
  waterGeometry(engine,resource,input,true);Y.OpticalStems?.indices(engine,resource,input);
  const plan=model(resource);if(!plan){release(engine,resource);return;}
  let valid=input.length===plan.indices;
  for(let k=0,c=0;valid&&k<input.length;k+=6,c+=4)valid=input[k]===c&&input[k+1]===c+1&&input[k+2]===c+2&&input[k+3]===c&&input[k+4]===c+2&&input[k+5]===c+3;
  resource.opticalIndexMatches=valid;if(!valid)release(engine,resource);
 }
 function vertices(engine,resource,input){
  waterGeometry(engine,resource,input,false);Y.OpticalStems?.vertices(engine,resource,input);
  release(engine,resource);
  const plan=model(resource);if(!plan)return;
  if(resource.opticalIndexMatches===false||input.length!==plan.unique*8||input.BYTES_PER_ELEMENT!==4)return;
  // A live publication may replace the contents of an existing descriptor.
  const words=new Uint32Array(input.buffer,input.byteOffset,input.length);
  if(fingerprint(words)!==plan.words)return;
  const levels=cardLevels(plan);if(!levels)return;
  const cards=plan.unique/4,keep=[0,0,0];let total=0;
  for(let tier=0;tier<3;tier++)for(let card=0;card<cards;card++)if(levels[tier*cards+card]){keep[tier]++;total++;}
  const data=new Float32Array(total*32),elements=new Uint16Array(total*6),ranges=[];
  let offset=0;
  for(let tier=0;tier<3;tier++){
   const first=offset;
   for(let card=0;card<cards;card++){
    const code=levels[tier*cards+card];if(!code)continue;
    const from=card*32,to=offset*32,scale=1+(code-1)*.01;
    for(let axis=0;axis<3;axis++){
     const a=from+axis,mid=(input[a]+input[a+8]+input[a+16]+input[a+24])*.25;
     for(let j=0;j<4;j++)data[to+8*j+axis]=mid+scale*(input[a+8*j]-mid);
    }
    for(let j=0;j<4;j++)data.set(input.subarray(from+8*j+3,from+8*j+8),to+8*j+3);
    const local=(offset-first)*4,at=offset*6;
    elements[at]=local;elements[at+1]=local+1;elements[at+2]=local+2;
    elements[at+3]=local;elements[at+4]=local+2;elements[at+5]=local+3;offset++;
   }
   ranges.push({vertexCount:keep[tier]*6,vertexByteOffset:first*128,indexByteOffset:first*12});
  }
  // A single vertex/index allocation per template follows the original scene
  // publisher. Each individual template is bounded to three 360-card tiers.
  const g=engine.gl;let valid=false,vb,ib;
  try{
   g.bindVertexArray(null);vb=g.createBuffer();ib=g.createBuffer();if(!vb||!ib)return;
   g.bindBuffer(g.ARRAY_BUFFER,vb);g.bufferData(g.ARRAY_BUFFER,data,g.STATIC_DRAW);
   g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ib);g.bufferData(g.ELEMENT_ARRAY_BUFFER,elements,g.STATIC_DRAW);
   valid=(typeof WebGL2RenderingContext==='function'&&g instanceof WebGL2RenderingContext)?!g.isContextLost?.():(g.getBufferParameter(g.ARRAY_BUFFER,g.BUFFER_SIZE)===data.byteLength&&g.getBufferParameter(g.ELEMENT_ARRAY_BUFFER,g.BUFFER_SIZE)===elements.byteLength);
  }catch{valid=false;}finally{
   g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,null);
   if(!valid){if(vb)g.deleteBuffer(vb);if(ib)g.deleteBuffer(ib);}
  }
  if(valid)resource.opticalCrowns={vertices:vb,indices:ib,byBucket:new Map(),ranges:ranges.map(range=>({...range,vertexBuffer:vb,indexBuffer:ib,vertexByteStride:32,indexType:'uint16'}))};
 }
 function projected(context,rows,i,scale,focal){
  const x=rows[i+12],y=rows[i+13],z=rows[i+14],eye=context.lodEye,m=context.vp;
  const distance=Math.hypot(eye[0]-x,eye[1]-y,eye[2]-z);if(distance<=200)return Infinity;
  const near=m[3]*x+m[7]*y+m[11]*z+m[15]-1.5*scale-1;
  return near>1?focal*scale/near*Math.max(1,distance/near):Infinity;
 }
 function originalSite(r,i,s){
  return s&&r[i+12]===s[0]&&r[i+13]===s[1]&&r[i+14]===s[2]&&
   r[i]===s[3]&&r[i+2]===s[4]&&r[i+5]===s[5]&&r[i+8]===s[6]&&r[i+10]===s[7]&&
   !r[i+1]&&!r[i+3]&&!r[i+4]&&!r[i+6]&&!r[i+7]&&!r[i+9]&&!r[i+11]&&r[i+15]===1;
 }
 function partition(engine,bucket,context,stream,count){
  const {state,slot}=context,r=bucket.resource,stem=r.opticalStems,mesh=stem||r.opticalCrowns;
  const supported=stem?stem.vertexReady&&stem.indices&&bucket.stemOwners&&stem.plan.key===bucket.qualityKey:r.opticalIndexMatches&&model(r)?.key===bucket.qualityKey;
  if(!mesh||!supported||engine.buckets.get(bucket.qualityKey)!==bucket||slot!==0||engine.qualityPreset!=='high'||
     state.distantDetail===true||state.firstPerson||engine.opticalPicking||state.isolate||state.explode||
     state.inspectionMask?.objectId||state.detailLOD===false||state.vegetation===false||state.season>2.5||
     !(context.lodEye?.[1]>85)||!(count>0)||!watersMatch(engine)||!waterDrawsReady(engine,context))return null;
  const source=stream.data,offset=stream.used,totals=[0,0,0,0],m=context.vp;
  const levels=engine.opticalLevels?.length>=count?engine.opticalLevels:(engine.opticalLevels=new Uint8Array(count));
  const cache=context.opticalPixels||(context.opticalPixels=new Map());
  const focal=context.opticalFocal||(context.opticalFocal=Math.max(engine.canvas.width*Math.hypot(m[0],m[4],m[8]),engine.canvas.height*Math.hypot(m[1],m[5],m[9]))*.5);
  for(let k=0,i=offset;k<count;k++,i+=28){
   const id=source[i+21],root=site(id);let tier=0;
   if(id!==state.selected&&(stem?source[i+20]===6&&source[i+22]===0&&bucket.stemOwners.has(id):source[i+20]===45)&&originalSite(source,i,root)){
    let pixels=cache.get(id);
    if(pixels===undefined){pixels=projected(context,source,i,root[8],focal);cache.set(id,pixels);}
    if(pixels<44)tier=1;
    if(!stem){if(pixels<29)tier=2;if(pixels<19)tier=3;}
   }
   levels[k]=tier;totals[tier]++;
  }
  if(totals[0]===count)return null;
  let views=mesh.byBucket.get(bucket);
  if(!views){views=mesh.ranges.map(resource=>Object.assign(Object.create(bucket),{resource,opticalCrown:!stem,vertexCount:resource.vertexCount,passes:new Map(),lodViews:null,worldRanges:null,rangeAccept:null,waterDrawBlocks:null}));mesh.byBucket.set(bucket,views);}
  const positions=[],parts=[];let written=0;
  for(let tier=0;tier<4;tier++){positions[tier]=written;written+=totals[tier];if(totals[tier])parts.push({b:tier?views[tier-1]:bucket,count:totals[tier]});}
  if(parts.length>1){
   const tmp=engine.opticalCopy?.length>=count*28?engine.opticalCopy:(engine.opticalCopy=new Float32Array(count*28));tmp.set(source.subarray(offset,offset+count*28));
   for(let k=0;k<count;k++)source.set(tmp.subarray(k*28,k*28+28),offset+28*positions[levels[k]]++);
  }
  return parts;
 }
 Y.OpticalCrowns={indices,vertices,waterInstances,partition,release};
})(YY);
