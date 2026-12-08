const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),c=vm.createContext({YY:{M:require(path.join(root,'src/math.js'))},performance,setTimeout,clearTimeout});
for(const file of ['visibility.js','engine.js'])vm.runInContext(fs.readFileSync(path.join(root,'src',file),'utf8'),c);
const programNames=['main','glass','membrane','ceramic','distantCeramic','foliage','stone','mapped','ground','water','primaryStone','primaryMapped','primaryGround','primaryOpaque','shadow','skyProg','particles','post'];
function compiler(failCompile=0,failLink=0){let shaderId=0,programId=0;const shaders=[],programs=[],events=[];
 const gl={getExtension(){return null;},isContextLost(){return false;},VERTEX_SHADER:1,FRAGMENT_SHADER:2,COMPILE_STATUS:3,LINK_STATUS:4,
 createShader(type){const x={id:++shaderId,type,deleted:0};shaders.push(x);return x;},shaderSource(s,src){s.source=src;},compileShader(){events.push('compile');},getShaderParameter(s){events.push('shader-status');return s.id!==failCompile;},getShaderInfoLog(){return 'compile failure';},deleteShader(s){s.deleted++;},
 createProgram(){const p={id:++programId,deleted:0,attached:new Set()};programs.push(p);return p;},attachShader(p,s){p.attached.add(s);},detachShader(p,s){assert.equal(p.deleted,0,'detach before deleting the program');p.attached.delete(s);},linkProgram(){events.push('link');},getProgramParameter(p){events.push('program-status');return p.id!==failLink;},getProgramInfoLog(){return 'link failure';},deleteProgram(p){assert.equal(p.attached.size,0);p.deleted++;}};
 const e=Object.create(c.YY.Engine.prototype);e.gl=gl;return{e,shaders,programs,events};
}
test('initial programs share identical stages, then release every temporary shader exactly once',()=>{
 const {e,shaders,programs}=compiler();e.compilePrograms();
 assert.equal(e.materialPrograms,null);
 assert.deepEqual(programNames.map(name=>e[name].p),programs);
 const vertices=6,fragments=programNames.length;
 assert.equal(shaders.length,vertices+fragments);assert.equal(e.shaderCache,null);assert.ok(e.membrane);
 // The two mixed colour programs share one additional paving vertex stage.
 // Removing that single projection recovers the original shared shadow stage.
 const course=' if(iMeta.x==7.&&iMeta.y==0.&&aUV.y>2048.)vSurfaceUV=aUV-vec2(0.,4096.);\n';
 const projection=shaders.filter(s=>s.type===e.gl.VERTEX_SHADER&&s.source.includes(course));
 assert.equal(projection.length,1);
 assert.ok(shaders.some(s=>s.type===e.gl.VERTEX_SHADER&&s.source===projection[0].source.replace(course,'')));
 assert.equal(shaders.filter(s=>s.type===e.gl.VERTEX_SHADER).length,vertices);assert.equal(shaders.filter(s=>s.type===e.gl.FRAGMENT_SHADER).length,fragments);
 assert.equal(new Set(shaders.map(s=>s.type+'\0'+s.source)).size,shaders.length);
 assert.ok(shaders.every(s=>s.deleted===1));assert.ok(programs.every(p=>!p.deleted&&!p.attached.size));
 e.program('dynamic vertex','dynamic fragment');assert.equal(shaders.length,vertices+fragments+2);assert.ok(shaders.every(s=>s.deleted===1));
});
test('compile and link failures release partial programs and shared stages without invalid detach calls',()=>{
 for(const [compile,link]of [[3,0],[0,3]]){const {e,shaders,programs}=compiler(compile,link);assert.throws(()=>e.compilePrograms(),/failure/);assert.equal(e.shaderCache,null);assert.ok(shaders.every(s=>s.deleted===1));assert.ok(programs.every(p=>p.deleted===1));}
});
test('instance metadata can compile before mesh upload, but readiness still requires every GPU buffer',async()=>{
 const e=Object.create(c.YY.Engine.prototype),b={count:1,detailWidth:0,resource:{vertexCount:3,indexType:'uint16',vertexBuffer:null,indexBuffer:null}};
 e.buckets=new Map([['mesh',b]]);e.visibilityCaches=new Map();e.gl={bindVertexArray(){}};
 let compiled=0;const original=e.compileBucket;e.compileBucket=function(bucket){compiled++;return original.call(this,bucket);};
 const data=new Float32Array(28),spatial=new Float32Array([0,1,0,2,1]);for(const i of [0,5,10,15])data[i]=1;data[20]=18;data[21]=123;
 e.preparedInstances({key:'mesh'},data,spatial);assert.equal(compiled,1);assert.equal(b.uniformId,123);
 await assert.rejects(()=>e.finishPrepared(async()=>{}),/Incomplete prepared scene bucket/);
 b.resource.vertexBuffer={};b.resource.indexBuffer={};await e.finishPrepared(async()=>{});assert.equal(compiled,1);assert.equal(b.data,data);assert.equal(b.spatial,spatial);
 assert.throws(()=>e.preparedInstances({key:'mesh'},new Float32Array(1),spatial),/Incomplete/);assert.equal(b.data,data);
 e.disposed=true;assert.throws(()=>e.preparedInstances({key:'mesh'},data,spatial),/interrupted/);
});
function resources(Y){const source=fs.readFileSync(path.join(root,'src/app-v29.js'),'utf8').match(/async function loadRenderResources\(next,onProgress,prepared\)\{[\s\S]*?\n\}/)[0];const run=new Function('Y',source+';return loadRenderResources;')(Y);return(next,...args)=>{next.loadScan1119??=async()=>{};next.waitForPrograms??=async()=>{};return run(next,...args);};}
function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return{promise,resolve,reject};}
test('all four startup branches gate readiness and settle before failure cleanup',async()=>{
 for(const failed of [null,'texture','scene','scan','programs']){
  const jobs={texture:deferred(),scene:deferred(),scan:deferred(),programs:deferred()},error=new Error(failed||'unused'),events=[];
  const load=resources({SCENE_PACKAGE46:{},SceneCache46:{load:()=>jobs.scene.promise}});
  let settled=false;
  const ready=load({loadMaterials:()=>jobs.texture.promise,loadScan1119:()=>jobs.scan.promise,waitForPrograms(){events.push('program-wait');return jobs.programs.promise;}});
  const checked=ready.then(()=>{settled=true;assert.equal(failed,null);},e=>{settled=true;assert.equal(e,error);});
  if(failed)jobs[failed].reject(error);
  const pending=Object.keys(jobs).filter(k=>k!==failed);
  for(const name of pending.slice(0,-1))jobs[name].resolve({});
  await new Promise(resolve=>setImmediate(resolve));assert.equal(settled,false);assert.deepEqual(events,['program-wait']);
  jobs[pending.at(-1)].resolve({});await checked;assert.deepEqual(events,['program-wait']);
 }
});
test('texture and scene startup overlap, with readiness waiting for both',async()=>{
 const texture=deferred(),scene=deferred(),calls=[],expected={registry:new Map()};
 const load=resources({SCENE_PACKAGE46:{},SceneCache46:{load(){calls.push('scene');return scene.promise;}}});
 let settled=false;const ready=load({loadMaterials(){calls.push('texture');return texture.promise;}}).then(x=>{settled=true;return x;});
 await Promise.resolve();assert.deepEqual(calls,['texture','scene']);scene.resolve(expected);await Promise.resolve();assert.equal(settled,false);
 texture.resolve();assert.equal(await ready,expected);
});
test('failed startup waits for the other upload before allowing disposal',async()=>{
 for(const failed of ['texture','scene']){
  const texture=deferred(),scene=deferred(),error=new Error(failed);let settled=false;
  const load=resources({SCENE_PACKAGE46:{},SceneCache46:{load:()=>scene.promise}}),ready=load({loadMaterials:()=>texture.promise});
  const checked=ready.catch(e=>{settled=true;assert.equal(e,error);});
  ({texture,scene})[failed].reject(error);await Promise.resolve();await Promise.resolve();assert.equal(settled,false);
  ({texture,scene})[failed==='texture'?'scene':'texture'].resolve({});await checked;assert.equal(settled,true);
 }
});
test('uncached scene construction remains available and propagates errors',async()=>{
 const expected={},load=resources({createMetricCampus:()=>expected});assert.equal(await load({loadMaterials:async()=>{}}),expected);
 const fail=resources({createMetricCampus(){throw new Error('scene failure');}});await assert.rejects(fail({loadMaterials:async()=>{}}),/scene failure/);
});

test('initial program batch submits every link before synchronizing shader status',()=>{
 const {e,events}=compiler();e.compilePrograms();assert.equal(events.filter(x=>x==='link').length,programNames.length);
 assert.ok(events.lastIndexOf('link')<events.indexOf('shader-status'));
 assert.ok(events.lastIndexOf('shader-status')<events.indexOf('program-status'));assert.equal(e.programBatch,null);
});

test('renderer construction failure opens the shared place in plan mode and releases its decoders',async()=>{
 const appSource=fs.readFileSync(path.join(root,'src/app-v29.js'),'utf8'),text=appSource.match(/async function init\(recover=false\)\{[\s\S]*?\n\}/)[0],events=[],rootNode={dataset:{}};
 const Y={SCENE_PACKAGE46:{},SceneCache46:{warmup(){events.push('warmup');return{dispose(){events.push('dispose');}};}},Engine:class{constructor(){events.push('engine');throw Error('GPU initialization failed');}}};
 vm.runInNewContext(fs.readFileSync(path.join(root,'src/place-history.js'),'utf8'),{YY:Y,URL,URLSearchParams});
 const browser={location:new URL('https://campus.example/?place=184'),addEventListener:type=>events.push(type)};
 Y.placeAddress=Y.PlaceHistory.create(browser,(params,initial)=>{
  assert.equal(rootNode.dataset.ready,'plan-only');assert.equal(initial,true);
  events.push('restore '+params.get('place'));
 });
 const helperStart=appSource.indexOf('/* Time-based orbit transitions.'),helperEnd=appSource.indexOf('/* Campus viewer */',helperStart);assert(helperStart>=0&&helperEnd>helperStart);
 const panelFunctions=['panelLayoutOffset','finishPanelOffset'].map(name=>{const line=appSource.split('\n').find(s=>s.startsWith('function '+name+'('));assert(line);return line;}).join('\n');
 rootNode.classList={contains:()=>true};
 const run=new Function('Y','root','events',`let renderGeneration=0,ready=false;const YY={},qualityPreset='high',innerWidth=1440,canvas={},console={error(){}},$=()=>({hidden:true}),changeMode=mode=>events.push(mode);${appSource.slice(helperStart,helperEnd)};${panelFunctions};const panelOffset=new YY.PanelOffset(panelLayoutOffset());${text};return init(true);`);
 await run(Y,rootNode,events);assert.deepEqual(events,['warmup','engine','plan','popstate','restore 184','dispose']);assert.equal(rootNode.dataset.ready,'plan-only');
});

test('deferred compilation issues links without blocking status queries and validates once',()=>{
 const {e,events,shaders}=compiler();e.compilePrograms(true);
 assert.equal(events.filter(x=>x==='link').length,programNames.length);assert.equal(events.includes('shader-status'),false);
 assert.ok(shaders.every(s=>s.deleted===0));e.finishPrograms();e.finishPrograms();
 assert.equal(events.filter(x=>x==='program-status').length,programNames.length);assert.ok(shaders.every(s=>s.deleted===1));
});
test('deferred shader failures cannot pass readiness and cancelled stages release once',async()=>{
 for(const [compile,link]of [[3,0],[0,3]]){
  const {e,shaders,programs}=compiler(compile,link);e.compilePrograms(true);
  const load=resources({createMetricCampus:()=>({})});e.loadMaterials=async()=>{};e.loadScan1119=async()=>{};
  await assert.rejects(load(e),/failure/);assert.ok(shaders.every(s=>s.deleted===1));assert.ok(programs.every(p=>p.deleted===1));
 }
 const {e,shaders,events}=compiler();e.compilePrograms(true);e.disposed=true;e.releaseProgramStages();e.releaseProgramStages();
 assert.ok(shaders.every(s=>s.deleted===1));assert.throws(()=>e.finishPrograms(),/interrupted/);assert.equal(events.includes('shader-status'),false);
});
test('program readiness overlaps uploads but every completion order gates scene publication',async()=>{
 for(const last of ['texture','scene','programs']){
  const jobs={texture:deferred(),scene:deferred(),programs:deferred()},events=[],expected={};let settled=false;
  const load=resources({SCENE_PACKAGE46:{},SceneCache46:{load(){events.push('scene');return jobs.scene.promise;}}});
  const ready=load({loadMaterials(){events.push('texture');return jobs.texture.promise;},waitForPrograms(){events.push('program-wait');return jobs.programs.promise;}}).then(value=>{settled=true;return value;});
  await Promise.resolve();assert.deepEqual(events,['texture','program-wait','scene']);
  for(const name of Object.keys(jobs))if(name!==last)jobs[name].resolve(expected);
  await new Promise(resolve=>setImmediate(resolve));assert.equal(settled,false,last+' still gates readiness');
  jobs[last].resolve(expected);assert.equal(await ready,expected);assert.equal(settled,true);
 }
});

test('a context recovery applies the walking bookmark on the first published scene only',async()=>{
 const app=fs.readFileSync(path.join(root,'src/app-v29.js'),'utf8');
 const init=app.match(/async function init\(recover=false\)\{[\s\S]*?\n\}/)[0];
 const visits=[],noop=()=>{},context=vm.createContext({
  Y:{Engine:class{resize(){}compilePrograms(){}dispose(){}},Pedestrians46:{create:()=>({})}},
  document:{getElementById:()=>null},root:{dataset:{}},state:{},window:{},D:{features:[]},canvas:{},campus:undefined,
  qualityPreset:'high',innerWidth:864,innerHeight:678,renderGeneration:0,frameRequest:0,
  orbit:{},planView:{},developmentReferences:false,URLSearchParams,
  location:{search:'?place=195&walk=inscription'},by:new Map([[195,{properties:{kind:'building',pickId:195}}]]),selected:0,
  openPlaceWalk:(_id,visit)=>visits.push(visit),
  select:id=>visits.push(id),landmarkApproach:(id,close)=>({id,close}),
  enterFirstPerson:(_,p)=>visits.push(p.close?'inscription':'stairs'),
  finishPanelOffset:noop,syncHighCPUControl:noop,fitRegion:noop,changeMode:noop,
  loadRenderResources:async()=>({trees:[]}),cancelAnimationFrame:noop,requestAnimationFrame:noop,
  tick:noop,$:()=>({}),console:{error:e=>{throw e}}
 });
 vm.runInContext(app.slice(app.indexOf('function restorePlaceAddress('),app.indexOf('Y.placeAddress=Y.PlaceHistory.create(')),context);
 context.Y.placeAddress={start:()=>context.restorePlaceAddress(new URLSearchParams(context.location.search),true)};
 vm.runInContext(init,context);
 await context.init(true);
 assert.equal(context.root.dataset.ready,'true');
 assert.deepEqual(visits,[195,'inscription']);
 assert.equal(context.window.Yanyuan.version,'development');
 await context.init(true);
 assert.deepEqual(visits,[195,'inscription']);
});

const walkLoaderSource=fs.readFileSync(path.join(root,'src/walk-support.js'),'utf8');
function walkingPacketHarness(protocol,gzip,options={}){
 const {createHash,webcrypto}=require('node:crypto');
 const packet=JSON.stringify({version:2,tiles:[[7,{indexCount:12}]]});
 const YY={walkSupportFiles:{gzip:'test.json.gz',script:'test.js',sha256:createHash('sha256').update(packet).digest('hex')},
  CampusTerrain:{registerDecks(value){results.push(JSON.stringify(value));}}};
 const requests=[],results=[],scripts=[];
 const env=vm.createContext({YY,URL,crypto:webcrypto,DecompressionStream,TextDecoder,Uint8Array,Response,
  location:{protocol},fetch:async url=>{requests.push(String(url));return new Response(gzip(packet));},
  document:{baseURI:'file:///index.html',currentScript:{src:protocol+'//campus.example/assets/app.js'},
   createElement:()=>({remove(){}}),head:{append(s){scripts.push(s.src);if(options.failOnce&&scripts.length===1)s.onerror();else{YY.walkSupportPacket=JSON.parse(packet);s.onload();}}}}});
 vm.runInContext(walkLoaderSource,env);
 return {YY,packet,results,requests,scripts};
}
test('HTTP navigation support verifies the original bytes, shares pending reads and survives renderer recovery',async()=>{
 const {gzipSync}=require('node:zlib'),h=walkingPacketHarness('https:',gzipSync);
 const first=h.YY.loadWalkSupport();assert.equal(first,h.YY.loadWalkSupport());await first;await h.YY.loadWalkSupport();
 assert.deepEqual(h.results,[h.packet]);assert.deepEqual(h.requests,['https://campus.example/assets/test.json.gz']);assert.deepEqual(h.scripts,[]);
});
test('a different compressed packet uses the original walking file before enabling navigation',async()=>{
 const {gzipSync}=require('node:zlib'),h=walkingPacketHarness('http:',()=>gzipSync('{"version":2,"tiles":[]}'));
 await h.YY.loadWalkSupport();assert.deepEqual(h.results,[h.packet]);assert.equal(h.scripts.length,1);assert.equal(h.YY.walkSupportPacket,undefined);
});
test('file-origin walking uses the local script, can retry and never requests the network',async()=>{
 const h=walkingPacketHarness('file:',()=>{throw Error('Unexpected network read');},{failOnce:true});
 await assert.rejects(h.YY.loadWalkSupport(),/unavailable/);assert.deepEqual(h.results,[]);
 await h.YY.loadWalkSupport();assert.deepEqual(h.results,[h.packet]);assert.deepEqual(h.requests,[]);assert.equal(h.scripts.length,2);
});
test('prepared rendering overlaps the walk packet and waits for it before exposing the finished scene',async()=>{
 const gate=deferred(),scene={registry:new Map()};let started=false,ready=false;
 const load=resources({loadWalkSupport:()=>gate.promise,SCENE_PACKAGE46:{},SceneCache46:{load(){started=true;return scene;}}});
 const finished=load({loadMaterials:async()=>{}}).then(value=>{ready=true;return value});
 await Promise.resolve();assert.equal(started,true);assert.equal(ready,false);gate.resolve();assert.equal(await finished,scene);
});
test('procedural construction receives the registered walking surfaces before it creates the campus',async()=>{
 const gate=deferred();let called=false;const load=resources({loadWalkSupport:()=>gate.promise,createMetricCampus(){called=true;return 42;}});
 const finished=load({loadMaterials:async()=>{}});await Promise.resolve();assert.equal(called,false);
 gate.resolve();assert.equal(await finished,42);
});
