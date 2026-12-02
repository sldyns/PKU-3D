'use strict';
const {bounds,overlaps,partition,emit,pavingFaces,corridor}=require('./red-lake-guides.cjs').surfaceGeometry;

// Retessellate the old signed scene's four guide buckets on the final paving,
// stair treads and the dry earth where the former way ran under the fence.
module.exports=function cijiGateGuides(Y,graph,walkways){
 const paths=graph.edges.map(edge=>[edge,Y.CijiGate.passage(edge)]).filter(([,line])=>line);
 if(!paths.length)return {};
 const terrain=Y.CampusTerrain,box=bounds(paths.flatMap(([,line])=>line.map(([x,z])=>[x,0,z])));
 const area=[box[0]-2,box[1]-2,box[2]+2,box[3]+2];
 const paving=pavingFaces(walkways,area);
 if(walkways.crossings?.length)paving.push(...pavingFaces({points:walkways.points,paving:walkways.crossings},area));
 const avgY=face=>face.tri.reduce((a,p)=>a+p[1],0)/3;
 paving.sort((a,b)=>avgY(b)-avgY(a));
 const roadFaces=[];
 for(const f of Y.CAMPUS.features){
  const q=f.properties;if(q.kind!=='road'||f.geometry.type!=='LineString'||q.supersededBy43)continue;
  const b=q.bounds,r=(q.width||3)/2;if(!overlaps(area,[b[0]-r,b[1]-r,b[2]+r,b[3]+r]))continue;
  const road=Y.Geo.ribbon(f.geometry.coordinates,2*r,0).v;
  for(let i=0;i<road.length;i+=24){
   const tri=[0,8,16].map(k=>[road[i+k],0,road[i+k+2]]),ext=bounds(tri);
   if(overlaps(ext,area))roadFaces.push({tri,box:ext,height:p=>p[1]+.10});
  }
 }
 const guides={};
 const shore=Y.CAMPUS.features.find(f=>f.properties.id==='way/240825571');
 const bridgeNode=shore?.geometry.coordinates[9];
 const apron=walkways.erfenEastApron?
  pavingFaces({points:walkways.points,paving:walkways.erfenEastApron},area):[];
 const surfaces=[...paving,...roadFaces];
 for(const [edge,line] of paths){
  // A passage on the south shore lands on this particular stone apron. Its
  // overlapping earth triangles can have a higher *average* Y despite being
  // below the stone at the same XZ. Other ways keep their own vertical level.
  const landsOnApron=apron.length&&bridgeNode&&edge.source===shore.properties.id&&
   [edge.points[0],edge.points.at(-1)].some(p=>p[0]===bridgeNode[0]&&p[1]===bridgeNode[1]);
  const supports=landsOnApron?[...apron,...surfaces]:surfaces;
  const ribbon=corridor(Y,line,1.8);
  const verts=terrain.warp('site-walk-memorial-guide',Y.Landscape42.warp(ribbon)).v;
  const out=[];
  for(let i=0;i<verts.length;i+=24){
   const tri=[0,8,16].map(k=>[verts[i+k],verts[i+k+1],verts[i+k+2]]),ext=bounds(tri);
   let pieces=[tri];
   for(const face of supports){
    if(!overlaps(ext,face.box))continue;
    const next=[];
    for(const piece of pieces){
     const {inside,outside}=partition(piece,face.tri);
     if(inside)emit(out,inside,face.height);
     next.push(...outside);
    }
    pieces=next;if(!pieces.length)break;
   }
   for(const piece of pieces)emit(out,piece,p=>p[1]+.015);
  }
  guides[edge.id]=out;
 }
 return guides;
};
