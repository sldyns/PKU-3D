const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const compile=require('../tools/new-sun-south-guides.cjs');
const ctx=vm.createContext({YY:{}});
for(const file of ['math','geometry']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',file+'.js'),'utf8'),ctx);
}
const Y={...ctx.YY,StudentCenterSouth46:{world:p=>p,local:p=>p,heights:{entrance:1.85}},
 StudentCenter195SideStairs:{top:.22},NewSunBridge:{front:61.01},
 CampusTerrain:{height:()=>4.82,objectHeight:()=>4.82},WalkNetwork:{walkingGraph:g=>g}};
function floor(xyz,x,z){
 for(let i=0;i<xyz.length;i+=9){
  const [a,y,b,c,Y,d,e,h,f]=xyz.slice(i,i+9);
  const det=(c-a)*(f-b)-(d-b)*(e-a);
  const u=((x-a)*(f-b)-(z-b)*(e-a))/det,v=((c-a)*(z-b)-(d-b)*(x-a))/det;
  if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)return y+(Y-y)*u+(h-y)*v;
 }
 return null;
}
test('New Sun separates the two bridge levels and projects the south guide onto the broad stair stones',()=>{
 const court=[],packet={points:[],paving:[],courts:new Map([[195,court]])};
 function slab(indices,x,X,z,Z,y){
  const i=packet.points.length/3;
  packet.points.push(x,y,z,x,y,Z,X,y,Z,X,y,z);
  indices.push(i,i+1,i+2,i,i+2,i+3);
 }
 slab(court,41,61,25,42,2.17);           // excavated stone court
 slab(court,41,58,24,34,6.67);           // entrance crossing above it
 slab(court,61,61.6,35,47,5.04);         // upper landing
 const area=[[60,61,.22],[59,60,.06],[58,59,-.10]];
 // Baked load-bearing beds run 4 mm beneath the wearing surfaces at seams.
 for(const [left,right,level] of area)slab(court,left,right,35,47,4.82+level-.004);
 const runtime={...Y,NewSunNorthCourt:{guideFaces(south){
  assert.equal(south,true);
  return area.map(([left,right,h])=>[[right,h,35],[left,h,35],[left,h,47],[right,h,47]]);
 }}};
 slab(packet.paving,58,65,24,45,4.96);  // exterior paving projects through the excavation
 const edge=(id,source,points)=>({id,source:'way/'+source,points});
 const graph={edges:[
  edge(1100,1100981979,[[55,30],[42,30]]),edge(1221,1119535553,[[55,31],[42,31]]),
  edge(1222,1119535554,[[52,31],[52,40]]),
  edge(1369,1157605809,[[62,39],[57.5,39],[52,40]]),
  edge(1468,1159305417,[[69,28],[62,28]]),edge(1469,1159305417,[[62,28],[57,28]]),
  edge(1370,1157605810,[[52,40],[52,31]])]};
 const strips=compile(runtime,graph,packet);
 assert.deepEqual(Object.keys(strips),['1100','1221','1222','1369','1469']);
 for(const [id,z] of [[1100,30],[1221,31]]){
  assert.ok(Math.abs(floor(strips[id],52,z)-6.67)<.00001);
  assert.ok(Math.abs(floor(strips[1222],52,32)-2.17)<.00001);
 }
 for(const [x,z,y] of [[61.8,39,4.96],[61.3,39,5.04],[60.5,39,5.04],[59.5,39,4.88],[58.5,39,4.72],[57.5,39,2.17],[55,39.5,2.17]]){
  assert.ok(Math.abs(floor(strips[1369],x,z)-y)<.00001);
 }
 assert.equal(floor(strips[1369],57,37),null);
});
