'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),packet=process.env.PKU_BEIGONG_PACKET||path.join(app,'assets/runtime-v46/scene/relief-walkways.json');
function publicApproaches(){
 const env=vm.createContext({YY:{},Float32Array,atob,performance});
 const read=f=>fs.readFileSync(path.join(app,f),'utf8');
 for(const name of ['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','walk-network']){
  vm.runInContext(read('src/'+name+'.js'),env);
 }
 const source=read('src/app-v29.js');vm.runInContext(source.slice(0,source.indexOf('/* Time-based orbit transitions')),env);
 const Y=env.YY,t=Y.CampusTerrain;t.configure(JSON.parse(read('data/campus-relief.json')));t.registerDecks(JSON.parse(fs.readFileSync(packet)));
 const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 function approach(line){
  const w=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:{nodes:[{},{}],edges:[{a:0,b:1,points:line,w:2}]}});
  assert(w.enterNearby(line[0])&&distance(w.position,line[0])<.01);
  let blocked=null;const walked=[[...w.position]],rises=[],heights=[w.supportHeight()],stops=[];
  for(let j=1;j<line.length&&!blocked;j++){
   const a=line[j-1],b=line[j],n=Math.ceil(distance(a,b)/.033);
   for(let i=1;i<=n;i++){
    const q=a.map((v,k)=>v+(b[k]-v)*i/n),previous=w.supportHeight();
    if(!w.tryStep(q)){blocked={point:[...w.position],body:t.wallHits(...q,previous+.23,previous+1.68,.22)};break;}
    if(w.supportHeight()-previous>.10)rises.push(w.supportHeight()-previous);
    walked.push([...w.position]);heights.push(w.supportHeight());
   }
   if(!blocked)stops.push(w.supportHeight());
  }
  for(const p of walked.slice(0,-1).reverse())assert(w.tryStep(p),'returns along the same public surface');
  return {blocked,rises,heights,stops};
 }
 function solidAt(p){
  const feet=t.courtFloor(105,...p)??t.height(...p);
  return t.wallHits(...p,feet+.23,feet+1.68,.22);
 }
 return {approach,distance,solidAt};
}
test('Beigong west forecourt retains both public flights, closed stone and doors, and clear former statue locations',
 {skip:!fs.existsSync(packet)},()=>{
 const {approach,distance,solidAt}=publicApproaches();
 // Positions in metres south and west of the emitted west door.
 const world=(u,v)=>[-313.46021+.015488*u-.999880*v,-146.81154+.999880*u+.015488*v];
 for(const [x,z] of [[-317.92688,-160.62218],[-317.49698,-132.86919]]){
  assert.equal(approach([[x-.75,z],[x+.65,z]]).blocked,null,'there is no residual solid at the site of the former pedestal behind the garden rail');
  assert.equal(approach([[x,z-1.35],[x,z+1.35]]).blocked,null,'the full former base width is clear along the face of the terrace');
 }
 assert.equal(approach([world(-17,9),world(17,9)]).blocked,null,'the transverse public walk beyond the garden rails remains open');
 assert.equal(approach([world(0,33),world(0,8)]).blocked,null,'the axial public approach passes between the two outer rails');
 for(const [u,v] of [[-9.31,7.415],[10.22,6.165],[-4.1,30.337],[4.1,29.912]]){
  const garden=approach([world(u,v+2.4),world(u,v-.50)]);
  assert(garden.blocked?.body&&distance(garden.blocked.point,world(u,v+.235))<.055,'the low painted rail stops visitors on its actual garden boundary');
 }
 for(const u of [-1.4,1.4]){
  const lower=Array.from({length:9},(_,i)=>world(u,5.53-i*.320));
  const {stops,blocked}=approach([world(u,8.5),...lower,world(u,1.75),world(0,1.75),world(0,1.19),world(0,.84),world(0,.51),world(0,-.5)]);
  const levels=lower.map((_,i)=>1.117+i*.136).concat(2.205,2.205,2.336,2.467,2.598);
  assert.equal(stops.length,levels.length,'both flights reach every tread on the measured approach');
  stops.forEach((y,i)=>assert(Math.abs(y-levels[i])<.014,'public stone support '+i+' is '+y));
  assert(blocked?.body&&distance(blocked.point,[-313.85,-146.80])<.055,'closed west leaves stop the body');
 }
 for(const [u,v] of [[-4.098,4.707],[4.407,4.849]]){
  assert(solidAt(world(u,v)),'the two trees beside the former broad staircase have solid trunks');
 }
 // Both lines lie within the former 6.60 m half-width and clear the two trunks.
 for(const u of [-5.6,5.6]){
  const {rises,heights,blocked}=approach([world(u,5.82),world(u,.35)]);
  assert.equal(rises.length,0,'outside the stone cheeks the forecourt stays at grade');
  assert(Math.max(...heights)-Math.min(...heights)<.19,'no residual broad tread or landing access from below');
  assert(blocked?.body&&distance(blocked.point,world(u,3.05))<.13,'the visible west face of the platform stops the approach below its top');
 }
 const cover=approach([world(0,8.5),world(0,2.3)]);
 assert(cover.blocked?.body&&distance(cover.blocked.point,world(0,5.99))<.10,'a frontal approach stops one body radius from the glass nose');
 for(const u of [-1.4,1.4]){
  const side=approach([world(u,8.5),world(u,4.10),world(0,4.10)]);
  assert(side.blocked?.body&&distance(side.blocked.point,world(Math.sign(u)*.94,4.10))<.08,'visitors cannot enter the glazing from either flight');
 }
 for(const side of [-1,1]){
  const u=side*1.09;
  const column=approach([world(u,8.5),world(u,.55),world(side*1.58,.55)]);
  assert(column.blocked?.body&&distance(column.blocked.point,world(side*1.21,.55))<.055,'the third tread permits a lateral approach to the actual porch column');
 }
 for(const z of [-160.5,-132.7]){
  const {blocked}=approach([[-318,z],[-312,z]]);
  assert(blocked?.body&&blocked.point[0]<-314,'solid masonry behind the apron');
 }
});

test('Both East Gate lions and the Cervantes pedestal stop a visitor on all four sides',
 {skip:!fs.existsSync(packet)},()=>{
 const {approach,distance}=publicApproaches();
 const statues=[
  {name:'Cervantes',centre:[-353.6486844,59.8253772],min:.65,max:1.06},
  {name:'north lion',centre:[455.289,121.197],min:.87,max:1.16},
  {name:'south lion',centre:[455.289,145.397],min:.87,max:1.16}
 ];
 for(const {name,centre,min,max} of statues){
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const begin=[centre[0]+3*dx,centre[1]+3*dz];
   const {blocked}=approach([begin,centre]);
   assert(blocked?.body, name+' must stop a visitor at its stonework');
   const gap=distance(centre,blocked.point);
   assert(gap>=min&&gap<=max,name+' must stop within the footprint and visitor radius: '+gap);
  }
 }
});

test('Beigong garden paving, walking graph and route highlights share both path junctions',()=>{
 const c=vm.createContext({YY:{},Float32Array,atob,performance});
 for(const n of ['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30','landscape-v42','walk-network','beigong-garden']){
  vm.runInContext(fs.readFileSync(path.join(app,'src',n+'.js'),'utf8'),c,{filename:n});
 }
 const Y=c.YY,ids=[66,67,68],roads=Y.CAMPUS.features.filter(f=>ids.includes(f.properties.pickId));
 const network=Y.Network.build(roads.map(f=>({points:f.geometry.coordinates,source:f.properties.id,w:f.properties.width})));
 vm.runInContext(fs.readFileSync(path.join(app,'src/water392-road316.js'),'utf8'),c);
 const original=JSON.stringify(network),fitted=Y.WalkNetwork.walkingGraph(network);
 const source=network.edges.find(e=>e.source==='way/240825508'),spine=Y.BeigongGarden.path68;
 assert.deepEqual(Array.from(fitted.edges[source.id].points),Array.from(spine.points));
 assert.equal(JSON.stringify(network),original,'the mapped source graph is preserved');
 const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 let changed=0;
 for(const e of network.edges){
  const adjusted=fitted.edges[e.id],g=Y.Landscape42.warp(Y.Geo.ribbon(e.points,1.8,.32));
  const projected=Y.WalkNetwork.beigongGuide(g);
  if(e===adjusted){assert.equal(projected,null);continue;}
  changed++;
  const v=projected.v;
  const centre=(i,j)=>[(v[i]+v[j])/2,(v[i+2]+v[j+2])/2];
  assert(distance(centre(0,40),adjusted.points[0])<.001);
  assert(distance(centre(8,16),adjusted.points.at(-1))<.001);
  assert(distance(fitted.nodes[e.a].p,adjusted.points[0])<.001);
  assert(distance(fitted.nodes[e.b].p,adjusted.points.at(-1))<.001);
 }
 assert.equal(changed,5);
});
