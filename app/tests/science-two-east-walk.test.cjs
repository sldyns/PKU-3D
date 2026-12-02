'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(app,f),'utf8');
const env=vm.createContext({YY:{},Float32Array,atob,performance});
for(const name of ['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30',
 'landscape-v42','campus-terrain','science-two-east-passage','science-two-east-facade','science-two-parked-bicycle','science-two-east-forecourt','walk-network'])
 vm.runInContext(read('src/'+name+'.js'),env,{filename:name});
const visitor=read('src/app-v29.js');
vm.runInContext(visitor.slice(0,visitor.indexOf('/* Time-based orbit transitions')),env);
const Y=env.YY,T=Y.CampusTerrain,P=Y.ScienceTwoEastPassage;
T.configure(JSON.parse(read('data/campus-relief.json')));
const road=Y.CAMPUS.features.find(f=>f.properties.id==='way/1182823482');
const network=Y.Network.build([{points:road.geometry.coordinates,w:road.properties.width,source:road.properties.id}]);

// Build only this entrance from the same native instance rows as the relief bake.
function entrance(shops=false){
 const bake=require('../tools/science-two-east-walk.cjs')(Y),obstacles=[],courts=new Map();
 function add(key,g,m,color,props){
  const row=new Float32Array(28);row.set(m);row.set(props,20);
  row[13]+=T.objectHeight(row[21],row[12],row[14]);
  bake.collect(key,()=>g,row,(id,tri)=>{
   if(!courts.has(id))courts.set(id,[]);
   courts.get(id).push(...tri.flat());
  },(id,tri)=>obstacles.push(...tri.flat()));
 }
 P.emit({add});
 if(shops){
  Y.ScienceTwoEastFacade.emit({add});
  Y.ScienceTwoEastForecourt.emit({terrain:T,add(key,...args){if(key==='science2-east-shop-planter')add(key,...args);}});
 }
 // Native dimensions of the west plinth and its first low condenser.
 function box(key,u0,u1,v0,v1,y0,y1){
  const p=P.point((u0+u1)/2,(v0+v1)/2),yaw=Math.atan2(.048203398,.998837535);
  add(key,Y.Geo.box(),Y.M.transform([p[0],(y0+y1)/2,p[1]],[u1-u0,y1-y0,v1-v0],yaw),'',[0,26,0,0]);
 }
 box('v19-ground-plinth',17.57,44.874,-20.095,-.845,.15,.79);
 box('v19-ac-body',20.589,21.609,-.79,-.310,1.053,1.713);
 const floors=[];
 floors.crossingEnd=0;floors.courts=[];floors.obstacles=obstacles;floors.buildingPorches=bake.areas();
 for(const [id,xyz] of courts){
  const start=floors.length/3;floors.push(...xyz);floors.courts.push([id,start,floors.length/3]);
 }
 return {floors,bake,courts};
}
function traverse(w,points){
 w.position=points[0];w.supportPoint=null;
 assert(w.allowed(w.position)&&w.canStand(w.position),'starting position');
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.1);
  for(let j=1;j<=n;j++){
   const q=a.map((v,k)=>v+(b[k]-v)*j/n);
   assert(w.tryStep(q),'blocked at '+q);
  }
 }
}
test('the mapped road admits both walking directions and both mapped envelopes share the covered floor',()=>{
 const {floors}=entrance();T.registerDecks(floors);
 const w=Y.WalkNetwork.createWalker(Y.CAMPUS,{network}),roadLine=network.edges[0].points;
 traverse(w,roadLine);traverse(w,[...roadLine].reverse());
 const path=[P.point(-1,0),P.point(0,0),P.point(8,0),P.point(12,1.9),P.point(17.5,1.9),P.point(19,2.2),P.point(21,5)];
 traverse(w,path);traverse(w,[...path].reverse());
 const axis=u=>P.point(u,-.0094*u);
 traverse(w,[axis(-1),axis(17.55),axis(20.25)]);
 assert(!w.canStand(axis(20.85)),'the original low condenser blocks further straight walking');
 traverse(w,[axis(20.25),P.point(20.3,.3),P.point(22,.3),P.point(24,1)]);
 assert(!w.allowed(P.point(22,-1.1)),'south exterior plinth');
 const middle=P.point(8,0),floor=T.courtFloor(26,...middle);
 for(const v of [0,1.9]){
  const inside=P.point(18.149,v),outside=P.point(18.151,v);
  assert(Math.abs(w.surface(...inside)-w.surface(...outside))<.002,'west threshold meets the courtyard soil');
 }
 const east=P.point(-.499,0);
 assert(Math.abs(T.courtFloor(26,...east)-T.height(...east)-.12)<.002,'east threshold meets the footway');
 assert(floor>T.courtFloor(26,...P.point(17,0)),'floor follows the slight fall towards the court');
 assert.equal(T.courtFloor(25,...middle),floor);
 assert(!T.wallHits(...middle,floor+.23,floor+1.68,.22),'standing head clearance');
 assert(T.wallHits(...middle,floor+2.8,floor+3.3,.14),'soffit blocks the camera');
 for(const side of [-1,1]){
  assert(T.wallHits(...P.point(8,side*3.045),floor+.23,floor+1.68,.22),'side wall');
  assert(!w.allowed(P.point(8,side*3.55)),'closed wing');
 }
 assert(!w.allowed(P.point(19,-2)),'main building beyond the west opening');
});
test('the passage clearance stays closed with legacy packets',()=>{
 T.registerDecks([]);const w=Y.WalkNetwork.createWalker(Y.CAMPUS,{network});
 assert(w.allowed(P.point(-2,0)));assert(!w.allowed(P.point(5,0)));assert(!w.allowed(network.edges[0].points.at(-1)));
});
test('the mapped guide ends on the threshold and retains its surveyed width and exterior grade',()=>{
 const {bake,courts,floors}=entrance();T.registerDecks(floors);
 const points=courts.get(25),paving=Array.from({length:points.length/3},(_,i)=>i);
 const edge=network.edges[0],mesh=Y.Geo.ribbon(edge.points,edge.w,.32);
 for(let i=0;i<mesh.v.length;i+=8)mesh.v[i+1]+=T.height(mesh.v[i],mesh.v[i+2]);
 const guides=bake.guides(network,{points,courts:new Map([[25,paving]])},()=>mesh.v);
 const strip=guides[edge.id],levels=new Set();let area=0;
 for(let i=0;i<strip.length;i+=9){
  const [x,y,z,ax,ay,az,bx,by,bz]=strip.slice(i,i+9);
  area+=Math.abs((ax-x)*(bz-z)-(az-z)*(bx-x))/2;
  const u=P.local((x+ax+bx)/3,(z+az+bz)/3)[0],entry=u>-.5;levels.add(entry);
  if(entry){
   const supported=T.courtFloor(26,(x+ax+bx)/3,(z+az+bz)/3);
   assert(Math.abs((y+ay+by)/3-supported)<1e-5,'guide stays on native threshold triangles');
  }
 }
 assert.equal(levels.size,2);assert(Math.abs(area-edge.length*edge.w)<.002);
});

test('the native shop plinth and northern return enclose the shops while their former footprint carries outdoor feet',()=>{
 const {floors}=entrance(true);T.registerDecks(floors);
 const w=Y.WalkNetwork.createWalker(Y.CAMPUS,{network});
 for(const u of [-6,-3,-1.6]){
  const p=[P.point(u,-43.8),P.point(u,-5.7)];traverse(w,p);traverse(w,p.reverse());
 }
 for(const v of [-41,-31.2,-15,-5.9]){
  traverse(w,[P.point(-9,v),P.point(-.36,v)]);
  assert(!w.allowed(P.point(-.16,v)),'continuous base at '+v);
 }
 assert(!w.allowed(P.point(-3,-44.85)),'retained north range');
 const turn=P.point(-3,-44.575),datum=T.objectHeight(26,...turn);
 assert(T.wallHits(...turn,datum+1,datum+1.9,.10),'native north return');
 const glass=P.point(.23,-28);
 assert(T.wallHits(...glass,datum+1.3,datum+1.6,.10),'closed shop glazing');
 for(const v of [-20.79,-27.73,-34.67]){
  const stone=P.point(-1.09,v),soil=T.height(...stone);
  assert(T.wallHits(...stone,soil+.23,soil+1.68,.22),'solid planter toe');
  assert(!T.wallHits(...stone,soil+1.5,soil+1.7,.10),'view above the stone');
 }
 traverse(w,[P.point(-1,-5.7),P.point(-1,0),P.point(12,0)]);
});
