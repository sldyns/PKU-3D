/* The January 2026 overhead image resolves the four hips. Two geotagged
 * plaza photographs constrain the visible slope, stone cornice and window. */
(function(Y){'use strict';
const M=Y.M,G=Y.Geo;
const roofKey='v30-clipped-45-hall-#636968|2|0',fasciaKey='v30-clipped-45-hall-#bebcaf|10|0';
const shellKeys=new Set(['v30-clipped-45-hall-#dfd8c8|14|0','v30-clipped-45-hall-#dedbcc|10|0']);
const flutes=new Set(['centennial-tower-recess','centennial-tower-block-returns','centennial-tower-stone']);
const windowParts=new Set(['centennial-tower-window-stone','centennial-tower-window-reveal','centennial-tower-window-centre']);
const porticoKeys=new Set(['hall45-band151-stone','hall45-band151-plaque','hall45-doors149-frames','hall45-doors149-glass',
 'hall45-side-doors150-frames','hall45-side-doors150-glass','centennial-pier-courses','centennial-upper-pier-returns',
 'centennial-clerestory-glass','centennial-clerestory-ribs','centennial-plaque-frame','centennial-carved-stone']);
const width=23.84,depth=26.87,setback=10.80,eave=28.01,crest=34.70,finished=34.80;
const apexZ=depth/2-setback;
let registration;
function survey(){
 if(registration)return registration;
 const world=Y.AlumniSpring.world,o=world(0,-9),a=world(1,-9),b=world(0,-8);
 const lx=Math.hypot(a[0]-o[0],a[1]-o[1]),lz=Math.hypot(b[0]-o[0],b[1]-o[1]);
 const ex=(a[0]-o[0])/lx,ez=(a[1]-o[1])/lx,sx=width/(46.90*lx),sz=depth/(49.90*lz);
 // All source heights below are metres above the pad in the registered
 // building. The aperture and its sash take the same scale in both axes.
 const shellY=eave/29.9563,windowOffset=20.76-sx*22.1529;
 const upperLow=sx*26.8130+windowOffset,upperY=(shellY*29.1181-upperLow)/(29.1181-26.8130);
 const map=(sy,ty)=>({xx:sx*ex*ex+sz*ez*ez,xz:(sx-sz)*ex*ez,zz:sx*ez*ez+sz*ex*ex,sy,ty});
 registration={o,ex,ez,lx,metric:M.transform([o[0],0,o[1]],[1,1,1],Math.atan2(-ez,ex)),
  shell:map(shellY,0),window:map(sx,windowOffset),upper:map(upperY,upperLow-upperY*26.8130)};
 return registration;
}
function fitField(rows,geometry){
 // The low wing tiles and the high tower shared one clipped source mesh.
 const v=geometry.v,kept=[];let removed=0;
 for(let i=0;i<v.length;i+=24){
  const ys=[v[i+1],v[i+9],v[i+17]];
  if(Math.min(...ys)>26){removed++;continue;}
  if(Math.max(...ys)>26)throw Error('Review the separation of Centennial Hall roof planes');
  kept.push(...v.subarray(i,i+24));
 }
 if(!removed||!kept.length)throw Error('Missing Centennial Hall roof field');
 const mesh={v:new Float32Array(kept)};
 return {geometry:mesh,data:rows,count:1,spatial:Y.Visibility.prepare(rows,mesh)};
}
function fitFascia(rows,geometry){
 // Each band is a separate solid. Keep the lower wing faces byte-identical
 // for the independent courtyard fit, including their UVs and explicit normals.
 if(rows.length!==28||rows[21]!==45||rows[0]!==1||rows[5]!==1||rows[10]!==1)
  throw Error('Review the stage fascia frame');
 const {o,shell:m}=survey(),v=geometry.v.slice(),det=m.xx*m.zz-m.xz*m.xz;
 for(let i=0;i<v.length;i+=24){
  const ys=[v[i+1],v[i+9],v[i+17]];
  if(Math.max(...ys)<26)continue;
  if(Math.min(...ys)<26)throw Error('Review the two separate cornices of Centennial Hall');
  for(let k=i;k<i+24;k+=8){
   const x=v[k]+rows[12]-o[0],z=v[k+2]+rows[14]-o[1];
   const n=M.norm([(m.zz*v[k+3]-m.xz*v[k+5])/det,v[k+4]/m.sy,(m.xx*v[k+5]-m.xz*v[k+3])/det]);
   v[k]=o[0]+m.xx*x+m.xz*z-rows[12];v[k+2]=o[1]+m.xz*x+m.zz*z-rows[14];
   v[k+1]=(v[k+1]+rows[13])*m.sy-rows[13];v.set(n,k+3);
  }
 }
 return {...geometry,v};
}
function fitFrame(key,rows,i){
 const s=survey();let map;
 // The nearer parapet hides the window in the old street views. Register
 // the full entrance elevation about its existing landing and glass sill.
 const upperEntry=key==='hall45-entry-box'&&rows[i+13]+rows[i+5]/2>1;
 const centralLip=key==='centennial-cornice'&&Math.hypot(rows[i],rows[i+2])>30;
 if(upperEntry||centralLip||porticoKeys.has(key)||key.startsWith('centennial-fascia-')){
  const sill=.6586,scale=(12.92-sill)/(14.3595-sill);
  for(const j of [1,5,9])rows[i+j]*=scale;
  rows[i+13]=sill+(rows[i+13]-sill)*scale;
  return true;
 }
 if(shellKeys.has(key))map=s.shell;
 else if(flutes.has(key)||windowParts.has(key)||key.startsWith('hall-octagon-proportion178-'))map=s.window;
 else if(key==='centennial-stage-upper-stone'||key==='centennial-stage-fittings')map=s.upper;
 else if(key==='v30-box'){
  const mat=rows[i+20],height=rows[i+5],span=Math.hypot(rows[i],rows[i+2]);
  if(mat===2&&Math.abs(height-.15966)<.003&&Math.abs(span-22.70)<.05){
   // Only the former long east-west ridge becomes the small finishing tile.
   const k=.24/span;rows[i]*=k;rows[i+2]*=k;
   rows[i+12]=s.o[0]-apexZ*s.ez;rows[i+14]=s.o[1]+apexZ*s.ex;
   rows[i+13]=finished-height/2;return true;
  }
  if(mat===14&&Math.abs(height-22.9512)<.02&&Math.abs(span-7.813)<.03){
   // These two source boxes now close the lateral stage shoulders. The
   // projecting front corners have their own photographed, oblique faces.
   const sign=Math.sign((rows[i+12]-s.o[0])*s.ex+(rows[i+14]-s.o[1])*s.ez);
   const size=[3.76,24.87-.60,7.29],centre=[sign*12.48,.60+size[1]/2,8.845];
   rows.set(M.multiply(s.metric,M.transform(centre,size)),i);return true;
  }
  const jamb=Math.abs(height-11.775)<.02&&Math.abs(span-.156)<.01;
  const head=Math.abs(height-.3493)<.004&&Math.abs(span-.7103)<.01;
  if(mat!==9||!(jamb||head))return false;
  const oldX=((rows[i+12]-s.o[0])*s.ex+(rows[i+14]-s.o[1])*s.ez)/s.lx;
  const slot=Y.CentralLandmarks.towerSlots[Math.round((Math.abs(oldX)-7)/5)];
  if(!slot)throw Error('Review the six source flutes of the stage tower');
  const shift=(Math.sign(oldX)*slot-oldX)*s.lx;
  rows[i+12]+=s.ex*shift;rows[i+14]+=s.ez*shift;
  if(head){rows[i]*=1.48/.88;rows[i+2]*=1.48/.88;}
  // Shorten the narrow source trim to the fitted flute head. The base
  // stays on its stone course, and the separate head keeps its thickness.
  if(jamb){const shrink=.75*.99788;rows[i+5]-=shrink;rows[i+13]-=shrink/2;}
  else rows[i+13]-=.75*.99788;
  map=s.window;
 }else return false;
 if(key.startsWith('hall-octagon-proportion178-inner-'))rows.set(M.color('#dde2de'),i+16);
 // Left-compose the same campus-space fit with the building's instance
 // and with the translation-only instances of the original clipped solids.
 for(const j of [0,4,8,12]){
  const pos=j===12,ox=pos?s.o[0]:0,oz=pos?s.o[1]:0,x=rows[i+j]-ox,z=rows[i+j+2]-oz;
  rows[i+j]=ox+map.xx*x+map.xz*z;rows[i+j+2]=oz+map.xz*x+map.zz*z;
  rows[i+j+1]=map.sy*rows[i+j+1]+(pos?map.ty:0);
 }
 return true;
}
// The plaza photographs resolve both faces of each projecting corner. The
// western return stops at the lightwell's stone upstand on the lower deck.
function stageReturns(engine,s){
 const mesh=new G.Geometry(),low=10.40,high=22.70;
 const light=Y.HallCourtRoof.survey(),toLight=M.multiply(M.inverse(light.matrix),s.metric);
 const clearance=q=>M.apply(toLight,[q[0],0,q[1],1])[0]-light.rimRadius-.18;
 for(const side of [-1,1]){
  const nose=[side*14.32,18.03],inner=[side*10.55,14.19],outer=[side*22.07,10.14];
  const rear=[inner[0]+outer[0]-nose[0],inner[1]+outer[1]-nose[1]];
  let ring=[nose,inner,rear,outer];if(side<0)ring.reverse();
  if(side<0){
   const clipped=[];
   for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],u=clearance(a),v=clearance(b);
    if(u>=0)clipped.push(a);
    if(u*v<0)clipped.push(M.lerp(a,b,u/(u-v)));
   }
   ring=clipped;
  }
  const top=q=>[q[0],high,q[1]],bottom=q=>[q[0],low,q[1]];
  let station=0;
  for(let i=0;i<ring.length;i++){
   const a=ring[i],b=ring[(i+1)%ring.length],next=station+Math.hypot(b[0]-a[0],b[1]-a[1]);
   const ps=[bottom(a),top(a),top(b),bottom(b)];
   const uv=[[station,0],[station,high-low],[next,high-low],[next,0]].map(([u,v])=>[.60*u/1.12,.30*v/.39]);
   mesh.tri(ps[0],ps[1],ps[2],[uv[0],uv[1],uv[2]]);mesh.tri(ps[0],ps[2],ps[3],[uv[0],uv[2],uv[3]]);
   station=next;
  }
  for(let i=2;i<ring.length;i++){
   const ps=[ring[0],ring[i],ring[i-1]];
   mesh.tri(...ps.map(top),ps.map(q=>[q[0]*.49,q[1]*.64]));
  }
 }
 engine.add('centennial-stage-return-walls',mesh,s.metric,'#d5c8b7',[60,45,0,0]);
}
function emit(engine){
 const bed=new G.Geometry(),tiles=new G.Geometry(),caps=new G.Geometry(),s=survey(),frame=s.metric;
 stageReturns(engine,s);
 const corners=[[-width/2,-depth/2],[width/2,-depth/2],[width/2,depth/2],[-width/2,depth/2]];
 const p=(v,y)=>[v[0],y,v[1]],peak=[0,crest,apexZ];
 const add=(key,g,colour,mat)=>engine.add('centennial-stage-'+key,g,frame,colour,[mat,45,0,0]);
 for(let side=0;side<4;side++){
  const a=corners[side],b=corners[(side+1)%4],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  const along=(-a[0]*dx+(apexZ-a[1])*dz)/(length*length);
  const toHipX=-a[0]-dx*along,toHipZ=apexZ-a[1]-dz*along;
  bed.tri(p(a,eave),peak,p(b,eave));
  const count=Math.round(length/.30);
  for(let rib=0;rib<count;rib++){
   function at(j,end){
    const u=j/6,t=(rib+.5+(u-.5)*.74)/count;
    const k=end?Math.min(t/along,(1-t)/(1-along)):0;
    return [a[0]+dx*t+toHipX*k,eave+k*(crest-eave)+.012+.078*Math.sin(u*Math.PI),a[1]+dz*t+toHipZ*k];
   }
   for(let j=0;j<6;j++)tiles.quad(at(j,false),at(j,true),at(j+1,true),at(j+1,false));
  }
  const axis=M.norm(M.sub(peak,p(a,eave))),h=M.norm(M.cross(axis,[0,1,0])),v=M.norm(M.cross(h,axis));
  const start=p(a,eave+.045),finish=[0,finished-.125*v[1],apexZ];
  const ring=(point,j)=>M.add(point,M.add(M.mul(h,.165*Math.cos(j*Math.PI/8)),M.mul(v,.125*Math.sin(j*Math.PI/8))));
  for(let j=0;j<8;j++)caps.quad(ring(start,j),ring(finish,j),ring(finish,j+1),ring(start,j+1));
 }
 add('tile-beds',bed,'#4e5456',2);add('tile-ribs',tiles,'#565a5b',25);add('hip-caps',caps,'#505456',25);
}
Y.HallStageRoof={roofKey,fasciaKey,fitField,fitFascia,fitFrame,emit};
})(YY);
