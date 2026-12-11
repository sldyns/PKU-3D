/* YanyuanCore Districts: Merged distant architectural batches with compact 24B
   GPU vertices (INT_2_10_10_10_REV normals + HALF_FLOAT UVs) and ultra-lean
   120-line distant opaque shader. Shared by PKU-3D and PKU-GTA on all GPUs. */
(function(Y){'use strict';
 const Core=(Y.YanyuanCore=Y.YanyuanCore||{});

 function vertexSource(source){
  const inputs='layout(location=3) in mat4 iMatrix;layout(location=7) in vec4 iColor;layout(location=8) in vec4 iMeta;layout(location=9) in vec4 iUV;';
  if(!source.includes(inputs)||!source.includes('void main(){'))throw Error('Unknown material shader');
  return source.replace(inputs,`layout(location=3) in float instanceRow;
uniform highp sampler2D instanceTable;
mat4 iMatrix;vec4 iColor,iMeta,iUV;`).replace('void main(){',`void main(){
 int row=int(floor(instanceRow+.5));ivec2 p=ivec2((row&255)*7,row>>8);
 iMatrix=mat4(texelFetch(instanceTable,p,0),texelFetch(instanceTable,ivec2(p.x+1,p.y),0),texelFetch(instanceTable,ivec2(p.x+2,p.y),0),texelFetch(instanceTable,ivec2(p.x+3,p.y),0));
 iColor=texelFetch(instanceTable,ivec2(p.x+4,p.y),0);iMeta=texelFetch(instanceTable,ivec2(p.x+5,p.y),0);iUV=texelFetch(instanceTable,ivec2(p.x+6,p.y),0);`);
 }

 class Districts{
  static async load(e,root){
   if(!e.distantDistrictProgram||typeof DecompressionStream==='undefined')return null;
   const result=new Districts(e);
   try{
    const response=await fetch(new URL('districts.json',root));if(!response.ok)return null;
    const meta=await response.json();if(meta.scene!==Y.SCENE_PACKAGE46?.sourceHash)return null;
    let bytes=null,prepacked24=null;
    const useByteNormal=!!(e.caps?.d3d11&&typeof e.gl?.BYTE==='number'&&e.gl.BYTE===0x1400);
    const packN=useByteNormal?Core.RHI?.packNormal8:Core.RHI?.packNormal10;
    if(Core.RHI&&(useByteNormal||e.caps?.packedNormal10)){
     try{
      const p3=await fetch(new URL('districts-v3.bin.gz',root));
      if(p3.ok){
       let raw=new Uint8Array(await p3.arrayBuffer());
       if(raw.length>=2&&raw[0]===31&&raw[1]===139)raw=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
       if(raw.length>=44){
        const dv=new DataView(raw.buffer,raw.byteOffset,raw.byteLength);
        const magic=dv.getUint32(0,true);
        if((magic===0x33564b44||magic===0x34564b44)&&dv.getUint32(4,true)===meta.vertices&&dv.getUint32(8,true)===meta.indices){
         const vc=meta.vertices,ic=meta.indices,isV4=magic===0x34564b44,octDiv=isV4?63:127;
         const minX=dv.getFloat32(12,true),minY=dv.getFloat32(16,true),minZ=dv.getFloat32(20,true);
         const sx=isV4?dv.getFloat32(24,true):(dv.getFloat32(24,true)/65535),sy=isV4?dv.getFloat32(28,true):(dv.getFloat32(28,true)/65535),sz=isV4?dv.getFloat32(32,true):(dv.getFloat32(32,true)/65535);
         const encVLen=dv.getUint32(36,true),encILen=dv.getUint32(40,true);
         const decUrl=new URL('../scene/meshopt_decoder.js',root).href;
         const mod=await (Core._meshoptMod||(Core._meshoptMod=import(decUrl).then(async m=>{await m.MeshoptDecoder.ready;return m.MeshoptDecoder;})));
         const qBuf=new Uint8Array(vc*16),idxBuf=new Uint8Array(ic*4);
         mod.decodeVertexBuffer(qBuf,vc,16,raw.subarray(44,44+encVLen));
         mod.decodeIndexBuffer(idxBuf,ic,4,raw.subarray(44+encVLen,44+encVLen+encILen));
         const q16=new Uint16Array(qBuf.buffer),q8=new Int8Array(qBuf.buffer),q32=new Uint32Array(qBuf.buffer);
         const vBuf=new ArrayBuffer(vc*24),vF32=new Float32Array(vBuf),vU32=new Uint32Array(vBuf),vU16=new Uint16Array(vBuf);
         let cp=performance.now();
         for(let i=0;i<vc;i++){
          const b16=i*8,bo=i*16,d=i*6,h=i*12;
          vF32[d  ]=minX+q16[b16  ]*sx;
          vF32[d+1]=minY+q16[b16+1]*sy;
          vF32[d+2]=minZ+q16[b16+2]*sz;
          let ox=q8[bo+6]/octDiv,oy=q8[bo+7]/octDiv,oz=1-Math.abs(ox)-Math.abs(oy);
          if(oz<0){const tx=(1-Math.abs(oy))*(ox>=0?1:-1),ty=(1-Math.abs(ox))*(oy>=0?1:-1);ox=tx;oy=ty;}
          const nl=Math.hypot(ox,oy,oz)||1;
          vU32[d+3]=packN(ox/nl,oy/nl,oz/nl);
          vU16[h+8]=q16[b16+4];vU16[h+9]=q16[b16+5];
          vU32[d+5]=q32[i*4+3];
          if((i&32767)===32767&&performance.now()-cp>5){await new Promise(r=>setTimeout(r,0));if(e.disposed)return null;cp=performance.now();}
         }
         prepacked24={verts:new Uint8Array(vBuf),indices:idxBuf};
        }
       }
      }
     }catch{}
     if(!prepacked24&&!useByteNormal)try{
      const p2=await fetch(new URL('districts-v2.bin.gz',root));
      if(p2.ok){
       let raw=new Uint8Array(await p2.arrayBuffer());
       if(raw.length>=2&&raw[0]===31&&raw[1]===139)raw=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
       const vBytes=meta.vertices*24,iBytes=meta.indices*4;
       if(raw.length===8+vBytes+iBytes&&raw[0]===68&&raw[1]===75&&raw[2]===86&&raw[3]===50&&raw[4]===24){
        const vSrc=raw.subarray(8,8+vBytes),vc=meta.vertices,vOut=new Uint32Array(vc*6);
        for(let i=0,j=0;i<vc;i++,j+=6){
         vOut[j  ]=vSrc[i]|(vSrc[vc+i]<<8)|(vSrc[2*vc+i]<<16)|(vSrc[3*vc+i]<<24);
         vOut[j+1]=vSrc[4*vc+i]|(vSrc[5*vc+i]<<8)|(vSrc[6*vc+i]<<16)|(vSrc[7*vc+i]<<24);
         vOut[j+2]=vSrc[8*vc+i]|(vSrc[9*vc+i]<<8)|(vSrc[10*vc+i]<<16)|(vSrc[11*vc+i]<<24);
         vOut[j+3]=vSrc[12*vc+i]|(vSrc[13*vc+i]<<8)|(vSrc[14*vc+i]<<16)|(vSrc[15*vc+i]<<24);
         vOut[j+4]=vSrc[16*vc+i]|(vSrc[17*vc+i]<<8)|(vSrc[18*vc+i]<<16)|(vSrc[19*vc+i]<<24);
         vOut[j+5]=vSrc[20*vc+i]|(vSrc[21*vc+i]<<8)|(vSrc[22*vc+i]<<16)|(vSrc[23*vc+i]<<24);
        }
        const iSrc=raw.subarray(8+vBytes),ic=meta.indices,iOut=new Uint32Array(ic);
        let prev=0;
        for(let i=0;i<ic;i++){
         const z=iSrc[i]|(iSrc[ic+i]<<8)|(iSrc[2*ic+i]<<16)|(iSrc[3*ic+i]<<24);
         prev=(prev+((z>>>1)^-(z&1)))>>>0;
         iOut[i]=prev;
        }
        prepacked24={verts:new Uint8Array(vOut.buffer),indices:new Uint8Array(iOut.buffer)};
       }
      }
     }catch{}
    }
    if(!prepacked24){
     const packed=await fetch(new URL('districts.bin.gz',root));if(!packed.ok)return null;
     bytes=new Uint8Array(await packed.arrayBuffer());
     if(bytes[0]===31&&bytes[1]===139)bytes=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
     if(bytes.length!==meta.vertices*36+meta.indices*4)return null;
    }
    const table=new Float32Array(Math.ceil(meta.instances/256)*256*28);
    const byPickId=new Map();
    for(const [name,[group,start,count]] of Object.entries(meta.members)){
     const b=e.buckets.get(name);if(!b||b.data.length!==count*28)throw Error('Campus batch mismatch');
     table.set(b.data,start*28);result.owners.set(b,group);
     if(b.ids){for(const id of b.ids){let set=byPickId.get(id);if(!set){set=new Set();byPickId.set(id,set);}set.add(group);}}
     else if(b.uniformId){let set=byPickId.get(b.uniformId);if(!set){set=new Set();byPickId.set(b.uniformId,set);}set.add(group);}
    }
    result.byPickId=byPickId;
    result.groups=meta.groups;
    if(result.multi){
     result.counts=new Int32Array(meta.groups.length);result.offsets=new Int32Array(meta.groups.length);
    }
    for(const group of result.groups){
     const a=group.box,c=[0,1,2].map(i=>(a[i]+a[i+3])*.5);
     group.reflectionBox=c.concat(c.map((v,i)=>v-a[i]+.05));
    }
    const ext=e.parallelShaderCompile;
    result.program=e.distantDistrictProgram(vertexSource,false,!!ext);if(!result.program)return null;
    result.opaque=e.distantDistrictProgram(vertexSource,true,!!ext);
    await result.upload(bytes,meta.vertices*36,meta.vertices,table,prepacked24);
    if(ext){
     const g=e.gl,progs=[result.program,result.opaque].filter(Boolean);
     for(let tries=0;tries<400;tries++){
      if(e.disposed||g.isContextLost())return null;
      if(progs.every(pr=>g.getProgramParameter(pr.p,ext.COMPLETION_STATUS_KHR)))break;
      await new Promise(resolve=>setTimeout(resolve,16));
     }
     for(const pr of progs)if(!g.getProgramParameter(pr.p,g.LINK_STATUS)||(e.finalizeDeferredProgram&&!e.finalizeDeferredProgram(pr)))throw Error(g.getProgramInfoLog(pr.p));
    }
    return result;
   }catch{result.dispose();return null;}
  }
  constructor(e){
   this.e=e;this.g=e.gl;this.owners=new WeakMap();this.passes=new Map();this.buffers=[];this.units=[];
   this.multi=e.caps?.multiDraw??e.gl.getExtension?.('WEBGL_multi_draw')??null;
   // Stay within guaranteed 16 texture units across VS and FS on all GPUs; distant shader binds 0,3,6,10.
   const unitCap=Math.min(15,(e.caps?.maxTexUnits||16)-1,(e.caps?.maxVertexTexUnits||16)-1);
   this.tableUnit=[11,12,13,14,15,9,8,7,5,4,2,1].find(u=>u<=unitCap)??Math.max(0,unitCap);
  }
  async upload(bytes,split,vertexCount,table,prepacked24=null){
   const g=this.g,RHI=Core.RHI,useByteNormal=!!(this.e.caps?.d3d11&&typeof g.BYTE==='number'&&g.BYTE===0x1400),useCompact=!!(RHI&&(useByteNormal||this.e.caps?.packedNormal10));
   const packN=useByteNormal?RHI?.packNormal8:RHI?.packNormal10;
   const waitIdle=async()=>{for(let w=0;w<40&&this.e.state?.interacting&&!this.e.disposed;w++)await new Promise(r=>setTimeout(r,60));};
   await waitIdle();if(this.e.disposed)throw Error('District upload cancelled');
   const vao=this.vao=g.createVertexArray();g.bindVertexArray(vao);
   // Repack 36B vertices into 24B (pos 3*f32 + norm INT_2_10_10_10_REV + uv 2*f16 + row f32)
   // to save 33% VRAM and 33% vertex fetch bandwidth across Mac/Win/Android/iOS.
   let vertBufData=prepacked24?prepacked24.verts:bytes.subarray(0,split),idxBufData=prepacked24?prepacked24.indices:bytes.subarray(split),stride=prepacked24?24:36,compactOk=!!prepacked24;
   if(!prepacked24&&useCompact&&vertexCount>0){
    const srcF32=new Float32Array(bytes.buffer,bytes.byteOffset,vertexCount*9);
    const srcU32=new Uint32Array(bytes.buffer,bytes.byteOffset,vertexCount*9);
    const dstBuf=new ArrayBuffer(vertexCount*24);
    const dstU32=new Uint32Array(dstBuf),dstU16=new Uint16Array(dstBuf);
    let ok=true,cp=performance.now();
    for(let i=0;i<vertexCount;i++){
     const s=i*9,u=srcF32[s+6],v=srcF32[s+7];
     if(Math.abs(u)>65000||Math.abs(v)>65000){ok=false;break;}
     const d=i*6,h=i*12;
     dstU32[d]=srcU32[s];dstU32[d+1]=srcU32[s+1];dstU32[d+2]=srcU32[s+2];
     dstU32[d+3]=packN(srcF32[s+3],srcF32[s+4],srcF32[s+5]);
     dstU16[h+8]=RHI.floatToHalfBits(u);dstU16[h+9]=RHI.floatToHalfBits(v);
     dstU32[d+5]=srcU32[s+8];
     if((i&16383)===16383&&performance.now()-cp>5){
      await new Promise(resolve=>setTimeout(resolve,0));
      if(this.e.disposed)throw Error('District upload cancelled');
      cp=performance.now();
     }
    }
    if(ok){vertBufData=new Uint8Array(dstBuf);stride=24;compactOk=true;}
   }
   for(const [target,data] of [[g.ARRAY_BUFFER,vertBufData],[g.ELEMENT_ARRAY_BUFFER,idxBufData]]){
    const buf=g.createBuffer();this.buffers.push(buf);g.bindBuffer(target,buf);g.bufferData(target,data.length,g.STATIC_DRAW);
    for(let i=0;i<data.length;i+=1048576){
     await waitIdle();if(this.e.disposed)throw Error('District upload cancelled');
     g.bindVertexArray(vao);g.bindBuffer(target,buf);g.bufferSubData(target,i,data.subarray(i,i+1048576));
     if(i%2097152===1048576)await new Promise(resolve=>setTimeout(resolve,0));
    }
    if(target===g.ARRAY_BUFFER){
     if(compactOk){
      g.enableVertexAttribArray(0);g.vertexAttribPointer(0,3,g.FLOAT,false,24,0);
      g.enableVertexAttribArray(1);g.vertexAttribPointer(1,4,useByteNormal?g.BYTE:g.INT_2_10_10_10_REV,true,24,12);
      g.enableVertexAttribArray(2);g.vertexAttribPointer(2,2,g.HALF_FLOAT,false,24,16);
      g.enableVertexAttribArray(3);g.vertexAttribPointer(3,1,g.FLOAT,false,24,20);
     }else{
      for(const [i,size,offset] of [[0,3,0],[1,3,12],[2,2,24],[3,1,32]]){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,size,g.FLOAT,false,36,offset);}
     }
    }
   }
   g.bindVertexArray(null);
   g.activeTexture(g.TEXTURE0);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);
   this.table=g.createTexture();g.bindTexture(g.TEXTURE_2D,this.table);
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST);
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
   g.texImage2D(g.TEXTURE_2D,0,g.RGBA32F,1792,table.length/(1792*4),0,g.RGBA,g.FLOAT,table);
  }
  active(context){
   const {lodEye:x,focal,state,slot}=context;
   if((slot!==0&&slot!==3)||state.distantDetail||state.isolate||state.explode)return null;
   const sel=state.selected||0;
   let p=this.passes.get(slot);
   if(!p){p={flags:new Uint8Array(this.groups.length),sel:-1};this.passes.set(slot,p);}
   if(p.x===x[0]&&p.y===x[1]&&p.z===x[2]&&p.focal===focal&&p.sel===sel)return p.flags;
   [p.x,p.y,p.z]=x;p.focal=focal;p.sel=sel;
   const skipGroups=sel?this.byPickId?.get(sel):null;
   for(let i=0;i<this.groups.length;i++){
    if(skipGroups&&skipGroups.has(i)){p.flags[i]=0;continue;}
    const {box:b,error}=this.groups[i],dx=Math.max(b[0]-p.x,p.x-b[3],0),dy=Math.max(b[1]-p.y,p.y-b[4],0),dz=Math.max(b[2]-p.z,p.z-b[5],0);
    const cutoff=Math.max(40,error*focal);
    p.flags[i]=dx*dx+dy*dy+dz*dz>cutoff*cutoff?1:0;
   }
   return p.flags;
  }
  replaces(bucket,context){
   const group=this.owners.get(bucket);
   return group!==undefined&&this.active(context)?.[group]===1;
  }
  draw(vp,eye,pass,cachedFlags=null){
   const e=this.e,g=this.g,p=(pass===0&&this.opaque)?this.opaque:this.program;
   if(pass===0){this.mainTriangles=0;this.mainCalls=0;}
   const depth=e.activeScenery?.()?.walls?.passes.get(pass);
   const refH=pass===3?(e.reflectTarget?.h||e.canvas.clientHeight):e.canvas.clientHeight;
   const focal=(e.gameAdaptive?Math.min(pass===3?refH:e.canvas.height,e.canvas.clientHeight)*(e.gameDetailScale??1):refH)/(2*Math.tan((e.camera.fov||.8)/2));
   const lodEye=(pass===0&&e.lastMainLodEye)||e.camera.eye;
   const flags=cachedFlags||this.active({slot:pass,lodEye,focal,state:e.state});if(!flags)return;
   const planes=Y.M.frustum(vp);let bound=false,draws=0;
   for(let i=0;i<this.groups.length;i++){
    if(!flags[i])continue;
    const {box:b,start,count}=this.groups[i];
    if(depth?.vp===vp&&depth.hides(b))continue;
    if(pass===3&&e.reflectedActorVisible&&!e.reflectedActorVisible(vp,this.groups[i].reflectionBox))continue;
    if(planes.some(a=>a[0]*(a[0]>0?b[3]:b[0])+a[1]*(a[1]>0?b[4]:b[1])+a[2]*(a[2]>0?b[5]:b[2])+a[3]<-.02))continue;
    if(!bound){
     const units=this.units;units.length=0;units.activeUnit=undefined;
     e.stateUniforms(p,vp,eye,pass,units);
     e.sampler(p,'uShadowMap',0,e.shadowTarget.tex,units,true);
     e.sampler(p,'uMaterials',3,e.materials||e.dummy,units,true);
     e.sampler(p,'uCloudField',6,e.cloudField||e.dummy,units,true);
     e.sampler(p,'uCampusShelter',10,e.campusShelter||e.dummy,units,true);
     e.sampler(p,'instanceTable',this.tableUnit,this.table||e.dummy,units,true);
     g.bindVertexArray(this.vao);bound=true;
    }
    if(this.multi){this.counts[draws]=count;this.offsets[draws]=start*4;}
    else g.drawElements(g.TRIANGLES,count,g.UNSIGNED_INT,start*4);
    draws++;if(pass===0)this.mainTriangles+=count/3;
   }
   if(bound){
    if(this.multi)this.multi.multiDrawElementsWEBGL(g.TRIANGLES,this.counts,0,g.UNSIGNED_INT,this.offsets,0,draws);
    if(pass===0)this.mainCalls=this.multi?1:draws;
    g.bindVertexArray(null);g.activeTexture(g.TEXTURE0);
   }
  }
  dispose(){
   const g=this.g;for(const b of this.buffers)g.deleteBuffer(b);
   if(this.vao)g.deleteVertexArray(this.vao);if(this.table)g.deleteTexture(this.table);
   if(this.opaque){this.e.cleanupDeferredProgram?.(this.opaque);g.deleteProgram(this.opaque.p);}
   if(this.program){this.e.cleanupDeferredProgram?.(this.program);g.deleteProgram(this.program.p);}
  }
 }

 Core.Districts=Districts;
})(YY);
