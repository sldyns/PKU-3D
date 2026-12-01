/* North entrance, December 2023. The end gaps between the eight louver bays
 * expose the stone surround. The curtain below has 24 glazed lights above
 * three darker courses, with two pale lights left at either end. */
(function(Y){'use strict';
const width=46,light=width/24,landing=6.4,doorHeight=2.30,opening=15.25*light;
let louverBays,canopyGirder;
function louverGeometry(key){
 if(key!=='v30-qiu36-front-louver'&&key!=='v30-qiu36-louver-shadow')return null;
 if(louverBays)return louverBays;
 const count=8,gapFraction=.12,pitch=1/(count-gapFraction),width=pitch*(1-gapFraction);
 const cube=Y.Geo.box().v,g=new Y.Geo.Geometry();
 for(let bay=0;bay<count;bay++){
  const left=-.5+bay*pitch;
  for(let i=0;i<cube.length;i+=8){
   g.v.push(left+(cube[i]+.5)*width,...cube.slice(i+1,i+8));
  }
 }
 louverBays=g;
 return g;
}
function upperGlass(add,door){
 const glass='qiu-north-upper-glass',joints='qiu-north-glazing-joints';
 const bottom=11.26,height=4.74,central=20*light;
 const darkHeight=height*.59,head=bottom+height,division=bottom+darkHeight;
 const pane=(x,y,w,h,colour)=>add(glass,x,door-.01,y,w,h,.14,colour,28);
 const bar=(x,y,w,h,depth,front,colour)=>add(joints,x,door-front,y,w,h,depth,colour,37);
 // Four abutting opaque glass fills partition exactly the original envelope.
 pane(0,(division+head)/2,width,head-division,'#718993');
 pane(0,bottom+darkHeight/2,central,darkHeight,'#445d66');
 for(const side of [-1,1])pane(side*(width/2-light),bottom+darkHeight/2,2*light,darkHeight,'#87928e');
 for(let i=1;i<24;i++)bar(-width/2+i*light,bottom+height/2,.047,height,.07,.10,'#797f7e');
 // The side lights have flush joints. Only the central bays have projecting
 // metal lips. Keep the two surfaces in distinct depth planes at crossings.
 for(let course=0;course<=3;course++){
  const y=bottom+course*darkHeight/3;
  bar(0,y,central,.075,.20,.17,'#b6bdb6');
  for(const side of [-1,1])bar(side*(width/2-light),y,2*light,.045,.065,.125,'#838e8d');
 }
 bar(0,head,width,.065,.08,.115,'#bfc9c7');
}
// In both the 2021 frontal photograph and the December 2023 oblique view,
// nine cantilever girders carry the glass from below. The flange is shallow
// at the projecting nose (positive local z in the inherited canopy frame).
function girder(){
 if(canopyGirder)return canopyGirder;
 const g=new Y.Geo.Geometry();
 function plate(left,right,lowRoot,highRoot,lowNose,highNose){
  const section=(z,lo,hi)=>[[left,lo,z],[right,lo,z],[right,hi,z],[left,hi,z]];
  const root=section(-.5,lowRoot,highRoot),nose=section(.5,lowNose,highNose);
  g.quad(...root.slice().reverse());g.quad(...nose);
  for(let i=0;i<4;i++){const j=(i+1)%4;g.quad(root[i],root[j],nose[j],nose[i]);}
 }
 plate(-.50,.50,.35,.50,.35,.50);
 plate(-.075,.075,-1.23,.35,-.20,.35);
 plate(-.46,.46,-1.38,-1.23,-.35,-.20);
 return canopyGirder=g;
}
// The old ribbon of full-height dark windows extended almost to both ends
// of the stone frame. In the 2023 full-size photograph the paired doors span
// about fifteen and a quarter of the upper grid's 24 lights. The two glazed
// wings carry on down to the landing; the doorway sits behind their jambs.
function fitEntrance(key,data,i,m,across,frame){
 const finish=colour=>data.set(Y.M.color(colour),i+16);
 if(key==='v30-qiu36-entry-surround'){
  const aligned=frame(0,.934,11.4,Math.hypot(m[0],m[2]),m[5],Math.hypot(m[8],m[10]));
  m.set(aligned);
 }else if(key==='v30-qiu36-entry-glazing'){
  m.set(frame(0,.35,landing+doorHeight/2,opening,doorHeight,.11));finish('#47565c');
 }else if(key==='v30-qiu36-entry-mullion'){
  const u=Math.round((across-.303)/1.9674)*light;
  const sill=Math.abs(u)<opening/2?landing+doorHeight:landing;
  m.set(frame(u,-.105,(11.26+sill)/2,.055,11.26-sill,.072));finish('#626e73');
 }else if(key==='v30-qiu36-entry-transom'){
  const band=m[13]<7?0:m[13]<10?1:2;
  const heights=[.095,1.76,doorHeight];
  m.set(frame(0,.235,landing+heights[band],opening,band===2?.14:.055,.085));finish('#39454b');
 }else if(key==='v30-qiu36-canopy-glass'||key==='v30-qiu36-canopy-crossbar'){
  m[13]-=1.75;
 }else if(key==='v30-qiu36-canopy-rib'){
  const station=Math.round(across/(46*16/24*60/61/12));
  if(Math.abs(station)>4)return false;
  m.set(frame(station*(46*16/24*60/61/8),-1.153,9.90,-.22,.24,-3.378));finish('#717c7c');
 }else if(key==='v30-cyl8_1'&&data[i+20]===37&&Math.abs(data[i+23]-1.2)<.00001){
  return false;
 }
 return true;
}
function lowerGlass(add,door){
 const head=landing+doorHeight,jamb=opening/2,top=11.26;
 const panel=(u,z,y,w,h,d,c,mat)=>add('qiu-north-entry-panels',u,door+z,y,w,h,d,c,mat);
 const bar=(u,z,y,w,h,d,c)=>add('qiu-north-entry-framing',u,door+z,y,w,h,d,c,37);
 const wing=(width-opening)/2;
 for(const sign of [-1,1]){
  const u=sign*(jamb+wing/2);
  panel(u,-.01,(landing+top)/2,wing,top-landing,.14,'#8d9ea4',28);
  bar(sign*jamb,.105,landing+doorHeight/2,.092,doorHeight,.41,'#859194');
 }
 panel(0,-.01,(head+top)/2,opening,top-head,.14,'#72878d',28);
 for(const y of [landing+.42,head,9.56,10.40]){
  if(y>head)bar(0,-.105,y,width,.045,.065,'#6b7678');
  else for(const sign of [-1,1])bar(sign*(jamb+wing/2),-.105,y,wing,.045,.065,'#6b7678');
 }
 bar(0,.105,head+.03,opening,.10,.41,'#69777d');
 // Four paired entrances alternate with fixed glazing. Their upper pivot
 // rails and meeting stiles read in the full-resolution December image.
 for(const n of [-6,-2,2,6]){
  const u=n*light,w=1.84*light;
  panel(u,.257,landing+.90,w,1.78,.038,'#38484f',28);
  for(const x of [u-w/2,u,u+w/2])bar(x,.213,landing+.90,.052,1.80,.046,'#434c50');
  bar(u,.205,landing+1.77,w,.072,.052,'#8a9495');
 }
 for(const n of [-4,0,4])bar(n*light,.229,landing+doorHeight/2,.047,doorHeight,.056,'#414d53');
}
Y.QiuNorthFacade={louverGeometry,girder,upperGlass,lowerGlass,fitEntrance};
})(YY);
