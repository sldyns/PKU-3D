/* East portico of Shaoyuan 7. The frontal completion photograph separates the
   southern opening from the plaque screen. The oblique view shows the return
   grille and the curved driveway reaching the sheltered glass entrance. */
(function(Y){
'use strict';
const M=Y.M,G=Y.Geo,prefix='shaoyuan125-south-',level=.475,outer=-17,inner=-8,segments=12;
const frame=M.transform([-320.2,0,324],[1,1,1],Math.PI/2);
const world=([x,z])=>[-320.2+z,324-x];
const screen='shaoyuan125-entry164-',fret='shaoyuan7-125-fretwork';
const screenKeys=new Set([fret,screen+'stone-screen',screen+'screen-grille']);
// Coordinates on the screen plane, fitted between the two inherited outer
// columns (16 m between axes). The very fine iron pattern uses its old mesh.
const piers=[[-1.29,-.71],[.20,1.20],[2.19,3.60],[4.26,5.48]];
const gaps=piers.slice(1).map((p,i)=>[piers[i][1],p[0]]);
const limits=[[-8,-2.18],[-6.85,-1.30],[-4.12,.87],[-2.82,1.76],[-1.29,1.76]];
function addBox(mesh,x,y,z,w,h,d){
 const g=G.box();for(let i=0;i<g.v.length;i+=8)mesh.v.push(x+g.v[i]*w,y+g.v[i+1]*h,z+g.v[i+2]*d,...g.v.slice(i+3,i+8));
}
function face(g,a,b,c,d){
 if(M.cross(M.sub(b,a),M.sub(c,a))[1]<0)g.quad(d,c,b,a);else g.quad(a,b,c,d);
}
function lane(t){
 const x=outer+(inner-outer)*t,bend=(1-t)*(1-t);
 return [x,-2.18+3.68*bend,1.12+4.38*bend];
}
function ring(){
 const low=[],high=[];
 for(let j=0;j<=segments;j++){const [x,a,b]=lane(j/segments);low.push([x,a]);high.push([x,b]);}
 return [...limits,[-1.29,3.41],[3.89,3.41],[3.89,1.73],[9.9,1.73],[9.9,6.5],[8.5,6.5],[8.5,5.52],[-8.5,5.52],[-8.5,3.41],[-8,3.41],
  ...high.reverse(),...low];
}
function fitRow(key,r,i){
 if(key!=='box'||r[i+21]!==125||r[i+20]!==24||Math.abs(r[i+5]-4.6)>.001||Math.abs(r[i+12]+317.1)>.001)return false;
 const u=324-r[i+14];
 if(Math.abs(u+3.6)<.001){r[i+12]=-319.08;r[i+14]=332;return true;}
 if(Math.abs(u-3.6)<.001){r[i+14]=325;return true;}
 return false;
}
function fit(key,rows,geometry){
 if(!screenKeys.has(key))return null;
 let g=geometry,data=rows;
 if(key===fret){
  data=new Float32Array(rows);
  for(let i=0;i<data.length;i+=28){
   const u=324-data[i+14];
   if(data[i+21]!==125||Math.abs(Math.abs(u)-5.8)>.001)throw Error('Review the Shaoyuan grille source');
   const m=u<0?M.transform([-8,0,2.11],[1.98/3.82,1,1],Math.PI/2):
    M.transform([(5.48+7.71)/2,0,3.05],[(7.71-5.48)/3.82,1,1]);
   data.set(M.multiply(frame,m),i);
  }
 }else if(key===screen+'stone-screen'){
  g=new G.Geometry();
  for(const [a,b] of piers.slice(1))addBox(g,(a+b)/2,2.30,3.10,b-a,4.6,.65);
 }else{
  // The source mesh comprises three narrow iron strips, with identical local
  // pattern coordinates in each strip. Expand the original indexed mesh first.
  const v=new Float32Array(geometry.v),left=-3.31,period=6.62/3,slot=.52;
  for(let i=0;i<v.length;i+=8){
   const index=Math.min(2,Math.max(0,Math.floor((v[i]-left+.0001)/period)));
   const [a,b]=gaps[index],f=(v[i]-left-index*period)/slot;
   v[i]=a+(b-a)*f;
  }
  g={...geometry,v};
 }
 return {geometry:g,data,count:data.length/28,spatial:Y.Visibility.prepare(data,g)};
}
function emit(engine){
 const floor=new G.Geometry(),doors=new G.Geometry(),glass=new G.Geometry(),back=new G.Geometry(),ramp=new G.Geometry();
 for(let j=1;j<limits.length;j++){
  const [a,z]=limits[j-1],[b,w]=limits[j];face(floor,[a,level,z],[b,level,w],[b,level,3.41],[a,level,3.41]);
 }
 // On the recessed, south-facing diagonal of the mapped front the entrance
 // glazing clears the existing facade and meets the same top stone as the steps.
 const rear=[[-7.64,-1.80],[-6.85,-1.10],[-4.12,.90],[-2.82,1.80],[-1.30,1.80]];
 for(let j=1;j<rear.length;j++){
  const [x0,z0]=rear[j-1],[x1,z1]=rear[j],count=j===2?3:2;
  const p=(t,y,off)=>[x0+(x1-x0)*t,y,z0+(z1-z0)*t+off];
  back.quad(p(0,level,-.04),p(1,level,-.04),p(1,4.60,-.04),p(0,4.60,-.04));
  glass.quad(p(0,level+.07,.015),p(1,level+.07,.015),p(1,3.83,.015),p(0,3.83,.015));
  for(let k=0;k<=count;k++){
   const [x,y,z]=p(k/count,(level+3.95)/2,.045);addBox(doors,x,y,z,.085,3.95-level,.105);
  }
  for(const [a,b] of [[level,level+.085],[2.08,2.15],[3.79,4.58]]){
   doors.quad(p(0,a,.09),p(1,a,.09),p(1,b,.09),p(0,b,.09));
  }
 }
 for(let j=0;j<segments;j++){
  const t=j/segments,v=(j+1)/segments,[a,lo,hi]=lane(t),[b,p,q]=lane(v);
  face(ramp,[a,level*t,lo],[a,level*t,hi],[b,level*v,q],[b,level*v,p]);
  for(const [side,next] of [[lo,p],[hi,q]]){
   ramp.quad([a,level*t,side],[b,level*v,next],[b,-.08,next],[a,-.08,side]);
  }
 }
 const add=(part,g,color,mat)=>engine.add(prefix+part,g,frame,color,[mat,125,0,.7]);
 add('landing',floor,'#c5c4b9',10);add('ramp',ramp,'#c1c3b9',10);add('glass',glass,'#465953',28);
 add('frames',doors,'#624b40',29);add('return',back,'#393b33',24);
 // The short L-shaped part of the photographed lower forecourt joins the
 // existing paving at x=-11. Its boundaries exclude the rising ramp.
 const approach=new G.Geometry(),p=(x,z)=>{const q=world([x,z]);return [q[0],.04,q[1]];};
 for(const [a,b,z,w] of [[-18.25,outer,1.5,7],[outer,-11,5.5,7]]){
  face(approach,p(a,z),p(a,w),p(b,w),p(b,z));
 }
 engine.add('site-walk-shaoyuan-south-mouth',approach,M.identity(),'#c1bfb6',[55,125,0,.7]);
}
function fitRamp(key,g,row,height,anchor){
 if(key!==prefix+'ramp')return null;
 const v=new Float32Array(g.v);
 for(let i=0;i<v.length;i+=24){
  for(let j=i;j<i+24;j+=8){
   const t=M.clamp((v[j]-outer)/(inner-outer),0,1),p=world([v[j],v[j+2]]),bed=height(...p)+.04-anchor;
   v[j+1]+=v[j+1]<-.01?bed:(1-t)*bed;
  }
  const edge=j=>[v[i+j]-v[i],v[i+j+1]-v[i+1],v[i+j+2]-v[i+2]];
  const n=M.norm(M.cross(edge(8),edge(16)));
  for(let j=i;j<i+24;j+=8)v.set(n,j+3);
 }
 return {...g,v};
}
function collision(key){
 if(key===prefix+'ramp'||key===prefix+'landing')return 'solid';
 if([prefix+'return',prefix+'glass',prefix+'frames'].includes(key))return 'wall';
 return null;
}
Y.ShaoyuanEastPortico={screenKeys,fit,fitRow,emit,fitRamp,collision,ring,world,rampKey:prefix+'ramp',
 approach:{p:world([-9.65,11.05]),q:world([-5.65,1.00]),pitch:.045}};
})(YY);
