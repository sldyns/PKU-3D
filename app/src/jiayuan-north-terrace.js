/* North frontage of Jiayuan. The 9 Nov 2020 completion photo and the walk
 * published in April 2025 show its raised pavement and glass balustrade.
 * Mapped ways 513, 676, 677 and 679 locate the two western flights and the
 * parallel landing. The two runs and intervening shelf of the broad flight
 * were registered independently of the middle stair against the north gallery.
 * Heights, tread counts and metalwork are fitted. */
(function(Y){
'use strict';
const M=Y.M,G=Y.Geo,id=181,prefix='jiayuan181-north-terrace-';
// These four literal map ways have photo-fitted stair meshes. Their generic
// low treads and backing stripes would otherwise protrude into the lane.
const stairIds=new Set([513,621,672,676]);
const backingIds=[513,621,672,675,676,677,678,679];
const origin=[-225.218,509.981],rotation=.028497528267859795;
const frame=M.transform([origin[0],0,origin[1]],[1,1,1],rotation);
const top=2.20,front=-1.12,back=2.97,edgeWest=-2.58,edgeEast=72.34;
const stairHead=15.05,stairFoot=10.85,landingEnd=24.0;
const stairNorth=-4.60,stairSouth=-2.60;
function point(u,v){return [origin[0]+frame[0]*u+frame[8]*v,origin[1]+frame[2]*u+frame[10]*v];}
const area={pickId:id,ring:[[edgeWest,front],[edgeEast,front],[edgeEast,back],[55.166,back],[55.166,5.58],[20.593,5.58],[20.593,back],[edgeWest,back],[edgeWest,front]].map(p=>point(...p))};

function emit(engine){
 const groups=new Map(),cube=G.box().v;
 function mesh(key){if(!groups.has(key))groups.set(key,new G.Geometry());return groups.get(key);}
 function box(key,x,y,z,w,h,d){
  const g=mesh(key);
  for(let i=0;i<cube.length;i+=8)g.vertex([x+w*cube[i],y+h*cube[i+1],z+d*cube[i+2]],cube.slice(i+3,i+6),cube.slice(i+6,i+8));
 }
 function paving(corners,y,key='paving'){
  const g=mesh(key);
  const p=corners.map(([u,v])=>[u,y,v]),uv=p.map(([u,,v])=>[u,v]);
  g.tri(p[0],p[1],p[2],[uv[0],uv[1],uv[2]]);g.tri(p[0],p[2],p[3],[uv[0],uv[2],uv[3]]);
 }
 function slab(x1,x2,z1,z2,y){paving([[x1,z1],[x1,z2],[x2,z2],[x2,z1]],y);}
 function face(key,a,b,lo,hi){
  const p=[a,b].map(([u,v])=>[u,lo,v]),q=[a,b].map(([u,v])=>[u,hi,v]);
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]),g=mesh(key);
  g.tri(p[0],q[0],q[1],[[0,lo],[0,hi],[len,hi]]);g.tri(p[0],q[1],p[1],[[0,lo],[len,hi],[len,lo]]);
 }
 // Cross sections are perpendicular to the handrail even on its incline.
 function rail(a,b,r){
  const axis=M.norm(M.sub(b,a)),side=M.norm(M.cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),up=M.cross(axis,side);
  function ring(p){return Array.from({length:8},(_,i)=>p.map((v,j)=>v+r*(side[j]*Math.cos(i*Math.PI/4)+up[j]*Math.sin(i*Math.PI/4))));}
  const s=ring(a),t=ring(b),g=mesh('handrail');
  for(let i=0;i<8;i++){const j=(i+1)%8;g.quad(s[i],s[j],t[j],t[i]);}
 }
 function guard(a,b,base){
  const du=b[0]-a[0],dv=b[1]-a[1],n=Math.max(1,Math.round(Math.hypot(du,dv)/1.37));
  const xy=t=>[a[0]+du*t,a[1]+dv*t];
  for(let i=0;i<=n;i++){
   const [u,v]=xy(i/n);box('posts',u,base+.48,v,.052,.96,.058);
   if(i<n){
    const l=xy((i+.030)/n),r=xy((i+.970)/n);
    face('balustrade',l,r,base+.070,base+.91);
   }
  }
 }
 function parapet(a,b){
  face('brick',a,b,-.30,top-.09);face('edge',a,b,top-.09,top);
  guard(a,b,top);
 }
 // A front riser joins each successive slab. Only exposed side cheeks are
 // carried down to the pavement; no hidden floor below the flight is added.
 function flight(from,along,length,width,count,handrails,{mid=0,skew=0,toe=0,joints=[]}={}){
  const side=[along[1],-along[0]],split=Math.ceil(count/2);
  const corner=(s,t)=>[from[0]+along[0]*t+side[0]*s,from[1]+along[1]*t+side[1]*s+skew*t/length];
  const going=(length-mid)/count,station=i=>i*going+(i>=split?mid:0);
  const level=i=>toe+(top-toe)*i/count;
  for(let i=0;i<count;i++){
   const h=level(i+1),lo=i?level(i):-.35,near=station(i),far=station(i+1);
   function strip(l,r,joint){
    paving([corner(l,near),corner(l,far),corner(r,far),corner(r,near)],h,joint?'stone-joints':'paving');
    face(joint?'stone-joints':'riser',corner(l,near),corner(r,near),lo,h);
   }
   // The frontal completion view shows three aligned joints through both
   // flights and across the deeper middle tread. The joints finish flush.
   let left=-width/2;
   for(const fraction of joints){
    const centre=width*fraction;
    strip(left,centre-.009,false);strip(centre-.009,centre+.009,true);left=centre+.009;
   }
   strip(left,width/2,false);
   face('cheek',corner(-width/2,far),corner(-width/2,near),-.35,h);
   face('cheek',corner(width/2,near),corner(width/2,far),-.35,h);
  }
  for(const s of handrails){
   const at=(t,y)=>{const [u,v]=corner(s,t);return [u,y,v];};
   // On the shorter western treads the end uprights are closer than 12 cm
   // to the nosing. Keep both uprights inside the rail they actually support.
   const first=Math.min(.12,going/2);
   const last=Math.max(length-.12,station(count-1)+going/2);
   const heights=[[first,level(1)],[last,top]];
   if(mid)heights.splice(1,0,[split*going,level(split)],[station(split),level(split)]);
   for(let j=1;j<heights.length;j++){
    const [s0,h0]=heights[j-1],[s1,h1]=heights[j];
    rail(at(s0,h0+.86),at(s1,h1+.86),.028);
   }
   for(const i of [0,split-1,count-1]){
    const h=level(i+1),t=station(i)+going/2;
    const j=Math.max(1,heights.findIndex(([s])=>s>=t)),[s0,h0]=heights[j-1],[s1,h1]=heights[j];
    rail(at(t,h),at(t,h0+.86+(t-s0)/(s1-s0)*(h1-h0)),.023);
   }
  }
 }
 slab(edgeWest,edgeEast,front,back,top);
 slab(stairHead,landingEnd,stairNorth,front,top);
 // The broad west stair faces the lane. The middle stair meets its own
 // projecting landing sideways. The north-east steps are visible at 09:28.
 flight([0,-4.55],[0,1],4.55+front,5.16,15,[-2.47,2.47],{mid:.47,joints:[-.25,0,.25]});
 flight([stairFoot,(stairNorth+stairSouth)/2],[1,0],stairHead-stairFoot,stairSouth-stairNorth,13,[-.92,.92],{toe:-.075});
 flight([70.78,-4.90],[0,1],4.90+front,3.12,13,[-1.46,1.46]);
 // The other stair in the northeast corner faces the east lane (way 672).
 // Its skewed top shares the complete eastern edge of the landing.
 flight([76.40,-1.88],[-1,0],76.40-edgeEast,2.12,13,[-.98,.98],{skew:1.88});
 face('cheek',[edgeWest,back],[edgeWest,front],-.30,top);
 // The 2020 full-resolution view shows the west return on its own pale
 // kerb above the service forecourt. It begins behind the stair handrail.
 const returnWidth=.20,returnHeight=.10,returnAxis=edgeWest+returnWidth/2;
 box('edge',returnAxis,top+returnHeight/2,(back+front)/2,returnWidth,returnHeight,back-front);
 guard([returnAxis,back],[returnAxis,front],top+returnHeight);
 parapet([2.58,front],[stairHead,front]);
 parapet([stairHead,front],[stairHead,stairSouth]);
 parapet([stairHead,stairNorth],[landingEnd,stairNorth]);
 parapet([landingEnd,stairNorth],[landingEnd,front]);
 parapet([landingEnd,front],[69.22,front]);
 const finishes={paving:['#c9c6bc',55],brick:['#8b8d87',1],edge:['#c8c8c1',24],riser:['#adaea6',24],
  cheek:['#989992',24],'stone-joints':['#919187',24],balustrade:['#a8b7ae',44],posts:['#a9a99e',29],handrail:['#a5a7a1',29]};
 for(const [key,g] of groups){
  const [colour,mat]=finishes[key];
  engine.add(prefix+key,g,frame,colour,[mat,id,0,0]);
 }
}
function collect(key,geometry,rows,Y,court,wall,paving){
 const gallery='jiayuan181-focus-north-';
 const floor=key===prefix+'paving'||key===prefix+'stone-joints'||key===gallery+'floor';
 const backWall=key===gallery+'brick';
 const framePart=key.startsWith(gallery)&&['pier-feet','wing-bases','doors'].includes(key.slice(gallery.length));
 const name=key.startsWith(prefix)?key.slice(prefix.length):'';
 if(!floor&&!backWall&&!framePart&&!['balustrade','brick','cheek','handrail'].includes(name))return;
 const v=geometry().v;
 for(let i=0;i<rows.length;i+=28){
  const m=rows.subarray(i,i+16);
  // The single full-height backing wall also closes the joints between the
  // glazed bays. Other brick rows are beams, upper walls and narrow piers.
  if(backWall&&(m[5]<15||Math.hypot(m[0],m[2])<60))continue;
  for(let j=0;j<v.length;j+=24){
   if(floor&&v[j+4]<.99||!floor&&Math.abs(v[j+4])>.63)continue;
   const tri=[0,8,16].map(k=>M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));
   if(floor){court(id,tri);paving(tri);}else wall(id,tri);
  }
 }
}
// The mapped north frontage has shared junctions at the ends of its stairs.
// Fit the walking centreline to the upper and lower landings, retaining the
// original graph and the map geometry for every entrance.
const walkWays=new Set(['way/1149802304','way/1159305408','way/1159305409','way/1161063856',
 'way/1161063859','way/1161063860','way/1161063861','way/1161063862','way/1161063863']);
function passage(edge){
 if(!walkWays.has(edge.source))return null;
 const a=edge.points[0],b=edge.points.at(-1);
 const middleToe=()=>point(stairFoot-.95,(stairNorth+stairSouth)/2);
 const middleHead=()=>point(stairHead+.95,(stairNorth+stairSouth)/2);
 const eastRun=()=>[point(77.35,-1.88),point(76.40,-1.88),point(edgeEast,0)];
 const eastward=a[0]<b[0],southward=a[1]<b[1];
 switch(edge.source){
 case 'way/1161063859':{
  const road=southward?a:b,line=[road,point(stairFoot-.95,-5.45),middleToe()];
  return southward?line:line.reverse();
 }
 case 'way/1161063860':return eastward?[middleToe(),middleHead()]:[middleHead(),middleToe()];
 case 'way/1161063861':{
  // Only the north-south leg of this L-shaped way turns off the stair.
  if(Math.abs(a[1]-b[1])<=Math.abs(a[0]-b[0]))return null;
  const landing=southward?b:a,line=[middleHead(),point(stairHead+.95,0),landing];
  return southward?line:line.reverse();
 }
 case 'way/1159305408':{
  const terrace=southward?a:b,lane=southward?b:a;
  const line=[lane,point(75.9,6.8),point(77.35,1.8),...eastRun(),terrace];
  return southward?line.reverse():line;
 }
 // The short west spur ends on the mapped wall. Its public endpoint is
 // the last part of the landing where a standing visitor clears that wall.
 case 'way/1161063862':return southward?[a,point(0,2.25)]:[point(0,2.25),b];
 case 'way/1161063856':return eastward?[a,...eastRun().reverse(),b]:[a,...eastRun(),b];
 }
 return null;
}
Y.JiayuanNorthTerrace={emit,collect,area,point,walkWays,passage,stairIds,backingIds};
})(YY);
