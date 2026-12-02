/* No. 4, east door of the single-storey south lobby. The plan fixes the
 * opening. The glazing, stair, canopy and side ramp are visible from the
 * September 2013 street on its south. Their dimensions are photo fits. */
(function(Y){
'use strict';
const M=Y.M,owner=117,body='031-single-storey-south-lobby-box',
 detail='031-single-storey-south-lobby-031-lobby-door-detail-box',prefix='shaoyuan4-lobby-';
const yaw=Math.atan2(1.599,48.654),root=M.transform([-426.643,0,225.422],[1,1,1],yaw);
const west=28.81,east=35.61,north=11.732,south=17.30,door=14.85,sill=.53;
const metal='#404643',glass='#788782',base='#a57f68',stone='#a9a59a';
const handles=key=>key===body||key===detail;
function transform(u,y,v,w,h,d){
 return M.multiply(root,M.transform([u,y,v],[w,h,d],0));
}
function shell(box){
 const width=east-west,middle=(west+east)/2;
 box(middle,.17,south,width,.72,.12,base,24);
 // Six bays share two horizontal mullions. The west service window has
 // opaque infill below its sill; the four east bays run down to the plinth.
 const bay=width/6;
 for(let i=0;i<6;i++){
  const x=west+(i+.5)*bay,low=i===1?1.34:sill;
  const tone=['#8a9387','#67736e','#8b9384','#75827e','#70807e','#80908c'][i];
  box(x,(low+2.94)/2,south,bay,2.94-low,.042,tone,28);
  if(i===1)box(x,(sill+low)/2,south,bay,low-sill,.075,'#c6baa2',24);
 }
 for(let i=0;i<=6;i++)box(west+i*bay,1.74,south,width*.007,2.45,.085,metal,29);
 for(const y of [sill,1.34,2.14,2.94])box(middle,y,south,width,.046,.086,metal,29);
 box(middle,3.065,south,width,.23,.14,'#a69d8c',24);
 // East fixed lights flank the recessed pair of leaves.
 for(const [start,end] of [[north,door-.90],[door+.90,south]]){
  const v=(start+end)/2;
  box(east,1.74,v,.050,2.42,end-start,glass,28);
  for(const z of [start,v,end])box(east,1.74,z,.090,2.42,.046,metal,29);
  for(const y of [sill,1.34,2.14,2.94])box(east,y,v,.09,.046,end-start,metal,29);
  box(east,.17,v,.12,.72,end-start,base,24);
 }
 box(east,3.065,(north+south)/2,.14,.23,south-north,'#a69d8c',24);
}
function leaves(box){
 const plane=east-.18;
 for(const z of [door-.45,door+.45])box(plane,1.60,z,.045,2.14,.85,'#536866',28);
 for(const z of [door-.90,door+.90]){
  box(east-.09,1.735,z,.21,2.41,.055,metal,29);
 }
 box(plane,1.60,door,.07,2.14,.045,metal,29);
 box(plane,2.805,door,.045,.27,1.79,glass,28);
 for(const y of [sill,2.67,2.94])box(plane,y,door,.095,.047,1.80,metal,29);
 for(const z of [door-.12,door+.12])box(plane+.06,1.54,z,.055,.29,.027,'#9daba4',29);
}
function fit(key,rows,spatial,geometry){
 if(!handles(key))return null;
 const bodyBucket=key===body;
 // Recognize the old full south masonry face or the old 150 mm door sill.
 // A second application, including a fallback over an updated cache, is inert.
 const legacy=i=>rows[i+21]===owner&&(bodyBucket?
  Math.abs(Math.hypot(rows[i],rows[i+2])-6.80)<.001&&Math.abs(rows[i+5]-3.10)<.001:
  Math.abs(rows[i+5]-.15)<.001);
 let found=false;
 for(let i=0;i<rows.length;i+=28)if(legacy(i)){found=true;break;}
 if(!found)return null;
 const out=[];
 for(let i=0;i<rows.length;i+=28){
  const row=rows.subarray(i,i+28);
  // The roof and west return of the original shell remain in place.
  if(row[21]!==owner||bodyBucket&&(Math.abs(row[5]-.16)<.001||
    Math.abs(Math.hypot(row[0],row[2])-.10)<.001&&Math.abs(Math.hypot(row[8],row[10])-(south-north))<.001))
   out.push(...row);
 }
 function box(u,y,v,w,h,d,tone,material){
  out.push(...transform(u,y,v,w,h,d),...M.color(tone),1,material,owner,0,0,0,0,1,1);
 }
 (bodyBucket?shell:leaves)(box);
 const data=new Float32Array(out);
 return {data,geometry,spatial:Y.Visibility.prepare(data,geometry),count:data.length/28};
}
function emit(engine){
 const cube=Y.Geo.box(),terrain=engine.terrain||Y.CampusTerrain;
 function box(key,u,y,v,w,h,d,tone,mat){
  engine.add(prefix+key,cube,transform(u,y,v,w,h,d),tone,[mat,owner,0,0]);
 }
 const landing=east+1.86,flightEnd=landing+1.02,rampEnd=45.60,split=13.24,apron=.010;
 const ground=(u,v)=>{
  const p=M.apply(root,[u,0,v,1]);
  return terrain?.ready?terrain.height(p[0],p[2])-terrain.objectHeight(owner,p[0],p[2]):0;
 };
 function strip(key,u0,u1,v0,v1,y0,y1){
  const g=new Y.Geo.Geometry();
  const p=[[u0,y0[0],v0],[u0,y0[1],v1],[u1,y1[1],v1],[u1,y1[0],v0]];
  g.quad(...p);
  for(let i=0;i<4;i++){
   const a=p[i],b=p[(i+1)%4];g.quad(b,a,[a[0],-.40,a[2]],[b[0],-.40,b[2]]);
  }
  engine.add(prefix+key,g,root,stone,[24,owner,0,0]);
 }
 // Four visible nosings end at the level landing; each upper tread extends
 // 1 mm under the next. Keep the lower course buried in the sloping terrain.
 for(let i=0;i<4;i++){
  const inner=i===3?east-.205:flightEnd-(i+1)*.34-.001;
  const outer=flightEnd-i*.34,top=apron+(sill-apron)*(i+1)/4;
  box('steps',(inner+outer)/2,(top-.36)/2,(split+south)/2,outer-inner,top+.36,south-split,stone,24);
 }
 box('steps',(east-.205+landing)/2,(sill-.36)/2,(north+split)/2,
  landing-(east-.205),sill+.36,split-north,stone,24);
 // The north asphalt edge comes from the same four-metre road ribbon as
 // the baked road. Include its intermediate bend in the sidewalk mesh.
 const road=Y.CAMPUS.features.find(f=>f.properties.id==='way/240832230');
 const ribbon=Y.Geo.ribbon(road.geometry.coordinates,road.properties.width,.12).v;
 const toLocal=(x,z)=>[(x+426.643)*Math.cos(yaw)-(z-225.422)*Math.sin(yaw),
  (x+426.643)*Math.sin(yaw)+(z-225.422)*Math.cos(yaw)];
 const edge=[];
 for(let j=0;j<ribbon.length;j+=48)edge.push(toLocal(ribbon[j],ribbon[j+2]));
 edge.push(toLocal(ribbon.at(-40),ribbon.at(-38)));
 edge.sort((a,b)=>a[0]-b[0]);
 function streetV(u){
  const i=edge.findIndex(p=>p[0]>=u),a=edge[i-1],b=edge[i];
  return a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]);
 }
 const end=rampEnd+1.42,clamp=t=>Math.max(0,Math.min(1,t));
 const rampPaving=(u,v)=>ground(u,v)+.14;
 const ends=[rampPaving(rampEnd,north),rampPaving(rampEnd,split)];
 const paving=new Y.Geo.Geometry(),curb=new Y.Geo.Geometry(),joints=new Y.Geo.Geometry();
 // Boundary heights are shared by frontage, stair toe and ramp. At both
 // limits the curb runs down to the existing asphalt instead of ending high.
 function top(u,v){
  const road=streetV(u),h=ground(u,v);
  const toe=clamp(1-Math.max(0,u-flightEnd,west+3.4-u)/2.05);
  const walking=h+.14+(apron-(h+.14))*toe*clamp(1-Math.max(0,v-south)/(road-south-.16));
  const curbTop=h+.12+.082*Math.min(clamp((u-west)/1.3),clamp((end-u)/1.3));
  return walking+(curbTop-walking)*clamp((v-road+.85)/.69);
 }
 // Fixed facade, apron and ramp junctions sit on cell boundaries. The slab
 // course follows the actual sidewalk edge; its narrow joints share the
 // top surface so there are no overlapping planes.
 const stops=[west,east,flightEnd,rampEnd,end,...edge.map(p=>p[0]).filter(u=>u>west&&u<end)].sort((a,b)=>a-b);
 const stations=[west];
 for(let i=1;i<stops.length;i++){
  const a=stops[i-1],b=stops[i],n=Math.ceil((b-a)/1.12);
  for(let j=1;j<=n;j++)stations.push(a+(b-a)*j/n);
 }
 function patch(group,a,b,v0,v1){
  const vertex=(u,v)=>[u,top(u,v),v];
  group.quad(vertex(a,v0(a)),vertex(a,v1(a)),vertex(b,v1(b)),vertex(b,v0(b)));
 }
 for(let i=1;i<stations.length;i++){
  const a=stations[i-1],b=stations[i],road=u=>streetV(u)-.16;
  const rows=[];
  if(a>=rampEnd-.0001)rows.push(()=>north);
  if(a>=flightEnd-.0001)rows.push(()=>split,()=>15.27);
  for(let k=0;k<=4;k++)rows.push(u=>south+(road(u)-south)*k/4);
  for(let j=1;j<rows.length;j++){
   const lo=rows[j-1],hi=rows[j],seam=u=>hi(u)-.013;
   patch(paving,a,b-.014,lo,seam);
   patch(joints,b-.014,b,lo,hi);
   patch(joints,a,b-.014,seam,hi);
  }
  patch(curb,a,b,road,streetV);
  const outer=u=>[u,top(u,streetV(u)),streetV(u)],A=outer(a),B=outer(b);
  curb.quad(B,A,[a,ground(a,A[2])-.04,A[2]],[b,ground(b,B[2])-.04,B[2]]);
 }
 for(const [key,g,tone,material] of [['apron',paving,'#aea99d',24],['paving-joints',joints,'#817f75',24],
  ['kerb',curb,'#c6c1b3',24]])engine.add(prefix+key,g,root,tone,[material,owner,0,0]);
 strip('ramp',landing,rampEnd,north,split,[sill,sill],ends);
 const rail='#9ba39d';
 for(const [j,v] of [north+.10,split-.10].entries()){
  const length=rampEnd-landing,delta=ends[j]-sill;
  for(let i=0;i<=5;i++){
   const t=i/5;box('metal',landing+length*t,sill+delta*t+.425,v,.047,.85,.047,rail,29);
  }
  for(const h of [.49,.85]){
   const m=transform((landing+rampEnd)/2,sill+delta/2+h,v,length,.037,.037);
   m[1]=delta;engine.add(prefix+'metal',cube,m,rail,[29,owner,0,0]);
  }
 }
 // Steel outriggers below a thin glass canopy, visible in both oblique views.
 for(const z of [door-1.45,door,door+1.45])box('metal',east+.77,2.84,z,1.62,.105,.075,rail,29);
 box('canopy',east+.77,2.918,door,1.64,.045,3.22,'#879a96',28);
}
function collect(key,geometry,rows,Y,court,wall,paving){
 const floor=key===prefix+'steps'||key===prefix+'ramp'||key===prefix+'apron'||key===prefix+'paving-joints'||key===prefix+'kerb';
 if(!floor&&!handles(key)&&key!==prefix+'metal')return;
 const v=geometry().v;
 for(let i=0;i<rows.length;i+=28){
  if(rows[i+21]!==owner)continue;
  const m=rows.subarray(i,i+16);
  for(let j=0;j<v.length;j+=24){
   const tri=[0,8,16].map(k=>M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));
   const normal=M.cross(M.sub(tri[1],tri[0]),M.sub(tri[2],tri[0]));
   const length=Math.hypot(...normal);
   if(floor){
    if(normal[1]>.95*length)paving(tri);
   }else if(Math.abs(normal[1])<.10*length)wall(owner,tri);
  }
 }
}
Y.ShaoyuanFourLobby={handles,fit,emit,collect};
})(YY);
