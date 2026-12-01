'use strict';

// During the terrain bake, intersect ground contacts and tree terminal rings
// with the same ground triangles the GPU receives. Store per-tree offsets in
// millimetres. The ordinary renderer only uploads its prepared instance data.
module.exports=function rootSupport(){
 const cell=8,bins=new Map(),trees=new Map(),capBins=new Map();
 const cellKey=(x,z)=>x+65536*z;
 const yardFloor=/^academic-yard-(?:heren|south)-(?:grass|soil|paving|asphalt|setts)$/;
 const yardPlanting=/^academic-yard-(?:heren|south)-(?:grass|soil)$/;
 const soil=/^(?:ground-plate-0-top|geographic-basemap|campus-land-|mapped-green-|roads-pond|footpaths-pond|road-plazas|lawn-|site-verge-island-soil$|site-walk-|site-steps-|sports36-apron$|sport-\d+$|track40-infield$|island42-relief$|xiaojing42-hill-pond-ground-cut-3$)/;
 function probe(x,z){
  const p={x,z,floor:-Infinity},key=cellKey(Math.floor(x/cell),Math.floor(z/cell));
  let bin=bins.get(key);if(!bin)bins.set(key,bin=[]);bin.push(p);return p;
 }
 const planting=/^(?:campus-land-|mapped-green-|lawn-|site-verge-island-soil$|island42-relief$|xiaojing42-hill-pond-ground-cut-3$)/;
 // Raised shore rock, lake surfaces and rims were not part of the legacy
 // soil sampler. They can veto a new fit without moving any existing root.
 const bankGuard=/^(?:water-edge$|heritage31-stone-paving307-\d+$|weiming310-deck-\d+$|water-\d+$|water\d+-(?:natural-bank|east-stone-bank|east-rock-face|coping-|dressed-stone|ground-section|flat-bridge)|honghu242-(?:natural-bank|northeast)|shaohai246-bank|minghe245-earth-bank|langrun-(?:bank-stone|shoulder-ledge)|site-island-outcrop-|site-flat-bridge-|landscape42-stone-slab-|west-fish-bank-(?:earth|ledges|cobbles)|site-verge-(?:west-fish-(?:soil|stones)|langrun-soil)|honghu-south-stone-treads$)/;
 function indexCap(tiers){
  const ring=tiers.flat();
  const xs=ring.map(p=>p.x),zs=ring.map(p=>p.z);
  const cap={ring,tiers,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs),soft:Infinity,hard:Infinity};
  for(let z=Math.floor(cap.minZ/cell);z<=Math.floor(cap.maxZ/cell);z++)for(let x=Math.floor(cap.minX/cell);x<=Math.floor(cap.maxX/cell);x++){
   const key=cellKey(x,z);let list=capBins.get(key);if(!list)capBins.set(key,list=[]);list.push(cap);
  }
  return cap;
 }
 function register(rows,roots,objectHeight,collar=[],otherQualities=null){
  if(roots.length!==5)throw Error('Unexpected buttress geometry');
  for(let i=0;i<rows.length;i+=28){
   const id=rows[i+21],tx=rows[i+12],ty=Math.fround(rows[i+13]+objectHeight(id,tx,rows[i+14])),tz=rows[i+14];
   if(trees.has(id))throw Error('Duplicate tree root record '+id);
   const point=([x,y,z])=>{
    const p=probe(tx+rows[i]*x+rows[i+4]*y+rows[i+8]*z,tz+rows[i+2]*x+rows[i+6]*y+rows[i+10]*z);
    p.y=ty+rows[i+1]*x+rows[i+5]*y+rows[i+9]*z;return p;
   };
   const rings=roots.map(({ring})=>ring.map(point));
   const caps=otherQualities?.length===2&&otherQualities.every(q=>q.length===5)?rings.map((ring,k)=>indexCap([ring,...otherQualities.map(q=>q[k].ring.map(point))])):null;
   trees.set(id,{rings,caps,
    collar:collar.filter(c=>c.vertex%6===0).map(({k,u,v,p})=>({k,u,v,p:point(p)}))});
  }
 }
 function triangle(ax,ay,az,bx,by,bz,cx,cy,cz,soft,guard){
  const ux=bx-ax,uz=bz-az,vx=cx-ax,vz=cz-az,det=ux*vz-uz*vx;
  if(Math.abs(det)<1e-8)return;
  const west=Math.floor(Math.min(ax,bx,cx)/cell),east=Math.floor(Math.max(ax,bx,cx)/cell);
  const north=Math.floor(Math.min(az,bz,cz)/cell),south=Math.floor(Math.max(az,bz,cz)/cell);
  const minX=Math.min(ax,bx,cx),maxX=Math.max(ax,bx,cx),minZ=Math.min(az,bz,cz),maxZ=Math.max(az,bz,cz);
  for(let z=north;z<=south;z++)for(let x=west;x<=east;x++){
   const key=cellKey(x,z),caps=capBins.get(key);
   if(caps)for(const cap of caps){
    if(cap.maxX<minX||cap.minX>maxX||cap.maxZ<minZ||cap.minZ>maxZ)continue;
    // Affine separation on the entire convex cap is bounded by its corners.
    // Extending the ground triangle's plane across the cap makes the proof
    // conservative where adjoining surfaces meet or overlap on screen.
    const dx=(vz*(by-ay)-uz*(cy-ay))/det,dz=(ux*(cy-ay)-vx*(by-ay))/det;
    let clearance=Infinity;
    for(const p of cap.ring)clearance=Math.min(clearance,p.y-ay-dx*(p.x-ax)-dz*(p.z-az));
    if(soft)cap.soft=Math.min(cap.soft,clearance);
    else cap.hard=Math.min(cap.hard,clearance);
   }
   if(guard)continue;
   const bin=bins.get(key);if(!bin)continue;
   for(const p of bin){
    const dx=p.x-ax,dz=p.z-az,u=(dx*vz-dz*vx)/det,v=(ux*dz-uz*dx)/det;
    if(u>=-1e-7&&v>=-1e-7&&u+v<=1.0000001){
     const top=ay+u*(by-ay)+v*(cy-ay);
     if(top>p.floor){p.floor=top;p.planting=soft;}
     else if(top===p.floor&&!soft)p.planting=false;
    }
   }
  }
 }
 function sample(rows,geometry,key=''){
  const guard=bankGuard.test(key),planted=planting.test(key)||yardPlanting.test(key)||key==='site-walk-east-frontage-planting'||key==='site-walk-east-verge-soil'||key==='site-walk-south-frontage-bed'||(key.startsWith('site-walk-east-street-')&&key.endsWith('-planting'));
  const v=geometry.v,face=new Float64Array(9);
  for(let i=0;i<rows.length;i+=28){
   for(let j=0;j<v.length;j+=24){
    for(let k=0;k<3;k++){
     const idx=j+k*8,x=v[idx],y=v[idx+1],z=v[idx+2];
     for(let axis=0;axis<3;axis++)face[k*3+axis]=rows[i+12+axis]+x*rows[i+axis]+y*rows[i+4+axis]+z*rows[i+8+axis];
    }
    triangle(...face,planted&&rows[i+20]===0,guard);
   }
  }
 }
 function offsets(){
  const result=[];
  for(const [id,{rings,caps,collar}] of trees){
   const gaps=rings.map(ring=>Math.min(...ring.map(p=>p.y-p.floor)));
   // Missing support must leave the source geometry intact.
   if(!gaps.every(Number.isFinite))continue;
   const shifts=gaps.map((gap,k)=>{
    if(gap<-.034||gap>.018)return Math.round((-.012-gap)*1000);
    const cap=caps?.[k];
    if(!cap||gap<=.001||!cap.ring.every(p=>p.planting))return 0;
    const upperGap=Math.max(...cap.tiers.map(ring=>Math.min(...ring.map(p=>p.y-p.floor))));
    const mm=Math.round((-.006-upperGap)*1000),dy=mm/1000;
    // Sink a verified floating terminal into soil only. A possible hard
    // contact, an intervening ridge, or a partly grounded rim keeps its fit.
    return cap.soft>.001&&cap.soft+dy>=-.018&&cap.hard+dy>.001?mm:0;
   });
   let highest=-Infinity;
   for(const {k,u,v,p} of collar)if(Number.isFinite(p.floor)){
    highest=Math.max(highest,p.y-p.floor+(u*shifts[k]+v*shifts[(k+1)%5])/1000);
   }
   const sink=highest>.012?Math.ceil((highest+.007)*1000):0;
   if(sink&&(sink>2047||shifts[3]<-4096||shifts[3]>4095))throw Error('Tree collar exceeds packed millimetre range at '+id);
   if(sink||shifts.some(Boolean))result.push(sink?[id,...shifts,sink]:[id,...shifts]);
  }
  return result;
 }
 return {probe,register,sample,offsets,isSoil:key=>soil.test(key)||yardFloor.test(key),isBankGuard:key=>bankGuard.test(key)};
};
