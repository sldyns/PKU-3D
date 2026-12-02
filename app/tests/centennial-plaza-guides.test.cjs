'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const compile=require('../tools/centennial-plaza-guides.cjs');
const {pavingFaces}=require('../tools/red-lake-guides.cjs').surfaceGeometry;

test('Hall route crosses the road, continuous stone field, gallery and porch without changing width',()=>{
 const terrain={height:(x,z)=>4+.01*x+.02*z,objectHeight:()=>4};
 const Y={CampusTerrain:terrain,AlumniSpring:{world:(x,z)=>[x,z]},
  CentennialPorch:{plaza:{height:.205,boundary:[[2,-2],[7,-2],[7,2],[2,2]]}},
  NewSunNorthCourt:{top:.22}};
 const packet={points:[],paving:[],courts:new Map([[45,[]],[195,[]]])};
 function slab(indices,x,X,z,Z,height){
  const i=packet.points.length/3;
  for(const [a,b] of [[x,z],[X,z],[X,Z],[x,Z]])packet.points.push(a,height(a,b),b);
  indices.push(i,i+1,i+2,i,i+2,i+3);
 }
 const raised=h=>(x,z)=>terrain.height(x,z)+h;
 slab(packet.paving,0,10,-1,1,raised(.12));
 slab(packet.paving,6,8,-1,1,raised(.224));
 slab(packet.courts.get(45),7.5,9,.3,.9,raised(.55));
 slab(packet.paving,0,10,3,5,raised(.155));
 slab(packet.courts.get(195),3,6,3,5,()=>4.22);
 slab(packet.courts.get(195),3,6,3,5,()=>5.85);
 const graph={edges:[
  {id:1490,source:'way/1160812166',points:[[0,0],[10,0]]},
  {id:1371,source:'way/1157605811',points:[[0,4],[10,4]]},
  {id:1489,source:'way/1160812166',points:[[0,0],[10,0]]}]};
 const meshes=compile(Y,graph,packet,id=>{
  const z=id===1371?4:0,r=.9;
  return [[0,z-r],[10,z-r],[10,z+r],[0,z-r],[10,z+r],[0,z+r]]
   .flatMap(([x,z])=>[x,terrain.height(x,z)+.32,z,0,1,0,0,0]);
 });
 assert.deepEqual(Object.keys(meshes),['1371','1490']);
 function floor(id,x,z){
  const points=meshes[id],paving=Array.from({length:points.length/3},(_,i)=>i);
  const faces=pavingFaces({points,paving},[x,z,x,z]);
  const values=faces.filter(({tri})=>{
   const cross=tri.map((p,i)=>{const q=tri[(i+1)%3];return (q[0]-p[0])*(z-p[2])-(q[2]-p[2])*(x-p[0]);});
   return cross.every(v=>v>=-1e-9)||cross.every(v=>v<=1e-9);
  }).map(face=>face.height([x,0,z]));
  return values.length?Math.max(...values):null;
 }
 for(const [x,z,h] of [[1,0,.12],[3,0,.205],[6.5,0,.224],[7.8,0,.224],[7.8,.6,.55],[9.3,0,.12]]){
  assert.ok(Math.abs(floor(1490,x,z)-terrain.height(x,z)-h)<.000002);
 }
 assert.equal(floor(1490,3,1.1),null);
 assert.ok(Math.abs(floor(1371,2,4)-raised(.155)(2,4))<.000002);
 assert.ok(Math.abs(floor(1371,4,4)-4.22)<.000002);
});

const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const scene=path.join(app,'assets/runtime-v46/scene/manifest.json');
const floors=path.join(app,'assets/runtime-v46/scene/relief-walkways.json');

test('mapped Hall paths, their shared turn and swept walks clear the stone beds and east piers in both directions',
 {skip:!fs.existsSync(scene)||!fs.existsSync(floors)},()=>{
 const ctx=vm.createContext({YY:{},atob,Float32Array,performance});
 const read=file=>fs.readFileSync(path.join(app,file),'utf8');
 for(const module of ['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30',
  'landscape-v42','water392-road316','hall45-entry','south-studentcenter46','central-landmarks','campus-terrain','walk-network']){
  vm.runInContext(read('src/'+module+'.js'),ctx,{filename:module});
 }
 const viewer=read('src/app-v29.js');
 vm.runInContext(viewer.slice(0,viewer.indexOf('/* Time-based orbit transitions')),ctx);
 const Y=ctx.YY,T=Y.CampusTerrain,{campus}=JSON.parse(fs.readFileSync(scene));
 T.configure(JSON.parse(read('data/campus-relief.json')));
 T.registerDecks(JSON.parse(fs.readFileSync(floors)));
 const graph=Y.WalkNetwork.walkingGraph(campus.network),walker=Y.WalkNetwork.createWalker(Y.CAMPUS,campus);
 function walk(line){
  walker.position=line[0];walker.supportPoint=null;
  if(!walker.canStand(line[0]))return false;
  for(let i=1;i<line.length;i++){
   const a=line[i-1],b=line[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.08);
   for(let k=1;k<=n;k++)if(!walker.tryStep(a.map((v,j)=>v+(b[j]-v)*k/n)))return false;
  }
  return true;
 }
 for(const id of [1375,1376,1489]){
  const raw=campus.network.edges[id],edge=graph.edges[id],f=Y.CAMPUS.features.find(f=>f.properties.id===edge.source);
  const mapped=f.properties.modelPlan.coordinates;
  const expected=Y.CentennialPorch.passage(raw.source,raw.points);
  assert.deepEqual(edge.points,expected);
  assert.deepEqual(graph.nodes[edge.a].p,edge.points[0]);
  assert.deepEqual(graph.nodes[edge.b].p,edge.points.at(-1));
  for(const p of expected)assert(mapped.some(q=>q[0]===p[0]&&q[1]===p[1]));
  for(const line of [edge.points,edge.points.slice().reverse()])assert(walk(line),String(id));
  assert.equal(walk(raw.points),false,'original route into the stone remains blocked');
 }
 // Traverse the formerly blocked shared junction without resetting the foot.
 const garden=[...graph.edges[1375].points,...graph.edges[1376].points.slice(1),...graph.edges[1377].points.slice(1)];
 const gallery=[...graph.edges[1489].points,...graph.edges[1490].points.slice(1)];
 for(const joined of [garden,gallery])assert(walk(joined)&&walk(joined.slice().reverse()));
});
