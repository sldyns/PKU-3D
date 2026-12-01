/* Qiu Gymnasium north square. The university records forty steps. The two
 * flights, switchback beside them and entrance terrace can be registered in
 * May 2017, August 2020 and September 2023 imagery and the oblique flight.
 * The depth of the door recess, tread dimensions and heights are photo fits. */
(function(Y){'use strict';
const west=[413.704,441.354],east=[459.060,439.300];
const width=Math.hypot(east[0]-west[0],east[1]-west[1]);
const ux=(east[0]-west[0])/width,uz=(east[1]-west[1])/width;
const toe=[(west[0]+east[0])/2,(west[1]+east[1])/2],angle=Math.atan2(-uz,ux);
const base=-.28,rise=.16,tread=.4,mid=1.35,top=40*rise,depth=40*tread+mid,door=26.35;
const prefix='v30-qiu36-',clipped='v30-clipped-40-qiu-#beb9ad|10|0';
const shared=new Set(['v30-box','v30-cyl8_1','v30-plane']);
function point(across,along){return [toe[0]+ux*across-uz*along,toe[1]+uz*across+ux*along];}
// The end of the public walk is on the level terrace, in front of the glass.
function landingOn(points){
 if(points.length!==2)return null;
 const station=p=>-(p[0]-toe[0])*uz+(p[1]-toe[1])*ux;
 const [a,b]=points.map(station),stop=door-1.35;
 if(Math.min(a,b)>=stop||Math.max(a,b)<=door)return null;
 const f=(stop-a)/(b-a);
 return {from:a<b?0:1,p:points[0].map((v,i)=>v+f*(points[1][i]-v))};
}
function frame(across,along,y,w,h,d){
 const [x,z]=point(across,along);return Y.M.transform([x,y,z],[w,h,d],angle);
}
function approach(aspect=1.5){
 const p=point(0,aspect<1?-12:-8),aim=point(0,door);
 return {p,q:aim,yaw:Math.atan2(aim[0]-p[0],p[1]-aim[1]),pitch:aspect<1?.175:.20};
}
function handles(key){return key.startsWith(prefix)||key===clipped||shared.has(key);}
function sharedPart(key,row,i){
 if(row[i+21]!==40)return null;
 if(key==='v30-plane'&&row[i+20]===8)return 'face';
 const tier=row[i+23];
 if(key==='v30-cyl8_1'&&Math.abs(tier-1.2)<.00001)return 'face';
 if((key==='v30-box'||key==='v30-cyl8_1')&&tier===1)return 'rail';
 return null;
}
// Original north stair axis and adaptation scales from the source landing and
// successive step matrices, before the legacy footprint clip split the bucket.
const oldToe=[430.55869,469.30011],oldFace=[431.11862,481.26999];
const oldX=.9989083,oldZ=-.0467147;
function alignment(face){
 const src=face?oldFace:oldToe,dest=face?point(0,door):toe;
 const lateral=width/47.43367,forward=face?1:.4/.2649718;
 const transform=(x,z)=>{
  const a=(x*oldX+z*oldZ)*lateral,b=(-x*oldZ+z*oldX)*forward;
  return [a*ux-b*uz,a*uz+b*ux];
 };
 const ex=transform(1,0),ez=transform(0,1),p=transform(...src);
 return new Float32Array([ex[0],0,ex[1],0,0,1,0,0,ez[0],0,ez[1],0,dest[0]-p[0],base,dest[1]-p[1],1]);
}
const railMatrix=alignment(false),faceMatrix=alignment(true);
// The photographed north canopy is narrower than the upper curtain wall.
// The inherited 61-unit canopy spans a 60-unit stair. Adjust its span and
// the original spacing before fitting the photographed cantilevers.
// The two rear corners align with bays 4 and 20 of the 24 upper lights.
const canopyWidth=46*16/24,canopyScale=canopyWidth/(width*61/60);
function fitCanopy(key,rows,i,matrix){
 if(key===prefix+'canopy-glass'||key===prefix+'canopy-crossbar'){
  matrix[0]*=canopyScale;
  matrix[2]*=canopyScale;
 }else if(key===prefix+'canopy-rib'||(key==='v30-cyl8_1'&&rows[i+20]===37&&sharedPart(key,rows,i)==='face')){
  const across=(matrix[12]-toe[0])*ux+(matrix[14]-toe[1])*uz;
  const shift=across*(canopyScale-1);
  matrix[12]+=ux*shift;
  matrix[14]+=uz*shift;
 }
}
function entryFrame(across,offset,y,w,h,d){return frame(across,door+offset,base+y,w,h,d);}
function compact(values,stride,omit){
 const kept=new Float32Array(values.length-omit.length*stride);let start=0,to=0;
 for(const end of [...omit,values.length/stride]){
  kept.set(values.subarray(start*stride,end*stride),to*stride);to+=end-start;start=end+1;
 }
 return kept;
}
function stepCentre(number){return (number-.5)*tread+(number>20?mid:0);}
// The original adapter packed the first nine steps into a footprint-clipped
// material mesh. Reuse their stone and UVs while restoring the photographed
// full width of the approach in its registered position outside that footprint.
function lowerFlight(){
 const box=Y.Geo.box().v,g=new Y.Geo.Geometry();
 for(let n=1;n<=9;n++){
  const h=n*rise;
  for(let i=0;i<box.length;i+=8)g.v.push(box[i]*width,(box[i+1]+.5)*h,stepCentre(n)+box[i+2]*(tread+.02),...box.slice(i+3,i+8));
 }
 return g;
}
function fit(key,source,geometry,prior){
 if(!handles(key))return null;
 const rows=prior?.data||source,facade=Y.QiuNorthFacade,omit=[];
 let data,mesh=facade?.louverGeometry(key)||geometry;
 if(key===prefix+'canopy-rib'&&facade)mesh=facade.girder();
 for(let i=0;i<rows.length;i+=28){
  if(rows[i+21]!==40)continue;
  const part=shared.has(key)?sharedPart(key,rows,i):'face';
  if(!part)continue;
  if(!data)data=new Float32Array(rows);
  let matrix;
  if(key===clipped){mesh=lowerFlight();matrix=frame(0,0,base,1,1,1);}
  else if(key===prefix+'front-stair'){
   const n=Math.round(rows[i+5]/rise),h=n*rise;
   matrix=frame(0,stepCentre(n),base+h/2,width,h,tread+.02);
  }else if(key===prefix+'mid-landing'){
   matrix=frame(0,20*tread+mid/2,base+top/4,width,top/2,mid+.015);
  }else if(key===prefix+'top-landing'){
   const back=door+.24;
   matrix=frame(0,(back+depth)/2,base+top/2,width,top,back-depth+.02);
  }else{
   matrix=Y.M.multiply(part==='rail'?railMatrix:faceMatrix,rows.subarray(i,i+16));
   if(part==='face'){
    fitCanopy(key,rows,i,matrix);
    const across=(matrix[12]-toe[0])*ux+(matrix[14]-toe[1])*uz;
    if(facade&&!facade.fitEntrance(key,data,i,matrix,across,entryFrame))omit.push(i/28);
   }
  }
  data.set(matrix,i);
 }
 if(!data)return prior||null;
 const spatial=prior?.spatial?new Float32Array(prior.spatial):Y.Visibility.prepare(data,mesh);
 if(prior?.spatial)for(let i=0;i<data.length;i+=28){
  if(data[i+21]===40&&sharedPart(key,data,i))spatial.set(Y.Visibility.prepare(data.subarray(i,i+28),mesh),i/28*5);
 }
 if(omit.length){data=compact(data,28,omit);return {geometry:mesh,data,count:data.length/28,spatial:compact(spatial,5,omit)};}
 return {geometry:mesh,data,count:data.length/28,spatial};
}
function collisionPart(key,rows,i){
 if(rows[i+21]!==40)return null;
 if(key===clipped||key===prefix+'front-stair'||key===prefix+'mid-landing'||key===prefix+'top-landing')return 'stair';
 if(key===prefix+'entry-glazing'||key===prefix+'entry-surround'||key==='qiu-north-return'||sharedPart(key,rows,i)==='rail')return 'wall';
 return null;
}
// The unobscured December 2023 north elevation shows staggered brown-grey
// granite fronts, a small dark recess and a worn bevel at each tread edge.
// These millimetre-to-centimetre profiles and joint widths are visual fits.
function emitStoneFronts(engine){
 const colours=['#a5988e','#ada298','#b8aea4','#b1a298','#beb4a8'];
 const groups=colours.map(()=>new Y.Geo.Geometry()),joint=.013;
 let seed=40;
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
 for(let n=1;n<=40;n++){
  const y=n*rise,z=stepCentre(n)-(tread+.02)/2;
  // Tops retain the support height of the full stone beds. Only the shallow
  // nose projects in front of them. The original stone remains in the joints.
  const profile=[[y-rise+.007,z-.008],[y-.042,z-.008],[y-.031,z-.026],[y,z]];
  let start=-width/2,first=true;
  while(start<width/2-.01){
   const block=first?.55+random()*.84:1.04+random()*.76;
   let end=Math.min(width/2,start+block);
   if(width/2-end<.35)end=width/2;
   const left=start+joint/2,right=end-joint/2,g=groups[Math.floor(random()*groups.length)];
   for(let i=1;i<profile.length;i++){
    const [bottom,front]=profile[i-1],[upper,back]=profile[i];
    g.quad([left,bottom,front],[left,upper,back],[right,upper,back],[right,bottom,front]);
   }
   start=end;first=false;
  }
 }
 const m=frame(0,0,base,1,1,1);
 for(let i=0;i<groups.length;i++)engine.add('qiu-north-granite-front-'+i,groups[i],m,colours[i],[10,40,0,.1]);
}
function emit(engine){
 emitStoneFronts(engine);
 const cube=Y.Geo.box();
 const add=(key,u,s,y,w,h,d,c,mat)=>engine.add(key,cube,frame(u,s,base+y,w,h,d),c,[mat,40,0,.8]);
 // The new exterior entrance joins the inherited opaque hall under the north
 // roof. Connect the returns and close the rear of the glass doors.
 const back=43,front=door+.80;
 add('qiu-north-return',0,(front+back)/2,9.65,49,19.30,back-front,'#b9bfbb',24);
 Y.QiuNorthFacade.upperGlass(add,door);
 Y.QiuNorthFacade.lowerGlass(add,door);
}
Y.QiuNorthSteps={approach,point,landingOn,handles,fit,emit,collisionPart,westFrame:()=>frame(-width/2,0,base,1,1,1)};
})(YY);
