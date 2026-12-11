/* YanyuanCore RHI: Cross-platform WebGL2 capability probe, 4-byte aligned
   INT_2_10_10_10_REV vertex packing, and clean backend boundary for future WebGPU. */
(function(Y){'use strict';
 const Core = (Y.YanyuanCore = Y.YanyuanCore || {});

 const f32Tmp = new Float32Array(1), u32Tmp = new Uint32Array(f32Tmp.buffer);
 function floatToHalfBits(v){
  if(!Number.isFinite(v))return 0;
  f32Tmp[0]=v;const x=u32Tmp[0],sign=(x>>>16)&0x8000;
  let exp=((x>>>23)&0xff)-112,mant=x&0x7fffff;
  if(exp<=0){
   if(exp<-10)return sign;
   mant=(mant|0x800000)>>>(1-exp);
   return sign|((mant+0x1000+(mant>>>13&1))>>>13);
  }
  if(exp>=31)return sign|0x7bff;
  mant+=0x1000+(mant>>>13&1);
  if(mant&0x800000){mant=0;exp++;if(exp>=31)return sign|0x7bff;}
  return sign|(exp<<10)|(mant>>>13);
 }

 function quantize10(v){
  const q=Math.round(v*511);
  return (q<-511?-511:q>511?511:q)&0x3ff;
 }

 function packNormal10(nx,ny,nz){
  return (quantize10(nx)|(quantize10(ny)<<10)|(quantize10(nz)<<20))>>>0;
 }

 function quantize8(v){
  const q=Math.round(v*127);
  return (q<-127?-127:q>127?127:q)&0xff;
 }

 function packNormal8(nx,ny,nz){
  return (quantize8(nx)|(quantize8(ny)<<8)|(quantize8(nz)<<16))>>>0;
 }

 function canPackNormal8(vertices,projectedMode){
  if(vertices.BYTES_PER_ELEMENT!==4||!vertices.length||vertices.length%8)return false;
  for(let i=0;i<vertices.length;i+=8){
   const nx=vertices[i+3],ny=vertices[i+4],nz=vertices[i+5],l2=nx*nx+ny*ny+nz*nz;
   if(!Number.isFinite(l2)||Math.abs(l2-1)>5e-4)return false;
   if(projectedMode===2){
    const mx=Math.abs(nx),my=Math.abs(ny),mz=Math.abs(nz);
    const ax=Math.abs(Math.round(nx*127)),ay=Math.abs(Math.round(ny*127)),az=Math.abs(Math.round(nz*127));
    if((mx>=my&&mx>=mz)!==(ax>=ay&&ax>=az)||(my>=mz)!==(ay>=az))return false;
   }
  }
  return true;
 }

 function canPackNormal10(vertices,projectedMode){
  if(vertices.BYTES_PER_ELEMENT!==4||!vertices.length||vertices.length%8)return false;
  for(let i=0;i<vertices.length;i+=8){
   const nx=vertices[i+3],ny=vertices[i+4],nz=vertices[i+5],l2=nx*nx+ny*ny+nz*nz;
   if(!Number.isFinite(l2)||Math.abs(l2-1)>5e-4)return false;
   if(projectedMode===2){
    const mx=Math.abs(nx),my=Math.abs(ny),mz=Math.abs(nz);
    const ax=Math.abs(Math.round(nx*511)),ay=Math.abs(Math.round(ny*511)),az=Math.abs(Math.round(nz*511));
    if((mx>=my&&mx>=mz)!==(ax>=ay&&ax>=az)||(my>=mz)!==(ay>=az))return false;
   }
  }
  return true;
 }

 function compactVertexBytes10(length,stride){
  return length/8*stride+(stride===16?4:0);
 }

 // 4-byte aligned layouts (universal across Metal, D3D11, Vulkan, OpenGL ES 3.0, WebKit):
 // - stride 16: pos(3*f32=12) + norm(INT_2_10_10_10_REV=4) + trailing 4B projectedUV marker
 // - stride 20: pos(3*f32=12) + norm(INT_2_10_10_10_REV=4) + uv(2*f16=4)
 // - stride 24: pos(3*f32=12) + norm(INT_2_10_10_10_REV=4) + uv(2*f32=8)
 function packVertexSlice10(vertices,stride,projectedMode,storage,byteOffset=0,writeMarker=false){
  const src=new Uint32Array(vertices.buffer,vertices.byteOffset,vertices.length);
  const count=vertices.length/8,byteLen=count*stride+(writeMarker?4:0);
  const u32=new Uint32Array(storage,byteOffset,byteLen/4);
  if(stride===16){
   for(let i=0,w=0;i<src.length;i+=8,w+=4){
    u32[w]=src[i];u32[w+1]=src[i+1];u32[w+2]=src[i+2];
    u32[w+3]=packNormal10(vertices[i+3],vertices[i+4],vertices[i+5]);
   }
   if(writeMarker){u32[count*4]=0;new Uint8Array(storage,byteOffset+count*16,4)[2]=projectedMode;}
  }else if(stride===20){
   const u16=new Uint16Array(storage,byteOffset,byteLen/2);
   for(let i=0,w=0,h=0;i<src.length;i+=8,w+=5,h+=10){
    u32[w]=src[i];u32[w+1]=src[i+1];u32[w+2]=src[i+2];
    u32[w+3]=packNormal10(vertices[i+3],vertices[i+4],vertices[i+5]);
    u16[h+8]=floatToHalfBits(vertices[i+6]);u16[h+9]=floatToHalfBits(vertices[i+7]);
   }
  }else{
   for(let i=0,w=0;i<src.length;i+=8,w+=6){
    u32[w]=src[i];u32[w+1]=src[i+1];u32[w+2]=src[i+2];
    u32[w+3]=packNormal10(vertices[i+3],vertices[i+4],vertices[i+5]);
    u32[w+4]=src[i+6];u32[w+5]=src[i+7];
   }
  }
  return new Uint8Array(storage,byteOffset,byteLen);
 }

 function packVertexSlice8(vertices,stride,projectedMode,storage,byteOffset=0,writeMarker=false){
  const src=new Uint32Array(vertices.buffer,vertices.byteOffset,vertices.length);
  const count=vertices.length/8,byteLen=count*stride+(writeMarker?4:0);
  const u32=new Uint32Array(storage,byteOffset,byteLen/4);
  if(stride===16){
   for(let i=0,w=0;i<src.length;i+=8,w+=4){
    u32[w]=src[i];u32[w+1]=src[i+1];u32[w+2]=src[i+2];
    u32[w+3]=packNormal8(vertices[i+3],vertices[i+4],vertices[i+5]);
   }
   if(writeMarker){u32[count*4]=0;new Uint8Array(storage,byteOffset+count*16,4)[2]=projectedMode;}
  }else if(stride===20){
   const u16=new Uint16Array(storage,byteOffset,byteLen/2);
   for(let i=0,w=0,h=0;i<src.length;i+=8,w+=5,h+=10){
    u32[w]=src[i];u32[w+1]=src[i+1];u32[w+2]=src[i+2];
    u32[w+3]=packNormal8(vertices[i+3],vertices[i+4],vertices[i+5]);
    u16[h+8]=floatToHalfBits(vertices[i+6]);u16[h+9]=floatToHalfBits(vertices[i+7]);
   }
  }else{
   for(let i=0,w=0;i<src.length;i+=8,w+=6){
    u32[w]=src[i];u32[w+1]=src[i+1];u32[w+2]=src[i+2];
    u32[w+3]=packNormal8(vertices[i+3],vertices[i+4],vertices[i+5]);
    u32[w+4]=src[i+6];u32[w+5]=src[i+7];
   }
  }
  return new Uint8Array(storage,byteOffset,byteLen);
 }

 function probeCapabilities(gl){
  const safeParam=(p,fallback)=>{try{const v=gl.getParameter?.(p);return v===undefined||v===null?fallback:v;}catch{return fallback;}};
  const safeExt=name=>{try{return gl.getExtension?.(name)||null;}catch{return null;}};
  const dbg=safeExt('WEBGL_debug_renderer_info');
  const renderer=String((dbg&&safeParam(dbg.UNMASKED_RENDERER_WEBGL,''))||safeParam(gl.RENDERER,'WebGL 2'));
  const software=/swiftshader|llvmpipe|software/i.test(renderer);
  const d3d11=/direct3d|d3d11/i.test(renderer);
  const ua=typeof navigator==='object'?String(navigator.userAgent||''):'';
  const mobile=/Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  const maxTexSize=safeParam(gl.MAX_TEXTURE_SIZE,4096);
  const maxTexUnits=safeParam(gl.MAX_TEXTURE_IMAGE_UNITS,16);
  const maxVertexTexUnits=safeParam(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS,16)||16;
  const maxCombinedTexUnits=safeParam(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS,32);
  const maxVertexAttribs=safeParam(gl.MAX_VERTEX_ATTRIBS,16);
  const maxFragUniformVectors=safeParam(gl.MAX_FRAGMENT_UNIFORM_VECTORS,1024);
  const maxSafeSamplers=Math.min(12,maxTexUnits);
  const lowVram=mobile||maxTexSize<8192;
  const maxSamples=Math.min(4,safeParam(gl.MAX_SAMPLES,4));
  let highpFragment=true;
  try{
   if(typeof gl.getShaderPrecisionFormat==='function'&&gl.FRAGMENT_SHADER&&gl.HIGH_FLOAT){
    const fmt=gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT);
    if(fmt&&fmt.precision===0)highpFragment=false;
   }
  }catch{}
  let colorSampleList=null;
  try{
   if(typeof gl.getInternalformatParameter==='function'&&gl.RENDERBUFFER&&gl.RGBA8&&gl.SAMPLES){
    const s=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA8,gl.SAMPLES);
    if(s&&s.length!==undefined)colorSampleList=Array.from(s);
   }
  }catch{}
  const colorSamples=colorSampleList?Math.min(maxSamples,Math.max(0,...colorSampleList.filter(v=>v<=maxSamples),0)):maxSamples;
  const floatColor=safeExt('EXT_color_buffer_float');
  const halfFloatColor=safeExt('EXT_color_buffer_half_float');
  const hdrColor=!!(floatColor||halfFloatColor);
  let floatSamples=null;
  try{
   if(hdrColor&&typeof gl.getInternalformatParameter==='function'&&gl.RENDERBUFFER&&gl.RGBA16F&&gl.SAMPLES){
    const s=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES);
    if(s&&s.length!==undefined)floatSamples=Array.from(s);
   }
  }catch{}
  const hdr=hdrColor;
  const hdrSamples=!hdrColor?0:floatSamples?Math.min(maxSamples,Math.max(0,...floatSamples.filter(v=>v<=maxSamples),0)):maxSamples;
  let hdr11f=false;
  try{
   if(floatColor&&hdrSamples>0&&typeof gl.R11F_G11F_B10F==='number'&&typeof gl.getInternalformatParameter==='function'&&gl.RENDERBUFFER&&gl.SAMPLES){
    const s=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.R11F_G11F_B10F,gl.SAMPLES);
    if(s&&Array.from(s).includes(hdrSamples))hdr11f=true;
   }
  }catch{}
  const floatLinear=!!safeExt('OES_texture_float_linear');
  const aniso=safeExt('EXT_texture_filter_anisotropic');
  const anisotropy=aniso?{parameter:aniso.TEXTURE_MAX_ANISOTROPY_EXT,value:Math.min(8,safeParam(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT,1))}:null;
  const multiDraw=safeExt('WEBGL_multi_draw');
  const parallelCompile=safeExt('KHR_parallel_shader_compile');
  const provokingVertex=safeExt('WEBGL_provoking_vertex');
  const packedNormal10=typeof gl.INT_2_10_10_10_REV==='number'&&gl.INT_2_10_10_10_REV===0x8D9F&&maxVertexAttribs>=10;
  const packedNormalByte=typeof gl.BYTE==='number'&&gl.BYTE===0x1400&&maxVertexAttribs>=10;
  const webgpuAvailable=typeof navigator==='object'&&!!navigator.gpu;
  return {
   backend:'webgl2',renderer,software,d3d11,mobile,lowVram,
   maxTexSize,maxTexUnits,maxVertexTexUnits,maxCombinedTexUnits,maxVertexAttribs,maxFragUniformVectors,maxSafeSamplers,
   maxSamples,colorSamples,hdr,hdrSamples,hdr11f,floatLinear,highpFragment,
   anisotropy,multiDraw,parallelCompile,provokingVertex,packedNormal10,packedNormalByte,webgpuAvailable,
   staticArenaBudgetBytes:lowVram?8*1024*1024:28*1024*1024
  };
 }

 Core.RHI={
  probeCapabilities,
  floatToHalfBits,
  packNormal10,
  packNormal8,
  canPackNormal10,
  canPackNormal8,
  compactVertexBytes10,
  packVertexSlice10,
  packVertexSlice8
 };
})(YY);
