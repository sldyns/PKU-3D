/* Exact public height queries on the two authored landforms. The original
   builder still supplies the reference surface and its prepared meshes. */
(function(Y){'use strict';
const land=Y.Landscape42,F=Y.Footprints,original=land.elevation,originalWalk=land.walkElevation;
const ring=land.sourceIsland.coordinates[0],rim=Y.CAMPUS.features.find(f=>f.properties.id==='way/304218700').geometry.coordinates.slice(1);
const channel=land.channel.coordinates[0],left=channel[0][0],top=channel[0][1],right=channel[2][0],bottom=channel[2][1];
// At 9.5 m from the shore and 6.8 m from the outer walk the grade saturates.
function edgeIndex(line,radius){
 const cells=new Map();
 for(let i=1;i<line.length;i++){
  const a=line[i-1],b=line[i];
  const x0=Math.floor((Math.min(a[0],b[0])-radius)/8),x1=Math.floor((Math.max(a[0],b[0])+radius)/8);
  const z0=Math.floor((Math.min(a[1],b[1])-radius)/8),z1=Math.floor((Math.max(a[1],b[1])+radius)/8);
  for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
   const cell=x+z*65536;let edges=cells.get(cell);
   if(!edges)cells.set(cell,edges=[]);
   edges.push(i);
  }
 }
 return (p,limit=radius)=>{
  const edges=cells.get(Math.floor(p[0]/8)+65536*Math.floor(p[1]/8));
  let d=limit;
  if(edges)for(const i of edges)d=Math.min(d,F.distSegment(p,line[i-1],line[i]));
  return d;
 };
}
const shoreDistance=edgeIndex(ring,9.5),pathDistance=edgeIndex(rim,6.8);
function elevation(x,z){
 if(x<=-101||x>=-7||z<=-205||z>=-115){
  return x>-315&&x< -277&&z>-350&&z< -311?original(x,z):0;
 }
 if(x>left+1e-6&&x<right-1e-6&&z>top+1e-6&&z<bottom-1e-6)return 0;
 const p=[x,z];
 if(!F.inside(p,land.sourceIsland)&&shoreDistance(p,1e-6)>=1e-6)return 0;
 if(!F.insideRing(p,rim))return .8;
 const dp=pathDistance(p);
 if(dp<=2)return .8;
 const dc=Math.hypot(Math.max(left-x,0,x-right),Math.max(top-z,0,z-bottom));
 const t=Y.M.clamp(Math.min((Math.min(shoreDistance(p),dc)-4.5)/5,(dp-2)/4.8),0,1);
 return .8+3.85*(t*t*(3-2*t));
}
land.elevation=elevation;
// Delegate the bridge deck and both of its contact edges to its own height rule.
land.walkElevation=(x,z)=>x>=-82.1&&x<=-79.45&&z>=-198.1&&z<=-190.7?originalWalk(x,z):elevation(x,z);
})(YY);
