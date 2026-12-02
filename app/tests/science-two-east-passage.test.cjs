'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),scope=vm.createContext({YY:{},Float32Array});
for(const name of ['math','geometry','visibility','campus-terrain','science-two-east-passage'])vm.runInContext(fs.readFileSync(path.join(app,'src',name+'.js'),'utf8'),scope);
const Y=scope.YY,model=Y.ScienceTwoEastPassage;
const T=Y.CampusTerrain;T.configure(JSON.parse(fs.readFileSync(path.join(app,'data/campus-relief.json'))));
const xyz=(u,y,v)=>{const [x,z]=model.point(u,v);return [x,y,z];};
const local=p=>{const [u,v]=model.local(p[0],p[2]);return [u,p[1],v];};
function row(m,owner=26){const r=new Float32Array(28);r.set(m);r[21]=owner;return r;}
const parts=new Map();
model.emit({add(k,g,m,color,meta){assert.equal(meta[1],26);parts.set(k,g);}});
function triangles(g){
 return Array.from({length:g.v.length/24},(_,i)=>[0,8,16].map(k=>Array.from(g.v.slice(i*24+k,i*24+k+8))));
}
test('the paved passage meets the east path and opens west onto the south side of the existing main wall',()=>{
 const street=JSON.parse(fs.readFileSync(path.join(app,'data/campus.json'))).features.find(f=>f.properties.id==='way/1182823482');
 assert.deepEqual(Array.from(model.portal),street.geometry.coordinates.at(-1));
 const floor=triangles(parts.get('science2-east-passage-floor')).flat();
 assert.ok(floor.every(p=>p[4]>.999));
 for(const p of floor){
  const [u,,v]=local(p);
  if(u>0&&u<model.depth-.001)continue;
  const offset=u<-.001 ? .12 : u<.001 ? .122 : Math.abs(u-model.depth)<.001&&v>3 ? .023 : .02;
  assert.ok(Math.abs(T.objectHeight(26,p[0],p[2])+p[1]-T.height(p[0],p[2])-offset)<.00001);
 }
 const min=Math.min(...floor.map(p=>p[1])),max=Math.max(...floor.map(p=>p[1]));
 assert.ok(max-min>.075&&max-min<.09);
 const ring=model.floorRing.map(p=>model.local(...p));
 assert.ok(ring.some(([u,v])=>u<-.49&&v>3));
 assert.ok(ring.some(([u,v])=>u>18.1&&v>3));
 assert.ok(ring.every(([u,v])=>u<=model.depth+.001||v>=-.401));
 assert.ok(triangles(parts.get('science2-east-passage-soffit')).flat().every(p=>p[4]<-.999&&Math.abs(p[1]-model.floorY-model.height)<.0001));
 const walls=triangles(parts.get('science2-east-passage-walls'));
 for(const tri of walls){
  const v=local(tri[0])[2];
  assert.ok(tri.every(p=>Math.abs(local(p)[2]-v)<.0001));
  assert.ok(Math.abs(Math.abs(v)-model.halfWidth)<.0001);
  assert.ok(v*tri[0][5]<0,'lining faces the passage');
 }
});
test('cut both mouths of the stepped shell and keep the upper wall and south porch geometry',()=>{
 const shell=new Y.Geo.Geometry();
 function panel(u,v0,v1){shell.quad(xyz(u,0,v0),xyz(u,0,v1),xyz(u,8,v1),xyz(u,8,v0));}
 panel(0,-.97,9.50);panel(model.depth,-.97,9.50);
 const porch=new Y.Geo.Geometry().tri(xyz(3,0,9.5),xyz(4,0,9.5),xyz(4,2,9.5));shell.v.push(...porch.v);
 const r=row(Y.M.identity()),fit=model.fit('science2-continuous-step-body',r,Y.Visibility.prepare(r,shell),shell);
 assert.equal(fit.count,1);
 assert.deepEqual(Array.from(fit.geometry.v.slice(-24)),Array.from(new Float32Array(porch.v)));
 const area=tris=>tris.reduce((n,t)=>{const [a,b,c]=t;return n+Math.abs((b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]))/2;},0);
 const ts=triangles(fit.geometry).slice(0,-1).map(t=>t.map(local));
 for(const u of [0,model.depth]){
  const side=ts.filter(t=>Math.abs(t[0][0]-u)<.002);
  const expected=8*(9.50+.97)-(model.floorY+model.height+.035)*(model.halfWidth+.02+.97);
  assert.ok(Math.abs(area(side)-expected)<.001);
 }
});
test('old main wing and protruding west window sill cannot span the passage; other owners keep their original instance',()=>{
 const cube=Y.Geo.box(),yaw=Math.atan2(.048203398,.998837535);
 const main=row(Y.M.transform(xyz(23.25,11.25,-10.47),[43,22.2,19],yaw));
 const unrelated=new Float32Array(main);unrelated[21]=25;
 const rr=new Float32Array([...main,...unrelated]);
 const fit=model.fit('v19-pale-tile-body',rr,Y.Visibility.prepare(rr,cube),cube);
 assert.deepEqual(Array.from(fit.data.slice(-28)),Array.from(unrelated));
 for(let i=0;i<fit.data.length-28;i+=28){
  const r=fit.data.slice(i,i+28),q=local(r.slice(12,15));
  const samples=[xyz(8,1.7,-1.5),xyz(3.8,1.1,-2.95),xyz(17.1,2.8,-2.3)];
  for(const p of samples){
   const t=Y.M.apply(Y.M.inverse(r),[...p,1]);
   assert.ok(t.slice(0,3).some(x=>Math.abs(x)>.50001),'uncut cube across walkway at '+q.join(','));
  }
 }
 const sill=row(Y.M.transform(xyz(17.785,1.04,4.265),[10.23,.16,.49],yaw-Math.PI/2));
 const trim=model.fit('v19-window-sill',sill,Y.Visibility.prepare(sill,cube),cube);
 assert.ok(trim&&trim.count>0);
 for(let i=0;i<trim.data.length;i+=28){
  const r=trim.data.slice(i,i+28),vertices=triangles(cube).flat().map(p=>local(Y.M.apply(r,[...p.slice(0,3),1])));
  assert.ok(Math.min(...vertices.map(p=>p[2]))>=model.halfWidth-.002);
 }
});
