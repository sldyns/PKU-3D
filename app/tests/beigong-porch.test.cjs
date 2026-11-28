'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const scope=vm.createContext({YY:{},Float32Array});
for(const name of ['math','geometry','visibility','beigong-porch']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'),scope);
}
const Y=scope.YY,porch=Y.BeigongPorch,cube=Y.Geo.box(),O=[-313.46021,-146.81154];
const U=[.015488,.999880],V=[-.999880,.015488],lift=.82;
function sourceRow(u,y,v,w,h,d,owner=105){
 return Float32Array.from([U[0]*w,0,U[1]*w,0,0,h,0,0,V[0]*d,0,V[1]*d,0,
  O[0]+u*U[0]+v*V[0],y,O[1]+u*U[1]+v*V[1],1,.6,.6,.6,1,20,owner,0,1.05,0,0,1,1]);
}
const fit=(key,row)=>porch.fit(key,row,Y.Visibility.prepare(row,cube),cube);
const near=(a,b)=>assert.ok(Math.abs(a-b)<.001,`${a} differs from ${b}`);
function along(row,axis){return (row[12]-O[0])*axis[0]+(row[14]-O[1])*axis[1];}
test('the site pass fits both west porch posts below the rigid relief lift',()=>{
 for(const side of [-1,1]){
  const row=sourceRow(side*3.754,1.74279,1.412,.20475,4.84,.15036),result=fit('v30-cyl16_1',row);
  assert.ok(result);
  const m=result.data;
  near(along(m,U),side*1.58);near(along(m,V),.55);
  near(Math.hypot(m[0],m[2]),.15);near(Math.hypot(m[8],m[10]),.15);
  near(m[13]+lift,2.59765);near(m[13]+lift+m[5],5.97765);
  assert.equal(fit('v30-cyl16_1',m),null);
 }
 const other=sourceRow(3.754,1.74279,1.412,.20475,4.84,.15036,104);
 assert.equal(fit('v30-cyl16_1',other),null);
 const main=sourceRow(2.97,1.74279,-.075,.279,10.26,.205);
 assert.equal(fit('v30-cyl16_1',main),null);
});
test('the whole closed door meets its sill and the old wall aperture stays filled',()=>{
 const row=sourceRow(0,1.74279,0,1.13756,.99589,.8354);
 for(const layer of ['frame','panels','lattice','glass','relief','hardware','floor','return']){
  const key='office105-entry163-'+layer,m=fit(key,row).data;
  near(Math.hypot(m[0],m[2])*3.2,2.67);
  near(m[13]+lift+.035*m[5],2.59765);
  near(m[13]+lift+4.1*m[5],5.59765);
  near(along(m,V),0);assert.equal(fit(key,m),null);
 }
 const threshold=sourceRow(0,1.6981,.0835,5.688,.159,.393);
 const sill=fit('v30-box',threshold).data;
 near(Math.hypot(sill[0],sill[2]),3.72);near(sill[13]+sill[5]/2+lift,2.598);
 const emitted=new Map();porch.emit({add:(k,g,m,c,p)=>emitted.set(k,{g,m,p})});
 const {g,m,p}=emitted.get('beigong105-porch-infill');
 assert.equal(p[1],105);near(m[13]+lift,0);
 const points=[];for(let i=0;i<g.v.length;i+=8)points.push(g.v.slice(i,i+3));
 assert.equal(points.length,18);
 for(const pt of points){near(pt[2],-.39265);assert.ok(Math.abs(pt[0])>=1.335-1e-6||pt[1]>=5.59765-1e-6);}
 let area=0;
 for(let i=0;i<points.length;i+=3){
  const [a,b,c]=points.slice(i,i+3);
  area+=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/2;
 }
 near(area,3.6402*(6.646-2.59765)-2.67*3);
});
