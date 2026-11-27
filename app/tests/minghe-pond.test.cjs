'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const env=vm.createContext({YY:{},Float32Array,atob,performance});
for(const name of ['data','math','geometry','footprints','minghe-pond','campus-terrain'])
 vm.runInContext(read('src/'+name+'.js'),env,{filename:name});
const Y=env.YY,T=Y.CampusTerrain,K=Y.MinghePond;
T.configure(JSON.parse(read('data/campus-relief.json')));
const ring=Y.CAMPUS.features.find(f=>f.properties.pickId===245).geometry.coordinates[0];
const meshes=new Map();K.emit({add:(k,g)=>meshes.set(k,g)});
const source=meshes.get(K.bankKey),bank=T.warp(K.bankKey,source).v;
function yAt(x,z){
 let h=-Infinity;
 for(let i=0;i<bank.length;i+=24){
  const dx=x-bank[i],dz=z-bank[i+2],ux=bank[i+8]-bank[i],uz=bank[i+10]-bank[i+2],vx=bank[i+16]-bank[i],vz=bank[i+18]-bank[i+2],den=ux*vz-uz*vx;
  if(Math.abs(den)<1e-11)continue;
  const u=(dx*vz-dz*vx)/den,v=(ux*dz-uz*dx)/den;
  if(u>=-.0001&&v>=-.0001&&u+v<=1.0001)h=Math.max(h,bank[i+1]+u*(bank[i+9]-bank[i+1])+v*(bank[i+17]-bank[i+1]));
 }
 return h;
}
test('all sixteen mapped shores meet the horizontal water, the graded land and the existing submerged plate',()=>{
 const row=new Float32Array(28),spatial=new Float32Array(5);row[21]=245;
 T.place('water-245',row,spatial,null,false);
 const water=.5+row[13];assert.equal(water,K.level);
 for(let i=1;i<ring.length;i++){
  const a=ring[i-1],b=ring[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
  for(const t of [.2,.5,.8]){
   const point=r=>[a[0]+t*dx-r*dz/len,a[1]+t*dz+r*dx/len];
   const y=r=>yAt(...point(r));
   assert(Math.abs(y(0)-water)<.0001);
   assert(y(-.36)>water&&y(.36)<water);
   assert(Math.abs(y(-.6999)-T.height(...point(-.6999))-.02)<.0001);
   assert(Math.abs(y(.6999)-T.height(...point(.6999))+.20)<.0001);
   assert(!K.contains(...point(-.71))&&K.contains(...point(-.69)));
  }
 }
});
test('clip only the legacy pond rim and convexly partition the full surveyed outline',()=>{
 const original=new Float32Array(Y.Geo.ribbon(ring,1.1,.25,false).v),far=original.slice();
 for(let i=0;i<far.length;i+=8)far[i]+=180;
 const input=new Float32Array([...far,...original,...far]);
 assert.equal(original.length,32*24);assert.deepEqual(K.trimEdge(input),new Float32Array([...far,...far]));
 for(const poly of K.cut.cutPolygons)for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],c=poly[(i+2)%poly.length];
  assert((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0])>0);
 }
});
test('archived or reordered pond data leave the generic surface renderer available',()=>{
 const script=read('src/minghe-pond.js');
 const missing={};vm.runInNewContext(script,{YY:missing});assert.equal(missing.MinghePond,undefined);
 const reversed={CAMPUS:{features:[{properties:{id:'way/679485581',pickId:245},geometry:{type:'Polygon',coordinates:[Array.from(ring).reverse()]}}]}};
 vm.runInNewContext(script,{YY:reversed});assert.equal(reversed.MinghePond,undefined);
 const unrelated=new Float32Array([[-425,.25,-222],[-425,.25,-221],[-424,.25,-221]].flatMap(p=>[...p,0,1,0,0,0]));
 assert.equal(K.trimEdge(unrelated),unrelated);
});
test('the visitor descends the rendered dry soil and stops short of the water',()=>{
 for(const name of ['network','models','architecture-adapter','architecture-v30','landscape-v42','walk-network'])
  vm.runInContext(read('src/'+name+'.js'),env,{filename:name});
 const viewer=read('src/app-v29.js');
 vm.runInContext(viewer.slice(0,viewer.indexOf('/* Time-based orbit transitions')),env);
 const xyz=[];
 for(let i=0;i<bank.length;i+=8)xyz.push(bank[i],bank[i+1],bank[i+2]);
 xyz.crossingEnd=0;T.registerDecks(xyz);
 const west=[-432,-252.737],east=[-412,-252.737],road={nodes:[{},{}],edges:[{a:0,b:1,points:[west,east],w:2}]};
 const w=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:road});
 assert(w.enter([-426,-252.737],Math.PI));
 for(let i=0;i<230;i++)w.move(1,0,.03);
 assert(w.position[1]>-246.4&&w.position[1]<-246.1);
 assert(w.allowed(w.position));assert(!w.allowed([-426,-245.5]));
 const h=yAt(...w.position);assert(Math.abs(w.supportHeight()-h)<.0001);
 assert(h<T.height(...w.position)+.01);
 assert.equal(T.walkFloor(...w.position,true),null);
});
