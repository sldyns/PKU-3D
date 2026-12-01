'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const context=vm.createContext({YY:{Architecture30:{}},Float32Array});
for(const name of ['data','math','geometry','models','visibility','campus-terrain','south-heren46','academic-yard-plaque','academic-yard-boundaries','heren-east-entry']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'),context,{filename:name});
}
const Y=context.YY,entry=Y.HerenEastEntry;
function row(m,tone,meta){return [...m,...Y.M.color(tone),1,...meta,0,0,1,1];}
test('only full-width panels across the three photographed No. 19 east apertures are divided',()=>{
 const key='heren-19-end1-wall-box',source=[];
 const e={add(name,g,m,tone,meta){if(name===key)source.push(...row(m,tone,meta));}};
 const builder=Object.assign(Object.create(Y.Builder.prototype),{e,cache:{},origin:[0,0,0],rotation:0,id:10,anim:0,lettering:null});
 Y.SouthHeren46.render(builder,Y.CAMPUS.features.find(f=>f.properties.pickId===10));
 const data=new Float32Array(source),g=Y.Geo.box(),spatial=Y.Visibility.prepare(data,g);
 assert.equal(data.length/28,7);
 const fit=entry.fit(key,data,spatial,g);
 assert.equal(fit.geometry,g);
 assert.equal(entry.fit(key,fit.data,fit.spatial,g),null);
 for(const untouched of ['heren-19-end0-wall-box','heren-19-end1-frame-box','heren-21-end1-wall-box']){
  assert.equal(entry.handles(untouched),false);
 }
 const heights=[1.5,5.3,8.5],origin=[106.4215,567.086],axis=[-.683,-11.392],length=Math.hypot(...axis);
 function intersects(x,h){
  for(let i=0;i<fit.data.length;i+=28){
   const r=fit.data.subarray(i,i+28),u=((r[12]-origin[0])*axis[0]+(r[14]-origin[1])*axis[1])/length;
   if(Math.abs(h-r[13])<r[5]/2&&Math.abs(x-u)<Math.hypot(r[0],r[2])/2)return true;
  }
  return false;
 }
 for(const y of heights){assert.equal(intersects(0,y),false);assert(intersects(1.04,y));assert(intersects(-1.04,y));}
 for(const y of [.2,3.5,6.9,10])assert(intersects(0,y));
});
test('the rigid stone stair has four contiguous walking tops and meets the recessed door',()=>{
 const floors=[],records=[];
 entry.emit({add(key,g,m,tone,meta){
  assert.equal(meta[1],10);
  if(key==='heren19-east-steps')records.push(m);
  entry.collect(key,()=>g,new Float32Array(row(m,tone,meta)),Y,()=>assert.fail(),()=>assert.fail(),tri=>floors.push(tri));
 }});
 assert.equal(floors.length,8);assert.equal(records.length,4);
 const extents=records.map(m=>{
  const depth=Math.hypot(m[8],m[10]),out=[m[8]/depth,m[10]/depth];
  const d=(m[12]-106.4215)*out[0]+(m[14]-567.086)*out[1];
  return [d-depth/2,d+depth/2];
 });
 assert(Math.abs(extents[0][1]-1.94)<.0001&&Math.abs(extents[3][0]+.32)<.0001);
 for(let i=1;i<4;i++)assert(Math.abs(extents[i][1]-extents[i-1][0]-.001)<.0001);
 const apron=Y.AcademicYardBoundaries.shape('academic-yard-heren-setts',()=>0).v;
 const road=[];
 for(let i=0;i<apron.length;i+=8)road.push(apron[i],apron[i+1],apron[i+2]);
 Y.CampusTerrain.registerDecks(road);
 const approach=Y.CampusTerrain.walkFloor(108.40,566.97);
 assert(approach!==null);
 const levels=records.map(m=>m[13]+m[5]/2);
 for(let i=0;i<levels.length;i++){
  const rise=levels[i]-(i===0?approach:levels[i-1]);
  assert(rise>.095&&rise<.103,'even rises from the actual block paving');
  assert(floors.slice(i*2,i*2+2).every(t=>t.every(p=>Math.abs(p[1]-levels[i])<.0001)));
 }
 assert(Math.abs(levels[3]-.56)<.0001,'landing remains flush with the door');
 // At an exact metre-station the independently transformed Float32 edges
 // must still support a foot, including to either side of the centreline.
 Y.CampusTerrain.registerDecks(floors.flat(2));
 const length=Math.hypot(.683,11.392);
 for(const [i,depth] of [1.61,1.28,.95].entries())for(const side of [-1,0,1]){
  const x=106.4215+(depth*11.392-side*.683)/length;
  const z=567.086+(-depth*.683-side*11.392)/length;
  assert(Y.CampusTerrain.walkFloor(x,z)>=levels[i]-.00001);
 }
});
