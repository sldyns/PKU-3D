'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),env=vm.createContext({YY:{},Float32Array,Math,Map,Set});
for(const file of ['data','math','geometry','visibility','campus-road-junctions']){
 vm.runInContext(fs.readFileSync(path.join(app,'src',file+'.js'),'utf8'),env);
}
const Y=env.YY,R=Y.CampusRoadJunctions,shared='roads-pond-ground-cut-5';
const meshes=new Map();
R.emit({add(key,g,matrix,color,meta){meshes.set(key,{g,color,meta});}});
function triangles(g){
 const faces=[];
 for(let k=0;k<g.v.length;k+=24)faces.push([0,8,16].map(i=>[g.v[k+i],g.v[k+i+2],g.v[k+i+1],g.v[k+i+7]]));
 return faces;
}
const cross=(a,b,q)=>(b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0]);
function twiceArea(poly){
 let sum=0;
 for(let i=2;i<poly.length;i++)sum+=cross(poly[0],poly[i-1],poly[i]);
 return sum;
}
function overlap(a,b){
 let p=a;
 for(let i=0;i<3;i++){
  const c=b[i],d=b[(i+1)%3],next=[];
  for(let k=0;k<p.length;k++){
   const q=p[k],s=p[(k+1)%p.length],v=cross(c,d,q),w=cross(c,d,s);
   if(v<=0)next.push(q);
   if(v*w<0)next.push([q[0]+(s[0]-q[0])*v/(v-w),q[1]+(s[1]-q[1])*v/(v-w)]);
  }
  p=next;
 }
 return Math.abs(twiceArea(p))/2;
}
function heightAt(faces,point){
 for(const [a,b,c] of faces){
  const det=cross(a,b,c),weights=[cross(b,c,point)/det,cross(c,a,point)/det,cross(a,b,point)/det];
  if(weights.every(w=>w>=-1e-7))return weights[0]*a[2]+weights[1]*b[2]+weights[2]*c[2];
 }
 return null;
}
const original=new Y.Geo.Geometry();
for(const id of [30,31,36,37,62,87,88,417,75]){
 const f=Y.CAMPUS.features.find(f=>f.properties.pickId===id);
 original.v.push(...Y.Geo.ribbon(f.geometry.coordinates,f.properties.width,.12).v);
}
const rows=Float32Array.from([...Y.M.identity(),1,1,1,1,15,0,0,0,0,0,1,1]),bounds=Y.Visibility.prepare(rows,original);
const fit=R.fit(shared,rows,bounds,original);
const road=triangles(meshes.get('site-walk-campus-road-junctions').g);
const sleeves=triangles(meshes.get('roads-pond-junction-approaches').g);
const links=triangles(meshes.get('site-walk-campus-junction-landings').g);
const old=triangles(original);
test('three mapped junctions replace only the ten matched road segments',()=>{
 assert.equal(fit.removedTriangles.length,20);
 const removed=new Set(fit.removedTriangles),expected=[];
 old.forEach((_,i)=>{if(!removed.has(i))expected.push(...original.v.slice(i*24,i*24+24));});
 assert.deepEqual(fit.geometry.v,new Float32Array(expected));
 assert.equal(R.fit(shared,rows,bounds,fit.geometry),null);
 assert.equal(R.fit('footpaths-pond-ground-cut-6',rows,bounds,original),null);
 for(const [key,{meta}] of meshes)assert.equal(meta[0],key.endsWith('landings')?55:15);
 const academic=road.filter(t=>t.every(p=>p[0]>180));
 assert(academic.length&&academic.every(t=>t.every(p=>p[3]===-36)));
 assert(sleeves.some(t=>t.some(p=>p[3]===-36)&&t.some(p=>p[3]===0)),'the first east branch rejoins the ordinary asphalt');
});
test('there is one surface through each road mouth and the gaps beside the teaching promenade are paved',()=>{
 const surfaces=[...road,...sleeves,...links].filter(t=>Math.abs(twiceArea(t))>1e-9);
 for(let i=0;i<surfaces.length;i++){
  assert(twiceArea(surfaces[i])<0,'walk surfaces face upward');
  for(let j=i+1;j<surfaces.length;j++)assert(overlap(surfaces[i],surfaces[j])<.000002,'a lane or promenade end double-covers its neighbour');
 }
 for(const p of [[218.071,372.086],[103.008,436.968],[-305.012,426.277]]){
  assert.equal(heightAt(old,p),null,'the former square corner exposed grass');
  assert(Math.abs(heightAt(road,p)-.12)<.0001,'the fitted turning apron supports the visitor');
 }
 for(const p of [[220.5,366.0],[220.5,372.10]]){
  assert.equal(heightAt(old,p),null);
  const y=heightAt(links,p);
  assert(y>.12&&y<.145,'the two accessible shoulders descend to the street');
 }
 for(const p of [[215.081,369.356],[106.517913,433.978],[-309.042,419.777]]){
  assert(Math.abs(heightAt(road,p)-.12)<1e-7);
 }
});
