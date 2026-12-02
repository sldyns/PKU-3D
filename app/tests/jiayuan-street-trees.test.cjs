'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
function load(){
 const env=vm.createContext({YY:{},Float32Array,atob,performance});
 for(const script of ['data','math','geometry','models','footprints','architecture-v30','landscape-v42','visibility','trees-v46','campus-terrain','jiayuan-north-terrace','jiayuan-street-trees'])
  vm.runInContext(read('src/'+script+'.js'),env,{filename:script});
 env.YY.CampusTerrain.configure(JSON.parse(read('data/campus-relief.json')));
 return env.YY;
}
function heightAt(mesh,x,z){
 let y=-Infinity;
 for(let i=0;i<mesh.v.length;i+=24){
  const v=mesh.v;
  if(v[i+4]<.8)continue;
  const ux=v[i+8]-v[i],uz=v[i+10]-v[i+2],vx=v[i+16]-v[i],vz=v[i+18]-v[i+2],det=ux*vz-uz*vx;
  if(Math.abs(det)<1e-10)continue;
  const dx=x-v[i],dz=z-v[i+2],a=(dx*vz-dz*vx)/det,b=(ux*dz-uz*dx)/det;
  if(a>=-1e-6&&b>=-1e-6&&a+b<=1.000001)y=Math.max(y,v[i+1]+a*(v[i+9]-v[i+1])+b*(v[i+17]-v[i+1]));
 }
 return y;
}
test('three photographed Jiayuan trunks reuse native wood and foliage at their grate centres',()=>{
 const Y=load(),site=Y.JiayuanStreetTrees,records=site.records();
 const ids=records.map(t=>t.id);assert.equal(new Set(ids).size,3);
 for(const tree of records){
  const variant=tree.id%6,templates=Y.Trees46.geometry(tree.type,variant),before=new Float32Array(28);
  before.set(Y.M.identity());before.set([.41,.62,.35,1,33,800000,8,0,0,0,1,1],16);
  let matrix;
  for(const part of ['wood','shade','light']){
   const key='tree46-'+tree.type+'-'+variant+'-'+part,g=templates[part],spatial=Y.Visibility.prepare(before,g),out=site.fit(key,before,spatial,g);
   assert.deepEqual(out.data.slice(0,28),before);assert.deepEqual(out.spatial.slice(0,5),spatial);
   const row=out.data.slice(28);assert.equal(out.count,2);assert.equal(row[21],tree.id);
   if(matrix)assert.deepEqual(row.slice(0,16),matrix);else matrix=row.slice(0,16);
   assert(Math.hypot(row[12]-tree.point[0],row[14]-tree.point[1])<.00004);
   assert.equal(row[19],part==='wood'?before[19]:7);assert.deepEqual(row.slice(22),before.slice(22));
   assert.equal(site.fit(key,out.data,out.spatial,g),null);
   assert.deepEqual(out.spatial.slice(5),Y.Visibility.prepare(row,g));
  }
 }
});
test('the pavement and square grates meet, with real openings above the soil on the street grade',()=>{
 const Y=load(),site=Y.JiayuanStreetTrees,p=Y.JiayuanNorthTerrace.point,t=Y.CampusTerrain,meshes={};
 site.emit({add(key,g,m,c,meta){
  assert.equal(meta[1],181);assert(t.isSurface(key));
  const warped=t.warp(key,g);assert(warped.v.every(Number.isFinite));
  meshes[key.split('-').at(-1)]=warped;
  let triangles=0;const row=new Float32Array(28);row.set(m);
  site.collect(key,()=>warped,row,Y,null,null,()=>triangles++);assert(triangles>0);
 }});
 for(const [u,v] of [[13.5,-5.12],[19.93,-5.12],[32.13,-4.96]]){
  const centre=p(u,v),cell=.94/7;
  assert.equal(heightAt(meshes.grates,...centre),-Infinity);
  assert.equal(heightAt(meshes.paving,...centre),-Infinity);
  assert(Math.abs(heightAt(meshes.soil,...centre)-t.height(...centre)-.165)<.001);
  for(const offset of [-3,-2,2,3]){
   const vent=p(u+offset*cell,v),plate=p(u+offset*cell+.04,v);
   assert.equal(heightAt(meshes.grates,...vent),-Infinity);
   assert(Math.abs(heightAt(meshes.grates,...plate)-t.height(...plate)-.195)<.001);
  }
  for(const off of [-.48,.48]){
   const pt=p(u+off,v);assert(Math.abs(heightAt(meshes.paving,...pt)-t.height(...pt)-.195)<.001);
  }
  const street=p(u,-6.5);for(const g of Object.values(meshes))assert.equal(heightAt(g,...street),-Infinity);
 }
});
