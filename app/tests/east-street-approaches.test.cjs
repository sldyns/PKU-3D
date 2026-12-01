const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.join(__dirname,'..');
const c=vm.createContext({YY:{},Math,Float32Array,Map,Set,atob});
for(const f of ['data','math','geometry','campus-terrain','east-frontage-paving','east-street-approaches'])
 vm.runInContext(fs.readFileSync(path.join(root,'src',f+'.js'),'utf8'),c);
const Y=c.YY,T=Y.CampusTerrain;T.configure(JSON.parse(fs.readFileSync(path.join(root,'data/campus-relief.json'))));
const records=[];
Y.EastStreetApproaches.emit({add(key,g,m,color,meta){records.push({key,g,meta,baked:T.warp(key,g).v});}});
function hit(v,x,z){
 for(let i=0;i<v.length;i+=24){
  const ax=v[i],az=v[i+2],dx=v[i+8]-ax,dz=v[i+10]-az,ex=v[i+16]-ax,ez=v[i+18]-az;
  const det=dx*ez-dz*ex;
  if(Math.abs(det)<1e-9)continue;
  const u=((x-ax)*ez-(z-az)*ex)/det,t=(dx*(z-az)-dz*(x-ax))/det;
  if(Math.min(u,t,1-u-t)>1e-8)return (1-u-t)*v[i+1]+u*v[i+9]+t*v[i+17];
 }
}
function xyz(v){const a=[];for(let i=0;i<v.length;i+=8)a.push(v[i],v[i+1],v[i+2]);return a;}
function oldRoad(id){
 const f=Y.CAMPUS.features.find(f=>f.properties.pickId===id);
 return Y.Geo.ribbon(f.geometry.coordinates,f.properties.width,.12);
}
test('the mapped northern and plaza roads retain their original paved footprint',()=>{
 for(const [site,id,x,z] of [['plaza',718,483,451.8],['north',197,430,-429.7]]){
  const old=oldRoad(id),newSet=records.filter(r=>r.key.includes('-'+site+'-'));
  let shared=0,owned=0;
  for(let dx=-5.31;dx<5;dx+=.31)for(let dz=-5.17;dz<5;dz+=.31){
   if(hit(old.v,x+dx,z+dz)===undefined)continue;owned++;
   if(newSet.some(r=>hit(r.g.v,x+dx,z+dz)!==undefined))shared++;
  }
  assert.ok(owned>200);assert.equal(shared,0);
 }
});
test('the outer public driveway and both sides of the existing city cycleway meet on terrain',()=>{
 const cycle=Y.EastFrontagePaving.cityCycleEdge,city=[];
 Y.EastFrontagePaving.emit({add(key,g){if(key.endsWith('-cycle'))city.push(...xyz(T.warp(key,g).v));}});
 const mesh=records.flatMap(r=>xyz(r.baked));mesh.push(...city,...xyz(T.warp('roads-pond-control',oldRoad(544)).v));
 mesh.crossingEnd=0;T.registerDecks(mesh);
 const z=580.71,x0=cycle(z,-1),x1=cycle(z,1);
 for(const x of [473.9,474.47,476,484,493,x0-.002,x0+.002,(x0+x1)/2,x1-.002,x1+.002,509]){
  const floor=T.walkFloor(x,z),height=T.height(x,z);
  assert.ok(floor!==null&&floor-height>.092&&floor-height<.122,'public surface contact at '+x);
 }
 for(const [name,x,z,lift] of [
  ['plaza',480,448,.094],['plaza',498,452,.094],['building',497,576,.094],
  ['north',423.4,-439,.12],['north',432,-437,.12],
  ['plaza planting',483.76,463.01,.052],['building planting',488.07,591.56,.052]
 ]){
  const ground=T.walkFloor(x,z);
  assert.ok(ground!==null&&Math.abs(ground-T.height(x,z)-lift)<.001,name);
 }
 T.registerDecks([]);
 for(const r of records){
  assert.equal(r.meta[1],0);assert.ok(r.baked.every(Number.isFinite));
  assert.match(r.key,/^site-walk-east-street-/);
 }
});
