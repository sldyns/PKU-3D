/* Late-season branch structure and leaf sprays share the same axes in every pass. */
(function(Y){'use strict';
const M=Y.M;
const forms={broad:1,spreading:2,upright:3,pine:4,cypress:5,willow:6};
const islandMaples=new Set();
// These retained crown roots represent documented groups. The sources identify
// species at the stone boat and northeast bank, not individual tree survey tags.
const stoneBoatAsh=new Set([800001]),northGinkgo=new Set([800417,850227]);
function configure(trees,island){
 islandMaples.clear();if(!island||!trees)return;
 const xs=island.geometry.coordinates[0].map(p=>p[0]),east=Math.min(...xs)+.57*(Math.max(...xs)-Math.min(...xs));
 for(const t of trees)if(!stoneBoatAsh.has(t.id)&&t.point[0]>east&&['broad','upright','spreading'].includes(t.type)&&Y.Footprints.inside(t.point,island.geometry))islandMaples.add(t.id);
}
function keyForm(key){
 const m=/^(?:tree46-(broad|spreading|upright|pine|cypress|willow)|site-(willow))-(\d+)-(wood|light|shade)$/.exec(key);
 return m&&{type:m[1]||m[2],variant:Number(m[3]),part:m[4]};
}
function leaves(key,data){
 const f=keyForm(key);if(!f||f.part==='wood')return;
 for(let i=0;i<data.length;i+=28)data[i+24]=2*(northGinkgo.has(data[i+21])?8:stoneBoatAsh.has(data[i+21])?9:islandMaples.has(data[i+21])?7:forms[f.type]);
}
// Grow tapered forks off actual outer boughs. Preserve original roots, wood,
// leaf geometry and quality meshes, including a visible twig hierarchy in winter.
function wood(key,geometry,lod=0){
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
 return {v:combined,detailWidth:geometry.detailWidth||0};
}
Y.CanopyBranches={configure,leaves,wood,keyForm,maples:islandMaples,ginkgo:northGinkgo,ash:stoneBoatAsh};
})(YY);
