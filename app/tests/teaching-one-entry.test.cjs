'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),zlib=require('node:zlib');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),moduleRoot=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8'),collector=require('../tools/teaching-one-walk.cjs');
function setup(){
 const ctx=vm.createContext({YY:{},atob,Float32Array,performance});
 for(const file of ['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','visibility','walk-network']){
  vm.runInContext(read('src/'+file+'.js'),ctx,{filename:file});
 }
 vm.runInContext(fs.readFileSync(path.join(moduleRoot,'src/teaching-one-north.js'),'utf8'),ctx);
 const app=read('src/app-v29.js');vm.runInContext(app.slice(0,app.indexOf('/* Time-based orbit transitions')),ctx);
 const Y=ctx.YY,T=Y.CampusTerrain;
 T.configure(JSON.parse(read('data/campus-relief.json')));
 const dir=path.join(root,'assets/runtime-v46/scene'),source=JSON.parse(fs.readFileSync(path.join(dir,'canopy-effective.json'))),chunks=new Map();
 function floats(ref){
  if(!chunks.has(ref.chunk)){
   const c=source.chunks[ref.chunk],b=zlib.gunzipSync(fs.readFileSync(path.join(dir,c.file)));let raw=b;
   if(c.shuffle){raw=Buffer.alloc(b.length);let n=0;for(let lane=0;lane<c.shuffle;lane++)for(let i=lane;i<b.length;i+=c.shuffle)raw[i]=b[n++];}
   chunks.set(ref.chunk,raw);
  }
  const b=chunks.get(ref.chunk);return new Float32Array(b.buffer,b.byteOffset+ref.offset,ref.length);
 }
 function rows(key){return floats(source.buckets.find(b=>b.key===key).data);}
 return {Y,T,rows};
}
test('the north door replaces one classroom window, preserves the south recess and exposes two stone plinth ends',()=>{
 const {Y,rows}=setup(),part=Y.TeachingOneNorth,g=Y.Geo.box();
 const fit=key=>part.fit(key,rows(key),null,g);
 const w=fit('015-long-windows-box'),p=fit('015-waist-and-panels-box'),b=fit('015-door-back-body');
 assert.equal(w.count,532-7+30);assert.equal(w.count*28,w.data.length);
 assert.equal(p.count,26);assert.equal(p.count*28,p.data.length);
 for(const [key,result] of [['015-long-windows-box',w],['015-waist-and-panels-box',p],['015-door-back-body',b]])assert.equal(part.fit(key,result.data,result.spatial,result.geometry),null);
 const front=part.world(30.3,0),south=part.world(30.3,17.8);
 function depth(xz){const point=Y.M.apply(b.data,[xz[0],0,xz[1],1]);return part.local(point[0],point[2])[1];}
 assert(Math.abs(depth(front)-.40)<1e-5);assert(Math.abs(depth(south)-17.8)<1e-5);
 for(let i=0;i<w.data.length;i+=28){
  const [u,v]=part.local(w.data[i+12],w.data[i+14]);
  assert(!(Math.abs(u-30.3)<1.3&&v<0&&w.data[i+13]<3.5));
 }
});
test('ground movement follows the actual tileside ramp and the original south stair to both closed doors',()=>{
 const {Y,T,rows}=setup(),part=Y.TeachingOneNorth,p=part.world,base=T.objectHeight(48,...p(30.3,0));
 const deck=[],walls=[],box=Y.Geo.box(),floor=(id,tri)=>deck.push(...tri.flat()),wall=(id,tri)=>walls.push(...tri.flat());
 function collect(key,g,raw){const placed=new Float32Array(raw);for(let i=0;i<placed.length;i+=28)placed[i+13]+=base;collector.collect(key,()=>g,placed,Y,floor,wall);}
 for(const key of ['015-south-front-stairs-box','015-south-three-bay-porch-box','015-south-door-box'])collect(key,box,rows(key));
 part.emit({add(key,g,m,t,meta){collect(key,g,[...m,...Y.M.color(t),1,...meta,0,0,1,1]);}});
 deck.obstacles=walls;deck.courts=[[48,0,deck.length/3]];deck.crossingEnd=0;deck.buildingPorches=collector.areas();T.registerDecks(deck);
 const graph={nodes:[{},{}],edges:[{a:0,b:1,points:[p(22,26),p(40,26)],w:2}]};
 function walker(start){const w=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:graph});w.position=start;return w;}
 function move(w,end){
  const a=w.position.slice(),length=Math.hypot(end[0]-a[0],end[1]-a[1]),n=Math.ceil(length/.06);
  w.yaw=Math.atan2(end[0]-a[0],a[1]-end[1]);for(let i=0;i<n;i++)w.move(1,0,length/n/2.1);
  return Math.hypot(end[0]-w.position[0],end[1]-w.position[1]);
 }
 const entry=[37.857,38.756],platform=[28.201,39.758],n=walker(entry),yaw=Math.atan2(platform[0]-entry[0],entry[1]-platform[1]);
 assert(n.enterNearby(entry,yaw));assert(Math.hypot(n.position[0]-entry[0],n.position[1]-entry[1])<.001);
 assert(move(n,platform)<.008,'approach and traverse the entire north ramp');
 assert(Math.abs(n.supportHeight()-base-.31)<.001);
 assert(move(n,p(30.3,1.1))>.8);assert(move(n,p(30.3,-.87))<.008);
 assert(move(n,entry)<.008);
 const south=walker(p(30.3,25));
 for(const [v,h] of [[23.96,.15],[23.60,.30],[23.24,.45],[22.88,.60],[20.7,.60],[18.45,.60]]){
  assert(move(south,p(30.3,v))<.008,'south treads at '+v);assert(Math.abs(south.supportHeight()-base-h)<.002);
 }
 assert(move(south,p(30.3,17.2))>.7);
 assert(move(south,p(30.3,25))<.008);
});

test('the upper link east of Teaching Building 1 is separate from the ground footway',()=>{
 const {Y}=setup(),ctx=vm.createContext({YY:Y});
 for(const name of ['changchun-footbridge','site-fabric','walk-route-search'])vm.runInContext(read('src/'+name+'.js'),ctx);
 const upper='way/628032102',lower='way/876533992';
 const ways=[upper,lower].map(id=>Y.CAMPUS.features.find(f=>f.properties.id===id));
 assert.equal(ways[0].properties.tags.layer,'1');
 const ribbons=ways.map(f=>Float32Array.from(Y.Geo.ribbon(f.geometry.coordinates,f.properties.width,.12).v));
 assert.deepEqual(Array.from(Y.ChangchunFootbridge.removeSourceRibbon(Float32Array.from([...ribbons[0],...ribbons[1]]))),Array.from(ribbons[1]));
 const raw=Y.Network.build(ways.map(f=>({source:f.properties.id,points:f.geometry.coordinates,w:f.properties.width})));
 const graph=Y.SiteFabric.walkNetwork(raw),campus={network:graph};
 const ids=source=>graph.edges.filter(e=>e.source===source).map(e=>e.id);
 const above=ids(upper),below=ids(lower);
 assert.equal(above.length,3);assert.equal(below.length,2);
 assert.equal(graph.nodes.length,raw.nodes.length+1);
 assert.equal(Y.SiteFabric.walkNetwork(graph),graph);
 for(const n of graph.nodes){
  assert.equal(new Set(n.links.map(l=>graph.edges[l.edge].source)).size,1);
  for(const l of n.links)assert(graph.nodes[l.to].links.some(back=>back.to===n.id&&back.edge===l.edge));
 }
 campus.walkAccess=require('../tools/bake-walk-access.cjs')(Y,campus);
 assert.deepEqual(Array.from(campus.walkAccess),Array.from(above,id=>id*4+3));
 const upperEnds=ways[0].geometry.coordinates,groundEnds=ways[1].geometry.coordinates;
 assert(Y.WalkNetwork.plan({network:graph},upperEnds[0],upperEnds.at(-1)).mapOnly);
 for(const [a,b] of [groundEnds,Array.from(groundEnds).reverse()]){
  const route=Y.WalkNetwork.plan(campus,a,b);
  assert(route&&!route.mapOnly);
  assert.deepEqual(Array.from(Y.Network.pathEdges(graph,route.nodeIds)).sort(),Array.from(below).sort());
 }
 for(const tip of [upperEnds[0],upperEnds.at(-1)]){
  assert.equal(Y.WalkNetwork.plan(campus,groundEnds[0],tip),null);
  assert.equal(Y.WalkNetwork.plan(campus,tip,groundEnds[1]),null);
 }
 assert(Y.WalkNetwork.plan(campus,upperEnds[0],upperEnds.at(-1)).mapOnly);
 const w=Y.WalkNetwork.createWalker(Y.CAMPUS,campus);
 assert(w.enter(upperEnds[0]));
 assert(Math.hypot(w.position[0]-upperEnds[0][0],w.position[1]-upperEnds[0][1])>6);

 // Exercise the alternate-endpoint solver with only the final elevated edge
 // enabled. Its west end shares X/Z with the street, but only the upper node
 // reaches its east end. This mask is local to the solver regression.
 const mask=above.slice(0,-1).map(id=>id*4+3);
 const partial=Y.WalkNetwork.plan({network:graph,walkAccess:mask},upperEnds[0],upperEnds.at(-1));
 assert(partial&&!partial.mapOnly);
 assert.deepEqual(Array.from(partial.nodeIds),[graph.edges[above.at(-1)].a,graph.edges[above.at(-1)].b]);
});
