'use strict';
// The public porch visit ends short of the stairs. The original, longer OSM
// edge reaches the top landing. Preserve its projected strip and both endpoints.
function clip(poly,side){
 const out=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],da=side(a),db=side(b);
  if(da>=0)out.push(a);
  if(da*db<0){const t=da/(da-db);out.push(a.map((v,j)=>v+t*(b[j]-v)));}
 }
 return out;
}
const cross=(a,b,p)=>(b[0]-a[0])*(p[2]-a[2])-(b[2]-a[2])*(p[0]-a[0]);
function fan(out,poly){
 for(let i=2;i<poly.length;i++){
  const [a,b,c]=[poly[0],poly[i-1],poly[i]],area=cross(a,b,c);
  if(Math.abs(area)<1e-9)continue;
  for(const v of area<0?[a,b,c]:[a,c,b])out.push(...v);
 }
}
module.exports=function porchGuide(graph,walkways,gradedRoute,porch){
 const edge=graph.edges.find(e=>e.source==='way/1160812178'&&e.points.length===2&&
  e.points.some(p=>Math.hypot(p[0]-405.711,p[1]-316.382)<.025)&&
  e.points.some(p=>Math.hypot(p[0]-408.128,p[1]-358.752)<.025));
 if(!edge)return {};
 const ids=walkways.courts.get(26);
 if(!ids?.length)throw Error('Missing Science Two porch support');
 const points=walkways.points,floors=[];
 for(let i=0;i<ids.length;i+=3){
  const tri=ids.slice(i,i+3).map(j=>points.slice(3*j,3*j+3));
  if(Math.abs(cross(...tri))>1e-9)floors.push(tri);
 }
 const extent=porch.cut.cutPolygons[0],end=extent[2],start=extent[3];
 const outside=p=>(end[0]-start[0])*(p[2]-start[1])-(end[1]-start[1])*(p[0]-start[0]);
 const raw=gradedRoute(edge.id),out=[];
 for(let i=0;i<raw.length;i+=24){
  const original=[0,8,16].map(k=>[raw[i+k],raw[i+k+1]-.20,raw[i+k+2]]);
  fan(out,clip(original,outside));
  const near=clip(original,p=>-outside(p));
  if(near.length<3)continue;
  const sign=Math.sign(cross(...original));
  for(const floor of floors){
   let poly=floor;
   for(let j=0;j<near.length&&poly.length;j++){
    const a=near[j],b=near[(j+1)%near.length];poly=clip(poly,p=>sign*cross(a,b,p));
   }
   fan(out,poly);
  }
 }
 return {[edge.id]:out};
};
