'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const ctx=vm.createContext({YY:{M:{},Visibility:{prepareSingle(){}}}});
for(const file of ['material-detail','engine'])vm.runInContext(fs.readFileSync(path.join(app,'src',file+'.js'),'utf8'),ctx);
const P=ctx.YY.Engine.prototype;
function item(rows,advertised=45,combined=false){
 const data=new Float32Array(rows.length*28);
 rows.forEach(([mat,sx,code=1],i)=>{
  const j=i*28;data[j]=sx;data[j+5]=data[j+10]=data[j+15]=1;
  data[j+19]=code;data[j+20]=mat;data[j+22]=1;
 });
 const b={count:rows.length,data,uniformMaterial:advertised,materials:new Set(rows.map(r=>r[0])),vertexCount:3,resource:{}};
 P.compileBucket.call(Object.create(P),b,{});
 return {b,record:{offset:0,count:b.count,vao:{}},combinedBuckets:combined?2:0};
}
test('the leaf program needs an actual homogeneous instance stream and chooses the original normal formula',()=>{
 const mixed=item([[45,1],[6,1]]).b,ordinary=item([[45,1]]).b,scaled=item([[46,2]],46).b,tagged=item([[45,2,7]]).b;
 assert.equal(ordinary.foliageMaterial,true);assert.equal(ordinary.foliageIsotropic,true);
 assert.equal(scaled.foliageMaterial,true);assert.equal(scaled.foliageIsotropic,false);
 assert.equal(tagged.foliageMaterial,true);assert.equal(tagged.foliageIsotropic,true);
 assert.equal(mixed.foliageMaterial,false);assert.equal(mixed.foliageIsotropic,false);
 ordinary.count=2;P.compileBucket.call(Object.create(P),ordinary,{});assert.equal(ordinary.foliageMaterial,false);
 const engine=Object.assign(Object.create(P),{gl:{isContextLost:()=>false,getExtension:()=>null},program:(v,f)=>({p:{},v,f})});
 engine.compilePrograms();
 assert.match(engine.foliage.v,/uGeneralCrownNormal>.5\|\|iColor.a==7./);
 assert.match(engine.foliage.v,/nx\*aNormal\.x\/dot\(nx,nx\)/);
 assert.match(engine.foliage.v,/mat3\(iMatrix\)\*aNormal/);
 assert.match(engine.foliage.f,/vegetation46Visible\(vMat,vUV,uSeason\)/);
 assert.doesNotMatch(engine.foliage.f,/uMaterials|uReflectionMap|uBarkBroad|vSurfaceUV|vReflection/);
 // Only the paving texture coordinate differs. Leaf displacement, normals,
 // world position and the projected position stay identical in shadow passes.
 const course=' if(iMeta.x==7.&&iMeta.y==0.&&aUV.y>2048.)vSurfaceUV=aUV-vec2(0.,4096.);\n';
 assert.ok(engine.main.v.includes(course));
 assert.equal(engine.main.v.replace(course,''),engine.shadow.v);
 assert.equal(engine.main.v,engine.primaryOpaque.v);
 assert.equal(engine.shadow.v,engine.water.v);
});
test('switching colour and reflected buckets restores normals and keeps mixed, merged, pick and shadow paths generic',()=>{
 let active;const drawn=[],modes=[];
 const items=[item([[45,1]]),item([[45,2]]),item([[45,3]]),item([[45,1],[6,1]]),item([[45,1,7]]),item([[45,2]],45,true)];
 const gl={useProgram(p){active=p;},bindVertexArray(){},drawArraysInstanced(){drawn.push(active);},enable(){},disable(){},blendFunc(){},depthMask(){}};
 const e=Object.assign(Object.create(P),{gl,state:{season:1,specializedCeramic:false,specializedOrdinary:false,specializedGround:false,skyAfterOpaque:false},
  stats:{},shadowTarget:{tex:{}},reflectTarget:{tex:{}},dummy:{},
  stateUniforms(p){active=p.p;},sampler(){},uniform(p,key,value){assert.equal(active,p.p);assert.equal(key,'uGeneralCrownNormal');modes.push(value);},
  visibleScene(){return {drawItems:items,drawClearStart:items.length,submitted:items.length,culled:0,triangles:20};}});
 for(const key of ['main','foliage','shadow'])e[key]={p:key};
 for(const pass of [0,3,1,2]){
  modes.length=drawn.length=0;e.draw(pass===2?e.shadow:e.main,[],[0,0,0],pass);
  if(pass===0||pass===3){assert.deepEqual(drawn,['foliage','foliage','foliage','main','foliage','main']);assert.deepEqual(modes,[1,0]);}
  else{assert.deepEqual(drawn,Array(items.length).fill(pass===1?'main':'shadow'));assert.deepEqual(modes,[]);}
 }
 e.state.specializedFoliage=false;drawn.length=0;e.draw(e.main,[],[0,0,0],0);
 assert.deepEqual(drawn,Array(items.length).fill('main'));
});

test('only clear summer HDR overview leaves in the main pass use the linked summer program',()=>{
 let active,count;
 const gl={useProgram(p){active=p;},bindVertexArray(){},drawArraysInstanced(){count=active;}};
 const leaves=[item([[45,1]])];
 const state={season:1,weather:0,selected:0,isolate:0,specializedOrdinary:false,specializedGround:false,specializedCeramic:false,skyAfterOpaque:false};
 const e=Object.assign(Object.create(P),{gl,state,waterLevel:4,qualityPreset:'high',hdr:true,stats:{},shadowTarget:{},reflectTarget:{},
  stateUniforms(p){active=p.p;},sampler(){},visibleScene(){return {drawItems:leaves,drawClearStart:1,submitted:1,culled:0,triangles:1};}});
 for(const n of ['primaryOpaque','main','summerFoliage','foliage','shadow'])e[n]={p:n};
 function drawn(pass=0,height=186){
  e.draw(pass===2?e.shadow:e.main,[],[0,height,0],pass);return count;
 }
 assert.equal(drawn(),'summerFoliage');assert.equal(drawn(0,184),'foliage');
 for(const [key,value] of [['selected',7],['isolate',7],['explode',1],['firstPerson',true],['season',0],['season',2],['season',3],['weather',1],['weather',2],['weather',3]]){
  const original=state[key];state[key]=value;assert.equal(drawn(),'foliage');state[key]=original;
 }
 for(const [key,value] of [['qualityPreset','medium'],['hdr',false],['summerFoliage',null]]){
  const original=e[key];e[key]=value;assert.equal(drawn(),'foliage');e[key]=original;
 }
 assert.equal(drawn(1),'main');assert.equal(drawn(2),'shadow');assert.equal(drawn(3),'foliage');
});
