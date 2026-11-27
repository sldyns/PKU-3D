'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),compile=require('../tools/science-two-porch-guide.cjs');
test('1510 retains both ends and follows the actual porch floor triangles, independently of 9026',()=>{
 const centre=405.7,startZ=316,endZ=325;
 const xyz=(x,z,y)=>[centre+x,y,z],quad=(l,r,a,b,y)=>[
  xyz(l,a,y),xyz(l,b,y),xyz(r,b,y),xyz(l,a,y),xyz(r,b,y),xyz(r,a,y)];
 const old=quad(-.85,.85,startZ,endZ,3.992).flatMap(p=>[...p,0,1,0,0,0]);
 const levels=[[316,317,4.105],[317,317.35,3.969],[317.35,317.70,3.833],[317.70,321,3.792]];
 const deck=levels.flatMap(([a,b,y])=>quad(-1.2,1.2,a,b,y)).flat(),walk={points:deck,courts:new Map([[26,Array.from({length:deck.length/3},(_,i)=>i)]])};
 const source={id:1510,source:'way/1160812178',points:[[408.128,358.752],[405.711,316.382]]};
 const porch={cut:{cutPolygons:[[[404,316],[407,316],[407,321],[404,321]]]}};
 const got=compile({edges:[source,{id:9026,source:'arrival/26',points:source.points}]},walk,()=>old,porch);
 assert.deepEqual(Object.keys(got),['1510']);
 const g=got[1510],extent=[Infinity,-Infinity];let area=0;
 for(let i=0;i<g.length;i+=9){
  const a=g.slice(i,i+3),b=g.slice(i+3,i+6),c=g.slice(i+6,i+9);
  const signed=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);assert(signed>0);area+=signed/2;
  for(const p of [a,b,c]){extent[0]=Math.min(extent[0],p[2]);extent[1]=Math.max(extent[1],p[2]);}
  const middle=(a[2]+b[2]+c[2])/3,h=levels.find(([l,r])=>middle>=l&&middle<r)?.[2]??3.792;
  assert([a,b,c].every(p=>Math.abs(p[1]-h)<1e-8));
 }
 assert.equal(extent[0],startZ);assert.equal(extent[1],endZ);assert(Math.abs(area-1.7*(endZ-startZ))<1e-7);
});
