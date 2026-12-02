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
  assert(sign*(near(f.geometry.v,x,y)-near(h.g.v,x,y))>.002, 'landmark '+x+','+y+' difference '+(near(f.geometry.v,x,y)-near(h.g.v,x,y)));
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

test('the cropped fringe has a visible frontal band and continues down both temples',()=>{
 const key='li318-swept-hair',{g,rows}=meshes[key];
 const hair=P.fit(key,rows,Y.Visibility.prepare(rows,g),g).geometry.v;
 let front=Infinity,left=Infinity,right=Infinity,top=-Infinity;
 for(let i=0;i<hair.length;i+=8){
  const [x,y,z]=hair.slice(i,i+3);
  if(z>.03&&Math.abs(x)<.013)front=Math.min(front,y);
  if(z>0&&z<.030&&x<0)left=Math.min(left,y);
  if(z>0&&z<.030&&x>0)right=Math.min(right,y);
  top=Math.max(top,y);
 }
 const chin=.626,band=(top-front)/(top-chin);
 assert(band>.115&&band<.16);
 assert(left<front-.085&&right<front-.085);
});

test('both moustache roots meet beneath the nose and taper to an upturned point',()=>{
 for(const side of [-1,1]){
  const key='li318-moustache-'+side,{g,rows}=meshes[key];
  const v=P.fit(key,rows,Y.Visibility.prepare(rows,g),g).geometry.v;
  function section(u){
   const target=.001+.15*u,ys=[];
   for(let i=0;i<v.length;i+=8)if(Math.abs(side*v[i]-target)<.0001)ys.push(v[i+1]);
   assert(ys.length);return [Math.min(...ys),Math.max(...ys)];
  }
  const root=section(0),full=section(6/28),curve=section(21/28),tip=section(1);
  assert(root[1]-root[0]>.010);
  assert(full[1]-full[0]>.040);
  assert(tip[1]-tip[0]<.0001);
  assert(tip[0]>(curve[0]+curve[1])/2+.007);
 }
});

test('the bridge, alae and closed lips have distinct side depths and the moustache margins return to skin',()=>{
 const {g,rows}=meshes['li318-portrait-continuous'];
 const head=P.fit('li318-portrait-continuous',rows,null,g).geometry.v;
 function depth(x,y){
  let z=-Infinity;
  for(let i=0;i<head.length;i+=24){
   const ax=head[i],ay=head[i+1],bx=head[i+8]-ax,by=head[i+9]-ay,cx=head[i+16]-ax,cy=head[i+17]-ay;
   const det=bx*cy-by*cx;
   if(Math.abs(det)<1e-12)continue;
   const u=((x-ax)*cy-(y-ay)*cx)/det,v=(bx*(y-ay)-by*(x-ax))/det;
   if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)z=Math.max(z,head[i+2]+u*(head[i+10]-head[i+2])+v*(head[i+18]-head[i+2]));
  }
  assert(Number.isFinite(z));return z;
 }
 assert(depth(0,.930)-depth(.034,.930)>.035);
 for(const side of [-1,1]){
  assert(depth(side*.049,.854)-depth(side*.066,.854)>.035);
  assert(depth(side*.049,.854)-depth(side*.049,.837)>.030);
 }
 const closure=depth(0,.775),upper=depth(0,.785),lower=depth(0,.765);
 assert(upper-closure>.008&&lower-closure>.009);
 assert(Math.abs(upper-lower)<.012);
 // Probe the two actual long edges at root, middle and curled tip. Their
 // ridge stands proud but each section seats back into the bronze face.
 for(const side of [-1,1]){
  const key='li318-moustache-'+side,m=meshes[key],v=P.fit(key,m.rows,null,m.g).geometry.v;
  for(const column of [2,7,14,21,27]){
   const ys=new Map(),x=side*(.001+.150*column/28);
   for(let i=0;i<v.length;i+=8)if(Math.abs(v[i]-x)<1e-6)ys.set(v[i+1],v[i+2]);
   const ends=Array.from(ys.keys()).sort((a,b)=>a-b);
   for(const y of [ends[0],ends.at(-1)])assert(ys.get(y)-depth(x,y)<.001);
   const mid=ends[Math.floor(ends.length/2)];
   assert(ys.get(mid)-depth(x,mid)>0);
  }
 }
});

test('the memorial itinerary clears both stone steps and the west rail while retaining both mapped junctions',()=>{
 vm.runInContext(fs.readFileSync(path.join(app,'src/li-memorial-court.js'),'utf8'),ctx);
 const court=Y.LiMemorialWalk,way=Y.CAMPUS.features.find(f=>f.properties.id===court.source);
 const bust=Y.CAMPUS.features.find(f=>f.properties.pickId===1111).properties;
 const points=way.geometry.coordinates,c=Math.cos(bust.rotation),s=Math.sin(bust.rotation);
 const forward=court.passage({source:court.source,points});
 assert.equal(forward[0],points[0]);assert.equal(forward.at(-1),points.at(-1));
 const reverse=court.passage({source:court.source,points:[...points].reverse()});
 assert.deepEqual([...reverse].reverse(),[...forward]);assert.equal(court.passage({source:'unrelated',points}),null);
 for(let i=1;i<forward.length;i++){
  const a=forward[i-1],b=forward[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.04);
  for(let j=0;j<=n;j++){
   const [x,z]=a.map((v,k)=>v+(b[k]-v)*j/n-bust.centre[k]);
   const u=c*x-s*z,v=s*x+c*z;
   const stone=Math.hypot(Math.max(0,Math.abs(u)-1.81),Math.max(0,Math.abs(v)-1.72));
   const rail=Math.hypot(Math.max(0,-4.74-u,u+1.21),v-5.62);
   assert(Math.min(stone,rail)>court.guideWidth/2+.20);
  }
 }
});
