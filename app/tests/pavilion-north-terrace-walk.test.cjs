'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const scene='assets/runtime-v46/scene/',read=f=>fs.readFileSync(path.join(app,f),'utf8');
const env=vm.createContext({YY:{},Float32Array,atob,performance});
for(const n of ['data','math','geometry','models','footprints','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','walk-network']){
 vm.runInContext(read('src/'+n+'.js'),env,{filename:n});
}
const viewer=read('src/app-v29.js');vm.runInContext(viewer.slice(0,viewer.indexOf('/* Time-based orbit transitions')),env);
const Y=env.YY,T=Y.CampusTerrain,prepared=fs.existsSync(path.join(app,scene,'relief-walkways.json'));
const feature=Y.CAMPUS.features.find(f=>f.properties.pickId===390),[cx,cz]=feature.properties.centre;
function point(x,n){return [cx+x*Math.cos(.02)-n*Math.sin(.02),cz-x*Math.sin(.02)-n*Math.cos(.02)];}
T.configure(JSON.parse(read('data/campus-relief.json')));
vm.runInContext(read('src/pavilion-north-terrace.js'),env);
if(prepared)T.registerDecks(JSON.parse(read(scene+'relief-walkways.json')));
const road=Y.CAMPUS.features.find(f=>f.properties.id==='way/595764197').geometry.coordinates;
const graph={nodes:[{},{}],edges:[{a:0,b:1,points:road,w:2}]};
function walk(a,b){
 const w=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:graph}),dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz),n=Math.ceil(d/.04);
 assert(w.enterNearby(a));assert(Math.hypot(w.position[0]-a[0],w.position[1]-a[1])<.001);
 w.yaw=Math.atan2(dx,-dz);
 for(let i=0;i<n;i++)w.move(1,0,d/n/2.1);
 return w;
}
test('the existing garden path remains open below the north slope along the centre and both edges',{skip:!prepared},()=>{
 const [a,b]=road.slice(4,6),dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
 for(const offset of [-.65,0,.65]){
  const p=[a[0]+offset*dz/length,a[1]-offset*dx/length],q=[b[0]+offset*dz/length,b[1]-offset*dx/length];
  for(const [start,end] of [[p,q],[q,p]]){
   const w=walk(start,end);
   assert(Math.hypot(w.position[0]-end[0],w.position[1]-end[1])<.001);
   assert(Math.abs(w.supportHeight()-T.walkFloor(...end))<.002);
  }
 }
});
test('the northern coping carries an ordinary floor, and the brick facade stops the capsule below it',{skip:!prepared},()=>{
 // The exposed face stands north of the older square plinth. Its backing
 // remains solid even where the photograph shows a few missing face bricks.
 const N=Y.PavilionNorthTerrace;
 const worldTop=T.objectHeight(390,cx,cz)+N.capY;
 for(const x of [-2.5,-.5,1.4]){
  const top=point(x,N.face+.035);
  assert(Math.abs(T.walkFloor(...top)-worldTop)<.002);
  assert.equal(T.walkFloor(...top,true),null);
  assert(Number.isFinite(T.sculptedFloor(...top)));
  const outside=point(x,N.face+.16),toe=T.sculptedFloor(...outside);
  assert(worldTop-toe>.60);
  assert(T.wallHits(...outside,toe+.23,worldTop-.05,.22));
  assert.equal(T.walkFloor(...outside),null);
  const visitor=walk(point(x,N.face+1.9),point(x,N.face-.25));
  const d=Math.hypot(visitor.position[0]-top[0],visitor.position[1]-top[1]);
  assert(d>.22);
  assert(visitor.supportHeight()<worldTop-.25);
 }
});
