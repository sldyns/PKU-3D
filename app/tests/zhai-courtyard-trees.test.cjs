'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=path.resolve(__dirname,'..'),ctx=vm.createContext({YY:{},Float32Array,Map,Set});
for(const name of ['math','geometry','models','visibility','trees-v46','zhai-courtyard-trees']){
 vm.runInContext(fs.readFileSync(path.join(app,'src',name+'.js'),'utf8'),ctx,{filename:name});
}
const Y=ctx.YY,api=Y.ZhaiCourtyardTrees;
Y.Landscape42={elevation:()=>1.25};
const catalogue=JSON.parse(fs.readFileSync(path.join(app,'assets/runtime-v46/scene/canopy-effective.json'))).campus.trees;
const rows=(ids,material)=>new Float32Array(ids.flatMap(id=>[
 1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1,.3,.4,.3,1,material,id,0,material===46?1:0,0,0,1,1
]));
test('Jun and Bei halls keep independently pickable evergreens and the deciduous trees at the entrance',()=>{
 api.configure(catalogue);
 const untouched=catalogue.find(t=>t.id===850225);assert.equal(api.describe(untouched),untouched);
 for(const [id,type,variant] of [[850218,'cypress',2],[850219,'pine',3]]){
  const native=Y.Trees46.geometry(type,variant),old=catalogue.find(t=>t.id===id),record=api.describe(old);
  assert.equal(record.point,old.point);assert.equal(record.height,old.height);assert.equal(record.trunkRadius,old.trunkRadius);
  assert.equal(record.type,type);assert.equal(record.crownRadius,native.radius*record.height);
  for(const part of ['wood','shade','light']){
   const mat=part==='wood'?6:46,original=rows([123],mat),spatial=Y.Visibility.prepare(original,native[part]);
   const key='tree46-'+type+'-'+variant+'-'+part,fit=api.fit(key,original,spatial,native[part]),next=fit.data.subarray(28);
   assert.equal(fit.count,2);assert.deepEqual(fit.data.subarray(0,28),original);
   assert.deepEqual(fit.spatial.subarray(0,5),spatial);assert.equal(next[21],id);assert.equal(next[20],mat);
   assert.deepEqual(Array.from(next.slice(12,15)),[old.point[0],1.25,old.point[1]]);assert.equal(next[5],old.height);
   assert.deepEqual(fit.spatial.subarray(5),Y.Visibility.prepare(next,native[part]));
   assert.equal(api.fit(key,fit.data,fit.spatial,native[part]),null);
   assert.equal(native[part].qualityLods.length,2);
  }
 }
 for(const part of ['wood','shade','light']){
  const original=rows([88,850218,66,850219,44],part==='wood'?6:45),geometry=Y.Trees46.geometry('spreading',4)[part];
  const spatial=Y.Visibility.prepare(original,geometry),fit=api.fit('tree46-spreading-4-'+part,original,spatial,geometry);
  assert.deepEqual([fit.data[21],fit.data[49],fit.data[77]],[88,66,44]);assert.equal(fit.count,3);
  assert.equal(api.fit('tree46-spreading-4-'+part,fit.data,fit.spatial,geometry),null);
 }
});
