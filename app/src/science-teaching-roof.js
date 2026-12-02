/* Huang Ting Fang Building. The 2025-04-23 and 2026-01-11 aerials resolve
 * three hipped ranges, the plant deck and an enclosed, recessed court. The
 * two street elevations set the east and west eave heights independently.
 * The ridge heights, plant heights and depth of the court are estimates. */
(function(Y){
'use strict';
const west=-67.89,east=3.085,north=-25.66,northRidge=-14.88;
const court={west:-45.7,east:-21.5,north:13.4,south:39.3,floor:14.25};
const deck=19.55,southLink=18.05;
const faces=[];
const northPlan=[[west,north],[east,north],[east,-6.45],[west,-3.44]];
const westPlan=[[-67.79,3.58],[-46.25,3.58],[-46.25,46.75],[-67.26,47.51]];
const eastPlan=[[-17.95,2.02],[3.05,2.02],[3.05,44.65],[-17.95,44.65]];
const rectangle=(u,t,v,s)=>[[u,t],[v,t],[v,s],[u,s]];
const northPlant=[
 rectangle(-57.3,-6.7,-49.85,0),rectangle(-49.85,-12.3,-12.65,0),rectangle(-12.65,-6.7,-6.72,0)
];
const signed=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
function split(polygon,a,b){
 const inside=[],outside=[];
 let prev=polygon.at(-1),old=signed(a,b,prev);
 for(const p of polygon){
  const next=signed(a,b,p);
  if(old*next<0){
   const q=prev.map((v,i)=>v+(p[i]-v)*old/(old-next));inside.push(q);outside.push(q);
  }
  if(next>=0)inside.push(p);
  if(next<=0)outside.push(p);
  prev=p;old=next;
 }
 return [inside,outside];
}
// Both the emitted triangles and the upper limit for the native-shell trim
// come from this partition. No deck is drawn underneath any of the three hips.
function remove(polygon,outline){
 if(outline.some((a,i)=>polygon.every(p=>signed(a,outline[(i+1)%outline.length],p)<=1e-8)))return [polygon];
 const result=[];let rest=polygon;
 for(let i=0;i<outline.length&&rest.length>=3;i++){
  const [inside,outside]=split(rest,outline[i],outline[(i+1)%outline.length]);
  if(outside.length>=3)result.push(outside);
  rest=inside;
 }
 return result;
}
function surface(name,polygon,cutouts=[]){
 let pieces=[polygon];
 for(const cut of cutouts)pieces=pieces.flatMap(p=>remove(p,cut));
 for(const p of pieces)for(let i=2;i<p.length;i++){
  const tri=[p[0],p[i-1],p[i]],area=signed(...tri);
  if(Math.abs(area)>1e-8)faces.push({name,tri:area>0?tri:[tri[0],tri[2],tri[1]]});
 }
}
// The historic west eave slabs reach four metres inboard. Keep the short
// ends level over the slabs before the roof meets the lower inner eave.
function westEave(a,b){
 const u=-63.08;
 return [u,a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]),23.075];
}
function longitudinalHip(plan,levels,first,last){
 const [a,b,c,d]=plan.map((p,i)=>[...p,levels[i]]);
 const ends=plan===westPlan?[[a,westEave(a,b),first],[westEave(a,b),b,first],
  [d,westEave(d,c),last],[westEave(d,c),c,last]]:[[a,b,first],[c,d,last]];
 const polygons=[...ends,[b,c,last,first],[d,a,first,last]];
 // Split the quadrilateral before clipping: the opposing masonry elevations
 // differ, so all lookup and rendering operations must use the same diagonal.
 for(const p of polygons)for(let i=2;i<p.length;i++)surface('tile',[p[0],p[i-1],p[i]]);
}
// The short north-facing return belongs to the same level eave as the east
// gallery. Register this final span separately from the taller western eave.
const [nw,ne,se,sw]=northPlan,turn=-17.95;
const frontT=sw[1]+(se[1]-sw[1])*(turn-west)/(east-west);
const ridgeW=[-56.85,-14.54,26.44],ridgeE=[-6.25,northRidge,20.38];
const ridgeTurn=[turn,ridgeW[1]+(ridgeE[1]-ridgeW[1])*(turn-ridgeW[0])/(ridgeE[0]-ridgeW[0]),20.38];
const nw3=[...nw,23.075],ne3=[...ne,16.945],sw3=[...sw,23.075],se3=[...se,16.945];
for(const p of [[nw3,sw3,ridgeW],[ne3,ridgeE,se3],
 [ridgeW,nw3,westEave(nw3,ne3)],[ridgeW,westEave(nw3,ne3),[turn,north,16.945],ridgeTurn],[[turn,north,16.945],ne3,ridgeE,ridgeTurn],
 [ridgeW,sw3,westEave(sw3,se3)],[ridgeW,westEave(sw3,se3),[turn,frontT,16.945],ridgeTurn],[[turn,frontT,16.945],ridgeTurn,ridgeE,se3]]){
 for(let i=2;i<p.length;i++)surface('tile',[p[0],p[i-1],p[i]],northPlant);
}
longitudinalHip(westPlan,[23.075,20.10,20.10,23.075],[-56.9,13.45,25.16],[-56.68,36.5,25.16]);
longitudinalHip(eastPlan,[17.365,17.365,17.365,17.365],[-6.72,12.42,20.82],[-6.72,34.15,20.82]);
const covered=[northPlan,westPlan,eastPlan];
function flat(name,u,t,v,s,h,cutouts=covered){
 surface(name,rectangle(u,t,v,s).map(p=>[...p,h]),cutouts);
}
// The exposed equipment terrace interrupts only the southern slope of the
// transverse range. Two lower link roofs meet the photographed entrance glass.
for(const outline of northPlant){
 let plant=outline.map(p=>[...p,deck]);
 for(let i=0;i<northPlan.length;i++)[plant]=split(plant,northPlan[i],northPlan[(i+1)%northPlan.length]);
 surface('plant-deck',plant);
}
flat('link',-65.52,-12.3,-57.3,3.58,18.855);
flat('link',-6.72,-12.3,1.61,2.02,14.085);
flat('plant-deck',-57.3,-12.3,-6.72,3.58,deck);
flat('plant-deck',-46.25,3.58,-17.95,court.north,deck);
flat('plant-deck',-46.25,court.north,court.west,court.south,deck);
flat('plant-deck',court.east,court.north,-17.95,court.south,deck);
flat('court',court.west,court.north,court.east,court.south,court.floor);
flat('link',-46.25,court.south,-9.81,46.75,southLink);
function elevation(face,u,t,epsilon=1e-8){
 const [a,b,c]=face.tri,p=[u,t],area=signed(a,b,c);
 const x=signed(b,c,p)/area,y=signed(c,a,p)/area,z=1-x-y;
 if(x< -epsilon||y< -epsilon||z< -epsilon)return null;
 return x*a[2]+y*b[2]+z*c[2];
}
function height(u,t){
 let result=null;
 for(const f of faces){
  const h=elevation(f,u,t);
  if(h!==null&&(result===null||h>result))result=h;
 }
 return result;
}
const edgesU=[west,-67.26,-65.52,-63.08,-57.3,-56.85,-49.85,-46.25,court.west,court.east,-17.95,-12.65,-9.81,-6.72,-6.25,1.61,east,3.05];
const edgesT=[north,-24.95,northRidge,-12.3,-6.7,-6.45,-3.44,2.02,3.58,12.42,court.north,34.15,36.5,court.south,44.65,46.75,47.51];
const palette={tile:['#81817c',19],'plant-deck':['#b2b2a8',24],link:['#a0a198',24],
 court:['#8d8e81',24],wall:['#a3a19a',18],edge:['#82847e',29],plant:['#c5c6bc',29],curb:['#878b83',29]};
function emit(engine){
 const g=Object.fromEntries(Object.keys(palette).map(k=>[k,new Y.Geo.Geometry()]));
 const point=p=>Y.ScienceTeachingEastWings.point(p[0],p[1],p[2]);
 for(const {name,tri:[a,b,c]} of faces)g[name].tri(point(a),point(c),point(b));
 // Find the adjoining top at each exposed edge interval. Split at all surface
 // vertices on the edge; an adjoining court or plant deck may end mid-facet.
 const vertices=faces.flatMap(f=>f.tri);
 for(const face of faces)for(let i=0;i<3;i++){
  const a=face.tri[i],b=face.tri[(i+1)%3],dx=b[0]-a[0],dz=b[1]-a[1];
  const len=Math.hypot(dx,dz),sub=[0,1];
  for(const q of vertices){
   if(Math.abs(signed(a,b,q))>len*1e-6)continue;
   const t=((q[0]-a[0])*dx+(q[1]-a[1])*dz)/(len*len);
   if(t>1e-7&&t<1-1e-7)sub.push(t);
  }
  sub.sort((a,b)=>a-b);
  const at=f=>a.map((v,j)=>v+(b[j]-v)*f);
  for(let j=1;j<sub.length;j++){
   if(sub[j]-sub[j-1]<1e-7)continue;
   const l=at(sub[j-1]),r=at(sub[j]),m=at((sub[j]+sub[j-1])/2);
   const offset=[m[0]+dz/len*.002,m[1]-dx/len*.002];
   const neighbor=faces.find(f=>elevation(f,...offset)!==null);
   const lower=p=>neighbor?elevation(neighbor,p[0],p[1],1e-5):p[2]-.18;
   const h1=lower(l),h2=lower(r);
   if(h1===null||h2===null||Math.max(l[2]-h1,r[2]-h2)<.002)continue;
   g[neighbor?'wall':'edge'].quad(point(l),point(r),point([r[0],r[1],h2]),point([l[0],l[1],h1]));
  }
 }
 // At the south street the OSM wall steps north at the eastern range.
 // Return the overhang to the original street wall. Set its narrow backing
 // inside the existing facade so that the glazed western upper storey reads
 // through to the end. The west and east side galleries supply their soffits.
 function southReturn(left,right,innerLeft,innerRight,bottom){
  const end=p=>point([p[0],p[1],p[2]-.18]),low=(p,h)=>point([p[0],p[1],h]);
  g.edge.quad(end(left),end(right),end(innerRight),end(innerLeft));
  g.wall.quad(end(innerRight),end(innerLeft),low(innerLeft,bottom),low(innerRight,bottom));
 }
 const southWest=[...westPlan[3],23.075],southInner=[...westPlan[2],20.10],corner=westEave(southWest,southInner);
 southReturn(southWest,corner,[-65,46.56,23.075],[-63.08,46.54,23.075],18.8);
 southReturn(corner,southInner,[-63.08,46.54,23.075],[-46.25,46.46,20.10],18.8);
 southReturn([-46.25,46.75,southLink],[-9.81,46.75,southLink],
  [-46.25,46.46,southLink],[-9.81,46.16,southLink],17.4);
 southReturn([-9.81,44.65,17.365],[3.05,44.65,17.365],
  [-9.81,44.04,17.365],[1.24,44.04,17.365],13.85);
 // Multiple acquisition dates resolve one bank of broad covers near the
 // northern edge and three square caps on the south of the plant deck.
 // The finer vents and services are below the source's resolving power.
 function cover(u,t,w,d,h){
  const rim=rectangle(u-w/2,t-d/2,u+w/2,t+d/2);
  const cap=rectangle(u-w/2+.10,t-d/2+.10,u+w/2-.10,t+d/2-.10);
  const base=p=>point([...p,deck]),lip=p=>point([...p,deck+.18]),top=p=>point([...p,deck+h]);
  for(let i=0;i<4;i++){
   const j=(i+1)%4;
   g.curb.quad(lip(rim[i]),lip(rim[j]),base(rim[j]),base(rim[i]));
   g.plant.quad(top(cap[i]),top(cap[j]),lip(rim[j]),lip(rim[i]));
  }
  g.plant.quad(...cap.map(top).reverse());
 }
 for(const [u,w] of [[-47.75,2.05],[-44.38,2.25],[-40.32,2.35],[-36.70,2.36],[-32.79,2.48],[-29.13,2.05],[-25.82,2.34],[-22.16,2.50],[-18.42,2.43],[-15.10,2.15]])cover(u,-9.62,w,4.45,.76);
 for(const u of [-40.4,-33.35,-26.0])cover(u,8.02,2.87,3.05,.57);
 // The orthophotos show three elongated parallel plant housings west of the
 // central roof and one broad housing to its east. Keep their rectangular
 // footprints and the service aisles between them.
 for(const u of [-55.25,-52.46,-49.05])cover(u,-1.15,1.37,8.65,.84);
 cover(-19.78,-.75,2.75,9.10,.84);
 for(const [name,mesh] of Object.entries(g))if(mesh.v.length){
  const [color,material]=palette[name];engine.add('science-teaching-roof-'+name,mesh,Y.M.identity(),color,[material,183,0,.5]);
 }
}
// Extend the building's orbit bounds to the fitted ridges. The west-front
// observation has its own camera and the original footprint sets the body scale.
const place=Y.CAMPUS?.features.find(f=>f.properties.pickId===183);
if(place?.properties.displayBounds46){
 const p=place.properties,bounds=p.displayBounds46.slice();
 for(const {tri} of faces)for(const [u,t,h] of tri){
  const [x,,z]=Y.ScienceTeachingEastWings.point(u,t,h);
  bounds[0]=Math.min(bounds[0],x);bounds[2]=Math.min(bounds[2],z);
  bounds[3]=Math.max(bounds[3],x);bounds[4]=Math.max(bounds[4],h);bounds[5]=Math.max(bounds[5],z);
 }
 p.displayBounds46=bounds;p.modelEnvelopeHeight=bounds[4];
 p.heightSource='东侧檐高按科学路街景拟合，屋脊位置参照航片。';
 p.scopeNote='东院台阶和门廊按街景拟合。屋脊和设备平台取自航片，内院深度为估计值。';
}
Y.ScienceTeachingRoof={emit,height,edgesU,edgesT};
})(YY);
