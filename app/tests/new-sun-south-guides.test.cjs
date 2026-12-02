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
test('New Sun uses separate upper and lower supports and projects the side stair on its bent walking line',()=>{
 const court=[],packet={points:[],paving:[],courts:new Map([[195,court]])};
 function slab(indices,x,X,z,Z,y){
  const i=packet.points.length/3;
  packet.points.push(x,y,z,x,y,Z,X,y,Z,X,y,z);
  indices.push(i,i+1,i+2,i,i+2,i+3);
 }
 slab(court,41,61,25,42,2.17);           // excavated stone court
 slab(court,41,58,24,34,6.67);           // entrance crossing above it
 slab(court,58,61.3,34,37,5.04);         // side stair landing and treads
 slab(court,58,61.3,37,38,4.88);
 slab(court,58,61.3,38,39,4.72);
 slab(packet.paving,58,65,24,45,4.96);  // exterior paving projects through the excavation
 const edge=(id,source,points)=>({id,source:'way/'+source,points});
 const graph={edges:[
  edge(1100,1100981979,[[55,30],[42,30]]),edge(1221,1119535553,[[55,31],[42,31]]),
  edge(1222,1119535554,[[52,31],[52,40]]),
  edge(1369,1157605809,[[62,35.5],[59.72,35.5],[59.72,40],[52,40]]),
  edge(1468,1159305417,[[69,28],[62,28]]),edge(1469,1159305417,[[62,28],[57,28]]),
  edge(1370,1157605810,[[52,40],[52,31]])]};
 const strips=compile(Y,graph,packet);
 assert.deepEqual(Object.keys(strips),['1100','1221','1222','1369','1469']);
 for(const [id,z] of [[1100,30],[1221,31]]){
  assert.ok(Math.abs(floor(strips[id],52,z)-6.67)<.00001);
  assert.ok(Math.abs(floor(strips[1222],52,32)-2.17)<.00001);
 }
 for(const [x,z,y] of [[61.8,35.5,4.96],[59.72,36,5.04],[59.72,37.5,4.88],[59.72,38.5,4.72],[59.72,40,2.17],[55,40,2.17]]){
  assert.ok(Math.abs(floor(strips[1369],x,z)-y)<.00001);
 }
 assert.equal(floor(strips[1369],57,37),null);
});
