const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=path.join(__dirname,'../src'),Y={CAMPUS:require('../data/campus.json'),Architecture30:{}},env=vm.createContext({YY:Y,Float32Array});
for(const name of ['math','geometry','visibility','network','science1-west-entry15','science-one-forecourt','walk-route-search','walk-network','campus-arrivals']){
 vm.runInContext(fs.readFileSync(path.join(src,name+'.js'),'utf8'),env,{filename:name});
}
const S=Y.ScienceOneForecourt,fr=Y.Science1WestEntry15.frame(),local=p=>fr.local([p[0],0,p[1]]),distance=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
const features=Y.CAMPUS.features,roads=features.filter(f=>f.properties.pickId===321||f.properties.pickId===322),graph=Y.Network.build(roads.map(f=>({points:f.geometry.coordinates,w:f.properties.width,name:f.properties.label,kind:f.properties.tags.highway,source:f.properties.id})));
// Load the pond routing extension after building this local two-way fixture.
vm.runInContext(fs.readFileSync(path.join(src,'water392-road316.js'),'utf8'),env);
const H=require('../tools/science-one-west-walk.cjs');
test('the real west gate staircase is harvested without the canopy, ceiling or interior',()=>{
 assert.equal(H.part('s15-west-step-4',15),'solid');assert.equal(H.part('s15-west-central-glass',15),'wall');
 for(const key of ['s15-west-canopy','s15-west-recess-ceiling','s15-west-recess-back'])assert.equal(H.part(key,15),null);
 assert.equal(H.part('s15-west-landing',16),null);
 const parts={};
 function register(part,y,z,w,h,d){H.record(parts,'s15-west-'+part,Y.M.transform(fr.world(0,y,z),[w,h,d],fr.r));}
 register('landing',.27,.5,12,.54,2.2);register('step-2',.09,2.51,12,.18,.4);
 register('recess-floor',.27,-1.42,10.7,.54,2.85);register('central-glass',2.2,-.82,6.8,3.3,.045);
 assert(Math.abs(Math.max(...H.area(parts).ring.map(q=>local(q)[2]))-2.71)<1e-4);
 const flight=Y.ScienceOneForecourt.stairFlight,steps=new Map();
 flight.emit({add(k,g,m){steps.set(k,m);H.record(parts,k,m);}});
 const heights=[.54],noses=[1.95];
 for(let i=1;i<=4;i++){
  const key='s15-west-step-'+i,orig=new Float32Array(28);orig[21]=15;
  const m=steps.get(key)||flight.fit(key,orig,null,Y.Geo.box()).data;
  assert.equal(H.part(key,15),'solid');heights.push(m[13]+m[5]/2);
  noses.push(local([m[12]+m[8]/2,m[14]+m[10]/2])[2]);
 }
 for(let i=1;i<=4;i++){assert(Math.abs(noses[i]-noses[i-1]-.32)<.0001);assert(Math.abs(heights[i-1]-heights[i]-.088)<1e-6);}
 assert(Math.abs(heights[4]-flight.apronLevel-.088)<1e-6);
 const ring=H.area(parts).ring.map(local);
 for(const [u,,v] of ring){assert(Math.abs(u)<=6.001);assert(v>=-.799&&v<=3.231);}
 assert(Math.abs(Math.max(...ring.map(p=>p[2]))-flight.toe)<1e-4);
 assert(Math.abs(Math.min(...ring.map(p=>p[2]))+.7975)<1e-4);assert.equal(H.area({}),null);
});
test('the paved turn retains its three graph edges and keeps the route strip out of the raised steps',()=>{
 const walking=Y.WalkNetwork.walkingGraph(graph),affected=graph.edges.filter(S.adjacent);assert.equal(affected.length,3);
 for(const e of affected){
  const {points,jointNode}=S.passage(e);assert(distance(walking.nodes[jointNode].p,S.joint)<.001);
  assert.deepEqual(JSON.stringify(walking.edges[e.id].points),JSON.stringify(points));
  const v=S.guide(e).v;
  for(let i=0;i<v.length;i+=24){
   const xyz=[i,i+8,i+16].map(j=>local([v[j],v[j+2]]));
   for(let a=0;a<=12;a++)for(let b=0;b<=12-a;b++){
    const u=(a*xyz[0][0]+b*xyz[1][0]+(12-a-b)*xyz[2][0])/12,z=(a*xyz[0][2]+b*xyz[1][2]+(12-a-b)*xyz[2][2])/12;
    assert(Math.abs(u)>=6||z>Y.ScienceOneForecourt.stairFlight.toe,'guide overlaps flight at '+[u,z]);
   }
  }
 }
 for(const e of graph.edges.filter(e=>e.source==='way/993418137'&&!S.adjacent(e)))assert.equal(walking.edges[e.id],e);
});
test('the three connected paths end at the forecourt, and both viewing distances use the mapped approach',()=>{
 const frontage=roads.find(f=>f.properties.pickId===321).geometry.coordinates,side=roads.find(f=>f.properties.pickId===322).geometry.coordinates;
 for(const start of [frontage[0],frontage.at(-1),side.at(-1)]){
  const r=Y.CampusArrivals.plan({network:graph},start,15);assert(r&&!r.mapOnly);
  assert.equal(r.arrivalKind,'porch');assert(distance(r.points.at(-1),S.joint)<.001);
 }
 for(const aspect of [.46,1.6]){
  const p=Y.CampusArrivals.approach({network:graph},15,aspect).p,[u,,v]=local(p);
  assert(u>2.4&&u<2.52&&v>8.9&&v<15.3);
 }
});

test('west frontage guide packets store the road and flagstone elevations before drawing the highlight',()=>{
 const strip={v:new Float32Array([0,.32,0,0,1,0,0,0, 0,.32,2,0,1,0,0,0, 2,.15,0,0,1,0,0,0])};
 const site={ScienceOneForecourt:{guide:e=>e.id===9?strip:null},
  CampusTerrain:{height:()=>3,warp:(_key,g)=>({v:g.v.map((v,i)=>i%8===1?v+3:v)})}};
 const paving={points:[0,3.18,0,0,3.18,1,1,3.18,0],paving:[0,1,2]};
 const {9:xyz,...rest}=H.guides(site,{edges:[{id:9},{id:10}]},paving);
 assert.deepEqual(rest,{});
 const levels=new Set(xyz.filter((_,i)=>i%3===1).map(y=>y.toFixed(2)));
 assert.deepEqual(levels,new Set(['3.12','3.18']));
});
test('a guide using only the west porch roads follows each fitted bend in both directions',()=>{
 const walking=Y.WalkNetwork.walkingGraph(graph);
 for(const e of graph.edges.filter(S.adjacent)){
  const points=walking.edges[e.id].points;
  for(const expected of [points,points.slice().reverse()]){
   const route=Y.WalkNetwork.plan({network:graph},expected[0],expected.at(-1));
   assert.deepEqual(Array.from(route.points,p=>Array.from(p)),Array.from(expected,p=>Array.from(p)));
   const length=route.points.slice(1).reduce((sum,p,i)=>sum+distance(p,route.points[i]),0);
   assert(Math.abs(route.length-length)<1e-6);
  }
 }
});

test('soil beneath the stone apron ends at its perimeter on each terrain layer',()=>{
 const ctx=vm.createContext({YY:{CAMPUS:Y.CAMPUS,Architecture30:{}},Float32Array,atob});
 for(const name of ['math','geometry','footprints','science1-west-entry15','science-one-forecourt','campus-terrain']){
  vm.runInContext(fs.readFileSync(path.join(src,name+'.js'),'utf8'),ctx);
 }
 const {Geo,CampusTerrain,Footprints}=ctx.YY;
 CampusTerrain.configure(...['campus-relief','terrain-ground-faces'].map(name=>require('../data/'+name+'.json')));
 const ground=new Geo.Geometry();
 ground.quad(...[[-9,1],[-9,8],[9,8],[9,1]].map(([u,v])=>fr.world(u,.03,v)));
 for(const key of ['mapped-green-pond-ground-cut-4','campus-land-pond-ground-cut-2','geographic-basemap-pond-ground-cut-1']){
  const points=CampusTerrain.warp(key,ground).v,triangles=[];
  for(let i=0;i<points.length;i+=24){
   triangles.push([0,8,16,0].map(k=>[points[i+k],points[i+k+2]]));
  }
  for(const [u,v,covered] of [[-5.481,4.196,false],[.57,3.81,false],[5.64,4.2,false],[-7.6,4.11,true],[.62,6.92,true]]){
   const [x,,z]=fr.world(u,0,v);
   assert.equal(triangles.some(t=>Footprints.insideRing([x,z],t)),covered,key+' at '+[u,v]);
  }
 }
});
