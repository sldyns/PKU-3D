'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const engineFile=process.env.PKU_ENGINE_SOURCE||path.resolve(__dirname,'../src/engine.js');
// The sky fixture uses an identity VP, whose inverse is itself. Geometry,
// lighting and uniform-value caching are outside this texture-state test.
const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const context=vm.createContext({YY:{M:{inverse:m=>m}},clearTimeout});
vm.runInContext(fs.readFileSync(engineFile,'utf8'),context,{filename:engineFile});
const P=context.YY.Engine.prototype;
const samplerNames=['uShadowMap','uReflectionMap','uAtlas','uMaterials','uShoreDistance','uScan1119'];
const programNames=['main','ceramic','foliage','stone','mapped','ground','glass','membrane','shadow','skyProg'];
function fixture({transparent=true}={}){
 const gl={TEXTURE0:33984,TEXTURE_2D:3553,TEXTURE_2D_ARRAY:35866,TRIANGLES:4,
  active:33991,bindings:new Map(),calls:[],draws:[],program:null,vao:null,serial:0,
  activeTexture(unit){this.active=unit;this.calls.push(['active',unit]);},
  bindTexture(target,texture){this.bindings.set(this.active+':'+target,texture??null);this.calls.push(['bind',this.active,target,texture]);},
  getUniformLocation(p,name){return{p,name};},
  uniform1i(location,unit){location.p.units[location.name]=unit;this.calls.push(['uniform',location.p.name,location.name,unit]);},
  useProgram(p){this.program=p;},bindVertexArray(v){this.vao=v;},
  snapshot(){return{active:this.active,bindings:new Map(this.bindings),program:this.program?.name,vao:this.vao};},
  drawArraysInstanced(...args){this.draws.push({kind:'surface',args,...this.snapshot()});},
  drawArrays(...args){this.draws.push({kind:'sky',args,...this.snapshot()});},
  createTexture(){return{name:'published-'+ ++this.serial};}
 };
 for(const name of ['enable','disable','blendFunc','depthMask','texImage2D','pixelStorei','generateMipmap','texParameteri'])gl[name]=()=>{};
 const e=Object.assign(Object.create(P),{gl,stats:{},state:{season:1,specializedFoliage:false,specializedOrdinary:false,specializedGround:false,skyAfterOpaque:false},shadowTarget:{tex:{name:'shadow'}},reflectTarget:{tex:{name:'reflection'}},dummy:{name:'dummy'},atlas:{name:'atlas'},materials:{name:'materials'},shoreTexture:{name:'shore'},scan1119:{name:'scan'},emptyVAO:{name:'sky-vao'},people:null,lighting:{solar:[0,1,0],day:1},
  uniform(){},stateUniforms(p){gl.useProgram(p.p);}});
 for(const name of programNames)e[name]={p:{name,units:{}},u:{}};
 const mats=transparent?[9,25,44,47,44]:[9,25];
 const plan={drawItems:mats.map((mat,i)=>({b:{uniformMaterial:mat,vertexCount:3,resource:{}},record:{count:1,vao:{name:'vao-'+i}}})),drawClearStart:2,submitted:mats.length,triangles:mats.length,culled:0};
 e.visibleScene=()=>plan;
 const requests=[];e.sampler=function(...args){requests.push(args.slice(0,4));return P.sampler.apply(this,args);};
 return{e,gl,requests,draw(pass=0){e.draw(e.main,identity,[0,0,1],pass);}};
}
function binds(gl){return gl.calls.filter(c=>c[0]==='bind');}
function expectedBindings(e,pass=0){return[e.shadowTarget.tex,pass===3?e.dummy:e.reflectTarget.tex,e.atlas||e.dummy,e.materials||e.dummy,e.shoreTexture,e.scan1119];}
function assertSurfaceState(f,pass=0){
 const expected=expectedBindings(f.e,pass),draws=f.gl.draws.filter(d=>d.kind==='surface');assert(draws.length>0);
 for(const draw of draws){assert.equal(draw.active,f.gl.TEXTURE0+5,'original last requested active unit');
  for(let unit=0;unit<expected.length;unit++){const target=unit===3||unit===5?f.gl.TEXTURE_2D_ARRAY:f.gl.TEXTURE_2D;assert.equal(draw.bindings.get((f.gl.TEXTURE0+unit)+':'+target),expected[unit],draw.program+' unit '+unit);}
 }
}
function pollute(f){const {gl}=f;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,{name:'external-2d'});gl.activeTexture(gl.TEXTURE0+5);gl.bindTexture(gl.TEXTURE_2D_ARRAY,{name:'external-array'});gl.activeTexture(gl.TEXTURE0+7);}

test('first null or undefined binding is emitted; repeated binding still initializes each program sampler',()=>{
 for(const texture of [null,undefined]){
  const {e,gl}=fixture(),state=[];e.sampler(e.main,'uAtlas',2,texture,state);e.sampler(e.glass,'uAtlas',2,texture,state);
  assert.equal(binds(gl).length,1);assert.equal(binds(gl)[0][3],texture);
  assert.equal(e.main.p.units.uAtlas,2);assert.equal(e.glass.p.units.uAtlas,2);
  assert.equal(gl.calls.filter(c=>c[0]==='uniform').length,2);assert.equal(gl.active,gl.TEXTURE0+2);
 }
});

test('unit, target and texture object identity determine binding; targets on one unit remain independent',()=>{
 const {e,gl}=fixture(),state=[],a={name:'a'},b={name:'b'};
 e.sampler(e.main,'uAtlas',0,a,state);e.sampler(e.main,'uAtlas',0,b,state);e.sampler(e.main,'uMaterials',0,a,state);e.sampler(e.main,'uAtlas',1,b,state);e.sampler(e.main,'uAtlas',0,b,state);
 assert.equal(gl.bindings.get(gl.TEXTURE0+':'+gl.TEXTURE_2D),b);assert.equal(gl.bindings.get(gl.TEXTURE0+':'+gl.TEXTURE_2D_ARRAY),a);
 assert.equal(gl.bindings.get((gl.TEXTURE0+1)+':'+gl.TEXTURE_2D),b);assert.equal(gl.active,gl.TEXTURE0);
 assert.equal(e.main.p.units.uAtlas,0);assert.equal(e.main.p.units.uMaterials,0);
 assert(binds(gl).some(c=>c[1]===gl.TEXTURE0&&c[2]===gl.TEXTURE_2D&&c[3]===b));
 const before=binds(gl).length;e.sampler(e.main,'uAtlas',0,b,state);assert.equal(binds(gl).length,before);
});

test('real draw skips repeated bindings across programs and preserves all six sampler uniforms and draw states',()=>{
 const f=fixture();f.draw();assertSurfaceState(f);assert.equal(f.gl.draws.filter(d=>d.kind==='surface').length,5);
 assert(binds(f.gl).length<f.requests.length,'repeated sampler requests must remove actual GL binds');
 for(const name of ['main','ceramic','glass','membrane'])assert.deepEqual(f.e[name].p.units,Object.fromEntries(samplerNames.map((n,i)=>[n,i])));
 assert.equal(f.gl.active,f.gl.TEXTURE0+5);
});

test('people and sky callbacks can mutate GL directly; transparent draws rebuild the binding snapshot',()=>{
 for(const boundary of ['people','sky','both']){
  const f=fixture();let peopleCalls=0,skyCalls=0;
  if(boundary!=='sky')f.e.people={draw(){peopleCalls++;pollute(f);const before=binds(f.gl).length;f.e.sampler(f.e.main,'uAtlas',2,f.e.atlas);assert.equal(binds(f.gl).length,before+1,'four-argument callback sampler remains uncached');}};
  if(boundary!=='people'){f.e.state.skyAfterOpaque=true;f.e.sky=function(...args){skyCalls++;pollute(f);return P.sky.apply(this,args);};}
  f.draw();assertSurfaceState(f);assert.equal(peopleCalls,boundary==='sky'?0:1);assert.equal(skyCalls,boundary==='people'?0:1);
  assert.equal(f.gl.active,f.gl.TEXTURE0+5);
 }
});

test('end-of-opaque callback preserves its final active unit; the next draw starts with fresh state',()=>{
 const f=fixture({transparent:false});let calls=0;f.e.people={draw(){calls++;pollute(f);}};
 f.draw();assertSurfaceState(f);assert.equal(calls,1);assert.equal(f.gl.active,f.gl.TEXTURE0+7);
 f.e.people=null;f.gl.draws=[];f.gl.calls=[];f.draw();assertSurfaceState(f);assert.equal(binds(f.gl).length,6);assert.equal(f.gl.active,f.gl.TEXTURE0+5);
});

test('resource publication between draws cannot leave a stale sampler binding',()=>{
 const f=fixture();f.draw();f.gl.activeTexture(f.gl.TEXTURE0);f.e.atlas=null;f.e.setAtlas({});const published=f.e.atlas;
 assert.equal(f.gl.bindings.get(f.gl.TEXTURE0+':'+f.gl.TEXTURE_2D),published,'actual setAtlas writes the currently active unit');
 f.gl.draws=[];f.gl.calls=[];f.draw(3);assertSurfaceState(f,3);
 assert.equal(f.gl.bindings.get((f.gl.TEXTURE0+2)+':'+f.gl.TEXTURE_2D),published);
});

test('a callback exception discards pass-local state before a subsequent draw',()=>{
 const f=fixture();f.e.people={draw(){pollute(f);throw Error('callback interrupted');}};
 assert.throws(()=>f.draw(),/callback interrupted/);assert.equal(f.gl.vao,null,'existing draw cleanup still executes');
 f.e.people=null;f.gl.draws=[];f.gl.calls=[];f.draw();assertSurfaceState(f);assert.equal(f.gl.active,f.gl.TEXTURE0+5);
});

test('sampler calls outside a draw remain unconditional after a rendered pass',()=>{
 const f=fixture();f.draw();f.gl.calls=[];f.e.sampler(f.e.main,'uAtlas',2,f.e.atlas);f.e.sampler(f.e.main,'uAtlas',2,f.e.atlas);
 assert.equal(binds(f.gl).length,2);assert.equal(f.gl.active,f.gl.TEXTURE0+2);
});

test('appearance bitmaps keep their source channels and release decoded memory on upload or disposal',async()=>{
 const engineSource=fs.readFileSync(engineFile,'utf8');
 async function load(mode){
  const closed=[],images=[],uploads=[],sources=[],filters=new Map(),mipped=new Set(),maxLevel=new Map();
  let bound;
  let e;
  const scope=vm.createContext({YY:{},location:{protocol:mode==='offline'?'file:':'http:'},
   fetch:async source=>{sources.push(source);return {ok:true,blob:async()=>source};},
   createImageBitmap:async(source,options)=>{
    assert.equal(options.premultiplyAlpha,'none');assert.equal(options.colorSpaceConversion,'none');
    if(mode==='unsupported')throw Error('Unavailable for this decoder');
    if(mode==='dispose')e.disposed=true;
    return {source,close(){closed.push(source);}};
   },
   Image:class{async decode(){images.push(this.src);}}
  });
  vm.runInContext(engineSource,scope);
  const gl={TEXTURE_MIN_FILTER:10241,TEXTURE_MAX_LEVEL:33085,LINEAR:9729,LINEAR_MIPMAP_LINEAR:9987,
   createTexture:()=>({}),bindTexture(target,tex){bound=tex;},getParameter(){},pixelStorei(){},
   texParameteri(target,key,value){if(key===this.TEXTURE_MIN_FILTER)filters.set(bound,value);if(key===this.TEXTURE_MAX_LEVEL)maxLevel.set(bound,value);},
   generateMipmap(){mipped.add(bound);},
   texImage2D(...args){if(args.length===6)uploads.push(args[5]);}};
  e={gl,applyTextureAnisotropy(){}};
  await scope.YY.Engine.prototype.loadAppearance.call(e);
  if(mode!=='dispose'){
   for(const key of Object.keys(e.appearanceStatus)){
    const lowerLevels=!['facadeEnvironment','mountainProfile','campusShelter'].includes(key);
    assert.equal(mipped.has(e[key]),lowerLevels,key);
    assert.equal(maxLevel.get(e[key]),key==='canopyMask'?4:undefined,key);
    assert.equal(filters.get(e[key]),lowerLevels?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR,key);
   }
  }
  return {closed,uploads,images,sources,states:Object.values(e.appearanceStatus)};
 }
 const online=await load('online');
 assert.equal(online.closed.length,11);assert.equal(online.images.length,0);
 assert.deepEqual(online.closed.slice().sort(),online.uploads.map(v=>v.source).sort());
 assert.ok(online.states.every(s=>s==='ready'));
 const cancelled=await load('dispose');assert.equal(cancelled.closed.length,11);assert.equal(cancelled.uploads.length,0);
 for(const mode of ['offline','unsupported']){
  const fallback=await load(mode);assert.equal(fallback.closed.length,0);
  assert.equal(fallback.images.length,11);assert.equal(fallback.uploads.length,11);
  if(mode==='offline')assert.equal(fallback.sources.length,0);
  assert.ok(fallback.states.every(s=>s==='ready'));
 }
});

test('linked scene and sky shaders only request level zero of the shelter and mountain maps',()=>{
 const shaderScope=vm.createContext({YY:{}});
 vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../src/material-detail.js'),'utf8'),shaderScope);
 vm.runInContext(fs.readFileSync(engineFile,'utf8'),shaderScope);
 const stages=new Set(),e=Object.create(shaderScope.YY.Engine.prototype);
 e.gl={isContextLost:()=>false,getExtension:()=>null};
 e.program=(vertex,fragment)=>{stages.add(vertex);stages.add(fragment);return {};};
 e.compilePrograms(true);
 for(const name of ['uCampusShelter','uMountainProfile']){
  let calls=0;
  for(const shader of stages){
   const code=shader.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,'');
   for(const match of code.matchAll(new RegExp('\\b'+name+'\\b','g'))){
    const before=code.slice(0,match.index);
    if(/\buniform\s+(?:highp\s+)?sampler2D\s+$/.test(before))continue;
    assert.match(before,/\btextureLod\s*\(\s*$/);
    const start=match.index+name.length;
    // Skip the coordinate expression, including any nested function arguments.
    let depth=0,comma=-1,commas=0,end=start;
    for(;end<code.length;end++){
     const c=code[end];
     if(c==='(')depth++;
     if(c===')'){if(depth===0)break;depth--;}
     if(c===','&&depth===0){comma=end;commas++;}
    }
    assert.equal(commas,2,name);
    assert.ok(comma>start&&end<code.length,name);
    assert.match(code.slice(comma+1,end).trim(),/^0(?:\.0*)?$/);
    calls++;
   }
  }
  assert.ok(calls>0,name);
 }
});

test('leaf coverage and winter removal agree in the primary, reflected, picking and shadow programs',()=>{
 const scope=vm.createContext({YY:{}});
 for(const file of [path.resolve(__dirname,'../src/material-detail.js'),engineFile])vm.runInContext(fs.readFileSync(file,'utf8'),scope);
 const e=Object.create(scope.YY.Engine.prototype);
 e.gl={isContextLost:()=>false,getExtension:()=>null};
 e.program=(vertex,fragment)=>({fragment});
 e.compilePrograms(true);
 function functionSource(shader,name){
  const start=shader.indexOf('bool '+name+'(');assert.ok(start>=0,name+' missing');
  const open=shader.indexOf('{',start);assert.ok(open>=0);
  let depth=1;
  for(let end=open+1;end<shader.length;end++){
   if(shader[end]==='{')depth++;
   if(shader[end]==='}'&&--depth===0)return shader.slice(start,end+1);
  }
  assert.fail('Incomplete '+name);
 }
 // All colour routes (including reflection), generic picking and shadow must
 // use the same leaf predicates and the same silhouette texture sample.
 const shaders=[e.main,e.foliage,e.shadow].map(program=>program.fragment);
 for(const shader of shaders){
  for(const fn of ['willowCurtain','canopySpray','coniferScale','leafSilhouette','vegetation46Visible'])
   assert.equal(functionSource(shader,fn),functionSource(shaders[0],fn));
  const main=shader.slice(shader.indexOf('void main(){'));
  const cut=main.indexOf('!vegetation46Visible(vMat,vUV,uSeason))discard;');
  assert.ok(cut>=0,'the active fragment path applies the common leaf predicate');
  if(shader===shaders[0])assert.ok(cut<main.indexOf('if(uPass==1)'),'picking rejects holes before emitting IDs');
  assert.match(shader,/textureLod\(uCanopyMask,at,lod\)/);
  assert.match(shader,/if\(mat==46\.\)return coniferScale\(r,uv\)/);
  assert.match(shader,/mat!=45\.\|\|season<=2\.5/);
 }
});
