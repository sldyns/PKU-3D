/* Lower east courtyard of the New Sun Student Center. Both frontal photographs
 * resolve tall side openings and recessed glazed doors at the back corners.
 * The north return has two low-set transoms. Depths are photographic fits. */
(function(Y){'use strict';
const model=Y.StudentCenterSouth46;
if(!model)return;
const M=Y.M,G=Y.Geo,owner=195,front=41.69,back=41.43,east=61.18,mid=28.713,half=20.819;
const floor=model.heights.court,head=model.heights.entrance,sideHead=-.17;
const local=(u,s)=>model.world([u,mid+s]),stoneWidth=.84,stoneHeight=.62;
const corners=[{s:16.45,half:.79,head:.085,depth:1.30},{s:19.77,half:.88,head:-.34,depth:.62}];
const sourceKeys=new Set(['studentcenter46-sunken-court-floor','studentcenter46-court-stone-walls-box','studentcenter46-east-basement-box','studentcenter46-east-front-masonry-box']);
const openings=[-1,1].flatMap(sign=>corners.map(o=>({...o,s:sign*o.s}))).sort((a,b)=>a.s-b.s);
const sideBack=half+.37,oldEdge=half-.12;
const boxes=[[-sideBack,-oldEdge+.095],[oldEdge-.095,sideBack]].map(([a,b])=>[back-.05,east,a,b]);
for(const o of openings)boxes.push([front-o.depth-.065,back+.05,o.s-o.half-.015,o.s+o.half+.015]);
const north=Y.NewSunNorthCourt;
for(const key of north.sourceKeys)sourceKeys.add(key);
const cutPolygons=boxes.map(([u,U,s,S])=>[[u,s],[U,s],[U,S],[u,S]].map(q=>local(...q)));
const upper=north.upper;
const outline=[[back,-sideBack],[east,-sideBack],[east,upper.v0-mid],[upper.outer,upper.v0-mid],
 [upper.outer,upper.v1-mid],[east,upper.v1-mid],[east,sideBack],[back,sideBack]];
for(const o of openings.slice().reverse()){
 const b=front-o.depth-.065;outline.push([back,o.s+o.half+.015],[b,o.s+o.half+.015],[b,o.s-o.half-.015],[back,o.s-o.half-.015]);
}
const ring=outline.map(q=>local(...q));ring.push(ring[0]);
const bounds=[0,1].map(i=>Math.min(...ring.map(p=>p[i]))).concat([0,1].map(i=>Math.max(...ring.map(p=>p[i]))));
model.walkArea={pickId:owner,ring};
// The walking film shows a continuous grid of grey stone in the open court.
// The central paving carries metric coordinates in the building frame.
let floorMeshes;
function pavingMeshes(){
 if(floorMeshes)return floorMeshes;
 const centre=new G.Geometry(),joints=new G.Geometry(),slabs=[new G.Geometry(),new G.Geometry()];
 function rect(g,u,U,s,S){
  if(U<=u||S<=s)return;
  let pieces=[[u,U,s,S]];
  for(const [x,X,z,Z] of north.pavingCuts){
   const next=[];
   for(const [a,b,c,d] of pieces){
    const l=Math.max(a,x),r=Math.min(b,X),n=Math.max(c,z),t=Math.min(d,Z);
    if(l>=r||n>=t){next.push([a,b,c,d]);continue;}
    if(a<l)next.push([a,l,c,d]);if(r<b)next.push([r,b,c,d]);
    if(c<n)next.push([l,r,c,n]);if(t<d)next.push([l,r,t,d]);
   }
   pieces=next;
  }
  for(const [a,b,c,d] of pieces)g.quad([a,floor,c],[a,floor,d],[b,floor,d],[b,floor,c],[0,1,0]);
 }
 function band(u,U,s,S,alongWing){
  const [a,A,b,B]=alongWing?[s,S,u,U]:[u,U,s,S],rows=Math.max(1,Math.round((A-a)/.72));
  const part=(g,x,X,y,Y)=>alongWing?rect(g,y,Y,x,X):rect(g,x,X,y,Y);
  for(let i=0;i<rows;i++){
   const x=a+i*(A-a)/rows,X=a+(i+1)*(A-a)/rows;
   const lead=x+(i ? .007 : 0),end=X-(i+1<rows ? .007 : 0);
   part(joints,x,lead,b,B);part(joints,end,X,b,B);
   let y=b,j=0;
   while(y<B-.0001){
    const Y=Math.min(B,y+(i%2&&j===0 ? .70 : 1.40)),left=y+(j ? .007 : 0),right=Y-(Y<B ? .007 : 0);
    part(joints,lead,end,y,left);part(joints,lead,end,right,Y);
    part(slabs[(i+2*j)%7===2?1:0],lead,end,left,right);y=Y;j++;
   }
  }
 }
 const end=front+2.15,side=oldEdge-2.12;
 rect(centre,end,east,-side,side);
 for(let i=0;i<centre.v.length;i+=8){
  centre.v[i+6]=centre.v[i]-end;centre.v[i+7]=centre.v[i+2]+side;
 }
 band(back,end,-oldEdge,oldEdge,false);
 band(end,east,-oldEdge,-side,true);band(end,east,side,oldEdge,true);
 return floorMeshes={centre,joints,slabs};
}
function fit(key,src,geometry){
 if(north.sourceKeys.has(key))return north.fit(key,src,geometry);
 if(key==='studentcenter46-sunken-court-floor'){
  if(src.length!==28||src[21]!==owner)throw Error('Review the New Sun paving footprint');
  const {centre}=pavingMeshes(),shape={v:new Float32Array(centre.v)},data=src.slice(),origin=local(0,0);
  data[12]=origin[0];data[14]=origin[1];data.set(M.color('#a0a29d'),16);data[20]=26;
  data.set([0,0,1,1],24);
  return {geometry:shape,data,count:1,spatial:Y.Visibility.prepare(data,shape)};
 }
 const kept=[];
 for(let i=0;i<src.length;i+=28){
  const a=src.slice(i,i+28),[u,v]=model.local([a[12],a[14]]),s=Math.abs(v-mid);
  if(a[21]!==owner)throw Error('Unexpected owner in New Sun court '+key);
  if(key==='studentcenter46-court-stone-walls-box'){
   if(a[5]>1)continue;
   // The two former cap boxes now carry the recessed soffit under each wing.
   const sign=Math.sign(v-mid),q=local(u,sign*(half+.085));
   a[8]*=.73/.42;a[10]*=.73/.42;a[13]=sideHead+.060;a[5]=.12;a[12]=q[0];a[14]=q[1];
   a.set(M.color('#b7b1a5'),16);
  }else if(key==='studentcenter46-east-basement-box'){
   if(Math.abs(s-16.45)<1.03)continue;
  }else if(key==='studentcenter46-east-front-masonry-box'){
   if(a[13]-.5*a[5]<1.8&&Math.abs(u-41.39)<.03){
    if(Math.abs(s-16.45)<.03||s>18)continue;
    a.set(M.color('#bdbcb6'),16);
   }
  }
  kept.push(...a);
 }
 const data=new Float32Array(kept),n=data.length/28;
 if(n!==({'studentcenter46-court-stone-walls-box':2,'studentcenter46-east-basement-box':42,'studentcenter46-east-front-masonry-box':40})[key])throw Error('Review the New Sun basement openings in '+key);
 return {geometry,data,count:n,spatial:Y.Visibility.prepare(data,geometry)};
}
// Retain the plate's original side faces between doorways. These triangles
// are vertical, so a plan-area clip alone cannot open the walking passages.
function trimPlateWalls(src){
 const out=[],coordinate=p=>model.local([p[0],p[2]]);
 function halfPlane(poly,edge,sign){
  const dst=[];let a=poly.at(-1),da=sign*(coordinate(a)[1]-mid-edge);
  for(const b of poly){
   const db=sign*(coordinate(b)[1]-mid-edge);
   if(da*db<0){const t=da/(da-db);dst.push(a.map((v,k)=>v+t*(b[k]-v)));}
   if(db>=0)dst.push(b);a=b;da=db;
  }
  return dst;
 }
 for(let i=0;i<src.length;i+=24){
  const tri=[0,8,16].map(j=>Array.from(src.subarray(i+j,i+j+8))),uv=tri.map(coordinate);
  if(uv.every(([u])=>u>=back-.005&&u<=east+.005)&&[-1,1].some(sign=>uv.every(([,v])=>Math.abs(v-mid-sign*oldEdge)<.005)))continue;
  if(!uv.every(([u,v])=>Math.abs(u-back)<.005&&Math.abs(v-mid)<half)){
   out.push(...src.subarray(i,i+24));continue;
  }
  let from=-oldEdge;
  for(const [to,next] of [...openings.map(o=>[o.s-o.half-.015,o.s+o.half+.015]),[oldEdge,oldEdge]]){
   const upper=halfPlane(tri,to,-1);
   if(upper.length){const section=halfPlane(upper,from,1);for(let k=2;k<section.length;k++)out.push(...section[0],...section[k-1],...section[k]);}
   from=next;
  }
 }
 return new Float32Array(out);
}
function emit(engine){
 const parts=new Map(),cube=G.box().v,origin=local(0,0),xaxis=local(1,0);
 const frame=M.transform([origin[0],0,origin[1]],[1,1,1],Math.atan2(origin[1]-xaxis[1],xaxis[0]-origin[0]));
 const geometry=k=>{if(!parts.has(k))parts.set(k,new G.Geometry());return parts.get(k);};
 // Work in wall coordinates. For the end wall, t increases toward campus
 // south. On the two returns t follows the wing. Positive depth faces the court.
 const rear=(t,y,d)=>[front+d,y,t];
 const side=sign=>(t,y,d)=>[t,y,sign*(half-d)];
 function block(k,at,t0,t1,y0,y1,d0,d1){
  if(t1<=t0||y1<=y0||d1<=d0)return;
  const g=geometry(k),a=at(t0,y0,d0),b=at(t1,y1,d1);
  const lo=a.map((v,j)=>Math.min(v,b[j])),hi=a.map((v,j)=>Math.max(v,b[j]));
  for(let i=0;i<cube.length;i+=8){
   for(let j=0;j<3;j++)g.v.push(lo[j]+(.5+cube[i+j])*(hi[j]-lo[j]));
   g.v.push(...cube.slice(i+3,i+8));
  }
 }
 function facing(at,t0,t1,y0,y1,d){
  // Each panel is a shallow solid. The recessed backing remains visible in joints.
  block('backing',at,t0,t1,y0,y1,d-.12,d-.026);
  const cols=Math.max(1,Math.round((t1-t0)/stoneWidth)),rows=Math.max(1,Math.round((y1-y0)/stoneHeight));
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const u=t0+(t1-t0)*i/cols,v=y0+(y1-y0)*j/rows;
   block((i+2*j)%5===1?'stone-warm':'stone',at,u+.005,u+(t1-t0)/cols-.005,v+.005,v+(y1-y0)/rows-.005,d-.029,d);
  }
 }
 function glazing(at,lo,hi,sill,lintel,depth,door){
  const d=-depth,edge=.047,t=(lo+hi)/2,transom=door?lintel-.48:sill+.44,frame=door?'door-frames':'frames';
  block('glass',at,lo,hi,sill,lintel,d-.05,d);
  for(const k of [lo+edge,t,hi-edge])block(frame,at,k-edge,k+edge,sill,lintel,d,d+.074);
  for(const h of [sill+.046,transom,lintel-.046])block(frame,at,lo,hi,h-.043,h+.043,d+.001,d+.075);
  if(door)for(const c of [t-.14,t+.14])block('hardware',at,c-.017,c+.017,sill+.79,sill+1.17,d+.071,d+.115);
 }
 function recess(at,o,door){
  const lo=o.s-o.half,hi=o.s+o.half,d=-o.depth;
  block('stone',at,lo-.08,lo,floor,o.head,d,.012);
  block('stone',at,hi,hi+.08,floor,o.head,d,.012);
  block('soffit',at,lo,hi,o.head,o.head+.065,d,.014);
  if(door)glazing(at,lo,hi,floor+.022,o.head,-d,true);
  else{
   block('pocket',at,lo,hi,floor,o.head,d-.06,d);
   const rail=Math.sign(o.s)>0?hi-.13:lo+.13;
   block('hardware',at,rail-.025,rail+.025,floor+.87,floor+.92,d+.055,-.095);
   for(const off of [d+.18,-.24])block('hardware',at,Math.min(rail,Math.sign(o.s)>0?hi:lo),Math.max(rail,Math.sign(o.s)>0?hi:lo),floor+.83,floor+.865,off-.023,off+.023);
  }
 }
 const paving=geometry('thresholds');
 function pavement(u,U,s,S){
  paving.quad([u,floor,s],[u,floor,S],[U,floor,S],[U,floor,s],[0,1,0]);
 }
 for(const sign of [-1,1]){
  const ordered=openings.filter(o=>Math.sign(o.s)===sign);
  let edge=sign<0?-half:15.525;
  for(const o of ordered){
   const lo=o.s-o.half,hi=o.s+o.half;
   facing(rear,edge,lo,floor,head,.015);
   facing(rear,lo,hi,o.head,head,.015);
   recess(rear,o,Math.abs(o.s)>18);
   pavement(front-o.depth-.055,back,lo-.012,hi+.012);edge=hi;
  }
  facing(rear,edge,sign<0?-15.525:half,floor,head,.015);
  const at=side(sign),d=-.25,from=front-.011,to=east,windows=sign<0?[[44.0,45.22],[46.18,47.68],[48.52,50.51],[52.02,54.11,true]]:[];
  let u=from;
  for(const [lo,hi,door] of windows){
   const sill=floor+(door?.04:.55),lintel=sideHead-.045;
   facing(at,u,lo,floor,sideHead,d);
   facing(at,lo,hi,floor,sill,d);
   block('soffit',at,lo,hi,lintel,sideHead,d-.14,d);
   block('stone',at,lo,lo+.07,sill,lintel,d-.13,d);
   block('stone',at,hi-.07,hi,sill,lintel,d-.13,d);
   glazing(at,lo+.045,hi-.045,sill,lintel,.365,!!door);u=hi;
  }
  facing(at,u,to,floor,sideHead,d);
  facing(at,from,to,sideHead,head,.055);
  const a=sign*sideBack,b=sign*oldEdge;
  const end=sign*half;
  facing(rear,Math.min(a,end),Math.max(a,end),floor,sideHead,.015);
  pavement(back,east,Math.min(a,b),Math.max(a,b));
  // The small exposed returns close the raised plinth against the street end.
  block('stone',rear,Math.min(a,b),Math.max(a,b),floor,sideHead,east-front-.10,east-front);
 }
 // The street sits against the far edge of each upper landing. Carry its
 // retaining face up to the underside of the slab, leaving the deck open.
 const stairs=Y.StudentCenter195SideStairs;
 for(const plan of stairs.plans.filter(p=>p.side>0)){
  const [a,b]=plan.opening;
  block('stone',rear,a-mid,b-mid,floor,stairs.top-.20,east-front-.23,east-front);
 }
 north.emit(engine);
 const {joints,slabs}=pavingMeshes();
 parts.set('paving-joints',joints);parts.set('paving',slabs[0]);parts.set('paving-warm',slabs[1]);
 const finish={'paving-joints':['#90928c',24],paving:['#a3a59f',24],'paving-warm':['#aba9a0',24],backing:['#9a9588',21],stone:['#bdbcb6',24],'stone-warm':['#bbb9b2',24],soffit:['#bcb7ad',24],
  pocket:['#807c72',21],glass:['#4c5554',28],frames:['#51473c',6],'door-frames':['#804438',6],hardware:['#88867c',9],thresholds:['#a7a79f',24]};
 for(const [name,g] of parts){const [colour,material]=finish[name];engine.add('new-sun-court-'+name,g,frame,colour,[material,owner,0,0]);}
}
function approach(){
 return north.approach(true);
}
Y.NewSunCourt={cutPolygons,bounds,sourceKeys,fit,trimPlateWalls,emit,approach};
})(YY);
