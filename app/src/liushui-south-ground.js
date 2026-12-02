/* Relief grading and walk support for Liu Shui Building's south entrance. */
(function(Y){'use strict';
function approach(){
 const road=Y.CAMPUS?.features.find(f=>f.properties.id==='way/1111656405');
 return Y.Building004?.southApproach(road);
}
// The slab-side ends of the fitted connector define the south facade frame.
function southPoint(u,n){
 const {walk}=approach(),a=walk[0],b=walk[3],dx=b[0]-a[0],dz=b[1]-a[1];
 const len=Math.hypot(dx,dz),along=u-Y.Building004.southCoord(a)[0];
 return [a[0]+(along*dx-n*dz)/len,a[1]+(along*dz+n*dx)/len];
}
// Keep the planted strip on either side of the existing 2.4 m approach.
const forecourtKey='004-south-forecourt',approachKey='004-south-entry-approach';
function southBedding(){
 const layout=approach();
 if(!layout)return null;
 const cutPolygons=[layout.outline.slice(0,-1),layout.walk.slice()].map(ring=>{
  const area=ring.reduce((a,p,i)=>{const q=ring[(i+1)%ring.length];return a+p[0]*q[1]-q[0]*p[1];},0);
  return area>0?ring:ring.reverse();
 });
 const points=cutPolygons.flat(),xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
 return {bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],cutPolygons};
}
// The existing porch slab extends 2.15 m behind the glazing. Only the
// exterior portion participates in walking; its width ends at the solid wings.
const porchRing=()=>[[4,0],[4,-3.65],[21,-3.65],[21,0],[18.3,0],[18.3,.6],
 [15.9,.6],[15.9,0],[4,0]].map(([u,d])=>southPoint(u,d));
function collect(key,geometry,rows,Y,court,wall,paving){
 if(key!==forecourtKey&&key!==approachKey&&key!=='box'&&key!=='cyl8_1')return;
 const near=(a,b)=>Math.abs(a-b)<.002;
 let vertices;
 for(let i=0;i<rows.length;i+=28){
  if(rows[i+21]!==7)continue;
  const m=rows.subarray(i,i+16);
  if(key===forecourtKey||key===approachKey){
   vertices??=geometry().v;
   for(let j=0;j<vertices.length;j+=24){
    const tri=[0,8,16].map(k=>Y.M.apply(m,[vertices[j+k],vertices[j+k+1],vertices[j+k+2],1]).slice(0,3));
    paving(tri);
    if(key===approachKey)court(7,tri);
   }
   continue;
  }
  const [u,depth]=Y.Building004.southCoord([m[12],m[14]]),w=Math.hypot(m[0],m[2]),d=Math.hypot(m[8],m[10]);
  if(u<3.98||u>21.02||depth<0||depth>3.8)continue;
  const top=key==='box'&&near(w,17)&&near(m[5],.2)&&near(d,5.8);
  if(top){
   const y=m[13]+m[5]/2;
   const quad=[[4,0],[21,0],[21,-3.65],[4,-3.65]].map(([x,z])=>{const p=southPoint(x,z);return [p[0],y,p[1]];});
   court(7,[quad[0],quad[1],quad[2]]);court(7,[quad[0],quad[2],quad[3]]);
   continue;
  }
  const post=key==='box'&&near(w,.66)&&near(d,.66)&&near(m[5],3.9);
  const glazing=depth>3.45&&depth<3.72&&m[13]<Y.CampusTerrain.objectHeight(7,m[12],m[14])+3.15;
  if(!post&&!glazing)continue;
  vertices??=geometry().v;
  for(let j=0;j<vertices.length;j+=24)wall(7,[0,8,16].map(k=>
   Y.M.apply(m,[vertices[j+k],vertices[j+k+1],vertices[j+k+2],1]).slice(0,3)));
 }
}

function grade(key,vertices,clipAgainst){
 if(key===approachKey)return {vertices,height(p,ground,objectHeight){
  // The original link rises from .12 at the asphalt to .20 at the slab.
  const weight=Math.max(0,Math.min(1,(p[1]-.12)/.08));
  return ground+.08+weight*(objectHeight(7,p[0],p[2])+.20-ground-.08);
 }};
 if(key!==forecourtKey)return null;
 const layout=approach();if(!layout)return null;
 // Split the original faces at the inner edge of the 8 m road tie before
 // terrain triangulation. Keep the planted rim at +.08 and the road at +.12.
 const [a,b]=layout.roadEdge,dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),scale=8/length;
 const l=[a[0]-dz*scale,a[1]+dx*scale],r=[b[0]-dz*scale,b[1]+dx*scale],split=[];
 for(let i=0;i<vertices.length;i+=24){
  const tri=[0,8,16].map(k=>Array.from(vertices.subarray(i+k,i+k+8)));
  for(const p of [clipAgainst(tri,l,r),clipAgainst(tri,r,l)])
   for(let j=2;j<p.length;j++)split.push(...p[0],...p[j-1],...p[j]);
 }
 return {vertices:new Float32Array(split),height(p,ground){
  const distance=Math.abs(dx*(p[2]-a[1])-dz*(p[0]-a[0]))/length;
  return ground+.08+.04*Math.max(0,1-distance/8);
 }};
}
Y.LiushuiSouthGround={forecourtKey,approachKey,southBedding,grade,collect,
 handles:key=>key===forecourtKey||key===approachKey,get porch(){return {pickId:7,ring:porchRing()};}};
})(YY);
