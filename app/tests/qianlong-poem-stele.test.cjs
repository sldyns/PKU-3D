const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = process.env.PKU_APP_ROOT || path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const ctx = vm.createContext({YY:{}, Float32Array});
const load = name => vm.runInContext(read('src/' + name + '.js'), ctx, {filename:name});
for (const file of ['data','math','geometry','footprints','visibility','campus-terrain']) load(file);
const Y = ctx.YY, T = Y.CampusTerrain, acquisition = Y.CAMPUS;
T.configure(JSON.parse(read('data/campus-relief.json')));
load('qianlong-poem-stele');
const site = Y.QianlongStele, rows = new Map();
site.emit({add(key,geometry,matrix,colour,meta){rows.set(key,{geometry,matrix,colour,meta});}});
const props = site.feature.properties;
function offsetToWay(p,id){
 const line = Y.CAMPUS.features.find(f=>f.properties.id===id).geometry.coordinates;
 return Math.min(...line.slice(1).map((q,i)=>Y.Footprints.distSegment(p,line[i],q)));
}
function placedY(key,entry){
 const {geometry,matrix,meta}=entry,data=new Float32Array(28);
 data.set(matrix);data.set(meta,20);
 const spatial=Y.Visibility.prepare(data,geometry);
 T.place(key,data,spatial,geometry,false);
 return data[13];
}
test('both faces of the imperial stele keep their documented proportions on a single level stone bed',()=>{
 const v=rows.get('poem-stele-slab').geometry.v,x=[],y=[];
 for(let i=0;i<v.length;i+=8){x.push(v[i]);y.push(v[i+1]);}
 assert.ok(Math.abs(Math.max(...x)-Math.min(...x)-2.27)<1e-6);
 assert.ok(Math.abs(Math.max(...y)-Math.min(...y)-1.10)<1e-6);
 const datum=site.stoneDatum(T.height);
 for(const part of ['slab','plinth','relief']){
  const key='poem-stele-'+part,row=rows.get(key);
  assert.equal(row.meta[1],1344);assert.ok(Math.abs(placedY(key,row)-datum)<1e-6);
 }
 assert.ok(acquisition.features.every(f=>f.properties.pickId!==1344));
 load('qianlong-poem-stele');
 assert.equal(Y.CAMPUS.features.filter(f=>f.properties.id===props.id).length,1);
});
test('the main plinth scrolls retain their metric relief and a softly rounded crest',()=>{
 const v=rows.get('poem-stele-relief').geometry.v;
 let start=0;while(start<v.length&&v[start+2]<.35)start+=24;
 assert.ok(start<v.length);
 const station=[v.slice(start+40,start+46)];
 for(let j=0;j<8;j++)station.push(v.slice(start+j*48,start+j*48+6));
 const edge=station[0],middle=station[4],far=station[8];
 assert.ok(Math.abs(Math.hypot(edge[0]-far[0],edge[1]-far[1])-.050)<1e-6);
 assert.ok(Math.abs(middle[2]-edge[2]-.029)<1e-6);
 assert.ok(middle[5]>.999&&Math.abs(edge[5])<1e-6);
 const profile=station.slice(0,5).map(p=>[(p[2]-edge[2])/.029,Math.hypot(middle[0]-p[0],middle[1]-p[1])]);
 function width(level){
  const i=profile.findIndex(([h])=>h>=level),[a,wa]=profile[i-1],[b,wb]=profile[i];
  return wa+(wb-wa)*(level-a)/(b-a);
 }
 assert.ok(Math.abs(width(.8)/width(.5)-.857)<.012);
 for(const p of station)assert.ok(Math.abs(Math.hypot(...p.slice(3))-1)<1e-6);
});
test('the lower flight stays on the climbing footway with level treads and connected risers',()=>{
 const mesh=T.warp('poem-stele-steps',rows.get('poem-stele-steps').geometry).v;
 const levels=new Set();
 for(let i=0;i<mesh.length;i+=24){
  if(mesh[i+4]<.999999||Math.abs(mesh[i+1]-mesh[i+9])>1e-6||Math.abs(mesh[i+1]-mesh[i+17])>1e-6)continue;
  levels.add(mesh[i+1]);
 }
 const h=[...levels].sort((a,b)=>a-b);
 assert.equal(h.length,site.stations.length-1);
 for(let i=1;i<h.length;i++)assert.ok(h[i]-h[i-1]>.035&&h[i]-h[i-1]<.25);
 for(const [u,v] of site.stations)assert.ok(offsetToWay(site.world(u,v),'way/240825571')<.001);
 const bottom=site.world(...site.stations[0].slice(0,2));
 assert.ok(h[0]-(T.height(...bottom)+.12)<.26);
 for(const t of [0,1])for(const q of site.landingLine(t)){
  const [x,z]=site.world(...q),expected=t===0?h.at(-1):T.height(x,z)+.123;
  let count=0;
  for(let i=0;i<mesh.length;i+=8)if(mesh[i+4]>.65&&Math.hypot(mesh[i]-x,mesh[i+2]-z)<2e-5&&Math.abs(mesh[i+1]-expected)<1e-5)count++;
  assert.ok(count>=(t===0?2:1));
 }
});
test('the portrait and landscape entries both look from the mapped path toward the stone, above their own ground',()=>{
 const near=site.approach(1.48),far=site.approach(390/844);
 const distance=a=>Math.hypot(a.p[0]-props.centre[0],a.p[1]-props.centre[1]);
 assert.ok(distance(far)>distance(near)+2);
 for(const a of [near,far]){
  const dx=props.centre[0]-a.p[0],dz=props.centre[1]-a.p[1];
  assert.ok(offsetToWay(a.p,'way/272351551')<1e-6);
  assert.ok((Math.sin(a.yaw)*dx-Math.cos(a.yaw)*dz)/distance(a)>.99);
  const q=site.world(-.38,0),d=Math.hypot(q[0]-a.p[0],q[1]-a.p[1]);
  assert.ok(Math.abs(Math.tan(a.pitch)*d+T.height(...a.p)+.12+1.68-site.stoneDatum(T.height)-.85)<1e-6);
 }
});
test('the hillside planting follows each root and keeps the full width of both footpaths clear',()=>{
 const sprig=new Y.Geo.Geometry().tri([-.7,0,0],[.7,1,0],[0,.7,.9]);
 const plants=[];
 site.plantHill({add(key,geometry,matrix,colour,meta){
  if(key.includes('twigs'))plants.push({key,geometry,matrix,meta});
 }},Array(3).fill({wood:sprig,leaves:sprig}));
 assert.ok(plants.length>=16);
 const heights=[];
 for(const plant of plants){
  const {matrix:m,key}=plant,q=[m[12],m[14]],radius=.9*Math.hypot(m[0],m[2]);
  const y=placedY(key,plant);heights.push(y);
  assert.ok(Math.abs(y-T.height(...q)-.055)<2e-5);
  for(const id of ['way/240825571','way/272351551'])assert.ok(offsetToWay(q,id)>radius+1.10);
 }
 assert.ok(Math.max(...heights)-Math.min(...heights)>1);
});

test('the south-shore guide follows the bell apron and horizontal stele treads on the climbing path',()=>{
 const compile=require('../tools/zhongting-shore-guide.cjs'),road=Y.CAMPUS.features.find(f=>f.properties.id==='way/240825571');
 const foot=site.world(...site.stations[0]),i=road.geometry.coordinates.findIndex((a,i,line)=>i&&Y.Footprints.distSegment(foot,line[i-1],a)<.01);
 const points=road.geometry.coordinates.slice(i-1,i+1),edge={id:337,source:road.properties.id,points};
 const graph={edges:[{...edge,id:336,points:road.geometry.coordinates.slice(i-2,i)},edge]};
 const xyz=[],packet={points:[],paving:[]};
 function quad(x,X,level){
  const corners=[[x,0],[x,1],[X,1],[X,0]],start=packet.points.length/3;
  for(const [a,z] of corners)packet.points.push(a,level(a),z);
  packet.paving.push(...[0,1,2,0,2,3].map(n=>start+n));
 }
 quad(0,6,x=>2-x*.25);               // original uphill paving
 quad(2,3,()=>1.72);quad(3,4,()=>1.50); // exposed level stone treads
 for(const [x,z] of [[0,0],[0,1],[6,1],[0,0],[6,1],[6,0]])xyz.push(x,2.2-x*.25,z,0,1,0,0,0);
 const terrain={...Y.CampusTerrain,ground:(x,z)=>1.88-x*.25};
 const guides=compile({...Y,CampusTerrain:terrain},graph,packet,()=>xyz);
 assert.deepEqual(Object.keys(guides),['337']);
 const faces=guides[337];faces.crossingEnd=faces.length/3;
 Y.CampusTerrain.registerDecks(faces);
 for(const [x,y] of [[.5,1.875],[1.99,1.5025],[2.01,1.72],[2.99,1.72],[3.01,1.50],[3.99,1.50],[4.01,.9975],[5.9,.525]]){
  assert.ok(Math.abs(Y.CampusTerrain.walkFloor(x,.45)-y)<.00001);
 }
});
