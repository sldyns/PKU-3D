/* The university's 2015 Red Lake photograph shows a low, open grey rail
 * outside the Archaeology office frontage. Bay lengths, heights and the
 * corner widening are fitted. The photograph does not identify the material. */
(function(Y){
'use strict';
const owner=337,railKey='honghu-west-frontage-bars',postKey='honghu-west-frontage-posts';
const pavingKey='site-walk-honghu-frontage-edge',top=.54,foot=.12;
// Changes in direction of the actual dry edge of way/595764197, sampled
// from the baked paving triangles. Stop short of the two shoreline turns.
const edge=[
 [-292.128632,-366.901428],[-291.922089,-371.056030],[-291.910553,-377.141815],
 [-292.621429,-382.373871],[-293.881897,-386.635254],[-293.839783,-387.063141],
 [-295.673218,-388.377716],[-297.343567,-389.262756],[-298.106812,-389.315399],
 [-297.751007,-397.821594],[-297.255890,-398.446899],[-297.208832,-402.791168]
];
function edgeX(z){
 const i=edge.findIndex((p,j)=>j>0&&p[1]<=z);
 const a=edge[i-1],b=edge[i];
 return a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]);
}
// Share the old inboard paving edge at the turn. The maximum horizontal
// extension of 0.39 m stays on the bank and gives the corner post a footing.
const returnEdge=[
 [-383.55,0],[-384.60,.34],[-386.20,.39],[edge[4][1],.25],[edge[5][1],.14],[-387.62,0]
].map(([z,width])=>({x:edgeX(z),z,width}));
const outline=[...edge.slice(0,4),...returnEdge.map(p=>[p.x+p.width,p.z]),...edge.slice(6)];
function direction(a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
 return [dx/len,dz/len];
}
// Miter the post axes 95 mm into the finish so each foot sits wholly on it.
const axis=outline.map((p,i)=>{
 const a=i?direction(outline[i-1],p):direction(p,outline[1]);
 const b=i+1<outline.length?direction(p,outline[i+1]):a;
 const inset=.095/(1+a[0]*b[0]+a[1]*b[1]);
 return [p[0]+(a[1]+b[1])*inset,p[1]-(a[0]+b[0])*inset];
});
function emit(engine){
 const G=Y.Geo,M=Y.M,terrain=engine.terrain||Y.CampusTerrain;
 const cube=G.box(),bars=new G.Geometry(),paving=new G.Geometry();
 for(const [base,height,depth] of [[.16,.072,.085],[top-.083,.083,.104]]){
  for(let i=0;i<cube.v.length;i+=8){
   bars.v.push(cube.v[i],base+(.5+cube.v[i+1])*height,depth*cube.v[i+2],...cube.v.slice(i+3,i+8));
  }
 }
 const vertex=(p,y,outside)=>[p.x+(outside?p.width:0),y,p.z];
 for(let i=1;i<returnEdge.length;i++){
  const a=returnEdge[i-1],b=returnEdge[i],l=vertex(a,foot,false),r=vertex(a,foot,true);
  const nextL=vertex(b,foot,false),nextR=vertex(b,foot,true);
  if(a.width>0)paving.tri(l,r,nextL);
  if(b.width>0)paving.tri(r,nextR,nextL);
  paving.quad(r,vertex(a,-.05,true),vertex(b,-.05,true),nextR);
 }
 engine.add(pavingKey,paving,M.identity(),'#cbc7b7',[7,0,0,0]);
 const tint='#98968b',meta=[38,owner,0,0];
 const level=p=>foot+(terrain?.height(...p)||0);
 const local=p=>level(p)-(terrain?.objectHeight(owner,...p)||0);
 function post(p,yaw){
  const base=local(p)-.055,height=top+.078;
  engine.add(postKey,cube,M.transform([p[0],base+height/2,p[1]],[.12,height,.12],yaw),tint,meta);
 }
 for(let i=1;i<axis.length;i++){
  const a=axis[i-1],b=axis[i],dx=b[0]-a[0],dz=b[1]-a[1];
  const count=Math.ceil(Math.hypot(dx,dz)/1.57),yaw=Math.atan2(-dz,dx);
  let p=a;
  for(let j=1;j<=count;j++){
   const q=[a[0]+dx*j/count,a[1]+dz*j/count],mid=[(p[0]+q[0])/2,(p[1]+q[1])/2];
   post(p,yaw);
   const span=M.transform([mid[0],(level(p)+level(q))/2-(terrain?.objectHeight(owner,...mid)||0),mid[1]],
      [Math.hypot(q[0]-p[0],q[1]-p[1]),1,1],yaw);
   span[1]=level(q)-level(p);
   engine.add(railKey,bars,span,tint,meta);
   p=q;
  }
  if(i===axis.length-1)post(b,yaw);
 }
}
function collect(key,geometry,rows,context,court,wall){
 if(key!==railKey)return;
 for(let i=0;i<rows.length;i+=28){
  const m=rows.subarray(i,i+16);
  const at=(x,y,z)=>context.M.apply(m,[x,y,z,1]).slice(0,3);
  for(const z of [-.052,.052]){
   const a=at(-.5,0,z),b=at(.5,0,z),c=at(.5,top,z),d=at(-.5,top,z);
   wall(owner,[a,b,c]);wall(owner,[a,c,d]);
  }
 }
}
Y.HonghuWestRail={emit,collect};
})(YY);
