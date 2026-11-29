const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const engineSource=fs.readFileSync(path.join(root,'src/engine.js'),'utf8');

// Execute the maintained Engine; only driver completion and scheduling are fake.
function fixture({extension=true,failure=null,idle=false}={}){
 let now=0,timerId=0,lost=false,budget=8;
 const timers=new Map(),shaders=[],programs=[],queries=[];
 const context=vm.createContext({YY:{M:require(path.join(root,'src/math.js'))},
  performance:{now:()=>now},
  setTimeout(fn,delay){const id=++timerId;timers.set(id,{fn,at:now+delay});return id;},
  clearTimeout(id){timers.delete(id);}});
 if(idle){context.requestIdleCallback=fn=>context.setTimeout(()=>fn({timeRemaining:()=>budget}),1);context.cancelIdleCallback=context.clearTimeout;}
 vm.runInContext(engineSource,context);
 const gl={VERTEX_SHADER:1,FRAGMENT_SHADER:2,COMPILE_STATUS:3,LINK_STATUS:4,
  getExtension(name){assert.equal(name,'KHR_parallel_shader_compile');return extension?{COMPLETION_STATUS_KHR:5}:null;},
  isContextLost:()=>lost,ALREADY_SIGNALED:6,CONDITION_SATISFIED:7,TIMEOUT_EXPIRED:8,WAIT_FAILED:9,
  clientWaitSync(f,flags,timeout){assert.equal(flags,0);assert.equal(timeout,0);return f.status;},
  createShader(){const s={deleted:0};shaders.push(s);return s;},shaderSource(s,source){s.source=source;},compileShader(){},
  getShaderParameter(){queries.push('compile');if(extension)assert(programs.every(p=>p.complete));return failure!=='compile';},
  getShaderInfoLog:()=> 'compile failure',deleteShader(s){s.deleted++;},
  createProgram(){const p={complete:false,deleted:0};programs.push(p);return p;},attachShader(){},detachShader(){},linkProgram(){},
  getProgramParameter(p,key){if(key===5){queries.push('completion');return p.complete;}queries.push('link');if(extension)assert(p.complete,'link status queried only after completion');return !p.failed&&failure!=='link';},
  getProgramInfoLog:()=> 'link failure',deleteProgram(p){p.deleted++;},
  deleteVertexArray(){},deleteBuffer(){},deleteSync(){},deleteTexture(){}};
 const e=Object.assign(Object.create(context.YY.Engine.prototype),{gl,buckets:new Map(),visibilityCaches:new Map(),meshResources:[]});
 e.compilePrograms(true);
 return{e,shaders,programs,queries,timers,lose(){lost=true;},advance(ms=40){now+=ms;},budget(ms){budget=ms;},
  complete(){for(const p of programs)p.complete=true;},
  step(){assert.equal(timers.size,1,'one outstanding readiness timer');const [id,t]=[...timers][0];timers.delete(id);now=t.at;t.fn();},
  released(){assert.equal(timers.size,0);assert(shaders.every(s=>s.deleted===1),'stages released exactly once');assert(programs.every(p=>p.deleted===1),'programs released exactly once');}};
}

test('KHR wait is shared and yields until every program completes before checking status',async()=>{
 const f=fixture(),ready=f.e.waitForPrograms();let settled=false;ready.then(()=>settled=true);
 assert.equal(f.e.waitForPrograms(),ready);assert.deepEqual(f.queries,[]);
 f.step();await Promise.resolve();assert.equal(settled,false);assert(f.queries.every(q=>q==='completion'));
 for(const p of f.programs.slice(0,-1))p.complete=true;
 f.step();await Promise.resolve();assert.equal(settled,false);assert(f.queries.every(q=>q==='completion'));
 f.complete();f.step();await ready;
 assert.equal(f.queries.filter(q=>q==='compile').length,f.shaders.length);
 assert.equal(f.queries.filter(q=>q==='link').length,f.programs.length);
 const count=f.queries.length;await f.e.waitForPrograms();assert.equal(f.queries.length,count);
 f.e.dispose();f.e.dispose();f.released();
});

test('extension-free fallback still validates all shaders and programs',async()=>{
 const f=fixture({extension:false}),ready=f.e.waitForPrograms();f.step();await ready;
 assert(!f.queries.includes('completion'));assert.equal(f.queries.filter(q=>q==='compile').length,f.shaders.length);
 assert.equal(f.queries.filter(q=>q==='link').length,f.programs.length);f.e.dispose();f.released();
});

test('compile/link failure remains rejected on later waits and releases failed handles once',async()=>{
 for(const failure of ['compile','link']){
  const f=fixture({failure});f.complete();
  const rejected=assert.rejects(f.e.waitForPrograms(),new RegExp(failure+' failure'));f.step();await rejected;
  await assert.rejects(f.e.waitForPrograms(),new RegExp(failure+' failure'));
  assert.equal(f.e.materialPrograms,null);
  f.e.dispose();f.e.dispose();f.released();
 }
});

test('timeout persists until a fresh batch, which can validate successfully',async()=>{
 const f=fixture();const rejected=assert.rejects(f.e.waitForPrograms({timeoutMs:1,pollMs:1}),/timed out/);
 f.step();f.step();await rejected;await assert.rejects(f.e.waitForPrograms(),/timed out/);
 assert(f.queries.every(q=>q==='completion'),'timeout never forces blocking validation');
 f.e.compilePrograms(true);f.complete();const ready=f.e.waitForPrograms();f.step();await ready;
 f.e.dispose();f.released();
});

test('disposal, context loss and stage cancellation terminate waits without duplicate releases',async()=>{
 for(const cause of ['dispose','context loss','stage release']){
  const f=fixture(),rejected=assert.rejects(f.e.waitForPrograms(),{name:'AbortError'});
  if(cause==='dispose')f.e.dispose();
  else if(cause==='stage release')f.e.releaseProgramStages();
  else{f.lose();f.step();}
  await rejected;await assert.rejects(f.e.waitForPrograms(),{name:'AbortError'});
  assert.deepEqual(f.queries,[],'cancel before driver status queries');
  f.e.dispose();f.e.dispose();f.released();
 }
});

const materials=[2,3,5,7,9,10,14,15,17,18,19,20,22,24,26,27,28,29,30,34,37,40,41];
async function readyCore(options){
 const f=fixture(options);assert.equal(f.programs.length,18);assert.equal(f.e.materialPrograms,null);
 f.complete();const ready=f.e.waitForPrograms();f.step();await ready;
 Object.assign(f.e,{state:{primaryDepth:true,distantDetail:false},waterLevel:4,camera:{eye:[0,185,0]}});
 return f;
}
function present(f,status){
 const fence={status};f.e.frameFences=[fence];f.e.materialFrameFence=fence;f.e.frameAvailable();
}
function frame(f){
 f.advance();f.e.frameAvailable();if(f.timers.size)f.step();
}

test('first GPU fence, live camera and idle budget gate one optional link per visible frame',async()=>{
 for(const status of [6,7]){
  const f=await readyCore({idle:true}),e=f.e;
  present(f,e.gl.TIMEOUT_EXPIRED);assert.equal(f.timers.size,0);
  e.frameFences[0].status=e.gl.WAIT_FAILED;e.frameAvailable();assert.equal(f.timers.size,0);
  present(f,status);assert.equal(f.timers.size,1);
  f.budget(.5);f.step();assert.equal(f.programs.length,18);
  f.budget(8);frame(f);assert.equal(f.programs.length,19);
  assert.equal(f.shaders.filter(s=>s.deleted!==1).length,0);
  const checked=f.queries.filter(x=>x==='link').length;
  frame(f);assert.equal(f.programs.length,19);assert.equal(f.queries.filter(x=>x==='link').length,checked);
  f.complete();f.advance();e.frameAvailable();e.frameAvailable();assert.equal(f.timers.size,1);
  e.camera.eye[1]=184;f.step();const q=f.queries.length;
  for(let i=0;i<100;i++)frame(f);
  assert.equal(f.queries.length,q);assert.equal(f.timers.size,0);assert.equal(f.programs.length,19);
  f.advance(61000);f.programs.at(-1).complete=false;
  e.camera.eye[1]=185;frame(f);assert(!e.materialWarmupFailed,'an inactive minute cannot time out a live link');
  const resumed=f.queries.length;
  for(const [key,value] of [['firstPerson',true],['isolate',1],['selected',17],['explode',1],['primaryDepth',false]]){
   const prior=e.state[key];e.state[key]=value;frame(f);assert.equal(f.queries.length,resumed);e.state[key]=prior;
  }
  for(let i=1;i<=materials.length;i++){
   f.complete();frame(f);assert.equal(f.programs.length,18+Math.min(materials.length,i+1));
   if(i<materials.length)assert.equal(e.materialPrograms,null,'the final table is published when the whole set completes');
  }
  assert.deepEqual(Array.from(e.materialPrograms.keys()),materials);assert.equal(e.materialWarmup,null);
  const after=f.queries.length;for(let i=0;i<100;i++)frame(f);
  assert.equal(f.queries.length,after);assert.equal(f.timers.size,0);assert(e.programsReady);
  e.dispose();e.dispose();f.released();
 }
});
test('without parallel compilation a high view stays on the already linked shared renderer',async()=>{
 const f=await readyCore({extension:false});present(f,f.e.gl.ALREADY_SIGNALED);
 for(let i=0;i<100;i++)frame(f);
 assert.equal(f.timers.size,0);assert.equal(f.programs.length,18);assert.equal(f.e.materialPrograms,null);
 f.e.dispose();f.released();
});
test('pending and staged optional programs retire once on failure, timeout, loss, disposal or recompilation',async()=>{
 for(const cause of ['failed link','failed submission','timeout','dispose','recompile','loss']){
  const f=await readyCore(),e=f.e;present(f,e.gl.CONDITION_SATISFIED);f.step();f.complete();frame(f);
  assert.equal(e.materialWarmup.staged.size,1);
  const handles=f.programs.slice(18);
  if(cause==='failed link'){f.complete();handles.at(-1).failed=true;frame(f);}
  if(cause==='failed submission'){f.complete();e.createMaterialProgram=()=>{throw Error('driver allocation');};frame(f);}
  if(cause==='timeout'){for(let i=0;i<1875;i++)frame(f);}
  if(cause==='loss'){f.lose();frame(f);assert.equal(f.timers.size,0);e.dispose();}
  if(cause==='recompile'||cause==='dispose'){
   f.advance();e.frameAvailable();assert.equal(f.timers.size,1);
   if(cause==='recompile'){e.compilePrograms(true);f.complete();const ready=e.waitForPrograms();f.step();await ready;}
   else e.dispose();
  }
  if(['failed link','failed submission','timeout'].includes(cause)){
   assert(e.programsReady);assert.equal(e.programError,null);assert(e.materialWarmupFailed);
   for(let i=0;i<50;i++)frame(f);
   assert.equal(f.programs.length,20);assert.equal(f.timers.size,0);
  }
  assert.equal(e.materialPrograms,null);assert(handles.every(p=>p.deleted===1));
  e.dispose();e.dispose();f.released();
 }
});

test('summer foliage starts after the first completed frame, verifies the link, and releases once',async()=>{
 for(const cause of ['completed','failed','lost during link','recompile after link']){
  const f=await readyCore(),e=f.e;
  Object.assign(e,{qualityPreset:'high',hdr:true});
  Object.assign(e.state,{season:1,weather:0});
  assert.equal(e.summerFoliage,null);assert.equal(f.programs.length,18);
  present(f,e.gl.CONDITION_SATISFIED);f.step();
  const leaf=f.programs.at(-1);
  assert.equal(f.programs.length,19);assert.equal(e.summerFoliage,null);
  const fragment=f.shaders.at(-1).source;
  for(const literal of ['const float uSelected=0.','const float uIsolate=0.','const float uSeason=1.',
                        'const float uWeather=0.','const int uPass=0;','const float uHDR=1.'])assert(fragment.includes(literal));
  assert(fragment.includes('vegetation46Visible(vMat,vUV,uSeason)'));
  if(cause==='lost during link'){f.lose();frame(f);assert.equal(e.summerFoliage,null);}
  else{
   frame(f);assert.equal(e.summerFoliage,null);
   leaf.complete=true;leaf.failed=cause==='failed';frame(f);
   if(leaf.failed){
    assert.equal(e.summerFoliage,null);assert.equal(e.summerFoliageFailed,true);
    assert.equal(leaf.deleted,1);frame(f);f.complete();frame(f);
    assert(e.materialWarmup.staged.has(materials[0]),'failed foliage does not prevent ordinary material warmup');
   }else{
    assert.equal(e.summerFoliage.p,leaf);assert.equal(leaf.deleted,0);
    assert.equal(f.programs.length,20,'only one link in flight at a time');
    if(cause==='recompile after link'){
     e.compilePrograms(true);assert.equal(leaf.deleted,1);assert.equal(e.summerFoliage,null);
     f.complete();const ready=e.waitForPrograms();f.step();await ready;
    }
   }
  }
  e.dispose();e.dispose();f.released();
 }
});
test('a later change into clear summer warms one leaf after all ordinary programs are active',async()=>{
 const f=await readyCore(),e=f.e;Object.assign(e,{qualityPreset:'high',hdr:true});
 Object.assign(e.state,{season:3,weather:0});present(f,e.gl.CONDITION_SATISFIED);f.step();
 for(let i=0;i<materials.length;i++){f.complete();frame(f);}
 const published=e.materialPrograms;assert.equal(published.size,materials.length);assert.equal(e.summerFoliage,null);
 e.state.season=1;e.state.weather=2;frame(f);assert.equal(e.materialWarmup,null);
 e.state.weather=0;frame(f);assert(e.materialWarmup.pending);const leaf=e.materialWarmup.pending;
 f.complete();frame(f);assert.equal(e.summerFoliage,leaf);assert.equal(e.materialPrograms,published);assert.equal(e.materialWarmup,null);
 e.dispose();f.released();
});
