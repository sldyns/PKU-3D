'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),env=vm.createContext({YY:{},Float32Array});
for(const file of ['math','geometry','visibility','science-two-south-porch'])vm.runInContext(fs.readFileSync(path.join(app,'src',file+'.js'),'utf8'),env);
const Y=env.YY,P=Y.ScienceTwoSouthPorch,parts=new Map();
P.emit({add(k,g,m,color,props){const group=parts.get(k)||[];group.push({g,m,color,props});parts.set(k,group);}});
const eps=(x,y)=>Math.abs(x-y)<.00005;
test('three stone noses lead up to the retained glass threshold; the red square paving meets the first stone',()=>{
 const part=parts.get('science2-south-treads')[0],levels=new Set();
 const v=part.g.v;
 for(let i=0;i<v.length;i+=24)if(v[i+4]>.99)levels.add(Math.round(v[i+1]*1000));
 assert.deepEqual([...levels],[465,329,193,464]);assert(eps(part.m[12],P.point(0,0)[0]));
 const band=parts.get('site-walk-science2-brick-strip')[0];assert.equal(band.props[0],55);
 const p=P.point(0,.92),q=P.point(0,1.14),pitch=.22;
 assert(eps(Math.hypot(q[0]-p[0],q[1]-p[1]),pitch));
 const uv=new Set();for(let i=0;i<band.g.v.length;i+=8)uv.add(Math.round(band.g.v[i+7]/.30));
 assert.deepEqual([...uv].sort(),[0,2]);assert.equal(P.courtPart('science2-south-treads',26),'deck');
});
test('a supported brick face continues beneath the first riser across its entire width',()=>{
 const g=parts.get('site-walk-science2-brick-strip')[0].g;
 const v=Float32Array.from(g.v),origin=P.point(0,0),axis=P.point(0,1);
 const depths=[];
 for(let i=0;i<v.length;i+=8)depths.push((v[i]-origin[0])*(axis[0]-origin[0])+(v[i+2]-origin[1])*(axis[1]-origin[1]));
 for(let i=0;i<depths.length;i+=6){
  assert(Math.min(...depths.slice(i,i+6))<.9195);
  assert(Math.abs(Math.max(...depths.slice(i,i+6))-1.14)<.00005);
 }
});
test('the two brass rows belong to the rear pier faces and the four original leaves keep their transom',()=>{
 const items=parts.get('science2-south-plaques');assert.equal(items.length,9);
 const left=items.filter(p=>p.m[12]<P.point(0,-1.694)[0]);assert.equal(left.length,4);
 assert(items.every(p=>p.props[1]===26&&p.props[0]===29));
 const r=new Float32Array(28);r[5]=2.54;r[13]=1.50;r[21]=26;
 const top=r[13]+r[5]/2;
 assert(P.fitFrame('science2-entry299-leaf-glass',r,0));
 assert(eps(r[13]+r[5]/2,top));assert(eps(r[5],2.42));
 assert(!P.fitFrame('science2-entry299-transom-glass',r,0));
 assert.equal(P.courtPart('science2-entry299-leaf-glass',26),'wall');
});
