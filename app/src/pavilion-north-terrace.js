/* Visible north edge of the Campus Scenery Pavilion. Dimensions in metres.
   The November photograph resolves the open brickwork, stone piers and coping.
   The north side alone is fitted. The concealed footing is fitted to the hill. */
(function(Y){'use strict';
const centre=[-296.3645,-330.4495],yaw=.02,c=Math.cos(yaw),s=Math.sin(yaw);
const east=2.86,west=-3.12,face=4.15,capY=4.07,capDepth=.31,apronStart=3.85,course=.081;
const walk=Y.CAMPUS?.features.find(f=>f.properties.pickId===215);
function world(e,n){return [centre[0]+c*e-s*n,centre[1]-s*e-c*n];}
function local(x,z){const dx=x-centre[0],dz=z-centre[1];return [dx*c-dz*s,-dx*s-dz*c];}
function smooth(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);}
// The ribbon flares at its bends. Take its actual triangular footprint,
// including the uneven width at the turn west of the photograph.
const roadFaces=[],roadEdges=[];
if(walk){
 const ribbon=Y.Geo.ribbon(walk.geometry.coordinates,walk.properties.width,.12).v;
 for(let i=0;i<ribbon.length;i+=24){
  const p=[0,8,16].map(k=>local(ribbon[i+k],ribbon[i+k+2]));
  if(p.every(v=>v[0]<west-3)||p.every(v=>v[0]>east+3)||p.every(v=>v[1]>15)||p.every(v=>v[1]<2))continue;
  roadFaces.push(p);
  for(let j=0;j<3;j++){
   const a=p[j],b=p[(j+1)%3],dx=b[0]-a[0],dn=b[1]-a[1],len=dx*dx+dn*dn;
   if(len>0)roadEdges.push({a,dx,dn,len});
  }
 }
}
function roadClearance(e,n){
 let d=Infinity,north=Infinity;
 for(const {a,dx,dn,len} of roadEdges){
  const de=e-a[0],v=n-a[1],t=Math.max(0,Math.min(1,(de*dx+v*dn)/len));
  d=Math.min(d,(de-dx*t)**2+(v-dn*t)**2);
  if(dx&&de/dx>=0&&de/dx<=1)north=Math.min(north,a[1]+de/dx*dn);
 }
 return n<north?Math.sqrt(d):0;
}
function separated(a,b){
 for(let j=0;j<3;j++){
  const [x,y]=a[j],next=a[(j+1)%3],u=y-next[1],v=next[0]-x;
  const proj=p=>(p[0]-x)*u+(p[1]-y)*v;
  const h=proj(a[(j+2)%3]);
  // The hill and the road are encoded as separate float32 vertex streams.
  const eps=.00010*Math.hypot(u,v);
  if(h>=0?b.every(p=>proj(p)<-eps):b.every(p=>proj(p)>eps))return true;
 }
 return false;
}
function prepareRoadSupport(vertices,indices){
 // Mark all vertices of every hill triangle underneath the paved strip.
 // A moved corner outside the road could otherwise lower its inner edge by interpolation.
 const fixed=new Map(),count=indices?.length??vertices.length/8;
 for(let i=0;i<count;i+=3){
  const a=8*(indices?.[i]??i),b=8*(indices?.[i+1]??i+1),c=8*(indices?.[i+2]??i+2);
  const x=vertices[a],z=vertices[a+2];
  // The radial hill has native triangle edges of at most one metre.
  if(x<centre[0]-9||x>centre[0]+9||z<centre[1]-15||z>centre[1]-2)continue;
  const points=[a,b,c].map(j=>local(vertices[j],vertices[j+2]));
  if(!roadFaces.some(f=>!separated(points,f)&&!separated(f,points)))continue;
  for(const j of [a,b,c]){
   const px=vertices[j],pz=vertices[j+2];
   if(!fixed.has(px))fixed.set(px,new Set());
   fixed.get(px).add(pz);
  }
 }
 return (x,z)=>fixed.get(x)?.has(z)??false;
}
function cut(x,z){
 if(x<centre[0]-7||x>centre[0]+7||z<centre[1]-13||z>centre[1]-2.3)return 0;
 const [e,n]=local(x,z);
 if(n<2.4||n>12.5||e<west-1.55||e>east+1.55)return 0;
 const side=smooth((1.55+Math.min(e-west,east-e))/1.55),inside=smooth((n-2.4)/(face-2.4));
 const outside=smooth((12.5-n)/(12.5-5.8)),path=smooth(roadClearance(e,n)/1.5);
 return -1.00*inside*outside*side*path;
}
function fitGround(v,indices){
 const fixed=prepareRoadSupport(v,indices);
 for(let i=0;i<v.length;i+=8){
  const x=v[i],z=v[i+2],dy=cut(x,z);if(!dy||fixed(x,z))continue;
  const d=.035,dx=(cut(x+d,z)-cut(x-d,z))/(2*d),dz=(cut(x,z+d)-cut(x,z-d))/(2*d);
  v[i+1]+=dy;
  const nx=v[i+3]-v[i+4]*dx,ny=v[i+4],nz=v[i+5]-v[i+4]*dz,len=Math.hypot(nx,ny,nz);
  if(len){v[i+3]=nx/len;v[i+4]=ny/len;v[i+5]=nz/len;}
 }
}
function approach(){
 // Start on the garden path facing south. A normal approach lets visitors
 // walk up to the retaining wall and retrace their steps along the same line.
 return {p:[-298.173766,-340.895406],yaw:Math.PI,pitch:.235};
}
// Tag corners per stone. A single static stream carries the visible masonry
// and the backing that also keeps the joints closed to the walking capsule.
function emit(engine,floor){
 const G=Y.Geo.Geometry,wall=new G(),cap=new G(),rng=Y.M.rng(39017165);
 const pos=(e,h,n)=>{const [x,z]=world(e,n);return [x,h,z];};
 function quad(g,a,b,c,d,tag,tone){const uv=Array(3).fill([tag,tone]);g.tri(a,b,c,uv);g.tri(a,c,d,uv);}
 function block(g,l,r,b,t,n0,n1,tag,tone,bevel=.009){
  const w=Math.min(bevel,(r-l)/4,(t-b)/4);
  const rim=[[l+w,b],[r-w,b],[r,b+w],[r,t-w],[r-w,t],[l+w,t],[l,t-w],[l,b+w]];
  const front=rim.map(([x,y])=>pos(x,y,n1)),back=rim.map(([x,y])=>pos(x,y,n0));
  const mid=pos((l+r)/2,(b+t)/2,n1),uv=Array(3).fill([tag,tone]);
  // Viewed from north, positive local east points to the photographer's left.
  for(let j=0;j<rim.length;j++){
   const k=(j+1)%rim.length;g.tri(mid,front[k],front[j],uv);
   quad(g,front[j],front[k],back[k],back[j],tag,tone);
  }
 }
 const bottom=e=>{const [x,z]=world(e,face);return floor(x,z);};
 const toe=Array.from({length:25},(_,i)=>bottom(west+(east-west)*i/24));if(toe.includes(null))return;
 const top=capY-.145,low=Math.min(...toe)-.16;
 // The older square plinth remains over the cut. Its buried backing follows
 // the full load-bearing edge and returns into uncut ground at both corners.
 // Keep this face inside the plinth outline, underneath its original base.
 block(wall,-3.85,3.85,low,3.65,2.30,apronStart,-21,.42,.002);
 // Solid end returns under the narrow landing join the terrace to the plinth.
 block(wall,west,east,low,4.01,apronStart-.010,face-.080,-21,.47,.002);
 block(wall,west,east,low,top,face-.22,face-.048,-21,.5);
 // Behind the fallen brick faces are several russet-grey angular fieldstones.
 // The visible opening is below the cover course, just left of the middle pier.
 function opening(x,h){
  const u=(x+.01)/.69,v=(h-(top-.54))/.34;
  return u*u+v*v<1;
 }
 for(let row=0;top-row*course>low;row++){
  const h=top-row*course;
  let x=west-(row%2?.17:0),start=null;
  const pointing=(a,b)=>{
   if(a===null||b<=a)return;
   const n=face-.016,lo=Math.max(low,h-course);
   quad(wall,pos(a,h,n),pos(b,h,n),pos(b,lo,n),pos(a,lo,n),-21,.65);
  };
  while(x<east){
   const pitch=.29+.10*rng(),end=Math.min(east,x+pitch),l=Math.max(west,x);
   const tone=rng(),n=face-.005+.012*rng(),b=Math.max(low,h-course+.003);
   if(end-l>.035&&h-b>.012&&!opening((l+end)/2,(h+b)/2)){
    start??=l;
    block(wall,l+.003,end-.003,b,h-.002,face-.05,n,-20,tone,.005);
   }else if(start!==null){
    pointing(start,l);start=null;
   }
   x+=pitch;
  }
  pointing(start,east);
 }
 // Flat, irregular facets catch the light under the broken courses. Points
 // are fitted to the photograph, with depth and hidden sides estimated.
 const stones=[[-.32,top-.49,.42,.225], [.31,top-.59,.37,.24],[-.09,top-.74,.35,.15], [.35,top-.33,.28,.12]];
 for(const [x,y,rx,ry] of stones){
  const rim=[[1,.08],[.68,.78],[-.17,1],[-.88,.58],[-1,-.35],[-.52,-.88],[.51,-.78]];
  const edge=rim.map(([u,v])=>pos(x+rx*u,y+ry*v,face-.027+.02*rng()));
  const peak=pos(x-rx*.13,y+ry*.09,face+.05),uv=Array(3).fill([-23,rng()]);
  for(let j=0;j<edge.length;j++)wall.tri(peak,edge[(j+1)%edge.length],edge[j],uv);
 }
 // In the lower photograph the long exposed slab below the east panel spans
 // roughly 1.1 m when intersected with a plane just in front of the wall.
 // The shorter fragments continue towards the exposed rubble in the middle.
 for(const [e,n,rx,rn,high] of [[1.27,4.66,.57,.28,.32],[1.49,4.84,.32,.20,.18],
    [.22,4.61,.33,.28,.26],[-.01,4.88,.33,.19,.14]]){
  const poly=[[1,.06],[.66,-.80],[-.12,-1],[-1,-.46],[-.84,.48],[-.04,1],[.77,.73]];
  const ground=floor(...world(e,n));if(ground===null)continue;
  const lo=[],rim=[];
  for(const [u,v] of poly){
   const x=e+rx*u,z=n+rn*v,y=floor(...world(x,z));
   lo.push(pos(x,Math.min(ground,y??ground)-.14,z));
   rim.push(pos(x,ground+high*(.53+.24*u+.18*rng()),z));
  }
  const peak=pos(e-rx*.20,ground+high,n+.11*rn),uv=Array(3).fill([-23,.53]);
  for(let j=0;j<rim.length;j++){
   const k=(j+1)%rim.length;
   wall.tri(peak,rim[k],rim[j],uv);
   quad(wall,lo[j],rim[j],rim[k],lo[k],-23,.3+.49*rng());
  }
 }
 for(const x of [-1.36,east-.14]){
  const b=bottom(x);if(b!==null)block(wall,x-.125,x+.125,b-.12,capY+.037,face-.08,face+.065,-24,.46,.014);
 }
 // The coping bears on an uninterrupted slab, including underneath the thin
 // construction joints. Stop the landing where it meets the older lower plinth.
 const near=face-capDepth+.085,outer=face+.085;
 quad(cap,pos(west,4.01,apronStart),pos(east,4.01,apronStart),pos(east,capY,near),pos(west,capY,near),-22,.43);
 const jointUV=Array(3).fill([-22,.43]);
 cap.tri(pos(east,4.01,apronStart),pos(east,4.01,near),pos(east,capY,near),jointUV);
 cap.tri(pos(west,4.01,apronStart),pos(west,capY,near),pos(west,4.01,near),jointUV);
 block(cap,west,east,top-.008,capY-.012,near,outer-.012,-22,.42,.003);
 let x=west;
 while(x<east){
  const end=Math.min(east,x+1.03+.51*rng());
  block(cap,x+.003,end-.003,top,capY,near,outer,-22,.35+.32*rng(),.005);x=end;
 }
 engine.add('pavilion-north-retaining-wall',wall,Y.M.identity(),'#86837b',[10,390,0,0]);
 engine.add('pavilion-north-terrace-cap',cap,Y.M.identity(),'#adaa9c',[10,390,0,0]);
}
Y.PavilionNorthTerrace={emit,approach,cut,prepareRoadSupport,fitGround,local,world,face,capY,east,west};
})(YY);
