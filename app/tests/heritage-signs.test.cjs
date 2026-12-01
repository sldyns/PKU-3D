'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const ctx=vm.createContext({YY:{},atob,Float32Array,Uint16Array});
for(const file of ['math','geometry','visibility','heritage-signs'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',file+'.js'),'utf8'),ctx);
const model=ctx.YY.HeritageSigns;
test('the correction removes only the two known title planes and preserves neighbouring atlas records',()=>{
 for(const [key,id,x,y,z] of [['v30-plane',1,30.255161,23.639078,152.5],['plane',760,125.591003,6.02,734.354004]]){
  const rows=new Float32Array(84),bounds=new Float32Array(15).map((_,i)=>i),g={};
  for(let i=0;i<3;i++){const j=i*28;rows.set([x,y,z,1],j+12);rows[j+20]=8;rows[j+21]=id;}
  rows[12]+=.35;rows[77]=id+1;
  const result=model.fit(key,rows,bounds,g);
  assert.equal(result.count,2);assert.equal(result.geometry,g);
  assert.deepEqual(result.data,Float32Array.from([...rows.subarray(0,28),...rows.subarray(56)]));
  assert.deepEqual(result.spatial,Float32Array.from([...bounds.subarray(0,5),...bounds.subarray(10)]));
 }
});
test('the library and south titles have solid relief, outward faces and stable campus axes',()=>{
 const groups=new Map();model.emit({add(k,g,m,c,meta){groups.set(k,{v:g.v,m,meta});}});
 assert.equal(groups.size,6);
 for(const key of ['library-east-cast-calligraphy','south-gate-gilt-calligraphy']){
  const {v,m,meta}=groups.get(key),library=meta[1]===1;
  assert.equal(meta[0],9);assert.ok(v.length>12000&&v.length%24===0&&v.every(Number.isFinite));
  assert.ok(Math.abs((library?m[8]:m[10])-1)<1e-7);
  let maxArea=0,count=0,min=Infinity,max=-Infinity;
  for(let i=0;i<v.length;i+=24){
   min=Math.min(min,v[i],v[i+8],v[i+16]);max=Math.max(max,v[i],v[i+8],v[i+16]);
   if(v[i+2]!==v[i+10]||v[i+2]!==v[i+18])continue;
   const area=(v[i+8]-v[i])*(v[i+17]-v[i+1])-(v[i+16]-v[i])*(v[i+9]-v[i+1]);
   assert.ok(area>=-1e-8);maxArea=Math.max(maxArea,area);count++;
  }
  assert.ok(count>500&&maxArea>.0001);
  assert.ok(library?max-min>4.9&&max-min<5.4:max-min>4.0&&max-min<4.8);
 }
 const slab=groups.get('library-east-bronze-plaque').v;
 assert.ok(Math.max(...slab.filter((_,i)=>i%8===0))<3,'the board fits one central bay');
});

test('the volunteer terrace tracing fits the original 2.40 m wood plate',()=>{
 const row=new Float32Array(28);row[20]=8;row[21]=57;
 const fit=model.fit('history321-terrace-plaque-plane',row,new Float32Array(5),{});
 assert.equal(fit.data[20],29);assert.equal(fit.data[21],57);
 assert.ok(fit.geometry.v instanceof Float32Array&&fit.spatial.every(Number.isFinite));
 const xs=fit.geometry.v.filter((_,i)=>i%8===0),ys=fit.geometry.v.filter((_,i)=>i%8===1);
 assert.ok(Math.max(...xs)<1.2&&Math.min(...xs)>-1.2);
 assert.ok(Math.max(...ys)<.45&&Math.min(...ys)>-.45);
 assert.ok(Math.abs(fit.data[12]+327.14624)<.001);
});
