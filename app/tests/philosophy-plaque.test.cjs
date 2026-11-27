'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const scope=vm.createContext({YY:{},Float32Array});
for(const name of ['math','geometry','visibility','philosophy-porch'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'),scope);
const Y=scope.YY;
test('Only the horizontal Philosophy plaque changes width and height above the door; the lettering and both vertical signs retain their atlas slots',()=>{
 const plane=Y.Geo.plane(),rows=new Float32Array(84);
 for(const [i,w,h,u,du] of [[0,.65,2.18,.65173,.00903],[28,3.2,.8,.625,.125],[56,.65,2.18,.71423,.00903]]){
  rows.set(Y.M.transform([167.49,5.2,-353.91],[w,h,1],-1.44),i);
  rows.set([1,1,1,1,8,294,0,.7,u,.03125,du,.03125],i+16);
 }
 const before=new Float32Array(rows),k='085-porch-names-plane',f=Y.PhilosophyPorch.fit(k,rows,plane);
 assert(Y.PhilosophyPorch.handles(k));assert.equal(f.count,3);assert.strictEqual(f.geometry,plane);
 assert.deepEqual(rows,before);assert(Math.abs(Math.hypot(...f.data.subarray(28,31))-2.4)<.00001);
 assert(Math.abs(f.data[41]-5.32)<.00001);
 for(let i=0;i<rows.length;i++)if((i<28||i>30)&&i!==41)assert.equal(f.data[i],rows[i]);
 assert.deepEqual(f.spatial,Y.Visibility.prepare(f.data,plane));
});
