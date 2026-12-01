'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const context=vm.createContext({YY:{},Float32Array});
for(const name of ['math','geometry','union-north-front'])
 vm.runInContext(fs.readFileSync(path.join(root,'src',name+'.js'),'utf8'),context,{filename:name});
const Y=context.YY,front=Y.UnionNorthFront,parts=new Map();
front.emit({add(key,g,m,color,meta){parts.set(key.replace('union-north-',''),{key,g,m,meta});}});
function triangles(name){
 const {g}=parts.get(name),out=[];
 for(let i=0;i<g.v.length;i+=24)out.push([0,8,16].map(j=>g.v.slice(i+j,i+j+3)));
 return out;
}
function depth(name,x,h){
 let z=-Infinity;
 for(const tri of triangles(name)){
  if(!tri.every(v=>Math.abs(v[2]-tri[0][2])<1e-8))continue;
  const d=tri.map(([u,y],i)=>{
   const [v,t]=tri[(i+1)%3];return (v-u)*(h-y)-(t-y)*(x-u);
  });
  if(d.every(n=>n>=-1e-8)||d.every(n=>n<=1e-8))z=Math.max(z,tri[0][2]);
 }
 return z;
}
test('north masonry has recessed glazing and a projecting upper wing beneath the recorded roof',()=>{
 assert.equal(parts.size,7);
 for(const [key,{g,meta}] of parts){
  assert.equal(meta[1],1339,key);assert(g.v.every(Number.isFinite),key);
  for(const [a,b,c] of triangles(key)){
   assert(Math.hypot(...Y.M.cross(Y.M.sub(b,a),Y.M.sub(c,a)))>1e-8,key);
  }
 }
 for(const [x,h] of [[1.49,4.82],[9.59,4.82],[26.92,4.82],[4.19,2.18],[9.86,2.18],[27.08,2.18]]){
  assert.equal(depth('plaster',x,h),-Infinity);
  assert(depth('glass',x,h)>0);
 }
 const lower=depth('plaster',17,2.13),east=depth('plaster',1.0,3.8),upper=depth('plaster',17,3.8);
 assert(upper>east&&east>lower&&upper<.30);
 assert.equal(depth('glass',19.45,4.80),-Infinity);
 assert.equal(depth('glass',19.45,2.18),-Infinity);
 assert(depth('plinth',1,.4)>.1);
});
test('north doorway meets a single pale stone landing and stops travel through either leaf',()=>{
 const rows=new Float32Array(28),courts=[],walls=[],paving=[];
 rows.set(parts.get('door').m);rows[13]=4.47;
 for(const {key,g} of parts.values())
  front.collect(key,()=>g,rows,Y,(id,t)=>{assert.equal(id,1339);courts.push(t);},
   (id,t)=>{assert.equal(id,1339);walls.push(t);},t=>paving.push(t));
 assert.equal(courts.length,2);assert.equal(walls.length,2);assert.deepEqual(courts,paving);
 const step=courts.flat(),door=walls.flat();
 const min=(points,i)=>Math.min(...points.map(p=>p[i])),max=(points,i)=>Math.max(...points.map(p=>p[i]));
 assert(Math.abs(min(step,2)-473.84)<.0001);
 assert(step.every(p=>Math.abs(p[1]-4.695)<.0001));
 assert(door.every(p=>Math.abs(p[2]-474.615)<.0001));
 assert(min(door,0)<-163.89&&max(door,0)>-162.31);
 assert(Math.abs(min(door,1)-max(step,1))<1e-7);
 assert.equal(depth('plinth',23.53,.4),-Infinity);
 assert.equal(depth('plaster',23.53,1.87),-Infinity);
 assert.equal(front.area.pickId,1339);
 const [a,b]=front.area.ring;
 assert(Math.abs(a[0]-min(door,0))<.0001&&Math.abs(b[0]-max(door,0))<.0001);
});
