/* PKU's published 15 × 4 m three-arched Alumni Bridge. The road reference
 * also includes both bank approaches. Keep its endpoints and fitted levels. */
(function(Y){'use strict';
const M=Y.M,G=Y.Geo,stem='alumnibridge1131-',shared=new Set(['box','sphereSmooth','cyl8_1']);
const body=key=>key.startsWith(stem)&&/^(arch-|pier-|rail-|deck$|slope-)/.test(key.slice(stem.length));
const halfSpan=7.5,halfWidth=2.24,railZ=2.06,oldHalfWidth=4.275,axial=halfSpan/(10.05+.49);
const road=Y.CAMPUS.features.find(f=>f.properties.pickId===251);
const a=road.geometry.coordinates[0],b=road.geometry.coordinates.at(-1),angle=-Math.atan2(b[1]-a[1],b[0]-a[0]);
const root=M.transform([(a[0]+b[0])/2,.1,(a[1]+b[1])/2],[1,1,1],angle),inverse=M.inverse(root);
// These are the existing road heights relative to the model's 0.10 m origin.
const top=x=>1.23-1.21*Math.max(0,Math.min(1,(Math.abs(x)-6.7)/4.55));
const width=x=>halfWidth+.48*Math.max(0,Math.min(1,(Math.abs(x)-halfSpan)/(11.25-halfSpan)));
function solid(g,lo,hi,z0,z1,bottom,upper){
 const p=(x,z,y)=>[x,top(x)+y,z];
 const a=p(lo,z0,bottom),b=p(hi,z0,bottom),c=p(hi,z1,bottom),d=p(lo,z1,bottom);
 const A=p(lo,z0,upper),B=p(hi,z0,upper),C=p(hi,z1,upper),D=p(lo,z1,upper);
 g.quad(A,D,C,B);g.quad(a,b,c,d);g.quad(a,A,B,b);g.quad(d,c,C,D);g.quad(a,d,D,A);g.quad(b,B,C,c);
}
function fitBody(key,rows,geometry){
 if(!body(key)||rows.length!==28||rows[21]!==1131)return null;
 const g=new G.Geometry(),src=geometry.v,deck=key===stem+'deck'||key.startsWith(stem+'slope-');
 if(key.startsWith(stem+'rail-')){
  // Sixteen old sloping rail bars become the two courses of the four low
  // approach curbs. The photographed uprights end above the outer arch piers.
  const xs=[],zs=[];for(let i=0;i<src.length;i+=8){xs.push(src[i]);zs.push(src[i+2]);}
  const mid=(Math.min(...xs)+Math.max(...xs))/2,side=Math.sign(zs[0]),sign=Math.sign(mid);
  const far=Math.abs(mid)>8,upper=rows[23]>.875,lo=far?9.375:7.5,hi=far?11.25:9.375;
  const x0=sign>0?lo:-hi,x1=sign>0?hi:-lo,h0=upper?.085:.002,h1=upper?.14:.085;
  const z=(x,outer)=>side*(width(x)-(outer?.04:.22));
  const a=[x0,top(x0)+h0,z(x0,false)],b=[x1,top(x1)+h0,z(x1,false)],c=[x1,top(x1)+h0,z(x1,true)],d=[x0,top(x0)+h0,z(x0,true)];
  const A=a.map((v,i)=>v+(i===1?h1-h0:0)),B=b.map((v,i)=>v+(i===1?h1-h0:0)),C=c.map((v,i)=>v+(i===1?h1-h0:0)),D=d.map((v,i)=>v+(i===1?h1-h0:0));
  const quad=(...vs)=>g.quad(...(side>0?vs:vs.reverse()));
  quad(A,D,C,B);quad(a,b,c,d);quad(a,A,B,b);quad(d,c,C,D);quad(a,d,D,A);quad(b,B,C,c);
 }else{
  for(let i=0;i<src.length;i+=24){
   const points=[],uv=[],normals=[];let warped=false;
   for(let n=i;n<i+24;n+=8){
    const x=src[n],y=src[n+1],z=src[n+2],X=deck?x:x*axial,sz=width(X)/oldHalfWidth;
    const cap=!deck&&Math.abs(y-(top(x)-.22))<.002,Y=cap?top(X)-.22:y;
    points.push([X,Y,z*sz]);uv.push([src[n+6],src[n+7]]);normals.push(M.norm([src[n+3]/(deck?1:axial),src[n+4],src[n+5]/sz]));
    warped||=Math.abs(Y-y)>.0001||deck&&Math.abs(x)>halfSpan;
   }
   g.tri(...points,uv,warped?undefined:normals);
  }
 }
 return {geometry:g,data:rows,spatial:Y.Visibility.prepare(rows,g),count:1};
}
function fitShared(key,rows,spatial,geometry){
 if(!shared.has(key))return null;
 let kept=0,changed=0;
 for(let i=0;i<rows.length;i+=28){
  if(rows[i+21]!==1131){kept++;continue;}
  changed++;if(key==='cyl8_1'&&Math.abs(rows[i+23]-.54)<.001)kept++;
 }
 if(!changed)return null;
 const data=new Float32Array(kept*28),bounds=new Float32Array(kept*5),refit=[];
 // Keep the fine, segmented stone arch rings with the narrowed vaults; the
 // old globes, plain sticks and four projecting tubes are replaced by masonry.
 const scale=M.multiply(M.multiply(root,M.transform([0,0,0],[axial,1,halfWidth/oldHalfWidth],0)),inverse);
 for(let i=0,j=0;i<rows.length;i+=28){
  const old=rows.subarray(i,i+28),bridge=old[21]===1131;
  if(bridge&&!(key==='cyl8_1'&&Math.abs(old[23]-.54)<.001))continue;
  data.set(old,j*28);
  if(bridge){data.set(M.multiply(scale,old.subarray(0,16)),j*28);refit.push(j);}
  else if(spatial)bounds.set(spatial.subarray(i/28*5,i/28*5+5),j*5);
  j++;
 }
 if(!spatial)return {geometry,data,count:kept,spatial:Y.Visibility.prepare(data,geometry)};
 for(const j of refit)bounds.set(Y.Visibility.prepare(data.subarray(j*28,j*28+28),geometry),j*5);
 return {geometry,data,spatial:bounds,count:kept};
}
function turned(g,profile){
 const n=8,pt=(j,k)=>{const [height,rx,rz]=profile[j],t=2*Math.PI*k/n;return[rx*Math.cos(t),height,rz*Math.sin(t)];};
 for(let j=1;j<profile.length;j++)for(let k=0;k<n;k++)g.quad(pt(j-1,k),pt(j,k),pt(j,k+1),pt(j-1,k+1));
}
// A shallow scroll on both outward and inward faces of each square post head.
function scroll(g,face){
 const points=[[-.114,.933],[-.096,.961],[-.065,.986],[-.029,.991],[.004,.981],[.028,.959],[.032,.934],[.018,.916],[-.003,.916],[-.014,.926]];
 for(const flip of [-1,1]){
  let prior;
  for(let i=0;i<points.length;i++){
   const [u,h]=points[i],next=points[Math.min(points.length-1,i+1)],prev=points[Math.max(0,i-1)],dx=next[0]-prev[0],dy=next[1]-prev[1],n=Math.hypot(dx,dy);
   const half=.010*(1-.55*i/(points.length-1)),at=(offset,rise)=>[flip*(u-dy/n*offset),h+dx/n*offset,face*(.147+rise)];
   const row=[at(-half,0),at(0,.009),at(half,0)];
   if(prior)for(let k=0;k<2;k++)g.quad(prior[k],prior[k+1],row[k+1],row[k]);prior=row;
  }
 }
}
function crown(g){
 // Chamfered lower neck, rounded rectangular scroll block and stepped cap.
 const sections=[[.851,.133,.123],[.886,.151,.145],[.918,.166,.151],[.973,.163,.151],[1.017,.149,.137],[1.032,.136,.125],[1.052,.130,.118]];
 const ring=([h,w,d])=>[[-w+.028,-d],[w-.028,-d],[w,-d+.028],[w,d-.028],[w-.028,d],[-w+.028,d],[-w,d-.028],[-w,-d+.028]].map(([u,v])=>[u,h,v]);
 let old=ring(sections[0]);for(const s of sections.slice(1)){const next=ring(s);for(let i=0;i<8;i++)g.quad(old[i],next[i],next[(i+1)%8],old[(i+1)%8]);old=next;}
 for(let i=1;i<7;i++)g.tri(old[0],old[i+1],old[i]);
 for(const face of [-1,1])scroll(g,face);
}
function emit(engine){
 const wall=new G.Geometry(),carved=new G.Geometry(),bank=new G.Geometry(),head=new G.Geometry(),flower=new G.Geometry();
 const heads=[],flowers=[];
 crown(head);
 turned(flower,[[.454,.086,.054],[.478,.105,.060],[.509,.079,.048],[.541,.040,.034],[.562,.050,.038],[.588,.087,.053],[.625,.094,.057],[.671,.066,.047],[.72,.080,.051]]);
 {
  const z=0,block=(g,x0,x1,w,lo,hi)=>solid(g,x0,x1,z-w,z+w,lo,hi);
  const first=-7.35,step=1.47;
  for(let j=0;j<=10;j++){
   const x=first+j*step;
   block(wall,x-.144,x+.144,.14,.043,.844);block(carved,x-.151,x+.151,.143,.825,.864);heads.push(x);
   if(j===10)break;
   const a=x+.144,b=x+step-.144;
   block(wall,x,x+step,.166,.006,.114);block(wall,x,x+step,.142,.114,.152);
   block(wall,a,b,.073,.149,.444);block(carved,a,b,.087,.424,.461);
   block(wall,a,b,.084,.714,.782);block(carved,a,b,.099,.772,.797);
   // Broad lower panels and real voids between the turned forms above.
   for(let k=0;k<5;k++)flowers.push(a+(b-a)*(k+.5)/5);
   for(const face of [-1,1]){
    const edge=z+face*.077;for(const h of [.175,.402])solid(carved,a+.045,b-.045,edge-.006,edge+.006,h,h+.012);
    for(const px of [a+.045,b-.057])solid(carved,px,px+.012,edge-.006,edge+.006,.175,.414);
   }
  }
 }
 for(const sign of [-1,1]){
  // The original ramps continue to road 251. Fill their retaining cheeks
  // and roadbed from the final stone pier to the bank; no exposed floating slab.
  const x0=sign*halfSpan,x1=sign*11.25,pt=(x,lateral,h)=>[x,h,lateral*width(x)];
  const a=pt(x0,-1,top(x0)-.22),b=pt(x1,-1,top(x1)-.22),c=pt(x1,1,top(x1)-.22),d=pt(x0,1,top(x0)-.22);
  const A=pt(x0,-1,-1.15),B=pt(x1,-1,-1.15),C=pt(x1,1,-1.15),D=pt(x0,1,-1.15);
  const quad=(...vs)=>bank.quad(...(sign>0?vs:vs.reverse()));quad(a,d,c,b);quad(A,B,C,D);quad(A,a,b,B);quad(D,C,c,d);quad(A,D,d,a);quad(B,b,c,C);
 }
 for(const side of [-1,1]){
  const frame=M.multiply(root,M.transform([0,0,side*railZ]));
  engine.add(stem+'stone-parapet',wall,frame,'#bab7aa',[10,1131,0,.85]);
  engine.add(stem+'stone-carving',carved,frame,'#c4c1b5',[10,1131,0,.90]);
  // Every scroll and every pierced-bay stone is upright at its own deck level.
  for(const [key,model,centres] of [['scroll-head',head,heads],['pierced-baluster',flower,flowers]]){
   for(const x of centres)engine.add(stem+key,model,M.multiply(frame,M.transform([x,top(x),0])),'#c4c1b5',[10,1131,0,.90]);
  }
 }
 engine.add(stem+'bank-masonry',bank,root,'#9b9a8e',[10,1131,0,.4]);
}
Y.AlumniBridgeSite={body,shared,fitBody,fitShared,emit};
})(YY);
