const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=path.resolve(__dirname,'../src'),context=vm.createContext({YY:{}});
for(const file of ['network','walk-route-search','walk-network','campus-arrivals']){
 vm.runInContext(fs.readFileSync(path.join(src,file+'.js'),'utf8'),context,{filename:file+'.js'});
}
const Y=context.YY,data=require('../data/campus.json');
const by=new Map(data.features.map(f=>[f.properties.pickId,f]));
const roads=data.features.filter(f=>f.properties.kind==='road'&&f.geometry.type==='LineString');
const network=Y.Network.build(roads.map(f=>({points:f.geometry.coordinates,w:f.properties.width,name:f.properties.label,kind:f.properties.tags.highway,source:f.properties.id})));
const campus={network},f=id=>data.features.find(f=>f.properties.pickId===id).properties;
const dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
const lawn=[165,166,167,168,169,170],north=[270,283,393,394,404],start=f(760).centre;

test('without a walk access packet each courtyard falls back to its lawn-side gate approach',()=>{
 const nodes=network.nodes.length,edges=network.edges.length;
 for(const id of lawn){
  const route=Y.CampusArrivals.plan(campus,start,id),n=network.nodes[route.nodeIds.at(-1)];
  const spur=n.links.map(l=>network.edges[l.edge]).find(e=>e.source==='way/'+(1192032411+id-165));assert(spur);
  const lawnSide=id<=167?'静园西路':'静园东路';assert.equal(route.arrivalRoad,lawnSide);
  assert.equal(route.arrivalKind,'gate');
  const end=route.points.at(-1),inner=network.nodes[spur.a===n.id?spur.b:spur.a].p;
  assert(dist(end,n.p)<4&&dist(end,inner)>23);
  assert(Math.abs(dist(n.p,end)+dist(end,inner)-dist(n.p,inner))<1e-8);
  const calculated=route.points.slice(1).reduce((l,p,i)=>l+dist(route.points[i],p),0);assert(Math.abs(route.length-calculated)<1e-6);
  assert(!Y.Network.routeEdges(network,route).includes(spur.id),'the indoor remainder must stay unhighlighted');
  assert.equal(route.arrivalOverlay,dist(end,n.p)>.01?9000+id:undefined);
  const lastLeg=Y.CampusArrivals.plan(campus,n.p,id);
  assert.ok(Math.abs(lastLeg.length-dist(n.p,end))<1e-8);
  assert.deepEqual(Array.from(lastLeg.points.at(-1)),Array.from(end));
  assert.equal(lastLeg.arrivalOverlay,route.arrivalOverlay);
 }
 assert.equal(network.nodes.length,nodes);assert.equal(network.edges.length,edges);
});

test('the installed graph reaches four outdoor halls and preserves two closed gate approaches',()=>{
 const local=vm.createContext({YY:{CAMPUS:structuredClone(data)},atob,Float32Array});
 for(const file of ['math','geometry','network','walk-route-search','water392-road316','walk-network','campus-arrivals']){
  vm.runInContext(fs.readFileSync(path.join(src,file+'.js'),'utf8'),local);
 }
 const W=local.YY.WalkNetwork,A=local.YY.CampusArrivals,graph=W.walkingGraph(network);
 for(const id of lawn){
  const way='way/'+(1192032411+id-165),original=network.edges.find(e=>e.source===way),edge=graph.edges[original.id];
  const outside=id===166||id===170,wall=original.points.at(-1),stop=edge.points.at(-1);
  const packet={network,walkAccess:outside?[edge.id*4+3]:[]};
  const route=A.plan(packet,original.points[0],id);
  if(outside){
   assert.equal(edge,original);assert.equal(route.arrivalKind,'gate');assert.equal(route.arrivalOverlay,9000+id);
   assert(dist(route.points.at(-1),wall)>23);continue;
  }
  assert.equal(edge.id,original.id);assert.equal(graph.nodes[edge.b].links.length,1);
  assert(Math.abs(dist(stop,wall)-5.4)<.00001);assert.deepEqual(Array.from(graph.nodes[edge.b].p),Array.from(stop));
  assert.equal(route.arrivalKind,'courtyard');assert.equal(route.arrivalOverlay,undefined);
  assert.deepEqual(Array.from(route.nodeIds),[edge.a,edge.b]);assert.equal(route.length,edge.length);
  assert.deepEqual(Array.from(route.points.at(-1)),Array.from(stop));
  const reverse=W.jingyuanPassage(way,original.points.slice().reverse());
  assert.deepEqual(Array.from(reverse,p=>Array.from(p)),Array.from(edge.points).reverse().map(p=>Array.from(p)));
  const legacy=A.plan({network,walkAccess:[edge.id*4+3]},original.points[0],id);
  assert.equal(legacy.arrivalKind,'gate');
  if(id===167){
   assert(edge.points.length>2);assert(dist(edge.points[2],[-200.68454,232.97486])<.002);
   const footway=local.YY.CAMPUS.features.find(f=>f.properties.id===way);
   assert.equal(footway.geometry.coordinates.length,2);
   assert.equal(footway.properties.modelPlan.coordinates.length,edge.points.length);
   assert.deepEqual(Array.from(footway.properties.modelPlan.coordinates.at(-1)),Array.from(wall));
  }else assert.equal(edge.points.length,2);
 }
});

test('north-campus destinations use inside road nodes, leaving the outside greenway disconnected',()=>{
 for(const id of north){
  const route=Y.CampusArrivals.plan(campus,start,id),end=network.nodes[route.nodeIds.at(-1)];
  assert.equal(route.arrivalKind,'road');assert.equal(route.arrivalOverlay,undefined);
  assert(!end.links.some(l=>network.edges[l.edge].source==='way/1340498779'));
  assert.deepEqual(Array.from(route.points.at(-1)),Array.from(end.p));
  const pose=Y.CampusArrivals.approach(campus,id);assert(dist(pose.p,end.p)<.01);
 }
 for(const id of [22,399]){assert(!Y.CampusArrivals.has(id));assert.equal(Y.CampusArrivals.plan(campus,start,id),null);}
 const outside=Y.Network.nearest(network,f(22).centre);assert.equal(Y.CampusArrivals.plan(campus,outside.p,283),null);
});

test('Heren courtyard paths follow the door-facing half of each existing OSM way',()=>{
 const centre=[81.9713,598.8548];
 for(const [id,door] of [[9,[82.748,623.7365]],[10,[81.202,574.209]]]){
  const route=Y.CampusArrivals.plan(campus,start,id),pose=Y.CampusArrivals.approach(campus,id);
  const end=route.points.at(-1),n=network.nodes[route.nodeIds.at(-1)];
  assert.equal(Y.CampusArrivals.kind(id),'porch');assert.equal(route.arrivalKind,'porch');
  assert.ok(dist(n.p,centre)<.01);assert.ok(Math.abs(dist(n.p,end)-19)<.001);
  assert.ok(Math.abs(dist(n.p,end)+dist(end,door)-dist(n.p,door))<.001);
  assert.ok(dist(end,door)>5.5&&dist(end,door)<6);
  assert.deepEqual(Array.from(pose.p),Array.from(end));
  assert.ok(Math.abs(pose.yaw-Math.atan2(door[0]-end[0],end[1]-door[1]))<.001);
 }
 assert.equal(Y.CampusArrivals.kind(399),undefined);
});

test('old Biology visitors approach the south porch along the mapped Wenshi Road footway',()=>{
 const route=Y.CampusArrivals.plan(campus,start,188),node=network.nodes[route.nodeIds.at(-1)];
 const end=route.points.at(-1),door=[143.905,83.143];
 assert.equal(route.arrivalRoad,'文史路');assert.equal(route.arrivalKind,'porch');
 assert.ok(dist(node.p,[144.802,107.359])<.01);
 assert.ok(Math.abs(dist(node.p,end)-22.95)<.001&&dist(end,door)>1.25&&dist(end,door)<1.29);
 for(const aspect of [1.7,.46]){
  const pose=Y.CampusArrivals.approach(campus,188,aspect);
  assert.ok(Math.abs(dist(node.p,pose.p)+dist(pose.p,door)-dist(node.p,door))<.001);
  assert.ok(dist(door,pose.p)>(aspect<.8?22:16));
 }
});

test('Science Two uses the south path from Southeast Gate Street and stops outside the stepped wing',()=>{
 vm.runInContext(fs.readFileSync(path.join(src,'science-link35-data.js'),'utf8'),context);
 const pathLine=roads.find(f=>f.properties.id==='way/1160812178'),[a,b]=pathLine.geometry.coordinates;
 const wing=Y.SCIENCE_LINK35.geometry.coordinates.find(poly=>poly[0].some(p=>dist(p,b)<.001));
 assert(wing);assert.equal(pathLine.properties.tags.highway,'path');assert.equal(pathLine.geometry.coordinates.length,2);
 const route=Y.CampusArrivals.plan(campus,start,26),last=route.points.at(-1),pose=Y.CampusArrivals.approach(campus,26);
 const spurOnly=Y.CampusArrivals.plan(campus,a,26);assert.equal(spurOnly.length,39);
 assert.equal(spurOnly.arrivalOverlay,9026);assert.deepEqual(Array.from(spurOnly.points.at(-1)),Array.from(last));
 assert.equal(route.arrivalRoad,'东南门内大街');assert.equal(route.arrivalKind,'porch');assert.equal(route.arrivalOverlay,9026);
 assert.ok(dist(a,route.points.at(-2))<.001);assert.ok(Math.abs(dist(a,last)-39)<.001);
 assert.ok(dist(last,b)>3.43&&dist(last,b)<3.45);assert.ok(Math.abs(dist(a,last)+dist(last,b)-dist(a,b))<.001);
 assert.ok(Math.abs(dist(a,pose.p)+dist(pose.p,b)-dist(a,b))<.001);
 assert.ok(Math.abs(dist(a,pose.p)-35)<.002);assert.ok(Math.cos(pose.yaw)>.96);
 const portrait=Y.CampusArrivals.approach(campus,26,390/844);
 assert.ok(Math.abs(dist(a,portrait.p)+dist(portrait.p,b)-dist(a,b))<.001);
 // Both outer plaque rows and the full 7.76 m stair fit the narrow view.
 const width=2*Math.tan(1.05/2)*(320/844)*dist(portrait.p,[404.420,316.977]);
 assert.ok(width>8.5&&portrait.pitch<.04);
 assert(!Y.Network.routeEdges(network,route).some(id=>network.edges[id].source==='way/1160812178'));
});

test('Philosophy visitors stop on the existing courtyard branch beside the offset west porch',()=>{
 const hall=data.features.find(f=>f.properties.pickId===294);
 const footway=roads.find(f=>f.properties.id==='way/1075644752');
 const [tip,anchor]=footway.geometry.coordinates;
 assert.equal(footway.properties.tags.highway,'footway');
 assert(hall.geometry.coordinates[0].some(p=>dist(p,tip)<.001));
 const route=Y.CampusArrivals.plan(campus,start,294),end=route.points.at(-1);
 assert.equal(route.arrivalKind,'road');assert.equal(route.arrivalRoad,'哲学门西侧院道');
 assert.equal(route.arrivalOverlay,9294);assert.ok(dist(route.points.at(-2),anchor)<.001);
 assert.ok(Math.abs(dist(anchor,end)-28.7)<.001&&dist(tip,end)>4.5);
 assert.ok(Math.abs(dist(anchor,end)+dist(end,tip)-dist(anchor,tip))<.001);
 assert(!Y.Network.routeEdges(network,route).some(id=>{
  const edge=network.edges[id];return edge.source===footway.properties.id&&[edge.a,edge.b].some(n=>dist(network.nodes[n].p,tip)<.001);
 }));
 const app=fs.readFileSync(path.join(src,'app-v29.js'),'utf8');
 const c=vm.createContext({Y:{...Y,PhilosophyPorch:{approach:aspect=>({porch:aspect})}},by,campus,innerWidth:1200,innerHeight:800});
 vm.runInContext(app.slice(app.indexOf('const diningApproaches='),app.indexOf('function syncLandmarkWalks('))+'\n'+app.slice(app.indexOf('function landmarkApproach('),app.indexOf('function enterFirstPerson(')),c);
 for(const width of [1200,390]){
  c.innerWidth=width;const pose=c.landmarkApproach(294);
  assert.ok(Math.abs(dist(anchor,pose.p)+dist(pose.p,tip)-dist(anchor,tip))<.001);
  assert.ok(Math.abs(dist(anchor,pose.p)-(width>600?18:12))<.001);
  assert.equal(c.landmarkApproach(294,true).porch,width/800);
 }
});

test('Chinese Department visitors stop on the mapped west courtyard footway before its building boundary',()=>{
 const hall=data.features.find(f=>f.properties.pickId===296);
 const spur=roads.find(f=>f.properties.id==='way/1151417003').geometry.coordinates;
 assert.equal(spur.length,2);
 const tip=spur.at(-1);assert(hall.geometry.coordinates[0].some(p=>dist(p,tip)<1e-5));
 const route=Y.CampusArrivals.plan(campus,start,296),end=route.points.at(-1);
 assert.equal(route.arrivalKind,'porch');assert.equal(route.arrivalOverlay,9296);
 assert.ok(dist(end,tip)>1.82&&dist(end,tip)<1.84);
 assert.ok(Math.abs(dist(spur[0],end)+dist(end,tip)-dist(...spur))<1e-8);
 assert.ok(dist(end,route.points.at(-2))>34.67);
 const pose=Y.CampusArrivals.approach(campus,296);
 assert.deepEqual(Array.from(pose.p),Array.from(end));
 const porch=[152.649,-459.707];assert.ok(dist(pose.p,porch)<4.2);
 assert.ok(Math.abs(pose.yaw-Math.atan2(porch[0]-end[0],end[1]-porch[1]))<1e-8);
 assert(!Y.Network.routeEdges(network,route).some(id=>network.edges[id].source==='way/1151417003'));
});

test('baked overlays follow the same short public segments as the route points',()=>{
 for(const file of ['math','geometry'])vm.runInContext(fs.readFileSync(path.join(src,file+'.js'),'utf8'),context);
 const draws=[],ribbon=Y.Geo.ribbon;
 Y.Geo.ribbon=(points,width,height)=>Object.assign(ribbon(points,width,height),{points,width,height});
 Y.Landscape42={warp:mesh=>mesh};
 Y.CampusArrivals.emit({add:(key,mesh,m,colour,params)=>draws.push({key,mesh,colour,params})},network);
 const classrooms=draws.filter(d=>/^route-97[0-9]{2}$/.test(d.key));
 const previous=draws.filter(d=>!classrooms.includes(d));
 assert.deepEqual(previous.map(d=>d.key).sort(),[9009,9010,9026,9166,9167,9168,9169,9170,9188,9294,9296].map(id=>'route-'+id));
 assert.equal(previous.length,11);
 for(const draw of previous){
  const overlay=draw.params[1]-950000,id=overlay-9000,route=Y.CampusArrivals.plan(campus,start,id);
  assert.equal(route.arrivalOverlay,overlay);assert.equal(draw.key,'route-'+overlay);
  assert.equal(draw.params[0],17);assert.equal(draw.mesh.height,id===168||id===294?.145:.32);assert.equal(draw.mesh.width,1.8);
  const [junction,end]=route.points.slice(-2),points=draw.mesh.points;
  assert.deepEqual(Array.from(points[0]),Array.from(junction));assert.deepEqual(Array.from(points.at(-1)),Array.from(end));
  if(id===168||id===294){
   assert.equal(points.length,4);assert.ok(Math.abs(dist(junction,points[1])-.91)<1e-6);
   assert.ok(Math.abs(dist(points[1],points[2])-1.5)<1e-6);
   const v=draw.mesh.v,dx=end[0]-junction[0],dz=end[1]-junction[1];
   for(let i=0;i<v.length;i+=8){
    const along=((v[i]-junction[0])*dx+(v[i+2]-junction[1])*dz)/dist(junction,end);
    assert.equal(v[i+1],along<.911?.32:.145);
   }
  }else assert.equal(points.length,2);
 }
 // Check each new ribbon against the mapped public road and the route from
 // that end. A classroom's pairs must cover the two complementary halves.
 const stops=[
  [9700,48,'south-door',1151227555,[29.9804,73.7700]],
  [9702,91,'southwest-door',1159607772,[300.3154,491.6996]],
  [9704,91,'southeast-door',1159607776,[348.3258,489.0996]],
  [9706,90,'east-door',595592769,[361.4700,436.9392]],
  [9708,183,'west-door',1159305373,[216.8437,184.4086]],
  [9710,178,'west-door',272366719,[109.0387,124.3828]],
  [9712,185,'wide-door',1169804430,[149.7439,197.8628]]
 ];
 assert.deepEqual(classrooms.map(d=>d.key).sort(),stops.flatMap(([id])=>['route-'+id,'route-'+(id+1)]));
 for(const [first,id,door,way,point] of stops){
  const matches=network.edges.filter(e=>e.source==='way/'+way&&e.points.length===2&&
   Math.abs(dist(e.points[0],point)+dist(point,e.points[1])-e.length)<.00001);
  assert.equal(matches.length,1);
  const edge=matches[0];let covered=0;
  for(const [side,node] of [edge.a,edge.b].entries()){
   const overlay=first+side,draw=classrooms.find(d=>d.key==='route-'+overlay),from=network.nodes[node].p;
   assert.deepEqual(Array.from(draw.params),[17,950000+overlay,0,0]);assert.equal(draw.colour,'#3a9a7d');
   assert.equal(draw.mesh.width,1.8);assert.equal(draw.mesh.height,.32);
   assert.equal(draw.mesh.points.length,2);
   const route=Y.CampusArrivals.planClassroom({network,walkAccess:[]},from,point,id,door);
   assert.equal(route.arrivalOverlay,overlay);assert.deepEqual(Array.from(route.nodeIds),[node]);
   assert.deepEqual(Array.from(draw.mesh.points[0]),Array.from(edge.points[side]));assert(dist(edge.points[side],from)<1e-8);
   const end=route.points.at(-1);assert(dist(end,point)<.0001);
   assert.deepEqual(Array.from(draw.mesh.points[1]),Array.from(end));
   assert.deepEqual(Array.from(draw.mesh.v),Array.from(ribbon([edge.points[side],end],1.8,.32).v));
   covered+=route.length;
  }
  assert(Math.abs(covered-edge.length)<.00001);
 }
});

test('narrow Courtyard 3 entry looks back at the gate from the paved road shoulder',()=>{
 const app=fs.readFileSync(path.join(src,'app-v29.js'),'utf8');
 const body=app.slice(app.indexOf('const diningApproaches='),app.indexOf('function syncLandmarkWalks('))+'\n'+app.slice(app.indexOf('function landmarkApproach('),app.indexOf('function enterFirstPerson('));
 const browser=vm.createContext({Y,by,campus,innerWidth:390,innerHeight:844});
 vm.runInContext(body,browser);
 const portrait=browser.landmarkApproach(167);
 assert.deepEqual(Array.from(portrait.p),[-196.4,223]);
 const [a,b]=roads.find(r=>r.properties.id==='way/272360501').geometry.coordinates
  .filter(([,z])=>z>=216.95&&z<=233.916);
 const [dx,dz]=[b[0]-a[0],b[1]-a[1]];
 const offset=Math.abs(dx*(portrait.p[1]-a[1])-dz*(portrait.p[0]-a[0]))/Math.hypot(dx,dz);
 assert(offset<2); // The mapped walkway is four metres wide.
 assert(Math.abs(portrait.yaw-Math.atan2(-200.442-portrait.p[0],portrait.p[1]-232.3))<1e-9);
 assert.deepEqual(Array.from(browser.landmarkApproach(168).p),Array.from(Y.CampusArrivals.approach(campus,168,.46).p));
 browser.innerWidth=1200;browser.innerHeight=720;
 assert.deepEqual(Array.from(browser.landmarkApproach(167).p),Array.from(Y.CampusArrivals.approach(campus,167).p));
});

test('Shaoyuan 7 reaches the south ramp around the outer end of the planters',()=>{
 const ctx=vm.createContext({YY:{CAMPUS:data}});
 for(const file of ['math','geometry','footprints','network','walk-route-search','walk-network','shaoyuan-east-portico','campus-arrivals']){
  vm.runInContext(fs.readFileSync(path.join(src,file+'.js'),'utf8'),ctx);
 }
 const y=ctx.YY,p=y.ShaoyuanEastPortico;
 y.Landscape42={warp:mesh=>mesh};
 const r=y.CampusArrivals.plan(campus,start,125),n=network.nodes[r.nodeIds.at(-1)],last=r.points.at(-1);
 assert.equal(r.arrivalOverlay,9125);assert.equal(r.arrivalRoad,'勺园路');
 assert(dist(n.p,[-303.081,312.185])<.001);assert(dist(last,p.world([-17.75,3.50]))<.001);
 const tail=r.points.slice(r.points.findLastIndex(q=>dist(q,n.p)<.001));
 assert(Math.abs(r.length-r.points.slice(1).reduce((s,q,i)=>s+dist(q,r.points[i]),0))<1e-6);
 const parts={},engine={add:(key,mesh)=>{parts[key]=mesh;}};
 const paving=p.emitCourt(engine);y.CampusArrivals.emit(engine,network,paving);
 const walls=parts['site-walk-shaoyuan-bed-stone'].v;
 for(let i=0;i<walls.length;i+=8){
  const corner=[walls[i],walls[i+2]];
  for(let j=1;j<tail.length;j++)assert(y.Footprints.distSegment(corner,tail[j-1],tail[j])>1.09);
 }
 // The complete 0.64 m ribbon and a pedestrian's 0.28 m radius fit on the south side.
 const ribbon=parts['route-9125'].v;
 for(const j of [0,ribbon.length-48]){
  const a=[ribbon[j],ribbon[j+2]],b=[ribbon[j+8],ribbon[j+10]],c=[ribbon[j+16],ribbon[j+18]],d=[ribbon[j+40],ribbon[j+42]];
  const touches=(a,b,tip)=>dist([(a[0]+b[0])/2,(a[1]+b[1])/2],tip)<.001;
  assert(j===0?touches(a,d,tail[0]):touches(b,c,last));
 }
 for(const aspect of [.46,1.67]){
  const pose=y.CampusArrivals.approach(campus,125,aspect);
  assert(dist(pose.p,p.world([-2,aspect<.8?21.4:18.5]))<.001);
  const plaque=p.world([3.25,3.62]),offset=Math.atan2(plaque[0]-pose.p[0],pose.p[1]-plaque[1])-pose.yaw;
  assert(Math.abs(offset)<.10);assert(dist(last,pose.p)>12);
 }
});

test('the Zhibeizi precinct surrounds its surviving courtyard and stops on the west road',()=>{
 const local=vm.createContext({YY:{CAMPUS:structuredClone(data)}});
 // Gate references are supplied before the place records in the running viewer.
 local.YY.CAMPUS.features.find(q=>q.properties.id==='node/10729924621').properties.references=[];
 const get=id=>local.YY.CAMPUS.features.find(q=>q.properties.pickId===id);
 const original=[290,291,292,1116].map(id=>JSON.stringify(get(id)));
 for(const name of ['footprints','qiu-places'])vm.runInContext(fs.readFileSync(path.join(src,name+'.js'),'utf8'),local);
 const garden=get(847),p=garden.properties,stop=p.walkApproach.p,inside=q=>local.YY.Footprints.inside(q,garden.geometry);
 assert.equal(p.precinctOutline,true);
 assert(inside(p.centre)&&!inside(p.westRoadView.landscape.p)&&!inside(p.westRoadView.portrait.p));
 assert.deepEqual(Array.from(p.westRoadView.portrait.p),[348.168,487]);
 assert(Math.abs(p.westRoadView.portrait.yaw-1.078509)<1e-6);
 assert(p.focusObservation46.yaw<0&&p.focusObservation46.elevation>0);
 assert.deepEqual(Array.from(p.bounds),[366.314,449.301,394.412,494.015]);
 assert(inside(p.centre)&&!inside(get(1116).properties.centre)&&!inside(stop));
 for(const id of [290,291,292])assert(get(id).geometry.coordinates[0].every(inside));
 assert.deepEqual([290,291,292,1116].map(id=>JSON.stringify(get(id))),original);
 assert(Math.abs(p.walkApproach.yaw-Math.atan2(367.571-stop[0],stop[1]-475.564))<1e-9);
 assert.deepEqual(Array.from(p.routeOrigin),Array.from(stop));
 assert.deepEqual(Array.from(p.routeApproach),Array.from(stop));
 const node=network.nodes.find(n=>dist(n.p,stop)<.002);assert(node);
 assert(node.links.some(l=>network.edges[l.edge].source==='way/595592769'));
 for(const gate of [get(762),get(764)]){
  for(const [a,b] of [[gate.properties.centre,stop],[stop,gate.properties.centre]]){
   const route=Y.WalkNetwork.plan(campus,a,b);assert(route&&!route.mapOnly&&route.length>0);
   assert.equal(route.nodeIds[a===stop?0:route.nodeIds.length-1],node.id);
   assert(route.points.every(q=>!inside(q)));
  }
 }
});

test('East Gate routes reach the four verified classroom landings on complete mapped edges',()=>{
 const app=fs.readFileSync(path.join(src,'app-v29.js'),'utf8');
 const destinations=[[48,'1151227555',[29.123,59.859],'一教南门平台'],[91,'1159607775',[299.819,484.355],'三教西南门平台'],
  [183,'1159305374',[232.811,183.529],'理教西门石阶上方的平台'],[185,'1159305376',[148.842,182.685],'老地学楼南侧宽门平台']];
 const records=new Map([764,...destinations.map(d=>d[0])].map(id=>[id,structuredClone(by.get(id))]));
 const ui={'route-from':{value:'764'},'route-to':{},'route-progress':{},'route-play':{},'route-status':{}};
 const browser=vm.createContext({Y,by:records,campus:{network,walkAccess:[]},route:null,routePlaying:false,routeDistance:0,state:{},
  point:f=>f.properties.centre,$:id=>ui[id],drawPlan(){}});
 vm.runInContext(app.slice(app.indexOf('const classroomBuildings='),app.indexOf('// Retain the original footprints')),browser);
 vm.runInContext(app.slice(app.indexOf('const browseBridgeSources='),app.indexOf('function moveAlong(')),browser);
 for(const [id,way,landing,name] of destinations){
  ui['route-to'].value=String(id);browser.planRoute();
  const route=browser.route,edge=network.edges.find(e=>e.source==='way/'+way);
  assert(!route.mapOnly);assert.equal(ui['route-play'].disabled,false);
  assert.deepEqual(Array.from(route.points.at(-1)),landing);
  assert.deepEqual(Array.from(route.nodeIds.slice(-2)),[edge.a,edge.b]);
  assert(browser.state.routeEdges.has(edge.id));
  assert(ui['route-status'].textContent.includes('终点在'+name+'。'));
  assert.equal(route.arrivalOverlay,undefined);
 }
});
