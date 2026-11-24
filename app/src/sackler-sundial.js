/* Marble equatorial sundial in the circular walk north of the Foreign Languages Building. */
(function(Y){'use strict';
const sourceId='node/14285776653',walkId='way/876533969';
const latitude=39.9940324*Math.PI/180,baseTurn=(5+49/60)*Math.PI/180;
const sin=Math.sin,cos=Math.cos,tau=2*Math.PI,G=Y.Geo;
// Keep the frozen acquisition dataset intact. The reviewed point belongs
// to the later site survey, like the plantings and pavement fitted around it.
const frame=Y.CAMPUS.frame,decimals=n=>Math.round(n*1000)/1000;
const centre=[decimals((116.2998381-frame.origin[0])*frame.metresPerLongitudeDegree),
 decimals((frame.origin[1]-39.9940324)*frame.metresPerLatitudeDegree)];
const [east,south]=centre;
const ring=Y.CAMPUS.features.find(f=>f.properties.id===walkId);
// Approach the carved west face from the centreline of the mapped footway.
const west=ring?.geometry.coordinates.reduce((a,b)=>a[0]<b[0]?a:b);
const walkApproach=west?{p:west,yaw:Math.atan2(east-west[0],west[1]-south)}:null;
const feature={type:'Feature',properties:{id:sourceId,name:'日晷',label:'日晷',kind:'heritage',pickId:1342,
 tags:{tourism:'artwork',artwork_type:'installation','name:zh':'日晷'},centre,
 bounds:[east-.75,south-.75,east+.75,south+.75],height:2.98,floors:0,displayRadius:3.4,frontAngle46:-1.63,category:'园林',walkApproach,
 source:'OpenStreetMap 具名点位、北京大学文物档案与 2026 年 11 月现场照片',
 url:'https://zys.pku.edu.cn/wwbh/wwxx/6bazys376.htm',heightSource:'校方记载高近三米，各部件比例按照片拟合',
 scopeNote:'赛克勒博物馆与外文楼之间的汉白玉赤道式日晷。2026 年 11 月照片可见穿盘的金属晷针。台座、晷盘、西面刻线和修剪绿篱依照片拟合。',
 confidence:'mapped-point-and-contemporary-photo'},geometry:{type:'Point',coordinates:centre}};
const previouslyMapped=Y.CAMPUS.features.find(f=>f.properties.id===sourceId);
if(!previouslyMapped){
 if(Y.CAMPUS.features.some(f=>f.properties.pickId===feature.properties.pickId))throw Error('Sundial picking identifier is already in use');
 Y.CAMPUS={...Y.CAMPUS,features:[...Y.CAMPUS.features,feature]};
}
const registered=previouslyMapped||feature;
const stoneTop=2.337,axis=[0,sin(latitude),-cos(latitude)],back=[0,-axis[1],-axis[2]],diskCentre=[0,2.587,.045];

// A succession of chamfered square rings retains the narrowing stele, overhangs
// and two lotus mouldings. Dimensions are visual fits to the documented height.
const baseProfile=[[-.055,.587,.025],[.069,.587,.025],[.105,.545,.022],
 [.122,.476,.021],[.404,.476,.025],[.451,.458,.031],[.486,.417,.026],
 [.513,.368,.017],[.550,.315,.012],[.578,.278,.009],[2.028,.218,.007],
 [2.051,.229,.009],[2.087,.272,.013],[2.155,.296,.013],[2.188,.302,.010],
 [2.267,.303,.009],[2.284,.319,.008],[stoneTop,.319,.008]];
function squareRing(y,r,b){
 return [[-r+b,-r],[r-b,-r],[r,-r+b],[r,r-b],[r-b,r],[-r+b,r],[-r,r-b],[-r,-r+b]]
  .map(([x,z])=>[x,y,z]);
}
function pedestal(){
 const g=new G.Geometry(),rings=baseProfile.map(row=>squareRing(...row));
 for(let j=1;j<rings.length;j++)for(let i=0;i<8;i++){
  const k=(i+1)%8;g.quad(rings[j-1][i],rings[j][i],rings[j][k],rings[j-1][k]);
 }
 const r=rings.at(-1);for(let i=0;i<8;i++)g.tri([0,stoneTop,0],r[(i+1)%8],r[i]);
 return g;
}
function lotusBand(){
 const g=new G.Geometry();
 for(const [base,h,r,width,n] of [[.404,.093,.465,.840,7],[2.062,.089,.279,.527,7]]){
  for(let side=0;side<4;side++){
   const a=side*Math.PI/2;
   const point=(u,y,depth)=>[u*cos(a)+depth*sin(a),y,-u*sin(a)+depth*cos(a)];
   for(let j=0;j<n;j++){
    const centre=width*((j+.5)/n-.5),w=width/n*.48;
    let prev;
    for(let k=0;k<=10;k++){
     const t=k/10,q=t*2-1,lobe=Math.sqrt(Math.max(0,1-q*q)),u=centre+w*q;
     const ring=[point(u,base+h*(1-.89*lobe),r+.002),
      point(u,base+h*(1-.49*lobe),r+.019*lobe),point(u,base+h,r-.018)];
     if(prev){g.quad(prev[0],ring[0],ring[1],prev[1]);g.quad(prev[1],ring[1],ring[2],prev[2]);}
     prev=ring;
    }
   }
  }
 }
 return g;
}
// Plane parallel to the equator. The stone base follows the garden axis,
// while the metal through-pin points towards true north at the site's latitude.
function dialPoint(x,rise,normal){
 return [diskCentre[0]+x,diskCentre[1]+cos(latitude)*rise+axis[1]*normal,
  diskCentre[2]+sin(latitude)*rise+axis[2]*normal];
}
function radial(g,profile,sides,caps=false){
 const rings=profile.map(([offset,r])=>Array.from({length:sides},(_,i)=>{
  const a=tau*i/sides;return dialPoint(r*cos(a),r*sin(a),offset);
 }));
 for(let k=1;k<rings.length;k++){
  const [z,r]=profile[k],[previousZ,previousR]=profile[k-1];
  // All coplanar faces share the geographic normal, including in the offline builder.
  const normal=z===previousZ?(r>previousR?back:axis):undefined;
  for(let i=0;i<sides;i++){
   const j=(i+1)%sides;g.quad(rings[k-1][i],rings[k][i],rings[k][j],rings[k-1][j],normal);
  }
 }
 if(caps)for(const k of [0,rings.length-1]){
  const centre=dialPoint(0,0,profile[k][0]),n=k===0?back:axis;
  for(let i=0;i<sides;i++){
   const j=(i+1)%sides;g.tri(centre,rings[k][k===0?i:j],rings[k][k===0?j:i],undefined,[n,n,n]);
  }
 }
}
function dial(){
 const stone=new G.Geometry(),bronze=new G.Geometry(),marks=new G.Geometry();
 radial(stone,[[-.043,.009],[-.043,.320],[-.040,.335],[-.032,.344],[.029,.344],[.039,.337],[.042,.322],[.042,.009],[-.043,.009]],96);
 // The lower arc sits in a small inclined marble cradle on the cap.
 const seat=[[-.100,-.304],[.100,-.304],[.100,-.176],[-.100,-.176]];
 const top=seat.map(([x,r])=>dialPoint(x,r,-.033));
 const foot=top.map(q=>[q[0],stoneTop-.008,q[2]-.022]);
 for(let i=0;i<4;i++){const j=(i+1)%4;stone.quad(foot[i],foot[j],top[j],top[i]);}
 stone.quad(...top);
 radial(bronze,[[-.61,.001],[-.55,.005],[-.31,.008],[.30,.008],[.53,.0052],[.64,.0006]],18,true);
 for(const side of [-1,1])for(let i=0;i<48;i++){
  const a=tau*i/48,start=i%2?.297:.275,end=.317,w=i%2?.0020:.0028;
  const p=(r,u)=>dialPoint(r*cos(a)-u*sin(a),r*sin(a)+u*cos(a),side*.043);
  if(side<0)marks.quad(p(start,-w),p(end,-w),p(end,w),p(start,w),back);
  else marks.quad(p(start,-w),p(start,w),p(end,w),p(end,-w),axis);
 }
 return {stone,bronze,marks};
}
// Traced from the west-facing panel in the November photograph. Other faces
// have recorded inscriptions, but their individual seal strokes are unresolved.
const westLines=[
 [[73,638],[76,201],[80,77],[82,69],[97,68],[98,58],[104,54],[190,54],[199,59],[199,65],[209,68],[212,75],[215,371],[219,667]],
 [[101,136],[115,131],[122,126],[122,116]],[[101,151],[117,144],[123,140]],[[100,163],[115,157],[123,153]],[[104,168],[105,187],[111,195],[117,196],[123,190],[125,173]],
 [[137,128],[151,132],[181,128],[182,143],[153,145]],[[137,129],[139,155],[137,188],[134,202]],[[151,160],[150,185],[144,203]],[[154,161],[166,157],[176,159],[190,165]],[[167,166],[167,187],[165,209]],
 [[112,233],[126,229],[149,230],[177,230]],[[117,245],[130,241],[138,244],[136,262],[129,266],[115,266]],[[113,249],[110,263],[107,282],[112,286],[129,276]],[[135,268],[134,286],[136,310]],[[146,245],[151,263],[159,270],[169,273]],[[167,244],[175,247],[181,256]],[[173,270],[178,279],[178,309]],
 [[110,339],[133,339]],[[106,351],[117,351],[124,355],[135,354]],[[104,370],[115,378]],[[126,376],[135,369]],
 [[107,386],[108,403],[114,411],[126,411],[132,403],[133,386]],[[110,391],[128,392]],[[148,336],[148,350],[151,359]],[[159,334],[157,351],[160,361]],[[177,335],[174,353],[167,360]],
 [[140,366],[151,364],[174,364]],[[152,361],[148,375],[140,383]],[[177,362],[168,375],[159,380]],[[147,386],[146,406],[150,414],[167,414],[174,407],[173,388]],[[149,392],[170,392]],
 [[120,430],[133,430],[150,435],[156,441]],[[113,448],[128,446],[143,440]],[[121,466],[127,458],[143,457]],[[119,474],[137,473],[145,474]],
 [[120,469],[121,485],[128,491],[143,489]],[[152,444],[151,474],[153,500],[153,531]],[[176,453],[174,473],[170,482],[158,486]],[[147,491],[139,499],[120,508],[98,525]]
];
function panel(){
 const g=new G.Geometry();
 const p=([x,v],bias)=>{const t=Math.max(0,Math.min(1,1-v/760)),r=.278+(.218-.278)*t;return [-r-bias,.578+(2.028-.578)*t,(x/288-.5)*2*r];};
 for(const [number,line] of westLines.entries())for(let j=1;j<line.length;j++){
  const a=p(line[j-1],.0011),b=p(line[j],.0011),dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dy,dz);
  const width=number===0?.00115:.0018,up=-dz/len*width,across=dy/len*width;
  g.quad([a[0],a[1]-up,a[2]-across],[b[0],b[1]-up,b[2]-across],[b[0],b[1]+up,b[2]+across],[a[0],a[1]+up,a[2]+across],[-1,0,0]);
 }
 return g;
}
function hedgeSpray(seed){
 const g=new G.Geometry(),r=Y.M.rng(seed);
 // A shared 26 cm length of hedge. Bent, pointed leaves catch light on
 // both sides of the clipped crown. A few leaf tips extend past the edge.
 for(let k=0;k<85;k++){
  const face=k%4,x=r()-.5,y=face<2?.49+(r()-.5)*.025:.105+r()*.36;
  const z=face<2?-.51+r()*.48:face===2?.002:-.552;
  const a=r()*tau,w=.009+r()*.009,len=.021+r()*.017;
  const tilt=(r()-.46)*.72,dx=cos(a)*w/.26,dz=sin(a)*w,ux=-sin(a)*len/.26,uz=cos(a)*len;
  const p=(u,v,h)=>[x+u*dx+v*ux,y+h+v*len*tilt,z+u*dz+v*uz];
  const tip=p(0,1,0),foot=p(0,-.83,0),mid=p(0,0,.004);
  const left=p(-1,.03,0),right=p(1,-.01,0);
  g.tri(foot,mid,left);g.tri(left,mid,tip);g.tri(tip,mid,right);g.tri(right,mid,foot);
 }
 return g;
}
function garden(engine,walk,centre,origin,id){
 const body=new G.Geometry(),twigs=new G.Geometry(),points=walk.geometry.coordinates.slice(0,-1);
 const sprays=[124,620,937].map(hedgeSpray),random=Y.M.rng(142857),sections=[];
 // Use the garden-facing side of the mapped road. Leave the complete path
 // width open at each bend, including the loose tips of the foliage.
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length],n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.26);
  for(let j=0;j<n;j++){
   const t=j/n,x=a[0]+(b[0]-a[0])*t-centre[0],z=a[1]+(b[1]-a[1])*t-centre[1],r=Math.hypot(x,z);
   const exterior=r-(walk.properties.width||2)/2-.19,dx=x/r,dz=z/r;
   const inner=exterior-.56,h=.48+.032*sin(x*2.9+z*.64)+.018*sin(z*4.7)+.01*random(),foot=.068+.036*random();
   sections.push({x:dx*exterior,z:dz*exterior,dx,dz,h,
    points:[[inner+.07,foot],[inner+.018,.20],[inner+.025,h-.06],[inner+.074,h-.013],
     [exterior-.45,h+.004],[exterior-.29,h+.015],[exterior-.13,h+.009],[exterior-.050,h-.023],
     [exterior-.012,h-.075],[exterior-.011,.22],[exterior-.054,foot]]
     .map(([rad,y])=>[dx*rad,y,dz*rad])});
  }
 }
 for(let i=0;i<sections.length;i++){
  const a=sections[i],b=sections[(i+1)%sections.length];
  for(let k=1;k<a.points.length;k++)body.quad(a.points[k-1],a.points[k],b.points[k],b.points[k-1]);
  const x=(a.x+b.x)/2,z=(a.z+b.z)/2,dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
  // The path winds clockwise in campus x/z; local +z must face away
  // from the centre independently of the digitized ring's winding.
  const yaw=Math.atan2(a.dx+b.dx,a.dz+b.dz);
  const m=Y.M.transform([origin[0]+x,origin[1],origin[2]+z],[len,(a.h+b.h)/.98,1],yaw);
  const variant=i%3;engine.add('sackler-sundial-spray-'+variant,sprays[variant],m,
   ['#718a4e','#879957','#657e48'][variant],[3,id,0,0]);
  const p=(u,y,d)=>[x+u*dx-a.dx*d,y,z+u*dz-a.dz*d];
  for(let twig=0;twig<2;twig++){
   const u=random()-.5,depth=.13+random()*.31,width=.012,top=p(u+.08,.24,depth-.02);
   const l=p(u-width/len,-.055,depth),r=p(u+width/len,-.055,depth),back=p(u,-.055,depth+.018);
   twigs.tri(l,top,r);twigs.tri(r,top,back);twigs.tri(back,top,l);
  }
 }
 return {body,twigs};
}
function emit(engine){
 const features=Y.CAMPUS.features,landmark=features.find(f=>f.properties.id===sourceId),walk=features.find(f=>f.properties.id===walkId);
 if(!landmark||!walk)throw Error('Missing the mapped sundial or its circular walk');
 const {centre,pickId}=landmark.properties,origin=[centre[0],Y.Landscape42?.elevation(...centre)||0,centre[1]];
 const dialFrame=Y.M.transform(origin),plinthFrame=Y.M.transform(origin,[1,1,1],baseTurn);
 const add=(name,g,m,colour,material)=>engine.add('sackler-sundial-'+name,g,m,colour,[material,pickId,0,0]);
 const head=dial(),hedge=garden(engine,walk,centre,origin,pickId);
 add('stele',pedestal(),plinthFrame,'#c8c4ab',21);add('lotus',lotusBand(),plinthFrame,'#c2bfa6',21);
 add('west-engraving',panel(),plinthFrame,'#aba78f',21);
 add('disk',head.stone,dialFrame,'#d3d0bc',21);add('hour-lines',head.marks,dialFrame,'#aca991',21);
 add('through-pin',head.bronze,dialFrame,'#6e5a44',11);
 add('garden',hedge.body,dialFrame,'#455e39',3);add('garden-twigs',hedge.twigs,dialFrame,'#6a6252',6);
}
Y.SacklerSundial={emit,feature:registered};
})(YY);
