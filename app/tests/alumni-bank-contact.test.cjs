'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const make=require('../tools/alumni-bank-contact.cjs');
const owner=1131,prefix='alumnibridge1131-';
const site=make({CAMPUS:{features:[{properties:{pickId:251},geometry:{coordinates:[[-11.25,0],[11.25,0]]}}]}});
const original=x=>1.23-1.21*Math.max(0,Math.min(1,(Math.abs(x)-6.7)/4.55));
function row(id=owner,x=0,part=.54){
 const result=new Float32Array(28);
 result[0]=result[5]=result[10]=result[15]=1;
 result[12]=x;result[20]=10;result[21]=id;result[23]=part;
 return result;
}
function triangle(points){
 return {v:Float32Array.from(points.flatMap((p,j)=>[...p,0,1,0,j/2,1-j/2]))};
}
function deck(x){
 const g=triangle([[x,original(x),-1],[x,original(x),1],[x+.001,original(x+.001),0]]);
 return site.fitGeometry(prefix+'deck',()=>g,row()).v[1];
}
test('the photographed crown runs through the central bays and meets both original road joints',()=>{
 assert(Math.abs(deck(0)-original(0))<1e-6);
 const rise=deck(0)-deck(4.41);
 assert(rise>.09&&rise<.20);
 for(const direction of [-1,1]){
  let last=deck(0);
  for(let i=1;i<=225;i++){
   const x=direction*i/20,y=deck(x);
   assert(y<=last&&last-y<.014);
   assert(Math.abs(y-deck(-x))<1e-6);
   if(Math.abs(x)>10.69)assert(Math.abs(y-original(x))<1e-6);
   last=y;
  }
  // The former 14.9-degree corner at the inner end of each approach is gone.
  const x=direction*6.7;
  assert(Math.abs(deck(x-.02)-2*deck(x)+deck(x+.02))<.00002);
 }
});
test('the side vault and its ring descend together while unrelated instances and central stone stay fixed',()=>{
 const x=6.7*7.5/10.54,key=prefix+'arch-6.70001220703125';
 const src=triangle([[x,.69,0],[x+.2,.682,0],[x,original(x)-.22,1]]);
 const fitted=site.fitGeometry(key,()=>src,row()),shift=fitted.v[1]-src.v[1];
 assert(shift<-.1);
 assert(Math.abs(shift-(fitted.v[9]-src.v[9]))<1e-6);
 assert(Math.abs(fitted.v[17]-(deck(x)-.22))<1e-6);
 const rows=Float32Array.from([...row(8,x),...row(owner,x),...row(owner,0),...row(owner,x,.9)]),old=rows.slice();
 assert(site.fitRows('cyl8_1',rows));
 for(let i=0;i<rows.length;i++){
  if(i===28+13)assert(Math.abs(rows[i]-shift)<1e-6);
  else assert.equal(rows[i],old[i]);
 }
 const head=row(owner,x);
 assert(site.fitRows(prefix+'scroll-head',head));assert.deepEqual([...head.slice(4,7)],[0,1,0]);
 assert(Math.abs(head[13]-(deck(x)-original(x)))<1e-6);
 assert.equal(site.fitGeometry(key,()=>src,row(18)),null);
 assert.equal(site.fitGeometry('other-bridge-deck',()=>src,row()),null);
});
