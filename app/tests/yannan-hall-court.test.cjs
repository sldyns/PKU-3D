'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
function scene(){
 const env=vm.createContext({YY:{},Float32Array,performance,atob});
 for(const name of ['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30',
  'landscape-v42','campus-terrain','visibility','walk-network','yannan-hall-court']){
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
test('the dining roof spans the opposing wall faces while both end returns stop the visitor',()=>{
 const Y=scene(),court=Y.YannanHallCourt,net={network:{nodes:[],edges:[]}},tris=[];
 court.emit({add(key,g,m,color,metadata){
  if(!key.startsWith('yannan196-hall-contact-'))return;
  assert.equal(metadata[1],196);
  for(let i=0;i<g.v.length;i+=24)tris.push([0,8,16].map(j=>Y.M.apply(m,[g.v[i+j],g.v[i+j+1],g.v[i+j+2],1])));
 }});
 function highestRoof(x,z){
  let h=-Infinity;
  for(const [a,b,c] of tris){
   const ux=b[0]-a[0],uz=b[2]-a[2],vx=c[0]-a[0],vz=c[2]-a[2];
   const den=ux*vz-uz*vx;if(Math.abs(den)<1e-8)continue;
   const u=((x-a[0])*vz-(z-a[2])*vx)/den,v=(ux*(z-a[2])-uz*(x-a[0]))/den;
   if(u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7)h=Math.max(h,a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]));
  }
  return h;
 }
 const w=Y.WalkNetwork.createWalker(Y.CAMPUS,net);
 for(let x=1;x<=26;x+=.5){
  const north=320.301-(x+4.356)*.677/30.703,south=324.443-(x-.461)*4.275/81.296;
  for(const k of [0,.25,.5,.75,1]){
   const z=north+k*(south-north),h=highestRoof(x,z);
   assert(h>7.05&&h<7.40,'roof must span all the way to both old walls');
   assert(w.blocked([x,z]));
  }
 }
 for(const [start,direction,z] of [[-2.7,1,322],[28.3,-1,321.3]]){
  assert(w.enterNearby([start,z]));
  let x=start;
  for(let i=0;i<100;i++){
   if(!w.tryStep([x+.06*direction,z]))break;
   x+=.06*direction;
  }
  assert(Math.abs(x-(direction>0?.20:26.49))<.10);
  // A probe from the end wall and a camera sight line both meet the body.
  assert(w.crosses([start,z],[12,z]));
 }
 assert.equal(highestRoof(28,321.5),-Infinity);
 assert.equal(highestRoof(...court.world(0,-2)),-Infinity);
 for(const p of [[-8,322],[36.2,318],court.world(0,-2)])assert(!w.blocked(p));
});
test('only the old guards and coping inside the new contact are trimmed',()=>{
 const Y=scene(),C=Y.YannanHallCourt,geometry=Y.Geo.box();
 const row=(x,length,axis,material,height,owner=196)=>{
  const data=new Float32Array(28);data.set(Y.M.identity());data[axis]=length;
  data[5]=height;data[12]=x;data[14]=320;data[20]=material;data[21]=owner;return data;
 };
 const caps=[row(11,30.8,0,24,.30),row(11,30.86,0,25,.075),row(11,30.8,0,24,.66),row(11,30.8,0,24,.3,45)];
 const wire=[row(-4.35,30.7,4,9,0),row(-.95,0,4,9,.29),row(3,0,4,9,.29)];
 for(const [key,rows,count] of [['062-face-south-box',caps,6],['062-face-south-cyl8_1',wire,3]]){
  const original=Float32Array.from(rows.flatMap(r=>Array.from(r)));
  const out=C.fit(key,original,null,geometry);assert.equal(out.count,count);assert.equal(out.geometry,geometry);
  assert.equal(C.fit(key,out.data,out.spatial,geometry),null);
  assert.equal(out.spatial.length,count*5);
  const at=i=>out.data.subarray(i*28,i*28+28);
  if(key.endsWith('box')){
   assert.deepEqual(at(4),rows[2]);assert.deepEqual(at(5),rows[3]);
   for(const i of [0,2])assert(Math.abs(at(i)[12]+at(i)[0]/2-C.contactRing[0][0])<.00001);
   for(const i of [1,3])assert(Math.abs(at(i)[12]-at(i)[0]/2-C.contactRing[1][0])<.00001);
  }else{
   assert.deepEqual(at(2),rows[1]);
   assert(Math.abs(at(0)[12]+at(0)[4]-C.contactRing[0][0])<.00001);
   assert(Math.abs(at(1)[12]-C.contactRing[1][0])<.00001);
  }
 }
});
