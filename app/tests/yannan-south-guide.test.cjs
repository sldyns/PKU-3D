'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
function scene(){
 const c=vm.createContext({YY:{Architecture30:{},Fences35:{},Landscape42:{elevation:()=>0}},Float32Array});
 for(const name of ['data','math','geometry','footprints','yannan-identity316','yannan-perimeter319','yannan-roadside']){
  vm.runInContext(fs.readFileSync(path.join(root,'src',name+'.js'),'utf8'),c);
 }
 const Y=c.YY,parts=new Map();
 Y.YannanRoadside.emit({add(key,g,m,col,p){
  const points=[];for(let i=0;i<g.v.length;i+=8)points.push(Y.M.apply(m,[...g.v.slice(i,i+3),1]).slice(0,3));
  const group=parts.get(key)||[];group.push({points,m,p});parts.set(key,group);
 }});
 return {Y,parts};
}
test('the southwest guide and grey brick return meet the photographed stone wall while leaving the mapped footway clear',()=>{
 const {Y,parts}=scene(),frame=Y.YannanRoadside.entranceFrame(),road=Y.CAMPUS.features.find(f=>f.properties.pickId===465),axis=road.geometry.coordinates;
 const name=k=>'yannan838-south-guide-'+k;
 const entries=['return-brick','return-stone','plaque','red','charcoal','map-ground','lettering','map-ink'];
 for(const item of entries){
  const group=parts.get(name(item));assert.equal(group.length,item.startsWith('return-')?5:1);
  for(const row of group){assert.equal(row.p[1],838);assert.equal(row.m[13],0);}
  for(const [x,y,z] of group.flatMap(row=>row.points)){
   const d=Math.min(...axis.slice(1).map((b,i)=>Y.Footprints.distSegment([x,z],axis[i],b)));
   assert.ok(d>=road.properties.width/2+.28,item+' footway margin');
  }
 }
 const bronze=parts.get(name('plaque'))[0],red=parts.get(name('red'))[0],charcoal=parts.get(name('charcoal'))[0];
 assert.deepEqual(Array.from(red.m),Array.from(charcoal.m));
 assert.ok(bronze.m[12]<red.m[12]);
 const rows=parts.get(name('return-brick')),brick=rows.flatMap(r=>r.points);
 const tip=parts.get(name('post-blue')).reduce((sum,r)=>sum+r.m[14]/2,0);
 assert.ok(Math.abs(Math.min(...brick.map(v=>v[2]))-tip)<.02);
 // Bays touch at their ends; they do not turn across the approach to the house.
 for(let i=1;i<rows.length;i++){
  const projection=row=>row.points.map(([x,y,z])=>Math.sin(frame.r)*x+Math.cos(frame.r)*z);
  assert.ok(Math.abs(Math.min(...projection(rows[i-1]))-Math.max(...projection(rows[i])))<.0001);
 }
 const house=Y.CAMPUS.features.find(f=>f.properties.pickId===266);
 assert.ok(brick.every(([x])=>house.properties.bounds[0]-x>1.8));
 for(const id of [257,460]){
  const branch=Y.CAMPUS.features.find(f=>f.properties.pickId===id),line=branch.geometry.coordinates;
  for(const [x,y,z] of brick)assert.ok(line.slice(1).every((b,i)=>
   Y.Footprints.distSegment([x,z],line[i],b)>branch.properties.width/2+.28));
 }
 assert.ok(Math.max(...brick.map(v=>v[2]))<=frame.origin[1]-.19);
 const edgeWidth=Y.YannanPerimeter319.dimensions.thickness/2;
 const outward=[Math.sin(frame.r),Math.cos(frame.r)];
 const offsets=bronze.points.map(([x,y,z])=>(x-frame.origin[0])*outward[0]+(z-frame.origin[1])*outward[1]);
 assert.ok(Math.min(...offsets)<edgeWidth&&Math.max(...offsets)>edgeWidth+.025);
 const grass=parts.get('site-walk-yannan-grass')[0].points;
 assert.ok(grass.every(v=>v[0]>=frame.origin[0]+2.4-.0001));
 const paving=parts.get('site-walk-yannan-paving')[0].points;
 assert.ok(paving.some(v=>v[0]<frame.origin[0]+2.4&&Math.abs(v[2]-frame.origin[1])<.35));
});
test('two inner blue bollards straddle footway 465 north of the union building and clear the public roadway',()=>{
 const {Y,parts}=scene(),rows=parts.get('yannan838-south-guide-post-blue');
 const road=id=>Y.CAMPUS.features.find(f=>f.properties.pickId===id);
 const dist=(f,p)=>Math.min(...f.geometry.coordinates.slice(1).map((b,i)=>Y.Footprints.distSegment(p,f.geometry.coordinates[i],b)));
 assert.equal(rows.length,2);
 const p=rows.map(r=>[r.m[12],r.m[14]]);
 const separation=Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]);assert.ok(separation-2*.089>1.35);
 for(const q of p){
  assert.ok(Math.abs(dist(road(465),q)-.77)<.0001);
  assert.ok(dist(road(77),q)>25);assert.ok(q[1]<road(1339).properties.bounds[1]);
 }
 for(const key of ['post-band','post-shoe']){
  const other=parts.get('yannan838-south-guide-'+key);assert.equal(other.length,2);
  for(let i=0;i<2;i++)assert.deepEqual(Array.from(other[i].m),Array.from(rows[i].m));
 }
});


test('the low shrubs at No. 53 share root positions across their seasonal parts',()=>{
 const {Y}=scene(),rows=new Map(),parts={twigs:{plantSeasons:15},leaves:{plantSeasons:7}};
 Y.YannanRoadside.westGarden({add(key,g,m,color,material){
  const group=rows.get(key)||[];
  group.push({g,point:[m[12],m[13],m[14]],owner:material[1]});rows.set(key,group);
 }},parts);
 const stems=rows.get('yannan53-shrub-stems'),foliage=rows.get('yannan53-shrub-leaves');
 assert.equal(stems.length,5);
 assert.equal(new Set(stems.map(s=>s.point.join(','))).size,5);
 for(const [i,stem] of stems.entries()){
  assert.equal(stem.g,parts.twigs);assert.equal(foliage[i].g,parts.leaves);
  assert.deepEqual(stem.point,foliage[i].point);assert.equal(stem.owner,0);
  assert(Math.abs(stem.point[1]-.032)<1e-6);
 }
});
