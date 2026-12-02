/* Fang Libangqin Building. The school's 2022 and 2025 entrance photographs
 * locate the stone flight and the bronze double doors behind its west piers.
 * The public footway ends at the front wall about four metres south of that axis. */
(function(Y){
'use strict';
const source='way/1192032396',owner=135;
const way=Y.CAMPUS?.features?.find(f=>f.properties.id===source);
const survey=way?.geometry.coordinates;
// Same local frame as Building040's west-portico builder. Positive depth
// points out towards Wusi Road; positive across follows the front southwards.
const angle=Math.atan2(1.377,24.186),cos=Math.cos(angle),sin=Math.sin(angle);
function point(across,depth){
 const u=4.94-depth,v=35.7+across;
 return [129.148+u*cos+v*sin,556.216-u*sin+v*cos];
}
const toe=1.4+.43/2,front=point(0,toe+1),stop=point(0,-1.55);
const same=(p,q)=>Math.abs(p[0]-q[0])<.002&&Math.abs(p[1]-q[1])<.002;
function passage(id,points){
 if(id!==source||survey?.length!==2||points.length!==2)return null;
 const [street,wall]=survey,[a,b]=points;
 if(same(a,street)&&same(b,wall))return [a,front,stop];
 if(same(b,street)&&same(a,wall))return [stop,front,b];
 return null;
}
const paving=survey&&[survey[0],front,point(0,toe)];
if(way){
 const line=passage(source,survey);
 way.properties.modelPlan={type:'LineString',coordinates:line};
 const xs=line.map(p=>p[0]),zs=line.map(p=>p[1]);
 way.properties.modelPlanBounds=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
}
// Only the central bay between the brick piers opens the mapped building envelope.
const half=3.1-1.56/2;
const ring=[[-half,toe],[half,toe],[half,-2.25],[-half,-2.25],[-half,toe]].map(([u,d])=>point(u,d));
Y.FangWestEntrance={source,owner,way,point,passage,paving,stop,area:{pickId:owner,ring}};
})(YY);
