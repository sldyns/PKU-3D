/* Kang Bridge, looking east from West Gate Road. The 2017 and 2026 views
   register the outward-leaning pale foot with the north parapet and the grave
   beyond. Only the crown group is resolved in the satellite imagery. */
(function(Y){'use strict';
const treeId=850298,original=[-437,-65],crownHeight=18;
const bridge=Y.CAMPUS.features.find(f=>f.properties.pickId===741);
if(!bridge)return;
const [west,east]=bridge.geometry.coordinates,length=Math.hypot(east[0]-west[0],east[1]-west[1]);
const ux=(east[0]-west[0])/length,uz=(east[1]-west[1])/length;
function point(s,t){return [west[0]+ux*s-uz*t,west[1]+uz*s+ux*t];}
// Retain the original along-bridge station and canopy-height estimate. At the
// surveyed crown height the sheared axis returns to the old crown coordinate.
const station=(original[0]-west[0])*ux+(original[1]-west[1])*uz,root=point(station,-2.12);
function fitRow(key,rows,i){
 const leanX=(original[0]-root[0])/crownHeight,leanZ=(original[1]-root[1])/crownHeight;
 for(const j of [i,i+4,i+8]){
  rows[j]+=rows[j+1]*leanX;rows[j+2]+=rows[j+1]*leanZ;
 }
 rows[i+12]=root[0];rows[i+13]=Y.Landscape42.elevation(...root);rows[i+14]=root[1];
 if(key.endsWith('-wood'))rows[i+22]=6; // Existing metric bark limewash.
}
function describe(tree){
 return {...tree,point:root.slice(),crownRadius:(tree.crownRadius??tree.height*.5)+Math.hypot(original[0]-root[0],original[1]-root[1]),
  basis:'康桥东侧北肩的斜干与涂白见于2017年和2026年实景。树干根位、倾角和既有树冠的对应为拟合，树种未确定。'};
}
// Preserve the authored stem / leaf junction on the shared understory twigs.
// The bridge-side photograph shows narrower blades and a softer curled tip.
function shrubLeaf(g,p,angle,length,width,rise){
 const x=Math.cos(angle),z=Math.sin(angle),at=(t,side,h)=>[p[0]+x*t*length-z*side,p[1]+rise*t+h,p[2]+z*t*length+x*side];
 const a=at(.30,width*.52,.012),b=at(.30,-width*.52,.009);
 const c=at(.62,width*.43,.015),d=at(.62,-width*.43,.011),end=at(.90,0,-.012);
 g.tri(p,a,b);g.quad(a,c,d,b);g.tri(c,end,d);
}
function grassTuft(){
 const grass=new Y.Geo.Geometry(),rand=Y.M.rng(741251),turn=Math.PI*(3-Math.sqrt(5));
 grass.plantSeasons=7;
 for(let i=0;i<24;i++){
  const az=i*turn+.44*rand(),dx=Math.cos(az),dz=Math.sin(az),radius=.013*rand();
  const reach=.11+.17*rand(),h=.12+.20*rand(),wide=.007+.004*rand(),curl=(.12+.30*rand())*h,sweep=(rand()-.5)*.06;
  const at=(t,w)=>[dx*(radius+reach*t*t)-dz*(w+sweep*t*t),h*(2*t-t*t)-curl*t*t,dz*(radius+reach*t*t)+dx*(w+sweep*t*t)];
  const a=at(0,-wide*.6),b=at(0,wide*.6),c=at(.35,-wide),d=at(.35,wide);
  const e=at(.71,-wide*.64),f=at(.71,wide*.64);
  grass.quad(a,b,d,c);grass.quad(c,d,f,e);grass.tri(e,f,at(1,0));
 }
 return grass;
}
function emit(engine,{twigs,bankLeaves}){
 const random=Y.M.rng(7412017),base=Y.Landscape42.elevation,herbs=grassTuft(),channel=Y.KangqiaoChannel;
 function plant(name,g,s,t,wide,high,yaw,color,mat){
  const [x,z]=point(s,t),shoulder=name==='ground-leaves'?channel?.sectionAt(x,z):null;
  const y=Number.isFinite(shoulder)?shoulder-.006:base(x,z)+.028;
  engine.add('kangqiao-bank-'+name,g,Y.M.transform([x,y,z],[wide,high,wide],yaw),color,[mat,0,0,0],[0,-2,1,1]);
 }
 const shrubs=[[-2.76,-2.55,1.52,1.55],[-1.50,-2.29,1.33,1.63],[-.43,-2.63,1.37,1.38],
  [-2.55,2.66,1.19,1.26],[-.87,2.47,1.26,1.34],[length+.90,3.05,1.12,1.23]];
 for(const [i,[s,t,wide,high]] of shrubs.entries()){
  const yaw=random()*Math.PI*2;
  plant('stems',twigs,s,t,wide,high,yaw,'#675e4c',6);
  plant('leaf-sprays',bankLeaves,s,t,wide,high,yaw,['#597747','#48663c','#526d42'][i%3],45);
 }
 for(const [s,t,along,across,count,scale] of [
  [-1.53,-1.95,1.31,.43,11,1.43],[-1.18,2.18,1.18,.54,10,1.30],
  [length+1.16,-1.94,.83,.41,7,1.22],[length+1.19,2.13,.85,.48,8,1.34]]){
  for(let i=0;i<count;i++){
   const a=2.40*i+.24*random(),r=Math.sqrt((i+.5)/count),size=scale*(.79+.30*random());
   plant('ground-leaves',herbs,s+Math.cos(a)*r*along,t+Math.sin(a)*r*across,size,size,random()*6.28,i%3?'#597845':'#677f46',45);
  }
 }
 // Short, separated drifts at the two photographed bridge ends, on the
 // landward half of each cut bank. Leave clear water and exposed soil between.
 if(!channel)return;
 for(const [east,lo,hi,count] of [[false,-4.50,-1.78,14],[true,-3.77,-1.70,10],
  [false,1.68,3.68,11],[true,1.73,4.94,16]]){
  for(let i=0;i<count;i++){
   const t=lo+(hi-lo)*(i+.12+.76*random())/count;
   let inside=length*.5,outside=east?length+2:-2;
   for(let j=0;j<12;j++){
    const mid=(inside+outside)*.5;
    if(channel.contains(...point(mid,t)))inside=mid;else outside=mid;
   }
   const depth=.07+.33*random(),s=inside+(east?-depth:depth),size=.75+.34*random(),height=.72+.30*random();
   plant('ground-leaves',herbs,s,t,size,height,random()*6.28,i%4?'#75844c':'#647943',45);
  }
 }
}
Y.KangqiaoBankPlants={treeId,fitRow,describe,shrubLeaf,emit};
})(YY);
