/* Northern forecourt, west of the forty steps. PKU venue staff photographed
 * the grooved ramp, piers and double-height rails in September 2008. The
 * December 2023 north elevation constrains the upper platform and stacked
 * slabs. Lower returns and the connection to grade are still obscured. */
(function(Y){'use strict';
const prefix='qiu-west-ramp-';
const west=-11.75,east=0,turn=1.55;
const left=west+turn,right=east-turn;
// Stair-local metres above plaza grade. The top strip meets the existing
// platform. Intermediate heights and pier sizes are visual fits.
const runs=[
 {near:11.4,far:13.05,l:5.00,r:4.30},
 {near:13.05,far:14.70,l:5.00,r:5.70},
 {near:14.70,far:16.35,l:6.40,r:5.70},
 {near:16.35,far:18.45,l:6.40,r:6.40}
];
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
 // The two outer sides and the closed noses of the confirmed switchbacks.
 // The bottom of the photographed section and the door-side platform end
 // carry no invented gate or connection to the unregistered lower flights.
 for(const [x,hs] of [[west+.05,[5,5,6.4,6.4]],[east-.05,[4.3,5.7,5.7,6.4]]]){
  for(let i=0;i<runs.length;i++){
   if(x>right&&i===3)continue;
   guard(x,runs[i].near+.06,hs[i],x,runs[i].far-.06,hs[i]);
  }
 }
 // At the middle plan boundary the adjoining runs differ in height. Guard
 // each exposed side, except where their equal-height end bays join.
 for(let i=0;i<runs.length-1;i++){
  const a=runs[i],b=runs[i+1];
  if(a.l!==b.l){guard(west+.05,a.far-.04,a.l,left,a.far-.04,a.l);guard(west+.05,b.near+.04,b.l,left,b.near+.04,b.l);}
  if(a.r!==b.r){guard(right,a.far-.04,a.r,east-.05,a.far-.04,a.r);guard(right,b.near+.04,b.r,east-.05,b.near+.04,b.r);}
 }
 const lowest=runs[0],highest=runs[3];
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
