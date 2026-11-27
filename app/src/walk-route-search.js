/* Visitor route search over the prepared planar road graph. */
(function(Y){'use strict';
// Network.build and the prepared graph store each node at its ID. Comparing IDs
// at equal cost preserves the earlier solver's first-in-node-array tie break.
class RouteQueue {
 constructor(cost){
  this.cost=cost;
  this.heap=new Int32Array(cost.length+1);
  this.position=new Int32Array(cost.length);
  this.size=0;
 }
 before(a,b){return this.cost[a]<this.cost[b]||(this.cost[a]===this.cost[b]&&a<b);}
 update(node){
  // One entry per unsettled node. A shorter known path only moves it up.
  let i=this.position[node]||++this.size;
  while(i>1){
   const parent=i>>>1,other=this.heap[parent];
   if(!this.before(node,other))break;
   this.heap[i]=other;this.position[other]=i;i=parent;
  }
  this.heap[i]=node;this.position[node]=i;
 }
 take(){
  const first=this.heap[1],last=this.heap[this.size--];
  this.position[first]=0;
  if(this.size){
   let i=1;
   while(i*2<=this.size){
    let child=i*2;
    if(child<this.size&&this.before(this.heap[child+1],this.heap[child]))child++;
    const other=this.heap[child];
    if(!this.before(other,last))break;
    this.heap[i]=other;this.position[other]=i;i=child;
   }
   this.heap[i]=last;this.position[last]=i;
  }
  return first;
 }
}
// One traversed edge per node pair. Shared garden highlight meshes have no travel direction.
function pathEdges(g,nodeIds){
 return nodeIds.slice(1).map((id,i)=>g.nodes[nodeIds[i]].links.find(link=>link.to===id).edge);
}
function route(g,start,end,allowed){
 const s=Y.Network.nearest(g,start),t=Y.Network.nearest(g,end);
 if(!s||!t)return null;
 // Doors must be explicitly attached to graph; reject accidental long "snaps".
 if(Math.hypot(s.p[0]-start[0],s.p[1]-start[1])>.1||Math.hypot(t.p[0]-end[0],t.p[1]-end[1])>.1)return null;
 return routeNodes(g,s,t,allowed);
}
function routeNodes(g,s,t,allowed){
 const cost=new Float64Array(g.nodes.length).fill(Infinity);
 const prev=new Int32Array(g.nodes.length).fill(-1),queue=new RouteQueue(cost);
 cost[s.id]=0;queue.update(s.id);
 while(queue.size){
  const u=queue.take();
  if(u===t.id)break;
  for(const link of g.nodes[u].links){
   const d=cost[u]+link.cost;
   if(d<cost[link.to]&&(!allowed||allowed(link.edge,u))){
    cost[link.to]=d;prev[link.to]=u;queue.update(link.to);
   }
  }
 }
 if(!Number.isFinite(cost[t.id]))return null;
 const ids=[];
 for(let u=t.id;u!==-1;u=prev[u])ids.push(u);
 ids.reverse();
 let points=ids.map(i=>g.nodes[i].p.slice());
 if(g.polylineEdges){
  const edges=pathEdges(g,ids);
  if(edges.some(id=>g.polylineEdges.has(id))){
   points=[points[0]];
   for(let i=0;i<edges.length;i++){
    const edge=g.edges[edges[i]],line=edge.a===ids[i]?edge.points:edge.points.slice().reverse();
    for(let j=1;j<line.length;j++)points.push(line[j].slice());
   }
  }
 }
 return{points,nodeIds:ids,length:cost[t.id],distanceNote:'公开路网平面长度，未核验实际通行'};
}
Y.Network.pathEdges=pathEdges;Y.Network.route=route;Y.Network.routeNodes=routeNodes;
})(YY);
