'use strict';
const {bounds,overlaps,pavingFaces}=require('./red-lake-guides.cjs').surfaceGeometry;
const {onFinishedPaving}=require('./teaching-health-guides.cjs');
const theta=Math.atan2(3.497,66.282),cx=Math.cos(theta),sx=Math.sin(theta);
const history={x:114.689+1.65*cx+9.82*sx,z:114.665-1.65*sx+9.82*cx,r:theta-Math.PI/2};
const science={x:232.781,z:182.885,r:-Math.atan2(8.128,.368)};
function world(site,u,v){
 return [site.x+u*Math.cos(site.r)+v*Math.sin(site.r),site.z-u*Math.sin(site.r)+v*Math.cos(site.r)];
}
function local(site,x,z){
 const dx=x-site.x,dz=z-site.z,c=Math.cos(site.r),s=Math.sin(site.r);
 return [dx*c-dz*s,dx*s+dz*c];
}
function areas(){
 const make=(id,site,points)=>{const ring=points.map(([u,v])=>world(site,u,v));return {pickId:id,ring:[...ring,ring[0]]};};
 return [
  make(178,history,[[-2.50,-.14],[2.50,-.14],[2.50,2.1],[-2.50,2.1]]),
  make(183,science,[[-3.90,-.34],[3.90,-.34],[3.90,2.10],[6.28,2.10],[6.28,5.25],[-6.28,5.25],[-6.28,2.10],[-3.90,2.10]])
 ];
}
// The mapped roof overhang reaches beyond the four visible Wenshi treads.
// Restore only the small rectangle of actual soil in front of the lowest nose.
function thresholdStrip(tri,back,front){
 let poly=tri;
 for(const [axis,limit,sign] of [[0,-2.52,1],[0,2.52,-1],[1,back,1],[1,front,-1]]){
  if(!poly.length)break;
  const next=[];let a=poly.at(-1),da=sign*(local(history,a[0],a[2])[axis]-limit);
  for(const b of poly){
   const db=sign*(local(history,b[0],b[2])[axis]-limit);
   if((da<0)!==(db<0))next.push(a.map((v,i)=>v+(b[i]-v)*da/(da-db)));
   if(db>=0)next.push(b);
   a=b;da=db;
  }
  poly=next;
 }
 return poly;
}
const soil='campus-land-pond-ground-cut-2',west='052-west-low-red-canopy-provisional-box';
const plinth='052-plinth-box',westWall='052-face-3-box';
const scienceFloor=new Set(['s183-stair','s183-landing']);
const scienceWall=key=>key==='s183-entry-jamb'||key==='s183-rail-post'||key.startsWith('s183-entry180-glass-side-');
function collect(key,geometry,rows,Y,floor,wall){
 if(![soil,west,plinth,westWall].includes(key)&&!scienceFloor.has(key)&&!scienceWall(key))return;
 const vertices=geometry().v;
 for(let i=0;i<rows.length;i+=28){
  const id=key===soil?178:rows[i+21],m=rows.subarray(i,i+16);
  if(key===west&&(id!==178||Math.abs(Math.hypot(m[0],m[2])-.31)>.002||Math.abs(Math.hypot(m[8],m[10])-5.04)>.002))continue;
  if(key===plinth&&id!==178)continue;
  if(key===westWall){
   const [along]=local(history,m[12],m[14]),base=Y.CampusTerrain.objectHeight(id,m[12],m[14]);
   if(id!==178||Math.abs(along)>3.5||m[5]<.38||m[13]-base-m[5]/2>2.6)continue;
  }
  if(![west,soil,plinth,westWall].includes(key)&&id!==183)continue;
  for(let j=0;j<vertices.length;j+=24){
   if(key===soil&&(Math.max(vertices[j],vertices[j+8],vertices[j+16])<114||Math.min(vertices[j],vertices[j+8],vertices[j+16])>117||
     Math.max(vertices[j+2],vertices[j+10],vertices[j+18])<121||Math.min(vertices[j+2],vertices[j+10],vertices[j+18])>128))continue;
   const tri=[0,8,16].map(k=>Y.M.apply(m,[vertices[j+k],vertices[j+k+1],vertices[j+k+2],1]).slice(0,3));
   const n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0])),length=Math.hypot(...n);
   if(key===westWall||scienceWall(key)){if(Math.abs(n[1])<.2*length)wall(id,tri);continue;}
   if(n[1]<.8*length||!length)continue;
   const poly=key===soil?thresholdStrip(tri,1.285,2.105):key===plinth?thresholdStrip(tri,-.145,.115):tri;
   for(let k=2;k<poly.length;k++)floor(id,[poly[0],poly[k-1],poly[k]]);
  }
 }
}
// The slanted ends of the south entrance paths expose bare ground beside
// the steps. Project the mapped ribbons themselves, including their bends.
function teachingThreeRoads(Y,area){
 const faces=[];
 for(const f of Y.CAMPUS.features){
  const q=f.properties;if(q.kind!=='road'||q.supersededBy43||f.geometry.type!=='LineString')continue;
  const w=q.width||3,[l,n,r,s]=q.bounds;
  if(!overlaps(area,[l-w/2,n-w/2,r+w/2,s+w/2]))continue;
  const v=new Float32Array(Y.Geo.ribbon(f.geometry.coordinates,w,0).v);
  for(let i=0;i<v.length;i+=24){
   const tri=[0,8,16].map(j=>[v[i+j],0,v[i+j+2]]),box=bounds(tri);
   if(overlaps(box,area))faces.push({tri,box,height:p=>p[1]-.10});
  }
 }
 return faces;
}
// These mapped classroom approaches stay on an existing exterior landing or
// pavement. The two south flights at Teaching Three are in the paving index.
const entranceOwners=new Map([
 ['way/1159305374',183],['way/1151227555',48],['way/1159305376',185],['way/1159305377',185],
 ['way/1159607772',91],['way/1159607773',91],['way/1159607775',91],['way/1159607776',91]
]);
function guides(Y,graph,walkways){
 const result={};
 for(const edge of graph.edges){
  const owner=entranceOwners.get(edge.source);if(!owner)continue;
  const [a,b]=edge.points,dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  // The published centreline uses doubles; keep the endpoint inside its
  // rounded Float32 cap even when the path meets the stair at a slight angle.
  const cap=.00005/length,path=[[a[0]-dx*cap,a[1]-dz*cap],[b[0]+dx*cap,b[1]+dz*cap]];
  const v=Y.CampusTerrain.warp('route-'+edge.id,Y.Geo.ribbon(path,1.8,owner===91?.22:.32)).v,xyz=[];
  for(let i=0;i<v.length;i+=8)xyz.push([v[i],v[i+1],v[i+2]]);
  const area=bounds(xyz),court=walkways.courts.get(owner);
  const steps=court?pavingFaces({points:walkways.points,paving:court},area):[];
  steps.sort((a,b)=>b.tri[0][1]-a.tri[0][1]);
  const paving=pavingFaces(walkways,area);
  if(owner===91){
   const lift=face=>face.tri.reduce((sum,[x,y,z])=>sum+y-Y.CampusTerrain.height(x,z),0);
   paving.sort((a,b)=>lift(b)-lift(a));
   paving.push(...teachingThreeRoads(Y,area));
  }
  result[edge.id]=onFinishedPaving(xyz,[...steps,...paving]);
 }
 return result;
}
module.exports={collect,areas,guides};
