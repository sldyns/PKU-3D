'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const env=vm.createContext({YY:{},Float32Array});
for(const name of ['math','geometry','visibility','philosophy-porch'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'),env);
const Y=env.YY,P=Y.PhilosophyPorch,key='085-porch-base-box';
const source=new Float32Array(5*28);source[21]=294;source[5]=.72;source[13]=.77+.36;
const fit=P.fit(key,source),v=fit.geometry.v;
function floors(mesh,x,z){
 const values=[];
 for(let k=0;k<mesh.length;k+=24){
  if(mesh[k+4]<.25)continue;
  const [a,b,c]=[k,k+8,k+16].map(n=>mesh.slice(n,n+3));
  const det=(b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]);
  const u=((x-a[0])*(c[2]-a[2])-(z-a[2])*(c[0]-a[0]))/det;
  const w=((b[0]-a[0])*(z-a[2])-(b[2]-a[2])*(x-a[0]))/det;
  if(u>=-1e-6&&w>=-1e-6&&u+w<=1+1e-6)values.push(a[1]+u*(b[1]-a[1])+w*(c[1]-a[1]));
 }
 return Math.max(...values);
}
const near=(a,b)=>assert(Math.abs(a-b)<1e-5,`${a} vs ${b}`);
test('the existing portal datum supports three equal risers above the thin toe slab, in all three walking lanes',()=>{
 assert.equal(fit.count,1);near(fit.data[13],.77);assert.equal(fit.data[21],294);
 for(const x of [-2.8,.07,2.8]){
  const h=[4.33,3.99,3.57,3.17].map(z=>floors(v,x,z));
  near(h[0],.052);near(h.at(-1),.72);
  for(let i=1;i<h.length;i++)near(h[i]-h[i-1],(.72-.052)/3);
  near(floors(v,x,5.78),.038);
 }
 assert.equal(P.collisionPart(key),'stair');
 assert.equal(floors(v,4,4.4),-Infinity);assert.equal(floors(v,4.1,6.6),-Infinity);
 near(floors(v,4.23,3.24),.72);
});
test('two sloping cheeks meet the stone cap and stay outside the steps; both porch posts and door are solid',()=>{
 for(const side of [-1,1]){
  const name='085-porch-stair-cheeks-085-stair-cheek-'+(side<0?'left':'right'),row=source.slice(0,28);row[13]=.77;
  const m=P.fit(name,row).geometry.v;
  near(floors(m,side*3.50,3.37),.72);near(floors(m,side*3.50,4.52),.082);
  assert.equal(floors(m,side*3.24,3.9),-Infinity);assert.equal(P.collisionPart(name),'wall');
  near(floors(v,side*3.57,5.8),.15);
 }
 assert.equal(P.collisionPart('085-porch-column-cyl12_1'),'wall');assert.equal(P.collisionPart('085-porch-door-box'),'wall');
 assert.equal(P.collisionPart('085-porch-painted-beams-box'),null);
});
test('the public close approach starts on the fitted flags for wide and narrow views',()=>{
 for(const aspect of [.48,1.67]){
  const a=P.approach(aspect),origin=P.point(0,0),dx=origin[0]-a.p[0],dz=origin[1]-a.p[1];
  near(a.yaw,Math.atan2(dx,-dz));const len=Math.hypot(dx,dz);
  assert(len>5.4&&len<7.12);assert(floors(v,0,len)>=.033);
 }
});
