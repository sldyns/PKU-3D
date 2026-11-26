/* Wenshi Building, south eave viewed from the Wusi Road junction.
   PKU Construction Department, 文史楼改造 (27 Nov 2020), and CETL's wider
   exterior view. Positions are fitted along the exposed west end of the wall. */
(function(Y){'use strict';
const M=Y.M,G=Y.Geo,owner=178;
const keys=new Set(['052-face-2-052-painted-eave-box','052-face-2-052-painted-eave-cyl8_1']);
const angle=Math.atan2(3.497,66.282),c=Math.cos(angle),s=Math.sin(angle);
const origin=[114.689+1.65*c+17.99*s,114.665-1.65*s+17.99*c];
const stations=[1.55,4.73,8.00,11.79,15.42,18.77,22.30];
function frame(u,y,v){return M.transform([origin[0]+u*c+v*s,y,origin[1]-u*s+v*c],[1,1,1],angle);}
function fit(key,source,g){
 if(!keys.has(key))return null;
 const data=new Float32Array(source.length);let n=0;
 for(let i=0;i<source.length;i+=28){
  const station=(source[i+12]-origin[0])*c-(source[i+14]-origin[1])*s;
  const h=source[i+13],brace=Math.abs(h-10.84)<.001,
   block=[10.90,11.06,10.99].some(y=>Math.abs(y-h)<.001);
  if(source[i+21]===owner&&station>1&&station<23.8&&(key.endsWith('-box')?block:brace))continue;
  data.set(source.subarray(i,i+28),n);n+=28;
 }
 if(n===source.length)return null;
 const kept=data.subarray(0,n);
 return {geometry:g,data:kept,count:n/28,spatial:Y.Visibility.prepare(kept,g)};
}
// Cross sections from the supporting wall to the outer tip. At the foot the
// lower edge curls up in two lobes. The upper return rises alongside the purlin.
const sections=[
 [-.06,.00,.32],[.03,-.035,.34],[.15,-.043,.36],[.24,-.036,.38],
 [.30,-.008,.39],[.34,.038,.40],[.35,.09,.405],[.41,.102,.41],
 [.58,.126,.42],[.70,.147,.438],[.77,.177,.49],[.82,.225,.53],
 [.855,.30,.53],[.875,.41,.50],[.88,.462,.479]
];
function corbel(){
 const g=new G.Geometry(),hw=.14;
 for(let i=1;i<sections.length;i++){
  const [a,lo,hi]=sections[i-1],[b,l,h]=sections[i];
  for(const x of [-hw,hw]){
   const p=[[x,lo,a],[x,hi,a],[x,h,b],[x,l,b]];
   g.quad(...(x>0?p:p.reverse()));
  }
  g.quad([-hw,lo,a],[hw,lo,a],[hw,l,b],[-hw,l,b]);
  g.quad([-hw,hi,a],[-hw,h,b],[hw,h,b],[hw,hi,a]);
 }
 for(const [z,l,h] of [sections[0],sections[sections.length-1]]){
  const p=[[-hw,l,z],[-hw,h,z],[hw,h,z],[hw,l,z]];
  g.quad(...(z<0?p:p.reverse()));
 }
 return g;
}
// Narrow painted bands are fitted to the two faces of each solid corbel.
function linework(bands){
 const g=new G.Geometry();
 for(const [line,width] of bands)for(const x of [-.141,.141]){
  const sides=line.map(([z,y],i)=>{
   const prev=line[Math.max(0,i-1)],next=line[Math.min(line.length-1,i+1)];
   const dz=next[0]-prev[0],dy=next[1]-prev[1],d=Math.hypot(dz,dy);
   return [[x,y+dz*width/d,z-dy*width/d],[x,y-dz*width/d,z+dy*width/d]];
  });
  for(let j=1;j<sides.length;j++){
   const p=[sides[j-1][0],sides[j-1][1],sides[j][1],sides[j][0]];
   g.quad(...(x>0?p.reverse():p));
  }
 }
 return g;
}
function purlin(end){
 const g=new G.Geometry(),rad=.095;
 for(let i=0;i<16;i++){
  const a=i*Math.PI/8,b=(i+1)*Math.PI/8;
  const p=(x,t)=>[x,.505+rad*Math.cos(t),.525+rad*Math.sin(t)];
  g.quad(p(0,a),p(0,b),p(end,b),p(end,a));
  g.tri([0,.505,.525],p(0,b),p(0,a));g.tri([end,.505,.525],p(end,a),p(end,b));
 }
 return g;
}
function emit(engine){
 const body=corbel(),lower=[[.02,.017],[.16,.015],[.23,.025],[.28,.052],[.30,.101],[.31,.135],[.55,.17],[.68,.195],[.73,.216],[.77,.25],[.79,.31],[.80,.395]];
 const scroll=[[-.018,.202],[.51,.273],[.52,.397],[.65,.421],[.68,.402],[.67,.332],[.626,.325],[.627,.367]];
 const cream=linework([[lower,.024]]),gold=linework([[lower.map(([z,y])=>[z,y+.032]),.009],[scroll,.011]]);
 const add=(key,mesh,m,col)=>engine.add('wenshi-south-eave-'+key,mesh,m,col,[24,owner,0,0]);
 for(const u of stations){
  const m=frame(u,10.76,0);
  add('corbel',body,m,'#3f7061');add('edge',cream,m,'#a9bcb2');add('line',gold,m,'#c0ae79');
 }
 add('purlin',purlin(stations.at(-1)),frame(0,10.76,0),'#84443b');
}
Y.WenshiEave={keys,fit,emit,stations};
})(YY);
