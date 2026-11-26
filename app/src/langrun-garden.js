/* The southeast entrance to Langrun Garden. Distances are in campus metres. */
(function(Y){'use strict';
const road=Y.CAMPUS.features.find(f=>f.properties.pickId===472);
const [south,island]=road.geometry.coordinates;
const length=Math.hypot(island[0]-south[0],island[1]-south[1]);
const axis=[(island[0]-south[0])/length,(island[1]-south[1])/length],right=[-axis[1],axis[0]];
const yaw=Math.atan2(-axis[0],-axis[1]),G=Y.Geo,M=Y.M;
const topKey='water3-bridge309-top-472',shellKey='water3-bridge309-shell-472';
const railKey='langrun-bridge-balustrades',jointKey='langrun-bridge-paving-joints';
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
function world(t,s=0){return [south[0]+axis[0]*t+right[0]*s,south[1]+axis[1]*t+right[1]*s];}
function local(x,z){const dx=x-south[0],dz=z-south[1];return [dx*axis[0]+dz*axis[1],dx*right[0]+dz*right[1]];}
// The centre of the photographic stone looks back along the bridge from the
// shoulder between the two roads. Its buried foot is attached to the local TIN.
const marker=world(length+7.6,-.82);
const spanStart=5.7,spanEnd=length-4.1;
const knots=[0,...Array.from({length:8},(_,i)=>(i+1)*spanStart/8),spanEnd,
 ...Array.from({length:8},(_,i)=>spanEnd+(length-spanEnd)*(i+1)/8)];
function width(t){return road.properties.width/2+.71*smooth(Math.min(t/4.3,(length-t)/3.6));}
function grade(t,s,ground){
 const end=t<length/2?0:length;
 const entry=world(end,Math.max(-road.properties.width/2,Math.min(road.properties.width/2,s)));
 const bank=.12+ground(...entry),weight=smooth(t<spanStart?t/spanStart:t>spanEnd?(length-t)/(length-spanEnd):1);
 // The flat stone span and its freeboard are a proportional fit. Approaches
 // join the actual independently graded road edges, including crossfall.
 return bank+(1.28-bank)*weight;
}
function deckLevel(t,s,ground){
 if(t<=0||t>=length)return grade(Math.max(0,Math.min(length,t)),s,ground);
 let i=1;while(t>knots[i])i++;
 const a=knots[i-1],b=knots[i],f=(t-a)/(b-a);
 return grade(a,s,ground)*(1-f)+grade(b,s,ground)*f;
}
function point(t,s,y){const [x,z]=world(t,s);return [x,y,z];}
function surface(key,ground){
 if(key!==topKey&&key!==shellKey)return null;
 const mesh=new G.Geometry(),shell=key===shellKey;
 const node=(t,f,offset)=>{const s=width(t)*f;return point(t,s,grade(t,s,ground)+offset);};
 for(let i=1;i<knots.length;i++){
  const a=knots[i-1],b=knots[i];
  for(let j=0;j<4;j++){
   const s=-1+j/2,v=s+.5;
   if(shell)mesh.quad(node(a,s,-.22),node(b,s,-.22),node(b,v,-.22),node(a,v,-.22));
   else mesh.quad(node(a,s,0),node(a,v,0),node(b,v,0),node(b,s,0));
   if(shell&&(i===1||i===knots.length-1)){
    const t=i===1?a:b,ends=[node(t,s,0),node(t,v,0),node(t,v,-.22),node(t,s,-.22)];
    mesh.quad(...(i===1?ends:ends.reverse()));
   }
  }
  if(shell)for(const s of [-1,1]){
   const edge=[node(a,s,0),node(a,s,-.22),node(b,s,-.22),node(b,s,0)];
   mesh.quad(...(s<0?edge:edge.reverse()));
  }
 }
 return {v:new Float32Array(mesh.v)};
}
function ownsRoute(x,z){
 if(x<48||x>66||z< -502||z> -473)return false;
 const [t,s]=local(x,z);
 return t>=-.0002&&t<=length+.0002&&Math.abs(s)<=road.properties.width/2+.002;
}
function atDeck(x,z,ground){const [t,s]=local(x,z);return deckLevel(t,s,ground);}
function railAndJoints(engine){
 const rail=new G.Geometry(),joints=new G.Geometry();
 // Local x is distance along the bridge, z is distance to its right.
 // Positive-y faces keep their winding when expressed in the campus frame.
 function prism(g,t0,t1,s0,s1,y0,y1){
  const q=(t,s,y)=>point(t,s,y);
  const a=q(t0,s0,y0),b=q(t1,s0,y0),c=q(t1,s1,y0),d=q(t0,s1,y0),
        e=q(t0,s0,y1),f=q(t1,s0,y1),h=q(t1,s1,y1),j=q(t0,s1,y1);
  g.quad(e,j,h,f);g.quad(a,b,c,d);
  g.quad(e,f,b,a);g.quad(f,h,c,b);g.quad(h,j,d,c);g.quad(j,e,a,d);
 }
 const start=3.98,end=length-3.72,bays=8;
 for(const side of [-1,1]){
  const s=side*2.50;
  for(let i=0;i<=bays;i++){
   const t=start+(end-start)*i/bays;
   prism(rail,t-.155,t+.155,s-.152,s+.152,-.035,.91);
   prism(rail,t-.169,t+.169,s-.165,s+.165,.856,.913);
   prism(rail,t-.135,t+.135,s-.130,s+.130,.912,1.015);
   const lower=[point(t-.135,s-.13,1.015),point(t+.135,s-.13,1.015),point(t+.135,s+.13,1.015),point(t-.135,s+.13,1.015)];
   const upper=[point(t-.085,s-.082,1.09),point(t+.085,s-.082,1.09),point(t+.085,s+.082,1.09),point(t-.085,s+.082,1.09)];
   for(let k=0;k<4;k++)rail.quad(upper[k],upper[(k+1)%4],lower[(k+1)%4],lower[k]);
   rail.quad(...upper.reverse());
   if(i===bays)continue;
   const a=t+.14,b=t+(end-start)/bays-.14;
   prism(rail,a,b,s-.094,s+.094,-.028,.405);
   prism(rail,a,b,s-.107,s+.107,.387,.458);
   prism(rail,a,b,s-.099,s+.099,.661,.757);
   prism(rail,(a+b)/2-.043,(a+b)/2+.043,s-.074,s+.074,.45,.669);
  }
 }
 // Fine transverse beds and staggered longitudinal joints follow each actual
 // slab. They share one material batch. The strip has no collision volume.
 const t0=spanStart,t1=spanEnd,n=9;
 for(let i=0;i<=n;i++){
  const t=t0+(t1-t0)*i/n,s=2.345;
  joints.quad(point(t-.008,-s,.0040),point(t-.008,s,.0040),point(t+.008,s,.0040),point(t+.008,-s,.0040));
  if(i===n)continue;
  const next=t0+(t1-t0)*(i+1)/n;
  for(const v of (i%2?[-1.52,0,1.52]:[-.78,.78])){
   joints.quad(point(t+.008,v-.007,.0040),point(t+.008,v+.007,.0040),point(next-.008,v+.007,.0040),point(next-.008,v-.007,.0040));
  }
 }
 engine.add(railKey,rail,M.identity(),'#c8c4b7',[24,472,0,0]);
 engine.add(jointKey,joints,M.identity(),'#8c8981',[24,472,0,0]);
}
function bridgeDetail(key,mesh,ground){
 if(key!==railKey&&key!==jointKey)return null;
 const v=new Float32Array(mesh.v);
 for(let i=0;i<v.length;i+=24){
  for(const k of [i,i+8,i+16])v[k+1]+=atDeck(v[k],v[k+2],ground);
  const pts=[i,i+8,i+16].map(k=>Array.from(v.subarray(k,k+3)));
  const n=M.norm(M.cross(M.sub(pts[1],pts[0]),M.sub(pts[2],pts[0])));
  for(const k of [i,i+8,i+16])v.set(n,k+3);
 }
 return {v};
}
// The front is sculpted in the plane of the heritage inventory photograph.
// Its broken brow, recessed left side and projecting foot are continuous with
// the rear. The photo supplies a silhouette; depth and buried rock are fitted.
function markerStone(){
 const shell=new G.Geometry(),ink=new G.Geometry(),faces=[];
 const outline=[
  [-.38,-1.02,1.05,-.59],[-.12,-1.10,1.08,-.69],[.12,-1.12,1.08,-.70],
  [.33,-1.10,1.05,-.67],[.56,-1.04,.99,-.62],[.80,-1.08,1.0,-.70],
  [1.02,-1.04,1.015,-.63],[1.24,-.99,.98,-.68],[1.46,-.97,.97,-.65],
  [1.65,-.97,.94,-.61],[1.78,-1.06,.92,-.53],[1.90,-1.16,.88,-.56],
  [2.04,-1.18,.84,-.65],[2.24,-1.13,.80,-.68],[2.42,-1.18,.73,-.60],
  [2.59,-1.03,.65,-.48],[2.70,-.75,.38,-.38],[2.76,-.50,.19,-.27]
 ];
 const gaussian=x=>Math.exp(-(x*x));
 function relief(x,y){
  const seam=y-(1.77+.27*x+.13*Math.sin(3.4*x+.7));
  const lip=gaussian((x+.50)/.68)*(.22*gaussian((seam-.125)/.15)-.29*gaussian((seam+.065)/.105));
  const foot=gaussian((x-.42)/.38)*.27*smooth((.79-y+.18*x)/.6);
  const cleft=.17*gaussian((x-(.01+.29*y-.15*Math.sin(y*4)))/.115)*smooth((1.22-y)/.67);
  const ribs=.072*Math.sin(6.7*x-3.2*y+.75*Math.sin(4.3*y))+.043*Math.sin(9.8*y+2.9*x)
           +.036*Math.sin(16.7*x+9.3*y)*Math.sin(5.9*y-7.4*x);
  return .51+.072*x-.061*(y-1.15)+lip+foot-cleft+ribs;
 }
 const columns=16,rows=[],rings=[],frontFaces=[];
 function addFront(a,b,c){
  const normal=M.cross(M.sub(b.p,a.p),M.sub(c.p,a.p));
  for(const v of [a,b,c])v.n=M.add(v.n,normal);
  const p=[a.p,b.p,c.p];
  frontFaces.push({vertices:[a,b,c],normal:M.norm(normal)});
  faces.push({p,minX:Math.min(...p.map(q=>q[0])),maxX:Math.max(...p.map(q=>q[0])),
   minY:Math.min(...p.map(q=>q[1])),maxY:Math.max(...p.map(q=>q[1]))});
 }
 for(const [i,[h,left,rightEdge,back]] of outline.entries()){
  const row=Array.from({length:columns+1},(_,j)=>{
   const u=j/columns,envelope=Math.sin(Math.PI*u);
   const x=left+(rightEdge-left)*u+.026*envelope*Math.sin(j*2.4+i*1.07);
   const y=h+.105*x+.040*Math.sin(3.2*x+h*.75)+envelope*.021*Math.sin(j*1.9+i*1.81);
   const shoulder=.12*(1-envelope)**3,point=[x,y,relief(x,y)-shoulder];
   return {p:point,n:[0,0,0]};
  });
  rows.push(row);
  const side=(u,d,dh)=>[left+(rightEdge-left)*u,h+.105*(left+(rightEdge-left)*u)+dh,d];
  const L=row[0].p,k=Math.sin(i*.91);
  const ring=[...row.map(v=>v.p),side(1.023,.16+.08*k,-.012),side(.982,-.18+.04*k,.04),
   side(.86,back+.07,.06),side(.63,back-.035*k,.035),side(.40,back-.11,.084),
   side(.14,back+.035*k,.07),side(-.025,-.25-.06*k,-.018),side(-.035,(L[2]-.12)*.57,.012)];
  rings.push(ring);
  if(i===0)continue;
  const prev=rows[i-1],old=rings[i-1];
  for(let j=0;j<columns;j++){
   if((j+i)%2){addFront(prev[j],prev[j+1],row[j]);addFront(prev[j+1],row[j+1],row[j]);}
   else{addFront(prev[j],prev[j+1],row[j+1]);addFront(prev[j],row[j+1],row[j]);}
  }
  for(let k=columns;k<ring.length;k++){
   const next=(k+1)%ring.length;shell.quad(old[k],old[next],ring[next],ring[k]);
  }
 }
 for(const {vertices,normal} of frontFaces){
  shell.tri(...vertices.map(v=>v.p),undefined,vertices.map(v=>M.norm(M.lerp(M.norm(v.n),normal,.29))));
 }
 const cap=rings.at(-1),sole=rings[0],top=[-.19,2.83,-.04],bottom=[-.1,-.53,-.07];
 for(let j=0;j<cap.length;j++){
  const k=(j+1)%cap.length;shell.tri(cap[j],cap[k],top);shell.tri(sole[k],sole[j],bottom);
 }
 // Clip the trace to the rock facets. Even a long calligraphic stroke follows
 // every local change of slope without bridging a recess or sinking into it.
 function cross(a,b,p){return (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);}
 function clip(poly,a,b){
  const out=[];let prev=poly.at(-1),d0=cross(a,b,prev);
  for(const p of poly){
   const d1=cross(a,b,p);
   if((d0<0)!==(d1<0)){const t=d0/(d0-d1);out.push([prev[0]+t*(p[0]-prev[0]),prev[1]+t*(p[1]-prev[1])]);}
   if(d1>=0)out.push(p);
   prev=p;d0=d1;
  }
  return out;
 }
 const stroke=Y.LangrunNameStrokes;
 if(stroke){
  const points=[];
  for(let i=0;i<stroke.points.length;i+=2)points.push([(stroke.points[i]-445)*.0089,(315-stroke.points[i+1])*.0076+.105]);
  for(let i=0;i<stroke.triangles.length;i+=3){
   const source=stroke.triangles.slice(i,i+3).map(k=>points[k]);
   const xs=source.map(p=>p[0]),ys=source.map(p=>p[1]),l=Math.min(...xs),r=Math.max(...xs),b=Math.min(...ys),t=Math.max(...ys);
   for(const f of faces){
    if(l>f.maxX||r<f.minX||b>f.maxY||t<f.minY)continue;
    const [A,B,C]=f.p,area=cross(A,B,C);let poly=clip(source,A,B);
    if(poly.length>=3)poly=clip(poly,B,C);
    if(poly.length>=3)poly=clip(poly,C,A);
    if(poly.length<3)continue;
    const q=poly.map(p=>[p[0],p[1],(cross(B,C,p)*A[2]+cross(C,A,p)*B[2]+cross(A,B,p)*C[2])/area+.0028]);
    for(let j=1;j<q.length-1;j++)if(cross(q[0],q[j],q[j+1])>1e-11)ink.tri(q[0],q[j],q[j+1]);
   }
  }
 }
 return {shell,ink};
}
// Folded broad leaves form overlapping sprays on the low shrubs around the
// stone. Reuse one mesh for the planted groups and retain their exposed stems.
function broadSprays(){
 const g=new G.Geometry(),r=M.rng(84221);
 g.sprayTips=[];
 for(let i=0;i<76;i++){
  const a=i*2.39996+.47*r(),v=(i+r())/76,ring=Math.sqrt(1-(1.45*v-.63)**2);
  const arm=(.42+.14*r())*ring;
  const end=[arm*Math.cos(a),.33+v*.71,arm*Math.sin(a)];
  const direction=[Math.cos(a),.12+.30*r(),Math.sin(a)],across=[-Math.sin(a),0,Math.cos(a)];
  if(i%2===0&&v>.35)g.sprayTips.push(M.add(end,M.mul(direction,.20)));
  for(let j=0;j<13;j++){
   const sign=j%2?1:-1,station=(j+.4*r())/13;
   const base=M.add(M.add(end,M.mul(direction,station*.22)),M.mul(across,(r()-.5)*.026));
   const axis=M.norm(M.add(M.mul(direction,.13+.79*station),M.mul(across,sign*(.68-.33*station))));
   const lateral=M.norm(M.cross(axis,[0,1,0])),length=.066+r()*.048,half=.020+r()*.011;
   const mid=M.add(base,M.mul(axis,length*.48)),tip=M.add(M.add(base,M.mul(axis,length)),[0,(r()-.45)*.039,0]);
   const l=M.add(mid,M.mul(lateral,half)),h=M.add(mid,[0,.004+.005*r(),0]),q=M.add(mid,M.mul(lateral,-half));
   for(const [A,B] of [[base,l],[l,tip],[tip,q],[q,base]])g.tri(A,B,h);
  }
 }
 return g;
}
function plantShoulder(engine,clusters,rocks,sprays=broadSprays()){
 const random=M.rng(842472),litter=['#726447','#897750','#806e4d'];
 const wood=['#665749','#5f5948','#6a6453'],leaf=['#737947','#71844e','#778449','#626e41'];
 // Low scrub hugs both sides of the exposed stone. Keep the fork and the
 // front of the inscription open, as seen looking north from the bridge.
 const beds=[[5.5,-3.6],[6.5,-4.3],[6.6,-3.25],[7.9,-4.5],[8.2,-3.06],[9.2,-4.3],[10.0,-3.10],
  [10.7,-4.7],[11.6,-3.55],[12.7,-5.05],[13.9,-3.7],[10.35,-1.35],[12.3,-1.75],[13.1,-.1],
  [9.5,1.25],[10.5,2.45],[11.4,1.3],[12.1,3.3],[13.2,2.0],[14.6,2.95],[15.3,1.4],[15.6,-2.1]];
 for(const [t,s] of beds){
  const variant=Math.floor(random()*clusters.length),g=clusters[variant],[x,z]=world(length+t,s);
  const size=.96+.90*random(),height=.68+.85*random(),m=M.transform([x,.10,z],[size,height,size],random()*Math.PI*2);
  engine.add('site-island-shore-twigs-'+variant,g.wood,m,wood[variant],[6,842,0,0]);
  engine.add('site-island-shore-leaves-'+variant,g.leaves,m,leaf[Math.floor(leaf.length*random())],[45,842,0,0],[2,-2,1,1]);
  engine.add('langrun-shoulder-broad-leaves',sprays,m,leaf[variant],[45,842,0,0],[2,-2,1,1]);
  const scatter=(s+.61)*.78-.61,along=(t-8.8)*.63+8.8;
  if(Math.hypot((along-8.8)/3.7,(scatter+.61)/2.35)<.91){
   const [xx,zz]=world(length+along,scatter);
   engine.add('site-island-litter-'+variant,g.litter,M.transform([xx,.161,zz],[size,.7,size],random()*6),litter[variant],[3,842,0,0],[0,-8,1,1]);
  }
 }
 const outcrops=[[5.43,-1.42,1.05,.49,.74,.25],[6.3,-2.15,1.28,.68,1.04,1.6],
  [7.85,-2.60,1.32,.93,1.08,2.3],[6.69,.78,.85,.54,.78,2.5],[8.68,1.2,1.16,.63,1.29,-.43],
  [9.38,-1.84,1.36,.71,.93,.29],[9.9,-.18,1.49,.58,1.29,.62]];
 for(const [i,[t,s,a,b,c,angle]] of outcrops.entries()){
  const [x,z]=world(length+t,s),n=i%rocks.length;
  engine.add('langrun-shoulder-ledge-'+n,rocks[n],M.transform([x,.055,z],[a,b,c],angle),
   ['#918b73','#a09880','#8b8773'][n],[22,842,0,0],[0,-22,1,1]);
 }
 const soil=new G.Geometry(),n=22,center=length+8.8;
 const pos=(a,r)=>{const reach=(1+.08*Math.sin(3*a+.5)+.06*Math.cos(5*a))*r;
  return point(center+4.18*reach*Math.cos(a),-.61+2.76*reach*Math.sin(a),.153);};
 for(let i=0;i<n;i++){
  const a=2*Math.PI*i/n,b=2*Math.PI*(i+1)/n,O=pos(a,0),A=pos(a,.75),B=pos(b,.75),C=pos(a,1),D=pos(b,1);
  soil.tri(O,B,A,[[1,0],[.89,0],[.89,0]]);soil.tri(A,B,C,[[.89,0],[.89,0],[0,0]]);soil.tri(C,B,D,[[0,0],[.89,0],[0,0]]);
 }
 engine.add('site-verge-langrun-soil',soil,M.identity(),'#a5b68d',[0,842,0,0],[0,-16,1,1]);
}
function emit(engine){
 railAndJoints(engine);
 const matrix=M.transform([marker[0],-.57,marker[1]],[1,1,1],yaw),{shell,ink}=markerStone();
 engine.add('langrun-name-rock',shell,matrix,'#a39b83',[22,842,0,0],[0,-22,1,1]);
 if(ink.v.length)engine.add('langrun-name-pigment',ink,matrix,'#97433b',[38,842,0,0]);
}
function approach(close){
 const p=world(close?length+2.95:3.6,close?.17:-.32);
 return {p,yaw:Math.atan2(marker[0]-p[0],p[1]-marker[1]),pitch:close?.092:.043};
}
Y.LangrunGarden={emit,plantShoulder,broadSprays,approach,surface,bridgeDetail,ownsRoute,atDeck,topKey,shellKey,railKey,jointKey};
})(YY);
