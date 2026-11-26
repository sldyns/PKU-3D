'use strict';

// Build a contact-height grid from the final draw vertices. Only upward ground
// faces participate. Partially covered cells retain the actual dry footprint.
module.exports=function sampleSculptedGround(vertices,matrix){
 const step=.25,triangles=[];
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
 for(let i=0;i<vertices.length;i+=24){
  const tri=[0,8,16].map(k=>[0,1,2].map(a=>matrix[12+a]+matrix[a]*vertices[i+k]+matrix[4+a]*vertices[i+k+1]+matrix[8+a]*vertices[i+k+2]));
  const [a,b,c]=tri,dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],ex=c[0]-a[0],ey=c[1]-a[1],ez=c[2]-a[2];
  const ny=dz*ex-dx*ez;if(ny<=.5*Math.hypot(dy*ez-dz*ey,ny,dx*ey-dy*ex))continue;
  triangles.push(tri);
  for(const [x,,z] of tri){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,z);bottom=Math.max(bottom,z);}
 }
 const ox=Math.floor(left/step)*step,oz=Math.floor(top/step)*step;
 const cols=Math.ceil((right-ox)/step),rows=Math.ceil((bottom-oz)/step),width=cols+1;
 const heights=new Int16Array(width*(rows+1)),nearest=new Float64Array(heights.length).fill(Infinity);
 const coverage=new Float64Array(cols*rows),mask=new Uint8Array(Math.ceil(coverage.length/8)),edges=new Map();
 function cut(poly,axis,bound,sign){
  const out=[];
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],da=sign*(a[axis]-bound),db=sign*(b[axis]-bound);
   if(da>=0)out.push(a);
   if(da*db<0){const t=da/(da-db);out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);}
  }
  return out;
 }
 function area(poly){
  let s=0;const a=poly[0];
  for(let i=2;i<poly.length;i++){
   const b=poly[i-1],c=poly[i];s+=(b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1]);
  }
  return s/2;
 }
 function distance(poly,x,z){
  let inside=true,d=Infinity;
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],dx=b[0]-a[0],dz=b[1]-a[1],u=x-a[0],v=z-a[1];
   if(dz*u-dx*v< -1e-12)inside=false;
   const t=Math.max(0,Math.min(1,(u*dx+v*dz)/(dx*dx+dz*dz||1)));
   d=Math.min(d,(u-t*dx)**2+(v-t*dz)**2);
  }
  return inside?0:d;
 }
 const rough=new Map();
 function collect(tri,pass){
  const [a,b,c]=tri,p=tri.map(([x,,z])=>[x,z]);
  const dx=b[0]-a[0],dz=b[2]-a[2],ex=c[0]-a[0],ez=c[2]-a[2],det=dx*ez-dz*ex;
  const sx=((b[1]-a[1])*ez-(c[1]-a[1])*dz)/det,sz=(dx*(c[1]-a[1])-ex*(b[1]-a[1]))/det;
  const x0=Math.floor((Math.min(a[0],b[0],c[0])-ox)/step),x1=Math.ceil((Math.max(a[0],b[0],c[0])-ox)/step);
  const z0=Math.floor((Math.min(a[2],b[2],c[2])-oz)/step),z1=Math.ceil((Math.max(a[2],b[2],c[2])-oz)/step);
  for(let iz=z0;iz<z1;iz++)for(let ix=x0;ix<x1;ix++){
   const cell=iz*cols+ix;if(pass===2&&!rough.has(cell))continue;
   const x=ox+ix*step,z=oz+iz*step;
   const poly=cut(cut(cut(cut(p,0,x,1),0,x+step,-1),1,z,1),1,z+step,-1);
   const surface=area(poly);if(surface<=1e-12)continue;
   if(pass===1){
    if(edges.has(cell))edges.get(cell).push(poly);
    if(!rough.has(cell)){
     const node=iz*width+ix,h=heights[node],ata=heights[node+1]-h,atb=heights[node+width]-h,diag=heights[node+width+1]-h;
     // Both the draw triangle and each half-cell are planar. Their greatest
     // difference is attained at a clipped vertex, including diagonal cuts.
     const corners=poly.slice();
     for(let j=0;j<poly.length;j++){
      const u=poly[j],v=poly[(j+1)%poly.length],du=u[0]-x-u[1]+z,dv=v[0]-x-v[1]+z;
      if(du*dv<0){const t=du/(du-dv);corners.push([u[0]+t*(v[0]-u[0]),u[1]+t*(v[1]-u[1])]);}
     }
     const different=corners.some(([xx,zz])=>{
      const u=(xx-x)/step,v=(zz-z)/step,grid=h+(u>=v?u*ata+v*(diag-ata):v*atb+u*(diag-atb));
      return Math.abs(grid/1000-(a[1]+sx*(xx-a[0])+sz*(zz-a[2])))>.008;
     });
     if(different)rough.set(cell,{h:new Int16Array(25),d:new Float64Array(25).fill(Infinity)});
    }
    continue;
   }
   if(pass===2){
    const fine=rough.get(cell);
    for(let j=0;j<5;j++)for(let i=0;i<5;i++){
     const n=5*j+i;if(!fine.d[n])continue;
     const xx=x+step*i/4,zz=z+step*j/4,d=distance(p,xx,zz);
     if(d<fine.d[n]){fine.d[n]=d;fine.h[n]=Math.round(1000*(a[1]+sx*(xx-a[0])+sz*(zz-a[2])));}
    }
    continue;
   }
   coverage[cell]+=surface;
   for(const j of [0,1])for(const i of [0,1]){
    const id=(iz+j)*width+ix+i;if(nearest[id]===0)continue;
    const xx=x+i*step,zz=z+j*step,d=distance(p,xx,zz);
    if(d<nearest[id]){
     nearest[id]=d;const mm=Math.round(1000*(a[1]+sx*(xx-a[0])+sz*(zz-a[2])));
     if(Math.abs(mm)>32767)throw Error('Sculpted ground exceeds signed millimetres');
     heights[id]=mm;
    }
   }
  }
 }
 for(const tri of triangles)collect(tri,0);
 for(let i=0;i<coverage.length;i++){
  if(coverage[i]>=step*step-3e-6)mask[i>>3]|=1<<(i&7);
  else if(coverage[i]>1e-10)edges.set(i,[]);
 }
 for(const tri of triangles)collect(tri,1);
 for(const tri of triangles)collect(tri,2);
 // A convex clipped shore takes one short ring. Use the individual fragments
 // wherever their hull would close a concavity or an opening.
 function hull(polys){
  const pts=polys.flat().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  function chain(points){const out=[];
   for(const p of points){
    while(out.length>=2){
     const a=out[out.length-2],b=out[out.length-1];
     if((b[1]-a[1])*(p[0]-a[0])-(b[0]-a[0])*(p[1]-a[1])>1e-11)break;
     out.pop();
    }
    out.push(p);
   }
   out.pop();return out;
  }
  return chain(pts).concat(chain(pts.reverse()));
 }
 const boundary=[];
 for(const [id,polys] of edges){
  const rim=hull(polys),x=ox+step*(id%cols),z=oz+step*Math.floor(id/cols);
  const rings=Math.abs(area(rim)-coverage[id])<3e-6?[rim]:polys;
  const packed=[];
  for(const poly of rings){
   const ring=poly.map(p=>[Math.round((p[0]-x)*4096/step),Math.round((p[1]-z)*4096/step)]);
   if(area(ring)>0)packed.push(ring.flat());
  }
  if(packed.length)boundary.push([id,packed]);
 }

 const fine=[];for(const [i,{h}] of [...rough].sort((a,b)=>a[0]-b[0]))fine.push(i,...h);
 const rings=[];for(const [cell,group] of boundary){rings.push(cell,group.length);for(const ring of group)rings.push(ring.length,...ring);}
 return {ox,oz,step,cols,rows,heights:pack(heights),mask:Buffer.from(mask).toString('base64'),boundary:pack(rings),fine:pack(fine)};
};
// Delta-coded signed words with a short run for repeated grid heights.
function pack(values){
 const bytes=[];let previous=0;
 function word(v){while(v>=128){bytes.push((v&127)|128);v>>>=7;}bytes.push(v);}
 for(let i=0;i<values.length;){
  const value=values[i++],delta=value-previous;previous=value;
  if(delta)word((delta<<1)^(delta>>31));
  else{let n=1;while(i<values.length&&values[i]===previous){n++;i++;}word(0);word(n);}
 }
 return [values.length,Buffer.from(bytes).toString('base64')];
}
