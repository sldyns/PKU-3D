/* Street-level details of New Sun and the Centennial Hall. Measurements that
 * are absent from the photographs are proportional fits in the existing frames. */
YY.NewSunTablet={u:61.22,v:56.64,width:4.12,height:4.12*300/652,bottom:.29};
(function(Y){'use strict';
const M=Y.M,G=Y.Geo,plaque=Y.NewSunTablet;
const hallKey='hall45-band151-stone';
const close=(a,b)=>Math.abs(a-b)<.006;
function sunMatrix(u,y,v,scale=[1,1,1],yaw=0){
 const model=Y.StudentCenterSouth46,p=model.world([u,v]),axis=model.world([u+1,v]);
 return M.transform([p[0],y,p[1]],scale,Math.atan2(p[1]-axis[1],axis[0]-p[0])+yaw);
}
function inkGeometry(data){
 const g=new G.Geometry(),w=plaque.width,h=plaque.height,[width,height]=data.size;
 const vertex=i=>[(data.points[2*i]/width-.5)*w,(.5-data.points[2*i+1]/height)*h,0];
 for(let i=0;i<data.triangles.length;i+=3){
  let a=vertex(data.triangles[i]),b=vertex(data.triangles[i+1]),c=vertex(data.triangles[i+2]);
  if((b[0]-a[0])*(c[1]-a[1])<(c[0]-a[0])*(b[1]-a[1]))[b,c]=[c,b];
  g.tri(a,b,c);
 }
 return g;
}
// A single revolved section for each fixture, including the overhanging head
// and its underside. Radii and heights are in metres.
function turned(profile,sides){
 const g=new G.Geometry(),point=([r,y],angle)=>[r*Math.cos(angle),y,r*Math.sin(angle)];
 for(let j=1;j<profile.length;j++)for(let i=0;i<sides;i++){
  const a=i*2*Math.PI/sides,b=(i+1)*2*Math.PI/sides;
  const low=profile[j-1],high=profile[j];
  if(low[0])g.tri(point(low,b),point(low,a),point(high,a));
  if(high[0])g.tri(point(low,b),point(high,a),point(high,b));
 }
 return g;
}
function emitStudent(engine){
 const cube=G.box(),stone=Y.SiteFabric.bevelBox([.010,.004,.002]),id=195;
 const add=(key,g,m,c,mat)=>engine.add(key,g,m,c,[mat,id,0,0]);
 const box=(key,u,y,v,d,h,w,c,mat=24)=>add(key,cube,sunMatrix(u,y,v,[d,h,w]),c,mat);
 const {u,v,width,height,bottom}=plaque,mid=bottom+height/2;
 add('new-sun-stele-stone',stone,sunMatrix(u+.17,mid,v,[.30,height,width]),'#b7afa8',21);
 add('new-sun-stele-stone',stone,sunMatrix(u+.18,.205,v,[.48,.17,width+.26]),'#a39a90',21);
 add('new-sun-stele-inscription',inkGeometry(Y.NewSunInscription),sunMatrix(u+.323,mid,v,[1,1,1],Math.PI/2),'#963138',38);
 // The horizontal bars divide both the broad central window and narrow,
 // recessed upper lights. They meet the original jambs without sealing a bay.
 const centre=28.713;
 for(const offset of [0,-5.65,5.65,-9.25,9.25,-12.85,12.85,-16.45,16.45]){
  const wide=offset===0;
  for(const y of [6.97,8.53]){
   box('new-sun-transoms',40.759,y,centre+offset,.085,.078,wide?6.34:1.84,'#594a40',6);
  }
 }
 // Each nosing returns over the riser, leaving the full established tread
 // elevation and both 2.30 m passages available to the walking controller.
 const spec=Y.StudentCenter195SideStairs,g=new G.Geometry();
 for(const plan of spec.plans)for(let j=0;j<spec.steps;j++){
  const edge=plan.start+plan.side*(j+1)*spec.tread;
  const h=spec.top-(spec.top-spec.floor)*(j+1)/spec.steps;
  const q=(offset,y,s)=>[spec.u+offset,y,edge+plan.side*s],l=-spec.width/2+.038,r=-l;
  const tread=[q(l,h+.004,-.045),q(l,h+.004,0),q(r,h+.004,0),q(r,h+.004,-.045)];
  const riser=[q(l,h+.004,0),q(l,h-.023,.001),q(r,h-.023,.001),q(r,h+.004,0)];
  if(plan.side<0){tread.reverse();riser.reverse();}
  g.quad(...tread,[0,1,0]);g.quad(...riser,[0,0,plan.side]);
 }
 add('new-sun-stair-edges',g,sunMatrix(0,0,0),'#acb1aa',24);
 // In the 2025 east-entry photograph the two tapering posts stand at the
 // street ends of the rails. Their faceted shoes and caps catch the sunlight.
 const bollard=new G.Geometry();
 const shoe=(u,v,h,shift=0)=>{
  const cut=Math.min(u,v)*.34;
  return [[-u+cut,-v],[u-cut,-v],[u,-v+cut],[u,v-cut],[u-cut,v],[-u+cut,v],[-u,v-cut],[-u,-v+cut]]
   .map(([x,z])=>[x+shift,h,z]);
 };
 const profiles=[shoe(.31,.36,0),shoe(.31,.36,.039),shoe(.279,.327,.091),shoe(.25,.279,.105),
  shoe(.172,.215,1.06,-.04),shoe(.152,.192,1.06,-.04),shoe(.148,.183,1.115,-.04),
  shoe(.184,.219,1.13,-.04),shoe(.177,.21,1.16,-.04)];
 for(let j=1;j<profiles.length;j++)for(let i=0;i<8;i++){
  const k=(i+1)%8,a=profiles[j-1],b=profiles[j];bollard.quad(a[i],b[i],b[k],a[k]);
 }
 const rim=profiles.at(-1);
 for(let i=0;i<8;i++)bollard.tri(rim[i],[-.04,1.215,0],rim[(i+1)%8]);
 for(const [u,v] of [[64.81,34.72],[63.89,22.28]])
  add('new-sun-entrance-bollards',bollard,sunMatrix(u,.16,v),'#42413c',29);
 // The photograph places a low planted strip by the plinth. Individual stems
 // and the breaks in the brick edging are landscape fits.
 const leaves=new G.Geometry(),rng=M.rng(19557);
 for(let i=0;i<29;i++){
  const a=i*2.39996,extent=.15+rng()*.23,h=.21+rng()*.3;
  const stem=t=>[Math.cos(a)*extent*t,h*(1.32*t-.32*t*t),Math.sin(a)*extent*t];
  for(const t of [.28,.50,.72,.91])for(const side of [-1,1]){
   const p=stem(t),b=a+side*.67,l=.085+.074*rng(),width=.017+.016*rng();
   const mid=[p[0]+Math.cos(b)*l*.47,p[1]+.031,p[2]+Math.sin(b)*l*.47],n=[-Math.sin(b)*width,0,Math.cos(b)*width];
   const tip=[p[0]+Math.cos(b)*l,p[1]+.024,p[2]+Math.sin(b)*l];
   leaves.tri(p,M.add(mid,n),tip);leaves.tri(p,tip,M.sub(mid,n));
  }
 }
 for(const side of [-1,1])for(let i=0;i<7;i++){
  const k=.69+.28*rng(),atV=v+side*(width*.47+.24*i);
  add('new-sun-stele-shrubs',leaves,sunMatrix(u+.56+rng()*.12,.09,atV,[k,k,k],rng()*6.28),i%2?'#708351':'#617d4a',38);
 }
 for(const side of [-1,1])for(let j=0;j<6;j++)
  box('new-sun-bed-edging',u+.83,.144,v+side*(width*.42+j*.31),.115,.19,.301,'#9b8a7d',21);
 const paving=new G.Geometry();
 // Link the existing forecourt, stair landings and plaque approach at street level.
 // The narrow frontage path stops outside the gate of each stair and the planted verge.
 function strip(u0,u1,v0,v1){
  const uv=[[u0,v0],[u0,v1],[u1,v1],[u1,v0]];
  const points=uv.map(([a,b])=>{const [x,z]=Y.StudentCenterSouth46.world([a,b]);return [x,.158,z];});
  for(const [a,b,c] of [[0,1,2],[0,2,3]])paving.tri(points[a],points[b],points[c],[uv[a],uv[b],uv[c]]);
 }
 strip(61.39,64.40,7.90,20.50);strip(61.39,64.40,36.92,49.54);strip(62.10,64.40,49.54,63.60);
 add('site-walk-student-frontage',paving,M.identity(),'#b8afa1',55);
}
function clippedEvergreen(){
 const body=new G.Geometry(),sprays=new G.Geometry(),rng=M.rng(450195);
 // Branches spiral up the short trunk. Each has a shaded inner tuft and
 // overlapping, alpha-tested needle sprays extending past its silhouette.
 for(let i=0;i<64;i++){
  const t=(i+.3)/64,a=i*2.39996+(rng()-.5)*.48,c=Math.cos(a),s=Math.sin(a);
  const y=.14+.78*t,reach=(.315*Math.pow(1-t,.65)+.017)*(.82+rng()*.22);
  const mid=reach*.65,radial=reach*.53+.024,span=reach*.42+.024,h=.043+(1-t)*.052;
  const centre=[c*mid,y,s*mid],at=(along,up,across)=>[centre[0]+along*c-across*s,centre[1]+up+.12*along,centre[2]+along*s+across*c];
  const point=(row,col)=>{
   const v=row*Math.PI/5,u=col*2*Math.PI/9,sv=Math.sin(v),jitter=1+.06*Math.sin(u*3+i);
   const dx=sv*Math.cos(u),dz=sv*Math.sin(u),dy=Math.cos(v);
   const p=at(dx*radial*.73*jitter,dy*h*.78,dz*span*.73*jitter);
   const normal=M.norm([c*dx-s*dz,dy*.55+.42,s*dx+c*dz]);
   return {p,normal};
  };
  for(let j=0;j<5;j++)for(let k=0;k<9;k++){
   const tl=point(j,k),tr=point(j,k+1),bl=point(j+1,k),br=point(j+1,k+1);
   if(j)body.tri(tl.p,tr.p,bl.p,undefined,[tl.normal,tr.normal,bl.normal]);
   if(j<4)body.tri(tr.p,br.p,bl.p,undefined,[tr.normal,br.normal,bl.normal]);
  }
  for(let j=0;j<28;j++){
   const az=rng()*Math.PI*2,up=rng()*2-1,rim=Math.sqrt(1-up*up),r=.70+.31*rng();
   const p=at(Math.cos(az)*rim*radial*r,up*h*r,Math.sin(az)*rim*span*r);
   const n=M.norm([Math.cos(a+az)*.65,.35+.58*rng(),Math.sin(a+az)*.65]),right=M.norm(M.cross(n,[0,1,0])),lift=M.cross(n,right);
   const width=.027+.024*rng(),height=width*(.71+.51*rng());
   const corner=(x,y)=>M.add(p,M.add(M.mul(right,x*width),M.mul(lift,y*height)));
   sprays.quad(corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1),n);
  }
 }
 return {body,sprays};
}
function emitHallReturns(engine,at){
 // The two angled returns are actual footprint edges. The previous pair of
 // window rows remains at the back of a projecting, two-level stone gallery.
 const f=Y.CAMPUS.features.find(f=>f.properties.pickId===45),ring=f.geometry.coordinates[0];
 const near=at(0,64),cube=G.box(),paving=new G.Geometry();
 for(const [inside,end,bays] of [[4,3,3],[6,8,4]]){
  const a=ring[inside],b=ring[end],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
  if(len<12||len>20)throw Error('Review the two Centennial Hall angled returns');
  const t=[dx/len,dz/len],n=[-t[1],t[0]];
  if(n[0]*(near[0]-a[0])+n[1]*(near[1]-a[1])<0){n[0]*=-1;n[1]*=-1;}
  const q=(s,d)=>[a[0]+t[0]*s+n[0]*d,a[1]+t[1]*s+n[1]*d],yaw=Math.atan2(n[0],n[1]);
  function block(key,s,y,d,w,h,depth,col,mat){
   const [x,z]=q(s,d);engine.add('centennial-return-'+key,cube,M.transform([x,y,z],[w,h,depth],yaw),col,[mat,45,0,0]);
  }
  const bay=len/bays;
  for(let i=0;i<bays;i++){
   const s=(i+.5)*bay;
   block('glazing',s,3.35,.45,bay-.12,5.96,.10,'#485950',5);
   block('glazing',s,9.31,.45,bay-.12,2.49,.10,'#4f605b',5);
   block('metal',s,2.23,.516,bay-.17,.065,.041,'#717770',9);
   for(const offset of [-.25,0,.25])block('metal',s+bay*offset,3.31,.516,.056,5.92,.041,'#717770',9);
  }
  for(let i=0;i<=bays;i++){
   if(i===0||i===bays){block('stone',i*bay,5.67,1.03,.74,11.04,1.43,'#d1c6b7',14);continue;}
   for(const off of [-.31,.31])block('stone',i*bay+off,5.68,1.01,.26,11.06,1.45,'#d1c6b7',14);
  }
  block('stone',len/2,7.25,1.04,len,1.64,1.48,'#d1c6b7',14);
  block('stone',len/2,11.21,.85,len+.12,1.14,1.95,'#d5caba',14);
  block('stone',len/2,11.83,.35,len+.24,.16,3.05,'#c1b8aa',24);
  // The gallery apron ends precisely at the main pavement. Seams follow
  // the GIS edge rather than an arbitrary rotation of the whole plaza.
  const uv=[[0,-.04],[len,-.04],[len,2.78],[0,2.78]];
  const p=uv.map(([s,d])=>{const [x,z]=q(s,d);return [x,.224,z];});
  for(const [i,j,k] of [[0,1,2],[0,2,3]]){
   if(M.cross(M.sub(p[j],p[i]),M.sub(p[k],p[i]))[1]>0)paving.tri(p[i],p[j],p[k],[uv[i],uv[j],uv[k]]);
   else paving.tri(p[i],p[k],p[j],[uv[i],uv[k],uv[j]]);
  }
 }
 engine.add('site-walk-hall-galleries',paving,M.identity(),'#cfc1b2',[55,45,0,0]);
}
// The fitted colonnade supplies the same transform in both scene paths.
function emitHall(engine,root){
 if(!root||root.length<16)throw Error('Missing Centennial Hall front registration');
 const frame=root.slice(0,16),cube=G.box(),r=Math.atan2(-frame[2],frame[0]);
 const matrix=(x,y,z,scale=[1,1,1])=>M.multiply(frame,M.transform([x,y,z],scale,0));
 const at=(x,z)=>{const p=M.apply(frame,[x,0,z,1]);return [p[0],p[2]];};
 const add=(key,g,m,c,mat)=>engine.add(key,g,m,c,[mat,45,0,0]);
 const box=(key,x,y,z,w,h,d,c,mat=24)=>add(key,cube,matrix(x,y,z,[w,h,d]),c,mat);
 emitHallReturns(engine,at);
 // A sloping glazed strip, recessed behind the re-dressed sandstone fascia.
 const glass=new G.Geometry();
 glass.quad([-33,12.33,30.33],[33,12.33,30.33],[33,13.56,27.83],[-33,13.56,27.83]);
 add('centennial-clerestory-glass',glass,frame,'#7d9296',5);
 box('centennial-cornice',0,12.28,28.53,70.35,.14,4.63,'#c5bab0');
 box('centennial-cornice',0,13.55,27.82,66.25,.11,.21,'#b2ada6');
 const ribs=new G.Geometry();
 for(let i=0;i<=42;i++){
  const x=-33+66*i/42;
  ribs.quad([x-.042,12.35,30.344],[x+.042,12.35,30.344],[x+.042,13.58,27.844],[x-.042,13.58,27.844]);
 }
 add('centennial-clerestory-ribs',ribs,frame,'#a8aba7',9);
 // The hipped side roofs meet two window bands set back from the main
 // portico. At the mapped front cut the legacy side walls have no end face.
 for(const side of [-1,1]){
  const x=28*side;
  box('centennial-cornice',x,12.73,29.73,13.92,.92,.56,'#d5cbbb',14);
  box('centennial-shoulder-glass',x,13.93,29.56,13.6,1.43,.10,'#617779',5);
  box('centennial-cornice',x,14.72,29.73,14.02,.17,.56,'#c4bcad');
  for(let i=0;i<=6;i++)box('centennial-shoulder-mullions',x-6.74+i*2.247,13.93,29.66,i===0||i===6?.26:.083,1.50,.20,'#837e72',9);
 }
 // The tower photograph shows three recessed vertical slots on either side
 // of the octagonal window. Stone returns give them depth in oblique light.
 for(const side of [-1,1]){
  const outer=[5.45,18.7],axes=[7,12,17],half=.44,lo=14.38,hi=26.27;
  let left=outer[0];
  for(const x of axes){
   box('centennial-tower-stone',side*(left+x-half)/2,(lo+hi)/2,14.82,x-half-left,hi-lo,.44,'#dfd8c8',14);
   box('centennial-tower-recess',side*x,(lo+hi)/2,14.80,2*half,hi-lo,.05,'#b4a998',14);
   left=x+half;
  }
  box('centennial-tower-stone',side*(left+outer[1])/2,(lo+hi)/2,14.82,outer[1]-left,hi-lo,.44,'#dfd8c8',14);
  for(const [y,h] of [[hi+.27,.54],[lo-.18,.36]])box('centennial-tower-stone',side*(outer[0]+outer[1])/2,y,14.82,outer[1]-outer[0],h,.44,'#dfd8c8',14);
 }
 // The plain stone allowance and the narrow moulding surround the complete
 // photographed field. The front is a separate lit face for the carved stone.
 const surround=new G.Geometry(),profile=[[4.18,1.675,30.801],[4.00,1.62,30.827],[3.94,1.59,30.872],[3.87,1.57,30.849]];
 const corners=([x,y,z])=>[[-x,10.225-y,z],[x,10.225-y,z],[x,10.225+y,z],[-x,10.225+y,z]];
 for(let j=1;j<profile.length;j++){
  const outer=corners(profile[j-1]),inner=corners(profile[j]);
  for(let i=0;i<4;i++){const next=(i+1)%4;surround.quad(outer[i],outer[next],inner[next],inner[i]);}
 }
 add('centennial-plaque-frame',surround,frame,'#c9c2b6',21);
 add('centennial-carved-stone',G.plane(),matrix(0,10.225,30.849,[7.74,3.14,1]),'#d1c9b9',59);
 // Rectangular and clipped-corner stone inlays around the polished central
 // platform. Split the faces at each band so the paving has no coplanar overlays.
 const surfaces=[new G.Geometry(),new G.Geometry()];
 // Jan 11 2026 WV02 shows the oblique southeast curb, the tapering approach
 // and the cross path. The west edge under the mature canopy is a visual fit.
 const boundary=[[-49.0,43.7],[-34.3,30.1],[34.3,30.1],[51.3,49.4],[2.3,101.0],[-48.5,50.0]];
 function clipped(poly){
  for(let i=0;i<boundary.length&&poly.length;i++){
   const a=boundary[i],b=boundary[(i+1)%boundary.length],side=q=>(b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0]);
   const next=[];
   for(let j=0;j<poly.length;j++){
    const p=poly[j],q=poly[(j+1)%poly.length],u=side(p),v=side(q);
    if(u>=0)next.push(p);
    if((u<0)!==(v<0)){const t=u/(u-v);next.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])]);}
   }
   poly=next;
  }
  return poly;
 }
 function surface(uv,tone){uv=clipped(uv);if(uv.length<3)return;
  const g=surfaces[tone],p=uv.map(([x,z])=>{const [u,v]=at(x,z);return [u,.205,v];});
  for(let i=1;i+1<p.length;i++){const a=p[0],b=p[i],c=p[i+1],tc=[uv[0],uv[i],uv[i+1]].map(([x,z])=>[x*.71,z*.69]);
   const ny=M.cross(M.sub(b,a),M.sub(c,a))[1];if(Math.abs(ny)<1e-9)continue;
   if(ny<0)g.tri(a,c,b,[tc[0],tc[2],tc[1]]);else g.tri(a,b,c,tc);
  }
 }
 // Sweep each rectangular or octagonal border between successive widths.
 const ring=(w,d,cut)=>[[-w+cut,-d],[w-cut,-d],[w,-d+cut],[w,d-cut],[w-cut,d],[-w+cut,d],[-w,d-cut],[-w,-d+cut]].map(([x,z])=>[x,z+49.5]);
 const panel=(x0,z0,x1,z1,t)=>surface([[x0,z0],[x1,z0],[x1,z1],[x0,z1]],t);
 const rings=[ring(18,9.8,.01),ring(17.55,9.35,.01),ring(13.1,7.35,3.4),ring(12.65,6.90,3.2)];
 for(let j=1;j<rings.length;j++)for(let k=0;k<8;k++){
  const t=(k+1)%8;surface([rings[j-1][k],rings[j-1][t],rings[j][t],rings[j][k]],j===2?0:1);
 }
 surface(rings[3],0);
 const xs=[-52,-27.3,-26.7,-18,18,26.7,27.3,52],zs=[34.08,39.7,59.3,65.6,66.12,74,74.45,83,83.45,101.1];
 for(let x=0;x+1<xs.length;x++)for(let z=0;z+1<zs.length;z++){
  if(x===3&&z===1)continue;
  if(x===3&&z===0){
   const lo=zs[z],hi=zs[z+1],gap=(hi-lo-2.4)/2;
   panel(-18,lo,18,lo+gap,0);panel(-18,hi-gap,18,hi,0);
   for(let col=0;col<6;col++){
    const left=-18+6*col;
    panel(left,lo+gap,left+1.8,hi-gap,0);panel(left+1.8,lo+gap,left+4.2,hi-gap,1);panel(left+4.2,lo+gap,left+6,hi-gap,0);
   }
   continue;
  }
  if(x===3&&[2,4,6].includes(z)){
   const lo=zs[z],hi=zs[z+1],mid=(hi+lo)/2,outer=(hi-lo)*.36,inner=outer-.32;
   panel(-18,lo,18,mid-outer,0);panel(-18,mid+outer,18,hi,0);
   panel(-18,mid-outer,-outer,mid+outer,0);panel(outer,mid-outer,18,mid+outer,0);
   panel(-outer,mid-outer,outer,mid-inner,1);panel(-outer,mid+inner,outer,mid+outer,1);
   panel(-outer,mid-inner,-inner,mid+inner,1);panel(inner,mid-inner,outer,mid+inner,1);panel(-inner,mid-inner,inner,mid+inner,0);
   continue;
  }
  panel(xs[x],zs[z],xs[x+1],zs[z+1],x===1||x===5||z===3||z===5||z===7?1:0);
 }
 for(const [i,c] of [[0,'#cfc1b2'],[1,'#68696a']])add('site-walk-hall-stone-'+i,surfaces[i],M.identity(),c,55);
 // Raised paired tree beds leave the centre and the side approaches open.
 const conifer=clippedEvergreen();
 for(const side of [-1,1]){
  const rot=-side*.69,c=Math.cos(rot),s=Math.sin(rot),centre=side*30.25;
  const planter=(x,z)=>[centre+c*x+s*z,71.6-s*x+c*z];
  const bed=M.multiply(frame,M.transform([centre,0,71.6],[1,1,1],rot));
  const item=(key,x,y,z,w,h,d,col,mat=24)=>add(key,cube,M.multiply(bed,M.transform([x,y,z],[w,h,d],0)),col,mat);
  item('centennial-treebed-stone',0,.48,0,9.6,.57,14.8,'#a89583');
  item('centennial-treebed-stone',0,.79,0,9.84,.14,15.04,'#bbab9a');
  item('centennial-treebed-soil',0,.869,0,9.0,.055,14.2,'#64694d',38);
  for(const z of [-4.8,.7,5.25])item('centennial-treebed-stone',side*4.55,1.09,z,.65,.50,2.75,'#a69b89');
  for(const dx of [-3,3])item('centennial-treebed-stone',dx,1.09,7.1,2.3,.50,.60,'#a69b89');
  for(const [j,[dx,dz,h,spread]] of [[-2.3,-4.2,2.5,1.10],[2.2,-2.6,3.2,1.12],[-2.15,2.1,3.5,1.07],[1.9,4.6,2.4,1.06]].entries()){
   const [u,v]=at(...planter(dx*side,dz)),a=r+rot+side*(j*2.40+.7),m=M.transform([u,.86,v],[h*spread,h,h*spread],a);
   for(const [part,mat,colour] of [['body',38,'#465944'],['sprays',46,'#637958']])add('centennial-pines-'+part,conifer[part],m,colour,mat);
  }
 }
 const lamp=turned([[0,0],[.11,0],[.11,.16],[.068,.23],[.052,3.8],[.064,3.86],[.32,3.90],[.54,3.98],[.51,4.035],[.085,4.05],[.045,4.14],[0,4.17]],18);
 for(const [x,z] of [[-7.8,74.6],[7.8,74.6],[7.8,62.8]]){
  const [u,v]=at(x,z);add('centennial-plaza-light',lamp,M.transform([u,.20,v],[1,1,1],r),'#5f625a',9);
 }
}
function fitHall(key,source,geometry){
 if(key==='hall45-band151-plaque'){
  const data=new Float32Array(source);
  if(data.length!==28||data[20]!==14||data[21]!==45)throw Error('Review the Centennial Hall plaque backing');
  for(const k of [0,1,2])data[k]*=.836;
  return {data,geometry,count:1,spatial:Y.Visibility.prepare(data,geometry)};
 }
 if(key!=='hall45-entry-box')return null;
 const data=new Float32Array(source),wscale=(52-.15)/73;
 let matched=0;
 for(let i=0;i<data.length;i+=28){
  const width=Math.hypot(data[i],data[i+2])/wscale,mat=data[i+20];
  if(data[i+21]!==45)continue;
  // Preserve the existing central polished platform seen in the 2023 and later
  // photographs, including its reflective top. Fit only its low exposed edge.
  if(close(width,17)&&mat===10&&close(data[i+5],1.07*.99788)){
   const base=data[i+13]-data[i+5]/2;data[i+5]*=.51/1.07;data[i+13]=base+.13+data[i+5]/2;matched++;
  }else if(close(width,16.5)&&mat===5&&data[i+5]<.07){
   data[i+13]-=.43*.99788;data.set(M.color('#666a66'),i+16);matched++;
  }else if(close(width,70)&&mat===14&&close(data[i+5],3.1*.99788)){
   const base=data[i+13]-data[i+5]/2;data[i+5]*=1.61/3.1;data[i+13]=base+data[i+5]/2;matched++;
  }
 }
 if(matched!==3)throw Error('Review the three Centennial Hall entry solids');
 return {data,geometry,count:data.length/28,spatial:Y.Visibility.prepare(data,geometry)};
}
// Both street photographs show the rear cornice immediately above the entry
// face. Use the same footprint and roof pitches as the prepared three-wing model.
function fitWestWing(key,source,geometry,profile){
 const h=Y.StudentCenterSouth46.heights,data=new Float32Array(source);
 const roof=/^studentcenter46-west-(?:hip|tile-lines|ridge-|soffit|ceiling)/.test(key);
 const base=key.includes('-above-atrium-')?h.glass:key.includes('-upper-masonry-')?h.wingEave:h.entrance;
 const scale=roof?(profile.westRidge-profile.westEave)/(h.westRidge-h.westEave)
                 :(profile.westEave-base)/(h.westEave-base);
 const from=roof?h.westEave:base,to=roof?profile.westEave:base;
 for(let i=0;i<data.length;i+=28){
  // Keep the existing stone base below the entrance floor.
  if(!roof&&data[i+13]<base)continue;
  for(const k of [1,5,9])data[i+k]*=scale;
  data[i+13]=to+(data[i+13]-from)*scale;
 }
 return {data,geometry,count:data.length/28,spatial:Y.Visibility.prepare(data,geometry)};
}
function emit(engine,hallFrame){
 emitStudent(engine);emitHall(engine,hallFrame||engine.buckets?.get(hallKey)?.instances);
}
Y.CentralLandmarks={emit,fitHall,fitWestWing,hallKey,plaque};
})(YY);
