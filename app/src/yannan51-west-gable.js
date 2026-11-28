/* Yannan 51, round-numbered west gable directly behind the Flower Temple
 * tablets. PKU Estates locates the pair on the west side of No. 51. The
 * approach, front and oblique views in the April 2025 walking film resolve
 * the red verge, slim upper lights, grouped lower sash and green drains.
 * https://fdcb.pku.edu.cn/yyww/wwxx/6b647accaf9a47c789793d785785200c.htm
 * https://www.bilibili.com/video/BV1UNdzYMEwF/ at 06:57–07:06.
 * Bay widths, return depths and paint are photographic fits. The lower
 * adjoining wing is left as documented by the existing building model. */
(function(Y){
'use strict';
const owner=258,G=Y.Geo,M=Y.M;
// The prepared 51 west gable's horizontal basis: u is south and v is west.
const x0=-125.702515,z0=330.905396,cos=.99990563,sin=.01373785;
const face=.757,mid=.40,half=6.55,eave=6.73,rise=3.21;
const roofY=u=>eave+rise*(1-Math.abs(u-mid)/half);
// Existing roof ridge and eaves in this same west-gable frame.
const existingY=u=>7.695-.16275*Math.abs(u);
const toWorld=(u,y,v)=>[x0+u*sin-v*cos,y,z0+u*cos+v*sin];
const mount=M.transform([x0,0,z0],[1,1,1],Math.atan2(-cos,sin));
function emit(engine){
 const mesh=(name,g,color,mat)=>engine.add('yannan51-west-'+name,g,mount,color,[mat,owner,0,0]);
 const brick=new G.Geometry(),sash=new G.Geometry(),glass=new G.Geometry(),sills=new G.Geometry();
 const tile=new G.Geometry(),verge=new G.Geometry(),drain=new G.Geometry();
 const faceQuad=(g,l,r,b,t,d)=>g.quad([l,b,d],[r,b,d],[r,t,d],[l,t,d]);
 function box(g,l,r,b,t,back,front){
  faceQuad(g,l,r,b,t,front);
  g.quad([r,b,back],[l,b,back],[l,t,back],[r,t,back]);
  g.quad([l,b,back],[l,b,front],[l,t,front],[l,t,back]);
  g.quad([r,b,front],[r,b,back],[r,t,back],[r,t,front]);
  g.quad([l,t,front],[r,t,front],[r,t,back],[l,t,back]);
  g.quad([l,b,back],[r,b,back],[r,b,front],[l,b,front]);
 }
 const low=mid-half,high=mid+half;
 function windowBand(openings,b,t){
  let last=low;
  for(const [u,width,lower] of openings){
   const l=u-width/2,r=u+width/2;
   faceQuad(brick,last,l,b,t,face);last=r;
   // Front masonry turns into an actual setback before the sash/glazing.
   brick.quad([l,b,face],[l,b,face-.135],[l,t,face-.135],[l,t,face]);
   brick.quad([r,b,face-.135],[r,b,face],[r,t,face],[r,t,face-.135]);
   brick.quad([l,t,face-.135],[r,t,face-.135],[r,t,face],[l,t,face]);
   box(sills,l-.055,r+.055,b-.079,b+.015,face-.143,face+.080);
   const depth=face-.086;
   for(const x of [l+.028,r-.028])box(sash,x-.028,x+.028,b,t,depth-.05,depth+.025);
   for(const y of [b+.035,t-.040])box(sash,l,r,y-.035,y+.035,depth-.05,depth+.025);
   const transom=t-(lower?.48:.43);
   box(sash,l+.035,r-.035,transom-.022,transom+.022,depth-.04,depth+.02);
   if(lower){
    box(sash,u-.049,u+.049,b,t,depth-.025,depth+.029);
    for(const x of [u-width*.25,u+width*.25])
     box(sash,x-.016,x+.016,b+.04,t-.04,depth-.042,depth-.012);
   }
   // Upper windows are narrow sash. The front-facing pairs below have a
   // substantial central division and a secondary meeting rail.
   faceQuad(glass,l+.025,r-.025,b+.032,t-.038,depth-.045);
  }
  faceQuad(brick,last,high,b,t,face);
 }
 faceQuad(brick,low,high,.01,1.02,face);
 windowBand([[mid-2.78,2.45,true],[mid+2.78,2.45,true]],1.02,2.87);
 faceQuad(brick,low,high,2.87,3.73,face);
 windowBand([-4.54,-2.27,0,2.27,4.54].map(u=>[mid+u,.88,false]),3.73,5.50);
 faceQuad(brick,low,high,5.50,eave,face);
 // Two shallow brick string courses visible above the window bands.
 for(const y of [3.20,5.86])box(brick,low,high,y,y+.075,face-.012,face+.047);
 brick.tri([low,eave,face],[high,eave,face],[mid,eave+rise,face]);
 for(const u of [low,high]){
  const a=[u,.01,face],b=[u,.01,-.06],c=[u,eave,-.06],d=[u,eave,face];
  if(u===low)brick.quad(b,a,d,c);else brick.quad(a,b,c,d);
 }
 // Carry the west projection back into the recorded roof planes. The
 // geometry ends where it meets the original roof; the original ridge,
 // rear gable, main body, south porch and its threshold retain their draws.
 const stations=[low-.24,low,0,mid,high,high+.24].sort((a,b)=>a-b);
 const sections=[[1.03,1],[-1.20,1],[-4.45,0]];
 const height=(u,t)=>existingY(u)+.014+t*(roofY(u)-existingY(u));
 for(let s=1;s<stations.length;s++){
  const a=stations[s-1],b=stations[s];
  for(let i=1;i<sections.length;i++){
   const [front,t]=sections[i-1],[back,q]=sections[i];
   tile.quad([a,height(a,t),front],[b,height(b,t),front],[b,height(b,q),back],[a,height(a,q),back]);
  }
  // Deep red bargeboard and its thinner projecting top lip run up both
  // slopes. The soffit joins the front wall to the visible timber fascia.
  const ya=roofY(a),yb=roofY(b);
  verge.quad([a,ya-.16,1.041],[b,yb-.16,1.041],[b,yb+.028,1.041],[a,ya+.028,1.041]);
  verge.quad([a,ya+.028,1.055],[b,yb+.028,1.055],[b,yb+.028,.97],[a,ya+.028,.97]);
  verge.quad([a,ya-.16,face],[b,yb-.16,face],[b,yb-.16,1.041],[a,ya-.16,1.041]);
 }
 // Both sloping verges terminate at metal rainwater pipes.
 function pipe(points,radius){
  const rings=points.map((p,i)=>{
   const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],t=M.norm(M.sub(b,a));
   const x=M.norm(M.cross(t,[0,0,1])),q=M.cross(t,x);
   return Array.from({length:14},(_,j)=>p.map((v,k)=>v+radius*(Math.cos(2*Math.PI*j/14)*x[k]+Math.sin(2*Math.PI*j/14)*q[k])));
  });
  for(let i=1;i<rings.length;i++)for(let j=0;j<14;j++){
   const k=(j+1)%14;drain.quad(rings[i-1][j],rings[i-1][k],rings[i][k],rings[i][j]);
  }
 }
 for(const [u,sign] of [[low+.13,-1],[high-.13,1]]){
  const v=face+.086;
  pipe([[u+sign*.22,eave+.02,.65],[u+sign*.18,eave-.13,.83],[u,eave-.32,v],
        [u,.45,v],[u+sign*.045,.31,v+.035],[u+sign*.25,.28,v+.095]],.060);
  for(const h of [.99,3.13,5.39])box(drain,u-.079,u+.079,h-.032,h+.032,face-.004,v+.063);
 }
 const plaque=new G.Geometry(),digits=new G.Geometry(),pY=eave+.52,rad=.246,depth=face+.038;
 for(let i=0;i<40;i++){
  const a=i*Math.PI/20,b=(i+1)*Math.PI/20;
  const point=(angle,z)=>[mid+rad*Math.cos(angle),pY+rad*Math.sin(angle),z];
  plaque.tri([mid,pY,depth],point(a,depth),point(b,depth));
  plaque.quad(point(a,face),point(b,face),point(b,depth),point(a,depth));
 }
 function stroke(path){
  for(let i=1;i<path.length;i++){
   const [p,q]=[path[i-1],path[i]],dx=q[0]-p[0],dy=q[1]-p[1],k=.0115/Math.hypot(dx,dy);
   const at=(p,s)=>[mid+p[0]-s*dy*k,pY+p[1]+s*dx*k,depth+.004];
   digits.quad(at(p,-1),at(q,-1),at(q,1),at(p,1));
  }
 }
 stroke([[-.010,.103],[-.103,.103],[-.107,.011],[-.061,.023],[-.020,.008],[-.010,-.030],[-.017,-.065],[-.051,-.092],[-.092,-.088],[-.112,-.067]]);
 stroke([[.021,.066],[.069,.105],[.069,-.096]]);stroke([[.035,-.096],[.104,-.096]]);
 mesh('gable-brick',brick,'#9c9c91',30);mesh('red-sash',sash,'#713e33',20);mesh('glass',glass,'#5b6b68',5);
 mesh('stone-sills',sills,'#adac9d',24);mesh('return-roof',tile,'#966c51',19);mesh('red-verge',verge,'#83483c',20);
 mesh('green-drains',drain,'#487151',29);mesh('number-disc',plaque,'#873f3d',24);mesh('number-51',digits,'#ddd6bd',24);
}
Y.Yannan51WestGable={emit,toWorld};
})(YY);
