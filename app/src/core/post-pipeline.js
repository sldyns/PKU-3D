(function(Y){
 'use strict';
 const Core=Y.YanyuanCore||(Y.YanyuanCore={});
const qualityProfiles=Object.freeze({
 high:Object.freeze({renderScale:1,shadowSize:2048,reflectionCap:896,reflectionRatio:.72}),
 medium:Object.freeze({renderScale:.85,shadowSize:1536,reflectionCap:672,reflectionRatio:.60}),
 low:Object.freeze({renderScale:.70,shadowSize:1024,reflectionCap:448,reflectionRatio:.48})
});
function qualityProfile(name){if(typeof name!=='string'||!Object.hasOwn(qualityProfiles,name))throw RangeError('Unknown quality preset: '+String(name));return qualityProfiles[name];}
 class PostMethods {
 target(w,h,depthOnly=false,hdr=false,sampleDepth=false,fmt11=false){
  const g=this.gl,t={f:null,tex:null,depth:null,w,h};
  try{
   t.f=g.createFramebuffer();if(!t.f)throw Error('Framebuffer allocation failed');g.bindFramebuffer(g.FRAMEBUFFER,t.f);
   t.tex=g.createTexture();if(!t.tex)throw Error('Texture allocation failed');g.bindTexture(g.TEXTURE_2D,t.tex);
   const use11=hdr&&fmt11;
   g.texImage2D(g.TEXTURE_2D,0,depthOnly?g.DEPTH_COMPONENT24:use11?g.R11F_G11F_B10F:hdr?g.RGBA16F:g.RGBA8,w,h,0,depthOnly?g.DEPTH_COMPONENT:use11?g.RGB:g.RGBA,depthOnly?g.UNSIGNED_INT:hdr?g.HALF_FLOAT:g.UNSIGNED_BYTE,null);
   const filter=depthOnly?g.NEAREST:g.LINEAR;
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,filter);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,filter);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
   if(depthOnly){g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_FUNC,g.LEQUAL);}
   g.framebufferTexture2D(g.FRAMEBUFFER,depthOnly?g.DEPTH_ATTACHMENT:g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t.tex,0);
   if(depthOnly){g.drawBuffers([g.NONE]);g.readBuffer(g.NONE);}
   else if(sampleDepth){
    // The resolved scene samples depth in the contact shader. Install its final
    // attachment directly so resize never allocates an unused full-size buffer.
    t.depthTexture=true;t.depth=g.createTexture();if(!t.depth)throw Error('Depth-texture allocation failed');
    g.bindTexture(g.TEXTURE_2D,t.depth);g.texImage2D(g.TEXTURE_2D,0,g.DEPTH_COMPONENT24,w,h,0,g.DEPTH_COMPONENT,g.UNSIGNED_INT,null);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
    g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,t.depth,0);
   }else{
    t.depth=g.createRenderbuffer();if(!t.depth)throw Error('Depth allocation failed');g.bindRenderbuffer(g.RENDERBUFFER,t.depth);g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT24,w,h);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,t.depth);
   }
   if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE){const err=Error('Framebuffer initialization failed');err.incomplete=true;throw err;}
   return t;
  }catch(error){this.disposeTarget(t);throw error;}finally{g.bindFramebuffer(g.FRAMEBUFFER,null);}
 }
 colorDepthTarget(w,h){
  const g=this.gl,modes=this._colorDepthMode?[this._colorDepthMode]:[];
  if(!modes.length){
   // On ANGLE D3D11, R11F_G11F_B10F MSAA resolve can trigger driver white-flash/format glitches;
   // prefer full-precision RGBA16F on D3D11 while keeping R11F_G11F_B10F on Metal/Vulkan/mobile.
   if(this.hdr&&this.caps?.hdr11f&&!this.software&&!this.caps?.d3d11)modes.push([true,true]);
   if(this.hdr)modes.push([true,false]);
   modes.push([false,false]);
  }
  for(let i=0;i<modes.length;i++){
   const [useHdr,use11]=modes[i];
   let t=null;
   try{
    t=this.target(w,h,false,useHdr,true,use11);
    t.msF=g.createFramebuffer();if(!t.msF)throw Error('Multisample framebuffer allocation failed');g.bindFramebuffer(g.FRAMEBUFFER,t.msF);
    t.msColor=g.createRenderbuffer();if(!t.msColor)throw Error('Multisample color allocation failed');g.bindRenderbuffer(g.RENDERBUFFER,t.msColor);
    const msSamples=useHdr?(this.hdrSamples??this.msaaSamples):this.msaaSamples;
    g.renderbufferStorageMultisample(g.RENDERBUFFER,msSamples,use11?g.R11F_G11F_B10F:useHdr?g.RGBA16F:g.RGBA8,w,h);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.RENDERBUFFER,t.msColor);
    t.msDepth=g.createRenderbuffer();if(!t.msDepth)throw Error('Multisample depth allocation failed');g.bindRenderbuffer(g.RENDERBUFFER,t.msDepth);g.renderbufferStorageMultisample(g.RENDERBUFFER,msSamples,g.DEPTH_COMPONENT24,w,h);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,t.msDepth);
    if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE){const err=Error('Multisample framebuffer incomplete');err.incomplete=true;throw err;}
    if(!useHdr&&this.hdr)this.hdr=false;
    this._colorDepthMode=[useHdr,use11];
    return t;
   }catch(error){
    this.disposeTarget(t);
    if(!error?.incomplete||i===modes.length-1)throw error;
   }finally{g.bindFramebuffer(g.FRAMEBUFFER,null);}
  }
 }
 colorTarget(w,h){
  const g=this.gl,try11=!!(this.caps?.hdr11f&&!this.software&&!this.caps?.d3d11);
  for(const use11 of (try11?[true,false]:[false])){
   const t={f:null,tex:null,depth:null,w,h};
   try{
    t.f=g.createFramebuffer();if(!t.f)throw Error('Bloom framebuffer allocation failed');g.bindFramebuffer(g.FRAMEBUFFER,t.f);
    t.tex=g.createTexture();if(!t.tex)throw Error('Bloom texture allocation failed');g.bindTexture(g.TEXTURE_2D,t.tex);
    g.texImage2D(g.TEXTURE_2D,0,use11?g.R11F_G11F_B10F:g.RGBA16F,w,h,0,use11?g.RGB:g.RGBA,g.HALF_FLOAT,null);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
    g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t.tex,0);
    if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE){const err=Error('Bloom framebuffer incomplete');err.incomplete=true;throw err;}
    return t;
   }catch(error){
    this.disposeTarget(t);
    if(!error?.incomplete||!use11)throw error;
   }finally{g.bindFramebuffer(g.FRAMEBUFFER,null);}
  }
 }
 colorTarget8(w,h,linear=false){
  const g=this.gl,t={f:null,tex:null,depth:null,w,h};
  try{
   t.f=g.createFramebuffer();if(!t.f)throw Error('AO framebuffer allocation failed');g.bindFramebuffer(g.FRAMEBUFFER,t.f);
   t.tex=g.createTexture();if(!t.tex)throw Error('AO texture allocation failed');g.bindTexture(g.TEXTURE_2D,t.tex);
   g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,w,h,0,g.RGBA,g.UNSIGNED_BYTE,null);
   const filter=linear?g.LINEAR:g.NEAREST;
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,filter);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,filter);
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
   g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t.tex,0);
   if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('AO framebuffer incomplete');
   return t;
  }catch(error){this.disposeTarget(t);throw error;}finally{g.bindFramebuffer(g.FRAMEBUFFER,null);}
 }
 ensureAO(w,h){
  if(this.disposed||w<16||h<16||!this.aoProg)return null;
  const aw=Math.max(1,w>>1),ah=Math.max(1,h>>1),cur=this.aoTarget;
  if(cur&&cur.w===aw&&cur.h===ah)return cur;
  if(cur){this.disposeTarget(cur);this.aoTarget=null;}
  try{return this.aoTarget=this.colorTarget8(aw,ah,false);}
  catch{this.aoTarget=null;return null;}
 }
 ensureBloom(w,h){
  if(!this.hdr||this.disposed||w<16||h<16)return null;
  const targets=this.bloomTargets;
  if(targets&&targets.w===w&&targets.h===h&&this.bloomProg)return targets;
  if(targets){for(const m of targets.mips)this.disposeTarget(m);this.bloomTargets=null;}
  try{
   if(!this.bloomProg)this.bloomProg=this.program(Core.Shaders.BLOOMV,Core.Shaders.BLOOMF);
   const mips=[this.colorTarget(Math.max(1,w>>2),Math.max(1,h>>2)),this.colorTarget(Math.max(1,w>>3),Math.max(1,h>>3))];
   return this.bloomTargets={w,h,mips};
  }catch{
   for(const m of this.bloomTargets?.mips||[])this.disposeTarget(m);
   this.bloomTargets=null;return null;
  }
 }
 present(){const g=this.gl;this._interactiveFrame=null;
 const t=this.sceneTarget,contact=this.state.contact!==false;
 // Contact shading is the sole reader of resolved scene depth. Color always
 // resolves with the original sample count, including when contact is off.
 g.bindFramebuffer(g.READ_FRAMEBUFFER,t.msF);g.bindFramebuffer(g.DRAW_FRAMEBUFFER,t.f);
 // On ANGLE D3D11, split color/depth MSAA resolves and skip DiscardView invalidation
 // to eliminate D3D11 driver white-flash races; keep combined blit + tile discard elsewhere.
 if(this.caps?.d3d11){
  g.blitFramebuffer(0,0,t.w,t.h,0,0,t.w,t.h,g.COLOR_BUFFER_BIT,g.NEAREST);
  if(contact)g.blitFramebuffer(0,0,t.w,t.h,0,0,t.w,t.h,g.DEPTH_BUFFER_BIT,g.NEAREST);
 }else{
  g.blitFramebuffer(0,0,t.w,t.h,0,0,t.w,t.h,contact?g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT:g.COLOR_BUFFER_BIT,g.NEAREST);
  g.invalidateFramebuffer(g.READ_FRAMEBUFFER,[g.COLOR_ATTACHMENT0,g.DEPTH_ATTACHMENT]);
 }
 g.disable(g.DEPTH_TEST);g.depthMask(false);
 const direct=(this.lighting?.direct??0)*(1-.55*(this.lighting?.overcast??0));
 const projDepth=[1/this.projection[0],1/this.projection[5],this.projection[14],this.projection[10]];
 const projOff=[this.projection[8],this.projection[9]];
 const ao=contact&&this.state.halfResAO!==false?this.ensureAO(t.w,t.h):null;
 if(ao){
  const ap=this.aoProg;
  g.bindFramebuffer(g.FRAMEBUFFER,ao.f);g.viewport(0,0,ao.w,ao.h);g.useProgram(ap.p);
  this.sampler(ap,'uSceneDepth',1,t.depth);
  this.uniform(ap,'uResolution',[t.w,t.h]);this.uniform(ap,'uProjectionDepth',projDepth);this.uniform(ap,'uProjectionOffset',projOff);
  this.uniform(ap,'uContact',1);this.uniform(ap,'uSunView',this.sunView||[0,1,0]);this.uniform(ap,'uDirect',direct);
  g.bindVertexArray(this.emptyVAO);g.drawArrays(g.TRIANGLES,0,3);
 }
 const bloom=this.ensureBloom(t.w,t.h);
 if(bloom){
  const bp=this.bloomProg,mips=bloom.mips;
  g.useProgram(bp.p);g.bindVertexArray(this.emptyVAO);
  let srcTex=t.tex,srcW=t.w,srcH=t.h;
  for(let i=0;i<mips.length;i++){
   const dst=mips[i];g.bindFramebuffer(g.FRAMEBUFFER,dst.f);g.viewport(0,0,dst.w,dst.h);
   this.sampler(bp,'uTex',0,srcTex);this.uniform(bp,'uTexel',[1/srcW,1/srcH]);this.uniform(bp,'uMode',i===0?0:1);
   g.drawArrays(g.TRIANGLES,0,3);srcTex=dst.tex;srcW=dst.w;srcH=dst.h;
  }
  g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);this.uniform(bp,'uMode',2);
  for(let i=mips.length-1;i>0;i--){
   const src=mips[i],dst=mips[i-1];g.bindFramebuffer(g.FRAMEBUFFER,dst.f);g.viewport(0,0,dst.w,dst.h);
   this.sampler(bp,'uTex',0,src.tex);this.uniform(bp,'uTexel',[1/src.w,1/src.h]);
   g.drawArrays(g.TRIANGLES,0,3);
  }
  g.disable(g.BLEND);
 }
 const p=(this.postFast&&contact&&ao&&bloom&&this.hdr&&!(this.state.isolate>.5))?this.postFast:this.post;
 g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,this.canvas.width,this.canvas.height);g.useProgram(p.p);this.sampler(p,'uSceneColor',0,this.sceneTarget.tex);this.sampler(p,'uSceneDepth',1,this.sceneTarget.depth);if(bloom)this.sampler(p,'uBloom',2,bloom.mips[0].tex);if(ao||this.dummy)this.sampler(p,'uAO',3,ao?ao.tex:this.dummy,null,true);this.uniform(p,'uResolution',[this.canvas.width,this.canvas.height]);this.uniform(p,'uProjectionDepth',projDepth);this.uniform(p,'uProjectionOffset',projOff);this.uniform(p,'uHDR',this.hdr?1:0);if(p===this.post){this.uniform(p,'uHasBloom',bloom?1:0);this.uniform(p,'uIsolate',this.state.isolate??0);this.uniform(p,'uHalfAO',ao?1:0);this.uniform(p,'uSunView',this.sunView||[0,1,0]);this.uniform(p,'uDirect',direct);}this.uniform(p,'uContact',contact?1:0);g.bindVertexArray(this.emptyVAO);g.drawArrays(g.TRIANGLES,0,3);g.bindVertexArray(null);g.depthMask(true);g.enable(g.DEPTH_TEST);}
 disposeTarget(t){if(!t)return;let g=this.gl;g.deleteFramebuffer(t.f);g.deleteTexture(t.tex);if(t.msF){g.deleteFramebuffer(t.msF);g.deleteRenderbuffer(t.msColor);g.deleteRenderbuffer(t.msDepth)}if(t.depth){if(t.depthTexture)g.deleteTexture(t.depth);else g.deleteRenderbuffer(t.depth)}}
 setQualityPreset(name){
  qualityProfile(name);if(this.disposed||name===this.qualityPreset)return false;
  this.updateQualityTargets(name,this.viewportWidth??this.canvas.clientWidth,this.viewportHeight??this.canvas.clientHeight,!!this.sceneTarget);return true;
 }
 // Allocate first, publish together, then retire old targets. Failed allocations
 // preserve the complete previous preset, dimensions and renderable target set.
 updateQualityTargets(name,w,h,withViewport){
  const profile=qualityProfile(name),quality=(this.software?.66:1)*profile.renderScale,shadowSize=this.software?Math.round(768*profile.shadowSize/2048):profile.shadowSize;
  const d=Math.min(window.devicePixelRatio||1,1.5)*quality*(Core.Hooks?.renderScale(this)??this.gameRenderScale??1),w1=Math.max(1,Math.round(w*d)),h1=Math.max(1,Math.round(h*d));
  const cap=this.software?512*profile.reflectionCap/896:profile.reflectionCap,rf=Math.min(cap,w1*profile.reflectionRatio)/w1,rw=Math.max(1,Math.round(w1*rf)),rh=Math.max(1,Math.round(h1*rf));
  const pending={},old={},replace=(key,width,height,create)=>{const current=this[key];if(current&&current.w===width&&current.h===height)return;pending[key]=create();old[key]=current;};
  try{
   replace('shadowTarget',shadowSize,shadowSize,()=>this.target(shadowSize,shadowSize,true));
   if(withViewport){replace('sceneTarget',w1,h1,()=>this.colorDepthTarget(w1,h1));if(!this.disablePick)replace('pickTarget',w1,h1,()=>this.target(w1,h1));replace('reflectTarget',rw,rh,()=>{if(this._reflectHdr!==undefined)return this.target(rw,rh,false,this._reflectHdr);try{const rt=this.target(rw,rh,false,this.hdr);this._reflectHdr=this.hdr;return rt;}catch(err){if(!err?.incomplete||!this.hdr||this.reflectTarget)throw err;this.hdr=false;this._reflectHdr=false;return this.target(rw,rh,false,false);}});}
  }catch(error){for(const t of Object.values(pending))this.disposeTarget(t);throw error;}
  const changed=name!==this.qualityPreset||Object.keys(pending).length>0;
  if(changed){this.qualityHistory?.clear();this.distantTreeHistory=null;Core.VisibilityPlanner?.pickR5Invalidate?.(this,'quality-targets');this.cancelInitialVisibility?.(true);this.visibilityCaches?.clear();}
  this.qualityPreset=name;this.quality=quality;this.shadowSize=shadowSize;Object.assign(this,pending);
  if(withViewport){this.viewportWidth=w;this.viewportHeight=h;if(this.canvas.width!==w1)this.canvas.width=w1;if(this.canvas.height!==h1)this.canvas.height=h1;this.aspect=w1/h1;}
  if(changed){this.shadowDirty=true;this.lastReflection=-1;this.lastReflectKey=null;this.reflectionCullRect=null;this.reflectionFootprintPlanes=null;if(pending.reflectTarget){this.disposeTarget(this.probeTarget);this.probeTarget=null;this.reflectionProbeActive=false;this.reflectionProbeState=null;this.reflectionTargetGeneration=(this.reflectionTargetGeneration||0)+1;}if(pending.sceneTarget||!withViewport){for(const m of this.bloomTargets?.mips||[])this.disposeTarget(m);this.bloomTargets=null;if(this.interactiveTarget){this.disposeTarget(this.interactiveTarget);this.interactiveTarget=null;}if(this.aoTarget){this.disposeTarget(this.aoTarget);this.aoTarget=null;}}}
  for(const t of Object.values(old))this.disposeTarget(t);Core.VisibilityPlanner?.pickR5AfterFrame?.(this);
  if(name==='low'||name==='medium')this.schedulePackedVisibility206();else if(this.packedWarmup206||this.packedWarmupReady206||this.packedWarmupFailed206)this.cancelPackedVisibility206();
  if(name==='high')this.scheduleHighVisibilityBatch?.();else this.cancelHighVisibilityBatch?.();
 }
 resize(w,h){if(this.disposed)return;Core.VisibilityPlanner?.pickR5Invalidate?.(this,'resize');this.updateQualityTargets(this.qualityPreset||'high',w,h,true);}
 }
 function install(Engine){
  for(const k of Object.getOwnPropertyNames(PostMethods.prototype)){
   if(k!=='constructor')Engine.prototype[k]=PostMethods.prototype[k];
  }
  Object.defineProperty(Engine,'qualityProfiles',{value:qualityProfiles,configurable:true});
 }
 Core.PostPipeline={install,qualityProfiles,qualityProfile};
})(YY);
