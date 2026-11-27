/* Visible edge fit to the archived PKU photograph ds.jpg (1268x714).
 * Photo-plane alignment is not camera calibration or a measured 3D survey.
 * Back depth and sheet thickness remain fitted; no unseen decoration. */
(function(Y){'use strict';const P=Y.Builder.prototype,prior=P.democracyScience33,G=Y.Geo;
 const SCALE=(2.57-.26)/(560-116),anchor=[650,116],sphereX=(675-anchor[0])*SCALE;
 // Pixel positions follow the visible sheet edges. Long stem, folded crown,
 // inner return, broad lower sweep and sphere support are separately sampled.
 const Dleft=[[500,560],[483,474],[469,390],[463,313],[474,252],[497,218],[531,208],[566,234],[609,271],[648,306],[670,322],[630,326],[625,370],[602,414],[567,447],[525,529],[500,560]];
 const Dright=[[557,557],[550,471],[535,402],[526,347],[527,293],[533,258],[545,239],[574,259],[613,303],[646,331],[655,334],[610,326],[606,365],[587,399],[546,422],[543,529],[557,557]];
 const Sleft=[[663,158],[680,206],[691,259],[696,311],[689,351],[665,385],[627,407],[577,432],[596,476],[644,517],[697,547],[750,558],[798,550],[842,533]];
 const Sright=[[697,157],[722,203],[751,254],[774,307],[790,354],[795,400],[778,445],[752,472],[745,491],[758,513],[784,526],[810,528],[826,523],[837,524]];
 // The crease between the broad face and the returning right-hand face of S
 // is visible from below the ball down to the lower turn in the archive photo.
 const Sfold=[[662,156],[685,203],[706,254],[724,306],[739,356],[741,395],[729,425],[727,447],[743,486],[759,514],[785,530],[809,535],[827,529],[840,528]];
 function curve(points,t){const s=t*(points.length-1),i=Math.min(points.length-2,Math.floor(s)),u=s-i,p=[-1,0,1,2].map(k=>points[Math.max(0,Math.min(points.length-1,i+k))]);return[0,1].map(k=>.5*(2*p[1][k]+(-p[0][k]+p[2][k])*u+(2*p[0][k]-5*p[1][k]+4*p[2][k]-p[3][k])*u*u+(-p[0][k]+3*p[1][k]-3*p[2][k]+p[3][k])*u*u*u));}
 function band(a,b,kind){const g=new G.Geometry(),N=160,W=12,depth=.025;
  const at=(i,j,back=false)=>{const t=i/N,u=j/W,p=curve(a,t),q=curve(b,t),x=p[0]+(q[0]-p[0])*u,y=p[1]+(q[1]-p[1])*u;
   // Small depth relief only; photograph supports XY shape, not hidden depth.
   if(kind==='d')return[(x-anchor[0])*SCALE,2.57+(anchor[1]-y)*SCALE,-.13+.10*Math.sin(Math.PI*t)-(back?depth:0)];
   // Keep a real edge at the change in reflection. Its photo-plane position
   // is constrained; the depth of the sheet's return remains an estimate.
   const fold=curve(Sfold,t),left=j<=8,fraction=left?j/8:(j-8)/4;
   const edge=left?p:fold,end=left?fold:q;
   const wave=Math.sin(Math.PI*t),lift=.24*wave,front=.04+.13*Math.sin(t*Math.PI*2);
   const z=left?front+lift*fraction:front+lift*(1-fraction)-.10*wave*fraction;
   const X=edge[0]+(end[0]-edge[0])*fraction,Y=edge[1]+(end[1]-edge[1])*fraction;
   return[(X-anchor[0])*SCALE,2.57+(anchor[1]-Y)*SCALE,z-(back?depth:0)];};
  for(let i=0;i<N;i++)for(let j=0;j<W;j++){g.quad(at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j));g.quad(at(i,j,true),at(i+1,j,true),at(i+1,j+1,true),at(i,j+1,true));}
  for(let i=0;i<N;i++){g.quad(at(i,0),at(i+1,0),at(i+1,0,true),at(i,0,true));g.quad(at(i,W),at(i,W,true),at(i+1,W,true),at(i+1,W));}
  if(kind==='s'){
   for(let j=0;j<W;j++){
    g.quad(at(0,j),at(0,j,true),at(0,j+1,true),at(0,j+1));
    g.quad(at(N,j),at(N,j+1),at(N,j+1,true),at(N,j,true));
   }
   // The photograph shows metal below the S sweep, extending to the base
   // next to the D foot. Follow the existing sheet edge to keep that seam shut.
   const foot=[(551-anchor[0])*SCALE,.26,-.12],rear=[foot[0],foot[1],foot[2]-depth];
   const from=N*7/13,to=N*11/13,stations=[from];
   for(let i=Math.ceil(from);i<to;i++)stations.push(i);
   stations.push(to);
   for(let i=1;i<stations.length;i++){
    const a=stations[i-1],b=stations[i];
    g.tri(foot,at(a,0),at(b,0));g.tri(rear,at(b,0,true),at(a,0,true));
   }
   const neck=[(554-anchor[0])*SCALE,2.57+(anchor[1]-420)*SCALE,-.13];
   const neckBack=[neck[0],neck[1],neck[2]-depth];
   g.tri(foot,neck,at(from,0));g.tri(rear,at(from,0,true),neckBack);
   g.quad(neck,neckBack,at(from,0,true),at(from,0));
   g.quad(foot,rear,neckBack,neck);
   g.quad(foot,at(to,0),at(to,0,true),rear);
  }
  return g;
 }
 P.democracyScience33=function(...args){if(this.id!==1113)return prior.apply(this,args);
  // Same original base, sphere tessellation, material and total height.
  this.cyl(0,0,0,1.18,.26,'#bcb9aa',8,1,10);
  for(const [kind,a,b]of[['d',Dleft,Dright],['s',Sleft,Sright]]){const key='ds1113-photo-'+kind;this.mesh(key,this.geo(key,()=>band(a,b,kind)),0,0,0,1,1,1,'#a5aea9',29);}
  this.sphere(sphereX,2.57,0,.29,.29,.29,'#8c8e79',29,0,true);
 };
 Y.Sculpture1113Fit={scale:SCALE,anchor,Dleft,Dright,Sleft,Sright,Sfold,curve};
})(YY);
