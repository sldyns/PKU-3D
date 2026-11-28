/* Flower Temple tablets, west of Yannan 51, beside Yannan 66. The Haidian Museum catalogue gives
 * each component's dimensions, the south orientation and the five-metre
 * spacing. PKU Estates' paired photograph and the March 2025 Institute of
 * Area Studies photograph register the lane, carved heads and low barriers.
 * September 2013 panorama bearings register the pair between the two
 * buildings. The transition from the existing mapped road is a fitted curve.
 * https://www.haidianmuseum.com/p-1053.html
 * https://fdcb.pku.edu.cn/yyww/wwxx/77888035662e4e9ab1170a356c1dd4b3.htm
 * https://ias.pku.edu.cn/xwgg/xyxw/318b1108694044e79743419af58acd43.htm */
(function(Y){
'use strict';
const owner=838,axis=-133.1,station=328.5;
const stones=[
 {x:axis-2.5,z:station,shaft:[.85,1.38,.20],cap:[.90,.85,.23]},
 {x:axis+2.5,z:station,shaft:[.90,1.60,.20],cap:[.93,.90,.22]}
];
const guardHalf=[.89,1.28],pathKey='site-walk-yannan-flower-tablets',guardKey='yannan-flower-tablet-guards';
// The north-west ramp (#234) and existing north-south public path (#257)
// already meet. Keep that route, its two-metre width and its guide centreline.
// Register the five-metre pair 0.9 m east of the photographic midpoint so
// both low enclosures stand entirely off the mapped pavement.
const start=[-132.982,314.638],next=[-132.393,365.992];
function lanePoint(d,side=0){
 const dx=next[0]-start[0],dz=next[1]-start[1],length=Math.hypot(dx,dz);
 return [start[0]+(dx*d+dz*side)/length,start[1]+(dz*d-dx*side)/length];
}
const path=[start,lanePoint(6),lanePoint(13.863),lanePoint(21)];
const G=Y.Geo,M=Y.M;
function footprint(stone){
 const [a,b]=guardHalf,{x,z}=stone;
 return {type:'Polygon',coordinates:[[[x-a,z-b],[x+a,z-b],[x+a,z+b],[x-a,z+b],[x-a,z-b]]]};
}
function section(g,rings){
 for(let i=1;i<rings.length;i++){
  const a=rings[i-1],b=rings[i];
  for(let j=0;j<a.length;j++){const n=(j+1)%a.length;g.quad(a[j],a[n],b[n],b[j]);}
 }
 const top=rings[rings.length-1];
 for(let j=1;j<top.length-1;j++)g.tri(top[0],top[j],top[j+1]);
}
function rectangle(y,w,d,bevel){
 const x=w/2,z=d/2,b=Math.min(bevel,x,z);
 return [[-x+b,y,z],[x-b,y,z],[x,y,z-b],[x,y,-z+b],[x-b,y,-z],[-x+b,y,-z],[-x,y,-z+b],[-x,y,z-b]];
}
function slab(){
 const g=new G.Geometry();
 section(g,[rectangle(0,.974,.96,.05),rectangle(.015,1,1,.05),rectangle(.982,.984,.97,.05),rectangle(1,.958,.952,.05)]);
 return g;
}
function ellipsoid(g,p,size,bands=8,n=16){
 const point=(a,b)=>{
  const u=[Math.cos(b)*Math.cos(a),Math.sin(b),Math.cos(b)*Math.sin(a)];
  return [p.map((v,j)=>v+u[j]*size[j]),M.norm(u.map((v,j)=>v/size[j]))];
 };
 function tri(a,b,c){g.tri(a[0],b[0],c[0],undefined,[a[1],b[1],c[1]]);}
 for(let i=0;i<bands;i++)for(let j=0;j<n;j++){
  const u=i*Math.PI/bands-Math.PI/2,v=u+Math.PI/bands,a=j*2*Math.PI/n,b=a+2*Math.PI/n;
  const lo=point(a,u),hi=point(a,v),next=point(b,u),upper=point(b,v);
  if(i>0)tri(lo,hi,next);
  if(i<bands-1)tri(hi,upper,next);
 }
}
function tube(g,points,radius,verticalScale=1,sides=8){
 const rings=[];
 for(let i=0;i<points.length;i++){
  const p=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
  const t=M.norm(M.sub(b.slice(0,3),a.slice(0,3))),ref=Math.abs(t[2])<.88?[0,0,1]:[0,1,0];
  const u=M.norm(M.cross(t,ref)),v=M.cross(t,u),r=radius*(p[3]??1);
  rings.push(Array.from({length:sides},(_,j)=>{
   const ang=2*Math.PI*j/sides,c=Math.cos(ang)*r,s=Math.sin(ang)*r;
   return p.slice(0,3).map((value,k)=>value+(c*u[k]+s*v[k])*(k===1?verticalScale:1));
  }));
 }
 for(let i=1;i<rings.length;i++)for(let j=0;j<sides;j++){
  const k=(j+1)%sides;g.quad(rings[i-1][j],rings[i-1][k],rings[i][k],rings[i][j]);
 }
}
function turtle(){
 const g=new G.Geometry();
 // The catalogue measures the entire turtle at 1.66 by .90 by .55 m.
 // Its flattened shell is broadest toward the front; the neck emerges
 // underneath its lip. Feet and tail stay within that recorded envelope.
 const zCentre=-.135,segments=32;
 const rings=[[.025,.33,.50],[.085,.398,.585],[.16,.429,.636],[.218,.425,.645],
  [.237,.439,.650],[.266,.43,.645],[.363,.364,.563],[.435,.290,.452],[.506,.169,.301],[.55,.09,.176]];
 section(g,rings.map(([h,w,d])=>Array.from({length:segments},(_,i)=>{
  const a=2*Math.PI*i/segments;
  return [Math.sin(a)*w*(1+.035*Math.cos(a)),h,zCentre+Math.cos(a)*d];
 })));
 // The photograph shows a wide, flat saddle meeting the slab, over the
 // domed shell. Its lower edges are embedded in the shell shoulders.
 section(g,[rectangle(.210,.818,.255,.032),rectangle(.483,.842,.255,.032),
            rectangle(.523,.875,.288,.025),rectangle(.55,.852,.277,.025)]);
 for(const side of [-1,1])for(const z of [-.46,.22]){
  ellipsoid(g,[side*.348,.086,z],[.10,.080,.171],7,14);
  for(let j=0;j<3;j++)ellipsoid(g,[side*(.353+j*.021),.057,z+.115-j*.012],[.025,.028,.054],5,9);
 }
 ellipsoid(g,[0,.177,.462],[.139,.122,.210],8,16);
 ellipsoid(g,[0,.230,.648],[.123,.131,.175],9,18);
 ellipsoid(g,[0,.209,.776],[.107,.065,.055],7,14);
 // Low orbital rims and a returned jaw give the small projecting head a
 // different silhouette from the shell, even when seen from uphill.
 for(const side of [-1,1]){
  tube(g,[[side*.091,.255,.720,.6],[side*.10,.277,.696],[side*.102,.271,.660,.7]],.015);
  tube(g,[[side*.096,.180,.649,.55],[side*.112,.180,.704],[side*.095,.174,.766,.68]],.010);
 }
 return g;
}
function crown(){
 // Build in relative dimensions for the two measured caps. The front
 // photograph resolves intertwined raised bodies curling around a central
 // cartouche. Model their broad relief while leaving the panel unlettered.
 const g=new G.Geometry();
 const contour=[[-.46,0],[-.49,.07],[-.49,.66],[-.46,.78],[-.38,.864],[-.30,.88],[-.27,.94],
  [-.16,.962],[-.10,.998],[.015,1],[.095,.954],[.18,.941],[.25,.875],[.36,.885],
  [.43,.82],[.49,.72],[.50,.62],[.48,.05],[.45,0]];
 const front=contour.map(([x,y])=>[x,y,.33]),back=contour.map(([x,y])=>[x,y,-.33]);
 for(let j=0;j<contour.length;j++){
  const n=(j+1)%contour.length;g.quad(front[j],front[n],back[n],back[j]);
  g.tri([0,.43,.33],front[n],front[j]);g.tri([0,.43,-.33],back[j],back[n]);
 }
 const paths=[
  [[-.39,.80],[-.42,.69],[-.37,.60],[-.27,.53],[-.19,.51],[-.12,.55]],
  [[-.35,.88],[-.29,.82],[-.22,.73],[-.24,.65],[-.30,.62]],
  [[-.40,.45],[-.34,.42],[-.27,.43],[-.19,.49],[-.12,.47]],
  [[-.40,.32],[-.32,.28],[-.24,.30],[-.18,.36]],
  [[-.39,.15],[-.33,.19],[-.27,.15],[-.21,.19]]
 ];
 for(const face of [-1,1]){
  for(const side of [-1,1])for(let i=0;i<paths.length;i++){
   const profile=paths[i].map(([x,y],j,a)=>[x*side,y,face*(.374+(i===0?.018:0)),j===a.length-1?.54:j===0?.78:1]);
   tube(g,profile,i<2?.052:.028,1,9);
  }
  // Narrow returns from the rounded tablet inset to the recessed head field.
  for(const side of [-1,1])tube(g,[[side*.144,.095,face*.366],[side*.144,.40,face*.366],
    [side*.12,.46,face*.38],[side*.075,.465,face*.38]],.016);
 }
 return g;
}
function guards(){
 const g=new G.Geometry(),[a,b]=guardHalf;
 for(const x of [-a,a])for(const z of [-b,b]){
  tube(g,[[x,-.07,z],[x,.855,z]],.027,1,10);
  ellipsoid(g,[x,.86,z],[.042,.040,.042],6,10);
 }
 // The newer field photograph shows three straight horizontal bars. Keep
 // the public strip between the separate enclosures completely open.
 for(const y of [.29,.56,.80]){
  for(const z of [-b,b])tube(g,[[-a,y,z],[a,y,z]],.017,1,8);
  for(const x of [-a,a])tube(g,[[x,y,-b],[x,y,b]],.017,1,8);
 }
 return g;
}
function lane(){
 const g=new G.Geometry();
 // Renovation-project reporting identifies permeable pavers between the
 // tablets. The fitted staggered joints expose the original path below.
 // Start beyond the turning mouth and finish just past the pair.
 const point=(d,u)=>{const [x,z]=lanePoint(d,u);return [x,.134,z];};
 const width=2,gap=.006;
 for(let row=0;row<42;row++){
  const near=1.0+row*.47,far=near+.47;
  for(let u=-width/2-(row%2)*.31;u<width/2;u+=.62){
   const left=Math.max(-width/2,u)+gap,right=Math.min(width/2,u+.62)-gap;
   if(right<=left)continue;
   g.quad(point(near+gap,left),point(far-gap,left),point(far-gap,right),point(near+gap,right));
  }
 }
 return g;
}
// The 2025 uphill sequence shows the courtyard side of the public ramp:
// a tall rubble toe at the lower corner, thinning toward the court opening,
// a dressed lip, then a pierced upper wall on brick piers. The earlier
// perimeter (north of #234) is a separate, downhill wall.
// https://www.bilibili.com/video/BV1UNdzYMEwF/  06:36–06:52
const wallA=[-175.1,317.44],wallB=[-143.7,316.98];
const wallLength=Math.hypot(wallB[0]-wallA[0],wallB[1]-wallA[1]);
const wallDx=(wallB[0]-wallA[0])/wallLength,wallDz=(wallB[1]-wallA[1])/wallLength;
const wallKey='yannan319-nw-ramp-';
function wallPoint(u,y,n){return [wallA[0]+wallDx*u-wallDz*n,y,wallA[1]+wallDz*u+wallDx*n];}
function wallFootprint(u0,u1,n0,n1){
 const ring=[[u0,n0],[u1,n0],[u1,n1],[u0,n1],[u0,n0]].map(([u,n])=>{
  const [x,,z]=wallPoint(u,0,n);return [x,z];
 });
 return {type:'Polygon',coordinates:[ring]};
}
const retainingFootprints=[wallFootprint(0,wallLength,-.22,.23),wallFootprint(0,.40,.23,1.48)];
function rampWall(engine){
 const mortar=new G.Geometry(),cap=new G.Geometry(),screen=new G.Geometry(),stones=[new G.Geometry(),new G.Geometry(),new G.Geometry()];
 const yTop=u=>1.14-.76*u/wallLength;
 const wallBox=(g,u0,u1,h0,h1,n0,n1)=>{
  const at=(u,h,n)=>wallPoint(u,typeof h==='function'?h(u):h,n);
  const lower=[at(u0,h0,n0),at(u1,h0,n0),at(u1,h0,n1),at(u0,h0,n1)];
  const upper=[at(u0,h1,n0),at(u1,h1,n0),at(u1,h1,n1),at(u0,h1,n1)];
  for(let i=0;i<4;i++){const j=(i+1)%4;g.quad(lower[j],lower[i],upper[i],upper[j]);}
  g.quad(upper[3],upper[2],upper[1],upper[0]);
 };
 // Individual courses break at different stations. The shallow crowned stone
 // faces carry original relief, with the recessed continuous bed behind them.
 let seed=173;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 function masonry(a,b,front,yAt,xz){
  const rows=4,grid=[];
  for(let j=0;j<=rows;j++){
   const line=[];const count=Math.ceil((b-a)/.46);
   for(let i=0;i<=count;i++){
    const u=a+(b-a)*(i+(i===0||i===count?0:(random()-.5)*.65))/count;
    const v=j===0?-.10:j===rows?yAt(u):-.10+(yAt(u)+.10)*(j+(random()-.5)*.65)/rows;
    line.push([u,v]);
   }
   grid.push(line);
  }
  for(let j=0;j<rows;j++)for(let i=0;i<grid[j].length-1;i++){
   const q=[grid[j][i],grid[j][i+1],grid[j+1][i+1],grid[j+1][i]];
   const cx=q.reduce((a,p)=>a+p[0],0)/4,cy=q.reduce((a,p)=>a+p[1],0)/4;
   const rim=[];
   for(let k=0;k<4;k++){
    const a=q[k],b=q[(k+1)%4],t=.08+.09*random();
    for(const f of [t,.87+.06*random()]){
     const u=a[0]+(b[0]-a[0])*f,y=a[1]+(b[1]-a[1])*f;
     rim.push(xz(u+(cx-u)*.045,y+(cy-y)*.08,front*(.010+.006*random())));
    }
   }
   const centre=xz(cx,cy,front*(.032+.018*random())),g=stones[Math.floor(random()*3)];
   for(let k=0;k<rim.length;k++){
    const n=(k+1)%rim.length;
    if(front<0)g.tri(centre,rim[n],rim[k]);else g.tri(centre,rim[k],rim[n]);
   }
  }
 }
 // The start return is visible at the lower corner. Its further enclosure
 // and a continuation beyond the upper opening are not surveyed.
 wallBox(mortar,0,.40,-.14,yTop,.19,1.48);
 const courseLength=wallLength/37;
 // Sample both the mortar bed and the cap at each stone unit. A single
 // thirty-metre chord would cut across the changing grade in mid-flight.
 for(let i=0;i<37;i++){
  wallBox(mortar,i*courseLength,(i+1)*courseLength,-.14,yTop,-.19,.19);
  wallBox(cap,i*courseLength,(i+1)*courseLength-.002,yTop,u=>yTop(u)+.078,-.242,.238);
 }
 wallBox(cap,-.035,.435,yTop,u=>yTop(u)+.078,.238,1.50);
 for(const side of [-1,1])masonry(0,wallLength,side,yTop,(u,y,off)=>wallPoint(u,y,side*.19+off));
 // On the short west-facing return, x in the face plane increases south.
 masonry(.19,1.48,1,()=>yTop(0),(n,y,off)=>wallPoint(-off,y,n));
 // Build the openings through the full wall thickness. The raised masonry
 // surrounding the openings is continuous across cell boundaries.
 const panels=12,pitch=wallLength/panels,pi=.19;
 for(let i=0;i<=panels;i++){
  const u=i*pitch,x0=Math.max(0,u-pi/2),x1=Math.min(wallLength,u+pi/2);
  wallBox(screen,x0,x1,a=>yTop(a)+.077,a=>yTop(a)+1.12,.008,.195);
  wallBox(cap,x0-.012,x1+.012,a=>yTop(a)+1.12,a=>yTop(a)+1.17,-.005,.212);
  if(i===panels)break;
  const from=u+pi/2,to=(i+1)*pitch-pi/2,w=(to-from)/8,h=.274;
  wallBox(screen,from,to,a=>yTop(a)+.077,a=>yTop(a)+.16,.025,.173);
  wallBox(cap,from,to,a=>yTop(a)+.16+3*h,a=>yTop(a)+1.05,.008,.19);
  for(let row=0;row<3;row++)for(let col=0;col<8;col++){
   const mid=from+(col+.5)*w,y=.16+(row+.5)*h;
   const outer=[[-1,-1],[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0]];
   const ring=(inner,n)=>outer.map(([x,v])=>{
    const k=inner?(x&&v?.19:.54):1,station=mid+x*k*w/2;
    return wallPoint(station,yTop(station)+y+v*k*h/2,n);
   });
   const f=ring(false,.025),b=ring(false,.173),fi=ring(true,.025),bi=ring(true,.173);
   for(let j=0;j<8;j++){
    const k=(j+1)%8;screen.quad(f[j],fi[j],fi[k],f[k]);screen.quad(b[k],bi[k],bi[j],b[j]);
    screen.quad(fi[j],bi[j],bi[k],fi[k]);
   }
  }
 }
 const draw=(suffix,g,color,material)=>engine.add(wallKey+suffix,g,M.identity(),color,[material,owner,0,0]);
 draw('core',mortar,'#817e71',24);draw('coping',cap,'#a29d8e',24);draw('lattice',screen,'#817f72',30);
 for(let i=0;i<stones.length;i++)draw('stone'+i,stones[i],['#938e80','#a39a88','#88867b'][i],24);
}
function emit(engine){
 const tortoise=turtle(),tablet=slab(),head=crown(),rail=guards(),bed=new G.Geometry();
 section(bed,[rectangle(-.16,1.09,1.86,.06),rectangle(.052,1.09,1.86,.06),rectangle(.066,1.06,1.82,.05)]);
 const ink=(key,g,x,y,z,scale,tone,material)=>engine.add(key,g,M.transform([x,y,z],scale),tone,[material,owner,0,0]);
 for(const stone of stones){
  const {x,z,shaft,cap}=stone,base=.066;
  ink('yannan-flower-tablet-foot',bed,x,0,z,[1,1,1],'#969487',24);
  ink('yannan-flower-tablet-turtle',tortoise,x,base,z,[1,1,1],'#aba99b',24);
  ink('yannan-flower-tablet-shaft',tablet,x,base+.55,z,shaft,'#c5c1b0',24);
  ink('yannan-flower-tablet-crown',head,x,base+.55+shaft[1],z,cap,'#b3b0a1',24);
  ink(guardKey,rail,x,0,z,[1,1,1],'#55564a',29);
 }
 engine.add(pathKey,lane(),M.identity(),'#afa99d',[55,owner,0,0]);
 rampWall(engine);
}
const barriers=new Set([guardKey,'yannan-flower-tablet-shaft','yannan-flower-tablet-crown','yannan-flower-tablet-turtle',wallKey+'core',wallKey+'coping',wallKey+'lattice']);
Y.YannanFlowerSteles={emit,stones,path,guardKey,pathKey,barriers,wallKey,retainingFootprints,footprints:stones.map(footprint)};
})(YY);
