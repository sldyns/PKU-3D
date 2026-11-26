/* The north verge opposite Dezhai's parking court. The mapped street retains its original top. */
(function(Y){'use strict';
function emit(engine){
 const road=Y.CAMPUS.features.find(f=>f.properties.pickId===28);
 const points=road.geometry.coordinates,ribbon=Y.Geo.ribbon(points,road.properties.width,.12).v;
 // Reuse the two actual northern corners of the last westbound ribbon quad;
 // the eastern corner follows the preceding bend rather than a parallel offset.
 const i=ribbon.length-48,ax=ribbon[i],az=ribbon[i+2],bx=ribbon[i+8],bz=ribbon[i+10];
 const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz),nx=-dz/length,nz=dx/length;
 const edge=s=>[ax+dx*s/length,az+dz*s/length];
 const ground=.02,roadTop=ribbon[i+1],width=.85,mesh=new Y.Geo.Geometry();
 // Imagery locates the wooded side of the carriageway. The width is an estimate.
 // Lower and narrow both ends into the existing soil clear of the two junctions.
 const stations=[[12,0],[14,1],[39,1],[41,0]];
 function section([s,weight]){
  const [x,z]=edge(s);
  return [[x,ground+(roadTop-ground)*weight,z],[x+nx*width*weight,ground,z+nz*width*weight]];
 }
 for(let k=1;k<stations.length;k++){
  const [a,b]=section(stations[k-1]),[c,d]=section(stations[k]);
  if(stations[k-1][1]>0)mesh.tri(a,b,d);
  if(stations[k][1]>0)mesh.tri(a,d,c);
 }
 engine.add('site-walk-jingchun-shoulder',mesh,Y.M.identity(),'#c6d3b4',[0,0,0,0]);
}
Y.JingchunRoadShoulder={emit};
})(YY);
