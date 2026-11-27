'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {partition,asphaltKey}=require('../tools/changchun-dining-pavement.cjs');
const points=[[-560.531,-85.130],[-555.108,-47.823]];
const edge={source:'way/1150086655',points,w:2.4,length:Math.hypot(5.423,37.307)};
const network={edges:[edge]};
const p=[[-561.616455,-84.468491],[-561.643860,-84.449287],[-556.291931,-48.018864],
 [-553.924072,-47.627136],[-560.708252,-85.104225],[-559.343506,-85.302689]];
const sourceFaces=[[0,1,2],[0,2,3],[4,0,3],[4,3,5]];
function vertex([x,z]){return [x,.003*x-.001*z+3,z,.01,.999,.003,x*.25,z*.25];}
function area(v){
 let total=0;
 for(let i=0;i<v.length;i+=24){
  const ax=v[i+8]-v[i],az=v[i+10]-v[i+2],bx=v[i+16]-v[i],bz=v[i+18]-v[i+2];
  total+=Math.abs(ax*bz-az*bx)/2;
 }
 return total;
}
test('Changchun south aisle partitions solid coverage and preserves neighbouring geometry',()=>{
 const adjacent=[[-557,-49],[-567,-48],[-566,-46]].flatMap(vertex);
 const target=sourceFaces.flatMap(t=>t.flatMap(j=>vertex(p[j]))),input=Float32Array.from([...adjacent,...target,...adjacent]);
 const {path:kept,asphalt}=partition({v:input},network);
 assert.equal(asphalt.v.length,5*24);assert.equal(kept.v.length,(7+2)*24);
 assert.deepEqual(kept.v.subarray(0,24),input.subarray(0,24));
 assert.deepEqual(kept.v.subarray(-24),input.subarray(-24));
 assert.ok(Math.abs(area(asphalt.v)-45.632)<.003);
 assert.ok(Math.abs(area(kept.v)+area(asphalt.v)-area(input))<.001);
 const cut=[];
 for(const [geom,newFinish] of [[kept.v.subarray(24,-24),false],[asphalt.v,true]]){
  const join=new Set();cut.push(join);
  for(let i=0;i<geom.length;i+=8){
   const x=geom[i],z=geom[i+2],station=((x-points[0][0])*5.423+(z-points[0][1])*37.307)/edge.length;
   assert.ok(newFinish?station>17.9999:station<18.0001);
   assert.ok(Math.abs(geom[i+1]-(.003*x-.001*z+3))<1e-6);
   assert.ok(Math.abs(geom[i+6]-x*.25)<1e-5&&Math.abs(geom[i+7]-z*.25)<1e-5);
   if(Math.abs(station-18)<.0001)join.add(Array.from(geom.subarray(i,i+8)).join(','));
  }
 }
 assert.deepEqual(cut[0],cut[1]);
});
test('A renamed route or missing native span requires fresh registration',()=>{
 assert.throws(()=>partition({v:new Float32Array()},network),/delivered triangles/);
 assert.throws(()=>partition({v:new Float32Array()},{edges:[{...edge,source:'other'}]}),/mapped Changchun/);
});
test('Offline relief restores the asphalt row, its spatial record and the edited path together',()=>{
 const c=vm.createContext({YY:{}}),script=fs.readFileSync(path.join(__dirname,'../src/campus-terrain.js'),'utf8');vm.runInContext(script,c);
 const base={sourceHash:'prior',meshes:[{hash:'old'}],chunks:[{key:'old'}],buckets:[{key:'path',mesh:0,count:1}]};
 const row={key:asphaltKey,mesh:2,count:1,data:{chunk:1,offset:0,length:28},spatial:{chunk:1,offset:112,length:5}};
 const patch={parent:'prior',hash:'next',chunks:[{key:'both',fallback:'chunk-both.js'}],meshes:[{hash:'path'},{hash:'asphalt'}],
  replacements:[],updates:[[0,{key:'path',mesh:1}]],newBuckets:[row],stats:{instances:2},packedStats:{}};
 const restored=c.YY.CampusTerrain.apply(base,patch);
 assert.equal(restored.buckets.length,2);assert.equal(restored.meshes[restored.buckets[0].mesh].hash,'path');
 assert.equal(restored.meshes[restored.buckets[1].mesh].hash,'asphalt');
 assert.equal(restored.chunks[restored.buckets[1].spatial.chunk].fallback,'chunk-both.js');
 assert.equal(restored.buckets[1].data.offset,0);assert.equal(restored.buckets[1].spatial.offset,112);
 assert.equal(c.YY.CampusTerrain.apply(base,{...patch,newBuckets:undefined}).buckets.length,1);
});
