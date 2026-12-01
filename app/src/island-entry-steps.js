/* Island-side ascent facing the north bridge. The walk at 45:25–45:45 shows
   the irregular main flight, a paved landing and two separated low thresholds.
   The section fits the two existing island surfaces. Width, stationing, number
   of fitted courses, rock arrangement and hidden bed depths are estimates. */
(function(Y){'use strict';
const {Geo:G,M}=Y,origin=[-80.783,-190.757],owner=849;
const floorKey='site-walk-island-entry-',bankKey='site-island-outcrop-entry-';
const foot=.92,first=8.18;
const rises=[.178,.188,.181,.193,.185,.189,.176,.187,.194,.182,.185,.193,.180,.191,.177];
const runs=[.43,.41,.43,.38,.41,.42,.39,.43,.38,.41,.39,.43,.40,.41,.43];
const clamp=t=>Math.min(1,Math.max(0,t)),smooth=t=>{const u=clamp(t);return u*u*(3-2*u);};
const head=first+runs.reduce((a,b)=>a+b,0),summit=foot+rises.reduce((a,b)=>a+b,0);
const lip=head+2.95,second=lip+3.25,end=27.7,crest=4.671;
function centre(s){
 return .18+1.61*smooth((s-6.5)/4.0)-2.58*smooth((s-15.0)/5.8)+.93*smooth((s-22.1)/4.8);
}
function width(s){return 1.04-.14*smooth((s-8.5)/4.0)+.19*smooth((s-head+.5)/1.15)-.34*smooth((s-lip+.1)/2.4);}
function point(s,u,h){return [origin[0]+centre(s)+u*width(s),h,origin[1]+s];}
function landing(s){return summit+.035*clamp((s-head)/(lip-head));}
function middle(s){return landing(lip)+.134+.115*clamp((s-lip)/(second-lip));}
function upper(s,u){
 const t=clamp((s-second)/(end-second)),h=middle(second)+.118;
 return h+(crest-h)*t-.016*(centre(s)+u*width(s))*smooth(t);
}
const edges=[first],heights=[];
for(let i=0,h=foot;i<runs.length;i++){h+=rises[i];edges.push(edges[i]+runs[i]);heights.push(h);}
// These vertices define the shared, slightly irregular nosing across each
// course. Individual stones join them exactly, including the two side seams.
function station(s,u){
 if(s<=first+.0001||s>=head-.0001)return s;
 return s+.020*Math.sin(s*2.48+.6)*u;
}
function stonePoint(s,u,h){const p=point(s,u,h);p[2]=origin[1]+station(s,u);return p;}
const stones=['#a49c89','#aca491','#9d9789','#a8a08f'];
// The eastern rim branch leaves the island junction diagonally past the
// first two tread ends. Sampled native uphill edge in this short section.
function roadEdge(z){return origin[0]+1.34574+1.40999*(z-origin[1]-first);}
const fork=[-80.664,-184.673],dx=17.064,dz=12.303,roadLength=Math.hypot(dx,dz);
function roadDistance(x,z){return (dx*(z-fork[1])-dz*(x-fork[0]))/roadLength;}
function leaveRoad(g){
 const out=new G.Geometry(),v=g.v;
 for(let i=0;i<v.length;i+=24){
  const tri=[0,8,16].map(k=>v.slice(i+k,i+k+8));
  const d=tri.map(p=>roadEdge(p[2])-p[0]);
  if(d.every(n=>n>=0)){out.v.push(...tri[0],...tri[1],...tri[2]);continue;}
  const poly=[];
  for(let j=0;j<3;j++){
   const k=(j+1)%3;if(d[j]>=0)poly.push(tri[j]);
   if(d[j]*d[k]<0){
    const t=d[j]/(d[j]-d[k]);poly.push(tri[j].map((n,h)=>n+t*(tri[k][h]-n)));
   }
  }
  for(let j=2;j<poly.length;j++)out.v.push(...poly[0],...poly[j-1],...poly[j]);
 }
 return out;
}
function emit(engine){
 const slabs=stones.map(()=>new G.Geometry()),bed=new G.Geometry(),cheeks=[new G.Geometry(),new G.Geometry()];
 const rng=M.rng(11108492);
 // A fine, shallow groove on the head joint leaves both pieces fully supported.
 // The collision baker sees these same dressed surfaces and their joint beds.
 function panel(a,b,low,high,index,columns){
  const split=[-1];
  for(let i=1;i<columns;i++)split.push(-1+2*i/columns+(rng()-.5)*.25);
  split.push(1);
  const top=(s,u,r)=>stonePoint(s,u,high(s,u)-r);
  for(let j=1;j<split.length;j++){
   const lo=split[j-1],hi=split[j],g=slabs[(index+j)%slabs.length];
   const l=lo+(j>1?.008:0),r=hi-(j<split.length-1?.008:0);
   const A=top(a,l,0),B=top(b,l,0),C=top(b,r,0),D=top(a,r,0);
   g.quad(A,B,C,D);
   if(j>1){const e=top(a,lo,.006),f=top(b,lo,.006);g.quad(e,f,B,A);}
   if(j<split.length-1){const e=top(a,hi,.006),f=top(b,hi,.006);g.quad(D,C,f,e);}
   const L=stonePoint(a,l,low(l)),R=stonePoint(a,r,low(r));
   if(high(a,lo)>low(lo)+.008)g.quad(R,L,A,D);
  }
  // A continuous bed beneath the individual treads closes submillimetre
  // joints where consecutive Float32 stone edges round in different directions.
  bed.quad(top(a,-1,.008),top(b,-1,.008),top(b,1,.008),top(a,1,.008));
  // Close the cut side of the bed; the island ground hides its buried portion.
  for(const side of [-1,1]){
   const A=top(a,side,0),B=top(b,side,0),P=stonePoint(a,side,foot-.24),Q=stonePoint(b,side,foot-.24);
   const q=[P,Q,B,A];bed.quad(...(side<0?q:q.reverse()));
  }
 }
 // The bridge footage shows a small forecourt before the stairs. Subtract
 // the two packed path branches, leaving the west wing, the triangular
 // junction below the first riser and the east wing. All meet the original
 // paving at its surface elevation and use that same world-space finish.
 const apron=new G.Geometry(),wings=[
  [[-1.72,2.9],[-2.4,3.25],[-2.4,5],[-2.1477848,6.03853317],[-0.58171533,5.37050242],[-0.81773927,2.35],[-0.818,2.35]],
  [[-0.50715648,7.71],[-0.24655136,8.18],[1.34574846,8.18],[-0.06972563,7.17612514],[-0.63699673,7.41760197]],
  [[2.35,6.4],[2.4,5],[2.4,3.25],[1.85,2.9],[0.93723328,2.35002005],[0.85703288,5.3851864],[2.29977385,6.44350043]]
 ];
 for(const ring of wings){
  const flags=G.polygon(ring.map(([u,s])=>[origin[0]+u,origin[1]+s]),foot);
  apron.v.push(...flags.v);
 }
 engine.add(floorKey+'forecourt',apron,M.identity(),'#cbc7b7',[7,0,0,0]);
 for(let i=0;i<runs.length;i++){
  const prior=i?heights[i-1]:foot;
  panel(edges[i],edges[i+1],()=>prior,()=>heights[i],i+1,i%3===0?3:2);
  // Close a clipped stone end exactly on the existing paving edge. The first
  // two ends taper into the intersection; the remainder have their full width.
  const a=stonePoint(edges[i],1,0),b=stonePoint(edges[i+1],1,0);
  const da=a[0]-roadEdge(a[2]),db=b[0]-roadEdge(b[2]);
  if(da>0){
   const z=db>=0?b[2]:a[2]+(b[2]-a[2])*da/(da-db);
   const edge=(t,h)=>[roadEdge(t),h,t];
   bed.quad(edge(a[2],foot-.12),edge(a[2],heights[i]),edge(z,heights[i]),edge(z,foot-.12));
  }
 }
 // Irregular flags on the landing and upper passage. Clip neighbouring
 // cells to their perpendicular bisectors, then bevel each joint into a common bed.
 function flags(a,b,high,prior){
  const count=Math.ceil((b-a)/.62),sites=[];
  for(let n=0;n<count;n++)for(let j=0;j<3;j++)
   sites.push([a+(n+.5+(rng()-.5)*.42)*(b-a)/count,-1+(j+.5+(rng()-.5)*.48)*2/3]);
  for(const [s,u] of sites){
   const segments=Math.ceil((b-a)/.20),polyline=Array.from({length:segments+1},(_,i)=>a+(b-a)*i/segments);
   let poly=polyline.map(t=>[t,-1]).concat(polyline.reverse().map(t=>[t,1]));
   for(const [t,w] of sites){
    if(s===t&&u===w)continue;
    const clipped=[],du=w-u,ds=t-s,mid=(s+t)*.5,umid=(u+w)*.5;
    for(let k=0;k<poly.length;k++){
     const P=poly[k],Q=poly[(k+1)%poly.length];
     const f=(P[0]-mid)*ds+(P[1]-umid)*du,h=(Q[0]-mid)*ds+(Q[1]-umid)*du;
     if(f<=0)clipped.push(P);
     if(f*h<0){const r=f/(f-h);clipped.push([P[0]+r*(Q[0]-P[0]),P[1]+r*(Q[1]-P[1])]);}
    }
    poly=clipped;
   }
   const at=(t,w,dy)=>stonePoint(t,w,high(t,w)+dy);
   const ring=poly.map(([t,w])=>at(t,w,-.006)),top=poly.map(([t,w])=>at(t+(s-t)*.014,w+(u-w)*.014,0));
   const g=slabs[Math.floor(rng()*slabs.length)];
   for(let j=0;j<poly.length;j++){
    const k=(j+1)%poly.length;g.tri(at(s,u,0),top[j],top[k]);
    g.quad(top[j],ring[j],ring[k],top[k]);
    const A=poly[j],B=poly[k],front=Math.abs(A[0]-a)<1e-7&&Math.abs(B[0]-a)<1e-7;
    const side=Math.abs(Math.abs(A[1])-1)<1e-7&&Math.abs(A[1]-B[1])<1e-7;
    if(front&&prior||side){
     const low=(v,r)=>[r[0],front?prior(v[1]):foot-.24,r[2]];
     g.quad(ring[j],low(A,ring[j]),low(B,ring[k]),ring[k]);
    }
   }
  }
 }
 flags(head,lip,(s,u)=>landing(s),null);
 flags(lip,second,(s,u)=>middle(s),()=>landing(lip)-.006);
 // Beyond the second low threshold the ribbon returns to the existing grade.
 const split=(second+end)/2;
 flags(second,split,upper,()=>middle(second)-.006);flags(split,end,upper,null);
 // Flanking rubble is prominent in the approach shot. Keep a gap between
 // adjoining crowns and vary their heights; the hidden backs are approximate.
 for(const side of [-1,1])for(let layer=0;layer<5;layer++){
  let s=first-.40-(layer%2)*.44;
  while(s<head+.70){
   const size=.72+rng()*.73,middle=s+size/2,radius=.27+rng()*.18;
   const lateral=side*(width(middle)+radius+.15+.09*layer+rng()*.09);
   const x=origin[0]+centre(middle)+lateral,z=origin[1]+middle;
   const h=bedHeight(middle)+.22+.18*Math.sin(middle*1.7+side)+rng()*.15-.37*layer;
   const bottom=h-.41-rng()*.14,g=cheeks[rng()<.54?0:1];
   if(h>Y.Landscape42.elevation(x,z)-.16){
    const ring=Array.from({length:7},(_,k)=>{
     const a=(k+(rng()-.5)*.34)*Math.PI*2/7;
     return [Math.cos(a)*radius,Math.sin(a)*size*.56];
    });
    const skew=(rng()-.5)*.15,slope=(rng()-.5)*.17;
    const toe=ring.map(([u,v])=>[x+u*.80+skew,bottom,z+v*.87]);
    const belly=ring.map(([u,v])=>[x+u,bottom+.16+(rng()-.5)*.07,z+v]);
    const shoulder=ring.map(([u,v])=>[x+u*.95-skew*.20,h-.11+rng()*.06+slope*v,z+v*.91]);
    const cap=ring.map(([u,v])=>[x+u*.68-skew*.46,h+(rng()-.5)*.07+slope*v,z+v*.68]);
    for(const band of [toe,belly,shoulder,cap])for(const p of band){
     const t=p[2]-origin[1];p[0]+=centre(t)-centre(middle)+side*(width(t)-width(middle));
    }
    // The old 2 m path occupies the mouth of the stair rockwork. Keep its
    // full width and the existing joints intact by omitting intersecting blocks.
    if([toe,belly,shoulder,cap].some(b=>b.some(p=>roadDistance(p[0],p[2])<1.02))){
     s+=size*.92;continue;
    }
    for(let j=0;j<ring.length;j++){
     const k=(j+1)%ring.length;
     g.quad(toe[j],belly[j],belly[k],toe[k]);
     g.quad(belly[j],shoulder[j],shoulder[k],belly[k]);g.quad(shoulder[j],cap[j],cap[k],shoulder[k]);
     g.tri([x-skew*.45,h+.027,z],cap[k],cap[j]);
    }
   }
   s+=size*.92;
  }
 }
 const add=(key,g,col)=>engine.add(key,g,M.identity(),col,[10,owner,0,0]);
 slabs.forEach((g,i)=>add(floorKey+i,leaveRoad(g),stones[i]));add(floorKey+'sides',leaveRoad(bed),'#9a9281');
 cheeks.forEach((g,i)=>add(bankKey+i,g,['#8e8777','#a39884'][i]));
 engine.add(floorKey+'shoulders',shoulders(()=>0),M.identity(),'#978e7a',[0,owner,0,0]);
}
// Continuous bed below the discrete upper faces, with a margin for interpolation
// in the existing island soil mesh. Preserve the old position and UV topology.
function bedHeight(s){
 if(s<=first)return foot;
 if(s<head){
  const i=edges.findIndex(edge=>edge>s)-1,base=i?heights[i-1]:foot;
  return base+(heights[i]-base)*(s-edges[i])/runs[i];
 }
 if(s<=lip)return landing(s);
 if(s<=second)return middle(s);
 return upper(s,0);
}
function cutHeight(x,z,h){
 const s=z-origin[1];if(s<first-.45||s>end+.24)return h;
 const u=Math.abs(x-origin[0]-centre(s)),w=width(s);
 const shoulder=.86+.75*smooth((s-11.65)/2.1)*(1-smooth((s-18)/2.7));
 const blend=1-smooth((u-w-.16)/shoulder);
 if(!blend)return h;
 // Preserve the original triangles beneath the two mapped trunks and the
 // 1.12 × 1.06 m centenary plinth. The extra margin covers the native triangle
 // span; softly release the shoulder outside the protected vertices.
 const treeA=Math.hypot(x+81,z+179)-1.00,treeB=Math.hypot(x+82.43494,z+163.55843)-.98;
 const plinth=Math.hypot(Math.max(0,Math.abs(x+79.17788)-.56),Math.max(0,Math.abs(z+168.71689)-.53))-.69;
 // Distal collar of tree 850539 reuses a native triangle one vertex
 // beyond the trunk buffer. Anchor its corner to retain the measured root fit.
 const rootTip=Math.hypot(x+80.65625,z+177.98565673828125)-.025;
 const protection=smooth(Math.min(treeA,treeB,plinth,rootTip)/.26);
 // Preserve the original soil vertices supporting the mapped rim paving.
 const rim=smooth((roadDistance(x,z)-1.71)/.30);
 const cap=bedHeight(s)-.17*(1-smooth((s-end+.7)/.7))-.025;
 return h-Math.max(0,h-cap)*blend*protection*rim*(1-smooth((s-end+.05)/.29));
}
function fitSoil(v){
 for(let i=0;i<v.length;i+=8){
  const x=v[i],z=v[i+2],h=v[i+1];
  if(z<origin[1]+first-.46||z>origin[1]+end+.25||x<origin[0]-3.2||x>origin[0]+4.5)continue;
  const y=cutHeight(x,z,h);if(y===h)continue;
  const ny=v[i+4],d=.008;
  if(ny>.001){
   const dx=-v[i+3]/ny,dz=-v[i+5]/ny;
   const sx=(cutHeight(x+d,z,h+d*dx)-cutHeight(x-d,z,h-d*dx))/(2*d);
   const sz=(cutHeight(x,z+d,h+d*dz)-cutHeight(x,z-d,h-d*dz))/(2*d),len=Math.hypot(sx,1,sz);
   v[i+3]=-sx/len;v[i+4]=1/len;v[i+5]=-sz/len;
  }
  v[i+1]=y;
 }
}
// Bank soil and small stones back the flanking boulders. The apron runs
// just under the stone edges and then intersects the actual native slope.
// Both ends and the exposed outside of every section return into the ground.
function shoulders(localGrade){
 const g=new G.Geometry();
 function strip(a,b,top){
  const n=Math.ceil((b-a)/.16);
  for(const side of [-1,1]){
   const line=s=>{
    const rim=stonePoint(s,side,0),h=top(s,side),last=side*(.63+.05*Math.sin(s*2.7+side));
    const edgeHeight=(x,z)=>cutHeight(x,z,Y.Landscape42.elevation(x,z)+.04+localGrade(x,z));
    return [[-.046,h-.019],[.10,h-.024],[.27,h-.082],[.43,null],[Math.abs(last),null]].map(([u,y],i)=>{
     const x=rim[0]+side*u,z=rim[2];return [x,y??(i===3?(h-.082+edgeHeight(x,z)-.07)/2:edgeHeight(x,z)-.20),z];
    });
   };
   let prev=line(a);
   for(let j=1;j<=n;j++){
    const next=line(a+(b-a)*j/n);
    for(let i=1;i<next.length;i++){
     const q=[prev[i-1],next[i-1],next[i],prev[i]];g.quad(...(side<0?q.reverse():q));
    }
    prev=next;
   }
  }
 }
 strip(7.25,first,()=>foot);
 for(let i=0;i<runs.length;i++)strip(edges[i],edges[i+1],()=>heights[i]);
 strip(head,lip,landing);strip(lip,second,middle);strip(second,end,upper);
 return leaveRoad(g);
}
function graded(key,geometry,objectHeight){
 if(!key.startsWith(floorKey))return null;
 const datum=objectHeight(owner,...origin);
 const shape=key===floorKey+'shoulders'?shoulders((x,z)=>Y.CampusTerrain.height(x,z)-datum):geometry;
 const v=new Float32Array(shape.v);
 for(let i=1;i<v.length;i+=8)v[i]+=datum;
 return {v};
}
Y.IslandEntrySteps={emit,fitSoil,graded};
})(YY);
