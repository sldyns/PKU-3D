'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),env=vm.createContext({YY:{}});
for(const name of ['math','geometry','science-two-observatory'])vm.runInContext(fs.readFileSync(path.join(app,'src',name+'.js'),'utf8'),env);
const Y=env.YY,parts=new Map();
Y.ScienceTwoObservatory.emit({add(key,g,m,color,props){parts.set(key.split('-').at(-1),{g,m,color,props});}});
test('the observatory sits on the southwest courtyard wing, with a projecting lip above its windows',()=>{
 const {m,g}=parts.get('masonry');
 assert.ok(Math.abs(m[12]-365.7)<.001&&Math.abs(m[14]-288.6)<.001&&Math.abs(m[13]-22.35)<.001);
 assert.equal(parts.size,4);
 const lip=[];
 for(let j=0;j<g.v.length;j+=8)if(Math.hypot(g.v[j],g.v[j+2])>4)lip.push(g.v[j+1]);
 assert.ok(lip.length&&Math.min(...lip)>=2.45&&Math.max(...lip)<=2.94);
 for(const {g,props} of parts.values()){
  assert.equal(props[1],26);
  assert.ok(g.v.every(Number.isFinite));
  for(let j=0;j<g.v.length;j+=24){
   const points=[0,8,16].map(i=>g.v.slice(j+i,j+i+3));
   const face=Y.M.cross(Y.M.sub(points[1],points[0]),Y.M.sub(points[2],points[0]));
   assert.ok(Math.hypot(...face)>1e-6);
   assert.ok(Y.M.dot(face,g.v.slice(j+3,j+6))>0);
  }
 }
});
test('the closed shutter spans the dome crown with two separate rails',()=>{
 const shell=parts.get('shell').g.v,atCrown=[];
 for(let j=0;j<shell.length;j+=8)if(shell[j+1]>7.75&&Math.abs(shell[j+2])<.16)atCrown.push(shell[j]);
 assert.ok(atCrown.some(x=>x>1)&&atCrown.some(x=>x<-1));
 const frame=parts.get('seams').g.v;
 for(const side of [-1,1]){
  let count=0;for(let i=0;i<frame.length;i+=8)if(Math.abs(frame[i]-side*1.02)<1e-8&&frame[i+1]>6.5)count++;
  assert.ok(count>24);
 }
});
