const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
test('the pavilion warning fits the photographed sill with outward-facing ink',()=>{
 const ctx=vm.createContext({YY:{}});
 for(const file of ['math','geometry','footprints','luce-window-notice']){
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',file+'.js'),'utf8'),ctx);
 }
 const batches=[];
 ctx.YY.LuceWindowNotice.emit({add:(key,g,m,c,p)=>batches.push({key,v:g.v,m,p})});
 assert.equal(batches.length,3);
 for(const {v,m,p} of batches){
  assert.equal(p[1],144);
  assert.ok(m[8]<-.69&&m[10]<-.71);
  for(let i=0;i<v.length;i+=8){
   assert.ok(Math.abs(v[i])<=.146&&Math.abs(v[i+1])<=.085);
   assert.ok(v[i+5]>.99);
  }
 }
});
