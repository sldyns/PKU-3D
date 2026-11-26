/* College photographs of the reopened Old Biology Building show three stone
 * risers and two inclined stone strips on the axes of the inner porch piers.
 * Horizontal dimensions fit the retained portico, not a construction survey. */
(function(Y){'use strict';
const porch='058-south-porch-provisional-',boxes=porch+'box',west=porch+'west-along-wall-ramp';
const doors='058-main-058-face-2-058-window-0-058-photo-entrance-infill-box';
const prefix='old-biology-entry-',sourceKeys=new Set([boxes,west]);
const angle=Math.atan2(3.620,92.808),cs=Math.cos(angle),sn=Math.sin(angle);
const origin=[96.25+45.7*cs+19.05*sn,65.788-45.7*sn+19.05*cs];
const back=4,toe=5.47,top=.68,grade=.08,half=7.87,inner=2.76,strip=.91;
const rise=(top-grade)/3,going=(toe-back)/3;
function point(x,z){return [origin[0]+cs*x+sn*z,origin[1]-sn*x+cs*z];}
// Only the near 2.50 m of the transverse dark forecourt is recovered by
// the college photograph. The photograph continues beyond its bottom edge.
const apronDepth=2.50,outer=toe+apronDepth;
const apronRing=[point(-half,toe),point(half,toe),point(half,outer),point(-half,outer)];
const bed=.026,road=.12;
function pathMouth(s){
 // Intersect the two unchanged edges of the mapped path with the transverse
 // apron edge. Only its last 1.4 m is graded down to the photographed paving.
 const a=[144.802,107.359],b=[143.905,83.143];
 const du=(b[0]-a[0])*cs-(b[1]-a[1])*sn,ds=(b[0]-a[0])*sn+(b[1]-a[1])*cs;
 const x0=(a[0]-origin[0])*cs-(a[1]-origin[1])*sn;
 const s0=(a[0]-origin[0])*sn+(a[1]-origin[1])*cs;
 const x=x0+(s-s0)*du/ds,hwidth=Math.hypot(du,ds)/Math.abs(ds);
 return [point(x-hwidth,s),point(x+hwidth,s)];
}
const nearMouth=pathMouth(outer),farMouth=pathMouth(outer+1.4);
const mouthRing=[nearMouth[0],nearMouth[1],farMouth[1],farMouth[0]],rings=[apronRing,mouthRing],corners=rings.flat();
const apronCut={cutPolygons:rings,bounds:[0,1].map(i=>Math.min(...corners.map(p=>p[i])))
 .concat([0,1].map(i=>Math.max(...corners.map(p=>p[i]))))};
function paved(ring,near,far){
 const v=ring.map(([x,z],i)=>[x,i<2?near:far,z]);
 return new Y.Geo.Geometry().quad(v[0],v[3],v[2],v[1]);
}
function solid(g,x0,x1,z0,z1,h0,h1,bottom){
 const a=[x0,h0,z0],b=[x1,h0,z0],c=[x1,h1,z1],d=[x0,h1,z1];
 const e=[x0,bottom,z0],f=[x1,bottom,z0],h=[x1,bottom,z1],i=[x0,bottom,z1];
 g.quad(a,d,c,b);g.quad(e,f,h,i);g.quad(a,b,f,e);g.quad(b,c,h,f);g.quad(c,d,i,h);g.quad(d,a,e,i);
}
function westSlope(){
 // Local x runs uphill. The original ramp's top was wound downward. Retain
 // its four existing corners, outward side faces and the two rail positions.
 const g=new Y.Geo.Geometry(),coords=[[-16.2,.03],[-8.05,.68]];
 const [[x,l],[y,h]]=coords,a=[x,l,1],b=[y,h,1],c=[y,h,2.7],d=[x,l,2.7];
 const e=[x,0,1],f=[y,0,1],i=[y,0,2.7],j=[x,0,2.7];
 g.quad(a,d,c,b);g.quad(e,f,i,j);g.quad(a,b,f,e);g.quad(b,c,i,f);g.quad(c,d,j,i);g.quad(d,a,e,j);
 return g;
}
function fit(key,source,geometry){
 if(!sourceKeys.has(key))return null;
 if(key===west){
  if(source.length!==28||source[21]!==188)return null;
  const mesh=westSlope();return {geometry:mesh,data:source,count:1,spatial:Y.Visibility.prepare(source,mesh)};
 }
 const kept=[];let removed=0;
 for(let i=0;i<source.length;i+=28){
  const width=Math.hypot(source[i],source[i+2]),depth=Math.hypot(source[i+8],source[i+10]);
  const level=source[i+5]/.17,n=Math.round(level);
  if(source[i+21]===188&&source[i+20]===24&&Math.abs(width-15.74)<.001&&Math.abs(depth-.38)<.001&&n>=1&&n<=4&&Math.abs(level-n)<.001){removed++;continue;}
  kept.push(...source.subarray(i,i+28));
 }
 if(!removed)return null;
 if(removed!==4)throw Error('Review old biology south tread dimensions');
 const data=Float32Array.from(kept);
 return {geometry,data,count:data.length/28,spatial:Y.Visibility.prepare(data,geometry)};
}
function emit(engine){
 const granite=new Y.Geo.Geometry(),slips=new Y.Geo.Geometry();
 for(const [lo,hi] of [[-half,-inner-strip/2],[-inner+strip/2,inner-strip/2],[inner+strip/2,half]]){
  for(let i=0;i<3;i++)solid(granite,lo,hi,back+i*going,back+(i+1)*going,top-i*rise,top-i*rise,0);
 }
 for(const x of [-inner,inner])solid(slips,x-strip/2,x+strip/2,back,toe,top,grade,0);
 const m=Y.M.transform([origin[0],0,origin[1]],[1,1,1],angle);
 engine.add(prefix+'treads',granite,m,'#a5a7a2',[10,188,0,.65]);
 engine.add(prefix+'inclined-stone',slips,m,'#c9c9bf',[10,188,0,.65]);
 engine.add('site-walk-old-biology-forecourt',paved(apronRing,bed,bed),Y.M.identity(),'#76736e',[15,188,0,.65]);
 engine.add('site-walk-old-biology-path-mouth',paved(mouthRing,bed,road),Y.M.identity(),'#cbc7b7',[7,0,0,0]);
}
// The mapped south spur crosses the central treads. Intersect both edges of
// its 1.8 m ribbon with the actual riser planes so even the oblique corners
// follow the noses. The later terrain pass supplies the common ground datum.
function routeRibbon(start,end){
 const g=new Y.Geo.Geometry(),dx=end[0]-start[0],dz=end[1]-start[1],len=Math.hypot(dx,dz);
 if(!len)return g;
 const edges=[.9,-.9].map(w=>[start[0]-dz*w/len,start[1]+dx*w/len]);
 const depth=p=>(p[0]-origin[0])*sn+(p[1]-origin[1])*cs;
 const axial=dx*sn+dz*cs;
 if(axial>=0)return Y.Geo.ribbon([start,end],1.8,.32);
 function section(at,y){
  return edges.map(p=>{
   const t=Math.max(0,Math.min(1,(at-depth(p))/axial));
   return [p[0]+t*dx,.32+y,p[1]+t*dz];
  });
 }
 function join(a,b){g.quad(a[0],b[0],b[1],a[1]);}
 let prev=section(Infinity,0),offset=0;
 for(let n=0;n<3;n++){
  const at=toe-n*going,lower=section(at,offset);
  join(prev,lower);
  offset=(n+1)*rise;prev=section(at,offset);join(lower,prev);
 }
 join(prev,section(-Infinity,offset));
 return g;
}
function handles(key){return sourceKeys.has(key)||key===porch+'cyl8_1'||key===doors||key.startsWith(prefix);}
function collisionPart(key,r,i){
 if(r[i+21]!==188)return null;
 if(key===west||key.startsWith(prefix))return 'stair';
 if(key===porch+'cyl8_1')return 'wall';
 if(key===doors)return r[i+5]<.08?'stair':'wall';
 if(key!==boxes)return null;
 const h=r[i+5],w=Math.hypot(r[i],r[i+2]);
 if(Math.abs(h-.68)<.001&&(Math.abs(w-16.1)<.001||Math.abs(w-.2)<.001))return 'stair';
 if(r[i+20]===9||Math.abs(w-.98)<.001&&h>3)return 'wall';
 return null;
}
Y.OldBiologyEntry={sourceKeys,fit,emit,handles,collisionPart,point,routeRibbon,apronCut};
})(YY);
