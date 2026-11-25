/* Fitted upper boughs of the continuous tree belt opposite New Sun.
   The 2019 height raster resolves the group. The stem positions are representative. */
(function(Y){'use strict';
const {M}=Y;
// Reuse the original three local tree forms, seeds and planting orientations.
// The street runs close to north–south. On its west the raster joins the
// opposite verge, so stop the overhang before the ambiguous far canopy edge.
// Normalized radii enclose the full original-detail meshes, rounded up to .001.
const north={source:814000,west:1.50,east:1.31,along:1.47,radius:.640};
const middle={source:815247,west:1.84,east:1.40,along:1.76,radius:.667};
const south={source:815010,west:1.71,east:1.62,along:1.83,radius:.643};
const eastern=new Map([[850456,north],[850517,north],[850467,middle],
 [850518,middle],[850468,middle],[850519,middle],[850470,south]]);
const profiles=new Map([...eastern,[850520,north],[850521,middle],[850522,middle]]);
// The open tree pit beside the north stair is visible in the 4K approach.
// Register its centre against the bridge, cover and bollard. The west-side
// species is unresolved in the film. Only its lower bark is visibly painted.
const entrancePit={id:850521,u:65.32,v:16.50,halfU:.80,halfV:.96,rim:.065};
function point(t){return t.id===entrancePit.id?Y.StudentCenterSouth46.world([entrancePit.u,entrancePit.v]):t.point;}
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
function fit(type,profile,yaw){
 const variant=profile.source%6,stock=Y.Trees46.geometry(type,variant);
 const cos=Math.fround(Math.cos(yaw)),sin=Math.fround(Math.sin(yaw));
 function bough(x,y,z){
  if(y<=.24)return [x,y,z];
  const shoulder=smooth((y-.24)/.39),east=cos*x+sin*z,along=-sin*x+cos*z;
  const dx=east*shoulder*((east<0?profile.west:profile.east)-1),dz=along*shoulder*(profile.along-1);
  // Let heavy outer boughs hang below the top of the bole. The leader and
  // crown height are retained, as are the trunk collar and five root flares.
  const drop=.135*shoulder*(1-smooth((y-.68)/.34))*smooth(Math.hypot(x,z)/.26);
  return [x+cos*dx-sin*dz,y-drop,z+sin*dx+cos*dz];
 }
 function wood(mesh){
  const v=new Float32Array(mesh.v);
  for(let i=0;i<v.length;i+=24){
   if(Math.max(v[i+1],v[i+9],v[i+17])<=.24)continue;
   const p=bough(v[i],v[i+1],v[i+2]),q=bough(v[i+8],v[i+9],v[i+10]),r=bough(v[i+16],v[i+17],v[i+18]);
   const normal=M.norm(M.cross(M.sub(q,p),M.sub(r,p)));
   v.set(p,i);v.set(q,i+8);v.set(r,i+16);
   for(const k of [i,i+8,i+16])v.set(normal,k+3);
  }
  // Use a single representation for axial normals from collinear root rings.
  for(let i=0;i<v.length;i+=8)for(let k=3;k<6;k++)if(Math.abs(v[i+k])<1e-12)v[i+k]=0;
  return {v};
 }
 function foliage(mesh){
  const v=new Float32Array(mesh.v),g=new Y.Geo.Geometry();
  for(let i=0;i<v.length;i+=48){
   const x=(v[i]+v[i+16])/2,y=(v[i+1]+v[i+17])/2,z=(v[i+2]+v[i+18])/2;
   const p=bough(x,y,z);
   // Move each entire spray with its branch. Keep individual fan proportions
   // and UVs, including the larger filtered cards in the two distance meshes.
   for(let j=i;j<i+48;j+=8)g.vertex([v[j]+p[0]-x,v[j+1]+p[1]-y,v[j+2]+p[2]-z],v.subarray(j+3,j+6),v.subarray(j+6,j+8));
   if(i%96||y>.95)continue;
   // A paired, slightly descending spray grows back towards its bough. The
   // lateral fan opens into the gaps between the original terminal clusters.
   const side=i%192?1:-1,turn=side*.57,cs=Math.cos(turn),sn=Math.sin(turn);
   const centre=[p[0]*.86-p[2]*.14*side,p[1]-.027,p[2]*.86+p[0]*.14*side];
   for(let j=i;j<i+48;j+=8){
    const dx=v[j]-x,dz=v[j+2]-z,nx=v[j+3],nz=v[j+5];
    g.vertex([centre[0]+.88*(cs*dx+sn*dz),centre[1]+.88*(v[j+1]-y),centre[2]+.88*(cs*dz-sn*dx)],
     [cs*nx+sn*nz,v[j+4],cs*nz-sn*nx],v.subarray(j+6,j+8));
   }
  }
  return {v:new Float32Array(g.v)};
 }
 for(const part of ['wood','shade','light']){
  const original=stock[part],sculpt=part==='wood'?wood:foliage,mesh=sculpt(original);
  mesh.qualityRole='tree';mesh.qualityLods=original.qualityLods.map(sculpt);stock[part]=mesh;
 }
 return stock;
}
function emit(engine,trees,elevation){
 const meshes=new Map();
 for(const t of trees){
  const profile=profiles.get(t.id);if(!profile)continue;
  const yaw=M.rng(Y.Trees46.seedOf(profile.source))()*Math.PI*2;
  let g=meshes.get(profile);if(!g){g=fit(t.type,profile,yaw);meshes.set(profile,g);}
  const [x,z]=point(t),m=M.transform([x,elevation(x,z),z],[t.height,t.height,t.height],yaw);
  const key='site-wusi-'+t.type+'-'+profile.source%6+'-';
  engine.add(key+'wood',g.wood,m,'#766f60',[6,t.id,0,0]);
  engine.add(key+'shade',g.shade,m,'#526b40',[45,t.id,1,0]);
  engine.add(key+'light',g.light,m,t.id%2?'#718548':'#647e49',[45,t.id,1,0]);
 }
}
Y.WusiCrowns={profiles,eastern,entrancePit,point,emit};
})(YY);
