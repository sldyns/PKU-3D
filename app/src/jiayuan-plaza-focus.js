/* 2024 south plaza installation. The near return is fitted against the
 * colonnade in the finished photograph. The entrance aisle stays open. */
(function(Y){
'use strict';
const G=Y.Geo,M=Y.M;
// With the colonnade as a scale reference the eight resolved top faces
// fit an approximately common height. The rim on the older folded leaf is 2 mm.
const pavement=.036,dividerHeight=.65,dividerPrefix='jiayuan181-leaf-divider-';
const door=[-191.668,585.084],east=[.999594,-.028494],south=[.028494,.999594];
function world(u,v){return [door[0]+u*east[0]+v*south[0],door[1]+u*east[1]+v*south[1]];}
const oldSlot=[-205.8,600.2],planeLeaf=[-203.40,595.31];
function handles(key){return key.startsWith(dividerPrefix);}
function fit(key,source,spatial,geometry){
 if(!handles(key))return null;
 // Both the cache and procedural builder supply the same three world-space
 // parts. Read the actual extent so a fitted mesh can pass through again.
 let zmin=Infinity,zmax=-Infinity;
 for(let i=2;i<geometry.v.length;i+=8){zmin=Math.min(zmin,geometry.v[i]);zmax=Math.max(zmax,geometry.v[i]);}
 const centre=(zmin+zmax)*.5;
 if(Math.abs(centre-planeLeaf[1])<.05)return null;
 if(source.length!==28||source[21]!==181||Math.abs(centre-oldSlot[1])>.05)throw Error('Unexpected Jiayuan divider geometry');
 const v=new Float32Array(geometry.v);
 for(let i=0;i<v.length;i+=8){
  v[i]=planeLeaf[0]+(v[i]-oldSlot[0])*1.12;
  v[i+1]=pavement+Math.min(v[i+1],.46)*dividerHeight/.46+Math.max(0,v[i+1]-.46);
  v[i+2]=planeLeaf[1]+(v[i+2]-oldSlot[1])*1.12;
 }
 const mesh={...geometry,v};
 return {data:source,spatial:Y.Visibility.prepare(source,mesh),geometry:mesh,count:1};
}
// Parametric leaves in plan, with crowned folded rims. Each blade of the
// bamboo and compound forms has its own side walls.
function blade(width,length,bend=0){
 const ring=[];
 for(let i=0;i<=12;i++){const v=i/12;ring.push([bend*Math.sin(Math.PI*v)+width*Math.pow(Math.sin(Math.PI*v),.87)*.5,(v-.5)*length]);}
 for(let i=11;i>0;i--){const v=i/12;ring.push([bend*Math.sin(Math.PI*v)-width*Math.pow(Math.sin(Math.PI*v),.87)*.5,(v-.5)*length]);}
 return ring;
}
function fan(){
 const ring=[[0,-.49],[.038,-.23]];
 for(let i=0;i<=18;i++){
  const angle=-1.22+i*2.44/18,r=.68-.07*(i===9)+.014*Math.cos(i*Math.PI);
  ring.push([r*Math.sin(-angle),-.24+r*Math.cos(angle)]);
 }
 ring.push([-.038,-.23]);return ring;
}
const broad=blade(.85,1.01,.07),narrow=blade(.32,1.05,.085),fanLeaf=fan();
function form(ring,x,z,rotation){
 const c=Math.cos(rotation),s=Math.sin(rotation);
 return ring.map(([u,v])=>[x+c*u+s*v,z-s*u+c*v]);
}
const bamboo=[form(narrow,-.20,0,-.53),form(narrow,.12,.05,.18),form(blade(.23,.66,.03),.33,-.18,.8)];
const shapes=[
 [-205.56,588.31,1,-.4,[broad]],[-205.07,589.99,.74,.26,[fanLeaf]],
 [-204.67,591.64,1.15,-.34,bamboo],[-204.05,593.55,1.38,.57,[broad]],
 [-202.45,596.91,1.05,-.56,[fanLeaf]],[-200.69,597.06,1,1.1,bamboo],
 [-198.46,597.34,1.15,.72,[broad]]
];
function emit(engine){
 const add=(key,g,tone,mat)=>engine.add(key,g,M.identity(),tone,[mat,181,0,0]);
 // The existing gallery slab ends 1.46 m from the inner doors.
 const outline=[[-19,1.33],[19,1.33],[19,12.75],[-14,12.75],[-18.7,11.9]].map(([u,v])=>world(u,v));
 const floor=G.polygon(outline,pavement);
 for(let i=0;i<floor.v.length;i+=8){
  const dx=floor.v[i]-door[0],dz=floor.v[i+2]-door[1];
  floor.v[i+6]=(dx*east[0]+dz*east[1])*1.12;floor.v[i+7]=(dx*south[0]+dz*south[1])*1.12;
 }
 add('site-walk-jiayuan181-forecourt',floor,'#c5bfb2',55);
 const sides=new G.Geometry(),rims=new G.Geometry(),caps=new G.Geometry();
 for(const [x,z,width,angle,leaves] of shapes)for(const leaf of leaves){
  const h=dividerHeight,outside=form(leaf.map(([u,v])=>[u*width,v*width]),x,z,angle);
  const centre=outside.reduce(([a,b],[u,v])=>[a+u/outside.length,b+v/outside.length],[0,0]);
  const inside=outside.map(([u,v])=>[centre[0]+(u-centre[0])*.965,centre[1]+(v-centre[1])*.965]);
  const area=outside.reduce((sum,[u,v],i)=>{const b=outside[(i+1)%outside.length];return sum+u*b[1]-v*b[0];},0);
  if(area<0){outside.reverse();inside.reverse();}
  const pt=([a,b],y)=>[a,y+pavement,b];
  for(let i=0;i<outside.length;i++){
   const j=(i+1)%outside.length;
   sides.quad(pt(outside[i],-.014),pt(outside[i],h-.009),pt(outside[j],h-.009),pt(outside[j],-.014));
   rims.quad(pt(outside[i],h-.009),pt(inside[i],h),pt(inside[j],h),pt(outside[j],h-.009));
  }
  caps.v.push(...G.polygon(inside,h+pavement).v);
 }
 add('site-verge-jiayuan181-divider-edge',sides,'#858781',9);
 add('site-verge-jiayuan181-divider-rim',rims,'#c1c2bb',9);
 add('site-verge-jiayuan181-divider-cap',caps,'#afb0a9',9);
}
Y.JiayuanPlazaFocus={emit,handles,fit};
})(YY);
