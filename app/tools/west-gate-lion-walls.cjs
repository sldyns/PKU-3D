'use strict';
// The two museum meshes include the lions and the bases in one draw. Cut a
// narrow band through the solid, straight lower stone course only. Retain its
// measured outlines without storing the scan's relief tessellation as walls.
const keys=new Set(['v30-westgate-native318-north','v30-westgate-native318-south']);
function section(vertices,y){
 const edges=[];
 for(let i=0;i<vertices.length;i+=24){
  const points=[];
  for(let n=0;n<3;n++){
   const a=i+n*8,b=i+(n+1)%3*8,ya=vertices[a+1],yb=vertices[b+1];
   if((ya<=y)===(yb<=y))continue;
   const t=(y-ya)/(yb-ya);
   points.push([vertices[a]+t*(vertices[b]-vertices[a]),vertices[a+2]+t*(vertices[b+2]-vertices[a+2])]);
  }
  if(points.length===2)edges.push(points);
 }
 return edges;
}
function outerPoint(edges,angle,y){
 const dx=Math.cos(angle),dz=Math.sin(angle);let radius=0;
 for(const [[x,z],[xx,zz]] of edges){
  const sx=xx-x,sz=zz-z,den=dx*sz-dz*sx;if(Math.abs(den)<1e-9)continue;
  const distance=(x*sz-z*sx)/den,along=(x*dz-z*dx)/den;
  if(along>=-1e-7&&along<=1.0000001)radius=Math.max(radius,distance);
 }
 if(radius<.25||radius>1.2)throw Error('West Gate lion pedestal section changed');
 return [dx*radius,y,dz*radius];
}
function collect(key,geometry,rows,Y,floor,wall){
 if(!keys.has(key))return;
 if(rows.length!==28||rows[21]!==54)throw Error('Unexpected West Gate lion owner');
 const v=geometry().v,heights=[.27,.36],sections=heights.map(y=>section(v,y));
 const angles=Array.from({length:32},(_,i)=>i*Math.PI/16);
 // Add the square stone's corner directions to the regular radial samples.
 const points=sections[0].flat(),xx=points.map(p=>p[0]),zz=points.map(p=>p[1]);
 for(const x of [Math.min(...xx),Math.max(...xx)])for(const z of [Math.min(...zz),Math.max(...zz)])angles.push((Math.atan2(z,x)+2*Math.PI)%(2*Math.PI));
 angles.sort((a,b)=>a-b);
 const rings=sections.map((edges,i)=>angles.map(a=>Y.M.apply(rows,[...outerPoint(edges,a,heights[i]),1]).slice(0,3)));
 for(let i=0;i<angles.length;i++){
  const j=(i+1)%angles.length,a=rings[0][i],b=rings[0][j],c=rings[1][j],d=rings[1][i];
  wall(54,[a,b,c]);wall(54,[a,c,d]);
 }
}
module.exports={collect};
