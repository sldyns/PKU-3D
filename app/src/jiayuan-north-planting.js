/* Jiayuan north. The 2020 completion view resolves a low roadside trough,
 * raised shrub boxes beside the projecting landing and a bed by the west
 * steps. The 2025 walk shows a low planted edge beside the northeast flight.
 * Scale and planting heights are fitted to the terrace and staircase ends. */
(function(Y){
'use strict';
const id=181,prefix='jiayuan181-north-planting-';
const beds=[
 // u0, u1, roadside v, building-side v, kerb top, foliage above soil.
 [2.80,10.30,-2.42,-1.19,.57,.61],
 [2.80,9.13,-3.55,-2.47,.32,.19],
 [24.16,33.74,-4.44,-3.10,.34,.16],
 [24.34,28.74,-2.98,-1.20,.60,.57],
 [29.06,33.47,-2.98,-1.20,.60,.57],
 [64.18,68.96,-3.42,-1.20,.49,.37]
];
function point(u,h,v){
 const [x,z]=Y.JiayuanNorthTerrace.point(u,v);
 return [x,h,z];
}
function rim(u0,u1,v0,v1,h,inset=0){
 return [[u0+inset,v0+inset],[u0+inset,v1-inset],[u1-inset,v1-inset],[u1-inset,v0+inset]]
  .map(([u,v])=>point(u,h,v));
}
function emit(engine){
 const stone=new Y.Geo.Geometry(),soil=new Y.Geo.Geometry(),hedge=new Y.Geo.Geometry(),low=new Y.Geo.Geometry();
 const random=Y.M.rng(1812020),lip=.115;
 for(const [u0,u1,v0,v1,cap,height] of beds){
  const base=rim(u0,u1,v0,v1,-.28),top=rim(u0,u1,v0,v1,cap);
  const inner=rim(u0,u1,v0,v1,cap,lip),earth=rim(u0,u1,v0,v1,cap-.07,lip);
  for(let i=0;i<4;i++){
   const j=(i+1)%4;
   stone.quad(base[i],base[j],top[j],top[i]);
   stone.quad(top[i],top[j],inner[j],inner[i]);
   stone.quad(inner[i],inner[j],earth[j],earth[i]);
  }
  soil.quad(...earth);
  const leaves=height>.45?hedge:low,soilHeight=cap-.07;
  const slices=Math.ceil((u1-u0)/.29),profile=[[0,.03],[.025,.63],[.16,.94],[.53,1],[.84,.93],[.975,.67],[1,.03]];
  let previous;
  for(let j=0;j<=slices;j++){
   const u=u0+.22+(u1-u0-.44)*j/slices;
   const section=profile.map(([a,b])=>point(u,soilHeight+height*b*(.89+.15*random()),v0+.20+(v1-v0-.40)*a));
   if(previous)for(let k=1;k<section.length;k++)leaves.quad(previous[k-1],previous[k],section[k],section[k-1]);
   if(j===0||j===slices){
    const face=j===0?section:section.slice().reverse();
    for(let k=2;k<face.length;k++)leaves.tri(face[0],face[k],face[k-1]);
   }
   previous=section;
  }
 }
 for(const [key,g,colour,material] of [['rim',stone,'#a4a39a',24],['earth',soil,'#71604d',38],
   ['shrubs',hedge,'#485b41',33],['low',low,'#778052',33]])
  engine.add(prefix+key,g,Y.M.identity(),colour,[material,id,0,0]);
}
function footprints(){
 return beds.map(([u0,u1,v0,v1])=>[[u0,v0],[u0,v1],[u1,v1],[u1,v0],[u0,v0]].map(p=>Y.JiayuanNorthTerrace.point(...p)));
}
Y.JiayuanNorthPlanting={emit,footprints};
})(YY);
