'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),read=file=>fs.readFileSync(path.join(root,file),'utf8');
const ctx=vm.createContext({YY:{},atob,performance}),Y=ctx.YY;
for(const file of ['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','qiu-north-steps','qiu-west-ramp','walk-network']){
 vm.runInContext(read('src/'+file+'.js'),ctx,{filename:file});
}
const viewer=read('src/app-v29.js');vm.runInContext(viewer.slice(0,viewer.indexOf('/* Time-based orbit transitions')),ctx);
const T=Y.CampusTerrain;T.configure(JSON.parse(read('data/campus-relief.json')));
const frame=Y.QiuNorthSteps.westFrame(),datum=frame[13]+T.objectHeight(40,frame[12],frame[14]);
const world=([x,z])=>{const p=Y.M.apply(frame,[x,0,z,1]);return [p[0],p[2]];};
const floors=[],walls=[],localMeshes=new Map();
Y.QiuWestRamp.emit({add(key,mesh,m,colour,props){
 localMeshes.set(key,mesh.v);
 assert.equal(props[1],40);const row=new Float32Array(28);row[21]=props[1];
 const part=Y.QiuWestRamp.collisionPart(key,row,0);assert.ok(part);
 const terrainY=T.objectHeight(props[1],m[12],m[14]);
 for(let i=0;i<mesh.v.length;i+=24){
  const tri=[0,8,16].map(k=>{
   const [x,y,z]=Y.M.apply(m,[...mesh.v.slice(i+k,i+k+3),1]);return [x,y+terrainY,z];
  });
  const normal=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0]));
  if(part==='stair'&&normal[1]>.25*Math.hypot(...normal))floors.push(...tri.flat());
  walls.push(...tri.flat());
 }
}});
floors.obstacles={version:2,regions:[{bounds:[399,439,417,463],mesh:walls}]};T.registerDecks(floors);
test('the plaza-side approach carries the visitor on the stone entry instead of the planted margin',()=>{
 for(const x of [-1.43,-.78,-.13]){
  for(const z of [.015,.75,1.48]){
   assert.ok(Math.abs(T.walkFloor(...world([x,z]))-datum-.08)<.001);
  }
 }
 assert.equal(T.walkFloor(...world([-5,.75])),null);
});
const endpoints=[world([-.78,-1.2]),world([-.78,18.1])];
const campus={network:{nodes:[],edges:[{a:0,b:1,w:1.8,points:endpoints}]},trees:[],fenceRuns:[]};
function traverse(w,line,reset=true){
 if(reset){w.position=world(line[0]);w.supportPoint=null;}
 const ys=[w.supportFloor()];
 for(let j=1;j<line.length;j++){
  const a=world(line[j-1]),b=world(line[j]),dx=b[0]-a[0],dz=b[1]-a[1],n=Math.ceil(Math.hypot(dx,dz)/.08);
  for(let i=1;i<=n;i++){
   const p=[a[0]+dx*i/n,a[1]+dz*i/n];if(!w.tryStep(p))return {ys,blocked:p};
   ys.push(w.supportFloor());
  }
 }
 return {ys,blocked:null};
}
test('the west return rises from the plaza through nine stone flights and comes back down on the same surfaces',()=>{
 const w=Y.WalkNetwork.createWalker(Y.CAMPUS,campus),route=[[-.78,-.8]];
 for(let i=0;i<9;i++){
  const z=2.325+i*1.65,east=[-.78,z],west=[-10.94,z];
  route.push(...(i%2?[west,east]:[east,west]));
 }
 route.push([-10.94,17.90],[-.78,17.90]);
 for(const [i,line] of [route,route.slice().reverse()].entries()){
  const {ys,blocked}=traverse(w,line,!i);assert.equal(blocked,null,JSON.stringify(blocked));
  assert.ok(Math.abs((i?ys[0]:ys.at(-1))-datum-6.4)<.002);
  assert.ok(Math.abs((i?ys.at(-1):ys[0])-datum)<.18);
  assert.ok(ys.every((y,j)=>!j||Math.abs(y-ys[j-1])<.14));
 }
});
test('west return guards enclose the lower turning nose and the gap between independent flights',()=>{
 const w=Y.WalkNetwork.createWalker(Y.CAMPUS,campus);
 for(const line of [[[-10.94,2.325],[-12.30,2.325]],[[-6,5.625],[-6,7.275]]]){
  assert.ok(traverse(w,line).blocked);
 }
});

function faceHeightAt(vertices,x,z,underside=false){
  for(let i=0;i<vertices.length;i+=24){
   const [ax,ay,az]=vertices.slice(i,i+3),dx=x-ax,dz=z-az;
   const bx=vertices[i+8]-ax,bz=vertices[i+10]-az,cx=vertices[i+16]-ax,cz=vertices[i+18]-az,det=bx*cz-bz*cx;
   if(Math.abs(det)<1e-8||(underside&&det<0))continue;
   const b=(dx*cz-dz*cx)/det,c=(bx*dz-bz*dx)/det;
   if(b>=-1e-6&&c>=-1e-6&&b+c<=1+1e-6)return ay+b*(vertices[i+9]-ay)+c*(vertices[i+17]-ay);
  }
 }

test('all four upper corners of each mid-flight pier meet the inclined slab underside',()=>{
 const decks=localMeshes.get('qiu-west-ramp-deck'),piers=localMeshes.get('qiu-west-ramp-piers');
 for(let flight=0;flight<9;flight++){
  const centreZ=2.325+flight*1.65;
  for(const x of [-6.075,-5.675])for(const z of [centreZ-.22,centreZ+.22]){
   let cap=-Infinity;
   for(let i=0;i<piers.length;i+=8){
    if(Math.abs(piers[i]-x)<1e-6&&Math.abs(piers[i+2]-z)<1e-6)cap=Math.max(cap,piers[i+1]);
   }
   const underside=faceHeightAt(decks,x,z,true);
   assert.ok(Math.abs(cap-underside)<1e-6,`flight ${flight+1} corner (${x}, ${z}): pier ${cap}, slab underside ${underside}`);
  }
 }
});

test('each of the nine turns has a single level landing and a pier and beam beneath its nose',()=>{
 const decks=localMeshes.get('qiu-west-ramp-deck'),concrete=localMeshes.get('qiu-west-ramp-piers');
 function horizontalFaces(vertices,x,z){
  const hits=[];
  for(let i=0;i<vertices.length;i+=24){
   const tri=[0,8,16].map(k=>vertices.slice(i+k,i+k+3));
   if(!tri.every(p=>Math.abs(p[1]-tri[0][1])<1e-6))continue;
   const cross=tri.map(([ax,,az],j)=>{
    const [bx,,bz]=tri[(j+1)%3];return (bx-ax)*(z-az)-(bz-az)*(x-ax);
   });
   if(cross.every(v=>v>=-1e-6)||cross.every(v=>v<=1e-6))hits.push(tri[0][1]);
  }
  return hits;
 }
 for(let i=0;i<9;i++){
  const x=i%2?-.775:-10.975,z=1.5+(i+1)*1.65;
  // Use the same bearing point on the three pieces, just off the centre joint.
  const slab=horizontalFaces(decks,x+.07,z+.05).sort((a,b)=>a-b);
  const supports=horizontalFaces(concrete,x+.07,z+.05).sort((a,b)=>a-b);
  assert.equal(slab.length,2);
  assert.equal(supports.length,4);
  assert.ok(Math.abs(supports[0]+.28)<1e-6);
  assert.ok(Math.abs(supports[1]-supports[2])<1e-6);
  assert.ok(Math.abs(supports[3]-slab[0])<1e-6);
  assert.ok(Math.abs(T.walkFloor(...world([x,z]))-datum-slab[1])<.001);
 }
});

test('the west forecourt has a three-arm tactile cue on stone and low grass confined to the margin',()=>{
 vm.runInContext(read('src/qiu-north-plaza.js'),ctx);
 const base=[],parts=new Map();
 Y.QiuNorthPlaza.emit({add(key,geometry,matrix,color,props){
  if(key==='site-walk-qiu-plaza-field')base.push(...T.warp(key,geometry).v);
  if(!key.startsWith('site-verge-qiu-forecourt-'))return;
  assert.equal(props[1],846);parts.set(key.split('-').at(-1),T.warp(key,geometry).v);
 }});
 assert.deepEqual([...parts.keys()].sort(),['grass','kerb','tactile']);
 function local(x,z){
  const dx=x-frame[12],dz=z-frame[14];return [dx*frame[0]+dz*frame[2],dx*frame[8]+dz*frame[10]];
 }
 const tactile=parts.get('tactile'),zones=new Set(),checked=new Map();
 for(let i=0;i<tactile.length;i+=8){
  const [x,y,z]=tactile.subarray(i,i+3),[u,v]=local(x,z);
  assert.ok(u>=-19.05&&u<=-13.96&&v>=-2.65&&v<=-.24);
  const coord=x+','+z;
  if(!checked.has(coord))checked.set(coord,faceHeightAt(base,x,z));
  const rise=y-checked.get(coord);assert.ok(rise>=.0004&&rise<=.0061,'raised relief must be supported by paving');
  if(u<-18.94)zones.add('west');if(u>-14.3)zones.add('east');if(v>-.5)zones.add('south');
  if(Math.hypot(u+18.3,v+2.22)<.12)zones.add('junction');
 }
 assert.equal(zones.size,4);
 for(const part of ['grass','kerb']){
  const mesh=parts.get(part);let lo=Infinity,hi=-Infinity;
  for(let i=0;i<mesh.length;i+=8){
   const [x,y,z]=mesh.subarray(i,i+3),[u,v]=local(x,z),dy=y-T.height(x,z);
   assert.ok(u>=-11.69&&u< -1.69&&v>=.03&&v<=1.43,'leave the 1.55 m east mouth and turning deck clear');
   lo=Math.min(lo,dy);hi=Math.max(hi,dy);
  }
  assert.ok(lo<=.021&&hi>=.139&&hi<.19,'root on the soil and stay below the lowest guard');
 }
});
