/* Science One's second west porch, north of the Computer Science entrance.
 * The footpath turns on vertex 12 of the mapped west wall. The September 2013
 * frontal and oblique panoramas show a wide, two-tier canopy, square piers,
 * shadowed glazing and a stone stair. Dimensions are photographic fits. */
(function(Y){
'use strict';
const origin=[233.323,268.448], angle=-Math.PI/2+Math.atan2(.359,6.573);
const frame=Y.M.transform([origin[0],0,origin[1]],[1,1,1],angle);
const prefix='s15-west-north-',half=4.55,door=.24,landing=2.57,rise=.16,going=.34,count=5;
function point(u,v){
 const p=Y.M.apply(frame,[u,0,v,1]);return [p[0],p[2]];
}
const toe=landing+(count-1)*going;
const walkArea={pickId:15,ring:[[-half,door],[-half,toe],[half,toe],[half,door],[-half,door]].map(([u,v])=>point(u,v))};
function part(key){
 if(key===prefix+'stair')return 'solid';
 if(key===prefix+'apron')return 'apron';
 if(key===prefix+'piers'||key===prefix+'doors')return 'wall';
 return null;
}
// The mapped centreline touches the wall and crosses the photographed right
// pier. Turn on the paving in front of the bottom tread. The long southern
// edge also serves the other porch, so retain its entire fitted south end.
const approach='way/993418137',sideNode=[231.957,271.613],frontNode=origin;
const same=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<.002;
const outerCorner=point(5.65,5.10),frontTurn=point(0,5.10);
function route(edge,prior=edge.points){
 if(edge.source!==approach)return null;
 const points=prior.slice(),nodes=[];
 for(const [id,original,first] of [[edge.a,edge.points[0],true],[edge.b,edge.points.at(-1),false]]){
  const side=same(original,sideNode);
  if(!side&&!same(original,frontNode))continue;
  const target=side?outerCorner:frontTurn,other=first?edge.points.at(-1):edge.points[0];
  const tail=side&&other[1]>290?[point(6.35,1.65),point(6.25,3.64),target]:[target];
  if(first)points.splice(0,1,...tail.reverse());else points.splice(-1,1,...tail);
  nodes.push([id,target]);
 }
 return nodes.length?{points,nodes}:null;
}
function guide(edge,oldStrip){
 const oldPath=Y.ScienceOneForecourt?.passage(edge)?.points||edge.points;
 const changed=route(edge,oldPath);if(!changed)return null;
 const strip=Y.Geo.ribbon(changed.points,1.8,.32),corners=[0,1,1,0,1,0];
 const key=(p,vertex)=>p[0]+','+p[1]+','+[0,0,1,0,1,1][vertex%6];
 const preserved=new Map();
 if(oldStrip)for(let i=0;i<oldStrip.v.length;i+=8){
  const vertex=i/8,q=oldPath[Math.floor(vertex/6)+corners[vertex%6]];
  if(q[1]>285)preserved.set(key(q,vertex),oldStrip.v.slice(i,i+8));
 }
 for(let i=0;i<strip.v.length;i+=8){
  const vertex=i/8,q=changed.points[Math.floor(vertex/6)+corners[vertex%6]],old=preserved.get(key(q,vertex));
  if(old){for(let j=0;j<8;j++)strip.v[i+j]=old[j];continue;}
  const x=strip.v[i],z=strip.v[i+2],dx=x-origin[0],dz=z-origin[1];
  const u=frame[0]*dx+frame[2]*dz,v=frame[8]*dx+frame[10]*dz;
  const transition=Math.min(1,Math.max(0,Math.abs(u)-7.12,v-6.2,1.4-v)/2);
  const terrain=Y.CampusTerrain;
  const y=.15+(terrain?.ready?terrain.objectHeight(15,x,z)-terrain.height(x,z):0);
  strip.v[i+1]=y*(1-transition)+.32*transition;
 }
 return strip;
}
function emit(engine){
 const parts=new Map(),cube=Y.Geo.box();
 function box(name,left,right,bottom,top,back,front){
  let g=parts.get(name);
  if(!g){g=new Y.Geo.Geometry();parts.set(name,g);}
  for(let i=0;i<cube.v.length;i+=8){
   const v=cube.v;
   g.vertex([left+(v[i]+.5)*(right-left),bottom+(v[i+1]+.5)*(top-bottom),back+(v[i+2]+.5)*(front-back)],
            v.slice(i+3,i+6),v.slice(i+6,i+8));
  }
 }
 // The frontal view shows square flags across the stair toe and path turn.
 const apron=new Y.Geo.Geometry();parts.set('apron',apron);
 const nx=18,nz=6,l=-7.12,r=7.12,back=1.4,front=6.2;
 const flat=(g,a,b,c,d,y)=>g.quad([a,y,c],[a,y,d],[b,y,d],[b,y,c]);
 flat(apron,l,r,back,front,.102);
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
  const a=l+(r-l)*i/nx,b=l+(r-l)*(i+1)/nx,c=back+(front-back)*j/nz,d=back+(front-back)*(j+1)/nz;
  flat(apron,a+.006,b-.006,c+.006,d-.006,.112);
 }
 // A continuous folded stair has no buried overlapping treads to pick.
 const stair=new Y.Geo.Geometry();parts.set('stair',stair);
 function tread(back,front,y,lower){
  stair.quad([-half,y,back],[-half,y,front],[half,y,front],[half,y,back]);
  stair.quad([-half,lower,front],[half,lower,front],[half,y,front],[-half,y,front]);
  for(const x of [-half,half]){
   const face=[[x,-.1,back],[x,-.1,front],[x,y,front],[x,y,back]];
   if(x>0)face.reverse();stair.quad(...face);
  }
 }
 for(let i=0;i<count;i++){
  const front=landing+i*going,y=(count-i)*rise;
  tread(i===0?door:front-going,front,y,i===count-1?-.1:y-rise);
 }
 // The upper fascia is inset from the lower drip edge. The interrupted
 // highlights on the two bands are the joints between facing panels.
 box('soffit',-5.99,5.99,3.80,3.93,-.48,3.27);
 box('facing',-6.09,6.09,3.93,4.30,-.44,3.36);
 box('rim',-6.10,6.10,4.27,4.34,-.47,3.38);
 box('facing',-5.98,5.98,4.34,4.90,-.42,3.23);
 box('rim',-6.01,6.01,4.88,4.94,-.44,3.26);
 for(let i=1;i<16;i++){
  const x=-5.98+11.96*i/16;
  box('joints',x-.011,x+.011,4.345,4.88,3.23,3.239);
 }
 for(const u of [-2.93,2.93])box('piers',u-.33,u+.33,count*rise,3.80,1.77,2.44);
 // The historic central door and sidelights sit back from the porch piers.
 // The door face stands just ahead of the original wall's window frames.
 box('doors',-4.54,4.54,count*rise,3.80,door-.05,door);
 for(const s of [-1,1]){
  const x=s*2.26;box('piers',x-.23,x+.23,count*rise,3.80,door,door+.22);
 }
 for(const u of [-4.50,-3.36,-1.99,-.99,0,.99,1.99,3.36,4.50]){
  box('frames',u-.036,u+.036,count*rise,3.32,door,door+.047);
 }
 box('frames',-4.54,4.54,2.89,2.97,door,door+.052);
 box('frames',-4.54,4.54,3.29,3.36,door,door+.052);
 box('soffit',-4.54,4.54,3.36,3.8,door-.03,door+.045);
 const styles=[
  ['apron','#b6b7b1',24],['stair','#a5a4a0',24],['piers','#c8c5b8',24],['soffit','#adafa6',24],
  ['facing','#bdc2c2',29],['rim','#d0d3cf',29],['joints','#8c9090',29],
  ['doors','#475858',28],['frames','#90918b',29]
 ];
 for(const [name,color,material] of styles)engine.add(prefix+name,parts.get(name),frame,color,[material,15,0,.54]);
}
Y.ScienceOneWestFront={emit,part,walkArea,route,guide};
})(YY);
