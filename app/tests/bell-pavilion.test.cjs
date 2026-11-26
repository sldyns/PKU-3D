const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const ctx=vm.createContext({YY:{},Float32Array});
for(const name of ['data','math','geometry','footprints','visibility','campus-terrain','bell-pavilion'])
 vm.runInContext(read('src/'+name+'.js'),ctx,{filename:name});
const Y=ctx.YY,T=Y.CampusTerrain,B=Y.BellPavilion;
T.configure(JSON.parse(read('data/campus-relief.json')));
const centre=Y.CAMPUS.features.find(f=>f.properties.pickId===1109).properties.centre;
const groups=new Map();
B.emit({add(key,g,m,c,meta){if(!groups.has(key))groups.set(key,[]);groups.get(key).push({g,m,meta});}},centre);
const apothem=(4.37+.033)*Math.sqrt(3)/2,datum=T.objectHeight(1109,...centre);
function point(v){return [centre[0]+(apothem+v)*Math.sqrt(3)/2,centre[1]-(apothem+v)/2];}
// Read the triangle actually rendered under this foot, including the top bevel.
function highest(mesh,p){
 let high=null;
 for(let i=0;i<mesh.length;i+=24){
  const x=mesh[i],z=mesh[i+2],dx=mesh[i+8]-x,dz=mesh[i+10]-z,ex=mesh[i+16]-x,ez=mesh[i+18]-z,det=dx*ez-dz*ex;
  if(det>=-1e-9)continue;
  const s=((p[0]-x)*ez-(p[1]-z)*ex)/det,t=(dx*(p[1]-z)-dz*(p[0]-x))/det;
  if(Math.min(s,t,1-s-t)<-1e-6)continue;
  const h=mesh[i+1]+s*(mesh[i+9]-mesh[i+1])+t*(mesh[i+17]-mesh[i+1]);
  high=Math.max(high??-Infinity,h);
 }
 return high;
}
test('graded masonry supplies two physical treads between the sloping walk and retained deck',()=>{
 const warp=key=>T.warp(key,groups.get(key)[0].g).v;
 const apron=warp('site-walk-bell-apron'),stairs=warp('site-steps-bell-entrance');
 const h=[highest(apron,point(.91)),highest(stairs,point(.60)),highest(stairs,point(.19)),datum+.83];
 assert.ok(h.every(Number.isFinite));
 for(let i=1;i<h.length;i++)assert.ok(h[i]-h[i-1]>.18&&h[i]-h[i-1]<.21,'rise '+i);
 const edge=point(3.375);assert.ok(Math.abs(highest(apron,edge)-T.ground(...edge)-.065)<.012);
 assert.equal(highest(stairs,point(.80)),null);
 const south=[centre[0],centre[1]+apothem+.20];assert.equal(highest(stairs,south),null);
});
test('bronze shell and repeated relief keep the same ownership, transform and registered surfaces',()=>{
 const row=new Float32Array(28);row.set(Y.M.transform([centre[0],2.16,centre[1]]));row.set([1,1,1,1,22,1109],16);
 const original=row.slice(),shell=Y.Geo.cylinder(8),cast=B.fit('v10-hollow-bell',row,shell);
 assert.equal(cast.geometry,shell);assert.equal(cast.count,1);assert.equal(cast.data[20],37);
 const upper=B.fit('bell1109-fitted-relief',row,shell),lower=groups.get('bell-wave-panels');
 assert.equal(upper.count,6);assert.equal(lower.length,8);assert.ok(lower.every(p=>p.g===lower[0].g));
 assert.equal(upper.spatial.length,5*upper.count);assert.deepEqual(row,original);
 for(let i=0;i<upper.data.length;i+=28){
  assert.deepEqual(upper.data.slice(i+12,i+16),row.slice(12,16));assert.equal(upper.data[i+21],1109);
 }
 const v=upper.geometry.v;
 for(let i=0;i<v.length;i+=8){
  assert.ok(v[i+1]>1.20&&v[i+1]<2.23);assert.ok(Math.abs(Math.hypot(...v.subarray(i+3,i+6))-1)<2e-6);
  assert.ok(v[i]*v[i+3]+v[i+2]*v[i+5]>0);
 }
 for(const group of [...lower,...groups.get('bell-cast-signs')])assert.equal(group.m[13],row[13]);
});
test('adjacent cast and stone triangles can share every common position and normal in the lossless index',()=>{
 const row=new Float32Array(28);row.set(Y.M.identity());row[21]=1109;
 const meshes=[B.fit('bell1109-fitted-relief',row,Y.Geo.box()).geometry,...['bell-wave-panels','bell-cast-signs','site-walk-bell-apron','site-steps-bell-entrance'].map(k=>groups.get(k)[0].g)];
 for(const g of meshes){
  const vertices=new Float32Array(g.v),attributes=new Map();
  for(let i=0;i<vertices.length;i+=8){
   const point=vertices.subarray(i,i+6).join(','),uv=vertices.subarray(i+6,i+8).join(',');
   if(attributes.has(point))assert.equal(attributes.get(point),uv);
   attributes.set(point,uv);
  }
  assert.ok(attributes.size<vertices.length/8*.9);
 }
});
test('both public approaches face the opening and adapt the viewing distance for portrait',()=>{
 const distance=a=>Math.hypot(a.p[0]-centre[0],a.p[1]-centre[1]);
 for(const aspect of [1.45,390/844]){
  const entry=B.approach(false,aspect),bell=B.approach(true,aspect);
  assert.ok(distance(entry)>distance(bell)+2&&distance(bell)>1.6);
  for(const q of [entry,bell]){
   assert.ok(Number.isFinite(q.pitch));assert.ok(Math.abs(q.yaw+2*Math.PI/3)<1e-6);
  }
 }
 assert.ok(distance(B.approach(true,390/844))>distance(B.approach(true,1.45))+.8);
});
