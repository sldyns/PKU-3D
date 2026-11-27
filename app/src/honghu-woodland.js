/* South slope of Campus Scenery Pavilion. Lower axes are registered to the
   2026-11-16 Red Lake stone photograph. The rear roots are obscured. Terminal
   branches continue beyond the crop; the nearby 2019 canopy heights describe
   a group of crowns, not the height or species of either of these stems. */
(function(Y){'use strict';
const roots=[[-298.152,-314.210],[-297.559,-316.206]];
// x, height, z relative to the group root, followed by the woody radius (m).
const stems=[
 [[-0.008,0,0.001,0.0185],[-0.016,0.339,-0.009,0.0144],[-0.042,0.617,-0.061,0.0124],[-0.069,0.881,-0.111,0.0103],[-0.101,1.238,-0.201,0.0103],[-0.016,1.495,-0.301,0.0103],[0.084,1.788,-0.42,0.0103],[0.213,2.116,-0.487,0.0103]],
 [[0.012,0.006,-0.03,0.0144],[0.11,0.394,-0.09,0.0124],[0.226,0.892,-0.139,0.0103],[0.306,1.056,-0.198,0.0103],[0.317,1.256,-0.262,0.0103],[0.323,1.575,-0.348,0.0124],[0.345,1.916,-0.44,0.0082],[0.349,2.113,-0.512,0.0082]],
 [[0.026,-0.005,0.028,0.0124],[0.094,0.318,-0.015,0.0103],[0.155,0.64,-0.053,0.0082],[0.19,0.886,-0.108,0.0082],[0.2,1.067,-0.129,0.0062],[0.237,1.203,-0.215,0.0062],[0.28,1.408,-0.278,0.0062]],
 [[0,0,0,0.063],[0.03,0.321,-0.061,0.057],[0.029,0.693,-0.139,0.051],[-0.011,0.907,-0.213,0.042],[-0.059,1.125,-0.274,0.039],[-0.091,1.363,-0.32,0.036],[-0.079,1.546,-0.321,0.033],[-0.039,1.838,-0.402,0.03]],
 [[-0.056,0.038,-0.105,0.036],[-0.107,0.422,-0.149,0.03],[-0.136,0.755,-0.164,0.027],[-0.181,1.014,-0.209,0.024],[-0.234,1.28,-0.274,0.024],[-0.236,1.549,-0.3,0.021],[-0.255,1.832,-0.313,0.021]]
];
const groups=[0,0,0,1,1],counts=[8,8,7,12,10],pick=390;
const centre=[(roots[0][0]+roots[1][0])/2,(roots[0][1]+roots[1][1])/2];
const M=Y.M;
function hull(points){
 const turn=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
 const ascending=points.sort((p,q)=>p[0]-q[0]||p[1]-q[1]);
 function chain(seq){const ring=[];for(const p of seq){while(ring.length>1&&turn(ring.at(-2),ring.at(-1),p)<=0)ring.pop();ring.push(p);}return ring.slice(0,-1);}
 const ring=chain(ascending).concat(chain(ascending.slice().reverse()));return ring.concat([ring[0]]);
}
function basalRing(i){
 const [x,,z,r]=stems[i][0],[rx,rz]=roots[groups[i]];
 return Array.from({length:counts[i]},(_,k)=>{const a=k*Math.PI*2/counts[i];return [rx+x+r*Math.cos(a),rz+z+r*Math.sin(a)];});
}
function footprints(){return roots.map((_,group)=>({type:'Polygon',coordinates:[hull(stems.flatMap((_,i)=>groups[i]===group?basalRing(i):[]))]}));}
function emit(engine,localFloor){
 const wood=new Y.Geo.Geometry(),retained=new Y.Geo.Geometry(),flush=new Y.Geo.Geometry();
 wood.plantSeasons=15;retained.plantSeasons=7;flush.plantSeasons=3;
 const rng=M.rng(3901116),a=[1,0,0];
 function curvedLeader(points,radii){
  const curve=[],widths=[];
  for(let i=0;i<points.length-1;i++){
   const p=points[i],q=points[i+1],v=M.mul(M.sub(q,points[Math.max(0,i-1)]),.42);
   const w=M.mul(M.sub(points[Math.min(points.length-1,i+2)],p),.42);
   for(const t of [0,.333333,.666667]){
    const h=t*t*(3-2*t);
    curve.push(p.map((x,j)=>(1-h)*x+h*q[j]+t*(1-t)*((1-t)*v[j]-t*w[j])));
    widths.push(radii[i]+(radii[i+1]-radii[i])*t);
   }
  }
  curve.push(points.at(-1));widths.push(radii.at(-1));return [curve,widths];
 }
 function tube(points,radii,sides,basal){
  const rings=points.map((p,i)=>{
   const tangent=M.norm(M.sub(points[Math.min(points.length-1,i+1)],points[Math.max(0,i-1)]));
   const ref=Math.abs(tangent[0])>.88?[0,0,1]:a;
   const u=M.norm(M.sub(ref,M.mul(tangent,M.dot(ref,tangent)))),v=M.cross(u,tangent);
   return Array.from({length:sides},(_,k)=>{
    const angle=k*Math.PI*2/sides,normal=M.add(M.mul(u,Math.cos(angle)),M.mul(v,Math.sin(angle)));
    const q=M.add(p,M.mul(normal,radii[i]));
    if(i===0&&basal){
     const [x,z]=basal[k],floor=localFloor(x,z);
     if(!Number.isFinite(floor))throw Error('Missing pavilion soil on a stem contact ring');
     q[0]=x-centre[0];q[2]=z-centre[1];q[1]=floor-.010;
    }
    return {q,normal};
   });
  });
  for(let i=1;i<rings.length;i++){
   const lo=rings[i-1],hi=rings[i];
   for(let k=0;k<sides;k++){
    const j=(k+1)%sides,A=lo[k],B=hi[k],C=hi[j],D=lo[j];
    wood.tri(A.q,B.q,C.q,undefined,[A.normal,B.normal,C.normal]);
    wood.tri(A.q,C.q,D.q,undefined,[A.normal,C.normal,D.normal]);
   }
  }
 }
 function blade(mesh,p,vec,span,twist){
  const u=M.norm(vec),right=M.norm(M.cross(u,[Math.sin(twist),1,Math.cos(twist)]));
  const q=(t,w,y)=>M.add(M.add(p,M.mul(u,t)),M.add(M.mul(right,w),[0,y,0]));
  const left=q(span*.38,span*.30,0),rightSide=q(span*.38,-span*.30,0);
  const ridge=q(span*.48,0,span*.045),tip=q(span,0,-span*.085);
  mesh.tri(p,left,ridge);mesh.tri(p,ridge,rightSide);mesh.tri(left,tip,ridge);mesh.tri(ridge,tip,rightSide);
 }
 function twig(p,v,thick,leaves){
  const end=M.add(p,v),elbow=M.lerp(p,end,.48);elbow[1]+=Math.hypot(...v)*.09;
  tube([p,elbow,end],[thick,thick*.60,.00065],5);
  if(!leaves)return;
  const az=Math.atan2(v[2],v[0]);
  for(let j=1;j<=6;j++){
   const from=M.lerp(elbow,end,j/7),yaw=az+(j%2?1:-1)*(.53+.5*rng());
   const dir=[Math.cos(yaw),.05+.41*rng(),Math.sin(yaw)];
   blade(j%3===1?retained:flush,from,dir,.044+.047*rng(),yaw+.65);
  }
 }
 function bough(p,az,reach,rise,radius,forks){
  const end=[p[0]+Math.cos(az)*reach,p[1]+rise,p[2]+Math.sin(az)*reach];
  const elbow=M.lerp(p,end,.46);elbow[1]-=.12*rise;
  tube([p,elbow,end],[radius,radius*.58,.0014],7);
  for(let k=0;k<forks;k++){
   const f=(k+1)/(forks+1),side=az+(k%2?1:-1)*(.50+.48*rng());
   const len=reach*(.21+.35*rng()),vy=rise*(.12+.26*rng());
   twig(M.lerp(elbow,end,f),[Math.cos(side)*len,vy,Math.sin(side)*len],Math.min(.006,radius*.30),true);
  }
 }
 for(const [i,line] of stems.entries()){
  const group=groups[i],[x,z]=roots[group],base=localFloor(x,z);
  if(!Number.isFinite(base))throw Error('Missing rendered pavilion soil at observed tree root');
  const points=line.map(([u,h,v])=>[x-centre[0]+u,base+h,z-centre[1]+v]),radii=line.map(v=>v[3]);
  // Extend the observed axes into fine tapering leaders above the photograph.
  // No complete generic crown is added behind the eave.
  const last=points.at(-1),rise=[1.55,1.40,1.18,3.42,2.58][i],axis=[[-.32,-.22],[.36,.13],[-.28,.32],[.54,-.42],[-.76,-.24]][i];
  for(const t of [.34,.71,1]){
   points.push([last[0]+axis[0]*t**1.3,last[1]+rise*t,last[2]+axis[1]*t]);
   radii.push(line.at(-1)[3]*(1-.94*t));
  }
  const [curve,widths]=curvedLeader(points,radii);
  tube(curve,widths,counts[i],basalRing(i));
  // Branch from the exact swept centreline. The chord between two measured
  // knots can pass outside these slender, curved leaders.
  function junction(y){
   const j=curve.findIndex(p=>p[1]>=y);
   if(j<=0)return j===0?curve[0]:curve.at(-1);
   const lo=curve[j-1],hi=curve[j];
   return M.lerp(lo,hi,(y-lo[1])/(hi[1]-lo[1]));
  }
  // Keep the lower runs readable through the sparse leaves seen in November.
  const low=points[Math.floor(line.length*.56)],high=points[line.length-1];
  const leftAz=[2.74,2.22,-2.48,-.33,2.93][i];
  twig(low,[Math.cos(leftAz)*.30,.41,Math.sin(leftAz)*.30],group?.005:.003,true);
  bough(junction(low[1]+(high[1]-low[1])*.72),leftAz+.24,group?.71:.39,group?.74:.52,group?.013:.006,3);
  for(let j=0;j<(group?8:5);j++){
   const t=(j+.35)/(group?8:5),p=junction(high[1]+(points.at(-1)[1]-high[1])*t);
   const angle=leftAz+j*2.39996,reach=(group?.99:.51)*(1-.54*t)*(.8+.37*rng());
   bough(p,angle,reach,(group?1.06:.59)*(1-.52*t),(.009+.007*group)*(1-.64*t),group?5:4);
  }
 }
 const m=M.transform([centre[0],0,centre[1]]);
 engine.add('honghu-woodland-stems',wood,m,'#61594b',[6,pick,0,0]);
 // These twigs and their leaves are authored together in metres. The stock
 // normalized-crown wind transform would carry the leaves off their petioles.
 engine.add('honghu-woodland-leaf-tips',retained,m,'#73824c',[45,pick,0,0],[0,-2,1,1]);
 engine.add('honghu-woodland-leaf-flush',flush,m,'#637d47',[45,pick,0,0],[0,-2,1,1]);
}
Y.HonghuWoodland={emit,footprints};
})(YY);
