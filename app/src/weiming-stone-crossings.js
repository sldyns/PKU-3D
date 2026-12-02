/* PKU Alumni 2015 no. 59, photos 12, 13 and 18 establish the deck-side forms.
 * The shore-facing photos in 燕园二十四桥录 (2017-05-15) show the openings.
 * The PKU News 2026-11-24 south-shore photograph confirms Erfen's elevation.
 * All dimensions are visual fits within the mapped crossing, in metres. */
(function(Y){
'use strict';
const designs=[
 {id:146,length:5.5,inset:.110,guardHalf:.14,rail:'#b4afa1',body:'#928b79'},
 {id:276,length:9.0,inset:.155,guardHalf:.175,rail:'#c4bfb0',body:'#a6a08f'},
 {id:440,length:12.8,inset:.145,guardHalf:.175,rail:'#aea698',body:'#978d7e'}
];
const water=-.63;
function site(design,height){
 const f=Y.WaterCrossingContact.frame(design.id);
 const middle=f.L/2,half=Math.min(middle-.1,design.length/2);
 return {...f,middle,start:middle-half,end:middle+half,
  level:t=>Y.WaterCrossingContact.deckHeight(f.id,t,height),ground:height,
  railAxis:f.width/2-design.inset};
}
// Rings start at the bottom left when looking back down the bridge axis.
function sweep(g,rings){
 for(let k=1;k<rings.length;k++)for(let i=0;i<rings[k].length;i++){
  const j=(i+1)%rings[k].length,a=rings[k-1],b=rings[k];
  g.quad(a[i],b[i],b[j],a[j]);
 }
 for(let i=2;i<rings[0].length;i++){
  const a=rings[0],b=rings[rings.length-1];
  g.tri(a[0],a[i-1],a[i]);g.tri(b[0],b[i],b[i-1]);
 }
}
function stations(a,b,spacing){
 const count=Math.max(1,Math.ceil((b-a)/spacing));
 return Array.from({length:count+1},(_,i)=>a+(b-a)*i/count);
}
// Slight arrises on the dressed lintels and panels catch a separate highlight.
function rail(g,p,ts,s,width,low,high){
 const rings=ts.map((t,i)=>{
  const a=low(i),b=high(i),r=Math.min(.019,(b-a)*.22,width*.19),w=width/2;
  return [[-w+r,a],[w-r,a],[w,a+r],[w,b-r],[w-r,b],[-w+r,b],[-w,b-r],[-w,a+r]]
   .map(([offset,y])=>p.point(t,s+offset,p.level(t)+y));
 });
 sweep(g,rings);
}
function band(g,p,a,b,s,width,low,high){
 rail(g,p,[a,...p.knots.filter(t=>t>a+.001&&t<b-.001),b],s,width,()=>low,()=>high);
}
function post(g,p,t,s,width,height){
 const ring=(y,w)=>[[-w,-w],[w,-w],[w,w],[-w,w]].map(([dt,ds])=>p.point(t+dt,s+ds,p.level(t)+y));
 const w=width/2,sections=[ring(-.035,w),ring(height-.035,w),ring(height,w-.022)];
 for(let k=1;k<sections.length;k++)for(let i=0;i<4;i++){
  const j=(i+1)%4;g.quad(sections[k-1][i],sections[k][i],sections[k][j],sections[k-1][j]);
 }
 const top=sections.at(-1);g.quad(...top.slice().reverse());
}
// A turned finial is a continuous stone profile including the neck. The Hudong
// caps have several scalloped tiers, while the Erfen caps have a single bulb.
function turned(g,p,t,s,profile,segments,petals=0){
 const y0=p.level(t);
 const rings=profile.map(([h,r,flute=0])=>Array.from({length:segments},(_,i)=>{
  const angle=i*2*Math.PI/segments,rad=r+flute*Math.cos(petals*angle);
  return p.point(t+Math.cos(angle)*rad,s+Math.sin(angle)*rad,y0+h);
 }));
 for(let k=1;k<rings.length;k++)for(let i=0;i<segments;i++){
  const j=(i+1)%segments;g.quad(rings[k-1][i],rings[k][i],rings[k][j],rings[k-1][j]);
 }
 const last=rings.at(-1);
 for(let i=2;i<segments;i++)g.tri(last[0],last[i],last[i-1]);
}
// The drum terminals project from the rising scroll-like cheek of each end.
function cheek(g,p,side,end,length,height){
 const direction=end===p.start?1:-1,s=side*p.railAxis;
 const outline=[[0,.20],[.15,.22],[.23,.35],[.30,.40],[.36,.36],[.46,.59],
  [.56,.68],[.67,.63],[.76,.83],[.85,.91],[1,1]];
 const ordered=direction===1?outline:outline.slice().reverse();
 const ts=ordered.map(([u])=>end+direction*u*length);
 rail(g,p,ts,s,.22,()=>.045,i=>height*ordered[i][1]+.06);
 const t=end+direction*.79*length,y=p.level(t)+height*.49+.06;
 const radius=Math.min(.21,height*.35);
 for(const face of [-1,1]){
  const rings=[[1,0],[.99,.014],[.90,.026],[.82,.016]].map(([r,d])=>
   Array.from({length:18},(_,i)=>{const angle=2*Math.PI*i/18;
    return p.point(t+radius*r*Math.cos(angle),s+face*(.109+d),y+radius*r*Math.sin(angle));}));
  for(let k=1;k<rings.length;k++)for(let i=0;i<18;i++){
   const j=(i+1)%18,q=[rings[k-1][i],rings[k-1][j],rings[k][j],rings[k][i]];
   g.quad(...(face>0?q:q.reverse()));
  }
 }
}
function naiHe(g,p,s,side){
 const span=p.end-p.start,shoulder=span*.24,a=p.start+shoulder,b=p.end-shoulder;
 for(const end of [p.start,p.end])cheek(g,p,side,end,shoulder,.56);
 // A single broad, nearly solid panel bears on small square feet at the joints.
 for(const t of [a+.12,b-.12])band(g,p,t-.14,t+.14,s,.235,.045,.135);
 band(g,p,a,b,s,.22,.12,.65);
 band(g,p,a+.08,b-.08,s,.24,.60,.68);
}
const erfenCap=[[.95,.15],[.99,.173],[1.03,.13],[1.07,.12],[1.115,.157],[1.18,.166],
 [1.235,.132],[1.27,.083],[1.315,.045],[1.33,.014]];
const erfenBaluster=[[.37,.113],[.425,.105],[.46,.068],[.49,.074],[.535,.104],
 [.57,.102],[.602,.069],[.642,.051],[.66,.078]];
const hudongCap=[[.79,.14],[.82,.17],[.86,.161,.009],[.90,.119],
 [.94,.154,.013],[.98,.155,.012],[1.015,.118],[1.055,.157,.012],
 [1.09,.153,.013],[1.125,.118],[1.162,.155,.012],[1.20,.148],[1.24,.105],[1.25,.082]];
function balustrade(g,p,s,side){
 const erfen=p.id===276,ends=erfen?1.44:.77,bays=erfen?3:6;
 const posts=stations(p.start+ends,p.end-ends,(p.end-p.start-2*ends)/bays+1e-6);
 for(const end of [p.start,p.end])cheek(g,p,side,end,ends,erfen?.87:.73);
 for(const t of posts){
  post(g,p,t,s,erfen?.34:.28,erfen?.965:.805);
  turned(g,p,t,s,erfen?erfenCap:hudongCap,erfen?12:16,erfen?0:8);
 }
 for(let i=1;i<posts.length;i++){
  const a=posts[i-1]+(erfen?.166:.136),b=posts[i]-(erfen?.166:.136);
  band(g,p,a,b,s,erfen?.196:.15,.06,erfen?.385:.285);
  band(g,p,a,b,s,erfen?.206:.157,erfen?.646:.525,erfen?.76:.65);
  if(erfen)for(const step of [1,2,3])turned(g,p,a+(b-a)*step/4,s,erfenBaluster,8);
 }
}
function rails(p){
 const g=new Y.Geo.Geometry();
 for(const side of [-1,1]){
  const s=side*p.railAxis;
  band(g,p,p.start,p.end,s,.265,-.035,.085);
  if(p.id===146)naiHe(g,p,s,side);else balustrade(g,p,s,side);
 }
 if(p.id===276)archRing(g,p);
 return g;
}
function masonry(p){
 const g=new Y.Geo.Geometry(),mid=p.middle;
 const crown=p.level(mid)-(p.id===440?.36:p.id===276?.27:.25);
 const spring=Math.min(water-.055,crown-.26),rise=crown-spring;
 const radius=p.id===146?.87:p.id===276?rise:Math.min(1.68,rise*.84);
 // Circular intrados at Erfen. At Hudong two arcs with separated centres
 // meet on the crown line. Leave a full transverse, unobstructed opening.
 const offset=p.id===440?(rise*rise-radius*radius)/(2*radius):0;
 const arcRadius=radius+offset,theta=Math.acos(offset/arcRadius);
 const arch=[];
 if(p.id===146)arch.push([mid-radius,crown],[mid+radius,crown]);
 else{
  for(const side of [-1,1])for(let j=0;j<=12;j++){
   const step=side<0?j:12-j;if(side>0&&step===12)continue;
   const a=theta*step/12;
   arch.push([mid+side*(arcRadius*Math.cos(a)-offset),spring+arcRadius*Math.sin(a)]);
  }
 }
 const footing=t=>{
  const [x,,z]=p.point(t,0,0);return Math.min(p.ground(x,z)-.12,water-.30);
 };
 const lo=mid-radius,hi=mid+radius;
 const face=(t,bottom)=>{
  const y=p.level(t)-.068,half=p.widthAt(t)/2;
  return [p.point(t,-half,bottom),p.point(t,half,bottom),p.point(t,half,y),p.point(t,-half,y)];
 };
 // Independent end blocks form the jamb faces. The arch barrel below the
 // spandrels connects the two shore elevations, including at oblique views.
 const ends=[[0,lo],[hi,p.L]];
 for(const [a,b] of ends){
  const cuts=[...stations(a,b,.55),...p.knots.filter(t=>t>a+.001&&t<b-.001)].sort((x,y)=>x-y);
  sweep(g,cuts.filter((t,i)=>!i||t-cuts[i-1]>.0001).map(t=>face(t,footing(t))));
 }
 // Only the barrel and the side faces belong here; its end faces would lie
 // inside the already closed abutments. Top face is covered by deck paving.
 for(let k=1;k<arch.length;k++){
  const a=face(...arch[k-1]),b=face(...arch[k]);
  g.quad(a[0],b[0],b[1],a[1]);
  g.quad(a[1],b[1],b[2],a[2]);g.quad(a[3],b[3],b[0],a[0]);
 }
 // Actual visible block joints are confined to the bridge body. The mapped
 // road extends into the approaches beyond the photographed stonework.
 const across=[...stations(p.start,lo,.60),...arch.slice(1,-1).map(([t])=>t),...stations(hi,p.end,.60)];
 const intrados=t=>{
  if(t<=lo||t>=hi)return footing(t);
  if(p.id===146)return crown;
  return spring+Math.sqrt(Math.max(0,arcRadius**2-(Math.abs(t-mid)+offset)**2));
 };
 for(const side of [-1,1]){

  // Short bevels interrupt the planar cheek at staggered head and bed
  // joints. Only the edges enter the light; the stone field stays continuous.
  function joint(a,b,ya,yb,vertical=false){
   const delta=.012,point=(t,y,k)=>p.point(t,side*(p.widthAt(t)/2+.006+k),y);
   const ends=[[a,ya],[b,yb]],near=ends.map(([t,y])=>point(t,y,0));
   const rim=ends.map(([t,y])=>vertical?point(t+delta,y,.012):point(t,y+delta,.012));
   const far=ends.map(([t,y])=>vertical?point(t+delta*2,y,0):point(t,y+delta*2,0));
   for(const [lower,upper] of [[near,rim],[rim,far]]){
    const quad=[lower[0],lower[1],upper[1],upper[0]];
    g.quad(...((side>0)!==vertical?quad:quad.reverse()));
   }
  }
  const course=p.id===146?.34:.39,block=p.id===146?.86:1.10;
  for(let row=0;water-.08+row*course<p.level(mid)-.15;row++){
   const y=water-.08+row*course;
   for(let i=1;i<across.length;i++){
    const a=across[i-1],b=across[i];
    if(Math.min(p.level(a),p.level(b))-.18<y||Math.max(intrados(a),intrados(b),intrados((a+b)/2))+.15>y)continue;
    joint(a,b,y,y);
   }
   for(let t=p.start+block*(row%2?.78:.30);t<p.end-.1;t+=block){
    const low=Math.max(intrados(t)+.15,y+.024),high=Math.min(y+course,p.level(t)-.16);
    if(high-low>.05)joint(t,t,low,high,true);
   }
  }
 }
 for(const side of [-1,1])band(g,p,p.start,p.end,side*p.width/2,.105,-.16,-.055);
 return g;
}
function archRing(g,p){
 const mid=p.middle,crown=p.level(mid)-.27,spring=Math.min(water-.055,crown-.26);
 const radius=crown-spring,half=p.width/2;
 // The south bridge's lighter arch ring and the stone belt at the edge of
 // each slab are visible in the side photographs. Keep the throat open.
 for(const side of [-1,1]){
  const count=13,outer=radius+.145,flank=side*(half+.025);
  for(let i=0;i<count;i++){
   const a=Math.PI*i/count+.003,b=Math.PI*(i+1)/count-.003;
   const point=(angle,r,depth)=>p.point(mid-r*Math.cos(angle),flank+side*depth,spring+r*Math.sin(angle));
   const q=[point(a,radius+.004,0),point(b,radius+.004,0),point(b,outer,0),point(a,outer,0)];
   g.quad(...(side>0?q:q.reverse()));
   const edge=[point(a,outer,0),point(b,outer,0),point(b,outer,-.026),point(a,outer,-.026)];
   g.quad(...(side>0?edge:edge.reverse()));
  }
 }
}
function emit(engine,height){
 for(const d of designs){
  const p=site(d,height);
  for(const [part,mesh,color] of [['rail',rails(p),d.rail],['masonry',masonry(p),d.body]])
   engine.add('weiming-stone-'+d.id+'-'+part,mesh,Y.M.identity(),color,[24,d.id,0,0]);
 }
}
function footprints(){
 const items=[];
 for(const d of designs){
  const p=site(d,()=>0);
  for(const side of [-1,1]){
   const s=side*p.railAxis,w=d.guardHalf;
   const ring=[[p.start,s-w],[p.end,s-w],[p.end,s+w],[p.start,s+w],[p.start,s-w]]
    .map(([t,l])=>{const [x,,z]=p.point(t,l,0);return [x,z];});
   items.push({id:p.id,geometry:{type:'Polygon',coordinates:[ring]}});
  }
 }
 return items;
}
Y.WeimingStoneCrossings={emit,footprints};
})(YY);
