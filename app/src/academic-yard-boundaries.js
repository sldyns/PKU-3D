/* Two separate southern academic yards. The 2021 PKU completion photographs,
 * the Beijing historic-building inventory and the 22/23/24 group plaque
 * photograph establish the lawns, paved approaches and local openwork walls.
 * Reciprocal September 2013 street views locate both eastern entrances and
 * the low stone retaining edge of the Heren west frontage. Wall lengths, thicknesses
 * and paving widths are photo fits. The eastern street and Xuesu Road remain
 * separate from the two courts. Coordinates are local campus metres. */
(function(Y){
'use strict';
const prefix='academic-yard-';
const courts=[
 {name:'heren',junction:[81.9713,598.8548],east:[115.42122,595.933],west:[61.495,600.508],
  north:[81.202,574.209],south:[82.748,623.7365],lane:2.35,shoulder:1.52,
  // Mature trees in the photographed paved shoulders retain open planting pits.
  trees:[[85.65,582.90],[86.17,601.03],[100.91,593.17],[80,613.8],[109.63,592.69]],
  margins:[]},
 {name:'south',junction:[87.812,699.684],east:[121.376,698.407],west:[66.649,700.483],
  north:[86.992,680.541],south:[89.665,725.71],lane:2.44,shoulder:1.52,
  trees:[[92.33,714.68],[71,703],[99.28,701.71],[108.32,702.53],[91.31,704.98],[103,683]],
  margins:[
   [[49.6,658.9],[110.7,656.6],[111.5,666.1],[50.1,668.5]],
   [[42.0,671.3],[51.9,670.85],[54.6,719.4],[44.1,720.0]],
   [[66.0,740.3],[114.0,737.6],[114.5,746.6],[66.5,747.6]]
  ]}
];
// The two east approaches meet the west edge of Wusi Road (way 33455720).
// These local ribbon corners and directions come from the baked carriageway.
// Keep the independent north/south gradients of the south road bend.
const streetEdges={
 heren:{west:[112.67537,596.08392,.054974,.054974],east:[118.16708,595.78204,.054973,.054973]},
 south:{west:[118.63123,698.57654,.061815,.061713],east:[124.12077,698.23749,.061816,.061716]}
};
function streetX(edge,z){return edge[0]+(z-edge[1])*edge[z<edge[1]?2:3];}
// The mapped two-metre footways end on the road centreline. Trim the
// hidden ends through the carriageway, preserving the paths on its far side.
const streetCuts=courts.map(court=>{
 const {west,east}=streetEdges[court.name],north=court.east[1]-4.5,south=court.east[1]+4.5;
 const left=Math.min(streetX(west,north),streetX(west,south))-1.2;
 const top=streetX(east,north),bottom=streetX(east,south);
 // Split at the actual east ribbon corner to keep both polygons convex.
 const cutPolygons=[[north,east[1]],[east[1],south]].map(([a,b])=>
  [[left,a],[streetX(east,a),a],[streetX(east,b),b],[left,b]]);
 return {bounds:[left,north,Math.max(top,bottom),south],cutPolygons};
});
const materials={
 grass:['#859063',0],asphalt:['#646667',15],paving:['#c0bbaa',55],soil:['#766d58',0],
 brick:['#777871',30],stone:['#aaa79b',24],plaque:['#d5c7a6',29],inscription:['#52493a',29],
 setts:['#898a85',55],fieldstone:['#a29983',21],darkstone:['#8b8574',21]
};
const sites=new Map();
for(const court of courts){
 for(const part of Object.keys(materials)){
  if((part==='plaque'||part==='inscription')&&court.name!=='south')continue;
  if(['fieldstone','darkstone','setts'].includes(part)&&court.name!=='heren')continue;
  sites.set(prefix+court.name+'-'+part,{court,part});
 }
}
// The 19 gable photo caption describes the direction of view. Independent
// cameras on both streets put the openwork on the EAST gable (looking west);
// behind the west gallery the raised verge has an irregular stone facing.
function wallRun(a,c,height,source){
 return {a,c,height,source:'academic-yard-'+source,pickId:0,campus:false,mesh:false};
}
const wallPairs={
 heren:[wallRun([106.59,572.79],[107.39,594.12],1.86,'heren-entry-north'),
  wallRun([108.32,622.62],[107.59,599.34],1.86,'heren-entry-south')],
 south:[wallRun([113.38,679.05],[114.38,696.00],1.88,'south-entry-north'),
  wallRun([115.45,724.60],[114.70,701.25],1.88,'south-entry-south')]
};
const westEdge=wallRun([32.88,551.8],[37.15,642.6],.57,'heren-west-retaining');
const barriers=[...wallPairs.heren,...wallPairs.south,westEdge];
// At the old junction the generated stem stood in the wider asphalt. This
// shift stays in its source crown and places it on the northwest lawn.
const treeRoots=new Map([[815503,[83,695]],
 [850472,[109.8,563.5]],[815010,[108.2,573.0]]]);
// The inventory and east-street photograph locate these two No.19 trees;
// repeated canopy imagery retains broadleaf cover between each fitted root
// and its original crown sample. No.21's individual pits remain unlocated.
const pits=[treeRoots.get(850472),treeRoots.get(815010)];
// From west gable to street, at the photo stations the trees stand beside
// the paved apron where the east gable porch joins the street footway.
const aprons=[
 [[105.95,560.38],[110.95,560.12],[111.84,574.20],[106.60,574.45]],
 [[108.20,621.32],[114.50,621.05],[115.29,635.17],[108.98,635.50]]
];
function align(runs){
 if(!runs)return runs;
 const sources=new Set(runs.map(r=>r.source)),extra=barriers.filter(r=>!sources.has(r.source));
 return extra.length?runs.concat(extra):runs;
}
const lerp=(a,b,t)=>a.map((x,k)=>x+(b[k]-x)*t);
const distance=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
function frame(court){
 const {junction:j}=court,dirs={};
 for(const name of ['east','west','north','south']){
  const p=court[name],dist=distance(j,p),sign=name==='west'||name==='north'?-1:1;
  dirs[name]=p.map((q,i)=>sign*(q-j[i])/dist);
 }
 return (u,v)=>{
  const x=u<0?dirs.west:dirs.east,z=v<0?dirs.north:dirs.south;
  return [j[0]+u*x[0]+v*z[0],j[1]+u*x[1]+v*z[1]];
 };
}
// Subdivide each quad in campus metres so the baked and fallback meshes use
// the same grade. Corner order is NW, NE, SE, SW.
function surface(g,ring,y,height){
 const [a,b,c,d]=ring,n=Math.max(1,Math.ceil(Math.max(distance(a,b),distance(c,d))/3)),
  m=Math.max(1,Math.ceil(Math.max(distance(b,c),distance(d,a))/3));
 const at=(i,j)=>{
  const [x,z]=lerp(lerp(a,b,i/n),lerp(d,c,i/n),j/m);
  return [x,height(x,z)+(typeof y==='function'?y(x,z):y),z];
 };
 for(let i=0;i<n;i++)for(let j=0;j<m;j++)g.quad(at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j));
}
// One indexed lattice in plan (identical stations along every common edge)
// keeps the north, west and south verges continuous even on sloping terrain.
// The street apron and the three buildings themselves define the inner edge.
function westMargin(g,height){
 const [a,c]=[westEdge.a,westEdge.c],xAt=z=>a[0]+(z-a[1])*(c[0]-a[0])/(c[1]-a[1]);
 const rows=32,cols=25,stations=[];
 for(let j=0;j<=rows;j++){
  const v=j/rows,z=549.40+v*99.1,x=xAt(z),east=106.3+4.46*v;
  const row=[];
  for(let i=0;i<=cols;i++){
   const u=i/cols,px=x+.21+(east-x-.21)*u,pz=z-u*(4.1-1.2*v);
   const edgeRise=.53*Math.max(0,1-(px-x-.21)/9)*
    Math.max(0,Math.min(1,(pz-549.40)/2.4,(645.0-pz)/2.4));
   row.push([px,height(px,pz)+.055+edgeRise,pz]);
  }
  stations.push(row);
 }
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  // At the southwest gallery the grass reaches the outer column line.
  // Continue this same lattice under the last slabs and the bamboo roots.
  const vergeColumns=j>=24&&j<28?6:5;
  if(j>=5&&j<28&&i>=vergeColumns)continue;
  g.quad(stations[j][i],stations[j+1][i],stations[j+1][i+1],stations[j][i+1]);
 }
}
// The Building 21 inventory photo looks east across this lawn: No.20's
// south gable is on the left and No.21's west door is ahead. The bend and
// the grass joints are visible; the far end beyond the photo is unknown.
function gallerySteppingStones(g,height){
 const count=12;
 const centre=t=>[46.45+6.64*t,634.15*(1-t)**3+3*631.62*(1-t)**2*t+
  3*630.16*(1-t)*t*t+630.98*t**3];
 for(let i=0;i<count;i++){
  const a=centre((i+.075)/count),b=centre((i+.925)/count);
  const length=distance(a,b),nx=-(b[1]-a[1])/length,nz=(b[0]-a[0])/length;
  const corner=(p,w)=>[p[0]+nx*w,p[1]+nz*w];
  const ring=[corner(a,-.44),corner(b,-.44),corner(b,.44),corner(a,.44)];
  surface(g,ring,.12,height);
  for(let j=0;j<4;j++){
   const p=ring[j],q=ring[(j+1)%4],base=x=>[x[0],height(...x)+.038,x[1]],
    top=x=>[x[0],height(...x)+.12,x[1]];
   g.quad(base(p),top(p),top(q),base(q));
  }
 }
}
function galleryBamboo(engine){
 const plant=Y.TeachingCourtModel?.bambooGeometry();
 if(!plant)return;
 // Sparse canes flank the view through the last open bay of the gallery.
 // Their roots and heights are fits; both stands use the shared bamboo mesh.
 const random=Y.M.rng(21630);
 for(const [cx,cz,width,length,count] of [[51.7,626.25,1.4,4.3,11],[51.4,634.65,1.8,2.5,12]]){
  for(let i=0;i<count;i++){
   const x=cx+(random()-.5)*width,z=cz+(random()-.5)*length;
   const spread=.86+.43*random(),scale=(2.25+2.02*random())/2.5;
   const row=Y.M.transform([x,.05,z],[spread,scale,spread],random()*Math.PI*2);
   engine.add('heren-west-gallery-culms',plant.wood,row,'#7d855a',[24,0,0,0]);
   engine.add('heren-west-gallery-leaves',plant.leaf,row,'#688250',[38,0,0,0]);
  }
 }
}
// Break the small-block apron around the planted squares instead of painting
// a soil square over a solid pavement. The rings match the observed kerbs.
function gableAprons(g,part,height){
 const r=.70,edge=.115;
 for(const ring of aprons){
  const [a,b,c,d]=ring,localPits=pits.filter(p=>p[1]>a[1]-1&&p[1]<d[1]+1);
  const west=z=>a[0]+(z-a[1])*(d[0]-a[0])/(d[1]-a[1]);
  const east=z=>b[0]+(z-b[1])*(c[0]-b[0])/(c[1]-b[1]);
  if(part==='setts'){
   const first=Math.max(a[1],b[1]),last=Math.min(c[1],d[1]);
   const zs=[first,...localPits.flatMap(p=>[p[1]-r,p[1]+r]),last].sort((u,v)=>u-v);
   for(let k=1;k<zs.length;k++){
    const low=zs[k-1],high=zs[k],pit=localPits.find(p=>Math.abs((low+high)/2-p[1])<r);
    const left=west(low),right=east(low),L=west(high),R=east(high);
    const strip=(l,h,l2,h2)=>surface(g,[[l,low],[h,low],[h2,high],[l2,high]],.163,height);
    if(pit){strip(left,pit[0]-r,L,pit[0]-r);strip(pit[0]+r,right,pit[0]+r,R);}
    else strip(left,right,L,R);
   }
  }
  for(const [x,z] of localPits){
   const square=(u,v,U,V,y)=>surface(g,[[x+u,z+v],[x+U,z+v],[x+U,z+V],[x+u,z+V]],y,height);
   if(part==='soil')square(-r,-r,r,r,.148);
   if(part==='stone'){
    square(-r-edge,-r-edge,r+edge,-r,.203);square(-r-edge,r,r+edge,r+edge,.203);
    square(-r-edge,-r,-r,r,.203);square(r,-r,r+edge,r,.203);
   }
  }
 }
}
function ground(g,court,part,height){
 const {junction:j,lane,shoulder}=court,world=frame(court),rim=lane+shoulder;
 const west=-distance(j,court.west)+1.9,east=distance(j,court.east)-2.76,
  north=-distance(j,court.north)+1.9,south=distance(j,court.south)-1.9;
 const origin=world(0,0);
 function local(p){
  // The recorded approaches have independent directions on each half-axis.
  for(const u of [-1,1])for(const v of [-1,1]){
   const px=world(u,0),pz=world(0,v),ux=(px[0]-origin[0])/u,uz=(px[1]-origin[1])/u,
    vx=(pz[0]-origin[0])/v,vz=(pz[1]-origin[1])/v,det=ux*vz-uz*vx,X=p[0]-origin[0],Z=p[1]-origin[1];
   const x=(X*vz-Z*vx)/det,z=(ux*Z-uz*X)/det;
   if(u*x>=0&&v*z>=0)return [x,z];
  }
 }
 const beds=court.trees.map(local),r=.73;
 function patch(x1,z1,x2,z2,y){
  if(x2!==east){surface(g,[world(x1,z1),world(x2,z1),world(x2,z2),world(x1,z2)],y,height);return;}
  // The court axis is oblique to the road. Its final two metres taper to
  // the measured road edge and the native asphalt datum (terrain + .12).
  const inner=Math.max(x1,east-2),a=world(inner,z1),d=world(inner,z2);
  if(x1<inner)surface(g,[world(x1,z1),a,d,world(x1,z2)],y,height);
  const rim=streetEdges[court.name].west;
  const axis=world(inner+1,z1).map((v,k)=>v-a[k]);
  function streetPoint(start){
   const slope=rim[start[1]<rim[1]?2:3],run=(streetX(rim,start[1])-start[0])/(axis[0]-axis[1]*slope);
   const z=start[1]+run*axis[1];
   return [streetX(rim,z),z];
  }
  const b=streetPoint(a),c=streetPoint(d);
  const depth=z=>streetX(rim,z)-(a[0]+(d[0]-a[0])*(z-a[1])/(d[1]-a[1]));
  surface(g,[a,b,c,d],(x,z)=>.12+(y-.12)*Math.min(1,Math.max(0,(streetX(rim,z)-x)/depth(z))),height);
 }
 function tile(x1,z1,x2,z2,y){
  const cuts=beds.filter(([x,z])=>x+r>x1&&x-r<x2&&z+r>z1&&z-r<z2);
  if(!cuts.length)return patch(x1,z1,x2,z2,y);
  const xs=[x1,x2],zs=[z1,z2];
  for(const [x,z] of cuts){
   for(const t of [x-r,x+r])if(t>x1&&t<x2)xs.push(t);
   for(const t of [z-r,z+r])if(t>z1&&t<z2)zs.push(t);
  }
  xs.sort((a,b)=>a-b);zs.sort((a,b)=>a-b);
  for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
   const midX=(xs[i-1]+xs[i])/2,midZ=(zs[j-1]+zs[j])/2;
   if(!cuts.some(([x,z])=>Math.abs(midX-x)<r&&Math.abs(midZ-z)<r)){
    patch(xs[i-1],zs[j-1],xs[i],zs[j],y);
   }
  }
 }
 if(part==='grass'){
  if(court.name==='heren')westMargin(g,height);
  for(const poly of court.margins)surface(g,poly,.055,height);
  for(const [x1,x2] of [[west,-rim],[rim,east-2.0]]){
   for(const [z1,z2] of [[north,-rim],[rim,south]]){
    // The southwest service path runs against the north face of No.24.
    tile(x1,z1,x2,court.name==='south'&&x2<0&&z1>0?z2-1.3:z2,.055);
   }
  }
  return;
 }
 if(part==='soil'){
  if(court.name==='heren')gableAprons(g,part,height);
  for(const [x,z] of beds)patch(x-r,z-r,x+r,z+r,.148);
  return;
 }
 if(part==='asphalt'){
  // A single ownership of the crossing keeps the four approaches flush.
  tile(west,-lane,east,lane,.158);
  tile(-lane,north,lane,-lane,.158);tile(-lane,lane,lane,south,.158);
  return;
 }
 for(const [a,b] of [[-rim,-lane],[lane,rim]]){
  tile(west,a,-lane,b,.163);tile(lane,a,east,b,.163);
  tile(a,north,b,-rim,.163);tile(a,rim,b,south,.163);
 }
}
// Mostly grey-brown fieldstone, with pale coping slabs, as seen in three
// separate west-road stations beside 19, 20 and 21. The roadside face alone
// is exposed; the lawn rises to meet the coping on the inside.
function retaining(g,part,height){
 const {a,c}=westEdge,len=distance(a,c),dx=(c[0]-a[0])/len,dz=(c[1]-a[1])/len;
 const at=(s,y,n)=>{const x=a[0]+dx*s-dz*n,z=a[1]+dz*s+dx*n;return [x,height(x,z)+y,z];};
 const stations=88,pitch=len/stations;
 for(let i=0;i<stations;i++){
  const l=i*pitch,h=(i+1)*pitch;
  if(part==='stone'){
   g.quad(at(l,.58,.22),at(h-.011,.58,.22),at(h-.011,.58,-.30),at(l,.58,-.30));
   g.quad(at(l,.50,.22),at(h-.011,.50,.22),at(h-.011,.58,.22),at(l,.58,.22));
  }
  if(part!=='fieldstone'&&part!=='darkstone')continue;
  // Two staggered courses with irregular polygon faces over a common bed.
  if(part==='darkstone')g.quad(at(l,.015,.18),at(h,.015,.18),at(h,.51,.18),at(l,.51,.18));
  for(let row=0;row<2;row++)for(let k=0;k<2;k++){
   if(((i+row+k)%4===0)!==(part==='darkstone'))continue;
   const l0=l+k*pitch*.5+.015,h0=l+(k+1)*pitch*.5-.015,
    mid=.245+.058*Math.sin(i*2.1+k*1.7),bottom=row?mid+.012:.030,top=row?.497:mid-.007;
   const verts=[[l0+.025,bottom],[h0-.09,bottom+.004],[h0,bottom+.055],
    [h0-.015,top-.024],[h0-.080,top],[l0+.072,top-.008],[l0,top-.063]];
   const centre=at((l0+h0)/2,(bottom+top)/2,.218+.009*Math.sin(i));
   for(let v=0;v<verts.length;v++)g.tri(centre,at(...verts[v],.188),at(...verts[(v+1)%verts.length],.188));
  }
 }
}
function wall(g,court,part,height,run,plaque){
 const north=court.name==='heren';
 const {a,c}=run,len=distance(a,c),dx=(c[0]-a[0])/len,dz=(c[1]-a[1])/len;
 const point=(s,y,n)=>{
  const x=a[0]+dx*s-dz*n,z=a[1]+dz*s+dx*n;
  return [x,height(x,z)+y,z];
 };
 function block(s0,s1,y0,y1,n0,n1){
  const ring=(n)=>[[s0,y0],[s1,y0],[s1,y1],[s0,y1]].map(([s,y])=>point(s,y,n));
  const low=ring(n0),high=ring(n1);
  g.quad(...high);g.quad(...low.slice().reverse());
  for(let i=0;i<4;i++){const k=(i+1)%4;g.quad(low[i],low[k],high[k],high[i]);}
 }
 const depth=.145,bottom=north?.62:.69,top=north?1.72:1.74;
 if(part==='stone'){
  if(!north&&plaque){
   // Beijing's historic-building casebook, p.40: two projecting courses on
   // the street face above the bronze plate. The photograph spans about
   // 1.6 m of wall from the pier; the unseen return keeps the plain cap.
   const start=len-2.00,end=len-.43,inside=.202;
   block(0,start,top,run.height,-.202,inside);
   block(start,end,top,top+.025,-depth,inside);
   block(start,end,top+.025,top+.069,-.184,inside);
   block(start,end,top+.069,top+.083,-.155,inside);
   block(start,end,top+.083,run.height,-.202,inside);
  }else block(0,len,top,run.height,-.202,.202);
  {
   // Both east entries have a matched pair of stepped stone jambs.
   for(let i=0;i<5;i++){
    const h=i*.408+.010,H=(i+1)*.408;
    block(len-.43,len+.08,h,H,-.21,.21);block(len-.32,len+.04,h,H,-.28,.28);
    block(len-.23,len-.04,h,H,-.303,.303);
   }
  }
  return;
 }
 if(part==='inscription'){
  if(!plaque)return;
  const {width,height:rows,xy,triangles}=Y.AcademicYardPlaque;
  const vertices=[];
  // Viewed from the street, north is to the right. Keep the engraved face
  // ahead of the bronze substrate at the full campus camera distance.
  for(let i=0;i<xy.length;i+=2){
   vertices.push(point(len-.67-.93*xy[i]/width,1.54-.57*xy[i+1]/rows,-.1865));
  }
  for(let i=0;i<triangles.length;i+=3){
   g.tri(vertices[triangles[i]],vertices[triangles[i+1]],vertices[triangles[i+2]]);
  }
  return;
 }
 if(part==='plaque'){
  if(!plaque)return;
  // The outward face of the north jamb carries the historic-building plaque.
  block(len-1.60,len-.67,.97,1.54,-.182,-.152);
  // The pressed border runs inside all four edges of the brass plate.
  for(const y of [.985,1.515])block(len-1.584,len-.686,y,y+.009,-.19,-.181);
  for(const s of [len-1.584,len-.695])block(s,s+.009,.994,1.515,-.19,-.181);
  return;
 }
 block(0,len,.025,bottom,-depth,depth);
 const depthRings=(outline)=>[-depth,depth].map(n=>outline.map(([s,y])=>point(s,y,n)));
 function screenCell(left,right,lo,hi){
  const x=(left+right)/2,y=(lo+hi)/2,w=(right-left)/2,h=(hi-lo)/2;
  // A ring from each opening to its cell perimeter leaves genuine holes
  // and four-sided reveals. The southern plaque wall has stepped crosses.
  const outer=north?[[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]]:
   [[-.36,-1],[.36,-1],[1,-1],[1,-.35],[1,.35],[1,1],[.36,1],[-.36,1],[-1,1],[-1,.35],[-1,-.35],[-1,-1]];
  const inner=north?[[0,-.69],[.31,-.36],[.60,0],[.31,.36],[0,.69],[-.31,.36],[-.60,0],[-.31,-.36]]:
   [[-.18,-.72],[.18,-.72],[.18,-.26],[.55,-.26],[.55,.26],[.18,.26],[.18,.72],[-.18,.72],[-.18,.26],[-.55,.26],[-.55,-.26],[-.18,-.26]];
  const scaled=v=>v.map(([u,v])=>[x+u*w,y+v*h]);
  const [back,front]=depthRings(scaled(outer)),[rear,face]=depthRings(scaled(inner));
  for(let k=0;k<outer.length;k++){
   const n=(k+1)%outer.length;
   g.quad(front[k],front[n],face[n],face[k]);g.quad(back[n],back[k],rear[k],rear[n]);
   g.quad(face[k],face[n],rear[n],rear[k]);
  }
 }
 const rows=north?4:3,cells=Math.round(len/(north?.44:.59)),pitch=len/cells;
 for(let row=0;row<rows;row++){
  const lo=bottom+(top-bottom)*row/rows,hi=bottom+(top-bottom)*(row+1)/rows;
  const phase=row%2?pitch*.5:0;
  if(phase)block(0,phase,lo,hi,-depth,depth);
  for(let k=0;k<cells-(phase?1:0);k++)screenCell(phase+k*pitch,phase+(k+1)*pitch,lo,hi);
  if(phase)block(len-phase,len,lo,hi,-depth,depth);
 }
}
function shape(key,height=()=>0){
 const g=new Y.Geo.Geometry(),spec=sites.get(key);
 if(!spec)return g;
 const {court,part}=spec;
 if(['brick','stone','plaque','inscription'].includes(part)){
  for(const [i,run] of wallPairs[court.name].entries())wall(g,court,part,height,run,i===0);
  if(court.name==='heren'&&part==='stone'){
   retaining(g,part,height);gableAprons(g,part,height);
  }
 }else if(part==='fieldstone'||part==='darkstone')retaining(g,part,height);
 else if(part==='setts'){
  gableAprons(g,part,height);
  gallerySteppingStones(g,height);
 }
 else ground(g,court,part,height);
 return g;
}
function emit(engine,height){
 for(const [key,{part}] of sites){
  const [colour,material]=materials[part];
  engine.add(key,shape(key,height),Y.M.identity(),colour,[material,0,0,0]);
 }
 galleryBamboo(engine);
}
Y.AcademicYardBoundaries={shape,emit,align,barriers,treeRoots,streetCuts,handles:key=>sites.has(key),
 isWalkSurface:key=>['grass','asphalt','paving','soil','setts'].includes(sites.get(key)?.part),
 isWall:key=>['brick','stone','fieldstone','darkstone','plaque'].includes(sites.get(key)?.part)};
})(YY);
