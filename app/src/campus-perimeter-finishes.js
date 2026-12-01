/* The January 2025 Haidian field report shows the completed grey-brick sill,
   square piers and straight steelwork along the Liaokaiyuan / Liushui frontage.
   Fit only the older rendered-wall modules already placed on that alignment.
   The measured project length is not a model boundary or a surveyed bay size. */
(function(Y){
'use strict';
const {M,Geo}=Y, oldCoping='perimeter336-east-tile-coping';
const stoneKey=/^perimeter335-rubble-\d-([0-3])$/;
const westStone=['#b5a38c','#c0b09a','#a89d8d','#c1b3a1'].map(M.color);
const steel=M.color('#505964'),brick=M.color('#737570'),toe=M.color('#70726d');
const westMortar=M.color('#b3a794'),westCap=M.color('#b4a38e');
const southBand=M.color('#9b9181'),southCoping=M.color('#b1a593');
const width=2.4;
function handles(key){return key==='box'||key===oldCoping||stoneKey.test(key);}
function near(a,b){return Math.abs(a-b)<.001;}
function west(x,z){return x< -300&&z>=-428.1&&z<623;}
function east(x,z){
 if(z< -342||z> -20)return false;
 const expected=z< -101.108?438.967+(z+101.108)*12.623/240.892:438.967+(z+101.108)*4.9718/81.108;
 return Math.abs(x-expected)<.12;
}
function cuboid(g,x,y,z,w,h,d){
 const a=x-w/2,b=x+w/2,l=y-h/2,u=y+h/2,f=z+d/2,r=z-d/2;
 g.quad([a,l,f],[b,l,f],[b,u,f],[a,u,f]);
 g.quad([b,l,r],[a,l,r],[a,u,r],[b,u,r]);
 g.quad([a,l,r],[a,l,f],[a,u,f],[a,u,r]);
 g.quad([b,l,f],[b,l,r],[b,u,r],[b,u,f]);
 g.quad([a,u,f],[b,u,f],[b,u,r],[a,u,r]);
 g.quad([a,l,r],[b,l,r],[b,l,f],[a,l,f]);
}
function ironPanel(){
 const g=new Geo.Geometry();
 // The photographed sill has a narrow reveal below the bottom rail. The
 // square pickets stop inside the two broad rails, with no spikes or arches.
 for(const y of [.615,1.984])cuboid(g,0,y,0,width,.079,.071);
 for(let j=0;j<19;j++)cuboid(g,-width/2+(j+.5)*width/19,1.30,0,.027,1.37,.038);
 cuboid(g,width/2-.026,1.247,0,.052,1.552,.075);
 return g;
}
function fit(key,rows,spatial,geometry){
 if(!handles(key))return null;
 const stones=stoneKey.exec(key);
 let data=null,bounds=null,priorEnd=null,bay=0;
 if(key===oldCoping){
  const g={v:new Float32Array(ironPanel().v)},out=rows.slice();
  for(let i=0;i<out.length;i+=28){out.set(steel,i+16);out[i+19]=3;out[i+20]=29;}
  return {data:out,geometry:g,spatial:Y.Visibility.prepare(out,g),count:out.length/28};
 }
 for(let i=0;i<rows.length;i+=28){
  if(rows[i+21]!==0)continue;
  const x=rows[i+12],y=rows[i+13],z=rows[i+14],h=rows[i+5],mat=rows[i+20];
  const depth=Math.hypot(rows[i+8],rows[i+10]);
  let colour,part;
  if(stones){
   if(west(x,z))colour=westStone[Number(stones[1])];
  }else if(east(x,z)){
   if(mat===10&&near(y,.30)&&near(h,.28)&&near(depth,.44))colour=toe;
   if(mat===24&&near(y,1.26)&&near(h,1.8)&&near(depth,.36)){colour=brick;part='sill';}
   if(mat===10&&near(y,2.10)&&near(h,.11)&&near(depth,.46)){part='post';}
  }else if(west(x,z)&&mat===10){
   if(near(y,1.17)&&near(h,2.02)&&near(depth,.42))colour=westMortar;
   if(near(y,2.25)&&near(h,.14)&&near(depth,.55))colour=westCap;
  }else if(z>740&&x>=-303&&x<149){
   // Two registered southern views resolve a warm stone cap and a thin
   // lower shadow line over the off-white render, including the No. 24 side.
   if(mat===18&&near(y,2.15)&&near(h,.20)&&near(depth,.43))colour=southBand;
   if(mat===10&&near(y,2.29)&&near(h,.08)&&near(depth,.52))colour=southCoping;
  }
  if(!colour&&!part)continue;
  data??=rows.slice();
  if(part==='sill'){
   data[i+5]=.68;data[i+13]=.29;
   data[i+8]*=.454/.36;data[i+10]*=.454/.36;data[i+20]=27;
  }else if(part==='post'){
   const dx=rows[i],dz=rows[i+2],start=[x-dx/2,z-dz/2];
   if(!priorEnd||Math.hypot(start[0]-priorEnd[0],start[1]-priorEnd[1])>.01)bay=0;
   const pier=bay++%2===0,w=pier?.405:.067,d=pier?.49:.075;
   priorEnd=[x+dx/2,z+dz/2];
   const length=Math.hypot(dx,dz);
   data[i]=dx*w/length;data[i+2]=dz*w/length;
   data[i+8]*=d/depth;data[i+10]*=d/depth;
   // Only the starting pier of each continuous run is inset by half a
   // brick, keeping the full pier inside the inherited alignment.
   const inset=bay===1?w/2:0;
   data[i+12]=start[0]+dx*inset/length;data[i+14]=start[1]+dz*inset/length;
   const low=pier?-.20:.44,high=pier?2.21:2.032;
   data[i+5]=high-low;data[i+13]=.16+(high+low)/2;
   colour=pier?brick:steel;data[i+20]=pier?27:29;
  }
  data.set(colour,i+16);
  if(part){
   bounds??=spatial.slice();
   bounds.set(Y.Visibility.prepare(data.subarray(i,i+28),geometry),i/28*5);
  }
 }
 return data?{data,geometry,spatial:bounds||spatial,count:data.length/28}:null;
}
function rowlock(){
 const g=new Geo.Geometry(),n=35,pitch=width/n;
 // Bricks laid on edge across the knee wall have visible end joints on both
 // faces and on top. The body underneath supplies the recessed mortar bed.
 for(let j=0;j<n;j++)cuboid(g,-width/2+(j+.5)*pitch,.438,0,pitch-.004,.079,.464);
 return g;
}
function moulding(){
 const g=new Geo.Geometry();
 // The southern cap has two small projecting arrises beneath the top slab.
 // Keep both flanks continuous around the existing fitted masonry sections.
 for(const side of [-1,1]){
  const section=[[.198,1.904],[.216,1.916],[.223,1.931],[.223,1.943],
   [.205,1.951],[.207,1.962],[.226,1.972],[.226,1.984],[.211,1.991]];
  for(let j=1;j<section.length;j++){
   const [a,h]=section[j-1],[b,k]=section[j];
   const face=[[-width/2,h,side*a],[width/2,h,side*a],[width/2,k,side*b],[-width/2,k,side*b]];
   g.quad(...(side>0?face:face.reverse()));
  }
 }
 return g;
}
// The old fence planner reserves complete 2.4 m bays around each model.
// Finish the outside edge at an authored pillar, canopy upright or side rail.
// Offsets are in world X/Z from the model origin, on the north and south sides.
const portalEnds=[
 [764,[[0,-18.825],[0,18.825]]],
 [765,[[.20,-10.3975],[1.75,9.1875]]],
 [766,[[2.60,-11.6725],[2.60,11.6725]]]
];
function portalRails(engine,fences){
 if(!Y.CAMPUS)return;
 const plain=fences.filter(run=>run.campus&&!run.style&&!run.mesh);
 const cube=Geo.box(),key='perimeter335-portal-railing',metal='#4b5b51';
 for(const [id,ends] of portalEnds){
  const f=Y.CAMPUS.features.find(f=>f.properties.pickId===id);if(!f)continue;
  const [gx,gz]=f.geometry.coordinates;
  for(const [ox,oz] of ends){
   const goal=[gx+ox,gz+oz],side=Math.sign(oz);
   let start,dist=6,height;
   for(const run of plain)for(const p of [run.a,run.c]){
    if((p[1]-goal[1])*side<0)continue;
    const d=Math.hypot(p[0]-goal[0],p[1]-goal[1]);
    if(d<dist){dist=d;start=p;height=run.height;}
   }
   if(!start||dist<.06)continue;
   const ex=(goal[0]-start[0])/dist,ez=(goal[1]-start[1])/dist,angle=Math.atan2(-ez,ex);
   function box(at,y,w,h,d,colour,material){
    const m=M.transform([start[0]+at*ex,y,start[1]+at*ez],[w,h,d],angle);
    engine.add(key,cube,m,colour,[material,0,0,0]);
   }
   // Match the existing two rails, plinth top and picket pitch. The plinth
   // extends below the street surface; the terrain pass grades the long bars.
   box(dist/2,.13,dist,.58,.34,'#a8aca0',10);
   for(const y of [.22,height-.08])box(dist/2,.16+y,dist,.065,.065,metal,29);
   const bays=Math.ceil(dist/2.4),span=dist/bays,count=Math.ceil(span/.18);
   for(let bay=0;bay<bays;bay++){
    if(bay)box(bay*span,.16+height/2,.09,height,.09,metal,29);
    for(let j=1;j<count;j++)box((bay+j/count)*span,.16+height/2,.035,height-.16,.035,metal,29);
   }
   // Only the Southeast Gate has a lower transverse side screen. Finish
   // its taller incoming rails on their own end post beside that screen.
   if(id===766)box(dist-.045,.16+height/2,.09,height,.09,metal,29);
  }
 }
}
function emitCourses(engine,fences){
 portalRails(engine,fences||[]);
 let bricks,edge;
 for(const run of fences||[]){
  if(!run.campus||!['tiled-wall','masonry'].includes(run.style))continue;
  const [x,z]=run.a,dx=run.c[0]-x,dz=run.c[1]-z,len=Math.hypot(dx,dz);
  if(len<.01)continue;
  const matrix=M.transform([x+dx/2,.16,z+dz/2],[len/width,1,1],Math.atan2(-dz,dx));
  if(run.style==='tiled-wall')engine.add('perimeter-east-rowlock',bricks??=rowlock(),matrix,'#868781',[21,0,0,0]);
  else engine.add('perimeter-south-cap-moulding',edge??=moulding(),matrix,'#a49887',[21,0,0,0]);
 }
}
Y.CampusPerimeterFinishes={handles,fit,emitCourses};
})(YY);
