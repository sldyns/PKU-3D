/* The university's 2024 Yannan Road film shows a paved walk, a yellow guide
 * strip and low seats along the planted edge. The sidewalk follows the southern
 * garden wall from the mapped west entrance to Xuesu North Third Street. */
(function(Y){'use strict';
function layout(){
 const road=Y.CAMPUS.features.find(f=>f.properties.pickId===77);
 const dorm=Y.CAMPUS.features.find(f=>f.properties.pickId===130);
 const wall=Y.YannanPerimeter319.input.segments.find(c=>c.id==='south-east-mapped-adjusted-display').localXZ;
 const [start,end]=wall,line=road.geometry.coordinates,half=road.properties.width/2;
 const edge=line.map((p,i)=>{
  const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  return [p[0]+half*dz/length,p[1]-half*dx/length];
 });
 const interpolate=(a,b,x)=>a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);
 function kerb(x){
  const j=edge.findIndex((q,i)=>i+1<edge.length&&q[0]<=x&&edge[i+1][0]>=x);
  if(j<0)throw Error('Yannan Road no longer spans the southern garden frontage');
  return interpolate(edge[j],edge[j+1],x);
 }
 const first=start[0],last=end[0],seatOrigin=dorm.properties.bounds[0]+1.6;
 function span(x){return kerb(x)-interpolate(start,end,x)-.21;}
 const stations=[first,first+1.8,...edge.map(p=>p[0]).filter(x=>x>first&&x<last),last-1.8,last].sort((a,b)=>a-b);
 return {first,last,seatOrigin,kerb,span,stations};
}
function approach(){
 const {seatOrigin,kerb}=layout(),x=seatOrigin+7.2,p=[x,kerb(x)-.64],target=[x+8.8,kerb(x+8.8)-3.5];
 return {p,yaw:Math.atan2(target[0]-p[0],p[1]-target[1]),pitch:-.086};
}
const title={w:129,h:44,xy:[110,35,108,35,108,32,115,33,115,36,110,36,12,41,8,42,8,38,9,37,8,37,8,35,6,35,6,32,13,30,10,30,12,29,9,43,10,32,12,25,9,27,10,24,9,24,5,28,8,28,7,29,5,26,5,22,2,25,2,22,6,23,4,15,0,15,1,13,3,13,6,15,8,13,9,20,9,21,11,20,12,22,15,25,15,26,14,18,12,15,14,16,18,22,21,18,21,22,22,22,22,25,24,20,22,18,25,18,32,19,27,14,32,14,33,13,35,15,34,21,32,21,27,25,32,26,30,29,28,29,24,31,26,30,25,31,24,27,21,28,21,29,19,29,20,32,21,32,21,34,23,34,23,33,28,33,29,34,28,37,24,37,23,36,24,42,21,44,10,28,6,20,13,21,18,26,26,19,26,21,26,25,8,21,23,26,17,21,24,26,17,29,108,9,104,10,104,8,108,8,121,8,121,12,107,12,107,11,101,19,100,19,100,12,99,12,100,6,102,20,103,20,103,25,108,22,107,22,107,19,106,19,105,15,110,20,110,24,111,24,110,27,113,23,112,26,112,23,115,19,113,18,114,18,118,18,115,15,121,14,121,20,123,16,123,19,121,23,120,23,121,30,121,27,122,28,115,27,111,30,106,29,106,28,102,29,103,29,103,37,102,6,113,27,120,20,102,27,101,37,111,29,108,26,24,10,19,8,21,6,24,6,19,11,11,11,10,8,11,8,12,5,14,5,15,10,12,10,35,6,28,8,34,2,35,3,36,6,35,9,32,11,28,11,33,9,3,8,2,8,2,2,3,1,6,3,6,9,9,8,9,10,6,11,4,11,6,6,105,38,104,41,103,38,107,40,110,40,110,41,121,42,120,40,123,39,120,5,117,7,117,6,123,6,123,1,125,1,124,7,128,4,128,6,129,6,129,16,128,38,129,39,127,41,121,43,108,43,108,42,128,16,120,41,57,33,56,35,56,34,53,31,53,34,52,33,55,31,62,30,61,30,61,27,61,24,65,24,59,27,54,22,53,24,52,22,51,19,50,22,50,19,53,10,54,6,54,10,61,19,58,16,62,17,62,12,57,14,57,12,61,11,62,10,62,7,64,7,70,16,67,12,70,12,71,13,66,18,70,18,67,21,76,9,75,9,74,6,75,1,69,6,75,0,78,2,78,4,81,7,83,23,76,23,80,25,73,26,68,27,72,29,69,29,65,28,67,29,67,32,80,33,78,31,80,31,81,33,76,33,79,36,68,36,68,42,64,44,65,27,58,25,51,7,62,15,66,13,61,35,57,22,53,21,66,16,70,24,62,33,68,33,77,22,80,24,59,20,62,19,65,22],tri:[0,1,2,0,3,4,4,5,0,3,0,2,6,7,8,9,10,11,11,12,13,14,15,16,9,14,6,7,6,17,11,13,18,15,14,18,6,8,9,9,11,18,14,9,18,19,20,21,20,22,21,23,24,25,24,23,26,27,28,29,28,27,30,31,32,33,33,34,31,35,36,37,38,39,40,19,41,42,21,40,19,43,44,45,46,47,48,48,49,50,51,52,53,54,55,56,56,57,58,54,59,60,61,62,63,63,64,61,65,66,67,66,65,68,69,70,71,72,73,74,75,76,77,77,78,79,75,80,81,81,82,83,20,19,84,30,24,26,28,30,26,32,31,85,85,35,37,86,40,39,44,43,39,87,48,50,88,51,53,54,56,58,59,54,58,62,61,89,66,68,90,80,77,79,24,30,91,35,85,31,43,86,39,69,50,92,55,54,88,89,61,90,92,68,69,77,80,75,91,30,85,86,43,93,55,88,53,87,69,71,75,81,74,37,91,85,47,93,43,89,51,88,74,81,83,91,37,38,47,46,93,51,89,94,95,74,83,39,38,37,48,87,46,94,89,90,74,95,72,38,40,21,68,94,90,72,95,71,42,84,19,68,92,94,84,42,95,69,87,50,87,95,42,95,87,71,96,97,98,98,99,96,96,100,101,96,102,103,97,96,103,102,96,101,104,105,106,106,107,108,106,109,104,109,110,111,112,113,114,114,115,116,112,117,118,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,130,133,134,135,136,137,138,135,139,120,140,141,142,143,144,145,106,108,117,114,116,122,121,146,127,130,147,130,134,147,136,135,138,111,141,148,142,144,149,109,106,145,117,112,114,125,124,121,130,127,131,146,139,150,148,142,149,148,104,109,151,112,118,131,127,129,104,148,149,151,118,120,128,127,126,148,109,111,140,120,150,126,127,124,151,141,111,138,121,124,120,141,151,121,138,146,150,120,146,139,146,138,152,153,154,154,155,152,153,152,156,157,158,159,159,160,161,159,162,163,163,157,159,162,159,161,164,165,166,166,167,164,164,168,169,165,170,171,172,165,164,164,169,172,170,165,172,173,174,175,175,176,177,178,179,180,178,181,182,183,173,175,175,177,183,179,178,183,173,178,182,173,183,178,184,185,186,185,184,187,187,188,189,190,191,192,193,194,195,196,197,198,199,200,201,201,202,203,204,205,206,189,207,208,185,187,209,194,193,196,196,198,200,201,203,210,192,204,206,189,208,209,209,187,189,197,196,193,204,192,210,211,207,189,207,211,190,200,199,196,191,190,211,210,199,201,190,192,206,199,210,192,212,213,214,215,216,217,216,215,218,219,220,221,221,222,223,222,221,224,225,226,227,228,229,230,231,232,233,234,235,236,237,238,239,237,240,241,241,242,243,244,245,246,246,247,244,248,249,250,251,252,253,254,255,256,254,257,258,251,259,260,261,262,263,264,265,266,267,268,269,270,271,272,272,273,270,274,275,276,276,277,278,216,218,214,214,218,212,279,221,223,280,222,224,229,228,227,232,231,281,238,237,282,283,241,243,245,244,283,255,254,253,259,251,258,223,264,279,265,264,263,271,270,274,276,278,284,213,212,284,267,221,279,285,222,280,231,228,281,228,231,286,241,283,237,283,244,287,258,253,254,264,288,263,275,274,270,289,284,212,228,286,227,237,283,282,282,283,287,253,258,251,261,263,288,290,274,276,284,289,276,227,286,225,282,287,236,291,251,260,269,290,276,285,226,225,248,236,287,292,291,260,289,269,276,226,285,280,291,292,261,219,269,289,293,222,285,262,261,292,269,219,267,222,293,234,223,288,264,221,267,219,235,234,293,288,223,250,236,294,234,295,250,223,236,248,294,250,295,248,294,248,295]};
/* South entrance, looking northeast from Yannan Road. The 2024 project
 * photograph shows a narrow return in grey brick, a little bronze plaque
 * on the existing stone wall and a red/charcoal diagram board. Dimensions
 * and the obscured bases are fitted. The image and its fine print are not used. */
function entranceFrame(){
 const [a,b]=Y.YannanPerimeter319.input.segments.find(s=>s.id==='south-east-mapped-adjusted-display').localXZ;
 const r=Math.atan2(a[1]-b[1],b[0]-a[0]),c=Math.cos(r),s=Math.sin(r);
 return {origin:a,r,world:(u,v)=>[a[0]+u*c+v*s,a[1]-u*s+v*c]};
}
function innerPostStation(){
 const union=Y.CAMPUS.features.find(f=>f.properties.pickId===1339);
 return union.properties.bounds[1]-2.4;
}
function entrance(engine){
 const frame=entranceFrame(),G=Y.Geo.Geometry,cube=Y.Geo.box();
 // Each assembly has its own local datum. CampusTerrain.place adds the
 // site's elevation to its instance once, so a slope cannot deform the sign.
 function draw(name,g,u,v,color,material){
  const [x,z]=frame.world(u,v),m=Y.M.transform([x,0,z],[1,1,1],frame.r);
  engine.add('yannan838-south-guide-'+name,g,m,color,[material,838,0,0]);
 }
 function box(g,l,r,b,t,back,front){
  for(let i=0;i<cube.v.length;i+=8){
   const p=[l+(cube.v[i]+.5)*(r-l),b+(cube.v[i+1]+.5)*(t-b),back+(cube.v[i+2]+.5)*(front-back)];
   g.vertex(p,cube.v.slice(i+3,i+6),cube.v.slice(i+6,i+8));
  }
 }
 function face(g,l,r,b,t,z){g.quad([l,b,z],[r,b,z],[r,t,z],[l,t,z]);}
 function rule(g,l,r,b,t,z,w){
  face(g,l,r,b,b+w,z);face(g,l,r,t-w,t,z);
  face(g,l,l+w,b+w,t-w,z);face(g,r-w,r,b+w,t-w,z);
 }
 // Both walking films follow this side of the No. 62 enclosure from the
 // stone corner to the inner bollards. The courtyard beyond stays open.
 // Fit the repeated brick piers to the confirmed run. Each bay sits on
 // its own terrain sample, with a projecting pier at its northern end.
 const returnU=.17,near=-.20;
 const far=(innerPostStation()-frame.world(returnU,0)[1])/Math.cos(frame.r);
 const bays=5,bayLength=(near-far)/bays,half=bayLength/2,shoulder=-half+.27;
 const brick=new G(),dress=new G();
 box(brick,-.165,.165,.285,1.825,shoulder,half);
 box(brick,-.213,.213,.285,1.856,-half,shoulder);
 box(dress,-.172,.172,-.24,.285,shoulder,half);
 box(dress,-.22,.22,-.24,.285,-half,shoulder);
 box(dress,-.184,.184,1.825,1.895,shoulder,half);
 box(dress,-.234,.234,1.856,1.936,-half,shoulder);
 for(let i=0;i<bays;i++){
  const centre=near-(i+.5)*bayLength;
  draw('return-brick',brick,returnU,centre,'#73736c',27);
  draw('return-stone',dress,returnU,centre,'#939185',24);
 }
 const bronze=new G();box(bronze,-.235,.235,1.248,1.559,-.021,.013);
 draw('plaque',bronze,.43,.218,'#827050',6);
 const u=1.69,v=.365,red=new G(),dark=new G(),print=new G(),map=new G(),diagram=new G();
 const start=.113,top=1.58,z=.082;
 box(red,-.52,-.125,start,top,-.084,.078);
 box(dark,-.125,.52,start,top,-.084,.078);
 // Two shallow insets, their borders, and the heading remain legible without
 // fabricating the small print in either the introduction or the map legend.
 rule(print,-.479,-.166,.76,1.427,z,.0055);
 rule(print,-.084,.483,.76,1.427,z,.0055);
 face(map,-.077,.476,.766,1.421,z-.001);
 function letterPoint(i){return[-.448+title.xy[2*i]/title.w*.242,1.469+title.xy[2*i+1]/title.h*.079,z+.001];}
 for(let i=0;i<title.tri.length;i+=3)print.tri(letterPoint(title.tri[i]),letterPoint(title.tri[i+1]),letterPoint(title.tri[i+2]));
 // A schematic based on the campus model, with the same north-up orientation
 // for the perimeter, the historic houses and the current entrance marker.
 const px=x=>-.062+(x+225)/220*.522,py=y=>.829+(496-y)/203*.498;
 function line(g,a,b,thick){
  const dx=b[0]-a[0],dy=b[1]-a[1],n=thick/(2*Math.hypot(dx,dy)),off=[dy*n,-dx*n],z0=z+.001;
  g.quad([a[0]+off[0],a[1]+off[1],z0],[b[0]+off[0],b[1]+off[1],z0],[b[0]-off[0],b[1]-off[1],z0],[a[0]-off[0],a[1]-off[1],z0]);
 }
 const footprint=Y.CAMPUS.features.find(f=>f.properties.pickId===838).geometry.coordinates[0];
 for(let i=1;i<footprint.length;i++){
  const a=footprint[i-1],b=footprint[i];
  line(diagram,[px(a[0]),py(a[1])],[px(b[0]),py(b[1])],.0026);
 }
 for(const f of Y.CAMPUS.features){
  const p=f.properties;
  if(![258,259,260,262,263,264,265,266,267,268,269,801,802,803,804].includes(p.pickId))continue;
  const [x0,z0,x1,z1]=p.bounds;
  face(diagram,px(x0),px(x1),py(z1),py(z0),z+.002);
 }
 const x=px(frame.origin[0]),y=py(frame.origin[1]);
 red.tri([x,y+.010,z+.003],[x-.010,y-.007,z+.003],[x+.010,y-.007,z+.003]);
 draw('red',red,u,v,'#9e2830',24);draw('charcoal',dark,u,v,'#303637',24);
 draw('map-ground',map,u,v,'#282e30',24);draw('lettering',print,u,v,'#c8b595',24);
 draw('map-ink',diagram,u,v,'#9aa7a0',24);
}

// The west gable and the south porch of No. 53 both appear in the March
// 2026 film. Register the separate basal forks to those two walls. The canopy
// survey resolves crown groups, so retain its existing mature tree locations.
const whiteTrunks=new Set([850426,800706]);
function westGarden(engine,{twigs,leaves}){
 const shrubs=[
  [-56.02,336.05,1.47,1.41,.27],[-53.64,333.30,.93,1.19,2.12],
  [-55.05,327.71,1.68,1.88,4.20],[-54.74,322.42,1.16,1.59,1.11],
  [-46.61,333.30,.94,1.24,5.02]
 ];
 for(const [x,z,width,height,yaw] of shrubs){
  const matrix=Y.M.transform([x,Y.Landscape42.elevation(x,z)+.032,z],[width,height,width],yaw);
  engine.add('yannan53-shrub-stems',twigs,matrix,'#695d50',[6,0,0,0],[0,-2,1,1]);
  engine.add('yannan53-shrub-leaves',leaves,matrix,'#526d44',[45,0,0,0],[0,-2,1,1]);
 }
}
function entrancePosts(engine){
 // Opposite views in 2025 and 2026 put the pair at the inner paving seam,
 // beside No. 62 and north of the union building. The station is fitted.
 const path=Y.CAMPUS.features.find(f=>f.properties.pickId===465).geometry.coordinates;
 const z=innerPostStation(),[a,b]=path;
 const t=(z-a[1])/(b[1]-a[1]),x=a[0]+t*(b[0]-a[0]);
 const length=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=(b[1]-a[1])/length,nz=(a[0]-b[0])/length;
 const blue=new Y.Geo.Geometry(),band=new Y.Geo.Geometry(),shoe=new Y.Geo.Geometry(),N=16;
 const ring=(i,y,r)=>[r*Math.cos(i*2*Math.PI/N),y,r*Math.sin(i*2*Math.PI/N)];
 function sides(g,low,high,rad,upper){
  for(let i=0;i<N;i++)g.quad(ring(i+1,low,rad),ring(i,low,rad),ring(i,high,upper),ring(i+1,high,upper));
 }
 sides(shoe,.115,.143,.089,.089);sides(blue,.143,.495,.085,.082);
 sides(band,.495,.597,.082,.082);sides(blue,.597,.637,.082,.083);sides(blue,.637,.649,.083,.075);
 for(let i=0;i<N;i++)blue.tri([0,.649,0],ring(i+1,.649,.075),ring(i,.649,.075));
 for(const side of [-1,1]){
  const m=Y.M.transform([x+side*.77*nx,0,z+side*.77*nz],[1,1,1],0);
  for(const [name,g,c] of [['post-blue',blue,'#68acb8'],['post-band',band,'#633246'],['post-shoe',shoe,'#4a5455']]){
   engine.add('yannan838-south-guide-'+name,g,m,c,[24,838,0,0]);
  }
 }
}

function emit(engine){
 const {first,last,seatOrigin,kerb,span,stations}=layout(),G=Y.Geo.Geometry;
 const path=new G(),guide=new G(),verge=new G(),base=new G(),edge=new G(),wood=new G();
 // The crossing landings flatten towards the mapped paths at both ends.
 const transition=x=>Math.min(1,(x-first)/1.8,(last-x)/1.8);
 const level=(x,d)=>.124+Math.min(1,d/2.2)*.035*transition(x);
 function point(x,d,y){
  const z=kerb(x)-d;return [x,Y.Landscape42.elevation(x,z)+y,z];
 }
 // The stone corner and the guide board stand on the paved entrance mouth.
 const bedFront=x=>span(x)-1.40*Math.min(1,Math.max(0,(x-first-2.40)/.76));
 function sheet(g,a,b,from,to,h,uvOrigin=0){
  const loc=[[a,from(a)],[b,from(b)],[b,to(b)],[a,to(a)]];
  const ps=loc.map(([x,d])=>point(x,d,h(x,d))),uv=loc.map(([x,d])=>[x-first,d-uvOrigin]);
  g.tri(ps[0],ps[1],ps[2],uv.slice(0,3));
  if(from(a)!==to(a))g.tri(ps[0],ps[2],ps[3],[uv[0],uv[2],uv[3]]);
 }
 const zero=()=>0,guideNear=()=>.80,guideFar=()=>1.10;
 for(let j=1;j<stations.length;j++){
  const a=stations[j-1],b=stations[j];
  sheet(path,a,b,zero,guideNear,level);
  sheet(guide,a,b,guideNear,guideFar,level,.80);
  const parts=[a,...[first+2.4,first+3.16].filter(x=>x>a&&x<b),b];
  for(let k=1;k<parts.length;k++){
   const l=parts[k-1],r=parts[k],dl=bedFront(l),dr=bedFront(r);
   sheet(path,l,r,guideFar,bedFront,level);
   if(r<=first+2.4)continue;
   sheet(verge,l,r,bedFront,span,()=>.102);
   path.quad(point(l,dl,level(l,dl)),point(r,dr,level(r,dr)),point(r,dr,.102),point(l,dl,.102));
  }
 }
 // Along each seat the light stone plinth, charcoal end stones and narrow
 // timber strips have independent profiles. The planting remains open at
 // the ends. Intermediate caps and the longitudinal gaps catch real shadows.
 function block(g,a,b,near,far,bottom,top){
  const ends=[a,b].map(x=>{
   const d=bedFront(x),h=level(x,d);
   return [point(x,d+near,h+bottom),point(x,d+far,h+bottom),point(x,d+near,h+top),point(x,d+far,h+top)];
  });
  const [l,r]=ends;
  g.quad(l[2],r[2],r[3],l[3]);g.quad(l[0],r[0],r[2],l[2]);g.quad(r[1],l[1],l[3],r[3]);
  g.quad(l[1],l[0],l[2],l[3]);g.quad(r[0],r[1],r[3],r[2]);
 }
 for(const [start,length] of [[seatOrigin+4.8,10.1],[seatOrigin+22.0,12.2],[seatOrigin+43.6,13.1]]){
  const stop=start+length;
  block(base,start,stop,.025,.59,-.07,.344);
  for(const x of [start,stop-.68])block(edge,x,x+.68,0,.61,.344,.45);
  const inner=start+.69,n=Math.ceil((length-1.38)/2.5);
  for(let j=0;j<n;j++){
   const a=inner+j*(length-1.38)/n+.004,b=inner+(j+1)*(length-1.38)/n-.004;
   for(let k=0;k<7;k++)block(wood,a,b,.007+k*.087,.085+k*.087,.342,.443);
  }
 }
 const id=77,frame=Y.M.identity();
 for(const [name,g,col,mat] of [['paving',path,'#a3a49d',55],['guide',guide,'#ae995f',55],
  ['grass',verge,'#708462',23],['seat-base',base,'#b5b2a5',24],['seat-caps',edge,'#5b5f5a',24],['seat-wood',wood,'#907753',6]]){
  engine.add('site-walk-yannan-'+name,g,frame,col,[mat,id,0,0]);
 }
 entrance(engine);
 entrancePosts(engine);
}
Y.YannanRoadside={layout,approach,emit,entranceFrame,westGarden,whiteTrunks};
})(YY);
