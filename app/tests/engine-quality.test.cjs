'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=path.resolve(__dirname,'../src');
function fixture({software=false,dpr=1,preset,rect={left:0,top:0,width:1440,height:1000}}={}){
 const live=new Set(),deleted=new Set(),samples=[],reads=[];let serial=0,checks=0,allocations=0,failCheck=Infinity,failAllocation=Infinity;
 const gl=new Proxy({
  getExtension(name){if(name==='WEBGL_debug_renderer_info')return{UNMASKED_RENDERER_WEBGL:'RENDERER'};if(name==='EXT_color_buffer_float')return{};return null;},
  getParameter(name){return name==='MAX_SAMPLES'?4:name==='RENDERER'?(software?'SwiftShader':'Test hardware'):0;},getInternalformatParameter(){return[4];},isContextLost(){return false;},
  checkFramebufferStatus(){return ++checks===failCheck?'INCOMPLETE':'FRAMEBUFFER_COMPLETE';},
  renderbufferStorageMultisample(target,count){samples.push(count);},readPixels(x,y,w,h,format,type,out){reads.push([x,y,w,h]);out[0]=73;}
 },{get(o,key){if(key in o)return o[key];if(/^[A-Z0-9_]+$/.test(key))return key;
  if(key.startsWith('create'))return()=>{if(++allocations===failAllocation)return null;const v={id:++serial,kind:key.slice(6)};live.add(v);return v;};
  if(key.startsWith('delete'))return value=>{if(!value)return;assert(!deleted.has(value),'resource deleted twice');assert(live.has(value),'deleted unknown resource');deleted.add(value);live.delete(value);};
  return()=>{};
 }});
 const canvas={width:300,height:150,clientWidth:rect.width,clientHeight:rect.height,getContext(){return gl;},getBoundingClientRect(){return rect;}};
 const c=vm.createContext({YY:{},window:{devicePixelRatio:dpr},console});
 for(const file of ['math.js','engine.js'])vm.runInContext(fs.readFileSync(path.join(source,file),'utf8'),c);
 const e=new c.YY.Engine(canvas,{deferPrograms:true,...(preset===undefined?{}:{qualityPreset:preset})});
 return{e,canvas,gl,live,deleted,samples,reads,c,counts(){return{checks,allocations};},failCheck(n){failCheck=checks+n;},failAllocation(n){failAllocation=allocations+n;},clearFailure(){failCheck=failAllocation=Infinity;}};
}
const targets=e=>['shadowTarget','sceneTarget','pickTarget','reflectTarget'].map(k=>e[k]);
function snapshot(e){return{preset:e.qualityPreset,quality:e.quality,shadow:e.shadowSize,width:e.canvas.width,height:e.canvas.height,aspect:e.aspect,generation:e.reflectionTargetGeneration,targets:targets(e)};}

test('HIGH preserves original hardware/software target formulas and MSAA across DPRs',()=>{
 for(const software of [false,true])for(const dpr of [1,1.25,2]){
  const f=fixture({software,dpr}),e=f.e;e.resize(1440,1000);
  const scale=Math.min(dpr,1.5)*(software?.66:1),w=Math.round(1440*scale),h=Math.round(1000*scale),rf=Math.min(software?512:896,w*.72)/w;
  assert.equal(e.qualityPreset,'high');assert.equal(e.quality,software?.66:1);assert.equal(e.shadowSize,software?768:2048);assert.equal(e.canvas.width,w);assert.equal(e.canvas.height,h);assert.equal(e.reflectTarget.w,Math.round(w*rf));assert.equal(e.reflectTarget.h,Math.round(h*rf));assert.equal(e.msaaSamples,4);assert.equal(e.hdr,true);assert(f.samples.every(n=>n===4));e.dispose();assert.equal(f.live.size,0);
 }
});
test('resolved scene allocates exactly its sampled depth texture and two multisample attachments',()=>{
 const {e,gl,deleted,live}=fixture(),storage=[],depthTextures=[];
 gl.renderbufferStorage=(...args)=>storage.push(args);
 const allocate=gl.texImage2D;
 gl.texImage2D=(...args)=>{if(args[2]===gl.DEPTH_COMPONENT24)depthTextures.push(args);allocate(...args);};
 const before=new Set(live),oldDeleted=deleted.size,t=e.colorDepthTarget(720,500);
 assert.equal(t.depth.kind,'Texture');assert.equal(t.depthTexture,true);
 assert.equal(t.msColor.kind,'Renderbuffer');assert.equal(t.msDepth.kind,'Renderbuffer');
 assert.deepEqual(storage,[]);assert.equal(depthTextures.length,1);
 assert.deepEqual(depthTextures[0].slice(3,5),[720,500]);assert.equal(deleted.size,oldDeleted);
 e.disposeTarget(t);assert.deepEqual(live,before);e.dispose();assert.equal(live.size,0);
});
test('presets use the requested resolution budgets while retaining HDR/MSAA and scene state',()=>{
 for(const software of [false,true])for(const name of ['medium','low']){
  const f=fixture({software,preset:name}),e=f.e,medium=name==='medium';e.resize(1440,1000);
  const scale=(software?.66:1)*(medium?.85:.70),w=Math.round(1440*scale),h=Math.round(1000*scale),cap=software?(medium?384:256):(medium?672:448),rf=Math.min(cap,w*(medium?.60:.48))/w;
  assert.equal(e.canvas.width,w);assert.equal(e.canvas.height,h);assert.equal(e.shadowSize,software?(medium?576:384):(medium?1536:1024));assert.equal(e.reflectTarget.w,Math.round(w*rf));assert.equal(e.reflectTarget.h,Math.round(h*rf));assert.equal(e.msaaSamples,4);assert(e.hdr);e.dispose();assert.equal(f.live.size,0);
 }
});
test('repeated switches retire old resources, invalidate plans, and return exactly to HIGH dimensions',()=>{
 const f=fixture(),e=f.e;e.resize(1440,1000);const first=snapshot(e),liveCount=f.live.size;
 e.state={selected:45,detailLOD:true};e.camera={eye:[1,2,3]};const state=e.state,camera=e.camera,buckets=e.buckets;
 for(const name of ['medium','low','high','low','medium','high']){
  const previous=targets(e),generation=e.reflectionTargetGeneration;e.visibilityCaches.set(0,{});e.initialVisibilityPlans=new Map([[0,{}]]);e.lastReflection=8;e.lastReflectKey='old';e.shadowDirty=false;
  assert.equal(e.setQualityPreset(name),true);assert.equal(e.qualityPreset,name);assert.equal(e.visibilityCaches.size,0);assert.equal(e.initialVisibilityPlans,null);assert.equal(e.lastReflection,-1);assert.equal(e.lastReflectKey,null);assert(e.shadowDirty);assert.equal(e.reflectionTargetGeneration,generation+1);assert(previous.every(t=>f.deleted.has(t.f)));assert.equal(f.live.size,liveCount);assert.equal(e.state,state);assert.equal(e.camera,camera);assert.equal(e.buckets,buckets);
 }
 assert.equal(e.canvas.width,first.width);assert.equal(e.canvas.height,first.height);assert.equal(e.shadowSize,first.shadow);assert.equal(e.quality,first.quality);assert(f.samples.every(n=>n===4));e.dispose();assert.equal(f.live.size,0);assert.equal(e.setQualityPreset('low'),false);
});
test('same preset and identical resize reuse targets; tiny reflection dimensions remain valid',()=>{
 const f=fixture(),e=f.e;e.resize(1440,1000);const initial=targets(e),count=f.live.size,generation=e.reflectionTargetGeneration;
 assert.equal(e.setQualityPreset('high'),false);e.resize(1440,1000);assert.deepEqual(targets(e),initial);assert.equal(f.live.size,count);assert.equal(e.reflectionTargetGeneration,generation);
 e.resize(1,1);for(const name of ['medium','low','high']){e.setQualityPreset(name);assert(e.reflectTarget.w>=1&&e.reflectTarget.h>=1);}e.dispose();assert.equal(f.live.size,0);
});
function switchCount(key){
 const f=fixture();f.e.resize(1440,1000);const before=f.counts()[key];
 f.e.setQualityPreset('medium');const count=f.counts()[key]-before;
 f.e.dispose();assert.equal(f.live.size,0);assert(count>0);return count;
}
test('every framebuffer failure rolls back the complete preset and deletes partial replacements',()=>{
 const count=switchCount('checks');
 for(let failure=1;failure<=count;failure++){
  const f=fixture(),e=f.e;e.resize(1440,1000);const before=snapshot(e),owned=new Set(f.live);f.failCheck(failure);
  assert.throws(()=>e.setQualityPreset('medium'),/framebuffer|Framebuffer/);assert.deepEqual(snapshot(e),before);assert.deepEqual(f.live,owned);
  f.clearFailure();assert(e.setQualityPreset('medium'));e.dispose();assert.equal(f.live.size,0);
 }
});
test('null allocations also roll back without leaked partial framebuffer attachments',()=>{
 const count=switchCount('allocations');
 for(let failure=1;failure<=count;failure++){
  const f=fixture(),e=f.e;e.resize(1440,1000);const before=snapshot(e),owned=new Set(f.live);f.failAllocation(failure);
  assert.throws(()=>e.setQualityPreset('medium'),/allocation failed/);assert.deepEqual(snapshot(e),before);assert.deepEqual(f.live,owned);f.clearFailure();e.dispose();assert.equal(f.live.size,0);
 }
});
test('invalid presets have predictable errors and cannot mutate a working engine',()=>{
 const f=fixture(),e=f.e;e.resize(1440,1000);const before=snapshot(e);
 for(const name of ['bad','HIGH','__proto__',null,{},undefined]){assert.throws(()=>e.setQualityPreset(name),/Unknown quality preset/);assert.deepEqual(snapshot(e),before);}
 assert(Object.isFrozen(f.c.YY.Engine.qualityProfiles));assert(Object.isFrozen(f.c.YY.Engine.qualityProfiles.high));e.dispose();assert.equal(f.live.size,0);
});
test('pre-resize choice and restored engines retain the explicitly chosen quality',()=>{
 const f=fixture();assert(f.e.setQualityPreset('low'));assert.equal(f.e.sceneTarget,undefined);assert.equal(f.e.shadowSize,1024);f.e.resize(800,600);const before=snapshot(f.e);f.e.dispose();assert.equal(f.live.size,0);
 const restored=fixture({preset:'low'});restored.e.resize(800,600);assert.equal(restored.e.canvas.width,before.width);assert.equal(restored.e.reflectTarget.w,before.targets[3].w);assert.equal(restored.e.shadowSize,before.shadow);restored.e.dispose();assert.equal(restored.live.size,0);
});
test('picking maps CSS client coordinates into each preset target at the existing viewport origin',()=>{
 const f=fixture(),e=f.e;e.resize(1440,1000);e.camera={eye:[0,0,0]};e.state={};e.draw=()=>{};
 for(const name of ['high','medium','low']){e.setQualityPreset(name);assert.equal(e.pick(720,500),73);assert.deepEqual(f.reads.at(-1),[Math.floor(e.pickTarget.w/2),e.pickTarget.h-1-Math.floor(e.pickTarget.h/2),1,1]);}
 e.dispose();assert.equal(f.live.size,0);
});

function probeFixture(preset='high'){
 const f=fixture({preset}),{e,gl,c}=f;
 vm.runInContext(fs.readFileSync(path.join(source,'reflection-probe.js'),'utf8'),c);
 c.YY.Atmosphere={fog:()=>0};c.YY.DATA={toWorld:()=>[0,0]};
 e.resize(1440,1000);
 const state={hour:10,weather:0,season:1,time:0,selected:0,isolate:0,explode:0};
 const camera={eye:[0,300,50],target:[0,0,0]};
 const visible={hasWater:true,water:[],items:[],drawItems:[]};visible.reflectionSources=visible;
 e.main={};e.water={};e.draw=(p,v,eye,pass)=>{events.push('draw'+pass);if(pass===3)draws.push(bindings.draw);};
 e.sky=()=>{};e.visibleScene=()=>visible;
 e.present=()=>{gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,e.sceneTarget.depth);};
 const bindings={draw:null,read:null,texture:null},draws=[],checked=[],events=[];
 gl.bindFramebuffer=(target,fbo)=>{
  if(target===gl.FRAMEBUFFER||target===gl.DRAW_FRAMEBUFFER)bindings.draw=fbo;
  if(target===gl.FRAMEBUFFER||target===gl.READ_FRAMEBUFFER)bindings.read=fbo;
 };
 gl.bindTexture=(target,texture)=>{bindings.texture=texture;};
 const oldGet=gl.getParameter,oldCheck=gl.checkFramebufferStatus;
 gl.getParameter=key=>key===gl.DRAW_FRAMEBUFFER_BINDING?bindings.draw:oldGet(key);
 gl.checkFramebufferStatus=key=>{events.push('check');checked.push([bindings.draw,key]);return oldCheck(key);};
 gl.fenceSync=()=>Object.assign(gl.createSync(),{status:gl.TIMEOUT_EXPIRED});
 gl.clientWaitSync=(fence,flags,timeout)=>{assert.equal(flags,0);assert.equal(timeout,0);return fence.status;};
 function tick(x){camera.eye[0]=x;state.time+=.02;if(!e.frameAvailable())return false;e.render(camera,state);assert(e.frameFences.length<=2);return true;}
 function signal(){for(const fence of e.frameFences)fence.status=gl.CONDITION_SATISFIED;}
 return {...f,draws,events,bindings,checked,state,visible,tick,signal};
}
test('a naturally empty frame prepares the verified aerial target before any shadow or mirror draw',()=>{
 const {e,tick,signal,draws,events,checked,gl}=probeFixture();
 assert(tick(0));assert(!e.reflectionProbeActive);assert(e.probeTarget);
 assert.deepEqual(events.slice(0,3),['check','draw2','draw3']);assert.equal(draws.at(-1),e.reflectTarget.f);
 assert.equal(e.probeTarget.w,e.reflectTarget.w+2*Math.ceil(e.reflectTarget.w*.035));
 assert.equal(e.probeTarget.h,e.reflectTarget.h+2*Math.ceil(e.reflectTarget.h*.035));
 assert.deepEqual(checked,[[e.probeTarget.f,gl.FRAMEBUFFER]]);
 signal();tick(1);assert(e.reflectionProbeActive);assert.equal(draws.at(-1),e.probeTarget.f);
 signal();tick(1);assert(!e.reflectionProbeActive);assert.equal(draws.at(-1),e.reflectTarget.f);
 assert.equal(checked.length,1);
});
test('continuous movement with one busy slot qualifies on its first movement without draining both frame slots',()=>{
 const {e,tick,gl,events,checked}=probeFixture();e.frameFences=[gl.fenceSync()];
 assert(tick(0));assert(!e.probeTarget);assert.equal(checked.length,0);assert.equal(e.frameFences.length,2);
 e.frameFences[0].status=gl.CONDITION_SATISFIED;events.length=0;e.shadowDirty=true;
 assert(tick(1));assert(e.reflectionProbeActive);assert.equal(e.frameFences.length,2);
 assert.deepEqual(events.slice(0,3),['check','draw2','draw3']);
});
test('quality, camera altitude, visible water, weather and selection gate all early allocations',()=>{
 for(const mode of ['low','medium','dry','near','rain','selected']){
  const f=probeFixture(mode==='low'||mode==='medium'?mode:'high'),{e,tick,signal,checked}=f;
  if(mode==='dry')f.visible.hasWater=false;
  if(mode==='rain'){f.state.weather=1;e.particles={p:{},u:{}};}
  if(mode==='selected')f.state.selected=1;
  if(mode==='near')e.reflectionLevel=()=>140;
  tick(0);signal();tick(1);assert.equal(checked.length,0);assert(!e.probeTarget);assert(!e.reflectionProbeActive);
 }
});
test('resource failures leave a native mirror and retries use the replacement target and original size',()=>{
 for(const failure of ['incomplete','allocation']){
  const f=probeFixture(),{e,tick,signal,checked}=f,owner=e.reflectTarget;
  if(failure==='incomplete')f.failCheck(1);else f.failAllocation(2);
  tick(0);assert(!e.probeTarget);assert.equal(e.reflectionProbeState.failed,owner);
  const n=checked.length;signal();tick(1);assert.equal(checked.length,n);assert(!e.reflectionProbeActive);assert.equal(f.draws.at(-1),owner.f);
  e.resize(700,400);signal();tick(2);assert.notEqual(e.reflectTarget,owner);assert(e.probeTarget);
  const t=e.probeTarget;e.setQualityPreset('medium');assert(!e.probeTarget);assert([t.f,t.tex,t.depth].every(v=>f.deleted.has(v)));
 }
});

test('aerial depth precision follows campus clearance independently of the focus target',()=>{
 const {e}=fixture(),m=new Float32Array(28);
 m[0]=m[5]=m[10]=m[15]=m[19]=1;
 e.buckets=new Map([
  ['campus land',{vertexCount:6,count:1,data:m,spatial:[0,0,0,1600,0],resource:{waterLocalBox:[0,0,0,1200,2,1000]}}],
  ['tower',{vertexCount:30,count:1,data:m,spatial:[0,90,0,14,0]}],
  ['empty cut',{vertexCount:0,count:1,data:m,spatial:[NaN,NaN,NaN,NaN,0]}]
 ]);
 const camera={eye:[0,1400,0],fov:1.25,offsetX:.7,offsetY:-.3};
 e.aspect=16/9;
 assert.equal(e.campusCeiling(),112);
 const near=e.cameraNear(camera,{},100);
 assert.ok(near>200);
 assert.equal(e.cameraNear(camera,{},1600),near);
 const corner=Math.hypot(1,Math.tan(camera.fov/2)*e.aspect*1.7,Math.tan(camera.fov/2)*1.3);
 assert.ok(near*corner<camera.eye[1]-e.campusCeiling());
 assert.equal(e.cameraNear({...camera,eye:[0,103,0]}, {},100),1.2);
 assert.equal(e.cameraNear({...camera,depthNear:8},{},100),8);
 assert.equal(e.cameraNear(camera,{explode:15},100),1.2);
 e.buckets.get('tower').spatial[1]=800;
 e.invalidateBucketIndex();
 assert.equal(e.campusCeiling(),822);
});

test('panoramic and incomplete views retain a conservative near plane',()=>{
 const {e}=fixture(),camera={eye:[0,550,0],target:[10,525,20],fov:1.7,offsetX:1.4,offsetY:.6,up:[.7,.7,0]};
 e.aspect=6;
 const incomplete={count:1,vertexCount:3};
 e.buckets=new Map([['loading',incomplete]]);
 assert.equal(e.cameraNear(camera,{},32),.384);
 const m=new Float32Array(28);m[0]=m[5]=m[10]=m[15]=1;
 Object.assign(incomplete,{data:m,spatial:[0,25,0,20,0]});
 const near=e.cameraNear(camera,{},32),t=Math.tan(.85);
 assert.ok(near>.384&&near*Math.hypot(1,t*6*2.4,t*1.6)<550-96);
 incomplete.spatial[3]=NaN;
 e.invalidateBucketIndex();
 assert.equal(e.cameraNear(camera,{},32),.384);
});
