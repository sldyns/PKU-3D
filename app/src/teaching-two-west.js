/* Second Teaching Building, west elevation. BRDR's elevated photograph and
 * the teaching support centre's street view show the three groups of paired
 * tall windows, the upper row set back behind them and the name on the solid
 * corner. Opening sizes and glazing profiles are fitted to the mapped shell. */
(function(Y){
'use strict';
const M=Y.M,G=Y.Geo,owner=92;
const ring=Y.CAMPUS.features.find(f=>f.properties.pickId===owner).geometry.coordinates[0];
const start=ring[0],end=ring[5],length=Math.hypot(end[0]-start[0],end[1]-start[1]);
const along=[(end[0]-start[0])/length,(end[1]-start[1])/length];
const out=[-along[1],along[0]],rotation=-Math.atan2(along[1],along[0]);
const street=M.transform([start[0],0,start[1]],[1,1,1],rotation);
const joints=Y.Building026?.plan?.({geometry:{coordinates:[ring]}})?.west;
const corner=joints?.[0]||[250.30421321879362,409.88693176246267];
const joint=(corner[0]-start[0])*along[0]+(corner[1]-start[1])*along[1];
const station=t=>joint+(length-joint)*t;
const lo=station(.36),hi=station(.88);
function local(x,z){return [(x-start[0])*along[0]+(z-start[1])*along[1],(x-start[0])*out[0]+(z-start[1])*out[1]];}
function handles(key){return key==='box';}
function replace(row,i){
 if(row[i+21]!==owner||(row[i+20]!==28&&row[i+20]!==29))return false;
 const [s,d]=local(row[i+12],row[i+14]);
 // Only the west-facing native field and two incorrectly placed shafts.
 // The north face, recessed west doorway and courtyard all have different planes.
 if(d<-.19||d>1.13||s<.60||s>hi)return false;
 if(s<14.2)return true;
 return s>lo&&s<hi;
}
function fit(key,source,spatial,geometry){
 if(!handles(key))return null;
 const removed=[];for(let i=0;i<source.length;i+=28)if(replace(source,i))removed.push(i/28);
 if(!removed.length)return null;
 const count=source.length/28-removed.length,data=new Float32Array(count*28),bounds=new Float32Array(count*5);
 let from=0,to=0;
 for(const end of [...removed,source.length/28]){
  if(end>from){data.set(source.subarray(from*28,end*28),to*28);bounds.set(spatial.subarray(from*5,end*5),to*5);to+=end-from;}
  from=end+1;
 }
 return {data,geometry,spatial:bounds,count};
}
// Raised bilingual lettering sampled from the two visible rows in the designer's
// photograph. Coordinates are on the rectified sign plane, without brick pixels.
const nameRows=[[0,21,22,50,52,54,55],[1,21,22,35,37,38,39,50,52,54,56,64,65,67,70,71,73],[2,17,19,21,22,35,39,49,53,54,56,64,65,67,73],[3,16,22,23,27,35,36,37,39,48,58,64,65,67,71],[4,19,24,25,27,32,34,35,39,40,42,48,49,50,52,54,58,64,65,69,71],[5,19,24,32,34,35,39,40,42,50,52,54,56,63,66,67,68,69,71],[6,18,20,21,22,23,25,33,34,35,39,40,42,50,56,63,66,69,71],[7,17,19,21,22,23,25,33,36,37,41,50,52,54,56,64,65,69,72],[8,17,19,21,22,24,26,35,39,50,56,64,65,68,72],[9,16,18,19,21,24,27,35,39,50,56,64,65,67,68,69,71,72,73],[10,19,27,35,40,50,52,54,56,63,68,69,71,72,73],[11,19,25,34,36,37,41,48,56,57,58,63,67,69,71],[12,20,21,22,25,33,36,37,41,48,58,63,67,69,71],[13,20,24,32,39,40,42,48,49,50,51,54,56,63,65,69,70],[14,17,23,32,34,35,39,40,42,49,50,52,53,55,56,63,65,69,72],[15,16,27,35,36,37,39,49,50,52,54,55,57,64,65,68,70,71,72],[16,16,17,19,20,21,27,35,36,37,39,48,50,51,55,56,58,64,65,71,72],[17,21,23,34,36,37,39,41,43,48,49,51,55,57,58,64,65,68,69,71,72],[18,21,23,34,36,37,39,41,43,48,49,52,54,64,65,68,72],[19,21,23,33,36,37,39,41,43,49,50,52,54,64,65,69,72],[20,20,23,32,35,37,39,41,42,49,53,54,57,64,65,69,70,71,73],[21,21,22,33,34,38,39,54,55,56,57],[29,20,21],[30,3,4,19,22,24,25,40,41,43,44,56,60,66,67,69,70,73,75,76,77],[31,3,5,19,21,22,23,24,26,40,41,42,44,56,61,69,70,73,75],[32,3,5,8,10,19,21,24,26,29,32,40,43,46,48,51,53,56,58,59,60,62,63,69,70,71,75,76,77,83,85],[33,3,4,8,11,13,15,19,22,24,27,29,32,34,35,36,37,40,43,45,49,50,54,56,58,59,60,61,63,64,65,66,68,69,70,71,77,78,81,83,84,85,86],[34,3,4,7,9,10,11,12,14,15,16,20,23,24,28,31,32,34,35,36,37,40,43,45,46,48,49,50,51,52,54,56,60,61,63,64,65,66,68,69,70,71,72,73,74,76,77,78,79,80,81,82,84,85,86],[35,3,4,7,11,12,14,15,16,21,23,24,25,27,28,29,32,34,35,36,37,40,41,42,44,45,47,48,49,50,54,56,63,64,65,66,68,69,70,71,72,73,77,78,79,80,84,85,86],[36,3,4,7,9,12,16,19,20,22,23,24,25,26,28,29,30,31,32,34,35,36,37,40,41,42,44,45,47,50,51,56,58,59,60,61,63,64,65,66,68,69,70,71,72,73,75,76,77,78,79,80,82,83,84,85,86],[37,3,4,8,9,12,14,19,20,22,23,24,25,26,28,29,30,31,32,34,35,36,37,40,41,43,44,50,51,56,58,59,60,62,63,64,65,66,68,69,70,71,72,73,74,76,77,78,79,80,81,83,84,85,86],[38,3,6,9,11,13,14,15,16,21,23,24,25,26,28,29,32,34,35,36,37,40,41,43,45,46,49,52,53,56,60,64,65,66,67,69,70,76,77,78,79,80,81,85,86],[39,3,4,14,15,26,27,85,86],[40,83,84]];
function emit(engine){
 const cube=G.box(),front='#475354',glass='#77888a',stone='#a8a297',cap='#646866';
 function draw(key,g,m,c,mat){engine.add('teaching92-west-'+key,g,m,c,[mat,owner,0,0]);}
 function box(key,x,y,z,w,h,d,color,mat,frame=street){
  draw(key,cube,M.multiply(frame,M.transform([x,y,z],[w,h,d],0)),color,mat);
 }
 function pane(x,w,y0,y1,z,transoms,mullions=0,frame=street){
  const y=(y0+y1)/2,h=y1-y0;
  box('glass',x,y,z,w,h,.055,glass,28,frame);
  const jamb=(t)=>box('frame',x+t,y,z+.053,.080,h+.09,.075,front,29,frame);
  jamb(-w/2);jamb(w/2);
  for(let i=1;i<=mullions;i++)jamb(w*(i/(mullions+1)-.5));
  for(const yy of [y0,...transoms,y1])box('frame',x,yy,z+.054,w+.09,.078,.079,front,29,frame);
 }
 // Six tall glazed openings in three pairs, separated by narrow vertical
 // slots. Horizontal bars divide the height into stacked lights.
 const span=hi-lo,first=lo+.19*span,pairPitch=.235*span,leafWidth=.066*span;
 for(let i=0;i<3;i++){
  const x=first+i*pairPitch;
  for(const centre of [x,x+leafWidth+.64])pane(centre,leafWidth,1.14,8.88,.13,[2.40,3.68,5.00,6.32,7.67],1);
  if(i<2)pane(x+pairPitch*.77,.38,1.02,9.14,.13,[3.71,6.41]);
 }
 for(const y of [2.0,5.30,8.58])pane(lo+span*.066,.79,y-.18,y+.18,.13,[]);
 // The upper windows belong to the set-back core about four metres inland.
 // Place them on that actual edge at each station, allowing for its slight taper.
 const backAt=t=>{
  const w0=ring[3],w1=ring[4],x=w0[0]+(w1[0]-w0[0])*t,z=w0[1]+(w1[1]-w0[1])*t;
  return .15*local(x,z)[1];
 };
 for(let i=0;i<10;i++){
  const t=.36+.52*(i+.5)/10,x=station(t);
  if(x>hi-5.25)continue;
  pane(x,1.74,10.78,13.16,backAt(t)+.12,[11.21,12.62],1);
 }
 // The south glass shaft rises behind the forewing parapet.
 function shaft(x,z,w,base,top,frame){
  const cross=[];for(let y=base+1.42;y<top-.45;y+=1.42)cross.push(y);
  pane(x,w,base,top,z,cross,2,frame);
  for(const side of [-1,1]){
   box('shaft-return',x+side*w/2,(base+top)/2,z-.47,.07,top-base,.94,glass,28,frame);
   for(const y of [base,...cross,top])box('frame',x+side*w/2,y,z-.47,.09,.073,1.01,front,29,frame);
  }
  box('shaft-cap',x,top+.045,z-.44,w+.14,.10,1.04,cap,29,frame);
 }
 shaft(hi-2.9,backAt(.84)+1.02,3.5,10.57,17.04,street);
 // The north shaft is seen on the return around the solid corner in photo5.
 const nx=ring[0][0]-ring[1][0],nz=ring[0][1]-ring[1][1],northLength=Math.hypot(nx,nz);
 const north=M.transform([ring[1][0],0,ring[1][1]],[1,1,1],-Math.atan2(nz,nx));
 shaft(northLength-6.7,1.03,2.75,.24,14.14,north);
 // Ground-floor glazed corner and the narrow upright light on the brick face.
 pane(5.25,8.90,.18,3.34,.35,[2.33,2.98],5);
 box('corner-cap',5.36,3.52,.39,10.4,.15,1.05,stone,24);
 pane(12.38,.64,3.73,9.40,.13,[5.48,7.25]);
 pane(12.38,.64,10.58,12.91,.13,[11.03]);
 const letters=new G.Geometry();
 for(const [row,...intervals] of nameRows){
  for(let j=0;j<intervals.length;j+=2){
   const x0=4.45+intervals[j]*.050,x1=4.45+intervals[j+1]*.050,y1=11.23-row*.026,y0=y1-.026;
   letters.quad([x0,y0,.19],[x1,y0,.19],[x1,y1,.19],[x0,y1,.19]);
  }
 }
 draw('raised-name',letters,street,'#d4cbbb',24);
 // Metal protection runs at the edge of the two accessible-looking terraces.
 // Only the exterior silhouette is shown; the roof is not a visitor walk.
 function rail(a,b,y,z){
  box('rail',(a+b)/2,y+.54,z,b-a,.044,.05,cap,29);
  const n=Math.ceil((b-a)/1.9);
  for(let j=0;j<=n;j++)box('rail',a+(b-a)*j/n,y+.27,z,.047,.54,.049,cap,29);
 }
 rail(.26,station(.16)-.16,14.08,-.12);rail(lo+.16,hi-.16,10.56,-.12);
 // A pale soffit turns into the dark fascia underneath the retained pitched roof.
 // Follow its actual western eave line between the two hips.
 const eaves=Y.Building026?.inset?.(ring,3.5);
 const west=eaves?[local(...eaves[0])[0],local(...eaves[5])[0]]:[3.49,length-3.50];
 box('roof-soffit',(west[0]+west[1])/2,17.435,-3.79,west[1]-west[0],.12,.59,'#c5bdab',24);
 box('roof-fascia',(west[0]+west[1])/2,17.445,-3.505,west[1]-west[0],.115,.072,cap,29);
}
Y.TeachingTwoWest={handles,fit,emit};
})(YY);
