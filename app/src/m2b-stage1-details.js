(function(Y){'use strict';
const G=Y.Geo,M=Y.M,A=Y.Architecture30,BK=Y.BuilderKit,P=Y.Builder.prototype,priorA=A.render,priorH=Y.Heritage31.render;

/* --- East Gate Lions (Y.Builder.prototype.eastGateLion) --- */
{
 function carving(part=0,lift=0){
  const g=new G.Geometry();
  function ell(x,y,z,a,b,c,n=24,m=16){
   const p=(u,v)=>[x+a*Math.sin(v)*Math.cos(u),y+b*Math.cos(v),z+c*Math.sin(v)*Math.sin(u)],normal=q=>M.norm([(q[0]-x)/(a*a),(q[1]-y)/(b*b),(q[2]-z)/(c*c)]);
   for(let i=0;i<n;i++)for(let j=0;j<m;j++){const A=p(i*2*Math.PI/n,j*Math.PI/m),B=p((i+1)*2*Math.PI/n,j*Math.PI/m),C=p((i+1)*2*Math.PI/n,(j+1)*Math.PI/m),D=p(i*2*Math.PI/n,(j+1)*Math.PI/m);if(j)g.tri(A,B,C,undefined,[normal(A),normal(B),normal(C)]);if(j<m-1)g.tri(A,C,D,undefined,[normal(A),normal(C),normal(D)]);}
  }
  function tube(points,r,sides=8){
   const rings=points.map((p,i)=>{const d=M.norm(M.sub(points[Math.min(i+1,points.length-1)],points[Math.max(i-1,0)])),a=M.norm(M.cross(d,Math.abs(d[2])>.9?[0,1,0]:[0,0,1])),b=M.cross(d,a);return Array.from({length:sides},(_,k)=>{const t=k*2*Math.PI/sides;return p.map((v,j)=>v+r*(a[j]*Math.cos(t)+b[j]*Math.sin(t)));});});
   for(let i=1;i<rings.length;i++)for(let k=0;k<sides;k++){const q=(k+1)%sides;g.quad(rings[i-1][k],rings[i-1][q],rings[i][q],rings[i][k]);}
  }
  function loft(x,z,rings,n=40){
   const point=(j,a)=>{const[y,rx,rz,oz=0]=rings[j];return[x+rx*Math.cos(a),y,z+oz+rz*Math.sin(a)];},normal=(j,a)=>{const lo=point(Math.max(0,j-1),a),hi=point(Math.min(rings.length-1,j+1),a),t=[-rings[j][1]*Math.sin(a),0,rings[j][2]*Math.cos(a)];return M.norm(M.cross(M.sub(hi,lo),t));};
   for(let j=0;j<rings.length-1;j++)for(let k=0;k<n;k++){const a=k*2*Math.PI/n,c=(k+1)*2*Math.PI/n,A=point(j,a),B=point(j+1,a),C=point(j+1,c),D=point(j,c);g.tri(A,B,C,undefined,[normal(j,a),normal(j+1,a),normal(j+1,c)]);g.tri(A,C,D,undefined,[normal(j,a),normal(j+1,c),normal(j,c)]);}
  }
  function curl(x,y,z,r,turn=0){for(let strand=0;strand<3;strand++)tube(Array.from({length:33},(_,i)=>{const t=i/32*Math.PI*3.3+turn,rr=r*(1-i/38)+strand*.009;return[x+rr*Math.cos(t),y+rr*Math.sin(t),z+.022*Math.sin(i/32*Math.PI)];}),.008,6);}
  if(part){
   loft(part*.41,.25,[[1.10+lift,.16,.20,.14],[1.28+lift*.8,.18,.20,.08],[1.56+lift*.35,.19,.21],[1.92,.24,.23,-.04],[2.10,.23,.20,-.08]]);
   ell(part*.42,1.13+lift,.48,.25,.15,.27);
   for(let k=0;k<4;k++){const x=part*.42+(k-1.5)*.112;ell(x,1.13+lift,.67,.069,.11,.13,20,12);ell(x,1.08+lift,.765,.035,.057,.045,16,10);}
   for(let k=0;k<3;k++)curl(part*(.55+k*.02),1.80-k*.15,.33,.062,part*.7);
   return g;
  }
  loft(0,-.14,[[1.02,.31,.32],[1.22,.48,.45],[1.52,.55,.45],[1.86,.60,.43,.035],[2.12,.56,.38,.065],[2.36,.38,.29,.035],[2.53,.28,.25]]);
  for(const s of[-1,1]){ell(s*.48,1.35,-.33,.29,.33,.36);for(let k=0;k<4;k++)ell(s*(.44+k*.095),1.10,-.17,.065,.085,.12,16,10);}
  ell(0,2.76,-.09,.54,.39,.35,40,28);ell(0,2.95,.08,.46,.19,.29,32,20);ell(0,2.58,.36,.35,.12,.23,32,20);ell(0,2.30,.35,.34,.09,.24,32,16);ell(0,2.65,.52,.17,.105,.10,28,16);
  for(const s of[-1,1]){
   ell(s*.43,2.59,.025,.15,.30,.29,28,20);ell(s*.245,2.80,.26,.17,.09,.11,24,16);ell(s*.24,2.755,.337,.095,.055,.045,24,16);ell(s*.155,2.565,.50,.18,.09,.105,24,16);ell(s*.43,3.055,.09,.12,.13,.082,24,16);
   tube(Array.from({length:25},(_,i)=>{const t=i/24*Math.PI*2;return[s*.43+.095*Math.cos(t),3.055+.106*Math.sin(t),.153];}),.016);
   ell(s*.22,2.445,.46,.035,.080,.038,20,12);
   tube(Array.from({length:17},(_,i)=>[s*(.105+i*.021),2.83+Math.sin(i/16*Math.PI)*.055,.348-i*.003]),.030);
   for(let line=0;line<3;line++)tube(Array.from({length:17},(_,i)=>{const t=i/16*Math.PI*.8;return[s*(.13+.22*Math.sin(t)),2.59-line*.028-.10*(1-Math.cos(t)),.54-.13*Math.sin(t)];}),.009,6);
  }
  for(let k=-3;k<=3;k++)ell(k*.065,2.385,.47,.025,.030,.033,12,8);
  for(let row=0;row<4;row++)for(let k=0;k<13;k++){
   const a=(k/12*1.85-.925)*Math.PI,x=Math.sin(a)*(.48+row*.013),z=-.09-Math.cos(a)*.32,y=3.03-row*.17;
   ell(x,y,z,.125,.15,.10,20,12);const start=g.v.length;curl(0,y,0,.096,k*.63);const nx=Math.sin(a),nz=-Math.cos(a);
   for(let j=start;j<g.v.length;j+=8){const u=g.v[j],v=g.v[j+2],nu=g.v[j+3],nv=g.v[j+5];g.v[j]=x+nz*u+nx*(v+.094);g.v[j+2]=z-nx*u+nz*(v+.094);g.v[j+3]=nz*nu+nx*nv;g.v[j+5]=-nx*nu+nz*nv;}
  }
  for(const side of[-1,1])for(let k=0;k<5;k++)curl(side*(.39+.035*Math.sin(k)),2.97-k*.16,.28-k*.012,.073,side*k*.7);
  for(let k=-2;k<=2;k++)curl(k*.155,3.055-Math.abs(k)*.018,.29,.065,k*.8);
  for(const delta of[-.038,.038])tube(Array.from({length:49},(_,i)=>{const a=i/48*Math.PI*2;return[.56*Math.cos(a),2.17-.16*Math.sin(a)+delta,.045+.38*Math.sin(a)];}),.020);
  ell(0,1.88,.46,.12,.16,.065);ell(0,1.80,.49,.095,.085,.060);
  tube(Array.from({length:25},(_,i)=>{const a=i/24*2*Math.PI;return[.093*Math.cos(a),1.82,.49+.06*Math.sin(a)];}),.012);
  for(const side of[-1,1])for(let k=0;k<6;k++)tube([[side*.52,2.04,.17],[side*(.53+k*.008),1.84,.20],[side*(.52+k*.008),1.74,.19]],.008,6);
  tube(Array.from({length:33},(_,i)=>{const a=i/32*Math.PI*1.7;return[.38*Math.sin(a),1.34+i*.025,-.47-.075*Math.cos(a)];}),.068);
  return g;
 }
 function ball(){
  const g=new G.Geometry(),center=[-.41,1.25,.48],r=.24,source=G.sphere(40,28);
  for(let i=0;i<source.v.length;i+=8)g.vertex(source.v.slice(i,i+3).map((v,k)=>center[k]+v*r),source.v.slice(i+3,i+6),source.v.slice(i+6,i+8));
  for(let row=1;row<8;row++)for(let col=0;col<14;col++){
   const lat=row*Math.PI/8,lon=(col+(row%2)*.5)*Math.PI/7;
   for(let j=0;j<16;j++){const point=t=>{const v=lat+.13*Math.sin(t),u=lon+.18*Math.cos(t);return[center[0]+.244*Math.sin(v)*Math.cos(u),center[1]+.244*Math.cos(v),center[2]+.244*Math.sin(v)*Math.sin(u)];};const a=point(j*Math.PI/8),b=point((j+1)*Math.PI/8),n=M.norm(M.sub(a,center)),d=M.norm(M.cross(M.sub(b,a),n)),q=p=>p.map((v,k)=>v+d[k]*.006),s=p=>p.map((v,k)=>v-d[k]*.006);g.quad(s(a),s(b),q(b),q(a),n);}
  }
  return g;
 }
 P.eastGateLion=function(x,z){this.local(x,0,z,0,()=>{
  const stone='#a4aaa2';
  for(const[y,w,h,d]of[[.08,1.64,.16,1.78],[.21,1.55,.10,1.68],[.48,1.34,.44,1.49],[.74,1.46,.09,1.61],[.85,1.62,.13,1.76],[.97,1.64,.11,1.78]])this.box(0,y,0,w,h,d,stone,10,.4);
  for(const side of[-1,1]){this.box(side*.677,.47,0,.012,.29,1.23,stone,10,.42);this.box(0,.47,side*.752,1.10,.29,.012,stone,10,.42);}
  this.mesh('east-lion-apron',this.geo('east-lion-apron',()=>{const g=new G.Geometry();g.quad([-.35,.80,.898],[0,.47,.898],[.35,.80,.898],[0,.91,.898]);return g;}),0,0,0,1,1,1,stone,10,.45);
  this.mesh('east-lion-carving',this.geo('east-lion-carving',()=>carving()),0,0,0,1,1,1,stone,10,.6);
  for(const side of[-1,1]){const lift=x>0&&side===-1?.27:0,key='east-lion-leg-'+side+'-'+lift;this.mesh(key,this.geo(key,()=>carving(side,lift)),0,0,0,1,1,1,stone,10,.6);}
  if(x>0)this.mesh('east-lion-ball',this.geo('east-lion-ball',ball),0,0,0,1,1,1,stone,10,.6);
 });};
}

/* --- Office105 Dragons 318 (P.historicOffice) --- */
{
 const priorOffice=P.historicOffice;
 P.historicOffice=function(p,w=59,d=23){
  const box=this.box,boxd=Object.getOwnPropertyDescriptor(this,'box'),beam=this.beam,mesh=this.mesh,bd=Object.getOwnPropertyDescriptor(this,'beam'),md=Object.getOwnPropertyDescriptor(this,'mesh');
  let stairs=0,bars=0,ramp=0;
  this.box=function(x,y,z,ww,h,dd,...rest){if(Math.abs(x)===3.6&&ww===4.4&&h===.24&&dd===1.04&&y>=.12&&y<=1.561){const i=Math.round((y-.12)/.18);stairs++;return box.call(this,Math.sign(x)*(5.8+.65/1.1375538376894576)/2,y,d/2+.06+6.82-i*.42,5.8-.65/1.1375538376894576,.24,.80,...rest);}return box.call(this,x,y,z,ww,h,dd,...rest);};
  this.beam=function(a,b,r,...args){if(r===.028&&a[1]===0&&a[2]===0&&b[1]===0&&b[2]===-.08&&a[0]>=-.99&&a[0]<=-.77&&b[0]>=.75&&b[0]<=1.01){bars++;return;}return beam.call(this,a,b,r,...args);};
  this.mesh=function(key,...args){if(key==='v9-office-danbi')ramp++;return mesh.call(this,key,...args);};
  try{priorOffice.call(this,p,w,d);}finally{if(boxd)Object.defineProperty(this,'box',boxd);else delete this.box;if(bd)Object.defineProperty(this,'beam',bd);else delete this.beam;if(md)Object.defineProperty(this,'mesh',md);else delete this.mesh;}
  if(bars!==18||ramp!==1||stairs!==18)throw Error('Office dragon source guard: '+bars+'/'+ramp+'/'+stairs);
  const slope=.41089786/.91138055,co=1/Math.sqrt(1+slope*slope),si=slope*co,facade=d/2+.06,key='office105-scan-dragons318',data=Y.Office105Dragons318;
  const geo=this.geo(key,()=>{const g=new G.Geometry(),v=data.vertices,n=data.normals;
   const point=p=>[p[0]/1.1375538376894576,(p[1]*co-p[2]*si)/.99588103771918,(p[1]*si+p[2]*co)/.8354080944337477];
   const normal=n=>{const a=[n[0]*1.1375538376894576,(n[1]*co-n[2]*si)*.99588103771918,(n[1]*si+n[2]*co)*.8354080944337477],l=Math.hypot(...a);return a.map(x=>x/l);};
   for(let i=0;i<data.indices.length;i+=3){const a=data.indices.slice(i,i+3);g.tri(...a.map(k=>point(v[k])),undefined,a.map(k=>normal(n[k])));}
   const edges=new Map();for(let i=0;i<data.indices.length;i+=3)for(let j=0;j<3;j++){const a=data.indices[i+j],b=data.indices[i+(j+1)%3],k=a<b?a+','+b:b+','+a;const e=edges.get(k);if(e)e.count++;else edges.set(k,{a,b,count:1});}
   const sameOuter=(a,b)=>[0,2].some(axis=>{const limit=axis===0?.65:1.575;return Math.abs(Math.abs(a[axis])-limit)<.000002&&Math.abs(a[axis]-b[axis])<.000002;});
   for(const e of edges.values()){if(e.count!==1)continue;const a=v[e.a],b=v[e.b];if(!sameOuter(a,b))continue;const p=[point(b),point(a),point([a[0],-.06,a[2]]),point([b[0],-.06,b[2]])],axis=Math.abs(Math.abs(a[0])-.65)<.000002&&Math.abs(a[0]-b[0])<.000002?0:2,n=M.cross(M.sub(p[1],p[0]),M.sub(p[2],p[0]));if(n[axis]*Math.sign(a[axis])<0)p.reverse();g.quad(...p);}
   const top=[[-.65,-.06,-1.575],[.65,-.06,-1.575],[.65,-.06,1.575],[-.65,-.06,1.575]].map(point);
   g.quad(top[0],top[3],top[2],top[1]);
   for(let i=0;i<4;i++){const a=top[i],b=top[(i+1)%4];g.quad(a,b,[b[0],-.915,b[2]],[a[0],-.915,a[2]]);}
   return g;
  });
  this.mesh(key,geo,0,.915,facade+4.98,1,1,1,'#a5a497',10,.23);
  this.box(0,.12,facade+6.82,1.3/1.1375538376894576,.24,.80,'#adada2',10,.2);
  this.box(0,1.61,facade+3.20,1.3/1.1375538376894576,.14,.32,'#adada2',10,.2);
 };
}

/* --- Building1111 Li Dazhao Portrait 318 (P.liDazhao33) --- */
{
 const oldLi=P.liDazhao33,metal='#68715b',ga=(x,y,cx,cy,sx,sy)=>Math.exp(-(((x-cx)/sx)**2+((y-cy)/sy)**2));
 const rows=[[.49,.125,.108,-.010],[.55,.126,.108,-.008],[.585,.09,.10,-.008],[.63,.112,.102,.006],[.69,.167,.134,.005],[.77,.202,.160,0],[.87,.208,.178,-.005],[.96,.207,.174,-.012],[1.055,.226,.175,-.018],[1.13,.215,.166,-.02],[1.19,.159,.12,-.024],[1.22,.018,.014,-.028]];
 function surface(b,key,point,U,V,col=metal,flip=true){
  const geo=b.geo(key,()=>{const g=new G.Geometry(),eps=.0001,normal=(u,v)=>{const n=M.norm(M.cross(M.sub(point(u+eps,v),point(u-eps,v)),M.sub(point(u,v+eps),point(u,v-eps))));return flip?n.map(x=>-x):n;};for(let j=0;j<V;j++)for(let i=0;i<U;i++){const u=i/U,v=j/V,w=(i+1)/U,t=(j+1)/V,A=point(u,v),B=point(w,v),C=point(w,t),D=point(u,t);if(flip){g.tri(A,C,B,undefined,[normal(u,v),normal(w,t),normal(w,v)]);g.tri(A,D,C,undefined,[normal(u,v),normal(u,t),normal(w,t)]);}else{g.tri(A,B,C,undefined,[normal(u,v),normal(w,v),normal(w,t)]);g.tri(A,C,D,undefined,[normal(u,v),normal(w,t),normal(u,t)]);}}return g;});
  b.mesh(key,geo,0,1.9,0,1,1,1,col,37);
 }
 function ring(y){let i=0;while(i<rows.length-2&&rows[i+1][0]<y)i++;const a=rows[i],b=rows[i+1],t=Math.max(0,Math.min(1,(y-a[0])/(b[0]-a[0]))),pre=rows[Math.max(0,i-1)],post=rows[Math.min(rows.length-1,i+2)],span=b[0]-a[0];return a.slice(1).map((v,k)=>{const m=(b[k+1]-pre[k+1])/(b[0]-pre[0])*span,n=(post[k+1]-a[k+1])/(post[0]-a[0])*span;return(2*t*t*t-3*t*t+1)*v+(t*t*t-2*t*t+t)*m+(-2*t*t*t+3*t*t)*b[k+1]+(t*t*t-t*t)*n;});}
 function face(x,y,chin=false){
  const r=ring(y),z=r[2]+r[1]*Math.sqrt(Math.max(0,1-(x/r[0])**2));
  let d=.032*ga(x,y,0,.924,.041,.060)+.053*ga(x,y,0,.865,.049,.033);
  for(const s of[-1,1]){d-=.025*ga(x,y,s*.089,.974,.055,.035);d+=.022*ga(x,y,s*.087,1.016,.062,.023);d+=.017*ga(x,y,s*.130,.895,.060,.042);d+=.033*ga(x,y,s*.041,.851,.028,.022);d-=.010*ga(x,y,s*.066,.814,.018,.045);}
  d+=.015*ga(x,y,0,.769,.075,.025)-.008*ga(x,y,0,.782,.068,.005);
  if(chin&&y>.625&&y<.806){const v=(y-.625)/.181,w=.060+.095*Math.sin(v*Math.PI*.75),t=x/w;if(Math.abs(t)<1)d+=.004*Math.sin(Math.PI*v)**2*(1-t*t)**2;}
  return z+d;
 }
 function strip(b,key,points,width,depth,col=metal){
  const sample=t=>{const q=Math.max(0,Math.min(points.length-1-.00001,t*(points.length-1))),i=Math.floor(q),f=q-i;return points[i].map((v,k)=>v+(points[i+1][k]-v)*f);};
  surface(b,key,(u,v)=>{const p=sample(u),a=sample(Math.max(0,u-.001)),c=sample(Math.min(1,u+.001)),dx=c[0]-a[0],dy=c[1]-a[1],l=Math.hypot(dx,dy)||1,theta=2*Math.PI*v,r=width*Math.pow(Math.sin(Math.PI*Math.max(.015,Math.min(.985,u))),.65);return[p[0]-dy/l*r*Math.cos(theta),p[1]+dx/l*r*Math.cos(theta),p[2]+depth*Math.sin(theta)];},48,10,col);
 }
 P.liDazhao33=function(){
  const local=this.local,own=Object.prototype.hasOwnProperty.call(this,'local');this.local=function(x,y,z,r){if(x===0&&y===1.9&&z===0&&r===0)return;return local.apply(this,arguments);};
  try{oldLi.call(this);}finally{if(own)this.local=local;else delete this.local;}
  surface(this,'li318-portrait-continuous',(u,v)=>{const y=.49+v*.73,a=u*Math.PI*2,r=ring(y),x=r[0]*Math.cos(a);return[x,y,Math.sin(a)>0?face(x,y,true):r[2]+r[1]*Math.sin(a)];},128,112);
  const body=[[0,.59,.205],[.08,.61,.215],[.18,.590,.232],[.28,.520,.243],[.36,.415,.225],[.44,.26,.175],[.49,.17,.142]];
  surface(this,'li318-coat',(u,v)=>{const y=v*.49;let i=0;while(i<body.length-2&&body[i+1][0]<y)i++;const p=body[i],q=body[i+1],t=(y-p[0])/(q[0]-p[0]),pre=body[Math.max(0,i-1)],post=body[Math.min(body.length-1,i+2)],interp=k=>{const m=(q[k]-pre[k])/(q[0]-pre[0])*(q[0]-p[0]),n=(post[k]-p[k])/(post[0]-p[0])*(q[0]-p[0]);return(2*t**3-3*t*t+1)*p[k]+(t**3-2*t*t+t)*m+(-2*t**3+3*t*t)*q[k]+(t**3-t*t)*n;},rx=interp(1),rz=interp(2),a=u*Math.PI*2,x=Math.cos(a)*rx;let z=Math.sin(a)*rz;if(z>0){const ax=Math.abs(x),folds=[.235,.345,.46,.53];for(let k=0;k<folds.length;k++){const axis=folds[k]+(.30-y)*(.09+k*.10);z+=(.012+k*.002)*Math.exp(-(((ax-axis)/(.014+k*.002))**2))*(.5+.5*Math.sin(Math.min(1,y/.37)*Math.PI));z-=.005*Math.exp(-(((ax-axis-.022)/.012)**2));}z+=.012*ga(x,y,-.09,.30,.07,.16)-.005*ga(x,y,0,.22,.015,.22);}return[x,y,z];},100,40);
  for(const s of[-1,1]){
   const eyelid=(u,upper)=>{const m=Math.sin(Math.PI*u);return.971+(upper?.029:-.017)*m-.003*u;};
   surface(this,'li318-eye-volume-'+s,(u,v)=>{const x=s*(.039+.103*u),m=Math.sin(Math.PI*u),lo=eyelid(u,false),hi=eyelid(u,true),y=lo+(hi-lo)*v;return[x,y,face(x,y)+.003+.020*m*Math.sin(Math.PI*v)];},32,14,metal,s<0);
   for(const upper of[true,false])surface(this,'li318-lid-'+s+'-'+upper,(u,v)=>{const x=s*(.039+.103*u),m=Math.sin(Math.PI*u),edge=eyelid(u,upper),y=edge+(upper?1:-1)*v*(upper?.018:.011)*m;return[x,y,face(x,y)+(.004+.006*Math.sin(Math.PI*v))*m*(1-v)];},40,8,metal,upper?s<0:s>0);
   const brow=[];for(let i=0;i<=20;i++){const t=i/20,x=s*(.026+.139*t),y=1.006+.012*Math.sin(Math.PI*t)-.010*t;brow.push([x,y,face(x,y)+.001]);}strip(this,'li318-brow-'+s,brow,.007,.002,'#5c6752');
   surface(this,'li318-ear-'+s,(u,v)=>{const a=u*Math.PI*2,r=v,cy=.916,x=s*(.208+.032*r*Math.cos(a)),y=cy+.060*r*Math.sin(a),z=-.007+.029*r*r+.007*Math.sin(a);return[x,y,z];},40,16,metal,s>0);
   const ear=[];for(let i=0;i<=35;i++){const a=i/35*Math.PI*2;ear.push([s*(.208+.032*Math.cos(a)),.916+.060*Math.sin(a),.029+.007*Math.sin(a)]);}strip(this,'li318-helix-'+s,ear,.005,.004);
   surface(this,'li318-moustache-'+s,(u,v)=>{const x=s*(.005+.145*u),centre=.832-.068*u+.027*u**6,taper=Math.pow(Math.max(0,Math.sin(Math.PI*u)),.65),y=centre+(v-.5)*.040*taper;return[x,y,face(x,y)+.0015+.006*Math.sin(Math.PI*v)*taper];},56,20,'#46543e',s<0);
  }
  for(const side of[-1,1]){
   surface(this,'li318-collar-leaf-'+side,(u,v)=>{const a=Math.PI/2+side*(.035+u*(Math.PI-.035)),fr=Math.max(0,Math.sin(a)),bottom=.476+.012*fr,top=.648-.041*fr+.010*Math.cos(a),y=bottom+(top-bottom)*v,rx=.151+.009*(1-v),rz=.129+.011*(1-v);return[rx*Math.cos(a),y,rz*Math.sin(a)+.004*Math.sin(Math.PI*v)];},60,22,metal,side<0);
   for(const upper of[true,false]){const pts=[];for(let i=0;i<=45;i++){const a=Math.PI/2+side*(.035+i/45*(Math.PI-.035)),fr=Math.max(0,Math.sin(a));pts.push([(upper?.151:.160)*Math.cos(a),upper?.648-.041*fr+.010*Math.cos(a):.476+.012*fr,(upper?.129:.140)*Math.sin(a)]);}strip(this,'li318-collar-welt-'+side+'-'+upper,pts,upper?.007:.006,.004);}
  }
  surface(this,'li318-swept-hair',(u,v)=>{const a=2*Math.PI*u,front=Math.max(0,Math.sin(a)),edge=.99+.183*Math.min(1,front/.60)-.009*Math.cos(a)*front,y=edge+(1.222-edge)*v,r=ring(Math.min(1.22,y)),wave=.002*Math.sin(32*a-12*v)*Math.sin(Math.PI*v);return[(r[0]+.006+wave)*Math.cos(a),y,(r[1]+.005+wave)*Math.sin(a)+r[2]];},112,36,'#526149');
 };
}

/* --- Building1107 Huabiao Dragon Shaft + Closed Cloud + 1111 Standing Collar Hook --- */
{
 const depthDigits='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
 const dragonRaw='00000000000000000000000000000000000000000000000000000000000000001111111110000000000000000001111111112211112211111111111111111111322222111110000000000001122221233334433033330001111222222223333344433322211111000000000234431445556603545550001012233334444444445554443322211100000000124520566777703043455234302233445555556665555443332211110000000001440355566666553012344330122344555556666666555443332222100000000011057877788AA443103354433334455666666666544444332222211000000000113665877898972223333033333344555666655533333332222211100000000001046554557751104412222222333445555555446656665555444332200000000651CB9999AC75689900366555555667788877668888887777665543335600000JLKCB9800DGE09A83002DBA8767778899AAA998999999877776654333570057AKPOEC960009DHE000009ECB987777899AABAAA98888887665544332200000367FLKJMNA0006AEB0003EDDC987666678899A9988999AAA988766555410013AFE50GNSXYXSE000000006HGGEAA98888899AAAAA997778888765544332000015A908FILQTTRM900660003108888765666677887777445556554432211112420001348820EKKIC6044000000AA75433333344555444778899988777655679CB000CDCD0000FMMJGFDA00004EIGDA8777777788887779ABBBBBBA99999AACDGF3069300000000JLNNMLJD800NLHECBAAAAAAABBBAA9999ABBBBBA999AABCEEEDII715000000000DJMNNNMIC00LJGDBA9AAABBBBBAA9988899AA999999ABCDEEDHH41100000000000DJLMLJIG6LIFCA989999AAAAA9887788999888889ABCEFEBC820000002000235608GIJLMJKIDCA98888999988877788999988889ACDEGIJ500000006EEA0004FJIF9FLOQPNJFBBAAAA99999888777889A9887788ACDEGIJF50000004CD90000FKNLBELPUURNJFCBAAAA9999887776678886555567ABCEGJHIID8000100000005DGC70AKPPOLIEBA99988887766557889A98667779BCDFHKKMNOMKF8100000200000555FLNPNJFCBBBAA99988776723445421112245677899ABCCBBA600000056000674017999654554433332211223444421111234555543359AABBA800000551004478530033333332111000001567776543344555542110089CDFGFFD8000300540BC8500034555543322212235677776544544443322200005BEHJKJKIFEB42BC622000000355555443322224678887665555444337A00000009JKNOOOONMJCCDBB40001345566665543333454566554332221100169100000000AIKLMMLLJFB8871014443334444332211123456655433221100123683100000000GLNOOMLJFEC94058875434444333211123455655543221000123HN8950000022008HJKKJHIHFDC89AA8765554433221223345555543211000128KRCB50000122000009CGJKIIIJJGC87877665544322223345555543211000123GI322100025300011010AEHIILMKHEB988776665443333445555443221111221300001000002336500339809GKMLIFC988877776654444333333322110000122222422100000029810333CEA00EHGC976666666655544433333332210000002368ACCDFGGF92003300011EFB3501BA865555555555544433333333221000001257BCDEGIJJJGC3000039FF45340112655555555555554433333322211000000147ACDEFHIIIIHFA71029FEA8DEA0000233444444444443333333222211000000002357DGHIJJIJIIGD8116B9FFC100001233445555444355444444433222110000000000CJMMNOOOPQPLE96ADE833222234556677777667666655544433220000016CB50006HNNQRSTTSQLIC40065333334556778888875555544433221100000001771552000CHLNOOONLIHFB85311112223455666666777777666665544310000000278555000BLOPQPONMLLJFC965444556677788778888899999888877650000000009CA40136DJMNOOOOOLJFC976677889999998811122222333333333334054553000004DD200004788976431111122233333222000011111100111224679899BDEA9300AFGC90000000100000011122222111100011111110000011358ACCCDEHIHHE709HNNF7359600000001112222222221111000000000000001369CFHGGJLMMLMMB4FONE359B900002222333333333322211111111100000000148DGIJKNPQRRPPLIIIKIHDCA31000443444444444433322111111111000000000015DIMPSSSSQPLKORUURNMMMMJJGEA865555554444432233333333211000000000008OTWXWUQLGHRWWXXSRSTUURNJEB9776666666665544433333321000000000026FMRVWWUOJADDGUWWUOPSTTQNIEA87777777788776544332221000000000138EIMNPRSRPKC6006BQRRNIIKMJIEB976666778889876555433322000000000149FIMNNONLJF700CJLPNMKJHA85576555556678999987654333321000000000036BDGGHGFEB43406FMTTHIKI7511343333345567788776654333210000000110124699AA8400009CFOPOHHKKJFD3444333345667899877654433211000001223100000024063679MNUYWGCHJOURIC6543334567889988754332110000000112235DF00003476354EGPUNC86CJQOIC8543334566778876644322100000001121247EG8223600443259KRQI00079JKGA643344556677665543322100000122333348CFLQO4400111037ELGG00008FJGB754344455665555433221100000123346657ACHRRK6440009FFDMLC00007HEB97544445556665554322110000001233456011596MK9540088FFHLLD0003AHFE865444555666655443211000000011233579BB65417BGG10877BFCB30005AEHE964444455666655544321000000001233469AB52000DGG10037JJLKD2015BHFB75433445556666665754432112222334443100000001230010EPQRQJ76DEDLIC976566777788889988654332223222333321121000000000BFGMMLL028BFFDCA776567777788899998654432233222211221134000000000EFGNOTSD99CBBADA665566777788889A9865443222221110000001000017717ACDFFPSRD9818922334555667677888999A9876555544332221100000005CB5DEDILNNMLKE60005456677889999AAABBCCBAA987666544433210012300000113DEIMQQNNMFEA600088888899AAABCCCCDDAA998765554332210233000009EHF50CDHNMMLEEDA40000888778899AABBBBBB88876544432221100023000007FGIF046GJIHG543588200786666677899999A987776444321110000000000000AEHD438GNNJH43378731876655566678999999A9998766543332222230000000186CCACKRRMJ9006997EDB98778889ABBCBBBBAAA99876654333333330000540355CGIIIF001000BDE3EDCA888899AABCCCCBB877766554322221100000000025110BFGEA29B3058FGB87266566677888999986666555443322211000000020660004BC944BEEC36CCA86455556666667777764444443332222111100000230000114899679AB9004565554444445555555555322222221111100000000000000111346676576410224433222223333333333311111111000000000000000000000012333223320011222111111111111111110000000000000000000000000000000000000000000000000000000000000000';
 const dragonSections=dragonRaw.match(/.{64}/g);
 function carvedShaft(radius){
  const g=new G.Geometry(),levels=dragonSections.length,width=dragonSections[0].length;
  const point=(i,j)=>{j=Math.max(0,Math.min(levels-1,j));i=(i+width)%width;const t=j/(levels-1),a=i*Math.PI*2/width-Math.PI,r=1-.06*t+.002*depthDigits.indexOf(dragonSections[j][i])/radius;return[-Math.cos(a)*r,t,Math.sin(a)*r];};
  const points=[],normals=[];
  for(let j=0;j<levels;j++)for(let i=0;i<width;i++){points.push(point(i,j));normals.push(M.norm(M.cross(M.sub(point(i+1,j),point(i-1,j)),M.sub(point(i,j+1),point(i,j-1)))));}
  for(let j=0;j<levels-1;j++)for(let i=0;i<width;i++){const next=(i+1)%width,a=j*width+i,b=j*width+next,c=b+width,d=a+width,uv=[[i/width,j/(levels-1)],[(i+1)/width,j/(levels-1)],[(i+1)/width,(j+1)/(levels-1)],[i/width,(j+1)/(levels-1)]];g.tri(points[a],points[b],points[c],[uv[0],uv[1],uv[2]],[normals[a],normals[b],normals[c]]);g.tri(points[a],points[c],points[d],[uv[0],uv[2],uv[3]],[normals[a],normals[c],normals[d]]);}
  for(let i=0;i<width;i++){const next=(i+1)%width,top=(levels-1)*width;g.tri([0,0,0],points[next],points[i]);g.tri([0,1,0],points[top+i],points[top+next]);}
  return g;
 }
 function closedCloud(source){
  const rear=Math.min(...source.v.filter((_,i)=>i%8===2)),points=[],seen=new Set();
  for(let i=0;i<source.v.length;i+=8)if(source.v[i+2]===rear){const x=source.v[i],y=source.v[i+1],key=x+','+y;if(!seen.has(key)){seen.add(key);points.push([x,y]);}}
  const face=G.polygon(points,0),g=new G.Geometry();g.v=source.v.slice();
  for(let i=0;i<face.v.length;i+=24){const v=[0,8,16].map(j=>[face.v[i+j],face.v[i+j+2],rear]),cross=(v[1][0]-v[0][0])*(v[2][1]-v[0][1])-(v[1][1]-v[0][1])*(v[2][0]-v[0][0]);if(cross>0)[v[1],v[2]]=[v[2],v[1]];g.tri(v[0],v[1],v[2],v.map(p=>[p[0],p[1]]),[[0,0,-1],[0,0,-1],[0,0,-1]]);}
  return g;
 }
 Y.Heritage31.render=function(b,f,...args){
  const pid=f?.properties?.pickId;
  if(pid!==1107&&pid!==1111)return priorH.call(this,b,f,...args);
  const mesh=b.mesh,own=Object.prototype.hasOwnProperty.call(b,'mesh');
  if(pid===1107){
   b.mesh=function(key,geometry,...rest){const[x,y,z,sx,sy,sz]=rest;if(key==='sphereSmooth'&&sx===.081&&sy===.062&&sz===.081)return;if(key==='cyl32_0.94'&&x===0&&y===1.24&&z===0&&sy===5.66){key='northhuabiao1107-dragon-shaft';geometry=this.geo(key,()=>carvedShaft(sx));}if(key==='v9-huabiao-cloud'){key='heritage1107-cloud-closed';geometry=this.geo(key,()=>closedCloud(geometry));}return mesh.call(this,key,geometry,...rest);};
  }else{
   b.mesh=function(key){if(key==='li1111-standing-collar')return;return mesh.apply(this,arguments);};
  }
  try{return priorH.call(this,b,f,...args);}finally{if(own)b.mesh=mesh;else delete b.mesh;}
 };
}

/* --- Building032 Restaurant 323 Candidate --- */
{
 const frame=()=>{const B=Y.Building032;return{local:p=>{const q=B.local([p[0],p[2]]);return[q[0],p[1],q[1]];},world:(u,y,v)=>{const p=B.world(u,v);return[p[0],y,p[1]];}};};
 const layout={minU:0,maxU:9.0,front:-3.8,roof:4.5,opening:[3.20,8.10,.64,3.56],scanOffset:[2.75,1.85],groundEllipsoid:27.1};
 const signSource321={photoSHA256:'58e01d4e1147f884fb82402f5211bcf23a718fe13114c78472a4aa4cf44c22b7',crop:[138,27,414,58],pixelSHA256:'482f5d6bf9fa37ef844241a9c31e48487a2aa294478b882270bc8e99ce8924c8',size:[414,58],arraySize:[1024,512],layer:6,material:54,pixelScale:4.9/344,centreU:9-(345-49)*(4.9/344),centreY:4.225,front:-3.984};
 function sign321(b,fr,emit){
  const S=signSource321,[w,h]=S.size,uv=[0,h/512,w/1024,-h/512],hw=w*S.pixelScale/2,hh=h*S.pixelScale/2,g=new G.Geometry();
  g.quad(fr.world(S.centreU+hw,S.centreY-hh,S.front),fr.world(S.centreU-hw,S.centreY-hh,S.front),fr.world(S.centreU-hw,S.centreY+hh,S.front),fr.world(S.centreU+hw,S.centreY+hh,S.front));emit('native-sign321',g,'#ffffff',54,uv);
 }
 function annex(fr,emit){
  const groups=new Map(),box=(key,c,mat,u,y,v,w,h,d)=>{if(!groups.has(key))groups.set(key,{g:new G.Geometry(),c,mat});const g=groups.get(key).g,mesh=G.box(),origin=fr.world(0,0,0),du=M.sub(fr.world(1,0,0),origin),dv=M.sub(fr.world(0,0,1),origin);for(let i=0;i<mesh.v.length;i+=8){const a=mesh.v;g.vertex(fr.world(u+a[i]*w,y+a[i+1]*h,v+a[i+2]*d),[du[0]*a[i+3]+dv[0]*a[i+5],a[i+4],du[2]*a[i+3]+dv[2]*a[i+5]],a.slice(i+6,i+8));}};
  const q=layout,[left,right,bottom,top]=q.opening,w=right-left,c=(left+right)/2,stone='#c7cbc6',frame='#353c39';
  box('side-walls',stone,24,.12,2.15,-1.9,.24,4.3,3.8);box('side-walls',stone,24,q.maxU-.12,2.15,-1.9,.24,4.3,3.8);
  box('piers',stone,24,left/2,2.15,q.front,left,4.3,.28);box('piers',stone,24,(right+q.maxU)/2,2.15,q.front,q.maxU-right,4.3,.28);
  box('lintel',stone,24,c,(top+4.3)/2,q.front,w,4.3-top,.28);box('roof',stone,24,q.maxU/2,4.34,-1.94,q.maxU+.16,.18,4.04);box('sign-board','#302d2b',24,q.maxU/2,4.225,-3.93,q.maxU-.05,.85,.1);
  for(let i=0;i<4;i++){const h=(i+1)*.16,v=-5.15+i*.34,d=1.5-i*.34;box('steps','#b8bebd',24,c,h/2,v+d/2,w+.6,h,d);box('runner','#b73536',24,c,h+.008,v+.165,w*(2.95/5.5),.016,.33);}
  box('landing','#b8bebd',24,c,.32,-3.5,w+.6,.64,.6);
  const glassV=-3.60;box('glass','#627a78',5,c,(bottom+top)/2,glassV,w-.12,top-bottom-.08,.035);
  for(const x of[left,right,c-w*(.82/5.5),c+w*(.82/5.5)])box('door-frames',frame,29,x,(bottom+top)/2,-3.69,.085,top-bottom,.10);
  for(const y of[bottom,top])box('door-frames',frame,29,c,y,-3.69,w,.085,.10);
  box('door-frames',frame,29,c,(bottom+top)/2,-3.69,.055,top-bottom,.10);
  for(const x of[c-.14,c+.14])box('door-frames','#b8b6aa',29,x,1.82,-3.79,.04,.46,.055);
  if(!groups.has('canopy'))groups.set('canopy',{g:new G.Geometry(),c:'#b5333d',mat:24});
  groups.get('canopy').g.quad(fr.world(left-.16,3.21,-4.72),fr.world(right+.16,3.21,-4.72),fr.world(right+.16,3.72,-3.94),fr.world(left-.16,3.72,-3.94));
  box('canopy','#b5333d',24,c,3.15,-4.72,w+.32,.12,.035);
  for(const[key,r]of groups)emit(key,r.g,r.c,r.mat);
 }
 function split323(poly,axis,value,sign){const inside=[],outside=[],d=v=>sign*(v.q[axis]-value);for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=d(a),db=d(b);(da>=0?inside:outside).push(a);if((da>0&&db<0)||(da<0&&db>0)){const t=da/(da-db),mix=k=>a[k].map((v,j)=>v+(b[k][j]-v)*t),v={q:mix('q'),p:mix('p'),n:mix('n'),uv:mix('uv')};inside.push(v);outside.push(v);}}return{inside,outside};}
 function diff323(poly,box){if([0,1,2].some(i=>Math.max(...poly.map(v=>v.q[i]))<=box.min[i]||Math.min(...poly.map(v=>v.q[i]))>=box.max[i]))return{parts:[poly],changed:false};let rest=poly,parts=[];for(let i=0;i<3;i++)for(const[v,sign]of[[box.min[i],1],[box.max[i],-1]]){const q=split323(rest,i,v,sign);if(q.outside.length>=3)parts.push(q.outside);rest=q.inside;if(rest.length<3)return{parts:[poly],changed:false};}return{parts,changed:true};}
 function cutRecord(r,fr,cuts){
  const v=r.g.v,inv=M.inverse(r.m),triangles=[],g=new G.Geometry();let changed=false;
  for(let i=0;i<v.length;i+=24){let polys=[[]];for(let j=0;j<3;j++){const k=i+j*8,p=M.apply(r.m,[v[k],v[k+1],v[k+2],1]).slice(0,3),n=M.norm([inv[0]*v[k+3]+inv[1]*v[k+4]+inv[2]*v[k+5],inv[4]*v[k+3]+inv[5]*v[k+4]+inv[6]*v[k+5],inv[8]*v[k+3]+inv[9]*v[k+4]+inv[10]*v[k+5]]);polys[0].push({p,n,q:fr.local(p),uv:[v[k+6],v[k+7]]});}
   for(const box of cuts){const next=[];for(const p of polys){const q=diff323(p,box);changed||=q.changed;next.push(...q.parts);}polys=next;}
   triangles.push(...polys);
  }
  if(!changed)return null;
  for(const p of triangles)for(let j=1;j+1<p.length;j++){const t=[p[0],p[j],p[j+1]],a=M.sub(t[1].p,t[0].p),b=M.sub(t[2].p,t[0].p);if(Math.hypot(...M.cross(a,b))<1e-9)continue;for(const vert of t)g.vertex(vert.p,M.norm(vert.n),vert.uv);}
  if(r.g.detailWidth)g.detailWidth=r.g.detailWidth;return g;
 }
 Y.Building032RestaurantCandidate={frame,layout,annex,cutRecord,sign321,signSource321};

 /* --- Combined Architecture30.render hook (869 openings, 105 ramp removal, 032 restaurant) --- */
 function surround869(){const g=new G.Geometry(),bar=(x,y,w,h)=>{const box=G.box(),m=M.transform([x,y,1],[w,h,1],0);for(let i=0;i<box.v.length;i+=8)g.vertex(M.apply(m,[...box.v.slice(i,i+3),1]).slice(0,3),box.v.slice(i+3,i+6),box.v.slice(i+6,i+8));};bar(-.488,0,.024,1.02);bar(.488,0,.024,1.02);bar(0,.498,1,.024);return g;}
 A.render=function(b,f,add){
  const id=f?.properties?.id,pid=f?.properties?.pickId;
  if(id==='way/849765891'){
   const mesh=b.mesh;b.mesh=function(key,g,...args){const result=mesh.call(this,key,g,...args);if(key==='144-south-window-fit'){const u=(this.origin[0]+681.318)*.9937702097-(this.origin[2]+26.015)*.1114485099;if(u>48.8&&u<71.45&&args[1]<15.35){const next=args.slice();next[6]='#e1e0d7';next[7]=24;const k='building869-east-south-window-surround';mesh.call(this,k,this.geo(k,surround869),...next);}}if(key==='144-61a-entry-divider')for(const side of[-1,1]){const next=args.slice();next[0]+=side*.805;mesh.call(this,'building869-north-door-quarter-stile',g,...next);}return result;};
   try{return priorA.call(this,b,f,add);}finally{b.mesh=mesh;}
  }
  if(pid===105){
   const old=b.e.add,own=Object.getOwnPropertyDescriptor(b.e,'add');let removed=0;
   b.e.add=function(k,...rest){if(k==='v30-v9-office-danbi'){removed++;return;}return old.call(this,k,...rest);};
   let result;try{result=priorA.call(this,b,f,add);}finally{if(own)Object.defineProperty(b.e,'add',own);else delete b.e.add;}
   if(removed!==1)throw Error('Office original ramp removal guard '+removed);return result;
  }
  if(id==='way/240832236'&&pid===124){
   const old=b.e.add,ownAdd=Object.getOwnPropertyDescriptor(b.e,'add'),rows=[];
   b.e.add=function(k,g,m,c,p,uv){rows.push({k,g,m,c,p,uv});};
   let result;try{result=priorA.call(this,b,f,add);}finally{if(ownAdd)Object.defineProperty(b.e,'add',ownAdd);else delete b.e.add;}
   const fr=frame(),cuts=[{min:[.24,.64,-.5],max:[layout.maxU-.24,4.3,.5]}];let cutRecords=0,clippedSurvivors=0;const retainedGroups=new Map(),ordered=[];
   for(const[sourceRow,r]of rows.entries()){
    const g=cutRecord(r,fr,cuts);
    if(!g){ordered.push({unchanged:r});continue;}
    cutRecords++;if(!g.v.length)continue;clippedSurvivors++;
    const signature=JSON.stringify([r.c,Array.from(r.p),r.uv?Array.from(r.uv):null,g.detailWidth===undefined?null:g.detailWidth]);
    let group=retainedGroups.get(signature);
    if(!group){const merged=new G.Geometry();if(g.detailWidth!==undefined)merged.detailWidth=g.detailWidth;group={key:'032-restaurant-retained-merged323-'+retainedGroups.size,g:merged,c:r.c,p:r.p,uv:r.uv,sourceRows:[]};retainedGroups.set(signature,group);ordered.push({merged:group});}
    group.g.v.push(...g.v);group.sourceRows.push(sourceRow);
   }
   for(const token of ordered){if(token.unchanged){const r=token.unchanged;old.call(b.e,r.k,r.g,r.m,r.c,r.p,r.uv);}else{const r=token.merged;old.call(b.e,r.key,r.g,M.identity(),r.c,r.p,r.uv);}}
   Y.Building032RestaurantMerge323={clippedSurvivors,groups:retainedGroups.size,sourceRows:[...retainedGroups.values()].map(g=>g.sourceRows)};
   const emit=(key,g,c,mat,uv)=>old.call(b.e,'032-restaurant-candidate-'+key,g,M.identity(),c,[mat,124,0,0],uv);
   annex(fr,emit);sign321(b,fr,emit);
   return{...result,restaurantDoorPlaced:true,restaurantDoorFacing:'north',restaurantDoorRegion:'northwest',restaurantDimensionsProportional:true,dormMainDoorVerified:false,restaurantCutRecords:cutRecords};
  }
  return priorA.call(this,b,f,add);
 };
}
})(YY);
