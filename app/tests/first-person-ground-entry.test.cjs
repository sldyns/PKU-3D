const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {APP,load}=require('./campus338-model-helper.cjs');
const {Y}=load(),source=fs.readFileSync(path.join(APP,'src/app-v29.js'),'utf8');
// Run the maintained navigation and walker factory, without starting the UI.
const nav=vm.createContext({YY:{Footprints:Y.Footprints}});
vm.runInContext(fs.readFileSync(path.join(APP,'src/network.js'),'utf8'),nav);
vm.runInContext(fs.readFileSync(path.join(APP,'src/walk-route-search.js'),'utf8'),nav);
vm.runInContext(source.split('/* Campus viewer */')[0],nav);
const factoryStart=source.indexOf('function makeWalker(){'),factoryEnd=source.indexOf('function enterFirstPerson(');
assert(factoryStart>0&&factoryEnd>factoryStart,'maintained makeWalker boundary exists');
function setup(roads,features=Y.CAMPUS.features,runtime=Y,fenceRuns=[]){
 const graph=nav.YY.Network.build(roads),ctx=vm.createContext({Y:{...runtime,FirstPerson:nav.YY.FirstPerson},D:{features},by:new Map(features.map(f=>[f.properties.pickId,f])),F:Y.Footprints,campus:{network:graph,fenceRuns},stoneCrossings:new Map()});
 ctx.YY=ctx.Y;
 vm.runInContext(fs.readFileSync(path.join(APP,'src/walk-network.js'),'utf8'),ctx);
 vm.runInContext(source.slice(factoryStart,factoryEnd),ctx);
 return {walk:ctx.makeWalker(),graph,approach:ctx.landmarkApproach};
}
const cutModules=[['008',Y.Building008],['080',Y.Building080],['195',Y.StudentCenterSouth46]];
function cutFixture(model){
 const ring=model.groundCut.excavationRing||model.groundCut.ring;
 const inside=ring.slice(0,-1).reduce((p,q)=>[p[0]+q[0]/(ring.length-1),p[1]+q[1]/(ring.length-1)],[0,0]);
 assert(Y.Footprints.inside(inside,{type:'Polygon',coordinates:[ring]}),'fixture seed lies in actual registered excavation');
 const outside=[Math.max(...ring.map(p=>p[0]))+4,inside[1]],far=[outside[0]+15,outside[1]];
 return {inside,outside,roads:[{points:[inside,outside,far],w:4}]};
}
for(const [id,model]of cutModules){
 test(`free entry excludes actual ${id} excavation; ordinary ground remains usable`,()=>{
  const {inside,outside,roads}=cutFixture(model),{walk}=setup(roads,[]);
  // Empty building fixtures isolate the real excavation registration as the obstacle.
  assert.equal(walk.groundClear(inside),false);assert(walk.enter(inside));const component=walk.component;
  assert(walk.enterNearby(inside,Math.PI/2));assert.equal(walk.component,component);
  assert(walk.groundClear(walk.position,1.2));assert(walk.allowed(walk.position));
  assert(walk.enterNearby(outside,Math.PI/2));const before=walk.position.slice();
  for(let i=0;i<20;i++)walk.move(1,0,.05);
  assert(Math.abs(Math.hypot(walk.position[0]-before[0],walk.position[1]-before[1])-2.1)<1e-7);
 });
 test(`manual walking stops at ${id} excavation; route planning is retained`,()=>{
  const {inside,outside,roads}=cutFixture(model),{walk,graph}=setup(roads,[]);
  const before=JSON.stringify(graph),route=nav.YY.Network.route(graph,outside,inside);assert(route,'source road through excavation remains routable');
  assert(walk.enter(outside,-Math.PI/2));
  for(let i=0;i<400;i++)walk.move(1,0,.05);
  assert(walk.groundClear(walk.position,.3),'manual movement stops outside unsupported ground');
  assert(walk.position[0]<outside[0]-1,'movement reached the boundary rather than being disabled');
  const held=walk.position.slice();assert.equal(walk.follow(route,route.length),false);
  assert.deepEqual(walk.position,held,'rejected route progress holds the last valid view');
  assert.equal(JSON.stringify(graph),before,'entry and movement never modify the road graph');
  assert.equal(JSON.stringify(nav.YY.Network.route(graph,outside,inside)),JSON.stringify(route),'planner result remains identical');
 });
}
test('195 platform entry moves to its real connected ordinary road',()=>{
 const ids=new Set(['way/33455720','way/1100981979','way/1159305417']);
 const roads=Y.CAMPUS.features.filter(f=>ids.has(f.properties.id));assert.equal(roads.length,3);
 const {walk,graph}=setup(roads.map(f=>({points:f.geometry.coordinates,w:f.properties.width,source:f.properties.id})));
 const selected=Y.CAMPUS.features.find(f=>f.properties.pickId===195),before=JSON.stringify(graph);
 assert(walk.enter(selected.properties.centre));const component=walk.component;
 assert.equal(walk.groundClear(walk.position),false,'mapped entrance starts in the raised bridge/court registration');
 assert(walk.enterNearby(selected.properties.centre,-1.627));assert.equal(walk.component,component);
 const street=roads.find(f=>f.properties.id==='way/33455720').geometry.coordinates;
 assert(street.slice(1).some((b,i)=>Y.Footprints.distSegment(walk.position,street[i],b)<1e-6),'free view lands on the actual eastern street centerline');
 assert(walk.groundClear(walk.position,1.2));assert(walk.allowed(walk.position));
 for(let i=0;i<22;i++)walk.move(1,0,.05);
 assert(walk.groundClear(walk.position,.3),'1.1 seconds toward the entrance remains on ordinary ground');
 assert.equal(JSON.stringify(graph),before);
});
test('local collision lookup preserves thin cell-boundary and oversized obstacles',()=>{
 const box=(bounds,id)=>({properties:{kind:'building',id,bounds},geometry:{type:'Polygon',coordinates:[[[bounds[0],bounds[1]],[bounds[2],bounds[1]],[bounds[2],bounds[3]],[bounds[0],bounds[3]],[bounds[0],bounds[1]]]]}});
 const roads=[{points:[[0,0],[50,0]],w:4}],{walk}=setup(roads,[box([23.95,-1,24.05,1],'thin')]);
 assert(!walk.clear([23.8,0],.28));assert(walk.clear([24.4,0],.28));assert(walk.crosses([23,0],[25,0]));assert(walk.crosses([-1000,0],[1000,0]));
 const wide=setup(roads,[box([-1200,-1200,1200,1200],'wide')]).walk;
 assert(!wide.clear([0,0],.28));assert(wide.clear([1300,0],.28));assert(wide.snapBlocked([0,0]));
});
test('road width and overlapping sport surfaces survive local lookup at a cell boundary',()=>{
 const features=[{properties:{kind:'road',width:4,bounds:[24,-10,24,10]},geometry:{type:'LineString',coordinates:[[24,-10],[24,10]]}},{properties:{kind:'sport',bounds:[23,-1,25,1]},geometry:{type:'Polygon',coordinates:[[[23,-1],[25,-1],[25,1],[23,1],[23,-1]]]}}];
 const {walk}=setup([{points:[[24,-10],[24,10]],w:4}],features),base=Y.Landscape42?.elevation(25.8,0)||0;
 assert(Math.abs(walk.surface(25.8,0)-base-.12)<1e-9);assert(Math.abs(walk.surface(24,0)-(Y.Landscape42?.elevation(24,0)||0)-.20)<1e-9);
});

test('visitors can approach either tablet from the street but cannot enter its raised planting bed',()=>{
 vm.runInNewContext(fs.readFileSync(path.join(APP,'src/central-landmarks.js'),'utf8'),{YY:Y});
 const world=Y.StudentCenterSouth46.world,tablets=Y.NewSunTablet;
 for(const [i,site] of [tablets,tablets.north].entries()){
  const view=tablets.approach(i===1,1.5),rear=world([site.u+.5,site.v]),outer=world([site.u+tablets.bed.front+.36,site.v]);
  const graph=[{points:[view.p,outer],w:2}];
  const {walk}=setup(graph,[]);
  assert(walk.clear(view.p,.28)&&walk.clear(outer,.28));
  assert.equal(walk.clear(rear,0),false);
  assert(walk.crosses(view.p,rear));
  assert(walk.enterNearby(view.p,view.yaw));
  for(let n=0;n<45;n++){
   walk.move(1,0,.05);
   assert(walk.clear(walk.position,.28));
  }
  const [u,v]=Y.StudentCenterSouth46.local(walk.position);
  assert.ok(u>site.u+tablets.bed.front+.275&&u<site.u+tablets.bed.front+.46);
  assert.ok(Math.abs(v-site.v)<tablets.bed.half);
 }
});

function terrainWalker(ids,t){
 const index=path.join(APP,'assets/runtime-v46/scene/relief-walkways.json');
 if(!fs.existsSync(index)){t.skip('The packaged walking surface index is generated by the site build');return;}
 const local=vm.createContext({YY:{...Y},atob});
 vm.runInContext(fs.readFileSync(path.join(APP,'src/campus-terrain.js'),'utf8'),local);
 const terrain=local.YY.CampusTerrain;
 terrain.configure(JSON.parse(fs.readFileSync(path.join(APP,'data/campus-relief.json'),'utf8')));
 terrain.registerDecks(JSON.parse(fs.readFileSync(index,'utf8')));
 const roads=Y.CAMPUS.features.filter(f=>ids.includes(f.properties.pickId));
 return {terrain,...setup(roads.map(f=>({points:f.geometry.coordinates,w:f.properties.width})),Y.CAMPUS.features,local.YY)};
}
test('the east library porch admits a pedestrian in both directions and stops them at the doors',t=>{
 const fixture=terrainWalker([444,625,626,483],t);if(!fixture)return;
 const {walk}=fixture;
 assert.ok(walk.enter([46,153.8],-Math.PI/2));
 for(let i=0;i<200;i++)walk.move(1,0,.05);
 assert.ok(walk.position[0]>29.39&&walk.position[0]<30,'reach the outdoor side of the closed door '+walk.position);
 assert.ok(!walk.allowed([28.5,153.8])&&!walk.allowed([34,147.5])&&!walk.allowed([34,157.5]));
 for(let i=0;i<160;i++)walk.move(-1,0,.05);
 assert.ok(walk.position[0]>45,'descend the same steps and return to the exterior path');
});
test('walking straight from the museum visitor entrance follows the paving to the platform',t=>{
 const fixture=terrainWalker([29],t);if(!fixture)return;
 const {walk,approach}=fixture,entrance=approach(57);
 assert.ok(walk.enterNearby(entrance.p,entrance.yaw));
 const dt=.030,steps=223;
 for(const direction of [1,-1]){
  for(let i=0;i<steps;i++){
   const h=walk.supportHeight();
   assert.ok(walk.move(direction,0,dt));
   assert.ok(Math.abs(walk.supportHeight()-h)<.025,'the visitor crosses the entrance joint without a ledge');
  }
  if(direction===1)assert.ok(Math.hypot(walk.position[0]+350.28,walk.position[1]+.22)<.08,'arrive on the museum platform');
 }
 assert.ok(Math.hypot(...walk.position.map((n,i)=>n-entrance.p[i]))<.001,'return to the pond path');
});

test('the Jingyuan memorial has a four-metre main stone, the original rear peak and an open cobbled side path',t=>{
 const fixture=terrainWalker([423],t);if(!fixture)return;
 const {terrain,walk}=fixture,[cx,cz]=Y.CAMPUS.features.find(f=>f.properties.pickId===1117).properties.centre;
 // Probe the actual baked collision faces just below and above each stone tip.
 for(const [u,v,height] of [[-3.75,.785,4],[1.85,-.21,1.954]]){
  const x=cx+u,z=cz+v,bed=terrain.walkFloor(x,z);
  assert.ok(Number.isFinite(bed),'paving directly under the registered peak');
  assert.ok(terrain.wallHits(x,z,bed+height-.02,bed+height-.01,.015),'stone reaches its registered height');
  assert.equal(terrain.wallHits(x,z,bed+height+.01,bed+height+.02,.015),false);
 }
 const side=[[-7.02,2.22],[-6.38,.90],[-5.06,-.11],[-3.85,-.24],[-1.40,-.42]].map(([u,v])=>[cx+u,cz+v]);
 assert.ok(walk.enterNearby(side[0],0));
 for(const [x,z] of [...side.slice(1),...side.slice(0,-1).reverse()]){
  const dx=x-walk.position[0],dz=z-walk.position[1],length=Math.hypot(dx,dz),steps=Math.ceil(length/.08);
  walk.yaw=Math.atan2(dx,-dz);
  for(let i=0;i<steps;i++){
   const h=walk.supportHeight();assert.ok(walk.move(1,0,length/steps/2.1));
   assert.ok(Number.isFinite(terrain.walkFloor(...walk.position)),'continuous cobbled floor between the stones');
   assert.ok(Math.abs(walk.supportHeight()-h)<.025,'no ledge at the buried plinth');
  }
  assert.ok(Math.hypot(walk.position[0]-x,walk.position[1]-z)<.001);
 }
});

test('a generic building visit faces the selected footprint from an open road or an open courtyard',()=>{
 for(const [id,roads] of [
  [48,[{points:[[4,73.5],[55,73.5]],w:3}]],
  [376,[]]
 ]){
  const feature=Y.CAMPUS.features.find(f=>f.properties.pickId===id);
  const {walk}=setup(roads),view=walk.placeApproach(feature,0);
  assert.ok(view&&walk.clear(view.p,1.2)&&walk.canStand(view.p));
  if(roads.length)assert.ok(Math.abs(view.p[1]-73.5)<1e-8);
  assert.ok(walk.enterNearby(view.p,view.yaw));
  const [x,z]=feature.properties.centre,dx=x-view.p[0],dz=z-view.p[1];
  assert.ok((Math.sin(view.yaw)*dx-Math.cos(view.yaw)*dz)/Math.hypot(dx,dz)>.8);
  for(let i=0;i<20;i++)walk.move(1,0,.05);
  assert.ok(Math.hypot(walk.position[0]-view.p[0],walk.position[1]-view.p[1])>2);
 }
});

test('opaque perimeter sections block the visitor and sight lines, while a gap stays open',()=>{
 const fenceRuns=[{style:'rubble',a:[-10,0],c:[-2,0]},{style:'rubble',a:[2,0],c:[10,0]}];
 const {walk}=setup([],[],Y,fenceRuns);
 assert.ok(walk.crosses([-5,-3],[-5,3]));
 assert.ok(!walk.crosses([0,-3],[0,3]));
 assert.ok(!walk.clear([-5,.3],.28));
 assert.ok(walk.clear([0,0],1.2));
 assert.ok(walk.enterNearby([-5,3],0));
 for(let i=0;i<60;i++)walk.move(1,0,.05);
 assert.ok(walk.position[1]>.45&&walk.position[1]<.65);
 assert.ok(walk.enterNearby([0,3],0));
 for(let i=0;i<60;i++)walk.move(1,0,.05);
 assert.ok(walk.position[1]<-3);
});

test('walkers enter the two Wusi courts through the gap in the drawn wire fence',()=>{
 const z=x=>538.018+(x-321.93)*(535.375-538.018)/(363.795-321.93);
 const runs=[[356,360.2],[363.2,363.795]].map(([x,y])=>({
  source:'shared-basketball-football-v36',a:[x,z(x)],c:[y,z(y)],height:3.8,mesh:true
 }));
 const {walk,approach}=setup([],Y.CAMPUS.features.filter(f=>[288,289].includes(f.properties.pickId)),Y,runs);
 for(const id of [288,289]){
  const view=approach(id);assert.ok(walk.enterNearby(view.p,view.yaw));
  assert.deepEqual(Array.from(walk.position),Array.from(view.p));
  for(let i=0;i<50;i++)assert.ok(walk.move(1,0,.05));
  assert.ok(Math.hypot(walk.position[0]-view.p[0],walk.position[1]-view.p[1])>5);
  const side=walk.position[1]-z(walk.position[0]);assert.ok(id===288?side>2:side< -2);
 }
 const x=358,from=[x,z(x)-2],to=[x,z(x)+2];
 assert.ok(walk.crosses(from,to));assert.ok(!walk.crosses(from,to,true));
 assert.ok(walk.enterNearby(from,Math.PI));
 for(let i=0;i<45;i++)walk.move(1,0,.05);
 assert.ok(walk.position[1]<z(x)-.28&&walk.position[1]>from[1]+1);
});

test('a visitor follows the drawn shoulder at curved roads and their square ends',()=>{
 const points=[[240,0],[240,22],[260,22]],width=4;
 const feature={properties:{kind:'road',width,bounds:[240,0,260,22]},geometry:{type:'LineString',coordinates:points}};
 const {walk}=setup([{points,w:width}],[feature]);
 const v=new Float32Array(Y.Geo.ribbon(points,width,.12).v),faces=[];
 for(let i=0;i<v.length;i+=24)faces.push([0,8,16,0].map(j=>[v[i+j],v[i+j+2]]));
 let hits=0,soil=0;
 for(let x=237.13;x<263;x+=.47)for(let z=-1.87;z<24;z+=.43){
  const p=[x,z],paved=faces.some(ring=>Y.Footprints.insideRing(p,ring));
  const base=(Y.CampusTerrain?.height(x,z)||0)+(Y.Landscape42?.elevation(x,z)||0);
  const expected=paved?.12:.02;
  assert(Math.abs(walk.surface(x,z)-base-expected)<1e-6,`wrong support at ${p}`);
  if(paved)hits++;else soil++;
 }
 assert(hits>500&&soil>500);
});

test('the Langrun southeast bridge road joint keeps its paved height at the rounded ribbon cap',()=>{
 const approach=Y.CAMPUS.features.find(f=>f.properties.id==='way/33457271');
 const [tip,next]=approach.geometry.coordinates;
 const {walk}=setup([{points:approach.geometry.coordinates,w:approach.properties.width}],[approach]);
 const len=Math.hypot(next[0]-tip[0],next[1]-tip[1]);
 const point=metres=>tip.map((v,i)=>v+metres*(next[i]-v)/len);
 const offset=p=>walk.surface(...p)-walk.ground(...p);
 for(const d of [0,.0002,.001])assert(Math.abs(offset(point(d))-.12)<1e-6);
 assert(offset(point(-.01))<.10);
});
