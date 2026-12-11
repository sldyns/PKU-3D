(function(Y){
 'use strict';
 const M=Y.M;
 const Core=Y.YanyuanCore||(Y.YanyuanCore={});
 const isRealWebGL2=g=>typeof WebGL2RenderingContext==='function'&&g instanceof WebGL2RenderingContext;
 const checkBufSize=(g,target,expected)=>isRealWebGL2(g)?!g.isContextLost?.():g.getBufferParameter(target,g.BUFFER_SIZE)===expected;
function exactHalfUV(word){
 const magnitude=word&0x7fffffff;
 return magnitude===0||magnitude>=0x38800000&&magnitude<=0x477fe000&&(word&0x1fff)===0;
}
function halfUVBits(word){
 const magnitude=word&0x7fffffff;
 return ((word>>>16)&0x8000)|(magnitude?(magnitude>>>13)-0x1c000:0);
}
const littleEndianUV=new Uint8Array(new Uint16Array([1]).buffer)[0]===1;
function cornerUVPair(u,v){return (u===0||u===0x3f800000)&&(v===0||v===0x3f800000);}
function vertexStride(resource,length){
 if(length%8)return 32;
 if(Y.VertexUV&&(resource.projectedUV===1||resource.projectedUV===2))return 24;
 return resource.halfUV===true?28:32;
}
function vertexBytes(length,stride){return length/8*stride+(stride===24?4:0);}
function quantizeSnorm16(v){const q=Math.round(v*32767);return q<-32767?-32767:q>32767?32767:q;}
function allExactHalfUV(words){
 for(let k=6;k<words.length;k+=8)if(!exactHalfUV(words[k])||!exactHalfUV(words[k+1]))return false;
 return true;
}
function projectedFaceMatches(words,i){
 const x=words[i+3]&0x7fffffff,y=words[i+4]&0x7fffffff,z=words[i+5]&0x7fffffff,largest=Math.max(x,y,z);
 if(largest>=0x7f800000||(largest&&largest<0x00800000))return false;
 if(x>=y&&x>=z)return words[i+6]===words[i+2]&&words[i+7]===words[i+1];
 if(y>=z)return words[i+6]===words[i]&&words[i+7]===words[i+2];
 return words[i+6]===words[i]&&words[i+7]===words[i+1];
}
function verifyProjectedUV(vertices,mode){
 if(!Y.VertexUV||(mode!==1&&mode!==2)||vertices.BYTES_PER_ELEMENT!==4||!vertices.length||vertices.length%8)return false;
 const words=new Uint32Array(vertices.buffer,vertices.byteOffset,vertices.length);
 if(mode===1){
  for(let i=0;i<words.length;i+=8)if((words[i+6]&0x7fffffff)>=0x7f800000||(words[i+7]&0x7fffffff)>=0x7f800000||words[i+6]!==words[i]||words[i+7]!==words[i+2])return false;
  return true;
 }
 for(let i=0;i<words.length;i+=8)if((words[i+6]&0x7fffffff)>=0x7f800000||(words[i+7]&0x7fffffff)>=0x7f800000||!projectedFaceMatches(words,i))return false;
 return true;
}
function canCompactNormals(vertices,projectedMode){
 if(vertices.BYTES_PER_ELEMENT!==4||!vertices.length||vertices.length%8)return false;
 for(let i=0;i<vertices.length;i+=8){
  const nx=vertices[i+3],ny=vertices[i+4],nz=vertices[i+5],l2=nx*nx+ny*ny+nz*nz;
  if(!Number.isFinite(l2)||Math.abs(l2-1)>2e-4)return false;
  if(projectedMode===2){
   const mx=Math.abs(nx),my=Math.abs(ny),mz=Math.abs(nz);
   const ax=Math.abs(quantizeSnorm16(nx)),ay=Math.abs(quantizeSnorm16(ny)),az=Math.abs(quantizeSnorm16(nz));
   if((mx>=my&&mx>=mz)!==(ax>=ay&&ax>=az)||(my>=mz)!==(ay>=az))return false;
  }
 }
 return true;
}
function compactVertexBytes(length,stride,compactNormal=false){
 const projected=(compactNormal===10||compactNormal===8)?stride===16:(compactNormal?stride===20:stride===24);
 return length/8*stride+(projected?4:0);
}
function packCompactSlice(vertices,stride,projectedMode,storage,byteOffset=0,writeMarker=false){
 const src=new Uint32Array(vertices.buffer,vertices.byteOffset,vertices.length);
 const count=vertices.length/8,byteLen=count*stride+(writeMarker?4:0);
 const u32=new Uint32Array(storage,byteOffset,byteLen/4);
 const i16=new Int16Array(storage,byteOffset,byteLen/2);
 const u16=new Uint16Array(storage,byteOffset,byteLen/2);
 if(stride===20){
  for(let i=0,w=0,h=0;i<src.length;i+=8,w+=5,h+=10){
   u32[w]=src[i];u32[w+1]=src[i+1];u32[w+2]=src[i+2];
   i16[h+6]=quantizeSnorm16(vertices[i+3]);i16[h+7]=quantizeSnorm16(vertices[i+4]);i16[h+8]=quantizeSnorm16(vertices[i+5]);i16[h+9]=0;
  }
  if(writeMarker){u32[count*5]=0;new Uint8Array(storage,byteOffset+count*20,4)[2]=projectedMode;}
 }else if(stride===24){
  for(let i=0,w=0,h=0;i<src.length;i+=8,w+=6,h+=12){
   u32[w]=src[i];u32[w+1]=src[i+1];u32[w+2]=src[i+2];
   i16[h+6]=quantizeSnorm16(vertices[i+3]);i16[h+7]=quantizeSnorm16(vertices[i+4]);i16[h+8]=quantizeSnorm16(vertices[i+5]);
   u16[h+9]=halfUVBits(src[i+6]);u16[h+10]=halfUVBits(src[i+7]);u16[h+11]=0;
  }
 }else{
  for(let i=0,w=0,h=0;i<src.length;i+=8,w+=7,h+=14){
   u32[w]=src[i];u32[w+1]=src[i+1];u32[w+2]=src[i+2];
   u32[w+3]=src[i+6];u32[w+4]=src[i+7];
   i16[h+10]=quantizeSnorm16(vertices[i+3]);i16[h+11]=quantizeSnorm16(vertices[i+4]);i16[h+12]=quantizeSnorm16(vertices[i+5]);i16[h+13]=0;
  }
 }
 return new Uint8Array(storage,byteOffset,byteLen);
}
// Each subdraw uses the already bound VAO and identical instance records.
// Multi-draw element offsets are signed byte offsets; drawElements also
// accepts larger pointer offsets, which must stay on the individual path.
function multiDrawRanges(engine,resource,ranges,instances){
 const g=engine.gl,ext=engine.rangeDrawExtension??=(g.getExtension?.('WEBGL_multi_draw')||false);
 const indexed=!!resource.indexBuffer;
 if(typeof (indexed?ext.multiDrawElementsInstancedWEBGL:ext.multiDrawArraysInstancedWEBGL)!=='function'||instances>0x7fffffff)return false;
 const n=ranges.length,short=resource.indexType==='uint16',width=indexed?(short?2:4):1,base=indexed?(resource.indexByteOffset||0):0;
 let args=engine.rangeDrawArgs;
 if(!args||args.first.length<n){
  const capacity=Math.max(32,n);
  engine.rangeDrawArgs=args={first:new Int32Array(capacity),counts:new Int32Array(capacity),instances:new Int32Array(capacity)};
 }
 for(let i=0;i<n;i++){
  const [first,count]=ranges[i],offset=base+first*width;
  if(offset>0x7fffffff||count>0x7fffffff)return false;
  args.first[i]=offset;args.counts[i]=count;args.instances[i]=instances;
 }
 if(indexed)ext.multiDrawElementsInstancedWEBGL(g.TRIANGLES,args.counts,0,short?g.UNSIGNED_SHORT:g.UNSIGNED_INT,args.first,0,args.instances,0,n);
 else ext.multiDrawArraysInstancedWEBGL(g.TRIANGLES,args.first,0,args.counts,0,args.instances,0,n);
 return true;
}

const CULL_OPEN_KEY_RE=/leaf|leaves|shrub|grass|reed|canopy|curtain|awning|fence|rail|net|wire|sign|plaque|flag|banner|eave|soffit|overhang|lion|mane|dragon|fish|rock|li318|revitalization|centenary|heritage31|native318|huabiao|clipped|hip-cuts|retained|sport-lines|ground-plate|geographic-basemap|glass|roof-cap|porch|pergola|trellis|screen|lattice|balustrade|stair|step|ramp|arch|bridge|gate|trim|gutter|pipe|post|bench|lamp|court|track|field/i;
const CULL_EXCLUDED_MATS=new Set([3,4,8,9,16,37,38,44,45,46,47,54,55,59]);
const GROUND_LAYER_RE=/pond-ground-cut|^(?:ground-plate|geographic-basemap|campus-land|mapped-green|lawn-|roads-|footpaths-|road-plazas|water-edge|site-verge-campus-|site-walk-campus-)/;
function certifyNonIndexedWinding(resource,vertices){
 if(!vertices||vertices.length<24||vertices.length%24!==0){resource.ccwOutward=false;return;}
 let pos=0,neg=0;
 for(let i=0;i<vertices.length;i+=24){
  const e1x=vertices[i+8]-vertices[i],e1y=vertices[i+9]-vertices[i+1],e1z=vertices[i+10]-vertices[i+2];
  const e2x=vertices[i+16]-vertices[i],e2y=vertices[i+17]-vertices[i+1],e2z=vertices[i+18]-vertices[i+2];
  const cx=e1y*e2z-e1z*e2y,cy=e1z*e2x-e1x*e2z,cz=e1x*e2y-e1y*e2x;
  const nx=vertices[i+3]+vertices[i+11]+vertices[i+19],ny=vertices[i+4]+vertices[i+12]+vertices[i+20],nz=vertices[i+5]+vertices[i+13]+vertices[i+21];
  const d=cx*nx+cy*ny+cz*nz;
  if(d>1e-7)pos++;else if(d<-1e-7)neg++;
 }
 resource.ccwOutward=pos>0&&neg===0;
}
function packVertexUV(vertices,storage=null,byteOffset=0){
  if((!storage&&vertices.byteLength<=524288)||vertices.BYTES_PER_ELEMENT!==4||vertices.length%8)return null;
  const words=new Uint32Array(vertices.buffer,vertices.byteOffset,vertices.length);
  // Qualify large buffers before allocating. Every positive zero or one
  // is already exact; the remaining words still need the general check.
  let allCorners=false;
  if(!storage){
   let k=6;
   for(;k<words.length;k+=8)if(!cornerUVPair(words[k],words[k+1]))break;
   allCorners=k>=words.length;
   for(;k<words.length;k+=8)if(!exactHalfUV(words[k])||!exactHalfUV(words[k+1]))return null;
  }
  const length=words.length/8*7,packed=storage?new Uint32Array(storage,byteOffset,length):new Uint32Array(length);
  let i=0,j=0;
  // Shared buffers can alias through another wrapper after structured cloning.
  if(littleEndianUV&&words.buffer instanceof ArrayBuffer&&storage!==words.buffer)for(;i<words.length;i+=8,j+=7){
   const u=words[i+6],v=words[i+7];
   if(!allCorners&&!cornerUVPair(u,v))break;
   packed[j]=words[i];packed[j+1]=words[i+1];packed[j+2]=words[i+2];
   packed[j+3]=words[i+3];packed[j+4]=words[i+4];packed[j+5]=words[i+5];
   // For these two binary32 words the masks yield binary16 zero or 0x3c00.
   packed[j+6]=((u>>>16)&0x3c00)|(v&0x3c000000);
  }
  if(i===words.length)return packed;
  // Native halfword writes also preserve the original order for aliased storage.
  const half=new Uint16Array(packed.buffer,packed.byteOffset,length*2);
  for(;i<words.length;i+=8,j+=7){
   if(storage&&(!exactHalfUV(words[i+6])||!exactHalfUV(words[i+7])))return null;
   // Copy the fixed position and normal lanes as raw words, in source order.
   packed[j]=words[i];packed[j+1]=words[i+1];packed[j+2]=words[i+2];
   packed[j+3]=words[i+3];packed[j+4]=words[i+4];packed[j+5]=words[i+5];
   half[(j+6)*2]=halfUVBits(words[i+6]);half[(j+6)*2+1]=halfUVBits(words[i+7]);
  }
  return packed;
 }
 class GpuArenaMethods {
 vertexUploadStorage(){
  // WebGL consumes the supplied range in bufferData or bufferSubData before
  // returning. The next publication can reuse these bytes, including on retry.
  return this.vertexUploadScratch||(this.vertexUploadScratch=new ArrayBuffer(524288));
 }
 uploadProjectedVertices(vertices,mode){
  if(!Y.VertexUV||(mode!==1&&mode!==2))return false;
  const gl=this.gl,storage=this.vertexUploadStorage(),count=vertices.length/8;
  if(!Number.isInteger(count)||!count)return false;
  if(vertexBytes(vertices.length,24)<=storage.byteLength){
   const packed=Y.VertexUV.pack(vertices,mode,storage);if(!packed)return false;
   gl.bufferData(gl.ARRAY_BUFFER,packed,gl.STATIC_DRAW);return true;
  }
  // Keep the decoded source available for bounds and recovery. Only the last
  // slice contributes a marker to the single contiguous GPU vertex store.
  const total=vertexBytes(vertices.length,24),perSlice=Math.floor((storage.byteLength-4)/24);
  gl.bufferData(gl.ARRAY_BUFFER,total,gl.STATIC_DRAW);
  if(!checkBufSize(gl,gl.ARRAY_BUFFER,total))return false;
  for(let first=0;first<count;first+=perSlice){
   const end=Math.min(first+perSlice,count);
   const packed=Y.VertexUV.pack(vertices.subarray(8*first,8*end),mode,storage);
   if(!packed)return false;
   const length=(end-first)*24+(end===count?4:0);
   gl.bufferSubData(gl.ARRAY_BUFFER,first*24,new Uint8Array(storage,0,length));
  }
  return true;
 }
 supportsCompactNormals(){
  if(this.compactNormals===false)return false;
  // On ANGLE D3D11, INT_2_10_10_10_REV (SNORM) has no native DXGI format and forces
  // VERTEX_CONVERT_CPU streaming expansion; GL_BYTE (R8G8B8A8_SNORM) is 100% native hardware.
  if(Y.YanyuanCore?.RHI&&this.caps?.d3d11&&typeof this.gl?.BYTE==='number'&&this.gl.BYTE===0x1400&&this.compactNormals!=='short'){
   return 8;
  }
  if(Y.YanyuanCore?.RHI&&typeof this.gl?.INT_2_10_10_10_REV==='number'&&this.gl.INT_2_10_10_10_REV===0x8D9F&&this.compactNormals!=='short'){
   return 10;
  }
  if(typeof this.gl?.SHORT!=='number'||this.gl.SHORT!==0x1402)return false;
  if(this.compactNormals===true)return true;
  if(this._metalVertexAvoid===undefined){
   let r='';
   try{
    const ext=this.gl.getExtension?.('WEBGL_debug_renderer_info');
    r=String((ext&&this.gl.getParameter?.(ext.UNMASKED_RENDERER_WEBGL))||this.gl.getParameter?.(this.gl.RENDERER)||'');
   }catch{}
   this._metalVertexAvoid=/metal|apple/i.test(r);
  }
  return !this._metalVertexAvoid;
 }
 uploadCompactVertices(vertices,stride,projectedMode=0,cnMode=true){
  const gl=this.gl,storage=this.vertexUploadStorage(),count=vertices.length/8,is4B=cnMode===10||cnMode===8,projected=is4B?stride===16:stride===20;
  const packer=cnMode===8?Y.YanyuanCore.RHI.packVertexSlice8:(cnMode===10?Y.YanyuanCore.RHI.packVertexSlice10:packCompactSlice);
  if(!Number.isInteger(count)||!count)return false;
  const total=count*stride+(projected?4:0);
  if(total<=storage.byteLength){
   const packed=packer(vertices,stride,projectedMode,storage,0,projected);
   gl.bufferData(gl.ARRAY_BUFFER,packed,gl.STATIC_DRAW);return true;
  }
  gl.bufferData(gl.ARRAY_BUFFER,total,gl.STATIC_DRAW);
  if(!checkBufSize(gl,gl.ARRAY_BUFFER,total))return false;
  const perSlice=Math.floor((storage.byteLength-(projected?4:0))/stride);
  for(let first=0;first<count;first+=perSlice){
   const end=Math.min(first+perSlice,count);
   const view=packer(vertices.subarray(8*first,8*end),stride,projectedMode,storage,0,projected&&end===count);
   gl.bufferSubData(gl.ARRAY_BUFFER,first*stride,view);
  }
  return true;
 }
 uploadMeshVertices(resource,vertices,inspectSource=false){
  const mode=resource.projectedUV||(inspectSource&&vertices.length>=4096?Y.VertexUV?.projection(vertices):0);
  const gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,resource.vertexBuffer);
  const cnMode=this.supportsCompactNormals();
  if(cnMode&&(cnMode===8?Y.YanyuanCore.RHI.canPackNormal8(vertices,mode):cnMode===10?Y.YanyuanCore.RHI.canPackNormal10(vertices,mode):canCompactNormals(vertices,mode))){
   const projMode=mode&&verifyProjectedUV(vertices,mode)?mode:0;
   const words=projMode?null:new Uint32Array(vertices.buffer,vertices.byteOffset,vertices.length);
   const stride=(cnMode===10||cnMode===8)?(projMode?16:allExactHalfUV(words)?20:24):(projMode?20:allExactHalfUV(words)?24:28);
   if(this.uploadCompactVertices(vertices,stride,projMode,cnMode)){
    resource.vertexByteStride=stride;resource.compactNormal=cnMode;
    resource.uvMarkerOffset=projMode?vertices.length/8*stride:0;
    resource.gpuVertexBytes=vertices.length/8*stride+(projMode?4:0);
    return;
   }
  }
  resource.compactNormal=false;
  if(mode&&this.uploadProjectedVertices(vertices,mode)){
   resource.vertexByteStride=24;resource.uvMarkerOffset=vertices.length/8*24;resource.gpuVertexBytes=resource.uvMarkerOffset+4;return;
  }
  const storage=resource.halfUV===true&&vertices.byteLength<=524288?this.vertexUploadStorage():null;
  const half=packVertexUV(vertices,storage);
  resource.vertexByteStride=half?28:32;resource.uvMarkerOffset=0;
  resource.gpuVertexBytes=vertices.length/8*resource.vertexByteStride;
  try{
   gl.bufferData(gl.ARRAY_BUFFER,half||vertices,gl.STATIC_DRAW);
  }finally{
   // The driver has consumed its copy. A dedicated half-UV conversion owns
   // this backing store; source vertices and the shared scratch stay usable.
   if(half&&!storage&&typeof half.buffer.transfer==='function')half.buffer.transfer(0);
  }
 }
 measureWaterMesh(resource,vertices,verifiedHash){
  this.aerialCeiling=undefined;
  // The worker authenticates the final decoded chunk. Its offset and word
  // count identify the exact mesh, even when a page contains several meshes.
  const hint=resource.bakedWaterBounds;
  if(Array.isArray(hint)&&hint.length===10&&typeof verifiedHash==='string'&&verifiedHash.length===64&&
     hint[0]===verifiedHash&&hint[1]===vertices.byteOffset&&hint[2]===vertices.length&&
     hint[1]===resource.buffer?.offset&&hint[2]===resource.buffer?.length&&
     hint[2]===resource.uniqueVertexCount*8&&!hint.includes(undefined)&&hint.slice(3).every(Number.isFinite)&&
     hint[6]>=0&&hint[7]>=0&&hint[8]>=0&&hint[9]>=1){
   resource.waterLocalBox=hint.slice(3,9);resource.rootWeight=hint[9];
  }else resource.waterLocalBox=Core.VisibilityPlanner.ReflectionCoverage.meshBounds(vertices,resource);
  if(resource.roofSource){resource.roofVertices=vertices.slice();this.occluderPublished();}
  if(resource.courtWall){resource.wallVertices=vertices.slice();this.occluderPublished();}
 }
 occluderPublished(){this.visibilityCaches.clear();this.cancelInitialVisibility(true);}
 preparedWaterVertices(resource,vertices){resource.reflectionFootprint=Y.ReflectionFootprint.prepare(vertices);Core.VisibilityPlanner.ReflectionCoverage.publish(resource,vertices,null);}
 preparedWaterIndices(resource,indices){Core.VisibilityPlanner.ReflectionCoverage.publish(resource,null,indices);}
 // Plan a bounded prefix of one verified decoder chunk. Consecutive source
 // bytes can travel in one upload. Separate runs share storage without copying
 // the padding, legacy meshes or oversized records between them into that store.
 geometryUploadPlan(records,first,bytes,indexed){
  const key=indexed?'indices':'buffer',binding=indexed?'indexBuffer':'vertexBuffer',allowCompactN=!indexed&&this.supportsCompactNormals();
  const limit=Math.min(records.length,first+384),runs=new Map();let owner=null;
  for(let i=first;i<limit;){
   const start=records[i].mesh[key].offset,base=start-start%4;let end=start,next=i,compactBytes=0,compact=false;
   const layouts=allowCompactN?[]:null;
   while(next<limit&&next-i<96){
    const item=records[next],m=this.meshResources[item.index],ref=item.mesh[key],offset=ref.offset;
    const width=indexed?(m.indexType==='uint16'?2:4):4,size=indexed?m.vertexCount*width:ref.length*4;
    if(m.page208||m[binding]||!Number.isSafeInteger(offset)||offset<0||offset%width||offset<end||offset-end>16||
       !Number.isSafeInteger(size)||size<=0||offset+size>bytes.byteLength||offset+size-base>524288)break;
    let stride=indexed?32:vertexStride(m,ref.length),cn=false,projMode=0;
    if(allowCompactN&&!(ref.length%8)){
     const vertices=new Float32Array(bytes,offset,ref.length);
     const mode=m.projectedUV===1||m.projectedUV===2?m.projectedUV:0;
     if(allowCompactN===8?Y.YanyuanCore.RHI.canPackNormal8(vertices,mode):allowCompactN===10?Y.YanyuanCore.RHI.canPackNormal10(vertices,mode):canCompactNormals(vertices,mode)){
      projMode=mode&&verifyProjectedUV(vertices,mode)?mode:0;
      const words=projMode?null:new Uint32Array(bytes,offset,ref.length);
      stride=(allowCompactN===10||allowCompactN===8)?(projMode?16:allExactHalfUV(words)?20:24):(projMode?20:allExactHalfUV(words)?24:28);cn=allowCompactN;
     }
    }
    const entryBytes=indexed?size:compactVertexBytes(ref.length,stride,cn);
    if(compactBytes+entryBytes>524288)break;
    if(layouts)layouts.push({stride,compactNormal:cn,projectedMode:projMode});
    compactBytes+=entryBytes;compact||=cn||stride!==32;
    end=offset+size;next++;
   }
   if(next-i<2){i++;continue;}
   const length=compact?compactBytes:end-base;
   let dest=owner?Math.ceil(owner.bytes/4)*4:0;
   if(!owner||dest+length>2097152){owner={buffer:null,users:0,bytes:0};dest=0;}
   runs.set(i,{next,base,dest,length,owner,compact,layouts});owner.bytes=dest+length;i=next;
  }
  return {limit,runs};
 }
 publishGeometryPage(records,first,bytes,indexed,verifiedHash){
  if(this.disposed)throw Error('Scene loading was interrupted');
  if(this.geometryPagesDisabled||first+1>=records.length)return first;
  const plans=this.geometryUploadPlans||(this.geometryUploadPlans=new WeakMap());
  let plan=plans.get(records);
  if(!plan||first>=plan.limit){plan=this.geometryUploadPlan(records,first,bytes,indexed);plans.set(records,plan);}
  const run=plan.runs.get(first);if(!run)return first;plan.runs.delete(first);
  const {next,base,dest,length,owner,layouts}=run,key=indexed?'indexBuffer':'vertexBuffer';
  for(let n=first;n<next;n++)if(this.meshResources[records[n].index][key])return first;
  const g=this.gl,target=indexed?g.ELEMENT_ARRAY_BUFFER:g.ARRAY_BUFFER;
  const scratch=run.compact?this.vertexUploadStorage():null;
  const source=scratch?new Uint8Array(scratch,0,length):new Uint8Array(bytes,base,length);
  if(run.compact){
   let offset=0;
   for(let n=first;n<next;n++){
    const {mesh,index}=records[n],ref=mesh.buffer,vertices=new Float32Array(bytes,ref.offset,ref.length);
    const layout=layouts?layouts[n-first]:null;
    if(layout?.compactNormal){
     const view=layout.compactNormal===8?Y.YanyuanCore.RHI.packVertexSlice8(vertices,layout.stride,layout.projectedMode,scratch,offset,layout.stride===16):layout.compactNormal===10?Y.YanyuanCore.RHI.packVertexSlice10(vertices,layout.stride,layout.projectedMode,scratch,offset,layout.stride===16):packCompactSlice(vertices,layout.stride,layout.projectedMode,scratch,offset,layout.stride===20);
     offset+=view.byteLength;
    }else{
     const resource=this.meshResources[index],stride=layout?layout.stride:vertexStride(resource,ref.length);
     // Hints allow planning without touching future uploads. Validate each
     // actual word before sharing the page, including after a republication.
     if(stride!==32){
      const packed=stride===24?Y.VertexUV.pack(vertices,resource.projectedUV,scratch,offset):packVertexUV(vertices,scratch,offset);
      if(!packed)return first;
      offset+=packed.byteLength;
     }else{
      source.set(new Uint8Array(bytes,ref.offset,ref.length*4),offset);offset+=ref.length*4;
     }
    }
   }
  }
  const fresh=!owner.buffer,single=owner.bytes===length;
  if(indexed)g.bindVertexArray(null);
  try{
   if(fresh){owner.buffer=g.createBuffer();if(!owner.buffer)throw Error('Geometry allocation failed');}
   g.bindBuffer(target,owner.buffer);
   if(fresh){
    g.bufferData(target,single?source:owner.bytes,g.STATIC_DRAW);
    if(!checkBufSize(g,target,owner.bytes))throw Error('Incomplete geometry allocation');
   }
   if(!single)g.bufferSubData(target,dest,source);
  }catch{
   if(fresh&&owner.buffer){g.deleteBuffer(owner.buffer);owner.buffer=null;}
   this.geometryPagesDisabled=true;return first;
  }finally{if(indexed)g.bindBuffer(target,null);}
  const stats=this.stats.geometryPages||(this.stats.geometryPages={buffers:0,records:0,bytes:0,largestUpload:0,largestAllocation:0});
  if(fresh){(this.geometryPages||(this.geometryPages=new Set())).add(owner);stats.buffers++;stats.largestAllocation=Math.max(stats.largestAllocation,owner.bytes);}
  stats.records+=next-first;stats.bytes+=length;stats.largestUpload=Math.max(stats.largestUpload,length);
  const binding={owner,base:base-dest};let cursor=dest;
  for(let n=first;n<next;n++){
   const {mesh,index}=records[n];
   if(indexed){const Type=mesh.indexType==='uint16'?Uint16Array:Uint32Array;this.preparedIndices(index,new Type(bytes,mesh.indices.offset,mesh.vertexCount),binding);}
   else{
    const ref=mesh.buffer,vertices=new Float32Array(bytes,ref.offset,ref.length);
    const layout=layouts?layouts[n-first]:null;
    const stride=run.compact?(layout?layout.stride:vertexStride(this.meshResources[index],ref.length)):32;
    const cn=run.compact?(layout?.compactNormal||false):false;
    this.preparedVertices(index,vertices,run.compact?{owner,offset:cursor,stride,compactNormal:cn}:binding,verifiedHash);
    if(run.compact)cursor+=compactVertexBytes(ref.length,stride,cn);
   }
  }
  return next;
 }
 invalidateGeometryVAOs(m){
  // A re-publication may occur after a view acquired its VAO. Each instance
  // stream keeps its logical offset; the next draw binds the new geometry.
  for(const b of this.buckets.values())for(const view of b.lodViews||[b]){
   if(view.resource!==m||!view.passes)continue;
   for(const stored of view.passes.values())this.gl.deleteVertexArray(stored.vao);
   view.passes.clear();
  }
  this.visibilityCaches.clear();this.cancelInitialVisibility?.(true);
 }
 replaceGeometryBinding(m,indexed){
  const owner=indexed?m.indexPage:m.vertexPage;
  if(!owner)return;
  this.invalidateGeometryVAOs(m);
  if(--owner.users===0){this.gl.deleteBuffer(owner.buffer);owner.buffer=null;this.geometryPages.delete(owner);}
 }
 preparedVertices(index,vertices,page=null,verifiedHash){
  Core.VisibilityPlanner?.pickR5Publication?.(this,'vertex-republication');if(this.disposed)throw Error('Scene loading was interrupted');
  const g=this.gl,m=this.meshResources[index],verify=Y.GroundReflection?.publication?.(m,'vertex');
  if(this._megaStaging&&m.megaEligible&&vertices instanceof Float32Array){
   const cur=this._megaStaging.get(index)||{};cur.v=new Float32Array(vertices);this._megaStaging.set(index,cur);
  }
  if(!m.indexType)certifyNonIndexedWinding(m,vertices);
  if(m.measureWaterBounds)this.measureWaterMesh(m,vertices,verifiedHash);
  if(m.distantTree){
   if(m.vertexBuffer)this.resetDistantTrees();
   const bounds={rootWeight:m.rootWeight};
   bounds.waterLocalBox=m.waterLocalBox||Core.VisibilityPlanner.ReflectionCoverage.meshBounds(vertices,bounds);
   m.distantTreeBounds=bounds;
  }
  if(m.waterBounds&&Y.ReflectionFootprint)this.preparedWaterVertices(m,vertices);
  const dedicated=!m.vertexPage&&m.vertexBuffer,oldStride=m.vertexByteStride||32,oldMarker=m.uvMarkerOffset||0,oldCompact=m.compactNormal||false;
  this.replaceGeometryBinding(m,false);m.vertexPage=page?.owner||null;m.vertexByteOffset=page?(page.offset??(vertices.byteOffset-page.base)):0;
  if(page){m.vertexBuffer=page.owner.buffer;m.vertexByteStride=page.stride||32;m.compactNormal=page.compactNormal||false;const projected=(m.compactNormal===10||m.compactNormal===8)?m.vertexByteStride===16:(m.compactNormal?m.vertexByteStride===20:m.vertexByteStride===24);m.uvMarkerOffset=projected?vertices.length/8*m.vertexByteStride:0;m.gpuVertexBytes=vertices.length/8*m.vertexByteStride+(projected?4:0);page.owner.users++;}
  else{m.vertexBuffer=dedicated||g.createBuffer();this.uploadMeshVertices(m,vertices);}
  if(dedicated&&(page||oldStride!==m.vertexByteStride||oldMarker!==m.uvMarkerOffset||oldCompact!==(m.compactNormal||false))){
   this.invalidateGeometryVAOs(m);if(page)g.deleteBuffer(dedicated);
  }
  this.preparedVertexPublished?.(m);verify?.(vertices);Y.DistantRoofs?.published(g,m,'vertex',vertices);Y.OpticalCrowns?.vertices(this,m,vertices);
 }
 preparedIndices(index,indices,page=null){
  Core.VisibilityPlanner?.pickR5Publication?.(this,'index-republication');if(this.disposed)throw Error('Scene loading was interrupted');
  const g=this.gl,m=this.meshResources[index],verify=Y.GroundReflection?.publication?.(m,'index');
  if(this._megaStaging&&m.megaEligible&&indices){
   const cur=this._megaStaging.get(index)||{};cur.idx=indices instanceof Uint16Array?new Uint16Array(indices):new Uint32Array(indices);this._megaStaging.set(index,cur);
  }
  if(m.distantTree&&m.indexBuffer)this.resetDistantTrees();
  if(m.waterBounds)this.preparedWaterIndices(m,indices);
  if(m.roofSource){m.roofIndices=indices.slice();this.occluderPublished();}
  if(m.courtWall){m.wallIndices=indices.slice();this.occluderPublished();}
  this.replaceGeometryBinding(m,true);m.indexPage=page?.owner||null;m.indexByteOffset=page?indices.byteOffset-page.base:0;
  if(page){m.indexBuffer=page.owner.buffer;page.owner.users++;}
  else{m.indexBuffer=g.createBuffer();g.bindVertexArray(null);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,m.indexBuffer);g.bufferData(g.ELEMENT_ARRAY_BUFFER,indices,g.STATIC_DRAW);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,null);}
  verify?.(indices);Y.DistantRoofs?.published(g,m,'index',indices);Y.OpticalCrowns?.indices(this,m,indices);
 }
 preparedInstances(record,data,spatial,compiled,displayPrepared=false){Core.VisibilityPlanner?.pickR5Publication?.(this,'instance-republication');
  if(this.disposed)throw Error('Scene loading was interrupted');const b=this.buckets.get(record.key);
  if(!b||data.length!==b.count*28||spatial.length!==b.count*5)throw Error('Incomplete prepared scene bucket');
  const firstPublication=!b.preparedCompiled;if(!displayPrepared)Y.SiteFabric?.paint(record.key,data);b.data=data;b.spatial=spatial;
  if(record.key===Y.NongyuanTreads?.key)b.escalatorTreads=!!this.treads&&b.count===1&&data[20]===9&&data[21]===133;
  // Prepared workers supply identical CPU visibility bounds; the uncached path
  // still compiles locally. GPU setup keeps the loader's existing upload budget.
  this.compileBucket(b,compiled);this.prepareRanges(b);if(b.lodResources)Y.QualityLOD.attach(b,b.lodResources);b.preparedCompiled=true;
  Y.OpticalCrowns?.waterInstances(this,record.key,b);Y.OpticalStems?.instances(this,record.key,b);
  if(firstPublication&&++this.preparedInstanceCount===this.buckets.size)this.onInstanceDataReady?.();
 }
 compileBucket(b,compiled){this.invalidateBucketIndex();delete b.waterDrawBounds;delete b.waterPieceCache;delete b.wallPanelCache;delete b.courtSphereSource;if(compiled){Object.assign(b,compiled);Y.Visibility.prepareSingle(b);}else Y.Visibility.compile(b);
  b.distantRoofFit=Y.DistantRoofs?.fit(b);
  b.groupRunEligible=Core.VisibilityPlanner.groupRunProof(b);
  // Validate original instance data rather than trusting prepared metadata.
  // A mixed or malformed bucket always stays on the generic program.
  // Each sphere encloses the full transformed mesh. A lower bound above
  // the reflection or shadow floor admits the faster discard-free shader.
  const d=b.data,validLen=!!d&&d.length===b.count*28,hasSpatial=b.spatial?.length===b.count*5;
  const checkCeramic=b.uniformMaterial===25&&hasSpatial;
  const ceramicExtent=checkCeramic?[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]:null;
  let ceramicFixed=checkCeramic&&b.count>0&&validLen;
  let ordinaryMaterial=validLen&&(b.uniformMaterial===6||b.uniformMaterial===21)?b.uniformMaterial:0;
  let primaryOpaque=validLen;
  let singleMaterial=primaryOpaque&&b.count>0&&Number.isInteger(b.uniformMaterial)?b.uniformMaterial:null;
  let waterMaterial=validLen&&b.uniformMaterial===4;
  let groundMaterial=validLen&&b.uniformMaterial===0;
  let foliageMaterial=validLen&&(b.uniformMaterial===45||b.uniformMaterial===46)&&b.count>0;
  let foliageIsotropic=foliageMaterial;
  let shadowOpaqueSafe=validLen&&b.count>0;
  let allPosDet=validLen&&b.count>0,hasRouteId=false,hasVegId=false,allEssential=validLen&&b.count>0,minDetailSize=Infinity,maxDetailSize=0;
  let spatialMinY=Infinity,staticSpatial=validLen&&hasSpatial&&b.count>0;
  for(let n=0;n<b.count;n++){
   const j=n*28;
   if(checkCeramic){
    const si=n*5,r=b.spatial[si+3];
    if(ceramicFixed)ceramicFixed=r>=0&&d[j+20]===25&&d[j+22]===0;
    for(let k=0;k<3;k++){
     ceramicExtent[k]=Math.min(ceramicExtent[k],b.spatial[si+k]-r);
     ceramicExtent[k+3]=Math.max(ceramicExtent[k+3],b.spatial[si+k]+r);
    }
   }
   if(validLen){
    const mat=d[j+20],id=d[j+21],anim=d[j+22];
    if(allPosDet){
     const det=d[j]*(d[j+5]*d[j+10]-d[j+6]*d[j+9])-d[j+4]*(d[j+1]*d[j+10]-d[j+2]*d[j+9])+d[j+8]*(d[j+1]*d[j+6]-d[j+2]*d[j+5]);
     if(!(det>1e-9))allPosDet=false;
    }
    if(id>=950000&&id<960000)hasRouteId=true;
    if(id>=800000&&id<900000)hasVegId=true;
    if(allEssential&&(!b.essentialFlags||b.essentialFlags[n]!==1))allEssential=false;
    if(hasSpatial){const sz=b.spatial[n*5+4];if(sz<minDetailSize)minDetailSize=sz;if(sz>maxDetailSize)maxDetailSize=sz;}
    if(ordinaryMaterial&&mat!==ordinaryMaterial)ordinaryMaterial=0;
    if(primaryOpaque){
     if(mat!==singleMaterial)singleMaterial=null;
     primaryOpaque=Number.isFinite(mat)&&mat!==4&&mat!==8&&mat!==16&&mat!==44&&mat!==45&&mat!==46&&mat!==47&&!(mat===55&&(id===154||id===687));
    }
    if(!primaryOpaque||(mat===54&&Math.abs(id-124)<.1))shadowOpaqueSafe=false;
    if(waterMaterial&&mat!==4)waterMaterial=false;
    if(groundMaterial&&mat!==0)groundMaterial=false;
    if(foliageMaterial&&mat!==b.uniformMaterial)foliageMaterial=false;
    if(foliageIsotropic){
     const a=d[j]**2+d[j+1]**2+d[j+2]**2,c=d[j+4]**2+d[j+5]**2+d[j+6]**2,e=d[j+8]**2+d[j+9]**2+d[j+10]**2;
     if(Math.min(a,c,e)<=0||(d[j+19]!==7&&Math.max(a,c,e)-Math.min(a,c,e)>Math.max(a,c,e)*1e-6)||Math.max(Math.abs(d[j]*d[j+4]+d[j+1]*d[j+5]+d[j+2]*d[j+6]),Math.abs(d[j]*d[j+8]+d[j+1]*d[j+9]+d[j+2]*d[j+10]),Math.abs(d[j+4]*d[j+8]+d[j+5]*d[j+9]+d[j+6]*d[j+10]))>Math.max(a,c,e)*1e-6)foliageIsotropic=false;
    }
    if(staticSpatial){
     const si=n*5,r=b.spatial[si+3],y=b.spatial[si+1];
     if(r>=0&&Number.isFinite(r)&&Number.isFinite(y)&&anim===0&&!(mat===6&&d[j+19]<-32)){
      const lo=y-r;if(lo<spatialMinY)spatialMinY=lo;
     }else staticSpatial=false;
    }
   }
  }
  b.ceramicFloor=checkCeramic?ceramicExtent[1]-.05:-Infinity;
  b.ceramicExtent=checkCeramic&&ceramicFixed&&ceramicExtent.every(v=>Number.isFinite(v)&&Math.abs(v)<100000)?ceramicExtent:null;
  b.ordinaryMaterial=ordinaryMaterial;
  b.primaryOpaque=primaryOpaque;
  b.singleMaterial=primaryOpaque?singleMaterial:null;
  b.hasSpecialMixed=!!(primaryOpaque&&singleMaterial===null&&(b.materials.has(34)||b.materials.has(59)||[48,49,50,51,52,53,54].some(id=>b.materials.has(id))));
  if(primaryOpaque&&singleMaterial===null&&!b.hasSpecialMixed){
   let hasExtra=false,hasZero=false,hasGlass=false,hasAtlas=false;
   for(const id of b.materials){
    if(id===0){hasZero=true;hasAtlas=true;}
    else if(id===5||id===28)hasGlass=true;
    else if(id===3||id===15||id===31||id===40||id===55||id===56||id>=60)hasExtra=true;
    else if(id<18)hasAtlas=true;
   }
   b.archMixedTier=hasExtra?0:(hasZero?3:(hasGlass?2:(hasAtlas?1:4)));
  }else b.archMixedTier=0;
  b.waterMaterial=waterMaterial;
  b.groundMaterial=groundMaterial;
  b.foliageMaterial=foliageMaterial;
  b.foliageIsotropic=foliageMaterial&&foliageIsotropic;
  b.shadowOpaqueSafe=primaryOpaque&&shadowOpaqueSafe;
  b.opaqueSpatialFloor=primaryOpaque&&staticSpatial&&Number.isFinite(spatialMinY)?spatialMinY-.05:-Infinity;
  b.allPosDet=allPosDet;
  b.allEssential=allEssential;
  b.minDetailSize=Number.isFinite(minDetailSize)?minDetailSize:0;
  b.maxDetailSize=maxDetailSize;
  b.hasRouteId=hasRouteId;
  b.hasVegId=hasVegId;
  b.staticFastEligible=!!(validLen&&hasSpatial&&b.count>0&&b.count<=512&&!b.animated&&!hasRouteId&&!b.surfaceWidths&&!b.materials?.has(38)&&b.coarse?.length===4&&b.coarse.every(Number.isFinite));
  const qk=b.qualityKey||'';
  const windingOk=b.resource?.ccwOutward===true&&!CULL_OPEN_KEY_RE.test(qk);
  let cullMatOk=b.uniformMaterial!==null?!CULL_EXCLUDED_MATS.has(b.uniformMaterial):!!b.materials?.size;
  if(cullMatOk&&b.uniformMaterial===null)for(const m of b.materials)if(CULL_EXCLUDED_MATS.has(m)){cullMatOk=false;break;}
  b.cullBackSafe=!!(primaryOpaque&&allPosDet&&!b.animated&&cullMatOk&&windingOk);
  b._isGroundLayer=GROUND_LAYER_RE.test(qk);
  b._shaderRank=b.waterMaterial?100:(b.foliageMaterial||b.uniformMaterial===45||b.uniformMaterial===46)?(b.foliageIsotropic?200:201):b.uniformMaterial===16?202:b.uniformMaterial===8?208:b.uniformMaterial===25?10:b.ordinaryMaterial===21?11:b.ordinaryMaterial===6?12:b.groundMaterial?13:(b.primaryOpaque&&b.singleMaterial!==null)?(20+b.singleMaterial):(b.primaryOpaque?90+(b.archMixedTier||0):95);
  b.isVegetationBucket=!!(b.plantSeasons>0||b.qualityRole==='tree'||/^(?:site-island-shore-leaves|site-north-reeds|langrun-shoulder-broad-leaves|xueyi-east-flower|centennial-pines|jingchun-bank-shrub|linhu-bamboo|v30-heritage-pine|site-courtyard-underplanting|southhuabiao1106-lotus|centennial-planter-leaves|site-forsythia|site-martyrs-evergreen|site-snow-groundcover|site-island-litter|jingchun-lotus|010-vegetation|site-willow|wusi-crowns)/.test(b.qualityKey||''));
  b.isUnderstoryBucket=/^(?:site-island-shore-leaves|site-north-reeds|langrun-shoulder-broad-leaves|xueyi-east-flower|site-courtyard-underplanting|site-island-litter)/.test(b.qualityKey||'');
  if((b.materials.has(44)||b.materials.has(47))&&(![44,47].includes(b.uniformMaterial)||b.count!==1))throw Error('Clear glass requires one pane per bucket');}
 async finishPrepared(yieldUI){this.vertexUploadScratch=null;let checkpoint=performance.now();for(const b of this.buckets.values()){
  if(this.disposed)throw Error('Scene loading was interrupted');
  if(this.skippedChunks46?.has(b.resource.buffer?.chunk))continue;
  if(!b.resource.vertexBuffer||(b.resource.indexType&&!b.resource.indexBuffer)||!b.data||b.data.length!==b.count*28||b.spatial.length!==b.count*5)throw Error('Incomplete prepared scene bucket');
  if(!b.preparedCompiled){this.compileBucket(b);this.prepareRanges(b);b.preparedCompiled=true;}if(b.lodResources){if(b.lodResources.length!==2||b.lodResources.some(m=>!m?.vertexBuffer||(m.indexType&&!m.indexBuffer)))throw Error('Incomplete quality meshes');if(!b.lodViews)Y.QualityLOD.attach(b,b.lodResources);}if(performance.now()-checkpoint>7){await yieldUI();checkpoint=performance.now();}
 }if(this.sceneStreaming46||this.deferMegaArena){if(this.staticInstanceBindings?.buffer)this.gl.deleteBuffer(this.staticInstanceBindings.buffer);this.staticInstanceBindings=undefined;for(const b of this.buckets.values()){b._staticEntry=null;b._staticRecord=null;}this.prepareStaticInstanceBindings();}if(!this.deferMegaArena){if(yieldUI&&this.buildMegaArenaAsync)await this.buildMegaArenaAsync(yieldUI,this.onPrepareProgress);else this.buildMegaArena?.();}this.gl.bindVertexArray(null);this.visibilityCaches.clear();}
 upload(){Core.VisibilityPlanner?.pickR5Publication?.(this,'fallback-upload');
  this.opticalWaterCheck=null;this.opticalWaterDraws=null;this.opticalCopy=null;this.opticalLevels=null;
  for(const mesh of this.meshResources||[]){Y.DistantRoofs?.release(this.gl,mesh);if(mesh.opticalCrowns)Y.OpticalCrowns?.release(this,mesh);if(mesh.opticalStems)Y.OpticalStems?.release(this,mesh);}
  const g=this.gl;this.stats.triangles=0;this.meshResources=[];
  Y.SiteFabric?.registerGardenTrees?.(this.buckets.get('080-garden-trees-cyl7_0.58')?.instances);
  if(Y.HonghuOfficeFront&&this.buckets.has('105-east-main-observed-box')){
   for(const [key,rows] of Y.SiteFabric.honghuOfficeFrontRows(key=>this.buckets.get(key).instances)){
    const bucket=this.buckets.get(key);
    this.stats.instances+=(rows.length-bucket.instances.length)/28;
    bucket.instances=rows;
   }
  }
  const streetApproaches=this.buckets.get('roads-pond-junction-approaches')?.geometry;
  const pathKey='footpaths-pond-ground-cut-6',paving=this.buckets.get(pathKey);
  let gradedPath;
  if(paving&&Y.CampusTerrain?.ready){
   const rows=new Float32Array(paving.instances);
   const fit=Y.SiteFabric?.fitCourtyard?.(pathKey,rows,paving.geometry,Y.Visibility.prepare(rows,paving.geometry));
   gradedPath=Y.CampusTerrain.warp(pathKey,fit?.geometry||paving.geometry,streetApproaches);
  }
  const sharedColumns=Y.RoofCourses?.sharedColumnKeys?.(this.buckets);
  for(const [key,b] of this.buckets){
   Y.SiteFabric?.compiledFallback(b,key);
   b.count=b.instances.length/28;b.data=new Float32Array(b.instances);b.instances=null;
   const fit=Y.DiningSouthFacades?.fit(key,b.data,b.geometry)||Y.CijiGate?.fit(key,b.data,b.geometry)||Y.WestLakeFish?.fit(key,b.data,b.geometry)||Y.LinhuCourt?.fit(key,b.data,b.geometry)||Y.StoneBoat?.fit(key,b.data)||Y.SiteFabric?.fitMuseum?.(key,b.data,b.geometry)||Y.SiteFabric?.fitCourtyard?.(key,b.data,b.geometry);
   if(fit){this.stats.instances+=fit.count-b.count;Object.assign(b,fit);}else b.spatial=Y.Visibility.prepare(b.data,b.geometry);
   const bridgeFit=Y.AlumniBridgeSite?.fitShared(key,b.data,b.spatial,b.geometry);
   if(bridgeFit){this.stats.instances+=bridgeFit.count-b.count;Object.assign(b,bridgeFit);}
   const facadeFit=Y.ShaoyuanFourLobby?.fit(key,b.data,b.spatial,b.geometry)||Y.HerenEastEntry?.fit(key,b.data,b.spatial,b.geometry)||Y.DiningWestFacades?.fit(key,b.data,b.spatial,b.geometry);
   if(facadeFit){this.stats.instances+=facadeFit.count-b.count;Object.assign(b,facadeFit);}
   let originalGeometry=b.geometry;
   if(this.canopyPlan){const fit=Y.CanopySurvey.fitBucket(this.canopyPlan,key,b.data,b.spatial);if(fit){this.stats.instances+=fit.count-b.count;Object.assign(b,fit);}}
   const siteFit=Y.SiteFabric?.filterTrees(key,b.data,b.spatial)||Y.SiteFabric?.filterPosts(key,b.data,b.spatial);
   if(siteFit){this.stats.instances+=siteFit.count-b.count;Object.assign(b,siteFit);}
   const courtFence=key==='box'&&Y.WusiCourtFence?.fitBoxes(key,b.data,b.spatial,b.geometry);
   if(courtFence){this.stats.instances+=courtFence.count-b.count;Object.assign(b,courtFence);}
   const crownFit=Y.SiteFabric?.fitCrowns(key,b.data,b.spatial,b.geometry);
   if(crownFit){this.stats.instances+=crownFit.count-b.count;Object.assign(b,crownFit);}
   const diningFocus=Y.PublicBuildingDetails?.fit(key,b.data,b.spatial,b.geometry);
   if(diningFocus){this.stats.instances+=diningFocus.count-b.count;Object.assign(b,diningFocus);originalGeometry=b.geometry;}
   Y.SiteFabric?.paint(key,b.data);
   if(Y.CampusTerrain?.ready){
    let surface=key===pathKey&&gradedPath?gradedPath:Y.CampusTerrain.warp(key,originalGeometry,streetApproaches);
    if(key==='roads-pond-ground-cut-5'&&surface&&gradedPath)surface=Y.CampusTerrain.trimAsphalt(surface,gradedPath);
    const bark=Y.CanopyBranches?.metricBark(key,b.data);
    const wood=Y.CanopyBranches?.wood(key,originalGeometry,0,bark);
    const infield=key==='track40-infield'&&Y.CampusTerrain.stadiumInfield(originalGeometry,b.data);
    const ramp=Y.ShaoyuanPortico.fitRamp(key,originalGeometry,b.data);
    b.geometry=surface||wood||infield||ramp||(Y.CampusTerrain.usesMetricCorners(key,b.data)?Y.CampusTerrain.metricDrawMesh(originalGeometry,key):originalGeometry);
    // The baked alternatives read their parent rings from Float32 storage.
    // Use those same coordinates before selecting and extending a lower-tier fork.
    if(wood&&b.qualityLods)b.qualityLods=b.qualityLods.map((g,i)=>Y.CanopyBranches.wood(key,{...g,v:new Float32Array(g.v)},i+1,bark));
    Y.CanopyBranches?.appearance(key,b.data);
    Y.CampusTerrain.place(key,b.data,b.spatial,b.geometry,!!surface,this.canopyPlan?.fenceRuns);
    Y.CampusTerrain.fitFootings(key,b.data,b.spatial,b.geometry);
    if(wood||infield||ramp)b.spatial=Y.Visibility.prepare(b.data,b.geometry);
    if(bark)Y.CanopyBranches.fitRoots(b.data,b.spatial,Y.CanopyBranches.keyForm(key).type==='willow');
   }
   const tile=Y.CampusTerrain?.ready&&Y.CampusTerrain.metricRoof(key,b.data)?
    Y.RoofCourses.indexDrawCorners(b.geometry.v):
    Y.RoofCourses?.ceramicColumn?.(key,b.qualityRole,b.data,sharedColumns)&&Y.RoofCourses.indexColumn(b.geometry);
   const vertices=tile?tile.vertices:b.geometry.v;
   const resource={vertexCount:b.geometry.v.length/8,indexType:tile?.indexType||null,vertexBuffer:g.createBuffer(),indexBuffer:null};
   if(Core.VisibilityPlanner.courtWalls.has(key))resource.courtWall=true;
   this.meshResources.push(resource);this.uploadMeshVertices(resource,vertices,true);
   if(tile?.indices){
    resource.indexBuffer=g.createBuffer();g.bindVertexArray(null);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,resource.indexBuffer);
    g.bufferData(g.ELEMENT_ARRAY_BUFFER,tile.indices,g.STATIC_DRAW);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,null);
   }
   if(Y.DistantRoofs?.describe(key)){b.roofColumnKey=key;Y.DistantRoofs.native(g,key,resource,vertices,tile?.indices);}
   b.resource=resource;b.vertexCount=resource.vertexCount;Y.RoofCourses?.tag(b,key);Core.VisibilityPlanner.markLandmarkWall(b,key);
   if(resource.measureWaterBounds||b.count===1||b.count>=8&&b.count*b.vertexCount>=18000)this.measureWaterMesh(resource,vertices);
   if(tile?.indices&&resource.roofSource)resource.roofIndices=tile.indices;
   if(b.qualityLods){const alternatives=b.qualityLods.map(geometry=>{const m={vertexCount:geometry.v.length/8,indexType:null,vertexBuffer:g.createBuffer(),indexBuffer:null};this.meshResources.push(m);this.uploadMeshVertices(m,new Float32Array(geometry.v),true);return m;});b.lodResources=alternatives;}
   if(key===Y.NongyuanTreads?.key)b.escalatorTreads=!!this.treads&&b.count===1&&b.data[20]===9&&b.data[21]===133;
   b.geometry=null;b.passes=new Map();this.compileBucket(b);this.stats.triangles+=b.vertexCount/3*b.count;if(b.lodResources)Y.QualityLOD.attach(b,b.lodResources);b.qualityLods=null;
  }
  g.bindVertexArray(null);this.visibilityCaches.clear();
 }
 instanceStream(pass,initialData=null){
  this.instanceStreams ||= new Map();let stream=this.instanceStreams.get(pass);
  if(!stream){stream={buffer:this.gl.createBuffer(),data:initialData||new Float32Array(65536),used:0,capacity:0};this.instanceStreams.set(pass,stream);}
  if(stream.baseBuffer239===undefined)stream.baseBuffer239=stream.buffer;
  stream.buffer=stream.baseBuffer239;stream.poolEntry239=null;stream.poolPrepared239=false;stream.poolPass239=pass;
  stream.used=0;stream.vboUsed=undefined;return stream;
 }
 instanceCache(bucket,pass,count,stream,visible=bucket.visible,deferVAO=false){
  const offset=stream.used,next=offset+count*28;
  if(next>stream.data.length){
   const length=Math.max(next,Math.ceil(stream.data.length*1.25)),buffer=stream.data.buffer;
   // Keep 25% CPU headroom; GPU upload capacity still follows actual peak use.
   // This CPU array belongs only to this stream; VAOs reference the GPU buffer.
   // Transfer releases discarded backing storage immediately, keeping all bytes.
   if(typeof buffer.transfer==='function')stream.data=new Float32Array(buffer.transfer(length*4));
   else{const data=new Float32Array(length);data.set(stream.data.subarray(0,offset));stream.data=data;}
  }
  // A null source means Visibility already gathered this exact prefix into
  // the owned stream. Other callers retain the original copying path.
  if(visible)stream.data.set(visible.subarray(0,count*28),offset);stream.used=next;
  if(deferVAO)return{offset,count};
  const c=this.instanceVAO(bucket,pass,stream,offset);c.count=count;return c;
 }
 // A private immutable copy of original singleton records. The compact ordered
 // stream, draw grouping and every draw count remain the existing authorities.
 // Byte comparison against that live stream makes changed or unsupported records
 // fall back; raw source identity or an epoch alone never admits stale bytes.
 prepareStaticInstanceBindings(){
  const g=this.gl,entries=new Map();let totalInstances=0,buffer=null;
  const maxBytes=this.caps?.staticArenaBudgetBytes??((typeof g.getParameter==='function'?(g.getParameter(g.MAX_TEXTURE_SIZE)||4096):4096)>=8192?28*1024*1024:8*1024*1024);
  const selected=[];
  for(const b of this.buckets.values()){
   if(b.count===1&&b.data instanceof Float32Array&&b.data.length===28){
    if((totalInstances+1)*112>4*1024*1024)return this.staticInstanceBindings=null;
    selected.push(b);totalInstances+=1;
   }
  }
  for(const b of this.buckets.values()){
   if(b.count>1&&b.count<=512&&b.staticFastEligible&&b.data instanceof Float32Array&&b.data.length===b.count*28){
    if((totalInstances+b.count)*112>maxBytes)continue;
    selected.push(b);totalInstances+=b.count;
   }
  }
  if(!totalInstances)return this.staticInstanceBindings=null;
  try{
   const words=new Uint32Array(totalInstances*28);let offset=0;
   for(const b of selected){
    const len=b.count*28;
    words.set(new Uint32Array(b.data.buffer,b.data.byteOffset,len),offset);
    entries.set(b,{offset,count:b.count,buffer:null});offset+=len;
   }
   buffer=g.createBuffer();if(!buffer)return this.staticInstanceBindings=null;
   g.bindBuffer(g.ARRAY_BUFFER,buffer);g.bufferData(g.ARRAY_BUFFER,words,g.STATIC_DRAW);
   // WebGL allocation failure need not throw. Query only this optional startup
   // buffer's size, without consuming an unrelated gl.getError() flag.
   if(!checkBufSize(g,g.ARRAY_BUFFER,words.byteLength)){g.deleteBuffer(buffer);return this.staticInstanceBindings=null;}
   for(const [b,entry] of entries){entry.buffer=buffer;b._staticEntry=entry;b._staticRecord={offset:entry.offset,count:b.count,staticBuffer:buffer,vao:null};}
   return this.staticInstanceBindings={buffer,words,entries,count:totalInstances,bytes:words.byteLength};
  }catch(error){if(buffer)g.deleteBuffer(buffer);this.staticInstanceBindingsError=String(error);return this.staticInstanceBindings=null;}
 }
 disposeMegaArena(){
  const m=this.megaArena;this.megaArena=null;this._megaStaging=null;
  if(!m||!this.gl)return;
  const g=this.gl;
  if(m.vao)g.deleteVertexArray(m.vao);
  if(m.vb)g.deleteBuffer(m.vb);
  if(m.ib)g.deleteBuffer(m.ib);
  if(m.tableTex)g.deleteTexture(m.tableTex);
  const delRemaps=new Set([...(m.remapRing||[]),...(m.remapRing2||[]),...(m.remapRing3||[]),m.remapTex,m.remapTexB,m.remapTex2,m.remapTex2B,m.remapTex3,m.remapTex3B]);
  for(const rt of delRemaps)if(rt)g.deleteTexture(rt);
 }
 _collectMegaCandidates(){
  const staging=this._megaStaging;this._megaStaging=null;
  const md=this.caps?.multiDraw,RHI=Core.RHI;
  if(!staging||!md||this.disposed)return null;
  const candidates=[],canInst=!!md.multiDrawElementsInstancedWEBGL,lowV=!!this.caps.lowVram;
  const useByteNormal=!!(this.caps?.d3d11&&typeof this.gl?.BYTE==='number'&&this.gl.BYTE===0x1400);
  const use24=!!((useByteNormal||this.caps?.packedNormal10)&&RHI);
  let totalVerts=0,totalIdx=0,totalRows=0,totalSlots=0;
  const maxVerts=lowV?1200000:20000000,raw=[];
  for(const b of this.buckets.values()){
   const cnt=b.count;
   if((canInst?(cnt<1||cnt>131072):cnt!==1)||(((cnt<=32&&b.vertexCount>=10000&&b.uniformMaterial===3)||(cnt<=4&&b.vertexCount>=32000))&&b.staticFastEligible)||(!b.primaryOpaque&&!b.foliageMaterial&&b.uniformMaterial!==16&&b.uniformMaterial!==8&&b.uniformMaterial!==44&&b.uniformMaterial!==47)||b.waterMaterial||b.animated||b.escalatorTreads||b.hasSpecialMixed||b.hasRouteId||b.uniformMaterial===17||(b.ranges&&cnt!==1)||b.data?.length!==cnt*28)continue;
   const views=b.lodViews||[b],entries=[];
   let allOk=true,sumVc=0,sumIc=0;
   for(const v of views){
    const r=v.resource;
    if(!r?.megaEligible){allOk=false;break;}
    const st=staging.get(r._megaIndex);
    if(!st?.v||((r.page208?r.originalIndexed208:r.indexType)&&!st.idx)){allOk=false;break;}
    const uvMode=r.projectedUV===1||r.projectedUV===2?r.projectedUV:0;
    if(use24&&!uvMode){
     if(st._uvOk===undefined){
      let ok=true;const sv=st.v;
      for(let k=6;k<sv.length;k+=8){if(Math.abs(sv[k])>65000||Math.abs(sv[k+1])>65000){ok=false;break;}}
      st._uvOk=ok;
     }
     if(!st._uvOk){allOk=false;break;}
    }
    const vc=st.v.length/8,ic=st.idx?st.idx.length:vc;
    sumVc+=vc;sumIc+=ic;
    entries.push({b:v,v:st.v,idx:st.idx,vc,ic,uvMode});
   }
   if(!allOk)continue;
   const prio=(b.foliageMaterial||b.ordinaryMaterial===6)?0:(cnt>1?1:2);
   raw.push({owner:b,entries,vc:sumVc,ic:sumIc,cnt,prio});
  }
  const maxTexH=Math.min(this.caps?.maxTexSize||4096,4096);
  const maxRows=Math.max(16,maxTexH-256)*256;
  raw.sort((a,b)=>(a.prio-b.prio)||(a.vc-b.vc)||(a.cnt-b.cnt));
  for(const item of raw){
   if(candidates.length>=32768||totalSlots+item.entries.length>65536)continue;
   if(totalVerts+item.vc>maxVerts||totalRows+item.cnt>maxRows)continue;
   candidates.push(item);totalVerts+=item.vc;totalIdx+=item.ic;totalRows+=item.cnt;totalSlots+=item.entries.length;
  }
  if(!candidates.length)return null;
  return{candidates,use24,useByteNormal,lowV,maxTexH,totalVerts,totalIdx,totalRows,totalSlots,RHI};
 }
 async _collectMegaCandidatesAsync(yieldUI){
  const staging=this._megaStaging;this._megaStaging=null;
  const md=this.caps?.multiDraw,RHI=Core.RHI;
  if(!staging||!md||this.disposed)return null;
  const candidates=[],canInst=!!md.multiDrawElementsInstancedWEBGL,lowV=!!this.caps.lowVram;
  const useByteNormal=!!(this.caps?.d3d11&&typeof this.gl?.BYTE==='number'&&this.gl.BYTE===0x1400);
  const use24=!!((useByteNormal||this.caps?.packedNormal10)&&RHI);
  let totalVerts=0,totalIdx=0,totalRows=0,totalSlots=0;
  const maxVerts=lowV?1200000:20000000,raw=[];
  let cp=performance.now(),scanned=0;
  for(const b of this.buckets.values()){
   if((++scanned&63)===0&&performance.now()-cp>4){await yieldUI();if(this.disposed)return null;cp=performance.now();}
   const cnt=b.count;
   if((canInst?(cnt<1||cnt>131072):cnt!==1)||(((cnt<=32&&b.vertexCount>=10000&&b.uniformMaterial===3)||(cnt<=4&&b.vertexCount>=32000))&&b.staticFastEligible)||(!b.primaryOpaque&&!b.foliageMaterial&&b.uniformMaterial!==16&&b.uniformMaterial!==8&&b.uniformMaterial!==44&&b.uniformMaterial!==47)||b.waterMaterial||b.animated||b.escalatorTreads||b.hasSpecialMixed||b.hasRouteId||b.uniformMaterial===17||(b.ranges&&cnt!==1)||b.data?.length!==cnt*28)continue;
   const views=b.lodViews||[b],entries=[];
   let allOk=true,sumVc=0,sumIc=0;
   for(const v of views){
    const r=v.resource;
    if(!r?.megaEligible){allOk=false;break;}
    const st=staging.get(r._megaIndex);
    if(!st?.v||((r.page208?r.originalIndexed208:r.indexType)&&!st.idx)){allOk=false;break;}
    const uvMode=r.projectedUV===1||r.projectedUV===2?r.projectedUV:0;
    if(use24&&!uvMode){
     if(st._uvOk===undefined){
      let ok=true;const sv=st.v;
      for(let k=6;k<sv.length;k+=8){
       if(Math.abs(sv[k])>65000||Math.abs(sv[k+1])>65000){ok=false;break;}
       if((k&131071)===131070&&performance.now()-cp>4){await yieldUI();if(this.disposed)return null;cp=performance.now();}
      }
      st._uvOk=ok;
     }
     if(!st._uvOk){allOk=false;break;}
    }
    const vc=st.v.length/8,ic=st.idx?st.idx.length:vc;
    sumVc+=vc;sumIc+=ic;
    entries.push({b:v,v:st.v,idx:st.idx,vc,ic,uvMode});
   }
   if(!allOk)continue;
   const prio=(b.foliageMaterial||b.ordinaryMaterial===6)?0:(cnt>1?1:2);
   raw.push({owner:b,entries,vc:sumVc,ic:sumIc,cnt,prio});
  }
  const maxTexH=Math.min(this.caps?.maxTexSize||4096,4096);
  const maxRows=Math.max(16,maxTexH-256)*256;
  raw.sort((a,b)=>(a.prio-b.prio)||(a.vc-b.vc)||(a.cnt-b.cnt));
  for(const item of raw){
   if(candidates.length>=32768||totalSlots+item.entries.length>65536)continue;
   if(totalVerts+item.vc>maxVerts||totalRows+item.cnt>maxRows)continue;
   candidates.push(item);totalVerts+=item.vc;totalIdx+=item.ic;totalRows+=item.cnt;totalSlots+=item.entries.length;
  }
  if(!candidates.length)return null;
  return{candidates,use24,useByteNormal,lowV,maxTexH,totalVerts,totalIdx,totalRows,totalSlots,RHI};
 }
 _packMegaCandidate(item,state){
  const{owner,entries,cnt}=item,{use24,useByteNormal,RHI,table,remapData,verts,u32,u16,f32,indices}=state;
  const packN=useByteNormal?RHI.packNormal8:RHI.packNormal10;
  table.set(owner.data,state.rCur*28);
  for(const{b,v,idx,vc,ic,uvMode} of entries){
   const slot=state.slotCur++,tag=slot*4+uvMode,vCur=state.vCur,iCur=state.iCur;
   remapData[slot]=state.rCur;
   if(use24){
    const srcU32=new Uint32Array(v.buffer,v.byteOffset,v.length);
    for(let k=0,s=0,w=vCur*6,h=vCur*12;k<vc;k++,s+=8,w+=6,h+=12){
     u32[w]=srcU32[s];u32[w+1]=srcU32[s+1];u32[w+2]=srcU32[s+2];
     const nx=v[s+3],ny=v[s+4],nz=v[s+5],l2=nx*nx+ny*ny+nz*nz;
     if(Math.abs(l2-1)<=5e-4)u32[w+3]=packN(nx,ny,nz);
     else if(l2>1e-8){const inv=1/Math.sqrt(l2);u32[w+3]=packN(nx*inv,ny*inv,nz*inv);}
     else u32[w+3]=packN(0,1,0);
     u16[h+8]=uvMode?0:RHI.floatToHalfBits(v[s+6]);
     u16[h+9]=uvMode?0:RHI.floatToHalfBits(v[s+7]);
     f32[w+5]=tag;
    }
   }else{
    for(let k=0,s=0,d=vCur*9;k<vc;k++,s+=8,d+=9){
     verts[d]=v[s];verts[d+1]=v[s+1];verts[d+2]=v[s+2];
     verts[d+3]=v[s+3];verts[d+4]=v[s+4];verts[d+5]=v[s+5];
     verts[d+6]=v[s+6];verts[d+7]=v[s+7];verts[d+8]=tag;
    }
   }
   if(idx){for(let k=0;k<ic;k++)indices[iCur+k]=vCur+idx[k];}
   else{for(let k=0;k<ic;k++)indices[iCur+k]=vCur+k;}
   b.megaSlot=slot;b.megaRow=state.rCur;b.megaVertBase=vCur;b.megaOffsetBytes=iCur*4;b.megaCount=ic;b.megaInstCount=cnt;b.megaResource=b.resource;
   if(owner._staticRecord&&b!==owner&&!b._staticRecord)b._staticRecord={offset:owner._staticRecord.offset,count:owner._staticRecord.count,staticBuffer:owner._staticRecord.staticBuffer,vao:null};
   state.vCur+=vc;state.iCur+=ic;
  }
  state.rCur+=cnt;
 }
 _finishMegaState(info,res){
  const{candidates,use24,useByteNormal,totalSlots}=info,{vb,ib,tableTex,remapRing,remapRing2,remapRing3,vao,remapData,staticRows,dynCapRows,dynRings,indices}=res;
  const g=this.gl;
  g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,vb);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ib);
  if(use24){
   g.enableVertexAttribArray(0);g.vertexAttribPointer(0,3,g.FLOAT,false,24,0);
   g.enableVertexAttribArray(1);g.vertexAttribPointer(1,4,useByteNormal?g.BYTE:g.INT_2_10_10_10_REV,true,24,12);
   g.enableVertexAttribArray(2);g.vertexAttribPointer(2,2,g.HALF_FLOAT,false,24,16);
   g.enableVertexAttribArray(3);g.vertexAttribPointer(3,1,g.FLOAT,false,24,20);
  }else{
   g.enableVertexAttribArray(0);g.vertexAttribPointer(0,3,g.FLOAT,false,36,0);
   g.enableVertexAttribArray(1);g.vertexAttribPointer(1,3,g.FLOAT,false,36,12);
   g.enableVertexAttribArray(2);g.vertexAttribPointer(2,3,g.FLOAT,false,36,24);
  }
  g.bindVertexArray(null);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,null);
  const remapH=1024,idxCap=(remapH-256)*256;
  const fullRemap=new Int32Array(256*remapH);fullRemap.set(remapData,0);
  g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);
  for(const rt of [...remapRing,...remapRing2,...remapRing3]){
   g.bindTexture(g.TEXTURE_2D,rt);
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST);
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
   g.texImage2D(g.TEXTURE_2D,0,g.R32I,256,remapH,0,g.RED_INTEGER,g.INT,fullRemap);
  }
  const slotRows=Math.max(1,Math.min(256,Math.ceil((totalSlots||65536)/256)));
  const halfDyn=Math.max(8,Math.floor(dynCapRows/2)),remDyn=Math.max(8,dynCapRows-halfDyn);
  const dynRows2=Math.max(4,Math.floor(remDyn/2)),dynRows3=Math.max(4,remDyn-dynRows2);
  const maxDynRows=Math.max(halfDyn,dynRows2,dynRows3);
  return this.megaArena={ready:true,packed24:use24,vb,ib,tableTex,remapRing,remapRing2,remapRing3,remapTex:remapRing[0],remapTex2:remapRing2[0],remapTex3:remapRing3[0],remapBound:remapRing[0],remapBound2:remapRing2[0],remapBound3:remapRing3[0],remapFlip:0,remapFlip2:0,remapFlip3:0,remapData:fullRemap,remapData2:new Int32Array(fullRemap),remapData3:new Int32Array(fullRemap),baseRemap:new Int32Array(remapData),slotRows,idxCap,staticRows,dynCapRows,dynRings:dynRings||1,dynStride:dynCapRows,dynBase0:staticRows,dynCap0:halfDyn*256,dynBase2:staticRows+halfDyn,dynCap2:dynRows2*256,dynBase3:staticRows+halfDyn+dynRows2,dynCap3:dynRows3*256,dynCap:halfDyn*256,dynScratch:new Float32Array(maxDynRows*256*28),dirtySlots:[],dirtySlots2:[],dirtySlots3:[],vao,count:candidates.length,_rawIndices:indices,counts:new Int32Array(candidates.length*4),offsets:new Int32Array(candidates.length*4),instCounts:new Int32Array(candidates.length*4)};
 }
 buildMegaArena(){
  const info=this._collectMegaCandidates();if(!info)return null;
  const g=this.gl,{candidates,use24,useByteNormal,lowV,maxTexH,totalVerts,totalIdx,totalRows,RHI}=info;
  let vb=null,ib=null,tableTex=null,remapRing=[],remapRing2=[],remapRing3=[],vao=null;
  try{
   const vertBytes=use24?new ArrayBuffer(totalVerts*24):new ArrayBuffer(totalVerts*36);
   const verts=use24?null:new Float32Array(vertBytes),u32=use24?new Uint32Array(vertBytes):null,u16=use24?new Uint16Array(vertBytes):null,f32=use24?new Float32Array(vertBytes):null;
   const indices=new Uint32Array(totalIdx);
   const staticRows=Math.ceil(totalRows/256),availDyn=Math.max(16,maxTexH-staticRows);
   const dynRings=availDyn>=48?3:1,dynCapRows=Math.min(lowV?32:64,Math.floor(availDyn/dynRings));
   const table=new Float32Array(staticRows*1792*4),remapData=new Int32Array(256*256);
   const st={use24,useByteNormal,RHI,table,remapData,verts,u32,u16,f32,indices,vCur:0,iCur:0,rCur:0,slotCur:0};
   for(let r=0;r<candidates.length;r++)this._packMegaCandidate(candidates[r],st);
   vb=g.createBuffer();ib=g.createBuffer();tableTex=g.createTexture();vao=g.createVertexArray();
   remapRing=[g.createTexture(),g.createTexture(),g.createTexture()];
   remapRing2=[g.createTexture(),g.createTexture(),g.createTexture()];
   remapRing3=[g.createTexture(),g.createTexture(),g.createTexture()];
   if(!vb||!ib||!tableTex||!vao||[...remapRing,...remapRing2,...remapRing3].some(t=>!t))throw Error('MegaArena allocation failed');
   g.bindVertexArray(vao);
   g.bindBuffer(g.ARRAY_BUFFER,vb);g.bufferData(g.ARRAY_BUFFER,use24?new Uint8Array(vertBytes):verts,g.STATIC_DRAW);
   g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ib);g.bufferData(g.ELEMENT_ARRAY_BUFFER,indices,g.STATIC_DRAW);
   g.activeTexture(g.TEXTURE0);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);
   g.bindTexture(g.TEXTURE_2D,tableTex);
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST);
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
   g.texImage2D(g.TEXTURE_2D,0,g.RGBA32F,1792,staticRows+dynCapRows*dynRings,0,g.RGBA,g.FLOAT,null);
   g.texSubImage2D(g.TEXTURE_2D,0,0,0,1792,staticRows,g.RGBA,g.FLOAT,table);
   return this._finishMegaState(info,{vb,ib,tableTex,remapRing,remapRing2,remapRing3,vao,remapData,staticRows,dynCapRows,dynRings,indices});
  }catch{
   if(vao)g.deleteVertexArray(vao);if(vb)g.deleteBuffer(vb);if(ib)g.deleteBuffer(ib);if(tableTex)g.deleteTexture(tableTex);for(const rt of [...remapRing,...remapRing2,...remapRing3])if(rt)g.deleteTexture(rt);
   return null;
  }
 }
 async buildMegaArenaAsync(yieldUI,onProgress){
  const info=await this._collectMegaCandidatesAsync(yieldUI);if(!info)return null;
  const g=this.gl,{candidates,use24,useByteNormal,lowV,maxTexH,totalVerts,totalIdx,totalRows,RHI}=info;
  let vb=null,ib=null,tableTex=null,remapRing=[],remapRing2=[],remapRing3=[],vao=null;
  try{
   const vertBytes=use24?new ArrayBuffer(totalVerts*24):new ArrayBuffer(totalVerts*36);
   const verts=use24?null:new Float32Array(vertBytes),u32=use24?new Uint32Array(vertBytes):null,u16=use24?new Uint16Array(vertBytes):null,f32=use24?new Float32Array(vertBytes):null;
   const indices=new Uint32Array(totalIdx);
   const staticRows=Math.ceil(totalRows/256),availDyn=Math.max(16,maxTexH-staticRows);
   const dynRings=availDyn>=48?3:1,dynCapRows=Math.min(lowV?32:64,Math.floor(availDyn/dynRings));
   const table=new Float32Array(staticRows*1792*4),remapData=new Int32Array(256*256);
   const st={use24,useByteNormal,RHI,table,remapData,verts,u32,u16,f32,indices,vCur:0,iCur:0,rCur:0,slotCur:0};
   let checkpoint=performance.now();
   for(let r=0;r<candidates.length;r++){
    this._packMegaCandidate(candidates[r],st);
    if((r&15)===15&&performance.now()-checkpoint>4){
     onProgress?.(0.05+0.50*(r/candidates.length));
     await yieldUI();if(this.disposed)throw Error('Scene loading was interrupted');
     checkpoint=performance.now();
    }
   }
   vb=g.createBuffer();ib=g.createBuffer();tableTex=g.createTexture();vao=g.createVertexArray();
   remapRing=[g.createTexture(),g.createTexture(),g.createTexture()];
   remapRing2=[g.createTexture(),g.createTexture(),g.createTexture()];
   remapRing3=[g.createTexture(),g.createTexture(),g.createTexture()];
   if(!vb||!ib||!tableTex||!vao||[...remapRing,...remapRing2,...remapRing3].some(t=>!t))throw Error('MegaArena allocation failed');
   const canChunk=typeof g.bufferSubData==='function'&&totalVerts>65536;
   const vbBytes=new Uint8Array(vertBytes),ibBytes=new Uint8Array(indices.buffer,indices.byteOffset,indices.byteLength);
   if(canChunk){
    const SLICE=1024*1024;
    const drainFrame=()=>typeof requestAnimationFrame==='function'?new Promise(requestAnimationFrame):yieldUI();
    let ringBytes=0;
    g.bindVertexArray(null);g.bindBuffer(g.ARRAY_BUFFER,vb);g.bufferData(g.ARRAY_BUFFER,vbBytes.byteLength,g.STATIC_DRAW);
    for(let off=0;off<vbBytes.byteLength;off+=SLICE){
     g.bindVertexArray(null);g.bindBuffer(g.ARRAY_BUFFER,vb);
     const len=Math.min(SLICE,vbBytes.byteLength-off);
     g.bufferSubData(g.ARRAY_BUFFER,off,vbBytes.subarray(off,off+len));
     ringBytes+=len;
     onProgress?.(0.55+0.25*Math.min(1,(off+len)/vbBytes.byteLength));
     if(ringBytes>=4*1024*1024){ringBytes=0;g.flush?.();await drainFrame();}else await yieldUI();
     if(this.disposed)throw Error('Scene loading was interrupted');
    }
    g.bindVertexArray(null);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ib);g.bufferData(g.ELEMENT_ARRAY_BUFFER,ibBytes.byteLength,g.STATIC_DRAW);
    for(let off=0;off<ibBytes.byteLength;off+=SLICE){
     g.bindVertexArray(null);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ib);
     const len=Math.min(SLICE,ibBytes.byteLength-off);
     g.bufferSubData(g.ELEMENT_ARRAY_BUFFER,off,ibBytes.subarray(off,off+len));
     ringBytes+=len;
     onProgress?.(0.80+0.10*Math.min(1,(off+len)/ibBytes.byteLength));
     if(ringBytes>=4*1024*1024){ringBytes=0;g.flush?.();await drainFrame();}else await yieldUI();
     if(this.disposed)throw Error('Scene loading was interrupted');
    }
   }else{
    g.bindVertexArray(vao);
    g.bindBuffer(g.ARRAY_BUFFER,vb);g.bufferData(g.ARRAY_BUFFER,use24?vbBytes:verts,g.STATIC_DRAW);
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ib);g.bufferData(g.ELEMENT_ARRAY_BUFFER,indices,g.STATIC_DRAW);
   }
   g.activeTexture(g.TEXTURE0);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);
   g.bindTexture(g.TEXTURE_2D,tableTex);
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST);
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
   g.texImage2D(g.TEXTURE_2D,0,g.RGBA32F,1792,staticRows+dynCapRows*dynRings,0,g.RGBA,g.FLOAT,null);
   const BAND=64;
   for(let row=0;row<staticRows;row+=BAND){
    const h=Math.min(BAND,staticRows-row);
    g.activeTexture(g.TEXTURE0);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);
    g.bindTexture(g.TEXTURE_2D,tableTex);
    g.texSubImage2D(g.TEXTURE_2D,0,0,row,1792,h,g.RGBA,g.FLOAT,table.subarray(row*1792*4,(row+h)*1792*4));
    if(row+BAND<staticRows){
     onProgress?.(0.90+0.09*((row+h)/staticRows));
     await yieldUI();if(this.disposed)throw Error('Scene loading was interrupted');
    }
   }
   onProgress?.(1);
   return this._finishMegaState(info,{vb,ib,tableTex,remapRing,remapRing2,remapRing3,vao,remapData,staticRows,dynCapRows,dynRings,indices});
  }catch{
   if(vao)g.deleteVertexArray(vao);if(vb)g.deleteBuffer(vb);if(ib)g.deleteBuffer(ib);if(tableTex)g.deleteTexture(tableTex);for(const rt of [...remapRing,...remapRing2,...remapRing3])if(rt)g.deleteTexture(rt);
   return null;
  }
 }
 staticInstanceBindingSource(bucket,count,stream,offset){
  if(count!==1||bucket.count!==1||this.state.deferredInstanceVAO===false||this.state.staticInstanceBindings===false)return null;
  const arena=this.staticInstanceBindings===undefined?this.prepareStaticInstanceBindings():this.staticInstanceBindings;
  if(!arena)return null;const entry=arena.entries.get(bucket);if(!entry)return null;
  let words=stream.staticInstanceBindingWords;
  if(!words||words.buffer!==stream.data.buffer||words.byteOffset!==stream.data.byteOffset||words.length!==stream.data.length)words=stream.staticInstanceBindingWords=new Uint32Array(stream.data.buffer,stream.data.byteOffset,stream.data.length);
  if(!Number.isInteger(offset)||offset<0||offset+28>stream.used||offset+28>words.length)return null;
  for(let i=0;i<28;i++)if(words[offset+i]!==arena.words[entry.offset+i])return null;
  return entry;
 }
 instanceVAO(bucket,pass,stream,offset,count=0,bindForDraw=false,staticBuffer=null){
  const g=this.gl,source=staticBuffer?null:this.staticInstanceBindingSource(bucket,count,stream,offset),buffer=staticBuffer||(source?source.buffer:stream.buffer),attributeOffset=staticBuffer?offset:(source?source.offset:offset);let c=bucket.passes.get(pass);
  if(!c){
   c={vao:g.createVertexArray(),offset:-1};bucket.passes.set(pass,c);g.bindVertexArray(c.vao);g.bindBuffer(g.ARRAY_BUFFER,bucket.resource.vertexBuffer);
   const stride=bucket.resource.vertexByteStride||32,base=bucket.resource.vertexByteOffset||0,cn=bucket.resource.compactNormal||false;
   g.enableVertexAttribArray(0);g.vertexAttribPointer(0,3,g.FLOAT,false,stride,base);
   g.enableVertexAttribArray(1);
   if(cn===8)g.vertexAttribPointer(1,4,g.BYTE,true,stride,base+12);
   else if(cn===10)g.vertexAttribPointer(1,4,g.INT_2_10_10_10_REV,true,stride,base+12);
   else if(cn)g.vertexAttribPointer(1,3,g.SHORT,true,stride,base+(stride===28?20:12));
   else g.vertexAttribPointer(1,3,g.FLOAT,false,stride,base+12);
   g.enableVertexAttribArray(2);
   if((cn===10||cn===8)?stride===16:(cn?stride===20:stride===24)){
    g.vertexAttribPointer(2,3,g.UNSIGNED_BYTE,false,0,base+bucket.resource.uvMarkerOffset);
    g.vertexAttribDivisor(2,0x7fffffff);
   }else if(cn===10||cn===8){
    g.vertexAttribPointer(2,2,stride===20?g.HALF_FLOAT:g.FLOAT,false,stride,base+16);
   }else if(cn){
    g.vertexAttribPointer(2,2,stride===24?g.HALF_FLOAT:g.FLOAT,false,stride,base+(stride===24?18:12));
   }else g.vertexAttribPointer(2,2,stride===28?g.HALF_FLOAT:g.FLOAT,false,stride,base+24);
   if(bucket.resource.indexBuffer)g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,bucket.resource.indexBuffer);
   for(let a=3;a<=9;a++){g.enableVertexAttribArray(a);g.vertexAttribDivisor(a,1);}
  }
  if(c.instanceBuffer!==buffer||c.instanceOffset!==attributeOffset){g.bindVertexArray(c.vao);g.bindBuffer(g.ARRAY_BUFFER,buffer);for(let a=3;a<=9;a++)g.vertexAttribPointer(a,4,g.FLOAT,false,112,attributeOffset*4+(a-3)*16);c.instanceBuffer=buffer;c.instanceOffset=attributeOffset;}
  else if(bindForDraw)g.bindVertexArray(c.vao);
  // Public records and grouping always retain the logical compact-stream offset.
  c.offset=offset;
  return c;
 }
 // Lower-tier storage reuse has its own pass fences. It does not admit frames.
 // Keep at most two extra stores per pass, within one 64 MiB engine budget.
 prepareInstancePool239(stream,pass,state=this.state){
  const g=this.gl,pooled=this.qualityPreset==='high'||this.qualityPreset==='medium'||this.qualityPreset==='low',uploadLen=stream.vboUsed!==undefined?stream.vboUsed:stream.used,bytes=uploadLen*4;
  if(!['fenceInstancePool239','recordInstancePoolPlan239','restoreInstanceBase239','releaseInstancePool239'].every(k=>typeof this[k]==='function'))return;
  if(!pooled||this.disposed||state?.deferredInstanceVAO===false||![0,2,3].includes(pass)||this.instanceStreams?.get(pass)!==stream||!stream.baseBuffer239||!Number.isSafeInteger(bytes)||bytes<=0||bytes>32*1024*1024||uploadLen>(stream.vboUsed!==undefined?stream.vboData.length:stream.data.length))return;
  if(!['createBuffer','bufferData','getBufferParameter','fenceSync','clientWaitSync','deleteSync'].every(k=>typeof g[k]==='function')||![g.ALREADY_SIGNALED,g.CONDITION_SATISFIED,g.TIMEOUT_EXPIRED,g.WAIT_FAILED].every(Number.isInteger)||g.isContextLost?.())return;
  const owner=this.instancePool239||(this.instancePool239={passes:new Map(),plans:new WeakMap(),reservedBytes:0,allocations:0,reuseUploads:0,busyFallbacks:0,budgetFallbacks:0,allocationFailures:0,fenceFailures:0,externalFallbacks:0});
  let pool=owner.passes.get(pass);if(!pool){pool={entries:[]};owner.passes.set(pass,pool);}
  // Avoid a synchronous size check for optional shadow storage while a
  // submitted frame is still pending. Fitted fenced stores stay eligible.
  const queuedShadow=this.qualityPreset==='low'&&pass===2&&(this.frameFences?.length||0)>0;
  let entry=null;
  for(const item of pool.entries){
   if(item.failed||(queuedShadow&&item.capacity<bytes))continue;
   if(item.fence){
    let status;try{status=g.clientWaitSync(item.fence,0,0);}catch{status=g.WAIT_FAILED;}
    if(status===g.TIMEOUT_EXPIRED)continue;
    if(status!==g.ALREADY_SIGNALED&&status!==g.CONDITION_SATISFIED){item.failed=true;owner.fenceFailures++;continue;}
    g.deleteSync(item.fence);item.fence=null;
   }
   entry=item;break;
  }
  if(!entry&&queuedShadow){owner.busyFallbacks++;return;}
  if(!entry&&pool.entries.length<2){
   if(owner.reservedBytes+bytes>64*1024*1024){owner.budgetFallbacks++;return;}
   const buffer=g.createBuffer();if(!buffer){owner.allocationFailures++;return;}
   entry={buffer,capacity:0,fence:null,retiredFence:null,failed:false};pool.entries.push(entry);
  }
  if(!entry){owner.busyFallbacks++;return;}
  if(entry.capacity<bytes){
   const available=64*1024*1024-owner.reservedBytes+entry.capacity;
   if(bytes>available){owner.budgetFallbacks++;return;}
   const capacity=Math.min(available,Math.max(bytes>262144?4*1024*1024:0,Math.ceil(bytes*(bytes>262144?1.5:1.25)/16)*16));
   owner.reservedBytes+=capacity-entry.capacity;entry.capacity=capacity;owner.allocations++;
   try{
    g.bindBuffer(g.ARRAY_BUFFER,entry.buffer);g.bufferData(g.ARRAY_BUFFER,capacity,g.DYNAMIC_DRAW);
    // Do not consume an unrelated error flag. A failed optional allocation keeps
    // its reservation and retires this store, then uses the original base path.
    if(!checkBufSize(g,g.ARRAY_BUFFER,capacity))throw Error('Optional instance store allocation');
   }catch{entry.failed=true;owner.allocationFailures++;return;}
  }
  stream.buffer=entry.buffer;stream.poolEntry239=entry;stream.poolPrepared239=true;
 }
 restoreInstanceBase239(stream){
  const previous=stream.buffer,base=stream.baseBuffer239,g=this.gl;
  if(!base||previous===base){stream.poolEntry239=null;stream.poolPrepared239=false;return;}
  // Direct external uploads bypass deferred preparation. Rebind any cached
  // dynamic heads to their original base before applying the legacy upload.
  for(const b of this.buckets?.values()||[])for(const view of b.lodViews||[b]){
   const record=view.passes?.get(stream.poolPass239);
   if(!record||record.instanceBuffer!==previous)continue;
   g.bindVertexArray(record.vao);g.bindBuffer(g.ARRAY_BUFFER,base);
   for(let a=3;a<=9;a++)g.vertexAttribPointer(a,4,g.FLOAT,false,112,record.offset*4+(a-3)*16);
   record.instanceBuffer=base;record.instanceOffset=record.offset;
  }
  stream.buffer=base;stream.poolEntry239=null;stream.poolPrepared239=false;
  if(this.instancePool239)this.instancePool239.externalFallbacks++;
 }
 recordInstancePoolPlan239(cached,stream){
 if(stream.poolEntry239&&!stream.poolEntry239.failed&&this.instancePool239)this.instancePool239.plans.set(cached,stream.poolEntry239);
}
fenceInstancePool239(pass,cached=null){
  if(this.qualityPreset!=='high'&&this.qualityPreset!=='medium'&&this.qualityPreset!=='low')return;
  const entry=cached?this.instancePool239?.plans.get(cached):this.instanceStreams?.get(pass===1?0:pass)?.poolEntry239;
  if(!entry||entry.failed)return;
  const g=this.gl,previous=entry.fence;
  try{
   const next=g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE,0);
   if(!next)throw Error('Optional instance fence unavailable');
   entry.fence=next;if(previous)g.deleteSync(previous);
  }catch{entry.failed=true;if(previous&&previous!==entry.fence)entry.retiredFence=previous;this.instancePool239.fenceFailures++;}
 }
 releaseInstancePool239(){
  const owner=this.instancePool239;if(!owner)return;
  const g=this.gl;
  for(const pool of owner.passes.values())for(const entry of pool.entries){
   for(const fence of new Set([entry.fence,entry.retiredFence]))if(fence)g.deleteSync(fence);
   g.deleteBuffer(entry.buffer);
  }
  for(const stream of this.instanceStreams?.values()||[]){if(stream.baseBuffer239!==undefined)stream.buffer=stream.baseBuffer239;stream.poolEntry239=null;stream.poolPrepared239=false;}
  owner.passes.clear();owner.plans=null;this.instancePool239=null;
 }
 instancePoolStatus239(){
  const owner=this.instancePool239,entries=[...(owner?.passes.values()||[])].flatMap(p=>p.entries);
  return{reservedBytes:owner?.reservedBytes||0,buffers:entries.length,fences:entries.reduce((n,e)=>n+!!e.fence+!!e.retiredFence,0),
   allocations:owner?.allocations||0,reuseUploads:owner?.reuseUploads||0,busyFallbacks:owner?.busyFallbacks||0,budgetFallbacks:owner?.budgetFallbacks||0,
   allocationFailures:owner?.allocationFailures||0,fenceFailures:owner?.fenceFailures||0,externalFallbacks:owner?.externalFallbacks||0};
 }
 uploadInstances(stream){
  // Clear stale CPU aliases even when this visibility rebuild has no eligible
  // singleton. Fallback browsers may grow streams without buffer.transfer().
  if(stream.staticInstanceBindingWords&&stream.staticInstanceBindingWords.buffer!==stream.data.buffer)stream.staticInstanceBindingWords=null;
  const useVbo=stream.vboUsed!==undefined,uploadLen=useVbo?stream.vboUsed:stream.used,uploadData=useVbo?stream.vboData:stream.data;
  if(!uploadLen)return;const g=this.gl,bytes=uploadLen*4,entry=stream.poolEntry239;
  if(entry&&stream.poolPrepared239&&!entry.failed&&(this.qualityPreset==='high'||this.qualityPreset==='medium'||this.qualityPreset==='low')&&bytes<=entry.capacity){
   stream.poolPrepared239=false;stream.capacity=Math.max(stream.capacity,bytes);g.bindBuffer(g.ARRAY_BUFFER,stream.buffer);
   g.bufferSubData(g.ARRAY_BUFFER,0,uploadData,0,uploadLen);this.stats.instanceUploadBytes+=bytes;this.instancePool239.reuseUploads++;return;
  }
  if(entry)this.restoreInstanceBase239(stream);
  g.bindBuffer(g.ARRAY_BUFFER,stream.buffer);
  stream.capacity=Math.max(stream.capacity,bytes);g.bufferData(g.ARRAY_BUFFER,stream.capacity,g.DYNAMIC_DRAW);
  g.bufferSubData(g.ARRAY_BUFFER,0,uploadData,0,uploadLen);this.stats.instanceUploadBytes+=bytes;
 }
 ensureFullInstanceBuffer(slot,cached){
  const stream=this.instanceStreams?.get(slot);
  if(!stream||stream.vboUsed===undefined)return;
  if(cached?.drawItems&&stream.localIdx){
   const li=stream.localIdx;
   for(const it of cached.drawItems){
    const rec=it.record;
    if(!rec||!rec._dataOmitted)continue;
    const rc=rec.count,need=rec.offset+rc*28;
    if(need>stream.data.length){const g=new Float32Array(Math.max(need,Math.ceil(stream.data.length*1.25)));g.set(stream.data);stream.data=g;}
    const srcOff=rec.offset/28,bd=it.b.data,sd=stream.data;
    for(let k=0;k<rc;k++){const s=li[srcOff+k]*28,d=rec.offset+k*28;for(let t=0;t<28;t++)sd[d+t]=bd[s+t];}
    rec._dataOmitted=false;
   }
  }
  stream.vboUsed=undefined;
  if(cached?.drawItems){
   for(const it of cached.drawItems){if(it.record){it.record.vboOffset=undefined;it.record._vboOmitted=false;it.record.vao=null;}}
  }
  this.prepareInstancePool239?.(stream,slot,this.state);
  this.uploadInstances(stream);
  if(cached&&!cached.pendingDrawBindings&&this.state?.deferredInstanceVAO!==false){
   for(const it of cached.drawItems)if(!it.record.vao)it.record.vao=this.instanceVAO(it.b,slot,stream,it.record.offset,it.record.count,false,it.record.staticBuffer).vao;
  }
 }
 }
 function install(Engine){
  Engine.packVertexUV=packVertexUV;
  for(const k of Object.getOwnPropertyNames(GpuArenaMethods.prototype)){
   if(k!=='constructor')Engine.prototype[k]=GpuArenaMethods.prototype[k];
  }
 }
 Core.GpuArena={
  install,packVertexUV,exactHalfUV,halfUVBits,cornerUVPair,vertexStride,vertexBytes,
  quantizeSnorm16,allExactHalfUV,projectedFaceMatches,verifyProjectedUV,canCompactNormals,
  compactVertexBytes,packCompactSlice,multiDrawRanges,certifyNonIndexedWinding,
  CULL_OPEN_KEY_RE,CULL_EXCLUDED_MATS,GROUND_LAYER_RE
 };
})(YY);
