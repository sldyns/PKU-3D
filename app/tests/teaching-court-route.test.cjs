'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const app=path.resolve(__dirname,'..'),Y={CAMPUS:require(path.join(app,'data/campus.json'))},scope=vm.createContext({YY:Y,Float32Array});
const load=name=>vm.runInContext(fs.readFileSync(path.join(app,'src',name+'.js'),'utf8'),scope,{filename:name});
for(const file of ['math','geometry','network','walk-route-search','teaching-courtyard','walk-network'])load(file);
const ways=new Set(['way/240825558','way/240825559','way/1157605800','way/1157605801','way/1157605802']);
const roads=Y.CAMPUS.features.filter(f=>ways.has(f.properties.id));
const network=Y.Network.build(roads.map(f=>({points:f.geometry.coordinates,source:f.properties.id,kind:f.properties.tags.highway,w:f.properties.width})));
load('water392-road316');
const court=Y.TeachingCourtyard,dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
test('the original footway, stair and exterior footway meet at both ends of the fitted flight',()=>{
 const original=JSON.stringify(network),g=Y.WalkNetwork.walkingGraph(network),parts=g.edges.filter(e=>court.bridgeLeg(e)>=0).sort((a,b)=>court.bridgeLeg(a)-court.bridgeLeg(b));
 assert.deepEqual(Array.from(parts,e=>e.kind),['footway','steps','footway','footway','footway']);
 const [bridge,steps,outside,returnPath,east]=parts,stair=court.bridgeStair;
 assert(dist(bridge.points[0],court.entry)<1e-5);
 assert(dist(bridge.points.at(-1),steps.points[0])<1e-5);
 assert(dist(steps.points.at(-1),outside.points[0])<1e-5);
 const [head,foot]=steps.points.map(q=>court.local(...q));
 const u=(stair.west+stair.east)/2;
 assert(Math.abs(head[0]-u)<1e-5&&Math.abs(foot[0]-u)<1e-5);
 assert(head[1]<=stair.head&&stair.head-head[1]<.04);
 assert(Math.abs(foot[1]-stair.head-stair.count*stair.going)<1e-5);
 assert(dist(returnPath.points[0],outside.points.at(-1))<1e-5);
 assert(dist(east.points[0],outside.points.at(-1))<1e-5);
 assert(dist(returnPath.points[1],network.edges[returnPath.id].points[0])<1e-5);
 assert(dist(returnPath.points.at(-1),network.edges[returnPath.id].points.at(-1))<1e-5);
 assert(Math.abs(court.local(...outside.points.at(-1))[0]-13.8)<1e-5);
 const beyond=g.edges.filter(e=>e.source===outside.source&&e!==outside&&e!==returnPath);
 assert(beyond.length>0&&beyond.every(e=>e===network.edges[e.id]));
 const expected=[...bridge.points,...steps.points.slice(1),...outside.points.slice(1)];
 for(const route of [expected,expected.slice().reverse()]){
  const r=Y.WalkNetwork.plan({network},route[0],route.at(-1));
  assert(r&&!r.mapOnly);assert.equal(r.points.length,route.length);
  assert(r.points.every((p,i)=>dist(p,route[i])<1e-5));
  assert(Math.abs(r.length-route.slice(1).reduce((sum,p,i)=>sum+dist(p,route[i]),0))<1e-5);
 }
 assert.equal(JSON.stringify(network),original);
});
