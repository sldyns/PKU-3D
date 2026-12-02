'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=path.resolve(__dirname,'..'),env=vm.createContext({YY:{},Float32Array,atob});
for(const name of ['data','math','geometry','footprints','yingjie-entrance-front','yingjie-plaza-ground','campus-terrain']){
 vm.runInContext(fs.readFileSync(path.join(app,'src',name+'.js'),'utf8'),env);
}
const Y=env.YY,terrain=Y.CampusTerrain,mesh=new Map();
terrain.configure(...['campus-relief','terrain-ground-faces'].map(n=>JSON.parse(fs.readFileSync(path.join(app,'data',n+'.json')))));
function add(key,g){mesh.set(key,terrain.warp(key,g).v);}
const mapped=id=>Y.CAMPUS.features.find(f=>f.properties.pickId===id);
const paths=new Y.Geo.Geometry();
for(const id of [754,755]){
 const f=mapped(id);
 paths.v.push(...Y.Geo.ribbon(f.geometry.coordinates,f.properties.width,.12).v);
}
add('footpaths-pond-ground-cut-6',paths);
add('road-plazas',Y.Footprints.surface(mapped(743).geometry,.10));
Y.YingjiePlazaGround.emit({add});
function surface(v,x,z,edgeTolerance=0){
 for(let i=0;i<v.length;i+=24){
  const dx=x-v[i],dz=z-v[i+2],bx=v[i+8]-v[i],bz=v[i+10]-v[i+2],cx=v[i+16]-v[i],cz=v[i+18]-v[i+2];
  const det=bx*cz-bz*cx;
  if(det>=-1e-9)continue;
  const b=(dx*cz-dz*cx)/det,c=(bx*dz-bz*dx)/det;
  if(b>=edgeTolerance*Math.hypot(cx,cz)/det&&c>=edgeTolerance*Math.hypot(bx,bz)/det&&
     1-b-c>=edgeTolerance*Math.hypot(cx-bx,cz-bz)/det)
   return v[i+1]+(v[i+9]-v[i+1])*b+(v[i+17]-v[i+1])*c;
 }
 return null;
}
test('both paths meet the flush inlay and the field crosses its sides without exposed soil',()=>{
 const r=mapped(743).geometry.coordinates[0];
 assert.equal(mesh.get('road-plazas').length,0);
 for(const [a,b] of [[r[0],r[2]],[r[1],r[3]]]){
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]),keys=new Set();
  let previous=null;
  for(let distance=-1.3;distance<=length+1.3;distance+=.026){
   const [x,z]=a.map((v,i)=>v+(b[i]-v)*distance/length);
   const at=tolerance=>[...mesh].map(([key,v])=>[key,surface(v,x,z,tolerance)]).filter(([,y])=>y!==null);
   let hits=at(0);
   assert.ok(hits.length<=1,'overlapping interiors at '+[x,z]);
   // A decimal OSM node can sit a fraction of a Float32 coordinate quantum
   // from the adjoining packed edges. At these coordinates one ULP is 31 µm.
   if(hits.length===0)hits=at(.000031);
   assert.ok(hits.length>0,'paving gap at '+[x,z]);
   const [key,y]=hits[0],above=y-terrain.height(x,z);
   if(previous!==null)assert.ok(Math.abs(above-previous)<.001,'paving gap at '+[x,z]);
   previous=above;keys.add(key);
  }
  assert.ok(keys.has('yingjie-plaza-diamond')&&keys.has('yingjie-plaza-inlay'));
 }
});
test('all four planted corners including the south-west tree remain outside the paving',()=>{
 const frame=Y.M.transform([322.7987,0,287.6693],[1,1,1],Math.atan2(.0507,.9987));
 for(const [u,v] of [[-16,26],[9,26],[-18,56],[10,56]]){
  const [x,,z]=Y.M.apply(frame,[u,0,v,1]);
  assert.ok([...mesh.values()].every(m=>surface(m,x,z)===null),'planted corner '+[u,v]);
 }
});
