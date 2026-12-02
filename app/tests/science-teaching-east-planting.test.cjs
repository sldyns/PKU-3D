const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const ctx=vm.createContext({YY:{},atob,Float32Array});
for(const name of ['math','geometry','science-teaching-east-steps','science-teaching-east-planting','campus-terrain'])
 vm.runInContext(fs.readFileSync(path.join(root,'src',name+'.js'),'utf8'),ctx,{filename:name});
const {ScienceTeachingEastPlanting:planting,ScienceTeachingEastSteps:steps,CampusTerrain:terrain}=ctx.YY;
terrain.configure(JSON.parse(fs.readFileSync(path.join(root,'data/campus-relief.json'))));
const parts={};
planting.emit({add(key,mesh,matrix,colour,mat){
 assert.equal(mat[1],183);assert.deepEqual(Array.from(matrix),Array.from(ctx.YY.M.identity()));
 parts[key.split('-').pop()]={key,mesh,material:mat[0]};
}});
function topAt(v,u,t){
 const [x,z]=steps.point(u,t);let top=-Infinity;
 for(let i=0;i<v.length;i+=24){
  const dx=v[i+8]-v[i],dz=v[i+10]-v[i+2],ex=v[i+16]-v[i],ez=v[i+18]-v[i+2];
  const det=dx*ez-dz*ex;if(Math.abs(det)<1e-9)continue;
  const px=x-v[i],pz=z-v[i+2],a=(px*ez-pz*ex)/det,b=(dx*pz-dz*px)/det;
  if(Math.min(a,b,1-a-b)>=-1e-6)top=Math.max(top,v[i+1]*(1-a-b)+v[i+9]*a+v[i+17]*b);
 }
 return top;
}
test('the trimmed hedge follows the north corner and two photographed southern groups',()=>{
 const {hedge,soil}=parts;
 assert.equal(hedge.material,33);
 for(const [u,t] of [[.04,-25],[2.50,-19.27],[2.50,-14.38],[2.50,-9.36],[2.70,8.3],[2.7,18.6],[2.70,29.2]]){
  const h=topAt(hedge.mesh.v,u,t);
  assert.ok(h>.77&&h<1.04,'crown '+[u,t,h]);
 }
 assert.equal(topAt(hedge.mesh.v,2.69,22.6),-Infinity);
 assert.ok(Math.abs(topAt(soil.mesh.v,2.69,22.6)-.295)<1e-6);
 for(const part of Object.values(parts))for(const [u,t] of [[-3.86,-25],[2.7,35.5],[2.68,-7.01],[2.68,3.52],[5.6,0],[8,-12],[12,-12],[12,15]])
  assert.equal(topAt(part.mesh.v,u,t),-Infinity);
});
test('the planter lips and exposed soil follow the actual courtyard terrain',()=>{
 assert.equal(parts.stone.key,planting.stoneKey);
 const rings=planting.footprints();assert.equal(rings.length,2);
 for(const ring of rings)assert.deepEqual(Array.from(ring[0]),Array.from(ring.at(-1)));
 for(const [name,expected] of [['soil',.295],['stone',.34]]){
  const part=parts[name],v=terrain.warp(part.key,part.mesh).v;
  assert.ok(v.length>0&&v.every(Number.isFinite));
  for(const [inner,t] of [[2.085,-21.3],[2.085,-8],[2.29,18],[2.29,22.6],[2.29,31]]){
   const u=inner+(name==='stone'?.76:.35),[x,z]=steps.point(u,t);
   assert.ok(Math.abs(topAt(v,u,t)-terrain.height(x,z)-expected)<.0001);
  }
 }
 const crown=terrain.warp(parts.hedge.key,parts.hedge.mesh).v;
 assert.ok(crown.length>0&&crown.every(Number.isFinite));
});
