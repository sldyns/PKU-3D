const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const scope=vm.createContext({YY:{},atob,Float32Array});
for(const file of ['data','math','geometry','models','footprints','architecture-v30','landscape-v42','campus-terrain','network','water392-road316','south-studentcenter46','road748-join','road745-159','road511-join','road717-join','pond-terrain-profile','water244-details','honghu242-details','qiu-north-plaza','walk-route-search','walk-network']){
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
 scope.by=new Map(Y.CAMPUS.features.map(f=>[f.properties.pickId,f]));
 scope.Y=Y;vm.runInContext(visitor.slice(visitor.indexOf('const diningApproaches='),visitor.indexOf('function syncLandmarkWalks('))+'\n'+visitor.slice(visitor.indexOf('function landmarkApproach('),visitor.indexOf('function enterFirstPerson(')),scope);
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
 const gardenSources=new Set([paths.source.get(243),paths.source.get(481)]);
 const adjusted=walk.edges.filter(e=>gardenSources.has(e.source)&&e!==original.edges[e.id]);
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

test('the two Weixiu bridges carry the native capsule on their drawn road facets and stop it at the water', {skip:!fs.existsSync(prepared)||!fs.existsSync(scene)},()=>{
 const {campus}=JSON.parse(fs.readFileSync(scene));
 T.registerDecks(JSON.parse(fs.readFileSync(prepared)));
 const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,campus),sources=['way/1159153756','way/1159153759'];
 const ways=Y.CAMPUS.features.filter(f=>sources.includes(f.properties.id));
 assert.equal(ways.length,2);
 for(const feature of ways){
  const props=feature.properties,points=feature.geometry.coordinates;
  assert.equal(props.tags.bridge,'yes');assert.equal(props.tags.layer,'1');
  const road=Y.Geo.ribbon(points,props.width,.12);
  const mesh=T.warp('roads-pond-ground-cut-5',Y.Landscape42.warp(road)).v;
  let compared=0;
  for(let k=0;k<mesh.length;k+=24){
   const xs=[mesh[k],mesh[k+8],mesh[k+16]],zs=[mesh[k+2],mesh[k+10],mesh[k+18]];
   if(Math.abs((xs[1]-xs[0])*(zs[2]-zs[0])-(xs[2]-xs[0])*(zs[1]-zs[0]))<.001)continue;
   const x=xs.reduce((a,b)=>a+b)/3,z=zs.reduce((a,b)=>a+b)/3,top=(mesh[k+1]+mesh[k+9]+mesh[k+17])/3;
   const floor=T.walkFloor(x,z,true);assert.notEqual(floor,null);
   assert.ok(Math.abs(floor-top)<.00002);assert.equal(T.walkFloor(x,z,true,top-.04),null);
   compared++;
  }
  assert.ok(compared>=3);
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
   for(const away of [-3.25,3.25]){
    const p=[(a[0]+b[0])/2-away*dz/length,(a[1]+b[1])/2+away*dx/length];
    assert.equal(T.walkFloor(...p,true),null);assert.equal(walker.clear(p,.28),false);
   }
  }
 }
 const affected=new Set([1726,1730,1735,1736,1737,1803,1804]);
 const edges=campus.network.edges.filter(e=>affected.has(e.id));assert.equal(edges.length,7);
 for(const edge of edges)for(const path of [edge.points,edge.points.slice().reverse()]){
  walker.position=path[0];walker.supportPoint=null;assert(walker.allowed(path[0]));
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.14);
   for(let j=1;j<=n;j++)assert(walker.tryStep(a.map((v,k)=>v+(b[k]-v)*j/n)),String(edge.id));
  }
 }
});

test('Centennial Hall plaza map, guide and feet pass the same stone planter on the paved side',
 {skip:!fs.existsSync(prepared)||!fs.existsSync(scene)},()=>{
 const {campus}=JSON.parse(fs.readFileSync(scene));
 T.registerDecks(JSON.parse(fs.readFileSync(prepared)));
 const source='way/1098564182',feature=Y.CAMPUS.features.find(f=>f.properties.id===source);
 const same=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<.001;
 const raw=campus.network.edges.find(e=>e.source===source&&same(e.points[0],[43.095,429.282]));
 assert.ok(raw,'the surveyed approach is still in the prepared network');
 const graph=Y.WalkNetwork.walkingGraph(campus.network),edge=graph.edges[raw.id],line=edge.points;
 assert.ok(line.length>2&&same(line[0],raw.points[0])&&same(line.at(-1),raw.points.at(-1)));
 const plan=feature.properties.modelPlan.coordinates,start=plan.findIndex(p=>same(p,line[0]));
 assert.ok(start>=0);
 assert.ok(line.every((p,i)=>plan[start+i]&&same(plan[start+i],p)));
 const ribbon=Y.WalkNetwork.hallGuide(Y.Geo.ribbon(raw.points,1.8,.32)).v;
 assert.equal(ribbon.length,48*(line.length-1));
 for(let i=0;i<ribbon.length;i+=48){
  for(const [a,b,point] of [[0,40,line[i/48]],[8,16,line[i/48+1]]]){
   const centre=[(ribbon[i+a]+ribbon[i+b])/2,(ribbon[i+a+2]+ribbon[i+b+2])/2];
   assert.ok(same(centre,point),'the route strip is centred on the plotted bend');
  }
 }
 const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,campus);
 function obstruction(points){
  walker.position=points[0];walker.supportPoint=null;
  assert.ok(walker.allowed(points[0])&&walker.canStand(points[0]));
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.08);
   for(let j=1;j<=n;j++){
    const p=[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n];
    if(!walker.tryStep(p))return p;
   }
  }
  return null;
 }
 for(const backwards of [false,true]){
  const route=Y.Network.routeNodes(graph,graph.nodes[backwards?edge.b:edge.a],graph.nodes[backwards?edge.a:edge.b]);
  const expected=backwards?line.slice().reverse():line;
  assert.equal(route.points.length,expected.length);
  assert.ok(route.points.every((p,i)=>same(p,expected[i])));
  assert.equal(obstruction(route.points),null);
  const hit=obstruction(backwards?raw.points.slice().reverse():raw.points);
  assert.ok(hit,'the old straight route must still stop at the planter');
  const feet=walker.surface(...hit);
  assert.ok(T.wallHits(...hit,feet+.23,feet+1.68,.22),'the original stone rim remains solid');
 }
});

test('the north library footway, its two connections and their route strips clear the annex plinth',{skip:!fs.existsSync(scene)},()=>{
 const f=Y.CAMPUS.features.find(f=>f.properties.id==='way/1099363912'),p=f.properties;
 const points=f.geometry.coordinates,{campus}=JSON.parse(fs.readFileSync(scene));
 const fitted=Y.WalkNetwork.walkingGraph(campus.network),walker=Y.WalkNetwork.createWalker(Y.CAMPUS,campus);
 const ribbon=line=>Float32Array.from(Y.Geo.ribbon(line,p.width,.12).v);
 assert.deepEqual(Y.WalkNetwork.fitPavedWays(ribbon(points)),ribbon(p.modelPlan.coordinates));
 assert.equal(walker.allowed([57.135,88.301]),false);
 let connections=0;
 for(const edge of campus.network.edges.filter(e=>e.source===p.id)){
  const guide=Y.WalkNetwork.footwayGuide(Y.Geo.ribbon(edge.points,1.8,.32));
  if(!guide)continue;
  connections++;
  const line=fitted.edges[edge.id].points;
  for(const [a,b,i] of [[0,40,0],[8,16,1]]){
   assert.ok(Math.hypot((guide.v[a]+guide.v[b])/2-line[i][0],(guide.v[a+2]+guide.v[b+2])/2-line[i][1])<.0001);
  }
  for(const [a,b] of [line,[...line].reverse()]){
   walker.position=a;walker.supportPoint=null;
   const steps=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.10);
   for(let j=1;j<=steps;j++)assert.ok(walker.tryStep([a[0]+(b[0]-a[0])*j/steps,a[1]+(b[1]-a[1])*j/steps]));
  }
 }
 assert.equal(connections,3);
});

test('the gym west aisle crosses the stone apron and clears the arena wall on the way to both southern forks',
 {skip:!fs.existsSync(scene)},()=>{
 const {campus}=JSON.parse(fs.readFileSync(scene)),graph=Y.WalkNetwork.walkingGraph(campus.network);
 const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,campus);
 for(const f of Y.QiuNorthPlaza.westWays){
  const ribbon=line=>Float32Array.from(Y.Geo.ribbon(line,f.properties.width,.12).v);
  assert.deepEqual(Y.WalkNetwork.fitPavedWays(ribbon(f.geometry.coordinates)),ribbon(f.properties.modelPlan.coordinates));
 }
 function reaches(points){
  walker.position=points[0];walker.supportPoint=null;
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],steps=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.06);
   for(let j=1;j<=steps;j++)if(!walker.tryStep([a[0]+(b[0]-a[0])*j/steps,a[1]+(b[1]-a[1])*j/steps]))return false;
  }
  return true;
 }
 const edges=campus.network.edges.filter(e=>Y.QiuNorthPlaza.westPassage(e.source,...e.points));
 assert.equal(edges.length,4);
 for(const edge of edges){
  const line=graph.edges[edge.id].points;
  assert.ok(reaches(line)&&reaches(line.slice().reverse()));
  const guide=Y.WalkNetwork.footwayGuide(Y.Geo.ribbon(edge.points,1.8,.32)).v;
  assert.equal(guide.length,(line.length-1)*48);
  for(let i=0;i<line.length-1;i++){
   const k=i*48;
   assert.ok(Math.hypot((guide[k+8]+guide[k+16])/2-line[i+1][0],(guide[k+10]+guide[k+18])/2-line[i+1][1])<.0001);
  }
 }
 const before=edges.find(e=>e.points.some(p=>p[0]===394.215));
 assert.equal(reaches(before.points),false);
 assert.equal(walker.allowed([395.702,470.853]),false);
 for(const ring of Y.QiuNorthPlaza.westApron){
  const x=ring.reduce((s,p)=>s+p[0],0)/4,z=ring.reduce((s,p)=>s+p[1],0)/4;
  assert.ok(Math.abs(walker.surface(x,z)-T.ground(x,z)-.12)<.001);
 }
});

test('a guide sharing the junction of a fitted humanities spur retains its own direction',()=>{
 const env=vm.createContext({YY:{},performance});
 for(const name of ['data','math','geometry','walk-network'])vm.runInContext(read('src/'+name+'.js'),env);
 const Y=env.YY;
 Y.Landscape42={warp:g=>g};
 const way=Y.CAMPUS.features.find(f=>f.properties.id==='way/1151417005');
 const p=way.geometry.coordinates;
 assert(Y.WalkNetwork.footwayGuide(Y.Geo.ribbon(p,1.8,.32)));
 const side=[p[0],[137.961,-350.469]];
 for(const line of [side,[...side].reverse()])assert.equal(Y.WalkNetwork.footwayGuide(Y.Geo.ribbon(line,1.8,.32)),null);
});

test('Yannan 64 clears the southwest plinth and the south lawn branch reaches the No.53 porch',
 {skip:!fs.existsSync(scene)||!fs.existsSync(prepared)},()=>{
 const {campus}=JSON.parse(fs.readFileSync(scene));
 T.registerDecks(JSON.parse(fs.readFileSync(prepared)));
 const graph=Y.WalkNetwork.walkingGraph(campus.network),walker=Y.WalkNetwork.createWalker(Y.CAMPUS,campus);
 for(const [id,owner] of [['way/1153752221',803],['way/1192032419',263]]){
  const road=Y.CAMPUS.features.find(f=>f.properties.id===id),original=road.geometry.coordinates;
  const raw=campus.network.edges.find(e=>e.source===id),line=graph.edges[raw.id].points;
  const pavement=Float32Array.from(Y.Geo.ribbon(road.properties.modelPlan.coordinates,road.properties.modelPlanWidth||2,.12).v);
  const fitted=Y.WalkNetwork.fitPavedWays(Float32Array.from(Y.Geo.ribbon(original,2,.12).v));
  assert.deepEqual(fitted,pavement);
  for(const reverse of [false,true]){
   const route=reverse?line.slice().reverse():line,source=reverse?original.slice().reverse():original;
   const guide=Y.WalkNetwork.footwayGuide(Y.Geo.ribbon(source,1.8,.32)).v;
   walker.position=route[0];walker.supportPoint=null;
   assert(walker.allowed(route[0])&&walker.canStand(route[0]));
   for(let i=1;i<route.length;i++){
    const a=route[i-1],b=route[i],k=(i-1)*48;
    assert(Math.hypot((guide[k+8]+guide[k+16])/2-b[0],(guide[k+10]+guide[k+18])/2-b[1])<.0001);
    const steps=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.06);
    for(let j=1;j<=steps;j++)assert(walker.tryStep(a.map((v,ax)=>v+(b[ax]-v)*j/steps)));
   }
  }
  const house=Y.CAMPUS.features.find(f=>f.properties.pickId===owner);
  if(owner===803){
   assert.deepEqual(line[0],raw.points[0]);assert.deepEqual(line.at(-1),raw.points.at(-1));
   const ring=house.geometry.coordinates[0];
   for(let i=0;i<pavement.length;i+=8){
    const corner=[pavement[i],pavement[i+2]];
    assert(!Y.Footprints.inside(corner,house.geometry));
    assert(Math.min(...ring.slice(1).map((b,j)=>Y.Footprints.distSegment(corner,ring[j],b)))>.05);
   }
   assert(!walker.allowed([-160,414.30]),'the southwest plinth remains solid');
  }else{
   const site=Y.WalkNetwork.yannan53Porch,stone=site.paving.at(-1),stop=line.at(-1);
   assert.equal(line[0],site.route[0]);
   assert.deepEqual(Array.from(stop),Array.from(site.route.at(-1)));
   assert(Math.abs(Math.hypot(stop[0]-stone[0],stop[1]-stone[1])-2.315)<.00001);
   const junction=graph.nodes[raw.a];
   for(const link of junction.links){
    const shared=graph.edges[link.edge],joint=shared.a===junction.id?shared.points[0]:shared.points.at(-1);
    assert(Math.hypot(joint[0]-line[0][0],joint[1]-line[0][1])<.00001);
   }
   assert(!walker.allowed(original.at(-1)),'the old terminal at the southwest wall remains solid');
  }
 }
});

test('Red Lake west footway clears the office corner in both directions on the existing paving',
 {skip:!fs.existsSync(prepared)||!fs.existsSync(scene)},()=>{
 const {campus}=JSON.parse(fs.readFileSync(scene)),network=campus.network;
 const before=JSON.stringify(network),edges=Y.WalkNetwork.walkingGraph(network).edges;
 T.registerDecks(JSON.parse(fs.readFileSync(prepared)));
 const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,campus);
 const west=edges.filter(e=>Y.HonghuWestWalk.matches(e));
 assert.equal(west.length,6);
 const chain=west.flatMap((e,i)=>i?e.points.slice(1):e.points);
 for(const route of [chain,[...chain].reverse()]){
  walker.position=route[0];walker.supportPoint=null;
  for(let i=1;i<route.length;i++){
   const a=route[i-1],b=route[i],count=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.075);
   for(let j=1;j<=count;j++){
    const p=a.map((v,k)=>v+(b[k]-v)*j/count);
    assert.notEqual(T.walkFloor(...p),null,'left finished paving at '+p);
    assert(walker.tryStep(p),'blocked at '+p);
   }
  }
 }
 assert.equal(JSON.stringify(network),before);
 assert.equal(walker.clear([-294.4,-385.2],.28),false,'office wall remains solid');
 assert.equal(walker.clear([-289,-382],.28),false,'open water remains impassable');
});
