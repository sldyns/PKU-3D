/* The 2017 and 2020 south-facing-street photographs show a broad jointed
   concrete apron meeting asphalt. The 2024 station photograph shows the
   upper steps with planted strips on either side. Haidian Road
   follows OSM way 177353873; its north lip fits the archived aerial image
   and the junction on way 970687430. Widths and slab pitches are estimates. */
(function(Y){
'use strict';
const prefix='site-walk-south-frontage-',origin=[164.069,740.678];
const yaw=Math.atan2(7.606,222.494),co=Math.cos(yaw),si=Math.sin(yaw);
const world=(u,v)=>[origin[0]+co*u+si*v,origin[1]-si*u+co*v];
const local=(x,z)=>[(x-origin[0])*co-(z-origin[1])*si,(x-origin[0])*si+(z-origin[1])*co];
// The BRTV side view resolves eleven risers. Fit the run and rise to the
// recessed landing and the adjacent pavement, using the same datum for both.
const stationSteps={count:11,run:.34,rise:.14,start:1,top:.45};
const toe=stationSteps.start+stationSteps.count*stationSteps.run;
const toeHeight=stationSteps.top-stationSteps.count*stationSteps.rise;
const outerJoint=2.405,halfOpening=1.62,transition=3.3;
const [treeU,treeV]=local(161,745),halfPit=1.10;
const door=-9.05,sidewalk=9.50,lip=12.70,north=-8.40,wing=.64;
// These extents follow the fitted four-column portal, 13.4 m north of its
// mapped point; the adjacent lower wings meet the outer part of the apron.
const throat=[-45.65,-30.95],court=[-53.45,-23.20],mouth=[-48.10,-30.75];
const materials={concrete:['#a3a19a',21],concreteWarm:['#a6a29b',21],concreteCool:['#a0a09c',21],
 joint:['#787972',15],sidewalk:['#afa99f',55],kerb:['#b8b4a8',21],street:['#5f6262',15],
 station:['#a9a49b',55],bed:['#716b59',0]};
function ring(a,b,c,d){return [world(a,c),world(b,c),world(b,d),world(a,d)];}
const cuts=[[...throat,north,wing],[...court,wing,lip]].map(([a,b,c,d])=>{
 const pts=ring(a,b,c,d),xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]);
 return {bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],cutPolygons:[pts]};
});
const influence=u=>Math.max(0,Math.min(1,(transition-Math.abs(u-door))/(transition-halfOpening)));
function emit(engine){
 const meshes=Object.fromEntries(Object.keys(materials).map(k=>[k,new Y.Geo.Geometry()]));
 // The tree pit, flanking beds and outer sidewalk keep their surveyed
 // layout. Pull just the inner paving rows forward to the longer stair.
 const underToe=toe-.05;
 function stationDepth(u,v){
  const stations=[1.35,outerJoint,3.8,5.3],inner=[1.35,underToe,toe,5.3];
  for(let i=1;i<stations.length;i++){
   if(v<stations[i-1]||v>stations[i])continue;
   const t=(v-stations[i-1])/(stations[i]-stations[i-1]);
   const edge=inner[i-1]+t*(inner[i]-inner[i-1]);
   return v+influence(u)*(edge-v);
  }
  return v;
 }
 function tile(key,a,b,c,d,y){
  const corners=[[a,c],[b,c],[b,d],[a,d]];
  if(key==='station'||key==='bed')for(const p of corners)p[1]=stationDepth(p[0],p[1]);
  const xyz=corners.map(([u,v])=>{
   const [x,z]=world(u,v);return [x,typeof y==='function'?y(u,v):y,z];
  });
  const uv=corners.map(([u,v])=>[u*.82,v*.58]);
  for(const [i,j,k] of [[0,3,2],[0,2,1]])meshes[key].tri(xyz[i],xyz[j],xyz[k],[uv[i],uv[j],uv[k]]);
 }
 function lines(a,b,step,offset){
  const out=[a];for(let n=Math.ceil((a-offset)/step);offset+n*step<b-1e-5;n++){
   const t=offset+n*step;if(t>a+1e-5)out.push(t);
  }
  out.push(b);return out;
 }
 function jointed(a,b,c,d){
  const us=lines(a,b,3.82,-39.7),vs=lines(c,d,3.05,1.44);
  const elevation=(u,v)=>v<sidewalk?.12:.12-.023*(v-sidewalk)/(lip-sidewalk);
  for(let i=1;i<us.length;i++)for(let j=1;j<vs.length;j++){
   const l=us[i-1],r=us[i],t=vs[j-1],s=vs[j],joint=.011;
   const n=Math.round((r+39.7)/3.82)*17+Math.round((s-1.44)/3.05)*7;
   const shade=['concrete','concreteWarm','concrete','concreteCool'][((n%4)+4)%4];
   tile(shade,l+joint,r-joint,t+joint,s-joint,elevation);
   tile('joint',l,r,t,t+joint,elevation);tile('joint',l,r,s-joint,s,elevation);
   tile('joint',l,l+joint,t+joint,s-joint,elevation);tile('joint',r-joint,r,t+joint,s-joint,elevation);
  }
 }
 jointed(...throat,north,wing);jointed(...court,wing,sidewalk);jointed(...mouth,sidewalk,lip);
 // Wide footway passes in front of the flanking wings and turns into the
 // station forecourt. Lower the kerb to the photographed flush drive mouth.
 const limits=[-83,47],width=.24;
 for(const [a,b] of [[limits[0],mouth[0]],[mouth[1],limits[1]]]){
  const rise=u=>.097+.078*Math.min(1,Math.abs(u-(b===mouth[0]?b:a))/1.5);
  const xs=lines(a,b,1.5,a);
  for(let i=1;i<xs.length;i++){
   const l=xs[i-1],r=xs[i];
   tile('sidewalk',l,r,sidewalk,lip-width,(u,v)=>.12+(rise(u)-.12)*(v-sidewalk)/(lip-width-sidewalk));
   tile('kerb',l,r,lip-width,lip-.025,rise);
   tile('kerb',l,r,lip-.025,lip,(u,v)=>rise(u)+(.097-rise(u))*(v-lip+.025)/.025);
  }
 }
 tile('street',...limits,lip,22.42,.097);
 tile('sidewalk',court[1],-17.7,wing,sidewalk,.12);
 // Split the forecourt at the stair and at the existing tree pit.
 // Carry the approach a few centimetres under the bottom tread and its
 // side stones. Their packed vertices and the terrain-cut tiles are rounded
 // independently; an exact butt joint can expose the lower ground to a foot.
 const xs=[-17.7,-16,-14,-12.4,door-halfOpening,door,door+halfOpening,-5.7,-4,-2,0,2.6,treeU-halfPit,treeU+halfPit].sort((a,b)=>a-b);
 const zs=[.06,1.35,outerJoint,3.8,5.3,7.2,8.55,sidewalk,treeV-halfPit,treeV+halfPit].sort((a,b)=>a-b);
 for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
  const a=xs[i-1],b=xs[i],c=zs[j-1],d=zs[j];
  if(d<=outerJoint&&a>=door-halfOpening&&b<=door+halfOpening)continue;
  const planted=d<=1.35&&((a>=-14&&b<=door-halfOpening)||(a>=door+halfOpening&&b<=-4));
  // Preserve the complete root spread. Soil and stone share all edge
  // vertices so the terrain-clipped station grading meets on both sides.
  const treePit=a>=treeU-halfPit&&b<=treeU+halfPit&&c>=treeV-halfPit&&d<=treeV+halfPit;
  tile(planted||treePit?'bed':'station',a,b,c,d,.12);
 }
 for(const [key,[colour,mat]] of Object.entries(materials))engine.add(prefix+key,meshes[key],Y.M.identity(),colour,[mat,0,0,0]);
}
// The entrance landing belongs to the annex datum. The lower stair reaches
// 1.09 m below that datum before meeting the street-side approach.
// Meet that plinth at the existing tread; return to the street datum at all
// three open edges. Evaluate after terrain clipping and recompute face normals.
function grade(key,surface,objectHeight){
 if(key!==prefix+'station'&&key!==prefix+'bed')return null;
 const v=surface.v,clamp=t=>Math.max(0,Math.min(1,t));
 for(let i=0;i<v.length;i+=8){
  const x=v[i],z=v[i+2],[u,d]=local(x,z);
  const across=clamp((u+17.7)/4)*clamp((2.6-u)/4);
  // In the side view the pavement continues along the foot of the stair;
  // the two stone cheeks retain the elevated doorway. Blend out only as
  // the pavement reaches the existing street-tree bed to the east.
  const pitEdge=treeU-halfPit,amount=clamp((pitEdge-u)/(pitEdge-door-halfOpening));
  const outerReach=clamp((sidewalk-d)/(sidewalk-outerJoint));
  const reach=clamp((sidewalk-d)/(sidewalk-toe));
  const stairBase=objectHeight(137,x,z)+toeHeight;
  // Beside the toe the original walkway skin was 12 cm above the soil.
  // Recess its bedding locally, keeping at least 4 cm over the terrain.
  const recess=.08*clamp(3-Math.abs(u-door));
  const outer=Math.max(0,objectHeight(137,x,z)+.006-v[i+1])*outerReach;
  const inner=Math.max(-recess,stairBase+.006-v[i+1])*reach;
  v[i+1]+=(outer+(inner-outer)*amount)*across;
 }
 for(let i=0;i<v.length;i+=24){
  const p=v.subarray(i,i+3),q=v.subarray(i+8,i+11),r=v.subarray(i+16,i+19);
  const n=Y.M.norm(Y.M.cross(Y.M.sub(q,p),Y.M.sub(r,p)));
  for(const j of [3,11,19])v.set(n,i+j);
 }
 return surface;
}
Y.SouthGateFrontagePaving={cuts,emit,grade,stationSteps};
})(YY);
