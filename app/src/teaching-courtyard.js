/* Second Teaching Building courtyard. Both inner faces come from the mapped L.
   The stepped bridge outline can be picked out in the January 2026 image.
   Section heights are fitted to the upper doorway and the two photographed flights. */
(function(Y){'use strict';
const owner=92,feature=Y.CAMPUS.features.find(f=>f.properties.pickId===owner);
const ring=feature.geometry.coordinates[0],origin=ring[3];
const unit=p=>{const dx=p[0]-origin[0],dz=p[1]-origin[1],d=Math.hypot(dx,dz);return [dx/d,dz/d];};
const U=unit(ring[2]),V=unit(ring[4]),det=U[0]*V[1]-U[1]*V[0];
const length=Math.hypot(ring[4][0]-origin[0],ring[4][1]-origin[1]);
function world(u,v){return [origin[0]+U[0]*u+V[0]*v,origin[1]+U[1]*u+V[1]*v];}
function local(x,z){const dx=x-origin[0],dz=z-origin[1];return [(dx*V[1]-dz*V[0])/det,(dz*U[0]-dx*U[1])/det];}
const strips=[[-.45,48,-.45,8.4],[-.45,21.5,8.4,12],[-.45,14.6,12,17.35],[-.45,8.35,17.35,27.6]];
const outline=[[-.45,-.45],[48,-.45],[48,8.4],[21.5,8.4],[21.5,12],[14.6,12],[14.6,17.35],[8.35,17.35],[8.35,27.6],[-.45,27.6]];
const excavation=outline.map(([u,v])=>world(u,v));excavation.push(excavation[0]);
const access=[...outline,[-.45,15.22],[-6.04,15.22],[-6.04,9.70],[-.45,9.70],outline[0]].map(p=>world(...p));
const groundCut={pickId:owner,ring:access,geometry:{type:'Polygon',coordinates:[access]}};
const cutPolygons=strips.map(([a,b,c,d])=>[[a,c],[b,c],[b,d],[a,d]].map(([u,v])=>world(u,v)));
const bounds=[0,1].map(i=>Math.min(...excavation.map(p=>p[i]))).concat([0,1].map(i=>Math.max(...excavation.map(p=>p[i]))));
const floor=-2.98,rim=.17,bridge=.79,rise=(rim-floor)/18,going=.36,landing=1.52,stairFoot=27.6-(18*going+landing);
const doorway=[8.55,17.05];
// The photographed four-step return descends south inside the bridge outline.
const bridgeStair={west:9.65,east:14.6,head:15.16,going:.4125,count:4,landingEnd:17.35};
// The mapped footway, steps and exterior footway meet at the ends of the flight.
const stairCentre=(bridgeStair.west+bridgeStair.east)/2;
const entry=world(-3.33,12.5),head=world(stairCentre,bridgeStair.head-.035);
const foot=world(stairCentre,bridgeStair.head+bridgeStair.count*bridgeStair.going);
// The outer junction stays on the existing cross-path. Retain the old fork as a
// bend of the western return so neither branch cuts across the planted strip.
const [oldFork,east]=Y.CAMPUS.features.find(f=>f.properties.id==='way/240825559').geometry.coordinates;
const eastU=local(...east)[0],oldU=local(...oldFork)[0],along=(13.8-oldU)/(eastU-oldU);
const junction=oldFork.map((n,i)=>n+along*(east[i]-n));
const bridgeLegs=new Map([
 ['way/1157605800',[{id:0,original:world(-3.33,16.80),line:[entry,world(2.5,12.5),world(6.5,14),world(stairCentre,14),head]}]],
 ['way/1157605801',[{id:1,original:world(4.10,16.84),line:[head,foot]}]],
 ['way/240825558',[
  {id:2,original:world(8.55,16.88),line:[foot,world(stairCentre,bridgeStair.landingEnd+.35),world(14.3,21),world(14.3,25.5),world(14.1,35.5),junction]},
  {id:3,original:oldFork,line:[junction,oldFork],keepFar:true}
 ]],
 ['way/240825559',[{id:4,original:oldFork,line:[junction],keepFar:true}]]
]);
const atHead=(leg,p)=>[leg.original,leg.line[0]].some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<.02);
function sourceLeg(edge){
 return bridgeLegs.get(edge.source)?.find(leg=>atHead(leg,edge.points[0])||atHead(leg,edge.points.at(-1)));
}
function bridgeLeg(edge){return sourceLeg(edge)?.id??-1;}
function passage(edge){
 const leg=sourceLeg(edge);if(!leg)return null;
 const first=edge.points[0],last=edge.points.at(-1),reverse=!atHead(leg,first),points=leg.line.slice();
 if(leg.keepFar)points.push(reverse?first:last);
 return reverse?points.reverse():points;
}
Y.TeachingCourtyard={bridgeLeg,entry,passage,owner,feature,U,V,det,length,world,local,strips,cutPolygons,bounds,groundCut,doorway,bridgeStair,floor,rim,bridge,rise,going,landing,stairFoot,
 approach(){const p=world(7.0,28.45),q=world(7.0,stairFoot-2);return {p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:-.40};}};
})(YY);
(function teachingCourtModel(Y){'use strict';
const {owner,feature,U,V,det,length,world,local,strips,doorway,bridgeStair,floor,rim,bridge,rise,going,landing,stairFoot}=Y.TeachingCourtyard;
const sections=new Map([['026-west-court-south-12',[1,2,false]],['026-cap-13',[1,2,true]],
 ['026-west-court-lintel-14',[0,1,false]],['026-cap-15',[0,1,true]],
 ['026-west-court-north-16',[-1,0,false]],['026-cap-17',[-1,0,true]]]);
function fitWall(key,data,original){
 const s=sections.get(key);if(!s)return null;
 const model=Y.Building026,plan=model.plan(feature),frac=i=>i<0?0:i===2?1:doorway[i]/length;
 const part=model.patch(plan.west,.78,1,frac(s[0]),frac(s[1]));
 const g=s[2]?Y.Footprints.surface(part,model.levels.body):Y.Footprints.walls(part,s[0]===0?5.5:0,model.levels.body);
 const geometry={...original,v:new Float32Array(g.v)};
 return {geometry,data,count:1,spatial:Y.Visibility.prepare(data,geometry)};
}
// Carry each sash, mullion, reveal and glass shaft with the photographed court
// opening. The short run formerly north of the large window fits on the south
// return. The road elevation and upper-storey envelope use their original rows.
function fitWindow(row,i){
 if(row[i+21]!==owner||row[i+13]>14.75)return false;
 const [u,v]=local(row[i+12],row[i+14]);
 const back=u< -5.45&&u> -6.5&&v>length*.4&&v<length*.56;
 if(!back&&(u<-.34||u>1.66||v<.35||v>length-.35))return false;
 let start=0,end=12.7,lo=47.2,hi=length;
 if(v>=length*.56){start=length*.56;end=length;lo=doorway[1];hi=47.2;}
 else if(v>=length*.4||back){start=length*.4;end=length*.56;lo=doorway[0];hi=doorway[1];}
 else if(v>=12.7){start=12.7;end=length*.4;lo=0;hi=doorway[0];}
 const k=(hi-lo)/(end-start),delta=lo+(v-start)*k-v;
 row[i+12]+=delta*V[0];row[i+14]+=delta*V[1];
 for(const j of [0,8]){const along=(row[i+j+2]*U[0]-row[i+j]*U[1])/det;
  row[i+j]+=(k-1)*along*V[0];row[i+j+2]+=(k-1)*along*V[1];}
 return true;
}
function frame(u,y,v,sx=1,sy=1,sz=1){
 const p=world(u,v);return new Float32Array([U[0]*sx,0,U[1]*sx,0,0,sy,0,0,V[0]*sz,0,V[1]*sz,0,p[0],y,p[1],1]);
}
let bamboo;
function bambooGeometry(){
 if(bamboo)return bamboo;
 const G=Y.Geo,wood=new G.Geometry(),leaf=new G.Geometry();
 wood.plantSeasons=leaf.plantSeasons=15;
 const stem=h=>[.075*(h/2.5)**2,h,.055*Math.sin(h*1.3)*(h/2.5)];
 function ring(p,r,n){return Array.from({length:n},(_,i)=>{
  const a=i*2*Math.PI/n;return [p[0]+r*Math.cos(a),p[1],p[2]+r*Math.sin(a)];
 });}
 function join(a,b){for(let i=0;i<a.length;i++){const j=(i+1)%a.length;wood.quad(a[j],a[i],b[i],b[j]);}}
 const bottom=ring(stem(0),.011,6);let previous=bottom;
 for(let i=0;i<6;i++)wood.tri(stem(0),bottom[i],bottom[(i+1)%6]);
 for(let node=1;node<=8;node++){
  const h=node*.3125,r=.0105*(1-.87*h/2.5);
  const profile=node===2||node===4?[[h-.017,r],[h-.008,r+.0015],[h,r]]:[[h,r]];
  for(const [y,rad] of profile){
   const next=ring(stem(y),rad,6);join(previous,next);previous=next;
  }
 }
 for(let i=0;i<6;i++)wood.tri(stem(2.5),previous[(i+1)%6],previous[i]);
 for(let j=0;j<12;j++){
  const h=.43+j*.169,angle=2.4*j+.24*Math.sin(j),start=stem(h);
  const reach=.21+.14*Math.sin(Math.PI*(j+.5)/12);
  const lift=.10+.11*Math.sin(j*3.2+.4)**2+.07*(j/12);
  const point=t=>[start[0]+t*reach*Math.cos(angle),h+t*(lift+.07*(1-t)),start[2]+t*reach*Math.sin(angle)];
  // The sprays leave a visible lower shaft. Each blade attaches to the actual
  // twig chord; both share the same transform and the same wind response.
  const path=[point(0),point(.5),point(1)],radii=[.0036,.0022,.0012];
  for(let i=0;i<2;i++)join(ring(path[i],radii[i],3),ring(path[i+1],radii[i+1],3));
  for(let k=0;k<8;k++){
   const t=.16+.115*k,part=t<.5?0:1,f=t*2-part;
   const a=path[part].map((v,i)=>v+(path[part+1][i]-v)*f);
   const az=angle+(k%2?1:-1)*(.56+.46*(1-t)),dx=Math.cos(az),dz=Math.sin(az);
   const len=.151+.073*Math.sin(k+j+.7)**2,half=.013+.005*Math.sin(k*2.1)**2;
   const lift=.026+.082*Math.sin(k*2.1+j)**2;
   const mid=[a[0]+dx*.46*len,a[1]+lift,a[2]+dz*.46*len];
   const l=[mid[0]+dz*half,mid[1],mid[2]-dx*half],r=[mid[0]-dz*half,mid[1]-.003,mid[2]+dx*half];
   const tip=[a[0]+len*dx,a[1]+lift*(.5+Math.sin(k+j*.7))-.039*t,a[2]+len*dz];
   leaf.tri(a,r,l);leaf.tri(l,r,tip);
  }
 }
 return bamboo={wood,leaf};
}
// The April 2018 completion view registers this narrow strip between the stair
// and the garden paving. Individual culms and growth stages are a stand fit.
function emitUpperBamboo(engine,bedWest,bedEast,bedStart,bedEnd,soilY){
 const {M}=Y,{wood,leaf}=bambooGeometry();
 const random=M.rng(920421),counts=[9,7,8,6,7,8,6,8,10];
 const along=[.70,1.81,3.06,4.23,5.42,6.87,8.12,9.45,10.76];
 const offset=[.02,-.11,.08,-.07,.07,-.06,.13,-.10,.07];
 for(let j=0;j<counts.length;j++)for(let i=0;i<counts[j];i++){
  const u=(bedWest+bedEast)*.5+.14+offset[j]+(random()-.5)*.78;
  const v=bedStart+along[j]+(random()-.5)*Math.min(.98,bedEnd-bedStart-along[j]);
  const [x,z]=world(u,v),spread=.76+.30*random(),h=1.52+1.64*random();
  const row=M.transform([x,soilY-.014,z],[spread,h/2.5,spread],random()*Math.PI*2);
  engine.add('teaching-court-bamboo-upper-culms',wood,row,'#73835c',[24,owner,0,0]);
  const colour=['#607b49','#6c8654','#78905d','#587047'][Math.floor(random()*4)];
  engine.add('teaching-court-bamboo-upper-leaves',leaf,row,colour,[38,owner,0,0]);
 }
}
function emit(engine){
 const {Geo:G,M}=Y,groups=new Map(),base=frame(0,0,0),cube=G.box().v;
 function group(key,colour,mat){
  let b=groups.get(key);if(!b){b={g:new G.Geometry(),colour,mat};groups.set(key,b);}return b.g;
 }
 function box(g,a,b,c,d,y,top){
  for(let i=0;i<cube.length;i+=8){
   const p=[(a+b)/2+cube[i]*(b-a),(y+top)/2+cube[i+1]*(top-y),(c+d)/2+cube[i+2]*(d-c)];
   const n=cube.slice(i+3,i+6),uv=Math.abs(n[1])>.5?[p[0],p[2]]:[Math.abs(n[0])>.5?p[2]:p[0],p[1]];
   g.vertex(p,n,uv);
  }
 }
 function face(g,pts,uv=pts.map(p=>[p[0],p[2]])){
  g.tri(pts[0],pts[1],pts[2],[uv[0],uv[1],uv[2]]);
  g.tri(pts[0],pts[2],pts[3],[uv[0],uv[2],uv[3]]);
 }
 function top(g,a,b,c,d,y,wood=false){
  const pts=[[a,y,c],[a,y,d],[b,y,d],[b,y,c]];face(g,pts,pts.map(p=>wood?[p[2],p[0]]:[p[0],p[2]]));
 }
 const deck=group('deck','#aa8058',61),stone=group('retaining','#8b8274',24),cap=group('coping','#b3b1a8',24);
 const tread=group('stairs','#a9a8a1',55),pier=group('gallery-piers','#b29571',6),timber=group('gallery-beams','#927652',6);
 const rail=group('rails','#babcb6',29),basement=group('basement','#938d84',18),glass=group('lower-windows','#626f70',28);
 const metal=group('window-frames','#495151',29),awning=group('glass-awning','#91a3a3',28);
 for(const [a,b,c,d] of strips)top(deck,a,b,c,d,floor,true);
 // The plinth behind the pergola continues the two classroom wings below grade.
 box(basement,-.43,-.03,-.42,27.65,floor-.12,.02);
 box(basement,-.43,48,-.42,-.02,floor-.12,.02);
 function windowBay(u,v,alongNorth,width){
  const panel=(g,from,to,low,high,depth)=>alongNorth?box(g,u+from,u+to,v,v+depth,low,high):box(g,u,u+depth,v+from,v+to,low,high);
  panel(glass,-width/2,width/2,floor+.29,-.33,.036);
  for(const offset of [-width/2,0,width/2])panel(metal,offset-.036,offset+.036,floor+.28,-.26,.075);
  for(const y of [floor+.28,-.90,-.31])panel(metal,-width/2,width/2,y,y+.065,.075);
 }
 for(let u=2.4;u<47;u+=4.05)windowBay(u,0,true,2.7);
 for(let v=2.6;v<26;v+=4.0)windowBay(0,v,false,2.65);
 const walls=[[48,0,48,8.4],[48,8.4,21.5,8.4],[21.5,8.4,21.5,12],[21.5,12,14.6,12],
  [14.6,12,14.6,17.35],[14.6,17.35,8.35,17.35],[8.35,17.35,8.35,27.6]];
 const lights=group('uplight-lenses','#d9cdb5',63),housing=group('uplight-rims','#676862',29);
 const random=M.rng(920418),stones=['#9f9282','#989184','#b0a294','#a79b89'].map((c,i)=>group('wall-stone-'+i,c,62));
 for(const [x,z,X,Z] of walls){
  const dx=X-x,dz=Z-z,len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
  const a=Math.min(x,X),b=Math.max(x,X),c=Math.min(z,Z),d=Math.max(z,Z);
  const abutment=x===14.6&&X===14.6,high=abutment?rim-.10:rim+.18;
  const stairLanding=z===bridgeStair.landingEnd&&Z===z;
  if(stairLanding){
   // The outer paving and stair share the exposed wall head. Keep the
   // coping west of the opening; the rest of this wall sits below the foot.
   box(stone,a-.10,bridgeStair.west,c-.10,d+.10,floor-.12,high);
   box(cap,a-.16,bridgeStair.west,c-.16,d+.16,high,high+.10);
   box(stone,bridgeStair.west,b+.10,c-.10,d+.10,floor-.12,rim-.10);
  }else{
   box(stone,a-.10,b+.10,c-.10,d+.10,floor-.12,high);
   if(!abutment)box(cap,a-.16,b+.16,c-.16,d+.16,high,high+.10);
  }
  const lampCount=len<3?0:Math.max(1,Math.round(len/6)),spacing=len/(lampCount||1);
  for(let i=0;i<lampCount;i++){const t=(i+.5)/lampCount,u=x+dx*t+nx*.31,v=z+dz*t+nz*.31;
   box(housing,u-.105,u+.105,v-.105,v+.105,floor+.003,floor+.028);
   top(lights,u-.069,u+.069,v-.069,v+.069,floor+.031);}
  // Irregular coursed rubble, with recessed mortar between neighbouring faces.
  // Keep the matching edge vertices between courses so stones never overlap.
  const count=Math.max(1,Math.round(len/.61)),rows=9;let prev;
  for(let j=0;j<=rows;j++){
   const line=[];
   for(let k=0;k<=count;k++)line.push([k===0?0:k===count?len:(k+(random()-.5)*.55)*len/count,
    floor+.02+(high-floor-.04)*j/rows+(j&&j<rows?(random()-.5)*.21:0)]);
   if(prev)for(let k=0;k<count;k++){
    const corners=[prev[k],prev[k+1],line[k+1],line[k]],cu=corners.reduce((n,p)=>n+p[0],0)/4,cy=corners.reduce((n,p)=>n+p[1],0)/4;
    const landingStone=stairLanding&&corners.some(([s])=>x+dx*s/len>=bridgeStair.west);
    const pts=corners.map(([s,y])=>{
     s=cu+(s-cu)*.964;y=cy+(y-cy)*.954;
     const u=x+dx*s/len+nx*.105;
     if(landingStone)y=floor+.02+(y-floor-.02)*(rim-.10-floor-.04)/(high-floor-.04);
     return [u,y,z+dz*s/len+nz*.105];
    });
    // Outline is clockwise in the map frame. The stone faces look into the well.
    const uv=pts.map(p=>[lampCount?((p[0]-x)*dx+(p[2]-z)*dz)/(len*spacing):0,p[1]-floor]);
    face(stones[Math.floor(random()*stones.length)],pts,uv);
   }
   prev=line;
  }
 }
 function stoneSteps(){
  let s=stairFoot;
  for(let i=0;i<18;i++){
   const end=s+going+(i===8?landing:0),y=floor+(i+1)*rise;
   box(tread,5.88,8.35,s,end,floor-.04,y);s=end;
  }
  // Two flights of broad seating terraces and three raised bamboo beds beside them.
  s=stairFoot;
  for(let i=0;i<9;i++){
   const end=s+going*2+(i===4?landing:0),y=floor+2*(i+1)*rise;
   box(tread,-.02,4.23,s,end,floor-.04,y);s=end;
  }
  const beds=group('raised-beds','#807c70',24),soil=group('bed-soil','#514e36',0);
  const bamboo=group('bamboo','#738454',38);
  for(const [c,d,y] of [[stairFoot+.13,stairFoot+2.54,floor+1.10],[stairFoot+2.57,stairFoot+5.23,floor+2.04],[stairFoot+5.26,27.6,floor+3.00]]){
   box(beds,4.22,5.88,c,d,floor-.02,y+.23);top(soil,4.34,5.76,c+.12,d-.12,y+.239);
   for(let j=0;j<27;j++){
    const u=4.4+random()*1.28,v=c+.2+random()*(d-c-.4),h=1+random()*1.35;
    box(bamboo,u,u+.025,v,v+.025,y+.24,y+h);
    for(let k=0;k<6;k++){const t=.4+random()*.55,ang=random()*Math.PI*2,dx=Math.cos(ang)*.21,dz=Math.sin(ang)*.21;
     bamboo.tri([u,y+h*t,v],[u+dx*.53-dz*.12,y+h*t+.09,v+dz*.53+dx*.12],[u+dx,y+h*t+.035,v+dz]);}
   }
  }
 }
 stoneSteps();
 // Two low timber levels and movable slatted planters line the inside return.
 const apron=group('timber-terrace','#a27b53',61),edging=group('timber-edges','#8c6f51',6);
 for(const [a,c,y] of [[8.8,8.0,floor+.105],[9.15,8.35,floor+.21]]){
  box(edging,a,21.5,c,12,floor-.015,y-.012);
  top(apron,a,21.5,c,12,y,true);
 }
 const slats=group('planter-slats','#ae9168',6),leaves=group('planter-leaves','#7b8b51',38);
 for(const [a,b,c,d,y] of [[9.4,10.85,8.53,9.02,floor+.21],[13.25,15.45,8.53,9.02,floor+.21],
  [15.62,17.58,8.53,9.02,floor+.21],[19.43,21.25,8.53,9.02,floor+.21],[2.11,2.73,5.80,6.50,floor],[2.10,2.76,18.10,18.78,floor]]){
  box(edging,a,b,c,d,y+.045,y+.33);
  for(let u=a+.008;u<b-.045;u+=.102)for(const v of [c-.016,d-.022])box(slats,u,Math.min(b,u+.086),v,v+.038,y+.078,y+.36);
  const count=Math.ceil((b-a)*(d-c)*83);
  for(let i=0;i<count;i++){const u=a+.04+random()*(b-a-.08),v=c+.04+random()*(d-c-.08);
   const ang=random()*6.283,dx=Math.cos(ang)*.12,dz=Math.sin(ang)*.12,h=y+.37+random()*.13;
   leaves.tri([u,y+.32,v],[u+dx*.38-dz*.22,h+.015,v+dz*.38+dx*.22],[u+dx,h,v+dz]);
  }
 }
 const slab=group('bridge','#aaa9a7',55),fascia=group('bridge-fascia','#686966',24);
 function slabRun(a,b,c,d){box(fascia,a,b,c,d,bridge-.47,bridge-.035);top(slab,a,b,c,d,bridge);}
 const stair=bridgeStair,foot=stair.head+stair.going*stair.count;
 slabRun(-6.12,5.0,9.70,15.22);
 slabRun(5.0,stair.west,11.82,17.32);
 slabRun(stair.west,stair.east,11.82,stair.head);
 // Join the two offset rectangles with a short return; the soffit stays clear.
 function railRun(a,c,b,d,y){
  const len=Math.hypot(b-a,d-c),n=Math.ceil(len/1.5);
  box(rail,Math.min(a,b)-.054,Math.max(a,b)+.054,Math.min(c,d)-.054,Math.max(c,d)+.054,y+.88,y+.97);
  box(rail,Math.min(a,b)-.036,Math.max(a,b)+.036,Math.min(c,d)-.036,Math.max(c,d)+.036,y+.40,y+.49);
  for(let i=0;i<=n;i++){const t=i/n,u=a+(b-a)*t,v=c+(d-c)*t;
   box(rail,u-.074,u+.074,v-.074,v+.074,y,y+1.01);}
 }
 const endRail=stair.east-.07,openRail=stair.west+.07;
 for(const [a,c,b,d] of [[-.08,9.76,5.06,9.76],[5.06,9.76,5.06,11.88],[5.06,11.88,endRail,11.88],
  [endRail,11.88,endRail,stair.head],[-.08,15.16,4.94,15.16],[4.94,15.16,4.94,17.26],
  [4.94,17.26,openRail,17.26],[openRail,17.26,openRail,stair.head]])railRun(a,c,b,d,bridge);
 for(let i=0;i<stair.count;i++){
  const v=stair.head+i*stair.going,y=bridge-(i+1)*(bridge-rim)/stair.count;
  box(tread,stair.west,stair.east,v,v+stair.going,rim-.12,y);
 }
 // Carry the rigid foot 12 mm below the 10 mm higher paved lip to bridge float rounding.
 box(tread,stair.west,stair.east,foot,stair.landingEnd+.012,rim-.12,rim);
 // The outer cheek closes the east end down to the plaza. The west cheek
 // carries the rail beside the raised deck, leaving the south landing open.
 for(const [u,depth,end] of [[endRail,.94,rim+.94],[openRail,.30,bridge+.30]]){
  const a=u-.07,b=u+.07,c=stair.head,d=stair.landingEnd;
  const low=rim-.12,h=bridge+depth;
  face(rail,[[a,low,c],[a,low,d],[a,end,d],[a,h,c]]);
  face(rail,[[b,low,d],[b,low,c],[b,h,c],[b,end,d]]);
  face(rail,[[a,h,c],[a,end,d],[b,end,d],[b,h,c]]);
  face(rail,[[a,low,d],[b,low,d],[b,end,d],[a,end,d]]);
 }
 // The metal stair and its grated stringer run along the north basement facade.
 const steel=group('steel-stair','#999e9c',29),gate=group('stair-guard','#9b9f9a',29);
 const first=19.65,step=.30,n=18,topY=rim+.22;
 box(steel,first-1.45,first,.02,1.92,topY-.18,topY);
 for(let i=0;i<n;i++){const x=first+i*step,h=topY-(i+1)*(topY-floor)/n;
  box(steel,x,x+step,.04,1.92,h-.065,h);
  if(i%2===0)box(gate,x,x+.042,1.87,1.92,h,h+.98);
 }
 function slope(g,z,width,x0,x1,y0,y1,height){
  const p=x=>x===x0?y0:y1;
  for(const side of [-1,1])face(g,[[x0,p(x0),z+side*width/2],[x1,p(x1),z+side*width/2],[x1,p(x1)+height,z+side*width/2],[x0,p(x0)+height,z+side*width/2]]);
  face(g,[[x0,y0+height,z-width/2],[x0,y0+height,z+width/2],[x1,y1+height,z+width/2],[x1,y1+height,z-width/2]]);
 }
 for(const z of [.10,1.895]){slope(steel,z,.08,first,first+n*step,topY-.23,floor-.23,.21);
  slope(gate,z,.060,first,first+n*step,topY+.91,floor+.91,.055);}
 // The timber galleries are open beneath the projecting rafters. Only the
 // two photographed entrance awnings carry glass above them.
 function gallery(a,b,north){
  const part=(g,x,X,z,Z,y,h)=>north?box(g,x,X,z,Z,y,h):box(g,z,Z,x,X,y,h);
  const count=Math.ceil((b-a)/3.12),h=floor+2.63;
  for(let i=0;i<=count;i++){const s=a+(b-a)*i/count;part(pier,s-.068,s+.068,2.34,2.48,floor,h);}
  for(const z of [.13,2.40])part(timber,a-.12,b+.12,z-.07,z+.07,h-.12,h+.12);
  for(let s=a;s<b+.05;s+=.46)part(timber,s-.037,s+.037,.05,2.66,h+.12,h+.24);
 }
 gallery(.2,17.5,true);gallery(26.1,47.6,true);gallery(2.8,23.4,false);
 for(const [a,b,c,d] of [[18.0,21.3,.08,2.10],[.08,2.2,22.0,25.1]]){
  box(awning,a,b,c,d,rim+.14,rim+.18);
  for(let u=a;u<=b+.01;u+=.64)box(metal,u,u+.038,c,d,rim+.18,rim+.23);
  box(metal,a,b,d-.045,d+.035,rim+.12,rim+.22);
 }
 // Canopy-height samples and the overhead photograph constrain the planting
 // groups. Individual stems and their sizes are visual fits.
 const treeSites=[[3.8,5.5,4.7,true],[22,5.9,5.6,true],[30,5.8,6.2,true],[37.5,5.9,5.1,true],
  [50,15,6.1,false],[30,17.5,5.0,false],[36,19.4,5.2,false]];
 const grate=group('tree-grates','#62645a',29),tree=Y.Trees46.geometry('broad',4);
 for(const [u,v,h,lower] of treeSites){
  const y=lower?floor:0;
  if(lower){box(grate,u-.56,u+.56,v-.56,v+.56,y+.002,y+.026);}
  // Upper tree offsets are finalized on terrain at their individual positions.
  for(const [name,g,colour,mat] of [['wood',tree.wood,'#776f5d',6],['shade',tree.shade,'#50633d',45],['light',tree.light,'#859258',45]]){
   const key='teaching-court-tree-'+(lower?'deck-':'lawn-')+name;
   engine.add(key,g,frame(u,y,v,h*.81,h,h*.81),colour,[mat,owner,name==='wood'?0:1,0]);
  }
 }
 for(const [key,{g,colour,mat}] of groups)engine.add('teaching-court-'+key,g,base,colour,[mat,owner,0,0]);
 // Ground ribbons follow the TIN and blend into the two rigid landings.
 const paving=new G.Geometry(),grass=new G.Geometry(),soil=new G.Geometry(),at=(g,a,b,c,d,y)=>{
  const qs=[[a,c],[a,d],[b,d],[b,c]];face(g,qs.map(([u,v])=>{const [x,z]=world(u,v);return [x,y,z];}),qs);};
 // Across the court the light stone continues east of a long narrow planted strip.
 // Keep the hedge opening at its south end and the existing path junction.
 const bedWest=8.8,bedEast=10.9,bedStart=21.9,bedEnd=33.6,pathEast=19.9;
 const pave=(a,b,c,d)=>at(paving,a,b,c,d,.18);
 pave(.02,8.35,27.6,29.25);
 for(const [a,b] of [[8.35,stair.west],[stair.west,12.6],[12.6,stair.east]]){
  pave(a,b,stair.landingEnd,bedStart);
 }
 pave(stair.east,21.5,stair.landingEnd,bedStart);
 // The short leg beyond the closed east parapet is planted, inside the stone rim.
 at(soil,stair.east,21.5,12,stair.landingEnd,.158);
 pave(21.5,45.8,8.4,12);
 pave(8.35,bedWest,bedStart,bedEnd);
 at(soil,bedWest,bedEast,bedStart,bedEnd,.158);
 emitUpperBamboo(engine,bedWest,bedEast,bedStart,bedEnd,.158);
 pave(bedEast,pathEast,bedStart,bedEnd);
 pave(pathEast,21.5,bedStart,24);
 pave(pathEast,47.2,24,25.8);
 // The exposed cross-paving between the longitudinal bed and the canopy is
 // visible in the May 2019 image. Its far boundary under crowns is uncertain.
 pave(8.35,pathEast,bedEnd,37.3);
 pave(10.9,16.3,37.3,39.28);
 at(grass,22.3,44.9,13.0,23.2,.13);
 engine.add('site-walk-teaching-court',paving,M.identity(),'#b1ada1',[55,owner,0,0]);
 engine.add('teaching-court-bed-soil-upper',soil,M.identity(),'#615c45',[0,owner,0,0]);
 engine.add('teaching-court-upper-lawn',grass,M.identity(),'#889566',[0,owner,0,0]);
}
Y.TeachingCourtModel={sections,fitWall,fitWindow,emit,bambooGeometry};
})(YY);
