/* East face of the Southeast Gate shelter, December 2023 photograph in
   assets/references/southeast-gate-2023.jpg. The arched blue fluted infill,
   silver glazing bars and open steel underside are visible. Dimensions use
   the existing twin shelter footprints; neither the banner nor its fixings
   are permanent architectural features. */
(function(Y){
'use strict';
const owner=766, roofKey='southeast33-blue-canopy', endKey='gate766-east-arched-end';
const half=2.90, depth=2.60, eave=2.99, rise=.79, sill=2.72;
const radius=(half*half+rise*rise)/(2*rise), circleY=eave+rise-radius;
const segments=40, arcY=x=>circleY+Math.sqrt(radius*radius-x*x);
const xs=Array.from({length:segments+1},(_,i)=>half*(2*i/segments-1));
const sharedColours={box:Y.M.color('#a3b4af'),cyl8_1:Y.M.color('#c1ccc5')};
function box(g,x,y,z,w,h,d,closedBottom=true){
 const lo=[x-w/2,y-h/2,z-d/2],hi=[x+w/2,y+h/2,z+d/2];
 const [a,b,c]=lo,[u,v,s]=hi;
 g.quad([a,b,s],[u,b,s],[u,v,s],[a,v,s]);g.quad([u,b,c],[a,b,c],[a,v,c],[u,v,c]);
 g.quad([a,b,c],[a,b,s],[a,v,s],[a,v,c]);g.quad([u,b,s],[u,b,c],[u,v,c],[u,v,s]);
 g.quad([a,v,s],[u,v,s],[u,v,c],[a,v,c]);
 if(closedBottom)g.quad([a,b,c],[u,b,c],[u,b,s],[a,b,s]);
}
// A segment of a barrel with real sheet thickness. Each edge follows the
// same section as the overlapping extrusions, including the last short bay.
function curved(g,front,back,topOffset,thickness,topVisible=true){
 const section=x=>{
  const h=arcY(x)+topOffset;
  return [[x,h,back],[x,h,front],[x,h-thickness,front],[x,h-thickness,back]];
 };
 let left=section(xs[0]);g.quad(...left.slice().reverse());
 for(const x of xs.slice(1)){
  const right=section(x);
  for(const k of topVisible?[0,2]:[2]){
   const normal=p=>{const nx=p[0]/radius,ny=(arcY(p[0])-circleY)/radius;return k===0?[nx,ny,0]:[-nx,-ny,0];};
   const nl=normal(left[k]),nr=normal(right[k]);
   g.tri(left[k],left[k+1],right[k+1],undefined,[nl,nl,nr]);
   g.tri(left[k],right[k+1],right[k],undefined,[nl,nr,nr]);
  }
  g.quad(left[1],left[2],right[2],right[1]);
  g.quad(left[3],left[0],right[0],right[3]);
  left=right;
 }
 g.quad(...left);
}
function roof(){
 const g=new Y.Geo.Geometry();curved(g,depth,-depth,0,.034);return g;
}
function endPanel(){
 const g=new Y.Geo.Geometry(),z=depth+.011,inside=z-.035;
 // Shallow horizontal flutes are clipped by the same polygonal arc as the
 // sheet edge. Include the arc's break heights to meet it exactly at the top.
 const ridge=eave+rise,spacing=.0275;
 const positive=xs.slice(segments/2),heights=positive.map(arcY);
 const levels=new Set([sill,...heights]);
 for(let h=sill+spacing/2;h<ridge;h+=spacing/2)levels.add(h);
 const frontAt=h=>z+.0015*(1-Math.cos((h-sill)*Math.PI*2/spacing))/2;
 function widthAt(h){
  if(h<=eave)return half;
  const i=heights.findIndex(y=>y<=h);
  if(i<=0)return 0;
  const t=(heights[i-1]-h)/(heights[i-1]-heights[i]);
  return positive[i-1]+(positive[i]-positive[i-1])*t;
 }
 let prev;
 for(const h of [...levels].sort((a,b)=>a-b)){
  const w=widthAt(h),z0=frontAt(h),row=[[-w,h,z0],[w,h,z0],[w,h,inside],[-w,h,inside]];
  if(prev){
   for(const k of [0,1,3]){
    const next=(k+1)%4;
    g.tri(prev[k],prev[next],row[next]);
    if(w||k%2)g.tri(prev[k],row[next],row[k]);
   }
  }else g.quad(...row.slice().reverse());
  prev=row;
 }
 // The inside skin is smooth. Only its outline needs the arch vertices.
 const centre=[0,sill,inside],back=xs.map(x=>[x,arcY(x),inside]);
 g.tri(centre,[-half,sill,inside],back[0]);
 for(let i=1;i<back.length;i++)g.tri(centre,back[i-1],back[i]);
 g.tri(centre,back[back.length-1],[half,sill,inside]);
 return g;
}
function framing(){
 const g=new Y.Geo.Geometry();
 for(const station of [-2.42,0,2.42]){
  curved(g,station+.045,station-.045,-.034,.076,false);
  for(const x of [-2.82,2.82]){
   const bottom=-.11,top=arcY(x)-.09;
   box(g,x,(top+bottom)/2,station,.105,top-bottom,.105,false);
  }
 }
 for(const side of [-1,1])box(g,side*2.82,eave-.11,0,.105,.145,depth*2);
 for(const x of [-1.46,0,1.46])box(g,x,arcY(x)-.067,0,.05,.065,4.84);
 box(g,0,eave-.17,-2.42,5.64,.095,.09);
 return g;
}
function trim(){
 const g=new Y.Geo.Geometry();
 for(const front of [-depth,depth])curved(g,front+.025,front-.025,.015,.052);
 box(g,0,sill,depth+.023,2*half+.035,.054,.064);
 for(const x of [-half,-half/2,0,half/2,half]){
  const top=arcY(x),width=Math.abs(x)===half?.055:.066;
  box(g,x,(sill+top)/2,depth+.030,width,top-sill,.046);
 }
 for(const x of [-2.82,2.82])for(const z of [-2.42,0,2.42]){
  box(g,x,.017,z,.21,.045,.21);box(g,x,.094,z,.128,.13,.128,false);
 }
 return g;
}
function handles(key){return key===roofKey||key===endKey||key==='box'||key==='cyl8_1';}
function fit(key,rows,bounds,geometry){
 if(key===roofKey||key===endKey){
  const updated=key===roofKey?roof():endPanel(),data=rows.slice();
  const colour=Y.M.color(key===roofKey?'#258fa5':'#24879d');
  for(let i=0;i<data.length;i+=28)data.set(colour,i+16);
  return {data,geometry:updated,spatial:Y.Visibility.prepare(data,updated),count:data.length/28};
 }
 // Only the original 16 shelter columns/eave rails and 144 segmented arc
 // tubes use these finishes on owner 766. Shared boxes for all other objects
 // retain their spatial records and original row order.
 const colour=sharedColours[key];if(!colour)return null;
 const removed=[];
 for(let i=0;i<rows.length;i+=28){
  if(rows[i+21]===owner&&rows[i+20]===29&&colour.every((v,j)=>Math.abs(rows[i+16+j]-v)<1e-6))removed.push(i/28);
 }
 if(!removed.length)return null;
 const total=rows.length/28,count=total-removed.length,data=new Float32Array(count*28),spatial=new Float32Array(count*5);
 let start=0,to=0;
 for(const end of [...removed,total]){
  data.set(rows.subarray(start*28,end*28),to*28);spatial.set(bounds.subarray(start*5,end*5),to*5);
  to+=end-start;start=end+1;
 }
 return {geometry,data,spatial,count};
}
function emit(engine){
 const f=Y.CAMPUS.features.find(f=>f.properties.pickId===owner),[x,z]=f.geometry.coordinates;
 const frame=framing(),caps=trim();
 for(const shift of [-8.2,8.2]){
  const m=Y.M.transform([x,.12,z-shift],[1,1,1],Math.PI/2),meta=[29,owner,0,0];
  engine.add('gate766-shelter-frame',frame,m,'#889c9e',meta);
  engine.add('gate766-shelter-trim',caps,m,'#c6cecc',meta);
 }
}
Y.SoutheastGateShelters={handles,fit,emit};
})(YY);
