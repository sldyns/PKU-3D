'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),context=vm.createContext({YY:{},Float32Array,Map,Set});
for(const f of ['math','geometry','footprints','visibility','fences-v35','wusi-track-apron','wusi-court-fence']){
 vm.runInContext(fs.readFileSync(path.join(root,'src',f+'.js'),'utf8'),context,{filename:f});
}
const Y=context.YY,F=Y.WusiCourtFence;
const campus=JSON.parse(fs.readFileSync(path.join(root,'data/campus.json'),'utf8'));
const original=Y.Fences35.plan(campus);

test('the three Five-Four court frontages retain a single closed western boundary',()=>{
 const adjusted=F.align(original);assert.equal(F.align(adjusted),adjusted);
 const affected=original.map((run,i)=>[run,adjusted[i]]).filter(([a,b])=>a!==b);
 assert.equal(affected.length,69);
 for(const [a,b] of affected){
  assert.equal(a.source,b.source);assert.equal(a.pickId,b.pickId);
  for(const p of ['a','c'])assert(Math.abs(b[p][0]-a[p][0]+2.8)<1e-8);
  assert.equal(b.height,b.pickId===198?2.545:a.height);
 }
 const ordered=affected.map(([,r])=>[r.a,r.c].sort((a,b)=>a[1]-b[1])).sort((a,b)=>a[0][1]-b[0][1]);
 for(let i=1;i<ordered.length;i++)assert(Math.hypot(...ordered[i][0].map((v,k)=>v-ordered[i-1][1][k]))<1e-7);
 const returns=adjusted.slice(original.length);assert.equal(returns.length,3);
 for(const run of returns){
  assert(ordered.some(([a,c])=>[a,c].some(p=>Math.hypot(p[0]-run.a[0],p[1]-run.a[1])<1e-7)));
  assert(original.some(other=>[other.a,other.c].some(p=>Math.hypot(p[0]-run.c[0],p[1]-run.c[1])<1e-7)));
 }
});
test('only the western fence box rows of the three courts change',()=>{
 const box=Y.Geo.box(),rows=[];
 const cases=[[198,325.619,615.975,true],[288,321.93,538.018,true],[198,330,615.975,true],
              [198,325.619,615.975,false],[287,327.788,664.697,true]];
 for(const [id,x,z,front]of cases){
  const m=Y.M.transform([x,2.06,z],[.09,3.8,.09],front?-1.526:0);
  rows.push(...m,.3,.4,.35,1,29,id,0,0,0,0,1,1);
 }
 const before=new Float32Array(rows),sp=Y.Visibility.prepare(before,box),fit=F.fitBoxes('box',before,sp,box);
 assert.equal(fit.count,4);assert.equal(fit.data[21],288);
 assert.deepEqual(fit.data.slice(28,84),before.slice(56,112));
 assert(Math.abs(fit.data[12]-(321.93-2.8))<.0001);
 assert(Math.abs(fit.spatial[0]-(sp[5]-2.8))<.0001);
 assert.equal(F.fitBoxes('box',fit.data,fit.spatial,box),null);
});
test('diamond panels follow the apron and the three short perpendicular returns share geometry',()=>{
 const mesh=new Map(),rows=[];F.emit({add(k,g,m,colour,meta){
  assert(g.v.length&&g.v.length%24===0&&g.v.every(Number.isFinite));
  if(mesh.has(k))assert.deepEqual(g.v,mesh.get(k).v);else mesh.set(k,g);
  rows.push([k,g,m,meta]);
 }});
 assert.equal(rows.length,6);assert.equal(mesh.size,4);
 const courtObjectHeight=()=>6.32, natural=()=>6.31;
 for(const [key,g,m,meta]of rows){
  const row=new Float32Array([...m,.3,.4,.35,1,...meta,0,0,1,1]);
  assert([198,287,288].includes(meta[1]));assert.equal(meta[0],29);
  const dy=F.placement(key,row,0,natural,courtObjectHeight);assert(Number.isFinite(dy));
  if(meta[1]===198){
   const surface=Y.WusiTrackApron.heightAt(m[12],m[14],courtObjectHeight);
   assert(Math.abs(dy-surface)<.001);
   let lo=Infinity,hi=-Infinity;
   for(let j=1;j<g.v.length;j+=8){lo=Math.min(lo,g.v[j]);hi=Math.max(hi,g.v[j]);}
   assert(lo<0&&hi>=2.54&&hi<2.55);
  }
 }
});
