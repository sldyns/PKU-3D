'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),ctx=vm.createContext({YY:{}});
for(const name of ['math','geometry','academic-wing-inscriptions']){
 vm.runInContext(fs.readFileSync(path.join(app,'src',name+'.js'),'utf8'),ctx);
}
const {AcademicWingInscriptions:model}=ctx.YY,records=new Map();
model.emit({add(k,g,m,color,props){assert.ok(!records.has(k));records.set(k,{g,m,color,props});}});
function bounds(g){
 const min=[Infinity,Infinity,Infinity],max=min.map(()=>-Infinity);
 for(let i=0;i<g.v.length;i+=8)for(let a=0;a<3;a++){min[a]=Math.min(min[a],g.v[i+a]);max[a]=Math.max(max[a],g.v[i+a]);}
 return {min,max};
}
test('the 2026 signs occupy separate upper and lower portions of the east entrance cladding',()=>{
 const cn=records.get('academic22-chinese-wall-name'),en=records.get('academic22-english-wall-name');
 const tiles=records.get('academic22-cladding-slabs'),g=bounds(tiles.g),a=bounds(cn.g),b=bounds(en.g);
 assert.equal(cn.props[1],22);assert.equal(en.props[1],22);assert.ok(cn.m[8]>.95&&cn.m[10]<0);
 for(const r of [a,b]){
  assert.ok(g.min[0]<r.min[0]&&g.max[0]>r.max[0]);
  assert.ok(g.min[1]<r.min[1]&&g.max[1]>r.max[1]&&g.max[2]<r.min[2]);
 }
 assert.ok(a.max[0]<b.min[0]&&a.min[1]>b.max[1]);
});
test('the freestanding park marker has one east-facing inscription and is owned by the rendered building',()=>{
 const body=records.get('academic502-park-marker-granite'),ink=records.get('academic502-park-marker-inscription');
 const a=bounds(body.g),b=bounds(ink.g);
 assert.equal(body.props[1],286);assert.equal(ink.props[1],286);
 assert.ok(Math.abs(ink.m[12]-412.01)<.001&&Math.abs(ink.m[14]+489.54)<.001);
 assert.ok(ink.m[8]>.995&&ink.m[10]<0);assert.ok(a.max[2]<b.min[2]&&b.max[2]-a.max[2]<.01);
 assert.ok(b.min[0]>a.min[0]&&b.max[0]<a.max[0]&&b.min[1]>a.min[1]&&b.max[1]<a.max[1]);
 for(let i=0;i<ink.g.v.length;i+=8)assert.ok(ink.g.v[i+5]>.9999);
});
