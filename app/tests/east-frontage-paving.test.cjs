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
test('the east gate forecourt meets both pedestrian thresholds and shares the street edge',()=>{
 const t=ctx.YY;
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/campus-terrain.js'),'utf8'),ctx);
 const relief=JSON.parse(fs.readFileSync(path.join(__dirname,'../data/campus-relief.json')));
 t.CampusTerrain.configure(relief);
 const key='site-walk-east-frontage-forecourt';
 const mesh=t.CampusTerrain.warp(key,meshes.get('forecourt').g);
 function levels(x,z){
  const heights=[];
  for(let i=0;i<mesh.v.length;i+=24){
   const v=mesh.v,ax=v[i],az=v[i+2],bx=v[i+8]-ax,bz=v[i+10]-az,cx=v[i+16]-ax,cz=v[i+18]-az;
   const det=bx*cz-cx*bz;
   if(Math.abs(det)<1e-8)continue;
   const b=((x-ax)*cz-(z-az)*cx)/det,c=(bx*(z-az)-bz*(x-ax))/det;
   if(b>=-1e-5&&c>=-1e-5&&b+c<=1.00001)heights.push(v[i+1]+b*(v[i+9]-v[i+1])+c*(v[i+17]-v[i+1]));
  }
  return heights;
 }
 for(const sign of [-1,1])for(const u of [-1.85,-.4,.7,2.15])for(const lateral of [7.75,8.9,10.1]){
  const x=453.289+u,z=133.297+sign*lateral;
  const ys=levels(x,z);
  assert.ok(ys.length&&ys.every(y=>Math.abs(y-2.66)<.012),`threshold ${x}, ${z}: ${ys}`);
  assert.ok(api.cuts.at(-1).cutPolygons.some(r=>inside(r,x,z)));
 }
 // The lion plinths sit ahead of both wings on the same modeled datum.
 for(const sign of [-1,1])for(const u of [1.25,2.72]){
  const ys=levels(453.289+u,133.297+sign*12.1);
  assert.ok(ys.length&&ys.every(y=>Math.abs(y-2.66)<.026));
 }
 for(const z of [118.37,127.2,141.7,150.83]){
  const x=api.cityCycleEdge(z,-1),ys=levels(x-.002,z);
  assert.ok(ys.length&&ys.every(y=>Math.abs(y-t.CampusTerrain.height(x,z)-.094)<.001));
  assert.equal(levels(x+.02,z).length,0);
 }
});
