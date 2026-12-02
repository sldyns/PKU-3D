'use strict';
const {bounds,pavingFaces}=require('./red-lake-guides.cjs').surfaceGeometry;
const {onFinishedPaving}=require('./teaching-health-guides.cjs');

// The gate is assembled from separate solids. Keep the plan of the placed
// leaves (including their shear), piers, wings, columns and hinge stones.
function outline(points){
 const sorted=Array.from(new Map(points.map(p=>[p.join(','),p])).values()).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 function side(points){
  const out=[];
  for(const p of points){
   while(out.length>=2){
    const a=out.at(-2),b=out.at(-1);
    if((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])>1e-8)break;
    out.pop();
   }
   out.push(p);
  }
  out.pop();return out;
 }
 const ring=[...side(sorted),...side(sorted.reverse())];return [...ring,ring[0]];
}
module.exports=function westGatePassage(){
 const rings=[],slab=[],counts={leaf:0,pier:0,wing:0,column:0,drum:0};
 function collect(key,geometry,rows,Y,paving){
  const leaf=key.startsWith('west-door-normal186-box-'),drum=key==='westgate-centre-door-drum';
  if(!leaf&&!drum&&!['v30-box','v30-cyl16_1'].includes(key))return;
  for(let i=0;i<rows.length;i+=28){
   if(rows[i+21]!==54)continue;
   const m=rows.subarray(i,i+16),w=Math.hypot(m[0],m[2]),h=m[5],d=Math.hypot(m[8],m[10]),mat=rows[i+20];
   const plate=key==='v30-box'&&mat===10&&w>17&&w<18&&d>8&&d<9&&h<.25;
   let part;
   if(leaf&&w>1.25&&h>2.5&&d<.16)part='leaf';
   else if(drum)part='drum';
   else if(key==='v30-cyl16_1'&&mat===20&&h>3&&w<.2)part='column';
   else if(key==='v30-box'&&mat===24&&h>3)part='wing';
   else if(key==='v30-box'&&mat===20&&w<.21&&d>6&&h>2.8)part='pier';
   // The four small rectangular hinge bases at the two side openings.
   else if(key!=='v30-box'||mat!==10||Math.abs(w-.270)>.002||Math.abs(d-.569)>.002){if(!plate)continue;}
   const points=[],v=geometry().v;
   for(let j=0;j<v.length;j+=8){
    const p=Y.M.apply(m,[v[j],v[j+1],v[j+2],1]);points.push([p[0],p[2]]);
   }
   const ring=outline(points);
   if(plate){
    const y=m[13]+h/2;
    const [a,b,c,d]=ring.map(([x,z])=>[x,y,z]);
    for(const tri of [[a,c,b],[a,d,c]]){paving(tri);slab.push(tri);}
   }else{rings.push(ring);if(part)counts[part]++;}
  }
 }
 function packet(){
  if(slab.length!==2||counts.leaf!==6||counts.pier!==6||counts.wing!==6||counts.column!==4||counts.drum!==2)throw Error('Review West Gate passage geometry: '+JSON.stringify(counts)+' slab '+slab.length);
  return {rings,bounds:bounds(slab.flat())};
 }
 function guides(Y,graph){
  const fitted=Y.WalkNetwork.walkingGraph(graph),guide={},points=slab.flat(),faces=pavingFaces({points:points.flat(),paving:[0,1,2,3,4,5]},bounds(points));
  const gates=fitted.edges.filter(e=>e.source==='way/240825501'),nodes=new Set(gates.flatMap(e=>[e.a,e.b]));
  for(const e of fitted.edges){
   if(!nodes.has(e.a)&&!nodes.has(e.b))continue;
   const strip=Y.Geo.ribbon(e.points,1.5,.32),v=Y.CampusTerrain.warp('route-'+e.id,Y.Landscape42.warp(strip)).v,xyz=[];
   for(let j=0;j<v.length;j+=8)xyz.push([v[j],v[j+1],v[j+2]]);
   guide[e.id]=onFinishedPaving(xyz,faces);
  }
  return guide;
 }
 return {collect,packet,guides};
};
