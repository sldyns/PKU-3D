/* PKU News' front photograph (2012) and the 2013 forecourt panorama show
 * a continuous signed mirror wall above three banks of glazed entrance doors.
 * Width follows the native sign/glass registration. Depth and colours are fits. */
(function(Y){
'use strict';
const owner=184, halfWidth=9.165, floor=.64, head=3.18, top=6.66;
const yaw=Math.atan2(.0507,.9987);
const frame=Y.M.transform([322.7987,0,287.6693],[1,1,1],yaw);
// Cover native Float32 registration error at the slab seam, below 2 mm.
const apronHalf=23.5,apronEnd=13.548,southEdge=16,door=-.47;
const walkRing=[[-apronHalf,southEdge],[apronHalf,southEdge],[apronHalf,-.099],[halfWidth,-.099],
 [halfWidth,door],[-halfWidth,door],[-halfWidth,-.099],[-apronHalf,-.099],[-apronHalf,southEdge]];
const walkArea={pickId:owner,ring:walkRing.map(([x,z])=>[frame[12]+frame[0]*x+frame[8]*z,frame[14]+frame[2]*x+frame[10]*z])};
const body='v19-entrance-body',roofGlass='v19-slope-glass',support='v19-soffit-support',beam='cyl8_1';
const isRoof=key=>key===roofGlass||key===support||key===beam;
const handles=key=>key===body||key==='v19-lobby-glass'||key==='v19-lobby-mullion'||isRoof(key);
// The OEC's 2025 Beijing Forum plaza photograph shows twelve paired lights
// across the south slope. Between each pair of window axes is another soffit
// bracket. The existing twelve bracket stations register the end windows.
function fitSouthRoof(key,data,geometry){
 const pitch=47/11,parts=[];
 let from=0,length=data.length;
 for(let i=0;i<data.length;i+=28){
  if(data[i+21]!==owner)continue;
  const part=data[i+23],seam=key===beam&&Math.abs(part-2.27)<.001;
  if(key===beam&&!seam&&Math.abs(part-2.34)>.001)continue;
  const [x,z]=local(data[i+12],data[i+14]);
  // The south slope ends 0.67 m behind the entrance datum. Rear glazing,
  // eaves and frames are a separate row over twelve metres behind it.
  if(z < -2)continue;
  parts.push(data.subarray(from,i));
  const row=data.subarray(i,i+28);
  function shift(distance){
   const moved=new Float32Array(row);
   moved[12]+=frame[0]*distance;moved[14]+=frame[2]*distance;
   parts.push(moved);
  }
  if(key===support){
   parts.push(row);
   if(x<23.5-pitch/2){shift(pitch/2);length+=28;}
  }else if(seam){
   if(x<23.5-pitch/2)shift(pitch/2);else length-=28;
  }else{
   shift(-pitch/2);
   // Glass uses its centre, while each frame rod starts at a pane edge.
   if(x>23.5-pitch){shift(pitch/2);length+=28;}
  }
  from=i+28;
 }
 if(!from)return null;
 parts.push(data.subarray(from));
 const fitted=new Float32Array(length);
 let offset=0;for(const part of parts){fitted.set(part,offset);offset+=part.length;}
 return {geometry,data:fitted,spatial:Y.Visibility.prepare(fitted,geometry),count:length/28};
}
function fit(key,data,spatial,geometry){
 if(!handles(key))return null;
 if(isRoof(key))return fitSouthRoof(key,data,geometry);
 const rows=[];let changed=false;
 for(let i=0;i<data.length;i+=28){
  const row=data.subarray(i,i+28);
  if(row[21]!==owner){rows.push(row);continue;}
  changed=true;
  if(key!==body)continue;
  // Expose the recess only in the central bay. The side windows keep the
  // original masonry surface, and every segment keeps the original back face.
  const width=Math.hypot(row[0],row[2]),depth=Math.hypot(row[8],row[10]);
  for(const [left,right,retreat] of [[-width/2,-halfWidth,0],[-halfWidth,halfWidth,.95],[halfWidth,width/2,0]]){
   const part=new Float32Array(row);
   for(let j=0;j<3;j++){
    part[12+j]+=row[j]*(left+right)/(2*width)-row[8+j]*retreat/(2*depth);
    part[j]*=(right-left)/width;part[8+j]*=(depth-retreat)/depth;
   }
   rows.push(part);
  }
 }
 if(!changed)return null;
 const out=new Float32Array(rows.length*28);
 rows.forEach((row,i)=>out.set(row,i*28));
 return {geometry,data:out,spatial:Y.Visibility.prepare(out,geometry),count:rows.length};
}
// The foundation photograph shows continuous paving across the south
// forecourt. The top of the inner slab is rigid. At the opposite edge,
// the grade changes across all 47 m and mapped footpath 755 is raised.
const apronKey='yingjie-front-apron';
function local(x,z){
 const dx=x-frame[12],dz=z-frame[14];
 return [dx*frame[0]+dz*frame[2],dx*frame[8]+dz*frame[10]];
}
const world=(x,y,z)=>[frame[12]+frame[0]*x+frame[8]*z,y,frame[14]+frame[2]*x+frame[10]*z];
function approachApron(){
 const g=new Y.Geo.Geometry(),h=.315,ground=.02;
 g.quad(world(-apronHalf,h,apronEnd),world(-apronHalf,ground,southEdge),
  world(apronHalf,ground,southEdge),world(apronHalf,h,apronEnd));
 for(const x of [-apronHalf,apronHalf]){
  const side=[world(x,-.09,apronEnd),world(x,-.09,southEdge),world(x,ground,southEdge),world(x,h,apronEnd)];
  if(x>0)side.reverse();g.quad(...side);
 }
 return g;
}
// Lower the original 2 m footpath in its own mesh. Its final level section
// meets both soil and stone. No raised kerb continues into the plaza.
const levelEnd=17.25,taperEnd=21.25;
const road=()=>Y.CAMPUS.features.find(f=>f.properties.pickId===755);
function footpathSoil(){
 const f=road(),[[x0,z0],[x1,z1]]=f.geometry.coordinates.map(p=>local(...p));
 const slope=(x1-x0)/(z1-z0),half=f.properties.width*Math.hypot(1,slope)/2;
 function edge(z,side){const [x,,v]=world(x0+slope*(z-z0)+side*half,0,z);return [x,v];}
 const ring=[edge(southEdge,-1),edge(southEdge,1),edge(taperEnd,1),edge(taperEnd,-1)];
 return {bounds:[0,1].map(k=>Math.min(...ring.map(p=>p[k]))).concat([0,1].map(k=>Math.max(...ring.map(p=>p[k])))),cutPolygons:[ring]};
}
function fitFootpath(src,clip){
 const f=road(),native=Float32Array.from(Y.Geo.ribbon(f.geometry.coordinates,f.properties.width,.12).v);
 const boundaries=[southEdge,levelEnd,taperEnd].map(z=>[-apronHalf,apronHalf].map(x=>{
  const [u,,v]=world(x,0,z);return [u,v];
 }));
 const chunks=[];let from=0;
 for(let i=0;i<src.length;i+=24){
  if(src[i]!==native[0])continue;
  if(![0,24].some(j=>[0,2,8,10,16,18].every(k=>src[i+k]===native[j+k])))continue;
  const tri=[0,8,16].map(k=>Array.from(src.subarray(i+k,i+k+8))),edited=[];
  for(let j=0;j<boundaries.length;j++){
   let part=clip(tri,...boundaries[j]);
   if(j+1<boundaries.length&&part.length)part=clip(part,boundaries[j+1][1],boundaries[j+1][0]);
   for(let n=2;n<part.length;n++){
    const points=[part[0],part[n-1],part[n]].map(p=>{
     const r=p.slice(),t=Math.max(0,Math.min(1,(local(p[0],p[2])[1]-levelEnd)/(taperEnd-levelEnd)));
     r[1]=.02+.10*t;return r;
    });
    const xyz=points.map(p=>p.slice(0,3)),normal=Y.M.norm(Y.M.cross(Y.M.sub(xyz[1],xyz[0]),Y.M.sub(xyz[2],xyz[0])));
    for(const p of points){p.splice(3,3,...normal);edited.push(...p);}
   }
  }
  chunks.push(src.subarray(from,i),edited);from=i+24;
 }
 if(!from)return src;
 chunks.push(src.subarray(from));const out=new Float32Array(chunks.reduce((n,c)=>n+c.length,0));
 let offset=0;for(const c of chunks){out.set(c,offset);offset+=c.length;}
 return out;
}
// Terrain.warp has already split the world-space strip along the ground TIN.
// Retain its outer edge and meet the anchored original forecourt at the top.
function gradeApron(surface,height,anchor){
 const v=surface.v;
 for(let i=0;i<v.length;i+=24){
  for(const j of [i,i+8,i+16]){
   const x=v[j],z=v[j+2],along=local(x,z)[1];
   const weight=Math.min(1,Math.max(0,(southEdge-along)/(southEdge-apronEnd)));
   v[j+1]+=weight*(anchor-height(x,z));
  }
  const a=v.subarray(i,i+3),b=v.subarray(i+8,i+11),c=v.subarray(i+16,i+19);
  const n=Y.M.norm(Y.M.cross(Y.M.sub(b,a),Y.M.sub(c,a)));
  for(const j of [i,i+8,i+16])v.set(n,j+3);
 }
 return surface;
}
function emit(engine){
 const geom=()=>new Y.Geo.Geometry(),glass=geom(),doors=geom(),joints=geom(),rails=geom(),trim=geom(),reveal=geom();
 const face=(g,l,r,b,t,z)=>g.quad([l,b,z],[r,b,z],[r,t,z],[l,t,z]);
 const left=-halfWidth,right=halfWidth,outer=.14;
 // Fine dark joints divide the upper mirror. Leave the existing raised silver
 // inscription proud of these panes, at its photo-registered world location.
 face(glass,left,right,head,top,outer);
 for(let i=1;i<8;i++){
  const x=left+i*(right-left)/8;face(joints,x-.012,x+.012,head,top,outer+.007);
 }
 for(const y of [4.52,5.62])face(joints,left,right,y-.012,y+.012,outer+.007);
 face(trim,left,right,head-.13,head,outer+.016);
 reveal.quad([left,head-.13,outer],[left,head-.13,door],[right,head-.13,door],[right,head-.13,outer]);
 // The back edge of the existing top step is .045 m forward of the glazing datum.
 reveal.quad([left,floor,door],[left,floor,.047],[right,floor,.047],[right,floor,door]);
 for(const [x,normal] of [[left,1],[right,-1]]){
  const corners=[[x,floor,outer],[x,floor,door],[x,head-.13,door],[x,head-.13,outer]];
  if(normal<0)corners.reverse();reveal.quad(...corners);
 }
 // Each automatic door head spans two sliding leaves and their fixed side
 // lights. The transom is continuous above the three paired assemblies.
 const railTop=2.59;
 face(doors,left,right,floor,head-.13,door);
 for(let i=0;i<=12;i++){
  const x=left+i*(right-left)/12,main=i%4===0,w=main?.095:.046;
  face(rails,Math.max(left,x-w/2),Math.min(right,x+w/2),floor,main?head-.13:railTop,door+.035);
 }
 face(rails,left,right,railTop-.10,railTop+.07,door+.042);
 face(rails,left,right,floor,floor+.055,door+.036);
 for(let i=0;i<3;i++){
  const x=left+(i+.5)*(right-left)/3;face(trim,x-.10,x+.10,railTop-.033,railTop+.025,door+.057);
 }
 engine.add(apronKey,approachApron(),Y.M.identity(),'#c8cabe',[7,owner,0,0]);
 for(const [key,g,c,mat] of [['mirror',glass,'#39606d',28],['doors',doors,'#49636a',28],['joints',joints,'#334549',29],['frames',rails,'#465256',29],['trim',trim,'#bcc5c3',29],['recess',reveal,'#a0a29a',24]]){
  engine.add('yingjie-front-'+key,g,frame,c,[mat,owner,0,0]);
 }
}
Y.YingjieEntranceFront={handles,fit,emit,walkArea,apronKey,gradeApron,fitFootpath,footpathSoil};
})(YY);
