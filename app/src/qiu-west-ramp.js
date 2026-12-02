/* Northern forecourt, west of the forty steps. PKU venue staff photographed
 * the grooved ramp, piers and double-height rails in September 2008. The
 * September 2013 views from the north and northwest locate the alternating
 * lower landings alongside the stair, with a grass strip in front of them.
 * Three satellite acquisitions constrain the transverse bays. The December
 * 2023 north elevation constrains the top deck. Heights are image fits. */
(function(Y){'use strict';
const prefix='qiu-west-ramp-';
const west=-11.75,east=0,turn=1.55;
const left=west+turn,right=east-turn;
// Stair-local metres above plaza grade. The top strip meets the existing
// platform. Intermediate heights and pier sizes are visual fits.
// Six lower flights occupy the strip north of the three established upper
// flights. At the front the east end meets the plaza beside the main stair.
// The west end turns over the planted margin; the grass is not an entrance.
// The adjoining plaza stone at the east mouth is 0.079–0.082 m above
// the stair datum across the 1.55 m entrance width.
const bay=1.65,first=1.5,entry=.08,lowerRise=(4.30-entry)/6;
const runs=Array.from({length:6},(_,i)=>{
 const low=entry+i*lowerRise,high=i===5?4.30:entry+(i+1)*lowerRise;
 return {near:first+i*bay,far:first+(i+1)*bay,l:i%2?low:high,r:i%2?high:low};
}).concat([
 {near:11.4,far:13.05,l:5.00,r:4.30},
 {near:13.05,far:14.70,l:5.00,r:5.70},
 {near:14.70,far:16.35,l:6.40,r:5.70},
 {near:16.35,far:18.45,l:6.40,r:6.40}
]);
function collisionPart(key,rows,i){
 if(rows[i+21]!==40||!key.startsWith(prefix))return null;
 return key===prefix+'deck'?'stair':'wall';
}
function emit(engine){
 const deck=new Y.Geo.Geometry(),piers=new Y.Geo.Geometry(),rails=new Y.Geo.Geometry();
 function prism(mesh,x0,x1,z0,z1,b0,b1,h0,h1){
  const a=[x0,h0,z0],b=[x1,h1,z0],c=[x1,h1,z1],d=[x0,h0,z1];
  const e=[x0,b0,z0],f=[x1,b1,z0],g=[x1,b1,z1],h=[x0,b0,z1];
  mesh.quad(a,d,c,b);mesh.quad(e,f,g,h);mesh.quad(a,b,f,e);
  mesh.quad(b,c,g,f);mesh.quad(c,d,h,g);mesh.quad(d,a,e,h);
 }
 const thickness=.27,edge=.085;
 function slab(x0,x1,z0,z1,h0,h1){
  prism(deck,x0,x1,z0,z1,h0-thickness,h1-thickness,h0,h1);
 }
 // Tubular guards follow the rendered slab edges. Hexagonal sections retain
 // a round glint at close range without one draw submission per spindle.
 function tube(a,b,r){
  const axis=Y.M.norm(Y.M.sub(b,a));
  const ref=Math.abs(axis[1])>.9?[1,0,0]:[0,1,0];
  const u=Y.M.norm(Y.M.cross(axis,ref)),v=Y.M.cross(axis,u);
  const ring=(c,j)=>c.map((n,k)=>n+r*(u[k]*Math.cos(j*Math.PI/3)+v[k]*Math.sin(j*Math.PI/3)));
  for(let j=0;j<6;j++)rails.quad(ring(a,j),ring(a,j+1),ring(b,j+1),ring(b,j));
 }
 // The stone upstand follows every exposed deck edge and stops at the
 // openings. On the venue photograph the posts sit in the granite kerb.
 function guard(x0,z0,h0,x1,z1,h1){
  const hw=.054;
  if(x0===x1)prism(piers,x0-hw,x0+hw,z0,z1,h0-.012,h0-.012,h0+.085,h0+.085);
  else prism(piers,x0,x1,z0-hw,z0+hw,h0-.012,h1-.012,h0+.085,h1+.085);
  for(const [dy,r] of [[.57,.024],[.93,.031]])tube([x0,h0+dy,z0],[x1,h1+dy,z1],r);
  const n=Math.ceil(Math.hypot(x1-x0,z1-z0)/1.75);
  for(let j=0;j<=n;j++){
   const f=j/n,x=x0+(x1-x0)*f,z=z0+(z1-z0)*f,y=h0+(h1-h0)*f;
   tube([x,y,z],[x,y+.93,z],.032);
  }
 }
 const lowest=runs[0],highest=runs.at(-1);
 for(const run of runs){
  slab(left,right,run.near,run.far,run.l,run.r);
  for(const z of [run.near+edge,run.far-edge])guard(left,z,run.l,right,z,run.r);
  const x=(left+right)/2,z=(run.near+run.far)/2,h=(run.l+run.r)/2;
  if(h>thickness){
   const halfWidth=.20,soffit=h-thickness;
   const edgeRise=halfWidth*(run.r-run.l)/(right-left);
   prism(piers,x-halfWidth,x+halfWidth,z-.22,z+.22,-.28,-.28,soffit-edgeRise,soffit+edgeRise);
  }
 }
 // Each pair of equal-height ends is one full-width turning platform.
 // The northwest photograph shows the outer nose projecting past its pier;
 // the university close-up shows a thicker stone beam above a square post.
 for(const [side,x0,x1] of [['l',west,left],['r',right,east]]){
  const outside=(side==='l'?x0+edge:x1-edge);
  for(let i=0;i<runs.length;i++){
   const a=runs[i],next=runs[i+1],h=a[side];
   const matched=next&&Math.abs(h-next[side])<1e-6;
   const end=matched?runs[++i]:a;
   slab(x0,x1,a.near,end.far,h,h);
   if(h>thickness){
    const x=(x0+x1)/2,z=(a.near+end.far)/2,soffit=h-thickness;
    prism(piers,x-.30,x+.30,a.near+.06,end.far-.06,soffit-.16,soffit-.16,soffit,soffit);
    prism(piers,x-.25,x+.25,z-.29,z+.29,-.28,-.28,soffit-.16,soffit-.16);
   }
   // Only the east side of the top platform gives onto the stair terrace.
   if(!(side==='r'&&a===highest))guard(outside,a.near+edge,h,outside,end.far-edge,h);
   const start=side==='l'?outside:x0,stop=side==='l'?x1:outside;
   if(!(a===lowest&&side==='r'))guard(start,a.near+edge,h,stop,a.near+edge,h);
   guard(start,end.far-edge,h,stop,end.far-edge,h);
   if(matched){
    // Both handrails return around the dividing nose. Leave the passage
    // around it clear for the next flight.
    const x=side==='l'?x1:x0,sign=side==='l'?-1:1;
    for(const [dy,radius] of [[.57,.024],[.93,.031]]){
     let last=[x,h+dy,a.far-edge];
     for(let j=1;j<=6;j++){
      const angle=j*Math.PI/6;
      const p=[x+sign*edge*Math.sin(angle),h+dy,a.far-edge*Math.cos(angle)];
      tube(last,p,radius);last=p;
     }
    }
   }
  }
 }
 slab(right,east,0,first,entry,entry);
 const matrix=Y.QiuNorthSteps.westFrame();
 for(const [key,mesh,color,mat] of [['deck',deck,'#ae9e94',10],['piers',piers,'#a6988c',24],['guard',rails,'#a4abaa',37]]){
  engine.add(prefix+key,mesh,matrix,color,[mat,40,0,.8]);
 }
}
Y.QiuWestRamp={emit,collisionPart};
})(YY);
