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
// Building 21 inventory, west gallery. Below the separate glazed fanlight,
// each leaf has one light over a pair of recessed painted timber panels.
// The stone jambs return into the masonry opening on either side.
function westGalleryDoor21(box){
 const x=0,lo=.48,hi=3.22,half=1.125,jamb=.13,frame=.085;
 const jambEdge=half-jamb,leafHalf=jambEdge-frame,wood='#963e32',recess='#84392f';
 for(const side of [-1,1]){
  box(x+side*(half-jamb/2),(lo+hi)/2,-.075,jamb,hi-lo,.31,'#b2b3a9',24);
  box(x+side*(jambEdge-frame/2),(lo+hi)/2,-.15,frame,hi-lo,.105,wood,6);
 }
 const head=hi-frame,transom=2.62,panelTop=1.45;
 box(x,hi-frame/2,-.15,jambEdge*2,frame,.105,wood,6);
 box(x,(head+transom)/2,-.214,leafHalf*2,head-transom,.025,'#675b42',28);
 box(x,transom,-.145,leafHalf*2,.13,.12,wood,6);
 box(x,(lo+transom)/2,-.15,.085,transom-lo,.115,wood,6);
 for(const side of [-1,1]){
  const cx=x+side*leafHalf/2;
  box(cx,(panelTop+transom)/2,-.214,leafHalf,transom-panelTop,.025,'#5e5949',28);
  box(cx,(lo+panelTop)/2,-.185,leafHalf,panelTop-lo,.055,recess,6);
  for(const edge of [-1,1])
   box(cx+edge*(leafHalf-.075)/2,(lo+panelTop)/2,-.137,.075,panelTop-lo,.07,wood,6);
  for(const [y,rail] of [[lo+.05,.1],[lo+.58,.085]])
   box(cx,y,-.137,leafHalf-.15,rail,.07,wood,6);
  box(cx,panelTop,-.144,leafHalf,.11,.12,wood,6);
 }
}
function westGallerySteps21(box){
 const x=0;
 // Relative to No.21, the gallery paving is at +.20 m (the gallery is
 // anchored to No.20). Three shallow rises terminate at the door sill.
 const floor=.20,sill=.48,edges=[1.51,1.20,.89,-.22];
 for(let i=0;i<3;i++){
  // Let the finished landing cover the top face of the wall plinth below
  // the recessed leaves. They otherwise share a plane inside the reveal.
  const top=floor+(sill-floor)*(i+1)/3+(i===2?.001:0),front=edges[i],rear=edges[i+1]-.001;
  box(x,(top+floor)/2,(front+rear)/2,2.67,top-floor,front-rear,'#b5b5a6',24);
 }
}


const westOpening='heren-21-end0-openings-box',westStair='heren-21-end0-end-entry-box';
const westA=[57.178,624.858],westB=[57.878,636.860];
const westAngle=-Math.atan2(westB[1]-westA[1],westB[0]-westA[0]);
const westWidth=Math.hypot(westB[0]-westA[0],westB[1]-westA[1]);
function fitWest(key,rows,geometry){
 const door=key===westOpening,near=(a,b)=>Math.abs(a-b)<.0001;
 // Check the obsolete full glass leaf (or original low tread) first. Once
 // it has been replaced, applying the same fit again leaves the rows alone.
 const legacy=(i)=>rows[i+21]===9&&(door?
  rows[i+20]===5&&near(rows[i+5],2.74)&&near(rows[i+13],1.85):
  near(rows[i+5],.16)&&near(rows[i+13],.07));
 let start=0;
 while(start<rows.length&&!legacy(start))start+=28;
 if(start===rows.length)return null;
 const data=Array.from(rows.subarray(0,start)),template=rows.subarray(start,start+28);
 const cos=Math.cos(westAngle),sin=Math.sin(westAngle);
 function box(x,y,z,w,h,d,colour,material){
  const u=x+westWidth/2;
  const world=[westA[0]+u*cos+z*sin,y,westA[1]-u*sin+z*cos];
  data.push(...M.transform(world,[w,h,d],westAngle),...M.color(colour),template[19],
   material,...template.subarray(21));
 }
 if(door)westGalleryDoor21(box);else westGallerySteps21(box);
 for(let i=start;i<rows.length;i+=28){
  const affected=rows[i+21]===9&&Math.hypot(rows[i+12]-57.528,rows[i+14]-630.859)<1.65&&
   (door?rows[i+13]<=3.2201:near(rows[i+5],.16)&&rows[i+13]<.36);
  if(!affected)data.push(...rows.subarray(i,i+28));
 }
 const result=new Float32Array(data);
 return {data:result,spatial:Y.Visibility.prepare(result,geometry),geometry,count:result.length/28};
}
const handles=key=>key===wallKey||key===westOpening||key===westStair;
function fit(key,rows,spatial,geometry){
 if(key===westOpening||key===westStair)return fitWest(key,rows,geometry);
 if(key!==wallKey)return null;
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
