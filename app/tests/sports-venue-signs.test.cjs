'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const ctx=vm.createContext({YY:{},Float32Array});
for(const name of ['math','geometry','footprints','visibility','wusi-running-hall','sports-venue-signs']){
 vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../src',name+'.js'),'utf8'),ctx,{filename:name});
}
const Y=ctx.YY,S=Y.SportsVenueSigns;
test('the two superseded north-door titles are removed from flat and raised scene rows',()=>{
 const uv=(x)=>[x,.8125,.125,.03125],g=Y.Geo.plane();
 const title=(x,y,z,id,material,tile)=>[...Y.M.transform([x,y,z],[1,1,1],-3.096),1,1,1,1,material,id,0,0,...uv(tile)];
 const row=(y,tile,id=40)=>title(437.5582,y,466.2993,id,8,tile);
 for(const dy of [0,5.09]){
  const original=[row(17.818+dy,.25),row(16.368+dy,.375),row(17.818+dy,.375,52),
   row(17.818+dy,.5),title(430,18+dy,466.3,40,8,.375),title(437.5582,18+dy,466.2993,40,0,.25)];
  const data=new Float32Array(original.flat()),spatial=Y.Visibility.prepare(data,g);
  assert.equal(S.handles('box'),false);assert.equal(S.handles('v30-plane'),true);
  assert.equal(S.fit('box',data,spatial,g),null);
  const fit=S.fit('v30-plane',data,spatial,g);
  assert.equal(fit.geometry,g);assert.equal(fit.count,4);
  assert.deepEqual(fit.data,data.slice(56));assert.deepEqual(fit.spatial,spatial.slice(10));
  assert.equal(S.fit('v30-plane',fit.data,fit.spatial,g),null);
  assert.equal(data[21],40);assert.equal(data.length,6*28);
 }
});
test('the bilingual north title and nine east terrace glyphs face outwards on their own owners',()=>{
 const items=new Map();
 S.emit({add(key,g,m,colour,meta){items.set(key,{g,m,colour,meta});}});
 assert.equal(items.size,5);
 const set=(id,part)=>items.get('sports-sign-'+id+'-'+part);
 for(const [key,{g,meta}] of items){
  assert.equal(meta[1],key.includes('-138-')?138:40);
  assert.equal(g.v.length%24,0);assert(g.v.length&&g.v.every(Number.isFinite));
 }
 for(const id of [40,138]){
  const {g,m}=set(id,'face'),edge=set(id,'edge').g,points=[];
  for(let i=0;i<g.v.length;i+=8){
   assert(g.v[i+5]>.9999);points.push(g.v.slice(i,i+3));
  }
  assert(edge.v.some((value,i)=>i%8===2&&value===0));
  if(id===40){
   assert(m[10]<-.998&&Math.abs(m[8])<.05);
   assert(set(id,'face').meta[0]===37);
   const dx=m[12]-437.5582,dz=m[14]-466.2993;
   assert(Math.abs(dx*(-.998976)+dz*.04524+3.116)<.005);
   assert(Math.abs(dx*(-.04524)+dz*(-.998976)-.12)<.001);
   assert(points.some(([,y,z])=>y>18.8&&z===.09));assert(points.some(([,y,z])=>y<16.5&&z===.045));
   assert(set(id,'supports').g.v.some((value,i)=>i%8===2&&value<0));
  }else{
   assert(m[8]>.998&&m[2]<-.998);assert.equal(set(id,'face').meta[0],37);
   assert(points.every(([,y,z])=>y>3.90&&y<4.68&&z===.035));
   assert(Math.abs(Y.WusiRunningHall.local(m[12],m[14])[0]-Y.WusiRunningHall.podiumFace-.015)<.001);
   const groups=new Set(points.map(([x])=>Math.round(x/2.97)));
   assert.deepEqual([...groups].sort((a,b)=>a-b),[-4,-3,-2,-1,0,1,2,3,4]);
   assert(points.every(([x])=>Math.abs(x/2.97-Math.round(x/2.97))<.16));
  }
 }
});
