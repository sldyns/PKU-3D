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
 function slab(x0,x1,z0,z1,h0,h1){
  prism(deck,x0,x1,z0,z1,h0-.22,h1-.22,h0,h1);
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
 function guard(x0,z0,h0,x1,z1,h1){
  for(const [dy,r] of [[.57,.024],[.93,.031]])tube([x0,h0+dy,z0],[x1,h1+dy,z1],r);
  const n=Math.ceil(Math.hypot(x1-x0,z1-z0)/1.75);
  for(let j=0;j<=n;j++){
   const f=j/n,x=x0+(x1-x0)*f,z=z0+(z1-z0)*f,y=h0+(h1-h0)*f;
   tube([x,y,z],[x,y+.93,z],.032);
  }
 }
 for(const run of runs){
  slab(left,right,run.near,run.far,run.l,run.r);
  slab(west,left,run.near,run.far,run.l,run.l);
  slab(right,east,run.near,run.far,run.r,run.r);
  // Keep the passage across each alternating turning landing open.
  for(const side of ['near','far']){
   const z=run[side]+(side==='near'?.04:-.04);
   guard(left,z,run.l,right,z,run.r);
  }
  for(const x of [left+.28,-5.65,right-.28]){
   const h=run.l+(run.r-run.l)*(x-left)/(right-left);
   const z=(run.near+run.far)/2;
   prism(piers,x-.17,x+.17,z-.18,z+.18,-.28,-.28,h-.20,h-.20);
  }
 }
 // The narrow entry pavement joins the existing north plaza ending at z=0.
 // Outer guards enclose each turn, apart from the side opening onto the top
 // terrace. The east end of the first bay stays open towards the plaza.
 slab(right,east,0,first,entry,entry);
 const lowest=runs[0],highest=runs.at(-1);
 for(const run of runs){
  guard(west+.05,run.near+.06,run.l,west+.05,run.far-.06,run.l);
  if(run!==highest)guard(east-.05,run.near+.06,run.r,east-.05,run.far-.06,run.r);
 }
 // At the middle plan boundary the adjoining runs differ in height. Guard
 // each exposed side, except where their equal-height end bays join.
 for(let i=0;i<runs.length-1;i++){
  const a=runs[i],b=runs[i+1];
  if(a.l!==b.l){guard(west+.05,a.far-.04,a.l,left,a.far-.04,a.l);guard(west+.05,b.near+.04,b.l,left,b.near+.04,b.l);}
  if(a.r!==b.r){guard(right,a.far-.04,a.r,east-.05,a.far-.04,a.r);guard(right,b.near+.04,b.r,east-.05,b.near+.04,b.r);}
 }
 guard(west+.05,lowest.near+.04,lowest.l,left,lowest.near+.04,lowest.l);
 guard(west+.05,highest.far-.04,highest.l,left,highest.far-.04,highest.l);
 guard(right,highest.far-.04,highest.r,east-.05,highest.far-.04,highest.r);
 const matrix=Y.QiuNorthSteps.westFrame();
 for(const [key,mesh,color,mat] of [['deck',deck,'#aaa498',10],['piers',piers,'#a5a297',24],['guard',rails,'#a4abaa',37]]){
  engine.add(prefix+key,mesh,matrix,color,[mat,40,0,.8]);
 }
}
Y.QiuWestRamp={emit,collisionPart};
})(YY);
