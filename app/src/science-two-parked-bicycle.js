/* Parked commuting bicycles at Science Two's east entrance. The wheel and
   frame layout follows Builder.bicycle; these metre-scale parts are shared
   by every parked instance. The front points along +X, and Y=0 is the road. */
(function(Y){
'use strict';
let cached;
function parts(){
 if(cached)return cached;
 const M=Y.M,G=Y.Geo.Geometry,rubber=new G(),alloy=new G(),frame=new G(),basket=new G();
 // Joined tubes need only their exposed sides. Select a stable reference
 // perpendicular to the tube axis, including for handlebars crossing Z.
 function tube(mesh,a,b,r){
  const axis=M.norm(M.sub(b,a)),ref=Math.abs(axis[2])<.9?[0,0,1]:[0,1,0];
  const u=M.norm(M.cross(axis,ref)),v=M.cross(axis,u);
  const ring=(p,j)=>p.map((n,k)=>n+r*(u[k]*Math.cos(j*2*Math.PI/3)+v[k]*Math.sin(j*2*Math.PI/3)));
  for(let j=0;j<3;j++)mesh.quad(ring(a,j),ring(a,j+1),ring(b,j+1),ring(b,j));
 }
 const tyres=16,radius=.34,ri=.307;
 for(const x of [-.535,.535]){
  function wheel(i,r,z){
   const a=i*2*Math.PI/tyres;return [x+Math.sin(a)*r,radius-Math.cos(a)*r,z];
  }
  for(let i=0;i<tyres;i++){
   const j=i+1,ro=radius;
   rubber.quad(wheel(i,ro,-.015),wheel(j,ro,-.015),wheel(j,ro,.015),wheel(i,ro,.015));
   rubber.quad(wheel(i,ri,0),wheel(j,ri,0),wheel(j,ro,-.015),wheel(i,ro,-.015));
   rubber.quad(wheel(i,ro,.015),wheel(j,ro,.015),wheel(j,ri,0),wheel(i,ri,0));
  }
  for(let i=0;i<tyres/2;i+=2){
   const a=wheel(i,ri,0),b=wheel(i+tyres/2,ri,0);
   const side=M.norm(M.cross(M.sub(b,a),[0,0,1]));
   const edge=(p,sign)=>p.map((n,k)=>n+sign*.0043*side[k]);
   const corners=[edge(a,1),edge(b,1),edge(b,-1),edge(a,-1)];
   alloy.quad(...corners);alloy.quad(...corners.reverse());
  }
 }
 const rear=[-.535,radius,0],front=[.535,radius,0],crank=[.045,.301,0];
 const seat=[-.18,.758,0],head=[.388,.766,0],crown=[.417,.65,0];
 for(const [a,b,r] of [[rear,seat,.013],[rear,crank,.015],[crank,seat,.022],
   [seat,head,.019],[crank,crown,.023],[crown,head,.025]]){
  tube(frame,a,b,r);
 }
 for(const z of [-.034,.034])tube(frame,[front[0],radius,z],crown,.012);
 tube(alloy,seat,[-.205,.832,0],.016);
 // The rear of the saddle flares out and narrows into a nose above the post.
 const outline=[[-.313,-.073],[-.231,-.084],[-.084,-.025],[-.084,.025],[-.231,.084],[-.313,.073]];
 for(let i=0;i<outline.length;i++){
  const [x,z]=outline[i],[xx,zz]=outline[(i+1)%outline.length];
  const top=[x,.872,z],next=[xx,.872,zz];
  rubber.tri([-.215,.884,0],next,top);
  rubber.quad(top,next,[xx,.844,zz],[x,.844,z]);
 }
 tube(alloy,head,[.361,.961,0],.018);
 tube(alloy,[.361,.961,0],[.405,1.004,0],.015);
 for(const side of [-1,1]){
  const bend=[.390,1.018,side*.159],tip=[.330,1.038,side*.267];
  tube(alloy,[.405,1.004,0],bend,.012);
  tube(rubber,bend,tip,.018);
  const pedal=[.045+side*.10,.301-side*.097,side*.06];
  tube(alloy,crank,pedal,.011);
  tube(rubber,pedal,[pedal[0],pedal[1],side*.126],.016);
 }
 // A shallow wire basket can be omitted by the layout for unbasketed bikes.
 const low=[[.460,.725,-.09],[.695,.725,-.09],[.695,.725,.09],[.460,.725,.09]];
 const high=[[.438,.959,-.14],[.758,.959,-.14],[.758,.959,.14],[.438,.959,.14]];
 for(let i=0;i<4;i++){
  const j=(i+1)%4;
  tube(basket,low[i],low[j],.006);tube(basket,high[i],high[j],.008);
  tube(basket,low[i],high[i],.005);
  const mid=(a,b)=>a.map((n,k)=>(n+b[k])/2);
  tube(basket,mid(low[i],low[j]),mid(high[i],high[j]),.004);
 }
 cached=[
  {key:'science2-parked-bike-rubber',g:rubber,color:'#383834',material:9},
  {key:'science2-parked-bike-alloy',g:alloy,color:'#a1a29b',material:29},
  {key:'science2-parked-bike-frame',g:frame,color:'#617977',material:29},
  {key:'science2-parked-bike-basket',g:basket,color:'#747772',material:29}
 ];
 return cached;
}
Y.ScienceTwoParkedBicycle={parts};
})(YY);
