'use strict';

// The university's side photograph shows the cornice rising continuously
// across the central bays. Fit the curvature between the existing summit
// and asphalt tie-ins. The photograph does not establish surveyed levels.
const prefix='alumnibridge1131-';
const halfLength=11.25, shoulder=6.7, rise=1.21;
// Keep the outer four of the 32 authored slope strips at each road joint.
const tieIn=halfLength-4*(halfLength-shoulder)/32;
const oldGrade=rise/(halfLength-shoulder);
const oldTop=x=>1.23-oldGrade*Math.max(0,Math.min(halfLength,Math.abs(x))-shoulder);

// An even quartic meets the retained outer half metre at both its level
// and its tangent. Its horizontal tangent at the crown introduces no kink.
const drop=oldGrade*(tieIn-shoulder), tangentDrop=oldGrade*tieIn/2;
function top(x){
 const station=Math.abs(x);
 if(station>=tieIn)return oldTop(x);
 const t2=(station/tieIn)**2;
 return 1.23-t2*((2*drop-tangentDrop)+(tangentDrop-drop)*t2);
}
const displacement=x=>top(x)-oldTop(x);
const outerArch=6.7*7.5/10.54;
const archCentre=x=>Math.abs(x)<outerArch/2?0:Math.sign(x)*outerArch;

// The long straight approach curbs and retaining cheeks need intermediate
// stations to keep contact with the graded deck. Preserve their corner UVs.
function clip(poly,at,side){
 const out=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],da=side*(a[0]-at),db=side*(b[0]-at);
  if(da>=0)out.push(a);
  if(da*db<0){
   const t=da/(da-db);
   out.push(a.map((v,j)=>v+t*(b[j]-v)));
  }
 }
 return out;
}
function approachFaces(face){
 let polys=[face];
 const start=Math.min(...face.map(p=>p[0])),end=Math.max(...face.map(p=>p[0]));
 for(let at=Math.floor(start*2+1)/2;at<end;at+=.5){
  const next=[];
  for(const poly of polys){
   if(poly.some(p=>p[0]<at)&&poly.some(p=>p[0]>at))next.push(clip(poly,at,-1),clip(poly,at,1));
   else next.push(poly);
  }
  polys=next;
 }
 return polys;
}
function fitGeometry(key,getGeometry,rows){
 if(!key.startsWith(prefix)||rows[21]!==1131)return null;
 const part=key.slice(prefix.length);
 if(part==='scroll-head'||part==='pierced-baluster')return null;
 const arch=part.startsWith('arch-'),pier=part.startsWith('pier-');
 const bank=part==='bank-masonry',curb=part.startsWith('rail-');
 if(!arch&&!pier&&!bank&&!curb&&!/^(?:deck|slope--?1|stone-parapet|stone-carving)$/.test(part))return null;
 const geometry=getGeometry(),src=geometry.v,out=[];
 const archMove=arch?displacement(archCentre(parseFloat(part.slice(5))*7.5/10.54)):0;
 for(let i=0;i<src.length;i+=24){
  const face=[0,8,16].map(j=>Array.from(src.subarray(i+j,i+j+8)));
  const polys=bank||curb?approachFaces(face):[face];
  for(const poly of polys){
   const points=poly.map(original=>{
    const p=original.slice(),x=p[0],y=p[1];
    if(arch&&Math.abs(y-(oldTop(x)-.22))>.001)p[1]+=archMove;
    else if(!(pier||bank)||y>-1.149)p[1]+=displacement(x);
    return p;
   });
   for(let k=2;k<poly.length;k++){
    const a=points[0],b=points[k-1],c=points[k];
    // Preserve smooth authored normals on translated vaults and all carving.
    // Refit the face normal where the three corners moved by different amounts.
    const shifts=[a[1]-poly[0][1],b[1]-poly[k-1][1],c[1]-poly[k][1]];
    let normal=null;
    if(Math.max(...shifts)-Math.min(...shifts)>1e-8){
     const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
     const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
     const length=Math.hypot(...n);
     if(length>1e-12)normal=n.map(value=>value/length);
    }
    for(const p of [a,b,c])out.push(p[0],p[1],p[2],...(normal||p.slice(3,6)),p[6],p[7]);
   }
  }
 }
 return {...geometry,v:new Float32Array(out)};
}

module.exports=function createAlumniBankContact(Y){
 const road=Y.CAMPUS.features.find(f=>f.properties.pickId===251);
 const [a,b]=road.geometry.coordinates,dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
 const cx=(a[0]+b[0])/2,cz=(a[1]+b[1])/2;
 function fitRows(key,rows){
  const ring=key==='cyl8_1';
  if(!ring&&key!==prefix+'scroll-head'&&key!==prefix+'pierced-baluster')return false;
  let changed=false;
  for(let i=0;i<rows.length;i+=28){
   if(rows[i+21]!==1131||(ring&&Math.abs(rows[i+23]-.54)>.001))continue;
   const x=((rows[i+12]-cx)*dx+(rows[i+14]-cz)*dz)/length;
   // The side vault and its projecting stone ring descend as one rigid arch.
   // Individual capitals and balusters stay upright on their own bay.
   const dy=displacement(ring?archCentre(x):x);
   if(dy){rows[i+13]+=dy;changed=true;}
  }
  return changed;
 }
 return {fitGeometry,fitRows};
};
