/* West shore November ground litter. All leaf contours lie on fitted faces,
 * including their bent tips. The two fixed draws exist only in autumn. */
(function(Y){
'use strict';
// The original mapped-green surface is 35 mm above its terrain and the
// adjoining paved ribbon 120 mm. Use the actual ribbon quads for the seam.
function isPavement(ribbon,x,z){
 for(let j=5*48;j<10*48;j+=24){
  const ax=ribbon[j],az=ribbon[j+2],dx=ribbon[j+8]-ax,dz=ribbon[j+10]-az;
  const ex=ribbon[j+16]-ax,ez=ribbon[j+18]-az,det=dx*ez-dz*ex;
  const u=((x-ax)*ez-(z-az)*ex)/det,v=(dx*(z-az)-dz*(x-ax))/det;
  if(Math.min(u,v,1-u-v)>=0)return true;
 }
 return false;
}
function emit(engine,terrain=Y.CampusTerrain){
 if(!terrain?.ready)return;

 const feature=Y.CAMPUS.features.find(f=>f.properties.id==='way/1165051996'&&f.properties.pickId===687);
 if(!feature)return;
 const line=feature.geometry.coordinates;
 const path=line.slice(6,10),ribbon=Y.Geo.ribbon(line,2,0).v,spans=[],ends=[];
 const sample=(x,z)=>terrain.height(x,z)+(isPavement(ribbon,x,z)?.12:.035);
 let length=0,seed=6871165;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let j=0;j+1<path.length;j++){
  const [x,z]=path[j],dx=path[j+1][0]-x,dz=path[j+1][1]-z,l=Math.hypot(dx,dz);
  spans.push({x,z,dx:dx/l,dz:dz/l,s:length,l});length+=l;ends.push(length);
 }
 const names=['west-shore-litter-willow','west-shore-litter-broad'];
 const leaves=[
  [[-.52,0],[-.22,.46],[.16,.32],[.5,.09],[.14,-.24],[-.20,-.39]],
  [[-.52,0],[-.21,.40],[.13,.47],[.50,-.02],[.17,-.38],[-.20,-.45]]
 ];
 const meshes=leaves.map(r=>{
  const g=new Y.Geo.Geometry(),p=r.map(([x,z],i)=>[x,i===3?.12:0,z]);g.plantSeasons=4;
  for(let j=0;j<6;j++)g.tri([0,.39,.03],p[j],p[(j+1)%6]);
  return g;
 });
 function leaf(s,side,d){
  if(s<.2||s>length-.2)return;
  const i=ends.findIndex(e=>s<=e),g=spans[i],j=(i+6)*48,t=(s-g.s)/g.l;
  const centerX=g.x+g.dx*(s-g.s),centerZ=g.z+g.dz*(s-g.s);
  const edge=side<0?0:40,end=side<0?8:16;
  const edgeX=ribbon[j+edge]+(ribbon[j+end]-ribbon[j+edge])*t;
  const edgeZ=ribbon[j+edge+2]+(ribbon[j+end+2]-ribbon[j+edge+2])*t;
  // Distance is measured from the fitted ribbon edge, including its bend.
  const ed=Math.hypot(edgeX-centerX,edgeZ-centerZ);
  const x=edgeX+d*(edgeX-centerX)/ed,z=edgeZ+d*(edgeZ-centerZ)/ed;
  const broad=random()>.67,k=broad?1:0,angle=random()*2*Math.PI;
  const l=broad?.048+.039*random():.070+.050*random(),w=broad?.027+.030*random():.011+.009*random();
  const ax=Math.cos(angle)*l,az=Math.sin(angle)*l,bx=-Math.sin(angle)*w,bz=Math.cos(angle)*w;
  const sy=sample(x,z),dhx=(sample(x+.026,z)-sample(x-.026,z))/.052,dhz=(sample(x,z+.026)-sample(x,z-.026))/.052;
  if(![sy,dhx,dhz].every(Number.isFinite))return;
  const dy=dhx*ax+dhz*az,dv=dhx*bx+dhz*bz;
  let offset=.0025;
  const heights=leaves[k].map(([q,v])=>sample(x+ax*q+bx*v,z+az*q+bz*v));
  if(!heights.every(Number.isFinite)||Math.max(...heights)-Math.min(...heights)>.018)return;
  for(let j=0;j<6;j++){const [q,v]=leaves[k][j];offset=Math.max(offset,heights[j]-sy-dy*q-dv*v+.002);}
  if(offset>.009)return;
  const matrix=[ax,dy,az,0,0,.0075,0,0,bx,dv,bz,0,x,sy-terrain.height(x,z)+offset,z,1];
  const pale=random(),gold=random(),rgb=broad?[130+pale*38,105+gold*30,62+pale*20]:[146+pale*37,133+gold*29,61+pale*20];
  engine.add(names[k],meshes[k],matrix,'#'+rgb.map(n=>Math.round(n).toString(16).padStart(2,'0')).join(''),[38,0,0,0]);
 }
 // Drift lengths, distances to the edging and the exposed intervals vary.
 for(let i=0;i<34;i++){
  const s=.48+random()*(length-.96),side=random()>.5?1:-1,n=8+Math.floor(random()*17);
  const lateral=.16+.85*random(),spread=.22+.79*random();
  for(let j=0;j<n;j++){
   const ds=(random()+random()+random()-1.5)*spread;
   leaf(s+ds,side,.06+Math.abs(lateral+(random()+random()-1)*.64));
  }
 }
 for(let i=0;i<170;i++){
  const s=.25+random()*(length-.5),side=random()>.5?1:-1;
  leaf(s,side,random()<.13?-.08-.23*random():.06+1.52*random());
 }
 emitPosts(engine);
}
function emitPosts(engine){
 const cube=Y.Geo.box(),size=.112,height=.75,depth=.127;
 for(const [x,z,yaw] of [[-139.796,-181.576,.76],[-132.893,-187.646,1.13]]){
  const co=Math.cos(yaw),si=Math.sin(yaw),matrix=[size*co,0,-size*si,0,0,height,0,0,si*depth,0,co*depth,0,x,.035+height/2,z,1];
  engine.add('west-shore-low-posts',cube,matrix,'#1d2224',[38,0,0,0]);
 }
}
Y.WestShoreLitter={emit};
})(YY);
