/* The east elevation and diagonal 逸夫苑 inscription are visible from the
   southeast footway (20 September 2013, panorama 01002200001309200828574715L).
   The outlines follow three rectified, 20° views of that photograph. The
   mounting heights and widths are fitted to the three native stepped bays. */
(function(Y){
'use strict';
const owner=26,c=.998837535,s=.048203398,origin=[412.714,306.477];
const windowParts=new Set(['v19-facade-glass','v19-facade-frame','v19-window-sill','science2-side-mullion']);
// v is distance south along the east elevation. The native glazing on each
// level starts at v=-.69. Its original southern edge is the eave end minus .35 m.
const levels=[
 {windowY:15.77,end:1.086,glassEnd:null,v:-.118,y:16.62,width:1.55},
 {windowY:12.37,end:3.206,glassEnd:.21,v:1.62,y:13.22,width:1.62},
 {windowY:8.97,end:5.327,glassEnd:2.29,v:3.73,y:9.80,width:1.68}
];
function handles(key){return windowParts.has(key);}
function windowFit(key,source,i){
 if(source[i+21]!==owner)return;
 const x=source[i+12]-origin[0],z=source[i+14]-origin[1];
 const u=-c*x+s*z,v=s*x+c*z;
 // The width axis of the source cubes runs north on this face. The adjacent
 // south-facing windows also use the shared parts and meet this exact corner.
 if(u<-.24||u>-.005||v<-.72||v>5.16||source[i+2]>=0||
    Math.abs(c*source[i]-s*source[i+2])>.002)return;
 const level=levels.find(t=>Math.abs(t.windowY-source[i+13])<1.19);
 if(!level)return;
 const end=level.glassEnd;
 if(end===null)return null;
 const width=Math.hypot(source[i],source[i+2]);
 const horizontal=key==='v19-facade-glass'||key==='v19-window-sill'||width>.25;
 let nextV=v,newWidth=width;
 if(horizontal){
  const north=v-width/2,over=key==='v19-window-sill'?.16:key==='v19-facade-frame'?.07:0;
  if(v+width/2<=end+over)return;
  newWidth=end+over-north;
  if(newWidth<=0)return null;
  nextV=north+newWidth/2;
 }else{
  if(Math.abs(v-(level.end-.35))<.04&&key==='v19-facade-frame')nextV=end;
  else if(v>end-.05)return null;
  else return;
 }
 const row=source.slice(i,i+28),shift=nextV-v;
 row[0]*=newWidth/width;row[2]*=newWidth/width;
 row[12]+=s*shift;row[14]+=c*shift;
 return row;
}
function fit(key,source,bounds,geometry){
 if(!handles(key))return null;
 const edits=new Map();
 for(let i=0;i<source.length;i+=28){
  const row=windowFit(key,source,i);
  if(row!==undefined)edits.set(i,row);
 }
 if(!edits.size)return null;
 const count=source.length/28-[...edits.values()].filter(r=>r===null).length;
 const data=new Float32Array(count*28),spatial=new Float32Array(count*5);
 let dest=0;
 for(let i=0;i<source.length;i+=28){
  const row=edits.get(i);
  if(row===null)continue;
  data.set(row||source.subarray(i,i+28),dest*28);
  spatial.set(row?Y.Visibility.prepare(row,geometry):bounds.subarray(i/28*5,i/28*5+5),dest*5);
  dest++;
 }
 return {count,data,spatial,geometry};
}
// Letter coordinates use the rectified photograph, x right and y down.
const letters=[
 // 逸
 {size:[178, 133],rings:[90, 17, 7],
  xy:[
   49,22,62,24,91,15,97,16,87,29,76,29,67,27,63,34,64,38,66,39,91,38,90,43,70,45,65,47,
   64,50,65,54,67,55,91,51,87,62,83,67,75,72,65,76,54,78,61,82,46,79,41,69,43,61,51,49,
   51,45,50,42,47,37,42,34,32,31,27,31,11,45,11,48,12,49,14,49,33,42,41,46,36,59,35,67,
   37,78,1,71,0,94,1,98,4,98,15,94,23,92,46,94,77,103,125,125,140,130,163,133,168,132,173,128,
   178,115,178,111,175,106,173,105,137,97,148,93,153,88,157,79,157,74,156,72,154,71,151,76,144,81,132,84,
   119,82,113,78,110,74,108,66,114,53,131,55,136,49,137,42,135,34,129,29,119,26,107,27,115,22,117,18,
   116,14,106,3,100,0,95,1,82,8,56,17,79,81,86,78,92,73,99,63,102,50,103,36,123,36,126,38,
   128,41,128,46,119,45,106,48,102,59,99,74,99,83,102,89,69,83,26,13,25,20,28,25,37,28,47,29,
   46,25,44,22],
  faces:[
   105,104,103,105,103,102,105,102,101,101,100,99,95,94,93,95,93,92,95,92,91,95,91,90,90,106,44,
   44,43,42,42,41,40,42,40,39,38,37,36,38,36,35,38,35,34,38,34,33,38,33,32,38,32,31,
   38,31,30,38,30,29,38,29,28,38,28,27,23,22,21,23,21,20,23,20,19,17,16,15,17,15,14,
   17,14,13,17,13,12,17,12,11,17,11,10,10,9,8,10,8,7,10,7,6,10,6,5,10,5,4,
   10,4,3,2,1,0,2,0,89,2,89,88,2,88,87,2,87,86,2,86,85,2,85,84,2,84,83,
   83,82,81,81,80,79,81,79,78,81,78,77,77,76,75,77,75,74,67,66,65,67,65,64,67,64,63,
   67,63,62,67,62,61,67,61,60,60,59,58,60,58,57,60,57,56,60,56,55,60,55,54,60,54,53,
   60,53,52,60,52,51,60,51,50,60,50,49,60,49,48,47,46,45,47,45,44,39,38,27,39,27,26,
   39,26,25,17,10,3,3,2,83,3,83,81,68,67,60,48,47,44,48,44,106,48,106,105,42,39,25,
   42,25,24,42,24,23,17,3,81,69,68,60,60,48,105,44,42,23,18,17,81,70,69,60,70,60,105,
   90,44,23,90,23,19,90,19,18,90,18,81,71,70,105,95,90,81,72,71,105,96,95,81,96,81,77,
   73,72,105,73,105,101,97,96,77,74,73,101,74,101,99,98,97,77,77,74,99,77,99,98,108,107,113,
   108,113,112,108,112,111,108,111,110,108,110,109]},
 // 夫
 {size:[173, 129],rings:[49, 15],
  xy:[
   78,0,80,10,79,17,46,15,37,15,35,17,34,22,43,25,79,25,77,37,76,40,54,41,28,47,23,51,
   23,55,37,54,58,50,74,49,68,60,62,69,50,78,37,82,25,84,14,85,3,83,1,100,3,106,12,108,
   25,109,36,107,47,101,62,87,87,52,143,58,143,53,141,50,136,45,132,43,112,39,87,39,89,31,94,27,
   136,29,136,22,130,19,116,17,93,17,92,12,86,4,88,60,91,70,96,78,123,113,132,122,140,127,151,128,
   161,126,168,120,171,116,173,108,166,100,158,95,123,80,96,63],
  faces:[
   1,0,48,1,48,47,1,47,46,46,45,44,46,44,43,46,43,42,46,42,41,46,41,40,39,38,37,
   39,37,36,39,36,35,39,35,34,39,34,33,39,33,32,39,32,31,39,31,30,39,30,29,29,28,27,
   29,27,26,29,26,25,29,25,24,29,24,23,29,23,22,29,22,21,29,21,20,29,20,19,16,15,14,
   16,14,13,16,13,12,16,12,11,16,11,10,8,7,6,8,6,5,8,5,4,8,4,3,8,3,2,
   8,2,1,8,1,46,8,46,40,8,40,39,39,29,19,39,19,18,39,18,17,39,17,16,39,16,10,
   39,10,9,39,9,8,50,49,63,50,63,62,50,62,61,50,61,60,50,60,59,50,59,58,50,58,57,
   50,57,56,50,56,55,50,55,54,50,54,53,50,53,52,50,52,51]},
 // 苑
 {size:[181, 129],rings:[41, 11, 24, 46],
  xy:[
   23,27,29,28,49,23,67,23,65,35,70,38,77,35,79,31,80,25,83,24,97,24,113,26,111,40,111,43,
   114,43,116,42,119,38,121,28,125,27,162,30,162,24,160,21,156,20,139,18,122,19,122,16,121,10,118,5,
   115,4,114,4,109,16,104,17,89,14,76,14,72,4,69,1,66,0,67,13,57,13,41,17,21,26,63,38,
   36,60,19,71,20,74,25,76,31,76,44,69,47,61,58,55,66,47,66,42,59,62,72,59,78,61,70,77,
   60,88,49,96,31,101,17,103,1,102,0,108,1,110,4,112,11,114,23,116,35,115,50,110,56,105,65,96,
   91,63,92,58,83,51,70,50,65,51,56,57,100,49,95,102,96,111,100,117,116,123,148,128,165,128,171,126,
   176,123,180,117,181,106,180,100,178,97,171,104,164,107,141,107,128,106,119,103,113,99,111,95,109,88,109,73,
   110,64,113,55,132,52,137,54,139,57,138,69,136,77,133,81,129,83,125,84,120,83,119,87,121,89,126,92,
   133,93,141,91,146,86,150,78,150,67,148,56,144,50,135,46,121,47,104,46],
  faces:[
   1,0,40,1,40,39,1,39,38,1,38,37,37,36,35,37,35,34,37,34,33,33,32,31,30,29,28,
   30,28,27,30,27,26,30,26,25,30,25,24,24,23,22,24,22,21,24,21,20,24,20,19,24,19,18,
   24,18,17,24,17,16,24,16,15,24,15,14,24,14,13,24,13,12,24,12,11,24,11,10,24,10,9,
   8,7,6,8,6,5,8,5,4,8,4,3,2,1,37,2,37,33,2,33,31,31,30,24,31,24,9,
   9,8,3,3,2,31,3,31,9,42,41,51,42,51,50,42,50,49,42,49,48,42,48,47,42,47,46,
   42,46,45,42,45,44,42,44,43,53,52,75,53,75,74,53,74,73,53,73,72,53,72,71,53,71,70,
   70,69,68,70,68,67,70,67,66,66,65,64,66,64,63,66,63,62,66,62,61,66,61,60,66,60,59,
   66,59,58,66,58,57,66,57,56,54,53,70,70,66,56,70,56,55,70,55,54,77,76,121,120,119,118,
   120,118,117,117,116,115,117,115,114,117,114,113,117,113,112,112,111,110,112,110,109,112,109,108,112,108,107,
   112,107,106,112,106,105,112,105,104,112,104,103,89,88,87,89,87,86,89,86,85,89,85,84,89,84,83,
   89,83,82,89,82,81,81,80,79,81,79,78,81,78,77,117,112,103,117,103,102,117,102,101,117,101,100,
   90,89,81,120,117,100,120,100,99,91,90,81,121,120,99,121,99,98,121,98,97,121,97,96,92,91,81,
   92,81,77,77,121,96,77,96,95,77,95,94,77,94,93,77,93,92]},
];
function emit(engine){
 const mesh=new Y.Geo.Geometry();
 for(const [index,letter] of letters.entries()){
  const fitted=Y.ScienceTwoEastFacade,level=fitted?fitted.signs[index]:levels[index],scale=level.width/letter.size[0],xy=letter.xy;
  // In the local face frame x reads right (north), z points east. The upper
  // tier is straight; the other two follow the slight cadastral edge skew.
  function vertex(i,depth){
   const v=level.v-(xy[2*i]-letter.size[0]/2)*scale;
   const wall=fitted?fitted.front:.001-Math.max(0,v-1.08)*.0022;
   return [-v,level.y+(letter.size[1]/2-xy[2*i+1])*scale,depth-wall];
  }
  for(let j=0;j<letter.faces.length;j+=3){
   const [a,b,c]=letter.faces.slice(j,j+3);
   mesh.tri(vertex(c,.075),vertex(b,.075),vertex(a,.075));
  }
  // Shapely's exterior rings run clockwise in image coordinates, holes
  // counterclockwise. Both expose the correct outward edge after Y inversion.
  let start=0;
  for(const n of letter.rings){
   for(let j=0;j<n;j++){
    const a=start+j,b=start+(j+1)%n;
    mesh.quad(vertex(a,0),vertex(b,0),vertex(b,.075),vertex(a,.075));
   }
   start+=n;
  }
 }
 const yaw=Math.PI/2+Math.atan2(s,c);
 engine.add('science2-east-yifu-letters',mesh,Y.M.transform([origin[0],0,origin[1]],[1,1,1],yaw),'#bd9c59',[29,owner,0,.84]);
}
Y.ScienceTwoEastInscription={handles,fit,emit};
})(YY);
