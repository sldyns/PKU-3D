const assert=require('node:assert/strict');
const test=require('node:test'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {APP,load}=require('./campus338-model-helper.cjs');
function moduleUnderTest(){
 const {Y}=load();
 vm.runInNewContext(fs.readFileSync(path.join(APP,'src/tongyuan-inscriptions.js'),'utf8'),{YY:Y,Float32Array});
 return Y.TongyuanInscriptions;
}
test('only the two superseded Tongyuan atlas faces leave the vestibule stream',()=>{
 const part=moduleUnderTest(),key='059-silver-glass-vestibule-plane',data=new Float32Array(28*4),spatial=new Float32Array(5*4);
 for(const [i,x,z,id] of [[0,-279.9,257.073,191],[1,-280.95,255.108,191],[2,-280.95,255.108,44],[3,-280.95,255.408,191]]){
  data[i*28+12]=x;data[i*28+14]=z;data[i*28+20]=8;data[i*28+21]=id;spatial[i*5]=i+1;
 }
 assert.equal(part.handles('plane'),false);
 const geom={},fit=part.fit(key,data,spatial,geom);
 assert.equal(fit.geometry,geom);assert.deepEqual(fit.data,data.slice(56));assert.deepEqual(fit.spatial,spatial.slice(10));
});
test('the thin brushwork faces the approach, and the gilded wall name sits behind it',()=>{
 const parts=[];moduleUnderTest().emit({add:(key,g,m,color,params)=>parts.push({key,v:g.v,m,id:params[1]})});
 const [front,gold]=parts;
 assert.equal(front.id,191);assert.equal(gold.id,191);
 assert.ok(front.m[14]-gold.m[14]>1.9);
 assert.ok(gold.m[13]>front.m[13]);
 const intervals=new Set();
 for(let i=0;i<front.v.length;i+=8){
  assert.ok(front.v[i+5]>.99);
  assert.ok(Math.abs(front.v[i+1])<.46);
  intervals.add(Math.floor((front.v[i]/5.5+.5)*4));
 }
 assert.equal(intervals.size,4);
 const depths=gold.v.filter((_,i)=>i%8===2);
 assert.ok(Math.max(...depths)>.04);assert.equal(Math.min(...depths),0);
});
test('raising the plaster band preserves window heads, lower masonry and other buildings',()=>{
 const part=moduleUnderTest(),{Y}=load(),geom=Y.Geo.box(),rows=new Float32Array(28*4);
 for(const [i,height,cy,owner] of [[0,1.24,4.10,191],[1,4.18,2.63,191],[2,.83,.955,191],[3,1.24,4.10,2]]){
  rows.set(Y.M.transform([0,cy,0],[2,height,.26]),i*28);rows.set(Y.M.color('#deded0'),i*28+16);rows[i*28+21]=owner;
 }
 const fit=part.fit('059-south-front-provisional-box',rows,new Float32Array(20),geom);
 for(const i of [0,28]){
  const bottom=fit.data[i+13]-fit.data[i+5]/2;
  assert.ok(Math.abs(bottom-(rows[i+13]-rows[i+5]/2))<1e-5);
  assert.ok(Math.abs(fit.data[i+5]-rows[i+5]-1.16)<1e-5);
 }
 assert.deepEqual(fit.data.slice(56),rows.slice(56));
 assert.equal(fit.spatial.length,20);
});
