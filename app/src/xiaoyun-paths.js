/* OSM changeset 190730456 separates three forks below Bell Pavilion.
 * The two spring/winter orthophotos support the position of the opening.
 * The outer cuts keep the exact cross-sections of the existing park paths. */
(function(Y){
'use strict';
const original=[-211.332,-98.121],main=[-208.46,-88.75],west=[-212.15,-83.52],east=[-201.99,-80.01];
const westBends=[[-231.88,-93.05],[-227.05,-91.99]];
const sources=new Map([[149,'way/272351550'],[150,'way/272351551'],[151,'way/272351553'],[156,'way/272355329'],[160,'way/272355339']]);
const spans=new Map([[149,[3,4]],[150,[0,1]],[151,[0,2]],[156,[0,2]],[160,[0,1]]]);
const pavedKey='site-walk-xiaoyun-footpath',concreteKey='site-walk-xiaoyun-concrete',baseKey='footpaths-pond-ground-cut-6';
const fits=new WeakMap(),distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const same=(a,b)=>a&&b&&distance(a,b)<1e-5;
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const affected=f=>f?.geometry?.type==='LineString'&&sources.has(f.properties.pickId)&&sources.get(f.properties.pickId)===f.properties.id;
function plan(f){
 if(!affected(f))return null;
 if(fits.has(f))return fits.get(f);
 const id=f.properties.pickId,p=f.geometry.coordinates;
 if(!same(id===149?p.at(-1):p[0],original))throw Error('Review Xiaoyun source endpoint '+id);
 let line;
 if(id===149)line=[...p.slice(0,-1),...westBends,west];
 else if(id===150)line=[main,...p.slice(1)];
 else if(id===151)line=[east,mix(east,p[2],.37),...p.slice(2)];
 else if(id===156)line=[main,west,...p.slice(2)];
 else line=[main,east,...p.slice(1)];
 const result={type:'LineString',coordinates:line};fits.set(f,result);return result;
}
const position=(v,i)=>[Math.fround(v[i]),Math.fround(v[i+2])];
const signature=(v,i)=>[0,8,16].map(k=>position(v,i+k).join(',')).sort().join('/');
const quad=(v,i)=>[0,8,16,40].map(k=>position(v,i+k));
const area=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+(a[0]-p[0][0])*(b[1]-p[0][1])-(a[1]-p[0][1])*(b[0]-p[0][0]);},0)/2;
function half(poly,a,b,sign){
 const out=[],side=p=>sign*((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]));
 for(const [i,p] of poly.entries()){
  const q=poly[(i+1)%poly.length],d=side(p),e=side(q);
  if(d>=0)out.push(p);
  if((d<0)!==(e<0))out.push(mix(p,q,d/(d-e)));
 }
 return out;
}
// Each input is a convex ribbon quad. Publish only the pieces left outside
// earlier ribbons, giving the concrete connector one continuous wearing face.
function subtract(poly,quad){
 const sign=Math.sign(area(quad));let inside=poly;
 const out=[];
 for(let i=0;i<4&&inside.length>=3;i++){
  const a=quad[i],b=quad[(i+1)%4];
  if(inside.every(p=>sign*((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]))<=1e-9))return [poly];
  const outside=half(inside,a,b,-sign);
  if(outside.length>=3&&Math.abs(area(outside))>1e-8)out.push(outside);
  inside=half(inside,a,b,sign);
 }
 return out;
}
function append(poly,id,g){
 if(area(poly)>0)poly=poly.slice().reverse();
 for(let i=1;i+1<poly.length;i++){
  const tri=[poly[0],poly[i],poly[i+1]];
  if(Math.abs(area(tri))<1e-8)continue;
  g.tri(...tri.map(([x,z])=>[x,.12,z]),id===160?[[0,-160],[0,-160],[0,-160]]:undefined);
 }
}
let surfaces;
function prepare(){
 if(surfaces)return surfaces;
 const features=new Map(Y.CAMPUS.features.filter(affected).map(f=>[f.properties.pickId,f]));
 const removed=new Set(),mesh=new Map(),walk=new Map(),occupied=[];
 for(const id of [160,156,150,151,149]){
  const f=features.get(id),p=f.geometry.coordinates,[lo,hi]=spans.get(id);
  if(f.properties.width!==2)throw Error('Review Xiaoyun path width '+id);
  const source=Float32Array.from(Y.Geo.ribbon(p,2,.12).v),line=plan(f).coordinates,fit=Y.Geo.ribbon(line,2,.12).v;
  const start=id===149?lo:0,end=id===149?line.length-1:hi+line.length-p.length;
  const part=new Y.Geo.Geometry(),whole=new Y.Geo.Geometry();
  for(let j=0;j<source.length;j+=24){
   if(j>=lo*48&&j<hi*48)removed.add(signature(source,j));
   else whole.v.push(...source.slice(j,j+24));
  }
  for(let segment=start;segment<end;segment++){
   const ring=quad(fit,segment*48);
   if(segment===start&&lo>0){const border=quad(source,lo*48);ring[0]=border[0];ring[3]=border[3];}
   if(segment===end-1&&hi<p.length-1){const border=quad(source,(hi-1)*48);ring[1]=border[1];ring[2]=border[2];}
   let patches=[ring];for(const q of occupied)patches=patches.flatMap(poly=>subtract(poly,q));
   for(const polygon of patches)append(polygon,id,part);
   occupied.push(ring);
  }
  whole.v.push(...part.v);walk.set(id,whole);mesh.set(id,part);
 }
 surfaces={removed,mesh,walk};return surfaces;
}
function walkGeometry(f){return affected(f)?prepare().walk.get(f.properties.pickId):null;}
function fit(key,rows,spatial,g){
 if(key!==baseKey)return null;
 const {removed}=prepare(),v=Float32Array.from(g.v),removedTriangles=[];
 for(let i=0;i<v.length;i+=24)if(removed.has(signature(v,i)))removedTriangles.push(i/24);
 if(!removedTriangles.length)return null;
 if(removedTriangles.length!==14||removed.size!==14)throw Error('Review Xiaoyun source road triangles');
 const out=new Float32Array(v.length-14*24);let cursor=0,target=0;
 for(const index of removedTriangles){const end=index*24;out.set(v.subarray(cursor,end),target);target+=end-cursor;cursor=end+24;}
 out.set(v.subarray(cursor),target);const geometry={v:out,detailWidth:g.detailWidth||0};
 return {geometry,removedTriangles,data:rows,spatial:Y.Visibility.prepare(rows,geometry),count:rows.length/28};
}
// Existing IDs are retained for both route highlight ownership and access masks.
// Node 392 is an existing degree-two waypoint, kept inline on the east branch.
const changes=[
 [401,149,381,400,[-234.263,-92.869],west,westBends],
 [402,150,382,383,main,[-214.765,-102.452]],
 [412,151,-1,392,east,mix(east,[-192.09,-81.355],.37)],
 [413,151,392,393,mix(east,[-192.09,-81.355],.37),[-192.09,-81.355]],
 [421,156,382,400,main,west],[422,156,400,401,west,[-213.279,-70.396]],
 [442,160,382,-1,main,east],[-1,160,-1,417,east,[-195.353,-70.374]]
];
const guidePaths=new Map(changes.slice(0,-1).map(([id,,,,a,b,inner=[]])=>['route-'+id,[a,...inner,b]]));
function guide(key,g){
 const path=guidePaths.get(key);if(!path)return g;
 return Y.Landscape42.warp(Y.Geo.ribbon(path,1.8,.32));
}
function extend(graph){
 if(!graph||graph.edges.some(e=>e.xiaoyunNew))return graph;
 if(!graph.edges.some(e=>e.source===sources.get(160)))return graph;
 if(!same(graph.nodes[382]?.p,original)||!same(graph.nodes[400]?.p,[-212.143,-84.952])||
    !same(graph.nodes[392]?.p,[-199.145,-81.744]))throw Error('Review Xiaoyun source graph');
 const newNode=graph.nodes.length,move=new Map([[382,main],[400,west],[392,changes[2][5]]]);
 const changed=new Set(changes.slice(0,-1).map(c=>c[0])),edges=graph.edges.slice(),nodes=graph.nodes.slice();
 const touch=new Set(changes.flatMap(c=>c.slice(2,4)).filter(id=>id>=0));touch.add(382);
 for(const i of touch){const n=nodes[i];nodes[i]={...n,p:move.get(i)||n.p,links:n.links.filter(l=>!changed.has(l.edge))};}
 nodes.push({id:newNode,p:east,links:[]});
 for(const [originalId,way,from,to,start,end,inner=[]] of changes){
  const add=originalId<0,edge=edges[add?442:originalId];
  if(edge.source!==sources.get(way))throw Error('Review Xiaoyun edge '+originalId);
  const id=add?edges.length:originalId,a=from<0?newNode:from,b=to<0?newNode:to;
  if(!same(nodes[a].p,start)||!same(nodes[b].p,end))throw Error('Review Xiaoyun path ends');
  const points=[start,...inner,end],length=points.slice(1).reduce((sum,p,i)=>sum+distance(points[i],p),0);
  edges[id]={...edge,id,a,b,points,length,...(inner.length?{xiaoyunBends:true}:{}),...(add?{xiaoyunNew:true}:{})};
  nodes[a].links.push({edge:id,to:b,cost:length});nodes[b].links.push({edge:id,to:a,cost:length});
 }
 return {...graph,nodes,edges};
}
function emit(engine,graph){
 const {mesh}=prepare(),stone=new Y.Geo.Geometry();
 for(const [id,g] of mesh)if(id!==160)stone.v.push(...g.v);
 engine.add(pavedKey,stone,Y.M.identity(),'#cbc7b7',[7,0,0,0]);
 engine.add(concreteKey,mesh.get(160),Y.M.identity(),'#cbc7b7',[7,0,0,0]);
 const e=graph?.edges.find(e=>e.xiaoyunNew);if(e)engine.add('route-'+e.id,Y.Landscape42.warp(Y.Geo.ribbon(e.points,1.8,.32)),Y.M.identity(),'#3a9a7d',[17,950000+e.id,0,0]);
}
Y.XiaoyunPaths={handles:key=>key===baseKey,plan,walkGeometry,fit,guide,extend,emit};
})(YY);
