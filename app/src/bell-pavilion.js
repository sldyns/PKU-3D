/* The 2023 south-facing-bay photograph resolves a single stone platform,
 * pebble facing, seated rail bays and a metal guard around the suspended bell. */
(function(Y){'use strict';
const M=Y.M,G=Y.Geo,id=1109,top=.83,radius=4.37,columnRadius=3.39;
const canopy='v10-bell-hex-roof',ribKey=canopy+'-tile-ribs',tileCount=72;
const profile=[[5.10,.025],[4.72,.075],[4.14,.225],[3.48,.465],[2.75,.795],[2.05,1.19],[1.41,1.62],[.93,2.01],[.48,2.42]];
function lathe(g,rings,n,lift=0){
 const at=(i,[r,y])=>[r*Math.cos(i*2*Math.PI/n),y+lift,r*Math.sin(i*2*Math.PI/n)];
 for(let k=1;k<rings.length;k++)for(let i=0;i<n;i++)g.quad(at(i,rings[k-1]),at(i,rings[k]),at(i+1,rings[k]),at(i+1,rings[k-1]));
}
function canopyMesh(key){
 const g=new G.Geometry();
 if(key===canopy){
  lathe(g,profile,2*tileCount);
 }else for(let i=0;i<tileCount;i++){
  const angle=2*Math.PI*i/tileCount;
  const at=(profileIndex,j)=>{
   const [r,y]=profile[profileIndex],t=j/8,a=angle+(t-.5)*.78*2*Math.PI/tileCount;
   return [r*Math.cos(a),y+.012+Math.sin(Math.PI*t)*(.025+.092*r/profile[0][0]),r*Math.sin(a)];
  };
  for(let k=1;k<profile.length;k++)for(let j=0;j<8;j++)g.quad(at(k-1,j),at(k,j),at(k,j+1),at(k-1,j+1));
  // Round terracotta ends project past the continuous red timber fascia.
  const r=5.125,side=[-Math.sin(angle),0,Math.cos(angle)],centre=[r*Math.cos(angle),.027,r*Math.sin(angle)];
  const rim=j=>M.add(centre,M.add(M.mul(side,.137*Math.cos(j*Math.PI/8)),[0,.117*Math.sin(j*Math.PI/8),0]));
  for(let j=0;j<16;j++)g.tri(centre,rim(j+1),rim(j));
 }
 return {v:new Float32Array(g.v)};
}
function roofTrim(engine,base){
 const eave=5.92,fascia=new G.Geometry(),rafters=new G.Geometry(),wood=new G.Geometry(),soffit=new G.Geometry();
 lathe(fascia,[[5.07,-.19],[5.10,-.06],[5.11,.021]],2*tileCount,eave);
 // The rafter tails alternate with the tile ends. Their dark undersides and
 // coloured caps are visible between the circular eaves and the six bay heads.
 const cube=G.box().v;
 for(let i=0;i<tileCount;i++){
  const a=2*Math.PI*(i+.5)/tileCount,c=Math.cos(a),s=Math.sin(a);
  const at=(u,y,r)=>[u*(-s)+r*c,eave+y,u*c+r*s];
  for(let j=0;j<cube.length;j+=8){
   const p=at(cube[j]*.095,-.19+cube[j+1]*.095,4.57+cube[j+2]*.76);
   const n=[-s*cube[j+3]+c*cube[j+5],cube[j+4],c*cube[j+3]+s*cube[j+5]];
   wood.v.push(...p,...n,cube[j+6],cube[j+7]);
  }
  rafters.quad(at(-.046,-.235,4.956),at(-.046,-.144,4.956),at(.046,-.144,4.956),at(.046,-.235,4.956));
 }
 // The circular boarded soffit meets the fascia above the exposed rafter ends.
 lathe(soffit,[[3.05,.50],[3.83,.22],[4.58,-.025],[5.085,-.136]],2*tileCount,eave);
 for(const [name,g,col,mat] of [['fascia',fascia,'#764437',20],['rafters',wood,'#476252',20],['ends',rafters,'#a37752',20],['soffit',soffit,'#605747',20]])
  engine.add('bell-crown-'+name,g,base,col,[mat,id,0,0]);
}
function crown(){
 const finial=new G.Geometry();
 // A turned collar, broad shoulder and rounded stone crown follow the visible
 // silhouette. The weathered relief on the crown is unresolved in the photos.
 lathe(finial,[[0,-.015],[.49,-.015],[.49,.095],[.38,.14],[.33,.24],[.31,.38],[.38,.52],[.445,.55],[.45,.63],[.38,.69],[.32,.71],[.36,.78],[.37,1.12],[.39,1.20],[.365,1.31],[.28,1.41],[.14,1.48],[0,1.51]],48);
 return {v:new Float32Array(finial.v)};
}
const apothem=(radius+.033)*Math.sqrt(3)/2,entryNormal=[Math.sqrt(3)/2,-.5],rise=.195,tread=.385;
const apronKey='site-walk-bell-apron',stepsKey='site-steps-bell-entrance';
// Stone and bronze here are projected in metres by the material shader.
// Canonical unused UVs keep the same shared vertices in the index and sidecar.
function metricFinish(g){
 for(let j=6;j<g.v.length;j+=8){g.v[j]=0;g.v[j+1]=0;}
 return g;
}
function entryPoint(centre,u,v){
 return [centre[0]+entryNormal[0]*(apothem+v)+.5*u,centre[1]-.5*(apothem+v)+entryNormal[0]*u];
}
function apronMesh(centre,ground,datum){
 const g=new G.Geometry(),rows=6,cells=8,landing=datum+top-3*rise;
 for(let bay=0;bay<6;bay++){
  const angle=(bay+.5)*Math.PI/3,n=[Math.cos(angle),Math.sin(angle)],half=apothem/Math.sqrt(3);
  function point(t,s,lift=0){
   const u=(2*t-1)*half;
   // Feather the stone landing into the hill at both ends of the open bay.
   const side=bay===5?M.smooth(M.clamp((half-Math.abs(u))/(half-1.18),0,1)):0;
   const v=s*(1.13+side*2.25),lateral=u*(1+v/apothem);
   const x=centre[0]+n[0]*(apothem+v)-n[1]*lateral,z=centre[1]+n[1]*(apothem+v)+n[0]*lateral;
   const y=ground(x,z)+.065,weight=side*M.smooth(M.clamp((3.36-v)/2.39,0,1));
   return [x,y+weight*Math.max(0,landing-y)+lift,z];
  }
  // Half-cell perimeter vertices give adjacent staggered courses identical
  // edge samples even on the sloping approach. Recess the seams by 6 mm.
  for(let row=0;row<rows;row++){
   const s0=row/rows,s1=(row+1)/rows;
   for(let start=-(row%2);start<2*cells;start+=2){
    const first=Math.max(0,start),last=Math.min(2*cells,start+2),a=first/(2*cells),b=last/(2*cells);
    const perimeter=[];
    for(let i=first;i<=last;i++)perimeter.push([i/(2*cells),s0]);
    for(let i=last;i>=first;i--)perimeter.push([i/(2*cells),s1]);
    const mid=[(a+b)/2,(s0+s1)/2],inset=.028;
    const rim=perimeter.map(([t,s])=>point(t,s)),face=perimeter.map(([t,s])=>point(t+(mid[0]-t)*inset,s+(mid[1]-s)*inset,.006));
    const crown=point(...mid,.006);
    for(let j=0;j<rim.length;j++){const k=(j+1)%rim.length;
     g.quad(rim[j],rim[k],face[k],face[j]);g.tri(crown,face[j],face[k]);
    }
   }
  }
 }
 return metricFinish(g);
}
function entranceMesh(centre,ground,datum){
 const g=new G.Geometry();
 const point=(u,v,y)=>{const [x,z]=entryPoint(centre,u,v);return [x,y,z];};
 for(let i=0;i<2;i++){
  const edge=(i+1)*tread,width=1.10+i*.055,back=i?tread-.018:-.045,y=datum+top-(i+1)*rise;
  const corners=(w,a,b)=>[[-w,a],[w,a],[w,b],[-w,b]];
  const outer=corners(width,back,edge),inset=corners(width-.013,back+.013,edge-.013);
  const rim=outer.map(([u,v])=>point(u,v,y-.012)),cap=inset.map(([u,v])=>point(u,v,y));
  const foot=outer.map(([u,v])=>{const [x,z]=entryPoint(centre,u,v);return [x,Math.min(y-rise-.017,ground(x,z)-.015),z];});
  for(let j=0;j<4;j++){const k=(j+1)%4;g.quad(foot[j],foot[k],rim[k],rim[j]);g.quad(rim[j],rim[k],cap[k],cap[j]);}
  g.quad(...cap);
 }
 return metricFinish(g);
}
function fitGround(key,ground,datumAt){
 if(key!==apronKey&&key!==stepsKey)return null;
 const centre=Y.CAMPUS.features.find(f=>f.properties.pickId===id).properties.centre,datum=datumAt(id,...centre);
 return {v:new Float32Array((key===stepsKey?entranceMesh:apronMesh)(centre,ground,datum).v)};
}
function approach(close,aspect){
 const centre=Y.CAMPUS.features.find(f=>f.properties.pickId===id).properties.centre;
 const distance=close?Math.max(2.96,1.25/(Math.tan(1.05/2)*aspect)):Math.max(8.6,3.10/aspect);
 const p=entryPoint(centre,0,distance-apothem),terrain=Y.CampusTerrain;
 const datum=terrain?.objectHeight(id,...centre)??0;
 const support=terrain?.walkFloor(...p)??((terrain?.ground(...p)??0)+.12),eye=support+1.68;
 // From outside, frame the low front of the first riser as well as the bell.
 const toe=Math.atan2(datum+top-3*rise-eye,distance-apothem-2*tread);
 const crown=Math.atan2(datum+bellBase+2.29-eye,distance-.28);
 const pitch=close?Math.atan2(datum+3.31-eye,distance):(toe+crown)/2;
 return {p,yaw:Math.atan2(centre[0]-p[0],p[1]-centre[1]),pitch};
}
// The upper and lower registers have different repetitions. Instance each
// register independently so the full circumference uses one copy of its mesh.
const tau=2*Math.PI,bellBase=2.16,bronze='#69705e',highBronze='#777b64';
const shellProfile=[[1.01,0],[1.055,.10],[.995,.24],[.91,.44],[.855,.75],[.835,1.65],[.78,2.02],[.66,2.18],[.28,2.29]];
function shellPoint(a,y,lift){
 const step=tau/96,lo=Math.floor(a/step)*step,hi=lo+step;
 const part=Math.sin(a-lo)/(Math.sin(a-lo)+Math.sin(hi-a)),chord=Math.cos(step/2)/Math.cos(a-lo-step/2);
 const scallop=.105*(1-((1-part)*Math.cos(8*lo)+part*Math.cos(8*hi)));
 const level=i=>shellProfile[i][1]+(i<3?scallop:0);
 let r=0;
 for(let i=1;i<shellProfile.length;i++){
  const f=(y-level(i-1))/(level(i)-level(i-1));
  if(f>=0&&f<=1)r=Math.max(r,shellProfile[i-1][0]*(1-f)+shellProfile[i][0]*f);
 }
 if(!r)throw Error('Relief exceeds the bell profile');
 r=r*chord+lift;return [Math.cos(a)*r,y,Math.sin(a)*r];
}
// A shallow convex ridge has both edges set into the casting. Angular and
// vertical tangents follow the bell taper instead of floating off the body.
function ridge(g,path,width,lift,closed=false){
 const len=path.length,rows=[],normals=[];
 const at=i=>closed?(i+len)%len:M.clamp(i,0,len-1);
 for(let i=0;i<len;i++){
  const [a,y]=path[i],centre=shellPoint(a,y,0),r=Math.hypot(centre[0],centre[2]);
  const before=path[at(i-1)],after=path[at(i+1)],dx=(after[0]-before[0])*r,dy=after[1]-before[1],scale=width/(2*(Math.hypot(dx,dy)||1));
  rows.push([-1,0,1].map(k=>shellPoint(a-k*dy*scale/r,y+k*dx*scale,k?-.0017:lift)));
 }
 for(let i=0;i<len;i++)normals.push(rows[i].map((p,j)=>{
  const along=M.sub(rows[at(i+1)][j],rows[at(i-1)][j]),across=M.sub(rows[i][Math.min(2,j+1)],rows[i][Math.max(0,j-1)]);
  return M.norm(M.cross(across,along));
 }));
 for(let i=0;i<(closed?len:len-1);i++){
  const j=(i+1)%len;
  for(let k=0;k<2;k++){
   const a=rows[i],b=rows[j],an=normals[i],bn=normals[j];
   g.tri(a[k],a[k+1],b[k+1],undefined,[an[k],an[k+1],bn[k+1]]);
   g.tri(a[k],b[k+1],b[k],undefined,[an[k],bn[k+1],bn[k]]);
  }
 }
}
const samples=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
function panelFrame(g,half,y0,y1,width){
 const corners=[],p=[],r=.041;
 for(const [a,y,i] of [[half-r,y1-r,0],[-half+r,y1-r,1],[-half+r,y0+r,2],[half-r,y0+r,3]]){
  corners.push(...samples(3,t=>[a+r*Math.cos((i+t)*Math.PI/2),y+r*Math.sin((i+t)*Math.PI/2)]));
 }
 for(let i=0;i<corners.length;i++){
  const a=corners[i],b=corners[(i+1)%corners.length],count=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.06);
  for(let j=0;j<count;j++)p.push(M.lerp(a,b,j/count));
 }
 ridge(g,p,width,.011,true);
}
function chasedPearl(g,a,y,r){
 const rim=samples(14,t=>shellPoint(a+r*Math.cos(t*tau)/.83,y+r*Math.sin(t*tau),-.001));
 const crown=shellPoint(a,y,.014);
 for(let i=0;i<14;i++)g.tri(crown,rim[i+1],rim[i]);
}
function upperCasting(){
 const g=new G.Geometry(),half=Math.PI/6;
 for(const [y,w,h] of [[1.255,.024,.012],[1.307,.048,.022],[1.371,.025,.013],[1.427,.052,.021],[2.035,.026,.012]]){
  ridge(g,samples(24,t=>[(t*2-1)*half,y]),w,h);
 }
 panelFrame(g,.501,1.486,1.991,.022);panelFrame(g,.451,1.53,1.954,.012);
 for(const centre of [-.213,.213]){
  chasedPearl(g,centre,1.794,.020);
  for(const sign of [-1,1]){
   const stroke=(points,w,h)=>ridge(g,M.catmull(points.map(([x,y])=>[centre+sign*x,y]),2),w,h);
   stroke([[.181,1.60],[.126,1.637],[.145,1.692],[.171,1.754],[.125,1.808],[.068,1.816],[.071,1.863],[.044,1.852],[.028,1.817]],.026,.012);
   stroke([[.039,1.817],[.056,1.809],[.071,1.815],[.095,1.801]],.011,.006);
   stroke([[.161,1.754],[.133,1.775],[.103,1.787],[.086,1.803]],.011,.006);
   stroke([[.075,1.833],[.092,1.881],[.117,1.901]],.014,.007);
   stroke([[.123,1.802],[.097,1.754],[.065,1.741],[.051,1.758]],.015,.008);
   stroke([[.147,1.687],[.103,1.693],[.086,1.665]],.014,.007);
  }
 }
 // The narrowing crown carries short framed fields above the dragon register.
 for(const c of [-.26,.26])ridge(g,M.catmull([[c-.195,2.057],[c-.159,2.134],[c-.078,2.187],[c,2.203],[c+.078,2.187],[c+.159,2.134],[c+.195,2.057]],3),.022,.011);
 return {v:new Float32Array(metricFinish(g).v)};
}
function lowerCasting(){
 const g=new G.Geometry(),half=Math.PI/8;
 panelFrame(g,.366,.535,1.203,.021);
 const curl=[[0,.061],[.056,.041],[.102,.104],[.145,.113],[.162,.087],[.146,.070],[.126,.083]];
 for(const [a,y] of [[-.28,.68],[-.12,.73],[.041,.68],[.155,.75]]){
  ridge(g,M.catmull(curl.map(([u,v])=>[a+u,y+v]),3),.019,.010);
 }
 const breakers=[[-.305,.81],[-.236,.845],[-.185,.912],[-.127,.958],[-.086,.946],[-.084,.919],[-.109,.913],[-.117,.93]];
 for(const [shift,dy] of [[0,.008],[.305,.102]]){
  ridge(g,M.catmull(breakers.map(([a,y])=>[a+shift,y+dy]),3),.020,.011);
  ridge(g,M.catmull([[-.234,.826],[-.173,.863],[-.132,.899],[-.106,.898]].map(([a,y])=>[a+shift,y+dy]),3),.012,.006);
 }
 for(let j=0;j<2;j++)ridge(g,samples(22,t=>[(t*2-1)*.301,.622+j*.048+.024*Math.sin(t*tau*2.2+j*.6)]),.015,.008);
 // Below the sea field the edging echoes the eight curves of the actual lip.
 for(const d of [.157,.205])ridge(g,samples(20,t=>{const a=(t*2-1)*half;return [a,d+.105*(1-Math.cos(8*a))];}),.021,.009);
 return metricFinish(g);
}
function castSigns(){
 const g=new G.Geometry();
 // The archive identifies trigrams and the rising sun. Their individual
 // locations and the contour of the waves remain pictorial fits.
 const trigrams=[7,3,5,1,6,2,4,0];
 trigrams.forEach((bits,k)=>{
  const centre=k*tau/8;
  for(let line=0;line<3;line++){
   const y=.347+.105*(1-Math.cos(8*centre))+.047*line;
   const spans=bits&(1<<line)?[[-.107,.107]]:[[-.107,-.021],[.021,.107]];
   for(const [a,b] of spans)ridge(g,samples(4,t=>[centre+a+(b-a)*t,y]),.019,.009);
  }
 });
 const c=-Math.PI/4;
 ridge(g,samples(24,t=>[c+.125*Math.cos(Math.PI*t),.868+.112*Math.sin(Math.PI*t)]),.023,.011);
 return metricFinish(g);
}
const shellKey='v10-hollow-bell',reliefKey='bell1109-fitted-relief';
const sourceKeys=new Set([shellKey,reliefKey,'v10-bell-ear--1','v10-bell-ear-1','cyl6_1','cyl16_1','cyl18_0.94','cyl12_0.75','sphereSmooth',canopy,ribKey]);
function fit(key,source,geometry){
 if(!sourceKeys.has(key))return null;
 if(key===reliefKey||key===shellKey||key.startsWith('v10-bell-ear-')){
  if(source.length!==28||source[21]!==id)throw Error('Review the registered bell casting');
  const repeated=key===reliefKey,count=repeated?6:1,mesh=repeated?upperCasting():geometry,data=new Float32Array(28*count);
  for(let i=0;i<count;i++){
   const offset=i*28;data.set(source,offset);
   if(repeated)data.set(M.multiply(source,M.transform([0,0,0],[1,1,1],i*tau/count)),offset);
   data.set(M.color(repeated?highBronze:bronze),offset+16);data[offset+20]=37;
  }
  return {geometry:mesh,data,count,spatial:Y.Visibility.prepare(data,mesh)};
 }
 if(key==='cyl12_0.75'){
  // This cylinder was the exposed stem of the old low roof. Reuse its
  // original owner for the full crown, including the foot and top closures.
  if(source.length!==28||source[21]!==id)throw Error('Review the bell crown support');
  const data=new Float32Array(source),mesh=crown();
  data.set(M.transform([source[12],5.92+2.407,source[14]]));
  data.set(M.color('#858276'),16);data[20]=21;
  return {geometry:mesh,data,count:1,spatial:Y.Visibility.prepare(data,mesh)};
 }
 if(key===canopy||key===ribKey){
  if(source.length!==28||source[21]!==id)throw Error('Review the bell pavilion roof registration');
  const mesh=canopyMesh(key);return {geometry:mesh,data:source,count:1,spatial:Y.Visibility.prepare(source,mesh)};
 }
 const rows=[];
 for(let i=0;i<source.length;i+=28){
  const row=source.subarray(i,i+28);
  if(row[21]!==id){rows.push(...row);continue;}
  // The previous six-sided cylinders formed three concentric steps and a cap.
  if(key==='cyl6_1')continue;
  if(key==='sphereSmooth'){
   if(row[20]===10&&Math.abs(row[23]-2.14)<.001&&Math.abs(row[0]-.22)<.001)continue;
   rows.push(...row);continue;
  }
  const copy=new Float32Array(row);
  if(key==='cyl16_1'){
   for(const j of [0,2,8,10])copy[j]*=.255/.37;
   copy[13]=top;copy[5]=.17;
   copy.set(M.color('#75675b'),16);
  }else copy.set(M.color('#743c34'),16);
  rows.push(...copy);
 }
 const data=new Float32Array(rows);
 return {geometry,data,count:data.length/28,spatial:Y.Visibility.prepare(data,geometry)};
}
function emit(engine,centre){
 const [cx,cz]=centre,base=M.transform([cx,0,cz]),origin=M.identity(),rng=M.rng(1109);
 roofTrim(engine,base);
 const core=new G.Geometry(),coping=new G.Geometry(),deck=new G.Geometry();
 const pebbles=[new G.Geometry(),new G.Geometry(),new G.Geometry()];
 const h=Math.sqrt(3)/2,directions=[[1,0],[.5,h],[-.5,h],[-1,0],[-.5,-h],[.5,-h]];
 const hex=(i,r)=>directions[i%6].map(v=>r*v);
 const add=(key,g,m,colour,mat)=>engine.add(key,g,m,colour,[mat,id,0,0]);
 const wood=G.box(),metal=G.cylinder(10),cap=G.sphere(8,5);
 for(let i=0;i<6;i++){
  const a=hex(i,radius),b=hex(i+1,radius),length=radius;
  const dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length,nx=dz,nz=-dx;
  const local=(u,y,out=0)=>[a[0]+u*dx+out*nx,y,a[1]+u*dz+out*nz];
  const side=(g,lo,hi,lip)=>g.quad(local(0,lo,lip),local(0,hi,lip),local(length,hi,lip),local(length,lo,lip));
  side(core,-.85,top-.17,0);
  const capR=radius+.033,c=hex(i,capR),d=hex(i+1,capR);
  const edge=(t,y)=>[c[0]+(d[0]-c[0])*t,y,c[1]+(d[1]-c[1])*t];
  for(let j=0;j<4;j++){
   const f=j/4+.0007,h=(j+1)/4-.0007;
   coping.quad(edge(f,top-.17),edge(f,top),edge(h,top),edge(h,top-.17));
  }
  deck.tri([0,top,0],edge(1,top),edge(0,top),[[0,0],[d[0],d[1]],[c[0],c[1]]]);
  // Flush mortar remains visible around individual irregular, convex fieldstones.
  for(let row=0;row<4;row++){
   let u=0;
   while(u<length-.05){
    const next=Math.min(length,u+.30+rng()*.31),w=next-u;
    if(w>.08){
     const mid=(u+next)/2,y=top-.305-row*.24+(rng()-.5)*.046;
     const ry=.103+rng()*.024,lift=.018+rng()*.012,points=[];
     for(let j=0;j<9;j++){const ang=2*Math.PI*j/9,r=.86+rng()*.14;
      points.push(local(mid+Math.cos(ang)*(w-.020)*.5*r,y+Math.sin(ang)*ry*r,.002));
     }
     const g=pebbles[Math.floor(rng()*3)],peak=local(mid+(rng()-.5)*w*.14,y,lift);
     for(let j=0;j<points.length;j++)g.tri(peak,points[(j+1)%9],points[j]);
    }
    u=next;
   }
  }
  // The south-facing photograph resolves these four seated bays.
  if(![0,1,2,4].includes(i))continue;
  const ca=hex(i,columnRadius),cb=hex(i+1,columnRadius);
  const beam=(u,y,w,h,dep,shift,colour)=>add('bell-seat-rails',wood,
   new Float32Array([dx*w,0,dz*w,0,0,h,0,0,-dz*dep,0,dx*dep,0,
    cx+(ca[0]+cb[0])/2+dx*u+nx*shift,top+y,cz+(ca[1]+cb[1])/2+dz*u+nz*shift,1]),colour,20);
  const span=columnRadius-.28;
  beam(0,.70,span,.12,.29,-.07,'#733c32');
  beam(0,.13,span,.075,.087,0,'#864c3d');
  for(const sign of [-1,1]){
   beam(sign*.76,.44,1.36,.043,.065,0,'#48675a');
   beam(sign*1.12,.337,.66,.044,.065,0,'#557367');
   beam(sign*.76,.332,.05,.235,.070,0,'#506e61');
   beam(sign*.11,.38,.05,.49,.070,0,'#81473b');
  }
 }
 add('bell-plinth-wall',core,base,'#726b5e',21);
 add('bell-plinth-coping',coping,base,'#b9b0a0',24);
 add('bell-plinth-deck',deck,base,'#bcb4a5',24);
 ['#8b8170','#9a8a74','#757c70'].forEach((c,i)=>add('bell-set-stone-'+i,pebbles[i],base,c,21));
 const ground=(x,z)=>Y.Landscape42?.elevation(x,z)||0;
 add(apronKey,apronMesh(centre,ground,0),origin,'#afa99d',24);
 add(stepsKey,entranceMesh(centre,ground,0),origin,'#b9b1a0',24);
 const waves=lowerCasting();
 for(let i=0;i<8;i++)add('bell-wave-panels',waves,M.transform([cx,bellBase,cz],[1,1,1],i*tau/8),highBronze,37);
 add('bell-cast-signs',castSigns(),M.transform([cx,bellBase,cz]),highBronze,37);
 // A round metal guard surrounds the bell inside the larger timber enclosure.
 const ring=new G.Geometry(),segments=48;
 for(const h of [.12,1.36])for(let k=0;k<segments;k++){
  const point=(i,y,r)=>[Math.cos(i*2*Math.PI/segments)*r,top+h+y,Math.sin(i*2*Math.PI/segments)*r];
  for(let j=0;j<6;j++){
   const at=(i,n)=>point(i,.033*Math.sin(n*Math.PI/3),1.39+.033*Math.cos(n*Math.PI/3));
   ring.quad(at(k,j),at(k,j+1),at(k+1,j+1),at(k+1,j));
  }
 }
 add('bell-guard-rings',ring,base,'#90784e',9);
 for(let i=0;i<32;i++){
  const a=2*Math.PI*i/32,x=cx+1.39*Math.cos(a),z=cz+1.39*Math.sin(a),post=i%4===0;
  const r=post?.039:.019,h=post?1.49:1.24;
  add('bell-guard-bars',metal,M.transform([x,top+(post?0:.12),z],[r,h,r]),'#947d55',9);
  if(post)add('bell-guard-caps',cap,M.transform([x,top+h+.015,z],[.064,.064,.064]),'#9e875b',9);
 }
}
Y.BellPavilion={sourceKeys,fit,emit,fitGround,approach};
})(YY);
