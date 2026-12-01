const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const context=vm.createContext({YY:{},Float32Array,Map,Set,Math,atob});
for(const file of ['math','geometry','east-frontage-paving','east-frontage-verge','campus-terrain'])
 vm.runInContext(fs.readFileSync(path.join(root,'src',file+'.js'),'utf8'),context,{filename:file});
const Y=context.YY,terrain=Y.CampusTerrain;
terrain.configure(JSON.parse(fs.readFileSync(path.join(root,'data/campus-relief.json'))));
const collect=module=>{
 const result={};
 module.emit({add(key,mesh,matrix,colour,material){result[key.split('-').pop()]={key,v:mesh.v,material};}});
 return result;
};
const verge=collect(Y.EastFrontageVerge),frontage=collect(Y.EastFrontagePaving);
function sample(v,x,z){
 for(let i=0;i<v.length;i+=24){
  const ax=v[i],az=v[i+2],dx=v[i+8]-ax,dz=v[i+10]-az,ex=v[i+16]-ax,ez=v[i+18]-az;
  const det=dx*ez-ex*dz;
  if(Math.abs(det)<1e-9)continue;
  const u=((x-ax)*ez-(z-az)*ex)/det,t=(dx*(z-az)-dz*(x-ax))/det;
  if(Math.min(u,t,1-u-t)>=-1e-7)return (1-u-t)*v[i+1]+u*v[i+9]+t*v[i+17];
 }
}
test('both observed cross sections meet the existing outer kerb and leave the separated city cycleway untouched',()=>{
 const near=Y.EastFrontagePaving.northWalkEdge;
 for(const [z,samples] of [
  [-327,[['soil',.3],['hedge',1.0],['kerb',2.12],['cycle',3.71]]],
  [-175,[['cycle',.3],['kerb',3.30],['soil',5.1],['hedge',5.2],['kerb',6.74]]]
 ]){
  assert.ok(sample(frontage.paving.v,near(z)-.3,z)>.12);
  assert.ok(Math.abs(sample(frontage.kerb.v,near(z),z)-.105)<1e-6);
  for(const [part,u] of samples)assert.ok(sample(verge[part].v,near(z)+u,z)>0,part);
  for(const {v} of Object.values(verge))assert.equal(sample(v,near(z)-.002,z),undefined);
 }
 for(const {v} of Object.values(verge))for(let i=0;i<v.length;i+=8){
  const z=v[i+2];
  assert.ok(z>=-342.00001&&z<=-305+.00001||z>=-212.00001&&z<=-104+.00001);
 }
 const zs=frontage.cycle.v.filter((_,i)=>i%8===2);
 assert.ok(Math.min(...zs)>-104);
});
test('the public planting beds support the native street trees and city surfaces follow the existing terrain',()=>{
 const lo=Y.EastFrontagePaving.northWalkEdge;
 for(const [z,u] of [[-327,1.55],[-318,1.55],[-206,5.05],[-194,4.95],[-171,5.05],[-162,5.05],[-146,5.15],[-135,5.15],[-119,5.15]]){
  assert.ok(Math.abs(sample(verge.soil.v,lo(z)+u,z)-.086)<1e-7);
  assert.equal(sample(verge.cycle.v,lo(z)+u,z),undefined);
 }
 const rootSupport=require(path.join(root,'tools/tree-root-support.cjs'))();
 assert.equal(rootSupport.isSoil(verge.hedge.key),false,'a shrub crown cannot lift a tree root');
 assert.equal(rootSupport.isSoil(verge.soil.key),true);
 assert.equal(verge.hedge.key.startsWith('site-walk-'),false);
 assert.equal(verge.soil.key.startsWith('site-walk-'),true);
 assert.equal(Object.keys(verge).length,4);
 assert.equal(verge.cycle.material[0],frontage.cycle.material[0]);
 for(const {key,v,material} of Object.values(verge)){
  assert.equal(material[1],0);
  assert.ok(v.every(Number.isFinite));
  const baked=terrain.warp(key,{v}).v;
  assert.ok(baked.length>=v.length&&baked.every(Number.isFinite));
  if(key.endsWith('-soil')||key.endsWith('-cycle')){
   const lift=key.endsWith('-soil')?.086:.094;
   for(let i=0;i<baked.length;i+=8)assert.ok(Math.abs(baked[i+1]-terrain.height(baked[i],baked[i+2])-lift)<.00001);
  }
 }
});
