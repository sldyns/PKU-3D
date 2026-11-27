'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const compile=require('../tools/red-lake-guides.cjs');
const ctx=vm.createContext({YY:{}});
for(const name of ['math','geometry'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'),ctx);
const ground=(x,z)=>.02*x+.03*z;
function at(xyz,x,z){
 const hits=[];
 for(let i=0;i<xyz.length;i+=9){
  const [ax,ay,az,bx,by,bz,cx,cy,cz]=xyz.slice(i,i+9);
  const det=(bx-ax)*(cz-az)-(bz-az)*(cx-ax);
  assert(det<0,'guide tops must face up');
  const u=((x-ax)*(cz-az)-(z-az)*(cx-ax))/det,v=((bx-ax)*(z-az)-(bz-az)*(x-ax))/det;
  if(u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7)hits.push(ay+u*(by-ay)+v*(cy-ay));
 }
 return hits;
}
function fixture(){
 const edge=(id,points,source='way/1101010420')=>({id,points,source});
 const graph={edges:[edge(0,[[0,0],[7,0]]),edge(1,[[-3,0],[0,0]]),edge(2,[[0,10],[7,10]],'way/other')]};
 const detour=[[0,0],[1,0],[2,2],[5,2],[6,0],[7,0]];
 const Y={Geo:ctx.YY.Geo,WalkNetwork:{walkingGraph:()=>({edges:[edge(0,detour),graph.edges[1],edge(2,[[0,10],[3,12],[7,10]],'way/other')]})},
  CampusTerrain:{warp:(_key,g)=>{
   const v=new Float32Array(g.v);
   for(let i=0;i<v.length;i+=8)v[i+1]+=ground(v[i],v[i+2]);
   return {v};
  }}};
 // Actual finished paving ends at z=.6; the tree detour leads over lower soil.
 const points=[[-2,-2],[-2,.6],[9,.6],[9,-2]].flatMap(([x,z])=>[x,ground(x,z)+.12,z]);
 return {Y,graph,walkways:{points,paving:[0,1,2,0,2,3]}};
}
test('only selected-source walking detours produce geometry; shared end paths retain their drawing aliases',()=>{
 const {Y,graph,walkways}=fixture();
 const strips=compile(Y,graph,walkways);
 assert.deepEqual(Object.keys(strips),['0']);
 assert.deepEqual(at(strips[0],3.5,0),[],'the abandoned straight route must be clear');
 for(const [x,z,offset] of [[.5,0,.12],[1.3,.59,.12],[1.3,.61,.02],[3,2,.02],[3,2.61,.02],[3,1.39,.02]]){
  const hits=at(strips[0],x,z);
  assert(hits.length>0);
  for(const y of hits)assert(Math.abs(y-ground(x,z)-offset)<1e-6,'follow each actual support across the pavement lip');
 }
});
test('no detour in a legacy graph leaves its prepared routes untouched',()=>{
 const {Y,graph,walkways}=fixture();
 Y.WalkNetwork.walkingGraph=()=>graph;
 assert.deepEqual(compile(Y,graph,walkways),{});
});
test('keeps the owned end cap and unions the sharp bend into one drawing surface',()=>{
 const {Y,graph,walkways}=fixture();
 const cap=new Y.Geo.Geometry();
 cap.tri([-.5,8,0],[0,8,.5],[0,8,-.5]);
 const strips=compile(Y,graph,walkways,()=>cap.v);
 const end=at(strips[0],-.2,.05);
 assert.equal(end.length,1);
 assert(Math.abs(end[0]-ground(-.2,.05)-.12)<1e-6,'cap uses the final support and not its input Y');
 for(let x=1.0153;x<2.85;x+=.1617)for(let z=.0504;z<2.72;z+=.2249)
  assert(at(strips[0],x,z).length<=1,'covered bend interior must not blend twice');
});
