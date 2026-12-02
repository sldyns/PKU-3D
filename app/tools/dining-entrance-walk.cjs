'use strict';
// The source building envelopes include the outside of these recessed doors.
// Floor faces inside a porch must come from the dressed forecourt or exposed terrain.
const sites=[
 {id:133,centre:[168.451,458.596],out:[-.046681,-.998910],half:2.10,depth:15.8,landStart:12.3},
 {id:180,centre:[-160.237395,610.337065],out:[.998535,-.054115],half:1.799,depth:9.2,landStart:7.35},
 {id:181,centre:[-191.668,585.084],out:[.028494,.999594],half:20.45,depth:13.0,landStart:.12}
];
function point(site,side,depth){
 const [x,z]=site.centre,[dx,dz]=site.out;
 return [x+side*dz+depth*dx,z-side*dx+depth*dz];
}
// Nongyuan's west ramp returns towards the building before meeting the west road.
const rampRing=[[-2.10,.12],[2.10,.12],[2.10,7.85],[9.35,7.85],[9.36,-2.55],
 [13.43,-2.55],[13.43,-.80],[11.04,-.80],[11.04,10.10],[9.35,10.14],
 [9.35,11.77],[13.48,11.79],[13.48,13.75],[2.10,13.78],[2.10,15.8],[-2.10,15.8],[-2.10,13.75],[-18.06,13.75],[-18.06,.12],[-2.10,.12]];
// Two recessed closed doors sit just behind the mapped building outline.
// Register the ends of their actual stone landings to carry the walking
// capsule up to the drawn door and its projecting frame.
const finishedDoorLandings=new Map();
const xuewuApron='035-east-main-035-entrance-box',xuewuSill='035-east-main-035-entrance-035-threshold-box';
const xueyiPortal='053-face-2-053-south-glazed-portal-box';
function collectDoorLanding(key,geometry,rows,Y,floor,wall){
 const owner=key===xueyiPortal?179:128,v=geometry().v;
 for(let i=0;i<rows.length;i+=28){
  const m=rows.subarray(i,i+28);
  if(m[21]!==owner)continue;
  const w=Math.hypot(m[0],m[2]),d=Math.hypot(m[8],m[10]),near=(n,x)=>Math.abs(n-x)<.002;
  const jamb=key===xueyiPortal&&near(d,.11)&&(near(w,.065)||near(w,.062));
  const landing=key===xuewuSill||key===xuewuApron&&near(d,2.20)||key===xueyiPortal&&near(w,7.53)&&near(d,1.79);
  if(!landing&&!jamb)continue;
  if(landing&&key!==xuewuApron){
   // Xuewu's photographed sill overlaps its broader outer stone by 2 cm.
   // Include a short strip of that actual slab on the street side of the cut.
   const front=key===xuewuSill?.5+.55/d:.5;
   const ring=[[-.5,-.5],[.5,-.5],[.5,front],[-.5,front],[-.5,-.5]].map(([x,z])=>
    [m[12]+x*m[0]+z*m[8],m[14]+x*m[2]+z*m[10]]);
   finishedDoorLandings.set(owner,{pickId:owner,ring});
  }
  for(let j=0;j<v.length;j+=24){
   const tri=[0,8,16].map(k=>Y.M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));
   const n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0])),length=Math.hypot(...n);
   if(landing&&n[1]>.999*length)floor(owner,tri);
   if(jamb&&Math.abs(n[1])<.01*length)wall(owner,tri);
  }
 }
}

function areas(){
 const registered=sites.map(s=>{
  if(s.id===133)return {pickId:s.id,ring:rampRing.map(([u,d])=>point(s,u,d))};
  const a=point(s,-s.half,.12),b=point(s,s.half,.12),c=point(s,s.half,s.depth),d=point(s,-s.half,s.depth);
  return {pickId:s.id,ring:[a,b,c,d,a]};
 });
 const ring=[[-1,.10],[1,.10],[1,eastGallery.depth],[-1,eastGallery.depth],[-1,.10]]
  .map(([side,d])=>point(eastGallery,side*eastGallery.half,d));
 return registered.concat([...finishedDoorLandings.values()],{pickId:181,ring});
}
const land='campus-land-pond-ground-cut-2',songlinPath='footpaths-pond-ground-cut-6';
// Back edge and axes of the stone slab in the fitted east223 gallery. Its
// four recessed ground-floor doors face the public way beyond the footprint.
const eastGallery={centre:[-163.843613,548.732406],out:[.999593973,-.028493671],half:26.55,depth:8.35};
const eastParts='v30-jiayuan181-east223-';
function collectEastGallery(key,geometry,rows,Y,floor,wall){
 const soil=key===land,box=key===eastParts+'box',v=geometry().v;
 const datum=Y.CampusTerrain.objectHeight(181,...eastGallery.centre);
 for(let i=0;i<rows.length;i+=28){
  const m=rows.subarray(i,i+16);
  if(!soil&&rows[i+21]!==181)continue;
  const w=Math.hypot(m[0],m[2]),d=Math.hypot(m[8],m[10]);
  const slab=box&&rows[i+20]===24&&d>53&&w>4&&m[13]<datum+.12;
  const sill=box&&rows[i+20]===24&&Math.abs(w-.243)<.002&&Math.abs(d-12.476)<.002;
  if(box&&m[13]-.5*m[5]>datum+2.15)continue;
  for(let j=0;j<v.length;j+=24){
   // The campus land is stored in world space. Reject distant triangles
   // before transforming them, then clip the exposed strip to its real lip.
   if(soil&&(Math.max(v[j],v[j+8],v[j+16])<-165||Math.min(v[j],v[j+8],v[j+16])>-154||
      Math.max(v[j+2],v[j+10],v[j+18])<521||Math.min(v[j+2],v[j+10],v[j+18])>576))continue;
   const tri=[0,8,16].map(k=>Y.M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));
   if(!soil&&!slab&&!sill){
    // Pillars, glazing and the two crossed flights retain their native
    // heights. A visitor beside a flight cannot pass through its skirt.
    if(tri.some(p=>p[1]<datum+2.15))wall(181,tri);
    continue;
   }
   const n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0]));
   if(n[1]<=.8*Math.hypot(...n))continue;
   if(!soil){floor(181,tri);continue;}
   // Extend the soil a few centimetres into the slab and beyond the cut
   // boundary so the packed terrain and the footprint share a continuous floor.
   const poly=clip(tri,eastGallery,4.30,-eastGallery.half-.02,eastGallery.half+.02,eastGallery.depth+.02);
   for(let k=2;k<poly.length;k++)floor(181,[poly[0],poly[k-1],poly[k]]);
  }
 }
}
const floors=new Map([['v37-nong-forecourt-apron',133],['v37-nong-forecourt-step',133],
 ['v37-nong-forecourt-platform',133],['v30-jiayuan181-south223-floor',181],['site-walk-jiayuan181-forecourt',181]]);
const rampFaces=['v37-nong-ramp-upper-landing','v37-nong-ramp-bottom-landing','nong37-side-ramp',
 'nong37-ramp-road-connection','nong37-apron-road-connection'];
for(const key of rampFaces)floors.set(key,133);
floors.set('054-entry-steps-box',180);
floors.set('054-forecourt-paving-box',180);
const walls=new Map([['054-front-glazing-box',180],['nong37-grounded-column',133],['v37-nong-ramp-post',133],['v37-nong-ramp-corner-post',133],['v30-jiayuan181-south223-box',181]]);
function clip(poly,site,first,left=-site.half,right=site.half,far=site.depth){
 const [dx,dz]=site.out,[x,z]=site.centre;
 const side=p=>(p[0]-x)*dz-(p[2]-z)*dx,depth=p=>(p[0]-x)*dx+(p[2]-z)*dz;
 for(const [distance,limit,sign] of [[side,left,1],[side,right,-1],[depth,first,1],[depth,far,-1]]){
  const next=[];let a=poly.at(-1),da=(distance(a)-limit)*sign;
  for(const b of poly){
   const db=(distance(b)-limit)*sign;
   if((da<0)!==(db<0)){const t=da/(da-db);next.push(a.map((v,i)=>v+t*(b[i]-v)));}
   if(db>=0)next.push(b);
   a=b;da=db;
  }
  poly=next;if(poly.length<3)return [];
 }
 return poly;
}
// Tongyuan's photographed ramp and treads are outside the building footprint.
// They support the normal sidewalk walker and do not open the closed inner doors.
const tongRamp='059-steps-and-left-ramp-059-left-ramp-surface';
const tongSteps='059-steps-and-left-ramp-box',tongPorch='059-silver-glass-vestibule-box';
function tongyuanPaving(key,geometry,rows,Y,paving){
 const v=geometry().v;let faces=0;
 for(let i=0;i<rows.length;i+=28){
  if(rows[i+21]!==191||rows[i+20]!==24)continue;
  if(key!==tongRamp){
   const width=Math.hypot(rows[i],rows[i+2]),depth=Math.hypot(rows[i+8],rows[i+10]);
   const [w,d]=key===tongSteps?[4.92,.34]:[5.70,2.16];
   if(Math.abs(width-w)>.002||Math.abs(depth-d)>.002)continue;
  }
  const m=rows.subarray(i,i+16);
  for(let j=0;j<v.length;j+=24){
   const tri=[0,8,16].map(k=>Y.M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));
   const n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0]));
   // This open wedge has a downward-wound sloping top and no horizontal bottom.
   if((key===tongRamp?-n[1]:n[1])<=.98*Math.hypot(...n))continue;
   if(key===tongRamp)tri.reverse();
   paving(tri);faces++;
  }
 }
 const expected=key===tongSteps?8:2;
 if(faces!==expected)throw Error('Unexpected Tongyuan entrance floor triangles for '+key);
}
function collect(key,geometry,rows,Y,floor,wall,paving){
 if(key===land||key.startsWith(eastParts))collectEastGallery(key,geometry,rows,Y,floor,wall);
 if(key===xuewuSill||key===xuewuApron||key===xueyiPortal){collectDoorLanding(key,geometry,rows,Y,floor,wall);return;}
 if(key===tongRamp||key===tongSteps||key===tongPorch){
  tongyuanPaving(key,geometry,rows,Y,paving);return;
 }
 const publicPath=key===songlinPath;
 const owner=publicPath?180:floors.get(key)||walls.get(key);
 if(key!==land&&!owner)return;
 const v=geometry().v;
 for(const site of sites){
  if(owner&&owner!==site.id)continue;
  const corners=areas().find(a=>a.pickId===site.id).ring;
  const left=Math.min(...corners.map(p=>p[0]))-.35,right=Math.max(...corners.map(p=>p[0]))+.35;
  const top=Math.min(...corners.map(p=>p[1]))-.35,bottom=Math.max(...corners.map(p=>p[1]))+.35;
  const ground=Y.CampusTerrain.objectHeight(site.id,...site.centre),isWall=walls.has(key);
  for(let i=0;i<rows.length;i+=28){
   if(owner&&!publicPath&&rows[i+21]!==owner)continue;
   if(key==='054-front-glazing-box'&&rows[i+20]!==5)continue;
   const m=rows.subarray(i,i+16);
   const stairSide=key==='054-entry-steps-box'&&Math.abs(Math.hypot(m[0],m[2])-3.597)>.01;
   for(let j=0;j<v.length;j+=24){
    // The prepared campus-land mesh stores positions in world space.
    if((key===land||publicPath)&&(Math.max(v[j],v[j+8],v[j+16])<left||Math.min(v[j],v[j+8],v[j+16])>right||
       Math.max(v[j+2],v[j+10],v[j+18])<top||Math.min(v[j+2],v[j+10],v[j+18])>bottom))continue;
    const tri=[0,8,16].map(k=>Y.M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));
    if(tri.every(p=>p[0]<left)||tri.every(p=>p[0]>right)||tri.every(p=>p[2]<top)||tri.every(p=>p[2]>bottom))continue;
    if(isWall||stairSide){if(!tri.every(p=>p[1]>ground+3))wall(site.id,tri);continue;}
    const n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0]));
    const sheet=rampFaces.includes(key)&&key.startsWith('nong37-');
    if((sheet?Math.abs(n[1]):n[1])<=.8*Math.hypot(...n))continue;
    if(sheet&&n[1]<0)tri.reverse();
    const polys=[];
    if(rampFaces.includes(key))polys.push(tri);
    else{
     // At Jiayuan the outdoor edge of the footprint and the packed soil use
     // different precision. Carry its actual soil just past the opening.
     const far=site.depth+(key===land&&site.id===181?.02:0);
     polys.push(clip(tri,site,key===land?site.landStart:.12,-site.half,site.half,far));
     if(site.id===133&&key!==land){
      polys.push(clip(tri,site,7.85,site.half,11.08,13.78));
      // The new ground-level approach extends to the escalator, while the
      // recessed north door still owns its original narrow first-floor bay.
      polys.push(clip(tri,site,3.60,-18.10,-site.half,13.78));
     }
    }
    for(const poly of polys)for(let k=2;k<poly.length;k++)floor(site.id,[poly[0],poly[k-1],poly[k]]);
   }
  }
 }
}
// On this spur the graded footway is visible through the outer forecourt.
function songlinGuide(graph,walkways,gradedRoute){
 const {bounds,pavingFaces,clip:clipByPlane,emit}=require('./red-lake-guides.cjs').surfaceGeometry;
 const {onFinishedPaving}=require('./teaching-health-guides.cjs');
 const guides={};
 for(const edge of graph.edges){
  if(edge.source!=='way/1101754973')continue;
  const raw=gradedRoute(edge.id),xyz=[];
  for(let i=0;i<raw.length;i+=8)xyz.push([raw[i],raw[i+1],raw[i+2]]);
  const tops=walkways.courts.get(180);
  if(!tops?.length)throw Error('Missing Songlin east entrance floor');
  const faces=pavingFaces({points:walkways.points,paving:tops},bounds(xyz))
   .filter(f=>f.tri.every(p=>Math.abs(p[1]-f.tri[0][1])<1e-6));
  if(!faces.length)continue;
  // The forecourt stone and the staircase have level tops. Take the highest
  // of those tops and the original footway, including where the planes meet.
  faces.sort((a,b)=>b.tri[0][1]-a.tri[0][1]);
  const pathHeight=p=>p[1]-.20;
  guides[edge.id]=onFinishedPaving(xyz,faces,(out,poly,height)=>{
   const delta=p=>height(p)-pathHeight(p);
   emit(out,clipByPlane(poly,delta),height);
   if(poly.some(p=>delta(p)<0))emit(out,clipByPlane(poly,p=>-delta(p)),pathHeight);
  });
 }
 return guides;
}
module.exports={collect,areas,songlinGuide};
