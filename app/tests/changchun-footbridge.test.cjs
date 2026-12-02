'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(app,f),'utf8');
const env=vm.createContext({YY:{},Float32Array,atob});
for(const name of ['data','math','geometry','network','changchun-footbridge','campus-terrain'])vm.runInContext(read('src/'+name+'.js'),env);
const Y=env.YY,B=Y.ChangchunFootbridge,T=Y.CampusTerrain;
T.configure(JSON.parse(read('data/campus-relief.json')));
const way=Y.CAMPUS.features.find(f=>f.properties.id===B.source),points=way.geometry.coordinates;
test('both returns reach the ground and the full-width deck clears Yiheyuan Road',()=>{
 let deck;
 B.emit({add(key,g){if(key===B.deckKey)deck=g.v;}},T);
 assert.equal(deck.length,3*48*(points.length-1));
 for(let i=0;i<deck.length;i+=8)assert.ok(deck[i+4]>.95);
 for(const [index,offset] of [[0,0],[points.length-1,deck.length-8]]){
  const [x,z]=points[index];assert.ok(Math.abs(deck[offset+1]-T.ground(x,z)-.12)<1e-5);
 }
 const marked=Y.Network.build([{points,w:2,kind:'footway',source:B.source}]);
 const strips=B.guides(marked,T);
 assert.equal(Object.keys(strips).length,marked.edges.length);
 for(const e of marked.edges){
  const xyz=strips[e.id];assert.equal(xyz.length,18);
  if(e.points.every(p=>p[0]>-489&&p[0]<-420)&&e.length>35)
   for(let i=0;i<xyz.length;i+=3)assert.ok(xyz[i+1]-T.ground(xyz[i],xyz[i+2])>5);
 }
 const old=Float32Array.from(Y.Geo.ribbon(points,2,.12).v),other=Float32Array.from(Y.Geo.ribbon([[-465,240],[-462,275]],2,.12).v);
 assert.deepEqual(Array.from(B.removeSourceRibbon(Float32Array.from([...old,...other]))),Array.from(other));
});
test('internal plan intersections do not allow a turn from the bridge to the street underneath',()=>{
 const roads=Y.CAMPUS.features.filter(f=>[B.source,'way/240832230','way/1160812193'].includes(f.properties.id)).map(f=>({
  source:f.properties.id,points:f.geometry.coordinates,w:f.properties.width,kind:f.properties.tags.highway
 }));
 const plan=Y.Network.build(roads),g=B.splitLevels(plan);
 assert.equal(g.nodes.length,plan.nodes.length+2);
 for(const n of g.nodes){
  const upper=n.links.filter(l=>g.edges[l.edge].source===B.source);
  if(upper.length&&upper.length<n.links.length)assert.deepEqual(Array.from(n.p),Array.from(points.at(-1)));
  for(const l of n.links)assert.ok(g.nodes[l.to].links.some(b=>b.to===n.id&&b.edge===l.edge));
 }
 assert.equal(B.splitLevels(g),g);
});

test('the two avenue surfaces meet the earlier road ends and keep each carriageway under the bridge',()=>{
 const bands=[];
 const at=(line,z)=>{
  const i=line.findIndex(([next],j)=>j>0&&next>=z),a=line[i-1],b=line[i];
  return a[1]+(b[1]-a[1])*(z-a[0])/(b[0]-a[0]);
 };
 B.approachStreet((key,ring)=>bands.push({key,ring}),at);
 function extent(z){
  return bands.filter(b=>b.key==='asphalt'&&b.ring.some(p=>p[1]===z)).map(b=>b.ring.filter(p=>p[1]===z).map(p=>p[0]).sort((a,b)=>a-b)).sort((a,b)=>a[0]-b[0]);
 }
 const north=extent(105),south=extent(555);
 assert.equal(north.length,2);assert.equal(north[0][1],north[1][0]);
 assert.ok(Math.abs(north[0][0]-(-457.945-4.05))<1e-6);
 assert.ok(Math.abs(north[1][1]-(-457.945+4.05))<1e-6);
 assert.equal(south.length,2);
 for(const [i,expected] of [[0,[-432.210-4.8,-432.210+4.8]],[1,[-407.273-5.36,-407.273+5.36]]])
  assert.ok(south[i].every((x,j)=>Math.abs(x-expected[j])<1e-6));
 for(const [x,key] of [[-467,'asphalt'],[-454,'median'],[-444,'asphalt']]){
  const matches=bands.filter(b=>b.key!=='paint'&&b.ring[0][1]<=255&&b.ring[1][1]>255).filter(({ring:[a,b,c,d]})=>{
   const t=(255-a[1])/(b[1]-a[1]),lo=a[0]+(b[0]-a[0])*t,hi=d[0]+(c[0]-d[0])*t;
   return x>=lo&&x<=hi;
  });
  assert.deepEqual(matches.map(v=>v.key),[key]);
 }
});

test('route access, seeking, feet and both cameras retain the selected overpass or street storey',
 {skip:!fs.existsSync(path.join(app,'assets/runtime-v46/scene/relief-walkways.json'))},()=>{
 const scene='assets/runtime-v46/scene/';
 for(const name of ['models','footprints','architecture-v30','landscape-v42','walk-route-search','walk-network'])
  vm.runInContext(read('src/'+name+'.js'),env);
 const viewer=read('src/app-v29.js');
 vm.runInContext(viewer.slice(0,viewer.indexOf('/* Time-based orbit transitions')),env);
 env.Y=Y;
 vm.runInContext(viewer.slice(viewer.indexOf('const browseBridgeSources='),viewer.indexOf('function planRoute(')),env);
 T.registerDecks(JSON.parse(read(scene+'relief-walkways.json')));
 const underWays=['way/240832230','way/1160812193'];
 const roads=Y.CAMPUS.features.filter(f=>f.properties.id===B.source||underWays.includes(f.properties.id));
 const graph=B.splitLevels(Y.Network.build(roads.map(f=>({
  source:f.properties.id,points:f.geometry.coordinates,w:f.properties.width,kind:f.properties.tags.highway
 }))));
 const campus={...JSON.parse(read(scene+'relief-effective.json')).campus,network:graph};
 campus.walkAccess=require('../tools/bake-walk-access.cjs')(Y,campus);
 const walk=()=>Y.WalkNetwork.createWalker(Y.CAMPUS,campus);
 const close=(a,b)=>assert(Math.abs(a-b)<.002,`${a} differs from ${b}`);
 const route=(a,b)=>{
  const r=Y.WalkNetwork.plan(campus,a,b);
  assert(r&&!r.mapOnly);
  r.browseBridgeSpans=env.browseBridgeSpans(graph,r,Y.Network.pathEdges(graph,r.nodeIds));
  return r;
 };
 for(const line of [points,points.slice().reverse()]){
  const r=route(line[0],line.at(-1)),w=walk();
  assert.equal(r.browseBridgeSpans.length,13);
  assert(w.enter(line[0]));
  for(let d=0;d<r.length+.105;d+=.105){
   const station=Math.min(d,r.length),p=Y.Network.sample(r.points,station).point,deck=T.walkFloor(...p,true);
   assert(w.follow(r,station,.05));
   close(w.supportHeight(),deck);
   close(w.camera().eye[1],deck+1.68);
   close(env.browseRouteFloor(r,station,p),deck);
  }
  for(const [start,end] of r.browseBridgeSpans){
   const d=(start+end)/2,p=Y.Network.sample(r.points,d).point,deck=T.walkFloor(...p,true);
   assert(w.enter(p));assert(w.supportHeight()<deck-.30);
   assert(w.follow(r,d));close(w.supportHeight(),deck);
   close(w.thirdCamera().target[1],deck+1.35);
   for(const side of [-.09,.09]){
    const x=p[0]+side*Math.cos(w.yaw),z=p[1]+side*Math.sin(w.yaw);
    close(w.footSurface(x,z),T.walkFloor(x,z,true));
   }
   assert(w.follow(r,d+.105,.05));close(w.supportHeight(),T.walkFloor(...w.position,true));
  }
 }
 // At each split node the same X/Z supports two independent routes. A
 // street seek and subsequent timed steps stay below the raised deck.
 for(const source of underWays){
  const crossing=graph.nodes.find(n=>n.links.length===2&&n.links.every(l=>graph.edges[l.edge].source===source)&&
   graph.nodes.some(other=>other!==n&&other.p===n.p&&other.links.every(l=>graph.edges[l.edge].source===B.source)));
  assert(crossing);
  const [a,b]=crossing.links.map(l=>graph.nodes[l.to].p);
  for(const [start,end] of [[a,b],[b,a]]){
   const r=route(start,end),w=walk(),station=Math.hypot(start[0]-crossing.p[0],start[1]-crossing.p[1]);
   assert.equal(r.browseBridgeSpans.length,0);
   assert(w.enter(crossing.p));assert(w.follow(r,station));assert(w.follow(r,station+.105,.05));
   close(w.supportHeight(),w.surface(...w.position));
   assert(T.walkFloor(...w.position,true)>w.camera().eye[1]+4);
  }
 }
 // The campus perimeter crosses the span here. Its wall still stops a
 // street walker, and the deck's two railings still stop lateral movement.
 const w=walk();
 assert(w.enterNearby([-434.5,252]));assert(w.tryStep([-435,252]));
 assert(w.crosses(w.position,[-439,252]));assert(!w.tryStep([-439,252]));
 const [a,b]=points.slice(2,4),p=a.map((v,i)=>(v+b[i])/2),length=Math.hypot(b[0]-a[0],b[1]-a[1]);
 const side=[(a[1]-b[1])/length,(b[0]-a[0])/length];
 for(const sign of [-1,1]){
  assert(B.enterDeck(w,p,T));let blocked=false;
  for(let i=1;i<=25;i++){
   if(!w.tryStep(p.map((v,j)=>v+sign*side[j]*i*.1))){blocked=true;break;}
  }
  assert(blocked);
  const previous=w.position,feet=w.supportHeight();
  assert(!B.enterDeck(w,p.map((v,j)=>v+sign*side[j]*1.67),T));
  assert.equal(w.position,previous);close(w.supportHeight(),feet);
 }
});
