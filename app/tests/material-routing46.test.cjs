const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const c=vm.createContext({YY:{Visibility:{compile(){}}}});vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/engine.js'),'utf8'),c);
const e=Object.create(c.YY.Engine.prototype);
function classify(columns,material=45,rowMaterial=material){const data=new Float32Array(28);columns.forEach((v,i)=>data.set(v,i*4));data[15]=1;data[19]=1;data[20]=rowMaterial;const b={data,count:1,uniformMaterial:material,materials:new Set([material])};e.compileBucket(b);return b.foliageIsotropic;}
test('the simple leaf normal requires a verified leaf material and orthogonal similarity transform',()=>{
 assert.equal(classify([[1,0,0],[0,1,0],[0,0,1]],45,6),false);
 assert.equal(classify([[2,0,0],[0,2,0],[0,0,2]]),true);
 const a=.47,c=Math.cos(a)*7,s=Math.sin(a)*7;
 assert.equal(classify([[c,0,-s],[0,7,0],[s,0,c]],46),true);
 assert.equal(classify([[2,0,0],[0,3,0],[0,0,2]]),false);
 // Equal column lengths alone are insufficient for a sheared transform.
 assert.equal(classify([[1,0,0],[.6,.8,0],[0,0,1]]),false);
 assert.equal(classify([[0,0,0],[0,0,0],[0,0,0]]),false);
});
test('non-leaf and mixed-material geometry always retains the general shader',()=>{
 for(const material of[0,4,18,24,44,null]){
  if(material===44)continue;
  assert.equal(classify([[1,0,0],[0,1,0],[0,0,1]],material),false);
 }
});

test('first opaque draw and subsequent material switches use the actual bound program',()=>{
 for(const pass of [0,3])for(const ceramic of [true,false])for(const materials of [[18,null,24],[25,18,25,45,24],[45,18,25,24]]){
  const engine=Object.create(c.YY.Engine.prototype),draws=[];let bound;
  for(const name of ['main','ceramic','foliage','glass'])engine[name]={p:name};
  engine.waterLevel=.5;engine.state={specializedCeramic:ceramic,skyAfterOpaque:false};engine.stats={};engine.shadowTarget={tex:{}};engine.reflectTarget={tex:{}};
  engine.gl={useProgram(p){bound=p;},bindVertexArray(){},drawArraysInstanced(){draws.push(bound);}};
  engine.stateUniforms=function(p){this.gl.useProgram(p.p);};engine.sampler=()=>{};
  const drawItems=materials.map(mat=>({b:{ceramicFloor:4,uniformMaterial:mat,foliageIsotropic:mat===45,vertexCount:3,resource:{}},record:{count:1,vao:{}},ranges:null}));
  engine.visibleScene=()=>({drawItems,drawClearStart:drawItems.length,submitted:materials.length,triangles:materials.length,culled:0});
  engine.draw(engine.main,[],[],pass);
  assert.deepEqual(draws,materials.map(mat=>mat===25&&ceramic?'ceramic':mat===45?'foliage':'main'));
 }
});

test('discard-free ceramic draws retain isolation and the reflecting water clip plane',()=>{
 const engine=Object.create(c.YY.Engine.prototype),bucket={uniformMaterial:25,vertexCount:3,resource:{}};
 for(const name of ['main','ceramic','foliage','glass'])engine[name]={p:name};
 let bound,drawn;
 engine.waterLevel=.5;engine.shadowTarget={};engine.reflectTarget={};engine.stats={};
 engine.gl={useProgram(p){bound=p;},bindVertexArray(){},drawArraysInstanced(){drawn=bound;}};
 engine.stateUniforms=function(p){this.gl.useProgram(p.p);};engine.sampler=()=>{};
 const drawItems=[{b:bucket,record:{count:1,vao:{}},ranges:null}];
 engine.visibleScene=()=>({drawItems,drawClearStart:1,submitted:1,triangles:1,culled:0});
 for(const [floor,pass,isolate,explode,expected] of [
  [undefined,3,0,0,'main'],[.4,3,0,0,'main'],[2,3,0,1,'main'],[2,3,54,0,'main'],
  [2,0,54,0,'main'],[.475,3,0,0,'ceramic'],[-1,0,0,0,'ceramic']
 ]){
  bucket.ceramicFloor=floor;engine.state={isolate,explode,skyAfterOpaque:false};engine.draw(engine.main,[],[],pass);
  assert.equal(drawn,expected,JSON.stringify([floor,pass,isolate,explode]));
 }
});


test('distant ceramic requires an entire static source extent beyond the appearance endpoint',()=>{
 const engine=Object.create(c.YY.Engine.prototype),b={uniformMaterial:25,vertexCount:3,resource:{},materials:new Set([25]),data:new Float32Array(56),count:2,spatial:new Float32Array([0,10,0,2,0,8,10,0,2,0])};
 b.data[20]=b.data[48]=25;engine.compileBucket(b);assert.deepEqual(Array.from(b.ceramicExtent),[-2,8,-2,10,12,2]);
 for(const name of ['main','ceramic','distantCeramic','foliage','glass'])engine[name]={p:name};
 engine.waterLevel=.5;engine.stats={};engine.shadowTarget={};engine.reflectTarget={};let active,drawn;const samplers=new Set();
 engine.gl={useProgram(p){active=p;},bindVertexArray(){},drawArraysInstanced(){drawn=active;}};
 engine.sampler=(p,n)=>{if(p===engine.distantCeramic)samplers.add(n);};engine.stateUniforms=p=>engine.gl.useProgram(p.p);
 const item={b,record:{count:1,vao:{}},ranges:null};engine.visibleScene=()=>({drawItems:[item],drawClearStart:1,submitted:1,triangles:1,culled:0});
 for(const pass of [0,3])for(const [x,overrides,expected] of [[136,{},'ceramic'],[137,{},'distantCeramic'],[137,{weather:3},'distantCeramic'],[137,{distantCeramic:false},'ceramic'],[137,{isolate:321},'main'],[137,{explode:1},pass===3?'main':'ceramic']]){
  engine.state={skyAfterOpaque:false,...overrides};engine.draw(engine.main,[],[x,10,0],pass);assert.equal(drawn,expected);
 }
 assert.ok(samplers.has('uShadowMap')&&samplers.has('uMaterials'));
 b.data[22]=1;engine.compileBucket(b);assert.equal(b.ceramicExtent,null);b.data[22]=0;b.data[48]=24;engine.compileBucket(b);assert.equal(b.ceramicExtent,null);
});
