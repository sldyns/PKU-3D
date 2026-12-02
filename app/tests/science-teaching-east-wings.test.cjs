'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const scope=vm.createContext({YY:{},Float32Array});
for(const name of ['math','geometry','visibility','science-teaching-east-wings']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'),scope);
}
const Y=scope.YY,F=Y.ScienceTeachingEastWings,tri=[];
const roofFile=path.join(__dirname,'../src/science-teaching-roof.js');
vm.runInContext(fs.readFileSync(roofFile,'utf8'),scope);
F.emit({add(key,g,m,color,meta){
 assert.equal(meta[1],183);
 const name=key.replace('science-teaching-east-wings-','');
 for(let i=0;i<g.v.length;i+=24){
  const vertices=[0,8,16].map(j=>{
   const [x,y,z]=Y.M.apply(m,[...g.v.slice(i+j,i+j+3),1]);return [...F.local(x,z),y];
  });
  assert.ok(vertices.flat().every(Number.isFinite));tri.push({name,vertices});
 }
}});
function cast(horizontal,span,y){
 const j=1-horizontal,hits=[];
 for(const {name,vertices:[a,b,c]} of tri){
  const ds=b[j]-a[j],dt=c[j]-a[j],dy=b[2]-a[2],dh=c[2]-a[2],det=ds*dh-dt*dy;
  if(Math.abs(det)<1e-9)continue;
  const u=((span-a[j])*dh-(y-a[2])*dt)/det,v=((y-a[2])*ds-(span-a[j])*dy)/det;
  if(u>=-1e-9&&v>=-1e-9&&u+v<=1+1e-9)
   hits.push({name,depth:a[horizontal]+u*(b[horizontal]-a[horizontal])+v*(c[horizontal]-a[horizontal])});
 }
 return hits.sort((a,b)=>horizontal===0?b.depth-a.depth:a.depth-b.depth)[0];
}
test('the east faces match the independent short upper lights, two narrow pairs and eight wide axes',()=>{
 for(const at of [-20.33,-18.98,-16.13,-13.35,-11.97]){
  assert.equal(cast(0,at,2.91).name,'glass');assert.equal(cast(0,at,11.51).name,'sky');
  assert.equal(cast(0,at,9.72).name,at===-16.13?'sky':'brick');
 }
 for(let i=0;i<8;i++){
  const at=8.48+i*3.48;
  assert.equal(cast(0,at,2.91).name,'glass');
  assert.equal(cast(0,at,9.72).name,'brick');
  assert.equal(cast(0,at,11.55).name,'sky');
  assert.equal(cast(0,at+1.18,2.91).name,'brick');
 }
 for(const at of [4.86,35.52])assert.equal(cast(0,at,9.72).name,'sky');
 assert.ok(Math.abs(cast(0,-20.33,2.91).depth-1.87)<1e-5);
 assert.ok(Math.abs(cast(0,8.48,2.91).depth-2.075)<1e-5);
 assert.equal(cast(0,0,2.91),undefined);
});
test('the first four north-facing bays and the set-back gallery meet the projecting roof',()=>{
 for(const at of [-15.89,-11.95,-8.01,-4.07]){
  assert.equal(cast(1,at,2.91).name,'glass');assert.equal(cast(1,at,9.72).name,'brick');
  assert.equal(cast(1,at,11.55).name,'sky');assert.equal(cast(1,at,4.83).name,'spandrel');
 }
 assert.equal(cast(1,.02,9.72).name,'sky');assert.equal(cast(1,-25.1,3.76),undefined);
 for(const [axis,span] of [[0,-11.83],[0,28.79],[1,-10.12]]){
  const g=cast(axis,span,15.48),rim=cast(axis,span,axis===0&&span>0?17.19:16.77);
  assert.equal(g.name,'gallery');assert.equal(rim.name,'eave');
  assert.ok(Math.abs(rim.depth-g.depth-(axis===1?-2.04:span>0?1.80:2.04))<1e-5);
 }
 // At the 90-degree junction both glass lines end at the same recessed corner.
 assert.equal(cast(0,-23.615,15.43).name,'eave');
 assert.equal(cast(1,1.04,15.43).name,'eave');
});
function row(u,t,y,w,h,d,owner=183){
 const [x,yy,z]=F.point(u,t,y),angle=Math.atan2(.393,8.839);
 return [...Y.M.transform([x,yy,z],[w,h,d],angle),1,1,1,1,18,owner,0,.5,0,0,1,1];
}
test('shared native rows preserve the entry notch and the western part of the north belt',()=>{
 const cube=Y.Geo.box(),other=row(1.8,-12,2.9,.1,2,2,144),east=row(1.8,-12,2.9,.1,2,2);
 const central=row(0,-2.1,2.9,.12,2,2),west=row(-65,-12,2.9,.12,2,2);
 const belt=row(-32.4,-24.36,4.32,68.36,.13,.12);
 const rows=Float32Array.from([...other,...east,...central,...west,...belt]),bounds=Y.Visibility.prepare(rows,cube);
 const fit=F.fit('box',rows,bounds,cube);assert.equal(fit.count,4);assert.equal(fit.geometry,cube);
 assert.deepEqual(fit.data.slice(0,28),rows.slice(0,28));
 assert.deepEqual(fit.data.slice(28,84),rows.slice(56,112));
 assert.deepEqual(fit.spatial.slice(0,5),bounds.slice(0,5));
 assert.deepEqual(fit.spatial.slice(5,15),bounds.slice(10,20));
 const last=fit.data.subarray(84);
 const ends=[-.5,.5].map(x=>{const [a,,b]=Y.M.apply(last,[x,0,0,1]);return F.local(a,b)[0];});
 assert.ok(Math.abs(ends[0]+66.58)<.001&&Math.abs(ends[1]+17.95)<.001);
 assert.deepEqual(fit.spatial,Y.Visibility.prepare(fit.data,cube));
 assert.equal(F.handles('s183-entry180-glass'),false);
});
test('footprint-clipped native roof triangles retract through the gallery with interpolated UVs',()=>{
 const g=new Y.Geo.Geometry(),u=[-73,2,2],t=[8,8,26],y=21.91;
 g.tri(...u.map((x,i)=>F.point(x,t[i],y)),[[0,0],[1,0],[1,1]]);
 const rows=Float32Array.from([...Y.M.identity(),1,1,1,1,24,183,0,.5,0,0,1,1]);
 const fit=F.fit('science183-west259-cut-2505',rows,Y.Visibility.prepare(rows,g),g);
 assert.equal(fit.data,rows);assert.ok(fit.geometry.v.length>0);
 for(let i=0;i<fit.geometry.v.length;i+=8){
  const v=fit.geometry.v.subarray(i,i+8),[x,z]=F.local(v[0],v[2]);
  assert.ok(x<-1.5);assert.ok(Math.abs(v[6]-(x+73)/75)<.00003);
  assert.ok(Math.abs(v[7]-(z-8)/18)<.00003);
 }
 assert.deepEqual(fit.spatial,Y.Visibility.prepare(rows,fit.geometry));
});

test('the new roof owns every roof upper surface and the fitted wings leave the glazed link clear',()=>{
 assert.ok(tri.every(({name})=>name!=='tile'));
 for(const v of [-7.4,-6.7,-5.4,0,2.8,3.77])
  for(const h of [2.90,8.89,13.62])assert.equal(cast(0,v,h),undefined);
 for(const u of [-62,-54,-40,-30,-21]){
  const h=Y.ScienceTeachingRoof.height(u,-25.659);
  const backing=cast(1,u,h-.34);
  assert.equal(backing.name,'gallery');assert.ok(Math.abs(backing.depth+23.62)<.0001);
 }
 for(const u of [1.6,1.75])for(const t of [-10.36,8,27]){
  assert.ok(Y.ScienceTeachingRoof.height(u,t)>16.2);
  const h=16.02,[x,y,z]=F.point(u,t,h);
  const rows=Float32Array.from([...Y.M.transform([x,y,z],[.06,.18,.4],Math.atan2(.393,8.839)),
                              1,1,1,1,18,183,0,.5,0,0,1,1]);
  const g=Y.Geo.box(),bounds=Y.Visibility.prepare(rows,g);
  assert.equal(F.fit('box',rows,bounds,g).count,0);
 }
});
