/* Fu Tianchou's bronze in front of the Russian Building. The PKU Museum of
 * University History identifies the wire glasses, cropped hair, high robe
 * collar, turned head and Xu Deheng's five gilded characters. Museum and
 * Youth League photographs constrain the visible front and shoulder outline. */
(function(Y){
'use strict';
const M=Y.M,G=Y.Geo.Geometry,owner=1111;
const f=Y.CAMPUS.features.find(q=>q.properties.pickId===owner),[cx,cz]=f.properties.centre;
// Heritage31.render adds its 10 cm anchor and the surveyed monument support
// offset to the old boxes and portrait. The separately batched court treads
// and new casting details start on the landscape datum.
const heritageLift=.10+(f.properties.supportOffset319||0);
const heading=f.properties.rotation,turn=.061,seat=2.519,hairTop=1.222;
const headY=.816,headBase=1.16-headY*hairTop;
const colour={skin:'#737373',coat:'#707172',hair:'#55585a',beard:'#58595a',brow:'#606163',stone:'#93979a',foot:'#979996',cap:'#a5a6a1'};
const sets=new Map([
 [.20,{h:.20,y:.10,w:1.85,d:1.55,c:null}],
 [.18,{h:.145,y:.319+.145/2,w:1.29,d:1.10,c:colour.foot}],
 [1.40,{h:1.962,y:.464+1.962/2,w:1.12,d:.96,c:colour.stone}],
 [.14,{h:.093,y:2.426+.093/2,w:.98,d:.79,c:colour.cap}]
]);
function baseMatrix(loc){return M.transform([cx,loc,cz],[1,1,1],heading);}
function portraitTransform(kind){
 if(kind==='coat')return M.identity();
 if(kind==='collar')return M.transform([0,.060,0],[.925,1,.94]);
 return M.transform([0,headBase,0],[.825,headY,.89],turn);
}
function surface(us,vs,point){
 const pts=vs.map(v=>us.map(u=>point(u,v))),g=new G(),last=us.length-1,top=vs.length-1;
 function normal(i,j){
  const a=pts[j][i===0?last-1:i-1],b=pts[j][i===last?1:i+1],c=pts[Math.max(0,j-1)][i],d=pts[Math.min(top,j+1)][i];
  return M.norm(M.cross(M.sub(d,c),M.sub(b,a)));
 }
 const normals=pts.map((r,j)=>r.map((_,i)=>normal(i,j)));
 for(let j=0;j<top;j++)for(let i=0;i<last;i++){
  const a=pts[j][i],b=pts[j][i+1],c=pts[j+1][i+1],d=pts[j+1][i],na=normals[j][i],nb=normals[j][i+1],nc=normals[j+1][i+1],nd=normals[j+1][i];
  g.tri(a,c,b,undefined,[na,nc,nb]);g.tri(a,d,c,undefined,[na,nd,nc]);
 }
 return g;
}
const seq=(n,step=1)=>Array.from({length:n+1},(_,i)=>i).filter(i=>i===n||!(i%step));
function sourcePoint(v,U,V,i,j){
 const x=Math.min(U-1,i),y=Math.min(V-1,j),offset=((y*U+x)*6+(i===U?(j===V?1:2):j===V?4:0))*8;
 return [v[offset],v[offset+1],v[offset+2]];
}
function croppedCrown(p){
 if(p[1]>1.10){const t=(p[1]-1.10)/(.122);p[1]+=.023*Math.sin(Math.PI*Math.min(1,t));}
 return p;
}
function sculpt(x,y,z){
 if(z<.024||y<.705||y>1.07)return 0;
 const ga=(cx,cy,rx,ry)=>Math.exp(-(((x-cx)/rx)**2+((y-cy)/ry)**2));
 let d=.013*ga(0,.923,.034,.060)+.010*ga(0,.863,.048,.029);
 for(const side of [-1,1]){
  // The inner brows rise from the nasal root; the cheek turns again below
  // the lower lid and recedes at the outside of the nasal wing.
  d+=.018*ga(side*.082,1.016,.064,.021)-.009*ga(side*.072,.977,.041,.013);
  d+=.023*ga(side*.122,.901,.054,.033)-.009*ga(side*.070,.932,.031,.017);
  d+=.012*ga(side*.041,.853,.022,.017)-.016*ga(side*.042,.837,.014,.008);
  d-=.011*ga(side*.119,.831,.034,.034)+.007*ga(side*.071,.772,.020,.013);
 }
 const seam=.774-.005*(x/.078)**2;
 return d+.010*ga(0,.755,.059,.012)-.012*ga(0,seam,.078,.006)-.007*ga(0,.734,.053,.008);
}
function head(g){
 const U=128,V=112,us=seq(U).filter(i=>i>=7&&i<=57||i%4===0),vs=seq(V).filter(j=>j>=34&&j<=85||j%2===0);
 return surface(us,vs,(i,j)=>{
  const p=croppedCrown(sourcePoint(g.v,U,V,i,j)),[x,y,z]=p;
  p[2]+=sculpt(x,y,z);
  if(y>.63&&y<.83)p[0]*=1-.050*Math.sin(Math.PI*(y-.63)/.20)**2;
  // The beard joins the chin below the closed mouth. Follow the same cast
  // surface through its ridge instead of hanging another shell off the jaw.
  if(z>.025&&y>.624&&y<.785){
   const t=(y-.624)/.161,w=.048+.095*Math.sqrt(t),q=x/w;
   if(Math.abs(q)<1){
    const rim=(1-q*q)**2,fade=Math.sin(Math.PI*t)**.7;
    const flutes=.0034*(.58*Math.cos(17*q+2.6*t)+.42*Math.cos(29*q-5*t));
    p[2]+=(.025*rim+flutes*(1-q*q))*fade;
    p[1]-=.013*rim*fade*(1-t);
   }
  }
  return p;
 });
}
function brow(g,side){
 const out=new G(),v=g.v;
 for(let i=0;i<v.length;i+=8){
  const x=v[i],y=v[i+1],z=v[i+2],t=Math.max(0,Math.min(1,(side*x-.026)/.139)),m=Math.sin(Math.PI*t);
  const centre=1.006+.012*m-.010*t;
  out.vertex([x,centre+1.9*(y-centre)+.004*m,z+sculpt(x,y,z)+.005*m],v.slice(i+3,i+6),v.slice(i+6,i+8));
 }
 return out;
}
function openPatch(U,V,point,flip){
 const rows=Array.from({length:V+1},(_,j)=>seq(U).map(i=>point(i,j))),out=new G();
 const ns=rows.map((row,j)=>row.map((_,i)=>{
  const a=row[Math.max(0,i-1)],b=row[Math.min(U,i+1)],c=rows[Math.max(0,j-1)][i],d=rows[Math.min(V,j+1)][i];
  const n=M.norm(M.cross(M.sub(b,a),M.sub(d,c)));return n[2]<0?n.map(k=>-k):n;
 }));
 for(let j=0;j<V;j++)for(let i=0;i<U;i++){
  const a=rows[j][i],b=rows[j][i+1],c=rows[j+1][i+1],d=rows[j+1][i],na=ns[j][i],nb=ns[j][i+1],nc=ns[j+1][i+1],nd=ns[j+1][i];
  if(flip){out.tri(a,c,b,undefined,[na,nc,nb]);out.tri(a,d,c,undefined,[na,nd,nc]);}
  else{out.tri(a,b,c,undefined,[na,nb,nc]);out.tri(a,c,d,undefined,[na,nc,nd]);}
 }
 return out;
}
function patchPoint(v,U,V,i,j,flip){
 const l=U*Math.min(j,V-1)+Math.min(i,U-1),ofs=(l*6+(i===U?(j===V?(flip?1:2):(flip?2:1)):j===V?(flip?4:5):0))*8;
 return [v[ofs],v[ofs+1],v[ofs+2]];
}
function moustache(g,side){
 const flip=side<0;
 return openPatch(28,10,(i,j)=>{
  const u=i/28,t=j/10,[x,y,z]=patchPoint(g.v,56,20,2*i,2*j,flip),centre=.832-.068*u+.027*u**6,amp=Math.sin(Math.PI*u)**.6;
  const flow=.0018*Math.sin(28*u-5*t)*Math.sin(Math.PI*t);
  return [x-side*.004*(1-u),centre+(y-centre)*1.35,z+sculpt(x,y,z)+amp*(.007*Math.sin(Math.PI*t)+flow)];
 },flip);
}
function eye(g,key,side){
 const volume=key.includes('volume'),upper=key.endsWith('true'),U=volume?32:40,V=volume?14:8,flip=volume||upper?side<0:side>0;
 return openPatch(U,V,(i,j)=>{
  const [x,y,z]=patchPoint(g.v,U,V,i,j,flip),u=i/U,aperture=Math.sin(Math.PI*u);
  const center=.971-.003*u,xx=side*(.085+(side*x-.0905)*.93),yy=center+.63*(y-center);
  // Both casts show a narrow slit below the broad upper lid. The iris is
  // incised in the bronze and partly covered; no painted white or pupil.
  let dz=sculpt(x,y,z);
  if(volume){
   const r=Math.hypot((side*xx-.086)/.018,(yy-.969)/.018);
   dz-=.0034*Math.exp(-(((r-1)/.15)**2))*aperture+.0043*Math.exp(-((r/.52)**2))*aperture;
  }else if(upper)dz+=.0033*Math.sin(Math.PI*j/V)*aperture;
  return [xx,yy,z+dz];
 },flip);
}
function hair(g){
 return surface(seq(112,2),seq(36,2),(i,j)=>{
  const p=croppedCrown(sourcePoint(g.v,112,36,i,j)),a=2*Math.PI*i/112,t=j/36;
  const front=Math.max(0,Math.sin(a)),w=.003*(Math.sin(25*a-4*t)+.45*Math.sin(43*a+2*t))*Math.sin(Math.PI*t);
  p[0]+=Math.cos(a)*w;p[2]+=Math.sin(a)*w;
  p[1]+=.005*front*Math.cos(27*a)*(1-t)**3;
  return p;
 });
}
const coatSections=[[0,.488,.205],[.075,.496,.215],[.165,.515,.223],[.224,.549,.222],[.270,.600,.213],[.300,.588,.217],[.356,.553,.226],[.420,.484,.217],[.470,.397,.197],[.514,.281,.163],[.545,.145,.128]];
function robe(){
 return surface(seq(88),seq((coatSections.length-1)*4),(i,j)=>{
  const row=Math.min(coatSections.length-2,Math.floor(j/4)),t=j/4-row,a=2*Math.PI*i/88;
  const s=coatSections[row],e=coatSections[row+1],y=s[0]+(e[0]-s[0])*t,rx=s[1]+(e[1]-s[1])*t,rz=s[2]+(e[2]-s[2])*t;
  const x=rx*Math.cos(a),fr=Math.max(0,Math.sin(a)),q=Math.abs(x),side=Math.min(1,q/.42);
  // The casting ends in short projecting sleeve shoulders, with coarse
  // vertical folds at both returns. The central chest has a broad quiet plane.
  let fold=0;
  for(const [off,w,h] of [[.292,.019,.018],[.365,.021,.029],[.432,.014,.022],[.501,.014,.018]]){
   const u=q-off-(.26-y)*(x<0?.13:.24);
   fold+=h*Math.exp(-((u/w)**2))-.65*h*Math.exp(-(((u+.024)/w)**2));
  }
  const grain=side*.003*(Math.cos(29*a+10*y)*Math.sin(42*y+2*a)+.49*Math.cos(41*a-24*y));
  return [x+Math.cos(a)*Math.sin(a)**2*grain,y,Math.sin(a)*(rz+grain)+fr*fr*fold*Math.min(1,y/.05)];
 });
}
function tube(g,ps,r,closed=false){
 const q=closed?ps.concat([ps[0]]):ps,n=6,rings=[];
 for(let i=0;i<q.length;i++){
  const a=closed?ps[(i-1+ps.length)%ps.length]:q[Math.max(0,i-1)],b=closed?ps[(i+1)%ps.length]:q[Math.min(q.length-1,i+1)],v=M.norm(M.sub(b,a));
  const u=M.norm(M.cross(v,Math.abs(v[2])<.85?[0,0,1]:[0,1,0])),w=M.cross(v,u);
  rings.push(Array.from({length:n},(_,k)=>q[i].map((p,axis)=>p+r*(u[axis]*Math.cos(k*2*Math.PI/n)+w[axis]*Math.sin(k*2*Math.PI/n)))));
 }
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){const k=(i+1)%n;g.quad(rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i]);}
}
function spectacles(){
 const g=new G();
 for(const s of [-1,1]){
  const ring=seq(38).slice(0,-1).map(i=>{
   const a=2*Math.PI*i/38,x=.095+.076*Math.cos(a),y=.954+.047*Math.sin(a)+.003*Math.cos(a);
   return [s*x,y,.196-.043*(x/.171)**2];
  });
  tube(g,ring,.0034,true);
  tube(g,[[s*.17,.955,.153],[s*.186,.961,.131],[s*.200,.967,.090],[s*.215,.958,.024],[s*.215,.947,.008]],.0031);
 }
 // The saddle bends back from each rim onto the cast nose. The side wires
 // return to the forward face of the respective auricles.
 tube(g,[[-.022,.965,.195],[-.020,.969,.182],[-.015,.976,.177],[0,.981,.1765],[.015,.976,.177],[.020,.969,.182],[.022,.965,.195]],.0035);
 return g;
}
function fasteners(){
 const g=new G();
 tube(g,[[-.039,.548,.126],[-.021,.553,.135],[.008,.551,.140],[.027,.548,.134],[.041,.549,.126]],.005);
 tube(g,[[-.230,.483,.141],[-.224,.481,.148],[-.215,.482,.150],[-.205,.489,.146]],.0045);
 return g;
}
// Short contours of the five gilded characters and the visible dedication
// below them, rectified from Jin Fang's 2022 photograph of the same pedestal.
// Packed data contains local XY outline vertices followed by cap indices.
const glyphData={title:'kgFQBBAqDCUNKRArESoTNxEyEDYSOg04DTsMOws/BkQIQAZCBUsERQNLBUwMSw9EEEASQBM6GD8VQRVEFEQVRxlHGUggRyBDHD8cOR05HTUeNR4nICYgJCMhJiEmICkfKBofCyILHwojGRsMGR0PIgxGFS4UKxcfGDYVNRJaEVoSXRdfF2AbYBhXGVgdVx1bIFogViRSH1AeShlOFVQVVhZZElgWWxlTKTkjOCU6KTorOiw5LDYrNioyJzEnMCMwIzIiMkEnQCdBK0UxQCs/NTw4Ojc4OjM8NEE6SDlIOUo6TjdLN042TjdQOk87Tz1OPUw/Sz9JOkJBR0JARz5JO0s7SzpMNU06TzhPNkwzSjRKM0UrRytHKEgoRyVIJUgiSSJJH0ofSRhGF0YWQxZBG0VOSUtDS0NNRVBHUklMS1JMUUxNYyJeHV4hXCpaIlkqXCtgKmIlYyVlIWUfZxZnHWgWZhNjE2EaYDReNF02WzVbNlo9VzdXPVtEWT5ZQ1pOXE5cUGFPZkZoSmxGbkZtP2JDY0NiPGIvZTpmLWQtYkZlSm0haShvKG8ibR9pH2ggfzt7Qn89ekJ6RXlFekt2TnhRfFF8UH5Rf1B/SIBIgEKBQoBBgD17MoA7gC+BL4AofSKBKIEfgh+CFn0YgRV9FnwYfCF8Inwmeih6Mmc4ZzppPG89cDtzOHI7dDl0NnM2ajRzNGozaDRmNmY4jTWMNYw6izqLRZJGjEeOSZJJk0aSRZQ3lTiWN5VBlT2UQJlBmkSdRZ1GoUWgPZ89nzqdOZkxnjCZMJUylTSQMJMvkC+OMIxFmTqaN5MzkjmUNJ0hmSafJp8noieiKKYoqCqoLKksqEOnQ6ZKpEulTqlOqkutSa1BrkGuPq0+rjWsM6wrqyusKqwlqSKnIqchuT+1QbVFvEa3R7tHvEC5PsIovye/KLspvC/AMb4xvDO8Nrs2vDjAOME5wTjFN8g0yyPMKMwjxR3LHMkaxxrAMMgswyfaONM82jvUNtc11DXQN8c6yT/KO8U8xj/JRslFxUTFQsBBwEbCSMZK0EnRQ9NG00TNQ9BAzUDGSQAAAQACAAAAAwAEAAUABgAHAAgACQAKAAoACwAMAA0ADgAPABAAEQASABAAEwAUAAwAFQAWABYAFwAIAAgAGAAFABkAGgAbABsAHAAdAB4AHwAgAB4AIQAiACMAJAAlACUAJgAnACcAKAApACoAKwAsACwALQAuAC8AMAAxADIAMwA0AAEAAAA1ADUAAAAEABYACgAMADYADgANABEAEAANABAAFAA2AAoAFgAIAB4AGwAdACEAHgAgADcAJQAnADIALAAuADAALwAyADgANQAEAAkACAAHADYADQAQABUADAA2ABsAHgAZABkAIgAjACwAMgAqADMAMgAvADUAOAA5AA4ANgAMAAcACAAFACIAGQAeACUAOgAjADQAKgAyACkANAA5AAYABQA7ACMAOgAZADQAKQAqACcAOQA4AAYAOwA3ACUANwA6ADkAJwApADoANwA7ACcAOAA3ADwAPQA+AD8AQABBAEIAQwBEAEQARQBGAEcASABJAEkASgBLAEIATABNAE4ATwA8AFAAPgA/AD8AQQBQAEQARgBHAFEASQBLAE8ATgBNAD4AUAA8AEkARABHAEQASQBRADwAUABOAEQAUQBCAEIATQBOAEwAQgBRAFIAUwBUAFQAVQBSAFIAVgBXAFcAWABZAFkAWgBbAFsAXABdAFMAXgBfAFIAVwBZAF4AWwBdAFMAWwBeAFsAUgBZAFMAUgBbAGAAYQBiAGMAZABlAGYAZwBoAGgAaQBqAGsAbABtAG4AbwBwAHAAcQByAHAAcwBuAG4AdAB1AHYAdwB4AHkAegB7AGUAfAB9AH0AfgB/AIAAgQCCAIIAgwCAAIAAhACFAIUAhgBjAIcAiACJAIkAigCLAIsAjACNAI0AjgCPAI8AkACRAJIAkwCUAI0AYACLAHkAaABqAHMAcAByAG4AdQB2AHoAawB4AIEAgAB/AGAAiQCLAJIAjwCRAJUAkgCUAGgAeQBmAG8AbgBtAGsAdgB4AIUAfwCAAI8AlQCNAI8AkgCVAHsAZgB5AHYAbQBuAH8AhQB9AGAAjQCVAIcAYABiAHoAeQBrAG0AdgBrAGMAfQCFAIkAYACHAGYAewBlAGUAfQBjAGMAhwBiAHwAZQB7AGQAYwBiAJYAlwCYAJgAmQCWAJYAmgCbAJwAnQCeAJ4AnwCcAJcAlgCcAJ0AnACbAJsAnACWAKAAoQCiAKMApAClAKMApgCnAKgAqQCgAKAAqgCrAKwArQCuAKwArwCwAKQAowCiAKMApwCoALEArQCsAKwAsACxAKgAogCjAKIAqACgAK0AsQCrAKEAqwCxAKEAoACrALIAswC0ALQAtQC2ALcAuAC5ALoAuwC8ALoAvQC+AL4AvwDAAMEAwgDDAMMAxADFAMYAxwDIAMkAygDLAMsAzADJALgAtwC2ALsAugC3AM0AvgDAAMEAwwDFALIAygDJALYAtwC0AM0AugC+AMIAwQDOAMoAsgDIAMgAtAC3AM0AzgDBALQAyACyAMYAtwC6AM4AzQDAALcAxgDIALoAzQDGAM8A0ADRANEA0gDPAM8A0wDUANAAzwDVANUAzwDUANYA1wDYANcA2QDaANoA2wDcANwA3QDeAN4A3wDgAOAA4QDiAOMA5ADlAOUA5gDnAOcA6ADYAOkA6gDrAOsA7ADtAO4A7wDwAPAA8QDyAPMA9AD1APMA9gD3AO4A+AD5AOsA+gDpAOMA2gDcANwA3gDgANwA4gDjANcA5QDnAPcA8ADzAPQA8wDyAPAA9wDuAPsA1gDpAOIA3ADgANoA5QDXAPIA8wDwANcA1gD7AOUA2gDjAO8A7gDtANcA5wDYAPkA7QDuAOoA6QDWAPoA7QD5AO0A+gDrAPwA/QD+AP4A/wAAAQEBAgEDAQEBBAEFAQYBBwEIAfwACQEKAQoBCwH8AAYB/gAAAQIBAQEAAQcBBgEFAQkB/AAGAQUBAAEBAQABBQEGAf4ABgH8AAwBDQEOAQ4BDwEQAREBEgETARMBFAERAREBFQEWARcBGAEZARoBGwEcARsBGgEdAR0BHgEfAR8BIAEhASEBIgEjASMBJAElASYBJwEoASYBKQEqASsBLAEtASsBLgEMAS8BDgEQARIBEQEvARsBHQEwASMBHwEhATABIwElATEBJwEmASwBKwEyATMBDAEOAS8BEQEWASMBMAEdAR8BIwEdAQwBMgErAQ4BFgEzATABJQExATMBMgEMARYBDgEvAScBMQElARcBMgEzASoBMQEmATIBFwE0ATEBKgEZATQBFwEqARkBKgEXATUBNgE3ATcBOAE5ATkBOgE7ATwBPQE+AT8BQAFBAUEBQgFDAUEBRAFFAT8BRgFHAUcBSAFJAUoBSwFMAT4BTQFOATwBTwFQATsBUQFSAVIBUwE1AVIBNwE5AUQBQQFDAUYBPwFFAUcBSQFKAU0BPgFMAVEBOwFQATcBUgE1AUUBPwFBAT8BTAE+AVIBOQE7AUoBPwFHATwBUAE7AUwBPwFKAU8BPAFOATwBPgFOAVQBVQFWAVcBWAFZAVQBVwFaAVUBVAFbAVQBWAFXAVgBVAFWAVwBXQFeAV4BXwFgAWEBYgFjAWQBZQFmAWcBaAFpAWEBagFrAWwBbQFuAW8BcAFxAXEBcgFvAXMBXgFgAWEBYwFkAWQBZgFnAXMBawF0AXUBbQFsAXABbwFsAV4BcwFcAWEBZAFnAWoBYQFpAXUBbAFvAXQBXAFzAWkBYQFnAW0BdQF0AWsBcwFhAVwBdAF1AXYBdwF4AXkBdgF6AXoBewF5AXcBeQF8AXcBdgF5AX0BfgF/AX4BfQGAAX4BgAGBAYIBgwGEAYQBhQGGAYQBhwGIAYIBiQGKAYsBjAGNAY4BjwGQAYcBhAGGAYkBggGRAYwBiwGKAY8BjgGLAZEBhAGIAYoBiwGOAYQBkQGCAYoBjgGCAQ==',signature:'iQBuARAHCwYMCBEKEgoQEBANDw8PEA4PDg0KDQQVBA8DEAMUCRQJFQsVCxcQFxQRFBUVFRsYFxoZGhoUGxUjFB8XIhclFCIYKhgqGS0ZLRIwFjAULQ4uDi8LLAUtBSwCKQIoCCUNHxIhEB8QGRAYEBkOGA4YCxcLEgUWAhQCEg0JDxERLAoqCh0VHRQgCCIMIQggDlUEWAZYA1UDVQZSBVIHVQc6EjYUORQ+Ez4QQA4+DT4PNgs7CzoKOw9CDEMPRQ9HDUULUBBMEUwVUBZNFlAXUhZSFFgRVBVcFV0WXBFSC1AMVBRuB2cGZwhmEGMMYw5pE2cUaRRsFG0Obg5uC28LbwdtA2sDahtnGGcbahxuG20VaRYAAAEAAgAAAAMABAAFAAYABwAIAAcACQAJAAoACwAMAA0ADgAOAA8ADAAQABEAEgASABMAFAAVABYAFwAYABkAGgAbABgAHAAdAB4AHwAgACEAIgAiACMAJAAlACYAJwAoACkAKgArACwALQArAC4ALwAlADAAIAAxADIAMwAbADQANQA1ADYANwA3ADgAOQA6ADsAPAABAAAAOgAGAAUAPQA+AAkACwAQAA0ADAA/ABIAFAAZABgAFwAmACUAIgAmACIAJAAoACoAQAAuACsALQAyADEAHQA9ADcAOQA7ADoAOQA6AAAABAAQAAkAPgANABAAPgAIAD8ABQAYABsAFwAhACAAHwBBACgAQABBACsALwBCADEAQwAEADkAOgASAAkAEAAdAB8AIAArAEEAQAA9ADkABAAJABIACAAwACgAQQA3AD0AFQA/AAgAEgAoADAAJQA3ABUANQA9AAUAPwAiACUAIAA9AD8AFQAeAB0AMQAXADUAFQAeADEAQgA1ABcAGwBCAEMAHABDABsAHABEAEUARgBFAEQARwBIAEkASgBKAEsASABMAE0ATgBOAE8ATABJAEgATABNAEwASABQAFEAUgBQAFMAVABVAFYAVwBYAFkAWgBRAFAAWABXAFQAVQBZAFgAWwBbAFQAVwBYAFAAWwBUAFsAUABcAF0AXgBeAF8AYABgAFwAXgBhAGIAYwBkAGUAZgBkAGcAaABpAGoAawBrAGwAbQBhAG4AbwBlAGQAYwBpAGsAbQBuAGEAaQBhAGMAZABqAGkAcABhAGQAaABhAHAAaQBwAGEAaABxAHIAcwB0AHUAdgB3AHgAeQB3AHoAewB7AHwAfQB9AH4AfwBxAIAAgQB1AHQAcwB4AHcAdABzAHsAfQB9AH8AcQByAHEAgQB7AHQAdwBzAH0AcQB7AHMAdACCAIMAhACCAIUAhgCCAIcAiACDAIIAiACHAIIAhgA='};
function glyph(g,word,x,y,sx,sy){
 const abc='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',s=glyphData[word],bytes=[];
 let bits=0,count=0;
 for(const ch of s){
  const v=abc.indexOf(ch);if(v<0)break;
  bits=(bits<<6)|v;count+=6;
  if(count>=8){count-=8;bytes.push((bits>>count)&255);}
 }
 const u16=i=>bytes[i]+(bytes[i+1]<<8),n=u16(0),indices=u16(2),start=4+2*n;
 const p=id=>[x+bytes[4+id*2]*sx,y-bytes[5+id*2]*sy,.4824];
 for(let i=0;i<indices;i+=3){
  const a=p(u16(start+i*2)),b=p(u16(start+i*2+2)),c=p(u16(start+i*2+4));
  if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>0)g.tri(a,b,c);else g.tri(c,b,a);
 }
}
function dates(g){
 const ellipse=(x,y,rx,ry)=>seq(16).map(i=>[x+rx*Math.cos(i*Math.PI/8),y+ry*Math.sin(i*Math.PI/8)]);
 const digits={
  '1':[[[.16,.77],[.46,1],[.46,0]],[[.14,0],[.76,0]]],
  '2':[[[.07,.76],[.17,.94],[.38,1],[.63,.95],[.73,.79],[.69,.63],[.1,.04],[.76,.04]]],
  '7':[[[.06,.97],[.78,.97],[.31,0]]],
  '8':[ellipse(.41,.72,.28,.26),ellipse(.41,.25,.32,.25)],
  '9':[ellipse(.41,.72,.29,.26),[[.69,.69],[.60,.30],[.45,.10],[.26,0]]],
  '—':[[[.04,.47],[.89,.47]]]
 };
 const label='1889—1927',width=.033,start=-width*label.length/2;
 for(const [i,ch] of [...label].entries())for(const path of digits[ch]){
  const ps=path.map(([u,v])=>[start+width*(i+u),1.696+v*.042,.4824]);
  for(let j=1;j<ps.length;j++){
   const a=ps[j-1],b=ps[j],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),px=-dy/l*.0016,py=dx/l*.0016;
   g.quad([a[0]-px,a[1]-py,a[2]],[b[0]-px,b[1]-py,b[2]],[b[0]+px,b[1]+py,b[2]],[a[0]+px,a[1]+py,a[2]]);
  }
 }
}
function gildedSides(g){
 // Each glyph's triangulated front has one copy of every boundary edge.
 // Close these short returns into the stone; interior cap diagonals cancel.
 const edges=new Map(),v=g.v;
 for(let i=0;i<v.length;i+=24)for(const [j,k] of [[0,8],[8,16],[16,0]]){
  const a=v.slice(i+j,i+j+3),b=v.slice(i+k,i+k+3);
  const l=a[0]+','+a[1],r=b[0]+','+b[1],key=l<r?l+'/'+r:r+'/'+l;
  if(edges.has(key))edges.delete(key);else edges.set(key,[a,b]);
 }
 for(const [a,b] of edges.values())g.quad([a[0],a[1],.4799],[b[0],b[1],.4799],b,a);
}
function emit(engine){
 const ground=Y.Landscape42.elevation(cx,cz),base=baseMatrix(ground),bust=baseMatrix(ground+seat),meta=[37,owner,0,0];
 engine.add('li1111-cast-spectacles',spectacles(),M.multiply(bust,portraitTransform('head')),'#555657',meta);
 engine.add('li1111-robe-clasps',fasteners(),bust,colour.coat,meta);
 const dedication=new G();
 glyph(dedication,'title',-.385,2.16,.00347,.00281);
 glyph(dedication,'signature',.068,1.914,.00283,.00248);
 dates(dedication);gildedSides(dedication);
 engine.add('li1111-gilded-dedication',dedication,base,'#c5a15c',[29,owner,0,0]);
}
const handles=key=>key==='box'||key==='plane'||key.startsWith('li318-');
function fit(key,rows,bounds,g){
 if(!handles(key))return null;
 if(key==='plane'){
  const cut=[];
  for(let k=0;k<rows.length;k+=28)if(rows[k+21]===owner&&rows[k+20]===8)cut.push(k);
  if(!cut.length)return null;
  if(cut.length!==1)throw Error('Review Li Dazhao inscription plane');
  const i=cut[0],data=new Float32Array(rows.length-28);data.set(rows.subarray(0,i));data.set(rows.subarray(i+28),i);
  let spatial;
  if(bounds){const j=i/28*5;spatial=new Float32Array(bounds.length-5);spatial.set(bounds.subarray(0,j));spatial.set(bounds.subarray(j+5),j);}
  return {geometry:g,data,spatial:spatial||Y.Visibility.prepare(data,g),count:data.length/28};
 }
 let data=null,spatial=null,geometry=g,replaceMesh=false;
 for(let i=0;i<rows.length;i+=28){
  if(rows[i+21]!==owner)continue;
  let mm=null,col=null;
  const original=rows.slice(i,i+16);
  if(key==='box'){
   const h=Number(rows[i+5].toFixed(3)),p=sets.get(h);
   if(!p?.c)continue;
   const oldY=h===.18?.29:h===1.4?1.07:1.83,y=rows[i+13]-heritageLift+p.y-oldY;
   mm=M.transform([rows[i+12],y,rows[i+14]],[p.w,p.h,p.d],heading);col=p.c;
  }else{
   if(rows[i+20]!==37||Math.abs(rows[i+5]-1)>1e-5||Math.abs(rows[i+16]-M.color(colour.coat)[0])<.00001)continue;
   const coat=key==='li318-coat',collar=key.includes('collar'),isHair=key==='li318-swept-hair';
   if(key==='li318-portrait-continuous'){geometry=head(g);replaceMesh=true;}
   else if(coat){geometry=robe();replaceMesh=true;}
   else if(isHair){geometry=hair(g);replaceMesh=true;}
   else if(key.includes('moustache')){geometry=moustache(g,key.endsWith('--1')?-1:1);replaceMesh=true;}
   else if(key.includes('eye-volume')||key.includes('lid-')){geometry=eye(g,key,key.includes('--1')?-1:1);replaceMesh=true;}
   else if(key.includes('brow')){geometry=brow(g,key.endsWith('--1')?-1:1);replaceMesh=true;}
   original[13]+=seat-1.9-heritageLift;
   mm=M.multiply(original,portraitTransform(coat?'coat':collar?'collar':'head'));
   col=coat||collar?colour.coat:isHair?colour.hair:key.includes('moustache')?colour.beard:key.includes('brow')?colour.brow:colour.skin;
  }
  if(!data){data=new Float32Array(rows);spatial=bounds?new Float32Array(bounds):null;}
  data.set(mm,i);data.set(M.color(col),i+16);
  if(spatial)spatial.set(Y.Visibility.prepare(data.subarray(i,i+28),geometry),i/28*5);
 }
 if(!data)return null;
 return {geometry,replaceMesh,data,spatial:spatial||Y.Visibility.prepare(data,geometry),count:data.length/28};
}
Y.LiPortraitFinish={handles,fit,emit};
})(YY);
