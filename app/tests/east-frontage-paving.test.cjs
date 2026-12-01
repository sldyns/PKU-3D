const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const ctx=vm.createContext({YY:{}});
for(const name of ['math','geometry','east-frontage-paving']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'),ctx);
}
const api=ctx.YY.EastFrontagePaving,meshes=new Map();
api.emit({add:(key,g,m,c,t)=>meshes.set(key.replace('site-walk-east-frontage-',''),{g,t})});
function inside(r,x,z){
 const s=r.map(([a,b],i)=>{const [c,d]=r[(i+1)%r.length];return (c-a)*(z-b)-(d-b)*(x-a);});
 return s.every(v=>v>=-1e-7)||s.every(v=>v<=1e-7);
}
function faces(part,x,z){
 const {v}=meshes.get(part).g;
 const found=[];
 for(let i=0;i<v.length;i+=24){
  const r=[0,8,16].map(j=>[v[i+j],v[i+j+2]]);
  if(inside(r,x,z))found.push(i);
 }
 return found;
}
test('frontage cuts correspond to exactly the resurfaced public approach, with continuous asphalt up to the cycleway',()=>{
 for(const [idx,start,z,dx] of [[0,446.636,26.204,12.6],[1,464.315,355.599,21.4]]){
  const cut=api.cuts[idx];
  for(const v of [-8.2,.23,8.2]){
   for(let u=-1.37;u<dx;u+=.31){
    const x=start+u,Z=z+v-.058*u;
    const insideCut=cut.cutPolygons.some(r=>inside(r,x,Z));
    const asphalt=faces('drive',x,Z).length>0,paving=faces('paving',x,Z).length>0;
    assert.equal(insideCut,asphalt||paving);
    assert(!(asphalt&&paving));
    if(insideCut)assert(v===.23?asphalt:paving);
   }
  }
 }
 assert.equal(meshes.get('drive').t[1],0);
});
test('brick surface, tactile guide and planting use disjoint upward faces',()=>{
 for(const {g} of meshes.values()){
  for(let i=0;i<g.v.length;i+=24){
   const p=g.v;assert((p[i+10]-p[i+2])*(p[i+16]-p[i])-(p[i+8]-p[i])*(p[i+18]-p[i+2])>1e-7);
  }
 }
 for(const z of [-304,-180,-70]){
  const x=z< -101.108?426.344+(z+342)*12.623/240.892:438.967+(z+101.108)*4.9718/81.108;
  assert(faces('guide',x+1.37,z).length);
  assert(!faces('paving',x+1.37,z).length);
  assert(faces('paving',x+2.21,z).length);
 }
 for(const [x,z] of [[463,336],[469,376]]){
  assert(faces('planting',x,z).length);
  assert(!faces('paving',x,z).length);
 }
});
