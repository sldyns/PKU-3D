const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const {loadScripts}=require('./helpers/vm-harness.cjs');
const c=vm.createContext({YY:{M:{},Visibility:{prepareSingle(){}}},clearTimeout});
loadScripts(c,['material-detail','engine']);
const P=c.YY.Engine.prototype;
function bucket(mat,count=1){
 const data=new Float32Array(count*28);for(let i=0;i<count;i++){data[i*28]=data[i*28+5]=data[i*28+10]=data[i*28+15]=1;data[i*28+20]=mat;}
 const b={count,data,uniformMaterial:mat,materials:new Set([mat]),vertexCount:3,resource:{}};
 P.compileBucket.call(Object.create(P),b,{});return b;
}
function item(mat,offset,resource){const b=bucket(mat);if(resource)b.resource=resource;return{b,record:{offset,count:1,vao:{}},ranges:null};}
// Project the mixed program onto a fixed material. Allow only the new road
// finishes to differ; every other character of the original equations is checked.
function retainedFinishes(fragment,material){
 const asphalt=material===15,paving=material===7;
 let expected=fragment.replace(c.YY.MATERIAL_DETAIL_GLSL,c.YY.materialDetailSource({soil:material===0,asphalt}));
 if(!asphalt)expected=expected.replace('st/(asphalt?.84:1.26)','st/1.26');
 if(!paving)expected=expected.replace(/\n   else if\(paving\)\{\n    \/\/ The 512px[\s\S]*?\n   \}/,'');
 if(!asphalt&&!paving)expected=expected.replace(/\n  \/\/ Mineral mip chains[\s\S]*?base\*=\(asphalt\|\|paving\)\?t\.rgb:/,'base*=');
 return expected;
}
test('specialized sources preserve the full material expression by literal substitution',()=>{
 const e=Object.assign(Object.create(P),{gl:{isContextLost:()=>false,getExtension:()=>null},program(v,f){return{p:{},v,f}}});
 e.compilePrograms(true);
 for(const [name,mat]of [['ground',0],['mapped',6],['stone',21]]){
  const predicates=[...e.shadow.v.matchAll(/\biMeta\.x==(\d+\.)/g)];
  assert.ok(predicates.length>0);
  if(mat===6){
   // Architectural wood and fitted tree roots share the material. Both mapped
   // routes need the same displacement as picking, reflections and shadows.
   assert.ok(predicates.some(([,literal])=>Number(literal)===6));
   for(const program of [e.mapped,e.primaryMapped,e.water,e.glass,e.membrane])assert.equal(program.v,e.shadow.v);
  }else{
   assert.ok(predicates.every(([,literal])=>(mat===Number(literal))===(25===Number(literal))));
   assert.equal(e[name].v,e.shadow.v.replace(/\biMeta\.x(?===)/g,'25.0'));
   assert.equal(e[name].v,e.ceramic.v);
  }
  const ordinary=e.main.f.replace('#define LINHU_PEBBLES\n','');
  assert.match(e.main.f,/^#define LINHU_PEBBLES$/m);
  // Single-material specialized opaque shaders prune unused samplers & non-matching branches
  // while keeping exact material lighting, shadow and detail equations.
  assert.match(e[name].f,new RegExp('const float mat='+mat+'\\.0;'));
  assert.doesNotMatch(e[name].f,/uniform highp sampler2D uReflectionMap;/);
  assert.doesNotMatch(e[name].f,/uniform highp sampler2D uShoreDistance;/);
  assert.doesNotMatch(e[name].f,/uniform highp sampler2DArray uScan1119;/);
  assert.match(e[name].f,/float shadow\(/);
 }
});
test('mixed instance data cannot route as constant material or merge across program boundaries',()=>{
 for(const mat of [0,6,21]){
  const b=bucket(mat,2);assert.equal(mat===0?b.groundMaterial:b.ordinaryMaterial,mat===0?true:mat);
  b.data[48]=mat===0?6:0;P.compileBucket.call(Object.create(P),b,{});
  assert.equal(b.groundMaterial,false);assert.equal(b.ordinaryMaterial,0);
 }
 const resource={};
 for(const [a,b,draws]of [[0,0,1],[6,6,1],[21,21,1],[0,6,2],[6,21,2],[21,9,2]]){
  const items=[item(a,0,resource),item(b,28,resource)];
  const grouped=P.groupDraws.call(Object.create(P),items,2);
  assert.equal(grouped.drawItems.length,draws);assert.equal(items[0].record.count,1);
  assert.equal(grouped.drawItems.reduce((n,x)=>n+x.record.count,0),2);
 }
});
function draw(pass,ordinary,ground,{items,primary=false,staged=false,state={},eyeHeight=600,waterLevel=0}={}){
 let active;const drawn=[],samplers=[],uniforms=[];
 const gl={useProgram(p){active=p.name},bindVertexArray(){},drawArraysInstanced(){drawn.push(active)},drawElementsInstanced(){drawn.push(active)},enable(){},disable(){},blendFunc(){},depthMask(){}};
 const e=Object.assign(Object.create(P),{gl,state:{season:1,specializedFoliage:false,specializedCeramic:false,specializedOrdinary:ordinary,specializedGround:ground,skyAfterOpaque:false,...state},stats:{},shadowTarget:{tex:{}},reflectTarget:{tex:{}},dummy:{},
  stateUniforms(p){active=p.p.name;uniforms.push(active)},sampler(p,n,u){samplers.push([p.p.name,n,u])},visibleScene(){if(items)return{drawItems:items,drawClearStart:items.length,submitted:items.length,triangles:items.length,culled:0};return{drawItems:[0,6,21,0,9,44,47].map((m,i)=>item(m,i*28)),drawClearStart:5,submitted:7,triangles:7,culled:0}}});
 for(const name of ['main','ground','mapped','stone','glass','membrane','shadow'])e[name]={p:{name}};
 if(primary){
  e.primaryOpaque={p:{name:'opaque'}};
  const programs=new Map([9,20].map(mat=>[mat,{p:{name:'mono'+mat},singleMaterial:true}]));
  if(staged)e.materialWarmup={staged:new Map([[9,programs.get(9)]]),pending:programs.get(20)};
  else e.materialPrograms=programs;
 }
 e.waterLevel=waterLevel;
 e.draw(pass===2?e.shadow:e.main,[],[0,eyeHeight,0],pass);return{drawn,samplers,uniforms};
}
test('ground and ordinary switches independently preserve draw order and all six sampler units',()=>{
 const units=['uShadowMap','uReflectionMap','uAtlas','uMaterials','uShoreDistance','uScan1119'];
 for(const pass of [0,3])for(const ordinary of [false,true])for(const ground of [false,true]){
  const r=draw(pass,ordinary,ground),g=ground?'ground':'main';
  assert.deepEqual(r.drawn,[g,ordinary?'mapped':'main',ordinary?'stone':'main',g,'main','glass','membrane']);
  for(const name of [...(ground?['ground']:[]),...(ordinary?['mapped','stone']:[])]){
   assert.equal(r.uniforms.filter(x=>x===name).length,1);
   assert.deepEqual(r.samplers.filter(x=>x[0]===name),units.map((u,i)=>[name,u,i]));
  }
 }
 for(const pass of [1,2])assert.deepEqual(draw(pass,true,true).drawn,Array(7).fill(pass===1?'main':'shadow'));
});

test('discard-free main shading requires actual opaque values in every instance',()=>{
 const paving=bucket(55,2);assert.equal(paving.primaryOpaque,true);
 paving.data[49]=154;P.compileBucket.call(Object.create(P),paving,{});assert.equal(paving.primaryOpaque,false);
 const opaque=bucket(21,2);
 assert.equal(opaque.primaryOpaque,true);
 for(const mat of [4,8,16,44,45,46,47,NaN]){
  opaque.data[48]=mat;P.compileBucket.call(Object.create(P),opaque,{});
  assert.equal(opaque.primaryOpaque,false);
 }
 const e=Object.assign(Object.create(P),{gl:{isContextLost:()=>false,getExtension:()=>null},program(v,f){return{p:{},v,f}}});
 e.compilePrograms();
 for(const program of [e.primaryStone,e.primaryMapped,e.primaryGround,e.primaryOpaque]){
  assert.doesNotMatch(program.f,/\bdiscard;/);assert.match(program.f,/float shadow\(/);
  assert.doesNotMatch(program.f,/bool gardenPool=/);
 }
 assert.match(e.primaryOpaque.f,/if\(mat==17\.\)/);
 for(const program of [e.main,e.water])assert.match(program.f,/bool gardenPool=/);
 assert.match(e.main.f,/\bdiscard;/);assert.match(e.foliage.f,/\bdiscard;/);
});

test('registered single-material programs retain all nonmaterial shader inputs and arithmetic',()=>{
 const e=Object.assign(Object.create(P),{gl:{isContextLost:()=>false,getExtension:()=>null},program(v,f){return{p:{},v,f}}});
 e.compilePrograms(true);
 assert.equal(e.materialPrograms,null);
 for(const mat of [2,3,5,7,9,10,14,15,17,18,19,20,22,24,26,27,28,29,30,34,37,40,41]){
  const program=e.createMaterialProgram(mat);
  const literal=mat.toFixed(1);
  const fullVertex=mat===7?e.main.v:e.shadow.v;
  assert.equal(program.v,fullVertex.replace(/\biMeta\.x(?=[!=<>])/g,literal),'vertex material '+mat);
  assert.match(program.f,new RegExp('const float mat='+literal.replace('.','\\.')+';'),'fragment material '+mat);
  assert.doesNotMatch(program.f,/\bdiscard;/,'primary opaque material '+mat+' has no discard');
  assert.doesNotMatch(program.f,/uReflectionMap|uShoreDistance/,'opaque material '+mat+' prunes water samplers');
  assert.equal(program.singleMaterial,true);
 }
});

test('single-material dispatch checks published records and falls back on mixed buckets, pages and merged streams',()=>{
 const mixed=item(9,0);mixed.b=bucket(9,2);mixed.b.data[48]=20;
 P.compileBucket.call(Object.create(P),mixed.b,{});
 assert.equal(mixed.b.primaryOpaque,true);assert.equal(mixed.b.singleMaterial,null);
 const mislabeled=item(9,0);mislabeled.b.uniformMaterial=20;
 P.compileBucket.call(Object.create(P),mislabeled.b,{});
 assert.equal(mislabeled.b.singleMaterial,null);
 const clipped=item(9,0);clipped.b=bucket(9,2);clipped.b.data[48]=55;clipped.b.data[49]=687;
 P.compileBucket.call(Object.create(P),clipped.b,{});assert.equal(clipped.b.primaryOpaque,false);
 const resource={},unmerged=P.groupDraws.call(Object.create(P),[item(9,0,resource),item(20,28,resource)],2).drawItems;
 assert.equal(unmerged.length,2,'different single-material buckets stay separate so both keep specialized shaders');
 const mergedSame=P.groupDraws.call(Object.create(P),[item(9,0,resource),item(9,28,resource)],2).drawItems;
 assert.equal(mergedSame.length,1);assert.equal(mergedSame[0].record.count,2);assert(mergedSame[0].combinedBuckets);assert.equal(mergedSame[0].b.singleMaterial,9);
 const terrainPage={...item(9,0),pageRange208:[0,3],terrainOpaque:true};
 const otherPage={...item(9,0),pageRange208:[0,3]};
 const items=[item(9,0),item(20,28),mixed,mislabeled,item(1,0),clipped,...mergedSame,terrainPage,otherPage,item(9,0)];
 const r=draw(0,false,false,{items,primary:true});
 assert.deepEqual(r.drawn,['mono9','mono20','opaque','opaque','opaque','main','mono9','opaque','main','mono9']);
 for(const name of ['mono9','mono20']){
  assert.equal(r.uniforms.filter(n=>n===name).length,1);
  assert.deepEqual(r.samplers.filter(s=>s[0]===name).map(s=>s.slice(1)),
   ['uShadowMap','uReflectionMap','uAtlas','uMaterials','uShoreDistance','uScan1119'].map((s,i)=>[s,i]));
 }
});

test('single-material shading stays on the normal primary opaque pass',()=>{
 const items=[item(9,0)];
 for(const [pass,expected] of [[0,'mono9'],[1,'main'],[2,'shadow'],[3,'main']]){
  assert.deepEqual(draw(pass,false,false,{items,primary:true}).drawn,[expected]);
 }
 for(const state of [{isolate:true},{primaryDepth:false}]){
  assert.deepEqual(draw(0,false,false,{items,primary:true,state}).drawn,['main']);
 }
});


test('eye-height and aerial views both route to specialized single-material opaque shaders while isolate/explode fall back',()=>{
 const items=[item(9,0)];
 for(const eyeHeight of [1.7,170,195,196]){
  assert.deepEqual(draw(0,false,false,{items,primary:true,eyeHeight,waterLevel:15}).drawn,['mono9']);
 }
 assert.deepEqual(draw(0,false,false,{items,primary:true,state:{firstPerson:true}}).drawn,['mono9']);
 assert.deepEqual(draw(0,false,false,{items,primary:true,state:{selected:849}}).drawn,['mono9']);
 assert.deepEqual(draw(0,false,false,{items,primary:true,state:{explode:2}}).drawn,['opaque']);
});

test('partially linked materials route only completed entries across main views',()=>{
 const items=[item(9,0),item(20,28),item(9,56)],options={items,primary:true,staged:true};
 assert.deepEqual(draw(0,false,false,options).drawn,['mono9','opaque','mono9']);
 assert.deepEqual(draw(0,false,false,{...options,eyeHeight:1.7}).drawn,['mono9','opaque','mono9']);
 for(const pass of [1,2,3])assert.deepEqual(draw(pass,false,false,options).drawn,Array(3).fill(pass===2?'shadow':'main'));
});
