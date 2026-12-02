'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),ctx=vm.createContext({YY:{},Float32Array});
const read=file=>fs.readFileSync(path.join(app,file),'utf8');
for(const name of ['data','math','geometry','models','visibility','footprints','architecture-v30','landscape-v42','trees-v46','campus-terrain','science-two-lawn-trees'])
 vm.runInContext(read('src/'+name+'.js'),ctx,{filename:name});
const Y=ctx.YY,A=Y.ScienceTwoLawnTrees,T=Y.CampusTerrain;
T.configure(JSON.parse(read('data/campus-relief.json')));
test('the three identified crowns have individual roots inside the two grass areas and clear the approach',()=>{
 const trees=A.records();
 assert.deepEqual(Array.from(trees,t=>t.id),[839260,839264,839262]);
 const streets=Y.CAMPUS.features.filter(f=>f.properties.kind==='road'&&f.geometry.type==='LineString');
 for(const t of trees){
  const lawn=Y.CAMPUS.landcover.find(f=>f.id===t.zone);assert(Y.Footprints.insideRing(t.point,lawn.ring));
  for(const f of streets){
   const p=f.geometry.coordinates;
   for(let i=1;i<p.length;i++)assert(Y.Footprints.distSegment(t.point,p[i-1],p[i])>(f.properties.width||3)/2+t.trunkRadius);
  }
  assert(T.fittedPathTrunks.has(t.id));assert.equal(t.species,null);
 }
});
test('every crown uses the photographed proportions, one grounded stem and both native quality transitions',()=>{
 const canopy=new Map();
 A.emit({add(key,geo,m,colour,meta,uv){canopy.set(key+'-'+meta[1],{key,geo,m,colour,meta,uv});}});
 assert.equal(canopy.size,4);
 for(const t of A.records()){
  const prefix='tree46-'+t.type+'-'+t.id%6+'-',native=Y.Trees46.geometry(t.type,t.id%6);
  for(const part of ['wood','shade','light']){
   const geo=native[part],key=prefix+part,woody=part==='wood',row=new Float32Array(28);
   row.set(Y.M.identity());row.set([.3,.4,.2,1,woody?6:46,777,woody?0:1,0,0,0,1,1],16);
   const spatial=Y.Visibility.prepare(row,geo),fit=A.fit(key,row,spatial,geo);
   if(!woody&&t.type==='cypress'){assert.equal(fit,null);continue;}
   assert.equal(fit.count,2);assert.deepEqual(fit.data.subarray(0,28),row);assert.deepEqual(fit.spatial.subarray(0,5),spatial);
   const added=fit.data.subarray(28);
   assert.deepEqual(Array.from(added.slice(20,23)),[woody?6:46,t.id,woody?0:1]);
   assert.deepEqual(fit.spatial.subarray(5),Y.Visibility.prepare(added,geo));
   assert.equal(A.fit(key,fit.data,fit.spatial,geo),null);assert.equal(geo.qualityLods.length,2);
   T.place(key,fit.data,fit.spatial,geo,false);
   assert(Math.abs(added[13]-T.ground(...t.point)-.035)<1e-4);
   if(woody)assert(Math.abs(Math.hypot(added[0],added[2])*.027-t.trunkRadius)<.0001);
  }
  if(t.type!=='cypress')continue;
  const inner=canopy.get('science2-lawn-evergreen-inner-'+t.id),outer=canopy.get('science2-lawn-evergreen-outer-'+t.id);
  assert.deepEqual(Array.from(inner.meta),[33,t.id,1,0]);assert.deepEqual(Array.from(outer.meta),[46,t.id,1,0]);
  assert.deepEqual(Array.from(outer.uv),[10,0,1,1]);assert.deepEqual(inner.m,outer.m);
  assert(Math.abs(Math.hypot(inner.m[0],inner.m[2])-t.crownRadius)<.001);
  for(const {geo} of [inner,outer]){
   assert.equal(geo.qualityLods.length,2);
   assert(geo.v.length>geo.qualityLods[0].v.length&&geo.qualityLods[0].v.length>geo.qualityLods[1].v.length);
   for(const level of [geo,...geo.qualityLods])assert(level.v.every(Number.isFinite));
  }
  const extents=(geo,low,high)=>{
   let max=0;for(let i=0;i<geo.v.length;i+=8)if(geo.v[i+1]>=low&&geo.v[i+1]<=high)max=Math.max(max,Math.hypot(geo.v[i],geo.v[i+2]));return max;
  };
  assert(extents(outer.geo,.18,.45)>extents(inner.geo,.18,.45)*1.1);
  assert(extents(outer.geo,.92,1)<extents(outer.geo,.18,.45)*.36);
  assert(extents(outer.geo,0,.08)>.45);
 }
});
