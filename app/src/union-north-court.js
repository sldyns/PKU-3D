/* PKU Union's January 2024 report locates the plaza north of Xiaobailou.
 * Opposing 2025/26 walks show its grey paving wrapping the east doorway,
 * a narrow planted pocket beside the bollards, and steps in the planted
 * bank. The canopy obscures their outlines in the January 2026 imagery.
 * These are local display fits between the roof, two paths and wall. */
(function(Y){
'use strict';
const prefix='site-walk-union-north-',floor=.12;
const stairKey=prefix+'bank-stone',bankKey=prefix+'bank-earth';
const rampKey=prefix+'bank-ramp-masonry';
const front=470.62,back=469.12,lip=.16;
const left=-164.70,right=-154.20,stairL=-158.70,stairR=-157.05;
const rect=(x0,z0,x1,z1)=>[[x0,z0],[x0,z1],[x1,z1],[x1,z0]];
function ribbonQuads(id){
 const f=Y.CAMPUS.features.find(f=>f.properties.pickId===id);
 const v=Float32Array.from(Y.Geo.ribbon(f.geometry.coordinates,f.properties.width,floor).v);
 const out=[];
 for(let i=0;i<v.length;i+=48)out.push([0,8,16,40].map(k=>[v[i+k],v[i+k+2]]));
 return out;
}
// The bed's long sides parallel the alley. Leave a strip between its rim
// and the western bollard. The eastern wall base seals the opposite side.
const pocket=rect(-140.08,468.96,-136.58,472.04);
function emit(engine){
 const G=Y.Geo.Geometry,apron=new G(),rim=new G(),earth=new G(),stone=new G(),upper=new G();
 const road=ribbonQuads(465)[0],paths=[road,...ribbonQuads(257).slice(-4),pocket];
 const building=Y.CAMPUS.features.find(f=>f.properties.pickId===1339);
 const [west,north,east,south]=building.properties.bounds;
 const wall=Y.YannanRoadside.entranceFrame();
 const wallX=z=>{
  const a=wall.world(.17,0);
  return a[0]+(z-a[1])*Math.tan(wall.r);
 };
 // Along the alley use the original brick course axis and phase so the
 // two metre mapped ribbon meets the wider paved area without a seam.
 const f=Y.CAMPUS.features.find(f=>f.properties.pickId===465);
 const [a,b]=f.geometry.coordinates,len=Math.hypot(a[0]-b[0],a[1]-b[1]);
 const ux=(a[0]-b[0])/len,uz=(a[1]-b[1])/len;
 function finish(ring){
  let pieces=[ring];
  for(const mask of paths)pieces=pieces.flatMap(p=>Y.WestGateRoad.outside(p,mask));
  for(const p of pieces)Y.WestGateRoad.face(apron,p,floor);
 }
 // Only the photographed north frontage continues west of the doorway.
 // End it at the mapped terminal footway. No west or south court is assumed.
 finish(rect(west+.45,front,-140.08,north+.32));
 finish(rect(-143.52,468.96,-140.08,front));
 finish(rect(-140.08,front,-136.26,472.04));
 finish([[-140.08,472.04],[-140.08,north+.32],[wallX(north+.32),north+.32],[wallX(472.04),472.04]]);
 finish([[east-.40,north+.32],[east-.40,south-.24],[wallX(south-.24),south-.24],[wallX(north+.32),north+.32]]);
 for(let i=0;i<apron.v.length;i+=8){
  const dx=apron.v[i]-b[0],dz=apron.v[i+2]-b[1];
  apron.v[i+6]=3*(dx*ux+dz*uz);apron.v[i+7]=3*(-dx*uz+dz*ux);
 }
 function point(p,h){return [p[0],h,p[1]];}
 function face(g,poly,h){Y.WestGateRoad.face(g,poly,h);}
 function side(g,a,b,lo,hi){g.quad(point(a,lo),point(b,lo),point(b,hi),point(a,hi));}
 const inset=rect(pocket[0][0]+lip,pocket[0][1]+lip,pocket[2][0]-lip,pocket[2][1]-lip);
 for(let i=0;i<4;i++){
  const j=(i+1)%4;
  face(rim,[pocket[i],pocket[j],inset[j],inset[i]],.268);
  side(rim,pocket[i],pocket[j],.015,.268);side(rim,inset[j],inset[i],.221,.268);
 }
 face(earth,inset,.221);
 // A cap, an earth shoulder and a break of three shallow treads are visible
 // along the far bank. Register tread levels to the rear edge of each slab.
 // UV.y carries its terrain station through the ordinary TIN subdivision.
 function surface(g,points){
  for(const tri of [[0,1,2],[0,2,3]]){
   const q=tri.map(i=>points[i]);
   // Keep even a vertical riser nondegenerate before its station is fitted.
   g.tri(...q.map(([x,z,y,station])=>[x,y+(front-station)*.15,z]),q.map(q=>[q[4]??q[0],q[3]]));
  }
 }
 function band(g,x0,x1,z0,z1,y0,y1,s0,s1){
  surface(g,[[x0,z0,y0,s0],[x0,z1,y1,s1],[x1,z1,y1,s1],[x1,z0,y0,s0]]);
 }
 for(const [x0,x1] of [[left,stairL],[stairR,right]]){
  // Soil rises north into the existing planted plateau. Its last edge meets
  // the mapped green surface at the original 35 mm terrain allowance.
  band(upper,x0,x1,back-.5,front-.24,.035,floor,back-.5,back);
  band(stone,x0,x1,front-.24,front,floor,floor,back,back);
  band(stone,x0,x1,front,front,floor,.018,back,front);
  // End cheeks close the side of the raised bank beside the steps and the
  // open return. The lower part is buried in the native soil.
  for(const x of [x0,x1]){
   const profile=[[back-.5,.035,back-.5],[front-.24,floor,back],[front,floor,back]];
   for(let i=0;i<2;i++){
    const [z0,h0,s0]=profile[i],[z1,h1,s1]=profile[i+1];
    const q=[[x,z0,.018,z0],[x,z1,.018,z1],[x,z1,h1,s1],[x,z0,h0,s0]];
    surface(stone,x===x0?q:q.reverse());
   }
  }
 }
 for(let i=0;i<3;i++){
  const start=front-(front-back)*i/3,end=front-(front-back)*(i+1)/3;
  band(stone,stairL,stairR,start,start,floor,floor,end,start);
  band(stone,stairL,stairR,end,start,floor,floor,end,end);
 }
 band(stone,stairL,stairR,back-.5,back,.035,floor,back-.5,back);
 // Opposite walks (2025, 08:36–08:46 and 2026, 17:22) show two pale
 // copings over darker masonry flanking the incline behind the bollards.
 // The foot is fixed by the posts. End before the western return of #257.
 const masonry=new G(),toe=north-2.4-.18,crest=463.35;
 const axisX=z=>a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1]);
 for(const hand of [-1,1]){
  function pointAt(z,offset,y,station){return [axisX(z)+hand*offset,z,y,station,axisX(station)+hand*offset];}
  function section(z){
   // Sample the uphill datum for the cap. Both the exposed height and the
   // shoulder diminish towards the crest without flattening the paved lane.
   const p=(offset,y,station)=>pointAt(z,offset,y,station);
   return [p(1.06,.012,z),p(1.06,.120,crest),p(1.035,.120,crest),
    p(1.035,.198,crest),p(1.34,.198,crest),p(1.34,.120,crest),
    p(1.315,.120,crest),p(1.315,.012,z)];
  }
  function span(g,q){surface(g,hand>0?q:q.reverse());}
  const low=section(toe),high=section(crest);
  for(let i=0;i+1<low.length;i++){
   span(i===3?stone:masonry,[high[i],low[i],low[i+1],high[i+1]]);
  }
  for(const [i,j] of [[0,1],[2,3]]){
   const k=7-j,l=7-i;
   span(masonry,[high[i],high[j],high[k],high[l]]);
   span(masonry,[low[l],low[k],low[j],low[i]]);
  }
  // The western planting starts beyond the photographed lower court bed.
  // Stop its earth just outside the rim, and narrow it before the fork.
  const shoulderToe=hand<0?pocket[0][1]-.08:toe;
  const stations=[crest,crest+.85,shoulderToe-.85,shoulderToe];
  function shoulder(z){
   const blend=Math.min(1,(z-crest)/.85,(shoulderToe-z)/.85);
   return [pointAt(z,1.315,.035+.08*blend,z+(crest-z)*blend),
    pointAt(z,1.555+.61*blend,.035,z)];
  }
  for(let i=1;i<stations.length;i++){
   const [innerA,outerA]=shoulder(stations[i-1]),[innerB,outerB]=shoulder(stations[i]);
   span(upper,[innerA,innerB,outerB,outerA]);
  }
 }
 for(const [name,g,color,mat] of [
  ['paving',apron,'#92938e',55],['bed-rim',rim,'#b7b4a8',24],['bed-soil',earth,'#817661',0],
  ['bank-stone',stone,'#b2afa1',24],['bank-earth',upper,'#879069',0],['bank-ramp-masonry',masonry,'#77786f',60]
 ])engine.add(prefix+name,g,Y.M.identity(),color,[mat,1339,0,0]);
}
function grade(key,surface,height){
 if(key!==stairKey&&key!==bankKey&&key!==rampKey)return surface;
 const v=surface.v;
 for(let i=0;i<v.length;i+=24){
  for(let j=i;j<i+24;j+=8){
   const x=v[j],z=v[j+2];
   v[j+1]+=height(v[j+6],v[j+7])-height(x,z)-(front-v[j+7])*.15;
   v[j+6]=x-left;v[j+7]=z-back;
  }
  const p=j=>[v[j],v[j+1],v[j+2]],n=Y.M.norm(Y.M.cross(Y.M.sub(p(i+8),p(i)),Y.M.sub(p(i+16),p(i))));
  for(let j=i;j<i+24;j+=8){
   v.set(n,j+3);
   if(key===rampKey){
    v[j+6]=Math.abs(n[0])>Math.abs(n[2])?v[j+2]-back:v[j]-left;
    v[j+7]=v[j+1];
   }
  }
 }
 return surface;
}
Y.UnionNorthCourt={emit,grade};
})(YY);
