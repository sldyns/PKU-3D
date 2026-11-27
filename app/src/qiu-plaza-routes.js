/* The east campus gate and the north stair are joined inside the paved plaza.
   The short link is a fitted line of travel across that surface. OSM has no
   centreline there. Keep every original road and its picking ID intact. */
(function(Y){'use strict';
const source='survey/qiu-north-plaza';
const gateRoad={source:'way/1175104563',p:[462.633,452.943]};
const parkingRoad={source:'way/1160812195',p:[441.102,435.966]};
const eastSide=[[461.9,446],[461.6,440.4],[458.2,437.5]];
function junction(graph,ref){
 for(const edge of graph.edges){
  if(edge.source!==ref.source)continue;
  for(const id of [edge.a,edge.b]){
   const node=graph.nodes[id];
   if(Math.hypot(node.p[0]-ref.p[0],node.p[1]-ref.p[1])<.05)return node;
  }
 }
 return null;
}
const stairWay='way/1157605799',landingCache=new WeakMap();
function landing(graph){
 if(!graph)return null;
 if(!landingCache.has(graph))landingCache.set(graph,graph.edges.find(e=>e.qiuLanding)?.points.at(-1)||null);
 return landingCache.get(graph);
}
function extendLanding(graph){
 const model=Y.QiuNorthSteps;
 if(!model||landing(graph))return graph;
 for(const e of graph.edges){
  if(e.source!==stairWay)continue;
  const stop=model.landingOn(e.points);if(!stop)continue;
  // Keep the complete mapped continuation and its indoor access mask. Only
  // the new dead-end shares the exact exterior prefix up to the terrace.
  const start=graph.nodes[stop.from===0?e.a:e.b],id=graph.nodes.length,edgeId=graph.edges.length;
  const length=Math.hypot(start.p[0]-stop.p[0],start.p[1]-stop.p[1]);
  const link={...e,id:edgeId,a:start.id,b:id,points:[start.p,stop.p],length,qiuLanding:true};
  const nodes=graph.nodes.slice();
  nodes[start.id]={...start,links:[...start.links,{to:id,edge:edgeId,cost:length}]};
  nodes.push({id,p:stop.p,links:[{to:start.id,edge:edgeId,cost:length}]});
  return {...graph,nodes,edges:[...graph.edges,link]};
 }
 return graph;
}
function extend(graph){
 if(!graph)return graph;
 if(graph.edges.some(e=>e.source===source))return extendLanding(graph);
 const a=junction(graph,gateRoad),b=junction(graph,parkingRoad);
 if(!a||!b)return extendLanding(graph);
 const nodes=graph.nodes.slice(),edges=graph.edges.slice();
 for(const n of [a,b])nodes[n.id]={...n,links:n.links.slice()};
 let prev=nodes[a.id];
 for(const p of [...eastSide,b.p]){
  const next=p===b.p?nodes[b.id]:{id:nodes.length,p:p.slice(),links:[]};
  if(next.id===nodes.length)nodes.push(next);
  const length=Math.hypot(next.p[0]-prev.p[0],next.p[1]-prev.p[1]);
  const edge={id:edges.length,a:prev.id,b:next.id,points:[prev.p,next.p],w:1.8,
   kind:'footway',name:'邱德拔北广场东侧铺面',source,length};
  edges.push(edge);
  prev.links.push({to:next.id,edge:edge.id,cost:length});
  next.links.push({to:prev.id,edge:edge.id,cost:length});
  prev=next;
 }
 return extendLanding({...graph,nodes,edges});
}
function emit(engine,graph){
 if(!graph)return;
 for(const e of graph.edges){
  if(e.source!==source&&!e.qiuLanding)continue;
  const ribbon=Y.Landscape42.warp(Y.Geo.ribbon(e.points,1.8,.32));
  engine.add('route-'+e.id,ribbon,Y.M.identity(),'#3a9a7d',[17,950000+e.id,0,0]);
 }
}
function gateFootprint(){
 const fit=Y.Perimeter337Qiu?.fit;
 if(!fit)return null;
 const [a,b]=[fit.south,fit.north],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
 // The folded metalwork has two rows at offsets ±.18 m; the wheels and pins
 // project a further .035 m. Its extended pose is part of the displayed model.
 const nx=-dz*.215/l,nz=dx*.215/l;
 const ring=[[a[0]+nx,a[1]+nz],[b[0]+nx,b[1]+nz],[b[0]-nx,b[1]-nz],[a[0]-nx,a[1]-nz]];
 return {type:'Polygon',coordinates:[[...ring,ring[0]]]};
}
function approach(aspect=1.5){
 const portrait=aspect<1;
 const p=portrait?[451.8,431]:[461.9,442.5];
 const q=portrait?[471.59,450.99]:[471.59,452.60];
 return {p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:portrait?-.055:-.025};
}
Y.QiuPlazaRoutes={extend,landing,emit,source,gateFootprint,approach,apron:parkingRoad.p,square:[426.601,436.388]};
})(YY);
