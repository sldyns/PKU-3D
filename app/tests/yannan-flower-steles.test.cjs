'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=n=>fs.readFileSync(path.join(root,n),'utf8');
const env=vm.createContext({YY:{},Float32Array,Map,Set,atob,performance});
for(const n of ['data','math','geometry','models','footprints','visibility','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','yannan-flower-steles','walk-network']){
 vm.runInContext(read('src/'+n+'.js'),env,{filename:n});
}
const app=read('src/app-v29.js');
vm.runInContext(app.slice(0,app.indexOf('/* Time-based orbit transitions')),env);
const Y=env.YY,T=Y.CampusTerrain,site=Y.YannanFlowerSteles,groups=new Map();
T.configure(JSON.parse(read('data/campus-relief.json')));
site.emit({add(key,g,m,c,meta){
 const list=groups.get(key)||[];groups.set(key,list);list.push({g,m,meta});
}});
const garden=Y.CAMPUS.features.find(f=>f.properties.id==='precinct/22');
const road=n=>Y.CAMPUS.features.find(f=>f.properties.pickId===n).geometry.coordinates;
const lane=road(257),west=road(234);
const at=z=>[lane[0][0]+(lane[1][0]-lane[0][0])*(z-lane[0][1])/(lane[1][1]-lane[0][1]),z];
test('the east and west Flower Temple tablets keep their individual dimensions, rigid feet and public lane clearance',()=>{
 const [w,e]=site.stones;
 assert.equal(e.x-w.x,5);assert.equal(w.z,e.z);
 assert.deepEqual(Array.from(w.shaft),[.85,1.38,.20]);assert.deepEqual(Array.from(e.shaft),[.90,1.60,.20]);
 for(const [key,rows] of groups){
  assert.equal(rows.length,key===site.pathKey||key.startsWith(site.wallKey)?1:2,key);
  for(const {m,meta,g} of rows){
   assert.equal(meta[1],garden.properties.pickId);assert(g.v.length>0&&g.v.length%24===0);
   assert(g.v.every(Number.isFinite));if(key===site.pathKey||key.startsWith(site.wallKey))continue;
   const stone=site.stones.find(s=>Math.abs(s.x-m[12])<.0001&&Math.abs(s.z-m[14])<.0001);
   assert(stone,key);const data=new Float32Array(28);data.set(m);data.set(meta,20);
   T.place(key,data,Y.Visibility.prepare(data,g),g,false);
   assert(Math.abs(data[13]-m[13]-T.height(m[12],m[14]))<.00001,'rigid terrain placement');
  }
 }
 const roadX=at(w.z)[0];
 for(const ring of site.footprints.map(f=>f.coordinates[0])){
  assert(Math.min(...ring.map(p=>Math.abs(p[0]-roadX)))>1.30,'road half-width plus walker radius clears enclosure');
 }
 const top=groups.get(site.pathKey)[0].g,mesh=T.warp(site.pathKey,top).v;
 assert(mesh.length>=top.v.length);
 for(let j=0;j<mesh.length;j+=8){
  assert(Math.abs(mesh[j+1]-T.height(mesh[j],mesh[j+2])-.134)<.0001,'pavers follow the terrain triangulation');
  assert(Math.abs(mesh[j]-at(mesh[j+2])[0])<1.002,'only resurface the existing footway');
 }
});
test('the uphill garden wall follows the south side of the ramp and clears the lower door and upper turn',()=>{
 const run=site.retainingFootprints[0].coordinates[0];
 const westEnd=run[0],eastEnd=run[1];
 assert(westEnd[0]>-177&&eastEnd[0]<-141,'only the observed middle run');
 const grade=point=>{
  const [a,b]=west.slice(1,3);return a[1]+(b[1]-a[1])*(point[0]-a[0])/(b[0]-a[0]);
 };
 for(const p of run)assert(p[1]-grade(p)>1.60,'paved path and grass margin are clear');
 const g=groups.get(site.wallKey+'core')[0].g,terrain=T.warp(site.wallKey+'core',g);
 assert.equal(terrain.v.length,g.v.length);
 for(let i=0;i<g.v.length;i+=8){
  assert(Math.abs(terrain.v[i+1]-g.v[i+1]-T.height(g.v[i],g.v[i+2]))<.0001,'both sides meet the local TIN');
 }
 const ring=site.retainingFootprints[1].coordinates[0];
 assert(Math.max(...ring.map(p=>p[1]))-Math.min(...ring.map(p=>p[1]))>1.20,'lower stone return');
 assert(groups.get(site.wallKey+'lattice')[0].g.v.length>10000);
});
const manifest='assets/runtime-v46/scene/relief-effective.json',packet='assets/runtime-v46/scene/relief-walkways.json';
test('walk and guide in both directions from the northwest ramp through the two tablets',
 {skip:!fs.existsSync(path.join(root,manifest))||!fs.existsSync(path.join(root,packet))},()=>{
 const scene=JSON.parse(read(manifest)),campus=scene.campus;
 T.registerDecks(JSON.parse(read(packet)));
 const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,campus),gate=west[0],inside=lane[1];
 for(const [start,end] of [[gate,inside],[inside,gate]]){
  const route=Y.WalkNetwork.plan(campus,start,end);
  assert(route&&!route.mapOnly&&route.length>40,'ordinary walking route');
  assert(walker.enter(route.points[0]));
  let passed=false;
  for(let d=0;d<route.length+.125;d+=.125){
   const s=Math.min(d,route.length);assert(walker.follow(route,s,.06),'guided route '+s.toFixed(3));
   if(Math.hypot(walker.position[0]-at(site.stones[0].z)[0],walker.position[1]-site.stones[0].z)<.17)passed=true;
  }
  assert(passed,'walked through the measured gap on #257');
 }
 for(const offset of [-.75,0,.75]){
  const origin=at(316.2);origin[0]+=offset;assert(walker.enterNearby(origin));
  const trace=[origin];
  for(let j=1;j<139;j++){
   const p=at(316.2+j*.13);p[0]+=offset;assert(walker.tryStep(p),'free walk '+[offset,j]);trace.push(p);
  }
  for(const p of trace.slice(0,-1).reverse())assert(walker.tryStep(p),'return along the same strip');
 }
 for(const s of site.stones)assert(!walker.allowed([s.x,s.z]),'guarded turtle cannot be crossed');
 for(const building of [258,801])assert(!walker.allowed(Y.CAMPUS.features.find(f=>f.properties.pickId===building).properties.centre));
});
