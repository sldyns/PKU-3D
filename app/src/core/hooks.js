(function(Y){
 'use strict';
 const Core=Y.YanyuanCore||(Y.YanyuanCore={});
 const config={
  gameBackgroundLoad:false,
  gameCrowd:false,
  gameAdaptive:false,
  gameRenderScale:1,
  gameDetailScale:1,
  gameQueueLimit:2,
  defaultDepth:undefined,
  cameraDepthNear:0,
  lazyPages:false,
  crowd:{
   supportsGameCrowd:true,
   deferredGamePose:true
  }
 };
 const waterClearHandlers=[];
 let pageResolver=null;
 let pageRecipe=null;
 let resolvedByManifest=new WeakMap();

 function configure(opts){
  if(!opts||typeof opts!=='object')return getConfig();
  if('gameBackgroundLoad'in opts)config.gameBackgroundLoad=!!opts.gameBackgroundLoad;
  if('gameCrowd'in opts)config.gameCrowd=!!opts.gameCrowd;
  if('gameAdaptive'in opts)config.gameAdaptive=!!opts.gameAdaptive;
  if('gameRenderScale'in opts&&Number.isFinite(opts.gameRenderScale))config.gameRenderScale=opts.gameRenderScale;
  if('gameDetailScale'in opts&&Number.isFinite(opts.gameDetailScale))config.gameDetailScale=opts.gameDetailScale;
  if('gameQueueLimit'in opts&&Number.isFinite(opts.gameQueueLimit))config.gameQueueLimit=Math.max(2,Math.min(4,opts.gameQueueLimit|0));
  if('defaultDepth'in opts)config.defaultDepth=opts.defaultDepth===undefined?undefined:!!opts.defaultDepth;
  if('cameraDepthNear'in opts&&Number.isFinite(opts.cameraDepthNear))config.cameraDepthNear=Math.max(0,opts.cameraDepthNear);
  if('lazyPages'in opts)config.lazyPages=!!opts.lazyPages;
  return getConfig();
 }

 function getConfig(){
  return{...config,crowd:{...config.crowd}};
 }

 function uploadSliceBudget(engine){
  return (engine?.gameBackgroundLoad||config.gameBackgroundLoad)?3:7;
 }

 function setPageRecipe(resolver,recipe){
  pageResolver=typeof resolver==='function'?resolver:null;
  pageRecipe=Array.isArray(recipe)?recipe.map(p=>Array.isArray(p)?p.slice():p):null;
  resolvedByManifest=new WeakMap();
 }

 function resolveScenePages(manifest){
  if(!pageResolver||!pageRecipe||!manifest?.buckets||!manifest?.meshes)return[];
  let resolved=resolvedByManifest.get(manifest);
  if(!resolved){
   resolved=pageResolver(manifest,pageRecipe.map(p=>Array.isArray(p)?p.slice():p));
   resolvedByManifest.set(manifest,resolved);
  }
  return resolved;
 }

 function clampCameraNear(near,camera){
  const minNear=Math.max(config.cameraDepthNear||0,camera?.depthNear||0);
  return Math.max(minNear,near);
 }

 function isAlumniBridgeLanding(f,p){
  if(!f?.properties||f.properties.pickId!==35||!p)return false;
  return (Math.abs(p[0]+414.986)<.6&&Math.abs(p[1]+144.656)<1.55)||
         (Math.abs(p[0]+437.481)<.6&&Math.abs(p[1]+144.867)<1.55);
 }

 function registerWaterClear(fn){
  if(typeof fn==='function'&&!waterClearHandlers.includes(fn))waterClearHandlers.push(fn);
 }

 function isWaterLandingClear(f,p,r,F,onBridge,footprintSamples){
  for(const fn of waterClearHandlers){
   const res=fn(f,p,r,F,onBridge,footprintSamples);
   if(typeof res==='boolean')return res;
  }
  if(!f?.properties||f.properties.kind!=='water')return false;
  const atAlumniLanding=isAlumniBridgeLanding(f,p);
  return (!onBridge(...p)&&!(atAlumniLanding&&!F.inside(p,f.geometry)))||
         !footprintSamples(p,r,(x,z)=>!F.inside([x,z],f.geometry)||onBridge(x,z));
 }

 function contextOptions(opts={}){
  const base={antialias:false,alpha:false,preserveDrawingBuffer:false,powerPreference:'high-performance'};
  const depth=opts&&opts.defaultDepth!==undefined?opts.defaultDepth:config.defaultDepth;
  if(depth!==undefined)base.depth=!!depth;
  return base;
 }

 function renderScale(engine){
  return engine?.gameRenderScale??config.gameRenderScale??1;
 }

 function detailHeight(engine,slot,fallbackHeight){
  const clientH=engine?.canvas?.clientHeight||fallbackHeight||1;
  if(!engine?.gameAdaptive)return clientH;
  const targetH=slot===3?(engine.reflectTarget?.h||clientH):(engine.canvas?.height||clientH);
  return Math.min(targetH,clientH)*(engine.gameDetailScale??config.gameDetailScale??1);
 }

 function canQueueFrame(engine,q){
  if(q.length<2)return true;
  const limit=engine?.gameQueueLimit||config.gameQueueLimit||2;
  if(q.length>=limit)return false;
  const maxAgeMs=limit===4?72:50;
  const ts=engine?.gameFenceTimes?.get(q[0])??-Infinity;
  return performance.now()-ts<maxAgeMs;
 }

 function captureSceneFence(engine,gl){
  const limit=engine?.gameQueueLimit||config.gameQueueLimit||2;
  return limit>2&&gl?.fenceSync?gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0):null;
 }

 function recordFenceTime(engine,fence){
  const limit=engine?.gameQueueLimit||config.gameQueueLimit||2;
  if(limit>2&&fence){
   (engine.gameFenceTimes||(engine.gameFenceTimes=new WeakMap())).set(fence,performance.now());
  }
 }

 function prepareGameShadows(engine,camera){
  engine?.people?.prepareGameShadows?.(engine.vp,camera?.eye);
 }

 const mirror={
  guardBand(store,fallback=0){return store?.guard||fallback;},
  beginFrame(engine){engine?.gameScenery?.mirror?.beginFrame?.();},
  canOverrideProbe(engine,state){return !engine?.gameScenery?.mirror||!!state?.distantDetail;},
  resolveShore(engine,camera,state,mainVisible){
   const m=engine?.gameScenery?.mirror;
   return m?.canReproject?.(camera,state,mainVisible)?m:null;
  },
  guardScale(shore){return shore?.guardBand?.()??.035;},
  needs(engine,camera,state){return engine?.gameScenery?.mirror?.needs?.(camera,state)!==false;},
  coverageStore(engine,shore){return shore?shore.coverage:(engine.waterCoverageStore||(engine.waterCoverageStore={}));},
  observe(engine,shore,use,camera,mainVisible){
   if(shore||!use)engine?.gameScenery?.mirror?.observe?.(camera,mainVisible);
  }
 };

 const crowd={
  enabled(host){return !!(host?.gameCrowd||config.gameCrowd);},
  supportsGameCrowd:true,
  deferredGamePose:true
 };

 Core.Hooks={
  configure,
  getConfig,
  uploadSliceBudget,
  setPageRecipe,
  resolveScenePages,
  clampCameraNear,
  isAlumniBridgeLanding,
  registerWaterClear,
  isWaterLandingClear,
  contextOptions,
  renderScale,
  detailHeight,
  canQueueFrame,
  captureSceneFence,
  recordFenceTime,
  prepareGameShadows,
  mirror,
  crowd
 };
})(YY);
