'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const campus=JSON.parse(read('data/campus.json'));
const ctx=vm.createContext({YY:{CAMPUS:campus,Architecture30:{}},Float32Array,performance,atob});
for(const n of ['math','geometry','footprints','network','walk-route-search','science1-west-entry15','science-one-forecourt',
 'qiu-north-steps','qiu-plaza-routes','teaching-health-walk','visibility','xiaoyun-paths']){
 const file=n==='xiaoyun-paths'?path.resolve(__dirname,'../src/xiaoyun-paths.js'):path.join(root,'src',n+'.js');
 vm.runInContext(fs.readFileSync(file,'utf8'),ctx,{filename:file});
}
const Y=ctx.YY,X=Y.XiaoyunPaths,plain=o=>JSON.parse(JSON.stringify(o));
const archive=JSON.parse(read('assets/runtime-v46/scene/canopy-effective.json'));
const primary=archive.campus.network;
const old=Y.TeachingHealthWalk.extend(Y.QiuPlazaRoutes.extend(primary)),graph=X.extend(old);
const hash=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const close=(a,b,tol=1e-5)=>assert.ok(distance(a,b)<tol,JSON.stringify([a,b]));
const length=line=>line.slice(1).reduce((s,p,i)=>s+distance(p,line[i]),0);
const main=[-208.46,-88.75],west=[-212.15,-83.52],east=[-201.99,-80.01],
 bend1=[-231.88,-93.05],bend2=[-227.05,-91.99],oldJunction=[-211.332,-98.121];
const ways=new Map([[149,272351550],[150,272351551],[151,272351553],[156,272355329],[160,272355339]]);
const edges=[[401,149,381,400],[402,150,382,383],[412,151,1630,392],[413,151,392,393],
 [421,156,382,400],[422,156,400,401],[442,160,382,1630],[1838,160,1630,417]];
const changed=new Set(edges.map(row=>row[0])),by=new Map(campus.features.map(f=>[f.properties.pickId,f]));
test('the archived graph replays exactly and only seven established edges and one new continuation change',()=>{
 // The west forecourt approach predates Xiaoyun. Replay its two archived
 // intermediate stations for the historical digest, then compare Xiaoyun
 // against the live upstream graph below, including the revised approach.
 const replay=plain(old),approach=replay.edges[1831];
 assert.equal(approach.source,'survey/teaching-health-walk');
 const historicalBends=[[228.65596843815862,313.43894422355527],[225.75813467938667,313.5583255973777]];
 assert.equal(approach.points.length,4);
 historicalBends.forEach((p,i)=>close(approach.points[i+1],p,.008));
 assert(Math.abs(approach.length-length(approach.points))<1e-8);
 approach.points.splice(1,2,...historicalBends);
 for(const id of [approach.a,approach.b]){
  const link=replay.nodes[id].links.find(l=>l.edge===approach.id);
  assert(Math.abs(link.cost-approach.length-1e-7)<1e-12);
  link.cost=length(approach.points)+1e-7;
 }
 approach.length=length(approach.points);
 assert.equal(hash(replay),'ed9d8fc95603fb4681e7b4853f82b88356912c821db04f44fad94b6a6addf89e');
 assert.deepEqual([old.nodes.length,old.edges.length,graph.nodes.length,graph.edges.length],[1630,1838,1631,1839]);
 assert.deepEqual(plain(old.nodes[382].links.map(l=>l.edge).sort((a,b)=>a-b)),[401,402,412,421,442]);
 for(const [i,e] of old.edges.entries()){
  const q=graph.edges[i];assert.equal(q.id,e.id);assert.equal(q.source,e.source);
  if(!changed.has(i))assert.deepEqual(plain(q),plain(e));
 }
 const incident=new Set(edges.flatMap(row=>row.slice(2)));
 for(const n of old.nodes){
  const q=graph.nodes[n.id];
  if(!incident.has(n.id)){assert.deepEqual(plain(q),plain(n));continue;}
  if(![382,392,400].includes(n.id))close(n.p,q.p);
  assert.deepEqual(plain(q.links.filter(l=>!changed.has(l.edge))),plain(n.links.filter(l=>!changed.has(l.edge))));
 }
 assert.equal(X.extend(graph),graph);
 for(const [id,w,a,b] of edges){
  const e=graph.edges[id];assert.equal(e.source,'way/'+ways.get(w));
  assert.deepEqual([e.a,e.b],[a,b]);close(e.points[0],graph.nodes[a].p);close(e.points.at(-1),graph.nodes[b].p);
  assert.ok(Math.abs(e.length-length(e.points))<1e-6);
  for(const [from,to] of [[a,b],[b,a]]){
   const link=graph.nodes[from].links.filter(l=>l.edge===id);assert.equal(link.length,1);
   assert.equal(link[0].to,to);assert.equal(link[0].cost,e.length);
  }
 }
 for(const [id,p,links] of [[382,main,[402,421,442]],[400,west,[401,421,422]],[1630,east,[412,442,1838]]]){
  close(graph.nodes[id].p,p);assert.deepEqual(plain(graph.nodes[id].links.map(l=>l.edge).sort((a,b)=>a-b)),links);
 }
 assert.deepEqual(plain(graph.edges[401].points.slice(1,-1)),[bend1,bend2]);
});
function inTri(v,i,p){
 const side=(a,b)=>(v[i+b]-v[i+a])*(p[1]-v[i+a+2])-(v[i+b+2]-v[i+a+2])*(p[0]-v[i+a]);
 const a=side(0,8),b=side(8,16),c=side(16,0);
 if(Math.abs(a+b+c)<1e-9)return false;
 const tol=.00002*Math.max(1,...[0,8,16].map((k,j)=>Math.hypot(v[i+k]-v[i+(j+1)%3*8],v[i+k+2]-v[i+(j+1)%3*8+2])));
 return (a>=-tol&&b>=-tol&&c>=-tol)||(a<=tol&&b<=tol&&c<=tol);
}
const covers=(v,p)=>{for(let i=0;i<v.length;i+=24)if(inTri(v,i,p))return true;return false;};
test('map centre lines, route guides and rendered paving agree at all three forks, including the concrete connector',()=>{
 Y.Landscape42={warp:g=>g};
 const draws=new Map();X.emit({add:(k,g,m,c,p)=>draws.set(k,{v:g.v,meta:p})},graph);
 const concrete=draws.get('site-walk-xiaoyun-concrete'),other=draws.get('site-walk-xiaoyun-footpath');
 assert.equal(by.get(160).properties.tags.surface,'concrete');assert.equal(concrete.meta[0],7);
 assert.ok(concrete.v.length&&other.v.length);
 for(let i=7;i<concrete.v.length;i+=8)assert.equal(concrete.v[i],-160);
 for(let i=7;i<other.v.length;i+=8)assert.notEqual(other.v[i],-160);
 for(const [id,way] of edges){
  const road=by.get(way),line=X.plan(road).coordinates,e=graph.edges[id];
  const key='route-'+id,guide=id===1838?draws.get(key).v:X.guide(key,{v:[]}).v;
  for(let j=1;j<e.points.length;j++){
   const a=e.points[j-1],b=e.points[j];
   for(let k=0;k<=12;k++){
    const p=a.map((u,i)=>u+(b[i]-u)*k/12);
    assert.ok(line.slice(1).some((q,l)=>Y.Footprints.distSegment(p,line[l],q)<.00002),'map '+id);
    assert.ok(covers(guide,p),'guide '+id);
    assert.ok(covers(concrete.v,p)||covers(other.v,p)||((k===0||k===12)&&covers(X.walkGeometry(road).v,p)),'paving '+[id,k,...p]);
    if(way===160&&k>0&&k<12)assert.ok(covers(concrete.v,p),'concrete road '+id);
   }
  }
 }
 assert(!covers(concrete.v,oldJunction)&&!covers(other.v,oldJunction),'the former five-way crossing remains bare');
 for(const [id,feature] of by)if(!ways.has(id))assert.equal(X.plan(feature),null,'unexpected map edit '+id);
});
function staged(name){return read('src/'+name+'.js');}
test('all five approaches route and walk continuously in both directions along the displayed branches',()=>{
 for(const n of ['models','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','water392-road316','site-fabric','walk-network']){
  vm.runInContext(staged(n),ctx,{filename:n});
 }
 const app=staged('app-v29');
 vm.runInContext(app.slice(0,app.indexOf('/* Time-based orbit transitions')),ctx);
 Y.CampusTerrain.configure(JSON.parse(read('data/campus-relief.json')));
 Y.CampusTerrain.registerDecks(JSON.parse(read('assets/runtime-v46/scene/relief-walkways.json')));
 // Both the shipped site patch and the procedural fallback apply treesWithForms
 // before creating the walker. A canopy-only tree table leaves the old stump on the new path.
 Y.SiteFabric.configure(JSON.parse(read('data/site-survey.json')),{});
 const trees=Y.SiteFabric.treesWithForms(archive.campus.trees),c={...archive.campus,network:graph,trees};
 const stump=records=>records.find(t=>t.id===800251);
 const oldRoot=stump(archive.campus.trees),newRoot=stump(trees);
 close(oldRoot.point,[-221.73563703786724,-89.17267814417184]);
 close(newRoot.point,[-222.85250606302066,-87.20793806450409]);
 assert.equal(newRoot.trunkRadius,oldRoot.trunkRadius);
 const w=Y.WalkNetwork.createWalker(campus,c);
 assert(w.allowed(oldRoot.point));assert(!w.allowed(newRoot.point));
 const mixed=Y.WalkNetwork.createWalker(campus,{...c,trees:archive.campus.trees});
 assert(!mixed.allowed([-222.256993006993,-89.2653846153846]),'a stale canopy source would obstruct the west approach');
 const paths=[[381,400,382,383],[381,400,382,1630,392,393],[381,400,401],[381,400,382,1630,417],
  [383,382,1630,392,393],[383,382,400,401],[383,382,1630,417],[393,392,1630,382,400,401],
  [393,392,1630,417],[401,400,382,1630,417]];
 for(const forward of paths)for(const nodes of [forward,forward.slice().reverse()]){
  const from=graph.nodes[nodes[0]].p,to=graph.nodes[nodes.at(-1)].p,route=Y.WalkNetwork.plan(c,from,to);
  assert.ok(route&&!route.mapOnly);
  assert.deepEqual(plain(route.nodeIds),nodes);
  const expected=[from];
  for(let j=1;j<nodes.length;j++){
   const [id]=edges.find(([,w,a,b])=>(a===nodes[j-1]&&b===nodes[j])||(b===nodes[j-1]&&a===nodes[j]));
   if(id===401)expected.push(...(nodes[j-1]===381?[bend1,bend2]:[bend2,bend1]));
   expected.push(graph.nodes[nodes[j]].p);
  }
  assert.deepEqual(plain(route.points),plain(expected));
  assert.ok(Math.abs(route.length-length(expected))<1e-6);
  assert(w.enterNearby(from));close(w.position,from,.001);
  let previousHeight=w.supportHeight();
  for(let j=1;j<route.points.length;j++){
   const a=route.points[j-1],b=route.points[j],steps=Math.ceil(distance(a,b)/.12);
   for(let k=1;k<=steps;k++){
    const p=a.map((v,i)=>v+(b[i]-v)*k/steps);
    assert(w.tryStep(p),'walker stopped on '+nodes.join('-')+' at '+p);
    const height=w.supportHeight(),eye=w.camera().eye;close([eye[0],eye[2]],p);
    assert.ok(Math.abs(eye[1]-height-1.68)<.00001&&Math.abs(height-previousHeight)<.01);
    previousHeight=height;
   }
  }
  close(w.position,to);
 }
});
test('the plan painter draws all five corrected paths and culls them against the corrected bounds',()=>{
 const app=staged('app-v29'),features=[...ways.keys()].map(i=>structuredClone(by.get(i))),marks=new Map();
 const env=vm.createContext({Y,D:{features},mode:'plan',planView:{w:100},innerWidth:100,svg:{setAttribute(){}},
  planBox:()=>[-240,-110,60,60],selected:null,state:{labels:false},route:null,promenades:[],plainMapMode:null,
  $:()=>({checked:false}),planDrawing:{begin(){marks.clear();},mark:(id,type,attrs)=>marks.set(id,attrs),end(){}}});
 const section=(from,to)=>{
  const a=app.indexOf(from),b=app.indexOf(to,a+from.length);assert.ok(a>=0&&b>a,from);return app.slice(a,b);
 };
 vm.runInContext(section('registerYannanPlan();','const westOfficePath').replace('registerYannanPlan();',''),env);
 vm.runInContext(section('const planPaths=','function mapFrame45')+section('function drawPlanNow()','function labelCandidates')+'drawPlanNow();',env);
 for(const f of features){
  const id=f.properties.pickId,points=X.plan(by.get(id)).coordinates;
  const expected=points.map((p,j)=>(j?'L':'M')+p.join(',')).join(' ');
  assert.equal(marks.get('place-'+id).d,expected);
  const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
  assert.deepEqual(plain(f.properties.modelPlanBounds),[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]);
 }
});
test('the mixed ground mesh splices fourteen identified old triangles and retains every other vertex byte',()=>{
 const key='footpaths-pond-ground-cut-6',b=archive.buckets.find(b=>b.key===key),m=archive.meshes[b.mesh];
 const zlib=require('node:zlib'),chunks=new Map();
 function view(ref,Type){
  const c=archive.chunks[ref.chunk];
  if(!chunks.has(c.file)){
   const encoded=zlib.gunzipSync(fs.readFileSync(path.join(root,'assets/runtime-v46/scene',c.file)));
   let bytes=encoded;
   if(c.shuffle){
    bytes=Buffer.alloc(encoded.length);let src=0;
    for(let j=0;j<c.shuffle;j++)for(let i=j;i<bytes.length;i+=c.shuffle)bytes[i]=encoded[src++];
   }
   chunks.set(c.file,bytes);
  }
  const bytes=chunks.get(c.file);return new Type(bytes.buffer,bytes.byteOffset+ref.offset,ref.length*4/Type.BYTES_PER_ELEMENT);
 }
 const vertices=view(m.buffer,Float32Array),indices=view(m.indices,Uint32Array),rows=view(b.data,Float32Array);
 assert.equal(m.indexType,'uint32');
 const source=new Float32Array(indices.length*8);
 indices.forEach((index,i)=>source.set(vertices.subarray(index*8,index*8+8),i*8));
 const result=X.fit(key,rows,null,{v:source,detailWidth:m.detailWidth});
 const removed=[237,238,239,240,259,260,261,262,273,274,275,276,291,292];
 assert.deepEqual(plain(result.removedTriangles),removed);
 const kept=result.geometry.v;
 assert.equal(result.data,rows);assert.equal(kept.length,source.length-removed.length*24);
 const bytes=v=>Buffer.from(v.buffer,v.byteOffset,v.byteLength);
 let from=0,to=0;
 for(const tri of [...removed,source.length/24]){
  const end=tri*24,next=to+end-from;
  assert.ok(bytes(source.subarray(from,end)).equals(bytes(kept.subarray(to,next))),'unchanged triangles before '+tri);
  from=end+24;to=next;
 }
 assert.equal(X.fit(key,rows,null,result.geometry),null);
});
