const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const c=vm.createContext({YY:{}});vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../src/engine.js'),'utf8'),c);const e=Object.create(c.YY.Engine.prototype),a={},b={};
const item=(resource,offset,count,ranges=null,vertexCount=36)=>({b:{resource,vertexCount},record:{offset,count,vao:{}},ranges});
function expand(items){return Array.from(items).flatMap(x=>Array.from({length:x.record.count},(_,i)=>({resource:x.b.resource,offset:x.record.offset+i*28,ranges:x.ranges,vertexCount:x.b.vertexCount})));}
test('adjacent draws preserve the exact mesh and instance sequence without mutating original records',()=>{
 const items=[item(a,0,2),item(a,56,3),item(a,140,1),item(b,168,2),item(a,224,1)],before=items.map(x=>({...x.record}));
 const g=e.groupDraws(items,5);assert.equal(g.drawItems.length,3);assert.equal(g.drawClearStart,3);assert.equal(g.drawItems[0].record.vao,items[0].record.vao);assert.deepEqual(expand(g.drawItems),expand(items));assert.deepEqual(items.map(x=>x.record),before);
});
test('ranges, gaps, different meshes, geometry lengths and transparent boundary remain separate',()=>{
 const items=[item(a,0,1),item(a,56,1),item(a,84,1,[[0,12]]),item(a,112,1),item(b,140,1),item(b,168,1,null,72),item(b,196,1,null,72),item(b,224,1,null,72)];
 const g=e.groupDraws(items,6);assert.equal(g.drawItems.length,8);assert.equal(g.drawClearStart,6);assert.deepEqual(expand(g.drawItems),expand(items));
 const clear=e.groupDraws(items,0);assert.equal(clear.drawClearStart,0);assert.equal(clear.drawItems.length,items.length);
 const empty=e.groupDraws([],0);assert.equal(empty.drawItems.length,0);assert.equal(empty.drawClearStart,0);
});
test('visibility rebuilds use newly changed instance counts, not old merged records',()=>{
 const items=[item(a,0,1),item(a,28,2)];assert.equal(e.groupDraws(items,2).drawItems[0].record.count,3);items[1].record.count=1;assert.equal(e.groupDraws(items,2).drawItems[0].record.count,2);assert.equal(items[0].record.count,1);
});
test('identical meshes cannot merge across the specialized leaf shader boundary',()=>{
 const items=[item(a,0,1),item(a,28,1),item(a,56,1),item(a,84,1)];
 [true,true,false,true].forEach((leaf,i)=>items[i].b.foliageIsotropic=leaf);
 const g=e.groupDraws(items,4);assert.equal(g.drawItems.length,3);assert.equal(g.drawItems[0].record.count,2);assert.deepEqual(expand(g.drawItems),expand(items));
});
test('adjacent geometry cannot merge across the ceramic shader boundary in either order',()=>{
 for(const materials of [[25,25,18,25],[18,25,25,null],[25,null,24,18]]){
  const items=materials.map((mat,i)=>{const x=item(a,i*28,1);x.b.uniformMaterial=mat;return x;});
  const grouped=e.groupDraws(items,items.length);
  assert.deepEqual(expand(grouped.drawItems),expand(items));
  for(const draw of grouped.drawItems){const start=draw.record.offset/28;for(let i=0;i<draw.record.count;i++)assert.equal(draw.b.uniformMaterial===25,materials[start+i]===25,'merged draw changed the shader of an instance');}
  const expected=1+materials.slice(1).filter((m,i)=>(m===25)!==(materials[i]===25)).length;assert.equal(grouped.drawItems.length,expected);
 }
});
test('reflection inputs preserve mixed water and the final merged group heads in original order',()=>{
 const wet=item(a,0,1),dry=item(a,28,1),other=item(b,56,1),mixed=item(b,84,1),plain=item({},112,1);
 for(const [i,materials] of [[wet,[4]],[dry,[18]],[other,[18]],[mixed,[4,18]],[plain,[18]]])
  i.b.materials=new Set(materials);
 const items=[wet,dry,other,mixed,plain],water=[wet.b],full=e.groupDraws(items,items.length);
 const grouped=e.groupDraws(items,items.length,water),sources=grouped.reflectionSources;
 assert.deepEqual(expand(grouped.drawItems),expand(full.drawItems));
 assert.equal(sources.water,water);
 assert.deepEqual(Array.from(sources.items),[wet,mixed]);
 assert.deepEqual(Array.from(sources.drawItems),[grouped.drawItems[0],grouped.drawItems[1]]);
 assert.equal(sources.drawItems[0].combinedBuckets,true);
 assert.equal(sources.drawItems[1].b,other.b);
});

test('native range submission preserves geometry order, byte offsets, instance VAOs and the picking fallback',()=>{
 const proto=c.YY.Engine.prototype,ranges=[[9,3],[0,6],[21,3]];
 function render(pass,indexType,extension,base=48){
  const calls=[],groups=[],queries=[];let vao;
  const gl={TRIANGLES:4,UNSIGNED_SHORT:5123,UNSIGNED_INT:5125,useProgram(){},bindVertexArray(x){vao=x;},
   drawArraysInstanced(mode,first,n,instances){calls.push([vao,first,n,instances]);},
   drawElementsInstanced(mode,n,type,offset,instances){calls.push([vao,offset,n,instances,type]);}};
  const multi={
   multiDrawArraysInstancedWEBGL(mode,first,fo,counts,co,ninst,io,num){
    groups.push(num);for(let i=0;i<num;i++)gl.drawArraysInstanced(mode,first[fo+i],counts[co+i],ninst[io+i]);
   },
   multiDrawElementsInstancedWEBGL(mode,counts,co,type,first,fo,ninst,io,num){
    groups.push(num);for(let i=0;i<num;i++)gl.drawElementsInstanced(mode,counts[co+i],type,first[fo+i],ninst[io+i]);
   }
  };
  if(extension!=='absent API')gl.getExtension=name=>{queries.push(name);return extension==='both'?multi:extension==='arraysOnly'?{multiDrawArraysInstancedWEBGL:multi.multiDrawArraysInstancedWEBGL}:null;};
  const resource=indexType?{indexBuffer:{},indexType,indexByteOffset:base}:{};
  const rows=['a','b'].map((vao,i)=>({b:{resource,count:3,vertexCount:36},ranges,record:{offset:i*84,count:i+2,vao}}));
  const engine=Object.assign(Object.create(proto),{gl,state:{skyAfterOpaque:false,specializedFoliage:false,specializedCeramic:false,specializedGround:false,specializedOrdinary:false},
   main:{p:'main'},shadow:{p:'shadow'},shadowTarget:{},reflectTarget:{},stats:{},stateUniforms(){},sampler(){},
   visibleScene(){return {drawItems:rows,drawClearStart:2,submitted:5,culled:0,triangles:20};}});
  engine.draw(pass===2?engine.shadow:engine.main,[],[0,0,0],pass);
  return {calls,groups,queries};
 }
 for(const pass of [0,1,2,3])for(const type of [null,'uint16','uint32']){
  const direct=render(pass,type,'absent API'),batched=render(pass,type,'both');
  assert.equal(direct.calls.length,6);
  assert.deepEqual(batched.calls,direct.calls);
  assert.deepEqual(batched.groups,pass===1?[]:[3,3]);
  assert.deepEqual(batched.queries,pass===1?[]:['WEBGL_multi_draw']);
  assert.deepEqual(render(pass,type,'no extension').calls,direct.calls);
  if(type){
   assert.deepEqual(render(pass,type,'arraysOnly').groups,[]);
   assert.deepEqual(render(pass,type,'arraysOnly').calls,direct.calls);
   const large=render(pass,type,'both',0x80000000);assert.deepEqual(large.groups,[]);
   assert.deepEqual(large.calls,render(pass,type,'absent API',0x80000000).calls);
  }
 }
});
