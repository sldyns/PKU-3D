/* Beigong's west court. The axial walk and the L-shaped clipped hedges are
 * visible in the university's west elevation and in the 2026 aerial view.
 * The curb around each qilin encloses garden soil; the paved crosswalk runs
 * along its outside. Dimensions of the planting are photographic estimates. */
(function(Y){'use strict';
const M=Y.M,G=Y.Geo,origin=[-313.46021,-146.81154],yaw=Math.atan2(.999880,.015488);
const c=Math.cos(yaw),s=Math.sin(yaw);
function point(u,v){return [origin[0]+c*u-s*v,origin[1]+s*u+c*v];}
function local(x,z){const dx=x-origin[0],dz=z-origin[1];return [c*dx+s*dz,-s*dx+c*dz];}
const find=id=>Y.CAMPUS.features.find(f=>f.properties.pickId===id);
const roadKey='roads-pond-ground-cut-5',crossKey='footpaths-pond-ground-cut-6';
const handles=key=>key===roadKey||key===crossKey;
const width=2.12,extent=18.5;
function atU(a,b,u){
 const k=(u-a[0])/(b[0]-a[0]);return a[1]+k*(b[1]-a[1]);
}
function centreV(id,segment){
 const xy=find(id).geometry.coordinates.map(p=>local(...p));
 return atU(xy[segment],xy[segment+1],0);
}
const path68={points:[point(0,centreV(67,4)),point(0,centreV(66,3))],width};
function road(id){const f=find(id);return G.ribbon(f.geometry.coordinates,f.properties.width,.12);}
function quads(id){
 const v=road(id).v,out=[];
 for(let i=0;i<v.length;i+=48)out.push([0,8,16,40].map(k=>local(v[i+k],v[i+k+2])));
 return out;
}
const cross=quads(66).slice(2),ring=quads(67)[4];
function edges(lines,u){
 const values=[];
 for(const q of lines)for(let j=0;j<4;j++){
  const a=q[j],b=q[(j+1)%4];
  if(Math.abs(a[0]-b[0])>1e-8&&u>=Math.min(a[0],b[0])-1e-8&&u<=Math.max(a[0],b[0])+1e-8)
   values.push(atU(a,b,u));
 }
 return [Math.min(...values),Math.max(...values)];
}
function clip(poly,dist){
 const result=[];
 for(let j=0;j<poly.length;j++){
  const a=poly[j],b=poly[(j+1)%poly.length],u=dist(a),v=dist(b);
  if(u>=0)result.push(a);
  if((u>=0)!==(v>=0))result.push(a.map((p,k)=>p+(b[k]-p)*u/(u-v)));
 }
 return result;
}
function signature(buf,i){
 return [0,8,16].map(k=>Math.fround(buf[i+k])+','+Math.fround(buf[i+k+2])).sort().join('/');
}
function fit(key,rows,spatial,geometry){
 if(!handles(key))return null;
 const way=key===roadKey?68:66,source=road(way).v,match=new Set();
 for(let i=way===68?0:96;i<source.length;i+=24)match.add(signature(source,i));
 const v=geometry.v,out=[],seen=new Set(),removedTriangles=[];
 for(let i=0;i<v.length;i+=24){
  const x=v[i],z=v[i+2];
  const k=x>-350&&x< -320&&z>-185&&z< -118?signature(v,i):'';
  if(!match.has(k)){for(let j=0;j<24;j++)out.push(v[i+j]);continue;}
  seen.add(k);removedTriangles.push(i/24);
 }
 if(!seen.size)return null;
 if(seen.size!==match.size)throw Error('Review Beigong road '+way+' against the west court');
 const mesh={v:new Float32Array(out),detailWidth:geometry.detailWidth||0};
 return {geometry:mesh,data:rows,spatial:Y.Visibility.prepare(rows,mesh),count:rows.length/28,removedTriangles};
}

// The untouched ends of the two original cross-lane quads receive their
// original attributes and a small separate draw. The rest of the campus
// walkway keeps its entire shared vertex buffer, with only four faces removed.
function retainedCrossLane(){
 const g=new G.Geometry(),v=new Float32Array(road(66).v);
 for(let i=96;i<v.length;i+=24){
  const tri=[0,8,16].map(k=>Array.from(v.slice(i+k,i+k+8)));
  for(const sign of [-1,1]){
   const poly=clip(tri,p=>sign*local(p[0],p[2])[0]-extent);
   for(let j=2;j<poly.length;j++)g.v.push(...poly[0],...poly[j-1],...poly[j]);
  }
 }
 return g;
}

const north=[[-15.2,7.45],[-4.4,7.45],[-3.6,7.25],[-3.02,6.84],[-2.73,6.21],[-2.70,5.67]];
const south=[[2.70,5.67],[3.04,5.90],[3.62,6.12],[4.33,6.20],[15.2,6.20]];
const front=[[-extent,edges(cross,-extent)[0]],...north,...south,[extent,edges(cross,extent)[0]]];
function gardenEdge(u){
 for(let i=1;i<front.length;i++)if(u<=front[i][0]+1e-8)return atU(front[i-1],front[i],u);
 return front.at(-1)[1];
}
function floor(mesh,uv,y){
 for(let j=2;j<uv.length;j++){
  const a=[uv[0],uv[j-1],uv[j]],xyz=a.map(([u,v])=>{const [x,z]=point(u,v);return [x,y,z];});
  if(M.cross(M.sub(xyz[1],xyz[0]),M.sub(xyz[2],xyz[0]))[1]<0){xyz.reverse();a.reverse();}
  mesh.tri(...xyz,a,[[0,1,0],[0,1,0],[0,1,0]]);
 }
}
function paving(){
 const g=new G.Geometry(),stations=[...front.map(p=>p[0]),...cross.flat().map(p=>p[0])]
  .filter(u=>Math.abs(u)<=extent).sort((a,b)=>a-b).filter((u,i,a)=>i===0||u-a[i-1]>.00001);
 for(let j=1;j<stations.length;j++){
  const a=stations[j-1],b=stations[j];
  floor(g,[[a,gardenEdge(a)],[b,gardenEdge(b)],[b,edges(cross,b)[1]],[a,edges(cross,a)[1]]],.12);
 }
 const a=-width/2,b=width/2;
 floor(g,[[a,edges(cross,a)[1]],[b,edges(cross,b)[1]],[b,edges([ring],b)[0]],[a,edges([ring],a)[0]]],.12);
 return g;
}

const profile=[[-.375,.035],[-.449,.13],[-.486,.30],[-.491,.62],[-.485,.785],
 [-.459,.884],[-.402,.948],[-.302,.981],[-.155,.998],[0,1.006],
 [.155,.998],[.302,.981],[.402,.948],[.459,.884],[.485,.785],[.491,.62],
 [.486,.30],[.449,.13],[.375,.035]];
function hedgeSkin(section,t,seed){
 const j=Math.min(profile.length-2,Math.floor(section)),f=section-j;
 const a=profile[j],b=profile[j+1],p=profile[Math.max(0,j-1)],q=profile[Math.min(profile.length-1,j+2)];
 const x=a[0]+f*(b[0]-a[0]),h=a[1]+f*(b[1]-a[1]);
 const dx=(1-f)*(b[0]-p[0])+f*(q[0]-a[0]),dy=(1-f)*(b[1]-p[1])+f*(q[1]-a[1]);
 const n=M.norm([-dy,dx,0]),envelope=Math.sin(Math.PI*(t+.5))**2;
 // Fixed end profiles and tangents meet across instances. The uneven growth
 // between ends is at centimetre scale, below the clipped outline.
 const ripple=envelope*(.012*Math.sin(18*t+section*.87+seed)+.006*Math.sin(31*t-section*.64+seed*2));
 return {p:[x+n[0]*ripple,h+n[1]*ripple,t],n};
}
function hedgeMesh(seed){
 const g=new G.Geometry(),steps=8;
 for(let i=0;i<steps;i++)for(let j=0;j<profile.length-1;j++){
  const a=hedgeSkin(j,i/steps-.5,seed),b=hedgeSkin(j,(i+1)/steps-.5,seed),
   d=hedgeSkin(j+1,i/steps-.5,seed),c=hedgeSkin(j+1,(i+1)/steps-.5,seed);
  const tri=(a,b,c)=>g.tri(a.p,b.p,c.p,undefined,[a.n,b.n,c.n]);
  tri(a,b,c);tri(a,c,d);
 }
 return g;
}
function capMesh(){
 const g=new G.Geometry();
 for(let i=1;i<profile.length;i++)g.tri([0,.50,0],[...profile[i-1],0],[...profile[i],0]);
 return g;
}
function leafMesh(seed){
 const g=new G.Geometry(),rnd=M.rng(seed);
 // Dense, nearly tangential sprays cover the sides as well as the top.
 // Actual foliage silhouette also handles their shadows and the outline.
 const uv=[[2.002,.002],[2.998,.002],[2.998,.998],[2.002,.998]];
 for(let i=0;i<16;i++)for(let j=0;j<14;j++){
  const section=1.0+(j+.22+.54*rnd())/14*(profile.length-3);
  const t=Math.max(-.495,Math.min(.495,-.50+(i+.18+.64*rnd())/16));
  const {p,n}=hedgeSkin(section,t,seed),tan=[n[1],-n[0],0];
  // These coordinates are local to a roughly 1.85 x .8 x 1.15 metre
  // section. The larger normal offset keeps both faces clear of the core.
  const angle=(rnd()-.50)*2.76,ac=Math.cos(angle),as=Math.sin(angle);
  const du=[tan[0]*ac,tan[1]*ac,as],dv=[-tan[0]*as,-tan[1]*as,ac];
  const ww=.077+.039*rnd(),hh=.079+.051*rnd();
  const at=(w,h,o)=>p.map((v,k)=>v+ww*w*du[k]+hh*h*dv[k]+o*n[k]);
  const points=[at(-1,-.70,.033),at(1,-.70,.036),at(.76,1,.066),at(-.80,1,.056)];
  // Winding follows the outward surface. Tilt the normal toward the sky,
  // as the short leaf stalks do even on a vertically trimmed side.
  const norm=M.norm([n[0]*.69,n[1]*.70+.39,(rnd()-.5)*.21]);
  const tri=(a,b,c)=>g.tri(points[a],points[b],points[c],[uv[a],uv[b],uv[c]],[norm,norm,norm]);
  tri(0,2,1);tri(0,3,2);
 }
 return g;
}
function railMesh(){
 const g=new G.Geometry();
 function bar(a,b,thick){
  const d=M.norm(M.sub(b,a)),side=M.mul(M.norm(M.cross(d,[0,0,1])),thick/2),deep=[0,0,thick/2];
  const ring=p=>[[1,1],[-1,1],[-1,-1],[1,-1]].map(([x,y])=>M.add(p,M.add(M.mul(side,x),M.mul(deep,y))));
  const l=ring(a),r=ring(b);for(let j=0;j<4;j++){const k=(j+1)%4;g.quad(l[j],r[j],r[k],l[k]);}
  g.quad(l[3],l[2],l[1],l[0]);g.quad(...r);
 }
 bar([-.5,-.045,0],[-.5,.565,0],.034);
 for(const h of [.066,.45,.546])bar([-.50,h,0],[.50,h,0],h===.546?.030:.019);
 for(const x of [-.31,.31])bar([x,.066,0],[x,.45,0],.013);
 const path=[[-.50,.283],[-.34,.283],[-.34,.369],[-.22,.369],[-.22,.276],[0,.128],[.22,.276],[.22,.369],[.34,.369],[.34,.283],[.50,.283]];
 for(let i=1;i<path.length;i++)bar([...path[i-1],0],[...path[i],0],.011);
 return g;
}
function emit(engine){
 engine.add('footpaths-pond-beigong-retained',retainedCrossLane(),M.identity(),'#cbc7b7',[7,0,0,0]);
 engine.add('site-walk-beigong-paving',paving(),M.identity(),'#c8c7be',[26,105,0,0]);
 const soil=new G.Geometry();
 // Bare and sparsely planted ground is visible immediately around each plinth.
 // Let the existing grass show around these small irregular earth patches.
 for(const p of [[[-9.65,6.9],[-10.18,6.32],[-10.24,4.25],[-9.60,3.37],[-7.38,3.08],[-6.12,4.25],[-6.16,6.28],[-6.94,6.91]],
  [[7.23,5.72],[7.15,4.05],[7.62,3.02],[10.12,2.99],[11.17,3.94],[10.95,5.42],[10.26,5.93],[8.06,5.95]]])floor(soil,p,.050);
 engine.add('mapped-green-beigong-plinth-earth',soil,M.identity(),'#887a64',[38,0,0,0]);
 const hedge=Array.from({length:3},(_,i)=>hedgeMesh(7561+i)),leaves=Array.from({length:3},(_,i)=>leafMesh(4601+i));
 const rail=railMesh(),cap=capMesh();
 function line(a,b,spacing,fn){
  const pa=point(...a),pb=point(...b),dx=pb[0]-pa[0],dz=pb[1]-pa[1],len=Math.hypot(dx,dz),n=Math.ceil(len/spacing);
  for(let i=0;i<n;i++){const v=(i+.5)/n;fn(pa[0]+dx*v,pa[1]+dz*v,len/n,Math.atan2(dx,dz),i);}
 }
 function plant(a,b,w,h){
  line(a,b,1.18,(x,z,l,r,i)=>{
   const variant=i%3,mat=M.transform([x,.015,z],[w,h,l+.008],r);
   engine.add('beigong-garden-hedge-'+variant,hedge[variant],mat,'#626f53',[33,0,0,0]);
   engine.add('beigong-garden-leaves-'+variant,leaves[variant],mat,['#5c684e','#606b51','#5b674d'][variant],[46,0,0,0]);
  });
  // Only real ends are capped. No interior cross face can cast a vertical
  // band down the side or flicker against the next segment's end.
  const pa=point(...a),pb=point(...b),r=Math.atan2(pb[0]-pa[0],pb[1]-pa[1]);
  for(const [p,turn] of [[pa,r],[pb,r+Math.PI]]){
   engine.add('beigong-garden-hedge-end',cap,M.transform([p[0],.015,p[1]],[w,h,1],turn),'#626f53',[33,0,0,0]);
  }
 }
 function fence(a,b){
  line(a,b,1.27,(x,z,l,r)=>engine.add('beigong-garden-rail',rail,M.transform([x,.035,z],[l,1,1],r-Math.PI/2),'#426a58',[24,0,0,0]));
 }
 // Outer beds have an L of broad, level-topped hedge. The rings of the
 // western road and the whole main cross aisle stay open to pedestrians.
 for(const sign of [-1,1]){
  const inner=sign*2.10,outer=sign*14.60,w=1.85;
  const start=edges(cross,inner)[1]+.96,end=edges([ring],inner)[0]-.12;
  plant([inner,start],[inner,end],w,.83);
  plant([sign*3.0,start],[outer,start],1.83,.76);
  // Only the double green rail bordering the garden side of the ring is
  // seen to either side of the axial entrance in the frontal photograph.
  fence([sign*3.08,end-.02],[sign*5.05,end-.02]);
 }
 // Inside the cross aisle the thin metal fence follows the planting, then
 // turns back toward the facade, leaving the central treads clear.
 for(const bank of [north,south]){
  const path=bank===north?[...bank.slice(0,-1),[-2.95,5.82],[-2.95,2.87]]:
   [[2.95,2.87],[2.95,5.73],...bank.slice(1)];
  for(let j=1;j<path.length;j++)fence([path[j-1][0],path[j-1][1]-.035],[path[j][0],path[j][1]-.035]);
 }
}
Y.BeigongGarden={path68,handles,fit,emit};
})(YY);
