'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(app,f),'utf8');
const packet='assets/runtime-v46/scene/relief-walkways.json',present=fs.existsSync(path.join(app,packet));
const env=vm.createContext({YY:{},Float32Array,atob,performance});
for(const n of ['data','math','geometry','models','footprints','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','walk-network']){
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
