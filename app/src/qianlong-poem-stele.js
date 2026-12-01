/* The municipal inventory gives 227 by 110 cm. Its wording does not distinguish
 * the pedestal. The museum front view supports applying this ratio to the slab. */
(function(Y){'use strict';
const G=Y.Geo,M=Y.M,slabBottom=.63,slabWidth=2.27,slabHeight=1.10;
function roundedFace(width,height,low,topRadius,bottomRadius,z){
 const points=[],hw=width/2;
 for(const [cx,cy,r,a] of [[hw-bottomRadius,low+bottomRadius,bottomRadius,-90],
  [hw-topRadius,low+height-topRadius,topRadius,0],[-hw+topRadius,low+height-topRadius,topRadius,90],
  [-hw+bottomRadius,low+bottomRadius,bottomRadius,180]]){
  for(let step=0;step<=6;step++){const t=(a+step*15)*Math.PI/180;points.push([cx+r*Math.cos(t),cy+r*Math.sin(t),z]);}
 }
 return points;
}
function band(g,outer,inner,reverse){
 for(let i=0;i<outer.length;i++){const j=(i+1)%outer.length;
  if(reverse)g.quad(outer[j],outer[i],inner[i],inner[j]);
  else g.quad(outer[i],outer[j],inner[j],inner[i]);
 }
}
function close(g,ring,c,reverse){
 for(let i=0;i<ring.length;i++){const j=(i+1)%ring.length;g.tri(c,ring[reverse?j:i],ring[reverse?i:j]);}
}
function panel(){
 const g=new G.Geometry();
 const section=(s,z)=>roundedFace(slabWidth-2*s,slabHeight-2*s,slabBottom+s,Math.max(.016,.129-s),Math.max(.009,.041-s),z);
 band(g,section(0,-.130),section(0,.130),false);
 for(const side of [-1,1]){
  let prev=section(0,side*.130);
  for(const [margin,z] of [[.010,.153],[.025,.163],[.081,.163],[.094,.154],[.100,.145],[.108,.145]]){
   const next=section(margin,side*z);band(g,prev,next,side<0);prev=next;
  }
  close(g,prev,[0,slabBottom+slabHeight/2,side*.145],side<0);
 }
 return g;
}
function pedestal(){
 const g=new G.Geometry(),profile=[
  [-.065,1.325,.425,.047],[.052,1.325,.425,.047],[.092,1.308,.410,.042],[.122,1.280,.392,.039],
  [.140,1.255,.375,.029],[.173,1.233,.360,.023],[.188,1.247,.366,.025],
  [.502,1.245,.365,.031],[.537,1.278,.385,.039],[.568,1.283,.385,.043],
  [.597,1.259,.365,.039],[.619,1.221,.343,.035],[.634,1.182,.309,.028]];
 const rings=profile.map(([y,w,d,b])=>[[-w+b,d],[w-b,d],[w,d-b],[w,-d+b],[w-b,-d],[-w+b,-d],[-w,-d+b],[-w,d-b]].map(([x,z])=>[x,y,z]));
 for(let j=1;j<rings.length;j++)band(g,rings[j-1],rings[j],false);
 close(g,rings[0],[0,profile[0][0],0],true);close(g,rings.at(-1),[0,profile.at(-1)[0],0],false);
 return g;
}
// The main plinth scrolls keep the authored depth and span. Across 272
// aligned transects of the Rodin Medium study, the 80%-height crest is
// 0.857 times the half-height width. Eight chords of a 3.37 superellipse
// reproduce this broad shoulder. Other mouldings keep their round section.
function relief(g,line,halfWidth,depth,face,side,broad=false){
 const steps=broad?8:4,exponent=broad?3.37:2;
 const section=Array.from({length:steps+1},(_,j)=>{
  const t=j*Math.PI/steps,c=j===steps/2?0:Math.cos(t),s=j===0||j===steps?0:Math.sin(t);
  return [Math.sign(c)*Math.abs(c)**(2/exponent),s**(2/exponent)];
 });
 let previous;
 for(let i=0;i<line.length;i++){
  const p=line[i],a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)],dir=[b[0]-a[0],b[1]-a[1]];
  const length=Math.hypot(...dir)||1,nx=-dir[1]/length,ny=dir[0]/length;
  const row=section.map(([x,h])=>{
   const u=x*halfWidth,n=Math.sign(x)*Math.abs(x)**(exponent-1)/halfWidth,z=h**(exponent-1)/depth;
   return {p:[side*(p[0]+nx*u),p[1]+ny*u,side*(face+h*depth-.0008)],n:M.norm([side*nx*n,ny*n,side*z])};
  });
  if(previous)for(let j=0;j<steps;j++){
   const a=previous[j+1],b=row[j+1],c=row[j],d=previous[j];
   g.tri(a.p,b.p,c.p,[[0,0],[1,0],[1,1]],[a.n,b.n,c.n]);
   g.tri(a.p,c.p,d.p,[[0,0],[1,1],[0,1]],[a.n,c.n,d.n]);
  }
  previous=row;
 }
}
function smoothPath(points,subdivisions=4){return M.catmull(points,subdivisions);}
function ornaments(){
 const g=new G.Geometry(),s=(x)=>Math.sin(x),pi=Math.PI;
 for(const side of [-1,1]){
  // Repeated, low undulations follow the long edges of the two inscribed faces.
  for(const y of [slabBottom+.052,slabBottom+slabHeight-.051]){
   const line=Array.from({length:69},(_,i)=>{const x=-1.022+2.044*i/68,t=i/68*10*pi;
    return [x,y+.014*s(t)+.006*s(2*t+.46)];});
   relief(g,line,.010,.009,.163,side);
  }
  for(const sign of [-1,1]){
   const line=Array.from({length:30},(_,i)=>[sign*(1.088+.008*s(i/29*6*pi)),slabBottom+.097+.868*i/29]);
   relief(g,line,.009,.008,.163,side);
  }
 }
 // The survey front shows two sinuous relief bodies facing towards the centre.
 // The back of the plinth is unresolved. The mouldings continue around it.
 for(const direction of [-1,1]){
  const path=[[-1.17,.426],[-1.09,.384],[-.98,.387],[-.90,.415],[-.82,.389],[-.74,.304],
   [-.67,.287],[-.60,.330],[-.52,.419],[-.46,.445],[-.39,.430],[-.34,.372],[-.31,.315],[-.248,.306],[-.214,.340]];
  const mirrored=ps=>ps.map(([x,y])=>[direction*x,y]);
  relief(g,smoothPath(mirrored(path)),.025,.029,.364,1,true);
  relief(g,smoothPath(mirrored([[-.24,.319],[-.208,.332],[-.184,.360],[-.166,.370],[-.169,.387],[-.198,.392]])),.014,.023,.371,1);
  for(const [x,y] of [[-1.10,.450],[-.86,.448],[-.69,.407],[-.55,.256],[-.39,.465],[-.251,.427],[-.10,.390],[-.78,.244]]){
   relief(g,smoothPath(mirrored([[x-.039,y-.009],[x-.016,y-.015],[x+.012,y+.007],[x+.031,y+.005],[x+.046,y-.005]]),3),.009,.012,.365,1);
  }
 }
 return g;
}
function build(){return [
 {name:'slab',geometry:panel(),colour:'#c9c6b9'},
 {name:'plinth',geometry:pedestal(),colour:'#b3afa0'},
 {name:'relief',geometry:ornaments(),colour:'#c1bdaf'}];}
// The city inventory and the university photograph give the slab dimensions and
// silhouette. A panorama published in 2021 places the ascent to its left. Register the
// composition across the path from the mapped Cai Yuanpei statue; no surveyed
// site elevation was available for the original panorama fit.
// PKU museum scan 3dt_bdsk_040 places the long axis north–south. Keep the
// established landscape centre and the path-linked stair endpoints.
const centre=[-208.8,-138.5],rotation=-Math.PI/2+.0046,cs=Math.cos(rotation),sn=Math.sin(rotation);
const pickId=1344,id='heritage/zhongting-imperial-poem';
const world=(u,v)=>[centre[0]+cs*u+sn*v,centre[1]-sn*u+cs*v];
const relative=(x,z)=>[(x-centre[0])*cs-(z-centre[1])*sn,(x-centre[0])*sn+(z-centre[1])*cs];
// The path and planted hillside were registered separately from the stone.
const bankYaw=-2.46,bc=Math.cos(bankYaw),bs=Math.sin(bankYaw);
const bankWorld=(u,v)=>[centre[0]+bc*u+bs*v,centre[1]-bs*u+bc*v];
const bedHalfWidth=1.38,bedHalfDepth=.49;
function point(u,v,y){const [x,z]=world(u,v);return [x,y,z];}
const corners=(w,d)=>[[-w,d],[w,d],[w,-d],[-w,-d]];
function stoneDatum(height){
 return Math.max(...corners(bedHalfWidth,bedHalfDepth).map(([u,v])=>height(...world(u,v))))+.140;
}
function closestOnPath(target,path){
 let best=Infinity,found;
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],dx=b[0]-a[0],dz=b[1]-a[1],len=dx*dx+dz*dz;
  if(!len)continue;
  const t=M.clamp(((target[0]-a[0])*dx+(target[1]-a[1])*dz)/len,0,1);
  const p=[a[0]+t*dx,a[1]+t*dz],dist=Math.hypot(target[0]-p[0],target[1]-p[1]);
  if(dist<best){found=p;best=dist;}
 }
 return found;
}
const westPath=Y.CAMPUS.features.find(f=>f.properties.id==='way/272351551');
const hillPath=Y.CAMPUS.features.find(f=>f.properties.id==='way/240825571');
function approach(aspect=1.5){
 const distance=M.clamp(5.4/aspect,6.1,11.8);
 // A narrower view steps south along the public path to keep the whole slab in frame.
 const p=closestOnPath(world((6.1-distance)*1.45,distance),westPath.geometry.coordinates),q=world(-.38,0);
 const terrain=Y.CampusTerrain;
 const eye=(terrain?.walkFloor(...p)??((terrain?.height(...p)||0)+.12))+1.68;
 const target=stoneDatum(terrain?.height||(()=>0))+.85;
 return {p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:Math.atan2(target-eye,Math.hypot(q[0]-p[0],q[1]-p[1]))};
}
const walkApproach=approach();
const feature={type:'Feature',geometry:{type:'Point',coordinates:centre},properties:{
 id,pickId,name:'乾隆御制诗碑',label:'乾隆御制诗碑',aliases:['钟亭山脚诗碑','种松戏题','土墙一首'],
 kind:'heritage',category:'园林',tags:{historic:'memorial',memorial:'stele'},centre,
 bounds:[centre[0]-2.5,centre[1]-2.5,centre[0]+2.5,centre[1]+2.5],height:1.73,floors:0,displayRadius:3.7,frontAngle46:rotation,walkApproach,
 source:'北京大学燕园文物档案、北京市园林绿化局和钟亭山脚公开照片',
 url:'https://fdcb.pku.edu.cn/yyww/wwxx/e5e6d8fc280141d79db07cfe2db28485.htm',
 references:[{title:'北京市园林绿化局 · 乾隆土墙诗碑',url:'https://yllhj.beijing.gov.cn/ztxx/lhysh/st/202402/t20240205_3557574.shtml'},
 {title:'燕园文物数字博物馆 · 建模资料',url:'https://news.pku.edu.cn/info/7921/2928451.htm'},
 {title:'钟亭山脚全景 · 2021 年发布',url:'https://www.flickr.com/photos/168761475@N07/51003992733/'}],
 summary:'钟亭山脚的横式石碑，两面分别刻有乾隆御笔《种松戏题》和《土墙一首》。',
 scopeNote:'碑文风化，双面留出刻文区。碑座、石阶、菱纹围栏和坡脚灌丛按影像拟合，阶数、树种与具体点位待实测。',
 heightSource:'市园林资料记宽 2.27 米、高 1.10 米。模型依据正视照将此宽高用于碑身，另按照片拟合碑座。',confidence:'documented-dimensions-and-site-fit'}};
const registered=Y.CAMPUS.features.find(f=>f.properties.id===id);
if(!registered){
 if(Y.CAMPUS.features.some(f=>f.properties.pickId===pickId))throw Error('Imperial poem stele picking identifier is in use');
 Y.CAMPUS={...Y.CAMPUS,features:[...Y.CAMPUS.features,feature]};
}
function pavingLevel(u,v,height){return height(...world(u,v))+.142;}
function paving(height){
 const g=new G.Geometry();
 // A level seating stone takes the monument load; surrounding flagstones
 // continue the soil grade. Embed the bed and the path edges in the slope.
 const plate=corners(bedHalfWidth,bedHalfDepth),top=stoneDatum(height);
 const upper=plate.map(([u,v])=>point(u,v,top)),lower=plate.map(([u,v])=>point(u,v,pavingLevel(u,v,height)-.11));
 band(g,lower,upper,false);g.quad(...upper);
 // Point joints on the slope and ease each exposed edge. The mortar under a
 // joint supplies continuous support between the individual flagstones.
 function flag(corners,lift){
  const centre=corners.reduce(([x,z],[u,v])=>[x+u/4,z+v/4],[0,0]);
  const ring=(inset,dy)=>corners.map(([u,v])=>{
   const x=u+Math.sign(centre[0]-u)*inset,z=v+Math.sign(centre[1]-v)*inset;
   return point(x,z,height(...world(x,z))+lift(z)+dy);
  });
  g.quad(...ring(0,-.014));
  const edge=ring(.005,-.014),face=ring(.015,0);band(g,edge,face,false);g.quad(...face);
 }
 const courses=[1.28,.69,.10,-.51,-1.15];
 for(let i=0;i+1<courses.length;i++){
  const u=i%2?[-2.26,-1.16,-.13,.91,1.72,2.26]:[-2.26,-1.72,-.68,.36,1.38,2.26];
  for(let j=0;j+1<u.length;j++)flag([[u[j],courses[i]],[u[j+1],courses[i]],[u[j+1],courses[i+1]],[u[j],courses[i+1]]],()=>.142);
 }
 // The photograph shows a narrow approach with an open lawn along the rail.
 // Join its stones to the near edge of the mapped path at the road's own level.
 const [u0,v0]=relative(...walkApproach.p),start=v0-(westPath.properties.width||2)*.5;
 const lift=v=>.122+.020*M.clamp((start-v)/(start-courses[0]),0,1);
 const cross=t=>{
  const v=start+(courses[0]-start)*t,u=u0*(1-t),w=.64+.16*t;
  return [[u-w,v],[u+w,v]];
 };
 for(let i=0;i<7;i++){
  const a=cross(i/7),b=cross((i+1)/7);flag([a[0],a[1],b[1],b[0]],lift);
 }
 return g;
}
// Adjacent risers share one wavy nosing, so the upper treads join without
// gaps at their jagged edges. Each top stays level across its actual width.
// Keep the original hillside ascent anchored to the mapped path.
const toe=closestOnPath(bankWorld(-3,2.68),hillPath.geometry.coordinates);
const head=closestOnPath(bankWorld(-5.7,-5.42),hillPath.geometry.coordinates);
const stations=[1.88,1.92,1.95,1.89,1.86,1.94,1.90,1.87,1.95,1.89,1.86].map((w,i)=>{
 const t=i/10,[u,v]=relative(toe[0]+t*(head[0]-toe[0]),toe[1]+t*(head[1]-toe[1]));
 return [u,v,w];
});
// Over this run the path continues uphill while its cross slope gradually
// returns. A level upper tread alone leaves a drop along its downhill edge.
const landingLength=1.80;
function landingLine(t){
 const last=stations.length-1,a=stations[last-1],b=stations[last];
 const length=Math.hypot(b[0]-a[0],b[1]-a[1]),d=t*landingLength/length;
 return stepLine(last).map(([u,v])=>[u+(b[0]-a[0])*d,v+(b[1]-a[1])*d]);
}
function stepLine(i){
 const [u,v,w]=stations[i],a=stations[Math.max(0,i-1)],b=stations[Math.min(stations.length-1,i+1)];
 const du=b[0]-a[0],dv=b[1]-a[1],L=Math.hypot(du,dv);
 return [-.5,-.23,.11,.34,.5].map((t,j)=>{
  const wiggle=.029*Math.sin(2.79*i+j*1.9);
  return [u-dv/L*w*t+du/L*wiggle,v+du/L*w*t+dv/L*wiggle];
 });
}
function steps(height){
 const g=new G.Geometry(),lines=stations.map((_,i)=>stepLine(i));
 let previous;
 for(let i=0;i<lines.length-1;i++){
  const front=lines[i],rear=lines[i+1];
  const y=Math.max(...rear.map(q=>height(...world(...q))))+.137;
  const foot=previous??Math.min(...front.map(q=>height(...world(...q))))-.04;
  const at=(q,h)=>point(...q,h);
  for(let j=0;j<front.length-1;j++){
   g.quad(at(front[j],y),at(front[j+1],y),at(rear[j+1],y),at(rear[j],y));
   g.quad(at(front[j+1],y),at(front[j],y),at(front[j],foot),at(front[j+1],foot));
  }
  for(const end of [0,front.length-1]){
   const a=front[end],b=rear[end],side=[at(a,y),at(b,y),at(b,height(...world(...b))-.045),at(a,height(...world(...a))-.045)];
   g.quad(...(end===0?side:side.reverse()));
  }
  previous=y;
 }
 const start=lines.at(-1),road=q=>height(...world(...q))+.123;
 let row=start.map(q=>point(...q,previous));
 for(const t of [.25,.5,.75,1]){
  const line=landingLine(t);
  const next=line.map((q,j)=>point(...q,road(q)+(1-t)*(previous-road(start[j]))));
  for(let j=0;j<row.length-1;j++)g.quad(row[j],row[j+1],next[j+1],next[j]);
  for(const j of [0,row.length-1]){
   const low=next[j].slice(),prior=row[j].slice();
   low[1]=height(low[0],low[2])-.04;prior[1]=height(prior[0],prior[2])-.04;
   const side=[row[j],next[j],low,prior];g.quad(...(j===0?side:side.reverse()));
  }
  row=next;
 }
 return g;
}
function ironwork(height){
 const g=new G.Geometry();
 function bar(a,b,w,d=w){
  const dir=M.norm(M.sub(b,a)),side=M.norm(M.cross(dir,Math.abs(dir[1])>.95?[1,0,0]:[0,1,0])),up=M.cross(dir,side);
  const end=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>M.add(p,M.add(M.mul(side,w*s/2),M.mul(up,d*t/2))));
  const l=end(a),r=end(b);band(g,l,r,false);g.quad(...l.slice().reverse());g.quad(...r);
 }
 function post(u,v,big){
  const y=pavingLevel(u,v,height),w=big?.056:.032,h=big?.94:.84;
  bar(point(u,v,y-.018),point(u,v,y+h),w);
  if(big)bar(point(u,v,y+h-.018),point(u,v,y+h+.018),.078,.078);
 }
 const outline=corners(2.11,.96);
 for(let s=0;s<4;s++){
  const a=outline[s],b=outline[(s+1)%4],n=s%2===0?4:2;
  const uv=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  const at=(t,h)=>{const q=uv(t);return point(...q,pavingLevel(...q,height)+h);};
  for(let i=0;i<n;i++){
   const t=i/n,last=(i+1)/n;
   post(...uv(t),i===0||i===n/2);
   for(const h of [.077,.63,.838])bar(at(t,h),at(last,h),.027,.033);
   for(const j of [.20,.80])bar(at(t+j/n,.078),at(t+j/n,.635),.015,.017);
   for(const [spread,lift] of [[.342,.251],[.134,.105]]){
    const diamond=[[.5-spread,.349],[.5,.349+lift],[.5+spread,.349],[.5,.349-lift]];
    const points=diamond.map(([j,h])=>at(t+j/n,h));for(let k=0;k<4;k++)bar(points[k],points[(k+1)%4],.018,.021);
   }
  }
 }
 return g;
}
function shoulders(height){
 const g=new G.Geometry();
 // The largest exposed stone stands between the rail and the lower flight.
 // Attach both shoulders to the step edges so the stones leave the treads clear.
 for(const [station,side,w,d,h,phase] of [[3,1,.36,.48,.70,1],[2,1,.24,.35,.32,3],
  [1,-1,.32,.34,.21,5],[5,-1,.37,.48,.42,0],[6,1,.21,.32,.30,2],[9,-1,.29,.37,.25,4]]){
  const [left,,,,right]=stepLine(station),dx=right[0]-left[0],dz=right[1]-left[1],length=Math.hypot(dx,dz);
  const edge=side>0?right:left,margin=side*(Math.max(w,d)+.08);
  const u=edge[0]+margin*dx/length,v=edge[1]+margin*dz/length;
  const y=height(...world(u,v)),rings=[];
  for(const [scale,lift] of [[.81,-.07],[1,.21],[.73,.74],[.31,.98]]){
   const ring=Array.from({length:9},(_,j)=>{
    const a=-j*2*Math.PI/9,k=1+.13*Math.sin(3*a+phase)+.073*Math.cos(5*a+lift);
    return point(u+scale*w*k*Math.cos(a)+.055*lift,v+scale*d*k*Math.sin(a),
     y+h*lift+.044*Math.sin(2*a+phase)*scale);
   });
   if(rings.length)band(g,rings.at(-1),ring,false);rings.push(ring);
  }
  close(g,rings.at(-1),point(u+.055,v,y+h),false);
 }
 return g;
}
function paleClusters(tips){
 const g=new G.Geometry(),r=M.rng(134411);
 // Small, pale flower clusters at the ends of leafy sprays on the photographed
 // foreground bank. Show this leafy-season appearance in the summer view.
 g.plantSeasons=2;
 for(const tip of tips){
  const yaw=Math.atan2(tip[2],tip[0]),out=[Math.cos(yaw),0,Math.sin(yaw)],side=[-out[2],0,out[0]];
  for(let k=0;k<10;k++){
   const t=k/10,angle=k*2.399+.34*r(),rad=.043*Math.sqrt(t);
   const centre=M.add(M.add(tip,M.mul(side,rad*Math.cos(angle))),M.add(M.mul(out,.026+.050*t),[0,rad*Math.sin(angle)-.027*t,0]));
   for(let j=0;j<5;j++){
    const a=j*Math.PI*2/5+angle,along=M.add(M.mul(side,Math.cos(a)),[0,Math.sin(a),0]);
    const across=M.cross(out,along),mid=M.add(centre,M.add(M.mul(along,.011),M.mul(out,.006)));
    const left=M.add(mid,M.mul(across,.006)),right=M.add(mid,M.mul(across,-.006)),end=M.add(centre,M.add(M.mul(along,.016),M.mul(out,.008)));
    g.tri(centre,end,left);g.tri(centre,right,end);
   }
  }
 }
 return g;
}
function plantHill(engine,clusters,broadLeaves){
 // The wider photograph shows staggered shrubs flanking the steps and a
 // leafy bank behind the rail. Fit groups only; it cannot identify a species.
 const beds=[
  [2.19,2.45,.96,1.29],[1.76,3.35,.85,1.19],[2.84,.78,.92,1.32],[3.35,-.48,1.05,1.44],
  [5.5,5.5,1.1,1.24],[4.18,7.5,1.3,1.42],[6.85,3.65,1.4,1.52],[7.85,1.30,1.2,1.44],
  [4.1,-1.88,.85,.91],[3.12,-2.72,1.13,1.23],[1.56,-3.52,1.18,1.58],
  [-.22,-3.25,1.05,1.48],[-1.86,-3.78,1.15,1.49],[3.70,-5.16,1.52,1.72],
  [2.06,-5.52,1.31,1.80],[.31,-6.36,1.60,1.58],[-1.88,-6.19,1.39,1.83],
  [-3.24,-7.61,1.35,1.86],[-.83,-8.24,1.53,1.95],[2.79,-8.52,1.47,2.03],
  [-5.65,2.81,1.20,.95],[-6.85,1.82,1.32,1.23],[-7.16,-.25,1.31,1.41],
  [-7.99,-2.53,1.34,1.37],[-8.88,-4.97,1.45,1.61],[-9.13,-7.33,1.29,1.52]];
 const rng=M.rng(1344),leaf=['#79905a','#688152','#82905a'],wood=['#70674f','#655d49','#655943'];
 const flowers=broadLeaves?paleClusters(broadLeaves.sprayTips):null;
 function radius(g){let r=0;for(let i=0;i<g.v.length;i+=8)r=Math.max(r,Math.hypot(g.v[i],g.v[i+2]));return r;}
 const crown=broadLeaves?Math.max(radius(broadLeaves),radius(flowers)):0;
 const paths=[hillPath,westPath],radii=clusters.map(g=>Math.max(crown,radius(g.wood),radius(g.leaves)));
 const [u0,v0]=relative(...walkApproach.p),pathStart=[u0,v0-(westPath.properties.width||2)*.5];
 for(const [u,v,width,h] of beds){
  const q=bankWorld(u,v),k=Math.floor(rng()*clusters.length),g=clusters[k];
  const uv=relative(...q);
  const apron=Math.hypot(Math.max(0,Math.abs(uv[0])-2.26),Math.max(0,-1.15-uv[1],uv[1]-1.28));
  let clearance=Math.min(apron-.06,Y.Footprints.distSegment(uv,pathStart,[0,1.28])-.83);
  for(const path of paths){
   const p=closestOnPath(q,path.geometry.coordinates);
   clearance=Math.min(clearance,Math.hypot(q[0]-p[0],q[1]-p[1])-path.properties.width/2-.12);
  }
  // Protect the full mapped path width, including the outermost leaf tips.
  const span=Math.min(width,clearance/radii[k]);if(span<.45)continue;
  const m=M.transform([q[0],.055,q[1]],[span,h,span],rng()*Math.PI*2);
  engine.add('site-island-shore-twigs-'+k,g.wood,m,wood[k],[6,pickId,0,0]);
  engine.add('site-island-shore-leaves-'+k,g.leaves,m,leaf[k],[45,pickId,0,0],[2,-2,1,1]);
  if(broadLeaves){
   engine.add('langrun-shoulder-broad-leaves',broadLeaves,m,leaf[k],[45,pickId,0,0],[2,-2,1,1]);
   if(u>1&&v>-.8)engine.add('poem-bank-flower-tips',flowers,m,k===1?'#ead7cb':'#e8dfce',[38,pickId,0,0]);
  }
 }
}
const fitted=new Map([['poem-stele-paving',paving],['poem-stele-steps',steps],['poem-stele-ironwork',ironwork],['poem-stele-step-stones',shoulders]]);
function fit(key,height){
 const make=fitted.get(key);return make?{v:new Float32Array(make(height).v)}:null;
}
function emit(engine){
 const mat=M.transform([centre[0],0,centre[1]],[1,1,1],rotation);
 for(const {name,geometry,colour} of build())engine.add('poem-stele-'+name,geometry,mat,colour,[21,pickId,0,0]);
 const tones={'poem-stele-paving':['#a6a18e',22],'poem-stele-steps':['#969180',21],
  'poem-stele-ironwork':['#414740',29],'poem-stele-step-stones':['#858679',21]};
 for(const [key,make] of fitted){const [c,m]=tones[key];engine.add(key,make(()=>0),M.identity(),c,[m,pickId,0,0]);}
}
Y.QianlongStele={feature:registered||feature,emit,fit,stoneDatum,plantHill,approach,isSurface:key=>fitted.has(key),world,stations,stepLine,landingLine};
})(YY);
