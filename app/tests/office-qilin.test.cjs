'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
function model(){
 const c=vm.createContext({YY:{},atob});
 for(const n of ['math','geometry','office-qilin-carving','office-qilin-finish']){
  vm.runInContext(fs.readFileSync(path.join(app,'src',n+'.js'),'utf8'),c);
 }
 return c.YY;
}
test('office qilin flank the danchi at the measured interval with west-facing hooves and turned heads',()=>{
 const Y=model(),parts=[];
 Y.OfficeQilinFinish.emit({add(key,g,m,col,p){parts.push({key,g,m,p,col});}});
 assert.equal(parts.length,6);
 const [baseN,reliefN,n,baseS,reliefS,s]=parts,dist=Math.hypot(n.m[12]-s.m[12],n.m[14]-s.m[14]);
 assert.ok(dist>17.09&&dist<17.12);
 assert.equal(baseN.g,baseS.g);assert.notDeepEqual(reliefN.g.v,reliefS.g.v);
 for(const row of parts){assert.equal(row.p[1],105);assert.equal(row.p[0],22);assert.equal(row.m[13],0);assert.ok(row.m[8]<-.999);}
 function bounds(g,axis,ylo=-Infinity){
  let lo=Infinity,hi=-Infinity;
  for(let i=0;i<g.v.length;i+=8)if(g.v[i+1]>ylo){lo=Math.min(lo,g.v[i+axis]);hi=Math.max(hi,g.v[i+axis]);}
  return [lo,hi];
 }
 assert.equal(bounds(baseN.g,1)[1],.98);
 const y=bounds(n.g,1);assert.ok(y[0]>=.94&&y[0]<1.02&&y[1]>2.68&&y[1]<2.75);
 const a=bounds(n.g,0,2.45),b=bounds(s.g,0,2.45);assert.ok(a[0]+a[1]>0&&b[0]+b[1]<0);
 assert.equal(baseN.col,reliefN.col);assert.equal(baseS.col,reliefS.col);
 assert.equal(n.col,'#bfc2c0');assert.equal(s.col,'#c4c2bb');
 for(const base of [baseN,reliefN,baseS,reliefS]){
  for(let i=7;i<base.g.v.length;i+=8)assert.notEqual(base.g.v[i],-105);
 }
 const decorations=[];
 for(const {g} of [n,s]){
  assert.ok(g.v.length/24<=55000&&g.v.every(Number.isFinite));
  const deep=[],exposed=[],prep=[],toe=[[],[]];
  for(let i=0;i<g.v.length;i+=8){
   const [x,y,z,nx,ny,nz,light,mark]=g.v.slice(i,i+8),h=y-.98;
   assert.equal(mark,-105);assert.ok(light>=0&&light<=1);
   assert.ok(Math.abs(Math.hypot(nx,ny,nz)-1)<1e-5);
   if(h>1&&h<1.12&&z>.50&&ny<-.35)deep.push(light);
   if(h>1.44&&ny>.5)exposed.push(light);
   if(Math.abs(x)<.166&&z>.61&&h<.19)prep.push([x,h,z]);
   if(h<.025&&Math.abs(x)>.18&&Math.abs(x)<.44&&z>.38)toe[x<0?0:1].push(z);
  }
  const median=xs=>xs.sort((a,b)=>a-b)[Math.floor(xs.length/2)];
  assert.ok(deep.length>80&&exposed.length>100);
  assert.ok(median(deep)<.65&&median(exposed)>.92);
  for(const half of toe){assert.ok(half.length>30);assert.ok(median(half)<.665);}
  const top=prep.reduce((a,b)=>b[1]>a[1]?b:a);
  assert.ok(top[1]>.168&&top[1]<.180&&Math.abs(top[2]-.757)<.015);
  assert.ok(prep.some(q=>q[1]<0)&&prep.some(q=>q[1]>.13));
  decorations.push(prep.filter(q=>q[1]>.029&&q[1]<.046&&q[2]>.79).map(q=>q[2]));
 }
 assert.notDeepEqual(decorations[0],decorations[1]);
});
test('legacy removal is restricted to the old pair and leaves neighbouring instance rows bit-exact',()=>{
 const Y=model(),geometry={},key='v30-box',rows=new Float32Array(8*28),sp=new Float32Array(8*5);
 for(let i=0;i<8;i++){
  const k=i*28;rows[k]=i;rows[k+12]=i%2?-317.497:-317.927;rows[k+14]=i%2?-132.869:-160.622;
  rows.set([178/255,181/255,168/255],k+16);rows[k+20]=10;rows[k+21]=105;sp[i*5]=i;
 }
 rows[21]=54;rows[7*28+12]+=7;
 const fit=Y.OfficeQilinFinish.fit(key,rows,sp,geometry);
 assert.equal(fit.count,2);assert.equal(fit.geometry,geometry);
 assert.deepEqual(Array.from(fit.data),[...rows.slice(0,28),...rows.slice(-28)]);
 assert.deepEqual(Array.from(fit.spatial),[...sp.slice(0,5),...sp.slice(-5)]);
 assert.equal(Y.OfficeQilinFinish.fit(key,fit.data,fit.spatial,geometry),null);
 assert.equal(Y.OfficeQilinFinish.handles('010-forecourt-lion-core'),false);
});
