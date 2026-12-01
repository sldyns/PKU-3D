'use strict';
// Short mapped envelopes extend in front of both entrances. Admit only their
// outside landings. The same top triangles drawn for the older threshold,
// treads, footprint base and adjoining terrain support each walking foot.
const sites=[
 {id:90,origin:[356.44,437.30],cos:.99725,sin:.07412,
  strips:[[0,2.95,-1.27,1.27]],ring:[[0,-1.27],[2.95,-1.27],[2.95,1.27],[0,1.27]]},
 {id:91,origin:[353.728,456.515],cos:.99935,sin:.03604,
  strips:[[-4.0,-.45,-2.15,0],[-.45,.39,-2.15,-.40],[.39,2.10,-2.15,.45],[0,2.10,.45,4.14]],
  ring:[[-4,-2.15],[2.10,-2.15],[2.10,4.14],[0,4.14],[0,.45],[.39,.45],[.39,-.40],[-.45,-.40],[-.45,0],[-4,0]]}
];
const world=(s,u,v)=>[s.origin[0]+s.cos*u+s.sin*v,s.origin[1]-s.sin*u+s.cos*v];
function areas(){return sites.map(s=>({pickId:s.id,ring:[...s.ring,s.ring[0]].map(q=>world(s,...q))}));}
const ground='campus-land-pond-ground-cut-2';
const keys=new Map([['v30-footprint-base-90',90],['v30-footprint-base-91',91],
 ['v30-teaching90-lower305-entry-box',90],['v30-clipped-90-teaching4-#c3c6bb|10|0',90],['teaching91-corner-threshold-top',91]]);
function intersect(poly,dist){
 const out=[];let a=poly.at(-1),d=dist(a);
 for(const b of poly){
  const e=dist(b);
  if((d<0)!==(e<0)){const t=d/(d-e);out.push(a.map((v,i)=>v+(b[i]-v)*t));}
  if(e>=0)out.push(b);
  a=b;d=e;
 }
 return out;
}
function collect(key,geometry,rows,Y,floor,wall,paving){
 if(key.startsWith('teaching91-southwest-')||key.startsWith('teaching91-southeast-')){
  const part=key.split('-').at(-1),top=part==='step'||part==='landing'||part==='ramp';
  if(!top&&!['glazing','return','back','jamb','rail'].includes(part))return;
  const vertices=geometry().v;
  for(let i=0;i<rows.length;i+=28){
   const row=rows.subarray(i,i+28);
   if(row[21]!==91)continue;
   for(let j=0;j<vertices.length;j+=24){
    const tri=[0,8,16].map(k=>Y.M.apply(row,[...vertices.slice(j+k,j+k+3),1]).slice(0,3));
    const n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0]));
    if(top&&n[1]>.95*Math.hypot(...n))paving(tri);
    else if(part==='rail'||(part==='ramp'||!top)&&Math.abs(n[1])<.1*Math.hypot(...n))wall(91,tri);
   }
  }
  return;
 }
 if(key!==ground&&!keys.has(key))return;
 const v=geometry().v;
 for(const s of sites){
  if(key!==ground&&s.id!==keys.get(key))continue;
  const xs=s.ring.map(q=>world(s,...q)[0]),zs=s.ring.map(q=>world(s,...q)[1]);
  const loX=Math.min(...xs)-.02,hiX=Math.max(...xs)+.02,loZ=Math.min(...zs)-.02,hiZ=Math.max(...zs)+.02;
  const nearGround=Y.CampusTerrain.objectHeight(s.id,...s.origin)+.5;
  for(let i=0;i<rows.length;i+=28){
   const row=rows.subarray(i,i+28);if(key!==ground&&row[21]!==s.id)continue;
   if(key==='v30-teaching90-lower305-entry-box'&&row[20]!==10)continue;
   for(let j=0;j<v.length;j+=24){
    if(key===ground&&(Math.max(v[j],v[j+8],v[j+16])<loX||Math.min(v[j],v[j+8],v[j+16])>hiX||
        Math.max(v[j+2],v[j+10],v[j+18])<loZ||Math.min(v[j+2],v[j+10],v[j+18])>hiZ))continue;
    const tri=[0,8,16].map(k=>Y.M.apply(row,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));
    if(tri.every(p=>p[0]<loX)||tri.every(p=>p[0]>hiX)||tri.every(p=>p[2]<loZ)||tri.every(p=>p[2]>hiZ)||tri.some(p=>p[1]>nearGround))continue;
    const normal=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0]));
    if(normal[1]<=.80*Math.hypot(...normal))continue;
    const along=p=>(p[0]-s.origin[0])*s.cos-(p[2]-s.origin[1])*s.sin;
    const across=p=>(p[0]-s.origin[0])*s.sin+(p[2]-s.origin[1])*s.cos;
    for(const [l,r,n,b] of s.strips){
     let poly=tri;
     for(const cut of [p=>along(p)-l,p=>r-along(p),p=>across(p)-n,p=>b-across(p)]){
      poly=intersect(poly,cut);if(poly.length<3)break;
     }
     for(let t=2;t<poly.length;t++)floor(s.id,[poly[0],poly[t-1],poly[t]]);
    }
   }
  }
 }
}
module.exports={areas,collect};
