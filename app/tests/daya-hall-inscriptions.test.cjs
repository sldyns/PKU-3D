'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const ctx=vm.createContext({YY:{},Float32Array});
for(const n of ['math','geometry','footprints','visibility','daya-hall-inscriptions']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',n+'.js'),'utf8'),ctx,{filename:n});
}
const Y=ctx.YY,H=Y.DayaHallInscriptions;
const yaw=Math.PI-Math.atan2(.244,59.775);
const row=(scale,mat,id=55,uv=[0,0,1,1])=>[
 ...Y.M.transform([-355.556,5.46,-110.55],scale,yaw),.8,.8,.8,1,mat,id,0,0,...uv
];
const build=rows=>new Float32Array(rows.flat());
test('only Daya’s gilt dashes and old three-character texture are replaced',()=>{
 const geometry=Y.Geo.box(),k='016-daya-signs-box';
 const src=build([row([2.7,.64,.10],6),row([.35,3,.08],6),row([.105,.055,.025],9),
  row([.105,.055,.025],9,54),row([.18,.055,.025],9)]);
 const before=src.slice(),sp=Y.Visibility.prepare(src,geometry),fit=H.fit(k,src,sp,geometry);
 assert.equal(fit.count,4);assert.deepEqual(src,before);
 assert(Math.abs(Math.hypot(fit.data[0],fit.data[2])-2.06)<.00001);
 assert(Math.abs(fit.data[5]-.79)<.00001);assert(Math.abs(Math.hypot(fit.data[28],fit.data[30])-.45)<.00001);
 assert.deepEqual(fit.spatial,Y.Visibility.prepare(fit.data,geometry));assert.deepEqual(fit.data.slice(56),src.slice(84));
 assert.equal(H.fit(k,fit.data,fit.spatial,geometry),null);
 assert.equal(H.fit('box',src,sp,geometry),null);
 const planes=build([row([3,.758,1],8,55,[0,.78125,.125,.03125]),row([3,.758,1],8,55,[0,.5,.125,.03125])]);
 const pg=Y.Geo.plane(),pf=H.fit('016-daya-signs-plane',planes,Y.Visibility.prepare(planes,pg),pg);
 assert.equal(pf.count,1);assert.deepEqual(pf.data,planes.slice(28));
});
test('individual gilt forms lie within the north-facing black board boundaries',()=>{
 const items=[];H.emit({add(...args){items.push(args);}});assert.equal(items.length,1);
 const [,g,m,,meta]=items[0];assert.equal(meta[1],55);assert(m[10]<-.999&&m[0]<-.999);
 const vs=[[],[],[]];
 for(let i=0;i<g.v.length;i+=8){
  const [x,y,z]=g.v.slice(i,i+3);assert(g.v[i+5]>.9999);const board=x< -1.6?0:x>1.6?2:1;
  if(board===1){assert(Math.abs(x)<1.03&&Math.abs(y-4.49)<.395&&z>.24);}
  else{assert(Math.abs(Math.abs(x)-1.94)<.225&&Math.abs(y-2.41)<1.5&&z>.19);}
  vs[board].push([x,y]);
 }
 function occupied(values,key,tolerance){
  const spans=[];
  for(let i=0;i<values.length;i+=3){
   const t=values.slice(i,i+3).map(v=>v[key]);spans.push([Math.min(...t),Math.max(...t)]);
  }
  spans.sort((a,b)=>a[0]-b[0]);let right=-Infinity,count=0;
  for(const [lo,hi] of spans){if(lo>right+tolerance)count++;right=Math.max(right,hi);}
  return count;
 }
 assert.equal(occupied(vs[1],0,.05),3);assert.equal(occupied(vs[0],1,.018),9);assert.equal(occupied(vs[2],1,.018),9);
});
