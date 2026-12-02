/* The southeast corner of Science Two. The two pale gable cheeks meet at the
 * back of the cantilevers. Street panoramas from September 2013 and January
 * 2023 show the beams, roof lights and short raised block on the eastern ridge.
 * Depths and heights are photographic fits in the east passage's local frame. */
(function(Y){
'use strict';
const origin=[412.714,306.477],c=.998837535,s=.048203398;
const plan=(u,v)=>[origin[0]-c*u+s*v,origin[1]+s*u+c*v];
const southEnd=6.35,eastEnd=-7.55,southLip=1.95,eastLip=-3.35;
const runs=[
 [26,'south',plan(44.49,southLip),plan(southEnd,southLip),26.35,8.12,4.18,11],
 [26,'east',plan(eastLip,eastEnd),plan(eastLip,-53),26.35,8.12,3.98,13]
];
function depth(label){return label==='south'?southLip-eastEnd:southEnd-eastLip;}
function build(parts,label,at,length,eave,rise,run,bays){
 const back=depth(label),ridge=eave+rise,base=eave-.28;
 const quad=(mesh,...q)=>parts[mesh].quad(...q.map(p=>at(...p)));
 function plank(mesh,l,r,b,t,near,far,underside=mesh){
  // The roof or abutting wall closes the upper face.
  quad(underside,[l,b,far],[r,b,far],[r,b,near],[l,b,near]);
  quad(mesh,[l,b,near],[r,b,near],[r,t,near],[l,t,near]);
  quad(mesh,[r,b,near],[r,b,far],[r,t,far],[r,t,near]);
  quad(mesh,[r,b,far],[l,b,far],[l,t,far],[r,t,far]);
  quad(mesh,[l,b,far],[l,b,near],[l,t,near],[l,t,far]);
 }
 if(!parts.lining)parts.lining=new Y.Geo.Geometry();
 plank('soffit',0,length,base,eave,0,back,'lining');
 // Each opaque rib continues from the thin fascia to the inset upper windows.
 // The end cheeks finish both sides of the fascia.
 const step=length/bays,wall=label==='south'?southLip+.97:-eastLip;
 for(let i=1;i<2*bays;i++){
  const x=i*step/2;
  plank('soffit',x-.095,x+.095,base-.31,base,.18,wall+.22);
 }
 for(const [l,r] of [[0,.32],[length-.32,length]]){
  // A short upstand at the outer lip and a raised coping at the ridge follow
  // the end silhouette. Both ends return to the common corner above the steps.
  const profile=[[-.12,base-.07],[-.12,eave+1.08],[.20,eave+1.11],
   [.32,eave+.67],[run-.22,ridge+.48],[run,ridge+.90],[run+.24,ridge+.90],
   [back,ridge+.15],[back,base-.07]];
  for(const [x,reverse] of [[l,false],[r,true]]){
   // Split into vertical strips because the coping steps make the outline concave.
   for(let j=2;j<profile.length-1;j++){
    const [a,ya]=profile[j-1],[b,yb]=profile[j];
    const q=[[x,base-.07,a],[x,ya,a],[x,yb,b],[x,base-.07,b]];
    quad('cheeks',...(reverse?q.reverse():q));
   }
  }
  for(let j=1;j<profile.length;j++){
   const [a,ya]=profile[j-1],[b,yb]=profile[j];
   quad('cheeks',[l,ya,a],[r,ya,a],[r,yb,b],[l,yb,b]);
  }
  quad('cheeks',[l,base-.07,back],[r,base-.07,back],[r,base-.07,-.12],[l,base-.07,-.12]);
 }
 if(label==='south'){
  // Close the added storey on the roof of the existing southern wing. Its
  // five lower storeys stop just below these windows in the foundation photo.
  const lo=22.31;
  plank('cheeks',0,length,lo,base,wall,back);
  for(let i=0;i<bays;i++){
   const x=(i+.5)*step,l=x-step*.365,r=x+step*.365,v=wall-.022;
   quad('glass',[l,lo+.40,v],[r,lo+.40,v],[r,base-.17,v],[l,base-.17,v]);
   quad('sashes',[l,base-.72,v-.015],[r,base-.72,v-.015],[r,base-.66,v-.015],[l,base-.66,v-.015]);
   for(const t of [l,x,r])quad('sashes',[t-.027,lo+.39,v-.015],[t+.027,lo+.39,v-.015],
    [t+.027,base-.16,v-.015],[t-.027,base-.16,v-.015]);
  }
 }else{
  // Low rooftop plant room visible behind the southern third of the east slope.
  const l=.8,r=step*5.2,v=run+1.10,far=back-.30,top=ridge+1.35;
  plank('cheeks',l,r,ridge,top,v,far);
  for(let i=0;i<5;i++){
   const x=l+(r-l)*i/5+.24,w=(r-l)/5-.48;
   quad('glass',[x,ridge+.26,v-.018],[x+w,ridge+.26,v-.018],[x+w,top-.20,v-.018],[x,top-.20,v-.018]);
  }
  const lip=.16;
  plank('soffit',l-lip,r+lip,top,top+.18,v-lip,far+lip);
  quad('soffit',[l-lip,top+.18,v-lip],[r+lip,top+.18,v-lip],[r+lip,top+.18,far+lip],[l-lip,top+.18,far+lip]);
 }
}
Y.ScienceTwoUpperEaves={runs,depth,build};
})(YY);
