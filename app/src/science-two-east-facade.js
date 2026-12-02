/* The 2013 east and southeast panoramas show seven storeys on one plane.
 * Its paired second-floor windows, four tiers of wider sashes and shaded top
 * gallery are registered to the retained through-passage. Dimensions are fits. */
(function(Y){
'use strict';
const M=Y.M,G=Y.Geo,P=Y.ScienceTwoEastPassage,owner=26;
const c=.998837535,s=.048203398,front=-.26,northReturn=-44.6;
const stem='science2-east-elevation-';
const originalEnds=[9.57,7.45,5.33,3.21,1.09];
const ends=[9.55,5.10,1.60,-1.90,-5.40];
const oldTops=[4.55,7.95,11.35,14.75,18.15];
const tops=[8.35,11.95,15.55,19.15,22.75];
const gallerySouth=-8.9,galleryNorth=-53.0,ceiling=26.07;
const signs=[
 {v:-4.84,y:18.25,width:2.11},{v:-1.33,y:14.64,width:2.14},{v:2.19,y:11.02,width:2.17}
];
const shell='science2-continuous-step-body',deck='science2-east-deck';
const boxes=new Set(['v19-pale-tile-body','v19-ground-plinth','v19-facade-glass','v19-facade-frame',
 'v19-window-sill','science2-side-mullion','v19-ac-body','v19-ac-grille','v19-ac-slat',
 'v19-tile-joint','v19-tile-course','v19-rainpipe',deck]);
const fenestration=new Set(['v19-facade-glass','v19-facade-frame','v19-window-sill','science2-side-mullion']);
function handles(key){return boxes.has(key)||key===shell||key==='cyl8_1'||key.startsWith('science2-step-');}
function p(u,v,y){const [x,z]=P.point(u,v);return [x,y,z];}
function shift(row,dv,dy){
 const r=new Float32Array(row);r[12]+=s*dv;r[13]+=dy;r[14]+=c*dv;return r;
}
function terraceV(v){
 // Preserve the fixed south porch. The measured upper steps each recede
 // by one window pitch. Interpolate across each terrace deck.
 let i=0;while(i<3&&v<originalEnds[i+1])i++;
 return ends[i]+(v-originalEnds[i])*(ends[i+1]-ends[i])/(originalEnds[i+1]-originalEnds[i]);
}
function terraceY(y){
 if(y<=4.10)return y;
 if(y<4.55)return 4.10+(y-4.10)*(tops[0]-4.10)/.45;
 return tops[0]+(y-4.55)*3.60/3.40;
}
function steppedShell(rows,g){
 const m=rows,mesh=new G.Geometry();
 // The old east face would run across recessed glazing. Retain its ground
 // portion only where the existing vent wall and passage plates are mounted.
 for(let j=0;j<g.v.length;j+=24){
  const tri=[0,8,16].map(k=>{
   const q=Array.from(g.v.slice(j+k,j+k+8)),w=M.apply(m,[...q.slice(0,3),1]),[u,v]=P.local(w[0],w[2]);
   return [u,v,w[1],q[6],q[7]];
  });
  const east=tri.every(q=>q[0]<.05)&&Math.max(...tri.map(q=>q[1]))-Math.min(...tri.map(q=>q[1]))>.001;
  // Split at the head of the retained porch so the stepped upper wing can
  // grow vertically without moving the opening, its piers or the west mouth.
  function piece(low){
   let a=tri.at(-1);const poly=[];
   for(const b of tri){
    const da=a[2]-4.10,db=b[2]-4.10;
    if(da*db<0)poly.push(a.map((n,i)=>n+(b[i]-n)*da/(da-db)));
    if(low?db<=0:db>=0)poly.push(b);a=b;
   }
   if(east&&!low)return;
   const xyz=poly.map(([u,v,y])=>p(u,low?v:terraceV(v),low?y:terraceY(y)));
   for(let i=2;i<xyz.length;i++){
    const a=xyz[0],b=xyz[i-1],c=xyz[i];
    if(Math.hypot(...M.cross(M.sub(b,a),M.sub(c,a)))>1e-6)
     mesh.tri(a,b,c,[poly[0].slice(3),poly[i-1].slice(3),poly[i].slice(3)]);
   }
  }
  piece(true);piece(false);
 }
 const data=new Float32Array(rows);data.set(M.identity(),0);
 return {geometry:mesh,data,spatial:Y.Visibility.prepare(data,mesh),count:1};
}
// The east projection is a native cuboid with an east and a west wall.
// Cut only its street-facing part; all boxes are aligned to the facade axes.
function axes(row){
 const [u,v]=P.local(row[12],row[14]);
 const du0=-c*row[0]+s*row[2],du8=-c*row[8]+s*row[10];
 const a=Math.abs(du0)>Math.abs(du8)?0:8,b=8-a;
 return [[a,u,a===0?du0:du8],[b,v,s*row[b]+c*row[b+2]],[4,row[13],row[5]]];
}
function carve(row,region){
 const ax=axes(row),cut=ax.map(([,mid,scale],i)=>{
  const t=(region[i][0]-mid)/scale,j=(region[i][1]-mid)/scale;
  return [Math.max(-.5,Math.min(t,j)),Math.min(.5,Math.max(t,j))];
 });
 if(cut.some(([a,b])=>!(b-a>1e-6)))return;
 const result=[],bounds=[[-.5,.5],[-.5,.5],[-.5,.5]];
 function save(){
  const r=new Float32Array(row);
  for(let i=0;i<3;i++){
   const [col]=ax[i],[a,b]=bounds[i];
   for(let k=0;k<3;k++){r[12+k]+=row[col+k]*(a+b)/2;r[col+k]*=b-a;}
  }
  result.push(r);
 }
 for(const i of [1,2,0]){
  const [lo,hi]=cut[i];
  if(lo>-.499999){bounds[i]=[-.5,lo];save();}
  if(hi<.499999){bounds[i]=[hi,.5];save();}
  bounds[i]=cut[i];
 }
 return result;
}
const northSteps=[
 {u:-7.55,end:-5.05,top:9.12,south:northReturn},
 {u:-5.05,end:-2.15,top:12.72,south:northReturn},
 {u:-2.15,end:.78,top:16.32,south:-48.10},
 {u:.78,end:1.38,top:19.92,south:-51.60}
];
const cuts=[
 ...northSteps.map(t=>[[t.u-.02,t.end],[-61.45,northReturn],[t.top,30]]),
 [[-8.20,-7.54],[-61.45,northReturn],[9.12,30]],
 [[-9,1.05],[northReturn,-4.65],[-1,30]],
 [[-9,1.05],[-48.10,northReturn],[15.55,30]],
 [[-9,1.05],[-51.60,-48.10],[19.15,30]],
 [[-9,1.05],[galleryNorth,-51.60],[22.75,30]],
 // The south transverse range ends behind the stepped wing. Its east
 // corner yields to the last two terrace decks next to the south gable.
 [[-.01,6.30],[-1.90,-.60],[15.55,23]],
 [[-.01,6.30],[-5.40,-1.90],[19.15,23]]
];
function refitRow(key,row){
 if(row[21]!==owner)return;
 const [u,v]=P.local(row[12],row[14]),y=row[13];
 if(key.startsWith('science2-step-')){
  // Unique meshes have their geometry in building space and their origin at
  // the building centre. The shared fascia has one native row per tier.
  const i=key==='science2-step-fascia'?oldTops.findIndex(h=>Math.abs(y-h)<.30):
   4-Number(key.match(/^science2-step-(?:apron|cheek)-(\d)/)[1]);
  if(i<0)throw Error('Review Science Two terrace fascia registration');
  const r=shift(row,ends[i]-originalEnds[i],tops[i]-oldTops[i]);
  if(key.startsWith('science2-step-apron-'))r.set(M.color('#956d60'),16);
  return [r];
 }
 if(key==='cyl8_1'){
  // Only the diagonal tile seams have these short tilted cylinder axes.
  if(v<-.30||v>9.70||u<-.25||u>17.9||Math.abs(row[5])<.12)return;
  const i=oldTops.findIndex((h,i)=>Math.abs(v-(originalEnds[i]+.07))<.07&&Math.abs(y-(h+.165))<.06);
  if(i!==-1){const r=shift(row,ends[i]-originalEnds[i],tops[i]-oldTops[i]);r.set(M.color('#aa8577'),16);return [r];}
  return;
 }
 if(fenestration.has(key)){
  const eastward=Math.abs(-c*row[0]+s*row[2])<.002;
  if(eastward&&u<.02&&u>-.50&&v>-.85&&v<9.6)return [];
  if(eastward&&u>1.25&&u<1.78&&v> -20.0&&v<-.80)return [];
  if(!eastward&&u>-.01&&u<17.60&&y>4.20){
   const i=originalEnds.findIndex((end,i)=>i>0&&Math.abs(v-end)<.55&&Math.abs(y-(oldTops[i]-1.54))<1.40);
   if(i!==-1)return [shift(row,ends[i]-originalEnds[i],tops[i]-oldTops[i])];
  }
  if(eastward&&u>17.50&&u<18.2&&v>-.85&&v<9.60&&y>4.22){
   const i=Math.min(3,Math.max(0,Math.round((y-5.57)/3.4)));
   const moved=shift(row,0,tops[i]-oldTops[i]);
   const width=Math.hypot(row[0],row[2]),v0=terraceV(v-width/2),v1=terraceV(v+width/2);
   moved[0]*=(v1-v0)/width;moved[2]*=(v1-v0)/width;
   return [shift(moved,(v0+v1)/2-v,0)];
  }
 }
 // All the remaining cuts are east of the courtyard and north of the
 // through-passage. Reject distant rows before calculating any subdivisions.
 const ax=axes(row);
 if(ax[0][1]-Math.abs(ax[0][2])/2>6.31||ax[1][1]+Math.abs(ax[1][2])/2< -61.45||
    ax[1][1]-Math.abs(ax[1][2])/2>-.60)return;
 let parts=[row],changed=false;
 for(const cut of cuts)parts=parts.flatMap(r=>{
  const pieces=carve(r,cut);if(!pieces)return [r];changed=true;return pieces;
 });
 if(changed)return parts;
}
function fit(key,rows,bounds,g){
 if(!handles(key))return null;
 if(key===shell){
  if(rows.length!==28||rows[21]!==owner)throw Error('Review Science Two stepped shell');
  return steppedShell(rows,g);
 }
 const edits=new Map();let count=rows.length/28;
 for(let i=0;i<rows.length;i+=28){
  if(rows[i+21]!==owner)continue;
  const parts=refitRow(key,rows.subarray(i,i+28));
  if(parts){edits.set(i,parts);count+=parts.length-1;}
 }
 if(!edits.size)return null;
 const data=new Float32Array(count*28),spatial=new Float32Array(count*5);let dest=0,src=0;
 for(const [i,parts] of edits){
  data.set(rows.subarray(src,i),dest);spatial.set(bounds.subarray(src/28*5,i/28*5),dest/28*5);dest+=i-src;src=i+28;
  for(const r of parts){data.set(r,dest);spatial.set(Y.Visibility.prepare(r,g),dest/28*5);dest+=28;}
 }
 data.set(rows.subarray(src),dest);spatial.set(bounds.subarray(src/28*5),dest/28*5);
 return {geometry:g,data,spatial,count};
}
function emit(engine){
 const parts=new Map(),colors={
  wall:['#e6e3d7',24],base:['#dedbcd',24],head:['#d8d4c8',24],reveal:['#a8a69c',24],
  alloy:['#878a81',29],bronze:['#51483d',29],trim:['#444b49',29],gallery:['#4e5351',28],
  pane0:['#818e91',28],pane1:['#99a5a5',28],pane2:['#8d8376',28],
  tile:['#956d60',2],tileRib:['#ad897b',29],shop:['#78604d',5],fan:['#73766d',29],unit:['#c9c6b6',29],bracket:['#86867a',29]
 };
 const mesh=name=>{if(!parts.has(name))parts.set(name,new G.Geometry());return parts.get(name);};
 function face(name,south,north,lo,hi,u){
  if(south-north<.001||hi-lo<.001)return;
  mesh(name).quad(p(u,south,lo),p(u,north,lo),p(u,north,hi),p(u,south,hi));
 }
 function box(name,u0,u1,south,north,lo,hi){
  face(name,south,north,lo,hi,u0);
  const g=mesh(name);
  g.quad(p(u1,south,lo),p(u0,south,lo),p(u0,south,hi),p(u1,south,hi));
  g.quad(p(u0,north,lo),p(u1,north,lo),p(u1,north,hi),p(u0,north,hi));
  g.quad(p(u0,south,hi),p(u0,north,hi),p(u1,north,hi),p(u1,south,hi));
  g.quad(p(u1,south,lo),p(u1,north,lo),p(u0,north,lo),p(u0,south,lo));
 }
 const firstWide=-1.92,pitch=3.47;
 const ac=[[1,2,4,5,7,8,10,11],[1,3,4,6,7,9,11,12],[2,3,5,7,8,10,11,13],
  [1,4,5,7,9,10,12],[2,4,5,8,9,11,12],[0,2,4,7,10,11]];
 function condenser(v,y){
  const u=front-.54;
  box('unit',u,front+.015,v+.42,v-.42,y-.27,y+.27);
  const fan=mesh('fan'),z=v+.11,rad=.196,at=t=>p(u-.008,z+rad*Math.cos(t),y+rad*Math.sin(t));
  for(let j=0;j<12;j++)fan.tri(p(u-.008,z,y),at((j+1)*Math.PI/6),at(j*Math.PI/6));
  for(const dy of [-.10,0,.10])face('unit',z+.17,z-.17,y+dy-.009,y+dy+.009,u-.016);
  for(const a of [-.27,.27])box('bracket',u+.035,front,v+a+.026,v+a-.026,y-.325,y-.27);
 }
 function opening(south,north,lo,hi,u,back,type,index,level){
  const lining=mesh(type==='shop'?'head':'reveal');
  lining.quad(p(u,south,lo),p(back,south,lo),p(back,south,hi),p(u,south,hi));
  lining.quad(p(back,north,lo),p(u,north,lo),p(u,north,hi),p(back,north,hi));
  lining.quad(p(back,south,hi),p(back,north,hi),p(u,north,hi),p(u,south,hi));
  lining.quad(p(u,south,lo),p(u,north,lo),p(back,north,lo),p(back,south,lo));
  const sill=type==='shop'?.10:.048,ww=south-north;
  const material=type==='shop'?'bronze':'trim',frame=back-.033;
  const split=type==='gallery'?2:type==='wide'?3:type==='shop'?5:2;
  const codes=[0,1,0,2,0,0,1,2,0,1,1,0,2];
  for(let i=0;i<split;i++){
   const a=south-ww*i/split,b=south-ww*(i+1)/split;
   const col=type==='shop'?'shop':type==='gallery'?'gallery':'pane'+codes[(index*3+level+i)%codes.length];
   face(col,a,b,lo,hi,back);
   if(i>0)face(material,a+.023,a-.023,lo,hi,frame);
  }
  for(const v of [north+.026,south-.026])face(material,v+.026,v-.026,lo,hi,frame);
  for(const y of [lo+sill/2,hi-sill/2])face(material,south,north,y-sill/2,y+sill/2,frame);
  const rail=type==='narrow'?lo+(hi-lo)*.34:hi-(type==='shop'?.57:.45);
  face(material,south,north,rail-.028,rail+.028,frame-.004);
  if(type==='wide')face('alloy',south,north,hi-.158,hi-.113,frame);
 }
 function row({south,north,lo,hi,lowWin,highWin,windows,type,level}){
  const base=type==='shop',u=base?-.05:front,back=base?.23:type==='gallery'?.84:front+.22;
  const wall=base?'base':'wall';
  face(wall,south,north,lo,lowWin,u);face(wall,south,north,highWin,hi,u);
  let edge=south;
  for(const [j,[center,width]] of windows.entries()){
   const a=center+width/2,b=center-width/2;if(a>south-.008||b<north+.008)continue;
   face(wall,edge,a,lowWin,highWin,u);edge=b;
   opening(a,b,lowWin,highWin,u,back,type,j,level);
   if(type!=='gallery'&&ac[level]?.includes(j))condenser(center+(base?.37*width:width*.22),highWin+.42);
  }
  face(wall,edge,north,lowWin,highWin,u);
 }
 const bays=(start,n,width,step=pitch)=>Array.from({length:n},(_,i)=>[start-i*step,width]);
 row({south:-3.86,north:northReturn,lo:.02,hi:3.47,lowWin:.28,highWin:3.16,
  windows:bays(-6.91,6,5.82,2*pitch),type:'shop',level:0});
 // Cover the narrow joint above the east portal. The labelled jambs, grille
 // wall, daylight opening and west low-mounted plant remain the original meshes.
 face('base',3.85,-3.86,3.45,3.47,-.05);
 const narrow=[];for(let v=4.58;v>northReturn;v-=2*pitch)narrow.push([v,1.53],[v-2.28,1.54]);
 row({south:ends[0],north:northReturn,lo:3.47,hi:tops[0],lowWin:4.84,highWin:6.86,windows:narrow,type:'narrow',level:1});
 const northEdges=[northReturn,northReturn,-48.10,-51.60];
 for(let i=0;i<4;i++)row({south:ends[i+1],north:northEdges[i],lo:tops[i],hi:tops[i+1],
  lowWin:8.48+i*3.60,highWin:10.47+i*3.60,windows:bays(firstWide-i*pitch,17,2.73),type:'wide',level:i+2});
 row({south:gallerySouth,north:galleryNorth,lo:tops[4],hi:ceiling,lowWin:23.23,highWin:25.83,
  windows:bays(-10.46,13,2.76),type:'gallery',level:6});
 // Close the gallery beneath the projecting roof and its two end cheeks.
 const gallery=mesh('wall'),rear=6.35;
 gallery.quad(p(rear,galleryNorth,tops[4]),p(rear,gallerySouth,tops[4]),p(rear,gallerySouth,ceiling),p(rear,galleryNorth,ceiling));
 function endWall(v,u0,u1,lo,hi,south){
  const q=[p(u1,v,lo),p(u0,v,lo),p(u0,v,hi),p(u1,v,hi)];
  mesh('wall').quad(...(south?q:q.reverse()));
 }
 endWall(gallerySouth,front,rear,tops[4],ceiling,true);endWall(galleryNorth,front,rear,22.35,ceiling,false);
 // Seal the narrow band between the original west wall and its upper gallery.
 gallery.quad(p(7.85,galleryNorth,22.35),p(7.85,gallerySouth,22.35),p(7.85,gallerySouth,tops[4]),p(7.85,galleryNorth,tops[4]));
 gallery.quad(p(rear,gallerySouth,tops[4]),p(rear,galleryNorth,tops[4]),p(7.85,galleryNorth,tops[4]),p(7.85,gallerySouth,tops[4]));
 for(let i=0;i<5;i++){
  // The end of the tiled wall reads as a square parapet from the street.
  // Its short return joins the existing south-facing apron and its cap.
  const v=ends[i],top=tops[i],base=i?tops[i-1]:3.47;
  endWall(v,front,.16,base,top,true);
  const cap=mesh('wall');cap.quad(p(front,v,top),p(front,v-1.08,top),p(.22,v-1.08,top),p(.22,v,top));
 }
 // Southern end above the retained south entrance. The other four glazed
 // risers are the original south windows, moved with their masonry and eaves.
 const southGlass=mesh('pane0'),southTrim=mesh('trim');
 for(let i=0;i<4;i++){
  const a=1.15+i*4.15,b=a+3.3,v=ends[0]+.04;
  const patch=(g,x1,x2,lo,hi,off)=>g.quad(p(x2,v+off,lo),p(x1,v+off,lo),p(x1,v+off,hi),p(x2,v+off,hi));
  patch(southGlass,a,b,4.94,7.12,.02);
  for(const x of [a,a+1.1,a+2.2,b])patch(southTrim,x-.035,x+.035,4.94,7.12,.035);
  for(const y of [4.97,6.66,7.09])patch(southTrim,a,b,y-.035,y+.035,.035);
 }
 // Southern-facing returns perpendicular to the shop line. The floor-height
 // steps of the northern wing progressively expose the higher window rows.
 const southReturn=(name,v,u0,u1,lo,hi)=>mesh(name).quad(
  p(u1,v,lo),p(u0,v,lo),p(u0,v,hi),p(u1,v,hi));
 // On the north return, four photographed short eaves descend towards the
 // street. The two closest corners were registered from stations 32 and 33.
 for(const [i,{u,end,top,south}] of northSteps.entries()){
  const outer=u-.09,back=Math.min(end,u+1.05),far=-60.62;
  const lo=top+.10,hi=top+.79;
  mesh('tile').quad(p(outer,south,lo),p(outer,far,lo),p(back,far,hi),p(back,south,hi));
  face('head',south,far,lo-.22,lo,outer);
  for(let v=south-.15;v>far+.10;v-=.34)mesh('tileRib').quad(
   p(outer,v,lo+.01),p(outer,v-.033,lo+.01),p(back,v-.033,hi+.01),p(back,v,hi+.01));
  southReturn(i===0?'base':'wall',south+.025,u,end,.02,top);
  const cheek=mesh('wall');
  for(const v of [south,far]){
   const edge=[p(outer,v,lo-.22),p(outer,v,lo+.23),p(back,v,hi+.27),p(back,v,top-.12)];
   cheek.quad(...(v===south?edge.reverse():edge));
  }
  // The dark glass strip is visible immediately below each of the aprons.
  const x=u-.035;
  face('gallery',south-.28,far+.28,top-1.42,top-.20,x);
  for(let v=south-.36;v>far+.25;v-=1.42)face('alloy',v+.027,v-.027,top-1.42,top-.20,x-.015);
 }
 // The street-facing base returns to the unchanged northern footprint.
 southReturn('base',northReturn+.025,-2.15,1.04,.02,15.55);
 for(const [name,g] of parts){const [color,material]=colors[name];engine.add(stem+name,g,M.identity(),color,[material,owner,0,.5]);}
}
Y.ScienceTwoEastFacade={handles,fit,emit,signs,front,northReturn,galleryNorth,gallerySouth,ceiling};
})(YY);
