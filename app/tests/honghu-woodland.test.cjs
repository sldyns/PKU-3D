'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),env=vm.createContext({YY:{}});
for(const file of ['math','geometry','footprints','honghu-woodland']){
 vm.runInContext(fs.readFileSync(path.join(root,'src',file+'.js'),'utf8'),env,{filename:file});
}
const Y=env.YY,H=Y.HonghuWoodland,parts=new Map();
const soil=(x,z)=>.24-.28*(z+314)+.11*(x+298);
H.emit({add:(k,g,m,c,p,uv)=>parts.set(k,{g,m,p,uv})},soil);
function vertices({g,m}){
 const points=[];
 for(let j=0;j<g.v.length;j+=8)points.push(Y.M.apply(m,[...g.v.slice(j,j+3),1]).slice(0,3));
 return points;
}
test('Five observed stems make two soil-contact groups beside the marker and leave the south stair clear',()=>{
 const wood=parts.get('honghu-woodland-stems'),v=vertices(wood),feet=H.footprints();
 assert.equal(feet.length,2);assert.deepEqual(feet.map(f=>f.type).join(','),'Polygon,Polygon');
 const contacts=v.filter(([x,y,z])=>Math.abs(y-soil(x,z)+.010)<.0001);
 assert.equal(new Set(contacts.map(p=>p.map(n=>n.toFixed(5)).join(','))).size,45);
 for(const poly of feet)for(const [x,z] of poly.coordinates[0])
  assert(contacts.some(p=>Math.hypot(p[0]-x,p[2]-z)<.0001));
 assert(v.every(([x,y,z])=>y>=soil(x,z)-.0101));
 for(const [x,z] of [[-298.152,-314.210],[-297.559,-316.206]])assert(feet.some(poly=>Y.Footprints.inside([x+.002,z],poly)));
 for(let s=0;s<=4.54;s+=.13)for(const u of [-.46,0,.46]){
  const p=[-296.30-Math.sin(Math.PI/20)*s+Math.cos(Math.PI/20)*u,-313.95-Math.cos(Math.PI/20)*s-Math.sin(Math.PI/20)*u];
  assert(feet.every(poly=>!Y.Footprints.inside(p,poly)));
 }
});
test('Late autumn retains sparse leaves on the branches, winter keeps only wood, and all picks still belong to the pavilion',()=>{
 const wood=parts.get('honghu-woodland-stems'),tips=parts.get('honghu-woodland-leaf-tips'),summer=parts.get('honghu-woodland-leaf-flush');
 assert.equal(parts.size,3);
 assert.deepEqual([wood.g.plantSeasons,tips.g.plantSeasons,summer.g.plantSeasons],[15,7,3]);
 assert(summer.g.v.length>tips.g.v.length);
 for(const layer of [tips,summer]){
  assert.equal(layer.p[0],45);assert.equal(layer.p[2],wood.p[2]);assert.equal(layer.uv[1],-2);
  assert(vertices(layer).every(([x,y,z])=>y>soil(x,z)+.7));
 }
 for(const {g,p} of parts.values()){
  assert.equal(p[1],390);
  for(let j=0;j<g.v.length;j+=24){
   const [a,b,c]=[0,8,16].map(k=>g.v.slice(j+k,j+k+3));
   assert(Math.hypot(...Y.M.cross(Y.M.sub(b,a),Y.M.sub(c,a)))>1e-11);
  }
 }
});
test('Every woody branch begins on a drawn parent axis, including the deflected upper leaders',()=>{
 const wood=parts.get('honghu-woodland-stems'),v=vertices(wood),M=Y.M,runs=[];
 const same=(p,q)=>p.every((z,j)=>z===q[j]);
 const centre=ring=>ring[0].map((_,j)=>ring.reduce((sum,p)=>sum+p[j],0)/ring.length);
 // Read pairs of triangles around each tube, from its lower ring to its
 // upper ring. Consecutive strips of a stem share the same vertices.
 for(let i=0,previous=null;i<v.length;){
  const lower=[],upper=[],start=v[i];
  do{lower.push(v[i]);upper.push(v[i+1]);i+=6;}while(!same(v[i-1],start));
  if(!previous||!same(previous,start))runs.push([centre(lower)]);
  runs.at(-1).push(centre(upper));previous=upper[0];
 }
 const axes=[];let rooted=0,branches=0;
 for(const points of runs){
  const base=points[0],[x,y,z]=base;
  if(Math.abs(y-soil(x,z)+.010)<.0001)rooted++;
  else{
   const distance=Math.min(...axes.map(([a,b])=>{
    const d=M.sub(b,a),t=M.clamp(M.dot(M.sub(base,a),d)/M.dot(d,d),0,1);
    return Math.hypot(...M.sub(base,M.lerp(a,b,t)));
   }));
   assert(distance<1e-8,'branch root separated from parent centreline by '+distance+' m');
   branches++;
  }
  for(let i=1;i<points.length;i++)axes.push([points[i-1],points[i]]);
 }
 assert.equal(rooted,5);assert(branches>100);
});
