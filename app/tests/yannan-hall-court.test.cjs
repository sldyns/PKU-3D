'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
function scene(){
 const env=vm.createContext({YY:{},Float32Array,performance,atob});
 for(const name of ['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30',
  'landscape-v42','campus-terrain','walk-network','yannan-hall-court']){
  vm.runInContext(read('src/'+name+'.js'),env);
 }
 const app=read('src/app-v29.js');
 vm.runInContext(app.slice(0,app.indexOf('/* Time-based orbit transitions')),env);
 env.YY.CampusTerrain.configure(JSON.parse(read('data/campus-relief.json')));
 return env.YY;
}
function areaXZ(vertices){
 let total=0;
 for(let i=0;i<vertices.length;i+=24){
  const ax=vertices[i+8]-vertices[i],az=vertices[i+10]-vertices[i+2];
  const bx=vertices[i+16]-vertices[i],bz=vertices[i+18]-vertices[i+2];
  total+=Math.abs(ax*bz-bx*az)*.5;
 }
 return total;
}
test('the tilted plaza loses only the courtyard opening and preserves its vertex attributes',()=>{
 const Y=scene(),court=Y.YannanHallCourt;
 const g=new Y.Geo.Geometry(),normal=[0,1,0];
 function triangle(a,b,c){for(const [x,z] of [a,b,c])g.vertex([x,.2*x-.1*z,z],normal,[x/4,z/8]);}
 triangle([10,299],[55,344],[55,299]);
 triangle([10,299],[10,344],[55,344]);
 triangle([399,499],[401,502],[403,495]);
 const input=Float32Array.from(g.v),outside=input.slice(-24);
 for(const key of ['ground-plate-0-top-pond-ground-cut-0','geographic-basemap-pond-ground-cut-1','campus-land-pond-ground-cut-2']){
  const revised=court.cutGround(key,{v:input});
  assert(revised);
  assert(Math.abs(areaXZ(input)-areaXZ(revised.v)-24.57)<.001);
  assert.deepEqual(Array.from(revised.v.slice(-24)),Array.from(outside));
  assert.equal(court.cutGround(key,revised),null);
  for(let i=0;i<revised.v.length;i+=8){
   const [x,y,z,nx,ny,nz,u,v]=revised.v.subarray(i,i+8);
   assert(Math.abs(y-(.2*x-.1*z))<.00001);
   assert(Math.abs(u-x/4)<.00001&&Math.abs(v-z/8)<.00001);
   assert.deepEqual([nx,ny,nz],[0,1,0]);
  }
 }
 assert.equal(court.cutGround('footpaths-pond-ground-cut-6',{v:input}),null);
});
test('the three visitor lines descend every drawn tread, stop at the closed doors, and return to the plaza',()=>{
 const Y=scene(),court=Y.YannanHallCourt,net={network:{nodes:[],edges:[]}};
 const base=Y.CampusTerrain.objectHeight(196,32,322.71);
 const levels=new Set();
 court.emit({add(key,g,m,col,meta){
  assert.equal(meta[1],196);assert(g.v.every(Number.isFinite));
  if(key==='yannan196-hall-court-paving'){
   for(let i=0;i<g.v.length;i+=24){
    const y=g.v[i+1];assert.equal(y,g.v[i+9]);assert.equal(y,g.v[i+17]);
    levels.add(Math.round(1e5*(y+base)));
   }
  }
 }});
 assert.equal(levels.size,10);
 for(const u of [-.95,0,.95]){
  const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,net);
  const start=court.world(u,-8.02),path=[],visited=new Set();
  assert(walker.enterNearby(start));
  for(let i=1;i<=160;i++){
   const v=-8.02+i*.048,p=court.world(u,v);
   if(!walker.tryStep(p))break;
   path.push(p);
   if(v>-6.3)visited.add(Math.round(1e5*walker.supportHeight()));
  }
  assert.deepEqual(visited,levels);
  assert(!walker.tryStep(court.world(u,-.32)),'closed door must stop a walker');
  for(const p of path.slice(0,-1).reverse())assert(walker.tryStep(p));
  assert(walker.tryStep(start));
 }
 for(const side of [-1,1]){
  const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,net);
  assert(walker.enterNearby(court.world(0,-1.55)));
  for(let i=1;i<=30;i++)assert(walker.tryStep(court.world(side*i*.05,-1.55)));
  assert(!walker.tryStep(court.world(side*1.80,-1.55)),'side coping and rail must block lateral passage');
 }
});
