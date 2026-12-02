'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const env=vm.createContext({YY:{},Float32Array,atob,performance}),Y=env.YY;
const load=name=>vm.runInContext(read('src/'+name+'.js'),env,{filename:name});
for(const name of ['data','math','geometry','footprints','campus-terrain','langrun-north-footbridge','langrun-north-path'])load(name);
const water=Y.CAMPUS.features.find(f=>f.properties.pickId===3),original=water.geometry,F=Y.Footprints,T=Y.CampusTerrain;
load('langrun-west-bank');load('optical-crown-data');T.configure(JSON.parse(read('data/campus-relief.json')));
const fit=Y.LangrunWestBank,hash=v=>crypto.createHash('sha256').update(v).digest('hex');
const raw=arr=>Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength);
const coords=[[-119.0,-534.9],[-136.1,-570.2],[-115.6,-534.9],[-110.5,-533.1]];
function sample(v,x,z){
 const hits=[];
 for(let i=0;i<v.length;i+=24){
  const u=v[i+8]-v[i],p=v[i+10]-v[i+2],s=v[i+16]-v[i],q=v[i+18]-v[i+2],det=u*q-s*p;
  const a=((x-v[i])*q-(z-v[i+2])*s)/det,b=((z-v[i+2])*u-(x-v[i])*p)/det;
  if(a>=-1e-6&&b>=-1e-6&&a+b<=1.000001)hits.push(v[i+1]+a*(v[i+9]-v[i+1])+b*(v[i+17]-v[i+1]));
 }
 return hits;
}
test('the archived two-ring pond remains reproducible and its inner shore stays in place',()=>{
 const legacy=Float32Array.from(F.surface(original,.5).v);
 assert.equal(hash(raw(legacy)),'a7512496691f8b863f8d6d7c7ca0341b69c97c22fa65449554734d26bd827b20');
 const fresh=T.warp('water-3',{v:legacy}).v;
 assert.equal(hash(raw(fresh)),Y.OpticalCrownData.waterDraws['water-3'][0]);
 const before=original.coordinates[0],after=water.geometry.coordinates[0];
 assert.equal(after[1],before[1]);assert.deepEqual(after[0].slice(0,74),before[0].slice(0,74));
 assert.deepEqual(after[0].slice(106),before[0].slice(83));
 for(const [i,p] of coords.entries()){
  assert.equal(F.inside(p,water.geometry),i!==0);
  assert.equal(sample(fresh,...p).length>0,F.inside(p,water.geometry));
 }
 for(let j=1;j<fresh.length;j+=8)assert.equal(fresh[j],.5);
 const old=Float32Array.from(Y.Geo.ribbon(before[0],1.1,.25,false).v),clipped=fit.trim(old);
 assert.deepEqual(clipped,Float32Array.from([...old.slice(0,72*48),...old.slice(84*48)]));
});
test('the changed pond retains the signed stems and meshes of all unrelated water draws',()=>{
 const d=Y.OpticalCrownData,waterKey='water-3',waterHash=d.waterDraws[waterKey][0];
 const other=(o,key)=>Object.fromEntries(Object.entries(o).filter(e=>e[0]!==key).sort(([a],[b])=>a.localeCompare(b)));
 const rest=[other(d.waterDraws,waterKey),other(d.waterMeshes,waterHash),other(d.water,water.properties.id),d.models];
 assert.equal(hash(JSON.stringify(rest)),'407c84cd26ee74f315ffa5cc2d8333e46e6d7fe8848259d25099baaebec36a51');
 const sites=Buffer.from(d.sites,'base64'),ids=new Set();
 // Original registry with just the four newly near-water rows removed.
 assert.equal(hash(sites),'2041ca573f88ee78c67e892b8949777770b63ae774de08053561ce8dcb2c00f5');
 const ring=water.geometry.coordinates[0][0];
 for(let i=0;i<sites.length;i+=36){
  ids.add(sites.readUInt32LE(i));const a=Array.from({length:8},(_,k)=>sites.readFloatLE(i+4+k*4));
  const p=[a[0],a[2]],radius=26+.75*Math.max(Math.hypot(a[3],a[4]),Math.abs(a[5]),Math.hypot(a[6],a[7]));
  assert(!F.insideRing(p,ring)&&ring.slice(1).every((b,k)=>F.distSegment(p,ring[k],b)>=radius));
 }
 assert.equal(ids.size,772);for(const id of [800475,800495,800512,800567])assert(!ids.has(id));
});
test('ground and water use the surveyed bends on the real walking path',()=>{
 for(const name of ['network','models','architecture-adapter','architecture-v30','landscape-v42','walk-network'])load(name);
 const viewer=read('src/app-v29.js');vm.runInContext(viewer.slice(0,viewer.indexOf('/* Time-based orbit transitions')),env);
 const soil=fit.surfaces(T),xyz=[],append=v=>{for(let i=0;i<v.length;i+=8)xyz.push(v[i],v[i+1],v[i+2]);};
 Y.LangrunNorthFootbridge.emit({add:(key,g)=>{if(key===Y.LangrunNorthFootbridge.deckKey)append(g.v);}},T);
 xyz.crossingEnd=xyz.length/3;
 Y.LangrunNorthPath.emit({add:(_,g)=>append(g.v)},T);
 for(let i=0;i<soil.length;i+=8)assert(soil[i+4]>0);
 append(soil);T.registerDecks(xyz);
 const geometry=Y.LangrunNorthPath.plan(Y.CAMPUS.features.find(f=>f.properties.pickId===218));
 const road={nodes:[{},{}],edges:[{a:0,b:1,points:geometry.coordinates,w:2}]},w=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:road});
 assert(w.allowed(coords[0]));assert(!w.allowed(coords[1]));assert(!w.allowed(coords[2]));
 const reach=geometry.coordinates.slice(4,17);
 for(const route of [reach,reach.slice().reverse()]){
  w.position=route[0];w.supportPoint=null;
  for(let k=1;k<route.length;k++){
   const a=route[k-1],b=route[k],steps=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.16);
   for(let j=1;j<=steps;j++)assert(w.tryStep(a.map((v,i)=>v+(b[i]-v)*j/steps)));
  }
 }
 for(const i of [77,78,79,80,81,82]){
  const ring=water.geometry.coordinates[0][0],a=ring[i],b=ring[i+1],x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
  assert(sample(soil,x,z).some(y=>Math.abs(y-.50)<1e-4));
 }
});
test('all three representative trees keep their crowns, root clearance and collision on dry land',()=>{
 for(const name of ['models','architecture-v30','landscape-v42','visibility','site-fabric'])load(name);
 const site=Y.SiteFabric;
 site.configure(JSON.parse(read('data/site-survey.json')),{},[]);
 const path=Y.LangrunNorthPath.plan(Y.CAMPUS.features.find(f=>f.properties.pickId===218)).coordinates;
 const legacy=JSON.parse(read('assets/runtime-v46/scene/canopy-effective.json')).campus.trees;
 const p0=water.geometry.coordinates[0][0],p1=original.coordinates[0][0];
 const toLine=(p,line)=>Math.min(...line.slice(1).map((b,i)=>F.distSegment(p,line[i],b)));
 for(const [id,position,form] of [[800486,[-128.50,-576.50],'upright-2'],[800556,[-132.50,-556.00],'spreading-0'],[800589,[-144.00,-561.50],'broad-3']]){
  const from=legacy.find(t=>t.id===id),[t]=site.treesWithForms([from]);
  assert(!F.insideRing(from.point,p1));assert(F.insideRing(from.point,p0)||toLine(from.point,p0)<from.trunkRadius);
  assert.deepEqual(Array.from(t.point),position);assert.match(t.basis,/根位.*拟合/);
  for(const k of ['height','type','crownRadius','trunkRadius'])assert.equal(t[k],from[k]);
  assert(!F.inside(t.point,water.geometry)&&toLine(t.point,p0)>2.35);
  assert(toLine(t.point,path)>3.10);assert(T.fittedPathTrunks.has(id));
  for(const part of ['wood','light','shade']){
   const row=new Float32Array(28);row.set(Y.M.transform([from.point[0],0,from.point[1]],[t.height,t.height,t.height],.53));
   row[21]=id;const g={v:Float32Array.from(Y.Geo.box().v)},sp=Y.Visibility.prepare(row,g);
   const fit=site.fitCrowns('tree46-'+form+'-'+part,row,sp,g);
   assert.equal(fit.data[12],position[0]);assert.equal(fit.data[14],position[1]);
   for(let k=0;k<28;k++)if(k!==12&&k!==13&&k!==14)assert.equal(fit.data[k],row[k]);
   assert.deepEqual(fit.spatial,Y.Visibility.prepare(fit.data,g));
  }
 }
});
