'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=path.join(__dirname,'../src'),c=vm.createContext({YY:{},Float32Array,Set,Map,Math});
for(const f of ['math','geometry','visibility','shaoyuan-east-portico'])vm.runInContext(fs.readFileSync(path.join(src,f+'.js'),'utf8'),c,{filename:f});
const {ShaoyuanEastPortico:P,Geo:G,M}=c.YY, parts=new Map();
P.emit({add:(k,g,m)=>parts.set(k,{g,m})});
const part=n=>parts.get('shaoyuan125-south-'+n),near=(a,b,tol=4e-5)=>assert.ok(Math.abs(a-b)<tol,`${a} differs from ${b}`);
function height(g,x,z){
 let top=-Infinity;for(let i=0;i<g.v.length;i+=24){
  const [a,b,v]=[0,8,16].map(j=>g.v.slice(i+j,i+j+3));
  const det=(b[0]-a[0])*(v[2]-a[2])-(b[2]-a[2])*(v[0]-a[0]);
  if(Math.abs(det)<1e-10)continue;
  const u=((x-a[0])*(v[2]-a[2])-(z-a[2])*(v[0]-a[0]))/det;
  const t=((b[0]-a[0])*(z-a[2])-(b[2]-a[2])*(x-a[0]))/det;
  if(u>=-1e-7&&t>=-1e-7&&u+t<=1.0000001)top=Math.max(top,a[1]+(b[1]-a[1])*u+(v[1]-a[1])*t);
 }return top;
}
test('photographed south opening and its perpendicular return preserve the northern iron panel',()=>{
 const key='shaoyuan7-125-fretwork',frame=part('landing').m,r=new Float32Array(56);
 for(const [i,x] of [[0,-5.8],[28,5.8]]){
  r.set(M.multiply(frame,M.transform([x,0,3.05])),i);r[i+21]=125;
 }
 const original=Array.from(r),g=G.box(),f=P.fit(key,r,g);
 assert.equal(f.geometry,g);assert.deepEqual(Array.from(r),original);assert.equal(f.count,2);
 const local=m=>M.multiply(M.inverse(frame),m),a=local(f.data.subarray(0,16)),b=local(f.data.subarray(28,44));
 near(a[12],-8);near(a[14],2.11);near(a[0],0);near(Math.abs(a[2])*3.82,1.98);
 near(b[12],6.595);near(b[0]*3.82,2.23);near(b[14],3.05);
 const south=part('glass').g.v;assert.ok(south.some((x,i)=>i%8===2&&x<0));
 assert.equal(P.collision('shaoyuan125-south-glass'),'wall');
});
test('curved drive connects both edges to the real terrain and both edges of the raised stone landing',()=>{
 const a=part('ramp'),row=new Float32Array(28);row.set(a.m);row[21]=125;
 const ground=(x,z)=>1.81+.008*(x+320.2)+.035*(324-z+13);
 const anchor=1.9,g=P.fitRamp(P.rampKey,a.g,row,ground,anchor);
 assert.equal(P.collision(P.rampKey),'solid');
 for(const f of [.01,.5,.99]){
  let prev=NaN;
  for(let n=0;n<=120;n++){
   const t=n/120,x=-17+9*t,b=(1-t)**2,z=(-2.18+3.68*b)*(1-f)+(1.12+4.38*b)*f;
   const y=height(g,x,z);assert.ok(Number.isFinite(y));assert.ok(M.pointInPoly([x+.00001,z],P.ring())||n===120);
   if(n===0)near(y+anchor,ground(...P.world([x,z]))+.04);
   if(n===120){near(y,.475);near(height(part('landing').g,x+.0001,z),.475);}
   if(Number.isFinite(prev))assert.ok(Math.abs(y-prev)<.02);prev=y;
  }
 }
 const f=part('landing').g;near(height(f,-5.65,2),.475);near(height(f,-5.65,3.41),.475);
 assert.equal(height(f,-6,-2.3),-Infinity);assert.equal(P.collision('shaoyuan125-south-landing'),'solid');
});
test('the glass and its frame let a visitor turn from all three driveway tracks, then stop at the doors',()=>{
 vm.runInContext(fs.readFileSync(path.join(src,'campus-terrain.js'),'utf8'),c);
 const T=c.YY.CampusTerrain,walls=[];
 for(const [key,{g}] of parts){
  if(P.collision(key)!=='wall')continue;
  for(let i=0;i<g.v.length;i+=8)walls.push(...g.v.slice(i,i+3));
 }
 T.registerDecks({obstacles:walls});
 // Use the maintained terrain triangle/body intersection with the same radius
 // and foot-to-eye interval as WalkNetwork. All samples here are on the landing.
 const blocked=([x,z])=>T.wallHits(x,z,.475+.23,.475+1.68,.22);
 for(const f of [.18,.5,.8]){
  const z=-2.18+3.3*f;
  const track=[[-8,z],[-7.72,z+(f>.6?0:.15)],[-7.28,Math.max(-.67,z+.34)],[-6.83,.07],[-6.1,.72],[-5.65,.84]];
  for(let i=1;i<track.length;i++){
   const [a,b]=track[i-1],[x,y]=track[i],n=Math.ceil(Math.hypot(x-a,y-b)/.025);
   for(let j=0;j<=n;j++)assert.equal(blocked([a+(x-a)*j/n,b+(y-b)*j/n]),false);
  }
 }
 assert.equal(blocked([-5.65,.24]),false);
 assert.equal(blocked([-5.65,.06]),true);
});
