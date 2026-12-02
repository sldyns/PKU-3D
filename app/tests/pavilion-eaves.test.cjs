'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),env=vm.createContext({YY:{},Float32Array,atob});
for(const name of ['data','math','geometry','visibility','models','footprints','architecture-adapter','architecture-v30','landscape-v42','pavilion-eaves']){
 vm.runInContext(fs.readFileSync(path.join(app,'src',name+'.js'),'utf8'),env);
}
const Y=env.YY,E=Y.PavilionEaves,parts=new Map();
E.emit({add:(key,mesh,m,color,props)=>parts.set(key.slice('pavilion390-eaves-'.length),{mesh,m,color,props})});
const near=(a,b)=>Math.abs(a-b)<.00002;
function row(w,h,mat=6,id=390){const a=new Float32Array(28);a.set(Y.M.transform([-296.3645,8,-330.4495],[w,h,w],.02));a[20]=mat;a[21]=id;return a;}
test('only the two broad oak slabs retract to the beam lines without moving their central ceilings',()=>{
 for(const [w,inside] of [[8.25,5.50],[6.55,4.15]]){
  const r=row(w,.25);assert(E.fitFrame('box',r,0));
  assert(near(Math.hypot(r[0],r[2]),inside)&&near(Math.hypot(r[8],r[10]),inside));
  assert(near(r[13],8)&&near(r[5],.25));assert(!E.fitFrame('box',r,0));
  for(const a of [row(w,.25,6,345),row(w,.25,2),row(w,.36)])assert(!E.fitFrame('box',a,0));
 }
});
test('each replacement spans only the overhang and closes against the exact perimeter of the original tiled roof',()=>{
 const tile=parts.get('tile').mesh.v,roof=Y.Geo.roof(.02).v;
 for(const [w,h,y,inside] of [[8.25,1.65,4.23,5.50],[6.55,2.04,5.69,4.15]]){
  const key='pavilion390-eave-seal-'+Math.fround(h),r=row(w,h,6);
  assert(E.handles(key));const v=E.fit(key,r).geometry.v;
  for(let j=0;j<v.length;j+=8){
   const rad=w*Math.max(Math.abs(v[j]),Math.abs(v[j+2]));
   assert(near(rad,inside/2)||near(rad,w/2-.060));
   if(near(rad,inside/2))assert(near(v[j+1]*h,-.335));
   const ny=v[j+4]/h;assert(ny/Math.hypot(v[j+3]/w,ny,v[j+5]/w)<-.91);
  }
  const surface=new Set();
  for(let i=0;i<tile.length;i+=8)surface.add([tile[i],tile[i+1],tile[i+2]].map(n=>Math.round(n*1e5)).join(','));
  for(let i=0;i<roof.length;i+=8){
   const [x,dy,z]=roof.slice(i,i+3);if(!near(Math.max(Math.abs(x),Math.abs(z)),.5))continue;
   assert(surface.has([x*w,dy*h+y,z*w].map(n=>Math.round(n*1e5)).join(',')));
  }
 }
 assert(!E.handles('roof0.02')&&!E.handles('pavilion390-square-column'));
});
test('the two eaves expose actual end grain, projected tile ends and dark rafter returns at walking height',()=>{
 assert.deepEqual([...parts.keys()],['fascia','tile','rafter','end']);
 for(const {mesh,m,props} of parts.values()){
  assert.equal(props[1],390);assert(near(m[13],3.65));assert(mesh.v.every(Number.isFinite));
  for(let i=0;i<mesh.v.length;i+=24){
   const [a,b,c]=[0,8,16].map(j=>mesh.v.slice(i+j,i+j+3));
   assert(Math.hypot(...Y.M.cross(Y.M.sub(b,a),Y.M.sub(c,a)))>1e-8);
  }
 }
 const end=parts.get('end').mesh.v;
 assert.equal(end.length/48,4*(Math.round((8.25-.16)/.21)+Math.round((6.55-.16)/.21)));
 assert.equal(parts.get('tile').props[0],2);assert.equal(parts.get('rafter').props[0],6);
});

test('the open fret uses five linked repeats per side and three lights in each upper register',()=>{
 const old=row(1,.045);old.set(Y.M.color('#97b2a0'),16);
 const other=row(1,1,29,54),source=new Float32Array(113*28);source.set(other);
 for(let i=1;i<113;i++)source.set(old,28*i);
 const key='pavilion390-frieze',fit=E.fit(key,source,Y.Geo.box());
 assert.deepEqual(fit.data.slice(0,28),other);assert.equal(fit.spatial.length,5*fit.count);
 const c=Math.cos(.02),s=Math.sin(.02),[cx,cz]=Y.Landscape42.hill,base=Y.Landscape42.elevation(cx,cz);
 const uprights=[],topRails=[];
 for(let i=28;i<fit.data.length;i+=28){
  const r=fit.data.subarray(i,i+28),dx=r[12]-cx,dz=r[14]-cz,x=dx*c-dz*s,z=dx*s+dz*c;
  if(near(z,2.64)&&near(r[5],.515))uprights.push(x);
  if(near(z,2.079)&&near(r[13]-base,5.205))topRails.push(x);
 }
 assert.equal(uprights.length,6);assert.equal(topRails.length,3);
 for(let i=0;i<6;i++)assert.ok(near(uprights[i],-2.37+i*4.74/5));
 for(let i=0;i<3;i++)assert.ok(near(topRails[i],(i-1)*1.23));
 assert.equal(E.fit(key,fit.data,fit.geometry),null);
});
test('only the two original title planes match their surveyed offset and atlas cell',()=>{
 const [cx,cz]=Y.Landscape42.hill,s=Math.sin(.02),c=Math.cos(.02);
 for(const sign of [-1,1]){
  const z=2.79*sign,r=row(2.1,.46,8);r[12]=cx+z*s;r[14]=cz+z*c;r[24]=r[25]=.375;
  assert.ok(E.legacyName('plane',r,0));
  r[25]=.25;assert.equal(E.legacyName('plane',r,0),false);
  r[25]=.375;r[14]+=.12;assert.equal(E.legacyName('plane',r,0),false);
 }
});
