'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=path.resolve(__dirname,'..'),campus=require('../data/campus.json');
const env=vm.createContext({YY:{CAMPUS:campus}});
for(const name of ['network','walk-route-search','yingjie-plaza-route'])vm.runInContext(fs.readFileSync(path.join(app,'src',name+'.js'),'utf8'),env);
const {Network,YingjiePlazaRoute:plaza}=env.YY;
const ways=campus.features.filter(f=>[754,755].includes(f.properties.pickId));
function graph(features){return Network.build(features.map(f=>({points:f.geometry.coordinates,source:f.properties.id,w:2,kind:'footway',name:'校园道路'})));}
test('connect the two paths at opposite corners of the mapped Yingjie square and walk to and from the south doors',()=>{
 const before=graph(ways),start=ways.find(f=>f.properties.pickId===754).geometry.coordinates[0];
 const unchanged=JSON.stringify(before),after=plaza.extend(before);
 assert.equal(JSON.stringify(before),unchanged);assert.equal(plaza.extend(after),after);
 assert.equal(after.edges.length,before.edges.length+2);assert.equal(after.nodes.length,before.nodes.length+1);
 for(const e of before.edges)assert.equal(after.edges[e.id],e);
 const square=campus.features.find(f=>f.properties.id===plaza.square).geometry.coordinates[0];
 const bridge=after.edges.find(e=>e.source===plaza.square);
 for(const p of bridge.points)assert(square.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<.02));
 const there=Network.route(after,start,plaza.door),back=Network.route(after,plaza.door,start);
 assert(there.length>75&&there.length<85);assert.equal(back.length,there.length);
 const ids=r=>Array.from(Network.routeEdges(after,r),id=>after.edges[id].source);
 assert.deepEqual(ids(there),[ways[0].properties.id,plaza.square,ways[1].properties.id,plaza.entrance]);
 assert.deepEqual(ids(back),ids(there).reverse());
});
test('a missing footway or a non-touching plaza vertex cannot create a connection',()=>{
 const missing=graph(ways.slice(0,1));assert.equal(plaza.extend(missing),missing);
 const disconnected=graph(ways),tip=disconnected.nodes.find(n=>n.p[1]===318.303);
 tip.p=[tip.p[0]+1,tip.p[1]];assert.equal(plaza.extend(disconnected),disconnected);
});
