'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
function context(){
 const canvas=()=>({getContext:()=>new Proxy({measureText:t=>({width:t.length*55})},{get:(o,k)=>k in o?o[k]:()=>{}})});
 const ctx=vm.createContext({YY:{},document:{createElement:canvas},Float32Array,atob});
 for(const name of ['data','math','geometry','models','footprints','architecture-adapter','architecture-v30','visibility','building053-v46','building054-v46','yiyuan46-details','canteen-fronts']){
  vm.runInContext(fs.readFileSync(path.join(root,'src',name+'.js'),'utf8'),ctx);
 }
 return ctx.YY;
}
function bounds(g){
 const lo=[Infinity,Infinity,Infinity],hi=lo.map(()=>-Infinity);
 for(let i=0;i<g.v.length;i+=8){
  for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],g.v[i+j]);hi[j]=Math.max(hi[j],g.v[i+j]);}
 }
 return {lo,hi};
}
test('Yiyuan lettering stands on the canopy separately from the glass transoms',()=>{
 const Y=context(),parts=new Map();
 Y.CanteenFronts.emit({add(key,geometry,transform,color,meta){parts.set(key,{geometry,transform,meta});}});
 assert.equal(parts.size,2);
 const feet=parts.get('yiyuan46-canopy-letter-feet'),letters=parts.get('yiyuan46-canopy-raised-name');
 assert.deepEqual(feet.transform,letters.transform);
 const supports=bounds(feet.geometry),ink=bounds(letters.geometry);
 const roof=Y.Yiyuan46.heights.canopy+.36/2;
 assert.ok(Math.abs(supports.lo[1]-roof)<.001);
 assert.ok(ink.lo[1]>roof+.12&&ink.lo[1]<supports.hi[1]);
 assert.ok(supports.hi[2]>=ink.lo[2]&&ink.hi[2]-ink.lo[2]>.06);
 assert.ok(ink.lo[0]>-3.56&&ink.hi[0]<3.56&&ink.hi[2]<1.710);
 for(const p of parts.values())assert.equal(p.meta[1],46);
});
test('Songlin replaces exactly its old sign and solid pediment at the projecting canopy lip',()=>{
 const Y=context(),parts=new Map(),model=Y.Building054,front=model.FRONT;
 const engine={add(key,g,m,col,meta,uv=[0,0,1,1]){
  if(Y.CanteenFronts.handles(key))parts.set(key,{geometry:g,source:Float32Array.from([...m,...Y.M.color(col),1,...meta,...uv])});
 }};
 model.render(new Y.Builder(engine),Y.CAMPUS.features.find(f=>f.properties.pickId===180),()=>{});
 assert.equal(parts.size,2);
 const fitted=[];
 for(const [key,{source,geometry}] of parts){
  const original=source.slice();
  const f=Y.CanteenFronts.fit(key,source,new Float32Array(5),geometry);
  assert.deepEqual(source,original);
  assert.equal(f.data[21],180);assert.equal(f.count,1);assert.ok(f.data[20]!==8);
  assert.deepEqual(f.spatial,Y.Visibility.prepare(f.data,f.geometry));
  assert.equal(Y.CanteenFronts.fit(key,f.data,f.spatial,f.geometry),null);
  const onHill=source.slice();onHill[13]+=4.875;
  const raised=Y.CanteenFronts.fit(key,onHill,null,geometry);
  assert.ok(Math.abs(raised.data[13]-f.data[13]-4.875)<.00001);
  const b=bounds(f.geometry);assert.ok(b.lo[2]>front+1.35&&b.hi[2]<front+1.68);
  fitted.push([key,b]);
 }
 const frame=fitted.find(([k])=>k.endsWith('pediment'))[1],letters=fitted.find(([k])=>k.endsWith('plane'))[1];
 assert.ok(frame.lo[1]<4.12&&frame.hi[1]>4.72);
 assert.ok(frame.hi[2]>=letters.lo[2]&&letters.lo[1]>4.12);
 assert.equal(Y.CanteenFronts.handles('054-hanging-garden-sign-box'),false);
});
