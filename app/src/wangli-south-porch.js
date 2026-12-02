/* South porch, No. 60 Yannan Garden. The 18 September 2020 visit with
 * Wang Li's family shows the arch on the west return and the east window.
 * The 15 April 2023 PKU alumni photograph resolves the sash, projecting
 * sill and square impost stones. The July 2025 faculty page shows the
 * western arch from inside. Sizes below fit the native building frame. */
(function(Y){
'use strict';
const owner=260,pose=Y.M.transform([-80.266502,0,389.681],[1,1,1],.0006574);
const handles=key=>key==='v30-box';
function fit(key,rows,spatial,geometry){
 if(!handles(key))return null;
 // Remove the single solid west return, including its inward face. Keeping
 // it behind the new arch would still block sightlines through the opening.
 for(let i=0;i<rows.length;i+=28){
  if(rows[i+21]!==owner||rows[i+20]!==18||Math.abs(rows[i+5]-2.400535)>.001||
     Math.hypot(rows[i+12]+85.3595,rows[i+14]-393.8548)>.003)continue;
  const drop=(source,stride)=>{
   const target=new Float32Array(source.length-stride),j=i/28*stride;
   target.set(source.subarray(0,j));target.set(source.subarray(j+stride),j);return target;
  };
  return {geometry,count:rows.length/28-1,data:drop(rows,28),spatial:drop(spatial,5)};
 }
 return null;
}
function emit(engine){
 const geometry=()=>new Y.Geo.Geometry();
 const east=geometry(),west=geometry(),stones=geometry(),wood=geometry(),glass=geometry(),ring=geometry();
 function box(g,l,r,b,t,back,front){
  g.quad([l,b,front],[r,b,front],[r,t,front],[l,t,front]);
  g.quad([r,b,back],[l,b,back],[l,t,back],[r,t,back]);
  g.quad([l,b,back],[l,b,front],[l,t,front],[l,t,back]);
  g.quad([r,b,front],[r,b,back],[r,t,back],[r,t,front]);
  g.quad([l,t,front],[r,t,front],[r,t,back],[l,t,back]);
  g.quad([l,b,back],[r,b,back],[r,b,front],[l,b,front]);
 }
 // Fit the infill to the 32 actual facets of the existing east arch.
 // Figure the upper boundary at the two new jamb cuts on those facets,
 // rather than crossing the arched soffit with a rectangular wall.
 const centre=3.37372,half=2.990755/2,spring=1.718644,rise=.612310;
 const sill=1.17,head=2.177,hw=.80,back=4.93,front=5.235;
 const profile=Array.from({length:33},(_,i)=>[centre-half*Math.cos(Math.PI*i/32),spring+rise*Math.sin(Math.PI*i/32)]);
 const left=centre-hw,right=centre+hw;
 function wallStrip(l,r,lo,hl,hr){
  east.quad([l,lo,front],[r,lo,front],[r,hr,front],[l,hl,front]);
  east.quad([r,lo,back],[l,lo,back],[l,hl,back],[r,hr,back]);
 }
 for(let i=1;i<profile.length;i++){
  const [x,y]=profile[i-1],[xx,yy]=profile[i],cuts=[x,...[left,right].filter(u=>u>x&&u<xx),xx];
  const top=u=>y+(yy-y)*(u-x)/(xx-x);
  for(let j=1;j<cuts.length;j++){
   const l=cuts[j-1],r=cuts[j],mid=(l+r)/2;
   if(mid>left&&mid<right){
    wallStrip(l,r,.32007,sill,sill);
    wallStrip(l,r,head,top(l),top(r));
   }else wallStrip(l,r,.32007,top(l),top(r));
  }
 }
 for(const l of [left,right]){
  const j=l===left;
  east.quad([l,sill,j?front:back],[l,sill,j?back:front],[l,head,j?back:front],[l,head,j?front:back]);
 }
 east.quad([left,head,back],[right,head,back],[right,head,front],[left,head,front]);
 box(stones,left-.055,right+.055,sill-.085,sill+.01,back-.012,front+.102);
 const sash=front-.109;
 for(const u of [left+.027,centre,right-.027])box(wood,u-.027,u+.027,sill+.012,head,sash-.04,sash+.03);
 for(const h of [sill+.038,(sill+head)/2,head-.028])box(wood,left,right,h-.026,h+.026,sash-.038,sash+.035);
 box(glass,left+.022,right-.022,sill+.025,head-.025,sash-.068,sash-.051);
 // Reopen the west side between the rear room and the outer corner pier.
 // Curve and brick ring meet along one edge. They share no coplanar overlay.
 const start=3.055,end=4.904,mid=4.155,ax=.655,ay=.535,sy=1.72,top=2.92935;
 const outside=-5.252,inside=-4.95,point=(u,y,d)=>[d,y,u];
 function face(g,l,r,bl,br,tl,tr){
  g.quad(point(l,bl,outside),point(r,br,outside),point(r,tr,outside),point(l,tl,outside));
  g.quad(point(r,br,inside),point(l,bl,inside),point(l,tl,inside),point(r,tr,inside));
 }
 function curve(i,r){const a=Math.PI*i/32;return [mid-r*ax*Math.cos(a),sy+r*ay*Math.sin(a)];}
 for(let i=1;i<=32;i++){
  const a=curve(i-1,1),b=curve(i,1),A=curve(i-1,1.13),B=curve(i,1.13);
  face(west,A[0],B[0],A[1],B[1],top,top);
  ring.quad(point(...a,outside),point(...b,outside),point(...B,outside),point(...A,outside));
  ring.quad(point(...b,inside),point(...a,inside),point(...A,inside),point(...B,inside));
  west.quad(point(...a,inside),point(...b,inside),point(...b,outside),point(...a,outside));
 }
 for(const [l,r] of [[start,mid-ax*1.13],[mid+ax*1.13,end]]){
  if(r>l)face(west,l,r,sy,sy,top,top);
 }
 for(const [l,r] of [[start,mid-ax],[mid+ax,end]]){
  face(west,l,r,.32007,.32007,sy,sy);
  const u=l===start?r:l;
  const an=l===start?outside:inside,bn=l===start?inside:outside;
  west.quad(point(u,.32007,an),point(u,.32007,bn),point(u,sy,bn),point(u,sy,an));
 }
 // The visible square capital bands turn around the three porch piers.
 for(const u of [-5.06058,-1.68686,1.68686]){
  box(stones,u-.224,u+.224,1.684,1.768,4.88,5.338);
 }
 for(const [name,g,colour,mat] of [
  ['east-infill',east,'#a4a49b',18],['west-return',west,'#a4a49b',18],
  ['west-arch-ring',ring,'#b3b2a5',18],['imposts-and-sill',stones,'#b7b6ab',10],
  ['red-sash',wood,'#813c35',20],['glass',glass,'#586962',5]
 ])engine.add('wangli60-'+name,g,pose,colour,[mat,owner,0,0]);
}
Y.WangLiSouthPorch={handles,fit,emit};
})(YY);
