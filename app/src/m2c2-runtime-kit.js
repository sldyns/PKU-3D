/* Shared runtime geometry, instance-row slicing, polygon clipping and builder helpers for M2c2. */
(function(Y){'use strict';
const M=Y.M,G=Y.Geo,B=Y.BuilderKit;
let unitCube;
function cubeV(){return (unitCube ||= G.box()).v;}

function basisFrame(x0,z0,ux,uz,vx,vz){
 return {
  world:(u,v)=>[x0+ux*u+vx*v,z0+uz*u+vz*v],
  at:(u,y,v)=>[x0+ux*u+vx*v,y,z0+uz*u+vz*v],
  local:(x,z)=>{const dx=x-x0,dz=z-z0,det=ux*vz-uz*vx;return [(dx*vz-dz*vx)/det,(ux*dz-uz*dx)/det];}
 };
}

function yawFrame(origin,yaw){
 const c=Math.cos(yaw),s=Math.sin(yaw);
 return {
  c,s,
  world:(u,v)=>[origin[0]+c*u+s*v,origin[1]-s*u+c*v],
  at:(u,y,v)=>[origin[0]+c*u+s*v,y,origin[1]-s*u+c*v],
  local:(x,z)=>{const dx=x-origin[0],dz=z-origin[1];return [c*dx-s*dz,s*dx+c*dz];},
  mat:()=>M.transform([origin[0],0,origin[1]],[1,1,1],yaw)
 };
}

function meshMap(names){
 const m=new Map();
 if(names)for(const n of names)m.set(n,new G.Geometry());
 return name=>{if(!m.has(name))m.set(name,new G.Geometry());return m.get(name);};
}

function addParts(engine,prefix,parts,styles,matrix=M.identity(),owner=0,extra=[0,0]){
 const list=parts instanceof Map?parts.entries():Object.entries(parts);
 for(const [name,g] of list){
  if(!g||!g.v.length)continue;
  const st=styles[name];
  engine.add(prefix+name,g,matrix,st[0],[st[1],owner,...(st[2]||extra)]);
 }
}

function unitBox(g,u0,u1,y0,y1,v0,v1,map){
 const src=cubeV(),du=u1-u0,dy=y1-y0,dv=v1-v0;
 for(let i=0;i<src.length;i+=8){
  const p=[u0+(src[i]+.5)*du,y0+(src[i+1]+.5)*dy,v0+(src[i+2]+.5)*dv];
  g.vertex(map?map(p[0],p[1],p[2]):p,src.slice(i+3,i+6),src.slice(i+6,i+8));
 }
}

function centerBox(g,x,y,z,w,h,d,map){
 const src=cubeV();
 for(let i=0;i<src.length;i+=8){
  const p=[x+src[i]*w,y+src[i+1]*h,z+src[i+2]*d];
  g.vertex(map?map(p[0],p[1],p[2]):p,src.slice(i+3,i+6),src.slice(i+6,i+8));
 }
}

function quadBox(g,x0,x1,y0,y1,z0,z1,closedBottom=true){
 const p=(x,y,z)=>[x,y,z];
 g.quad(p(x0,y0,z1),p(x1,y0,z1),p(x1,y1,z1),p(x0,y1,z1));
 g.quad(p(x1,y0,z0),p(x0,y0,z0),p(x0,y1,z0),p(x1,y1,z0));
 g.quad(p(x0,y0,z0),p(x0,y0,z1),p(x0,y1,z1),p(x0,y1,z0));
 g.quad(p(x1,y0,z1),p(x1,y0,z0),p(x1,y1,z0),p(x1,y1,z1));
 g.quad(p(x0,y1,z1),p(x1,y1,z1),p(x1,y1,z0),p(x0,y1,z0));
 if(closedBottom)g.quad(p(x0,y0,z0),p(x1,y0,z0),p(x1,y0,z1),p(x0,y0,z1));
}

function tube(g,a,b,r,sides=8,ref,cap){
 const axis=M.norm(M.sub(b,a));
 const up=ref||(Math.abs(axis[2])<.9?[0,0,1]:[0,1,0]);
 const u=M.norm(M.cross(axis,up)),v=M.cross(axis,u);
 const ring=(p,i)=>{const t=2*Math.PI*i/sides;return p.map((e,k)=>e+r*(u[k]*Math.cos(t)+v[k]*Math.sin(t)));};
 for(let i=0;i<sides;i++)g.quad(ring(a,i),ring(a,i+1),ring(b,i+1),ring(b,i));
 if(cap){
  for(const [p,flip] of [[a,true],[b,false]])for(let i=1;i<sides-1;i++)g.tri(ring(p,0),ring(p,flip?i+1:i),ring(p,flip?i:i+1));
 }
}

function spliceRows(rows,spatial,geometry,edits,keepGeometry){
 let count=rows.length/28;
 for(const parts of edits.values())count+=parts.length-1;
 const data=new Float32Array(count*28),bounds=new Float32Array(count*5);
 let dst=0,src=0;
 const sorted=[...edits.entries()].sort((a,b)=>a[0]-b[0]);
 for(const [i,parts] of sorted){
  data.set(rows.subarray(src,i),dst);
  bounds.set(spatial.subarray(src/28*5,i/28*5),dst/28*5);
  dst+=i-src;src=i+28;
  for(const r of parts){
   data.set(r,dst);
   bounds.set(Y.Visibility.prepare(r,geometry),dst/28*5);
   dst+=28;
  }
 }
 data.set(rows.subarray(src),dst);
 bounds.set(spatial.subarray(src/28*5),dst/28*5);
 return keepGeometry?{geometry,data,spatial:bounds,count}:{data,spatial:bounds,count};
}

function filterRows(rows,spatial,removedIndices,geometry){
 if(!removedIndices.length)return null;
 const total=rows.length/28,count=total-removedIndices.length;
 const data=new Float32Array(count*28),bounds=new Float32Array(count*5);
 let first=0,to=0;
 for(const end of [...removedIndices,total]){
  data.set(rows.subarray(first*28,end*28),to*28);
  bounds.set(spatial.subarray(first*5,end*5),to*5);
  to+=end-first;first=end+1;
 }
 return geometry?{geometry,data,spatial:bounds,count}:{data,spatial:bounds,count};
}

function appendRow(rows,spatial,geometry,row){
 const data=new Float32Array(rows.length+28),bounds=new Float32Array(spatial.length+5);
 data.set(rows);data.set(row,rows.length);
 bounds.set(spatial);bounds.set(Y.Visibility.prepare(row,geometry),spatial.length);
 return {data,spatial:bounds,count:data.length/28};
}

function carveRow(row,axes,cut,order=[2,0,1]){
 const spans=axes.map(([,mid,step],j)=>{
  const lo=(cut[j][0]-mid)/step,hi=(cut[j][1]-mid)/step;
  return [Math.max(-.5,Math.min(lo,hi)),Math.min(.5,Math.max(lo,hi))];
 });
 if(spans.some(([lo,hi])=>!(hi-lo>.000001)))return null;
 const pieces=[],left=[[-.5,.5],[-.5,.5],[-.5,.5]];
 const save=()=>{
  const r=new Float32Array(row);
  for(let j=0;j<3;j++){
   const [lo,hi]=left[j],a=axes[j][0];
   for(let k=0;k<3;k++){r[12+k]+=row[a+k]*(lo+hi)/2;r[a+k]*=hi-lo;}
  }
  pieces.push(r);
 };
 for(const j of order){
  const [lo,hi]=spans[j];
  if(lo>-.499999){left[j]=[-.5,lo];save();}
  if(hi<.499999){left[j]=[hi,.5];save();}
  left[j]=spans[j];
 }
 return pieces;
}

function polyHalf(poly,dist){
 const out=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],s=dist(a),t=dist(b);
  if(s>=0)out.push(a);
  if((s>=0)!==(t>=0))out.push([a[0]+(b[0]-a[0])*s/(s-t),a[1]+(b[1]-a[1])*s/(s-t)]);
 }
 return out;
}

function polyOutside(poly,mask){
 if(![0,1].every(i=>Math.max(...poly.map(p=>p[i]))>Math.min(...mask.map(p=>p[i]))+1e-8&&
  Math.max(...mask.map(p=>p[i]))>Math.min(...poly.map(p=>p[i]))+1e-8))return [poly];
 const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
 const out=[],sign=Math.sign(cross(mask[0],mask[1],mask[2]));
 let inside=poly;
 for(let j=0;j<mask.length&&inside.length>=3;j++){
  const a=mask[j],b=mask[(j+1)%mask.length],d=p=>sign*cross(a,b,p);
  const other=polyHalf(inside,p=>-d(p));
  if(other.length>=3)out.push(other);
  inside=polyHalf(inside,d);
 }
 return out;
}

function polyFace(mesh,poly,y=.12){
 const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
 for(let j=2;j<poly.length;j++){
  let a=poly[0],b=poly[j-1],c=poly[j];const area=cross(a,b,c);
  if(Math.abs(area)<1e-9)continue;
  if(area>0)[b,c]=[c,b];
  const v=[a,b,c];mesh.tri(...v.map(([x,z])=>[x,y,z]),v,[[0,1,0],[0,1,0],[0,1,0]]);
 }
}

function recomputeNormals(v){
 for(let i=0;i<v.length;i+=24){
  const p=v.subarray(i,i+3),q=v.subarray(i+8,i+11),r=v.subarray(i+16,i+19);
  const n=M.norm(M.cross(M.sub(q,p),M.sub(r,p)));
  for(const j of [3,11,19])v.set(n,i+j);
 }
}

function lcg(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}

Y.M2c2RuntimeKit={
 basisFrame,yawFrame,meshMap,addParts,unitBox,centerBox,quadBox,tube,
 spliceRows,filterRows,appendRow,carveRow,polyHalf,polyOutside,polyFace,recomputeNormals,lcg
};
})(YY);
