/* East court of Huang Ting Fang Building. Registered September 2013 street views
 * show a pale four-rise flight, a level landing and a dark plinth side.
 * The recess on way/444991872 meets way/1159305375. Dimensions and rail
 * spacing are fitted to the photographs, not surveyed. */
(function(Y){
'use strict';
const origin=[297.274,180.020],angle=Math.atan2(.393,8.839);
const frame=Y.M.transform([origin[0],0,origin[1]],[1,1,1],angle);
// Positions below are in the original OSM wall frame. Three Science Road
// stations resolve both ends of the nosings, further north than the map notch.
const north=-7.02,south=3.52,back=1.71,going=.30,rise=.127,top=.51;
const landing=v=>5.09+.34*(v-north)/(south-north);
const prefix='science183-east-stair-';
function point(out,along){
 return [origin[0]+frame[0]*out+frame[8]*along,origin[1]+frame[2]*out+frame[10]*along];
}
const walkArea={pickId:183,ring:[[back,north],[landing(north)+3*going,north],
 [landing(south)+3*going,south],[back,south],[back,north]].map(([u,v])=>point(u,v))};
const visitorStop=point(2.14,.40),approachTurn=point(9.9,.40);

function handrail(g,path,v,radius){
 // Each path lies in the vertical plane of its rail. Shared rings make the
 // sloping handrail continuous where it turns onto the level landing.
 const rings=path.map(([u,y],i)=>{
  const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)];
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const dx=(a[1]-b[1])/length,dy=(b[0]-a[0])/length;
  return Array.from({length:8},(_,j)=>{
   const t=j*Math.PI/4,r=radius*Math.cos(t);
   return [u+r*dx,y+r*dy,v+radius*Math.sin(t)];
  });
 });
 for(let i=1;i<rings.length;i++)for(let j=0;j<8;j++){
  const k=(j+1)%8;
  g.quad(rings[i-1][j],rings[i-1][k],rings[i][k],rings[i][j]);
 }
 for(let j=1;j<7;j++){
  g.tri(rings[0][0],rings[0][j+1],rings[0][j]);
  g.tri(rings.at(-1)[0],rings.at(-1)[j],rings.at(-1)[j+1]);
 }
}

function emit(engine){
 const stone=new Y.Geo.Geometry(),side=new Y.Geo.Geometry(),rail=new Y.Geo.Geometry();
 const bottom=-.24,cap=.055;
 for(let i=0;i<4;i++){
  const start=v=>i?landing(v)+(i-1)*going:back,end=v=>landing(v)+i*going;
  const y=top-i*rise;
  const lower=i===3?bottom:y-rise;
  stone.quad([start(north),y,north],[start(south),y,south],[end(south),y,south],[end(north),y,north]);
  stone.quad([end(north),lower,north],[end(north),y,north],[end(south),y,south],[end(south),lower,south]);
  // The image resolves a light cap over a darker plinth on the exposed end.
  for(const v of [north,south]){
   const edge=(g,lo,hi)=>{
    const face=[[start(v),lo,v],[end(v),lo,v],[end(v),hi,v],[start(v),hi,v]];
    if(v===north)face.reverse();
    g.quad(...face);
   };
   edge(stone,y-cap,y);
   edge(side,bottom,y-cap);
  }
 }
 for(const v of [north+.12,south-.12]){
  const front=landing(v)+3*going-.06,bend=landing(v)-.025,rear=back+.24;
  for(const [h,r] of [[.86,.025],[.44,.017]]){
   handrail(rail,[[rear,top+h],[bend,top+h],[front,top-3*rise+h]],v,r);
  }
  for(const [u,y] of [[rear,top],[(rear+bend)/2,top],[bend,top],[front,top-3*rise]]){
   handrail(rail,[[u,y],[u,y+.86]],v,.021);
  }
 }
 engine.add(prefix+'stone',stone,frame,'#c6c5b8',[24,183,0,.58]);
 engine.add(prefix+'side',side,frame,'#777b78',[24,183,0,.52]);
 engine.add(prefix+'rail',rail,frame,'#a1a7a4',[29,183,0,.72]);
}
Y.ScienceTeachingEastSteps={emit,point,walkArea,visitorStop,approachTurn};
})(YY);
