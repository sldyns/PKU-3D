/* Langrun Garden stone crossings. Plan coordinates come from the mapped roads.
 * The western elevation follows the geolocated November 2026 side photograph.
 * Stonework, freeboard and stair dimensions are proportional fits in metres. */
(function(Y){'use strict';
const G=Y.Geo,M=Y.M,zero=()=>0,plans=new Map();
const names=new Map([[527,'经济桥'],[710,'朗润园西桥']]);
const gate=1.44,north=1.28;
for(const id of [527,528,529,710]){
 const f=Y.CAMPUS.features.find(v=>v.properties.pickId===id),[a,b]=f.geometry.coordinates;
 const L=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;
 const p={id,L,a,ux,uz,source:f.properties.id,
  point(t,s,y){return [a[0]+ux*t-uz*s,y,a[1]+uz*t+ux*s];},
  local(x,z){const dx=x-a[0],dz=z-a[1];return [dx*ux+dz*uz,-dx*uz+dz*ux];}};
 const ends=id===527?[L-1.96,L-1.48,L-1.0]:id===710?[1.38,3.65,L-3.15,L-.72]:id===528?[1.12,L-1.70]:[.85,L-.95];
 const knots=[0,L,...ends];
 // Every render pass, guide ribbon and walking floor uses these same sections.
 for(let i=1;i<Math.ceil(L/.72);i++)knots.push(L*i/Math.ceil(L/.72));
 p.knots=knots.sort((x,y)=>x-y).filter((t,i,k)=>!i||t-k[i-1]>.0001);
 plans.set(id,p);
}
function clamp(t){return Math.max(0,Math.min(1,t));}
function smooth(t){t=clamp(t);return t*t*(3-2*t);}
function mix(a,b,t){return a+(b-a)*t;}
function width(p,t){
 if(p.id===710)return 1+.43*smooth(Math.min(t/.42,(p.L-t)/.48));
 if(p.id===527)return 1.42+.24*smooth((t-p.L+2.5)/1.50)+.10*(1-smooth(t/1.25));
 if(p.id===528)return 1+.52*smooth((t-1.12)/(p.L-1.55));
 return 1+.66*(1-smooth((t-.9)/(p.L-1.85)));
}
function roadLevel(p,t,s,ground){
 const q=p.point(t,s,0);return ground(q[0],q[2])+.12;
}
function nodeHeight(p,t,s,ground,interior=t){
 const L=p.L;
 if(p.id===527){
  if(interior>L-1.0)return gate;
  if(interior>L-1.48)return gate+.12;
  if(interior>L-1.96)return gate+.24;
  const d=clamp(t/(L-1.96));
  return mix(north,gate+.24,d)+.68*Math.sin(Math.PI*d);
 }
 if(p.id===528){
  if(t<=1.12)return roadLevel(p,t,s,ground);
  return mix(roadLevel(p,1.12,s,ground),north,smooth((t-1.12)/(L-2.82)));
 }
 if(p.id===529){
  if(t>=L-.95)return roadLevel(p,t,s,ground);
  return mix(gate,roadLevel(p,L-.95,s,ground),smooth((t-.85)/(L-1.80)));
 }
 const end=t<L/2?0:L;
 const body=1.38+.41*Math.sin(Math.PI*t/L);
 // Span the falling shore instead of bending the deck down into the bed.
 const influence=smooth(Math.min(t/3.65,(L-t)/3.15));
 return mix(roadLevel(p,end,s,ground),body,influence);
}
function interval(p,t){
 let i=1;while(i<p.knots.length-1&&p.knots[i]<t)i++;
 return [p.knots[i-1],p.knots[i]];
}
function height(p,t,s,ground=zero,interior=t){
 const [a,b]=interval(p,clamp(interior/p.L)*p.L),mid=(a+b)*.5;
 return mix(nodeHeight(p,a,s,ground,mid),nodeHeight(p,b,s,ground,mid),clamp((t-a)/(b-a)));
}
const depth=p=>p.id===527?.245:p.id===710?.20:.22;
function skin(p,shell,ground){
 const g=new G.Geometry(),th=depth(p);
 for(let i=1;i<p.knots.length;i++){
  const a=p.knots[i-1],b=p.knots[i],mid=(a+b)*.5;
  const pt=(t,f,d=0,side=mid)=>{
   const s=width(p,t)*f;return p.point(t,s,nodeHeight(p,t,s,ground,side)+d);
  };
  for(let j=0;j<4;j++){
   const s=j*.5-1,v=s+.5;
   if(!shell)g.quad(pt(a,s),pt(a,v),pt(b,v),pt(b,s));
   else{
    g.quad(pt(a,s,-th),pt(b,s,-th),pt(b,v,-th),pt(a,v,-th));
    if(i===1)g.quad(pt(a,v),pt(a,s),pt(a,s,-th),pt(a,v,-th));
    if(i===p.knots.length-1)g.quad(pt(b,s),pt(b,v),pt(b,v,-th),pt(b,s,-th));
    if(i>1){
     const prev=(a+p.knots[i-2])*.5;
     if(Math.abs(pt(a,s)[1]-pt(a,s,0,prev)[1])>.001){
      const riser=[pt(a,s,0,prev),pt(a,v,0,prev),pt(a,v),pt(a,s)];
      if(riser[0][1]<riser[2][1])riser.reverse();
      g.quad(...riser);
      g.quad(...riser.map(q=>[q[0],q[1]-th,q[2]]).reverse());
     }
    }
   }
  }
  if(shell)for(const side of [-1,1]){
   const face=[pt(a,side),pt(b,side),pt(b,side,-th),pt(a,side,-th)];
   g.quad(...(side===-1?face:face.reverse()));
  }
 }
 return g;
}
function cornerJoint(id,side,ground){
 const p=plans.get(527),q=plans.get(id),t=id===528?0:p.L,u=id===528?q.L:0,y=id===528?north:gate;
 const face=[p.point(t,0,y),p.point(t,side*width(p,t),y),q.point(u,side*width(q,u),y)];
 if(M.cross(M.sub(face[1],face[0]),M.sub(face[2],face[0]))[1]<0)face.reverse();
 const g=new G.Geometry(),bottom=face.map(q=>[q[0],q[1]-depth(p),q[2]]);
 g.tri(...face);g.tri(...bottom.slice().reverse());
 for(let i=0;i<3;i++){const j=(i+1)%3;g.quad(face[i],bottom[i],bottom[j],face[j]);}
 return g;
}
function stone(g,p,t0,t1,s0,s1,low,high){
 const corners=[[t0,s0],[t1,s0],[t1,s1],[t0,s1]];
 const layer=fn=>corners.map(([t,s])=>p.point(t,s,fn(t,s)));
 const a=layer(low),b=layer(high);
 g.quad(b[0],b[3],b[2],b[1]);g.quad(...a);
 for(let i=0;i<4;i++){const j=(i+1)%4;g.quad(b[i],b[j],a[j],a[i]);}
}
function masonry(p,ground){
 const g=new G.Geometry(),L=p.L;
 const piers=p.id===710?[[.179,.25],[.349,.422],[.536,.606],[.704,.777]]:[[.312,.374],[.607,.669]];
 const supports=p.id===710?[[.035,.107],...piers,[.87,.97]]:[[.008,.092],...piers,[.829,.996]];
 for(const [lo,hi] of supports){
  const a=lo*L,b=hi*L,s=width(p,(a+b)/2)-.035;
  const top=(t,v)=>height(p,t,v,ground)-depth(p)+.012;
  // Solid cores fill the recessed mortar joints. The top follows the bearing
  // course. The broader abutments take the end treads down to the channel.
  stone(g,p,a+.012,b-.012,-s+.014,s-.014,()=>-.20,top);
  const count=p.id===710?4:5,level=(j,t,v)=>mix(-.19,top(t,v),j/count);
  for(let j=0;j<count;j++){
   const cut=mix(a,b,j%2?.38:.64);
   for(const [l,r] of [[a,cut-.009],[cut+.009,b]]){
    stone(g,p,l,r,-s,s,(t,v)=>level(j,t,v)+.009,(t,v)=>level(j+1,t,v)-.009);
   }
  }
 }
 return g;
}
function turning(g,p,t,s,y,profile,square=false){
 const sides=square?4:12,offset=square?Math.PI/4:0,factor=square?Math.SQRT2:1;
 const rings=profile.map(([h,r])=>Array.from({length:sides},(_,i)=>{
  const a=offset+i*2*Math.PI/sides;
  return p.point(t+Math.cos(a)*r*factor,s+Math.sin(a)*r*factor,y+h);
 }));
 for(let i=0;i<sides;i++){
  const j=(i+1)%sides;
  for(let r=1;r<rings.length;r++)g.quad(rings[r-1][i],rings[r][i],rings[r][j],rings[r-1][j]);
  g.tri(p.point(t,s,y+profile.at(-1)[0]),rings.at(-1)[j],rings.at(-1)[i]);
 }
}
function rails(p,ground){
 const g=new G.Geometry(),west=p.id===710,L=p.L;
 const posts=west?[.092,.204,.308,.419,.528,.637,.746,.853].map(f=>f*L):
  Array.from({length:8},(_,i)=>mix(1.65,L-3.45,i/7));
 const dist=west?1.235:1.258;
 const profile=west?[[.75,.124],[.79,.151],[.875,.151],[.91,.125],[.927,.065]]:
  [[.70,.125],[.76,.142],[.795,.105],[.84,.116],[.885,.094],[.915,.107],[.955,.144],[1.005,.146],[1.08,.105],[1.155,.072],[1.178,.071]];
 const crossHeight=west?.64:.67;
 for(const sign of [-1,1]){
  const s=sign*dist;
  const relative=(a,b,l,r,lo,hi)=>stone(g,p,a,b,l,r,(t,v)=>height(p,t,v,ground)+lo,(t,v)=>height(p,t,v,ground)+hi);
  for(let i=0;i<posts.length;i++){
   const t=posts[i],base=height(p,t,s,ground);
   relative(t-.15,t+.15,s-.148,s+.148,-.03,west?.77:.73);
   relative(t-.152,t+.152,s-.152,s+.152,west?.66:.62,west?.72:.68);
   turning(g,p,t,s,base,profile,west);
   if(i===posts.length-1)continue;
   const a=t+.14,b=posts[i+1]-.14;
   relative(a,b,s-.092,s+.092,-.018,.32);
   relative(a,b,s-.105,s+.105,.298,.369);
   relative(a,b,s-.092,s+.092,crossHeight-.088,crossHeight);
   for(const f of [.245,.50,.755]){
    const k=mix(a,b,f),y=height(p,k,s,ground);
    turning(g,p,k,s,y,[[.354,.043],[.396,.050],[.437,.069],[.481,.043],[.51,.034],[crossHeight-.079,.053]]);
    relative(k-.098,k+.098,s-.078,s+.078,crossHeight-.131,crossHeight-.083);
   }
  }
  for(const end of [0,1]){
   const inner=end?posts.at(-1):posts[0],outer=west?(end?L-.40:.37):(end?L-2.03:.12);
   // Terminal wing tapers in plan and has a stepped, cloud-shaped upper edge.
   const profile=[[0,.104],[.15,.104],[.19,.17],[.29,.17],[.35,.288],[.46,.32],[.54,.48],[.65,.58],[.75,.59],[.83,.55],[.91,.61],[1,.64]];
   function at(f,side,h){
    const t=mix(outer,inner,f),v=s+sign*(1-f)*(west?.02:.14)+side*.111;
    return p.point(t,v,height(p,t,v,ground)+h);
   }
   for(let i=1;i<profile.length;i++){
    const [a,ha]=profile[i-1],[b,hb]=profile[i];
    const top=[at(a,-1,ha),at(a,1,ha),at(b,1,hb),at(b,-1,hb)];
    const bot=[at(a,-1,-.025),at(a,1,-.025),at(b,1,-.025),at(b,-1,-.025)];
    if(end){top.reverse();bot.reverse();}
    g.quad(...top);g.quad(...bot.slice().reverse());
    for(const j of [1,3]){const k=(j+1)%4;g.quad(top[j],bot[j],bot[k],top[k]);}
    if(i===1){const j=end?2:0,k=(j+1)%4;g.quad(top[j],bot[j],bot[k],top[k]);}
   }
   // A shallow spiral on both faces registers the curled terminal seen at
   // pedestrian height. It uses the stone finish and follows the wing flare.
   for(const face of [-1,1]){
    let last=null;
    for(let i=0;i<=30;i++){
     const a=i/30*Math.PI*3.31,rad=(west?.115:.168)*(.15+.85*i/30);
     const f=.691+Math.cos(a)*rad/Math.abs(inner-outer),h=.359+Math.sin(a)*rad;
     const ring=[at(f,face*1.014,h-.009),at(f,face*1.031,h+.009)];
     if(last){g.quad(last[0],ring[0],ring[1],last[1]);g.quad(last[1],ring[1],ring[0],last[0]);}
     last=ring;
    }
   }
  }
 }
 return g;
}
function paving(p,ground){
 const g=new G.Geometry(),last=p.id===527?p.L-1.96:p.L-.52,start=p.id===527?.22:.57;
 const rows=p.id===527?11:13;
 function line(a,b,s,v){
  const points=[[a,s],[a,v],[b,v],[b,s]].map(([t,k])=>p.point(t,k,height(p,t,k,ground)+.0036));
  g.quad(...points);
 }
 for(let i=0;i<=rows;i++){
  const t=mix(start,last,i/rows),side=Math.min(width(p,t)-.18,1.15);
  line(t-.008,t+.008,-side,side);
  if(i===rows)continue;
  const next=mix(start,last,(i+1)/rows);
  for(const s of (i%2?[-.57,.29]:[-.32,.67])){
   // Joint strips use the same sections as the cambered deck.
   const cuts=[t+.008,...p.knots.filter(v=>v>t+.008&&v<next-.008),next-.008];
   for(let k=1;k<cuts.length;k++)line(cuts[k-1],cuts[k],s-.006,s+.006);
  }
 }
 return g;
}
const parts={masonry,rails,paving},finish={masonry:'#aba28d',rails:'#c9c5b7',paving:'#969183'};
function emit(engine){
 for(const id of names.keys())for(const [name,build] of Object.entries(parts)){
  const key='langrun-crossing-'+id+'-'+name;
  engine.add(key,build(plans.get(id),zero),M.identity(),finish[name],[24,id,0,0]);
 }
}
function clip(poly,limit,above){
 const out=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],da=a[0]-limit,db=b[0]-limit;
  if(above?da>=0:da<=0)out.push(a);
  if((da<0&&db>0)||(da>0&&db<0))out.push(a.map((x,k)=>mix(x,b[k],da/(da-db))));
 }
 return out;
}
// The 1.8 m route ribbon includes the two outside corner wedges emitted by
// WeimingBridges310 at the joints with approaches 528 and 529. Their complete
// triangle lies on the level joint stone, outside the main deck's end plane.
const routeJoints=[528,529].map(id=>{
 const bridge=plans.get(527),approach=plans.get(id),northEnd=id===528;
 const t=northEnd?0:bridge.L,q=approach.point(northEnd?approach.L:0,.9,0);
 const corners=[[t,0],[t,.9],bridge.local(q[0],q[2])];
 const sign=Math.sign(t-corners[2][0]);
 return {level:northEnd?north:gate,contains(point){
  return corners.every((a,i)=>{
   const b=corners[(i+1)%3],dt=b[0]-a[0],ds=b[1]-a[1];
   // Published Float32 world coordinates round by up to 16 micrometres.
   return sign*(dt*(point[1]-a[1])-ds*(point[0]-a[0]))>=-.00004*Math.hypot(dt,ds);
  });
 }};
});
function fitRoute(mesh,ground){
 const v=mesh.v;
 if(!v.length)return null;
 for(const p of plans.values()){
  const inside=([t,s])=>t>=-.002&&t<=p.L+.002&&Math.abs(s)<=1.01;
  const joints=p.id===527?routeJoints:[],first=p.local(v[0],v[2]);
  if(!inside(first)&&!joints.some(j=>j.contains(first)))continue;
  const g=new G.Geometry(),up=[[0,1,0],[0,1,0],[0,1,0]];
  let matched=true;
  for(let i=0;i<v.length;i+=24){
   const tri=[0,8,16].map(k=>[...p.local(v[i+k],v[i+k+2]),v[i+k+6],v[i+k+7]]);
   if(!tri.every(inside)){
    const joint=joints.find(j=>tri.every(j.contains));
    if(!joint){matched=false;break;}
    g.tri(...[0,8,16].map(k=>[v[i+k],joint.level+.20,v[i+k+2]]),tri.map(q=>q.slice(2)),up);
    continue;
   }
   const ts=tri.map(q=>q[0]),lo=Math.min(...ts),hi=Math.max(...ts),last=p.knots.length-1;
   for(let k=1;k<=last;k++){
    const a=p.knots[k-1],b=p.knots[k];if((k<last&&lo>b)||(k>1&&hi<a))continue;
    // Retain the exact end coordinates of the rounded, published rectangle.
    const isMain=p.id===527;
    let poly=isMain&&k===1?tri:clip(tri,a-(k===1?.000001:0),true);
    if(!isMain||k!==last)poly=clip(poly,b+(k===last?.000001:0),false);
    const mid=(a+b)*.5;
    for(let j=1;j<poly.length-1;j++){
     const q=[poly[0],poly[j],poly[j+1]];
     if(Math.abs((q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[1][1]-q[0][1])*(q[2][0]-q[0][0]))<1e-10)continue;
     g.tri(...q.map(([t,s])=>p.point(t,s,height(p,t,s,ground,mid)+.20)),q.map(v=>v.slice(2)),up);
    }
   }
  }
  if(matched)return {v:new Float32Array(g.v)};
 }
 return null;
}
function fit(key,g,ground){
 let mesh=null;
 if(key.startsWith('route-'))return fitRoute(g,ground);
 let q=/^water3-bridge309-(top|shell)-(527|528|529|710)$/.exec(key);
 if(q)mesh=skin(plans.get(+q[2]),q[1]==='shell',ground);
 else if((q=/^water3-bridge309-joint-(528|529)-(-?1)$/.exec(key)))mesh=cornerJoint(+q[1],+q[2],ground);
 else if((q=/^langrun-crossing-(527|710)-(masonry|rails|paving)$/.exec(key)))mesh=parts[q[2]](plans.get(+q[1]),ground);
 return mesh?{v:new Float32Array(mesh.v)}:null;
}
// Fractured fieldstones in the two photographed bank revetments have tilted
// bedding faces, blunt corners and a single irregular crown.
function bankStone(seed){
 const g=new G.Geometry(),rnd=M.rng(9137+seed*233),n=8+seed;
 const outline=Array.from({length:n},(_,i)=>{
  const a=(i+(rnd()-.5)*.35)*2*Math.PI/n,r=.42+.16*rnd();
  return [Math.cos(a)*r,Math.sin(a)*r,rnd()];
 });
 const layer=(scale,y,slant)=>outline.map(([x,z,edge])=>[
  x*scale+(y+.13)*(.09*seed-.12),y+slant*x+.14*z+.095*(edge-.5),
  z*scale+.10*x
 ]);
 const rings=[layer(.82,-.39,.14),layer(1,-.01,.22),layer(.95,.23,.28),layer(.69,.41,.32)];
 for(let k=1;k<rings.length;k++)for(let i=0;i<n;i++){
  const j=(i+1)%n,a=rings[k-1],b=rings[k];
  g.tri(a[i],b[i],b[j]);g.tri(a[i],b[j],a[j]);
 }
 const top=rings.at(-1);
 for(let i=0;i<n;i++)g.tri([.03,.46,-.05],top[(i+1)%n],top[i]);
 return g;
}
const banks=Array.from(names.keys(),id=>{
 const p=plans.get(id);return {p,ends:[p.point(0,0,0),p.point(p.L,0,0)],reach:id===710?15.4:11.2};
});
function bankDistance(ends,x,z){
 return Math.min(Math.hypot(x-ends[0][0],z-ends[0][2]),Math.hypot(x-ends[1][0],z-ends[1][2]));
}
function bankMargin(x,z){
 // The generic water-edge ribbon is 25 cm above the soil. Ease it back into
 // the bank where the photographs show exposed earth and separate stones.
 let blend=0;
 for(const {ends,reach} of banks)blend=Math.max(blend,smooth((reach+2-bankDistance(ends,x,z))/3.1));
 return .31*blend;
}
function dressBanks(engine,clusters){
 const rocks=[bankStone(0),bankStone(1),bankStone(2)];
 const F=Y.Footprints,water=Y.CAMPUS.features.find(f=>f.properties.pickId===3).geometry;
 for(const {p,ends,reach} of banks){
  const id=p.id,rnd=M.rng(id*941),near=(x,z)=>bankDistance(ends,x,z);
  const roads=Y.CAMPUS.features.filter(f=>f.properties.kind==='road'&&f.geometry.type==='LineString'&&
   f.geometry.coordinates.some(q=>near(...q)<37));
  function clearPath(q,margin){
   return roads.every(f=>{
    const a=f.geometry.coordinates,w=(f.properties.width||2)*.5+margin;
    return !a.slice(1).some((v,i)=>F.distSegment(q,a[i],v)<w);
   });
  }
  const colours=['#84877a','#888471','#716f60','#969080'];
  for(const poly of F.polygons(water))for(const ring of poly){
   let along=0,next=0;
   for(let j=1;j<ring.length;j++){
    const a=ring[j-1],b=ring[j],dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz);
    if(!d)continue;
    if(Math.min(near(...a),near(...b))<19+d){
     for(next=Math.max(next,along);next<along+d;next+=1.15+1.23*rnd()){
      const f=(next-along)/d,x=a[0]+dx*f,z=a[1]+dz*f;
      if(near(x,z)>reach)continue;
      const sign=F.inside([x-dz/d*.32,z+dx/d*.32],water)?-1:1,nx=-dz/d*sign,nz=dx/d*sign;
      const toe=.44*rnd()-.26,bank=[x+nx*toe,z+nz*toe];
      const [t,s]=p.local(...bank);
      if(t>-.45&&t<p.L+.45&&Math.abs(s)<width(p,clamp(t/p.L)*p.L)+.25)continue;
      if(!clearPath(bank,.35))continue;
      const v=Math.floor(rnd()*rocks.length),size=.74+rnd()*.91,angle=Math.atan2(-dz,dx);
      engine.add('langrun-bank-stone-'+v,rocks[v],M.transform([bank[0],.065,bank[1]],[size*1.31,size*(.53+rnd()*.51),size*.89],angle+(rnd()-.5)*1.38),
       colours[Math.floor(rnd()*colours.length)],[22,id,0,0],[0,-22,1,1]);
      const setback=1.65+rnd()*2.4,bed=[x+nx*setback,z+nz*setback];
      if(rnd()<.37||!clearPath(bed,.72)||F.inside(bed,water))continue;
      const k=Math.floor(rnd()*clusters.length),m=M.transform([bed[0],.025,bed[1]],[.84+rnd()*.68,.47+rnd()*.64,.77+rnd()*.75],rnd()*6.28);
      engine.add('site-island-shore-twigs-'+k,clusters[k].wood,m,'#665d48',[6,id,0,0]);
      engine.add('site-island-shore-leaves-'+k,clusters[k].leaves,m,['#68764b','#788454','#818851'][k],[45,id,0,0],[2,-2,1,1]);
     }
    }
    along+=d;
   }
  }
 }
}
function approach(id,bank=false,aspect=1.5){
 const p=plans.get(id===1120?527:id);
 if(bank&&id===710){
  // Stand on the dry mapped path, one bend back from the photographed bank.
  const pt=aspect<.78?[-183.5,-463.2]:[-173.7,-470.9],mid=p.point(p.L*.53,0,0);
  return {p:pt,yaw:Math.atan2(mid[0]-pt[0],pt[1]-mid[2]),pitch:aspect<.78?-.039:-.075};
 }
 if(p.id===527){
  const road=plans.get(529),junction=road.point(road.L,0,0);
  const pt=aspect<.78?[-33.38,-432.78]:[junction[0],junction[2]],mid=p.point(p.L-1.4,0,0);
  return {p:pt,yaw:Math.atan2(mid[0]-pt[0],pt[1]-mid[2]),pitch:.052};
 }
 const a=p.point(1.1,0,0);
 return {p:[a[0],a[2]],yaw:Math.atan2(p.ux,-p.uz),pitch:-.015};
}
Y.LangrunCrossings={names,plans,emit,fit,approach,height,width,dressBanks,bankMargin};
})(YY);
