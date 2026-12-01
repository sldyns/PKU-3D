'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ctx=vm.createContext({YY:{},Uint16Array,atob});
for(const file of ['math','geometry','visibility','jingyuan-library-signs'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',file+'.js'),'utf8'),ctx);
const parts=new Map();
ctx.YY.JingyuanLibrarySigns.emit({add(key,geometry,matrix,tint,meta){parts.set(key,{v:geometry.v,m:matrix,owner:meta[1]});}});
const extent=(v,i)=>{let lo=Infinity,hi=-Infinity;for(let j=i;j<v.length;j+=8){lo=Math.min(lo,v[j]);hi=Math.max(hi,v[j]);}return [lo,hi];};
test('the courtyard imprints lie outside their original pier plates and read from the road',()=>{
 const r=4.730007344283843,c=Math.cos(r),s=Math.sin(r);
 for(const [base,art,x,y] of [
  ['jingyuan-six-laboratory-brass','jingyuan-six-laboratory-bilingual',-1.43,2.86],
  ['jingyuan-six-court-wood','jingyuan-six-name',1.42,2.66]]){
  const {m:board}=parts.get(base),{m,v,owner}=parts.get(art);
  const z=(m[12]+126.7305)*s+(m[14]-126.4015)*c;
  assert.equal(owner,170);
  assert.ok(Math.abs((m[12]+126.7305)*c-(m[14]-126.4015)*s-x)<.00002);
  assert.ok(Math.abs(m[13]-y)<.00001&&z>.487);
  assert.ok((m[12]-board[12])*s+(m[14]-board[14])*c>.002);
  assert.ok(m[8]<-.99&&v.length>=24*80);
 }
});
test('library foundation stone occupies the first window bay east of the revolving door under the portico',()=>{
 const title=parts.get('ancient-library-foundation-title'),stone=parts.get('ancient-library-foundation-stone');
 const lintel=parts.get('ancient-library-lintel-inscription');
 assert.equal(title.owner,224);assert.equal(lintel.owner,224);
 assert.ok(Math.abs(title.m[12]-lintel.m[12]-6.45)<.018);
 assert.ok(title.m[13]<1.1&&lintel.m[13]>3.5&&title.m[10]>.99);
 const [xmin,xmax]=extent(title.v,0);
 assert.ok(xmax-xmin<1.48&&xmax-xmin>.65);
 assert.ok(lintel.v.length>24*1200);
 assert.ok(title.m[14]-stone.m[14]>.012);
});
test('all ink faces wind towards the photographed exterior',()=>{
 for(const [key,{v}] of parts){
  if(!/(?:bilingual$|name$|carved-edge|cloud|inscription|title|lines)/.test(key))continue;
  for(let i=0;i<v.length;i+=24){
   const area=(v[i+8]-v[i])*(v[i+17]-v[i+1])-(v[i+16]-v[i])*(v[i+9]-v[i+1]);
   assert.ok(Number.isFinite(area)&&area>=-1e-6,key);
  }
 }
});
test('the actual crown profile clears the lintel across the forecourt approach and preserves the attached rotating glass',()=>{
 const signs=ctx.YY.JingyuanLibrarySigns,source=(y,height,mat=9)=>{const a=new Float32Array(28);a[0]=1;a[5]=height;a[10]=1;a[13]=y;a[15]=1;a[20]=mat;a[21]=224;return a;};
 const g={v:[0,0,0,0,1,0,0,0,0,1,0,0,1,0,0,0]};
 const fit=(key,v)=>signs.fit('064-revolving-'+key,v,new Float32Array(5),g).data;
 const cap=fit('entrance-cyl36_1',source(3.22,.23)),top=cap[13]+cap[5];
 const leaf=fit('entrance-064-revolving-clear-0',source(1.96,2.67,44));
 const transom=fit('entrance-box',source(3.78,.47,5));
 assert.ok(top<2.83&&cap[13]-.58>2.04);
 assert.ok(leaf[13]+leaf[5]/2>cap[13]-.03&&leaf[13]+leaf[5]/2<top);
 assert.ok(Math.abs(transom[13]+transom[5]/2-3.466)<.001);
 const eye=1.82,lintelBottom=3.466,crownFront=1.73;
 for(const distance of[6.5,8.8,10]){
  const ray=lintelBottom-(lintelBottom-eye)*crownFront/distance;
  assert.ok(ray-top>.19,'the complete lower text row is visible from the front approach');
 }
});
test('bronze lettering faces past the continuous stone course and transom mullions stop at its head rail',()=>{
 const sign=parts.get('ancient-library-lintel-inscription'),r=Math.atan2(2.232,57.204);
 const front=(sign.m[12]+82.065)*Math.sin(r)+(sign.m[14]-41.549)*Math.cos(r)-24.724;
 assert.ok(front>.265+.02);
 for(const [y,h] of [[2.12,3],[2.22,3.3]]){
  const rows=new Float32Array(28);rows[0]=.08;rows[5]=h;rows[10]=.18;
  rows[13]=y;rows[15]=1;rows[20]=6;rows[21]=224;
  const out=ctx.YY.JingyuanLibrarySigns.fit('064-revolving-entrance-box',rows,new Float32Array(5),{v:[0,0,0,0,1,0,0,0]}).data;
  assert.ok(Math.abs(out[13]-out[5]/2-(y-h/2))<.00001);
  assert.ok(Math.abs(out[13]+out[5]/2-3.411)<.00001);
 }
});
