/* The two willows beside the surviving Ciji Temple gate share its raised shore.
 * The survey supplies the original root positions and the central terrace edge. */
(function(Y){'use strict';
const M=Y.M,G=Y.Geo,gate=Y.CijiGate,owner=gate.id,prefix='site-walk-willow-';
const profiles=new Map([[800200,{variant:4,height:14.6,lean:[-.225,-.095]}],[800422,{variant:5,height:13.6,lean:[.146,-.080]}]]);
const seats=[[5.75,9.6,-.21],[16.25,8.65,-.20]];
let court,lake,ring,waterOffset,sections,cut;
const smooth=t=>(t=M.clamp(t,0,1),t*t*(3-2*t));
function configure(source,offset){
 court=source;waterOffset=offset;sections=null;cut=null;
 lake=Y.CAMPUS.features.find(f=>f.properties.pickId===252)?.geometry;
 ring=lake&&Y.Footprints.polygons(lake)[0][0].map(p=>gate.local(...p));
}
function shoreline(u){
 let result=Infinity;
 for(let i=1;i<ring.length;i++){
  const a=ring[i-1],b=ring[i];if((a[0]<=u)===(b[0]<=u))continue;
  const v=a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]);
  // The near bank bends behind the gate's local origin at the east end.
  if(Math.abs(v)<Math.abs(result))result=v;
 }
 return result;
}
function wings(){
 if(sections)return sections;
 sections=[1,-1].map(side=>{
  const west=side===1,front=gate.local(...court.edge[west?0:court.edge.length-1]),back=gate.local(...court.rear[west?1:0]);
  const length=west?16:12,rows=[];
  for(let i=0;i<=length;i++){
   const u=front[0]+side*i,blend=smooth(i/4),end=smooth((i-length+5)/5);
   const v=front[1]+(shoreline(u)-front[1])*blend-end*3.5;
   rows.push({back:[back[0]+side*i+(front[0]-back[0])*blend,back[1]+(v-6.9-back[1])*blend],
    front:[u,v],blend,end});
  }
  return rows;
 });
 return sections;
}
// The general lake rim is a gently sloped ribbon. Where a stone wall
// occupies it, trim the superseded land inside the water and keep a submerged toe.
function waterCut(){
 if(cut||!court||!ring)return cut;
 const [west,east]=wings();
 const profile=(r,i,rows)=>({p:r.front,weight:smooth((rows.length-1-i)/3)});
 const path=west.map((r,i)=>profile(r,i,west)).reverse().concat(
  court.edge.slice(1,-1).map(q=>({p:gate.local(...q),weight:1})),east.map((r,i)=>profile(r,i,east)));
 const strips=path.map(({p:[u,v],weight})=>{
  const rim=Math.max(v-.074,shoreline(u)-.074),far=rim+weight*(Math.max(26,rim+4.2)-rim);
  return [gate.plan(u,rim),gate.plan(u,far)];
 });
 const cutPolygons=[];
 for(let i=1;i<strips.length;i++){
  const a=strips[i-1],b=strips[i],corners=[a[0],a[1],b[1],b[0]];
  const q=corners.filter((v,k)=>{const n=corners[(k+1)%4];return Math.hypot(v[0]-n[0],v[1]-n[1])>.00001;});
  if(Y.Footprints.area(q.concat([q[0]]))<0)q.reverse();cutPolygons.push(q);
 }
 const all=strips.flat(),xs=all.map(q=>q[0]),zs=all.map(q=>q[1]);
 cut={bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],cutPolygons,strips};return cut;
}
function topFace(g,points){
 if(M.cross(M.sub(points[1],points[0]),M.sub(points[2],points[0]))[1]<0)points.reverse();
 for(let j=1;j<points.length-1;j++){const p=[points[0],points[j],points[j+1]];g.tri(...p,p.map(a=>[a[0],a[2]]));}
}
function bankMeshes(ground,terrace,water){
 const paving=new G.Geometry(),rock=new G.Geometry(),coping=new G.Geometry(),flags=new G.Geometry();
 const rnd=M.rng(881204);
 function point(row,t){
  const a=row.back,b=row.front,p=gate.plan(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);
  const shoulder=row.blend*(1-smooth(t/.43)),tie=row.end+(1-row.end)*shoulder;
  return [p[0],terrace+tie*(ground(...p)+.035-terrace),p[1]];
 }
 // The masonry is seen principally from across the water. Individual block
 // ends, chipped arrises and the wet lower course follow the same mapped edge.
 function facing(a,b,outward){
  const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz),nx=outward*dz/len,nz=-outward*dx/len;
  if(len<.02)return;
  const at=(s,y,inset)=>[a[0]+s*dx+nx*inset,y,a[2]+s*dz+nz*inset];
  const level=s=>a[1]+(b[1]-a[1])*s;
  const backing=[at(0,level(0)-.08,-.050),at(1,level(1)-.08,-.050),at(1,Math.min(level(1)-.13,water-.31),-.050),at(0,Math.min(level(0)-.13,water-.31),-.050)];
  if(outward<0)backing.reverse();rock.quad(...backing);
  const count=Math.max(1,Math.round(len/.93));
  for(let c=0;c<3;c++){
   const shift=c===1?.47:0;
   for(let j=-1;j<count;j++){
    const l=Math.max(0,(j+shift)/count)+.007/len,r=Math.min(1,(j+1+shift)/count)-.007/len;if(r<=l)continue;
    const nose=.038+.055*rnd(),bed=t=>Math.min(level(t)-.105,water-.30);
    const y=(t,k)=>level(t)-.105+(bed(t)-level(t)+.105)*k/3;
    const face=[at(l,y(l,c)-.009,-.028),at(r,y(r,c)-.009,-.028),at(r,y(r,c+1)+.012,-.032),at(l,y(l,c+1)+.012,-.032)];
    const mid=at(l+(r-l)*(.44+.12*rnd()),(y((l+r)/2,c)+y((l+r)/2,c+1))/2,nose);
    if(outward<0)face.reverse();
    for(let k=0;k<4;k++)rock.tri(face[k],face[(k+1)%4],mid);
   }
  }
  for(let i=0;i<count;i++){
   const l=i/count+.004/len,r=(i+1)/count-.004/len;if(r<=l)continue;
   const nose=.052+.055*rnd(),a0=at(l,level(l)+.008,-.22),b0=at(r,level(r)+.008,-.22);
   const a1=at(l,level(l)+.012,nose-.023),b1=at(r,level(r)+.012,nose-.023);
   const a2=at(l,level(l)-.011,nose),b2=at(r,level(r)-.011,nose);
   topFace(coping,[a0,b0,b1,a1]);
   for(const q of [[a1,b1,b2,a2],[a2,b2,at(r,level(r)-.13,nose-.013),at(l,level(l)-.13,nose-.013)]]){
    if(outward<0)q.reverse();coping.quad(...q);
   }
  }
 }
 // The original forecourt already has a horizontal deck. Dress its existing
 // water face, then continue into the two shoulders without a second deck there.
 for(let j=1;j<court.edge.length;j++){
  const at=q=>[q[0],terrace,q[1]];facing(at(court.edge[j-1]),at(court.edge[j]),1);
 }
 for(const [side,rows] of wings().entries()){
  for(let i=1;i<rows.length;i++){
   const a=rows[i-1],b=rows[i],steps=[0,.16,.32,.47,.64,.82,1];
   for(let j=1;j<steps.length;j++){
    const lo=steps[j-1],hi=steps[j],q=[point(a,lo),point(b,lo),point(b,hi),point(a,hi)];
    topFace(paving,q.slice());
    const centre=q.reduce((out,p)=>M.add(out,M.mul(p,.25)),[0,0,0]);
    const nearRoot=[...profiles.values()].some(p=>p.point&&Math.hypot(centre[0]-p.point[0],centre[2]-p.point[1])<1.15);
    if(!nearRoot){const flag=q.map(p=>{const v=M.lerp(centre,p,.987);v[1]+=.006;return v;});topFace(flags,flag);}
   }
   if(side===0)facing(point(b,1),point(a,1),1);else facing(point(a,1),point(b,1),1);
  }
 }
 const toe=waterCut().strips;for(let i=1;i<toe.length;i++){
  const bed=(q,outer)=>[q[0],outer?Math.min(water-.32,ground(...q)):water-.27,q[1]];
  topFace(rock,[bed(toe[i-1][0],false),bed(toe[i][0],false),bed(toe[i][1],true),bed(toe[i-1][1],true)]);
 }
 return {paving,flags,rock,coping};
}
function deform(tree,profile){
 const [sx,sz]=profile.lean;
 for(const part of [tree.wood,tree.shade,tree.light])for(const g of [part,...(part.qualityLods||[])]){
  const v=g.v;
  for(let i=0;i<v.length;i+=8){
   const y=v[i+1];if(y<=.076)continue;
   // Lower the fork while retaining the root collar and upper crown height.
   const dip=profile.variant===4?.098:.075,lower=y<.43,stretch=lower?-dip/(.43-.076):y<1?dip/(1-.43):0;
   v[i]+=sx*(y-.076);v[i+2]+=sz*(y-.076);
   v[i+1]+=lower?stretch*(y-.076):y<1?stretch*(y-1):0;
   const n=M.norm([v[i+3],(v[i+4]-sx*v[i+3]-sz*v[i+5])/(1+stretch),v[i+5]]);
   v[i+3]=n[0];v[i+4]=n[1];v[i+5]=n[2];
  }
 }
}
function tipHeight(profile,x,z,shoot){
 const h=profile.height,point=[profile.point[0]+x*h,profile.point[1]+z*h],local=gate.local(...point);
 const nearWater=smooth((local[1]-shoreline(local[0])+1.05)/1.70);
 const terrain=Y.CampusTerrain,offset=terrain?.ready?terrain.objectHeight(252,...point)+.5-terrain.objectHeight(owner,...gate.centre)-court.surface:waterOffset;
 const dry=2.42+.34*shoot,wet=(offset??0)+[.18,.65,.36,1.14,.24][shoot];
 return (dry+(wet-dry)*nearWater)/h;
}
function fixture(){
 const slats=new G.Geometry(),iron=new G.Geometry();
 // One bevelled timber profile and one iron side frame serve both benches.
 {
  const half=.038,thick=.015,cut=.005;
  const path=[[-half+cut,-thick],[half-cut,-thick],[half,-thick+cut],[half,thick-cut],[half-cut,thick],[-half+cut,thick],[-half,thick-cut],[-half,-thick+cut]];
  const end=x=>path.map(([s,t])=>[x,s,t]),a=end(-.91),b=end(.91);
  for(let k=0;k<8;k++){const n=(k+1)%8;slats.quad(a[k],a[n],b[n],b[k]);}
  for(let k=1;k<7;k++){slats.tri(a[0],a[k+1],a[k]);slats.tri(b[0],b[k],b[k+1]);}
 }
 function ironLine(path,radius){
  let last;for(let k=0;k<path.length;k++){
   const l=path[Math.max(0,k-1)],r=path[Math.min(path.length-1,k+1)],dy=r[0]-l[0],dz=r[1]-l[1],length=Math.hypot(dy,dz);
   const ring=Array.from({length:8},(_,j)=>{const a=j*Math.PI/4,s=radius*Math.sin(a)/length;return [radius*Math.cos(a),path[k][0]-s*dz,path[k][1]+s*dy];});
   if(last)for(let j=0;j<8;j++){const n=(j+1)%8;iron.quad(last[j],last[n],ring[n],ring[j]);}
   last=ring;
  }
 }
 for(const z of [-.279,.25]){
  const pad=G.box().v;
  for(let k=0;k<pad.length;k+=8)iron.vertex([.082*pad[k],.013+.026*pad[k+1],z+.101*pad[k+2]],pad.slice(k+3,k+6),pad.slice(k+6,k+8));
 }
 ironLine([[.018,.25],[.072,.213],[.19,.168],[.31,.112],[.381,.061],[.406,-.021],[.398,-.142],[.418,-.193],[.531,-.246],[.788,-.32]],.025);
 ironLine([[.018,-.279],[.055,-.245],[.180,-.176],[.263,-.111],[.311,-.044],[.325,.052],[.313,.111],[.287,.144]],.024);
 const loop=[[.399,.127],[.46,.158],[.528,.218],[.587,.201],[.612,.12],[.615,-.084],[.588,-.185],[.558,-.221]];
 ironLine(loop,.022);ironLine([[.388,-.178],[.405,-.04],[.414,.191]],.026);
 return {slats,iron};
}
function emit(engine){
 if(!court||!ring)return;
 const parts=bankMeshes(()=>0,court.surface,-.65);
 for(const [k,col,mat] of [['paving','#77766b',21],['flags','#a7a698',21],['rock','#65665f',21],['coping','#8b8c82',21]])
  engine.add(prefix+k,parts[k],M.identity(),col,[mat,owner,0,0]);
 const mesh=fixture();
 for(const [i,[u,v,yaw]] of seats.entries()){
  const p=gate.plan(u,v),m=M.transform([p[0],court.surface+(i===1?.006:0),p[1]],[1,1,1],gate.angle+yaw);
  const slat=(y,z,dy,dz)=>{
   const tilt=new Float32Array([1,0,0,0,0,dy,dz,0,0,-dz,dy,0,0,y,z,1]);
   engine.add('ciji-bench-slats',mesh.slats,M.multiply(m,tilt),'#aa9875',[20,owner,0,0]);
  };
  for(let j=0;j<5;j++)slat(.443+.026*((j-2)/2)**2,.205-j*.092,.025,1);
  for(let j=0;j<4;j++)slat(.524+j*.089,-.219-j*.024,.966,-.259);
  for(const x of [-.72,.72])engine.add('ciji-bench-iron',mesh.iron,M.multiply(m,M.transform([x,0,0],[1,1,1])),'#414641',[9,owner,0,0]);
 }
}
function fit(key,terrain){
 if(!key.startsWith(prefix))return null;
 const terrace=court.surface+terrain.objectHeight(owner,...gate.centre),water=.5+terrain.objectHeight(252,...gate.centre);
 const g=bankMeshes(terrain.ground,terrace,water)[key.slice(prefix.length)];return {v:new Float32Array(g.v)};
}
function approach(aspect=1.45){
 // Step back along the bank as the horizontal view narrows so the nearer
 // bench and the next willow fit together on a portrait screen.
 const narrow=smooth((.92-aspect)/.43),p=gate.plan(19.4+2.3*narrow,5.85+1.85*narrow),q=gate.plan(7.1+5.65*narrow,9.35+.30*narrow);
 return {p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:.045-.058*narrow};
}
Y.CijiWillowBank={profiles,configure,waterCut,deform,tipHeight,emit,fit,approach,
 get surface(){return court?.surface||0;},get seats(){return seats;}};
})(YY);
