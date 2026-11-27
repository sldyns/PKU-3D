'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=path.join(__dirname,'../src'),c=vm.createContext({YY:{},Float32Array,Set,Map,Math});
for(const f of ['data','math','geometry','footprints','visibility','shaoyuan-east-portico'])vm.runInContext(fs.readFileSync(path.join(src,f+'.js'),'utf8'),c,{filename:f});
const {ShaoyuanEastPortico:P,Geo:G,M}=c.YY, parts=new Map();
P.emit({add:(k,g,m)=>parts.set(k,{g,m})});
const part=n=>parts.get('shaoyuan125-south-'+n),near=(a,b,tol=7e-5)=>assert.ok(Math.abs(a-b)<tol,`${a} differs from ${b}`);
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
 const key='shaoyuan7-125-fretwork',frame=part('landing').m,old=M.transform([-320.2,0,324],[1,1,1],Math.PI/2),r=new Float32Array(56);
 for(const [i,x] of [[0,-5.8],[28,5.8]]){
  r.set(M.multiply(old,M.transform([x,0,3.05])),i);r[i+21]=125;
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
 assert.equal(height(f,-6,-10.2),-Infinity);assert.equal(P.collision('shaoyuan125-south-landing'),'solid');
});
test('the glass and its frame let a visitor turn from all three driveway tracks, then stop at the doors',()=>{
 vm.runInContext(fs.readFileSync(path.join(src,'campus-terrain.js'),'utf8'),c);
 const T=c.YY.CampusTerrain,walls=[];
 for(const [key,{g,m}] of parts){
  if(P.collision(key)!=='wall')continue;
  for(let i=0;i<g.v.length;i+=8)walls.push(...M.apply(m,[...g.v.slice(i,i+3),1]).slice(0,3));
 }
 T.registerDecks({obstacles:walls});
 // Use the maintained terrain triangle/body intersection with the same radius
 // and foot-to-eye interval as WalkNetwork. All samples here are on the landing.
 const blocked=([x,z])=>T.wallHits(...P.world([x,z]),.475+.23,.475+1.68,.22);
 for(const f of [.18,.5,.8]){
  const z=-2.18+3.3*f;
  const track=[[-8,z],[-7.72,z+(f>.6?0:.15)],[-7.28,Math.max(-.67,z+.34)],[-6.83,.07],[-6.1,.72],[-5.65,-9.05]];
  for(let i=1;i<track.length;i++){
   const [a,b]=track[i-1],[x,y]=track[i],n=Math.ceil(Math.hypot(x-a,y-b)/.025);
   for(let j=0;j<=n;j++)assert.equal(blocked([a+(x-a)*j/n,b+(y-b)*j/n]),false);
  }
 }
 assert.equal(blocked([-5.65,-9.15]),false);
 assert.equal(blocked([-5.65,-9.52]),true);
});
test('the numbered porch is on the straight five-window range, with its north end screen outside the raised fascia',()=>{
 const screen=P.world([0,3.1]);near(screen[0],-314.83,.08);near(screen[1],297.53,.08);
 assert.ok(Math.hypot(screen[0]+317.1,screen[1]-324)>26);
 const old=M.transform([-320.2,0,324],[1,1,1],Math.PI/2);
 const make=(u,y,v,w,h,d,mat)=>{
  const r=new Float32Array(28);r.set(M.multiply(old,M.transform([u,y,v],[w,h,d])));r[20]=mat;r[21]=125;return r;
 };
 const edge=make(0,4.8,1.8,18.5,.4,4.1,29),cap=make(0,5.03,1.8,18.8,.1,4.3,29);
 for(const r of [edge,cap])assert.equal(P.fitRow('box',r,0),true);
 near(edge[13]-edge[5]/2,4.14);near(cap[13]+cap[5]/2,4.83);
 const roofHalf=Math.hypot(cap[0],cap[2])/(2*P.scale);
 const roofCentre=P.local([cap[12],cap[14]])[0];
 assert.ok(roofCentre+roofHalf>5.48&&roofCentre+roofHalf<5.75);
 for(const x of [-8,-3.6,3.6,8]){
  const r=make(x,2.3,3.1,.58,4.6,.65,24);assert.ok(P.fitRow('box',r,0));assert.ok(P.isPier('box',r,0));
  near(r[13]-r[5]/2,0);near(r[13]+r[5]/2,edge[13]-edge[5]/2);
 }
 for(let i=0;i<4;i++){
  const r=make(0,.08+i*.105,5.02-i*.37,17,.16,1,10);assert.equal(P.isTread(r,0),i);
  P.fitRow('box',r,0);assert.equal(P.isTread(r,0),i);
 }
 const oldWall=c.YY.Footprints.walls(c.YY.CAMPUS.features.find(f=>f.properties.pickId===125).geometry,.25,12.2);
 const rr=new Float32Array(28);rr.set(M.identity());rr[21]=125;
 assert.deepEqual(P.fit('shaoyuan125-entry164-cut-1',rr,G.box()).geometry.v,oldWall.v);
 const court=new Map();P.emitCourt({add:(k,g)=>court.set(k,g)});
 const paving=court.get('site-walk-shaoyuan-paving');
 for(const [u,v] of [[-22,6],[-7,7],[10.2,10]]){
  const q=P.world([u,v]);assert.ok(Number.isFinite(height(paving,...q)),[u,v].join(','));
  assert.ok(P.forecourtHeight(u,v)!==null);
 }
 for(const u of [-14,0,16]){assert.equal(height(paving,...P.world([u,9])),-Infinity);assert.equal(P.forecourtHeight(u,9),null);}
});
test('the rooftop name reuses both atlas halves at equal stroke scale, with both character feet on the roof',()=>{
 const r=new Float32Array(28);r.set(M.transform([-322.50,13.95,324],[4.71579,1.178947,1],Math.PI/2));
 r[20]=8;r[21]=125;r.set([.125,.65625,.125,.03125],24);
 assert.ok(P.fitRow('plane',r,0));
 let second=null;P.emit({add:(key,g,m,color,meta,uv)=>{if(key==='shaoyuan125-range-roof-yuan')second={m,meta,uv};}});
 assert.ok(second);near(r[24]+r[26],second.uv[0]);near(r[26],second.uv[2]);near(second.uv[0]+second.uv[2],.25);
 near(Math.hypot(r[0],r[2]),5.94);near(r[5],2.97);near(second.m[5],r[5]);
 near(Math.hypot(r[12]-second.m[12],r[14]-second.m[14]),7.27);
 // Lower ink bounds measured on the first image relative to the original
 // centre. The 2.4x uniform glyph scale preserves their outlines.
 near(r[13]+2.4*(15.0883-15.41),14.78,.04);
 near(second.m[13]+2.4*(15.0906-15.41),14.78,.04);
});
test('the four front treads share the rise from the new forecourt and leave a paved lane in front of the flower bed',()=>{
 const T=c.YY.CampusTerrain,grid=JSON.parse(fs.readFileSync(path.join(src,'../data/campus-relief.json')));
 T.configure(grid);
 const old=M.transform([-320.2,0,324],[1,1,1],Math.PI/2),tops=[];
 for(let k=0;k<4;k++){
  const r=new Float32Array(28);r.set(M.multiply(old,M.transform([0,.08+k*.105,5.02-k*.37],[17,.16,1])));r[20]=10;r[21]=125;
  assert.ok(P.fitRow('box',r,0));tops.push(r[13]+r[5]/2+T.objectHeight(125,r[12],r[14]));
  near(P.local([r[12],r[14]])[1],4.22-k*.37);
 }
 const toe=P.world([0,4.73]),bed=T.height(...toe)+.04,top=T.objectHeight(125,...toe)+.475,rise=(top-bed)/4;
 near(tops[3],top);assert.ok(rise>.13&&rise<.17);
 for(let k=0;k<4;k++)near(tops[k],bed+rise*(k+1));
 for(const u of [-6.2,-5.65,-4.0]){
  for(const v of [4.98,5.25,5.56])assert.notEqual(P.forecourtHeight(u,v),null);
 }
});
