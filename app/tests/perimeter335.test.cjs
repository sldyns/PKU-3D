const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const APP=path.resolve(__dirname,'..'),ctx=vm.createContext({console,document:{createElement:()=>({getContext:()=>new Proxy({measureText:s=>({width:s.length*20})},{get:(o,k)=>o[k]||(()=>{})})})}});
vm.runInContext('var YY={}',ctx);
for(const m of fs.readFileSync(APP+'/index.html','utf8').matchAll(/script src="src\/(.*?)\.js"/g)){if(m[1]==='scene-v29')break;vm.runInContext(fs.readFileSync(APP+'/src/'+m[1]+'.js','utf8'),ctx,{filename:m[1]});}
const Y=ctx.YY,runs=Y.Fences35.plan(Y.CAMPUS),mid=r=>r.a.map((v,i)=>(v+r.c[i])/2),plain=v=>JSON.parse(JSON.stringify(v));
test('resource street frontage has no campus fence across the station or main-block doors',()=>{
 const extra=runs.filter(r=>r.campus&&mid(r)[0]>164.069&&mid(r)[0]<386.563&&mid(r)[1]>741);
 assert.equal(extra.length,0,'frontage belongs to the street-facing building boundary');
});
test('solid south-west wall remains continuous across internal dormitory road ends',()=>{
 for(const x of[-121.436,-41.224,37.202,80]){
  const wall=runs.filter(r=>r.campus&&r.a[1]>740&&Math.min(r.a[0],r.c[0])<=x&&Math.max(r.a[0],r.c[0])>=x);
  assert.equal(wall.length,1);assert.equal(wall[0].style,'masonry');
 }
 assert.ok(runs.filter(r=>r.style==='masonry').every(r=>Math.max(r.a[0],r.c[0])<110),'south gate opening is retained');
});
test('omitted ref-only resource checkpoint is selectable at its original map coordinate',()=>{
 const gate=Y.CAMPUS.features.find(f=>f.properties.id==='node/10076453368');assert.ok(gate);
 assert.deepEqual(plain(gate.geometry.coordinates),[389.698,742.254]);assert.equal(gate.properties.kind,'gate');
 assert.equal(gate.properties.tags.ref,'资源楼出入口');assert.ok(!gate.properties.reviewed);
 const road=Y.CAMPUS.features.find(f=>f.properties.pickId===204);assert.equal(road.geometry.coordinates.length,14,'mapped road is not deleted on an unverified no-gate assumption');
});
test('station is discoverable on its fitted west annex, without a duplicate building',()=>{
 const resource=Y.CAMPUS.features.find(f=>f.properties.pickId===137);assert.ok(resource.properties.aliases.includes('南门驿站'));
 const obs=resource.properties.frontObservation46;assert.ok(obs);assert.ok(obs.target[0]>151&&obs.target[0]<159);assert.ok(obs.target[2]>739&&obs.target[2]<745);
 assert.equal(Y.CAMPUS.features.filter(f=>f.properties.kind==='building'&&f.properties.id==='way/240832252').length,1);
});
test('west wall continues beneath the mapped elevated bridge and has its own vehicle gate',()=>{
 const bridge=runs.filter(r=>r.campus&&mid(r)[0]<-410&&mid(r)[0]>-450&&mid(r)[1]>247&&mid(r)[1]<275);
 assert.ok(bridge.length>8,'bridge crossing does not remove the ground wall');
 assert.ok(bridge.every(r=>r.style==='rubble'));
 const gate=Y.CAMPUS.features.find(f=>f.properties.id==='node/380721886');assert.ok(gate);
 assert.equal(gate.properties.tags.motor_vehicle,'yes');assert.equal(gate.properties.tags.foot,'no');
});
test('all sports fence plans remain byte-identical to the preceding scene',()=>{
 const sports=plain(runs.filter(r=>!r.campus));assert.equal(sports.length,753);
 assert.equal(crypto.createHash('sha256').update(JSON.stringify(sports)).digest('hex'),'f1d47af7dd36ba11a43e2ab7c1591460dac2b81f82912204131f3a7521c45204');
});
test('new gate and rubble emissions are finite and preserve caller transforms',()=>{
 const records=[],b=new Y.Builder({add:(key,g,m,col,meta)=>records.push({key,g,m,meta})});b.origin=[2,3,4];b.rotation=.4;b.id=123;b.anim=7;const old=plain([b.origin,b.rotation,b.id,b.anim]);
 for(const id of['node/10076453368','node/380721886'])Y.Gates33.render(b,Y.CAMPUS.features.find(f=>f.properties.id===id));
 assert.deepEqual(plain([b.origin,b.rotation,b.id,b.anim]),old);assert.ok(records.length>40);
 assert.ok(records.every(r=>r.m.every(Number.isFinite)&&r.g.v.every(Number.isFinite)));
 const ids=Y.CAMPUS.features.map(f=>f.properties.pickId);assert.equal(ids.length,new Set(ids).size,'restored gates never reuse a pick ID');
 for(let i=0;i<4;i++)for(const g of Y.Perimeter335.rubbleMeshes(i)){
  assert.ok(g.v.length>0);for(let j=0;j<g.v.length;j+=8){assert.ok(Math.abs(g.v[j])<=1.2);assert.ok(g.v[j+1]>=0&&g.v[j+1]<=2.03);assert.ok(Math.abs(g.v[j+2])<.24);}
 }
});
test('fitted gates connect to their actual boundary endpoints instead of leaving side bypasses',()=>{
 const links=Y.Perimeter335.planConnections(Y.CAMPUS,runs);assert.equal(links.length,6);
 for(const id of['south-west','resource-east','west-side-left','west-side-right']){
  const link=links.find(x=>x.name===id);assert.ok(link);
  assert.ok(runs.some(r=>[r.a,r.c].some(p=>Math.hypot(p[0]-link.a[0],p[1]-link.a[1])<1e-8)),'join starts at an actual generated endpoint');
 }
 const link=links.find(x=>x.name==='resource-building-return');assert.deepEqual(plain(link.a),[386.563,733.072]);
 assert.ok(links.every(l=>Math.hypot(l.a[0]-l.c[0],l.a[1]-l.c[1])<15));
});

test('Resources checkpoint screen posts reach the ground without lowering their original tops',()=>{
 vm.runInContext(fs.readFileSync(APP+'/src/campus-terrain.js','utf8'),ctx);
 const boxes=[],gate=Y.CAMPUS.features.find(f=>f.properties.id===Y.Perimeter335.gateId);
 const b=new Y.Builder({add(key,geometry,matrix,colour,meta){
  if(key==='box')boxes.push([...matrix,0,0,0,1,...meta,0,0,1,1]);
 }});
 Y.Perimeter335.render(b,gate);
 Y.Perimeter335.renderConnections(b,Y.CAMPUS,runs);
 const post=boxes.find(r=>r[21]===0&&Math.abs(r[5]-2.4)<.001);
 const distant=post.slice();distant[12]+=60;boxes.push(distant);
 const rows=new Float32Array(boxes.flat()),geometry={v:new Float32Array(Y.Geo.box().v)};
 const fit=require('../tools/ground-footings.cjs')(()=>({floor:.02}));
 fit.register('box',rows,()=>geometry);
 const fits=fit.corrections(),changed=new Set(fits.box.filter((_,i)=>i%3===0));
 const uprights=boxes.map((r,i)=>({r,i})).filter(({r})=>Math.abs(Math.hypot(r[0],r[2])-.07)<.001&&
  Math.abs(Math.hypot(r[8],r[10])-.09)<.001&&r[12]<400&&r[12]>380&&(Math.abs(r[5]-2.4)<.001||Math.abs(r[5]-2.44)<.001));
 assert.equal(uprights.length,16);assert(!changed.has(boxes.length-1));
 const before=rows.slice(),spatial=Y.Visibility.prepare(rows,geometry);
 Y.CampusTerrain.fitFootings('box',rows,spatial,geometry,fits);
 for(const {i} of uprights){
  assert(changed.has(i));const k=i*28;
  assert(rows[k+13]-rows[k+5]/2<.009);
  assert(Math.abs((rows[k+13]+rows[k+5]/2)-(before[k+13]+before[k+5]/2))<1e-6);
 }
 assert.deepEqual(spatial,Y.Visibility.prepare(rows,geometry));
});

test('the visible Resources checkpoint screens and lower rail stop the walker, with its drawn opening clear',()=>{
 const load=f=>vm.runInContext(fs.readFileSync(APP+'/src/'+f+'.js','utf8'),ctx);
 const app=fs.readFileSync(APP+'/src/app-v29.js','utf8');
 vm.runInContext(app.slice(0,app.indexOf('/* Time-based orbit transitions')),ctx);
 load('walk-network');
 const gate=Y.CAMPUS.features.find(f=>f.properties.id===Y.Perimeter335.gateId),r=gate.properties.rotation,[x,z]=gate.geometry.coordinates;
 const at=(u,v)=>[x+Math.cos(r)*u+Math.sin(r)*v,z-Math.sin(r)*u+Math.cos(r)*v];
 const p=at(1.25,-2),q=at(1.25,2);
 const network={nodes:[{id:0,p,links:[]},{id:1,p:q,links:[]}],edges:[{id:0,a:0,b:1,w:3,points:[p,q]}]};
 const walker=Y.WalkNetwork.createWalker({features:[gate]},{network,fenceRuns:[]});
 for(const u of [-2.45,-.65,2.45])assert(!walker.allowed(at(u,0)));
 for(const sign of [-1,1]){
  assert(walker.enterNearby(at(1.25,sign),0));
  for(let i=1;i<=40;i++)assert(walker.tryStep(at(1.25,sign*(1-i/20))));
  assert(Math.hypot(walker.position[0]-at(1.25,-sign)[0],walker.position[1]-at(1.25,-sign)[1])<.001);
 }
});

test('both Resources checkpoint guide ends share the walk opening; neighbouring roads retain their survey line',()=>{
 vm.runInContext(fs.readFileSync(APP+'/src/walk-network.js','utf8'),ctx);
 const gate=Y.CAMPUS.features.find(f=>f.properties.id===Y.Perimeter335.gateId),p=gate.geometry.coordinates;
 const source='way/595592769',points=[[388.92,730.64],p,[390.073,747.04],[390.85,760.1]];
 const edges=points.slice(1).map((q,id)=>{
  const a=points[id],length=Math.hypot(q[0]-a[0],q[1]-a[1]);
  return {id,source,w:4,a:id,b:id+1,points:[a,q],length};
 });
 // Another way joins the physical checkpoint, while a separate way can
 // have a different graph node at precisely the same survey coordinates.
 points.push([393,743],p.slice(),[394,740]);
 for(const [a,b] of [[4,1],[5,6]]){
  const length=Math.hypot(points[b][0]-points[a][0],points[b][1]-points[a][1]);
  edges.push({id:edges.length,source:'way/test-connector',a,b,w:2,points:[points[a],points[b]],length});
 }
 const nodes=points.map((p,id)=>({id,p,links:edges.filter(e=>e.a===id||e.b===id).map(e=>({edge:e.id,to:e.a===id?e.b:e.a,cost:e.length}))}));
 const graph={nodes,edges};const walk=Y.WalkNetwork.walkingGraph(graph),centre=walk.nodes[1].p;
 assert.deepEqual(plain(graph.nodes[1].p),plain(p));assert(Math.hypot(centre[0]-p[0],centre[1]-p[1])>1);
 assert.equal(walk.edges[2],edges[2]);assert.equal(walk.nodes[3],nodes[3]);
 assert.equal(walk.edges[4],edges[4]);assert.equal(walk.nodes[5],nodes[5]);
 for(const e of walk.edges){
  assert.deepEqual(plain(e.points[0]),plain(walk.nodes[e.a].p));
  assert.deepEqual(plain(e.points.at(-1)),plain(walk.nodes[e.b].p));
  for(const n of [e.a,e.b])assert.equal(walk.nodes[n].links.find(l=>l.edge===e.id).cost,e.length);
 }
 assert.equal(walk.edges[3].points.at(-1),centre);
 for(const e of edges.slice(0,2)){
  const line=walk.edges[e.id].points;
  assert(line.some(v=>v===centre));assert.equal(walk.nodes[1].links.find(l=>l.edge===e.id).cost,walk.edges[e.id].length);
  const original=Y.Geo.ribbon(e.points,1.8,.32),g=Y.WalkNetwork.resourceRibbon(original);
  const corners=[];
  for(let i=0;i<g.v.length;i+=8)if(Math.hypot(g.v[i]-centre[0],g.v[i+2]-centre[1])<1){
   if(!corners.some(([x,z])=>Math.hypot(x-g.v[i],z-g.v[i+2])<.001))corners.push([g.v[i],g.v[i+2]]);
  }
  assert.equal(corners.length,2);
  assert(Math.hypot((corners[0][0]+corners[1][0])/2-centre[0],(corners[0][1]+corners[1][1])/2-centre[1])<.001);
  assert(Math.abs(Math.hypot(corners[0][0]-corners[1][0],corners[0][1]-corners[1][1])-1.22)<.001);
 }
 const other=Y.Geo.ribbon(edges[2].points,1.8,.32);assert.equal(Y.WalkNetwork.resourceRibbon(other),other);
});

test('fixed shoes at South Gate, Yanyuan Building Gate and the northeast checkpoint meet the paving across their footprints',()=>{
 const fixed=new Map([[760,8],[767,13],[1337,10]]);
 const boxes=[],builder=new Y.Builder({add(key,g,m,c,meta){
  if(key==='box')boxes.push([...m,...Y.M.color(c),1,...meta,0,0,1,1]);
 }});
 for(const id of fixed.keys())Y.Gates33.render(builder,Y.CAMPUS.features.find(f=>f.properties.pickId===id));
 const rows=Float32Array.from(boxes.flat()),original=rows.slice(),geometry=Y.Geo.box();
 // Reproduce the crossing between the higher road and lower verge beneath
 // the Yanyuan rear booth. The existing top plane must meet the superstructure.
 const floor=x=>x<468?.086:-.015;
 const fit=require('../tools/ground-footings.cjs')((x,z)=>({floor:floor(x,z)}));
 fit.register('box',rows);const fits=fit.corrections(),indices=new Set();
 const spatial=Y.Visibility.prepare(rows,geometry);
 Y.CampusTerrain.fitFootings('box',rows,spatial,geometry,fits);
 for(let n=0;n<fits.box.length;n+=3)indices.add(fits.box[n]);
 const hits=new Map();
 for(let i=0;i<rows.length;i+=28){
  const id=rows[i+21];
  if(!indices.has(i/28)){
   assert.deepEqual(rows.subarray(i,i+28),original.subarray(i,i+28));continue;
  }
  hits.set(id,1+(hits.get(id)||0));
  assert.ok(Math.abs(rows[i+13]+rows[i+5]/2-original[i+13]-original[i+5]/2)<1e-6);
  for(const u of [-.5,0,.5])for(const v of [-.5,0,.5]){
   const x=rows[i+12]+u*rows[i]+v*rows[i+8],z=rows[i+14]+u*rows[i+2]+v*rows[i+10];
   assert.ok(rows[i+13]-rows[i+5]/2<=floor(x,z)-.0119);
  }
 }
 assert.deepEqual(hits,fixed);assert.deepEqual(spatial,Y.Visibility.prepare(rows,geometry));
});
