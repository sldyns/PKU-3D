'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(app,f),'utf8');
const packet='assets/runtime-v46/scene/relief-walkways.json',present=fs.existsSync(path.join(app,packet));
const env=vm.createContext({YY:{},Float32Array,atob,performance});
for(const n of ['data','math','geometry','visibility','west-lake-fish','models','footprints','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','walk-network']){
 vm.runInContext(read('src/'+n+'.js'),env,{filename:n});
}
const visitor=read('src/app-v29.js');vm.runInContext(visitor.slice(0,visitor.indexOf('/* Time-based orbit transitions')),env);
const Y=env.YY,T=Y.CampusTerrain;T.configure(JSON.parse(read('data/campus-relief.json')));
if(present)T.registerDecks(JSON.parse(read(packet)));
const road=[-160.60957,-112.32457],shore=[-153.16180,-129.21696],low=[-149,-130.4];
function walker(p){
 const graph={nodes:[{},{}],edges:[{a:0,b:1,points:[road,shore],w:2}]};
 const w=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:graph});
 assert(w.enterNearby(p));assert(Math.hypot(w.position[0]-p[0],w.position[1]-p[1])<.001);return w;
}
function move(w,p){
 const dx=p[0]-w.position[0],dz=p[1]-w.position[1],distance=Math.hypot(dx,dz),n=Math.ceil(distance/.026);
 w.yaw=Math.atan2(dx,-dz);
 for(let i=0;i<n;i++)w.move(1,0,distance/n/2.1);
 return Math.hypot(p[0]-w.position[0],p[1]-w.position[1]);
}
test('the dry landward fish-bank soil carries feet below the height of adjacent water',{skip:!present},()=>{
 const w=walker(shore);
 // Heights from independent vertical rays on both baked soil meshes. The last
 // sample sits 0.1 mm below the former dry-crossing cutoff on a sloped triangle.
 for(const [x,z,y] of [[-149,-130.4,-.61912522],[-149.8,-129.4,-.69045498],[-153,-137.4,-.65203112],[-151.6,-137.4,-.59512452]]){
  assert(w.allowed([x,z]));assert.equal(T.walkFloor(x,z,true),null);
  assert(Math.abs(T.walkFloor(x,z)-y)<.001);assert(Math.abs(w.surface(x,z)-y)<.001);
 }
});
test('visitors can return to path 103 from the exposed shore and cannot continue into the lake',{skip:!present},()=>{
 const w=walker(road),p=[road,shore,[-151.4,-129.45],[-149.8,-129.4],low];
 for(const point of [...p.slice(1),...p.slice(0,-1).reverse()])assert(move(w,point)<.001);
 const u=walker(shore);
 for(const point of p.slice(2))assert(move(u,point)<.001);
 for(const wet of [[-148.4,-130.2],[-148.6,-129.8],[-149,-129]]){
  assert.equal(T.walkFloor(...wet),null);assert.equal(u.allowed(wet),false);
 }
 assert(move(u,[-148.4,-130.2])>.10);assert(u.allowed(u.position));
});
function topAt(vertices,x,z){
 let top=null;
 for(let i=0;i<vertices.length;i+=24){
  const dx=x-vertices[i],dz=z-vertices[i+2],ax=vertices[i+8]-vertices[i],az=vertices[i+10]-vertices[i+2];
  const bx=vertices[i+16]-vertices[i],bz=vertices[i+18]-vertices[i+2],det=ax*bz-az*bx;
  if(Math.abs(det)<1e-10)continue;
  const u=(dx*bz-dz*bx)/det,v=(ax*dz-az*dx)/det;
  if(u<-.000001||v<-.000001||u+v>1.000001)continue;
  const h=vertices[i+1]+u*(vertices[i+9]-vertices[i+1])+v*(vertices[i+17]-vertices[i+1]);
  top=Math.max(top??-Infinity,h);
 }
 return top;
}
test('the inlet opposite the fish exposes the original ground and joins both ends of the lake ribbon',()=>{
 const ring=Y.CAMPUS.features.find(f=>f.properties.pickId===252).geometry.coordinates[0];
 const tip=ring.findIndex(([x,z])=>Math.hypot(x+132.615,z+146.810)<.02);assert(tip>=2);
 const original=Y.Geo.ribbon(ring.slice(tip-3,tip+4),1.1,.25),row=new Float32Array(28);row.set(Y.M.identity());row[20]=10;
 const opened=Y.WestLakeFish.fit('water-edge',row,original).geometry;
 const before=T.warp('water-edge',original).v,after=T.warp('water-edge',opened).v;
 let soil;
 Y.WestLakeFish.emit({add(key,g){if(key==='site-verge-west-fish-soil')soil=T.warp(key,g).v;}});
 // Registered rays on the obsolete pale band, including its tip over the drawn water.
 for(const [x,z] of [[-135.1675,-146.4286],[-133.7741,-146.5391],[-132.1109,-146.8349]]){
  const rim=topAt(before,x,z);assert(rim!==null);assert(Math.abs(rim-T.height(x,z)-.25)<.001);
  assert.equal(topAt(after,x,z),null);assert.equal(topAt(soil,x,z),null);
 }
 for(const end of [tip-1,tip+1]){
  const p=ring[end],prev=ring[end-1],next=ring[end+1],t=Y.M.norm([next[0]-prev[0],next[1]-prev[1]]);
  const toward=Y.M.norm([ring[tip][0]-p[0],ring[tip][1]-p[1]]);
  for(const side of [-.54,-.36,0,.36,.54]){
   const x=p[0]-t[1]*side,z=p[1]+t[0]*side;
   const rim=topAt(after,x-.0005*toward[0],z-.0005*toward[1]);
   const earth=topAt(soil,x+.0005*toward[0],z+.0005*toward[1]);
   assert(rim!==null&&earth!==null);assert(Math.abs(earth-rim)<.001);
   // The earthen apron intersects the mapped grassy soil at its landward toe.
   const tx=x+1.28*toward[0],tz=z+1.28*toward[1],toe=topAt(soil,tx,tz);
   assert(toe!==null&&toe<T.height(tx,tz)+.035);
  }
 }
});
