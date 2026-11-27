const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const scope=vm.createContext({YY:{},atob,Float32Array});
for(const file of ['data','math','geometry','models','footprints','architecture-v30','landscape-v42','campus-terrain','network','water392-road316','south-studentcenter46','road748-join','road745-159','road511-join','road717-join','pond-terrain-profile','water244-details','honghu242-details','walk-route-search','walk-network']){
 vm.runInContext(read('src/'+file+'.js'),scope,{filename:file});
}
const visitor=read('src/app-v29.js');
vm.runInContext(visitor.slice(0,visitor.indexOf('/* Time-based orbit transitions')),scope);
const Y=scope.YY,T=Y.CampusTerrain,paths=Y.Water392Road316;
T.configure(JSON.parse(read('data/campus-relief.json')));
const prepared=path.join(root,'assets/runtime-v46/scene/relief-walkways.json');
const graph={nodes:[{},{}],edges:[{a:0,b:1,points:paths.paths.west243,w:1.6}]};
function checkContact(packet,registered){
 T.registerDecks(packet);
 for(const id of paths.source.values())assert.equal(T.hasFittedPath(id),registered);
 assert.equal(T.hasFittedPath('way/unrelated'),false);
 const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:graph});
 const controls=[
  [-254.3231,-406.3846,.12],[-249.27,-393.82,.12], // two fitted ribbons
  [-255.7042,-406.742,.02],[-253.6464,-407.3652,.02], // former paths on bare land
  [-250.2,-394,.12],[-251.5,-350,.12],[-251.608,-335.979,.12], // all three junctions
 ];
 for(const [x,z,offset] of controls){
  assert(walker.allowed([x,z]),'dry land at '+[x,z]);
  assert(Math.abs(walker.surface(x,z)-T.height(x,z)-offset)<.0002,'contact at '+[x,z]);
  assert.equal(T.walkFloor(x,z,true),null,'ordinary paving never grants a crossing');
 }
 const wet=[-246.7077,-344.4882];
 assert.equal(T.walkFloor(...wet,true),null);
 assert.equal(walker.allowed(wet),false,'superseded line at the 392 shoreline');
}
test('procedural and older walk packets use the same two fitted paths and dry joins',()=>{
 checkContact(null,false);
 checkContact({version:2,tileSize:32,tiles:[]},false);
});
test('prepared garden paving owns both branches and the three-way junction without opening the lake',{skip:!fs.existsSync(prepared)},()=>{
 checkContact(JSON.parse(fs.readFileSync(prepared)),true);
 T.registerDecks(null);
 for(const id of paths.source.values())assert.equal(T.hasFittedPath(id),false);
});

const scene=path.join(root,'assets/runtime-v46/scene/relief-effective.json');
test('the pond entry follows the open east bend and the dry shoulder around the canopy stem',{skip:!fs.existsSync(prepared)||!fs.existsSync(scene)},()=>{
 const {campus}=JSON.parse(fs.readFileSync(scene));
 T.registerDecks(JSON.parse(fs.readFileSync(prepared)));
 const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,campus);
 scope.Y=Y;vm.runInContext(visitor.slice(visitor.indexOf('function landmarkApproach('),visitor.indexOf('function enterFirstPerson(')),scope);
 const entry=scope.landmarkApproach(392),branch=paths.paths.branch481;
 assert.deepEqual(Array.from(entry.p),Array.from(branch[7]));
 assert(Math.abs(entry.yaw-Math.atan2(4.3,-3.5))<1e-8);
 assert.equal(entry.pitch,-.09);
 function travel(line){
  const turn=(a,b)=>Math.atan2(b[0]-a[0],a[1]-b[1]);
  assert(walker.enterNearby(line[0],turn(line[0],line[1])));
  let gap=0;
  for(const b of line.slice(1)){
   const a=walker.position,d=Math.hypot(a[0]-b[0],a[1]-b[1]),count=Math.ceil(d/.05);
   walker.yaw=turn(a,b);
   for(let j=0;j<count;j++)walker.move(1,0,d/count/2.1);
   gap=Math.max(gap,Math.hypot(walker.position[0]-b[0],walker.position[1]-b[1]));
  }
  return gap;
 }
 for(const t of campus.trees.filter(t=>T.fittedPathTrunks.has(t.id))){
  assert(T.hasWalkWalls(...t.point),'rendered lower wood for '+t.id);
  assert.equal(walker.allowed(t.point),false,'trunk core for '+t.id);
 }
 assert(travel(branch.slice(1,3))>1,'the northern path centre is blocked by the visible trunk');
 const shoulder=[branch[1],[-247.25,-392.05],[-246.25,-390.95],[-244.65,-390.9],[-243.65,-391.25],[-243.35,-391.75],branch[3]];
 assert(travel(shoulder)<.001);assert(travel(shoulder.reverse())<.001);
 assert(travel(branch.slice(7,15))<.001);assert(travel(branch.slice(7,15).reverse())<.001);
 assert(travel([entry.p,[-225,-379]])>5,'the bend opens a view onto the pond while its shoreline still stops the visitor');
});


test('guided playback uses the dry shoulders in either direction and highlights each original road',{skip:!fs.existsSync(prepared)||!fs.existsSync(scene)},()=>{
 const {campus}=JSON.parse(fs.readFileSync(scene));
 T.registerDecks(JSON.parse(fs.readFileSync(prepared)));
 const original=campus.network,walk=Y.WalkNetwork.walkingGraph(original),walker=Y.WalkNetwork.createWalker(Y.CAMPUS,campus);
 const adjusted=walk.edges.filter(e=>e!==original.edges[e.id]);
 assert.equal(adjusted.length,3);
 for(const edge of adjusted){
  const old=original.edges[edge.id];
  assert.equal(edge.source,old.source);assert(edge.length>old.length&&edge.length-old.length<2.1);
  for(const [from,to] of [[edge.a,edge.b],[edge.b,edge.a]]){
   const a=original.nodes[from].p,b=original.nodes[to].p,route=Y.WalkNetwork.plan(campus,a,b);
   assert.deepEqual(Array.from(Y.Network.routeEdges(original,route)),[edge.id]);
   assert.deepEqual(Array.from(route.points[0]),Array.from(a));assert.deepEqual(Array.from(route.points.at(-1)),Array.from(b));
   const length=route.points.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p[0]-route.points[i][0],p[1]-route.points[i][1]),0);
   assert(Math.abs(length-route.length)<.00001&&Math.abs(edge.length-length)<.00001);
   assert(walker.enter(a,0));
   for(let d=0;d<length+.105;d+=.105)assert(walker.follow(route,Math.min(d,length),.05),'edge '+edge.id+' at '+d);
   assert(Math.hypot(walker.position[0]-b[0],walker.position[1]-b[1])<.001);
  }
 }
});

test('both overlapping garden entrances retain a single highlight and continuous bridge playback',{skip:!fs.existsSync(scene)},()=>{
 const {campus}=JSON.parse(read('assets/runtime-v46/scene/relief-effective.json'));
 const g=Y.WalkNetwork.walkingGraph(campus.network);
 scope.Y=Y;
 vm.runInContext(visitor.slice(visitor.indexOf('const browseBridgeSources='),visitor.indexOf('function planRoute(')),scope);
 for(const [entry,bridgeId,otherEnd,shared] of [[1181,696,644,690],[1188,393,376,694]]){
  const entrance=g.edges[entry];
  const start=entry===1181?entrance.b:entrance.a;
  for(const [a,b] of [[start,otherEnd],[otherEnd,start]]){
   const r=Y.Network.routeNodes(g,g.nodes[a],g.nodes[b]),physical=Y.Network.pathEdges(g,r.nodeIds);
   assert(physical.includes(bridgeId)&&physical.includes(entry)&&!physical.includes(shared));
   const highlights=Y.Network.routeEdges(g,r);
   assert.equal(highlights.length,physical.length+1);assert.equal(highlights.at(-1),shared);
   const spans=scope.browseBridgeSpans(g,r,physical);
   assert(spans.some(([lo,hi])=>hi>lo&&lo>=0&&hi<=r.length+1e-7));
  }
 }
});
