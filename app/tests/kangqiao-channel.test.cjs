'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const env=vm.createContext({YY:{},Float32Array,atob,performance});
for(const name of ['data','math','geometry','models','footprints','architecture-adapter','architecture-v30','landscape-v42','visibility','pond-terrain-profile','water244-details','kangqiao-channel','campus-terrain','west-gate-road','walk-network']){
 vm.runInContext(read('src/'+name+'.js'),env,{filename:name});
}
const Y=env.YY,T=Y.CampusTerrain,K=Y.KangqiaoChannel;
T.configure(JSON.parse(read('data/campus-relief.json')));
const visitor=read('src/app-v29.js');vm.runInContext(visitor.slice(0,visitor.indexOf('/* Time-based orbit transitions')),env);
const f=id=>Y.CAMPUS.features.find(f=>f.properties.pickId===id);
const [a,b]=f(741).geometry.coordinates,d=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/d,uz=(b[1]-a[1])/d;
const P=(s,t=0)=>[a[0]+s*ux-t*uz,a[1]+s*uz+t*ux],mid=P(d/2);
const meshes=new Map();K.emit({add:(k,g,m,c,p)=>meshes.set(k,{v:g.v,p})});
function height(v,x,z){
 let value=null;
 for(let i=0;i<v.length;i+=24){
  const dx=x-v[i],dz=z-v[i+2],ux=v[i+8]-v[i],uz=v[i+10]-v[i+2],vx=v[i+16]-v[i],vz=v[i+18]-v[i+2],den=ux*vz-uz*vx;
  if(Math.abs(den)<1e-9)continue;
  const u=(dx*vz-dz*vx)/den,w=(ux*dz-uz*dx)/den;
  if(u>=-1e-6&&w>=-1e-6&&u+w<=1.000001)value=Math.max(value??-Infinity,v[i+1]+u*(v[i+9]-v[i+1])+w*(v[i+17]-v[i+1]));
 }
 return value;
}
test('the open channel retains the two horizontal pool levels and a supported shallow reach',()=>{
 const north=meshes.get(K.northKey),south=meshes.get(K.southKey);
 assert.deepEqual(Array.from(north.p).slice(0,2),[4,280]);assert.deepEqual(Array.from(south.p).slice(0,2),[4,278]);
 for(const [mesh,level] of [[north,-.55],[south,-.45]]){
  for(let i=0;i<mesh.v.length;i+=8){assert.equal(mesh.v[i+1],level);assert(mesh.v[i+4]>.9999);}
 }
 assert(Math.abs(height(north.v,...mid)+.55)<1e-6);
 assert(Math.abs(K.sectionAt(...mid)+.79)<.0001);
 assert.equal(height(north.v,-439.92,-40.4),null);assert.equal(height(south.v,-439.92,-40.4),null);
 assert(Math.abs(K.sectionAt(-439.92,-40.4)+.42)<.0001);
 // A tapered shoreline meets the same graded toe, on both sides of the shallow middle.
 const wetEdge=(mesh,x,z)=>{
  const indices=[];for(let i=0;i<mesh.v.length;i+=8)if(Math.hypot(mesh.v[i]-x,mesh.v[i+2]-z)<.001)indices.push(i);
  assert(indices.length>0);const i=indices[0];assert(Math.abs(K.sectionAt(x,z)-mesh.v[i+1])<.0002);
 };
 wetEdge(north,-441.32-.52,-44.2);wetEdge(south,-438.52+.58,-36.3);
 assert.equal(K.contains(...a),false);assert.equal(K.contains(...b),false);
});
test('the earth shoulder curves into the adjoining grass and has continuous light across triangles',()=>{
 const soil=T.warp(K.bankKey,{v:meshes.get(K.bankKey).v}).v,normals=new Map(),cover=new Set();
 let smoothTriangles=0,graded=0;
 for(let i=0;i<soil.length;i+=24){
  const a=soil.subarray(i,i+3),b=soil.subarray(i+8,i+11),c=soil.subarray(i+16,i+19);
  const normal=Y.M.norm(Y.M.cross(Y.M.sub(b,a),Y.M.sub(c,a)));
  if(normal[1]<.1)continue;
  graded++;
  for(const j of [i,i+8,i+16]){
   const key=Array.from(soil.subarray(j,j+3),v=>Math.round(v*10000)).join(',');
   const n=soil.subarray(j+3,j+6),other=normals.get(key);
   assert(Math.abs(Math.hypot(...n)-1)<.00001);
   if(other)assert(Math.hypot(...Y.M.sub(n,other))<.00001);
   normals.set(key,n);cover.add(Math.round(soil[j+6]*10));
   assert.equal(soil[j+7],-16384);
  }
  if(Math.hypot(...Y.M.sub(soil.subarray(i+3,i+6),soil.subarray(i+11,i+14)))>.03)smoothTriangles++;
 }
 assert(cover.size===11&&smoothTriangles/graded>.7);
 // Section at the surveyed bridge centre, measured from the retained wet
 // edge toward either dry end. The last part of the shoulder rounds level.
 for(const sign of [-1,1]){
  const h=t=>K.sectionAt(...P(d/2+sign*(1.05+1.02*t)));
  const lo=h(0),hi=h(.999);
  assert(Math.abs(lo+.55)<.001);
  assert(h(.85)-lo>(hi-lo)*.90);
  assert(h(.85)>h(.65)&&h(.65)>h(.25)&&hi>h(.85));
 }
});
test('the existing beam now has a downward underside and retains the original walkable deck',()=>{
 let bed,deck;Y.WestGateRoad.emit({add(k,g){if(k==='site-verge-kang741-bed')bed=T.warp(k,g).v;if(k===K.deckKey)deck=T.warp(k,g).v;}});
 const sole=height(deck,...mid);
 assert(Math.abs(sole-.74302)<.0003);
 const underside=[];for(let i=0;i<bed.length;i+=24)if(bed[i+4]<-.7)underside.push(...bed.slice(i,i+24));
 const lower=height(underside,...mid);assert(Number.isFinite(lower)&&Math.abs(sole-lower-.26)<.0002);
 assert(lower+.55>1&&T.deckTop(K.deckKey),'open daylight under the original beam');
});
const prepared=path.join(root,'assets/runtime-v46/scene/relief-walkways.json');
test('prepared shoes cross the stone deck in either direction and stop at the water off its side',{skip:!fs.existsSync(prepared)},()=>{
 T.registerDecks(JSON.parse(fs.readFileSync(prepared)));
 const graph={nodes:[{},{}],edges:[{a:0,b:1,points:[a,b],w:2}]},w=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:graph});
 for(const [start,end] of [[a,b],[b,a]]){
  assert(w.enter(start,Math.atan2(end[0]-start[0],start[1]-end[1])));
  for(let i=0;i<128;i++)w.move(1,0,d/128/2.1);
  assert(Math.hypot(w.position[0]-end[0],w.position[1]-end[1])<.001);
 }
 assert(Math.abs(T.walkFloor(...mid,true)-.74302)<.0003);
 const wet=P(d/2,2.3);assert.equal(T.walkFloor(...wet,true),null);assert.equal(w.allowed(wet),false);
 for(const start of [P(-.5,2.3),P(d+.5,2.3)]){
  const wet=P(d/2,2.3);
  assert(w.allowed(start));w.position=start;w.supportPoint=null;w.yaw=Math.atan2(wet[0]-start[0],start[1]-wet[1]);
  for(let i=0;i<90;i++)w.move(1,0,.03);
  assert(w.allowed(w.position)&&Math.hypot(w.position[0]-wet[0],w.position[1]-wet[1])>.7);
  assert(Math.abs(w.supportHeight()-T.walkFloor(...w.position))<.001,'shoes follow the dry descending bank');
 }
 for(const t of [-2,2]){
  const side=P(d/2,t);assert(w.enter(mid,Math.atan2(side[0]-mid[0],mid[1]-side[1])));
  for(let i=0;i<60;i++)w.move(1,0,.03);
  const advanced=Math.hypot(w.position[0]-mid[0],w.position[1]-mid[1]);
  assert(advanced>.25&&advanced<.8,'the stone parapet stops a sideways step');
 }
});
