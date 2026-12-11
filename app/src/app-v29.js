/* Free ground-level navigation; the road graph remains available for guided routes. */
(function(Y){'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function project(p,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1),0,1);return[a[0]+dx*t,a[1]+dz*t];}
class FirstPerson {
 constructor(graph,{ground=()=>0,surface=(x,z)=>ground(x,z)+.12,cameraGround=ground,blocked=()=>false,clear=(p,r)=>!blocked(p),crosses=()=>false,groundClear=()=>true,entryRadius=()=>12,snapBlocked=blocked,stepFloor=null,cameraBlocked=null,canStand=null,clock=null,immediate=()=>false}={}){
  this.ground=ground;this.cameraGround=cameraGround;this.surface=surface;this.blocked=blocked;this.clear=clear;this.crosses=crosses;this.groundClear=groundClear;this.entryRadius=entryRadius;this.snapBlocked=snapBlocked;this.stepFloor=stepFloor;this.cameraBlocked=cameraBlocked;this.canStand=canStand;this.clock=clock;this.immediate=immediate;this.position=[0,0];this.yaw=0;this.pitch=0;this.component=null;this.cells=new Map();this.travel=0;this.moving=false;this.thirdDistance=4.5;this.resetCamera();
  const roots=graph.nodes.map((_,i)=>i),find=i=>{while(roots[i]!==i){roots[i]=roots[roots[i]];i=roots[i]}return i;};
  for(const e of graph.edges)roots[find(e.a)]=find(e.b);
  this.segments=graph.edges.flatMap(e=>e.mapOnly?[]:e.points.slice(1).map((b,i)=>({a:e.points[i],b,width:Math.max(.65,(e.w||3)/2-.3),component:find(e.a)}))).filter(s=>distance(s.a,s.b)>.001);
  for(const s of this.segments)for(let x=Math.floor((Math.min(s.a[0],s.b[0])-s.width)/24);x<=Math.floor((Math.max(s.a[0],s.b[0])+s.width)/24);x++)for(let z=Math.floor((Math.min(s.a[1],s.b[1])-s.width)/24);z<=Math.floor((Math.max(s.a[1],s.b[1])+s.width)/24);z++){const key=x+','+z;if(!this.cells.has(key))this.cells.set(key,[]);this.cells.get(key).push(s);}
 }
 enter(point,yaw=0){
  let best=null,bestDistance=Infinity;
  for(const s of this.segments){const p=project(point,s.a,s.b),d=distance(point,p);if(d<bestDistance&&!this.snapBlocked(p)){best={p,s};bestDistance=d;}}
  if(!best)return false;
  this.position=best.p;this.component=best.s.component;this.yaw=yaw;this.pitch=0;this.resetCamera();return true;
 }
 // Choose an outdoor viewpoint on a mapped road where the selected place is
 // in front of the visitor. Authored entrances and guided routes have their
 // own exact poses. The footprint coordinates use the campus X/Z metre frame.
 placeApproach(feature,yaw){
  const {kind,centre,height,unverifiedOutline37}=feature.properties;
  if(!['building','water','heritage','gate','precinct'].includes(kind))return null;
  const rings=Y.Footprints.polygons(feature.geometry).map(poly=>poly[0]);
  const setback=unverifiedOutline37?3:clamp((height||3)*.85,6,22);
  const candidates=[],segments=new Set();
  let x0=centre[0],x1=x0,z0=centre[1],z1=z0;
  for(const ring of rings)for(const [x,z] of ring){
   x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);
  }
  const reach=setback+24;
  for(let x=Math.floor((x0-reach)/24);x<=Math.floor((x1+reach)/24);x++)
   for(let z=Math.floor((z0-reach)/24);z<=Math.floor((z1+reach)/24);z++)
    for(const segment of this.cells.get(x+','+z)||[])segments.add(segment);
  const seen=new Set(),sightX=Math.sin(yaw),sightZ=-Math.cos(yaw);
  function candidate(p){
   const key=p[0]+','+p[1];if(seen.has(key))return;seen.add(key);
   let target=centre,nearest=Infinity;
   for(const ring of rings)for(let i=1;i<ring.length;i++){
    const q=project(p,ring[i-1],ring[i]),d=(p[0]-q[0])**2+(p[1]-q[1])**2;
    if(d<nearest){nearest=d;target=q;}
   }
   const dx=target[0]-p[0],dz=target[1]-p[1],depth=Math.hypot(dx,dz);
   if(depth<2.4||depth>reach)return;
   const ux=dx/depth,uz=dz/depth;
   const score=Math.abs(depth-setback)+.24*distance(centre,target)+setback*.4*(1-ux*sightX-uz*sightZ);
   candidates.push({p,target,ux,uz,depth,score});
  }
  for(const s of segments){
   const base=project(centre,s.a,s.b),length=distance(s.a,s.b),dx=(s.b[0]-s.a[0])/length,dz=(s.b[1]-s.a[1])/length;
   candidate(base);candidate(s.a);candidate(s.b);
   for(const metres of [-setback,setback])candidate(project([base[0]+metres*dx,base[1]+metres*dz],s.a,s.b));
  }
  const suitable=()=>{
   candidates.sort((a,b)=>a.score-b.score);
   for(const {p,target,ux,uz,depth} of candidates){
    if(!this.clear(p,1.2)||this.canStand&&!this.canStand(p))continue;
    const stride=Math.min(2.1,depth-.32);
    const ahead=[p[0]+ux*stride,p[1]+uz*stride],outside=[p[0]+ux*(depth-.55),p[1]+uz*(depth-.55)];
    if(this.crosses(p,outside,true)||this.crosses(p,ahead)||!this.clear(ahead,.28)||this.canStand&&!this.canStand(ahead))continue;
    const eye=this.surface(...p)+1.68;
    // The small unverified outline is a mark on the ground. Frame its centre.
    const aim=unverifiedOutline37?centre:target,dx=aim[0]-p[0],dz=aim[1]-p[1];
    const look=this.ground(...aim)+(unverifiedOutline37 ? .07 : (height||0)*.34);
    return {p,yaw:Math.atan2(dx,-dz),pitch:clamp(Math.atan2(look-eye,Math.hypot(dx,dz)),unverifiedOutline37?-.65:-.32,.55)};
   }
   return null;
  };
  const road=suitable();
  if(road)return road;
  // Some mapped compounds have no street centreline beside their courtyard
  // buildings. Try the outside of an actual wall, on the same walkable land.
  candidates.length=0;
  for(const ring of rings){
   const sign=Math.sign(Y.Footprints.area(ring));
   for(let i=1;i<ring.length;i++){
    const a=ring[i-1],b=ring[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
    if(len<.5)continue;
    const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2],ux=sign*dz/len,uz=-sign*dx/len;
    for(const d of [setback,setback*.65,Math.max(2.6,setback*.33)])candidate([mid[0]+ux*d,mid[1]+uz*d]);
   }
  }
  return suitable();
 }
 nearbySegments(point,radius){
  if(!this.cells.size)return this.segments;
  const out=new Set(),x0=Math.floor((point[0]-radius)/24),x1=Math.floor((point[0]+radius)/24),z0=Math.floor((point[1]-radius)/24),z1=Math.floor((point[1]+radius)/24);
  for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++)for(const s of this.cells.get(x+','+z)||[])out.add(s);
  return out;
 }
 // Free browsing starts near the existing snap, with room to look along the road.
 // Explicit route entry keeps enter() and its exact projection unchanged.
 enterNearby(point,yaw=0){
  const room=(p,r)=>this.clear(p,r)&&(!this.canStand||this.canStand(p));
  if(room(point,1.2)){this.position=point.slice();this.yaw=yaw;this.pitch=0;this.component=null;this.resetCamera();return true;}
  const saved={position:this.position,component:this.component,yaw:this.yaw,pitch:this.pitch};
  if(!this.enter(point,yaw))return false;
  // The source road graph may pass across an excavated court/raised bridge where
  // the generic ground-height function is not a walk surface. Choose the initial
  // overhead-to-ground snap outside that registered model region, on this component.
  if(!this.groundClear(this.position,1.2)){
   const original=this.position,radius=this.entryRadius(original);let seed=null;
   for(const s of this.nearbySegments(original,radius)){if(s.component!==this.component)continue;for(const p of [project(point,s.a,s.b),s.a,s.b]){
    if(distance(original,p)>radius||!room(p,1.2))continue;
    const d=distance(point,p);if(!seed||d<seed.d)seed={p,d};
   }}
   if(!seed){Object.assign(this,saved);return false;}this.position=seed.p.slice();
  }
  const anchor=this.position;let best=null;
  const pathClear=p=>{if(this.crosses(anchor,p))return false;const n=Math.max(1,Math.ceil(distance(anchor,p)/.18));for(let i=1;i<=n;i++)if(!this.allowed([anchor[0]+(p[0]-anchor[0])*i/n,anchor[1]+(p[1]-anchor[1])*i/n]))return false;return true;};
  for(const s of this.nearbySegments(anchor,12)){
   if(s.component!==this.component)continue;
   const base=project(anchor,s.a,s.b),len=distance(s.a,s.b),ux=(s.b[0]-s.a[0])/len,uz=(s.b[1]-s.a[1])/len;
   if(distance(anchor,base)>12)continue;
   for(const offset of [0,-1,1,-2,2,-4,4,-8,8,-12,12]){
    const p=project([base[0]+ux*offset,base[1]+uz*offset],s.a,s.b),d=distance(anchor,p);
    if(d>12||!room(p,1.2)||!pathClear(p))continue;
    const tangent=Math.atan2(ux,-uz);
    for(const heading of [yaw,tangent,tangent+Math.PI]){
     // Check a narrow forward corridor, not just a ray touching a facade.
     let visible=0;for(let t=.5;t<=8;t+=.5){if(!this.clear([p[0]+Math.sin(heading)*t,p[1]-Math.cos(heading)*t],.8))break;visible=t;}
     if(visible<6)continue;
     const turn=Math.abs(Math.atan2(Math.sin(heading-yaw),Math.cos(heading-yaw))),score=d+turn*.35;
     if(!best||score<best.score)best={p,heading,score};
    }
   }
  }
  if(!best){Object.assign(this,saved);return false;}
  this.position=best.p;this.yaw=best.heading;this.pitch=0;return true;
 }
 allowed(p){return p.every(Number.isFinite)&&!this.blocked(p)&&this.clear(p,.28);}
 look(dx,dy){this.yaw+=dx*.004;this.pitch=clamp(this.pitch-dy*.0035,-1.1,1.1);}
 supportFloor(){return this.supportPoint===this.position?this.supportY:this.surface(...this.position)||0;}
 supportHeight(){
  const floor=this.supportFloor();
  return this.visibleFootHeight?this.visibleFootHeight(...this.position,floor):floor;
 }
 footSurface(x,z){
  const floor=this.surface(x,z,this.supportPoint===this.position?this.supportY+.26:Infinity);
  return this.visibleFootHeight?this.visibleFootHeight(x,z,floor):floor;
 }
 tryStep(q){
  const p=this.position;if(!this.allowed(q)||this.crosses(p,q)||p[0]===q[0]&&p[1]===q[1])return false;
  if(this.stepFloor){
   const h=this.stepFloor(this,q);if(h===null)return false;
   if(h!==undefined){this.supportPoint=q;this.supportY=h;}
  }
  this.position=q;return true;
 }
 move(forward,side,seconds,fast=false){
  const norm=Math.hypot(forward,side);if(!norm||!(seconds>0))return false;
  const step=Math.min(.16,seconds)*(fast?8.4:2.1)/Math.max(1,norm),dx=(Math.sin(this.yaw)*forward+Math.cos(this.yaw)*side)*step,dz=(-Math.cos(this.yaw)*forward+Math.sin(this.yaw)*side)*step;
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.18));let moved=false;
  for(let i=0;i<n;i++){
   const p=this.position,x=p[0]+dx/n,z=p[1]+dz/n;
   moved=(this.tryStep([x,z])||this.tryStep([x,p[1]])||this.tryStep([p[0],z]))||moved;
   this.travel+=distance(p,this.position);
  }
  this.moving ||= moved;
  return moved;
 }
 // Seed the requested storey before checking clearance at a stacked entrance.
 // A rejected seek leaves the previous position and support intact.
 enterFloor(point,floor){
  if(!Number.isFinite(floor))return false;
  const previous=this.position,support=this.supportPoint,height=this.supportY;
  this.position=this.supportPoint=point;this.supportY=floor;
  if(this.allowed(point)&&this.canStand(point,floor))return true;
  this.position=previous;this.supportPoint=support;this.supportY=height;
  return false;
 }
 follow(route,d,seconds=0){
  if(!route||route.length<=0)return false;
  const p=Y.Network.sample(route.points,d),moved=distance(this.position,p.point);
  const vestibule=!seconds&&route.nongyuanApproachStart!=null&&d>=route.nongyuanApproachStart?
   Y.NongyuanNorthArrival?.floor(...p.point,Y.CampusTerrain):null;
  // A seek or explicit return to the selected route knows the storey.
  // Timed playback and manual motion continue from the reached support.
  if(!seconds&&route.browseBridgeSpans?.some(([a,b,kind])=>kind==='overpass'&&d>=a-1e-8&&d<=b+1e-8)){
   if(!Y.ChangchunFootbridge.enterDeck(this,p.point,Y.CampusTerrain))return false;
  }else if(vestibule!=null){
   if(!this.enterFloor(p.point,vestibule))return false;
  }else if(this.blocked(p.point))return false;
  else if((seconds>0||moved<=.18)&&moved>1e-8&&this.stepFloor){
   // A running guide makes the same swept steps as free walking. Preserve
   // the reached layer and leave position and feet together on rejection.
   const start=this.position,point=this.supportPoint,feet=this.supportY,n=Math.ceil(moved/.18);
   for(let i=1;i<=n;i++){
    const q=[start[0]+(p.point[0]-start[0])*i/n,start[1]+(p.point[1]-start[1])*i/n];
    if(!this.tryStep(q)){this.position=start;this.supportPoint=point;this.supportY=feet;return false;}
   }
  }else if(moved>1e-8){if(this.canStand&&!this.canStand(p.point))return false;this.position=p.point.slice();}
  const ahead=Y.Network.sample(route.points,Math.min(route.length,d+2.8)),v=distance(p.point,ahead.point)>.05?[ahead.point[0]-p.point[0],ahead.point[1]-p.point[1]]:p.direction;
  if(Math.hypot(...v)>.001){const yaw=Math.atan2(v[0],-v[1]),delta=Math.atan2(Math.sin(yaw-this.yaw),Math.cos(yaw-this.yaw));this.yaw+=delta*(seconds?1-Math.exp(-7*seconds):1);}
  this.travel+=moved;this.moving ||= moved>.001;return true;
 }
 resetCamera(){this.cameraLength=null;this.cameraTime=null;this.cameraFloor=null;this.lastSupportHeight=null;this.floorTime=null;}
 floorHeight(){
  const goal=this.supportHeight(),now=this.clock?.(),dt=this.floorTime===null||!Number.isFinite(now)?0:clamp((now-this.floorTime)/1000,0,.25);
  // Compare successive physical supports on a swept step. Measuring against
  // the lagging eye can make consecutive legal risers look like a storey jump.
  const stepped=this.supportPoint===this.position&&this.lastSupportHeight!==null;
  const jump=stepped?Math.abs(goal-this.lastSupportHeight)>.320001:Math.abs(goal-this.cameraFloor)>.25;
  if(this.cameraFloor===null||!this.clock||this.immediate()||jump)this.cameraFloor=goal;
  else this.cameraFloor+=(goal-this.cameraFloor)*(-Math.expm1(-dt/.07));
  if(Math.abs(goal-this.cameraFloor)<.0001)this.cameraFloor=goal;
  this.lastSupportHeight=goal;this.floorTime=Number.isFinite(now)?now:null;return this.cameraFloor;
 }
 camera(){const p=this.position,y=this.floorHeight()+1.68,c=Math.cos(this.pitch);return{eye:[p[0],y,p[1]],target:[p[0]+Math.sin(this.yaw)*c*12,y+Math.sin(this.pitch)*12,p[1]-Math.cos(this.yaw)*c*12],fov:1.05,offsetX:0,offsetY:0};}
 thirdCamera(){
  const p=this.position,target=[p[0],this.floorHeight()+1.35,p[1]],angle=clamp(.24-this.pitch,-.08,1.2),c=Math.cos(angle),direction=[-Math.sin(this.yaw)*c,Math.sin(angle),Math.cos(this.yaw)*c],wanted=Number.isFinite(this.thirdDistance)?clamp(this.thirdDistance,2,8):4.5;
  // Resolve the first swept obstruction continuously, including thin edges.
  // The extra bisection queries are bounded and only run at an obstruction.
  const reach=Math.max(wanted,this.cameraLength||0),steps=Math.ceil(reach/.12);
  let safe=.04,previous=p;
  const clearAt=d=>{const q=[p[0]+direction[0]*d,p[1]+direction[2]*d];const y=target[1]+direction[1]*d;return this.clear(q,.22)&&!this.crosses(previous,q)&&y>=(this.cameraGround(...q,y)||0)+.22&&!this.cameraBlocked?.(q,y);};
  for(let i=1;i<=steps;i++){
   const d=Math.min(reach,i*.12);
   if(!clearAt(d)){let lo=safe,hi=d;for(let j=0;j<8;j++){const mid=(lo+hi)/2;if(clearAt(mid))lo=mid;else hi=mid;}safe=lo;break;}
   safe=d;previous=[p[0]+direction[0]*d,p[1]+direction[2]*d];
  }
  const goal=Math.min(wanted,safe),now=this.clock?.(),dt=this.cameraTime===null||!Number.isFinite(now)?0:clamp((now-this.cameraTime)/1000,0,.25);
  // Obstruction always clamps immediately. User zoom and outward recovery ease
  // in elapsed time; smoothing never carries a camera through a wall.
  let length=this.cameraLength===null||!this.clock||this.immediate()?goal:Math.min(this.cameraLength,safe);
  if(this.clock&&!this.immediate())length+=(goal-length)*(-Math.expm1(-dt/.14));
  if(Math.abs(length-goal)<.0001)length=goal;
  this.cameraLength=length;this.cameraTime=Number.isFinite(now)?now:null;
  // Keep the view above the backpack when a wall leaves very little boom room.
  // This follows the safe boom continuously; no avatar geometry is hidden.
  const close=clamp((1.6-length)/.9,0,1);target[1]+=.70*close*close*(3-2*close);
  return{eye:target.map((v,i)=>v+direction[i]*length),target,fov:.85,offsetX:0,offsetY:0};
 }
}
Y.FirstPerson=FirstPerson;
})(YY);
/* Time-based orbit transitions. Direct manipulation always cancels at the visible pose. */
(function(Y){'use strict';
const copy=o=>({target:[...o.target],distance:o.distance,yaw:o.yaw,elevation:o.elevation,...(o.fov==null?{}:{fov:o.fov})});
const assign=(o,p)=>{for(let i=0;i<3;i++)o.target[i]=p.target[i];o.distance=p.distance;o.yaw=p.yaw;o.elevation=p.elevation;if(p.fov!=null)o.fov=p.fov;};
class BrowseCamera {
 constructor(orbit,{clock=()=>performance.now(),immediate=()=>false}={}){this.orbit=orbit;this.clock=clock;this.immediate=immediate;this.goal=null;this.pending=null;this.time=0;this.tau=.095;}
 cancel(finish=false){if(finish&&this.goal)assign(this.orbit,this.goal);this.goal=null;this.pending=null;this.time=0;}
 focus(mutate){const from=copy(this.orbit);this.cancel();mutate();if(this.immediate())return;this.goal=copy(this.orbit);assign(this.orbit,from);this.time=this.clock();this.tau=.095;}
 zoom(factor){
  if(!(factor>0)||!Number.isFinite(factor))return;
  const next=copy(this.goal||this.orbit),reversing=this.goal&&(factor-1)*(this.goal.distance-this.orbit.distance)<0,now=this.clock();
  if(reversing){next.distance=this.orbit.distance;this.pending=null;this.time=Math.max(this.time,now);}
  else if(this.goal&&!this.immediate()){this.pending=this.pending||copy(this.orbit);this.step(now,false);}
  next.distance=Math.max(3,Math.min(10000,next.distance*factor));
  if(this.immediate()){assign(this.orbit,next);this.cancel();return;}
  if(!this.goal)this.time=now;this.goal=next;this.tau=.065;
 }
 step(now,publish=true){
  if(!this.goal)return false;
  if(this.immediate()){this.cancel(true);return true;}
  const dt=Math.max(0,(now-this.time)/1000);this.time=Math.max(this.time,now);if(!dt&&!this.pending)return false;
  const a=-Math.expm1(-dt/this.tau),o=this.pending||this.orbit,g=this.goal;
  for(let i=0;i<3;i++)o.target[i]+=(g.target[i]-o.target[i])*a;
  o.distance=Math.exp(Math.log(o.distance)+(Math.log(g.distance)-Math.log(o.distance))*a);
  const yaw=Math.atan2(Math.sin(g.yaw-o.yaw),Math.cos(g.yaw-o.yaw));o.yaw+=yaw*a;o.elevation+=(g.elevation-o.elevation)*a;
  if(g.fov!=null)o.fov+=(g.fov-o.fov)*a;
  if(publish&&this.pending){assign(this.orbit,o);this.pending=null;}
  if(Math.max(...g.target.map((v,i)=>Math.abs(v-o.target[i])))<.001&&Math.abs(Math.log(g.distance/o.distance))<1e-6&&Math.abs(yaw)*(1-a)<1e-6&&Math.abs(g.elevation-o.elevation)<1e-6&&Math.abs((g.fov??.8)-(o.fov??.8))<1e-6){if(publish)this.cancel(true);else assign(o,g);}
  return true;
 }
}
Y.BrowseCamera=BrowseCamera;
})(YY);

(function(Y){'use strict';
// Prototype only: layout's canonical offsets remain separate from displayed offsets.
class PanelOffset {
 constructor({offsetX=0,offsetY=0}={}){this.offsetX=offsetX;this.offsetY=offsetY;this.goal={offsetX,offsetY};this.active=false;this.start=0;this.fromX=offsetX;this.fromY=offsetY;}
 request(goal,now,{immediate=false}={}){
  if(goal.offsetX===this.goal.offsetX&&goal.offsetY===this.goal.offsetY){if(immediate)this.finish();else this.step(now);return;}
  this.goal={offsetX:goal.offsetX,offsetY:goal.offsetY};
  this.fromX=this.offsetX;this.fromY=this.offsetY;this.start=now;this.active=true;
  if(immediate)this.finish();
 }
 step(now){if(!this.active)return false;const t=Math.max(0,Math.min(1,(now-this.start)/160));const a=t*t*(3-2*t);this.offsetX=this.fromX+(this.goal.offsetX-this.fromX)*a;this.offsetY=this.fromY+(this.goal.offsetY-this.fromY)*a;if(t===1)this.finish();return true;}
 finish(){this.offsetX=this.goal.offsetX;this.offsetY=this.goal.offsetY;this.active=false;}
}
Y.PanelOffset=PanelOffset;
})(YY);

/* Campus viewer */
(function(Y){'use strict';const D=Y.CAMPUS,F=Y.Footprints,M=Y.M,$=id=>document.getElementById(id),root=$('app'),svg=$('plan'),canvas=$('scene'),NS='http://www.w3.org/2000/svg';
const developmentReferences=new URLSearchParams(location.search).get('dev')==='1'&&(['localhost','127.0.0.1','[::1]'].includes(location.hostname)||location.protocol==='file:');
const by=new Map(D.features.map(f=>[f.properties.pickId,f])),bySource=new Map(D.features.map(f=>[f.properties.id,f]));
const liSideCameraOverride1111=by.get(1111);
if(liSideCameraOverride1111?.properties.id==='node/2773008893'){
 const p=liSideCameraOverride1111.properties,[x,z]=p.centre;
 // Keep the oblique observation button clear of its foreground trunk.
 p.sideObservation46={"target":[-168.7591552734375,1.6809999905526638,43.56147384643555],"bounds":[-169.93510984982132,-0.08000000268220903,42.235674161603676,-167.58320069705368,3.441999983787537,44.88727353126742],"yaw":-0.27896754852838135,"elevation":0.18};
 // The dedication faces west. Fit the bust and its stone base to the space
 // above or beside the open card, along the clear sightline from the west walk.
 p.focusObservation46={target:[x,1.90,z],bounds:[x-.81,.10,z-.95,x+.81,3.72,z+.95],yaw:-Math.PI/2,elevation:.10};
}
// Quality preference is independent of camera and scene selection.
const qualityNames=new Set(['low','medium','high','high-distant']),qualityStorageKey='yanyuan.quality.preset';
function readQualityPreset(){
 const linked=new URLSearchParams(location.search).get('quality');
 if(qualityNames.has(linked))return linked;
 try{const value=localStorage.getItem(qualityStorageKey);if(qualityNames.has(value))return value;}catch{}
 return 'high';
}
function saveQualityPreset(value){try{localStorage.setItem(qualityStorageKey,value);return true;}catch{return false;}}
function renderPreset(choice){return choice==='high-distant'?'high':choice;}
let qualityChoice=readQualityPreset(),qualityPreset=renderPreset(qualityChoice);
const highCPUStorageKey='yanyuan.high.cpu',highCPUDefault=true;
function readHighCPUPreference(){try{const v=localStorage.getItem(highCPUStorageKey);if(v==='1'||v==='0')return v==='1';}catch{}return highCPUDefault;}
function syncHighCPUControl(){const c=$('cpu-optimization');c.checked=state.highVisibilityBatch;c.disabled=!ready||!engine||engine.disposed||qualityPreset!=='high';}
function changeHighCPUPreference(){if(!ready||!engine||engine.disposed||qualityPreset!=='high'){syncHighCPUControl();return;}state.highVisibilityBatch=$('cpu-optimization').checked;try{localStorage.setItem(highCPUStorageKey,state.highVisibilityBatch?'1':'0');}catch{}if(state.highVisibilityBatch)engine.scheduleHighVisibilityBatch();else engine.cancelHighVisibilityBatch();lastVisualKey='';syncHighCPUControl();}
function changeQualityPreset(){
 const control=$('quality-preset');
 if(!ready||!engine||engine.disposed){control.value=qualityChoice;return;}
 const choice=control.value;
 try{
  engine.setQualityPreset(renderPreset(choice));
  qualityChoice=choice;qualityPreset=engine.qualityPreset;
  state.distantDetail=choice==='high-distant';
  lastVisualKey='';
  if(!saveQualityPreset(choice))say('画质已切换，本次设置无法保存。');
  const url=new URL(location.href);
  if(url.searchParams.has('quality')){
   url.searchParams.set('quality',choice);
   try{history.replaceState(history.state,'',url);}catch{}
  }
 }catch(error){control.value=qualityChoice;say('画质切换未完成，请重试。');}
 finally{syncHighCPUControl();}
}
const state={labels:true,time:0,escalatorTime:0,hour:18.5,season:1,weather:0,selected:0,isolate:0,explode:0,selection:[0,0,0,0],contact:true,detailLOD:true,mapClarity:true,distantDetail:qualityChoice==='high-distant',vegetation:true,vegetationDensity:'full',treeSway:true,people:true,routeEdges:new Set(),highVisibilityBatch:readHighCPUPreference(),interacting:false,firstPerson:false};
let engine,campus,ready=false,mode='3d',filter='精选',animation=!matchMedia('(prefers-reduced-motion: reduce)').matches,selected=0,last=0,lastDraw=0,labelTick=0,gesture=null,isolationBackup=null,toastTimer;
const orbit={target:[-20,0,30],distance:2250,elevation:1.05,yaw:0,fov:.8},planView={x:-20,z:30,w:1500},presets={campus:D.displayScope45.bounds,lake:[-210,-320,250,120],north:[-265,-690,495,-320],central:[-270,50,135,365],west:[-610,180,-110,745],science:[190,-45,490,365],teaching:[180,340,470,520],sports:[180,450,510,755],gardens:[-1240,-450,-470,100]};
const browseMotion=matchMedia('(prefers-reduced-motion: reduce)');
const browseCamera=new Y.BrowseCamera(orbit,{immediate:()=>browseMotion.matches||mode!=='3d'||!ready||document.hidden});
function panelLayoutOffset(){const mobilePortrait=innerWidth<=720&&innerHeight>560,detail=$('detail');return{offsetX:!mobilePortrait?(!detail.hidden?.22:!root.classList.contains('catalog-hidden')?-.18:0):0,offsetY:mobilePortrait&&!detail.hidden?(detail.classList.contains('detail-compact')?.16:.32):0};}
const panelOffset=new Y.PanelOffset(panelLayoutOffset());
function finishPanelOffset(){panelOffset.request(panelLayoutOffset(),performance.now(),{immediate:true});}
browseMotion.addEventListener('change',()=>{if(browseMotion.matches){browseCamera.cancel(true);finishPanelOffset();}});
function focusFeature(f){browseCamera.focus(()=>focusFeatureImmediate(f));}
// Mobile portrait pull-up detail sheet: compact peek by default, pull up to read full intro & facts.
function setDetailCompact(compact,focusTarget=null){
 const detail=$('detail'),expand=$('detail-expand'),info=$('detail-information');
 const portrait=innerWidth<=720&&innerHeight>560;
 compact=!!(compact&&portrait&&!detail.hidden&&mode==='3d');
 if(!compact&&!detail.classList.contains('detail-compact')){if(expand)expand.hidden=true;if(info)info.hidden=false;return;}
 const active=document.activeElement;
 if(compact&&info?.contains?.(active))(focusTarget||$('focus')||$('detail-title')).focus({preventScroll:true});
 if(!compact&&active===expand)$('detail-title').focus({preventScroll:true});
 detail.classList.toggle('detail-compact',compact);
 if(info)info.hidden=compact;
 if(expand){expand.hidden=!compact;expand.setAttribute('aria-expanded',String(!compact));}
 if(!compact&&portrait){const details=detail.querySelector?.('.place-information');if(details)details.open=true;}
 detail.scrollTop=0;
}
function architectureView(roof=false,offset=0){if(!selected)return;changeMode('3d');setDetailCompact(true,$(roof?'roof-view':offset===Math.PI?'back-view':offset===Math.PI/2?'side-view':'front-view'));browseCamera.focus(()=>architectureViewImmediate(roof,offset));Y.placeAddress?.change(selected,'',roof?'roof':'');}
const featured=['node/9706378262','node/10060807295','heritage/temple-gate','heritage/bell-pavilion','way/240825554','way/240825562','relation/3249649','way/226703926','way/240832216','relation/3249764','way/240825557','way/240825556','way/240825555','relation/13059307','relation/14962081','way/240832248','way/33457546','way/272349094'];
const jinguang=bySource.get('relation/13059308')?.properties;
if(jinguang){
 jinguang.aliases=[...new Set([...(jinguang.aliases||[]),jinguang.label])];
 jinguang.label=jinguang.displayName='金光生命科学大楼';
 jinguang.publicReferences=[...(jinguang.publicReferences||[]),{title:'北京大学生命科学学院 · 学院建筑',url:'https://www.bio.pku.edu.cn/homes/Index/news_img_jz/68/68.html'}];
}
const stoneCrossings=Y.LangrunCrossings?.names||new Map();
for(const [id,name] of stoneCrossings){
 const p=by.get(id).properties;
 p.label=name;p.landmarkCrossing=true;
 p.aliases=[...p.aliases||[],id===527?'朗润园南桥':'朗润园西侧石桥'];
 p.summary=id===527?'从断桥残雪石坊穿过，两级石阶接上微拱的桥面。':'四座石墩托起五孔石梁，桥两端的栏板雕成卷云形。';
}
for(const [source,name,aliases,summary] of [
 ['way/272351545','奈何桥',['未名湖西岸石桥'],'钟亭下的小溪从石梁下穿过。两侧的矮石栏在桥头卷起。'],
 ['way/873446767','二分桥',['临湖轩石桥'],'临湖轩东北的石拱桥分隔两片水面。桥面平缓，两侧栏板开孔。'],
 ['way/1098805618','湖东桥',['糊涂桥','罗锅桥'],'第一体育馆旁的石桥在跨中隆起，两岸的石路顺坡接上桥面。']
]){
 const p=bySource.get(source)?.properties;
 if(!p)continue;
 p.label=name;p.landmarkCrossing=true;p.category='园林';p.summary=summary;
 p.aliases=[...new Set([...(p.aliases||[]),...aliases])];
}
const southeastBridge=bySource.get('way/1101010410')?.properties;
if(southeastBridge){
 southeastBridge.label='朗润园东南桥';southeastBridge.landmarkCrossing=true;southeastBridge.category='园林';
 southeastBridge.aliases=[...southeastBridge.aliases||[],'朗润桥','园名石'];
 southeastBridge.summary='从东南桥进朗润园，岛端桥头的山石刻着「朗润园」三字。面朝题石，左侧有垂柳。';
}
const kangqiao=bySource.get('way/1192032408')?.properties;
if(kangqiao){
 kangqiao.label='康桥';kangqiao.landmarkCrossing=true;kangqiao.category='园林';
 kangqiao.aliases=[...kangqiao.aliases||[],'西门路石桥'];
 kangqiao.summary='由西门路的青石引道上桥。两侧石栏向桥头逐级降低，往东可到西南联大纪念碑。';
}
const unionHouse=by.get(1339)?.properties;
if(unionHouse){
 unionHouse.scopeNote='东门的双扇门、横窗、壁灯和三块木牌见于 2026 年步行影像。北侧门窗及院坪见于 2025 年影像。建筑总高、门的位置和台阶尺寸按影像比例拟合。';
 unionHouse.architecture={...unionHouse.architecture,summary:'小白楼北面临广场，东门面向燕南园南口夹道。',evidence:unionHouse.scopeNote,limits:'北侧被树木遮挡的开间及院落边缘仍有不确定处。'};
 unionHouse.references=[...(unionHouse.references||[]),{title:'燕南园南口步行实景 · 小白楼东门',url:'https://www.youtube.com/watch?v=K6V1bZF4h_U&t=1034s'}];
}
const firstTeaching=by.get(48)?.properties;
if(firstTeaching){
 firstTeaching.architecture={...firstTeaching.architecture,
  description:"一教是三层青砖歇山楼。南立面中段的平顶门廊分三开间，顶面是二层露台。另一条长立面中段的小门上方出灰瓦雨篷，侧面有沿墙缓坡。",
  detail:"北侧小门两侧开小窗，外排教室大窗分宽中扇和窄边扇。南门前宽阶通至柱廊，三层窗下有水刷石饰板，歇山檐下和博风板保留彩饰。",
  limits:"校方建筑记录明确南主门方向。小灰瓦门篷所在北侧由保护图则长立面照片、矩形平面及南门照片对位，原图未注拍摄方向与日期。门篷、缓坡和门扇尺寸按照片拟合，南阶采用四级、总高0.6米。另一处双侧梯门和走廊的具体位置仍待核实。"
 };
 firstTeaching.scopeNote="南主门保留三开间露台门廊与宽正阶。北侧小门的灰瓦雨篷、沿墙缓坡和窗框分格按保护图则照片拟合。";
}
const flatBridge=bySource.get('way/970687416')?.properties;
if(flatBridge){
 flatBridge.label='小平桥';flatBridge.landmarkCrossing=true;flatBridge.category='园林';
 flatBridge.summary='校友桥南侧的小平桥没有栏杆，两头接草地间的石板路。';
}
// The PKU campus map labels these main bars. The eastern annexes keep their
// own footprints and records.
for(const [way,number] of [['way/876533982',27],['way/876533983',29]]){
 const p=bySource.get(way)?.properties;
 if(!p)continue;
 const label='蔚秀园'+number+'号楼';
 p.aliases=[...new Set([...(p.aliases||[]),p.label,'蔚秀园'+number+'公寓'])];
 p.name=p.label=label;
 p.summary=number===27?'蔚秀园北部东排住宅，西邻26号楼，南侧为28号楼。':'蔚秀园28号楼以南的住宅，西邻24号楼，东侧为社区停车场地。';
 p.scopeNote='楼号依据北京大学校园图。地图轮廓对应主楼，层高和立面沿用模型估计。';
 p.architecture={...p.architecture,limits:p.scopeNote};
 p.publicReferences=[{title:'北京大学校园图 · 2023年6月版',url:'https://www.isd.pku.edu.cn/cn/Uploads/Bdlb/File/2023/06/14/%E5%9C%B0%E5%9B%BE%20%E6%8B%89%E9%A1%B5%28%E5%8D%B0%E5%88%B7%29.20230614163016.pdf'}];
 if(number===29)p.publicReferences.push({title:'燕园街道社区环境整治 · 2026年11月24日',url:'https://pkunews.pku.edu.cn/info/7921/3341831.htm'});
 p.references=[...p.publicReferences,...(p.references||[])];
}
const weixiuPond=bySource.get('way/1030346272')?.properties;
if(weixiuPond){
 weixiuPond.label='蔚秀园环岛水塘';
 weixiuPond.aliases=[...(weixiuPond.aliases||[]),'蔚秀园环岛小湖','蔚秀园荷塘'];
 weixiuPond.summary='水塘环抱蔚秀园前院，院门上写着「106」。岛上有两条来路，北桥通向后院，东南桥通向东门。';
 weixiuPond.scopeNote='街道记录园内四片水域从2017年起陆续补水，2020年可见荷花。图中水边参考公开地图，季节水位和开阔水面范围仍待实测。';
 weixiuPond.publicReferences=[
  {title:'原住户林明回忆两桥与前院 · 北京大学新闻网',url:'https://news.pku.edu.cn/info/2901/819941.htm'},
  {title:'前院门额与文保说明 · 北京号2024年现场图集',url:'https://peking.bjd.com.cn/content/s672e0f6be4b0e1ace8a81bd5.html'},
  {title:'蔚秀园补水与荷花 · 燕园街道',url:'https://www.yanyuan.pku.edu.cn/yygs/1111yanyuangb121514.htm'}
 ];
 weixiuPond.references=[...weixiuPond.publicReferences,...(weixiuPond.references||[])];
}
const weixiuCrossings=[
 ['way/1159153756','蔚秀园东南侧板桥','从东门方向过桥，沿弯道走进蔚秀园前院。','way/1159153757',1,0,943],
 ['way/1159153759','蔚秀园北侧板桥','从后院向南过桥，跨过狭窄的水道，进入前院。','way/1159153758',-2,-1,921]
];
for(const [id,label,summary,approachId,from,to,otherBridge] of weixiuCrossings){
 const bridge=bySource.get(id)?.properties;
 if(!bridge)continue;
 bridge.label=label;bridge.category='园林';bridge.landmarkCrossing=true;bridge.summary=summary;
 bridge.scopeNote='桥名按方位标注。林明回访时记下两座石板桥已改为钢筋混凝土板桥。桥宽与桥面高程按模型拟合。';
 bridge.references=[...(bridge.references||[]),{title:'林明回忆蔚秀园 · 北京大学新闻网',url:'https://news.pku.edu.cn/info/2901/819941.htm'}];
 const road=bySource.get(approachId)?.geometry.coordinates,p=road?.at(from),head=road?.at(to);
 if(p&&head){
  bridge.walkApproach={p,yaw:Math.atan2(head[0]-p[0],p[1]-head[1])};
  bridge.pairedBridge=otherBridge;
 }
}
const promenades=Y.TeachingHealthWalk?.mapLines||[];
// Shared premises keep their primary identity in the complete campus directory.
const diningCards=new Map([
 [17, {
  name: "成府园食堂",
  summary: "成府园食堂在校医院门诊楼西北角。沿院内铺道走向弧形玻璃外墙，雨棚下是并排的玻璃门。",
  aliases: ["成府园餐厅"],
  references: [{"title": "成府园食堂现场 · 北京大学新闻网", "url": "https://news.pku.edu.cn/info/7921/2918511.htm"}]
 }],
 [46, {
  name: "艺园餐厅",
  summary: "沿门前石柱走到挑棚下，玻璃门后是艺园一层。2026 年 9 月 10 日起，这里承接了勺园食堂的部分供餐。",
  aliases: ["艺园一层", "勺园临时供餐", "艺园一楼"],
  references: [{"title": "艺园开餐通知 · 北大餐饮中心", "url": "https://cyzx.pku.edu.cn/tzgg/9c8ea2435e134d4bad0a5f0f1b62eb8f.htm"}, {"title": "勺园调整与艺园供餐 · 北京大学新闻网", "url": "https://news.pku.edu.cn/info/7921/2745071.htm"}]
 }],
 [128, {
  name: "学五食堂",
  summary: "从东侧看，竖向分格的浅色面板一直延伸到入口。学五分两层，一层有湖南米粉和面食，二层是合利屋。",
  aliases: ["合利屋", "湖南米粉"],
  references: [{"title": "学五食堂 · 北大餐饮中心", "url": "https://cyzx.pku.edu.cn/bmgk/zzjg/521299118061497c99ce4eeddeb088b4.htm"}]
 }],
 [133, {
  name: "农园食堂",
  architecture: "东门有五道窄窗和低雨棚。西南凹院内，主食窗口的外阶挨着通往二楼外廊的楼梯。北侧和东侧的坡屋顶互相垂直，东南翼为平顶。",
  summary: "北门廊下有通往二楼的扶梯。南门从主食窗口旁的楼梯上二楼，东北角的斜玻璃围着咖啡厅。",
  aliases: ["农园学生食堂", "农园扶梯"],
  references: [{"title": "农园南门步行梯 · 北京大学新闻网", "url": "https://news.pku.edu.cn/info/7921/2936301.htm"}, {"title": "农园扶梯与二楼 · 北京大学招生办", "url": "https://www.sohu.com/a/339038114_177046"}, {"title": "农园翻新与开餐 · 北大餐饮中心", "url": "https://cyzx.pku.edu.cn/cydt/b6af95e5d75f4a7a805e504ff3695435.htm"}, {"title": "农园食堂 · 北大餐饮中心", "url": "https://cyzx.pku.edu.cn/bmgk/zzjg/83f06a70d7af498092eda8737042ca04.htm"}]
 }],
 [179, {
  name: "学一食堂",
  summary: "从南面四柱之间走近学一，入口两侧都是成排的窗。西厅供应饺子、面条和米粉，东厅有博雅糕点。",
  aliases: ["博雅糕点"],
  references: [{"title": "学一食堂 · 北大餐饮中心", "url": "https://cyzx.pku.edu.cn/bmgk/zzjg/59d69451381f42bab7cd4a97f05d9175.htm"}]
 }],
 [180, {
  name: "松林快餐",
  summary: "红砖墙前，两段挑棚下垂着门帘。松林快餐以包点为主，生煎包、三丁包和烧麦都是餐饮中心列出的品种。",
  aliases: ["松林包子", "三丁包"],
  references: [{"title": "松林快餐 · 北大餐饮中心", "url": "https://cyzx.pku.edu.cn/bmgk/zzjg/aecfbbf2c03f4b4eafce435c6b6cfc86.htm"}]
 }],
 [181, {
  name: "家园食堂",
  summary: "从南广场走向石柱门廊，可以看到柱脚的拼缝。家园有四层餐厅，一层供家常菜，四层有小北面包和火锅。",
  aliases: ["小北面包", "家园餐饮综合楼", "愉火锅"],
  references: [{"title": "家园食堂 · 北大餐饮中心", "url": "https://cyzx.pku.edu.cn/bmgk/zzjg/09091f5f8b3940aeb0673e859ad9b7d3.htm"}]
 }],
 [190, {
  name: "勺园食堂",
  summary: "五乙楼是勺园食堂所在地。2026 年秋季起，食堂因后厨改造暂停营业，部分档口迁到艺园一层。",
  aliases: ["五乙食堂", "勺园五乙楼"],
  references: [{"title": "五乙楼后厨改造通知 · 北大餐饮中心", "url": "https://cyzx.pku.edu.cn/tzgg/faff32055b2b47a4aa8b8d18c8acb3a5.htm"}, {"title": "艺园一层开餐通知 · 北大餐饮中心", "url": "https://cyzx.pku.edu.cn/tzgg/9c8ea2435e134d4bad0a5f0f1b62eb8f.htm"}]
 }],
 [191, {
  name: "佟园食堂",
  summary: "佟园在国际关系学院和网球场之间，餐厅供应西北风味，手抓饭和新疆烤包子是这里的招牌。",
  aliases: ["新疆烤包子", "佟园清真餐厅"],
  references: [{"title": "佟园食堂 · 北大餐饮中心", "url": "https://cyzx.pku.edu.cn/bmgk/zzjg/305ef753ef0846999dd16adf026e93c2.htm"}]
 }],
 [196, {
  name: "燕南美食",
  summary: "燕南的前身是学四食堂。食堂南侧大部分贴着百周年纪念讲堂北翼，两栋屋顶仍能分辨。燕南地下餐厅位于讲堂地下一层。绕到东端广场，下半层可到燕南咖啡。",
  aliases: ["燕南餐厅", "第四学生食堂", "燕南地下餐厅", "燕南咖啡"],
  references: [{"title": "北门与东立面 · 北大实拍视频", "url": "https://www.bilibili.com/video/BV17g4y1F7kd/?t=2"}, {"title": "东门外的小广场 · 现场照片", "url": "https://note.com/seita21/n/nc93ec265f0ee"}, {"title": "燕南美食 · 北大餐饮中心", "url": "https://cyzx.pku.edu.cn/bmgk/zzjg/3298e320abf94961891f20e32758074d.htm"}, {"title": "燕南地下餐厅的位置 · 北大留学生办公室", "url": "https://isdplus.pku.edu.cn/info/1208/1935.htm"}, {"title": "燕南咖啡的下行入口 · 现场采访", "url": "https://www.thepaper.cn/newsDetail_forward_29905224"}]
 }],
 [854, {
  name: "畅春园食堂",
  summary: "西侧小路连接畅春园 65 号楼和 59 号楼。沿路抬头能看到二层外凸的弧窗，绕到东面可走近食堂入口。",
  aliases: ["畅春食堂", "畅春园餐厅"],
  references: [{"title": "畅春园街巷改造实景 · 北京大学新闻网", "url": "https://news.pku.edu.cn/info/7921/3341831.htm"}, {"title": "畅春园食堂 · 北大餐饮中心", "url": "https://cyzx.pku.edu.cn/bmgk/zzjg/e0b75722c2804bbf96f59e6ed0c46542.htm"}]
 }]
]);
for(const [id,card] of diningCards){
 const p=by.get(id)?.properties;
 if(!p)continue;
 p.diningCard=card;
 if(card.architecture)p.architecture={...p.architecture,summary:card.architecture,description:card.architecture};
 p.aliases=[...new Set([...(p.aliases||[]),card.name,...card.aliases])];
 p.publicReferences=[...card.references,...(p.publicReferences||[])];
 p.references=[...card.references,...(p.references||[])];
}
// General Affairs lists these seven public classroom buildings. A null first
// door keeps the original courtyard or eaves walk in that button slot.
const classroomBuildings=[
 [48,'一教',[
  {label:'走向一教南主门',visit:'south-door',p:[29.98,73.77],look:[29.15,60.2],pitch:.13,landing:[29.123,59.859],landingName:'一教南门平台'},
  {label:'沿北门坡道上行',visit:'north-ramp',p:[37.857,38.756],look:[28.201,39.758],pitch:.035}
 ]],
 [92,'二教',[null,
  {label:'沿西侧步道走到门前',visit:'west-door',p:[236.492,427.216],look:[254.845,425.674],pitch:.05}
 ]],
 [91,'三教',[
  {label:'从南侧走向三教西南门',visit:'southwest-door',p:[300.31,491.70],look:[299.767,483.711],pitch:.07,landing:[299.819,484.355],landingName:'三教西南门平台'},
  {label:'看东北转角',visit:'east-door',p:[362.00,458.52],look:[353.81,458.82],pitch:.065},
  {label:'走向三教东南门',visit:'southeast-door',p:[348.32,489.10],look:[347.70,480.72],pitch:.07}
 ]],
 [90,'四教',[
  {label:'从邱德拔路走向四教东门',visit:'east-door',p:[361.60,436.93],look:[356.50,437.31],pitch:.055}
 ]],
 [183,'理教',[
  {label:'走向理教西门石阶',visit:'west-door',p:[216.80,183.61],look:[232.781,182.885],pitch:.12,landing:[232.811,183.529],landingName:'理教西门石阶上方的平台'}
 ]],
 [178,'文史楼',[null,
  {label:'沿西侧小路走近门前',visit:'west-door',p:[109.08,124.38],look:[116.85,124.38],pitch:.04}
 ]],
 [185,'老地学楼',[
  {label:'走向宽门前的石阶',visit:'wide-door',p:[150.10,197.84],look:[149.2271,181.8594],pitch:.095,landing:[148.842,182.685],landingName:'老地学楼南侧宽门平台'},
  {label:'去另一侧的窄门',visit:'narrow-door',p:[147.78,155.44],look:[148.3245,165.4242],pitch:.07}
 ]]
];
for(const [id,name,doors] of classroomBuildings){
 const p=by.get(id)?.properties;
 if(!p)continue;
 p.aliases=[...new Set([...(p.aliases||[]),name,'公共教学楼'])];
 p.classroomDoors=doors;
 // Building No. 2 already has a routed bridge into its courtyard.
 if(id!==92){
  const door=doors[0]||doors[1],doorstep=door.landing||door.p;
  p.routeOrigin=doorstep;
  p.routeApproach=doorstep;
 }
}
// Retain the original footprints and distinguish the observed parts of later photographs.
for(const [id,scope,detail] of [
 [181,'南广场柱脚和二层栏板的分缝参考 2024 年校方照片。南、东两面其余细部主要参考 2020 年照片，构件尺寸按影像拟合。'],
 [190,'2022 年外景可辨北立面的外阶、竖排楼名及通往勺园五号楼的三层廊桥。西侧连接、另一处门斗和本轮改造后的外观仍待核。','楼下两层为红砖，浅色第三层连接北侧廊桥。北侧回折处设有外阶。'],
 [854,'东侧入口参考多角度外景。西侧二层弧窗参考 2026 年 11 月街景和航拍，窗宽、凸出深度及未见立面仍属拟合。']
]){
 const p=by.get(id)?.properties;
 if(!p)continue;
 p.scopeNote=scope;
 p.architecture={...p.architecture,limits:scope};
 if(detail)p.architecture.detail=detail;
}
// Named hotel restaurants are searchable separately from the student dining halls.
for(const [id,label,alias,source] of [
 [124,'勺园西餐厅','GINKGO','https://shaoyuan.pku.edu.cn/cyfw/syxct/index.htm'],
 [125,'勺园中餐厅','勺园七号楼中餐厅','https://shaoyuan.pku.edu.cn/cyfw/sy7hlzct/index.htm']
]){
 const p=by.get(id)?.properties;
 if(!p)continue;
 p.diningVenue=label;
 p.diningVenueAliases=[label,alias];
 p.aliases=[...new Set([...(p.aliases||[]),label,alias])];
 const reference={title:label+' · 北京大学勺园',url:source};
 p.publicReferences=[reference,...(p.publicReferences||[])];
 p.references=[reference,...(p.references||[])];
}
for(const [id,aliases,title,url] of [
 [54,['西校门石狮','西门石狮','石狮与幼狮','石狮与绣球'],'西校门石狮 · 北大文物档案','https://fdcb.pku.edu.cn/yyww/wwxx/911caaddaae64e7687fb939eef9d5105.htm'],
 [105,[],'实物照片 · 北大办公楼','https://newsen.pku.edu.cn/news_events/news/campus/10054.html'],
 [105,['石麒麟','办公楼石麒麟','贝公楼石麒麟','办公楼石狮子','办公楼前石狮子'],'石麒麟 · 北大文物档案','https://fdcb.pku.edu.cn/yyww/wwxx/cb588f988de54da789f75a797bae09c0.htm'],
 [1104,['蔡元培铜像','蔡元培先生'],'蔡元培像 · 北京大学校史馆','https://www.xsg.pku.edu.cn/details/1893.html'],
 [1111,['李大钊铜像','李大钊同志'],'李大钊像 · 北京大学校史馆','https://www.xsg.pku.edu.cn/details/1894.html'],
 [1112,['塞万提斯铜像'],'塞万提斯像 · 北京大学校史馆','https://www.xsg.pku.edu.cn/details/1897.html'],
 [764,['东门石狮'],'东门石狮 · 惠安雕刻艺人访谈','https://www.qzwb.com/gb/content/2024-05/10/content_9051585.htm']
]){
 const place=by.get(id)?.properties;
 if(!place)continue;
 place.aliases=[...new Set([...(place.aliases||[]),...aliases])];
 for(const key of ['references','publicReferences']){
  const refs=place[key]||[];
  if(!refs.some(ref=>ref.url===url))place[key]=[{title,url},...refs];
 }
}
const gardenPrecinct=by.get(838)?.properties;
if(gardenPrecinct){
 const references=[
  {title:'从西北长坡走到花神庙碑 · 实拍 06:36',url:'https://www.bilibili.com/video/BV1UNdzYMEwF/?t=396'},
  {title:'从燕南路走进南口 · 实拍 17:21',url:'https://www.youtube.com/watch?v=K6V1bZF4h_U&t=1041s'},
  {title:'燕南园现场走访 · 人民日报海外版',url:'https://paper.people.com.cn/rmrbhwb/html/2024-04/25/content_26054455.htm'},
  {title:'园路与历史景观保护 · 北京大学',url:'https://news.pku.edu.cn/info/7921/2825611.htm'}
 ];
 gardenPrecinct.publicReferences=[...references,...(gardenPrecinct.publicReferences||[])];
 gardenPrecinct.references=[...references,...(gardenPrecinct.references||[])];
}
// The same model ring determines the dining hall's plan, pick area and physical
// walls. The raw OSM layer stays available for comparison.
function registerYannanPlan(){
 const contact=Y.YannanHallCourt?.contactRing;
 if(!contact)return;
 const yannan=by.get(196),hall=by.get(45);
 if(!yannan||!hall)return;
 const outline=yannan.geometry.coordinates[0],hallOutline=hall.geometry.coordinates[0];
 const [nw,ne,se,sw]=contact;
 // Match the two long façades by position. Their source polygons may start
 // at different corners or run in either direction.
 function facingEdge(ring,left,right){
  const mid=[(left[0]+right[0])/2,(left[1]+right[1])/2];
  let best=null;
  for(let i=0;i+1<ring.length;i++){
   const a=ring[i],b=ring[i+1];
   if(Math.min(a[0],b[0])>left[0]||Math.max(a[0],b[0])<right[0])continue;
   const distance=F.distSegment(mid,a,b);
   if(!best||distance<best.distance)best={i,a,b,distance};
  }
  return best;
 }
 const north=facingEdge(outline,nw,ne),south=facingEdge(hallOutline,sw,se);
 if(!north||!south)return;
 function atX(edge,x){
  const {a,b}=edge;
  return [x,a[1]+(x-a[0])*(b[1]-a[1])/(b[0]-a[0])];
 }
 const extension=[atX(north,nw[0]),atX(south,sw[0]),atX(south,se[0]),atX(north,ne[0])];
 if(north.a[0]>north.b[0])extension.reverse();
 const outer=[...outline.slice(0,north.i+1),...extension,...outline.slice(north.i+1)];
 const p=yannan.properties;
 p.modelPlan={type:'Polygon',coordinates:[outer,...yannan.geometry.coordinates.slice(1)]};
 const xs=outer.map(point=>point[0]),zs=outer.map(point=>point[1]);
 p.modelPlanBounds=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
}
registerYannanPlan();
for(const f of D.features){
 const g=Y.XiaoyunPaths?.plan(f)||Y.LangrunNorthPath?.plan(f);if(!g)continue;
 const xs=g.coordinates.map(p=>p[0]),zs=g.coordinates.map(p=>p[1]);
 f.properties.modelPlan=g;
 f.properties.modelPlanBounds=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
}
const westOfficePath=by.get(68),officePaving=Y.BeigongGarden?.path68;
if(westOfficePath?.properties.id==='way/240825508'&&officePaving){
 const p=westOfficePath.properties,[a,b]=officePaving.points;
 p.modelPlan={type:'LineString',coordinates:officePaving.points};
 p.modelPlanWidth=officePaving.width;
 p.modelPlanBounds=[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])];
}

const selectable=D.features.filter(f=>(f.properties.kind!=='road'||f.properties.landmarkCrossing)&&f.properties.kind!=='boundary'&&!f.properties.supersededBy43);
// Water and precincts fill the gaps around their mapped landmarks.
const topDownPlanPlaces=selectable.slice().reverse();
const planSurfacePriority={water:1,precinct:2};
const planPickOrder=topDownPlanPlaces.slice().sort((a,b)=>
 (planSurfacePriority[a.properties.kind]||0)-(planSurfacePriority[b.properties.kind]||0));
const planCrossings=selectable.filter(f=>f.properties.landmarkCrossing&&f.geometry.type==='LineString');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function say(s,ms=3000){$('status').textContent=s;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('status').textContent='',ms)}
function title(f){return f.properties.label}function bounds(f){return f.properties.bounds}function point(f){return f.properties.centre}
function query(){return $('search').value.trim().toLocaleLowerCase()}
const pinyinGlossary=[['未名湖','wmh weiminghu weiming lake'],['博雅塔','byt boyata boya pagoda'],['图书馆','tsg tushuguan library'],['百周年纪念讲堂','bjt bzn baijiang bainian jiangtang centennial hall'],['西门','xm ximen westgate'],['东门','dm dongmen eastgate'],['南门','nm nanmen southgate'],['北门','bm beimen northgate'],['东南门','dnm dongnanmen'],['西南门','xnm xinanmen'],['静园','jy jingyuan'],['燕南园','yny yannanyuan yannan'],['新太阳','xty xintaiyang student center'],['光华','gh guanghua gsm'],['农园','ny nongyuan'],['家园','jy jiayuan'],['学一','xy xueyi'],['学五','xw xuewu'],['艺园','yy yiyuan'],['勺园','sy shaoyuan'],['佟园','ty tongyuan'],['松林','sl songlin'],['邱德拔','qdb qiudeba'],['五四','ws wusi'],['第一体育馆','yt yiti'],['第二体育馆','et erti'],['第一教学楼','yj yijiao'],['第二教学楼','ej erjiao'],['二教','ej erjiao'],['第三教学楼','sj sanjiao'],['三教','sj sanjiao'],['第四教学楼','sj sijiao'],['四教','sj sijiao'],['理科教学楼','lj lijiao'],['理教','lj lijiao'],['理科','lk like'],['办公楼','bgl bangonglou beigonglou'],['贝公楼','bgl beigonglou'],['校史馆','xsg xiaoshiguan'],['赛克勒','skl saikele sackler'],['凯原楼','kyl kaiyuan'],['朗润园','lry langrun'],['承泽园','czy chengze'],['蔚秀园','wxy weixiu'],['治贝子','zbz zhibeizi'],['翻尾石鱼','fwsy shiyu'],['华表','hb huabiao'],['俄文楼','ewl ewenlou'],['民主楼','mzl minzhulou'],['蔡元培','cyp caiyuanpei'],['李大钊','ldz lidazhao'],['哲学','zx zxm zhexue'],['英杰','yj yingjie'],['化学','hx huaxue'],['物理','wl wuli'],['金光','jg jinguang'],['生命科学','smkx shengke'],['国际关系','gg guoguan'],['外文','ww wwl waiwen'],['文史','ws wsl wenshi'],['考古','kg kaogu'],['法学','fx faxue'],['环境','hj huanjing'],['医院','yy yiyuan']];
function searchAliases(p){if(p.pinyinAliases!==undefined)return p.pinyinAliases;const text=[p.label,...p.aliases||[]].join(' ');const hits=[];for(const [k,v] of pinyinGlossary)if(text.includes(k))hits.push(v);return p.pinyinAliases=hits.join(' ');}
let catalogRenderKey='';
function renderCatalog(){
 const q=query(),listEl=$('place-list'),nextKey=q+'\0'+filter+'\0'+selectable.length;
 if(catalogRenderKey===nextKey&&listEl?.children?.length&&listEl.querySelectorAll){
  for(const btn of listEl.querySelectorAll('.place')){
   const active=String(+btn.dataset.place===selected);
   if(btn.getAttribute('aria-pressed')!==active)btn.setAttribute('aria-pressed',active);
  }
  return;
 }
 catalogRenderKey=nextKey;
 const items=selectable.filter(({properties:p})=>{
  if(q)return [p.label,...p.aliases||[],searchAliases(p)].join(' ').toLocaleLowerCase().includes(q);
  if(filter==='精选')return featured.includes(p.id)||p.name==='未名湖';
  return filter==='全部'||p.category===filter||(filter==='食堂'&&p.diningCard);
 });
 const rank=f=>{const n=featured.indexOf(f.properties.id);return n<0?100:n;};
 items.sort((a,b)=>rank(a)-rank(b)||title(a).localeCompare(title(b),'zh-CN'));
 $('result-count').textContent=q?`${items.length} 个匹配地点`:`${items.length} 个${filter==='全部'?'地点':filter+'地点'}`;
 const fragment=document.createDocumentFragment();
 for(const {properties:p} of items){
  const button=document.createElement('button');
  const dining=p.diningCard&&((!q&&filter==='食堂')||(q&&[p.diningCard.name,...p.diningCard.aliases].some(s=>s.toLocaleLowerCase().includes(q))&&(!p.label.includes(q)||q==='食堂')));
  const venue=q&&p.diningVenueAliases?.some(s=>s.toLocaleLowerCase().includes(q));
  const label=dining?p.diningCard.name:venue?p.diningVenue:p.label;
  const detail=dining&&p.pickId===17?'校医院内':p.pickId===190?'五乙楼 · 暂停供餐':venue?p.label:p.category;
  button.className='place';
  button.setAttribute('aria-pressed',String(p.pickId===selected));
  button.dataset.place=p.pickId;
  button.innerHTML=`<span class="place-name"><strong>${esc(label)}</strong><small>${esc(detail)}</small></span>`;
  button.onclick=()=>select(p.pickId,true);
  fragment.append(button);
 }
 if(!items.length){
  const empty=document.createElement('p');
  empty.className='small';empty.textContent='没有找到对应地点，试试简称或楼名。';fragment.append(empty);
 }
 $('place-list').replaceChildren(fragment);
}
const landmarkDescriptions=new Map([
 [105,'贝公楼西面的丹墀两旁各立一尊清代石麒麟，原在圆明园安佑宫前。两尊都微微侧首，两只前蹄分开落在石座上。顺着蹄尖往前看，可以看到一件低矮的圆顶石饰，底部的卷纹贴着座面展开。'],
 [1104,'蔡元培身着长袍，像立在未名湖南岸。汉白玉座上有许德珩题写的“蔡元培先生”和生卒年份。'],
 [1111,'俄文楼前的李大钊铜像留平头、戴细框眼镜，石座上题有“李大钊同志”。从西侧小路走近，可以看到铜像和座前的石阶。'],
 [1112,'校史馆南侧的塞万提斯铜像身披斗篷，右手托着书页。1986 年，北京与马德里结为友好城市后，这尊像落成于勺园荷花池北侧。'],
 [1339,'工会小白楼在燕南园南口的低处。东面白色双扇门外有两级石阶。沿夹道向北，过短柱后上坡进园。'],
 [838,'燕南园的住宅和园路位于台地上。由二体旁的西北长坡进园，走到 51 号西侧能看到两通花神庙碑。东北坡通向二体南路，南口通向燕南路。'],
 [863,by.get(863)?.properties.summary],[864,by.get(864)?.properties.summary],
 [48,'南主门前有宽台阶。绕到北面，小门盖着灰瓦雨篷，坡道沿墙通向门前。'],
 [92,'从西侧步道登阶可到李兆基楼西门。楼内侧另有下沉庭院，从桥面可以沿阶梯下行。'],
 [91,'刘卿楼和四教围着同一片院子。沿楼南侧的道路走，有两段台阶分别通向西南门和东南门。'],
 [90,'四教的东门临邱德拔路。绕到院内，可以隔着庭院看见三教。'],
 [183,'从西面走近，入口旁的灰砖楼翼顶端排列着银白色楼名。'],
 [185,'老地学楼两侧的入口一宽一窄。石阶上方有灰瓦小顶，门旁保留了石刻装饰。'],
 [15,'从西侧铺道走近，石阶通向柱间的平台，玻璃门在廊下。'],
 [106,'南侧石铺道通向博物馆门廊。登上五级石阶，可以看到门额上的中英文馆名。'],
 [125,'从勺园路往西看，正大国际中心的横匾在门廊北半。南侧的弧形坡道绕到廊下。'],
 [134,'学院楼建在原 27 楼旧址。西侧门廊凹进楼身，上方是倾斜的玻璃顶。'],
 [168,'沿静园东路转入草坪东侧的小径，右侧门垛挂着“四院”木牌。穿过朱门，铺道通向院内正厅。'],
 [187,'从楼东侧的道路进入草坪，南北两处木平台都设有石座。'],
 [195,'东入口的南北两翼各有一块语录碑。北碑刻着“世界是你们的，也是我们的，但是归根结底是你们的。”'],
 [252,'博雅塔在湖的东南岸。湖心岛上有鲁斯亭，石舫在岛的东侧。'],
 [178,'从五四路向北望，能看到文史楼西山墙和南檐。沿路走近，红檩下的绿色托臂上有浅色卷纹。'],
 [1117,'沿静园草坪西侧的小径，绕过低矮的常绿灌木，可以走到主碑前。主碑高四米，正面题字为陈云所书。']
]);
function select(id,focus=false){const parent=by.get(+id)?.properties.supersededBy43;if(parent)id=bySource.get(parent).properties.pickId;if(by.get(+id)?.properties.id==='node/1422005424')id=bySource.get('way/226703926').properties.pickId;const f=by.get(+id);if(!f||f.properties.kind==='road'&&!f.properties.landmarkCrossing)return;setDetailCompact(false);selected=+id;state.selected=selected;const p=f.properties;state.selection=[p.centre[0],p.centre[1],Math.max(p.bounds[2]-p.bounds[0],p.bounds[3]-p.bounds[1])/2,0];if(state.isolate&&state.isolate!==selected)exitIsolate(false);const detailEl=$('detail');detailEl.hidden=false;detailEl.scrollTop=0;$('environment').hidden=true;const moreMenu=$('more-menu');if(moreMenu)moreMenu.hidden=true;const layerMenu=$('mobile-layer-menu');if(layerMenu)layerMenu.hidden=true;const infoDetails=detailEl.querySelector?.('.place-information');if(infoDetails)infoDetails.open=false;$('detail-category').textContent=p.category;$('detail-title').textContent=p.label;$('ne-view').hidden=p.id!=='way/33457546';$('detail-summary').textContent=p.diningCard?.summary||landmarkDescriptions.get(selected)||p.architecture?.summary||p.summary||'';const relatedId=p.relatedPlaceId||(selected===190?46:0);if(relatedId&&by.has(relatedId)){const alternative=document.createElement('button');alternative.type='button';alternative.className='dining-alternative';alternative.textContent=selected===190?'查看艺园一层 →':'查看'+title(by.get(relatedId))+' →';alternative.onclick=()=>{select(relatedId,true);$('detail-title').focus({preventScroll:true});};$('detail-summary').append(alternative);}let facts=`<dt>平面来源</dt><dd>${p.footprintSource?esc(p.footprintSource):p.confidence==='user-located-form-approximate'?'使用者标注':p.candidate32?'卫星屋顶补绘 / 编号校图':p.precinct32?'当前地图与校图片区对应':p.heritage31?'具名地图点 / 地面影像':p.reviewed?'2026 影像描绘':'OpenStreetMap'}</dd>`;if(p.envelopeMetres)facts+=`<dt>外包尺寸</dt><dd>约 ${p.envelopeMetres.map(value=>Number(value.toFixed(1))).join(' × ')} 米</dd>`;if(p.kind==='building')facts+=`<dt>模型高度</dt><dd>${(p.modelEnvelopeHeight??p.height).toFixed(1)} 米</dd><dt>高度依据</dt><dd>${esc(p.heightSource)}</dd>`;if(p.mainBarFloors)facts+=`<dt>楼层</dt><dd>${esc(p.mainBarFloors.label)} <a href="${esc(p.mainBarFloors.source)}" target="_blank" rel="noopener">校方房源表 ↗</a></dd>`;if(p.diningVenue)facts+=`<dt>餐厅</dt><dd>${esc(p.diningVenue)}</dd>`;if((p.diningCard||landmarkDescriptions.has(selected))&&p.architecture?.summary)facts+=`<dt>建筑形制</dt><dd>${esc(p.architecture.summary)}</dd>`;$('detail-facts').innerHTML=facts;renderReferenceGallery(p);$('detail-note').textContent=p.scopeNote||'地图参考数据，未完成独立测绘复核。';$('detail-links').innerHTML=(p.url?`<a href="${esc(p.url)}" target="_blank" rel="noopener">${p.candidate32||p.precinct32?'查看定位依据':'查看原始地图要素'} ↗</a>`:'')+(developmentReferences?(p.references||[]):(p.publicReferences||[])).filter(r=>/^https?:\/\//.test(r.url||'')).slice(0,selected===866?3:2).map(r=>`<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.title)} ↗</a>`).join('');$('detail-reference').textContent=developmentReferences&&p.kind==='building'?'参考照片不覆盖全部立面；高度、坡度和未见细部仍有拟合。外包尺寸不等于建筑面积。':'';$('isolate').disabled=!['building','pier','heritage','gate','sport'].includes(p.kind);$('isolate').hidden=$('isolate').disabled;$('place-views').hidden=$('isolate').disabled;root.classList.add('catalog-hidden');if(innerWidth<=720&&innerHeight>560&&mode==='3d')setDetailCompact(true);if(focus)focusFeature(f);renderCatalog();drawPlan();Y.placeAddress?.change(selected);return selected;}
function closeDetail(){if($('detail').contains(document.activeElement))(mode==='3d'?canvas:$('catalog-toggle')).focus({preventScroll:true});setDetailCompact(false);selected=0;state.selected=0;$('detail').hidden=true;exitIsolate(false);renderCatalog();drawPlan();Y.placeAddress?.change();}
function fitRegion(name){browseCamera.cancel();orbit.fov=.8;const b=presets[name]||presets.campus;closeDetail();const cx=(b[0]+b[2])/2,cz=(b[1]+b[3])/2,w=b[2]-b[0],h=b[3]-b[1],aspect=innerWidth/innerHeight;planView.x=cx;planView.z=cz;const frame=mapFrame45();planView.w=Math.max(w*innerWidth/frame.w,h*innerWidth/frame.h)*1.07;orbit.target=[cx,Y.CampusTerrain?.height(cx,cz)||0,cz];orbit.elevation=1.13;orbit.yaw=0;
// Fit the full precinct box in perspective, leaving room for floating islands.
const se=Math.sin(orbit.elevation),ce=Math.cos(orbit.elevation),tan=Math.tan(.4),safeX=innerWidth<=720?.84:root.classList.contains('catalog-hidden')?.90:.72,safeY=innerWidth<=720?.76:.84;
const maxHeight=Math.max(0,...D.features.filter(f=>{const p=f.properties;return p.centre[0]>=b[0]&&p.centre[0]<=b[2]&&p.centre[1]>=b[1]&&p.centre[1]<=b[3]}).map(f=>f.properties.height||0));
orbit.distance=Math.max(100,...[-w/2,w/2].flatMap(x=>[-h/2,h/2].flatMap(z=>[0,maxHeight].map(y=>Math.max(y*se+z*ce+Math.abs(x)/(tan*aspect*safeX),y*se+z*ce+Math.abs(y*ce-z*se)/(tan*safeY))))));finishPanelOffset();drawPlan();if(engine)engine.shadowDirty=true;}
function renderReferenceGallery(p){const boxRoot=$('reference-gallery');boxRoot.hidden=!developmentReferences;if(!developmentReferences){boxRoot.replaceChildren();return;}const media=YY.REFERENCE_GALLERY, stored=media?.places[String(p.pickId)]||[];
 const captions=p.referencePhotoCaptions;
 const photos=captions?stored.map(photo=>captions[photo.url]?{...photo,...captions[photo.url]}:photo):stored;
 const box=boxRoot;
 box.innerHTML=photos.length?'<h3>外观参照</h3><div class="reference-strip">'+photos.map((r,i)=>`<button class="reference-thumb" data-photo="${i}" aria-label="查看参考照片：${esc(r.title)}"><img loading="lazy" decoding="async" src="${media.images[r.key]}" alt="${esc(r.title)}"><span>${esc(r.title)}</span></button>`).join('')+'</div>':'';box.querySelectorAll('[data-photo]').forEach(button=>button.onclick=()=>{const r=photos[+button.dataset.photo];$('photo-title').textContent=r.title;$('photo-large').src=media.images[r.key];$('photo-large').alt=r.title;$('photo-caption').textContent=[r.direction,'历史参考照片，未据此认定所有立面现状。'].filter(Boolean).join(' · ');$('photo-source').href=r.url;$('photo-viewer').showModal()});}
function frontObservation46(f,key='frontObservation46'){
 const q=f.properties[key],finiteArray=(a,n)=>Array.isArray(a)&&a.length===n&&Array.from(a).every(Number.isFinite);
 if(!q||!finiteArray(q.target,3)||!finiteArray(q.bounds,6)||!Number.isFinite(q.yaw)||!Number.isFinite(q.elevation)||q.elevation<=0||q.elevation>=Math.PI/2)return null;
 for(let i=0;i<3;i++)if(q.bounds[i]>=q.bounds[i+3]||q.target[i]<q.bounds[i]||q.target[i]>q.bounds[i+3])return null;
 return q;
}
// For these five buildings, named side/back views share the validated front pose basis.
// Explicit per-direction observations retain priority. This makes no visibility claim.
function directionObservation321(f,key,offset){
 const explicit=frontObservation46(f,key);if(explicit)return explicit;
 if((offset!==Math.PI/2&&offset!==Math.PI)||!['way/1031892011','way/1031892012','way/1031892013','way/1031892015','way/1122569396'].includes(f.properties.id))return null;
 const front=frontObservation46(f);return front?{...front,target:[...front.target],bounds:[...front.bounds],yaw:front.yaw+offset}:null;
}
function architectureViewImmediate(roof=false,offset=0){if(!selected)return;const f=by.get(selected);focusFeatureImmediate(f);const observationKey=offset===0?'frontObservation46':offset===Math.PI?'backObservation46':offset===Math.PI/2?'sideObservation46':null,observation=!roof&&!state.isolate&&observationKey?directionObservation321(f,observationKey,offset):null;if(observation){orbit.target=[...observation.target];orbit.target[1]+=Y.CampusTerrain?.objectHeight(f.properties.pickId,...point(f))||0;orbit.elevation=observation.elevation;orbit.yaw=observation.yaw;}else{orbit.elevation=roof?1.5:!state.isolate&&Number.isFinite(f.properties.frontElevation46)?f.properties.frontElevation46:!state.isolate&&f.properties.id===Y.Building019?.id?.55:.18;orbit.yaw=roof?0:frontAngle(f)+offset;}fitArchitectureView(f,observation?.bounds);}
// Fit all envelope corners in the visible space around the existing off-centre camera.
function architectureDistance46(box,target,yaw,elevation,aspect,safeX,safeY){
 const sy=Math.sin(yaw),cy=Math.cos(yaw),se=Math.sin(elevation),ce=Math.cos(elevation),tan=Math.tan(.4);
 let distance=5;
 for(const x of [box[0],box[3]])for(const y of [box[1],box[4]])for(const z of [box[2],box[5]]){
  const dx=x-target[0],dy=y-target[1],dz=z-target[2],across=dx*cy-dz*sy,along=dx*sy+dz*cy,up=dy*ce-along*se,depth=dy*se+along*ce;
  distance=Math.max(distance,depth+Math.abs(across)/(tan*aspect*safeX),depth+Math.abs(up)/(tan*safeY));
 }
 return distance*1.08;
}
function fitArchitectureView(f,observationBounds){
 const p=f.properties,b=bounds(f),c=point(f),ground=(Y.Landscape42?.elevation(...c)||0)+(Y.CampusTerrain?.objectHeight(f.properties.pickId,...point(f))||0),extent=p.displayRadius||0;
 // Optional rendered extent is already in world coordinates; source bounds stay intact.
 const display=p.displayBounds46,validDisplay=Array.isArray(display)&&display.length===6&&Array.from(display).every(Number.isFinite)&&[0,1,2].every(i=>display[i]<display[i+3]);
 const framingBounds=observationBounds||(validDisplay?display:null);
 const box=framingBounds?framingBounds.map((v,i)=>v+((i===1||i===4)?(Y.CampusTerrain?.objectHeight(f.properties.pickId,...point(f))||0):0)):[b[0],ground,b[1],b[2],ground+(p.height||0),b[3]];
 // Point-mapped gates and monuments have no polygon; retain their declared model extent.
 if(!framingBounds&&b[2]-b[0]<.01&&b[3]-b[1]<.01&&extent){box[0]=c[0]-extent/2;box[3]=c[0]+extent/2;box[2]=c[1]-extent/2;box[5]=c[1]+extent/2;}
 const mobile=innerWidth<=720&&innerHeight>560,cam=panelLayoutOffset(),cx=innerWidth*(1-(cam.offsetX||0))/2,cy=innerHeight*(1-(cam.offsetY||0))/2;
 const panel=$('detail').getBoundingClientRect(),top=(document.querySelector('.hud-top,.topbar')?.getBoundingClientRect?.().bottom||60)+12;
 const right=!mobile&&!$('detail').hidden?panel.left-16:innerWidth-16,bottom=mobile&&!$('detail').hidden?panel.top-12:innerHeight-60;
 const safeX=Math.max(.10,Math.min(cx-16,right-cx)*2/innerWidth),safeY=Math.max(.10,Math.min(cy-top,bottom-cy)*2/innerHeight);
 orbit.distance=architectureDistance46(box,orbit.target,orbit.yaw,orbit.elevation,innerWidth/innerHeight,safeX,safeY);
}
let scenicLabels=false,labelsChosen=false;
function syncDefaultLabels(){
 if(labelsChosen)return;
 state.labels=mode!=='3d'||!scenicLabels;
 $('show-labels').checked=state.labels;
}
function bankView(eye,target,fov){
 const dx=eye[0]-target[0],dy=eye[1]-target[1],dz=eye[2]-target[2],span=Math.hypot(dx,dz);
 return {target,distance:Math.hypot(span,dy),elevation:Math.atan2(dy,span),yaw:Math.atan2(dx,dz),fov};
}
const scenicViews={
 // On the mapped north-bank path, looking over the water toward Boya Pagoda.
 lake:bankView([-4.0,2.05,-253.84],[144,9,-72],.50),
 hills:{target:[-65,15,-173],distance:265,elevation:.09,yaw:1.07},
 gate:{target:[-461,4.1,-142],distance:29,elevation:.09,yaw:-1.95},
 garden:{target:[-171,3,156],distance:88,elevation:.18,yaw:-2.57}
};
function openScenicView(name,initial=false){
 if(name==='campus'){changeMode('3d');fitRegion('campus');scenicLabels=false;syncDefaultLabels();return;}
 let view=scenicViews[name];
 if(view&&Y.CampusTerrain?.ready){
  if(name==='lake'){
   const eye=[-4.0,2.05+Y.CampusTerrain.height(-4.0,-253.84),-253.84];
   view=bankView(eye,[144,9+Y.CampusTerrain.objectHeight(96,144,-72),-72],.50);
  }else{
   const [x,y,z]=view.target;view={...view,target:[x,y+Y.CampusTerrain.height(x,z),z]};
  }
 }
 if(!view)return;
 changeMode('3d');closeDetail();scenicLabels=true;syncDefaultLabels();
 const apply=()=>{
  Object.assign(orbit,{fov:.8},view,{target:[...view.target]});
  planView.x=view.target[0];planView.z=view.target[2];
  planView.w=2*view.distance*Math.tan(orbit.fov/2)*innerWidth/innerHeight;
 };
 if(initial){browseCamera.cancel();apply();if(engine)engine.shadowDirty=true;}else browseCamera.focus(apply);
 finishPanelOffset();
}
function daylightHours(season){
 const angle=Y.CampusSunset(season);
 const quarter=h=>Math.min(21,Math.max(5,Math.round(h*4)/4));
 return {morning:quarter(24.5-angle+.85),noon:12.25,sunset:quarter(angle-.46),dusk:quarter(angle+.42),night:21};
}
function syncLightControls(){
 const minute=Math.round(state.hour*60);
 const time=String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0');
 $('hour').value=String(state.hour);$('hour-value').textContent=time;
 $('toolbar-time').textContent=time;$('toolbar-time').dateTime=time;
 const hours=daylightHours(state.season);
 for(const button of document.querySelectorAll('[data-light]')){
  button.setAttribute('aria-pressed',String(hours[button.dataset.light]===state.hour));
 }
 // Adaptive Day/Night Glass: Xuan-Paper light mist by day, Obsidian smoked glass at sunset/dusk/night.
 const h=state.hour,dark=h<6.5||h>=17.75;
 if(root?.dataset)root.dataset.theme=dark?'dark':'light';
 const dot=h<6||h>=20?'#7b98cf':h>=18.75?'#9482c4':h>=17.25?'#e88b58':h<9.5?'#efc074':'#e6a642';
 root?.style?.setProperty?.('--sky-dot',dot);
}
function applyEnvironment(){
 const previousWeather=state.weather;
 state.hour=Number($('hour').value);state.season=Number($('season').value);state.weather=Number($('weather').value);
 syncLightControls();if(engine&&state.weather!==previousWeather)engine.shadowDirty=true;
}
const diningFrontAngles={
 46:{p:[-249.54643,548.17532],look:[-256.946,548.255]},
 128:{front:true,p:[-239.60653,484.60404],look:[-250.60286,484.88803]},
 133:{front:true,p:[167.72,442.89],look:[168.45,458.60]},
 181:{front:true,p:[-191.02937,607.59757],look:[-191.67,585.08]},
 196:{front:true,p:[-.68,287.55],look:[-.46,295.13]}
};
function frontAngle(f){
 const site=typeof diningFrontAngles==='undefined'?null:diningFrontAngles[f.properties.pickId];
 if(site?.front)return Math.atan2(site.p[0]-site.look[0],site.p[1]-site.look[1]);
 if(Number.isFinite(f.properties.frontAngle46))return f.properties.frontAngle46;if(Number.isFinite(f.properties.frontAngle44))return f.properties.frontAngle44;if(f.properties.id===Y.Building018?.id){const b=Y.Building018,e=b.entrance,p=b.world(e.u,e.v),q=b.world(e.u,e.v+1);return Math.atan2(q[0]-p[0],q[1]-p[1]);}if(f.properties.id===Y.Building019?.id){const b=Y.Building019,e=b.entrances[0],p=b.world(e.u,e.v),q=b.world(e.u-1,e.v);return Math.atan2(q[0]-p[0],q[1]-p[1]);}if(f.properties.id==='way/240832248')return Math.PI+.0467;if(f.properties.id==='way/445012606')return -Math.PI/2+.0467;if(f.properties.architecture?.strategy==='qiu')return Math.PI+.046732;if(f.properties.gate33)return f.properties.rotation||0;if(f.properties.heritage31)return f.properties.rotation||0;if(f.properties.architecture?.strategy==='teaching3')return Math.PI;if(f.properties.architecture?.strategy==='hall')return .879;return YY.ARCHIVE?.legacy[String(f.properties.legacyId)]?.r||0;}
function focusFeatureImmediate(f){orbit.fov=.8;const b=bounds(f),h=f.properties.height,aspect=innerWidth/innerHeight;planView.x=(b[0]+b[2])/2;planView.z=(b[1]+b[3])/2;planView.w=Math.max(110,b[2]-b[0]+65,(b[3]-b[1]+65)*aspect);orbit.target=[...point(f).slice(0,1),h*.42+((Y.Landscape42?.elevation(...point(f))||0)+(Y.CampusTerrain?.objectHeight(f.properties.pickId,...point(f))||0)),point(f)[1]];const radius=f.properties.displayRadius||Math.max(b[2]-b[0],b[3]-b[1]);orbit.distance=Math.max(f.properties.kind==='heritage'?5:32,radius*2.05,h*2.7)*(innerWidth<=720?2.3:1);orbit.elevation=.62;orbit.yaw=frontAngle(f)-.48;
 const facade=f.properties.focusObservation46&&frontObservation46(f,'focusObservation46');
 if(facade){
  orbit.target=[...facade.target];orbit.target[1]+=Y.CampusTerrain?.objectHeight(f.properties.pickId,...point(f))||0;
  orbit.elevation=facade.elevation;orbit.yaw=facade.yaw;fitArchitectureView(f,facade.bounds);
 }
 drawPlan();}
function changeMode(next){browseCamera.cancel();finishPanelOffset();if(Y.ASSETS.externalMaps&&Y.ASSETS.mapLinks[next]){window.open(Y.ASSETS.mapLinks[next],'_blank','noopener');return;}if(next===mode)return;setDetailCompact(false);if(state.isolate)exitIsolate(true);if(mode==='3d'){planView.x=orbit.target[0];planView.z=orbit.target[2];planView.w=Math.max(70,orbit.distance*2*Math.tan((orbit.fov??.8)/2)*innerWidth/innerHeight);}else if(next==='3d'){orbit.fov=.8;orbit.elevation=Math.max(.18,orbit.elevation);orbit.target=[planView.x,Y.CampusTerrain?.height(planView.x,planView.z)||0,planView.z];orbit.distance=planView.w/(2*Math.tan(.4)*innerWidth/innerHeight);}
 mode=next;syncDefaultLabels();canvas.hidden=mode!=='3d';svg.toggleAttribute('hidden',mode==='3d');$('labels').hidden=mode!=='3d';$('map-options').hidden=mode==='3d';const ps=$('plan-scale');if(ps)ps.hidden=mode==='3d';const lm=$('mobile-layer-menu');if(lm)lm.hidden=true;const ml=$('mobile-layers');if(ml)ml.setAttribute('aria-expanded','false');planView.hideOverlay=false;$('overlay').checked=mode==='plan';$('raw-overlay').checked=false;document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));const hint=$('more-hint');if(hint)hint.textContent=mode==='3d'?'左键旋转 · 右键平移 · 滚轮缩放':'左键平移 · 滚轮缩放 · 点选查看';credit();drawPlan();}
function credit(){const mc=$('map-credit');if(mc)mc.innerHTML=mode==='satellite'?'影像 © Esri / Vantor':'数据 © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OSM</a> · <a href="https://github.com/sldyns/PKU-3D/blob/main/DATA_LICENSE.md" target="_blank" rel="noopener">ODbL</a>';const cc=$('corner-credit-text');if(cc)cc.textContent=mode==='satellite'?'© Esri / Earthstar':'© OSM · ODbL';}
function isolate(){browseCamera.cancel();finishPanelOffset();setDetailCompact(false);if(!selected)return;if(mode!=='3d')changeMode('3d');if(state.isolate)return exitIsolate(true);isolationBackup={...orbit,target:[...orbit.target]};state.isolate=selected;$('isolation-banner').hidden=false;$('isolate').textContent='返回校园';focusFeatureImmediate(by.get(selected));engine.shadowDirty=true;}
function exitIsolate(restore=true){const wasIsolated=!!state.isolate;browseCamera.cancel();setDetailCompact(false);if($('isolation-banner').contains(document.activeElement)){const detail=$('detail');if(!detail.hidden)detail.scrollTop=0;(!detail.hidden?$('detail-title'):mode==='3d'?canvas:$('catalog-toggle')).focus({preventScroll:true});}state.isolate=0;$('isolation-banner').hidden=true;$('isolate').textContent='单体欣赏';if(restore&&isolationBackup)Object.assign(orbit,isolationBackup,{target:[...isolationBackup.target]});if(engine&&wasIsolated)engine.shadowDirty=true;}
function camera(){const ce=Math.cos(orbit.elevation),d=orbit.distance;
 const eye=[orbit.target[0]+Math.sin(orbit.yaw)*ce*d,orbit.target[1]+Math.sin(orbit.elevation)*d,orbit.target[2]+Math.cos(orbit.yaw)*ce*d];
 if(orbit.elevation<.025&&!state.isolate)eye[1]=Math.max(eye[1],1.68+((Y.Landscape42?.elevation(eye[0],eye[2])||0)+(Y.CampusTerrain?.height(eye[0],eye[2])||0)));
 return{eye,target:[...orbit.target],fov:orbit.fov??.80,offsetX:panelOffset.offsetX,offsetY:panelOffset.offsetY};}
function el(tag){return document.createElementNS(NS,tag);}
const planPaths=new WeakMap();
function path(g){if(planPaths.has(g))return planPaths.get(g);const line=(r,close)=>r.map((p,i)=>(i?'L':'M')+p.join(',')).join(' ')+(close?'Z':'');const result=g.type==='LineString'?line(g.coordinates,false):F.polygons(g).flatMap(pg=>pg.map(r=>line(r,true))).join(' ');planPaths.set(g,result);return result;}
function mapFrame45(){const mobile=innerWidth<=720,catalog=!root.classList.contains('catalog-hidden'),left=(!mobile&&catalog?$('catalog').getBoundingClientRect().right+14:16),right=innerWidth-(mobile?16:74),top=(document.querySelector('.hud-top')?.getBoundingClientRect?.().bottom||58)+14,bottom=Math.max(top+120,innerHeight-24);return{x:(left+right)/2,y:(top+bottom)/2,w:Math.max(120,right-left),h:Math.max(120,bottom-top)}}
function planBox(){const h=planView.w*innerHeight/innerWidth,f=mapFrame45();return[planView.x-planView.w*f.x/innerWidth,planView.z-planView.w*f.y/innerWidth,planView.w,h]}
let planQueued=false,plainMapMode=null;
const planDrawing=new Y.PlanDrawing(svg,el);
function drawPlan(){if(mode==='3d'||planQueued)return;planQueued=true;requestAnimationFrame(()=>{planQueued=false;drawPlanNow();});}
function drawPlanNow(){Y.Dorm45Basement338?.hide();if(mode==='3d')return;const v=planBox(),m=planView.w/innerWidth;svg.setAttribute('viewBox',v.join(' '));const publicMap=mode==='satellite'||mode==='standard',plainMap=publicMap&&!$('overlay').checked&&!$('raw-overlay').checked;if(plainMap&&plainMapMode===mode)return;plainMapMode=plainMap?mode:null;const paint=planDrawing;paint.begin();if(publicMap){for(const a of D.peripheryImagery||[]){const r=a.rect;paint.mark('image-'+a.id,'image',{href:Y.ASSETS.periphery[a.id][mode],x:r[0],y:r[1],width:r[2],height:r[3],preserveAspectRatio:'none'});}let r=D.imagery.rect;paint.mark('image-base','image',{href:Y.ASSETS[mode],x:r[0],y:r[1],width:r[2],height:r[3],preserveAspectRatio:'none'});}const show=$('overlay').checked||mode==='plan'&&!planView.hideOverlay;
 if(show){
  const fills={boundary:'#dce4d5',landscape:'#b4c79d',precinct:'#d7ddbf',water:'#83b5bd',sport:'#acc79f',road:'none',building:'#d4c9b7',pier:'#bba78c',gate:'#a36d50',heritage:'#ba885d'};
  const layers=new Map(Object.keys(fills).map(kind=>[kind,[]]));
  for(const feature of D.features){
   const p=feature.properties,b=p.modelPlanBounds||p.bounds;
   if(p.kind==='precinct'&&!p.precinctOutline)continue;
   if(!p.supersededBy43&&b[2]>=v[0]&&b[0]<=v[0]+v[2]&&b[3]>=v[1]&&b[1]<=v[1]+v[3])layers.get(p.kind)?.push(feature);
  }
  for(const [kind,features] of layers)for(const {properties:p,geometry} of features){
   const g=p.modelPlan||geometry;
   const active=p.pickId===selected,id='place-'+p.pickId;
   const stroke=active?'#934529':publicMap?(p.reviewed?'#ffcf8b':'#e6e7c0'):({road:'#d6cdbd',water:'#6698a0',building:'#9e907d'}[kind]||'#a8b59d');
   const fill=publicMap||kind==='road'?'none':active?'#edc396':fills[kind];
   const passive=kind==='road'&&!p.landmarkCrossing;
   const identification=passive?{'pointer-events':'none'}:{'data-id':p.pickId};
   const title=passive?null:p.label;
   if(g.type==='Point')paint.mark(id,'circle',{cx:g.coordinates[0],cy:g.coordinates[1],r:3*m,fill:active?'#934529':'#956e49',...identification},null,title);
   else paint.mark(id,'path',{d:path(g),fill,stroke,'fill-rule':'evenodd','stroke-width':kind==='road'?(publicMap?m*.8:Math.max(m*.6,p.modelPlanWidth||p.width)):m*(active?2.2:.9),'stroke-linejoin':'round',...identification},null,title);
  }
 }
 if(show)for(const [i,s] of promenades.entries()){
  if(publicMap||m>1.25)continue;
  paint.mark('teaching-walk-'+i,'path',{d:path(s.geometry),fill:'none',stroke:'#a84f41','stroke-width':Math.max(1.56,m*.9),'stroke-linejoin':'round','pointer-events':'none'});
 }
 let annotation=0;Y.Dorm45Basement338?.drawPlan({el:(tag,attrs)=>paint.mark('annotation-'+annotation++,tag,attrs),selected,state,show,metresPerPixel:m});
 if($('raw-overlay').checked)for(const f of D.rawFeatures)if(['building','sport'].includes(f.properties.kind))paint.mark(f.geometry,'path',{d:path(f.geometry),fill:'none',stroke:'#ce7455','stroke-width':m,'stroke-dasharray':`${4*m} ${3*m}`,'pointer-events':'none'});
 if(show&&state.labels){
  const occupied=[],panels=labelPanels();
  for(const f of labelCandidates()){
   const p=f.properties,[x,z]=p.labelPoint||p.centre;if(x<v[0]||x>v[0]+v[2]||z<v[1]||z>v[1]+v[3])continue;
   const screen=[(x-v[0])/m,(z-v[1])/m],width=Math.min(170,p.label.length*11);
   if(blocked(screen,width,20,occupied,panels))continue;
   occupied.push([screen[0]-p.label.length*5,screen[1]-10,width,20]);
   paint.mark('label-'+p.pickId,'text',{x,y:z,'font-size':11*m,'text-anchor':'middle','dominant-baseline':'middle',fill:'#294941',stroke:'#f5f5e9','stroke-width':3*m,'paint-order':'stroke','stroke-linejoin':'round','pointer-events':'none'},p.label);
   if(occupied.length>=22)break;
  }
 }
 paint.end();if(typeof updatePlanScale==='function')updatePlanScale(m);if(typeof syncCompass==='function')syncCompass();
}

function labelCandidates(featuredOnly=false){
 const ranks=labelCandidates.source===featured&&labelCandidates.ranks?labelCandidates.ranks:(labelCandidates.source=featured,labelCandidates.ranks=new Map(featured.map((id,i)=>[id,i+2])));
 const groups=Array.from({length:featured.length+3},()=>[]);
 const distant=(mode==='3d'?orbit.distance:planView.w)>650;
 for(const f of selectable){
  const p=f.properties,isSelected=p.pickId===selected;
  if(!(p.name||p.displayName||p.landmarkCrossing)||(p.precinct32&&!isSelected&&!distant))continue;
  const rank=isSelected?0:p.name==='未名湖'?1:ranks.get(p.id);
  if(rank!==undefined)groups[rank].push(f);
  else if(!featuredOnly)groups[groups.length-1].push(f);
 }
 return groups.flat();
}

// A visible label must satisfy all four side planes at the very same height.
// Combine planes with opposite height coefficients to test the whole vertical
// line above a place. A rejected line cannot project into the viewport at any
// terrain elevation. Retained points still use the normal exact projection.
function labelFootprint(m){
 if(!m)return null;
 const planes=[],sides=[];
 for(const axis of [0,1])for(const sign of [-1,1]){
  sides.push([m[3]+sign*m[axis],m[7]+sign*m[4+axis],m[11]+sign*m[8+axis],m[15]+sign*m[12+axis]]);
 }
 function add(x,z,c){
  const length=Math.hypot(x,z);
  if(length>1e-8)planes.push([x/length,z/length,c/length]);
 }
 for(let i=0;i<sides.length;i++){
  const a=sides[i];
  if(a[1]===0)add(a[0],a[2],a[3]);
  for(let j=i+1;j<sides.length;j++){
   const b=sides[j];if(a[1]*b[1]>=0)continue;
   const u=Math.abs(b[1]),v=Math.abs(a[1]);
   add(a[0]*u+b[0]*v,a[2]*u+b[2]*v,a[3]*u+b[3]*v);
  }
 }
 if(!planes.length)return null;
 return point=>{
  for(const [x,z,c] of planes)if(x*point[0]+z*point[1]+c<-.001)return false;
  return true;
 };
}
let visibleLabelIds=new Set(),cachedLabelPanels=null;
function labelPanels(){
 const rectangles=[];
 for(const id of ['catalog','detail','environment','more-menu','scene-views']){
  const panel=$(id);
  if(panel&&!panel.hidden&&(id!=='catalog'||!root.classList.contains('catalog-hidden'))){
   const r=panel.getBoundingClientRect?.();if(r&&r.right>r.left&&r.bottom>r.top)rectangles.push(r);
  }
 }
 cachedLabelPanels=rectangles;
 return rectangles;
}
function blocked(q,w,h,occupied,panels){
 if(q[0]<w/2+12||q[0]>innerWidth-w/2-12||q[1]<86||q[1]>innerHeight-82)return true;
 for(const r of panels)if(q[0]+w/2+6>r.left&&q[0]-w/2-6<r.right&&q[1]+h/2+6>r.top&&q[1]-h/2-6<r.bottom)return true;
 return occupied.some(r=>q[0]+w/2>r[0]-10&&q[0]-w/2<r[0]+r[2]+10&&q[1]+h/2>r[1]-9&&q[1]-h/2<r[1]+r[3]+9);
}
let labelNodes=new Map();
function drawLabels(){
 if(!ready||mode!=='3d'){Y.Dorm45Basement338?.hide();return;}
 if(!state.labels){
  if(visibleLabelIds){
   Y.Dorm45Basement338?.hide();
   for(const id of visibleLabelIds){const n=labelNodes.get(id);if(!n.hidden)n.hidden=true;}
   visibleLabelIds=null;
  }
  return;
 }
 Y.Dorm45Basement338?.hide();
 Y.Dorm45Basement338?.draw3D({engine:{project:p=>engine.project([p[0],p[1]+(Y.CampusTerrain?.objectHeight(139,p[0],p[2])||0),p[2]])},state,selected,ready,mode,container:$('labels'),viewport:{width:innerWidth,height:innerHeight}});
 const occupied=engine.people?.labelBoxes()||[],chosen=[],towerSils=[],panels=(state.interacting&&cachedLabelPanels)||labelPanels();
 const camEye=engine.camera?.eye;
 const addTowerSil=(sp)=>{
  if(!sp||!(sp.height>=24)||!(orbit.distance<320)||state.isolate)return;
  const sa=sp.labelPoint||sp.centre,[sx,sz]=sa;
  const sy0=(Y.Landscape42?.elevation(sx,sz)||0)+(Y.CampusTerrain?.objectHeight(sp.pickId,sx,sz)||0);
  const qb=engine.project([sx,sy0,sz],innerWidth,innerHeight),qt=engine.project([sx,sy0+(sp.labelHeight??sp.height+4),sz],innerWidth,innerHeight);
  if(qb.visible&&qt.visible&&qb.y>qt.y+24){
   const dist=camEye?Math.hypot(sx-camEye[0],sz-camEye[2]):orbit.distance;
   towerSils.push({id:sp.pickId,x0:Math.min(qb.x,qt.x)-38,x1:Math.max(qb.x,qt.x)+38,y0:qt.y-16,y1:qb.y+8,dist});
  }
 };
 if(selected&&!state.isolate&&typeof by!=='undefined')addTowerSil(by.get(selected)?.properties);
 const withinView=orbit.distance<=1500?labelFootprint(engine.vp):null;
 for(const f of labelCandidates(orbit.distance>1500)){
  const p=f.properties;
  if(state.isolate&&p.pickId!==state.isolate)continue;
  const anchor=p.labelPoint||p.centre,[x,z]=anchor;
  if(selected&&orbit.distance<180&&p.pickId!==selected&&Math.hypot(x-orbit.target[0],z-orbit.target[2])>100)continue;
  if(withinView&&!withinView(anchor))continue;
  const y=(p.labelHeight??p.height+4)+(Y.Landscape42?.elevation(x,z)||0)+(Y.CampusTerrain?.objectHeight(p.pickId,x,z)||0);
  const q=engine.project([x,y,z],innerWidth,innerHeight),w=Math.min(205,p.label.length*10+14),h=22;
  if(!q.visible||blocked([q.x,q.y],w,h,occupied,panels))continue;
  if(towerSils.length&&!(p.height>=24)&&towerSils.some(s=>s.id!==p.pickId&&q.x+w/2>s.x0&&q.x-w/2<s.x1&&q.y+h/2>s.y0&&q.y-h/2<s.y1&&(camEye?Math.hypot(x-camEye[0],z-camEye[2]):Infinity)>s.dist-6))continue;
  occupied.push([q.x-w/2,q.y-h/2,w,h]);chosen.push({p,q});
  if(p.height>=24&&!towerSils.some(s=>s.id===p.pickId))addTowerSil(p);
  if(occupied.length>=(innerWidth<=650?8:18))break;
 }
 const chosenIds=new Set(chosen.map(({p})=>p.pickId));
 if(visibleLabelIds)for(const id of visibleLabelIds)if(!chosenIds.has(id)){const n=labelNodes.get(id);if(!n.hidden)n.hidden=true;}
 visibleLabelIds=chosenIds;
 for(const {p,q} of chosen){
  let n=labelNodes.get(p.pickId);
  if(!n){
   n=document.createElement('button');n.className='world-label';n.textContent=p.label;n.setAttribute('aria-label','查看'+p.label);
   n.onclick=()=>select(p.pickId,true);$('labels').append(n);labelNodes.set(p.pickId,n);
  }
  if(n.hidden)n.hidden=false;
  const left=q.x+'px',top=q.y+'px',current=String(p.pickId===selected);
  if(n.style.left!==left)n.style.left=left;
  if(n.style.top!==top)n.style.top=top;
  if(n.getAttribute('aria-current')!==current)n.setAttribute('aria-current',current);
 }
}
function zoom(f,smooth=true){finishPanelOffset();if(mode==='3d'){if(smooth)browseCamera.zoom(f);else{browseCamera.cancel();orbit.distance=Math.max(3,Math.min(10000,orbit.distance*f));}}else{planView.w=Math.max(55,Math.min(6500,planView.w*f));drawPlan();}}
const pointers=new Map();
const orbitInertia={vyaw:0,velev:0,vx:0,vz:0,lastAt:0};
let lastMoveEventAt=0,pendingWheelDelta=0;
function clearOrbitInertia(){orbitInertia.vyaw=0;orbitInertia.velev=0;orbitInertia.vx=0;orbitInertia.vz=0;orbitInertia.lastAt=0;}
function orbitMinElevation(){return Math.min(.18,Math.asin(M.clamp((1.68-orbit.target[1])/orbit.distance,-1,1)));}
const touchPan=$('touch-pan');
root.classList.toggle('touch-capable',navigator.maxTouchPoints>0);
function touchBrowseLabel(){
 const drag=touchPan.getAttribute('aria-pressed')==='true'?'单指平移':'单指旋转';
 return '燕园三维校园，'+drag+'，双指拖动平移，捏合缩放。鼠标左键旋转，右键平移，点击地点查看。';
}
touchPan.onclick=()=>{
 const enabled=touchPan.getAttribute('aria-pressed')!=='true';
 touchPan.setAttribute('aria-pressed',String(enabled));canvas.setAttribute('aria-label',touchBrowseLabel());
};
function touchOffset(x,y,size,frame){
 if(frame)return [(x-frame.x)*size/innerWidth,0,(y-frame.y)*size/innerWidth];
 // Project the contact into the orbit frame, including the shift for the place card.
 const focal=Math.tan(orbit.fov/2),u=(2*x/innerWidth-1+panelOffset.offsetX)*focal*innerWidth/innerHeight;
 const v=(1-2*y/innerHeight-panelOffset.offsetY)*focal;
 const sin=Math.sin(orbit.elevation),cos=Math.cos(orbit.elevation),c=Math.cos(orbit.yaw),s=Math.sin(orbit.yaw);
 let across,along,up=0;
 if(state.isolate){
  // A single building can also be dragged vertically for inspection.
  across=u*size;along=-v*sin*size;up=v*cos*size;
 }else{
  // Intersect the horizontal plane through the orbit target. Limit the
  // leverage of near-horizontal rays, especially above the horizon.
  const depth=size/Math.max(.40,sin-v*cos);
  across=u*Math.max(.40,sin)*depth;along=-v*depth;
 }
 return [across*c+along*s,up,-across*s+along*c];
}
function rebaseGesture(moved){
 const [a,b]=pointers.values();
 gesture={x:a.x,y:a.y,startX:a.x,startY:a.y,moved,pan:a.pan,touch:a.touch};
 if(!state.firstPerson&&(b||a.touch&&(mode!=='3d'||a.pan))){
  const x=b?(a.x+b.x)/2:a.x,y=b?(a.y+b.y)/2:a.y;
  const frame=mode==='3d'?null:mapFrame45(),size=frame?planView.w:orbit.distance;
  const target=frame?[planView.x,0,planView.z]:orbit.target;
  const offset=touchOffset(x,y,size,frame);
  gesture.map={frame,size,span:b?Math.max(8,Math.hypot(b.x-a.x,b.y-a.y)):0,anchor:target.map((v,i)=>v+offset[i])};
 }
}
function moveTouchMap(){
 // Use the original pair, not the last pointer event. Browsers deliver a
 // moving pair one finger at a time, including at zoom limits.
 const [a,b]=pointers.values(),{frame,size,span,anchor}=gesture.map;
 const next=b?M.clamp(size*span/Math.max(8,Math.hypot(b.x-a.x,b.y-a.y)),frame?55:3,frame?6500:10000):size;
 const offset=touchOffset(b?(a.x+b.x)/2:a.x,b?(a.y+b.y)/2:a.y,next,frame);
 if(frame){
  planView.w=next;planView.x=anchor[0]-offset[0];planView.z=anchor[2]-offset[2];drawPlan();
 }else{
  orbit.distance=next;
  for(let i=0;i<3;i++)orbit.target[i]=anchor[i]-offset[i];
 }
}
let dragFadeTimer=0;
function closeFloatingPopovers(){
 const more=$('more-menu');if(more)more.hidden=true;
 const moreBtn=$('more-open');if(moreBtn)moreBtn.setAttribute('aria-expanded','false');
 const lm=$('mobile-layer-menu');if(lm)lm.hidden=true;
 const ml=$('mobile-layers');if(ml)ml.setAttribute('aria-expanded','false');
 const sm=$('map-sources');if(sm?.open)sm.open=false;
}
function setInteracting(on){
 state.interacting=!!on;
 if(root?.dataset){if(on)root.dataset.interacting='true';else delete root.dataset.interacting;}
}
function pointerDown(e){
 if(e.button>2)return;
 if(typeof stopScenicTour==='function')stopScenicTour();
 clearOrbitInertia();pendingWheelDelta=0;
 browseCamera.cancel();finishPanelOffset();
 closeFloatingPopovers();
 const touch=e.pointerType==='touch';
 const pan=touch?touchPan.getAttribute('aria-pressed')==='true':e.button===2||e.shiftKey;
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,touch,pan});
 e.currentTarget.setPointerCapture(e.pointerId);
 rebaseGesture(pointers.size>1);root.classList.add('dragging');
}
function pointerMove(e){
 const p=pointers.get(e.pointerId);
 if(!p||!gesture)return;
 p.x=e.clientX;p.y=e.clientY;
 if(pointers.size>2)return;
 if(!gesture.moved){
  gesture.moved=Math.hypot(p.x-gesture.startX,p.y-gesture.startY)>5;
  if(gesture.touch&&!gesture.moved)return;
 }
 if(mode==='3d'&&gesture.moved){
  setInteracting(true);
  if(!dragFadeTimer&&typeof setTimeout==='function')dragFadeTimer=setTimeout(()=>{if(gesture?.moved)root.classList.add('dragging-fade');},220);
 }
 const dx=p.x-gesture.x,dy=p.y-gesture.y;
 const now=typeof performance==='object'?performance.now():Date.now();
 const dt=lastMoveEventAt?Math.min(.1,Math.max(.004,(now-lastMoveEventAt)/1000)):0;
 lastMoveEventAt=now;
 if(gesture.map)moveTouchMap();
 else if(mode!=='3d'){
  const m=planView.w/innerWidth;planView.x-=dx*m;planView.z-=dy*m;drawPlan();
 }else if(gesture.pan){
  const m=orbit.distance*.0008,c=Math.cos(orbit.yaw),s=Math.sin(orbit.yaw);
  const pdx=-(dx*c+dy*s)*m,pdz=-(-dx*s+dy*c)*m;
  orbit.target[0]+=pdx;orbit.target[2]+=pdz;
  if(dt>0&&!(typeof browseMotion==='object'&&browseMotion.matches)){
   const alpha=1-Math.exp(-dt/.045);
   orbitInertia.vx=(orbitInertia.vx||0)*(1-alpha)+(pdx/dt)*alpha;
   orbitInertia.vz=(orbitInertia.vz||0)*(1-alpha)+(pdz/dt)*alpha;
   orbitInertia.vyaw=0;orbitInertia.velev=0;orbitInertia.lastAt=now;
  }
 }else{
  orbit.yaw-=dx*.006;orbit.elevation=M.clamp(orbit.elevation+dy*.005,orbitMinElevation(),1.56);
  if(dt>0&&!(typeof browseMotion==='object'&&browseMotion.matches)){
   const alpha=1-Math.exp(-dt/.045),vy=-dx*.006/dt,ve=dy*.005/dt;
   orbitInertia.vyaw=orbitInertia.vyaw*(1-alpha)+vy*alpha;
   orbitInertia.velev=orbitInertia.velev*(1-alpha)+ve*alpha;
   orbitInertia.vx=0;orbitInertia.vz=0;orbitInertia.lastAt=now;
  }
 }
 gesture.x=p.x;gesture.y=p.y;
}
function planPlaceAt(q,metresPerPixel){
 // The span shares its footprint with the water or garden polygon below.
 let nearest=null,best=Infinity;
 for(const f of planCrossings){
  const line=f.geometry.coordinates,radius=Math.max((f.properties.width||0)/2,Math.min(5,metresPerPixel*3));
  for(let i=1;i<line.length;i++){
   const d=F.distSegment(q,line[i-1],line[i]);
   if(d<=radius&&d<best){best=d;nearest=f;}
  }
 }
 return nearest||planPickOrder.find(f=>f.geometry.type==='Point'?Math.hypot(q[0]-point(f)[0],q[1]-point(f)[1])<5:F.inside(q,f.properties.modelPlan||f.geometry));
}
function pointerUp(e){
 if(!pointers.has(e.pointerId))return;
 const wasOrbit=mode==='3d'&&gesture?.moved&&!gesture.pan&&!gesture.map&&pointers.size===1;
 const wasPan=mode==='3d'&&gesture?.moved&&gesture.pan&&!gesture.map&&pointers.size===1;
 const now=typeof performance==='object'?performance.now():Date.now();
 const click=e.type==='pointerup'&&e.button===0&&!gesture.moved&&pointers.size===1&&
  Math.hypot(e.clientX-gesture.startX,e.clientY-gesture.startY)<=5;
 pointers.delete(e.pointerId);
 if(pointers.size){clearOrbitInertia();rebaseGesture(true);}
 else{
  gesture=null;setInteracting(false);if(dragFadeTimer&&typeof clearTimeout==='function')clearTimeout(dragFadeTimer);dragFadeTimer=0;root.classList.remove('dragging','dragging-fade');
  if((!wasOrbit&&!wasPan)||(typeof browseMotion==='object'&&browseMotion.matches)||now-lastMoveEventAt>75){clearOrbitInertia();}
  else if(wasOrbit){orbitInertia.vyaw=M.clamp(orbitInertia.vyaw,-4.5,4.5);orbitInertia.velev=M.clamp(orbitInertia.velev,-2.5,2.5);orbitInertia.vx=0;orbitInertia.vz=0;}
  else{const cap=Math.max(40,orbit.distance*2.4);orbitInertia.vx=M.clamp(orbitInertia.vx||0,-cap,cap);orbitInertia.vz=M.clamp(orbitInertia.vz||0,-cap,cap);orbitInertia.vyaw=0;orbitInertia.velev=0;}
 }
 if(!click||!ready)return;
 if(mode==='3d'){
  const id=engine.pick(e.clientX,e.clientY);
  if(by.has(id))select(id,false);
  else{root.classList.add('catalog-hidden');$('environment').hidden=true;closeFloatingPopovers();}
 }else{
  const v=planBox(),q=[v[0]+e.clientX/innerWidth*v[2],v[1]+e.clientY/innerHeight*v[3]];
  const hit=planPlaceAt(q,v[2]/innerWidth);
  if(hit)select(hit.properties.pickId,false);
  else{root.classList.add('catalog-hidden');$('environment').hidden=true;closeFloatingPopovers();}
 }
}
function resetMapPointers(){pointers.clear();gesture=null;pendingWheelDelta=0;clearOrbitInertia();setInteracting(false);if(dragFadeTimer&&typeof clearTimeout==='function')clearTimeout(dragFadeTimer);dragFadeTimer=0;root.classList.remove('dragging','dragging-fade');}
let wheelIdleTimer=0;
for(const surface of [canvas,svg]){
 surface.addEventListener('pointerdown',pointerDown);surface.addEventListener('pointermove',pointerMove);
 for(const event of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(event,pointerUp);
 surface.addEventListener('contextmenu',e=>e.preventDefault());
 surface.addEventListener('wheel',e=>{e.preventDefault();if(mode==='3d'){clearOrbitInertia();setInteracting(true);clearTimeout(wheelIdleTimer);wheelIdleTimer=setTimeout(()=>setInteracting(false),180);}pendingWheelDelta+=e.ctrlKey?e.deltaY*2.8:e.deltaY;},{passive:false});
}
$('show-people').onchange=()=>{state.people=$('show-people').checked;};
$('walkers-view').onclick=()=>{if(!ready||!engine.people)return;changeMode('3d');closeDetail();$('environment').hidden=true;root.classList.add('catalog-hidden');Object.assign(orbit,{fov:.8},engine.people.closeView());finishPanelOffset();engine.shadowDirty=true;};
$('quality-preset').value=qualityChoice;$('quality-preset').onchange=changeQualityPreset;$('cpu-optimization').onchange=changeHighCPUPreference;syncHighCPUControl();
let lastCompassDeg=null,daylightPlaying=false,tourActive=false,tourIndex=0,tourElapsed=0;
const tourStops=[{view:'lake',name:'未名湖畔'},{view:'gate',name:'西校门'},{view:'garden',name:'静园'},{view:'hills',name:'望西山'},{view:'campus',name:'全校全景'}];
let compassEl=null;
function syncCompass(){
 const el=compassEl||(compassEl=$('north')?.querySelector?.('.compass'));if(!el)return;
 const deg=mode==='3d'?Math.round(((orbit.yaw*180/Math.PI)%360)*2)/2:0;
 if(deg===lastCompassDeg)return;lastCompassDeg=deg;
 el.style.transform=deg?`rotate(${deg}deg)`:'';
}
function updatePlanScale(m){
 const box=$('plan-scale'),label=$('plan-scale-label'),bar=$('plan-scale-bar');
 if(!box||!label||!bar||!(m>0))return;
 const steps=[5,10,20,25,50,100,200,500,1000];
 let chosen=steps[steps.length-1];
 for(const s of steps)if(s/m>=56&&s/m<=160){chosen=s;break;}
 if(steps[0]/m>160)chosen=steps[0];
 label.textContent=`${chosen} m`;bar.style.width=Math.round(M.clamp(chosen/m,48,160))+'px';
}
function setDaylightPlaying(on){
 daylightPlaying=!!on;
 const b=$('timelapse-toggle');if(b){b.setAttribute('aria-pressed',String(daylightPlaying));b.textContent=daylightPlaying?'暂停演示':'日照演示';}
}
function stepDaylightTimelapse(dt){
 if(!daylightPlaying||mode!=='3d'||state.isolate||!(dt>0))return;
 state.hour+=dt*.75;if(state.hour>21)state.hour=5+(state.hour-21);
 syncLightControls();if(engine)engine.shadowDirty=true;
}
function stopScenicTour(){
 if(!tourActive)return;
 tourActive=false;const b=$('tour-toggle');if(b){b.setAttribute('aria-pressed','false');b.textContent='导览';}
}
function startScenicTour(){
 stopScenicTour();
 tourActive=true;tourIndex=0;tourElapsed=0;
 const b=$('tour-toggle');if(b){b.setAttribute('aria-pressed','true');b.textContent='停止导览';}
 openScenicView(tourStops[0].view);say(`燕园导览 1/${tourStops.length} · ${tourStops[0].name}`,4500);
}
function stepScenicTour(dt){
 if(!tourActive||mode!=='3d'||!(dt>0))return;
 tourElapsed+=dt;if(tourElapsed<6)return;
 tourElapsed=0;tourIndex=(tourIndex+1)%tourStops.length;
 const stop=tourStops[tourIndex];openScenicView(stop.view);say(`燕园导览 ${tourIndex+1}/${tourStops.length} · ${stop.name}`,4500);
}
function buildShareURL(){
 const url=new URL(location.href);
 for(const k of ['view','place','walk','angle','game','cam','hour','season','weather'])url.searchParams.delete(k);
 if(selected&&!$('detail').hidden){url.searchParams.set('place',String(selected));}
 else{
  const camVals=[orbit.target[0],orbit.target[1],orbit.target[2],orbit.distance].map(v=>v.toFixed(1)).concat([orbit.yaw.toFixed(3),orbit.elevation.toFixed(3)]);
  url.searchParams.set('cam',camVals.join(','));
 }
 url.searchParams.set('hour',String(Math.round(state.hour*4)/4));
 const sNames=['spring','summer','autumn','winter'],wNames=['clear','rain','mist','snow'];
 url.searchParams.set('season',sNames[state.season]||'summer');
 if(state.weather>0)url.searchParams.set('weather',wNames[state.weather]||'clear');
 return url.href;
}
$('show-labels').onchange=()=>{labelsChosen=true;state.labels=$('show-labels').checked;drawLabels();drawPlan();};
$('vegetation-density').onchange=()=>{state.vegetationDensity=$('vegetation-density').value;state.vegetation=state.vegetationDensity!=='off';if(engine){engine.visibilityCaches?.clear();engine.shadowDirty=true;engine.lastReflection=-1;}};
$('tree-sway').onchange=()=>{state.treeSway=$('tree-sway').checked;if(engine){engine.shadowDirty=true;engine.lastReflection=-1;}};
$('search').onfocus=()=>{if(root.classList.contains('catalog-hidden'))setCatalogOpen(true);};
$('search').oninput=()=>{if(root.classList.contains('catalog-hidden'))setCatalogOpen(true);renderCatalog();};
document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;document.querySelectorAll('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));renderCatalog();});
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>changeMode(b.dataset.mode));
$('catalog-toggle').onclick=()=>setCatalogOpen(root.classList.contains('catalog-hidden'),root.classList.contains('catalog-hidden'));
$('catalog-collapse').onclick=()=>setCatalogOpen(false);
$('detail-close').onclick=closeDetail;
$('detail-expand').onclick=()=>setDetailCompact(false);
$('focus').onclick=()=>selected&&focusFeature(by.get(selected));
$('isolate').onclick=isolate;
$('front-view').onclick=()=>architectureView();
$('side-view').onclick=()=>architectureView(false,Math.PI/2);
$('back-view').onclick=()=>architectureView(false,Math.PI);
$('roof-view').onclick=()=>architectureView(true);
$('ne-view').onclick=()=>{if(!selected)return;changeMode('3d');browseCamera.cancel();finishPanelOffset();focusFeatureImmediate(by.get(selected));orbit.yaw=Math.PI*.75;orbit.elevation=.58;engine.shadowDirty=true;};
$('isolation-exit').onclick=()=>exitIsolate();
$('show-plan').onclick=()=>{changeMode('plan');if(selected)focusFeature(by.get(selected));};
$('overlay').onchange=()=>{planView.hideOverlay=mode==='plan'&&!$('overlay').checked;drawPlan();};
$('raw-overlay').onchange=drawPlan;
$('home').onclick=()=>{stopScenicTour();fitRegion('campus');scenicLabels=false;syncDefaultLabels();};
$('north').onclick=()=>{stopScenicTour();browseCamera.cancel();finishPanelOffset();orbit.yaw=0;syncCompass();say('正北朝上');};
$('top').onclick=()=>{stopScenicTour();browseCamera.cancel();finishPanelOffset();orbit.yaw=0;orbit.elevation=1.56;syncCompass();say('垂直俯视 · 北向朝上');};
$('zoom-in').onclick=()=>{stopScenicTour();zoom(.78);};
$('zoom-out').onclick=()=>{stopScenicTour();zoom(1/.78);};
$('controls-open').onclick=()=>{closeFloatingPopovers();$('controls-help').showModal();};
$('sources-open').onclick=()=>{closeFloatingPopovers();$('sources').showModal();};
if($('catalog-sources'))$('catalog-sources').onclick=()=>{$('sources').showModal();};
$('more-open').onclick=()=>{const menu=$('more-menu'),open=menu.hidden;closeFloatingPopovers();$('environment').hidden=true;menu.hidden=!open;$('more-open').setAttribute('aria-expanded',String(open));};
if($('mobile-layers'))$('mobile-layers').onclick=()=>{const menu=$('mobile-layer-menu'),open=menu.hidden;closeFloatingPopovers();menu.hidden=!open;$('mobile-layers').setAttribute('aria-expanded',String(open));};
$('environment-open').onclick=()=>{const nextHidden=!$('environment').hidden;closeFloatingPopovers();$('environment').hidden=nextHidden;if(!nextHidden){root.classList.add('catalog-hidden');if(innerWidth<=720)$('detail').hidden=true;}};
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>{const e=$(b.dataset.close);e instanceof HTMLDialogElement?e.close():e.hidden=true;});
$('hour').oninput=()=>{setDaylightPlaying(false);applyEnvironment();};
$('season').onchange=applyEnvironment;$('weather').onchange=applyEnvironment;
for(const button of document.querySelectorAll('[data-light]'))button.onclick=()=>{setDaylightPlaying(false);$('hour').value=String(daylightHours(state.season)[button.dataset.light]);applyEnvironment();};
$('beijing-now').onclick=()=>{setDaylightPlaying(false);const now=new Date(Date.now()+8*3600000),hh=now.getUTCHours(),mm=now.getUTCMinutes(),raw=hh+mm/60,clamped=raw<5||raw>21?21:Math.round(raw*4)/4;$('hour').value=String(clamped);applyEnvironment();const t=String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0');say(raw<5||raw>21?`北京时间 ${t}（深夜），已切换至夜色`:`已同步北京时间 ${t}`);};
$('timelapse-toggle').onclick=()=>{setDaylightPlaying(!daylightPlaying);if(daylightPlaying)say('已开启日照变化演示');};
$('share-view').onclick=async()=>{const href=buildShareURL();let copied=false;try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(href);copied=true;}}catch{}if(!copied){try{const t=document.createElement('textarea');t.value=href;t.style.position='fixed';t.style.opacity='0';document.body.append(t);t.select();copied=document.execCommand('copy');t.remove();}catch{}}say(copied?'已复制当前视角链接':'已生成当前视角链接');};
$('tour-toggle').onclick=()=>{if(tourActive){stopScenicTour();say('已停止燕园导览');}else startScenicTour();};
const sourceMenu=$('map-sources');
document.addEventListener('click',event=>{
 if(sourceMenu?.open&&(!sourceMenu.contains(event.target)||event.target.closest('.source-menu a,.source-menu button')))sourceMenu.open=false;
 const more=$('more-menu'),moreBtn=$('more-open');
 if(more&&!more.hidden&&!more.contains(event.target)&&!moreBtn?.contains(event.target)){more.hidden=true;moreBtn?.setAttribute('aria-expanded','false');}
 const lm=$('mobile-layer-menu'),ml=$('mobile-layers');
 if(lm&&!lm.hidden&&!lm.contains(event.target)&&!ml?.contains(event.target)){lm.hidden=true;ml?.setAttribute('aria-expanded','false');}
});
sourceMenu?.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&sourceMenu.open){event.preventDefault();event.stopPropagation();sourceMenu.open=false;sourceMenu.querySelector('summary').focus();}
});
for(const button of document.querySelectorAll('[data-view]'))button.onclick=()=>{stopScenicTour();openScenicView(button.dataset.view);};
if($('vegetation-density'))$('vegetation-density').value=state.vegetationDensity;
if($('tree-sway'))$('tree-sway').checked=state.treeSway;
$('animation').checked=animation;$('animation').onchange=()=>animation=$('animation').checked;
// Spotlight keyboard navigation inside search pill
$('search').addEventListener('keydown',e=>{
 const list=[...$('place-list').querySelectorAll('.place')];
 if(e.key==='Escape'){e.preventDefault();setCatalogOpen(false);$('search').blur();return;}
 if(!list.length)return;
 const cur=list.findIndex(b=>b.classList.contains('kb-active'));
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
  e.preventDefault();
  list.forEach(b=>b.classList.remove('kb-active'));
  const next=e.key==='ArrowDown'?(cur+1)%list.length:(cur<=0?list.length-1:cur-1);
  list[next].classList.add('kb-active');list[next].scrollIntoView({block:'nearest'});
 }else if(e.key==='Enter'){
  e.preventDefault();
  (list[cur>=0?cur:0])?.click();$('search').blur();
 }
});
let keyPanTimer=0;
window.addEventListener('keydown',e=>{
 if(root.querySelector('dialog[open]'))return;
 const typing=/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)||document.activeElement.isContentEditable;
 if(e.key==='Escape'){stopScenicTour();closeDetail();$('environment').hidden=true;closeFloatingPopovers();setCatalogOpen(false);}
 if(typing)return;
 if(e.key==='/'){e.preventDefault();setCatalogOpen(true,true);}
 if(e.key==='+'||e.key==='='){stopScenicTour();zoom(.85);}
 if(e.key==='-'){stopScenicTour();zoom(1.18);}
 if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){stopScenicTour();browseCamera.cancel();finishPanelOffset();e.preventDefault();const dx=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0,dz=e.key==='ArrowUp'?-1:e.key==='ArrowDown'?1:0;if(mode==='3d'){setInteracting(true);clearTimeout(keyPanTimer);keyPanTimer=setTimeout(()=>setInteracting(false),220);const step=orbit.distance*.03,c=Math.cos(orbit.yaw),s=Math.sin(orbit.yaw);orbit.target[0]+=(dx*c+dz*s)*step;orbit.target[2]+=(-dx*s+dz*c)*step;}else{planView.x+=dx*planView.w*.05;planView.z+=dz*planView.w*.05;drawPlan();}}
});
window.addEventListener('focus',()=>{state.navigationBlurred=false;lastInput=null;});
window.addEventListener('blur',()=>{state.navigationBlurred=true;resetMapPointers();browseCamera.cancel();finishPanelOffset();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){resetMapPointers();browseCamera.cancel();finishPanelOffset();}});
function resize(){browseCamera.cancel();if(innerWidth>720||innerHeight<=560)setDetailCompact(false);finishPanelOffset();if(engine)engine.resize(innerWidth,innerHeight);drawPlan();}window.addEventListener('resize',resize);
const noWalkRoute=new Set();
let lastVisualKey='',labelsPending=false,renderGeneration=0,frameRequest=0,lastInput=null;
let lastLabelCameraKey='';
function tick(now){
 frameRequest=requestAnimationFrame(tick);if(!ready||document.hidden){last=now;lastInput=null;return;}
 if(mode!=='3d'&&now-lastDraw<(engine.software?90:33))return;
 const inputDt=lastInput===null?0:Math.min(.16,Math.max(0,(now-lastInput)/1000));lastInput=now;
 if(pendingWheelDelta){const d=pendingWheelDelta;pendingWheelDelta=0;zoom(Math.exp(d*.001));}
 if(mode==='3d'&&!gesture&&!browseCamera.goal&&!browseMotion.matches&&inputDt>0&&(Math.abs(orbitInertia.vyaw)>1e-3||Math.abs(orbitInertia.velev)>1e-3||Math.abs(orbitInertia.vx||0)>1e-2||Math.abs(orbitInertia.vz||0)>1e-2)){
  const decay=Math.exp(-inputDt/.13),span=.13*(1-decay);
  orbit.yaw+=orbitInertia.vyaw*span;
  orbit.elevation=M.clamp(orbit.elevation+orbitInertia.velev*span,orbitMinElevation(),1.56);
  orbit.target[0]+=(orbitInertia.vx||0)*span;
  orbit.target[2]+=(orbitInertia.vz||0)*span;
  orbitInertia.vyaw*=decay;orbitInertia.velev*=decay;
  orbitInertia.vx=(orbitInertia.vx||0)*decay;orbitInertia.vz=(orbitInertia.vz||0)*decay;
  if(Math.hypot(orbitInertia.vyaw,orbitInertia.velev)<1e-3&&Math.hypot(orbitInertia.vx||0,orbitInertia.vz||0)<1e-2)clearOrbitInertia();
 }
 const beltDt=mode==='3d'&&animation&&!state.navigationBlurred?inputDt:0;
 if(beltDt)state.escalatorTime=(state.escalatorTime||0)+beltDt;
 if(mode==='3d'&&!engine.frameAvailable())return;
 if(now-lastDraw<(engine.software?90:mode==='3d'?(engine.sceneStreaming46&&!state.interacting&&!browseCamera.goal?250:0):33))return;
 const dt=Math.min(.16,(now-(last||now))/1000);last=now;lastDraw=now;if(animation)state.time+=dt;
 if(mode==='3d'){
  if(typeof stepDaylightTimelapse==='function')stepDaylightTimelapse(inputDt);
  if(typeof stepScenicTour==='function')stepScenicTour(inputDt);
  browseCamera.step(now);
  panelOffset.request(panelLayoutOffset(),now,{immediate:browseMotion.matches});
  const view=camera(),mask=state.inspectionMask,up=view.up||[0,1,0],fov=view.fov||.80,ox=view.offsetX||0,oy=view.offsetY||0;
  const lc=tick.lc||(tick.lc=new Float64Array(16));
  const labelCameraChanged=!lastLabelCameraKey||lc[0]!==view.eye[0]||lc[1]!==view.eye[1]||lc[2]!==view.eye[2]||lc[3]!==view.target[0]||lc[4]!==view.target[1]||lc[5]!==view.target[2]||lc[6]!==up[0]||lc[7]!==up[1]||lc[8]!==up[2]||lc[9]!==fov||lc[10]!==ox||lc[11]!==oy||lc[12]!==canvas.width||lc[13]!==canvas.height||lc[14]!==innerWidth||lc[15]!==innerHeight;
  const moreEl=$('more-menu');
  const labelPanelKey=(state.labels?1:0)|($('environment').hidden?2:0)|((!moreEl||moreEl.hidden)?4:0);
  const panelsChanged=labelPanelKey!==tick.labelPanelKey;tick.labelPanelKey=labelPanelKey;
  const inertiaActive=!!(orbitInertia&&(Math.abs(orbitInertia.vyaw)>1e-3||Math.abs(orbitInertia.velev)>1e-3||Math.abs(orbitInertia.vx||0)>1e-2||Math.abs(orbitInertia.vz||0)>1e-2));
  const lv=tick.lv||(tick.lv={}),flying=!!browseCamera.goal,activeInteract=!!(state.interacting||flying||inertiaActive),actorVer=engine.actorAppearanceVersion||0,maskId=mask?.objectId,maskBuckets=mask?.buckets?[...mask.buckets].join('/'):null;
  const visualChanged=!lastVisualKey||lv.ex!==view.eye[0]||lv.ey!==view.eye[1]||lv.ez!==view.eye[2]||lv.tx!==view.target[0]||lv.ty!==view.target[1]||lv.tz!==view.target[2]||!Object.is(lv.ox,view.offsetX)||!Object.is(lv.oy,view.offsetY)||lv.hr!==state.hour||lv.sn!==state.season||lv.wt!==state.weather||lv.sel!==state.selected||lv.iso!==state.isolate||lv.exp!==state.explode||lv.ct!==state.contact||lv.lod!==state.detailLOD||lv.veg!==state.vegetation||lv.vegDensity!==state.vegetationDensity||lv.sway!==state.treeSway||lv.ppl!==state.people||lv.av!==actorVer||lv.qp!==qualityPreset||lv.dd!==state.distantDetail||lv.hb!==state.highVisibilityBatch||lv.mi!==maskId||lv.mb!==maskBuckets||lv.cw!==canvas.width||lv.ch!==canvas.height||lv.int!==activeInteract;
  const streamPause=!!((engine.sceneStreaming46||(engine.deferMegaArena&&!engine.megaArena?.ready))&&root?.dataset?.painted==='true'&&!activeInteract&&!visualChanged&&!labelCameraChanged&&!engine.shadowDirty&&!engine._streamRepaint);
  if(streamPause||(!animation&&!(typeof daylightPlaying!=='undefined'&&daylightPlaying)&&!(typeof tourActive!=='undefined'&&tourActive)&&!engine.shadowDirty&&!visualChanged&&!labelCameraChanged)){if(panelsChanged||labelsPending&&now-labelTick>170){drawLabels();labelTick=now;labelsPending=false;}return;}
  engine._streamRepaint=false;
  lv.ex=view.eye[0];lv.ey=view.eye[1];lv.ez=view.eye[2];lv.tx=view.target[0];lv.ty=view.target[1];lv.tz=view.target[2];lv.ox=view.offsetX;lv.oy=view.offsetY;lv.hr=state.hour;lv.sn=state.season;lv.wt=state.weather;lv.sel=state.selected;lv.iso=state.isolate;lv.exp=state.explode;lv.ct=state.contact;lv.lod=state.detailLOD;lv.veg=state.vegetation;lv.vegDensity=state.vegetationDensity;lv.sway=state.treeSway;lv.ppl=state.people;lv.av=actorVer;lv.qp=qualityPreset;lv.dd=state.distantDetail;lv.hb=state.highVisibilityBatch;lv.mi=maskId;lv.mb=maskBuckets;lv.cw=canvas.width;lv.ch=canvas.height;lv.int=activeInteract;
  const renderState=(activeInteract!==!!state.interacting||flying)?{...state,interacting:activeInteract,flying}:state;
  lastVisualKey='ok';engine.people?.setPlayer?.(null);engine.people?.setMotion(dt,animation);engine.render(view,renderState);
  if(root?.dataset&&!root.dataset.painted){const lf=$('loading-pct'),ls=$('loading-stage');if(lf)lf.textContent='100%';if(ls)ls.textContent='欢迎来到燕园';root.style?.setProperty?.('--load-progress','100%');requestAnimationFrame(()=>{if(root.dataset.ready==='true')root.dataset.painted='true';});}
  if(typeof syncCompass==='function')syncCompass();
  lc[0]=view.eye[0];lc[1]=view.eye[1];lc[2]=view.eye[2];lc[3]=view.target[0];lc[4]=view.target[1];lc[5]=view.target[2];lc[6]=up[0];lc[7]=up[1];lc[8]=up[2];lc[9]=fov;lc[10]=ox;lc[11]=oy;lc[12]=canvas.width;lc[13]=canvas.height;lc[14]=innerWidth;lc[15]=innerHeight;lastLabelCameraKey='ok';labelsPending=true;if(!state.interacting&&(labelCameraChanged||panelsChanged)||now-labelTick>(state.interacting?90:170)){const prevInt=state.interacting;if(activeInteract&&!prevInt&&typeof cachedLabelPanels!=='undefined'&&cachedLabelPanels)state.interacting=true;try{drawLabels();}finally{if(activeInteract&&!prevInt)state.interacting=prevInt;}labelTick=now;labelsPending=false;}
 }
}

async function loadRenderResources(next,onProgress,prepared){
 const hasPrepared=!!(Y.SceneCache46&&Y.SCENE_PACKAGE46);
 const onHero=typeof next.onHeroReady==='function'?next.onHeroReady:null;
 const walking=hasPrepared&&onHero?Promise.resolve():Y.loadWalkSupport?.();
 const deps=Promise.allSettled([next.loadMaterials(),next.loadScan1119(),next.waitForPrograms(),next.loadAppearance?.(),walking]);
 const onBytes=typeof next.onStreamBytes==='function'?next.onStreamBytes:null;
 const sceneOpts=(onHero||onBytes)?{...(onHero?{onHeroReady:heroCampus=>{deps.then(rs=>{if(!next.disposed&&rs.every(r=>r.status==='fulfilled'))onHero(heroCampus);});}}:null),...(onBytes?{onBytes}:null)}:null;
 const scene=Promise.resolve().then(()=>{
  if(hasPrepared)return Y.SceneCache46.load(next,onProgress,prepared,undefined,sceneOpts);
  return Promise.all([walking,Y.loadBuilderData318?.()]).then(()=>Y.CanopySurvey?Y.CanopySurvey.buildFallback(next,Y.createMetricCampus):Y.createMetricCampus(next));
 });
 const [depResults,sceneResult]=await Promise.all([deps,scene.then(value=>({status:'fulfilled',value}),reason=>({status:'rejected',reason}))]);
 for(const result of [...depResults,sceneResult])if(result.status==='rejected')throw result.reason;
 return sceneResult.value;
}
function restorePlaceAddress(params,initial){
 const game=params.get('game'),matches=engine?.people?.matches;
 if(/^[0-6]$/.test(game??'')&&matches?.games[Number(game)]){
  closeDetail();root.classList.add('catalog-hidden');state.people=true;$('show-people').checked=true;
  Object.assign(orbit,matches.view(Number(game)),{fov:.8});finishPanelOffset();return;
 }
 const id=Number(params.get('place'));
 if(params.has('place')&&by.has(id)){
  const feature=by.get(id);
  if(feature.properties.kind==='road'&&!feature.properties.landmarkCrossing){
   closeDetail();root.classList.add('catalog-hidden');
   const p=feature.properties,b=p.modelPlanBounds;
   const framed=b?{...feature,properties:{...p,bounds:b,centre:[(b[0]+b[2])/2,(b[1]+b[3])/2]}}:feature;
   focusFeature(framed);finishPanelOffset();Y.placeAddress.change(id);return;
  }
  const active=select(id,true);
  if(!active&&selected)closeDetail();
  finishPanelOffset();
  if(root.dataset.ready==='plan-only')return;
  if(params.get('angle')==='roof'&&by.get(selected)?.properties.kind==='building')architectureView(true);
 }else if(!initial){
  closeDetail();
  const view=params.get('view');
  openScenicView(view==='campus'||Object.hasOwn(scenicViews,view)?view:'lake',true);
 }
}
Y.placeAddress=Y.PlaceHistory.create(window,restorePlaceAddress);
async function init(recover=false){finishPanelOffset();
 if(!recover){
  credit();
  const params=Y.placeAddress.params(),requested=params.get('view');
  const view=requested==='campus'||Object.hasOwn(scenicViews,requested)?requested:params.has('place')&&by.has(Number(params.get('place')))?'campus':'lake';
  const hour=params.has('hour')?Number(params.get('hour')):NaN;
  state.hour=Number.isFinite(hour)&&hour>=5&&hour<=21?Math.round(hour*4)/4:(view==='campus'?10.5:18.5);
  const season=['spring','summer','autumn','winter'].indexOf(params.get('season'));
  if(season>=0){state.season=season;$('season').value=String(season);}
  const weatherNames=['clear','rain','mist','snow'],wRaw=params.get('weather'),wi=weatherNames.indexOf(wRaw);
  const wNum=wi>=0?wi:(wRaw!==null&&/^[0-3]$/.test(wRaw)?Number(wRaw):-1);
  if(wNum>=0){state.weather=wNum;$('weather').value=String(wNum);}
  syncLightControls();
  // Always start clean with ~96% unobstructed campus view.
  root.classList.toggle('catalog-hidden',true);
  syncDisclosure();openScenicView(view,true);
  const camNums=(params.get('cam')||'').split(',').map(Number);
  if(!params.has('place')&&camNums.length===6&&camNums.every(Number.isFinite)){
   Object.assign(orbit,{target:[M.clamp(camNums[0],-3000,3000),M.clamp(camNums[1],-50,1500),M.clamp(camNums[2],-3000,3000)],distance:M.clamp(camNums[3],5,6000),yaw:camNums[4],elevation:M.clamp(camNums[5],-.1,1.56),fov:.8});
   planView.x=orbit.target[0];planView.z=orbit.target[2];if(typeof syncCompass==='function')syncCompass();
  }
 }
 const generation=++renderGeneration;let next,prepared,published=false;
 try{
  globalThis.__pkuAppBooted=true;
  let loadPctMax=Math.max(4,Number(globalThis.__pkuPrePct)||4);
  const st=$('status'),setLoadUI=(pct,stage)=>{if(published)return;const p=Math.max(recover?4:loadPctMax,Math.min(100,Math.round(pct)));if(!recover)loadPctMax=Math.max(loadPctMax,p);if(st){st.textContent=stage+' '+p+'%';st.style?.setProperty?.('--load-progress',p+'%');}root.style?.setProperty?.('--load-progress',p+'%');const lp=$('loading-pct'),ls=$('loading-stage');if(lp)lp.textContent=p+'%';if(ls)ls.textContent=stage;};
  st?.classList?.add?.('loading');setLoadUI(recover?4:Math.max(18,loadPctMax),recover?'正在恢复燕园场景…':'正在初始化三维引擎…');
  prepared=Y.SceneCache46&&Y.SCENE_PACKAGE46?Y.SceneCache46.warmup():undefined;
  next=new Y.Engine(canvas,{deferPrograms:true,qualityPreset});engine=next;next.resize(innerWidth,innerHeight);next.deferMegaArena=true;
  next.onShaderProgress=f=>{if(generation===renderGeneration)setLoadUI(18+10*f,recover?'正在恢复着色器…':'正在编译光影着色器…');};
  next.onStreamBytes=(got,tot)=>{if(generation===renderGeneration&&tot>0)setLoadUI(24+46*(got/tot),recover?'正在恢复燕园场景…':'正在下载燕园三维数据…');};
  next.onPrepareProgress=f=>{if(generation===renderGeneration)setLoadUI(88+9*f,recover?'正在重建几何缓冲…':'正在构建光影与几何…');};
  next.compilePrograms(true,state.people!==false&&!state.isolate);
  next.onInstanceDataReady=()=>{if(generation===renderGeneration&&!next.disposed&&mode==='3d')next.prepareInitialVisibility(camera(),state);};
  const makeIdleYield=()=>new Promise(resolve=>{const wait=()=>{if(next.disposed)return resolve();if(state.interacting){setTimeout(wait,32);return;}if(typeof MessageChannel==='function'){const ch=new MessageChannel();ch.port1.onmessage=()=>{ch.port1.onmessage=null;resolve();};ch.port2.postMessage(0);}else setTimeout(resolve,0);};wait();});
  const publishScene=scene=>{
   if(published||generation!==renderGeneration||next.disposed)return;
   published=true;
   setLoadUI(98,'正在呈献第一帧画面…');
   const firstScene=campus===undefined;
   campus=scene;next.people=Y.Pedestrians46.create(next,campus,state);next.microDetail=Y.CampusMicroDetail?.create?.(next,D)||null;$('show-people').disabled=false;$('walkers-view').disabled=false;$('quality-preset').disabled=false;ready=true;syncHighCPUControl();lastVisualKey='';lastInput=null;last=lastDraw=0;root.dataset.ready='true';$('coverage').textContent=`${D.features.filter(f=>f.properties.kind==='building'&&!f.properties.supersededBy43).length} 个建筑对象`;const statusEl=$('status');statusEl?.classList?.remove?.('loading');statusEl?.style?.removeProperty?.('--load-progress');statusEl.textContent='';
   window.Yanyuan={version:document.getElementById('project-version')?.textContent||'development',data:D,engine,campus,state,orbit,planView,get mode(){return mode},select,changeMode,fitRegion};
   if(firstScene)Y.placeAddress.start();
   if(firstScene&&developmentReferences){const script=document.createElement('script');script.src='private/reference-gallery.js';script.onload=()=>{if(selected)renderReferenceGallery(by.get(selected).properties);};document.head.appendChild(script);}
   cancelAnimationFrame(frameRequest);frameRequest=requestAnimationFrame(tick);
   if(Y.YanyuanCore?.SceneryPipeline&&!next.scenery&&next.sceneStreaming46){const sc=next.scenery=new Y.YanyuanCore.SceneryPipeline(next);const scRoot=(Y.SCENE_PACKAGE46?.base||'assets/runtime/scene/').replace(/scene\/?$/,'scenery/');setTimeout(()=>{if(generation===renderGeneration&&!next.disposed)void sc.loadEarly(scRoot,()=>generation===renderGeneration&&!next.disposed);},120);}
  };
  next.onHeroReady=publishScene;
  const scene=await loadRenderResources(next,(n,total)=>{if(generation===renderGeneration)setLoadUI(28+68*(n/(total||1)),recover?'正在恢复校园…':'正在载入燕园建筑…');},prepared);
  if(generation!==renderGeneration){next.dispose();return;}
  publishScene(scene);
  if(next.deferMegaArena&&next.buildMegaArenaAsync){setTimeout(()=>{if(generation===renderGeneration&&!next.disposed)Promise.resolve().then(async()=>{await next.compileMegaProgramsAsync?.(makeIdleYield);if(generation!==renderGeneration||next.disposed)return;await next.buildMegaArenaAsync(makeIdleYield);if(generation===renderGeneration&&!next.disposed){await next.scenery?.attachMegaLod?.(()=>generation===renderGeneration&&!next.disposed);if(generation===renderGeneration&&!next.disposed){next.visibilityCaches?.clear();next.lastReflection=-1;next._streamRepaint=true;next.scheduleCoreMegaWarmup?.();next.scheduleMaterialPrograms?.();}}}).catch(()=>{});},16);}
  if(Y.YanyuanCore?.SceneryPipeline){const sc=next.scenery||(next.scenery=new Y.YanyuanCore.SceneryPipeline(next));const scRoot=(Y.SCENE_PACKAGE46?.base||'assets/runtime/scene/').replace(/scene\/?$/,'scenery/');void sc.loadDetails(scRoot,()=>generation===renderGeneration&&!next.disposed);}
 }catch(e){if(published){console.warn('Background scene streaming error:',e);return;}next?.dispose();if(generation!==renderGeneration)return;$('quality-preset').disabled=true;console.error(e);const statusEl=$('status');statusEl?.classList?.remove?.('loading');statusEl?.style?.removeProperty?.('--load-progress');statusEl.textContent='三维暂不可用，已切换平面地图。';changeMode('plan');ready=true;root.dataset.ready='plan-only';root.dataset.painted='true';Y.placeAddress.start();}finally{prepared?.dispose();}
}
canvas.addEventListener('webglcontextlost',event=>{clearOrbitInertia();pendingWheelDelta=0;browseCamera.cancel();finishPanelOffset();event.preventDefault();renderGeneration++;ready=false;delete root.dataset.painted;syncHighCPUControl();$('quality-preset').disabled=true;cancelAnimationFrame(frameRequest);engine?.dispose();root.dataset.ready='recovering';$('status').textContent='正在恢复校园…';});
canvas.addEventListener('webglcontextrestored',()=>init(true));

// Keep disclosure buttons accurate when keyboard, selection or close controls hide panels.
const syncDisclosure=()=>{const open=!root.classList.contains('catalog-hidden');$('catalog-toggle').setAttribute('aria-expanded',String(open));$('catalog-toggle').setAttribute('aria-label',open?'收起地点目录':'展开地点目录');$('environment-open').setAttribute('aria-expanded',String(!$('environment').hidden));const moreBtn=$('more-open'),moreMenu=$('more-menu');if(moreBtn&&moreMenu)moreBtn.setAttribute('aria-expanded',String(!moreMenu.hidden));};
function setCatalogOpen(open,focus=false){if(open){$('environment').hidden=true;closeFloatingPopovers();if(innerWidth<=720)$('detail').hidden=true;}root.classList.toggle('catalog-hidden',!open);syncDisclosure();drawPlan();drawLabels();if(focus&&open)$('search').focus();}
const disclosureObserver=new MutationObserver(syncDisclosure);disclosureObserver.observe(root,{attributes:true,attributeFilter:['class']});disclosureObserver.observe($('environment'),{attributes:true,attributeFilter:['hidden']});syncDisclosure();
// Tactile feedback, desktop viewpoint active states, and live finger-tracking mobile pull-up sheet.
(function setupUXPolish(){
 const viewBtns=[...document.querySelectorAll('#scene-views [data-view]')];
 const setActiveView=name=>viewBtns.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===name)));
 const initView=(new URLSearchParams(location.search)).get('view')||((new URLSearchParams(location.search)).has('place')?'':'lake');
 if(initView)setActiveView(initView);
 for(const b of viewBtns)b.addEventListener('click',()=>setActiveView(b.dataset.view));
 canvas.addEventListener('pointerdown',()=>setActiveView(''),{passive:true});
 const angleBtns=[...document.querySelectorAll('#place-views button')];
 const clearAngles=()=>angleBtns.forEach(b=>b.removeAttribute('aria-pressed'));
 for(const b of angleBtns)b.addEventListener('click',()=>{clearAngles();b.setAttribute('aria-pressed','true');});
 canvas.addEventListener('pointerdown',clearAngles,{passive:true});
 const detailEl=$('detail'),gripEl=$('sheet-grip');
 if(detailEl&&typeof MutationObserver==='function'){
  new MutationObserver(()=>{if(detailEl.hidden)clearAngles();}).observe(detailEl,{attributes:true,attributeFilter:['hidden']});
  // Tap grip to toggle mobile peek <-> expanded
  if(gripEl)gripEl.addEventListener('click',()=>{
   if(innerWidth>720||innerHeight<=560)return;
   setDetailCompact(!detailEl.classList.contains('detail-compact'));
  });
  // Live finger-tracking pull-up / push-down gesture on mobile portrait detail sheet
  let sheetY=null,sheetT=0,sheetDy=0;
  detailEl.addEventListener('touchstart',e=>{
   if(innerWidth>720||innerHeight<=560||e.touches.length!==1)return;
   const compact=detailEl.classList.contains('detail-compact');
   const rect=detailEl.getBoundingClientRect();
   const inHeader=e.touches[0].clientY-rect.top<92;
   if(!compact&&detailEl.scrollTop>4&&!inHeader)return;
   sheetY=e.touches[0].clientY;sheetT=performance.now();sheetDy=0;
  },{passive:true});
  detailEl.addEventListener('touchmove',e=>{
   if(sheetY===null||e.touches.length!==1)return;
   const dy=e.touches[0].clientY-sheetY;
   const compact=detailEl.classList.contains('detail-compact');
   if(!compact&&dy<0)return;
   sheetDy=dy;
   const offset=dy<0?Math.max(-36,dy*.32):Math.min(110,dy*.55);
   detailEl.style.transition='none';
   detailEl.style.transform=`translateY(${offset}px)`;
  },{passive:true});
  const endSheet=()=>{
   if(sheetY===null)return;
   const dy=sheetDy,dt=performance.now()-sheetT;sheetY=null;sheetDy=0;
   detailEl.style.transition='';detailEl.style.transform='';
   if(dt>700||Math.abs(dy)<26)return;
   const compact=detailEl.classList.contains('detail-compact');
   if(dy<-26&&compact){setDetailCompact(false);}
   else if(dy>30&&!compact){setDetailCompact(true);}
   else if(dy>42&&compact){closeDetail();}
  };
  detailEl.addEventListener('touchend',endSheet,{passive:true});
  detailEl.addEventListener('touchcancel',endSheet,{passive:true});
 }
 const shareBtn=$('share-view');
 if(shareBtn)shareBtn.addEventListener('click',()=>{shareBtn.classList.add('copied');setTimeout(()=>shareBtn.classList.remove('copied'),1600);});
 const ripple=$('tap-ripple');
 if(ripple){
  let downPos=null,lastTapAt=0,lastTapX=0,lastTapY=0;
  canvas.addEventListener('pointerdown',e=>{if(e.button===0)downPos=[e.clientX,e.clientY];},{passive:true});
  canvas.addEventListener('pointerup',e=>{
   if(!downPos||e.button!==0)return;
   const dist=Math.hypot(e.clientX-downPos[0],e.clientY-downPos[1]);downPos=null;
   if(dist>5)return;
   ripple.style.left=e.clientX+'px';ripple.style.top=e.clientY+'px';
   ripple.classList.remove('active');void ripple.offsetWidth;ripple.classList.add('active');
   const now=performance.now();
   if(e.pointerType==='touch'&&now-lastTapAt<320&&Math.hypot(e.clientX-lastTapX,e.clientY-lastTapY)<32){
    lastTapAt=0;zoom(.74);
   }else{lastTapAt=now;lastTapX=e.clientX;lastTapY=e.clientY;}
  },{passive:true});
 }
})();
renderCatalog();init();
})(YY);
