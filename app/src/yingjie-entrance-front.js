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
const body='v19-entrance-body',handles=key=>key===body||key==='v19-lobby-glass'||key==='v19-lobby-mullion';
function fit(key,data,spatial,geometry){
 if(!handles(key))return null;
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
 // The public map includes part of the open plaza in the building outline.
 // Join the native stone apron to the surrounding grade outside that outline.
 const join=geom(),inside=.315,outside=.12;
 join.quad([-apronHalf,inside,apronEnd],[-apronHalf,outside,southEdge],[apronHalf,outside,southEdge],[apronHalf,inside,apronEnd]);
 for(const x of [-apronHalf,apronHalf]){
  const wall=[[x,-.09,apronEnd],[x,-.09,southEdge],[x,outside,southEdge],[x,inside,apronEnd]];
  if(x>0)wall.reverse();join.quad(...wall);
 }
 join.quad([-apronHalf,-.09,southEdge],[apronHalf,-.09,southEdge],[apronHalf,outside,southEdge],[-apronHalf,outside,southEdge]);
 for(const [key,g,c,mat] of [['apron',join,'#c8cabe',7],['mirror',glass,'#39606d',28],['doors',doors,'#49636a',28],['joints',joints,'#334549',29],['frames',rails,'#465256',29],['trim',trim,'#bcc5c3',29],['recess',reveal,'#a0a29a',24]]){
  engine.add('yingjie-front-'+key,g,frame,c,[mat,owner,0,0]);
 }
}
Y.YingjieEntranceFront={handles,fit,emit,walkArea};
})(YY);
