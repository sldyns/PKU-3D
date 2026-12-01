'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const ctx=vm.createContext({YY:{},Float32Array});
for(const lib of ['math','geometry','footprints','visibility','climbing-wall-inscription']){
 vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../src',lib+'.js'),'utf8'),ctx,{filename:lib});
}
const Y=ctx.YY,F=Y.ClimbingWallInscription,r=.24012303081,c=Math.cos(r),s=Math.sin(r);
function record(u,z,y,scale,id=177){return [...Y.M.transform([114.5+c*u+s*z,y,-291-s*u+c*z],scale,r),.3,.4,.5,1,29,id,0,0,0,0,1,1];}
test('four photo-traced columns run down the east face and the four eagle forms retain their separate ink',()=>{
 const meshes={};F.emit({add(k,g,m,col,meta){assert.equal(meta[1],177);assert(g.v.every(Number.isFinite));meshes[k.split('-').pop()]=g;}});
 const occupied={ink:new Set(),eagles:new Set()};
 for(const k of ['ink','eagles']){const g=meshes[k];
  for(let i=0;i<g.v.length;i+=8){const [u,y,z,n]=g.v.slice(i,i+4);if(Math.abs(u-(k==='eagles'?.133:.13))>1e-6)continue;
   assert(n>.999);const col=Math.floor((4.70-z)*4/2.92),row=Math.floor((12.45-y)*7/5.11);
   assert(col>=0&&col<4&&row>=0&&row<7);occupied[k].add(4*row+col);
  }
 }
 assert.equal(occupied.ink.size,24);assert.deepEqual([...occupied.eagles].sort(),[4,5,6,7]);
 assert(meshes.traces.v.length&&meshes.pigment.v.length);
 assert(Math.min(...meshes.traces.v.filter((_,i)=>i%8===0))<Math.min(...meshes.pigment.v.filter((_,i)=>i%8===0)));
 for(let i=0;i<meshes.seal.v.length;i+=8)assert(meshes.seal.v[i+5]>.999);
});
test('only native climbing holds in the inscription cells and the one intersecting rope are adjusted',()=>{
 const sphere=Y.Geo.sphere(),beam=Y.Geo.cylinder();
 const holds=[],segments=[[-9.5,9,12.8],[0,10,15],[9.5,9,12.8]];
 for(const [z,w,h] of segments)for(let row=0;row<Math.ceil(h/2);row++)for(let col=0;col<3;col++)for(let j=0;j<5;j++){
  const hh=Math.min(2,h-row*2),u=.20+(col===1&&row>2?.42:0),v=z+(col-1)*w/3+Math.sin(row*9+col*7+j)*w*.105;
  holds.push(record(u,v,1.26+.42+row*2+j*(hh-.35)/5,[.10,.10+j*.016,.13]));
 }
 holds.push(holds[160].slice());holds.at(-1)[21]=768;
 const a=new Float32Array(holds.flat()),sp=Y.Visibility.prepare(a,sphere),g=F.fit('crown',a,sp,sphere);
 assert.equal(g.count,holds.length-13);assert.equal(g.data.at(-7),768);assert.equal(F.fit('crown',g.data,g.spatial,sphere),null);
 assert.deepEqual(g.spatial,Y.Visibility.prepare(g.data,sphere));
 const rods=new Float32Array([record(.3,2.8,1.54,[.016,14.57,.016]),record(.3,-2.8,1.54,[.016,14.57,.016])].flat());
 const f=F.fit('cyl8_1',rods,Y.Visibility.prepare(rods,beam),beam);assert.equal(f.count,2);assert.deepEqual(f.data.slice(28),rods.slice(28));
 const b=Y.Visibility.prepare(f.data,beam);assert(f.spatial.every((v,i)=>Math.abs(v-b[i])<.00004));
 assert.equal(F.fit('cyl8_1',f.data,f.spatial,beam),null);
});
