/* The three short Weiming crossings span the inlet instead of following its
 * submerged terrain. The historic bridge photographs establish the form, not
 * surveyed elevations. Keep the mapped road nodes and shore connections. */
(function(Y){
'use strict';
const frames=new Map();
const bridges=[
 {id:146,source:'way/272351545',route:393,width:2.50,stoneLength:5.5,landing:.20,rise:0},
 {id:276,source:'way/873446767',route:714,width:2.95,stoneLength:9.0,landing:.20,rise:.55},
 {id:440,source:'way/1098805618',route:1014,width:3.0,stoneLength:12.8,landing:.04,rise:1.46}
];
// Fractions of the mapped road segment. The middle of Erfen Bridge is only
// gently crowned above its arch. Hudong Bridge has two distinct inclined faces.
const profiles={
 146:[[0,0],[1,0]],
 276:[[0,0],[.035,0],[.17,.48],[.29,.77],[.42,.93],[.5,1],
      [.58,.93],[.71,.77],[.83,.48],[.965,0],[1,0]],
 440:[[0,0],[.025,0],[.12,.13],[.25,.43],[.39,.76],[.47,.95],[.5,1],
      [.53,.95],[.61,.76],[.75,.43],[.88,.13],[.975,0],[1,0]]
};
const deckRoutes=new Map();
for(const spec of bridges){
 const f=Y.CAMPUS.features.find(f=>f.properties.pickId===spec.id&&f.properties.id===spec.source);
 if(!f)continue;
 const [a,b]=f.geometry.coordinates,L=Math.hypot(b[0]-a[0],b[1]-a[1]);
 const ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;
 // The source widths are highway-class defaults. The dated axial photos and
 // published bridge widths support wider stone tops than the path ribbons.
 const pathWidth=f.properties.width,flare=spec.id===440?0:(L-spec.stoneLength)/2;
 const knots=[...profiles[spec.id].map(([u])=>u*L),flare,L-flare]
  .sort((a,b)=>a-b).filter((t,i,all)=>!i||t-all[i-1]>.00001);
 const frame={...spec,a,b,L,knots,pathWidth,
  widthAt:t=>flare?pathWidth+(spec.width-pathWidth)*Math.max(0,Math.min(1,t/flare,(L-t)/flare)):spec.width,
  point:(t,s,y)=>[a[0]+ux*t-uz*s,y,a[1]+uz*t+ux*s],
  local:(x,z)=>[(x-a[0])*ux+(z-a[1])*uz,(z-a[1])*ux-(x-a[0])*uz]};
 frames.set(spec.id,frame);
 deckRoutes.set('route-'+spec.route,frame);
}
// Each guide belongs to one signed network edge and one source-ribbon
// segment. The long south-shore way touches both ends of bridge 276.
const approachRoutes=new Map([
 [392,[145,6]],[394,[147,0]],[488,[176,0]],[1558,[687,0]],
 [318,[103,8]],[319,[103,9]],[333,[103,23]],[334,[103,24]],
 [1015,[441,0]],[1016,[442,0]]
].map(([edge,road])=>['route-'+edge,road]));
function landing(frame,ground){
 // Retain the higher modeled bank contact as the vertical reference. In
 // particular the northwest end of Hudong lies inside the mapped water ring.
 return Math.max(ground(...frame.a),ground(...frame.b))+.62+frame.landing;
}
function deckHeight(id,t,ground){
 const f=frames.get(id),stations=profiles[id],level=landing(f,ground);
 const u=Math.max(0,Math.min(1,t/f.L));
 for(let i=1;i<stations.length;i++){
  const [a,h]=stations[i-1],[b,j]=stations[i];
  if(u<=b)return level+f.rise*(h+(j-h)*(u-a)/(b-a));
 }
 return level;
}
function strip(f,ground,part){
 const g=new Y.Geo.Geometry(),stations=f.knots;
 const section=t=>{
  const half=(part==='guide'?1.8:f.widthAt(t))/2;
  const y=deckHeight(f.id,t,ground)+(part==='guide'?.20:0);
  return [f.point(t,half,y),f.point(t,-half,y),f.point(t,half,y-.08),f.point(t,-half,y-.08)];
 };
 let a=section(stations[0]);
 for(let i=1;i<stations.length;i++){
  const b=section(stations[i]);
  if(part==='shell'){
   g.quad(a[3],b[3],b[2],a[2]);
   g.quad(a[0],a[2],b[2],b[0]);
   g.quad(a[1],b[1],b[3],a[3]);
   if(i===1)g.quad(a[0],a[1],a[3],a[2]);
   if(i===stations.length-1)g.quad(b[1],b[0],b[2],b[3]);
  }else g.quad(a[0],b[0],b[1],a[1]);
  a=b;
 }
 return {v:new Float32Array(g.v)};
}
function regrade(surface,move){
 const v=new Float32Array(surface.v);
 for(let i=0;i<v.length;i+=24){
  let changed=false;
  for(const j of [i,i+8,i+16]){
   const shifted=move(v[j],v[j+1],v[j+2]);
   if(shifted){v.set(shifted,j);changed=true;}
  }
  if(!changed)continue;
  const ab=[v[i+8]-v[i],v[i+9]-v[i+1],v[i+10]-v[i+2]];
  const ac=[v[i+16]-v[i],v[i+17]-v[i+1],v[i+18]-v[i+2]];
  const normal=Y.M.cross(ab,ac),len=Math.hypot(...normal);
  if(len>1e-8)for(const j of [i+3,i+11,i+19])v.set(normal.map(n=>n/len),j);
 }
 return {...surface,v};
}
function apronWeight(p,t){
 const source=Y.WeimingBridges310;
 return (source.height(p,t)-.12)/(source.H-.12);
}
function approachWidth(p,t){
 const width=p.f.properties.width;
 return p.node.bridge===440?width+(frames.get(440).width-width)*apronWeight(p,t):width;
}
// At the east fork of Erfen Bridge the archived two-metre ribbon has a
// 0.55 m half-width on the north-going branch. Recover its shared miter
// from the two offset road edges. The corrected corner leaves both source
// centrelines and the remote paved joins in their original locations.
function eastFork(p){
 if(p.f.properties.pickId!==103||p.segment!==8&&p.segment!==9)return null;
 const [first,second]=p.node.plans.slice().sort((a,b)=>a.segment-b.segment);
 const nx1=-(first.b[1]-first.a[1])/first.L,nz1=(first.b[0]-first.a[0])/first.L;
 const nx2=(second.b[1]-second.a[1])/second.L,nz2=-(second.b[0]-second.a[0])/second.L;
 const k=p.f.properties.width/(2*(1+nx1*nx2+nz1*nz2));
 const qx=first.raw.v[16]-p.a[0],qz=first.raw.v[18]-p.a[1];
 return {qx,qz,dx:k*(nx1+nx2)-qx,dz:k*(nz1+nz2)-qz};
}
function fit(key,surface,ground){
 const guide=deckRoutes.get(key);
 if(guide)return strip(guide,ground,'guide');
 let road=approachRoutes.get(key);
 if(!road){
  if(!key.startsWith('weiming310-'))return null;
  const deck=/^weiming310-(deck|shell)-(146|276|440)$/.exec(key);
  if(deck)return strip(frames.get(+deck[2]),ground,deck[1]);
  const joint=/^weiming310-joint-(?:shell-)?(146|276|440)-([01])$/.exec(key);
  if(joint){
   const f=frames.get(+joint[1]),target=landing(f,ground);
   const [cx,cz]=+joint[2]?f.b:f.a,scale=f.widthAt(+joint[2]?f.L:0)/f.pathWidth;
   return regrade(surface,(x,y,z)=>[cx+(x-cx)*scale,y+target-(ground(x,z)+.62),cz+(z-cz)*scale]);
  }
  const apron=/^weiming310-approach-(?:shell-)?(\d+)-(\d+)$/.exec(key);
  if(!apron)return null;
  road=[+apron[1],+apron[2]];
 }
 const source=Y.WeimingBridges310;
 const p=source.approaches.get(road[0])?.find(p=>p.segment===road[1]);
 if(!p)return null;
 const target=landing(frames.get(p.node.bridge),ground);
 const guideOnly=key.startsWith('route-'),fork=guideOnly?null:eastFork(p);
 const ux=(p.b[0]-p.a[0])/p.L,uz=(p.b[1]-p.a[1])/p.L;
 return regrade(surface,(x,y,z)=>{
  const t=p.t([x,0,z]);
  if(t>=p.end)return null;
  const weight=apronWeight(p,t),oldGround=ground(x,z);
  if(!weight)return null;
  let nx=x,nz=z;
  if(!guideOnly&&p.node.bridge===440){
   // The northwest bridge endpoint lies over water. Carry the full span onto
   // the existing shore apron, then taper before its original dry road seam.
   const across=(z-p.a[1])*ux-(x-p.a[0])*uz;
   const extra=across*(approachWidth(p,t)/p.f.properties.width-1);
   nx-=uz*extra;nz+=ux*extra;
  }else if(fork){
   const across=((z-p.a[1])*ux-(x-p.a[0])*uz)/(fork.qz*ux-fork.qx*uz);
   const endBlend=Math.min(1,(p.end-t)/.45),along=fork.dx*ux+fork.dz*uz;
   const blend=Math.max(-1,Math.min(1,across));
   nx+=blend*((fork.dx-along*ux)*endBlend+along*ux*weight);
   nz+=blend*((fork.dz-along*uz)*endBlend+along*uz*weight);
  }
  const newGround=nx===x&&nz===z?oldGround:ground(nx,nz);
  const level=source.height(p,t),nextWeight=fork?apronWeight(p,p.t([nx,0,nz])):weight;
  return [nx,y-oldGround-level+(newGround+.12)*(1-nextWeight)+target*nextWeight,nz];
 });
}
Y.WaterCrossingContact={frame:id=>frames.get(id),deckHeight,approachWidth,fit};
})(YY);
