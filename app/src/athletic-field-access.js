/* The 2023 PKU completion photograph shows a wicket between the May Fourth
 * track and the north basketball courts. The white plinth stops on both sides.
 * January 2026 imagery independently shows this break by the eastern straight.
 * https://imagepphcloud.thepaper.cn/pph/image/271/649/417.jpg
 * September 2013 street panoramas show the separate East Playground wicket
 * and street entrance at its southeast corner. Sizes and leaf angles are fits. */
(function(Y){
'use strict';
const prefix='athletic-field-access-',shared='shared-basketball-football-v36';
const z=x=>538.018+(x-321.93)*(535.375-538.018)/(363.795-321.93);
const north=x=>[x,z(x)];
const west=230.3,east=320.0490909090909;
const left=north(304.15),middle=north(306.61),right=north(309.12);
const corner=[253.086,-153.15],southwest=[162.788,-131.032],northeast=[221.409,-281.439];
function between(a,b,t){return a.map((v,i)=>v+(b[i]-v)*t);}
function inward(a,b,d){return between(a,b,d/Math.hypot(b[0]-a[0],b[1]-a[1]));}
const south=inward(corner,southwest,Math.hypot(corner[0]-southwest[0],corner[1]-southwest[1])*6/39);
const side=inward(corner,northeast,Math.hypot(corner[0]-northeast[0],corner[1]-northeast[1])/56);
const wicketA=inward(corner,southwest,1.70),wicketB=inward(corner,southwest,.32);
const fieldFold=[wicketA[0]-.24,wicketA[1]-1.14],trackFold=[right[0]+.28,right[1]+2.05];
// PKU's 2023 renovation panoramas (417.jpg and 425.jpg) show
// two transverse ball screens between three football pitches and one
// between the two rows of four volleyball courts. Follow the mapped
// court outlines to the eastern fence. Keep the track-side green access
// strip clear of the free ends; the exact opening widths are fits.
function divider(westNorth,westSouth,eastNorth,eastSouth,t,owner){
 const westEnd=between(westNorth,westSouth,t),eastEnd=between(eastNorth,eastSouth,t);
 return {a:inward(westEnd,eastEnd,.38),c:eastEnd,kind:'divider-panel',owner};
}
const pitchNW=[321.930,538.018],pitchSW=[325.619,615.975],pitchNE=[363.795,535.375],pitchSE=[367.604,613.710];
const pieces=[
 {a:north(west),c:left,kind:'track-panel',owner:288},{a:right,c:north(east),kind:'track-panel',owner:288},
 {a:left,c:middle,kind:'track-leaf',owner:288},{a:right,c:trackFold,kind:'track-leaf',owner:288},
 {a:south,c:wicketA,kind:'field-panel',owner:49},{a:wicketB,c:corner,kind:'field-post-bay',owner:49},
 {a:corner,c:side,kind:'field-panel',owner:49},{a:wicketA,c:fieldFold,kind:'field-leaf',owner:49},
 {a:wicketA,c:wicketB,kind:'field-transom',owner:49},
 divider(pitchNW,pitchSW,pitchNE,pitchSE,1/3,288),
 divider(pitchNW,pitchSW,pitchNE,pitchSE,2/3,288),
 divider(pitchSW,[327.788,664.697],[374.538,613.343],[377.630,662.043],.5,198)
];
function align(runs){
 if(!runs||runs.some(r=>r.source===prefix+'track-panel'||r.source===prefix+'field-panel'))return runs;
 const track=runs.some(r=>r.source===shared),field=runs.some(r=>r.pickId===49&&r.source==='way/226702532');
 if(!track&&!field)return runs;
 const out=runs.filter(r=>r.source!==shared||r.a[0]>=east-.001);
 for(const p of pieces){
  if((p.owner===49?!field:!track)||p.kind==='field-transom')continue;
  const height=p.kind.endsWith('leaf')?2.05:p.kind==='divider-panel'?2.45:p.owner===49?3.8:2.56;
  out.push({a:p.a,c:p.c,pickId:p.owner,height,mesh:true,campus:false,source:prefix+p.kind});
 }
 return out;
}
// Remove the original shared-grid rows only over its track frontage. The
// northern football fence and its two pre-existing access runs keep their IDs.
function fit(key,data,spatial,geometry){
 if(key!=='box')return null;
 const removed=[];
 for(let i=0;i<data.length;i+=28){
  const x=data[i+12];
  if(data[i+21]!==288||data[i+20]!==29||x<west-.001||x>=east-.001||Math.abs(data[i+14]-z(x))>.002)continue;
  const sx=Math.hypot(data[i],data[i+2]),sy=data[i+5],sz=Math.hypot(data[i+8],data[i+10]);
  if(Math.abs(data[i+2])>.08*sx||sz>.095)continue;
  if((sx<.10&&sy>3.5)||(sx>2.3&&sx<2.42&&sy<.07))removed.push(i/28);
 }
 if(!removed.length)return null;
 const count=data.length/28-removed.length,rows=new Float32Array(count*28),bounds=new Float32Array(count*5);
 let old=0,at=0;
 for(const end of [...removed,data.length/28]){
  rows.set(data.subarray(old*28,end*28),at*28);bounds.set(spatial.subarray(old*5,end*5),at*5);
  at+=end-old;old=end+1;
 }
 return {geometry,data:rows,spatial:bounds,count};
}
// The lane paving reaches the narrow sill under the wicket in the 2013
// panorama. Bridge the mapped gap between the lane ribbon and the level turf.
function eastWicketPaving(){
 const road=Y.CAMPUS.features.find(f=>f.properties.id==='way/1100821746');
 const ribbon=Y.Geo.ribbon(road.geometry.coordinates.slice(0,3),road.properties.width,.12).v;
 const ax=ribbon[0],az=ribbon[2],dx=ribbon[8]-ax,dz=ribbon[10]-az;
 const street=([x,z])=>{
  const t=((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz);
  return [ax+t*dx,.12,az+t*dz];
 };
 const turf=([x,z])=>[x,.20,z],soil=([x,,z])=>[x,.015,z];
 const west=inward(corner,southwest,1.85);
 const a=street(west),b=street(corner),c=turf(corner),d=turf(west);
 const g=new Y.Geo.Geometry();
 g.quad(a,b,c,d);
 g.quad(a,d,soil(d),soil(a));
 g.quad(c,b,soil(b),soil(c));
 return g;
}
function emit(engine){
 const geom=new Map(),unit=Y.Geo.box().v;
 const width=2.5;
 function block(g,x,y,w,h,d){
  for(let i=0;i<unit.length;i+=8)g.v.push(x+unit[i]*w,y+unit[i+1]*h,unit[i+2]*d,...unit.slice(i+3,i+8));
 }
 function wires(g,lo,hi){
  // Short-prism wire is three-sided so the mesh reads from both the courts
  // and track. Each packet is reused across the repeated framed bays.
  const half=width/2-.065,step=.115,r=.0033,depth=.025;
  for(const sign of [-1,1])for(let n=-Math.ceil((hi-lo+width)/step);n<=Math.ceil((hi-lo+width)/step);n++){
   const y=lo+n*step,t0=Math.min((lo-y)*sign,(hi-y)*sign),t1=Math.max((lo-y)*sign,(hi-y)*sign);
   const a=Math.max(-half,t0),b=Math.min(half,t1);if(b-a<1e-5)continue;
   const pt=(x,j)=>[x+(j===1?-sign*r:j===2?sign*r:0),y+sign*x+(j===1?r:j===2?-r:0),depth+(j===0?r:-r)];
   for(let j=0;j<3;j++)g.quad(pt(a,j),pt(b,j),pt(b,(j+1)%3),pt(a,(j+1)%3));
  }
 }
 function shape(kind,mat){
  const k=kind+'-'+mat;if(geom.has(k))return geom.get(k);
  const g=new Y.Geo.Geometry(),track=kind.startsWith('track'),screen=kind==='track-panel';
  const leaf=kind.endsWith('leaf'),transom=kind==='field-transom',divider=kind==='divider-panel';
  const lo=screen?.50:transom?2.20:.24,hi=divider?2.65:leaf?2.14:track?2.68:3.96;
  if(mat==='base'){
   block(g,0,.112,width,.70,.28);block(g,0,.458,width,.055,.32);
  }else if(mat==='frame'){
   block(g,0,lo,width,.048,.052);block(g,0,hi-.024,width,.048,.052);
   const foot=divider?.194:lo;
   for(const end of [-1,1])block(g,end*(width/2-.031),(foot+hi)/2,.062,hi-foot,.072);
   if(leaf)block(g,0,(lo+hi)/2,.042,hi-lo,.045);
   if(!track&&!leaf&&!transom&&!divider)block(g,0,2.17,width,.050,.055);
  }else wires(g,lo+.032,hi-.054);
  geom.set(k,g);return g;
 }
 const colors={base:'#c6c8b9',frame:'#49594f',wire:'#58685a'};
 for(const p of pieces){
  const length=Math.hypot(p.c[0]-p.a[0],p.c[1]-p.a[1]),yaw=Math.atan2(p.a[1]-p.c[1],p.c[0]-p.a[0]);
  const panels=p.kind.endsWith('panel')?Math.max(1,Math.round(length/2.5)):1;
  const materials=p.kind==='track-panel'?['base','frame','wire']:['frame','wire'];
  for(let j=0;j<panels;j++){
   const c=between(p.a,p.c,(j+.5)/panels);
   const m=Y.M.transform([c[0],0,c[1]],[length/panels/width,1,1],yaw);
   for(const mat of materials)engine.add(prefix+p.kind+'-'+mat,shape(p.kind,mat),m,colors[mat],[mat==='base'?24:29,p.owner,0,0]);
  }
 }
 engine.add('site-walk-east-field-wicket',eastWicketPaving(),Y.M.identity(),'#a49b89',[24,49,0,0]);
}
Y.AthleticFieldAccess={align,emit,fit,handles:key=>key==='box'};
})(YY);
