/* The university's Linhuxuan garden and July 2026 doorway photographs.
   All garden offsets are fitted in the existing five-hall aerial frame. */
(function(Y){'use strict';
const M=Y.M,G=Y.Geo,centre=15.2,basinV=10.18,pineId=800120;
const world=(u,v)=>Y.Building050.world(u,v);
const local=(x,z)=>Y.Building050.local([x,z]);
const xyz=(u,y,v)=>{const [x,z]=world(u,v);return [x,y,z];};
const pinePoint=()=>world(10.2,14.6);
const pathControls=[[-1.06,18.10,.82],[1.25,20.03,.86],[5.30,21.34,.90],[9.13,21.08,.91],
 [12.74,19.63,.92],[15.03,17.16,.95],[15.40,14.5,1.11],[15.22,12.32,2.12],
 [centre,11.25,2.51],[centre,9.80,2.51],[centre,8.15,2.15]];
function stations(){
 const points=M.catmull(pathControls,9);
 return points.map(([u,v,r],i)=>{
  const prev=points[Math.max(0,i-1)],next=points[Math.min(i+1,points.length-1)];
  const du=next[0]-prev[0],dv=next[1]-prev[1],len=Math.hypot(du,dv);
  return {u,v,r,nx:-dv/len,nz:du/len};
 });
}
function floorHeight(x,z,terrain,anchor){
 const [u,v]=local(x,z),start=pathControls[0];
 // Blend the joint flush with the mapped footpath and support the stone
 // basin on a level bed. The three treads meet the sloping outer paving.
 const entry=M.clamp(1-Math.hypot(u-start[0],v-start[1])/2.6,0,1);
 const natural=terrain+.066+.054*entry;
 const away=Math.max(Math.abs(u-centre)-1.12,Math.abs(v-basinV)-.89,0);
 const fit=M.smooth(M.clamp(away/1.48,0,1));
 const apron=Math.max(terrain+.047,anchor+.238-M.clamp((9.29-v)/.96,0,1)*.114);
 return natural*fit+apron*(1-fit);
}
function emitGround(engine){
 const lanes=stations(),stone=new G.Geometry(),kerb=new G.Geometry(),slates=new G.Geometry();
 const point=(s,d,y=0)=>xyz(s.u+s.nx*d,y,s.v+s.nz*d);
 function face(g,a,b,c,d){
  const ps=[a,b,c,d];if(M.cross(M.sub(b,a),M.sub(c,a))[1]<0)ps.reverse();
  const uv=ps.map(p=>local(p[0],p[2]));
  g.tri(...ps.slice(0,3),uv.slice(0,3));g.tri(ps[0],ps[2],ps[3],[uv[0],uv[2],uv[3]]);
 }
 const divisions=[-1,-.60,-.32,0,.32,.60,1];
 let distance=0,nextSlate=2.1,count=0;
 for(let i=1;i<lanes.length;i++){
  const a=lanes[i-1],b=lanes[i];
  for(let j=1;j<divisions.length;j++){
   const l=divisions[j-1],r=divisions[j];
   face(stone,point(a,l*a.r),point(b,l*b.r),point(b,r*b.r),point(a,r*a.r));
  }
  for(const s of [-1,1]){
   const da=s*(a.r+.093),db=s*(b.r+.093),pa=point(a,da),pb=point(b,db);
   face(kerb,point(a,s*a.r),point(b,s*b.r),pb,pa);
   // Bed the outside stone face in the sloping soil along the whole curve.
   const corners=[pa,pb,point(b,db,-.32),point(a,da,-.32)];if(s>0)corners.reverse();
   kerb.quad(...corners);
  }
  distance+=Math.hypot(b.u-a.u,b.v-a.v);
  if(distance>=nextSlate&&b.v>13.25){
   const mid=(count%2?.15:-.13),half=.39+(count%3)*.042,t=.19+(count%2)*.025;
   const corner=(d,l)=>xyz(b.u+b.nx*(mid+d)+b.nz*l,.009,b.v+b.nz*(mid+d)-b.nx*l);
   face(slates,corner(-half,-t),corner(half,-t),corner(half,t),corner(-half,t));
   nextSlate+=1.48+(count++%3)*.19;
  }
 }
 for(const [key,g,col,mat] of [['pebbles',stone,'#aaa799',55],['edging',kerb,'#88887d',24],['insets',slates,'#74776e',24]]){
  engine.add('site-walk-linhu-'+key,g,M.identity(),col,[mat,154,0,0]);
 }
}
// The OIR front view shows inset dark flagstones flanking the near side of
// the basin, with continuous planted ground on both sides of the pebble path.
const oldCourtKey='050-central-court-paving';
function basinStones(warp,clip){
 let gravel;
 emitGround({add(key,geo){if(key==='site-walk-linhu-pebbles')gravel=geo;}});
 // Interpolate the finished, tessellated gravel itself. Sampling the TIN or
 // evaluating the smooth apron formula at new vertices can leave thin gaps.
 const bed=warp('site-walk-linhu-pebbles',gravel).v,out=[];
 for(const side of [-1,1]){
  const u=centre+side*1.18,v=basinV+.85;
  const ring=[[-.38,-.13],[-.23,-.23],[.27,-.19],[.39,-.06],[.31,.16],[-.03,.23],[-.34,.13]]
   .map(([du,dv])=>world(u+du,v+dv+side*du*.21));
  const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
  const l=Math.min(...xs),r=Math.max(...xs),n=Math.min(...zs),s=Math.max(...zs);
  for(let i=0;i<bed.length;i+=24){
   let poly=[0,8,16].map(k=>Array.from(bed.subarray(i+k,i+k+8)));
   if(poly.every(p=>p[0]<l)||poly.every(p=>p[0]>r)||poly.every(p=>p[2]<n)||poly.every(p=>p[2]>s))continue;
   for(let k=0;k<ring.length&&poly.length>=3;k++)poly=clip(poly,ring[k],ring[(k+1)%ring.length]);
   for(let j=1;j+1<poly.length;j++){
    const face=[poly[0],poly[j],poly[j+1]];
    if(Math.abs((face[1][0]-face[0][0])*(face[2][2]-face[0][2])-(face[2][0]-face[0][0])*(face[1][2]-face[0][2]))<1e-9)continue;
    for(const p of face)out.push(p[0],p[1]+.009,p[2],...p.slice(3));
   }
  }
 }
 return {v:Float32Array.from(out),detailWidth:0};
}
const stepKey='050-bamboo-entry-provisional-box',basinKey='050-bamboo-entry-provisional-entry-basin-profile';
const doorKey='050-court-center-south-050-bamboo-door-box',postKey='050-court-center-south-cyl10_1';
const bambooWoodKey='050-bamboo-entry-provisional-cyl8_1';
const bambooLeafKey='050-bamboo-entry-provisional-050-bamboo-fine-leaves';
const sourceKeys=new Set([stepKey,basinKey,doorKey,postKey,bambooWoodKey,bambooLeafKey]);
// The 30 original culms are emitted in bed order, each with five branches
// and 70 leaf quads. Ten of their base rings intersect the stone apron or kerb.
// Offsets follow the nearest outer kerb normal and leave room for adjacent stems.
const bambooRetreats=[
 [6,-.558,-.138],[9,-.627,-.114],[10,-.064,-.009],[12,-.713,-.023],[13,-.639,-.020],
 [21,.822,-.203],[24,.627,-.114],[25,.064,-.009],[27,.711,-.020],[28,.645,-.018]
];
function fitBamboo(key,rows,geometry){
 const wood=key===bambooWoodKey;
 const data=wood?rows.slice():rows;
 const mesh=wood?geometry:{...geometry,v:new Float32Array(geometry.v)};
 const stream=wood?data:mesh.v, stride=wood?28:8, offset=wood?12:0;
 const perCulm=wood?6:70*6;
 if(stream.length!==30*perCulm*stride)throw Error('Review the Linhuxuan culm, branch and leaf grouping');
 const origin=world(0,0);
 for(const [culm,du,dv] of bambooRetreats){
  const target=world(du,dv),dx=target[0]-origin[0],dz=target[1]-origin[1];
  for(let i=culm*perCulm*stride+offset,end=i+perCulm*stride;i<end;i+=stride){
   stream[i]+=dx;stream[i+2]+=dz;
  }
 }
 return {geometry:mesh,data,spatial:Y.Visibility.prepare(data,mesh),count:data.length/28};
}
function fit(key,rows,geometry){
 if(!sourceKeys.has(key))return null;
 if(key===bambooWoodKey||key===bambooLeafKey)return fitBamboo(key,rows,geometry);
 let data=rows.slice();
 if(key===doorKey){
  // Keep the original lower leaves and opening returns. The photographed
  // three glazed transoms and their joined lattice replace the old two lights.
  const kept=[];for(let i=0;i<data.length;i+=28)if(Math.abs(data[i+13]-3.385)>.02)kept.push(...data.subarray(i,i+28));
  data=new Float32Array(kept);
 }else for(let i=0;i<data.length;i+=28){
  if(key===basinKey){data[i+13]+=.238;continue;}
  const [u,v]=local(data[i+12],data[i+14]);
  if(key===postKey){
   if(Math.abs(Math.abs(u-centre)-1.54)>.05)continue;
   const [x,z]=world(u,6.69);data[i+12]=x;data[i+14]=z;
   for(const j of [0,2,8,10])data[i+j]*=1.51;
  }else if(v>9)data[i+13]+=.238;
  else if(v>7.7){
   const h=v>8?.242:.361;data[i+5]=h;data[i+13]=h*.5;
  }
 }
 return {geometry,data,spatial:Y.Visibility.prepare(data,geometry),count:data.length/28};
}
function emitDoor(engine){
 const pieces=new Map();
 function part(name,color,mat){
  if(!pieces.has(name))pieces.set(name,{g:new G.Geometry(),color,mat});
  return pieces.get(name).g;
 }
 const wood=part('timber','#784039',24),dark=part('lattice','#563d32',24),glass=part('transom-glass','#989c8f',5);
 const red=part('beam','#913a2d',24),blue=part('paint-blue','#4d6987',24);
 const buff=part('paint-ochre','#c39b62',24),light=part('paint-light','#acaeb1',24);
 function plaque(g,outline,v,thickness){
  const ps=outline.map(([u,h])=>xyz(u,h,v)),back=outline.map(([u,h])=>xyz(u,h,v-thickness));
  // A fan about the front-face centre is appropriate for these convex motifs.
  const mid=M.mul(ps.reduce((a,b)=>M.add(a,b),[0,0,0]),1/ps.length);
  for(let i=0;i<ps.length;i++){const k=(i+1)%ps.length;g.tri(mid,ps[i],ps[k]);g.quad(back[i],back[k],ps[k],ps[i]);}
 }
 function rect(g,u,y,w,h,v,t){plaque(g,[[u-w/2,y-h/2],[u+w/2,y-h/2],[u+w/2,y+h/2],[u-w/2,y+h/2]],v,t);}
 function rail(g,a,b,width,v,thickness){
  const du=b[0]-a[0],dh=b[1]-a[1],scale=.5*width/Math.hypot(du,dh),dx=-dh*scale,dy=du*scale;
  plaque(g,[[a[0]-dx,a[1]-dy],[b[0]-dx,b[1]-dy],[b[0]+dx,b[1]+dy],[a[0]+dx,a[1]+dy]],v,thickness);
 }
 // Fine inner rails sit inside the lower leaf lights.
 for(let j=0;j<4;j++){
  const x=centre+(j-1.5)*.508;
  for(const s of [-1,1]){
   rect(dark,x+s*.149,2.17,.018,1.52,6.325,.035);
   rect(dark,x,2.17+s*.752,.310,.020,6.325,.035);
  }
 }
 const railY=3.385;
 for(let bay=-1;bay<=1;bay++){
  const u=centre+bay*.673,w=.627,h=.552;
  rect(glass,u,railY,w,h,6.29,.024);
  for(const side of [-1,1])rect(wood,u+side*(w+.02)/2,railY,.039,h+.07,6.417,.09);
  for(const side of [-1,1])rect(wood,u,railY+side*(h+.026)/2,w,.044,6.417,.09);
  // Shared horizontal and vertical edges run only once. Four chamfers per
  // cell form the small diamonds between adjacent octagonal lights.
  const cw=w/3,ch=h/2,cut=.047;
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){
   const l=u-w/2+i*cw,r=l+cw,b=railY-h/2+j*ch,t=b+ch;
   const outline=[[l+cut,b],[r-cut,b],[r,b+cut],[r,t-cut],[r-cut,t],[l+cut,t],[l,t-cut],[l,b+cut]];
   for(let k=0;k<8;k++)if(!(k===4&&j===0)&&!(k===2&&i<2))rail(dark,outline[k],outline[(k+1)%8],.012,6.375,.031);
  }
 }
 for(const side of [-1,1]){
  const u=centre+side*1.54;
  engine.add('linhu-column-bases',G.cylinder(20,.91),M.transform(xyz(u,.477,6.69),[.208,.085,.208]),'#c1bdae',[24,154,0,0]);
 }
 rect(red,centre,3.83,3.57,.28,6.89,.26);
 rect(blue,centre,4.007,3.70,.10,6.92,.27);
 rect(buff,centre,3.974,3.67,.020,6.933,.02);
 for(let j=-8;j<=8;j++){
  const x=centre+j*.203;
  rect(buff,x,4.007,.071,.049,6.934,.013);rect(blue,x,4.010,.043,.031,6.939,.008);
 }
 // The stepped outline and colour bands are legible in the university
 // photograph. The small central painted scene cannot be reconstructed.
 for(const [n,g] of [[0,buff],[1,blue],[2,light]]){
  const v=6.919+n*.008,t=.012;
  for(let i=0;i<4;i++)rect(g,centre,3.905-i*.038+n*.009,.99-i*.127-n*.084,.061,v,t);
 }
 for(const sign of [-1,1]){
  const u=centre+sign*1.48;
  for(let j=0;j<3;j++){
   rect(j===2?buff:blue,u-sign*j*.043,3.665+j*.045,.25+j*.107,.063,6.911,.13);
   rect(light,u-sign*j*.043,3.665+j*.045,.10+j*.042,.014,6.922,.014);
  }
 }
 for(const [key,{g,color,mat}] of pieces)engine.add('linhu-door-'+key,g,M.identity(),color,[mat,154,0,0]);
}
function emitBamboo(engine){
 const rng=M.rng(50154),stems=new G.Geometry(),nodes=new G.Geometry(),shade=new G.Geometry(),sun=new G.Geometry();
 function tube(g,a,b,r,R,n){
  const axis=M.norm(M.sub(b,a)),side=M.norm(M.cross(axis,[0,0,1])),front=M.cross(axis,side);
  const ring=(p,h,i)=>M.add(p,M.add(M.mul(side,h*Math.cos(i*2*Math.PI/n)),M.mul(front,h*Math.sin(i*2*Math.PI/n))));
  for(let i=0;i<n;i++)g.quad(ring(a,r,i+1),ring(a,r,i),ring(b,R,i),ring(b,R,i+1));
 }
 for(let culm=0;culm<4;culm++){
  const bx=(rng()-.5)*.61,bz=(rng()-.5)*.64,h=2.95+rng()*1.78,lean=.31+rng()*.67;
  const along=t=>[bx+lean*t*t,h*t,bz+Math.sin(culm+1)*.28*t*t];
  for(let j=0;j<9;j++){
   const lo=j/9,hi=(j+1)/9,a=along(lo),b=along(hi),r=.023-.012*lo,R=.023-.012*hi;
   tube(stems,a,b,r,R,7);
   if(j)tube(nodes,a,along(lo+.004),r*1.25,r*1.2,7);
   if(j<3)continue;
   for(let twig=0;twig<2;twig++){
    const ang=culm*2.4+j*1.89+twig*2.86,dx=Math.cos(ang),dz=Math.sin(ang),length=.46+rng()*.59;
    const tip=t=>[a[0]+t*length*dx,a[1]+.32*t-.50*t*t,a[2]+t*length*dz];
    tube(stems,a,tip(.5),.009,.006,5);tube(stems,tip(.5),tip(1),.006,.002,5);
    for(let k=1;k<=7;k++)for(const sign of [-1,1]){
     const p=tip((k-.10*rng())/8),theta=ang+sign*(.38+rng()*.72),ux=Math.cos(theta),uz=Math.sin(theta);
     const len=.19+rng()*.19,width=.017+rng()*.015,drop=.09+rng()*.16;
     const q=(t,side,y)=>[p[0]+len*t*ux-width*side*uz,p[1]+y,p[2]+len*t*uz+width*side*ux];
     const a1=q(.43,1,-.14*drop),ridge=q(.48,0,-.07*drop),b1=q(.49,-1,-.16*drop),end=q(1,0,-drop);
     const g=(culm+j+k+twig)%3?shade:sun;g.tri(p,a1,ridge);g.tri(a1,end,ridge);g.tri(p,ridge,b1);g.tri(ridge,end,b1);
    }
   }
  }
 }
 // Mapped wings bound the two beds. Each patch shares its meshes across
 // clumps while preserving independent orientation, height and stem joints.
 // The first clump retreats 0.20 m to clear the kerb. Each clump's four
 // root rings share one transform with its stems, nodes and leaves. Bed
 // their highest edge 6–8 mm into the existing sloping soil triangles.
 for(const [u,v,h,rot,burial] of [
  [12.502,8.351,.99,.35,.018],[11.4,9.8,1.12,-.41,.031],[12.5,11.9,1.03,.52,.021],
  [11.7,13.4,1.16,-.12,.022],[12.9,15.1,1.04,.66,.018],[12.4,16.6,.91,-.7,.017],
  [17.9,8.7,1.16,2.97,.012],[18.8,10.1,1.04,2.67,.015],[18.3,12.0,1.12,3.42,.015],
  [18.5,14.1,1.06,2.80,.014],[17.4,15.7,.96,3.46,.029],[17.8,17.2,.89,2.91,.023]
 ]){
  const [x,z]=world(u,v),m=M.transform([x,Y.Landscape42.elevation(x,z)+.012-burial,z],[h,h,h],rot);
  for(const [key,g,col,mat] of [['culms',stems,'#778666',24],['nodes',nodes,'#9b9e73',24],['shade',shade,'#4d7452',3],['light',sun,'#6f925a',3]]){
   engine.add('linhu-bamboo-'+key,g,m,col,[mat,154,0,0]);
  }
 }
}
function emitFurniture(engine){
 const frame=new G.Geometry(),sign=new G.Geometry(),ink=new G.Geometry();
 function block(g,x,y,z,w,h,d){
  const f=(a,b,c)=>[x+a*w,y+b*h,z+c*d],a=.5;
  g.quad(f(-a,-a,a),f(a,-a,a),f(a,a,a),f(-a,a,a));g.quad(f(a,-a,-a),f(-a,-a,-a),f(-a,a,-a),f(a,a,-a));
  g.quad(f(-a,-a,-a),f(-a,-a,a),f(-a,a,a),f(-a,a,-a));g.quad(f(a,-a,a),f(a,-a,-a),f(a,a,-a),f(a,a,a));
  g.quad(f(-a,a,a),f(a,a,a),f(a,a,-a),f(-a,a,-a));
 }
 for(const s of [-1,1])block(frame,s*.38,.43,0,.046,.86,.05);
 block(frame,0,.867,0,.88,.048,.070);block(frame,0,.235,0,.80,.033,.045);
 block(sign,0,.537,0,.728,.336,.027);
 // Original stroke paths for the two lines visible on the university sign.
 // These are local vector strokes, so the lettering also works offline.
 const glyphs={
  '临':['2,2 2,10','4.5,1 4.5,12','7.8,1 6.1,4.3','7.0,3 12.5,3','8.5,4.4 10.3,5.9','6.7,7.0 12.0,7.0 12.0,11.6 6.7,11.6 6.7,7.0','9.35,7 9.35,11.5'],
  '湖':['1,2 2.5,3','0.6,5.3 2.1,6.2','1.1,11.6 3.1,8.0','3.5,4.4 8.1,4.4','5.8,1.0 5.8,7.2','3.9,7.3 7.6,7.3 7.6,10.9 3.9,10.9 3.9,7.3','9.1,2 12.4,2 12.4,11.4 11.7,12 10.7,11.7','9.1,2 9.1,6.8 8.9,9.6 8.2,11.7','9.2,5.0 12.2,5.0','9.2,7.8 12.2,7.8'],
  '轩':['1,3 6.9,3','4.7,1 2.1,7.4 6.8,7.4','4.8,5.0 4.8,12','1.1,10.3 7.0,9.2','7.4,2.6 12.4,2.6','7,6.3 12.9,6.3','9.9,2.8 9.9,12'],
  L:['0,0 0,6 4,6'],I:['2,0 2,6'],N:['0,6 0,0 4,6 4,0'],H:['0,0 0,6','4,0 4,6','0,3 4,3'],
  U:['0,0 0,5 1,6 3,6 4,5 4,0'],X:['0,0 4,6','4,0 0,6'],A:['0,6 2,0 4,6','1,4 3,4']};
 function stroke(points,x,y,scale,weight){
  const path=points.split(' ').map(pair=>pair.split(',').map(Number));
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
   const px=dy*weight/len,pz=dx*weight/len;
   const q=(v,s)=>[x+v[0]*scale+s*px,y-v[1]*scale+s*pz,.0145];
   ink.quad(q(a,1),q(a,-1),q(b,-1),q(b,1));
  }
 }
 for(const [j,char] of [...'临湖轩'].entries())for(const path of glyphs[char])stroke(path,-.297+j*.233,.637,.0100,.0040);
 let xt=-.294;for(const c of 'LIN HU XUAN'){
  if(c!==' ')for(const path of glyphs[c])stroke(path,xt,.469,.0080,.0035);
  xt+=c===' '?.037:.056;
 }
 function pose(u,v,r){const [x,z]=world(u,v);return M.transform([x,Y.Landscape42.elevation(x,z),z],[1,1,1],r);}
 const stand=pose(13.03,17.52,-.48);
 for(const [key,g,col] of [['sign-frame',frame,'#b7b7a9'],['enamel',sign,'#dadbd2'],['sign-lettering',ink,'#345754']]){
  engine.add('linhu-garden-'+key,g,stand,col,[24,154,0,0]);
 }
 // The heritage photograph shows a second pale, short-legged panel farther
 // down the opposite verge. Only the circular mark and diagonal are legible.
 const panel=new G.Geometry(),mark=new G.Geometry(),small=pose(17.58,12.72,-.33);
 for(const x of [-.18,.18])block(panel,x,.19,0,.027,.38,.032);
 block(panel,0,.50,0,.47,.32,.034);
 const circle=(i,r)=>[Math.cos(i*Math.PI/8)*r,.50+Math.sin(i*Math.PI/8)*r,.0185];
 for(let i=0;i<16;i++)mark.quad(circle(i,.112),circle(i+1,.112),circle(i+1,.092),circle(i,.092));
 mark.quad([-.083,.569,.019],[.069,.417,.019],[.083,.431,.019],[-.069,.583,.019]);
 engine.add('linhu-garden-verge-panel',panel,small,'#c9c8b3',[24,154,0,0]);
 engine.add('linhu-garden-verge-mark',mark,small,'#965e4c',[24,154,0,0]);
 const metal=new G.Geometry(),lens=new G.Geometry();
 block(metal,0,.132,0,.045,.264,.045);
 function courses(g,levels){
  const pt=(i,r,h)=>[Math.sin((i+.5)*Math.PI/2)*r,h,Math.cos((i+.5)*Math.PI/2)*r];
  for(let j=1;j<levels.length;j++)for(let k=0;k<4;k++){
   const [a,y]=levels[j-1],[b,h]=levels[j];g.quad(pt(k,a,y),pt(k+1,a,y),pt(k+1,b,h),pt(k,b,h));
  }
 }
 courses(metal,[[.030,.24],[.089,.267],[.092,.29]]);courses(lens,[[.079,.286],[.115,.412]]);
 courses(metal,[[.13,.411],[.13,.426],[.065,.475],[.018,.481],[.008,.504]]);
 for(const [u,v] of [[5.7,22.72],[9.95,18.95],[14.55,18.8],[16.86,13.95]]){
  const m=pose(u,v,.2);engine.add('linhu-garden-lanterns',metal,m,'#495451',[24,154,0,0]);
  engine.add('linhu-garden-lantern-glass',lens,m,'#b3afa0',[24,154,0,0]);
 }
}
function visitorPath(roadEnd){
 const path=[roadEnd.slice()];
 for(const s of stations().slice(1)){
  if(s.v<8.61)break;
  // Keep to the inner edge opposite the lamp at the last bend, then
  // pass left of the basin as the pictured pebble walk widens.
  const lamp=.24*M.smooth(M.clamp(1-Math.hypot(s.u-14.14,s.v-18.41)/2,0,1));
  const basin=1.58*M.smooth(M.clamp((14.4-s.v)/3.2,0,1));
  path.push(world(s.u-basin-s.nx*lamp,s.v-s.nz*lamp));
 }
 path.push(world(13.62,8.61));
 return path;
}
function guideHeight(x,z,terrain,anchor){
 const [u,v]=local(x,z),entry=pathControls[0];
 // The mapped two-metre path turns into the narrower garden path. Match
 // its incoming highlight across the corner, then follow the actual paving.
 const t=M.smooth(M.clamp((Math.hypot(u-entry[0],v-entry[1])-1.05)/1.7,0,1));
 return (terrain+.32)*(1-t)+(floorHeight(x,z,terrain,anchor)+.032)*t;
}
function approach(){
 const p=world(15.06,17.38),q=world(centre,6.64);
 return {p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:.029};
}
const landing={pickId:154,ring:[[13.66,6.29],[16.74,6.29],[16.74,7.35],[13.66,7.35],[13.66,6.29]].map(([u,v])=>world(u,v))};
function collectLanding(key,geometry,rows,Y,floor,wall){
 const support=key===stepKey;
 if(!support&&key!==doorKey&&key!==postKey&&key!=='linhu-column-bases')return;
 const vs=geometry().v;
 for(let i=0;i<rows.length;i+=28){
  const m=rows.subarray(i,i+28);
  if(m[21]!==154)continue;
  const [u,v]=local(m[12],m[14]);
  if(u<13.4||u>17||v>7.38||v<6.15)continue;
  for(let j=0;j<vs.length;j+=24){
   const tri=[0,8,16].map(k=>M.apply(m,[vs[j+k],vs[j+k+1],vs[j+k+2],1]).slice(0,3));
   const normal=M.cross(M.sub(tri[1],tri[0]),M.sub(tri[2],tri[0])),length=Math.hypot(...normal);
   if(support&&normal[1]>.999*length)floor(154,tri);
   else if(!support&&Math.abs(normal[1])<.06*length)wall(154,tri);
  }
 }
}
function emit(engine){emitGround(engine);emitDoor(engine);emitBamboo(engine);emitFurniture(engine);}
Y.LinhuCourt={oldCourtKey,basinStones,landing,collectLanding,world,local,floorHeight,guideHeight,visitorPath,stations,sourceKeys,stepKey,basinKey,bambooLeafKey,fit,emit,approach,pineId,pinePoint};
})(YY);
