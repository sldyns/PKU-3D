/* Late-season branch structure and leaf sprays share the same axes in every pass. */
(function(Y){'use strict';
const M=Y.M;
const forms={broad:1,spreading:2,upright:3,pine:4,cypress:5,willow:6};
const islandMaples=new Set();
// These retained crown roots represent documented groups. The sources identify
// species at the stone boat and northeast bank, not individual tree survey tags.
const stoneBoatAsh=new Set([800001]),frontageGinkgo=Y.SiteFabric?.frontageTrees||new Set();
// The lakeshore, south huabiao, Wusi Road and the planted approach to 31 Hall.
const ginkgo=new Set([800417,850227,850266,...frontageGinkgo,...(Y.SiteFabric?.dormGinkgoRoots?.keys()||[])]);
function configure(trees,island){
 islandMaples.clear();if(!island||!trees)return;
 const xs=island.geometry.coordinates[0].map(p=>p[0]),east=Math.min(...xs)+.57*(Math.max(...xs)-Math.min(...xs));
 for(const t of trees)if(!stoneBoatAsh.has(t.id)&&t.point[0]>east&&['broad','upright','spreading'].includes(t.type)&&Y.Footprints.inside(t.point,island.geometry))islandMaples.add(t.id);
}
function keyForm(key){
 const m=/^(?:(?:tree46|site-wusi|office-ginkgo)-(broad|spreading|upright|pine|cypress|willow)|site-(willow))-(\d+)-(wood|light|shade)$/.exec(key);
 return m&&{type:m[1]||m[2],variant:Number(m[3]),part:m[4]};
}
function appearance(key,data){
 const f=keyForm(key);if(!f)return;
 for(let i=0;i<data.length;i+=28){
  const id=data[i+21];
  if(f.part==='wood'){
   // Static bark finish. Root fits, dimensions and picking ID keep their own fields.
   if(frontageGinkgo.has(id)||id===Y.WusiCrowns?.entrancePit.id||Y.CijiWillowBank?.profiles.has(id))data[i+22]=6;
  }else data[i+24]=2*(ginkgo.has(id)?8:stoneBoatAsh.has(id)?9:islandMaples.has(id)?7:forms[f.type]);
 }
}
// Bark samples the metric projection of position and normal in every render
// pass. Leaf sprites and mixed-material buckets still need their authored UVs.
function metricBark(key,rows){
 if(keyForm(key)?.part!=='wood'||!rows.length||rows.length%28)return false;
 for(let i=20;i<rows.length;i+=28)if(rows[i]!==6)return false;
 return true;
}
// Each of the five original buttresses follows four trunk sections and their
// collar. Check the actual terminal rings at every quality before tagging them.
function rootRings(geometry,lod=0){
 const v=geometry.v,sides=lod===0?8:lod===1?6:4,trunkSides=lod===0?10:sides;
 const start=5*(3*trunkSides-2)*3,count=(3*sides-2)*3;
 if(v.length<(start+5*count)*8)return [];
 const roots=[];
 for(let k=0;k<5;k++){
  const first=start+k*count,ring=[];
  for(let side=0;side<sides;side++){
   const i=(first+side*6+2)*8;ring.push([v[i],v[i+1],v[i+2]]);
  }
  const centre=[0,1,2].map(axis=>ring.reduce((sum,p)=>sum+p[axis],0)/sides);
  if(Math.abs(centre[1]-.008)>.0001||Math.hypot(centre[0],centre[2])<.047||Math.hypot(centre[0],centre[2])>.065)return [];
  roots.push({first,count,sides,ring,centre});
 }
 return roots;
}
function collarCorners(geometry,rings,lod=0){
 const corners=[];if(!rings.length)return corners;
 // Interpolate the foot of the trunk and the flared collar between the
 // adjacent root directions. Their upper rings and the crown stay in place.
 const sides=lod===0?10:lod===1?6:4,section=(3*sides-2)*3;
 for(const first of [0,4*section])for(let j=0;j<sides*6;j++){
  if(j%6===2||j%6>=4)continue;
  const vertex=first+j,i=vertex*8,x=geometry.v[i],z=geometry.v[i+2];
  for(let k=0;k<5;k++){
   const a=rings[k].centre,b=rings[(k+1)%5].centre,det=a[0]*b[2]-a[2]*b[0];
   const u=(x*b[2]-z*b[0])/det,v=(a[0]*z-a[2]*x)/det;
   if(u< -1e-6||v< -1e-6)continue;
   corners.push({vertex,k,u:Math.max(0,u),v:Math.max(0,v),p:[x,geometry.v[i+1],z]});break;
  }
 }
 return corners;
}
function barkDrawMesh(geometry,lod=0){
 const draw=Y.CampusTerrain.metricDrawMesh(geometry),rings=rootRings(geometry,lod);
 for(const [k,root] of rings.entries()){
  for(let j=0;j<root.count;j++){
   const i=(root.first+j)*8,outer=j>=root.sides*6||j%6===2||j%6>=4;
   draw.v[i+6]=k+1+root.centre[0];draw.v[i+7]=(outer?2:-2)+root.centre[2];
  }
 }
 for(const {vertex,k,u,v} of collarCorners(geometry,rings,lod)){draw.v[vertex*8+6]=16+k+u;draw.v[vertex*8+7]=v;}
 return draw;
}
let fitSource,rootFits;
function fitRoots(rows,spatial,willow=false){
 const fits=Y.BarkSupport?.roots;if(!fits)return;
 if(fitSource!==fits){fitSource=fits;rootFits=new Map(fits.map(row=>[row[0],row]));}
 for(let i=0,j=0;i<rows.length;i+=28,j+=5){
  if(rows[i+20]!==6)continue;
  const fit=rootFits.get(rows[i+21]),tag=willow?-128:-64;
  if(!fit){rows.fill(0,i+24,i+28);rows[i+19]=tag;continue;}
  for(let k=0;k<4;k++)rows[i+24+k]=fit[k+1]/1000;
  rows[i+19]=tag+fit[5]/1000;
  // Reserve a packed integer only for a collar that rises clear of a
  // nonplanar patch. Both millimetre values fit exactly in one Float32.
  const sink=fit[6]||0;
  if(sink)rows[i+27]=8192*sink+4096+fit[4];
  // Only the terminal rings move. Bound their transformed local box, keeping
  // the original sphere when it already contains all five displaced ends.
  const offsets=fit.slice(1,6),lo=(Math.min(0,...offsets)-sink)/1000,hi=Math.max(0,...offsets)/1000;
  for(const x of [-.07,.07])for(const y of [-.004,.012])for(const z of [-.07,.07]){
   const dx=rows[i]*x+rows[i+4]*y+rows[i+8]*z+rows[i+12]-spatial[j];
   const dy=rows[i+1]*x+rows[i+5]*y+rows[i+9]*z+rows[i+13]-spatial[j+1];
   const dz=rows[i+2]*x+rows[i+6]*y+rows[i+10]*z+rows[i+14]-spatial[j+2];
   spatial[j+3]=Math.max(spatial[j+3],Math.hypot(dx,Math.max(Math.abs(dy+lo),Math.abs(dy+hi)),dz)+.0001);
  }
 }
}
// The ring and whitewashed bole in the west-lawn photographs constrain the
// low, spreading bases of the first two lateral boughs. Retain their actual
// distal rings, the full crown, the ground collar and all five buttresses.
function officeGinkgoFork(vertices,lod){
 const sides=[8,6,4][lod],trunkSides=lod?sides:10;
 const stemFloats=n=>(3*n-2)*3*8;
 const first=5*stemFloats(trunkSides)+5*stemFloats(sides),size=stemFloats(sides);
 const spans=[9,7,5][lod],target=new Float32Array(vertices.length+2*(spans-1)*6*sides*8);
 const trunkTop=[0,0,0];
 for(let j=0;j<trunkSides;j++)for(let k=0;k<3;k++)trunkTop[k]+=vertices[(j*6+5)*8+k]/trunkSides;
 let read=0,write=0;
 for(const [limb,rootHeight] of [.106,.119].entries()){
  const start=first+limb*4*size;
  target.set(vertices.subarray(read,start),write);write+=start-read;
  const point=i=>Array.from(vertices.subarray(i,i+3));
  const end=Array.from({length:sides},(_,j)=>point(start+(6*j+5)*8));
  const tip=end.reduce((a,p)=>M.add(a,M.mul(p,1/sides)),[0,0,0]);
  const root=M.mul(trunkTop,rootHeight/trunkTop[1]);
  // In the photo each arm spreads out of a thick collar before sweeping
  // upward. Blend to the existing elbow with a tangent along the next stem.
  const terminal=Array.from({length:sides},(_,j)=>point(start+size+(6*j+5)*8))
   .reduce((a,p)=>M.add(a,M.mul(p,1/sides)),[0,0,0]);
  const away=M.norm([tip[0]-root[0],0,tip[2]-root[2]]);
  const length=Math.hypot(tip[0]-root[0],tip[2]-root[2]);
  const distal=M.norm(M.sub(terminal,tip));
  const control1=M.add(root,M.mul(away,length*(limb?1.01:1.29)));
  control1[1]+=length*(limb?.35:.28);
  const control2=M.sub(tip,M.mul(distal,length*.31));
  const center=t=>M.lerp(M.lerp(M.lerp(root,control1,t),M.lerp(control1,control2,t),t),
   M.lerp(M.lerp(control1,control2,t),M.lerp(control2,tip,t),t),t);
  const centers=Array.from({length:spans+1},(_,k)=>center(k/spans));
  const endRadius=Math.hypot(...M.sub(end[0],tip)),rings=[],norms=[];
  for(let k=0;k<spans;k++){
   const t=k/spans,tangent=M.norm(M.sub(center(Math.min(1,t+.002)),center(Math.max(0,t-.002))));
   const side=M.norm(M.cross(tangent,[0,1,0])),up=M.cross(tangent,side);
   const r=endRadius+((limb?.023:.026)-endRadius)*(1-t)**1.45;
   const normal=Array.from({length:sides},(_,j)=>{
    const a=j*2*Math.PI/sides;return M.add(M.mul(side,Math.cos(a)),M.mul(up,Math.sin(a)));
   });
   norms.push(normal);rings.push(normal.map(dir=>M.add(centers[k],M.mul(dir,r))));
  }
  rings.push(end);norms.push(end.map(p=>M.norm(M.sub(p,tip))));
  const g=new Y.Geo.Geometry();
  for(let k=0;k<spans;k++)for(let j=0;j<sides;j++){
   const n=(j+1)%sides,a=rings[k],b=rings[k+1],u=norms[k],v=norms[k+1];
   g.tri(a[j],a[n],b[n],undefined,[u[j],u[n],v[n]]);
   g.tri(a[j],b[n],b[j],undefined,[u[j],v[n],v[j]]);
  }
  target.set(g.v,write);write+=g.v.length;
  // The terminal cap and the next original stem retain their exact vertices.
  read=start+6*sides*8;
 }
 target.set(vertices.subarray(read),write);
 return target;
}
// Grow tapered forks off actual outer boughs. Preserve original roots, wood,
// leaf geometry and quality meshes, including a visible twig hierarchy in winter.
function wood(key,geometry,lod=0,metricUV=false){
 const f=keyForm(key);if(!f||f.part!=='wood')return null;
 const src=geometry.v,g=new Y.Geo.Geometry(),r=M.rng(70091+f.variant*347+forms[f.type]*97);
 const conifer=f.type==='pine'||f.type==='cypress',willow=f.type==='willow';
 const sectors=lod===2?8:lod===1?12:18,tiers=conifer?3:2;
 function stem(a,b,r0,r1){
  const d=M.norm(M.sub(b,a)),u=M.norm(M.cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),v=M.cross(d,u),n=lod===0?4:3;
  const dirs=Array.from({length:n},(_,j)=>M.add(M.mul(u,Math.cos(j*2*Math.PI/n)),M.mul(v,Math.sin(j*2*Math.PI/n))));
  for(let j=0;j<n;j++){const l=dirs[j],h=dirs[(j+1)%n],a0=M.add(a,M.mul(l,r0)),a1=M.add(a,M.mul(h,r0)),b0=M.add(b,M.mul(l,r1)),b1=M.add(b,M.mul(h,r1));
   const u0=j/n,u1=(j+1)/n;
   g.tri(a0,a1,b1,[[u0,0],[u1,0],[u1,1]],[l,h,h]);g.tri(a0,b1,b0,[[u0,0],[u1,1],[u0,1]],[l,h,l]);}
 }
 const tips=Array.from({length:sectors*tiers},()=>null);
 for(let i=0;i<src.length;i+=8){const x=src[i],y=src[i+1],z=src[i+2];if(y<.42||y>.96)continue;
  const sector=Math.min(sectors-1,Math.floor((Math.atan2(z,x)+Math.PI)/(2*Math.PI)*sectors)),tier=Math.min(tiers-1,Math.floor((y-.42)/.54*tiers)),k=tier*sectors+sector,dist=x*x+z*z;
  if(!tips[k]||dist>tips[k].dist)tips[k]={pt:[x,y,z],dist};}
 for(const t of tips){if(!t||t.dist<.004)continue;
  const a=t.pt,angle=Math.atan2(a[2],a[0]),spread=(conifer?.035:.049)+r()*.023;
  const tip=(p,q,reach,rise)=>[p[0]+Math.cos(q)*reach,p[1]+rise,p[2]+Math.sin(q)*reach];
  const bend=tip(a,angle,spread,willow?.009:conifer?.006:.022),end=tip(bend,angle+(r()-.5)*.45,spread*.8,willow?-.095:conifer?.014:.048);
  stem(a,bend,.0025,.0016);stem(bend,end,.0016,.0008);
  for(const s of [-1,1]){const q=angle+s*(.42+r()*.34),end2=tip(bend,q,spread*.86,willow?-.087:conifer?.009:.033);
   stem(bend,end2,.00135,.00055);
   if(!lod)stem(end2,tip(end2,q+s*.38,spread*.4,willow?-.058:.024),.00065,.00017);}
 }
 const combined=new Float32Array(src.length+g.v.length);combined.set(src);combined.set(g.v,src.length);
 const originalNormals=lod&&metricUV&&Y.BarkSupport?.willowNormals[key+'-'+lod];
 if(originalNormals){
  // On almost axial willow faces, JS engines can round a near-zero cross
  // product differently. Restore the source normal bits before GPU upload.
  const words=new Uint32Array(combined.buffer);
  for(let i=0;i<src.length;i+=8)for(let k=3;k<6;k++)if(Math.abs(combined[i+k])<1e-12)words[i+k]=0;
  for(let i=0;i<originalNormals.length;i+=2)words[originalNormals[i]]=originalNormals[i+1];
 }
 const result={v:key==='office-ginkgo-broad-3-wood'?officeGinkgoFork(combined,lod):combined,detailWidth:geometry.detailWidth||0};
 return metricUV?barkDrawMesh(result,lod):result;
}
Y.CanopyBranches={configure,appearance,wood,keyForm,metricBark,rootRings,collarCorners,barkDrawMesh,fitRoots,maples:islandMaples,ginkgo,frontageGinkgo,ash:stoneBoatAsh};
})(YY);
