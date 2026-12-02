/* Meng Minwei Building. The journalism school's frontal group photograph shows
 * three broad stone treads, a continuous hard surface at their foot and a
 * recessed glazed entrance between four brick piers. */
(function(Y){'use strict';
const source='way/1192032397',owner=136;
const way=Y.CAMPUS?.features?.find(f=>f.properties.id===source),survey=way?.geometry.coordinates;
const angle=Math.atan2(1.277,25.126),cos=Math.cos(angle),sin=Math.sin(angle);
function point(across,depth){
 const u=6.61-depth,v=35.5+across;
 return [134.998+u*cos+v*sin,656.325-u*sin+v*cos];
}
const toe=1.6+.51/2,apronEnd=toe+1.15;
const turn=point(0,apronEnd+1),stop=point(0,-1.70);
const matches=(a,b)=>Math.abs(a[0]-b[0])<.002&&Math.abs(a[1]-b[1])<.002;
function passage(id,points){
 if(id!==source||survey?.length!==2||points.length!==2)return null;
 if(matches(points[0],survey[0])&&matches(points[1],survey[1]))return [points[0],turn,stop];
 if(matches(points[1],survey[0])&&matches(points[0],survey[1]))return [stop,turn,points[1]];
 return null;
}
const paving=survey&&[survey[0],turn,point(0,apronEnd)];
if(way){
 const line=passage(source,survey),xs=line.map(p=>p[0]),zs=line.map(p=>p[1]);
 way.properties.modelPlan={type:'LineString',coordinates:line};
 way.properties.modelPlanBounds=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
}
// Register only the visible strip at the toe. The photographed foreground
// continues past the crop; its full depth and side boundaries are unknown.
const half=17.6/2,apron=[[half,toe],[half,apronEnd],[-half,apronEnd],[-half,toe]].map(([u,d])=>point(u,d));
const xs=apron.map(p=>p[0]),zs=apron.map(p=>p[1]);
const apronBounds=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
function fitApron(src,excavate){
 const trimmed=excavate(src,{bounds:apronBounds,cutPolygons:[apron]});
 const result=new Float32Array(trimmed.length+48);result.set(trimmed);
 let k=trimmed.length;
 for(const i of [0,2,1,0,3,2]){
  const [x,z]=apron[i];result.set([x,.12,z,0,1,0,0,-160],k);k+=8;
 }
 return result;
}
// The top tread projects beyond the narrower landing on both sides. The
// only openings behind it are the three exterior bays in front of the glass.
const ring=[[-half,toe],[half,toe],[half,.345],[7.5,.345],[7.5,-2.39],
 [-7.5,-2.39],[-7.5,.345],[-half,.345],[-half,toe]].map(([u,d])=>point(u,d));
Y.MengWestEntrance={owner,source,way,point,passage,paving,stop,apron,apronBounds,fitApron,area:{pickId:owner,ring}};
})(YY);
