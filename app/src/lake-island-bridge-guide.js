/* The island bridge's stone treads share one section across the narrow guide.
   The graded approach already follows the mapped path wherever it is higher
   than the stone. Keep both surfaces, including partially buried lower steps. */
(function(Y){'use strict';
const near=1e-7,clearance=.20;
function at(s,z){return s.y+s.slope*(z-s.z);}
function slice(poly,distance){
 const out=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],da=distance(a),db=distance(b);
  if(da>=0)out.push(a);
  if(da*db<0){const t=da/(da-db);out.push(a.map((n,j)=>n+t*(b[j]-n)));}
 }
 return out;
}
function sections(walkways,x,low,high){
 const lines=[],cuts=[low,high],p=walkways.points,indices=walkways.crossings;
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
  if(x<Math.min(p[a],p[b],p[c])||x>=Math.max(p[a],p[b],p[c])||
   low>Math.max(p[a+2],p[b+2],p[c+2])||high<Math.min(p[a+2],p[b+2],p[c+2]))continue;
  const ends=[];
  for(const [u,v] of [[a,b],[b,c],[c,a]]){
   if((p[u]>x)===(p[v]>x))continue;
   const t=(x-p[u])/(p[v]-p[u]);
   ends.push([p[u+2]+t*(p[v+2]-p[u+2]),p[u+1]+t*(p[v+1]-p[u+1])]);
  }
  ends.sort((u,v)=>u[0]-v[0]);
  const [[z,y],[end,last]]=ends;
  if(end-z<near)continue;
  const line={z,y,end,slope:(last-y)/(end-z)};
  // Deck boards and the bevels of the slabs can overlap in plan.
  for(const other of lines){
   const left=Math.max(low,z,other.z),right=Math.min(high,end,other.end);
   if(right-left<=near)continue;
   const first=at(line,left)-at(other,left),next=at(line,right)-at(other,right);
   if(first*next<0)cuts.push(left+(right-left)*first/(first-next));
  }
  lines.push(line);cuts.push(Math.max(low,z),Math.min(high,end));
 }
 cuts.sort((a,b)=>a-b);const bands=[];
 for(let i=1;i<cuts.length;i++){
  const z=cuts[i-1],end=cuts[i];if(end-z<near)continue;
  const mid=(z+end)*.5;let top=null;
  for(const line of lines)if(line.z<=mid&&mid<=line.end&&(!top||at(line,mid)>at(top,mid)))top=line;
  const last=bands.at(-1);
  if(last&&(last.top===top||last.top&&top&&Math.abs(last.top.slope-top.slope)<near&&Math.abs(at(last.top,z)-at(top,z))<near))last.end=end;
  else bands.push({z,end,top});
 }
 return bands;
}
// Each of the three source edges is straight. Where a full band lies on one
// tread it needs only the convex boundary of that clipped ribbon.
function outline(points){
 points.sort((a,b)=>a[0]-b[0]||a[2]-b[2]);
 function chain(line){
  const side=[];
  for(const p of line){
   while(side.length>=2){
    const a=side.at(-2),b=side.at(-1);
    if((b[0]-a[0])*(p[2]-a[2])-(b[2]-a[2])*(p[0]-a[0])>1e-7)break;
    side.pop();
   }
   side.push(p);
  }
  side.pop();return side;
 }
 const first=chain(points);
 return first.concat(chain(points.reverse())).reverse();
}
function fit(raw,bands){
 const xyz=[],path=p=>p[1];
 function triangles(poly,height){
  for(let j=2;j<poly.length;j++){
   const u=poly[0],v=poly[j-1],w=poly[j];
   if(Math.abs((v[0]-u[0])*(w[2]-u[2])-(v[2]-u[2])*(w[0]-u[0]))<1e-10)continue;
   for(const q of [u,v,w])xyz.push(q[0],height(q),q[2]);
  }
 }
 const base=[];
 for(let i=0;i<raw.length;i+=24)base.push([i,i+8,i+16].map(k=>[raw[k],raw[k+1]-clearance,raw[k+2]]));
 for(const band of bands){
  const polys=[];
  for(const tri of base){
   if(tri.every(p=>p[2]<=band.z)||tri.every(p=>p[2]>=band.end))continue;
   const poly=slice(slice(tri,p=>p[2]-band.z),p=>band.end-p[2]);
   if(poly.length>=3)polys.push(poly);
  }
  if(!polys.length)continue;
  if(!band.top){for(const poly of polys)triangles(poly,path);continue;}
  const stone=p=>at(band.top,p[2]),above=p=>stone(p)-path(p);
  if(polys.every(poly=>poly.every(p=>above(p)>=-near))){
   triangles(outline(polys.flat()),stone);continue;
  }
  for(const poly of polys){
   if(poly.every(p=>above(p)<=near))triangles(poly,path);
   else if(poly.every(p=>above(p)>=-near))triangles(poly,stone);
   else{triangles(slice(poly,above),stone);triangles(slice(poly,p=>-above(p)),path);}
  }
 }
 return xyz;
}
function compile(graph,walkways,gradedGuide){
 const bridge=graph.edges.find(e=>e.source==='way/1098805615');
 if(!bridge)return {};
 const ends=new Set([bridge.a,bridge.b]);
 const edges=graph.edges.filter(e=>e===bridge||(e.source==='way/1098805614'||e.source==='way/304218700')&&(ends.has(e.a)||ends.has(e.b)));
 const x=(bridge.points[0][0]+bridge.points.at(-1)[0])/2;
 const zs=edges.flatMap(e=>e.points.map(p=>p[1])),bands=sections(walkways,x,Math.min(...zs)-1,Math.max(...zs)+1);
 if(!bands.some(b=>b.top))throw Error('Missing island bridge stone tops');
 const guides={};
 for(const edge of edges)guides[edge.id]=fit(gradedGuide(edge.id),bands);
 return guides;
}
Y.LakeIslandBridgeGuide={compile};
})(YY);
