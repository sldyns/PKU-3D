'use strict';
// Split the existing thin footprint triangles against the actual rendered
// ground. Carry their X/Z and UV through every cut, including across curbs.
const lift=.012,epsilon=1e-9;
function area(p){
 let sum=0;
 for(let i=1;i+1<p.length;i++)sum+=(p[i][0]-p[0][0])*(p[i+1][1]-p[0][1])-(p[i][1]-p[0][1])*(p[i+1][0]-p[0][0]);
 return sum/2;
}
function split(p,side){
 const values=p.map(side);
 if(values.every(v=>v>=-epsilon))return [p,[]];
 if(values.every(v=>v<=epsilon))return [[],p];
 const yes=[],no=[];
 for(let i=0;i<p.length;i++){
  const j=(i+1)%p.length,a=p[i],b=p[j],da=values[i],db=values[j];
  if(da>=-epsilon)yes.push(a);
  if(da<=epsilon)no.push(a);
  if(da*db<0&&Math.abs(da)>epsilon&&Math.abs(db)>epsilon){
   const t=da/(da-db),v=a.map((k,n)=>k+t*(b[n]-k));yes.push(v);no.push(v);
  }
 }
 return [yes,no];
}
const bounds=p=>[Math.min(...p.map(v=>v[0])),Math.min(...p.map(v=>v[1])),Math.max(...p.map(v=>v[0])),Math.max(...p.map(v=>v[1]))];
const overlap=(a,b)=>a[0]<=b[2]&&a[2]>=b[0]&&a[1]<=b[3]&&a[3]>=b[1];
const height=(plane,v)=>plane.y+plane.dx*(v[0]-plane.x)+plane.dz*(v[1]-plane.z);
function overlay(cells,surface){
 const result=[];
 for(const cell of cells){
  const p=cell.p,prior=cell.plane;
  if(!overlap(bounds(p),surface.bounds)||prior&&p.every(v=>height(surface,v)<=height(prior,v)+epsilon)){
   result.push(cell);continue;
  }
  let common=p;const outside=[];
  for(const side of surface.sides){
   const [inside,rest]=split(common,side);if(rest.length>=3)outside.push(rest);
   common=inside;if(common.length<3)break;
  }
  if(common.length<3||Math.abs(area(common))<epsilon){result.push(cell);continue;}
  const [upper,lower]=prior?split(common,v=>height(surface,v)-height(prior,v)):[common,[]];
  if(upper.length<3){result.push(cell);continue;}
  for(const part of [...outside,lower])if(part.length>=3)result.push({p:part,plane:prior});
  result.push({p:upper,plane:surface});
 }
 return result;
}
function world(row,x,y,z){return [row[12]+row[0]*x+row[4]*y+row[8]*z,row[14]+row[2]*x+row[6]*y+row[10]*z,row[13]+row[1]*x+row[5]*y+row[9]*z];}
function create(geometry,row){
 if(row.length!==28||row[21]!==422||row[1]||row[4]||row[6]||row[9]||row[5]<=0)
  throw Error('Review the ground footprint transform');
 const outline=[];
 for(let i=0;i<geometry.v.length;i+=8){
  const v=geometry.v,p=world(row,v[i],v[i+1],v[i+2]);outline.push([p[0],p[1],v[i],v[i+2],v[i+6],v[i+7]]);
 }
 const extent=bounds(outline),surfaces=[];
 function sample(vertices,rows,spatial){
  for(let i=0;i<rows.length;i+=28){
   const s=i/28*5,r=spatial[s+3],x=spatial[s],z=spatial[s+2];
   if(!overlap(extent,[x-r,z-r,x+r,z+r]))continue;
   const m=rows.subarray(i,i+16);
   for(let j=0;j<vertices.length;j+=24){
    const a=world(m,vertices[j],vertices[j+1],vertices[j+2]),b=world(m,vertices[j+8],vertices[j+9],vertices[j+10]),c=world(m,vertices[j+16],vertices[j+17],vertices[j+18]);
    const pts=[a,b,c],box=bounds(pts);if(!overlap(extent,box))continue;
    const ax=b[0]-a[0],az=b[1]-a[1],bx=c[0]-a[0],bz=c[1]-a[1],det=ax*bz-az*bx;
    if(Math.abs(det)<epsilon)continue;
    const sides=pts.map((p,n)=>{const q=pts[(n+1)%3];return v=>Math.sign(det)*((q[0]-p[0])*(v[1]-p[1])-(q[1]-p[1])*(v[0]-p[0]));});
    surfaces.push({x:a[0],z:a[1],y:a[2],dx:((b[2]-a[2])*bz-az*(c[2]-a[2]))/det,
     dz:(ax*(c[2]-a[2])-(b[2]-a[2])*bx)/det,sides,bounds:box});
   }
  }
 }
 function finish(placed){
  const out=[];
  for(let i=0;i<outline.length;i+=3){
   const source=outline.slice(i,i+3);let cells=[{p:source,plane:null}];
   for(const s of surfaces)cells=overlay(cells,s);
   let covered=0;
   for(const {p,plane} of cells){
    const size=Math.abs(area(p));if(size<epsilon)continue;
    if(!plane)throw Error('Missing drawn terrain under the mapped footprint');
    covered+=size;
    const nx=-(plane.dx*placed[0]+plane.dz*placed[2])/placed[5],nz=-(plane.dx*placed[8]+plane.dz*placed[10])/placed[5],norm=Math.hypot(nx,1,nz);
    for(let j=1;j+1<p.length;j++){
     const tri=[p[0],p[j],p[j+1]];if(Math.abs(area(tri))<epsilon)continue;
     for(const v of tri)out.push(v[2],(height(plane,v)+lift-placed[13])/placed[5],v[3],nx/norm,1/norm,nz/norm,v[4],v[5]);
    }
   }
   if(Math.abs(covered-Math.abs(area(source)))>1e-6)throw Error('Mapped footprint coverage differs from source');
  }
  return {v:new Float32Array(out)};
 }
 return {sample,finish};
}
module.exports={create,lift};
