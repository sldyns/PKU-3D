'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=path.resolve(__dirname,'..'),Y={CAMPUS:require('../data/campus.json')},ctx=vm.createContext({YY:Y,Float32Array});
for(const file of ['math','geometry','network','langrun-north-footbridge','langrun-north-path']){
 vm.runInContext(fs.readFileSync(path.join(app,'src',file+'.js'),'utf8'),ctx);
}
const pathFit=Y.LangrunNorthPath,bridge=Y.LangrunNorthFootbridge;
const road=Y.CAMPUS.features.find(f=>f.properties.pickId===218);
const toPlain=v=>JSON.parse(JSON.stringify(v));
test('the two October footways join opposite ends of the mapped bridge, keeping the public junctions',()=>{
 const src=require('../assets/runtime-v46/scene/canopy-effective.json').campus.network,g=pathFit.extend(src);
 assert.deepEqual([g.edges.length,g.nodes.length],[src.edges.length,src.nodes.length]);assert.equal(pathFit.extend(g),g);
 const edges=g.edges.slice(612,635);
 assert.deepEqual(toPlain(edges[8].points),toPlain(bridge.ends));assert.equal(edges[8].source,bridge.source);
 assert.deepEqual(toPlain(pathFit.plan(road).coordinates),toPlain([edges[0].points[0],...edges.flatMap(e=>e.points.slice(1))]));
 assert.deepEqual(g.nodes[564].p,src.nodes[564].p);assert.deepEqual(g.nodes[587].p,src.nodes[587].p);
 for(const e of edges){
  assert.deepEqual(toPlain(e.points[0]),toPlain(g.nodes[e.a].p));
  assert.deepEqual(toPlain(e.points.at(-1)),toPlain(g.nodes[e.b].p));
  const length=e.points.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p[0]-e.points[i][0],p[1]-e.points[i][1]),0);
  const links=[g.nodes[e.a],g.nodes[e.b]].map(n=>n.links.find(l=>l.edge===e.id));
  for(const {cost} of links)assert(Math.abs(cost-length)<1e-6);
 }
});
test('both curved approaches meet the two metre deck edge to edge and blend back to the outside surface',()=>{
 const terrain={ground:(x,z)=>.15+(x+125)*.006+(z+550)*.003};
 pathFit.emit({add(key,g){
  for(let j=0;j<g.v.length;j+=24)assert(g.v[j+4]>0,'folded path at '+[g.v[j],g.v[j+2]]);
 }},terrain);
 const approaches=pathFit.approaches(terrain);
 for(const [end,rows] of approaches.entries()){
  assert(Math.abs(rows[0].distance)<1e-8);assert(Math.abs(rows.at(-1).distance-6.5)<1e-8);
  rows[0].sides.forEach(([x,y,z],j)=>{
   assert(Math.abs(x-bridge.section(end)[j][0])<1e-6&&Math.abs(z-bridge.section(end)[j][1])<1e-6);
   assert.equal(y,bridge.deckHeight);
  });
  for(const [x,y,z] of rows.at(-1).sides)assert(Math.abs(y-terrain.ground(x,z)-.12)<1e-7);
 }
 const v=Float32Array.from(Y.Geo.ribbon(road.geometry.coordinates,2,.12).v),rest=pathFit.removeOriginal(v);
 assert.deepEqual(Array.from(rest),[...v.slice(0,48),...v.slice(11*48)]);
});
