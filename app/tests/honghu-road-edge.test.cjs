'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(app,file),'utf8');
const env=vm.createContext({YY:{},Float32Array,atob,performance});
for(const name of ['data','math','geometry','models','footprints','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','walk-network']){
 vm.runInContext(read('src/'+name+'.js'),env,{filename:name});
}
const visitor=read('src/app-v29.js');
vm.runInContext(visitor.slice(0,visitor.indexOf('/* Time-based orbit transitions')),env);
const Y=env.YY,T=Y.CampusTerrain;
T.configure(JSON.parse(read('data/campus-relief.json')));
// These are the opposite edges of the rendered road at the pavilion approach,
// in the order of travel from west to east. Positive offset is bare ground.
const edges=[
 [[-302.10636,-310.10304],[-296.62693,-306.21098],1],
 [[-300.24764,-313.64496],[-293.37707,-308.54302],-1]
];
function point([a,b,sign],along,offset){
 const x=b[0]-a[0],z=b[1]-a[1],length=Math.hypot(x,z);
 return [a[0]+along*x-offset*sign*z/length,a[1]+along*z+offset*sign*x/length];
}
function routes(){
 const paths=[];
 for(const edge of edges){
  for(const s of [.42,.56,.72])paths.push([point(edge,s,-.21),point(edge,s,.21),edge]);
  for(const t of [-.025,.025])paths.push([point(edge,.4,t),point(edge,.75,t),edge]);
 }
 return paths;
}
function checkWalker(w){
 for(const [p,q,edge] of routes()){
  for(const [from,to] of [[p,q],[q,p]]){
   assert(w.enterNearby(from));
   assert(Math.hypot(w.position[0]-from[0],w.position[1]-from[1])<.001);
   const dx=to[0]-from[0],dz=to[1]-from[1],distance=Math.hypot(dx,dz);
   const n=Math.ceil(distance/.021);w.yaw=Math.atan2(dx,-dz);
   for(let i=0;i<=n;i++){
    if(i)w.move(1,0,distance/n/2.1);
    const [x,z]=w.position,[a,b,sign]=edge;
    const side=sign*((b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]))/Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(Math.abs(side)>.0001){
     const expected=T.height(x,z)+(side>0?.02:.12);
     assert(Math.abs(w.supportHeight()-expected)<.001,`wrong road support at ${x},${z}`);
    }
   }
   assert(Math.hypot(w.position[0]-to[0],w.position[1]-to[1])<.001);
  }
 }
}
const graph={nodes:[{},{}],edges:[{a:0,b:1,points:[[-300,-312],[-295,-308]],w:4}]};
test('the Red Lake Road bends end at the drawn edging on both sides in procedural and cooked walks',()=>{
 checkWalker(Y.WalkNetwork.createWalker(Y.CAMPUS,{network:graph}));
 const packet='assets/runtime-v46/scene/relief-walkways.json';
 if(fs.existsSync(path.join(app,packet))){
  T.registerDecks(JSON.parse(read(packet)));
  checkWalker(Y.WalkNetwork.createWalker(Y.CAMPUS,{network:graph}));
 }
});
test('the western garden bend and its route guide sit on the pavilion mound datum',()=>{
 const way=Y.CAMPUS.features.find(f=>f.properties.id==='way/1100821748');
 const [a,b,c]=way.geometry.coordinates,datum=T.objectHeight(390,-296.3645,-330.4495);
 for(const [key,points,width,offset] of [
  ['footpaths-pond-ground-cut-6',[a,b,c],way.properties.width,.12],
  ['route-1072',[a,b],1.8,.32],['route-1073',[b,c],1.8,.32]
 ]){
  const path=Y.Landscape42.warp(Y.Geo.ribbon(points,width,offset));
  const fitted=T.warp(key,path).v;
  let count=0;
  for(let i=0;i<fitted.length;i+=8){
   const x=fitted[i],z=fitted[i+2];
   if(Math.hypot(x-b[0],z-Math.max(b[1],Math.min(b[1]+8,z)))>2.4||T.height(x,z)>datum-.035)continue;
   // The finely tessellated ribbon interpolates the analytic hill between
   // its original vertices. TIN clipping can add vertices on those planes.
   const expected=Y.Landscape42.elevation(x,z)+datum+offset;
   assert(Math.abs(fitted[i+1]-expected)<.011);
   count++;
  }
  assert(count>8,key);
 }
});
