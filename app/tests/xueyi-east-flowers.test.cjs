'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=path.resolve(__dirname,'..'),ctx=vm.createContext({YY:{}});
for(const name of ['data','math','geometry','footprints','xueyi-east-flowers']){
 vm.runInContext(fs.readFileSync(path.join(app,'src',name+'.js'),'utf8'),ctx);
}
const Y=ctx.YY;
function stand(){
 const groups=new Map();
 Y.XueyiEastFlowers.emit({add(key,g,m,color,material){
  if(!groups.has(key))groups.set(key,{g,rows:[]});
  const out=groups.get(key);assert.equal(out.g,g);out.rows.push({m,color,material});
 }});
 return groups;
}
test('Xueyi alliums and feather grass occupy the island clear of all four paved approaches',()=>{
 const patches=stand(),heads=patches.get('xueyi-east-flower-heads').rows,stems=patches.get('xueyi-east-flower-stems').rows;
 assert.equal(patches.size,3);assert(heads.length>=18&&heads.length<50);
 assert(patches.get('xueyi-east-flower-grass').rows.length>heads.length);
 assert.deepEqual(heads.map(r=>r.m),stems.map(r=>r.m));
 const roads=Y.CAMPUS.features.filter(f=>[76,499,623,659,660].includes(f.properties.pickId));
 for(const {rows,g} of patches.values())for(const {m,material} of rows){
  assert.equal(material[0],3);assert.equal(material[1],179);
  for(let j=0;j<g.v.length;j+=8){
   const p=Y.M.apply(m,[g.v[j],g.v[j+1],g.v[j+2],1]);
   for(const f of roads){const line=f.geometry.coordinates;
    for(let i=1;i<line.length;i++){
     const a=line[i-1],b=line[i];if(p[2]<Math.min(a[1],b[1])-8||p[2]>Math.max(a[1],b[1])+8)continue;
     assert(Y.Footprints.distSegment([p[0],p[2]],a,b)>f.properties.width/2+.25);
    }
   }
  }
 }
});
