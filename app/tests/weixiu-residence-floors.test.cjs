'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),scope=vm.createContext({YY:{},Float32Array});
const source=name=>fs.readFileSync(path.join(app,'src',name+'.js'),'utf8');
for(const name of ['data','architecture-data','math','geometry','models','footprints','architecture-adapter','architecture-v30','legacy/landmarks','landscape-v42','visibility','building136-v46'])
 vm.runInContext(source(name),scope,{filename:name});
const Y=scope.YY,by=new Map(Y.CAMPUS.features.map(f=>[f.properties.pickId,f]));
function draw(f,renderer){
 const rows=new Map(),shell=new Map();
 const e={add(k,g,m,c,meta,uv=[0,0,1,1]){if(!rows.has(k))rows.set(k,[]);rows.get(k).push(Array.from([...m,...Y.M.color(c),1,...meta,...uv],Math.fround));}};
 const b=Object.assign(Object.create(Y.Builder.prototype),{e,cache:{},origin:[0,0,0],rotation:0,id:f.properties.pickId,anim:0});
 Y.Landscape42.withElevation(b,f,()=>renderer(b,f,(k,g,c,m,id)=>shell.set(k,{v:Array.from(g.v),c,m,id})));
 return {rows,shell};
}
test('five tiers replace all old glass and frames on the two supported bars without changing their roofs or eastern wings',()=>{
 const ids=[863,864],frozen=[860,861,862,865];
 const previous=Y.Architecture30.render,before=new Map(ids.map(id=>[id,draw(by.get(id),previous)]));
 const keep=new Map(frozen.map(id=>[id,JSON.stringify(by.get(id))]));
 vm.runInContext(source('weixiu-residence-floors'),scope);
 for(const id of frozen)assert.equal(JSON.stringify(by.get(id)),keep.get(id));
 const replace=require(path.join(app,'tools/weixiu-residence-rows.cjs'))(Y,source('legacy/landmarks'));
 for(const key of ['box','recessFrametrue']){
  const untouched=new Float32Array(28);untouched[21]=860;
  const data=new Float32Array([...untouched,...ids.flatMap(id=>before.get(id).rows.get(key).flat()),...untouched]);
  const g=Y.Geo.box(),spatial=Y.Visibility.prepare(data,g),fit=replace(key,data,spatial,g);
  assert.deepEqual(Array.from(fit.data.slice(0,28)),Array.from(untouched));
  assert.deepEqual(Array.from(fit.data.slice(-28)),Array.from(untouched));
  for(const id of ids){
   const f=by.get(id),next=draw(f,Y.Architecture30.render),drawn=next.rows.get(key);
   assert.deepEqual(before.get(id).shell,next.shell);
   assert.equal(f.properties.height,15);assert.equal(f.properties.floors,5);
   assert.ok(f.properties.mainBarFloors.label.includes('一单元六层'));
   const actual=[];for(let i=0;i<fit.data.length;i+=28)if(fit.data[i+21]===id)actual.push(Array.from(fit.data.subarray(i,i+28)));
   assert.deepEqual(actual,drawn);
   assert.equal(new Set(actual.map(row=>row.join(','))).size,actual.length);
   const levels=rows=>new Set(rows.filter(row=>key!=='box'||row[20]===5).map(row=>row[13]));
   assert.equal(levels(before.get(id).rows.get(key)).size,4);assert.equal(levels(drawn).size,5);
   if(key==='box'){
    let bands=drawn.filter(row=>row[20]===24&&Math.abs(row[5]-.13)<1e-5&&Math.abs(Math.hypot(row[8],row[10])-.11)<1e-5);
    assert.equal(new Set(bands.map(row=>row[13])).size,4);
   }
  }
 }
});
