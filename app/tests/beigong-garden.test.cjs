'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
function load(){
 const c=vm.createContext({YY:{},Float32Array});
 for(const f of ['data','math','geometry','visibility','beigong-garden','campus-terrain'])
  vm.runInContext(fs.readFileSync(path.join(root,'src',f+'.js'),'utf8'),c);
 c.YY.CampusTerrain.configure(JSON.parse(fs.readFileSync(path.join(root,'data/campus-relief.json'),'utf8')));
 return c.YY;
}
function height(geometry,x,z){
 const heights=[],v=geometry.v;
 for(let i=0;i<v.length;i+=24){
  const dx=x-v[i],dz=z-v[i+2],ax=v[i+8]-v[i],az=v[i+10]-v[i+2],bx=v[i+16]-v[i],bz=v[i+18]-v[i+2];
  const det=ax*bz-az*bx;if(Math.abs(det)<1e-10)continue;
  const a=(dx*bz-dz*bx)/det,b=(ax*dz-az*dx)/det;
  if(a>=-1e-6&&b>=-1e-6&&a+b<1.000001)heights.push(v[i+1]+a*(v[i+9]-v[i+1])+b*(v[i+17]-v[i+1]));
 }
 return heights.length?Math.max(...heights):null;
}
test('Beigong retains the ring and cross-lane ends and replaces only the misaligned approach',()=>{
 const Y=load(),court=Y.BeigongGarden;
 const row=new Float32Array(28);row.set(Y.M.identity());
 function way(id){const f=Y.CAMPUS.features.find(o=>o.properties.pickId===id);return Y.Geo.ribbon(f.geometry.coordinates,f.properties.width,.12);}
 const g=new Y.Geo.Geometry();g.v=[...way(67).v,...way(68).v];
 const key='roads-pond-ground-cut-5',fit=court.fit(key,row,new Float32Array(5),g);
 assert.deepEqual(Array.from(fit.geometry.v),Array.from(new Float32Array(way(67).v)));
 assert.equal(court.fit(key,row,fit.spatial,fit.geometry),null);
 const f=way(66),other='footpaths-pond-ground-cut-6',trim=court.fit(other,row,new Float32Array(5),f);
 assert.deepEqual(Array.from(fit.removedTriangles),[12,13]);
 assert.deepEqual(Array.from(trim.removedTriangles),[4,5,6,7]);
 let retained;court.emit({add(k,g){if(k==='footpaths-pond-beigong-retained')retained=g;}});
 assert.equal(height(trim.geometry,-329.318,-146.566),null);
 assert.equal(height(retained,-329.318,-146.566),null);
 for(const [x,z] of [[-325,-116],[-329,-124],[-330.48,-177]]){
  const before=height(f,x,z);assert.ok(before!==null);
  assert.ok(Math.abs(before-(height(trim.geometry,x,z)??height(retained,x,z)))<1e-6);
 }
 assert.equal(court.fit(other,row,trim.spatial,trim.geometry),null);
 assert.ok(Math.abs(court.path68.points[0][0]+345.95263)<.00001);
 assert.ok(Math.abs(court.path68.points[1][0]+329.31787)<.00001);
 assert.equal(court.path68.width,2.12);
});
test('Beigong paving reaches the steps and both public viewing points, keeping planting beds open',()=>{
 const Y=load(),groups=new Map();
 Y.BeigongGarden.emit({add(key,g,m,colour,meta){
  assert.ok(g.v.every(Number.isFinite));assert.ok(Array.from(m).every(Number.isFinite));
  if(!groups.has(key))groups.set(key,{g,meta,rows:[]});groups.get(key).rows.push(m);
 }});
 const key='site-walk-beigong-paving',soil='mapped-green-beigong-plinth-earth';
 const paved=Y.CampusTerrain.warp(key,groups.get(key).g),earth=Y.CampusTerrain.warp(soil,groups.get(soil).g);
 for(const [x,z] of [[-340.9,-146.2],[-329.31787,-146.56591],[-325,-146.6],[-319.20,-146.723],[-323.476,-155.968],[-321.916,-136.462]]){
  assert.ok(Math.abs(height(paved,x,z)-Y.CampusTerrain.height(x,z)-.12)<2e-5,'paved '+x+','+z);
  assert.equal(height(earth,x,z),null);
 }
 for(const [x,z] of [[-340,-143.5],[-340,-150.5],[-319.16,-154.73],[-317.60,-137.70]])
  assert.equal(height(paved,x,z),null);
 for(const [x,z] of [[-319.16,-154.73],[-317.60,-137.70]])
  assert.ok(Math.abs(height(earth,x,z)-Y.CampusTerrain.height(x,z)-.05)<2e-5);
 for(const [x,z] of [[-323.476,-155.968],[-321.916,-136.462],[-340.9,-146.2]]){
  for(const m of groups.get('beigong-garden-rail').rows){
   const dx=m[0],dz=m[2],t=Math.max(-.5,Math.min(.5,((x-m[12])*dx+(z-m[14])*dz)/(dx*dx+dz*dz)));
   assert.ok(Math.hypot(x-m[12]-t*dx,z-m[14]-t*dz)>.72,'rail clear of a public viewpoint');
  }
 }
});
