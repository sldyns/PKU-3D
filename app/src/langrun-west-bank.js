/* Langrun Garden. OSM relation 11794417, outer way 863690569 v3
   (2026-10-28). Replace the reach between two unchanged survey nodes.
   The channel outline is mapped. The soil cross section is a display fit. */
(function(Y){'use strict';
const water=Y.CAMPUS?.features?.find(f=>f.properties.id==='relation/11794417'&&f.properties.pickId===3);
if(!water)return;
const polygon=water.geometry.coordinates[0],source=polygon[0],first=73,last=83;
if(source[first]?.[0]!==-138.943||source[last]?.[0]!==-114.1)throw Error('Review the Langrun west bank source');
const surveyed=[
 [-138.943,-506.750],[-133.213,-514.512],[-128.763,-518.764],[-124.971,-521.174],[-121.273,-522.406],
 [-118.797,-524.061],[-116.867,-527.769],[-116.089,-531.467],[-116.474,-535.208],[-119.600,-541.993],
 [-123.238,-546.656],[-128.524,-552.052],[-129.045,-555.572],[-133.093,-561.679],[-134.169,-562.045],
 [-140.421,-561.690],[-141.873,-562.567],[-142.795,-564.877],[-143.171,-568.097],[-142.479,-572.638],
 [-140.891,-575.725],[-137.961,-577.923],[-135.416,-578.479],[-133.119,-578.068],[-130.531,-575.114],
 [-129.472,-572.616],[-127.781,-562.567],[-127.235,-561.024],[-123.613,-556.494],[-122.614,-553.207],
 [-121.154,-551.930],[-118.720,-552.485],[-116.559,-555.417],[-114.100,-560.147]
];
const ring=[...source.slice(0,first),...surveyed,...source.slice(last+1)];
water.geometry={...water.geometry,coordinates:[[ring,...polygon.slice(1)],...water.geometry.coordinates.slice(1)]};
function sheet(){return {v:Float32Array.from(Y.Footprints.surface(water.geometry,.5).v)};}
function trim(src){
 // Match the two join sections and the exact authored triangles. The shared
 // water-edge bucket contains many unrelated lakes, including the inner bank.
 const face=(v,i)=>[0,8,16].map(j=>[v[i+j],v[i+j+1],v[i+j+2]].join(',')).sort().join('/');
 const remove=new Set();
 for(const [outline,end] of [[source,last],[ring,first+surveyed.length-1]]){
  const ribbon=Float32Array.from(Y.Geo.ribbon(outline,1.1,.25,false).v);
  for(let i=(first-1)*48;i<(end+1)*48;i+=24)remove.add(face(ribbon,i));
 }
 const pieces=[];let from=0;
 for(let i=0;i<src.length;i+=24){
  if(src[i]<-150||src[i]>-109||src[i+2]<-581||src[i+2]>-497||!remove.has(face(src,i)))continue;
  pieces.push(src.subarray(from,i));from=i+24;
 }
 if(!from)return src;
 pieces.push(src.subarray(from));return join(pieces);
}
function join(pieces){
 const v=new Float32Array(pieces.reduce((n,p)=>n+p.length,0));
 let at=0;for(const p of pieces){v.set(p,at);at+=p.length;}return v;
}
function triangle(mesh,a,b,c){
 if((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0])>0)mesh.tri(a,c,b);
 else mesh.tri(a,b,c);
}
function strip(mesh,a,b){
 for(let i=1;i<a.length;i++){triangle(mesh,a[i-1],b[i-1],b[i]);triangle(mesh,a[i-1],b[i],a[i]);}
}
function bank(terrain){
 const mesh=new Y.Geo.Geometry(),begin=first-1,end=first+surveyed.length;
 let prev;
 for(let i=begin;i<=end;i++){
  const p=ring[i],a=ring[i-1],b=ring[i+1],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  const joint=i===begin||i===end,dist=joint?[-.55,-.19,0,.55]:[-.72,-.19,0,.35];
  const row=dist.map((s,j)=>{
   const x=p[0]-s*dz/length,z=p[1]+s*dx/length,h=terrain.height(x,z);
   return [x,joint?h+.25:j===0?h+.032:j===1?.56:j===2?.5:h+.015,z];
  });
  if(prev)strip(mesh,prev,row);prev=row;
 }
 return Float32Array.from(mesh.v);
}
function bounds(poly){return [Math.min(...poly.map(p=>p[0])),Math.min(...poly.map(p=>p[1])),Math.max(...poly.map(p=>p[0])),Math.max(...poly.map(p=>p[1]))];}
function cut(poly){
 let area=0;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];area+=a[0]*b[1]-a[1]*b[0];}
 return {bounds:bounds(poly),cutPolygons:[area>0?poly:poly.slice().reverse()]};
}
// Where the embankment meets the pond rim or turns around an acute road bend,
// split the two sloping triangles along their physical line of intersection.
// Publish only the exposed face, exactly the same for drawing and footing.
function exposed(src,terrain){
 const faces=[];
 for(let i=0;i<src.length;i+=24){
  const v=src.subarray(i,i+24),ps=[0,8,16].map(j=>[v[j],v[j+2]]),n=[v[3],v[4],v[5]];
  if(n[1]<1e-7)continue;
  const level=([x,z])=>v[1]-(n[0]*(x-v[0])+n[2]*(z-v[2]))/n[1];
  faces.push({v,ps,level,b:bounds(ps)});
 }
 return join(faces.map((f,i)=>{
  let visible=f.v;
  for(let j=0;j<faces.length&&visible.length;j++){
   const g=faces[j];
   if(i===j||f.b[0]>=g.b[2]||f.b[1]>=g.b[3]||f.b[2]<=g.b[0]||f.b[3]<=g.b[1])continue;
   const dh=g.ps.map((p,k)=>g.v[k*8+1]-f.level(p));
   if(Math.max(...dh)<1e-6&&(j>i||Math.min(...dh)<-1e-6))continue;
   const upper=[];
   for(let k=0;k<3;k++){
    const m=(k+1)%3,a=g.ps[k],b=g.ps[m],h=dh[k],next=dh[m];
    if(h>=-1e-6)upper.push(a);
    if(h*next<0&&Math.abs(h)>1e-6&&Math.abs(next)>1e-6){
     const t=h/(h-next);upper.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
    }
   }
   if(upper.length>=3)visible=terrain.cutFootprint(visible,cut(upper));
  }
  return visible;
 }));
}
function surfaces(terrain){
 let rim=bank(terrain);const mesh=new Y.Geo.Geometry(),pavement=[];
 for(const rows of Y.LangrunNorthPath?.approaches(terrain)||[]){
  let prev;
  for(const row of rows){
   const toes=row.sides.map(([x,y,z],side)=>{
    const opposite=row.sides[1-side],dx=x-opposite[0],dz=z-opposite[2],width=Math.hypot(dx,dz),rise=Math.max(0,y-terrain.height(x,z)-.035);
    const reach=Math.min(.84,.12+rise*1.15),u=x+dx/width*reach,v=z+dz/width*reach;
    return [u,terrain.height(u,v)+.032,v];
   });
   if(prev){
    const corners=[prev.sides[0],row.sides[0],row.sides[1],prev.sides[1]].map(p=>[p[0],p[2]]);
    pavement.push(cut(corners.slice(0,3)),cut([corners[0],corners[2],corners[3]]));
    for(const side of [0,1])strip(mesh,[prev.sides[side],prev.toes[side]],[row.sides[side],toes[side]]);
   }
   prev={sides:row.sides,toes};
  }
 }
 let shoulder=Float32Array.from(mesh.v);
 for(const area of pavement){rim=terrain.cutFootprint(rim,area);shoulder=terrain.cutFootprint(shoulder,area);}
 return exposed(join([rim,shoulder]),terrain);
}
Y.LangrunWestBank={sheet,trim,surfaces,join};
})(YY);
