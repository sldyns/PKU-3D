'use strict';
const {bounds,partition,pavingFaces}=require('./red-lake-guides.cjs').surfaceGeometry;
const {onFinishedPaving}=require('./teaching-health-guides.cjs');

// The grounds and porch packet are built from the same terrain-placed instances.
// Keep the corridors bounded by their own stone widths and glazed or timber doors.
module.exports=function humanitiesEntranceWalk(Y){
 const stations=[...Y.WalkNetwork.humanitiesDoors.values()];
 const stationById=new Map(stations.map(s=>[s.id,s]));
 const parts=new Map();
 function add(id,kind,keys){for(const key of keys)parts.set(key,{id,kind});}
 for(const [prefix,id] of [['087',296],['091',308]]){
  add(id,'floor',[prefix+'-porch-base-box']);
  add(id,'gallery',[prefix+'-base']);
  add(id,'wall',[prefix+'-porch-column-cyl12_1',prefix+'-porch-door-box']);
 }
 add(308,'wall',['091-stair-cheek']);
 add(312,'floor',['095-south-steps-box']);
 add(312,'wall',['095-south-entry-box','095-south-front-posts-cyl12_1','095-base-edge']);
 add(397,'recess',['120-east-central-recess-box']);
 const rect=(s,half,front,back)=>[[-half,front],[half,front],[half,back],[-half,back]].map(([u,d])=>s.point(u,d));
 function collect(key,geometry,rows,court,wall){
  const part=parts.get(key);if(!part)return;
  const {id,kind}=part,site=stationById.get(id),v=geometry().v;
  const ring=kind==='gallery'?rect(site,1.80,-1.50,site.back).map(([x,z])=>[x,0,z]):null;
  for(let i=0;i<rows.length;i+=28){
   const m=rows.subarray(i,i+28);if(m[21]!==id)continue;
   const solid=kind==='wall'||kind==='recess'&&m[5]>.31;
   // Omit the embossed pins, trim and the beam above head height. The
   // infill of the open leaves, jambs and closed inner glazing stay solid.
   if(solid&&key.endsWith('-box')&&(m[5]<.32||m[13]-m[5]/2>2.94))continue;
   for(let j=0;j<v.length;j+=24){
    const tri=[0,8,16].map(k=>Y.M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));
    const n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0])),len=Math.hypot(...n);
    if(len<1e-8)continue;
    if(solid){if(Math.abs(n[1])<.01*len)wall(id,tri);continue;}
    if(n[1]<.99*len)continue;
    if(!ring){court(id,tri);continue;}
    for(const cutter of [[ring[0],ring[1],ring[2]],[ring[0],ring[2],ring[3]]]){
     const p=partition(tri,cutter).inside;
     if(p)for(let k=2;k<p.length;k++)court(id,[p[0],p[k-1],p[k]]);
    }
   }
  }
 }
 function areas(){return stations.map(s=>{
  const r=rect(s,s.half-.004,s.toe-.004,s.back);
  return {pickId:s.id,ring:[...r,r[0]]};
 });}
 function guides(graph,walkways){
  const results={};
  for(const edge of Y.WalkNetwork.walkingGraph(graph).edges){
   const s=Y.WalkNetwork.humanitiesDoors.get(edge.source);if(!s)continue;
   const strip=Y.Geo.ribbon(edge.points,1.8,.32),v=Y.CampusTerrain.warp('route-'+edge.id,Y.Landscape42.warp(strip)).v,xyz=[];
   for(let i=0;i<v.length;i+=8)xyz.push([v[i],v[i+1],v[i+2]]);
   const faces=pavingFaces({points:walkways.points,paving:walkways.courts.get(s.id)},bounds(xyz)).sort((a,b)=>b.tri[0][1]-a.tri[0][1]);
   results[edge.id]=onFinishedPaving(xyz,faces);
  }
  return results;
 }
 // The 2011 south elevation shows the inclined stone strips on both sides of
 // the flight projecting in front of the columns, with a landing at the door.
 // Extend the existing top stone back to the original threshold while moving
 // the two lower nosings forward. Only the tread depth and position change.
 function fitRows(key,rows){
  if(key!=='095-south-steps-box')return false;
  for(let i=0;i<rows.length;i+=28){
   if(rows[i+21]!==312)continue;
   const top=rows[i+5]>.50,depth=Math.hypot(rows[i+8],rows[i+10]);
   const dx=rows[i+8]/depth,dz=rows[i+10]/depth,shift=top?.24:.48;
   const extra=top?.48:.004;
   rows[i+12]+=shift*dx;rows[i+14]+=shift*dz;
   rows[i+8]+=extra*dx;rows[i+10]+=extra*dz;
  }
  return true;
 }
 function fitGeometry(key,geometry,rows){
  if(key!=='095-base-edge'||rows.length!==28||rows[21]!==312)return null;
  const stone=new Y.Geo.Geometry(),site=stationById.get(312);
  // Keep the retained base-edge row and its stone material. Transform the
  // photographed cheeks into that row's local frame before appending faces.
  const vertex=(u,d,y)=>{
   const p=site.point(u,d),x=p[0]-rows[12],z=p[1]-rows[14];
   return [rows[0]*x+rows[2]*z,y,rows[8]*x+rows[10]*z];
  };
  for(const side of [-1,1]){
   const a=side*2.375,b=side*2.75,left=Math.min(a,b),right=Math.max(a,b);
   const profile=[[.65,.005],[.65,.16],[-.22,.58],[-.80,.58],[-.80,.005]];
   const l=profile.map(([d,y])=>vertex(left,d,y)),r=profile.map(([d,y])=>vertex(right,d,y));
   for(let j=0;j<profile.length;j++){const k=(j+1)%profile.length;stone.quad(l[j],r[j],r[k],l[k]);}
   for(let j=1;j<profile.length-1;j++){stone.tri(l[0],l[j],l[j+1]);stone.tri(r[0],r[j+1],r[j]);}
  }
  const original=geometry(),v=new Float32Array(original.v.length+stone.v.length);
  v.set(original.v);v.set(stone.v,original.v.length);
  return {...original,v};
 }
 return {collect,areas,guides,fitRows,fitGeometry};
};
