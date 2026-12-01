/* Science Two's teaching observatory. The PKU pulsar group's rooftop photograph
 * shows a tiled base, ribbon windows, a projecting cornice and a silver shutter.
 * Three Wayback images locate the drum beside the southwest corner of the
 * courtyard. Relative dimensions and the shutter's parked orientation are fits. */
(function(Y){
'use strict';
function emit(engine){
 const G=Y.Geo,M=Y.M;
 const stone=new G.Geometry(),glass=new G.Geometry(),metal=new G.Geometry(),trim=new G.Geometry();
 const centre=M.transform([365.7,22.35,288.6],[1,1,1],.38);
 const count=40,radius=3.36,spring=4.28,rise=3.63;
 const angle=i=>i*2*Math.PI/count;
 function ring(a,r,y){return [r*Math.cos(a),y,r*Math.sin(a)];}
 // Radial section in base-to-crown order also closes the projecting underside.
 function turn(mesh,section){
  for(let j=1;j<section.length;j++)for(let i=0;i<count;i++){
   const a=angle(i),b=angle(i+1),low=section[j-1],high=section[j];
   mesh.quad(ring(b,...low),ring(a,...low),ring(a,...high),ring(b,...high));
  }
 }
 turn(stone,[[3.32,-.83],[3.32,2.45],[4.02,2.45],[4.02,2.94],[3.22,2.94],[3.22,3.44]]);
 turn(trim,[[3.22,3.43],[3.28,3.43],[3.37,3.49],[3.37,3.59],[3.36,3.59]]);
 turn(metal,[[3.36,3.58],[radius,spring]]);
 // The windows are visible below the tiled eave on the terrace-facing arc.
 // The rear face is occluded in the photograph.
 for(let i=-4;i<4;i++){
  const a=Math.PI/2+i*Math.PI/8+.027,b=a+Math.PI/8-.054;
  for(let j=0;j<3;j++){
   const l=a+(b-a)*j/3,r=a+(b-a)*(j+1)/3;
   glass.quad(ring(r,3.345,.65),ring(l,3.345,.65),ring(l,3.345,2.38),ring(r,3.345,2.38));
  }
 }
 const shell=(a,b,lift=0)=>ring(a,(radius+lift)*Math.cos(b),spring+(rise+lift)*Math.sin(b));
 const normal=(a,b)=>M.norm([Math.cos(b)*Math.cos(a)/radius,Math.sin(b)/rise,Math.cos(b)*Math.sin(a)/radius]);
 const levels=10,pole=[0,spring+rise,0];
 for(let i=0;i<count;i++){
  const a=angle(i),b=angle(i+1);
  for(let j=0;j<levels;j++){
   const low=j*Math.PI/(2*levels),high=(j+1)*Math.PI/(2*levels);
   const A=shell(b,low),B=shell(a,low),C=j+1===levels?pole:shell(a,high);
   const nA=normal(b,low),nB=normal(a,low),nC=normal(a,high);
   metal.tri(A,B,C,undefined,[nA,nB,nC]);
   if(j+1<levels)metal.tri(A,C,shell(b,high),undefined,[nA,nC,normal(b,high)]);
   if(i%2===0&&j<levels-1){
    trim.quad(shell(a+.008,low,.029),shell(a-.008,low,.029),shell(a-.008,high,.029),shell(a+.008,high,.029));
   }
  }
  for(const lat of [.05,.49]){
   trim.quad(shell(b,lat-.009,.035),shell(a,lat-.009,.035),shell(a,lat+.009,.035),shell(b,lat+.009,.035));
  }
 }
 // The moving cover keeps its width over the crown. Constant transverse
 // coordinates describe parallel guide edges, including across the zenith.
 const half=1.02,start=.25,end=Math.PI-.31;
 function cover(x,t,lift){
  const r=radius+lift,h=Math.sqrt(r*r-x*x);
  return [x,spring+h*(rise+lift)/r*Math.sin(t),h*Math.cos(t)];
 }
 function panel(mesh,t0,t1,lift){
  for(const [l,r] of [[-half,0],[0,half]]){
   mesh.quad(cover(l,t0,lift),cover(r,t0,lift),cover(r,t1,lift),cover(l,t1,lift));
  }
 }
 for(let j=0;j<18;j++){
  const a=start+(end-start)*j/18,b=start+(end-start)*(j+1)/18;
  panel(metal,a,b,.17);
  trim.quad(cover(-half,a,.04),cover(-half,a,.17),cover(-half,b,.17),cover(-half,b,.04));
  trim.quad(cover(half,b,.04),cover(half,b,.17),cover(half,a,.17),cover(half,a,.04));
 }
 for(const t of [start,end]){
  for(const [l,r] of [[-half,0],[0,half]]){
   const p=[cover(l,t,.04),cover(r,t,.04),cover(r,t,.17),cover(l,t,.17)];
   trim.quad(...(t===start?p:p.reverse()));
  }
 }
 for(const f of [1/3,2/3]){
  const t=start+(end-start)*f;
  panel(trim,t-.008,t+.008,.18);
 }
 for(const [part,mesh,color,mat] of [
  ['masonry',stone,'#c5bfb0',24],['windows',glass,'#526364',28],
  ['shell',metal,'#c7c9c3',29],['seams',trim,'#999d98',29]
 ])engine.add('science-two-observatory-'+part,mesh,centre,color,[mat,26,0,.7]);
}
Y.ScienceTwoObservatory={emit};
})(YY);
