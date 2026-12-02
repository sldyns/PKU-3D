const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=path.resolve(__dirname,'../src'),appSource=fs.readFileSync(path.join(src,'app-v29.js'),'utf8');
const index=fs.readFileSync(path.join(src,'../index.html'),'utf8');
const networkScripts=[...index.matchAll(/<script (?:data-runtime-only )?src="src\/(network|walk-route-search)\.js"><\/script>/g)].map(m=>m[1]+'.js');
assert.deepEqual(networkScripts,['network.js','walk-route-search.js']);
assert(index.includes('<script data-runtime-only src="src/walk-route-search.js"></script>'));
function loadNetwork(ctx){
 let baseRoute;
 for(const file of networkScripts){
  vm.runInContext(fs.readFileSync(path.join(src,file),'utf8'),ctx,{filename:file});
  if(file==='network.js')baseRoute=ctx.YY.Network.route;
 }
 vm.runInContext(fs.readFileSync(path.join(src,'walk-network.js'),'utf8'),ctx);
 return baseRoute;
}
function appFunction(name){
 const start=appSource.indexOf('function '+name+'('),firstEnd=appSource.indexOf('\n',start);
 const end=appSource.slice(start,firstEnd).endsWith('}')?firstEnd:appSource.indexOf('\n}',firstEnd)+2;
 assert(start>=0&&end>start);
 return appSource.slice(start,end);
}
function setup(){
 const ctx=vm.createContext({YY:{}});loadNetwork(ctx);const Y=ctx.YY;
 // Actual Network.build computes intersections, node identities and shortest paths.
 const network=Y.Network.build([{points:[[0,0],[10,0],[20,0]],w:3},{points:[[10,-10],[10,10]],w:3},{points:[[100,100],[110,100]],w:3}]);
 const feature=(id,centre)=>({properties:{pickId:id,centre}}),features=[feature(1,[.02,.01]),feature(2,[.04,-.03]),feature(3,[19.9,0]),feature(4,[100,100])],by=new Map(features.map(f=>[f.properties.pickId,f]));
 const elements={detail:{hidden:true},'route-from':{value:'1'},'route-to':{value:'3'},'route-status':{},'route-progress':{value:0,disabled:true},'route-play':{disabled:true}},orbit={target:[0,0,0],distance:1000,yaw:0,elevation:1};
 Object.assign(ctx,{performance,innerWidth:1440,root:{classList:{contains:()=>true}},Y,by,campus:{network},point:f=>f.properties.centre,$:id=>elements[id],state:{routeEdges:new Set()},route:null,routePlaying:false,routeDistance:0,mode:'3d',orbit,drawPlan:()=>{},say:()=>{}});
 const helperStart=appSource.indexOf('/* Time-based orbit transitions.'),helperEnd=appSource.indexOf('/* Campus viewer */',helperStart);assert(helperStart>=0&&helperEnd>helperStart);
 vm.runInContext(appSource.slice(helperStart,helperEnd),ctx,{filename:'app-v29.js:BrowseCamera'});
 vm.runInContext(appFunction('panelLayoutOffset')+'\n'+appFunction('finishPanelOffset'),ctx);
 ctx.panelOffset=new Y.PanelOffset(ctx.panelLayoutOffset());
 ctx.browseCamera=new Y.BrowseCamera(orbit,{clock:()=>0});
 vm.runInContext(appSource.slice(appSource.indexOf('const browseBridgeSources='),appSource.indexOf('function planRoute(')),ctx);
 vm.runInContext(appFunction('planRoute')+'\n'+appFunction('moveAlong'),ctx,{filename:'app-v29.js:selected-functions'});
 const plan=id=>{elements['route-to'].value=String(id);vm.runInContext('planRoute()',ctx)};
 return{ctx,elements,plan,move:()=>vm.runInContext('moveAlong()',ctx),Y,network,by,orbit};
}
test('distinct objects snapped to the same road point have no playable segment',()=>{const h=setup();assert.notDeepEqual(h.by.get(1).properties.centre,h.by.get(2).properties.centre);const a=h.Y.Network.nearest(h.network,h.by.get(1).properties.centre),b=h.Y.Network.nearest(h.network,h.by.get(2).properties.centre);assert.equal(a.id,b.id);assert.equal(h.Y.Network.route(h.network,a.p,b.p).length,0);h.plan(2);assert.equal(h.ctx.route,null);assert.equal(h.elements['route-play'].disabled,true);assert.equal(h.elements['route-progress'].disabled,true);assert.equal(Number(h.elements['route-progress'].value),0);h.move();assert.equal(Number(h.elements['route-progress'].value),0);assert.equal(h.elements['route-status'].textContent,'这两个位置之间没有需要浏览的路段。');});
test('positive route uses the real solver and moveAlong still advances normally',()=>{const h=setup();h.plan(3);assert.equal(h.ctx.route.length,20);const expected=h.Y.Network.route(h.network,[0,0],[20,0]);assert.equal(JSON.stringify(h.ctx.route),JSON.stringify(expected));assert.deepEqual([...h.ctx.state.routeEdges],Array.from(h.Y.Network.routeEdges(h.network,expected)));assert.equal(h.elements['route-play'].disabled,false);h.ctx.routeDistance=7;h.move();assert.equal(h.elements['route-progress'].value,'350');assert.deepEqual(Array.from(h.orbit.target),[7,1,0]);});
test('switching positive to same-point clears playback and edges, and switching back works',()=>{const h=setup();h.plan(3);h.ctx.routeDistance=7;h.ctx.routePlaying=true;h.move();assert(h.ctx.state.routeEdges.size>0);h.plan(2);assert.equal(h.ctx.route,null);assert.equal(h.ctx.routePlaying,false);assert.equal(h.ctx.routeDistance,0);assert.equal(h.ctx.state.routeEdges.size,0);h.move();assert.equal(Number(h.elements['route-progress'].value),0);h.plan(3);assert.equal(h.ctx.route.length,20);assert.equal(h.elements['route-play'].disabled,false);assert.equal(Number(h.elements['route-progress'].value),0);});
test('disconnected target clears old playback and edges and never creates a synthetic connector',()=>{const h=setup();h.plan(3);h.ctx.routePlaying=true;h.ctx.routeDistance=7;h.move();h.plan(4);assert.equal(h.ctx.route,null);assert.equal(h.ctx.routePlaying,false);assert.equal(h.ctx.routeDistance,0);assert.equal(h.ctx.state.routeEdges.size,0);assert.equal(h.elements['route-play'].disabled,true);assert.equal(h.elements['route-progress'].disabled,true);const value=h.elements['route-progress'].value;h.move();assert.equal(h.elements['route-progress'].value,value);assert(Number.isFinite(Number(value)));assert.match(h.elements['route-status'].textContent,/未连通/);h.plan(3);assert.equal(Number(h.elements['route-progress'].value),0);assert.equal(h.elements['route-play'].disabled,false);});

test('route movement cancels a real pending browse transition before applying route pose',()=>{const h=setup();h.ctx.browseCamera.zoom(.5);assert(h.ctx.browseCamera.goal);h.plan(3);h.ctx.routeDistance=7;h.move();assert.equal(h.ctx.browseCamera.goal,null);const pose=JSON.stringify(h.orbit);assert.equal(h.ctx.browseCamera.step(5000),false);assert.equal(JSON.stringify(h.orbit),pose);assert.deepEqual(Array.from(h.orbit.target),[7,1,0]);});

test('route ties follow node order and an allowed direction can differ on the return trip',()=>{
 const ctx=vm.createContext({YY:{}}),baseRoute=loadNetwork(ctx);
 const net=ctx.YY.Network,nodes=Array.from({length:6},(_,id)=>({id,p:[id,0],links:[]}));
 const edges=[];
 function join(a,b,cost){
  const edge=edges.length;edges.push({id:edge,a,b,length:cost});
  nodes[a].links.push({to:b,edge,cost});nodes[b].links.push({to:a,edge,cost});
  return edge;
 }
 join(0,2,1);join(0,1,1); // Larger ID enters the equal-distance queue first.
 const restricted=join(1,3,1);join(2,3,1);join(1,2,0);
 join(0,4,9);join(1,4,2); // Improve a node which is already in the queue.
 const g={nodes,edges},unchanged=JSON.stringify(g);
 const route=(a,b,allowed)=>net.route(g,nodes[a].p,nodes[b].p,allowed);
 for(const a of nodes)for(const b of nodes)assert.deepEqual(route(a.id,b.id),baseRoute(g,a.p,b.p));
 const ids=r=>Array.from(r.nodeIds),allowed=(edge,from)=>edge!==restricted||from!==1;
 assert.deepEqual(ids(route(0,3)),[0,1,3]);
 assert.deepEqual(ids(route(0,3,allowed)),[0,2,3]);
 assert.deepEqual(ids(route(3,0,allowed)),[3,1,0]);
 const shorter=route(0,4);assert.deepEqual(ids(shorter),[0,1,4]);assert.equal(shorter.length,3);
 assert.equal(route(1,2).length,0);assert.deepEqual(ids(route(1,2)),[1,2]);
 assert.equal(route(0,5),null);assert.equal(route(0,3,()=>false),null);
 const isolated=route(5,5,()=>false);assert.deepEqual(ids(isolated),[5]);assert.equal(isolated.length,0);
 assert.equal(net.route(g,[-.101,0],nodes[1].p),null);
 assert.deepEqual(ids(route(0,3)),[0,1,3]);assert.equal(JSON.stringify(g),unchanged);
});

function walkPlanFixture(lines){
 const ctx=vm.createContext({YY:{}});loadNetwork(ctx);
 const network=ctx.YY.Network.build(lines.map(points=>({points,w:3})));
 return {network,plan:(start,end,walkAccess)=>ctx.YY.WalkNetwork.plan({network,walkAccess},start,end)};
}

test('packed directional bits reroute only the prohibited trip',()=>{
 const a=[0,0],b=[60,0],upperLeft=[0,30],upperRight=[60,30];
 const {network,plan}=walkPlanFixture([[a,upperLeft,upperRight,b],[a,b]]);
 const direct=network.edges.find(e=>e.points[0][0]===0&&e.points[0][1]===0&&e.points[1][0]===60&&e.points[1][1]===0);
 assert(direct.id>0,'exercise both the edge index and the two low direction bits');
 const forward=[direct.id*4+1],reverse=[direct.id*4+2];
 const samePoints=(r,expected)=>{assert.equal(r.mapOnly,undefined);assert.deepEqual(Array.from(r.points,p=>Array.from(p)),expected);};
 samePoints(plan(a,b,forward),[a,upperLeft,upperRight,b]);
 samePoints(plan(b,a,forward),[b,a]);
 samePoints(plan(a,b,reverse),[a,b]);
 samePoints(plan(b,a,reverse),[b,upperRight,upperLeft,a]);
 samePoints(plan(a,b,[]),[a,b]);
});

test('endpoint substitution includes 24 metres along the road and excludes a longer bend',()=>{
 for(const leg of [12,12.25]){
  const start=[0,0],corner=[0,12],nearby=[leg,12],end=[80,12];
  const {plan}=walkPlanFixture([[start,corner,nearby,end]]);
  // Two closed links reach the first usable node on this same road.
  const packed=[3,7],forward=plan(start,end,packed),reverse=plan(end,start,packed);
  assert(Math.hypot(...nearby)<24,'both bends fit within the same Euclidean radius');
  if(leg===12){
   assert.equal(forward.mapOnly,undefined);assert.equal(reverse.mapOnly,undefined);
   assert.deepEqual(Array.from(forward.points,p=>Array.from(p)),[nearby,end]);
   assert.deepEqual(Array.from(reverse.points,p=>Array.from(p)),[end,nearby]);
  }else{
   assert.equal(forward.mapOnly,true);assert.equal(reverse.mapOnly,true);
   assert.deepEqual(Array.from(forward.points,p=>Array.from(p)),[start,corner,nearby,end]);
   assert.deepEqual(Array.from(reverse.points,p=>Array.from(p)),[end,nearby,corner,start]);
  }
 }
});

test('a wall across a mapped road yields mapOnly without jumping to the adjacent clear road',()=>{
 const a=[0,0],b=[66,0],c=[0,2],d=[66,2];
 const {network,plan}=walkPlanFixture([[a,b],[c,d]]);
 // Bake the direction bytes through the same walker, wall geometry and sampler as the site.
 const campus={network,fenceRuns:[{a:[33,-.6],c:[33,.6],style:'masonry'}]};
 const source=['globalThis.YY={};',fs.readFileSync(path.join(src,'footprints.js'),'utf8'),
  fs.readFileSync(path.join(src,'walk-network.js'),'utf8'),appSource.split('/* Campus viewer */')[0],
  'YY.CAMPUS={features:[]};YY.SCENE_PACKAGE46='+JSON.stringify({campus})+';'].join('\n;\n');
 const packed=JSON.parse(require('node:child_process').execFileSync(process.execPath,[path.join(src,'../tools/bake-walk-access.cjs')],{input:source,encoding:'utf8'}));
 assert.deepEqual(packed,[3],'both directions across the masonry wall fail, the parallel road stays open');
 const blocked=plan(a,b,packed);assert.equal(blocked.mapOnly,true);assert.equal(blocked.length,66);
 assert.deepEqual(Array.from(blocked.points,p=>Array.from(p)),[a,b]);
 assert.equal(plan(c,d,packed).mapOnly,undefined);
 assert.equal(plan(a,d,packed),null,'originally disconnected roads stay disconnected');
 const zero=plan([.08,0],[.02,0],packed);
 assert.equal(zero.length,0);assert.equal(zero.mapOnly,undefined);
 assert.deepEqual(Array.from(zero.points,p=>Array.from(p)),[a]);
});

test('Qiu plaza connects the two mapped inner approaches without renumbering roads',()=>{
 const ctx=vm.createContext({YY:{}});loadNetwork(ctx);
 vm.runInContext(fs.readFileSync(path.join(src,'qiu-plaza-routes.js'),'utf8'),ctx);
 const {Network,QiuPlazaRoutes}=ctx.YY,gate=[470.028,452.521],inside=[462.633,452.943],bend=[441.102,435.966],street=[437.515,357.131];
 const base=Network.build([
  {points:[inside,gate,[493.378,451.2]],w:4,source:'way/1175104563'},
  {points:[street,bend,[426.601,436.388]],w:2,source:'way/1160812195'}
 ]);
 const original=JSON.stringify(base);assert.equal(Network.route(base,gate,street),null);
 const graph=QiuPlazaRoutes.extend(base),route=Network.route(graph,gate,street);
 assert.equal(JSON.stringify(base),original);assert.equal(QiuPlazaRoutes.extend(graph),graph);
 assert.deepEqual(Array.from(graph.edges.slice(0,base.edges.length)),Array.from(base.edges));
 assert.deepEqual(Array.from(route.points[1]),inside);
 assert.deepEqual(Array.from(route.points.at(-2)),bend);
 const link=graph.edges.filter(e=>e.source===QiuPlazaRoutes.source);
 assert.equal(link.length,4);
 assert.equal(link[0].id,base.edges.length);
 assert(link.every(e=>e.points.every(p=>p[0]<gate[0])));
 assert.deepEqual(Array.from(Network.route(graph,street,gate).nodeIds).reverse(),Array.from(route.nodeIds));
 const calls=[];
 ctx.YY.Geo={ribbon:(points,w,height)=>({points,w,height})};
 ctx.YY.Landscape42={warp:g=>g};ctx.YY.M={identity:()=>[]};
 QiuPlazaRoutes.emit({add:(...a)=>calls.push(a)},graph);
 assert.deepEqual(calls.map(args=>args[4][1]),Array.from(link,e=>950000+e.id));
 assert.equal(QiuPlazaRoutes.gateFootprint(),null);
 ctx.YY.Perimeter337Qiu={fit:{south:[471.4224,460.4978],north:[471.771,444.715]}};
 const ring=QiuPlazaRoutes.gateFootprint().coordinates[0];
 assert.deepEqual(Array.from(ring[0]),Array.from(ring.at(-1)));
 assert(ring.every(p=>p[0]>gate[0]&&p[0]<473));
});

test('route scrubbing tracks only the verified bridge span in either direction',()=>{
 const h=setup();
 h.network.edges.find(e=>e.points[0][0]===10&&e.points[1][0]===20).source='way/835960151';
 h.Y.Landscape42={elevation:()=>.5};
 let layer=3,calls=0;
 h.Y.CampusTerrain={height:()=>1,walkFloor:()=>{calls++;return layer;}};
 h.plan(3);
 for(const [distance,height] of [[15,4],[8,2.5],[19,4],[2,2.5]]){
  h.ctx.routeDistance=distance;h.move();
  assert.equal(h.orbit.target[1],height);
 }
 assert.equal(calls,2,'ordinary roads never query an overhead walk surface');
 h.elements['route-from'].value='3';h.plan(1);
 h.ctx.routeDistance=4;h.move();assert.equal(h.orbit.target[1],4);
 h.ctx.routeDistance=15;h.move();assert.equal(h.orbit.target[1],2.5);
 layer=0;h.ctx.routeDistance=4;h.move();assert.equal(h.orbit.target[1],1);
 layer=null;h.move();assert.equal(h.orbit.target[1],2.62);
 delete h.Y.CampusTerrain.walkFloor;h.move();assert.equal(h.orbit.target[1],2.5);
});
test('Langrun north approach preview follows the graded banks on both sides of the footbridge',()=>{
 const h=setup(),points=[[-15,0],[-6,0],[-2,2],[0,0],[8,0],[22,0],[32,0]];
 h.Y.LangrunNorthFootbridge={ends:[points[3],points[4]],approachLength:6.5};
 const edges=points.slice(1).map((end,i)=>({
  points:[points[i],end],source:i<3?'way/595764205':i===3?'way/1568420011':'way/1568420010'
 }));
 const graph={nodes:points.map(p=>({p})),edges};
 h.Y.CampusTerrain={ready:true,height:()=>0};
 h.ctx.walker={surface:(x,z,ceiling)=>ceiling===undefined ? .76 : .12};
 for(const reverse of [false,true]){
  const ids=points.map((_,i)=>i),order=edges.map((_,i)=>i);
  if(reverse){ids.reverse();order.reverse();}
  const route={nodeIds:ids,points:ids.map(i=>points[i])};
  route.browseBridgeSpans=h.ctx.browseBridgeSpans(graph,route,order);
  let distance=0;
  for(const i of order){
   const [a,b]=edges[i].points,mid=a.map((n,k)=>(n+b[k])/2);
   const len=Math.hypot(a[0]-b[0],a[1]-b[1]);
   if(i!==3)assert.equal(h.ctx.browseRouteFloor(route,distance+len/2,mid),i===5 ? .12 : .76);
   distance+=len;
  }
 }
});
test('bent approach distance and a partial final walk stay on their own levels',()=>{
 const h=setup(),points=[[0,0],[3,4],[6,0],[8,0],[9,0]];
 const graph={nodes:[{p:points[0]},{p:points[2]},{p:points[3]}],
  edges:[{source:'way/ordinary'},{source:'way/1098805614'}]};
 const route={points,nodeIds:[0,1,2]};
 route.browseBridgeSpans=h.ctx.browseBridgeSpans(graph,route,[0,1]);
 assert.deepEqual(Array.from(route.browseBridgeSpans[0]),[10,12]);
 h.Y.CampusTerrain={height:()=>0,walkFloor:()=>6};
 assert.equal(h.ctx.browseRouteFloor(route,9.9,[6,0]),0);
 assert.equal(h.ctx.browseRouteFloor(route,11,[7,0]),6);
 assert.equal(h.ctx.browseRouteFloor(route,12.1,[8.1,0]),0);
});

test('a fitted entrance uses its own paving when a street passes above it',()=>{
 const h=setup(),points=[[0,0],[5,0],[10,0]];
 const graph={nodes:points.map(p=>({p})),edges:[{source:'street'},{source:'sunken-entry'}]};
 h.Y.BridgeGuides={has:id=>id===1,floor:(id,x,z)=>id===1&&z===0&&x<=9?-2:null};
 h.Y.CampusTerrain={height:()=>1,walkFloor:()=>8};
 for(const ids of [[0,1,2],[2,1,0]]){
  const r={points:ids.map(i=>points[i]),nodeIds:ids};
  r.browseBridgeSpans=h.ctx.browseBridgeSpans(graph,r,ids[0]===0?[0,1]:[1,0]);
  for(const [x,height] of [[2,1],[7,-2],[9.5,1]]){
   assert.equal(h.ctx.browseRouteFloor(r,ids[0]===0?x:10-x,[x,0]),height);
  }
 }
});

test('only the island walk section sharing a node with the short bridge uses its reached floor',()=>{
 const h=setup(),graph=h.Y.Network.build([
  {points:[[0,0],[5,0]],source:'way/1098805615'},
  {points:[[5,0],[11,0],[23,0]],source:'way/304218700'}
 ]);
 h.Y.CampusTerrain={walkFloor:()=>1.5,height:()=>0};
 for(const reverse of [false,true]){
  const path=reverse?[[23,0],[0,0]]:[[0,0],[23,0]];
  const r=h.Y.Network.route(graph,...path);
  r.browseBridgeSpans=h.ctx.browseBridgeSpans(graph,r,h.Y.Network.routeEdges(graph,r));
  for(const [x,ground] of [[1,1.5],[5.01,1.5],[10.99,1.5],[11.01,0],[22,0]]){
   assert.equal(h.ctx.browseRouteFloor(r,reverse?23-x:x,[x,0]),ground);
  }
 }
});

test('Hudong Bridge playback follows both stone approaches down to their dry road endpoints',()=>{
 const h=setup(),graph=h.Y.Network.build([
  {points:[[0,0],[6,0],[12,0]],source:'way/1098805619'},
  {points:[[12,0],[26,0]],source:'way/1098805618'},
  {points:[[26,0],[32,0],[38,0]],source:'way/1098805620'}
 ]);
 h.Y.CampusTerrain={height:()=>0,walkFloor:x=>x===6||x===32?null:1.35};
 for(const reverse of [false,true]){
  const ends=reverse?[[38,0],[0,0]]:[[0,0],[38,0]];
  const route=h.Y.Network.route(graph,...ends),ids=h.Y.Network.pathEdges(graph,route.nodeIds);
  route.browseBridgeSpans=h.ctx.browseBridgeSpans(graph,route,ids);
  for(const [x,y] of [[3,0],[6,.12],[9,1.35],[17,1.35],[29,1.35],[32,.12],[36,0]]){
   assert.equal(h.ctx.browseRouteFloor(route,reverse?38-x:x,[x,0]),y);
  }
 }
});

test('both Jingji Bridge approaches follow the stone and leave inland continuations on the bank',()=>{
 const h=setup(),graph=h.Y.Network.build([
  {points:[[0,0],[4,0],[8,0]],source:'way/1151417000'},
  {points:[[8,0],[28,0]],source:'way/1151416998'},
  {points:[[28,0],[33,0],[39,0]],source:'way/1151417001'}
 ]);
 h.Y.CampusTerrain={height:()=>0,walkFloor:(x,z)=>x===28&&z===.86?null:1.3+x/100};
 h.ctx.walker={surface:()=>.38};
 for(const reverse of [false,true]){
  const ends=reverse?[[39,0],[0,0]]:[[0,0],[39,0]];
  const route=h.Y.Network.route(graph,...ends);
  const ids=h.Y.Network.pathEdges(graph,route.nodeIds);
  route.browseBridgeSpans=h.ctx.browseBridgeSpans(graph,route,ids);
  for(const x of [1,4.01,7.99,14,28.01,32.99,38]){
   assert.equal(h.ctx.browseRouteFloor(route,reverse?39-x:x,[x,0]),x>=4&&x<=33?1.3+x/100:0);
  }
  assert.equal(h.ctx.browseRouteFloor(route,reverse?11:28,[28,.86]),.38);
 }
});

test('shared highlight geometry never contributes a travel step or a directional restriction',()=>{
 const h=setup(),N=h.Y.Network,g=h.network;
 const start=g.edges[0],bridge=g.edges[1],extra=g.edges[2];
 bridge.source='way/835960151';
 // The two garden entries share their visible strip with a second graph edge.
 const ordered=N.routeEdges;
 N.routeEdges=(graph,route)=>[...ordered(graph,route),extra.id];
 h.ctx.campus.walkAccess=[extra.id*4+3];
 h.plan(3);
 assert.deepEqual(Array.from(h.ctx.route.nodeIds),[start.a,start.b,bridge.b]);
 assert.deepEqual(Array.from(h.ctx.state.routeEdges),[start.id,bridge.id,extra.id]);
 assert.deepEqual(Array.from(h.ctx.route.browseBridgeSpans,span=>Array.from(span)),[[10,20]]);
 assert.equal(h.ctx.route.mapOnly,undefined);
 h.elements['route-from'].value='3';h.plan(1);
 assert.deepEqual(Array.from(h.ctx.route.browseBridgeSpans,span=>Array.from(span)),[[0,10]]);
});

test('Qiu north stair camera follows only the registered public part of the flight',()=>{
 const h=setup();
 for(const edge of h.network.edges)edge.source='way/1157605799';
 const fitted=h.network.edges[1].id;
 h.Y.BridgeGuides={has:id=>id===fitted};
 h.Y.CampusTerrain={height:()=>1,walkFloor:()=>9.77};
 h.ctx.walker={surface:()=>9.93};
 h.plan(3);
 assert.deepEqual(Array.from(h.ctx.route.browseBridgeSpans,span=>Array.from(span)),[[10,20,'entrance']]);
 for(const [distance,expected] of [[5,2],[15,10.93]]){
  h.ctx.routeDistance=distance;h.move();assert.equal(h.orbit.target[1],expected);
 }
});


test('Weixiu east-bank arrival card gives the distance from the road end to the house',()=>{
 const h=setup();
 for(const name of ['data','weixiu-east-range'])vm.runInContext(fs.readFileSync(path.join(src,name+'.js'),'utf8'),h.ctx);
 const site=h.Y.WeixiuEastRange.feature,road=h.Y.CAMPUS.features.find(f=>f.properties.pickId===917);
 h.by.set(917,road);h.by.set(1347,site);h.elements['route-from'].value='917';
 h.ctx.campus.network=h.Y.Network.build([{points:road.geometry.coordinates,w:4.5}]);
 h.plan(1347);
 const stop=h.ctx.route.points.at(-1),p=site.properties;
 assert.deepEqual(Array.from(stop),Array.from(p.routeApproach));
 const metres=Math.hypot(stop[0]-p.centre[0],stop[1]-p.centre[1]);assert.ok(metres>14.89&&metres<14.91);
 assert.match(h.elements['route-status'].textContent,/约 144 米，终点在东岸园路北端，距长屋中心约 15 米。/);
});

test('browsing an academic courtyard spur follows its last stone tread',()=>{
 const h=setup(),points=[[0,0],[3,0],[5,0]];
 const graph={nodes:points.map(p=>({p})),edges:[{source:'way/ordinary'},{source:'way/1153752223'}]};
 const route={points,nodeIds:[0,1,2]};
 route.browseBridgeSpans=h.ctx.browseBridgeSpans(graph,route,[0,1]);
 h.ctx.walker={surface:(x,z)=>x===5&&z===0?5.24:4.96};
 assert.equal(h.ctx.browseRouteFloor(route,2,[2,0]),0);
 assert.equal(h.ctx.browseRouteFloor(route,4,[4,0]),4.96);
 assert.equal(h.ctx.browseRouteFloor(route,5,[5,0]),5.24);
});

test('Songlin visits and departures use the last spur node on the public east landing',()=>{
 const h=setup(),door=[20,0],photoPoint=[10,0],id=180;
 h.by.set(id,{properties:{pickId:id,centre:photoPoint,diningCard:{}}});
 h.ctx.bySource=new Map([['way/1101754973',{geometry:{coordinates:[photoPoint,door]}}]]);
 h.ctx.diningApproaches={[id]:{p:photoPoint}};
 h.plan(id);
 assert.deepEqual(Array.from(h.ctx.route.points.at(-1)),door);
 assert.match(h.elements['route-status'].textContent,/松林餐厅东门前的台阶平台/);
 h.elements['route-from'].value=String(id);h.plan(1);
 assert.deepEqual(Array.from(h.ctx.route.points[0]),door);
 assert.deepEqual(h.ctx.diningApproaches[id].p,photoPoint);
});

test('Erfen and Naihe shore approaches stop using the raised foot surface at their inland junction',()=>{
 const h=setup();
 for(const [shore,bridge] of [['way/240825571','way/873446767'],['way/272351547','way/272351545']]){
  const graph=h.Y.Network.build([{points:[[0,0],[6,0],[12,0]],source:shore},{points:[[12,0],[18,0]],source:bridge}]);
  h.Y.CampusTerrain={height:()=>0,walkFloor:()=>.74};h.ctx.walker={surface:()=>.82};
  for(const reverse of [false,true]){
   const ends=reverse?[[18,0],[0,0]]:[[0,0],[18,0]];
   const route=h.Y.Network.route(graph,...ends),ids=h.Y.Network.pathEdges(graph,route.nodeIds);
   route.browseBridgeSpans=h.ctx.browseBridgeSpans(graph,route,ids);
   for(const [x,y] of [[3,0],[9,.82],[15,.74]])assert.equal(h.ctx.browseRouteFloor(route,reverse?18-x:x,[x,0]),y);
   if(bridge==='way/272351545')assert.equal(h.ctx.browseRouteFloor(route,reverse?0:18,[18,0]),.82);
  }
 }
});

test('ordinary route previews follow finished paving without switching to an upper floor',()=>{
 const h=setup(),p=[3,7],ground=4.5;
 h.Y.CampusTerrain={ready:true,height:()=>ground};
 const layers=[ground+.14,ground+3.8];
 h.ctx.walker={surface:(x,z,ceiling)=>{
  assert.deepEqual([x,z],p);
  return Math.max(...layers.filter(y=>y<=ceiling));
 }};
 assert.equal(h.ctx.browseRouteFloor({},0,p),layers[0]);
 assert.equal(h.ctx.browseRouteFloor({mapOnly:true},0,p),ground);
 layers.shift();
 assert.equal(h.ctx.browseRouteFloor({},0,p),ground);
});

test('roundoff at a terminal station keeps its bridge deck above the road',()=>{
 const h=setup(),route={browseBridgeSpans:[[0,19,'overpass']]};
 h.Y.CampusTerrain={ready:true,height:()=>1,walkFloor:()=>4.3};
 h.ctx.walker={surface:()=>1.12};
 assert.equal(h.ctx.browseRouteFloor(route,19+4e-15,[1,1]),4.3);
 assert.equal(h.ctx.browseRouteFloor(route,19.001,[1,1]),1.12);
});
