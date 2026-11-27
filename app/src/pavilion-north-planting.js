/* North foreground of the Campus Scenery Pavilion, November 16, 2026.
   The fork axes fit one photograph. Both roots are cropped or hidden, so
   their depth is constrained by the fitted camera and the exposed soil
   on the pavilion side of path 215. The background canopy is separate. */
(function(Y){'use strict';
const M=Y.M;
const tree=[-296.601,-337.836],shrub=[-297.461,-337.856];
// Traced leader and side axes, metres relative to the left-hand root.
const axes=[
[[0.001,0.000,0.002],[-0.005,0.105,-0.005],[0.002,0.185,-0.010],[-0.006,0.298,-0.019],[0.011,0.498,-0.015],[-0.025,0.634,-0.003],[-0.091,0.844,-0.021],[-0.138,0.999,-0.000],[-0.174,1.168,0.016],[-0.157,1.373,0.009],[-0.101,1.486,0.001]],
[[0.002,0.185,-0.010],[0.097,0.333,-0.060],[0.200,0.481,-0.100],[0.303,0.587,-0.112],[0.383,0.699,-0.122],[0.512,0.744,-0.127],[0.650,0.797,-0.114]],
[[-0.006,0.298,-0.019],[-0.068,0.353,0.052],[-0.149,0.478,0.082],[-0.217,0.625,0.117],[-0.301,0.759,0.156],[-0.450,0.801,0.200],[-0.586,0.873,0.237]],
[[0.011,0.498,-0.015],[0.099,0.590,-0.002],[0.192,0.668,-0.008],[0.292,0.780,-0.021],[0.319,0.901,-0.026]],
[[-0.091,0.844,-0.021],[-0.013,0.930,0.015],[0.064,1.054,0.013],[0.160,1.165,0.022],[0.190,1.263,0.021]],
[[-0.217,0.625,0.117],[-0.197,0.725,0.138],[-0.170,0.846,0.174],[-0.160,0.953,0.185],[-0.110,1.048,0.172]],
[[-0.157,1.373,0.009],[-0.206,1.459,0.011],[-0.264,1.556,0.032]],
[[0.200,0.481,-0.100],[0.228,0.559,-0.086],[0.279,0.643,-0.047],[0.372,0.737,-0.045]],
];
const radii=[[.032,.002],[.018,.0012],[.012,.0010],[.007,.0009],[.005,.0008],
 [.0045,.0008],[.003,.0008],[.004,.0008]];
function forkGeometry(floor){
 const g=new Y.Geo.Geometry(),base=floor(...tree);g.plantSeasons=15;
 function stem(points,lo,hi,sides,root=false){
  const rings=points.map((p,i)=>{
   const d=M.norm(M.sub(points[Math.min(i+1,points.length-1)],points[Math.max(0,i-1)]));
   const u=M.norm(M.cross(d,[0,0,1])),v=M.cross(u,d),r=hi+(lo-hi)*(1-i/(points.length-1));
   return Array.from({length:sides},(_,k)=>{
    const angle=2*Math.PI*k/sides,n=M.add(M.mul(u,Math.cos(angle)),M.mul(v,Math.sin(angle)));
    const q=M.add(p,M.mul(n,r));
    if(root&&i===0)q[1]=floor(tree[0]+q[0],tree[1]+q[2])-base-.012;
    return [q,n];
   });
  });
  for(let i=1;i<rings.length;i++)for(let k=0;k<sides;k++){
   const j=(k+1)%sides,[a,b,c,d]=[rings[i-1][k],rings[i][k],rings[i][j],rings[i-1][j]];
   g.tri(a[0],b[0],c[0],undefined,[a[1],b[1],c[1]]);
   g.tri(a[0],c[0],d[0],undefined,[a[1],c[1],d[1]]);
  }
 }
 axes.forEach((line,i)=>{
  stem(line,...radii[i],i===0?10:7,i===0);
  // Fine offshoots attach at the measured bends without closing the gaps
  // between the photograph's three main forks.
  for(let j=2;j<line.length-1;j+=2){
   const start=line[j],dir=M.sub(line[j],line[j-1]),side=(i+j/2)%2?1:-1;
   const end=M.add(start,[dir[0]*.8+side*.040,dir[1]*.72+.035,dir[2]*.63+side*.035]);
   stem([start,M.lerp(start,end,.52),end],.0036,.0006,4);
  }
 });
 return g;
}
function leafSprays(wood,broad){
 const g=new Y.Geo.Geometry();g.plantSeasons=7;
 const rng=M.rng(3901611),v=wood.v,blade=broad.v;
 // In shoreShrub each stem is four quads. Average opposing vertices on
 // both end rings to recover its authored centreline, including the bend.
 const point=(buf,i)=>[buf[i],buf[i+1],buf[i+2]];
 const stemStride=4*6*8,leafStride=4*3*8;
 for(let s=0;s<v.length/stemStride;s++){
  if(s%7<2)continue; // Two lower segments lead to each fan of five leafy twigs.
  const i=s*stemStride,a=M.lerp(point(v,i),point(v,i+2*6*8),.5);
  const b=M.lerp(point(v,i+5*8),point(v,i+(2*6+5)*8),.5);
  const twig=M.sub(b,a),az=Math.atan2(twig[2],twig[0]);
  for(let k=0;k<9;k++){
   const at=M.lerp(a,b,(k+.68)/9.2),angle=az+(k%2?1:-1)*(.57+.61*rng());
   // Copy one of the source mesh's folded four-facet broad blades and
   // put its petiole directly on this twig. Preserve the source leaf shape.
   const offset=(Math.floor(rng()*39))*leafStride,origin=point(blade,offset);
   const tip=point(blade,offset+4*8),turn=angle-Math.atan2(tip[2]-origin[2],tip[0]-origin[0]);
   const cos=Math.cos(turn),sin=Math.sin(turn),scale=.82+.31*rng();
   function place(j){
    const [x,y,z]=M.sub(point(blade,offset+j*8),origin);
    return [at[0]+scale*(cos*x-sin*z),at[1]+scale*y,at[2]+scale*(sin*x+cos*z)];
   }
   for(let t=0;t<12;t+=3)g.tri(place(t),place(t+1),place(t+2));
  }
 }
 return g;
}
function emit(engine,shoreClusters,broadLeaves,localFloor){
 const base=localFloor(...tree),soil=localFloor(...shrub);
 if(!Number.isFinite(base)||!Number.isFinite(soil))return;
 const treeM=M.transform([tree[0],base,tree[1]]);
 engine.add('pavilion-north-fork',forkGeometry(localFloor),treeM,'#574f43',[6,390,0,0]);
 const g=shoreClusters[1],m=M.transform([shrub[0],soil-.014,shrub[1]],[.81,.51,.60],.24);
 // The shared wood and its leaves take exactly the same affine slope.
 const dx=(localFloor(shrub[0]+.12,shrub[1])-localFloor(shrub[0]-.12,shrub[1]))/.24;
 const dz=(localFloor(shrub[0],shrub[1]+.12)-localFloor(shrub[0],shrub[1]-.12))/.24;
 m[1]=dx*m[0]+dz*m[2];m[9]=dx*m[8]+dz*m[10];
 engine.add('pavilion-north-shrub-twigs',{...g.wood,plantSeasons:15},m,'#686143',[6,390,0,0]);
 const leaves=broadLeaves?leafSprays(g.wood,broadLeaves):{...g.leaves,plantSeasons:7};
 engine.add('pavilion-north-shrub-leaves',leaves,m,'#a0ad5c',[45,390,0,0],[12,-2,1,1]);
}
Y.PavilionNorthPlanting={emit};
})(YY);
