'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const ctx=vm.createContext({YY:{},Float32Array}),read=file=>fs.readFileSync(path.join(app,file),'utf8');
for(const name of ['data','math','geometry','models','footprints','visibility','network','architecture-v30','landscape-v42','trees-v46','campus-terrain','walk-network','yingjie-plaza-ground','yingjie-plaza-trees']){
 vm.runInContext(read('src/'+name+'.js'),ctx,{filename:name});
}
const Y=ctx.YY,T=Y.CampusTerrain,A=Y.YingjiePlazaTrees;
const navigation=read('src/app-v29.js');
vm.runInContext(navigation.slice(0,navigation.indexOf('/* Time-based orbit transitions')),ctx);
T.configure(JSON.parse(read('data/campus-relief.json')));
test('the southwest root fits both registered crowns and clears the new plaza and its paths',()=>{
 const [tree]=A.records(),[x,z]=tree.point;
 assert.equal(A.records().length,1);assert.equal(tree.species,null);
 const network={nodes:[],edges:[]},walker=Y.WalkNetwork.createWalker(Y.CAMPUS,{network,trees:[tree]});
 assert(!walker.allowed(tree.point));assert(walker.allowed([x+1,z]));
 for(const [cx,cz] of [[306.96,343.92],[307.42,342.32]]){
  assert(Math.hypot(cx-x,cz-z)<tree.rootUncertaintyM);
 }
 Y.YingjiePlazaGround.emit({add(key,geo){
  for(let i=0;i<geo.v.length;i+=24){
   const triangle=[0,8,16].map(k=>[geo.v[i+k],geo.v[i+k+2]]);
   assert(!Y.Footprints.insideRing(tree.point,[...triangle,triangle[0]]));
   for(let j=0;j<3;j++)assert(Y.Footprints.distSegment(tree.point,triangle[j],triangle[(j+1)%3])>tree.trunkRadius);
  }
 }});
});
test('one native row per part retains culling, LODs, grounded stem and measured crown dimensions',()=>{
 const [tree]=A.records(),bundle=Y.Trees46.geometry(tree.type,tree.id%6);
 let top=0,radius=0;
 for(const part of ['wood','shade','light']){
  const geo=bundle[part],wood=part==='wood',key='tree46-broad-5-'+part;
  const row=new Float32Array(28);
  row.set(Y.M.identity());row.set([.37,.42,.28,1,wood?6:45,800015,wood?0:1,0,2,0,1,1],16);
  const spatial=Y.Visibility.prepare(row,geo),fit=A.fit(key,row,spatial,geo),added=fit.data.subarray(28);
  assert.equal(fit.count,2);assert.deepEqual(fit.data.subarray(0,28),row);assert.deepEqual(fit.spatial.subarray(0,5),spatial);
  assert.equal(added[21],tree.id);assert.equal(added[19],wood?1:7);assert.equal(added[20],row[20]);assert.deepEqual(added.subarray(22),row.subarray(22));
  assert.deepEqual(fit.spatial.subarray(5),Y.Visibility.prepare(added,geo));assert.equal(geo.qualityLods.length,2);
  assert.equal(A.fit(key,fit.data,fit.spatial,geo),null);assert.equal(A.fit(key.replace('broad','upright'),row,spatial,geo),null);
  T.place(key,fit.data,fit.spatial,geo,false);
  assert(Math.abs(added[13]-T.ground(...tree.point))<.0001);
  const radial=Math.hypot(added[0],added[2]);
  if(wood)assert(Math.abs(radial*.027-tree.trunkRadius)<.0001);
  else for(let i=0;i<geo.v.length;i+=8){
   top=Math.max(top,geo.v[i+1]*added[5]);radius=Math.max(radius,Math.hypot(geo.v[i],geo.v[i+2])*radial);
  }
 }
 assert(Math.abs(top-tree.height)<.001);assert(Math.abs(radius-tree.crownRadius)<.001);
});
