'use strict';

// The connector and Science Two cadastral envelopes overlap at the east
// passage. A single visible floor supplies both owners' clearance checks.
const {bounds,pavingFaces}=require('./red-lake-guides.cjs').surfaceGeometry;
const {onFinishedPaving}=require('./teaching-health-guides.cjs');
module.exports=function scienceTwoEastWalk(Y){
 const floorKey='science2-east-passage-floor';
 const barriers=new Set(['science2-east-passage-walls','science2-east-passage-soffit','science2-east-passage-piers']);
 const seen=new Set(),passage=Y.ScienceTwoEastPassage;
 const fixtures=new Set(['v19-ground-plinth','v19-facade-frame','v19-window-sill','v19-ac-body','v19-ac-grille','v19-ac-slat','v19-rainpipe']);
 let plinth,shopFront,shopReturn;
 const elevationPrefix='science2-east-elevation-';
 const facadeParts=new Set(['base','head','shop','bronze','wall','unit','fan','bracket']);
 function eastFacade(key,geometry,rows,wall){
  const isBase=key===elevationPrefix+'base',vertices=geometry().v;
  for(let i=0;i<rows.length;i+=28){
   if(rows[i+21]!==26)throw Error('Unexpected Science Two exterior owner');
   const m=rows.subarray(i,i+16),datum=Y.CampusTerrain.objectHeight(26,m[12],m[14]);
   for(let j=0;j<vertices.length;j+=24){
    const tri=[0,8,16].map(k=>Y.M.apply(m,[vertices[j+k],vertices[j+k+1],vertices[j+k+2],1]).slice(0,3));
    const low=Math.min(...tri.map(p=>p[1]))-datum;
    if(low>4.5)continue;
    wall(26,tri);
    if(!isBase||low>.25)continue;
    const local=tri.map(([x,,z])=>passage.local(x,z)),u=local.map(p=>p[0]),v=local.map(p=>p[1]);
    const du=Math.max(...u)-Math.min(...u),dv=Math.max(...v)-Math.min(...v);
    // The base below the glass is one unbroken band. The perpendicular
    // north wall closes the end of the old projecting wing.
    if(du<.002&&dv>20)shopFront={u:u[0],south:Math.max(...v)};
    if(dv<.002&&du>.10)shopReturn=v[0];
   }
  }
 }
 function westFront(key,geometry,rows,wall){
  const terrain=Y.CampusTerrain;
  for(let i=0;i<rows.length;i+=28){
   if(rows[i+21]!==26)continue;
   const m=rows.subarray(i,i+16),datum=terrain.objectHeight(26,m[12],m[14]);
   if(m[13]-.5*m[5]>datum+4.5)continue;
   // All these published native instances are unit boxes aligned with the building.
   const [u,v]=passage.local(m[12],m[14]);
   const at=passage.local(m[12]+m[0],m[14]+m[2]),bt=passage.local(m[12]+m[8],m[14]+m[10]);
   const du=(Math.abs(at[0]-u)+Math.abs(bt[0]-u))/2,dv=(Math.abs(at[1]-v)+Math.abs(bt[1]-v))/2;
   if(u+du<passage.depth-.01||u-du>45.87||v+dv<-.96||v-dv>0)continue;
   if(key==='v19-ground-plinth'){
    if(Math.abs(u-du-passage.depth)<.01&&u+du>44&&u+du<45)plinth={b:u+du,v:v+dv};
    continue;
   }
   const vertices=geometry().v;
   for(let j=0;j<vertices.length;j+=24){
    const tri=[0,8,16].map(k=>Y.M.apply(m,[vertices[j+k],vertices[j+k+1],vertices[j+k+2],1]).slice(0,3));
    wall(26,tri);
   }
  }
 }
 function eastOutline(ring){
  if(!shopFront&&shopReturn==null)return ring;
  if(!shopFront||shopReturn==null)throw Error('Missing Science Two shop base or north return');
  const i=ring.findIndex(p=>p[0]===420.025&&p[1]===300.637);
  if(i<1||ring[i+1]?.[0]!==412.441)throw Error('Review Science Two east courtyard boundary');
  const [top,bottom]=[ring[i-1],ring[i]].map(p=>passage.local(...p));
  const along=(shopReturn-top[1])/(bottom[1]-top[1]),corner=passage.point(top[0]+along*(bottom[0]-top[0]),shopReturn);
  // The public line follows the old projecting wing. Keep the northern
  // segment and its return, then follow the new continuous shop plinth to the passage.
  const mouth=passage.local(...ring[i+2]);
  const join=passage.point(mouth[0],shopFront.south);
  return [...ring.slice(0,i),corner,passage.point(shopFront.u,shopReturn),passage.point(shopFront.u,shopFront.south),join,...ring.slice(i+2)];
 }
 function envelope(owner){
  const geom=Y.CAMPUS.features.find(f=>f.properties.pickId===owner).geometry;
  const [outer,...holes]=geom.coordinates[0];
  const index=outer.findIndex(p=>p[0]===395.206&&p[1]===308.409);
  if(index<0||outer[index+3]?.[0]!==366.844)throw Error('Review Science Two west courtyard boundary');
  // The mapped envelope projects almost two metres beyond the modelled
  // south plinth. Restore the existing outdoor TIN between it and the wing.
  // Keep the other connector, the west corner and the courtyard hole intact.
  const wingCorner=passage.point(passage.depth,passage.local(...outer[index])[1]);
  const corrected=[...outer.slice(0,index),wingCorner,passage.point(passage.depth,plinth.v),passage.point(plinth.b,plinth.v),...outer.slice(index+3)];
  return {...geom,coordinates:[[eastOutline(corrected),...holes],...geom.coordinates.slice(1)]};
 }
 function collect(key,geometry,rows,court,wall){
  // At body height each tubular rack has four separate wheel guides. Keep
  // the gaps and low top elevations so the camera can look across the court.
  const rack=key==='science2-parking-wheel-rack',rail=key==='science2-parking-end-rail',bike=key==='science2-parked-bike-frame';
  if(rack||rail||bike){
   for(let i=0;i<rows.length;i+=28){
    const matrix=rows.subarray(i,i+16);
    const panel=(ax,az,bx,bz,low,top)=>{
     const [a,b,c,d]=[[ax,low,az],[bx,low,bz],[bx,top,bz],[ax,top,az]].map(p=>Y.M.apply(matrix,[...p,1]).slice(0,3));
     wall(26,[a,b,c]);wall(26,[a,c,d]);
    };
    if(rack)for(const x of [-.99,-.33,.33,.99])panel(x,-.16,x,.16,.17,.33);
    if(rail)panel(-.94,0,.94,0,.07,.64);
    if(bike)panel(-.84,0,.84,0,.24,.74);
   }
   return true;
  }
  if(key==='science2-east-shop-planter'||key.startsWith(elevationPrefix)&&facadeParts.has(key.slice(elevationPrefix.length))){
   eastFacade(key,geometry,rows,wall);return true;
  }
  if(fixtures.has(key)){westFront(key,geometry,rows,wall);return false;}
  const isFloor=key===floorKey;
  if(!isFloor&&!barriers.has(key))return false;
  const v=geometry().v;
  for(let i=0;i<rows.length;i+=28){
   if(rows[i+21]!==26)throw Error('Unexpected owner of Science Two passage '+key);
   const matrix=rows.subarray(i,i+16);
   for(let j=0;j<v.length;j+=24){
    if(isFloor&&v[j+4]<=0)continue;
    const tri=[0,8,16].map(k=>Y.M.apply(matrix,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));
    if(isFloor){court(25,tri);court(26,tri);}
    else wall(26,tri);
    seen.add(key);
   }
  }
  return true;
 }
 function areas(){
  if(!seen.size)return [];
  if(!seen.has(floorKey)||!Array.from(barriers).every(key=>seen.has(key)))throw Error('Incomplete Science Two passage walk mesh');
  const ring=Y.ScienceTwoEastPassage.floorRing;
  if(!plinth)throw Error('Missing Science Two native west plinth');
  return [25,26].map(pickId=>({pickId,ring:[...ring,ring[0]],collisionGeometry:envelope(pickId)}));
 }
 function guides(graph,walkways,gradedRoute){
  const edge=graph.edges.find(e=>e.source==='way/1182823482'&&e.points.some(p=>Math.hypot(p[0]-412.714,p[1]-306.477)<.001));
  if(!edge||!seen.has(floorKey))return {};
  const raw=gradedRoute(edge.id),xyz=[];
  for(let i=0;i<raw.length;i+=8)xyz.push([raw[i],raw[i+1],raw[i+2]]);
  const faces=pavingFaces({points:walkways.points,paving:walkways.courts.get(25)},bounds(xyz));
  return {[edge.id]:onFinishedPaving(xyz,faces)};
 }
 return {collect,areas,guides};
};
