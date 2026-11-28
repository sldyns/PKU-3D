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
 for(const [line,width,offset=0] of bands)for(const x of [-.141,.141]){
  const sides=line.map(([z,y],i)=>{
   const prev=line[Math.max(0,i-1)],next=line[Math.min(line.length-1,i+1)];
   const dz=next[0]-prev[0],dy=next[1]-prev[1],d=Math.hypot(dz,dy);
   return [offset+width,offset-width].map(t=>[x,y+dz*t/d,z-dy*t/d]);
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
 // Sections through the generated chalk band and upper gilt return. Fit
 // these two stroke paths to the registered timber, retaining the band
 // widths from the oblique restoration photograph. Parallel offsets follow
 // the local stroke normal through the steep upturned tip.
 const body=corbel(),lower=[
  [-0.0155,0.0344],[0.0092,0.0238],[0.0349,0.0149],[0.0613,0.0078],
  [0.0885,0.0025],[0.1162,-0.0006],[0.1442,-0.0016],[0.1726,-0.0003],
  [0.2011,0.0036],[0.223,0.009],[0.2426,0.0165],[0.2601,0.026],
  [0.2753,0.0375],[0.2881,0.0511],[0.2986,0.0669],[0.3158,0.1384],
  [0.3614,0.1472],[0.5609,0.1745],[0.6271,0.1855],[0.6681,0.1947],
  [0.7073,0.2075],[0.7254,0.2156],[0.7419,0.2251],[0.7566,0.2362],
  [0.7692,0.249],[0.7776,0.2621],[0.7837,0.277],[0.7876,0.2936],
  [0.7896,0.3115],[0.7898,0.3307],[0.7885,0.3509],[0.7821,0.3935]
 ],scroll=[
  [-0.0168,0.1995],[0.3404,0.2483],[0.5048,0.2683],[0.5206,0.3924],
  [0.6498,0.4134],[0.6789,0.3953],[0.6678,0.3344],[0.6282,0.3397],
  [0.6269,0.3649]
 ];
 const cream=linework([[lower,.024]]),gold=linework([[lower,.009,.035],[scroll,.011]]);
 const add=(key,mesh,m,col)=>engine.add('wenshi-south-eave-'+key,mesh,m,col,[24,owner,0,0]);
 for(const u of stations){
  const m=frame(u,10.76,0);
  add('corbel',body,m,'#3f7061');add('edge',cream,m,'#a9bcb2');add('line',gold,m,'#c0ae79');
 }
 add('purlin',purlin(stations.at(-1)),frame(0,10.76,0),'#84443b');
}
Y.WenshiEave={keys,fit,emit,stations};
})(YY);
