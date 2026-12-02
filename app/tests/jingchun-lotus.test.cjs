'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const Y={},ctx=vm.createContext({YY:Y,Float32Array});
for(const name of ['data','math','geometry','footprints','pond-terrain-profile','water244-details','water358-details','jingchun-lotus'])
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'),ctx);
test('Jingchun lotus blades lie within the photographed pond and carry its seasonal leaf material',()=>{
 const pond=Y.Water358,forms=new Map(),points=[];
 Y.JingchunLotus.emit({add(key,g,m,color,attrs){
  assert.deepEqual([...attrs],[45,358,0,0]);
  if(forms.has(key))assert.strictEqual(forms.get(key),g);else forms.set(key,g);
  const x=m[12],z=m[14];points.push([x,z]);
  assert.equal(m[13],Math.fround(pond.H.water));
  // The actual vertices, including tilted margins, must remain inside the pond.
  let low=Infinity,high=-Infinity;
  for(let i=0;i<g.v.length;i+=8){
   const p=Y.M.apply(m,[...g.v.slice(i,i+3),1]);
   assert.ok(Y.Footprints.insideRing([p[0],p[2]],pond.ring));
   assert.ok(g.v[i+7]<-.5&&g.v[i+7]>-5); // continuous cuticle in the foliage shader
   low=Math.min(low,p[1]);high=Math.max(high,p[1]);
  }
  assert.ok(low<pond.H.water&&high>pond.H.water+.04&&high<pond.H.water+.98);
 }});
 assert.equal(forms.size,4);assert.ok(points.length>80&&points.length<400);
});
test('the photographed side of the Jingchun pond has dry capstones, submerged toes and land-rooted shrubs',()=>{
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/jingchun-pond-bank.js'),'utf8'),ctx);
 const terrain={height:(x,z)=>(x-86)*.005+(z+381)*.002};
 const pond=Y.Water358,rockKeys=new Set(),shrubs=new Set(),twigs=new Set();
 Y.JingchunPondBank.emit({add(key,g,m,col,[material,owner]){
  assert.equal(owner,358);
  if(key.includes('-stone-')){
   rockKeys.add(key);
   assert.equal(material,21);
   let toe=false,cap=false;
   for(let i=0;i<g.v.length;i+=8){
    const [x,y,z,,ny]=g.v.slice(i,i+5);
    assert.ok(x>80&&z>-395&&z< -358);
    if(y<pond.H.water)toe=true;
    if(ny>.65&&y>terrain.height(x,z))cap=true;
   }
   assert.ok(toe&&cap);
  }else{
   const [x,y,z]=m.slice(12,15),stem=key.endsWith('-stems');
   assert.equal(material,stem?18:45);
   assert.ok(!Y.Footprints.insideRing([x,z],pond.ring));
   assert.ok(Math.abs(y-terrain.height(x,z)-.015)<.00001);
   (stem?twigs:shrubs).add(x+','+z);
  }
 }},terrain);
 assert.equal(rockKeys.size,3);assert.ok(shrubs.size>=25);assert.deepEqual(shrubs,twigs);
});
