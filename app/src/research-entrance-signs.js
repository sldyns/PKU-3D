/* Six dark blue identity strips span the glass at the inward entrance of
 * Research Building 1. The 2025 PKU front view resolves five faint imprints.
 * The points trace two registered repeats; no inferred inscription is set. */
(function(Y){
'use strict';
const {M,Geo}=Y;
// In metres, from the lower glass rows of research1-main-entry338-box.
const origin=[-272.148346,1.995,354.744034],yaw=Math.atan2(-.05944,-.99823);
const step=6.2/6,half=(step-.075)/2;
// Quarter pixels in the registered 62 x 11 photograph crop.
const xy=[
 12,21,4,11,4,20,24,30,14,32,20,33,27,24,20,7,28,12,24,8,60,35,
 53,16,56,32,80,15,76,34,79,32,68,5,64,5,108,32,120,29,104,24,112,33,
 134,28,128,32,132,31,134,24,131,16,132,12,129,8,105,12,112,5,107,8,163,8,
 158,12,158,24,160,30,168,33,180,30,184,20,181,8,176,6,228,34,208,20,212,32,
 238,16,234,32,224,6,234,8,220,9,212,7
];
const faces=[
 0,1,2,3,4,5,0,3,6,7,8,9,1,0,7,4,3,0,8,7,0,8,
 0,6,10,11,12,13,10,14,14,15,13,11,16,17,10,13,11,16,11,13,18,19,
 20,19,18,21,22,23,24,23,22,25,26,27,28,29,30,31,20,19,29,23,25,19,
 30,26,28,30,29,19,19,25,26,30,19,26,32,33,34,34,35,36,36,37,38,38,
 39,40,38,32,34,34,36,38,32,38,40,41,42,43,44,41,45,46,44,47,44,46,
 48,42,48,49,48,41,44,42,41,48
];
function emit(engine){
 const stripe=new Geo.Geometry(),print=new Geo.Geometry();
 // The outside of the 35 mm glass is at +.0175 from its centre plane.
 const back=.021,front=.023,top=.068;
 stripe.quad([-half,-top,back],[half,-top,back],[half,top,back],[-half,top,back]);
 const points=[];
 for(let i=0;i<xy.length;i+=2)points.push([(xy[i]/4-30.5)*.0105,(5-xy[i+1]/4)*.0105,front]);
 for(let i=0;i<faces.length;i+=3)print.tri(points[faces[i]],points[faces[i+1]],points[faces[i+2]]);
 for(let i=0;i<6;i++){
  const dx=(i-2.5)*step;
  const p=[origin[0]+Math.cos(yaw)*dx,origin[1],origin[2]-Math.sin(yaw)*dx];
  const m=M.transform(p,[1,1,1],yaw);
  engine.add('research1-door-recognition-band',stripe,m,'#3e4764',[24,4,0,0]);
  engine.add('research1-door-band-imprint',print,m,'#79849b',[24,4,0,0]);
 }
}
Y.ResearchEntranceSigns={emit};
})(YY);
