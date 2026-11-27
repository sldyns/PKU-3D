/* Minghe Yuan's mapped pond, OSM way/679485581. The former generic water
   sheet sat above the surrounding ground. Keep the registered water outline
   and the existing bed plate. The small shore transitions and the relative
   water datum interpolate between those surfaces; they are not surveyed. */
(function(Y){'use strict';
const feature=Y.CAMPUS?.features?.find(f=>f.properties?.id==='way/679485581'&&f.properties.pickId===245);
const outline=feature?.geometry?.type==='Polygon'&&feature.geometry.coordinates?.[0];
if(outline?.length!==17||!outline.every(p=>p?.length===2&&p.every(Number.isFinite))||
   outline[0][0]!==outline[16][0]||outline[0][1]!==outline[16][1])return;
const ring=outline.slice(0,-1),level=0,bankKey='minghe245-earth-bank';
const convex=poly=>poly.every(([x,z],i)=>{
 const [u,v]=poly[(i+1)%poly.length],[s,t]=poly[(i+2)%poly.length];
 return (u-x)*(t-v)-(v-z)*(s-u)>1e-6;
});
const count=ring.length,dist=.70;
const inward=ring.map(([x,z],i)=>{
 const [nx,nz]=ring[(i+1)%count],length=Math.hypot(nx-x,nz-z);
 return [(z-nz)/length,(nx-x)/length];
});
function offset(width){
 return ring.map(([x,z],i)=>{
  const a=inward[(i+count-1)%count],b=inward[i],m=width/(1+a[0]*b[0]+a[1]*b[1]);
  return [x+m*(a[0]+b[0]),z+m*(a[1]+b[1])];
 });
}
const outer=offset(-dist),inner=offset(dist),closed=[...outer,outer[0]];
const bounds=[Math.min(...outer.map(p=>p[0])),Math.min(...outer.map(p=>p[1])),Math.max(...outer.map(p=>p[0])),Math.max(...outer.map(p=>p[1]))];
// Split at the sole concave bend on the west shore. Both halves are convex.
const cut={bounds,cutPolygons:[outer.slice(5,14),[...outer.slice(13),...outer.slice(0,6)]]};
if(!cut.cutPolygons.every(convex))return;
const contains=(x,z)=>x>=bounds[0]&&x<=bounds[2]&&z>=bounds[1]&&z<=bounds[3]&&Y.Footprints.insideRing([x,z],closed);
// Reconstruct the original 1.1 m generic ribbon for this OSM feature. Match
// the stored Float32 triangle positions, independent of indexing or winding.
let legacyFaces;
function faceKey(v,i){
 return [0,8,16].map(k=>[v[i+k],v[i+k+1],v[i+k+2]].join(',')).sort().join('/');
}
function trimEdge(src){
 if(!legacyFaces){
  const old=new Float32Array(Y.Geo.ribbon(outline,1.1,.25,false).v);
  legacyFaces=new Set();for(let i=0;i<old.length;i+=24)legacyFaces.add(faceKey(old,i));
 }
 const pieces=[];let from=0;
 for(let i=0;i<src.length;i+=24){
  if(src[i]<bounds[0]||src[i]>bounds[2]||src[i+2]<bounds[1]||src[i+2]>bounds[3]||!legacyFaces.has(faceKey(src,i)))continue;
  if(i>from)pieces.push(src.subarray(from,i));from=i+24;
 }
 if(!from)return src;
 pieces.push(src.subarray(from));const result=new Float32Array(pieces.reduce((sum,p)=>sum+p.length,0));let off=0;
 for(const p of pieces){result.set(p,off);off+=p.length;}return result;
}
function emit(engine){
 const mesh=new Y.Geo.Geometry();
 // The outer soil and inner bed lip inherit the shared TIN; keep the waterline
 // horizontal. UV.y is the grade weight consumed during terrain subdivision.
 const layers=[[outer,.02,1],[ring,level,0],[inner,-.20,1]];
 function vertex(layer,i){const [line,h,weight]=layers[layer],[x,z]=line[i];return [[x,h,z],[0,weight]];}
 function tri(a,b,c){mesh.tri(a[0],b[0],c[0],[a[1],b[1],c[1]]);}
 for(let j=0;j<2;j++)for(let i=0;i<count;i++){
  const n=(i+1)%count,a=vertex(j,i),b=vertex(j,n),c=vertex(j+1,n),d=vertex(j+1,i);
  tri(a,c,b);tri(a,d,c);
 }
 engine.add(bankKey,mesh,Y.M.identity(),'#c6d3b4',[0,0,0,0]);
}
Y.MinghePond={bankKey,level,cut,contains,trimEdge,emit};
})(YY);
