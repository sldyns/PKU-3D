'use strict';
// These facade surfaces enclose the cafe or guard the gallery. The terrain
// baker supplies expanded native mesh vertices and terrain-placed instances.
const owner=133,prefix='nongyuan133-focus-';
const barrierKeys=new Set([
 'nong37-enclosed-glass','nong37-grounded-column',prefix+'upper-glass-0',
 prefix+'upper-glass-1',prefix+'cafe-returns',prefix+'east-end-wall',prefix+'gallery-rails',
 'nong37-north-stair-solid-cheek--1','v37-nong37-north-stair-rail-post',prefix+'escalator-landing-rail',
 'v37-nong-north-solid-balustrade175','v37-nong-balcony-handrail','v37-nong-balcony-post'
]);
// The finished tread mesh is shared by the drawing pass and terrain walker.
const floors=new Set(['v37-nong37-north-stair-tread',prefix+'escalator-landings',
 'v37-nong-north-balcony-landing','v37-nong-north-balcony']);
function cafeColumn(row,Y){
 const center=Y.CAMPUS.features.find(f=>f.properties.pickId===owner).properties.centre;
 const dx=row[12]-center[0],dz=row[14]-center[1],co=Math.cos(.0467),si=Math.sin(.0467);
 const x=dx*co-dz*si,z=dx*si+dz*co;
 return Math.abs(z+46.48)<.01&&(Math.abs(x-11)<.01||Math.abs(x-20)<.01);
}
function collect(key,geometry,rows,Y,floor,wall){
 const standing=floors.has(key);
 if(!standing&&!barrierKeys.has(key))return;
 const vertices=geometry().v;
 for(let offset=0;offset<rows.length;offset+=28){
  if(rows[offset+21]!==owner)continue;
  const row=rows.subarray(offset,offset+28);
  // The entrance-wall collector still covers the original approach columns.
  if(key==='nong37-grounded-column'&&!cafeColumn(row,Y))continue;
  for(let i=0;i<vertices.length;i+=24){
   const tri=[0,8,16].map(v=>Y.M.apply(row,[vertices[i+v],vertices[i+v+1],vertices[i+v+2],1]).slice(0,3));
   const n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0]));
   // Include the actual inclined glass on both sides of the hip. The
   // horizontal ends of columns and rail caps supply no standing surface.
   const length=Math.hypot(...n);
   if(standing){if(n[1]>.999*length)floor(owner,tri);}
   else if(Math.abs(n[1])<.8*length)wall(owner,tri);
  }
 }
}
module.exports={collect};
