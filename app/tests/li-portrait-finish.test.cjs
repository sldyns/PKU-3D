const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=path.join(__dirname,'..'),Y={CAMPUS:require('../data/campus.json'),Builder:class{},Heritage31:{render(){}},Landscape42:{elevation:()=>0}};
const ctx=vm.createContext({YY:Y,Float32Array});
for(const name of ['math','geometry','visibility'])vm.runInContext(fs.readFileSync(path.join(app,'src',name+'.js'),'utf8'),ctx);
const meshes={};
Y.Builder.prototype.liDazhao33=function(){};
Y.Builder.prototype.geo=(key,make)=>make();
Y.Builder.prototype.mesh=function(k,g,x,y,z,sx,sy,sz,col,mat){
 const rows=new Float32Array(28);rows.set(Y.M.transform([x,y+.12,z],[sx,sy,sz]));rows.set(Y.M.color(col),16);rows.set([1,mat,1111],19);
 meshes[k]={g,rows};
};
for(const name of ['building1111-portrait318','li-portrait-finish'])vm.runInContext(fs.readFileSync(path.join(app,'src',name+'.js'),'utf8'),ctx);
new Y.Builder().liDazhao33();
const P=Y.LiPortraitFinish,emitted={};
P.emit({add:(key,g,m,col,meta)=>{emitted[key]={g,m,col,meta};}});
function extent(v,m){
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<v.length;i+=8){
  const p=Y.M.apply(m,[v[i],v[i+1],v[i+2],1]);for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],p[j]);hi[j]=Math.max(hi[j],p[j]);}
 }
 return {lo,hi};
}
const close=(a,b)=>assert(Math.abs(a-b)<.00001,`${a} vs ${b}`);
test('the photographed shoulder tips and crown meet published 1.20 by 1.16 m bronze dimensions',()=>{
 let minY=Infinity,maxY=-Infinity,width=0,old=0,now=0;
 for(const [key,{rows,g}] of Object.entries(meshes)){
  assert(P.handles(key));
  const result=P.fit(key,rows,Y.Visibility.prepare(rows,g),g);
  assert(result);assert.equal(result.count,1);assert.equal(result.data[21],1111);
  assert.equal(P.fit(key,result.data,result.spatial,result.geometry),null);
  const b=extent(result.geometry.v,result.data);minY=Math.min(minY,b.lo[1]);maxY=Math.max(maxY,b.hi[1]);width=Math.max(width,b.hi[0]-b.lo[0]);
  old+=g.v.length/24;now+=result.geometry.v.length/24;
  assert(result.geometry.v.every(Number.isFinite));
 }
 close(minY,2.519);close(maxY-minY,1.16);close(width,1.20);
 assert(now+Object.values(emitted).reduce((n,t)=>n+t.g.v.length/24,0)<old);
});
function box(h,y,id){const row=new Float32Array(28);row.set(Y.M.transform([0,y+(id===1111?.12:0),0],[1,h,1]));row[20]=10;row[21]=id;return row;}
test('only the four existing Li pedestal rows are considered and its measured seat starts above the terrace',()=>{
 const g=Y.Geo.box(),keep=box(1.4,1.07,1112),rows=Float32Array.from([...keep,...box(.2,.10,1111),...box(.18,.29,1111),...box(1.4,1.07,1111),...box(.14,1.83,1111)]);
 const bounds=Y.Visibility.prepare(rows,g),fit=P.fit('box',rows,bounds,g);
 assert.deepEqual(fit.data.slice(0,56),rows.slice(0,56));assert.deepEqual(fit.spatial.slice(0,10),bounds.slice(0,10));
 const foot=extent(g.v,fit.data.subarray(56)),top=extent(g.v,fit.data.subarray(112));const tread=extent(g.v,fit.data.subarray(28));close(tread.hi[1]-foot.lo[1],.001);close(foot.lo[1],.319);close(top.hi[1]-foot.lo[1],2.2);
 assert.equal(P.fit('box',fit.data,fit.spatial,fit.geometry),null);
});
test('only the three-character atlas plane is retired and real gilded letters and wire glasses are native selectable geometry',()=>{
 const g=Y.Geo.box(),rows=Float32Array.from([...box(1,0,11),...box(1,0,1111)]);rows[48]=8;
 const fit=P.fit('plane',rows,Y.Visibility.prepare(rows,g),g);assert.deepEqual(fit.data,rows.subarray(0,28));assert.equal(P.fit('plane',fit.data,fit.spatial,g),null);
 const ink=emitted['li1111-gilded-dedication'];
 assert.equal(ink.meta[0],29);
 const z=extent(ink.g.v,Y.M.identity());assert(z.lo[2]<=.48&&z.hi[2]>.48&&z.hi[2]-.48<.003);
 for(const part of Object.values(emitted)){assert.equal(part.meta[1],1111);assert(part.g.v.every(Number.isFinite));assert(part.g.v.length>24);}
 assert.equal(P.handles('site-walk-li1111-court'),false);
});

test('cast eye slits are narrower than the previous almond and the mouth and nose are sculpted into the retained face',()=>{
 const g=meshes['li318-eye-volume-1'];
 const r=P.fit('li318-eye-volume-1',g.rows,Y.Visibility.prepare(g.rows,g.g),g.g);
 const eye=extent(r.geometry.v,Y.M.identity()),old=extent(g.g.v,Y.M.identity());
 const ratio=(eye.hi[1]-eye.lo[1])/(old.hi[1]-old.lo[1]);
 assert(ratio>.60&&ratio<.68);
 const h=meshes['li318-portrait-continuous'],f=P.fit('li318-portrait-continuous',h.rows,Y.Visibility.prepare(h.rows,h.g),h.g);
 function near(v,x,y){
  let best=Infinity,z=0;for(let i=0;i<v.length;i+=8){
   if(v[i+2]<.015)continue;
   const dist=(v[i]-x)**2+(v[i+1]-y)**2;if(dist<best){best=dist;z=v[i+2];}
  }return z;
 }
 for(const [x,y,sign] of [[.123,.901,1],[.078,1.016,1],[.072,.977,-1],[0,.753,1],[0,.774,-1]]){
  assert(sign*(near(f.geometry.v,x,y)-near(h.g.v,x,y))>.002);
 }
});

test('separately emitted wire rims surround both inherited eyes in the heritage and landscape coordinate systems',()=>{
 const frame=emitted['li1111-cast-spectacles'],{centre,rotation}=Y.CAMPUS.features.find(q=>q.properties.pickId===1111).properties;
 const local=Y.M.multiply(Y.M.inverse(Y.M.transform([centre[0],0,centre[1]],[1,1,1],rotation)),frame.m);
 const rim=extent(frame.g.v,local);
 for(const key of ['li318-eye-volume--1','li318-eye-volume-1']){
  const {g,rows}=meshes[key],fit=P.fit(key,rows,Y.Visibility.prepare(rows,g),g),eye=extent(fit.geometry.v,fit.data);
  const y=(eye.lo[1]+eye.hi[1])/2;
  assert(rim.lo[1]<y-.02&&rim.hi[1]>y+.015);
  assert(Math.abs((rim.lo[1]+rim.hi[1])/2-y)<.020);
 }
});
