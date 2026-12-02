/* Huang Ting Fang Building, east courtyard, September 2013. The short
 * north return is visible up to the first slit window before parked cars
 * hide the base. The south wing has a pale stretch between two shrubs.
 * Width and heights are fits to the wall axes and the northern corner foot. */
(function(Y){
'use strict';
const prefix='site-verge-science183-east-planter-';
const stoneKey=prefix+'stone',floor=.10,cap=.34,soil=.295;
// Each section runs from the wall to the outer kerb. The shared diagonal
// section mitres the corner of the northern bed without overlapping caps.
const east=(u,v)=>[[u,v],[u+.80,v]];
const north=[
 [[-.48,-24.66],[-.48,-25.35]],
 [[2.085,-24.66],[2.885,-25.35]],
 [[2.085,-7.94],[2.885,-7.61]]
];
const south=[east(2.29,3.80),east(2.29,32.95)];
const point=(section,q,h)=>{
 const [u,v]=Y.M.lerp(section[0],section[1],q),[x,z]=Y.ScienceTeachingEastSteps.point(u,v);
 return [x,h,z];
};
function footprints(){
 return [north,south].map(path=>{
  const ring=[...path.map(s=>s[0]),...path.map(s=>s[1]).reverse()];
  return [...ring,ring[0]].map(([u,v])=>Y.ScienceTeachingEastSteps.point(u,v));
 });
}
function bed(stone,earth,path){
 const faces=[[1,floor,1,cap],[1,cap,.84,cap],[.84,cap,.84,soil]];
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i];
  for(const [q,h,r,y] of faces)stone.quad(point(a,q,h),point(a,r,y),point(b,r,y),point(b,q,h));
  earth.quad(point(a,.84,soil),point(a,0,soil),point(b,0,soil),point(b,.84,soil));
 }
 for(const [s,start] of [[path[0],true],[path.at(-1),false]]){
  const end=[point(s,0,floor),point(s,0,soil),point(s,.84,soil),point(s,.84,floor)];
  stone.quad(...(start?end:end.reverse()));
  const rim=[point(s,.84,floor),point(s,.84,cap),point(s,1,cap),point(s,1,floor)];
  stone.quad(...(start?rim:rim.reverse()));
 }
}
function shrubs(mesh,path,rng){
 // Dark, dense lower sides and an irregular clipped shoulder use the same
 // opaque foliage material as the shop planters at Science Building Two.
 const profile=[[.055,0],[.04,.46],[.14,.88],[.36,.98],[.63,1],[.86,.84],[.93,.47],[.9,0]];
 let prev,first;
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i];
  const length=Math.hypot(b[1][0]-a[1][0],b[1][1]-a[1][1]),n=Math.ceil(length/.28);
  for(let j=i===1?0:1;j<=n;j++){
   const mid=a.map((p,k)=>Y.M.lerp(p,b[k],j/n));
   // Both panoramas show two higher clumps along the northern strip.
   const t=mid[1][1];
   const clumps=.12*Math.exp(-((t+15.35)**2)/.43)+.08*Math.exp(-((t+18.6)**2)/.28);
   const h=.515+clumps+.035*Math.sin(j*.54+i)+.052*rng();
   const section=profile.map(([q,v])=>point(mid,q+.042*(rng()-.5),soil+.005+h*v+.036*rng()));
   if(prev)for(let k=1;k<section.length;k++)mesh.quad(prev[k-1],section[k-1],section[k],prev[k]);
   if(!first)first=section;
   prev=section;
  }
 }
 for(const ring of [first,prev.slice().reverse()]){
  for(let i=2;i<ring.length;i++)mesh.tri(ring[0],ring[i-1],ring[i]);
 }
}
function emit(engine){
 const stone=new Y.Geo.Geometry(),earth=new Y.Geo.Geometry(),hedge=new Y.Geo.Geometry(),rng=Y.M.rng(1830920);
 for(const path of [north,south])bed(stone,earth,path);
 shrubs(hedge,north,rng);
 for(const [a,b] of [[4.16,20.08],[25.28,31.95]])shrubs(hedge,[east(2.29,a),east(2.29,b)],rng);
 for(const [name,mesh,color,material] of [['stone',stone,'#c2bead',24],['soil',earth,'#766855',38],['hedge',hedge,'#526442',33]])
  engine.add(prefix+name,mesh,Y.M.identity(),color,[material,183,0,0]);
}
Y.ScienceTeachingEastPlanting={emit,stoneKey,footprints};
})(YY);
