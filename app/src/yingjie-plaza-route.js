/* Two mapped footways end at opposite vertices of the pedestrian square.
 * Its open centre and the south door are visible in the 2025 forum photo. */
(function(Y){
'use strict';
const square='way/1192032410',entrance='survey/yingjie-south-entrance';
const door=[322.82405,288.16866]; // On the top tread, 0.97 m before the glazing.
function extend(graph){
 if(!graph||graph.edges.some(e=>e.source===entrance))return graph;
 const south=graph.edges.find(e=>e.source==='way/1192032425');
 const north=graph.edges.find(e=>e.source==='way/1192032426');
 if(!south||!north)return graph;
 const polygon=Y.CAMPUS.features.find(f=>f.properties.id===square)?.geometry.coordinates[0];
 if(!polygon)return graph;
 const touches=id=>polygon.some(p=>Math.hypot(p[0]-graph.nodes[id].p[0],p[1]-graph.nodes[id].p[1])<.02);
 const a=[south.a,south.b].find(touches),b=[north.a,north.b].find(touches);
 if(a==null||b==null||a===b)return graph;
 const foot=b===north.a?north.b:north.a;
 const nodes=graph.nodes.slice(),edges=graph.edges.slice(),doorId=nodes.length;
 nodes.push({id:doorId,p:door.slice(),links:[]});
 function link(from,to,source,name){
  const points=[nodes[from].p,nodes[to].p],length=Math.hypot(points[1][0]-points[0][0],points[1][1]-points[0][1]);
  const edge=edges.length;
  edges.push({id:edge,a:from,b:to,points,w:1.8,kind:'footway',name,source,length});
  for(const [i,j] of [[from,to],[to,from]])nodes[i]={...nodes[i],links:[...nodes[i].links,{to:j,edge,cost:length}]};
 }
 link(a,b,square,'英杰南广场');
 link(foot,doorId,entrance,'英杰南门前庭');
 return {...graph,nodes,edges};
}
function emit(engine,graph){
 for(const e of graph?.edges||[]){
  if(e.source!==square&&e.source!==entrance)continue;
  const ribbon=Y.Landscape42.warp(Y.Geo.ribbon(e.points,e.w,.32));
  engine.add('route-'+e.id,ribbon,Y.M.identity(),'#3a9a7d',[17,950000+e.id,0,0]);
 }
}
Y.YingjiePlazaRoute={extend,emit,square,entrance,door};
})(YY);
