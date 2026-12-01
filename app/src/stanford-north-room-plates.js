/* South-facing doors of the low wings on the Stanford courtyard's north side.
   https://fsi9-prod.s3.us-west-1.amazonaws.com/s3fs-public/sc-2512_2.jpg
   https://tracyturnerdesign.com/portfolio/items/favorit/ (figures 8 and 10).
   The door-side holders have brass headers and pale inserts. The photographs
   leave the two room numbers unresolved. */
(function(Y){
'use strict';
const wings=[
 {id:369,x:-67.063,z:-501.7596,yaw:.13727375,front:2.50325,door:-1.53045,width:1.06},
 {id:371,x:-39.5674,z:-505.6895,yaw:.1484331,front:2.45373,door:1.60545,width:1.11}
];
function emit(engine){
 const box=Y.Geo.box();
 for(const wing of wings){
  const {id,x,z,yaw,front,door,width}=wing,cos=Math.cos(yaw),sin=Math.sin(yaw);
  function part(key,u,y,depth,w,h,d,color,material){
   const pose=Y.M.transform([x+cos*u+sin*(front+depth),y,z-sin*u+cos*(front+depth)],[w,h,d],yaw);
   engine.add('stanford-north-'+key,box,pose,color,[material,id,0,0]);
  }
  // The upper glazed opening and lattice are retained. Extend its outer bay
  // down to the raised threshold, matching the photographed paneled door.
  const foot=.622,rail=1.445,height=rail-foot,center=(rail+foot)/2;
  part('door',door,center,.145,width,height,.085,'#713d32',6);
  for(const side of [-1,1]){
   const leaf=door+side*width/4;
   part('door',leaf,center,.191,width/2-.08,height-.14,.035,'#854434',6);
   part('door',door+side*(width/2-.022),center,.202,.044,height,.082,'#854434',6);
  }
  // Both low-wing holders are on masonry between the outer door and
  // the next window. Each holder is 0.15 m wide and 0.27 m high.
  const u=door/2,y=2.052;
  part('room-plate',u,y,.008,.15,.27,.016,'#9f7c54',29);
  part('room-plate',u,y-.043,.0175,.14,.173,.003,'#deddd7',29);
 }
}
Y.StanfordNorthRoomPlates={emit};
})(YY);
