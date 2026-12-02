const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const ctx=vm.createContext({YY:{}});
for(const name of ['math','geometry','footprints','visibility','academic-facade-inscriptions','lau-hing-west-inscription']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'),ctx);
}
const records=new Map(),model=ctx.YY.AcademicFacadeInscriptions;
model.emit({add(key,mesh,matrix,color,meta){assert.ok(!records.has(key));records.set(key,{mesh,matrix,color,meta});}});
test('the two west door inscriptions carry the photographed two lines on their own stone fascia',()=>{
 const wording=[['对外汉语学院','SCHOOL OF CHINESE AS A SECOND LANGUAGE'],['新闻与传播学院','SCHOOL OF JOURNALISM & COMMUNICATION']];
 for(const [i,f] of model.facades.entries()){
  assert.equal(f.cn,wording[i][0]);assert.equal(f.en,wording[i][1]);
  const name='academic-entrance-'+f.key+'-',cn=records.get(name+'title'),en=records.get(name+'subline'),board=records.get(name+'fascia');
  assert.ok(board&&cn&&en);let lowest=Infinity,highest=-Infinity;
  for(const [row,language] of [[cn,'cn'],[en,'en']]){
   assert.equal(row.meta[1],f.owner);assert.equal(board.meta[1],f.owner);assert.ok(row.matrix[8]<-.99);
   for(let j=0;j<row.mesh.v.length;j+=8){
    const [x,y,z,nx,ny,nz]=row.mesh.v.slice(j,j+6);
    assert.ok(Math.abs(x)<f.width/2&&Math.abs(y)<f.height/2);assert.ok(z>0&&z<.01);
    assert.ok(Math.abs(nx)+Math.abs(ny)<1e-7&&nz>.99);
    if(language==='cn')lowest=Math.min(lowest,y);else highest=Math.max(highest,y);
   }
  }
  assert.ok(lowest>highest,'the small English row must clear the Chinese brushwork');
 }
});
test('the end-wall name and turned English line project from the southwest wing only',()=>{
 const r=records.get('academic-entrance-meng-endwall');assert.equal(r.meta[1],136);assert.equal(records.size,12);
 assert.ok(r.matrix[12]>139&&r.matrix[12]<140&&r.matrix[14]>725&&r.matrix[14]<727);
 const v=r.mesh.v;let top=0,left=false,right=false;
 for(let i=0;i<v.length;i+=8){assert.ok(v.slice(i,i+8).every(Number.isFinite));top=Math.max(top,v[i+2]);if(v[i]<-.28)left=true;if(v[i]>.12)right=true;}
 assert.ok(top>.02&&top<.05&&left&&right);
});
test('only the high southwest accent is refitted clear of the two vertical names',()=>{
 const {M,Geo,Visibility}=ctx.YY,f=model.facades[1],angle=f.angle,c=Math.cos(angle),s=Math.sin(angle);
 const before=new Float32Array(56),v=56.052+14.909/2+5.5,u=1.176;
 for(const [i,y] of [[0,11.08],[28,4.68]]){
  before.set(M.transform([f.origin[0]+u*c+v*s,y,f.origin[1]-u*s+v*c],[.18,.16,1.5],angle),i);
  before[i+21]=136;
 }
 const geometry=Geo.box(),spatial=Visibility.prepare(before,geometry),fit=model.fit(model.trimKey,before,spatial,geometry);
 assert.ok(fit);assert.deepEqual(Array.from(fit.data.slice(28)),Array.from(before.slice(28)));assert.equal(fit.count,2);
 const right=(fit.data[12]-f.origin[0])*s+(fit.data[14]-f.origin[1])*c+Math.hypot(fit.data[8],fit.data[10])/2;
 assert.ok(right<69);assert.ok(69.89-.91/2-right>.45);assert.equal(model.fit(model.trimKey,fit.data,fit.spatial,geometry),null);
});
test('Lau Hing has one west-facing donor name and removes only the two old atlas placements',()=>{
 const west=ctx.YY.LauHingWestInscription,emitted=[];
 west.emit({add(key,g,m,c,p){emitted.push({key,g,m});assert.equal(p[1],91);}});
 const [name]=emitted.filter(r=>r.key.endsWith('bilingual-name'));
 assert.equal(emitted.length,6);assert.equal(name.m[12].toFixed(2),'300.70');assert.ok(name.m[8]<-.999);
 const v=name.g.v;
 for(let i=0;i<v.length;i+=8){
  assert.ok(v[i]>-5.1&&v[i]<-1.6&&v[i+1]>10&&v[i+1]<11.2&&v[i+2]>.10);
  assert.ok(v[i+5]>.99);
 }
 const rows=new Float32Array(84),spatial=new Float32Array(15);
 for(let i=0;i<84;i+=28){rows[i+12]=327.54547;rows[i+14]=479.38229;rows[i+20]=8;rows[i+21]=91;}
 rows[28+21]=92;rows[56+12]+=3;
 const fit=west.fit('v30-plane',rows,spatial,{});assert.equal(fit.count,2);
 assert.deepEqual(Array.from(fit.data),Array.from(rows.slice(28)));
 assert.equal(west.fit('v30-plane',fit.data,fit.spatial,{}),null);
 assert.equal(west.fit('v30-clipped-91-teaching3-#ffffff|8|0',rows.subarray(0,28),spatial.subarray(0,5),{}).count,0);
});

test('Yingjie has six spaced silver characters projecting from the south entrance glass',()=>{
 const faces=[...records.values()].filter(r=>r.meta[1]===184);
 assert.equal(faces.length,1);
 const [{mesh,matrix,meta,color}]=faces;
 assert.equal(meta[0],29);
 assert.equal(color,'#d6d8dc');
 assert.ok(matrix[10]>.998&&matrix[8]>.05&&matrix[8]<.051);
 assert.ok(Math.abs(matrix[13]-4.04)<.001);
 const offset=(matrix[12]-322.7987)*matrix[8]+(matrix[14]-287.6693)*matrix[10];
 assert.ok(offset>.17&&offset<.21,'all strokes clear the frontmost glazing bar');
 const spans=[[-6.30,-5.24],[-3.95,-2.95],[-1.65,-.65],[.65,1.71],[2.95,4.01],[5.24,6.30]];
 const areas=Array(6).fill(0);
 for(let i=0;i<mesh.v.length;i+=24){
  const a=mesh.v.slice(i,i+3),b=mesh.v.slice(i+8,i+11),c=mesh.v.slice(i+16,i+19);
  const n=spans.findIndex(([lo,hi])=>[a,b,c].every(p=>p[0]>=lo&&p[0]<=hi));
  assert.ok(n>=0,'no signboard bridges the six silhouettes');
  for(const p of [a,b,c])assert.ok(Math.abs(p[1])<=.432&&p[2]>=0&&p[2]<.043);
  if(mesh.v[i+5]>.99)areas[n]+=Math.abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))/2;
 }
 assert.ok(areas.every(area=>area>.13&&area<.58),'each glyph has a filled front, with open glass around its strokes');
});
test('the legacy Yingjie sign is removed from the plane bucket independently of neighbouring labels',()=>{
 const rows=new Float32Array(5*28),bounds=Float32Array.from({length:25},(_,i)=>i+.5);
 for(const [i,owner,material,y,x] of [[0,25,8,6.11,322.8093],[1,184,8,6.11,322.8093],[2,184,8,5.20,322.8093],[3,184,28,6.11,322.8093],[4,184,8,6.11,320.8093]]){
  const at=i*28;rows[at+12]=x;rows[at+13]=y;rows[at+14]=287.879;rows[at+20]=material;rows[at+21]=owner;
 }
 assert.equal(model.handles('plane'),true);
 const fit=model.fit('plane',rows,bounds,{});
 assert.equal(fit.count,4);
 assert.deepEqual(Array.from(fit.data),[...rows.slice(0,28),...rows.slice(56)]);
 assert.deepEqual(Array.from(fit.spatial),[...bounds.slice(0,5),...bounds.slice(10)]);
 assert.equal(model.fit('plane',fit.data,fit.spatial,fit.geometry),null);
 assert.equal(model.fit('box',rows,bounds,{}),null);
});

test('Meng west inner brick piers fit the frontal photograph without shifting their centres or changing their depth',()=>{
 const {M,Geo,Visibility}=ctx.YY,f=model.facades[1],piers=model.mengPiers;
 const c=Math.cos(f.angle),s=Math.sin(f.angle),key='041-west-portico-box';
 const rows=[];
 for(const v of [-7.2,-3.6,3.6,7.2])for(const [span,h] of [[.78,7.6],[.86,1]]){
  const p=[f.origin[0]+6.61*c+(f.v+v)*s,h/2,f.origin[1]-6.61*s+(f.v+v)*c];
  rows.push(...M.transform(p,[span,h,span],f.angle),.5,.5,.5,1,24,136,0,0,0,0,1,1);
 }
 const source=new Float32Array(rows),geometry=Geo.box(),spatial=Visibility.prepare(source,geometry);
 const fitted=piers.fit(key,source,spatial,geometry),out=fitted.data;
 assert.equal(fitted.count,8);
 for(let j=0;j<8;j++){
  const i=j*28;
  if(j<2||j>5){assert.deepEqual(Array.from(out.subarray(i,i+28)),rows.slice(i,i+28).map(Math.fround));continue;}
  assert.deepEqual(Array.from(out.subarray(i,i+3)),Array.from(source.subarray(i,i+3)));
  assert.deepEqual([out[i+12],out[i+14],out[i+21]],[source[i+12],source[i+14],136]);
  assert.ok(Math.abs(Math.hypot(out[i+8],out[i+10])/7.2-.254)<.002);
  if(j%2){assert.ok(Math.abs(out[i+13]+out[i+5]/2-.52)<.0001);}else assert.equal(out[i+20],18);
 }
 assert.equal(piers.fit(key,out,fitted.spatial,geometry),null);
 assert.equal(piers.fit('041-west-portico-041-pier-lanterns-box',source,spatial,geometry),null);
 assert.ok(Math.abs(f.width-(7.2-1.82))<.03);
 assert.ok(Math.abs(f.y-f.height/2-3.34)<.001);
 const art=new Map();
 piers.emit({add(k,g,m,colour,meta){assert.equal(meta[1],136);assert(g.v.every(Number.isFinite));art.set(k,{g,m});}});
 assert.equal(art.size,7);
 for(const [tag,dx] of [['red',-3.64],['gold',-3.05],['orange',3.63]]){
  const base='academic-entrance-meng-pier-'+tag,b=art.get(base+'-board').m;
  const x=b[12]-f.origin[0],z=b[14]-f.origin[1];
  assert.ok(Math.abs(x*s+z*c-f.v-dx)<.001);
  assert.ok(Math.abs(x*c-z*s-(6.61-.39-.018))<.001);
  assert.ok(Math.abs(b[13]-b[5]/2-1)<.001&&Math.abs(b[13]+b[5]/2-3.02)<.001);
  assert(art.get(base+'-ink').g.v.length>2400);
 }
});
test('the west lintel returns behind the inner brick faces while the three exposed bays retain its original depth',()=>{
 const {M,Geo,Visibility}=ctx.YY,f=model.facades[1],key='041-west-portico-box',g=Geo.box();
 const c=Math.cos(f.angle),s=Math.sin(f.angle),u=6.61-.08;
 const centre=[f.origin[0]+u*c+f.v*s,3.52,f.origin[1]-u*s+f.v*c];
 const row=new Float32Array([...M.transform(centre,[.98,.36,18],f.angle),.8,.8,.8,1,24,136,0,0,0,0,1,1]);
 const fit=model.mengPiers.fit(key,row,Visibility.prepare(row,g),g),r=fit.data;
 assert.equal(fit.count,5);
 let edge=-9;
 for(let n=0;n<5;n++){
  const i=n*28,x=r[i+12]-centre[0],z=r[i+14]-centre[2],mid=x*s+z*c;
  const half=Math.hypot(r[i+8],r[i+10])/2,depth=Math.hypot(r[i],r[i+2]);
  assert.ok(Math.abs(mid-half-edge)<.001);edge=mid+half;
  assert.ok(Math.abs(depth-(n%2?.795:.98))<.001);
  const front=u+x*c-z*s-depth/2;
  assert.ok(Math.abs(front-(6.61-(n%2?.385:.57)))<.001);
 }
 assert.ok(Math.abs(edge-9)<.001);
 assert.equal(model.mengPiers.fit(key,r,fit.spatial,g),null);
});
