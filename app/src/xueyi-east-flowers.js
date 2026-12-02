/* PKU Campus Services, May 2026: flowering alliums among fine feather grass
 * east of Student Canteen No. 1. Fit a stand inside the planted island south of
 * the cross-path; the photographs do not locate individual plants. */
(function(Y){
'use strict';
const centre=[-143.7,642.2],owner=179,base=.02;
const tau=Math.PI*2,golden=Math.PI*(3-Math.sqrt(5));
function grassMesh(random){
 const g=new Y.Geo.Geometry();
 for(let i=0;i<49;i++){
  const a=i*golden+.37*random(),dx=Math.cos(a),dz=Math.sin(a);
  const h=.27+.25*random(),spread=.14+.21*random(),w=.0022+.0038*random();
  const start=.035+.105*random(),curl=.055*random(),droop=.11+.20*random();
  const point=(t,side)=>{
   const r=start+spread*(.12*t+.88*t*t),width=w*(1-t*t)*side,twist=curl*t+width;
   return [dx*r-dz*twist,h*(1.8*t-.8*t*t)-droop*t**4,dz*r+dx*twist];
  };
  for(let j=0;j<3;j++){
   const t=j/3,k=(j+1)/3,left=point(t,-1),right=point(t,1);
   const uv=[[t,-4],[t,-4],[k,-4]];
   g.tri(left,right,point(k,1),uv);
   if(j<2)g.tri(left,point(k,1),point(k,-1),[[t,-4],[k,-4],[k,-4]]);
  }
 }
 return g;
}
function stalk(){
 const g=new Y.Geo.Geometry(),point=(a,y,r)=>[r*Math.cos(a)+.016*y,y,r*Math.sin(a)];
 for(let i=0;i<6;i++){
  const a=tau*i/6,b=tau*(i+1)/6;
  g.quad(point(a,0,.008),point(a,.71,.005),point(b,.71,.005),point(b,0,.008));
 }
 return g;
}
function bloom(){
 const g=new Y.Geo.Geometry(),center=[.011,.72,0],radius=.084;
 const segment=20,bands=12;
 const vertex=(i,j)=>{
  const a=i*tau/segment,h=(j/bands-.5)*Math.PI;
  const n=[Math.cos(a)*Math.cos(h),Math.sin(h),Math.sin(a)*Math.cos(h)];
  return {n,p:n.map((v,k)=>center[k]+radius*.975*v),uv:[i/segment,-8-j/bands]};
 };
 function face(a,b,c){g.tri(a.p,b.p,c.p,[a.uv,b.uv,c.uv],[a.n,b.n,c.n]);}
 for(let i=0;i<segment;i++)for(let j=0;j<bands;j++){
  const a=vertex(i,j),b=vertex(i,j+1),c=vertex(i+1,j+1),d=vertex(i+1,j);
  if(j<bands-1)face(a,b,c);if(j>0)face(a,c,d);
 }
 // A dark globe beneath the small radial florets holds the flower silhouette
 // at street distance. The florets share one mesh across every stem.
 for(let i=0;i<100;i++){
  const y=1-2*(i+.5)/100,ring=Math.sqrt(1-y*y),a=i*golden;
  const normal=[ring*Math.cos(a),y,ring*Math.sin(a)],u=[-Math.sin(a),0,Math.cos(a)];
  const v=Y.M.cross(normal,u);
  const petal=(r,phase,spread)=>normal.map((n,k)=>center[k]+r*n+spread*(Math.cos(phase)*u[k]+Math.sin(phase)*v[k]));
  const mid=petal(radius*.974,0,0);
  for(let j=0;j<5;j++){
   const angle=tau*j/5+a;
   g.tri(mid,petal(radius,angle-.38,.0048),petal(radius*1.009,angle,.008),[[0,-12],[.5,-12],[1,-12]]);
  }
 }
 return g;
}
function emit(engine){
 const random=Y.M.rng(1790526),grass=grassMesh(random),stem=stalk(),head=bloom();
 // Stagger the clumps in an ellipse within the planted area between the
 // canteen footway and Kanghe Avenue, leaving both crossing paths open.
 for(let j=-9;j<=9;j++)for(let i=-4;i<=4;i++){
  const u=(i+(j%2)*.25+(random()-.5)*.47)*.35,v=(j+(random()-.5)*.55)*.37;
  if((u/1.53)**2+(v/3.55)**2>1)continue;
  const x=centre[0]+u+.048*v,z=centre[1]+v,size=.80+random()*.36,yaw=tau*random();
  engine.add('xueyi-east-flower-grass',grass,Y.M.transform([x,base,z],[size,size,size],yaw),
   ['#91a45d','#a0ae6a','#879e58'][Math.floor(random()*3)],[3,owner,0,0]);
  if(random()>.27)continue;
  const h=.76+.40*random(),width=.8+.35*random(),m=Y.M.transform([x+.06,base,z],[width,h,width],yaw);
  engine.add('xueyi-east-flower-stems',stem,m,'#648147',[3,owner,0,0]);
  engine.add('xueyi-east-flower-heads',head,m,['#806296','#79538e','#9073a3'][Math.floor(random()*3)],[3,owner,0,0]);
 }
}
Y.XueyiEastFlowers={emit};
})(YY);
