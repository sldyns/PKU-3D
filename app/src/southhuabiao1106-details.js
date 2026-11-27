/* Continuous south-column lotus bearing: broad shoulders and tapered lower tips.
 * Twenty-four repetitions and dimensions remain photo-based display fits. */
(function(Y){'use strict';const previous=Y.Heritage31.render;
// Cloud contour adapted from storyvillegirl (CC BY-SA 2.0) and a_verdoy
// (CC BY 2.0); this derived outline is CC BY-SA 2.0.
// Registered to the west view: the pierced round panel lies north of the
// shaft, with the curled tip on its south side. The unsupported central
// connector passes inside the existing stone shaft.
function piercedCloud(){
 const g=new Y.Geo.Geometry();
 const contour=[
  [1146,-150],[1146,-135],[1262,-119],[1271,-87],[1316,-79],[1325,-31],[1379,-8],[1414,87],[1405,143],
  [1432,159],[1432,270],[1450,278],[1414,412],[1423,508],[1164,682],[1093,682],[1057,658],[914,666],
  [753,587],[744,555],[664,508],[601,412],[539,373],[494,246],[-337,246],[-346,294],[-426,317],
  [-471,357],[-525,357],[-694,317],[-721,278],[-811,230],[-811,183],[-846,159],[-918,159],[-980,198],
  [-1105,198],[-1195,143],[-1239,143],[-1266,190],[-1204,238],[-1213,286],[-1257,309],[-1347,309],[-1418,262],
  [-1463,143],[-1445,40],[-1356,-55],[-1257,-87],[-1079,-71],[-962,-166],[-882,-190],[-757,-182],[-668,-127],
  [-596,-127],[-516,-166],[-444,-158],[-417,-119],[-364,-95],[-364,-39],[494,-39],[494,-87],[530,-119],
  [628,-127],[655,-158],[923,-182],[950,-158],[932,64],[976,56],[976,16],[887,40],[1128,460],
  [1137,405],[1102,381],[1057,412],[1057,444],[798,325],[825,294],[780,254],[735,301],[1066,262],
  [1110,286],[1164,238],[1110,214],[932,143],[905,167],[914,214],[994,190],[968,151]
 ];
 const loops=[
  [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66],
  [67,68,69,70],
  [71,72,73,74,75],
  [76,77,78,79],
  [80,81,82,83],
  [84,85,86,87,88]
 ];
 const triangles=[
  [1,2,3],[3,4,5],[5,6,7],[8,9,10],[10,11,12],[71,13,14],[12,72,82],[12,71,72],[14,15,16],
  [88,83,87],[84,70,67],[70,85,78],[3,68,69],[80,86,87],[17,19,75],[76,20,21],[79,22,23],[24,25,26],
  [26,27,28],[28,29,30],[30,31,32],[49,35,36],[42,40,41],[39,42,43],[39,44,45],[38,46,47],[37,48,49],
  [52,33,51],[33,52,53],[57,55,56],[57,58,59],[60,61,62],[70,66,69],[66,0,1],[68,3,5],[5,7,8],
  [82,10,12],[13,71,12],[81,82,72],[16,71,14],[23,78,79],[83,88,68],[19,17,18],[22,79,21],[30,26,28],
  [54,30,32],[49,36,37],[40,42,39],[46,38,45],[51,33,50],[55,57,54],[60,62,63],[66,70,65],[82,5,8],
  [10,82,8],[73,81,72],[71,16,75],[68,88,67],[76,75,19],[30,24,26],[38,48,37],[44,39,43],[30,59,24],
  [54,57,59],[65,70,64],[68,5,83],[81,73,80],[17,75,16],[67,88,84],[80,77,86],[53,32,33],[39,45,38],
  [30,54,59],[5,82,83],[80,73,74],[76,74,75],[70,84,85],[50,34,49],[48,38,47],[60,24,59],[3,69,1],
  [77,80,74],[86,78,85],[35,49,34],[87,83,80],[78,86,77],[34,50,33],[1,69,66],[74,76,77],[32,53,54],
  [64,70,63],[20,76,19],[24,60,23],[63,70,60],[76,21,79],[78,60,70],[60,78,23]
 ];
 const vertex=(i,z)=>[contour[i][0]/1000,contour[i][1]/1000,z];
 for(const [a,b,c] of triangles){
  const uv=id=>[contour[id][0]/1000,contour[id][1]/1000];
  g.tri(vertex(a,.06),vertex(b,.06),vertex(c,.06),[uv(a),uv(b),uv(c)]);
  g.tri(vertex(c,-.06),vertex(b,-.06),vertex(a,-.06),[uv(c),uv(b),uv(a)]);
 }
 for(const loop of loops)for(let j=0;j<loop.length;j++){
  const a=loop[j],b=loop[(j+1)%loop.length];
  g.quad(vertex(a,-.06),vertex(b,-.06),vertex(b,.06),vertex(a,.06));
 }
 return g;
}
function lotusBand(){
 const g=new Y.Geo.Geometry(),N=576,H=14,tau=Math.PI*2;
 const point=(a,t)=>{t=Math.max(0,Math.min(1,t));const q=Math.abs(Math.atan2(Math.sin(a*24),Math.cos(a*24)))/Math.PI;
  const bottom=.62+.055*q*q,wide=.08+.92*Math.sin(Math.min(1,t/.8)*Math.PI/2),shoulder=Math.max(0,1-(q/wide)**2),relief=.036*Math.sin(Math.PI*t)*shoulder;
  const r=.72+.095*t+.012*Math.sin(Math.PI*t)+relief;return[Math.sin(a)*r,bottom+(.93-bottom)*t,Math.cos(a)*r];
 };
 const normal=(a,t)=>Y.M.norm(Y.M.cross(Y.M.sub(point(a+.0001,t),point(a-.0001,t)),Y.M.sub(point(a,t+.0001),point(a,t-.0001))));
 for(let j=0;j<H;j++)for(let i=0;i<N;i++){const a=i*tau/N,b=(i+1)*tau/N,t=j/H,u=(j+1)/H,A=point(a,t),B=point(b,t),C=point(b,u),D=point(a,u),ns=[normal(a,t),normal(b,t),normal(b,u),normal(a,u)],uv=[[a*.78,A[1]],[b*.78,B[1]],[b*.78,C[1]],[a*.78,D[1]]];
  g.tri(A,B,C,[uv[0],uv[1],uv[2]],[ns[0],ns[1],ns[2]]);g.tri(A,C,D,[uv[0],uv[2],uv[3]],[ns[0],ns[2],ns[3]]);
 }
 for(let i=0;i<N;i++){const a=i*tau/N,b=(i+1)*tau/N;g.tri([0,.62,0],point(b,0),point(a,0));g.tri([0,.93,0],point(a,1),point(b,1));}
 return g;
}
Y.Heritage31.render=function(b,f){
 if(f.properties.id!=='node/4754165059')return previous(b,f);
 const emit=b.e.add;let corrected=false;
 b.e.add=function(k,g,m,c,p,uv){
  if(k==='v9-huabiao-cloud'&&p[1]===1106){
   const key='southhuabiao1106-pierced-cloud';
   return emit.call(this,k,b.geo(key,piercedCloud),m,c,p,uv);
  }
  if(k==='cyl8_1'&&p[1]===1106&&Math.abs(m[5]-.31)<1e-5&&Math.abs(m[0]-1.09)<1e-5&&Math.abs(m[10]-1.09)<1e-5){
   const mm=new Float32Array(m),scale=.68/1.09;for(const i of[0,1,2,8,9,10])mm[i]*=scale;corrected=true;return emit.call(this,k,g,mm,c,p,uv);
  }return emit.call(this,k,g,m,c,p,uv);
 };
 let result;try{result=previous(b,f);}finally{b.e.add=emit;}
 if(corrected){const old=b.id;b.id=1106;try{b.local(f.properties.centre[0],.1,f.properties.centre[1],f.properties.rotation||0,()=>{
  b.mesh('southhuabiao1106-lotus-band',b.geo('southhuabiao1106-lotus-band',lotusBand),0,0,0,1,1,1,'#babfb3',10,.23);
 });}finally{b.id=old;}}
 return result;
};
})(YY);
