/* Heren No. 19 on Wusi Road. The September 2013 west-looking view and the
 * historic-building inventory photograph show the central doorway, stone
 * steps and vertically aligned windows. Opening sizes and rises are fits. */
(function(Y){
'use strict';
const M=Y.M,owner=10,wallKey='heren-19-end1-wall-box',prefix='heren19-east-';
const north=[106.080,561.390],south=[106.763,572.782];
const width=Math.hypot(north[0]-south[0],north[1]-south[1]);
const centre=north.map((n,i)=>(n+south[i])/2);
const angle=-Math.atan2(north[1]-south[1],north[0]-south[0]);
const root=M.transform([centre[0],0,centre[1]],[1,1,1],angle);
const openings=[
 {low:.56,high:3.16,half:.89},
 {low:4.38,high:6.48,half:.86},
 {low:7.58,high:9.48,half:.86}
];
const handles=key=>key===wallKey;
function fit(key,rows,spatial,geometry){
 if(!handles(key))return null;
 const output=[];
 let changed=false;
 for(let i=0;i<rows.length;i+=28){
  const row=rows.subarray(i,i+28),w=Math.hypot(row[0],row[2]),h=row[5];
  const low=row[13]-h/2,high=row[13]+h/2;
  const holes=openings.filter(o=>o.low<high-.001&&o.high>low+.001);
  // Only original full-width panels and belt courses cross the aperture.
  // The separate pair of full-height central pilasters stays in place.
  if(row[21]!==owner||Math.abs(w-width)>.002||!holes.length){
   output.push(...row);continue;
  }
  changed=true;
  function panel(left,right,bottom,top){
   const next=row.slice(),mid=(left+right)/2,scale=(right-left)/w;
   next[0]*=scale;next[2]*=scale;
   next[5]=top-bottom;next[13]=(top+bottom)/2;
   next[12]+=mid*row[0]/w;next[14]+=mid*row[2]/w;
   output.push(...next);
  }
  const levels=[low,high];
  for(const o of holes){
   if(o.low>low)levels.push(o.low);
   if(o.high<high)levels.push(o.high);
  }
  levels.sort((a,b)=>a-b);
  for(let j=1;j<levels.length;j++){
   const lo=levels[j-1],hi=levels[j],mid=(lo+hi)/2;
   const hole=holes.find(o=>mid>o.low&&mid<o.high);
   if(hole){
    panel(-w/2,-hole.half,lo,hi);panel(hole.half,w/2,lo,hi);
   }else panel(-w/2,w/2,lo,hi);
  }
 }
 if(!changed)return null;
 const data=new Float32Array(output);
 return {data,spatial:Y.Visibility.prepare(data,geometry),geometry,count:data.length/28};
}
function emit(engine){
 const cube=Y.Geo.box(),wood='#803b32',glass='#626d61',stone='#b1ada1';
 function box(key,x,y,z,w,h,d,color,material){
  engine.add(prefix+key,cube,M.multiply(root,M.transform([x,y,z],[w,h,d],0)),color,[material,owner,0,0]);
 }
 // Fit four equal rises between the block paving (0.165 m above this
 // building's datum at the outer nosing) and the rigid 0.56 m threshold.
 const apron=.165,threshold=openings[0].low;
 const depths=[1.94,1.61,1.28,.95,-.32];
 for(let i=0;i<4;i++){
  // The lower slab runs 1 mm under the higher one. Independent Float32
  // transforms would otherwise leave a hairline gap exactly at the riser.
  const height=apron+(threshold-apron)*(i+1)/4,outer=depths[i],inner=depths[i+1]-(i<3?.001:0);
  box('steps',0,height/2,(outer+inner)/2,2.86,height,outer-inner,stone,24);
 }
 for(const [i,o] of openings.entries()){
  const w=2*o.half,h=o.high-o.low,mid=(o.low+o.high)/2,door=i===0;
  box('glass',0,mid,-.286,w,h,.050,glass,5);
  for(const x of [-o.half+.045,o.half-.045]){
   box('frame',x,mid,-.239,.09,h,.065,wood,6);
  }
  for(const y of [o.low+.045,o.high-.045])box('frame',0,y,-.239,w,.09,.065,wood,6);
  if(door){
   const split=o.low+.83,head=o.high-.65;
   box('frame',0,(o.low+head)/2,-.237,.092,head-o.low,.075,wood,6);
   box('frame',0,(head+o.high)/2,-.237,.082,o.high-head,.070,wood,6);
   for(const side of [-1,1]){
    box('frame',side*w/4,(o.low+split)/2,-.231,w/2-.093,split-o.low,.072,wood,6);
   }
   for(const y of [split,head])box('frame',0,y,-.223,w,.082,.082,wood,6);
  }else{
   const bar=o.low+.54;
   box('frame',0,bar,-.229,w,.095,.080,wood,6);
   box('frame',0,o.low+.27,-.231,.066,.54,.074,wood,6);
   for(const x of [-w/6,w/6])box('frame',x,(bar+o.high)/2,-.231,.080,o.high-bar,.077,wood,6);
   box('stone',0,o.low-.035,.014,w+.09,.085,.20,stone,24);
  }
 }
 // The inventory photo shows the shallow stone hood, carried by the two
 // central pilasters; no roofed vestibule projects into the forecourt.
 box('stone',0,3.65,.25,2.86,.16,.67,stone,24);
}
function collect(key,geometry,rows,Y,_court,_walls,paving){
 if(key!==prefix+'steps')return;
 const v=geometry().v;
 for(let i=0;i<rows.length;i+=28){
  if(rows[i+21]!==owner)continue;
  const m=rows.subarray(i,i+16);
  for(let j=0;j<v.length;j+=24){
   const tri=[0,8,16].map(k=>Y.M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));
   const n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0]));
   if(n[1]>.99*Math.hypot(...n))paving(tri);
  }
 }
}
Y.HerenEastEntry={handles,fit,emit,collect};
})(YY);
