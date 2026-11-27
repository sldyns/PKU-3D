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
