/* Shaoyuan's official GINKGO entrance photograph shows a continuous red runner
 * and a square dark planter beside either end of the short flight. Their sizes
 * and planting are fitted to the existing entrance, not a planting survey. */
(function(Y){
'use strict';
const G=Y.Geo,M=Y.M,prefix='032-restaurant-candidate-',rotation=Math.atan2(2.676,53.096);
const root=M.transform([-392.448,0,256.756],[1,1,1],rotation);
// The final terrain reaches +0.30 to +0.35 at the centre and ends of the
// bottom nosing. Keep the photographed four treads and the original sill.
const sill=.64,approach=.352,rise=(sill-approach)/4;
function handles(key){return key===prefix+'steps'||key===prefix+'runner';}
function fit(key,data,spatial,geometry){
 if(!handles(key))return null;
 if(data.length!==28||data[21]!==124)throw Error('Unexpected Shaoyuan west restaurant owner');
 const runner=key===prefix+'runner',out=new Float32Array(geometry.v);
 const firstLevel=runner?Math.min(...out.filter((_,i)=>i%8===1)):Math.min(...out.filter((y,i)=>i%8===1&&y>.001));
 if(Math.abs(firstLevel-(approach+rise))<.0001)return null;
 if(Math.abs(firstLevel-.16)>.0001)throw Error('Unexpected Shaoyuan west restaurant tread height');
 for(let j=1;j<out.length;j+=8){
  const y=out[j];if(y===0)continue;
  const tread=Math.round(y/.16);
  // Keep the carpet's original 16 mm top layer and all tread plan positions.
  out[j]=approach+rise*tread+(y-tread*.16);
 }
 const g={...geometry,v:out};
 return {geometry:g,data,count:1,spatial:Y.Visibility.prepare(data,g)};
}
function leaves(){
 const mesh=new G.Geometry(),rng=M.rng(124032);
 // Small overlapping sprays break up the clipped shrub silhouette. A reused
 // inner crown fills the spaces between leaves in the oblique views.
 for(let i=0;i<430;i++){
  const up=rng()*1.86-.86,a=rng()*Math.PI*2,s=Math.sqrt(1-up*up);
  const n=[s*Math.cos(a),up,s*Math.sin(a)],t=[-Math.sin(a),0,Math.cos(a)];
  const b=M.cross(t,n),radius=.91+rng()*.11,centre=M.mul(n,radius);
  const at=(u,v,h)=>M.add(centre,M.add(M.mul(t,u),M.add(M.mul(b,v),M.mul(n,h))));
  const width=.022+rng()*.035,length=.055+rng()*.046;
  const low=at(0,-length,0),high=at(0,length,.017),left=at(-width,0,.035),right=at(width,0,.035);
  mesh.tri(low,left,high);mesh.tri(low,high,right);
 }
 return mesh;
}
function emit(engine){
 const box=G.box(),crown=G.sphere(16,10,.035),sprays=leaves(),branch=G.cylinder(8,.68);
 const draw=(key,mesh,p,scale,color,material,turn=0)=>engine.add(
  'shaoyuan124-'+key,mesh,M.multiply(root,M.transform(p,scale,turn)),color,[material,124,0,0]);
 for(const [u,turn] of [[2.40,.65],[8.90,3.12]]){
  const z=-4.72,top=1.06;
  draw('planter',box,[u,.64,z],[1.0,.84,.90],'#363937',29);
  draw('soil',box,[u,top+.006,z],[.92,.012,.82],'#494438',24);
  draw('stem',branch,[u,top+.012,z],[.045,.47,.045],'#665948',6);
  draw('foliage',crown,[u,1.64,z],[.63,.43,.51],'#405a38',3,turn);
  draw('sprays',sprays,[u,1.64,z],[.66,.47,.54],'#5b7546',3,turn);
 }
 for(let i=0;i<4;i++){
  const top=approach+(i+1)*rise+.016;
  // Show the runner turning down the front edge until it meets the preceding
  // tread. The bottom return meets the sloped forecourt without floating.
  const bottom=i===0?.264:approach+i*rise+.015;
  draw('carpet-riser',box,[5.65,(top+bottom)/2,-5.15+i*.34-.004],
       [4.9*2.95/5.5,top-bottom,.012],'#b73536',24);
 }
}
Y.ShaoyuanRestaurantFront={emit,handles,fit};
})(YY);
