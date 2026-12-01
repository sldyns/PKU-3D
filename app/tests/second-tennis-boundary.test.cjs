'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=path.resolve(__dirname,'..'),ctx=vm.createContext({YY:{}});
for(const file of ['math','geometry','footprints','data','fences-v35','campus-terrain','second-tennis-boundary']){
 vm.runInContext(fs.readFileSync(path.join(app,'src',file+'.js'),'utf8'),ctx,{filename:file});
}
const Y=ctx.YY,T=Y.CampusTerrain;
T.configure(JSON.parse(fs.readFileSync(path.join(app,'data/campus-relief.json'))));
const runs=Y.Fences35.plan(Y.CAMPUS).filter(r=>r.pickId===50),meshes=new Map();
Y.SecondTennisBoundary.emit({add(key,g,m,color,meta){assert.equal(meta[1],50);meshes.set(key.split('-').pop(),g.v);}},runs,T);
const datum=T.objectHeight(50,-250,285),ring=Y.CAMPUS.features.find(f=>f.properties.pickId===50).geometry.coordinates[0];
const gap=[-294.516,265.845];
function faces(key){const v=meshes.get(key),result=[];for(let i=0;i<v.length;i+=24)result.push([0,8,16].map(k=>Array.from(v.slice(i+k,i+k+6))));return result;}
test('tiled sides and coping follow the occupied northern, western and southern fence bays',()=>{
 const edges=new Set(),top=faces('cap').filter(t=>t[0][4]>.999);
 assert.ok(top.length>500);
 for(const tri of top){
  for(const [x,y,z] of tri){assert.ok(Math.abs(y-.20)<1e-6);assert.ok(Math.hypot(x-gap[0],z-gap[1])>2);}
  const x=tri.reduce((v,p)=>v+p[0]/3,0),z=tri.reduce((v,p)=>v+p[2]/3,0),edge=ring.slice(1).map((p,i)=>Y.Footprints.distSegment([x,z],ring[i],p));edges.add(edge.indexOf(Math.min(...edge)));
 }
 assert.deepEqual([...edges].sort(),[0,2,3]);
 for(const r of runs){
  const p=r.a.map((x,i)=>(x+r.c[i])/2);if(Y.Footprints.distSegment(p,ring[1],ring[2])<.001)continue;
  for(const q of [r.a,r.c])assert.ok(top.some(tri=>tri.some(([x,,z])=>Math.hypot(x-q[0],z-q[1])<1e-5)));
 }
});
test('the foreground face meets the relief soil and returns close off all four terminal ends',()=>{
 let toe=0;const wall=faces('face');
 for(const t of wall)for(const [x,h,z] of t){
  assert.ok(h<=.155001);
  const gap=h+datum-(T.height(x,z)+.02);assert.ok(gap>-.08);
  if(gap<-.005)toe++;
 }
 assert.ok(toe>900);
 const ends=faces('cap').filter(t=>Math.abs(t[0][4])<1e-6&&t.some(v=>runs.some(r=>Math.hypot(v[0]-r.a[0],v[2]-r.a[1])<.0001||Math.hypot(v[0]-r.c[0],v[2]-r.c[1])<.0001)));
 assert.equal(ends.length,8);
});
