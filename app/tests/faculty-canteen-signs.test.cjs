'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const vm=require('node:vm'),test=require('node:test');
const ctx=vm.createContext({YY:{},Float32Array});
for(const file of ['math','geometry','faculty-canteen-signs']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',file+'.js'),'utf8'),ctx);
}
const {M,Geo:G,FacultyCanteenSigns:S}=ctx.YY,parts=[];
S.emit({add:(key,g,m,colour,meta)=>parts.push({key,g,m,colour,meta})});
const close=(a,b)=>assert.ok(Math.abs(a-b)<.0001,`${a} differs from ${b}`);
function extent(g,axis){
 const values=g.v.filter((_,i)=>i%8===axis);
 return [Math.min(...values),Math.max(...values)];
}
test('the Faculty House English runs down the left of the eight photo-traced characters on the west wall',()=>{
 const item=parts.find(p=>p.key==='faculty405-west-english');
 assert.equal(item.key,'faculty405-west-english');
 const rightSideOfEnglish=extent(item.g,0)[1],ys=extent(item.g,1),ds=extent(item.g,2);
 assert.ok(rightSideOfEnglish<-.25);
 close(ys[0],4.24-4.33/2);close(ys[1],4.24+4.33/2);
 close(ds[0],.297);close(ds[1],.34); // Carrier's western face is at local .295.
 assert.ok(item.m[8]<-.999);close(item.m[12],199.55);close(item.m[14],-102);
 const cn=parts.find(p=>p.key==='faculty405-west-chinese');
 assert.ok(rightSideOfEnglish<extent(cn.g,0)[0]);assert.deepEqual(extent(cn.g,1),ys);
 assert.equal(cn.g.v.some((v,i)=>i%8===5&&v>.999),true);
});
test('Shaoyuan five-letter fascia faces east from the protruding short bay south of the hotel screen',()=>{
 const item=parts.find(p=>p.key==='shaoyuan125-restaurant-silver-name'),r=item.m;
 close(r[12],(-319.103-318.701)/2);close(r[14],(318.514+326.863)/2);
 assert.ok(r[8]>.998&&r[10]<0&&r[14]-297.53>24);
 const inv=M.inverse(r),panels=parts.filter(p=>p.key==='shaoyuan125-restaurant-joinery')
  .map(p=>({...p,local:M.multiply(inv,p.m)}));
 const back=panels.find(p=>p.colour==='#423037').local;
 const [left,right]=extent(item.g,0),[bottom,top]=extent(item.g,1),[d,f]=extent(item.g,2);
 assert.ok(left>back[12]-back[0]/2&&right<back[12]+back[0]/2);
 assert.ok(bottom>back[13]-back[5]/2&&top<back[13]+back[5]/2);
 close(d-(back[14]+back[10]/2),.002);
 assert.ok(f>d&&panels.filter(p=>p.colour==='#764e46').every(p=>p.local[13]>top));
 assert.equal(panels.filter(p=>p.meta[0]===28).length,4);
});
test('only the generic windows on the restaurant entrance bay are removed and neighboring row bounds stay paired',()=>{
 const face=parts.find(p=>p.key==='shaoyuan125-restaurant-silver-name').m;
 function row(u,y,n,s,id=125,mat=29){
  return [...M.multiply(face,M.transform([u,y,n],s)),1,1,1,1,mat,id,0,0,0,0,1,1];
 }
 const removed=row(0,2.502,.15,[4.7,2.25,.03],125,28);
 const a=row(4.2,2.502,.15,[4.7,2.25,.03],125,28),b=row(0,2.502,.15,[4.7,2.25,.03],124,28);
 const c=row(0,2.502,.33,[4.7,2.25,.03],125,28),d=row(0,2.502,.15,[.10,2.25,.06]);
 const r=new Float32Array([a,removed,b,c,d].flat()),sp=Float32Array.from({length:25},(_,i)=>i);
 const fit=S.fit('box',r,sp,G.box());
 assert.equal(fit.count,4);assert.deepEqual([...fit.data],Array.from(new Float32Array([...a,...b,...c,...d])));
 assert.deepEqual([...fit.spatial],[...sp.slice(0,5),...sp.slice(10)]);
 assert.equal(S.fit('box',fit.data,fit.spatial,G.box()),null);
});

test('the eight Faculty House atlas cells are replaced without disturbing any other lettering',()=>{
 function row(u,v,owner){
  return [...M.transform([199.22,4,-101.9934]),1,1,1,1,8,owner,0,0,u,v,.125,.03125];
 }
 const legacy=Array.from({length:8},(_,j)=>row(((j+4)%8)*.125,j<4?.375:.34375,405));
 const other=row(.25,.375,405),neighbour=row(.5,.375,406);
 const rows=new Float32Array([...legacy,other,neighbour].flat()),bounds=new Float32Array(10*5);
 const result=S.fit('plane',rows,bounds,G.plane());
 assert.equal(result.count,2);
 assert.deepEqual([...result.data],[...new Float32Array([...other,...neighbour])]);
 assert.equal(S.fit('plane',result.data,result.spatial,G.plane()),null);
});
