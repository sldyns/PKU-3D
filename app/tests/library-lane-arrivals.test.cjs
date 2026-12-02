'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const packet=path.join(app,'assets/runtime-v46/scene/relief-walkways.json');
const read=name=>fs.readFileSync(path.join(app,'src',name+'.js'),'utf8');
const env=vm.createContext({YY:{},Float32Array,atob,performance});
for(const name of ['data','math','geometry','models','footprints','network','water392-road316',
                   'architecture-adapter','architecture-v30','landscape-v42','bridge-guides','campus-terrain','walk-network']){
 vm.runInContext(read(name),env,{filename:name});
}
const viewer=read('app-v29');
vm.runInContext(viewer.slice(0,viewer.indexOf('/* Time-based orbit transitions')),env);
const Y=env.YY,terrain=Y.CampusTerrain,network=Y.WalkNetwork;
terrain.configure(JSON.parse(fs.readFileSync(path.join(app,'data/campus-relief.json'))));
const sites=[
 {way:'way/1165051997',owner:224,mapped:[-53.915,65.199],pavingEnd:[-53.85819,68.69390],stop:[-53.8620,68.46]},
 {way:'way/1165051998',owner:1,mapped:[-47.442,113.066],pavingEnd:[-47.68528,107.29912],stop:[-47.70001,106.95]}
];
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function graphFor(site,reverse=false){
 const way=Y.CAMPUS.features.find(f=>f.properties.id===site.way);
 const points=Array.from(way.geometry.coordinates);
 if(reverse)points.reverse();
 const length=distance(...points);
 return {way,graph:{nodes:points.map((p,id)=>({id,p,links:[{edge:0,to:1-id,cost:length}]})),
  edges:[{id:0,a:0,b:1,points,source:site.way,length,w:2}]}};
}
function cap(vertices,first){
 const a=first?0:8,b=first?40:16;return [(vertices[a]+vertices[b])/2,(vertices[a+2]+vertices[b+2])/2];
}
test('the facing library arrivals keep their lane junctions and fit both orientations of the graph, paving and highlights',()=>{
 for(const site of sites)for(const reverse of [false,true]){
  const {graph,way}=graphFor(site,reverse),fitted=network.walkingGraph(graph);
  const edge=fitted.edges[0],end=reverse?0:1;
  assert(distance(graph.edges[0].points[end],site.mapped)<.00001);
  assert.equal(edge.points[1-end],graph.edges[0].points[1-end]);
  assert(distance(edge.points[end],site.stop)<.00001);
  assert.equal(fitted.nodes[end].p,edge.points[end]);
  assert.equal(fitted.nodes[end].links[0].cost,distance(...edge.points));
  const guide=network.footwayGuide(Y.Geo.ribbon(graph.edges[0].points,1.8,.32));
  assert(distance(cap(guide.v,reverse),site.stop)<.001);
  const old=Float32Array.from(Y.Geo.ribbon(way.geometry.coordinates,way.properties.width,.12).v);
  assert(distance(cap(network.fitPavedWays(old),false),site.pavingEnd)<.001);
 }
});
test('the outdoor walks reach both thresholds and return while stationary glass and north-wing masonry still block entry',
 {skip:!fs.existsSync(packet)},()=>{
 terrain.registerDecks(JSON.parse(fs.readFileSync(packet)));
 for(const site of sites){
  const {graph}=graphFor(site),[a,b]=network.walkingGraph(graph).edges[0].points;
  const w=network.createWalker(Y.CAMPUS,{network:graph});
  w.position=Array.from(a);
  const walk=(start,end)=>{
   const steps=Math.ceil(distance(start,end)/.05);
   for(let i=1;i<=steps;i++){
    const p=start.map((v,k)=>v+(end[k]-v)*i/steps);
    assert(w.tryStep(p),site.way+' failed at '+p);
   }
  };
  walk(a,b);
  assert(Math.abs(w.supportFloor()-w.surface(...b))<.001);
  if(site.owner===224){
   assert(terrain.wallHits(-53.8866,66.9449,w.supportFloor()+.23,w.supportFloor()+1.68,.22));
   assert(!w.tryStep([-53.8866,66.9449]));
  }else{
   assert(!w.clear([-47.6965,107.033],.28));
   assert(!w.tryStep([-47.6965,107.033]));
  }
  assert(!w.allowed(site.mapped));
  walk(b,a);
 }
});
test('the guide follows the exposed road until the sloped stone rises through it, including both rounded caps',()=>{
 const compile=require('../tools/library-teaching-entrance-guides.cjs').ancientBooks;
 const edge={id:1569,source:sites[0].way,points:[[-53.608,84.086],sites[0].stop]};
 const flat={Geo:Y.Geo,Landscape42:{warp:g=>g},CampusTerrain:{warp:(_,g)=>g},WalkNetwork:{walkingGraph:g=>g}};
 const [a,b]=edge.points,ux=(b[0]-a[0])/distance(a,b),uz=(b[1]-a[1])/distance(a,b);
 const point=(t,side)=>[a[0]+t*(b[0]-a[0])-uz*side,-.08+.60*t,a[1]+t*(b[1]-a[1])+ux*side];
 const stone=[point(-.1,-2),point(1.1,-2),point(1.1,2),point(-.1,2)].flat();
 const guides=compile(flat,{edges:[edge]},{points:stone,paving:[0,1,2,0,2,3]});
 terrain.registerDecks({version:2,tileSize:32,tiles:[],bridgeGuides:guides});
 for(let k=0;k<=100;k++){
  const t=k/100,[x,y,z]=point(t,0),h=Y.BridgeGuides.floor(1569,x,z);
  assert(h!=null&&Math.abs(h-Math.max(.12,y))<.000003);
 }
});
