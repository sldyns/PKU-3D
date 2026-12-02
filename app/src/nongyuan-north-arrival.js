/* Public approach to Nongyuan's recessed north vestibule. The PKU reopening
 * photographs show the entry below the gallery; its five treads and stone
 * platform use the same fitted dimensions as the original facade builder. */
(function(Y){
'use strict';
const owner=133,way='way/240825552',overlays=[9133,9134],angle=.0467;
const c=Math.cos(angle),s=Math.sin(angle);
const centre=Y.CAMPUS.features.find(f=>f.properties.pickId===owner).properties.centre;
const northRoad=Y.CAMPUS.features.find(f=>f.properties.id===way);
const road=northRoad.geometry.coordinates.slice(-2);
const entry=Y.Districts37.nongNorthEntry,court=Y.Districts37.nongForecourt;
function point(u,v){return [centre[0]+c*u+s*v,centre[1]-s*u+c*v];}
const localV=([x,z])=>(x-centre[0])*s+(z-centre[1])*c;
const localU=([x,z])=>(x-centre[0])*c-(z-centre[1])*s;
const frac=(entry.x-localU(road[0]))/(localU(road[1])-localU(road[0]));
const junction=road[0].map((a,i)=>a+frac*(road[1][i]-a));
const stop=point(entry.x,entry.front-.55),gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
// Reopening and completion photographs show paving from the lane to the
// bottom stone, with no separate kerb below the first tread. The 2025 and
// 2026 aerials resolve the open frontage west of the crowns. Build only
// this visible central strip and grade its margins into the existing yard.
const pavingKey='site-walk-nongyuan133-north-forecourt',apron=court.front-3.65;
const west=court.left,east=entry.x+9,edgeBlend=1.75;
const roadSlope=(localV(road[1])-localV(road[0]))/(localU(road[1])-localU(road[0]));
function roadEdge(u){
 return localV(junction)+(u-entry.x)*roadSlope+northRoad.properties.width/2*Math.hypot(1,roadSlope);
}
function pavedHeight(u,v,t){
 const edge=roadEdge(u),[x,z]=point(u,v),[rx,rz]=point(u,edge);
 const ground=(x,z)=>t?.ground(x,z)||0,base=t?.objectHeight(owner,...centre)||0;
 const f=Math.min(1,Math.max(0,(v-edge)/(apron-edge)));
 const lane=ground(rx,rz)+.12,stone=base+court.base;
 const grade=lane+(stone-lane)*f;
 const across=Math.max(0,Math.min(1,(u-west)/edgeBlend,(east-u)/edgeBlend));
 const margin=ground(x,z)+.025+(1-f)*.095;
 return margin+across*(grade-margin);
}
function paving(t){
 const g=new Y.Geo.Geometry(),columns=Math.ceil(east-west),rows=15;
 function vertex(i,j){
  const u=west+(east-west)*i/columns,edge=roadEdge(u),v=edge+(apron-edge)*j/rows;
  const [x,z]=point(u,v);return [x,pavedHeight(u,v,t),z];
 }
 for(let i=0;i<columns;i++)for(let j=0;j<rows;j++)
  g.quad(vertex(i,j),vertex(i,j+1),vertex(i+1,j+1),vertex(i+1,j));
 return {v:Float32Array.from(g.v)};
}
function collectPaving(key,geometry,rows,Y,courtFloor){
 if(key!==pavingKey)return;
 // The normal site-walk collector indexes the same surface outside the
 // building. Register it for the part of the court inside its footprint.
 const v=geometry().v;
 for(let i=0;i<rows.length;i+=28){
  const m=rows.subarray(i,i+16);
  for(let j=0;j<v.length;j+=24)
   courtFloor(owner,[0,8,16].map(k=>Y.M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3)));
 }
}
function routeEdge(graph){
 return graph.edges.find(e=>e.source===way&&e.points.length===2&&
  road.every(p=>e.points.some(q=>gap(p,q)<.01)));
}
function plan(campus,origin){
 const graph=campus.network,edge=routeEdge(graph);
 let best=null;
 if(edge){
  const flags=campus.walkAccess?.find(code=>(code>>>2)===edge.id)||0;
  for(const [i,a] of road.entries()){
   const id=gap(graph.nodes[edge.a].p,a)<.01?edge.a:edge.b;
   if(flags&(id===edge.a?1:2))continue;
   const route=Y.WalkNetwork.plan(campus,origin,a);
   if(!route||route.mapOnly||route.nodeIds.at(-1)!==id)continue;
   const length=route.length+gap(a,junction)+gap(junction,stop);
   if(!best||length<best.length)best={...route,length,points:[...route.points,junction.slice(),stop.slice()],
    arrivalOverlay:overlays[i],arrivalKind:'porch',arrivalRoad:edge.name,nongyuanApproachStart:route.length};
  }
 }
 return best||Y.WalkNetwork.plan(campus,origin,road[0]);
}
// The elevated escalator landing shares the last metres of the vestibule's
// plan projection. Select the first-floor stone below that deck.
function floor(x,z,t){
 return t?.courtFloor?.(owner,x,z,t.objectHeight(owner,...centre)+court.top+.15)??null;
}
function surfaces(i,t){
 const g=new Y.Geo.Geometry(),datum=t?.objectHeight(owner,...centre)||0,ground=(x,z)=>t?.ground(x,z)||0;
 // Form each strip with true cross-sections. At the five nosings the
 // opposing horizontal triangles share XZ, but keep their separate levels.
 function strip(a,b,width,elevation,spacing){
  const len=gap(a,b),nx=-(b[1]-a[1])/len*width/2,nz=(b[0]-a[0])/len*width/2,n=Math.ceil(len/spacing);
  function section(f){
   const x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f;
   return [-1,1].map(side=>{const px=x+side*nx,pz=z+side*nz;return [px,elevation(px,pz,f),pz];});
  }
  let prev=section(0);
  for(let k=1;k<=n;k++){const next=section(k/n);g.quad(prev[0],prev[1],next[1],next[0]);prev=next;}
 }
 const apronFront=court.front-3.65,first=court.front-1.65;
 const roadY=(x,z)=>ground(x,z)+.32;
 // A mitred L would let the narrow entry strip cut a diagonal corner.
 // End the wider road guide at the door axis; its outer lip covers the turn.
 strip(road[i],junction,1.8,roadY,.65);
 const start=localV(junction),edge=roadEdge(entry.x);
 const crossingY=(x,z)=>ground(x,z)+.146+.174*Math.max(0,(edge-localV([x,z]))/(edge-start));
 strip(junction,point(entry.x,edge),.60,crossingY,.30);
 strip(point(entry.x,edge),point(entry.x,apronFront),.60,(x,z)=>pavedHeight(localU([x,z]),localV([x,z]),t)+.026,.30);
 function stone(v0,v1,height){strip(point(entry.x,v0),point(entry.x,v1),.60,()=>datum+height+.026,20);}
 stone(apronFront,first,court.base);
 for(let j=0;j<5;j++)stone(first+j*.33,first+(j+1)*.33,court.base+(j+1)*(court.top-court.base)/5);
 stone(court.front,entry.front-.55,court.top);
 return g;
}
function guide(key,t){
 const i=key==='route-'+overlays[0]?0:key==='route-'+overlays[1]?1:-1;
 return i<0?null:{v:Float32Array.from(surfaces(i,t).v),detailWidth:0};
}
function emit(e,graph){
 if(!routeEdge(graph))return;
 e.add(pavingKey,paving(null),Y.M.identity(),'#92918c',[15,owner,0,0]);
 for(let i=0;i<road.length;i++)e.add('route-'+overlays[i],surfaces(i,null),Y.M.identity(),'#3a9a7d',[17,950000+overlays[i],0,0]);
}
Y.NongyuanNorthArrival={plan,floor,guide,emit,pavingKey,paving,collectPaving};
})(YY);
