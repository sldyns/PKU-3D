/* Summer leaves along the Humanities Hall side of the Jingchun pond.
 * The university's captioned shoreline photograph shows scattered floating
 * pads in front of taller, cupped leaves. Their locations are illustrative. */
(function(Y){
'use strict';
function blade(lobed){
 const g=new Y.Geo.Geometry(),segments=16,uv=[[.2,-1],[.5,-1],[.8,-1]];
 const center=[0,0,0],middle=[],edge=[];
 for(let i=0;i<segments;i++){
  const a=-2*Math.PI*i/segments,rad=1+.065*Math.sin(3*a+.6)+.035*Math.cos(5*a);
  const outline=.42*rad,fold=.048*Math.sin(3*a+.7)+.029*Math.cos(5*a-.32);
  middle.push([Math.cos(a)*outline*.62,.038+.013*Math.sin(3*a),Math.sin(a)*outline*.57]);
  edge.push([Math.cos(a)*outline,.078+fold*(lobed?1:.5),Math.sin(a)*outline*.93]);
 }
 for(let i=0;i<segments;i++){
  const j=(i+1)%segments;
  // Paired shallow folds, with a small peltate joint at the petiole.
  g.tri(center,middle[i],middle[j],uv);
  g.tri(middle[i],edge[i],edge[j],uv);
  g.tri(middle[i],edge[j],middle[j],uv);
 }
 return g;
}
function sprout(tilt,h){
 const g=new Y.Geo.Geometry(),leaf=blade(h>.2),c=Math.cos(tilt),s=Math.sin(tilt);
 for(let i=0;i<leaf.v.length;i+=8){
  const [x,y,z,nx,ny,nz,u,v]=leaf.v.slice(i,i+8);
  const p=[x,h+y*c-z*s,y*s+z*c],n=[nx,ny*c-nz*s,ny*s+nz*c];
  g.vertex(p,n,[u,v]);
 }
 // Four narrow faces join the visible leaf centre to the waterline.
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2,b=(i+1)*Math.PI/2;
  const base=t=>[.021+.009*Math.cos(t),-.018,.009*Math.sin(t)];
  const top=t=>[.008*Math.cos(t),h,.008*Math.sin(t)];
  const uv=[[.2,-1],[.5,-1],[.8,-1]];
  g.tri(base(a),top(a),top(b),uv);g.tri(base(a),top(b),base(b),uv);
 }
 return g;
}
function emit(engine){
 const pond=Y.Water358;if(!pond)return;
 const ring=pond.ring,bed=[[83.7,-402.8,1.65,3.7],[82.1,-391.4,2.7,5.8],
  [85.7,-382.6,3.5,6.3],[89.4,-373.5,4.1,6.1],[89.2,-363.2,4.6,4.8],[81.6,-357.5,3.1,2.2]];
 const shapes=[sprout(.06,.04),sprout(.35,.25),sprout(-.50,.46),sprout(.61,.49)];
 const palette=['#587b50','#526f4e','#648a5a','#4e7958','#749260'];
 let seed=3580720;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(const [cx,cz,rx,rz] of bed){
  for(let i=0;i<Math.ceil(rx*rz*3.35);i++){
   const radius=Math.sqrt(random()),angle=2*Math.PI*random();
   const x=cx+radius*rx*Math.cos(angle),z=cz+radius*rz*Math.sin(angle);
   // Keep the full blade on water, including at the angled inlet and bank.
   if(!Y.Footprints.insideRing([x,z],ring)||ring.slice(1).some((b,j)=>Y.Footprints.distSegment([x,z],ring[j],b)<.63))continue;
   const type=Math.floor(random()*shapes.length),size=.55+.72*random(),rise=.63+.38*random();
   engine.add('jingchun-lotus-'+type,shapes[type],Y.M.transform([x,pond.H.water,z],[size,rise,size],random()*2*Math.PI),
    palette[Math.floor(random()*palette.length)],[45,pond.pickId,0,0]);
  }
 }
}
Y.JingchunLotus={emit};
})(YY);
