/* Outdoor visitor approach from Shaoyuan South Road to GINKGO's red runner.
 * The public map footway ends at the dorm outline. The measured restaurant
 * model stands in front of that outline, with a stone planter on either side. */
(function(Y){
'use strict';
const source='way/1192032420';
const way=Y.CAMPUS?.features?.find(f=>f.properties.id===source);
const surveyed=way?.geometry.coordinates;
// Same north-facing annex frame as Building032 and ShaoyuanRestaurantFront.
// Enter square to the treads, stopping on the last tread before the glass.
const angle=Math.atan2(2.676,53.096),cos=Math.cos(angle),sin=Math.sin(angle);
const centre=v=>[-392.448+5.65*cos+v*sin,256.756-5.65*sin+v*cos];
const toeApproach=centre(-6.25),stop=centre(-4.09);
const matches=(a,b)=>Math.abs(a[0]-b[0])<.001&&Math.abs(a[1]-b[1])<.001;
function passage(id,points){
 if(id!==source||surveyed?.length!==2||points.length!==2)return null;
 const [road,wall]=surveyed,[a,b]=points;
 if(matches(a,road)&&matches(b,wall))return [a,toeApproach,stop];
 if(matches(b,road)&&matches(a,wall))return [stop,toeApproach,b];
 return null;
}
// The stone flight supplies its own visible and walkable finish beyond the toe.
const paving=surveyed&&[surveyed[0],toeApproach,centre(-5.15)];
if(way){
 const coordinates=passage(source,surveyed);
 if(coordinates){
  const xs=coordinates.map(p=>p[0]),zs=coordinates.map(p=>p[1]);
  way.properties.modelPlan={type:'LineString',coordinates};
  way.properties.modelPlanBounds=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
 }
}
Y.ShaoyuanRestaurantApproach={source,way,passage,paving};
})(YY);
