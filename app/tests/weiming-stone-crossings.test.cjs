const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const ctx=vm.createContext({YY:{},Float32Array,Set,Map,atob});
for(const name of ['data','math','geometry','footprints','campus-terrain','water-crossing-contact','weiming-stone-crossings']){
 vm.runInContext(fs.readFileSync(path.join(root,'src',name+'.js'),'utf8'),ctx,{filename:name});
}
const Y=ctx.YY,terrain=Y.CampusTerrain,structures=Y.WeimingStoneCrossings,contacts=Y.WaterCrossingContact;
terrain.configure(JSON.parse(fs.readFileSync(path.join(root,'data','campus-relief.json'))));
const parts=new Map();
structures.emit({add(key,mesh,matrix,colour,meta){
 parts.set(key,{mesh,matrix,colour,meta});
}},terrain.height);

function localTriangles(id,part){
 const f=contacts.frame(id),v=parts.get('weiming-stone-'+id+'-'+part).mesh.v,triangles=[];
 for(let i=0;i<v.length;i+=24)triangles.push([0,8,16].map(j=>{
  const [t,s]=f.local(v[i+j],v[i+j+2]);return [t,v[i+j+1],s];
 }));
 return triangles;
}
// Intersect the barrel itself (not its outer silhouette) on its centre plane.
function underside(id,t){
 const floor=[];
 for(const tri of localTriangles(id,'masonry')){
  const [a,b,c]=tri,det=(b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]);
  if(det<1e-8)continue;
  const u=((t-a[0])*(c[2]-a[2])+a[2]*(c[0]-a[0]))/det;
  const v=(-a[2]*(b[0]-a[0])-(t-a[0])*(b[2]-a[2]))/det;
  if(u>=-1e-7&&v>=-1e-7&&u+v<=1.0000001)floor.push(a[1]+(b[1]-a[1])*u+(c[1]-a[1])*v);
 }
 return Math.min(...floor);
}
test('the three fitted masonry openings have distinct real barrel sections',()=>{
 for(const id of [146,276,440]){
  const f=contacts.frame(id),mid=f.L/2,crown=underside(id,mid);
  const h=contacts.deckHeight(id,mid,terrain.height),water=-.63;
  assert.ok(h-crown>.20&&h-crown<.40);
  assert.ok(underside(id,mid+2.5)<water);
  if(id===146){
   assert.equal(underside(id,mid+.70),crown);
   assert.ok(underside(id,mid+.95)<water);
  }else{
   assert.ok(underside(id,mid+.6)<crown-.05);
   assert.ok(underside(id,mid+.6)>water+.45);
  }
 }
});
test('submissions preserve bridge picking and leave the signed walking centreline free',()=>{
 const footprints=structures.footprints();assert.equal(footprints.length,6);assert.equal(parts.size,6);
 for(const id of [146,276,440]){
  const f=contacts.frame(id),walls=footprints.filter(item=>item.id===id);
  for(const part of ['rail','masonry']){
   const {meta,matrix,mesh}=parts.get('weiming-stone-'+id+'-'+part);
   assert.equal(meta[1],id);assert.deepEqual(Array.from(matrix),Array.from(Y.M.identity()));
   assert.ok(mesh.v.every(Number.isFinite));
  }
  const vertices=localTriangles(id,'rail').flat();
  const highest=Math.max(...vertices.map(([t,y])=>y-contacts.deckHeight(id,t,terrain.height)));
  assert.ok(id===146?highest>.64&&highest<.70:highest>1.20&&highest<1.37);
  const net=2*Math.min(...vertices.filter(([t,y])=>y-contacts.deckHeight(id,t,terrain.height)>.015)
   .map(q=>Math.abs(q[2])));
  const range={146:[2.0,2.2],276:[2.29,2.60],440:[2.10,2.50]}[id];assert.ok(net>=range[0]&&net<=range[1]);
  for(const side of [-1,1]){
   for(const [s,blocked] of [[0,false],[side*.60,false],[side*(f.width/2-.145),true]]){
    const [x,,z]=f.point(f.L/2,s,0);
    assert.equal(walls.some(item=>Y.Footprints.inside([x,z],item.geometry)),blocked);
   }
  }
 }
});
