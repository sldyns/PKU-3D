/* The original 2017 South Gate photograph by N509FZ resolves the three pale
 * figures on both dark medallions. Their curves follow the historic centre
 * shown in PKU's Visual Identity Basic System, p. 2. The perimeter lettering
 * is too small in the architectural reference to reproduce as inscriptions. */
(function(Y){'use strict';
// Smooth outlines in the identically scaled artwork plane, relative to its centre.
// Each entry supplies two cubic controls and the next point. The paired upper
// characters and both halves of the lower character share the same curves.
function outline(start,curves){
 const points=[start];
 for(const [ax,ay,bx,by,x,y] of curves){
  const [px,py]=points[points.length-1];
  for(let i=1;i<=6;i++){
   const t=i/6,s=1-t;
   points.push([s*s*s*px+3*s*s*t*ax+3*s*t*t*bx+t*t*t*x,s*s*s*py+3*s*s*t*ay+3*s*t*t*by+t*t*t*y]);
  }
 }
 return points;
}
function medallion(){
 const g=new Y.Geo.Geometry();
 const upper=outline([-23,75],[[-23,84,-7,85,-7,75],[-7,60,-7,36,-7,26],[-7,20,-9,19,-15,17],[-35,12,-54,-6,-68,-26],[-74,-36,-87,-26,-80,-17],[-64,7,-43,24,-23,31],[-23,37,-23,43,-23,48],[-40,44,-52,35,-65,25],[-74,17,-83,30,-73,38],[-57,51,-39,61,-23,64],[-23,67,-23,71,-23,75]]);
 const half=outline([0,15],[[5,15,8,12,8,8],[8,6,8,4,8,2],[31,-2,51,-28,61,-51],[67,-62,52,-67,48,-58],[38,-37,23,-19,8,-14],[8,-18,8,-24,8,-27],[8,-30,11,-31,14,-33],[26,-40,33,-57,36,-69],[39,-80,24,-83,21,-73],[15,-53,7,-44,0,-44]]);
 const reflect=([x,y])=>[-x,y];
 const lower=half.concat(half.slice(0,-1).reverse().map(reflect));
 // The low relief projects a few millimetres from the surrounding stonework.
 const scale=.28/147,at=([x,y],z)=>[x*scale,y*scale,z];
 for(const ring of [upper,upper.map(reflect),lower]){
  for(const t of Y.Footprints.capTriangles([ring]))g.tri(at(t[2],.008),at(t[1],.008),at(t[0],.008));
  const clockwise=Y.Footprints.area(ring)<0;
  for(let i=1;i<ring.length;i++){
   const a=clockwise?ring[i]:ring[i-1],b=clockwise?ring[i-1]:ring[i];
   g.quad(at(a,0),at(b,0),at(b,.008),at(a,.008));
  }
 }
 // Fine separator between the centre and the outer inscription band.
 for(let i=0;i<64;i++){
  const p=(k,r)=>[r*Math.cos(2*Math.PI*k/64),r*Math.sin(2*Math.PI*k/64),.004];
  g.quad(p(i,.196),p(i+1,.196),p(i+1,.191),p(i,.191));
 }
 return g;
}
function emit(engine){
 const g=medallion();
 for(const side of [-1,1]){
  const matrix=Y.M.transform([125.591+side*5.5,6.02,734.348],[1,1,1],0);
  engine.add('south-gate-fascia-emblem',g,matrix,'#af975f',[29,760,0,0]);
 }
}
Y.SouthGateRoundel={emit};
})(YY);
