/* Red Lake name stone and the visible lower part of the pavilion's south stair.
   The photograph fixes handedness, silhouette and inscription. The camera GPS
   has a 4.75 m error; stone dimensions and individual tread stations are fits. */
(function(Y){'use strict';
const foot=[-296.30,-313.95],yaw=Math.PI/20,c=Math.cos(yaw),s=Math.sin(yaw),pick=390;
// Local positive x is the photographer's right, positive station is uphill.
function point(station,right=0){return [foot[0]+c*right-s*station,foot[1]-s*right-c*station];}
const stations=[0,.78,1.51,2.17,2.79,3.38,3.96,4.54];
const left=[-.69,-.67,-.61,-.65,-.59,-.63,-.61,-.57];
const right=[.64,.69,.66,.68,.64,.61,.65,.64];
function steps(){
 const first=Y.Landscape42.elevation(...foot)+.27;
 const last=Y.Landscape42.elevation(...point(stations.at(-1)))+.124;
 return stations.slice(1).map((end,i)=>{
  const start=stations[i],height=first+(last-first)*i/(stations.length-2);
  return {start,end,front:point(start),back:point(end),height};
 });
}
// The slab face tapers and the lower left edge notches in. The back and
// unseen side depths are fitted. The broad centre is nearly planar.
const markerStation=.69,markerSide=-1.09,stoneOrigin=point(markerStation,markerSide);
const levels=[
 [-.22,-.26,.25], [.02,-.27,.25], [.23,-.28,.27], [.43,-.25,.26],
 [.68,-.31,.28], [.89,-.30,.24], [1.07,-.29,.25], [1.22,-.24,.29],
 [1.37,-.22,.25], [1.50,-.15,.14], [1.59,-.087,.062], [1.63,-.037,.010]
];
const face=y=>.166-.036*y;
function section([y,l,r]){
 const front=face(y),w=r-l;
 return [[l+.10*w,y,front],[r-.16*w,y,front],[r,y,front-.068],
         [r-.022,y,-.134],[l+.27*w,y,-.193],[l,y,-.063],[l,y,front-.096]];
}
// Two breaks visible below the characters: the broad, chipped left toe, and
// a shallower seam rising to the right. Station along the face and recess
// are fitted, with maximum cuts of 24 mm and 9 mm. Neither extends into ink.
const lowerBreaks=[
 [.37,0,.56,0],[.37,.024,.57,0],[.25,.022,.56,0],
 [.14,.016,.55,.009],[.08,.007,.82,.007],[.07,0,.93,0]
];
function frontBand(row,i){
 const [a,b]=row,[leftEdge,leftDepth,rightEdge,rightDepth]=lowerBreaks[i];
 const vertex=(t,recess)=>[a[0]+(b[0]-a[0])*t,a[1],a[2]-recess];
 return [a,vertex(leftEdge-.055,leftDepth),vertex(leftEdge,0),
         vertex(rightEdge-.046,0),vertex(rightEdge,rightDepth),vertex(rightEdge+.034,0),b];
}
function stone(){
 const g=new Y.Geo.Geometry(),rows=levels.map(section);
 for(let i=1;i<rows.length;i++){
  const a=rows[i-1],b=rows[i];
  for(let j=0;j<a.length;j++){
   const k=(j+1)%a.length;
   if(j!==0||i>lowerBreaks.length){g.quad(a[j],a[k],b[k],b[j]);continue;}
   const low=frontBand(a,i-1);
   if(i===lowerBreaks.length){
    for(let n=1;n<low.length;n++)g.tri(low[n-1],low[n],b[1]);
    g.tri(low[0],b[1],b[0]);
   }else{
    const high=frontBand(b,i);
    for(let n=1;n<low.length;n++)g.quad(low[n-1],low[n],high[n],high[n-1]);
   }
  }
 }
 function cap(row,bottom){const mid=row.reduce((a,p)=>a.map((v,i)=>v+p[i]/row.length),[0,0,0]);
  for(let j=0;j<row.length;j++){const a=row[j],b=row[(j+1)%row.length];if(bottom)g.tri(mid,b,a);else g.tri(mid,a,b);}
 }
 cap(rows[0],true);cap(rows.at(-1),false);return g;
}
function footprint(){
 // Project every ledge, including the wider shoulder, onto the walking plane.
 const points=levels.flatMap(row=>section(row).map(([x,,z])=>point(markerStation-z,markerSide+x)));
 const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
 const sorted=points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const chain=vertices=>{const hull=[];for(const p of vertices){while(hull.length>1&&cross(hull.at(-2),hull.at(-1),p)<=0)hull.pop();hull.push(p);}hull.pop();return hull;};
 const ring=chain(sorted).concat(chain(sorted.slice().reverse()));ring.push(ring[0]);return {type:'Polygon',coordinates:[ring]};
}
// Pigmented area of the two characters in the photographed face, simplified
// at approximately a centimetre in stone space. Open counters expose the rock.
const strokes=[
 [[[45,46],[59,34],[62,34],[67,29],[69,23],[73,24],[74,32],[69,37],[66,37],[52,49],[45,49]]],
 [[[70,57],[72,54],[86,54],[87,51],[79,51],[75,48],[76,42],[86,41],[101,41],[104,44],[104,48],[101,50],[102,52],[126,52],[126,58],[121,61],[100,63],[84,68],[75,67],[71,63]]],
 [[[25,103],[28,97],[38,90],[46,78],[45,74],[40,73],[44,61],[36,62],[32,58],[33,52],[41,51],[43,54],[59,52],[62,55],[62,59],[54,65],[62,73],[61,77],[32,108],[27,108]]],
 [[[0,205],[2,203],[9,203],[19,195],[22,195],[29,184],[33,180],[38,180],[41,175],[51,175],[55,178],[56,170],[62,167],[63,162],[53,161],[48,157],[48,154],[58,151],[64,145],[63,133],[65,130],[71,130],[77,138],[81,138],[83,145],[92,145],[95,142],[103,141],[105,135],[102,134],[96,139],[88,139],[83,134],[84,130],[101,127],[111,121],[117,121],[119,123],[119,130],[111,150],[112,197],[108,202],[104,201],[100,194],[103,189],[103,175],[94,176],[92,174],[90,185],[85,192],[85,202],[81,218],[78,225],[68,236],[61,239],[59,234],[70,220],[78,197],[78,187],[64,188],[59,185],[58,193],[49,195],[45,192],[45,179],[42,178],[41,182],[31,192],[30,197],[23,205],[23,209],[19,214],[6,216],[0,210]],[[55,178],[55,181],[60,184],[61,181]],[[74,155],[75,161],[83,165],[84,152],[80,150]],[[92,162],[94,166],[97,160],[96,150],[93,150]]],
 [[[32,134],[35,132],[43,133],[49,140],[48,145],[44,149],[39,149],[35,144]]],
 [[[24,158],[38,157],[41,165],[37,169],[30,169],[24,163]]]
];
function inscription(){
 const g=new Y.Geo.Geometry();
 const at=([u,v])=>{const y=(587-(730+2.5*v)*.24)*1.63/484;
  return [((740+2.5*u)*.24-211)*1.63/484,y,face(y)+.0016];};
 for(const loops of strokes){
  const rings=loops.map(points=>points.concat([points[0]]));
  for(const triangle of Y.Footprints.capTriangles(rings)){
   const [a,b,c]=triangle.map(at);
   if(Y.M.cross(Y.M.sub(b,a),Y.M.sub(c,a))[2]>0)g.tri(a,b,c);else g.tri(a,c,b);
  }
 }
 return g;
}
// Fractions across each photographed lower arris. The next three columns are
// the plan setback, bevel width and vertical loss in metres. Dimensions are
// fits; the more distant fronts retain only the two original corner breaks.
const nearEdges=[
 [[0,.082,0,.019],[.045,.035,.018,.027],[.17,.014,.026,.016],[.34,.003,.034,.022],
  [.42,.022,.018,.034],[.49,.008,.027,.015],[.69,.006,.020,.018],[.86,.021,.017,.011],[.96,.010,.023,.018],[1,.058,0,.020]],
 [[0,.064,0,.021],[.028,.013,.014,.022],[.19,.007,.017,.014],[.37,.002,.019,.008],
  [.57,.009,.020,.012],[.72,.008,.017,.022],[.93,.015,.021,.013],[1,.049,0,.019]],
 [[0,.073,0,.017],[.051,.025,.016,.028],[.15,.008,.018,.019],[.24,.004,.013,.014],
  [.39,.012,.027,.016],[.54,.006,.020,.012],[.74,.013,.024,.021],[.93,.004,.014,.014],[1,.052,0,.020]]
];
function treadEdges(i){
 const a=stations[i],b=stations[i+1],L=left[i],R=right[i],lip=[.024,.036,.019,.031,.024,.029,.023][i];
 const front=nearEdges[i]||[[0,.075,0,.70*lip],[.066/(R-L),0,lip,.70*lip],
                            [1-.048/(R-L),0,lip,.70*lip],[1,.043,0,.70*lip]];
 const rim=front.map(([t,back,bevel,drop])=>[L+t*(R-L),-a-back,bevel,drop]);
 // Continue under the next irregular nose, including its clipped corners.
 const end=i<stations.length-2?b+.09:b;
 rim.push([right[i+1],-end,0,.015],[left[i+1],-end,0,.015]);
 return rim;
}
const ends=stations.slice(1).flatMap((_,i)=>treadEdges(i).flatMap(
 ([x,z,bevel])=>[point(-z,x),point(-z+bevel,x)]));
const xs=ends.map(p=>p[0]),zs=ends.map(p=>p[1]);
const stepBounds=Object.freeze([Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]);
function stairMesh(){
 const g=new Y.Geo.Geometry(),treads=steps();
 // Stone material 10 uses this opt-in only on the photographed stairs: worn
 // tops (0), coarse fracture faces (1) and the underside of the broken toe (2).
 const uv=[0,1,2].map(tag=>Array(3).fill([-11,tag]));
 const tri=(a,b,c,tag)=>g.tri(a,b,c,uv[tag]);
 const strip=(a,b,c,d,tag)=>{tri(a,b,c,tag);tri(a,c,d,tag);};
 for(const [i,step] of treads.entries()){
  const rim=treadEdges(i),back=rim.length-2,h=step.height;
  const top=[],edge=[],waist=[],base=[],low=[];
  for(const [j,[x,z,bevel,drop]] of rim.entries()){
   const y=h+.018*x,bed=i?treads[i-1].height+.018*x:Y.Landscape42.elevation(...point(-z,x));
   const chipped=i===2&&j<back?Math.max(0,1-Math.abs((x+.55)/.145)):0;
   const shift=.045*chipped,depth=.048*chipped;
   top.push([x,y,z-bevel]);edge.push([x,y-drop,z]);
   // The left underside of the third tread breaks back above the small
   // packing stones; the square left upright of the tread below does not.
   waist.push([x,bed+.004+.057*chipped,z]);
   base.push([x+shift,bed+.001+.24*depth,z-depth]);
   low.push([x+shift,Y.Landscape42.elevation(...point(-z,x))-.12,z-depth]);
  }
  const x=(left[i]+right[i])/2,mid=[x,h+.018*x,-(step.start+step.end)/2];
  for(let j=0;j<rim.length;j++){
   const k=(j+1)%rim.length;
   tri(mid,top[j],top[k],0);
   if(j===back&&i<treads.length-1)continue;
   strip(edge[j],edge[k],top[k],top[j],0);
   if(i===2&&(base[j][2]<edge[j][2]||base[k][2]<edge[k][2])){
    strip(waist[j],waist[k],edge[k],edge[j],1);
    strip(base[j],base[k],waist[k],waist[j],1);
    strip(low[j],low[k],base[k],base[j],j<back?2:1);
   }else{
    strip(low[j],low[k],edge[k],edge[j],1);
   }
  }
 }
 // A thin flake and a smaller angular chip lie just below the broken toe.
 // Bury their low edges in the second tread so they meet its surface.
 function chip(plan,peak){
  const base=treads[1].height,head=[peak[0],base+.018*peak[0]+peak[2],-peak[1]];
  const edge=plan.map(([x,station,rise])=>[x,base+.018*x+rise,-station]);
  for(let j=0;j<edge.length;j++){
   const a=edge[j],b=edge[(j+1)%edge.length];
   tri(head,a,b,1);
   strip([a[0],base+.018*a[0]-.006,a[2]],[b[0],base+.018*b[0]-.006,b[2]],b,a,1);
  }
 }
 chip([[-.480,1.509,.006],[-.452,1.473,.017],[-.375,1.450,.031],[-.244,1.457,.026],
       [-.187,1.474,.018],[-.079,1.466,.025],[.014,1.487,.016],[.037,1.523,.012],
       [-.289,1.538,.040],[-.442,1.538,.029]],[-.372,1.509,.054]);
 chip([[-.51,1.495,.002],[-.47,1.481,.005],[-.437,1.494,.003],[-.456,1.522,.011],[-.50,1.516,.006]],[-.478,1.504,.023]);
 return g;
}
function emit(engine){
 const ground=Y.Landscape42.elevation(...stoneOrigin)+.05;
 const body=Y.M.transform([stoneOrigin[0],ground,stoneOrigin[1]],[1,1,1],yaw);
 engine.add('honghu-marker-stone',stone(),body,'#909184',[10,pick,0,0]);
 engine.add('honghu-marker-inscription',inscription(),body,'#ae6b68',[10,pick,0,0]);
 engine.add('honghu-south-stone-treads',stairMesh(),Y.M.transform([foot[0],0,foot[1]],[1,1,1],yaw),'#a6a297',[10,pick,0,0]);
}
Y.HonghuMarker={emit,footprint,point,steps,stepBounds};
})(YY);
