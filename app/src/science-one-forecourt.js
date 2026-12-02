/* The west porch is registered by Science1WestEntry15. Its April 2023 exterior
 * photograph shows a continuous flagstone apron across the base of the stairs.
 * The outer extents and the paving module are photo fits. */
(function(Y){'use strict';
const src='way/993418137',spur='way/993418138',fork=[234.314,313.173],prefix='site-walk-science-one-';
const frame=Y.Science1WestEntry15?.frame();
if(!frame)return;
const point=(u,v)=>{const [x,,z]=frame.world(u,0,v);return [x,z];};
const local=p=>{const [u,,v]=frame.local([p[0],0,p[1]]);return [u,v];};
const half=7.04,back=1.3,front=6.36;
const ring=[[-half,back],[half,back],[half,front],[-half,front]].map(([u,v])=>point(u,v));
const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
const cut={bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],cutPolygons:[ring]};
// The 2023 group portrait leaves all five stone noses visible at each side.
const firstNose=1.95,going=.32,rise=.088;
function treadMatrix(i){
 const h=.54-i*rise;
 return Y.M.transform(frame.world(0,h/2,firstNose+(i-.5)*going-.005),[12,h,going+.01],frame.r);
}
const stairFlight={
 toe:firstNose+4*going,
 apronLevel:.54-5*rise,
 handles:key=>key==='s15-west-step-1'||key==='s15-west-step-2',
 fit(key,rows,bounds,g){
  if(!this.handles(key))return null;
  if(rows.length!==28||rows[21]!==15)throw Error('Review Science One stair registration');
  const data=new Float32Array(rows);
  data.set(treadMatrix(Number(key.at(-1))));
  return {data,spatial:Y.Visibility.prepare(data,g),geometry:g,count:1};
 },
 emit(engine){
  const box=Y.Geo.box();
  for(const i of [3,4])engine.add('s15-west-step-'+i,box,treadMatrix(i),'#c8c9c1',[24,15,0,0]);
 }
};
const turn=stairFlight.toe+1.10,joint=point(local(fork)[0],turn);
function adjacent(e){return (e.source===src||e.source===spur)&&[0,e.points.length-1].some(i=>Math.hypot(e.points[i][0]-fork[0],e.points[i][1]-fork[1])<.01);}
function passage(e){
 if(!adjacent(e))return null;
 const start=e.points[0],atStart=Math.hypot(start[0]-fork[0],start[1]-fork[1])<.01,far=atStart?e.points.at(-1):start;
 const points=[joint];
 if(e.source===src){
  const [u,v]=local(far),[u0,v0]=local(fork),s=Math.sign(u);
  const station=a=>point(a,v0+(v-v0)*(a-u0)/(u-u0));
  points.push(point(6.05*s,turn),point(6.59*s,turn-.47),point(6.62*s,turn-1.24),station(6.80*s),station(10.5*s));
 }else{
  const [u,v]=local(far),[a,b]=local(joint);points.push(point(a+(u-a)*(7.1-b)/(v-b),7.1),point(a+(u-a)*(10.0-b)/(v-b),10));
 }
 points.push(far);if(!atStart)points.reverse();
 return {points,jointNode:atStart?e.a:e.b};
}
function offset(u,v,terrain){
 // Keep the finished flagstones level across the full stair toe. The
 // surrounding pavement returns to the original public footway and soil.
 const blend=Math.max(0,Math.min(1,(5.60-v)/1.3,(half-Math.abs(u))/.72,(v-back)/1.2));
 const [x,z]=point(u,v);
 const sill=terrain?.ready?stairFlight.apronLevel+terrain.objectHeight(15,x,z)-terrain.height(x,z):stairFlight.apronLevel;
 return .12+(sill-.12)*blend;
}
function emit(engine){
 const G=Y.Geo,groups=Array.from({length:3},()=>new G.Geometry()),bed=new G.Geometry();
 const vertex=(u,v,drop=0)=>{const [x,z]=point(u,v);return [x,offset(u,v,engine.terrain||Y.CampusTerrain)+drop,z];};
 const columns=18,rows=7,w=2*half/columns,h=(front-back)/rows;
 function quad(g,u,v,x,z,drop){g.quad(vertex(u,v,drop),vertex(u,z,drop),vertex(x,z,drop),vertex(x,v,drop));}
 for(let col=0;col<columns;col++)for(let row=0;row<rows;row++){
  const x=-half+col*w,z=back+row*h;
  quad(bed,x,z,x+w,z+h,-.009);
  const g=groups[(col+Math.floor(row/2)+col*row)%3];
  quad(g,x+.005,z+.005,x+w-.005,z+h-.005,0);
 }
 engine.add(prefix+'bedding',bed,Y.M.identity(),'#8c9089',[10,15,0,.6]);
 for(const [i,g] of groups.entries())engine.add(prefix+'flags-'+i,g,Y.M.identity(),['#b9bab4','#bfc0b9','#b6b8b0'][i],[24,15,0,.78]);
}
function guide(e){
 const path=passage(e);if(!path)return null;
 const g=Y.Geo.ribbon(path.points,1.8,.32);
 // Taper beside each end of the twelve-metre flight. A full-width ribbon
 // there would overlap the taller stone risers beside the traversable line.
 const corners=[0,1,1,0,1,0];
 for(let i=0;i<g.v.length;i+=8){
  const vertex=i/8,centre=path.points[Math.floor(vertex/6)+corners[vertex%6]];
  const [along,out]=local(centre),near=Math.max(0,Math.min(1,(9.6-Math.abs(along))/2.75,(Math.abs(along)-4.4)/1.55,(5.5-out)/1.8));
  const widthScale=1-.64*near;
  g.v[i]=centre[0]+(g.v[i]-centre[0])*widthScale;
  g.v[i+2]=centre[1]+(g.v[i+2]-centre[1])*widthScale;
  const [u,v]=local([g.v[i],g.v[i+2]]),margin=Math.max(Math.abs(u)-half,v-front,back-v,0);
  const blend=Math.min(1,margin/2.5);
  g.v[i+1]=(offset(u,v,Y.CampusTerrain)+.035)*(1-blend)+.32*blend;
 }
 return g;
}
Y.ScienceOneForecourt={stairFlight,emit,cut,adjacent,passage,guide,prefix,joint};
})(YY);
