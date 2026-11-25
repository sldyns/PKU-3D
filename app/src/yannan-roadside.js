/* The university's 2024 Yannan Road film shows a paved walk, a yellow guide
 * strip and low seats along the planted edge. The sidewalk follows the southern
 * garden wall from the mapped west entrance to Xuesu North Third Street. */
(function(Y){'use strict';
function layout(){
 const road=Y.CAMPUS.features.find(f=>f.properties.pickId===77);
 const dorm=Y.CAMPUS.features.find(f=>f.properties.pickId===130);
 const wall=Y.YannanPerimeter319.input.segments.find(c=>c.id==='south-east-mapped-adjusted-display').localXZ;
 const [start,end]=wall,line=road.geometry.coordinates,half=road.properties.width/2;
 const edge=line.map((p,i)=>{
  const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  return [p[0]+half*dz/length,p[1]-half*dx/length];
 });
 const interpolate=(a,b,x)=>a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);
 function kerb(x){
  const j=edge.findIndex((q,i)=>i+1<edge.length&&q[0]<=x&&edge[i+1][0]>=x);
  if(j<0)throw Error('Yannan Road no longer spans the southern garden frontage');
  return interpolate(edge[j],edge[j+1],x);
 }
 const first=start[0],last=end[0],seatOrigin=dorm.properties.bounds[0]+1.6;
 function span(x){return kerb(x)-interpolate(start,end,x)-.21;}
 const stations=[first,first+1.8,...edge.map(p=>p[0]).filter(x=>x>first&&x<last),last-1.8,last].sort((a,b)=>a-b);
 return {first,last,seatOrigin,kerb,span,stations};
}
function approach(){
 const {seatOrigin,kerb}=layout(),x=seatOrigin+7.2,p=[x,kerb(x)-.64],target=[x+8.8,kerb(x+8.8)-3.5];
 return {p,yaw:Math.atan2(target[0]-p[0],p[1]-target[1]),pitch:-.086};
}
function emit(engine){
 const {first,last,seatOrigin,kerb,span,stations}=layout(),G=Y.Geo.Geometry;
 const path=new G(),guide=new G(),verge=new G(),base=new G(),edge=new G(),wood=new G();
 // The crossing landings flatten towards the mapped paths at both ends.
 const transition=x=>Math.min(1,(x-first)/1.8,(last-x)/1.8);
 const level=(x,d)=>.124+Math.min(1,d/2.2)*.035*transition(x);
 function point(x,d,y){
  const z=kerb(x)-d;return [x,Y.Landscape42.elevation(x,z)+y,z];
 }
 const bedFront=x=>span(x)-1.40;
 function sheet(g,a,b,from,to,h,uvOrigin=0){
  const loc=[[a,from(a)],[b,from(b)],[b,to(b)],[a,to(a)]];
  const ps=loc.map(([x,d])=>point(x,d,h(x,d))),uv=loc.map(([x,d])=>[x-first,d-uvOrigin]);
  g.tri(ps[0],ps[1],ps[2],uv.slice(0,3));g.tri(ps[0],ps[2],ps[3],[uv[0],uv[2],uv[3]]);
 }
 const zero=()=>0,guideNear=()=>.80,guideFar=()=>1.10;
 for(let j=1;j<stations.length;j++){
  const a=stations[j-1],b=stations[j];
  sheet(path,a,b,zero,guideNear,level);
  sheet(guide,a,b,guideNear,guideFar,level,.80);
  sheet(path,a,b,guideFar,bedFront,level);
  sheet(verge,a,b,bedFront,span,()=>.102);
  const da=bedFront(a),db=bedFront(b);
  path.quad(point(a,da,level(a,da)),point(b,db,level(b,db)),point(b,db,.102),point(a,da,.102));
 }
 // Along each seat the light stone plinth, charcoal end stones and narrow
 // timber strips have independent profiles. The planting remains open at
 // the ends. Intermediate caps and the longitudinal gaps catch real shadows.
 function block(g,a,b,near,far,bottom,top){
  const ends=[a,b].map(x=>{
   const d=bedFront(x),h=level(x,d);
   return [point(x,d+near,h+bottom),point(x,d+far,h+bottom),point(x,d+near,h+top),point(x,d+far,h+top)];
  });
  const [l,r]=ends;
  g.quad(l[2],r[2],r[3],l[3]);g.quad(l[0],r[0],r[2],l[2]);g.quad(r[1],l[1],l[3],r[3]);
  g.quad(l[1],l[0],l[2],l[3]);g.quad(r[0],r[1],r[3],r[2]);
 }
 for(const [start,length] of [[seatOrigin+4.8,10.1],[seatOrigin+22.0,12.2],[seatOrigin+43.6,13.1]]){
  const stop=start+length;
  block(base,start,stop,.025,.59,-.07,.344);
  for(const x of [start,stop-.68])block(edge,x,x+.68,0,.61,.344,.45);
  const inner=start+.69,n=Math.ceil((length-1.38)/2.5);
  for(let j=0;j<n;j++){
   const a=inner+j*(length-1.38)/n+.004,b=inner+(j+1)*(length-1.38)/n-.004;
   for(let k=0;k<7;k++)block(wood,a,b,.007+k*.087,.085+k*.087,.342,.443);
  }
 }
 const id=77,frame=Y.M.identity();
 for(const [name,g,col,mat] of [['paving',path,'#a3a49d',55],['guide',guide,'#ae995f',55],
  ['grass',verge,'#708462',23],['seat-base',base,'#b5b2a5',24],['seat-caps',edge,'#5b5f5a',24],['seat-wood',wood,'#907753',6]]){
  engine.add('site-walk-yannan-'+name,g,frame,col,[mat,id,0,0]);
 }
}
Y.YannanRoadside={layout,approach,emit};
})(YY);
