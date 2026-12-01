/* South Gate Station, PKU's May 2024 opening photograph. Tile ends and painted
 * rafter tips follow the fitted, upturned roof above the street-side plaque. */
(function(Y){'use strict';
const owner=137,yaw=Math.atan2(7.606,222.494),u=-9.05;
const origin=[164.069+u*Math.cos(yaw),0,740.678-u*Math.sin(yaw)];
function roof(x,z){
 const t=(z+.45)/1.5;
 return 4.22-.37*t+.38*Math.pow(x/2.35,6)*t*t*t;
}
function emit(engine){
 const G=Y.Geo.Geometry,rolls=new G(),rims=new G(),fascia=new G(),tips=new G();
 // Curve the edge band with the existing tile shell, including its raised ends.
 const edge=1.05;
 for(let i=0;i<40;i++){
  const a=-2.35+4.7*i/40,b=-2.35+4.7*(i+1)/40;
  const face=[a,b].map(x=>[x,roof(x,edge),edge]);
  const lower=face.map(([x,y,z])=>[x,y-.12,z]);
  fascia.quad(lower[0],lower[1],face[1],face[0]);
  fascia.quad([a,roof(a,edge)-.12,edge-.18],[b,roof(b,edge)-.12,edge-.18],lower[1],lower[0]);
 }
 // Use the existing forty longitudinal tile axes. Each roll has a turned-down
 // round mouth and shallow raised rim; the photographed stamp is unresolved.
 const segments=12;
 for(let i=0;i<40;i++){
  const x=-2.30+4.6*i/39,r=.048,y=roof(x,edge)+.023;
  const ring=(k,radius,z)=>[x+radius*Math.cos(k*2*Math.PI/segments),y+radius*Math.sin(k*2*Math.PI/segments),z];
  for(let k=0;k<segments;k++){
   const a=ring(k,r,edge+.035),b=ring(k+1,r,edge+.035),
    c=ring(k,r*.75,edge+.039),d=ring(k+1,r*.75,edge+.039);
   rims.quad(a,b,d,c);
   rolls.tri([x,y,edge+.039],c,d);
   rolls.quad(b,a,ring(k,r,edge),ring(k+1,r,edge));
  }
  for(let k=0;k<segments/2;k++){
   const a=ring(k,r,edge),b=ring(k+1,r,edge),back=p=>[p[0],p[1]+roof(x,edge-.33)-roof(x,edge),edge-.33];
   rolls.quad(b,a,back(a),back(b));
  }
 }
 // Three ranks of green rafter ends recede behind the red edge. Their widths
 // shorten toward the inner bearing, as seen on either side of the plaque.
 for(const [z,width,drop] of [[1.005,4.57,.133],[.82,4.35,.201],[.64,4.16,.268]]){
  // The exposed red seat behind each row brings the rafter tails back into
  // the porch head. It is hidden by the green ends only at individual tips.
  for(let i=0;i<32;i++){
   const a=-width/2+width*i/32,b=-width/2+width*(i+1)/32;
   const seat=x=>[x,roof(x,edge)-drop-.015,z-.10];
   const p=seat(a),q=seat(b),up=([x,y,d])=>[x,y+.12,d],rear=([x,y,d])=>[x,y+.045,d-.24];
   fascia.quad(p,q,up(q),up(p));
   fascia.quad(rear(p),rear(q),q,p);
  }
  for(let i=0;i<27;i++){
   const x=(i/26-.5)*width,a=x-.033,b=x+.033,top=roof(x,edge)-drop+.015;
   const left=[a,top,z],right=[b,top,z],bottomLeft=[a,top-.058,z],bottomRight=[b,top-.058,z],back=p=>[p[0],p[1]+.040,z-.16];
   tips.quad(bottomLeft,bottomRight,right,left);
   fascia.quad(bottomRight,bottomLeft,back(bottomLeft),back(bottomRight));
   fascia.quad(bottomLeft,left,back(left),back(bottomLeft));
   fascia.quad(right,bottomRight,back(bottomRight),back(right));
  }
 }
 const frame=Y.M.transform(origin,[1,1,1],yaw);
 for(const [name,g,color,material] of [['rolled-tile',rolls,'#77817e',2],['tile-rim',rims,'#afb2a7',2],['eave-timber',fascia,'#9b382e',24],['rafter-ends',tips,'#375b4d',24]]){
  engine.add('south-gate-station-'+name,g,frame,color,[material,owner,0,0]);
 }
}
Y.SouthGateStationEaves={emit};
})(YY);
