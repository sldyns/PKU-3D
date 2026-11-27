/* Southwest Associated University memorial, double plinth only.
 * Front width profile adapted from the project's Rodin reconstruction of
 * 如沐西风's Commons photograph, CC BY-SA 3.0. See docs/LICENSING.md.
 * Depth comes from the existing campus model; the frontal image cannot
 * constrain it. Keep the separate inscribed shaft and its physical height. */
(function(Y){'use strict';
const feature=Y.CAMPUS?.features?.find(f=>f.properties.id==='node/8156964568'&&f.properties.pickId===1115);
if(!feature)return;
// Local height, width relative to the 1.08 m shaft, depth in metres.
// Sections through the reconstruction at 1%, 3.5%, 5%, 6.3%, 10.5%,
// 11.6%, 12.5%, 15.8% of total height locate the two lips and waist.
const profile=[
 [0,1.484,1.44],[.117,1.482,1.44],[.165,1.357,1.25],
 [.209,1.289,1.12],[.348,1.289,1.12],[.384,1.395,1.19],
 [.414,1.476,1.26],[.522,1.480,1.26],[.556,1.425,1.22],[.560,1.418,1.21]
];
const old=[[1.92,.16,1.44],[1.43,.28,1.12],[1.65,.15,1.26]];
function oldRows(rows){
 const found=[];
 for(let i=0;i<rows.length;i+=28){
  if(rows[i+21]!==1115||rows[i+20]!==10)continue;
  const idx=old.findIndex(([w,h,d])=>Math.abs(rows[i]-w)<.0001&&Math.abs(rows[i+5]-h)<.0001&&Math.abs(rows[i+10]-d)<.0001);
  if(idx>=0)found.push([idx,i]);
 }
 return found.length===3&&new Set(found.map(p=>p[0])).size===3?found.map(p=>p[1]):[];
}
function emit(engine){
 const g=new Y.Geo.Geometry();
 const rings=profile.map(([h,w,d])=>{
  const x=w*1.08/2,z=d/2;
  return [[-x,h,-z],[-x,h,z],[x,h,z],[x,h,-z]];
 });
 for(let i=1;i<rings.length;i++)for(let j=0;j<4;j++){
  const n=(j+1)%4;g.quad(rings[i-1][j],rings[i-1][n],rings[i][n],rings[i][j]);
 }
 g.quad(...rings[rings.length-1]);g.quad(...rings[0].slice().reverse());
 const [x,z]=feature.properties.centre,m=Y.M.transform([x,.10,z],[1,1,1],feature.properties.rotation||0);
 engine.add('lianda1115-profiled-seat',g,m,'#b5b4a5',[10,1115,0,0]);
}
Y.LiandaSteleSeat={oldRows,emit};
})(YY);
