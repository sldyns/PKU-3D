// The PKU completion photograph shows 32 and 30 on different end walls.
// Two September 2013 panoramas show matching number 38 discs on opposite ends.
(function(Y){
'use strict';
const G=Y.Geo,M=Y.M;
const plates=[
 {id:85,text:'32',a:[2.161,600.763],b:[20.958,600.019],side:1,t:.45,y:4.98,diameter:.42},
 {id:131,text:'30',a:[-24.460,583.531],b:[-25.271,563.977],side:-1,t:.13,y:5.55,diameter:.42},
 {id:80,text:'38',a:[-189.870,674.301],b:[-189.101,692.300],side:-1,t:.15,y:5.38,diameter:.54},
 {id:80,text:'38',a:[-132.735,671.892],b:[-131.957,690.379],side:1,t:.14,y:5.12,diameter:.54}
];
// Outlines fitted to the rounded two-digit lettering. The counters remain open.
const contours={
 '0':[[[1.1,.6],[2.0,0],[3.8,0],[4.8,.5],[5.5,1.7],[5.8,3.1],[5.8,6.8],[5.5,8.3],[4.8,9.5],[3.7,10],[2.1,10],[1,9.4],[.3,8.2],[0,6.8],[0,3.1],[.3,1.7]],
      [[2.0,2.2],[1.7,3.6],[1.7,6.4],[2,7.9],[2.6,8.4],[3.3,8.4],[3.9,7.9],[4.1,6.4],[4.1,3.6],[3.9,2.2],[3.3,1.6],[2.6,1.6]]],
 '2':[[[0,2.9],[.2,1.7],[.9,.7],[2,0],[3.6,0],[4.7,.4],[5.5,1.4],[5.8,2.5],[5.6,3.7],[5,4.8],[2.1,8.35],[5.8,8.35],[5.8,10],[0,10],[0,8.6],[3.4,4.5],[4,3.5],[4.1,2.5],[3.7,1.85],[3.0,1.55],[2.25,1.8],[1.8,2.35],[1.7,3.1]]],
 '3':[[[0,2.4],[.45,1.25],[1.4,.4],[2.55,0],[3.8,.05],[4.95,.55],[5.65,1.4],[5.85,2.55],[5.6,3.6],[4.9,4.45],[4.35,4.8],[5.2,5.2],[5.9,6.2],[6.05,7.5],[5.7,8.7],[4.8,9.6],[3.6,10],[2.35,10],[1.1,9.5],[.3,8.6],[0,7.45],[1.65,7.1],[2,7.95],[2.75,8.4],[3.7,8.4],[4.3,7.8],[4.4,6.9],[4.05,6.1],[3.3,5.65],[2.2,5.55],[2.2,4.15],[3.3,4],[4.05,3.5],[4.2,2.7],[4,2.0],[3.5,1.6],[2.7,1.55],[1.95,1.9],[1.6,2.7]]],
 '8':[[[1.45,.3],[2.6,0],[3.65,0],[4.7,.4],[5.5,1.25],[5.8,2.45],[5.6,3.55],[4.65,4.7],[5.4,5.2],[6,6.15],[6.1,7.4],[5.8,8.55],[5,9.45],[3.8,10],[2.25,10],[1.15,9.55],[.3,8.65],[0,7.5],[.1,6.25],[.7,5.25],[1.5,4.7],[.65,3.9],[.35,2.8],[.45,1.65]],
      [[2.45,1.75],[2.05,2.25],[2,2.95],[2.25,3.6],[2.85,4.05],[3.55,3.95],[4.05,3.35],[4.1,2.5],[3.8,1.85],[3.2,1.55]],
      [[2.35,5.95],[1.85,6.65],[1.85,7.5],[2.2,8.15],[2.9,8.5],[3.55,8.4],[4.15,7.9],[4.35,7.15],[4.2,6.4],[3.55,5.75],[2.9,5.6]]]
};
function numerals(text){
 const g=new G.Geometry(),height=.55;
 for(const [i,digit] of Array.from(text).entries()){
  const loops=contours[digit].map(r=>[...r,r[0]]);
  for(const triangle of Y.Footprints.capTriangles(loops)){
   g.tri(...triangle.map(([x,y])=>[(i-.5)*.376+(x-3)*height/10,(5-y)*height/10,.054]));
  }
 }
 return g;
}
function lathe(profile){
 const g=new G.Geometry(),sides=36;
 const point=(i,[radius,z])=>[radius*Math.cos(2*Math.PI*i/sides),radius*Math.sin(2*Math.PI*i/sides),z];
 for(let j=1;j<profile.length;j++)for(let i=0;i<sides;i++){
  const outer=profile[j-1],inner=profile[j];
  const a=point(i,outer),b=point(i+1,outer);
  if(inner[0]===0)g.tri(a,b,[0,0,inner[1]]);
  else g.quad(a,b,point(i+1,inner),point(i,inner));
 }
 return g;
}
function emit(engine){
 const rim=lathe([[.47,0],[.5,.014],[.5,.041],[.485,.064],[.459,.064],[.45,.046]]);
 const face=lathe([[.45,.046],[.43,.045],[.415,.051],[0,.051]]);
 const digits=new Map(),box=G.box();
 for(const p of plates){
  const dx=p.b[0]-p.a[0],dz=p.b[1]-p.a[1],length=Math.hypot(dx,dz);
  const nx=p.side*dz/length,nz=-p.side*dx/length,yaw=Math.atan2(nx,nz);
  function pose(u,y,depth,scale){
   return M.transform([p.a[0]+dx*u/length+nx*depth,y,p.a[1]+dz*u/length+nz*depth],scale,yaw);
  }
  if(p.text==='38'){
   // The end-wall views show a solid brick pier from the northern corner to
   // the stair window. Fill the photographed three storeys of the oversized
   // native aperture, with a reveal meeting the original recessed glazing.
   const start=.135,end=5.45,depth=.545;
   for(let floor=0;floor<3;floor++){
    const wall=pose((start+end)/2,floor*3.1+1.77,.003-depth/2,[end-start,1.91,depth]);
    engine.add('dormitory38-number-pier',box,wall,'#a4aba2',[24,p.id,0,0]);
   }
  }
  const diameter=p.diameter,m=pose(p.t*length,p.y,.004,[diameter,diameter,diameter]);
  if(!digits.has(p.text))digits.set(p.text,numerals(p.text));
  engine.add('dormitory-number-rim',rim,m,'#856747',[29,p.id,0,0]);
  engine.add('dormitory-number-face',face,m,p.text==='38'?'#b39570':'#c5a66e',[29,p.id,0,0]);
  engine.add('dormitory-number-'+p.text,digits.get(p.text),m,p.text==='38'?'#714135':'#985144',[24,p.id,0,0]);
 }
}
Y.DormitoryNumberDiscs={emit};
})(YY);
