/* South court of the Yingjie Exchange Center. The four vertices of OSM
 * pedestrian area 1192032410 register the diamond visible on both the May
 * 2025 and November 2026 imagery releases. Their native offsets differ by
 * several metres. The clear paving, planted margins, inlay widths and
 * stone colours are image fits. The south-west tree bed stays open. */
(function(Y){
'use strict';
const owner=184,field='yingjie-plaza-flags',centre='yingjie-plaza-diamond',inlay='yingjie-plaza-inlay';
const handles=key=>key===field||key===centre||key===inlay;
const yaw=Math.atan2(.0507,.9987),axis=Y.M.transform([322.7987,0,287.6693],[1,1,1],yaw);
function world(u,v){
 return [axis[12]+axis[0]*u+axis[8]*v,axis[14]+axis[2]*u+axis[10]*v];
}
// South distance and clear west/east margins in the entrance frame.
const rows=[
 [16,-11.1,2],[21.25,-11.1,2],[27.3,-10.4,2.2],[34.8,-17,9],
 [35.5,-20,13],[46,-20,13],[47.2,-16.3,9],[50,-13,5.8],
 [54,-10.2,3.6],[62.2,-10.2,3.6]
];
const sections=rows.slice(1).map(([v,l,r],i)=>{
 const [start,west,east]=rows[i];
 return [world(west,start),world(east,start),world(r,v),world(l,v)];
});
function cut(rings){
 const points=rings.flat(),xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
 return {bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],cutPolygons:rings};
}
const soilCut=cut(sections);
let controls;
function mapped(){
 if(controls)return controls;
 const feature=id=>Y.CAMPUS.features.find(f=>f.properties.pickId===id);
 const diamond=feature(743).geometry.coordinates[0].slice(0,-1);
 const ribbons=[754,755].map(id=>{
  const f=feature(id),v=Float32Array.from(Y.Geo.ribbon(f.geometry.coordinates,f.properties.width,.12).v);
  return [40,16,8,0].map(i=>[v[i],v[i+2]]);
 });
 const diamondCut=cut([diamond.slice().reverse()]);
 // No other mapped area lies within this rectangle. Extending it by 2 cm
 // also removes Float32 edge slivers of the old surface after terrain clipping.
 const [l,n,r,s]=diamondCut.bounds,margin=.02;
 const original=cut([[[l-margin,n-margin],[r+margin,n-margin],[r+margin,s+margin],[l-margin,s+margin]]]);
 controls={diamond,diamondCut,original,paths:cut(ribbons)};
 return controls;
}
function trim(key,v,excavate){
 if(key==='campus-land-pond-ground-cut-2')return excavate(v,soilCut);
 if(key.startsWith('road-plazas'))return excavate(v,mapped().original);
 if(!handles(key))return v;
 const {diamondCut,paths}=mapped();
 // Preserve both original paths, including the full grade of the northern
 // approach. Only the field surrounds the flush independent inlay panels.
 return excavate(key===field?excavate(v,diamondCut):v,paths);
}
const middle=(a,b)=>a.map((value,i)=>(value+b[i])/2);
// These breaks preserve the grade of the existing northern path. On the
// diamond only its two sub-metre tips ease up to the 2 cm higher path caps.
const levels=[[16,.02],[17.25,.02],[21.25,.12],[30.55,.12],[31.50,.10],[49,.10],[49.96,.12],[62.2,.12]];
const station=p=>(p[0]-axis[12])*axis[8]+(p[1]-axis[14])*axis[10];
function split(ring,end){
 const before=[],after=[];
 let a=ring[ring.length-1],da=station(a)-end;
 for(const b of ring){
  const db=station(b)-end;
  if(da*db<0){
   const t=da/(da-db),join=a.map((x,i)=>x+t*(b[i]-x));
   before.push(join);after.push(join);
  }
  if(db<=0)before.push(b);
  if(db>=0)after.push(b);
  a=b;da=db;
 }
 return [before,after];
}
function face(g,ring){
 for(let i=1;i<levels.length&&ring.length>=3;i++){
  const [start,lo]=levels[i-1],[end,hi]=levels[i];
  const [part,rest]=i===levels.length-1?[ring,[]]:split(ring,end);
  if(part.length>=3){
   const pts=part.map(([x,z])=>[x,lo+(hi-lo)*(station([x,z])-start)/(end-start),z]);
   for(let j=2;j<pts.length;j++)g.tri(pts[0],pts[j-1],pts[j]);
  }
  ring=rest;
 }
}
function emit(engine){
 const flags=new Y.Geo.Geometry(),stone=new Y.Geo.Geometry(),bands=new Y.Geo.Geometry();
 for(const [a,b,c,d] of sections)face(flags,[a,d,c,b]);
 const {diamond}=mapped(),origin=middle(middle(diamond[0],diamond[2]),middle(diamond[1],diamond[3]));
 const shrink=(poly,f)=>poly.map(p=>p.map((x,i)=>origin[i]+f*(x-origin[i])));
 const inner=shrink(diamond,.973),square=inner.map((p,i)=>middle(p,inner[(i+1)%4])),panel=shrink(square,.969);
 for(let i=0;i<4;i++){
  const j=(i+1)%4,k=(i+3)%4;
  face(bands,[diamond[i],diamond[j],inner[j],inner[i]]);
  face(stone,[square[k],inner[i],square[i]]);
  face(bands,[square[i],square[j],panel[j],panel[i]]);
 }
 face(stone,panel);
 for(const [key,g,color] of [[field,flags,'#c6b9ab'],[centre,stone,'#bba497'],[inlay,bands,'#8f827c']])
  engine.add(key,g,Y.M.identity(),color,[7,owner,0,0]);
}
Y.YingjiePlazaGround={emit,handles,trim};
})(YY);
