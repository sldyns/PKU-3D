/* PKU Capital Construction's front-on completion photograph registers the south
 * inscription, gallery soffit and upper glazing. The admissions guide shows
 * the other name in block capitals on the slit-window end of the balcony face.
 * These stroke layouts and dimensions are original photographic fits. */
(function(Y){
'use strict';
const G=Y.Geo,M=Y.M,owner=181;

// Strokes are drawn on a 10 by 10 grid. The southern inscription has
// flared starts and tapering brush ends. The balcony lettering is sans serif.
const brush={
 家:['4.4,.5 5.3,1.2','1.2,3.1 1.6,2.1 5,1.8 8.9,1.8 8.2,2.8','2.1,3.7 5.4,3.15 7.8,3.05','5.3,3.3 3.8,4.4 1.6,5.15','4.1,4.1 5.1,5.3 5.55,7.1 5.45,8.65 5.15,9.25 3.65,8.65','4.75,4.85 3.4,5.95 1.35,6.85','5.3,6.15 3.65,7.5 .85,8.65','7.95,3.95 7.2,4.8 5.75,5.6','5.7,5.65 7.2,7.1 9.5,8.15'],
 园:['1.2,1.5 1.18,5.6 1.28,9.05','1.2,1.5 5,.98 8.7,.8 8.42,5.35 8.6,9.35','1.3,9 5.2,8.65 8.5,8.75','3,3.1 5.1,2.73 6.9,2.8','2.3,4.7 5.2,4.25 7.65,4.3','4.25,4.65 3.75,5.8 2.7,7.2','5.55,4.45 5.5,6 5.8,6.55 6.85,6.6 7.55,5.9'],
 食:['4.95,.55 4.1,1.95 2.7,3.35 .65,4.6','5.05,1.15 6.65,2.55 9.5,4.05','4.75,2.65 5.6,3.4','3.05,3.95 3.1,8.95 4.85,8.15','3.1,3.95 6.9,3.7 6.65,6.35 3.2,6.55','3.4,5.2 6.55,5.05','7.7,6.65 6.5,7.55','4.8,6.75 6.7,7.65 9.25,9.2'],
 堂:['4.75,.35 4.65,2.45','2.05,1.15 2.95,2.2','7.7,.75 6.75,2','1.05,3.95 1.6,2.95 5.1,2.65 8.9,2.55 8.15,3.7','2.95,4.05 3.15,5.7','3.05,4.05 6.85,3.8 6.55,5.5 3.2,5.7','4.95,5.7 4.85,8.5','2.35,7.25 5,6.85 7.7,6.8','1.05,8.95 5.45,8.6 9.1,8.55']
};
const block={
 南:['1.1,2.05 8.9,2.05','5,.55 5,3.25','1.65,9.1 1.65,3.4 8.4,3.4 8.4,9.05 7.3,9.05','3.55,4.25 4.1,5.22','6.5,4.2 5.9,5.22','3.05,5.55 7.02,5.55','3.1,7.12 6.95,7.12','5,5.65 5,8.6'],
 门:['2.15,.65 3.05,1.65','1.6,2.35 1.6,9.1','4.05,1.42 8.35,1.42 8.35,9.05 7.1,9.05'],
 家:['4.5,.55 5.5,1.55','1.05,3.25 1.05,1.9 8.95,1.9 8.95,3.25','2.1,3.65 7.9,3.65','5.3,3.7 3.6,4.55 1.45,5.15','3.9,4.45 5.15,5.75 5.5,7.4 5.3,8.75 4.8,9.25 3.3,9.25','4.7,5.25 3.2,6.15 1.1,6.95','5.15,6.65 3.6,7.8 .9,8.85','8.5,4.45 6.05,6.1','5.85,5.85 7.15,7.4 9.2,8.8'],
 园:['1,1 9,1 9,9 1,9 1,1','2.85,3.05 7.15,3.05','2.2,4.75 7.8,4.75','4.05,4.9 3.75,6.15 3.15,7.1 2.35,7.6','5.7,4.95 5.7,6.85 6.05,7.2 7.25,7.2 7.65,6.6'],
 食:['.65,4.15 2.65,3 4.95,.8 7.1,2.8 9.35,4','4.65,2.65 5.55,3.65','2.6,9.05 2.6,3.95 7.15,3.95 7.15,6.55 2.65,6.55','2.7,5.25 7,5.25','2.55,9.1 4.9,8.45','7.95,6.7 6.6,7.7','4.65,6.8 6.7,8 9.2,9.15'],
 堂:['5,.45 5,2.55','2.1,.8 3.05,2.05','7.9,.8 7,2.05','1,4.05 1,2.65 9,2.65 9,4.05','2.85,4.1 7.15,4.1 7.15,5.8 2.85,5.8 2.85,4.1','5,5.95 5,8.95','2.1,7.2 7.9,7.2','1,9.15 9,9.15']
};
const roman={
 Z:['1.2,.85 8.65,.85 1.3,9.05 8.8,9.05'],H:['1.65,.85 1.65,9.05','8.35,.85 8.35,9.05','1.65,4.75 8.35,4.75'],
 G:['8.3,2.25 7.15,1.25 5.9,.85 4,.85 2.7,1.55 1.8,3.1 1.6,5.4 2.05,7.25 3.3,8.6 4.8,9.05 6.65,8.85 8.35,8.05 8.35,5.45 5.2,5.45'],
 R:['1.85,9.05 1.85,.85 6.15,.85 7.55,1.45 8.1,2.75 7.65,4.1 6.4,4.75 1.85,4.75','5.35,4.85 8.65,9.05'],
 B:['1.85,9.05 1.85,.85 5.95,.85 7.35,1.45 7.8,2.75 7.4,3.9 6.05,4.65 1.85,4.65','5.85,4.65 7.55,5.35 8.15,6.75 7.7,8.15 6.25,9.05 1.85,9.05'],
 L:['1.9,.85 1.9,9.05 8.35,9.05'],D:['1.85,9.05 1.85,.85 5.6,.85 7.15,1.55 8.15,3.05 8.45,4.9 8.15,6.85 7.05,8.35 5.5,9.05 1.85,9.05'],
 J:['6.6,.8 6.6,7.15 6.2,8.5 5.2,9.05 3.3,9.05 2.2,8'],I:['5,.85 5,9.05'],
 A:['1.25,9.05 4.55,.85 5.45,.85 8.75,9.05','2.55,6.2 7.45,6.2'],
 Y:['.95,.85 5,5.25 9.05,.85','5,5.1 5,9.05'],U:['1.7,.85 1.7,6.6 2.2,8.15 3.5,9 6.5,9 7.8,8.15 8.3,6.6 8.3,.85'],
 N:['1.7,9.05 1.7,.85 2.15,.85 8.15,9.05 8.35,9.05 8.35,.85'],
 C:['8.4,2.3 7.4,1.3 6,.85 4.1,.85 2.8,1.5 1.95,2.9 1.65,4.7 1.9,6.8 2.85,8.25 4.1,9 6.2,9 7.35,8.55 8.4,7.45'],
 T:['.8,.85 9.2,.85','5,.9 5,9.05'],E:['8,.85 2,.85 2,9.05 8,9.05','2,4.8 7.25,4.8']
};

function stroke(g,points,width,depth,taper){
 const left=[],right=[];
 const unit=(a,b)=>{const x=b[0]-a[0],y=b[1]-a[1],n=Math.hypot(x,y);return n?[x/n,y/n]:[0,0];};
 for(let i=0;i<points.length;i++){
  const p=points[i],prev=points[Math.max(0,i-1)],next=points[Math.min(points.length-1,i+1)];
  const a=unit(prev,p),b=unit(p,next),nx=-a[1]-b[1],ny=a[0]+b[0];
  const tangent=i===points.length-1?a:b;
  const offset=width*.5/Math.max(.8,Math.abs(-nx*tangent[1]+ny*tangent[0]));
  const t=taper?(i===0?.56:i===points.length-1?.34:1.15):1;
  left.push([p[0]+nx*offset*t,p[1]+ny*offset*t]);right.push([p[0]-nx*offset*t,p[1]-ny*offset*t]);
 }
 const face=(a,b,c,d)=>g.quad([...a,depth],[...b,depth],[...c,depth],[...d,depth]);
 const side=(a,b)=>g.quad([...a,0],[...b,0],[...b,depth],[...a,depth]);
 for(let i=1;i<points.length;i++){
  const a=left[i-1],b=right[i-1],c=right[i],d=left[i];
  face(a,b,c,d);side(b,c);side(d,a);
 }
 // Stroke endpoints have a closed shallow return to the brick.
 side(left[0],right[0]);side(right.at(-1),left.at(-1));
}
function textMesh(word,glyphs,height,pitch,width,depth,brushStyle=false){
 const g=new G.Geometry(),total=(word.length-1)*pitch;
 for(let i=0;i<word.length;i++){
  const strokes=glyphs[word[i]];if(!strokes)continue;
  for(const path of strokes){
   const points=path.split(' ').map(pair=>{const [x,y]=pair.split(',').map(Number);return[(i*pitch-total/2)+(x-5)*height/10,(5-y)*height/10];});
   if(brushStyle&&points.length===2){
    const [a,b]=points;points.splice(1,0,[.58*a[0]+.42*b[0],.58*a[1]+.42*b[1]]);
   }
   stroke(g,points,width,depth,brushStyle);
  }
 }
 return g;
}
function modelFrame(){
 const feature=Y.CAMPUS.features.find(f=>f.properties.pickId===owner);
 const fr=Y.ArchitectureAdapter.frame(feature.geometry,0);
 return M.multiply(M.transform([fr.centre[0],0,fr.centre[1]],[(fr.w-.15)/96.5,.8520306930049945,(fr.d-.15)/85.92500000074506],fr.r),
                       M.transform([0,0,-3.33750000037253],[1,1,1],0));
}
function emit(engine,cube=G.box()){
 const root=modelFrame(),south=38.75,east=43.75;
 function place(key,g,x,y,z,w,h,d,color,material,angle=0){
  engine.add('jiayuan181-focus-'+key,g,M.multiply(root,M.transform([x,y,z],[w,h,d],angle)),color,[material,owner,0,0]);
 }
 function box(x,y,z,w,h,d,color,material=9){
  place('gallery-metal',cube,x,y,south+z,w,h,d,color,material);
 }
 // The gallery beam face is 0.60 in front of the original south plane.
 // The older flat atlas inscription at 0.41 is buried in this brick fascia.
 place('south-script',textMesh('家园食堂',brush,1.65,2.36,.125,.082,true),0,15.55,south+.617,1,1,1,'#eeeae0',9);
 // The construction photograph resolves this bronze English line beneath
 // the existing Zheng Ge Ru Building name on the south facade's east end.
 place('south-building-english',textMesh('ZHENG GE RU BUILDING',roman,.36,.27,.031,.039),36.75,19.98,south+.057,1,1,1,'#655747',9);
 // Two smaller metal characters lie just above the ground-floor doorway.
 place('south-door-name',textMesh('南门',block,.42,.55,.033,.032),0,5.43,south-.247,1,1,1,'#ebe8dc',9);
 // The 2025 admissions photograph shows a second, geometric sans-serif
 // inscription above four slits, on the terminal bay of the balcony facade.
 const zCentre=-32.95;
 place('balcony-title',textMesh('家园食堂',block,2.09,2.26,.16,.105),east+.022,21.08,zCentre,1,1,1,'#e4e2d8',9,Math.PI/2);
 place('balcony-english',textMesh('JIA YUAN CANTEEN',roman,.56,.57,.042,.068),east+.022,19.52,zCentre,1,1,1,'#e4e2d8',9,Math.PI/2);
 // The new east circulation gallery ends at z=-27.9. Four pairs of dark
 // panes are separated by pale spandrels at the sign-bearing corner.
 const slitW=.56,slitH=4.30;
 for(const z of[-36.8,-34.95,-30.95,-29.1]){
  for(const y of[9.65,15.4]){
   place('slit-surround',cube,east+.031,y,z,.062,slitH+.20,slitW+.15,'#343b39',9);
   place('slit-pane',cube,east+.075,y,z,.03,slitH,slitW,'#526c74',5);
   place('slit-surround',cube,east+.103,y-.56,z,.04,.075,slitW,'#353f40',9);
  }
  place('slit-sill',cube,east+.056,12.53,z,.11,1.34,slitW+.06,'#b9b7a8',24);
 }
 // Photo: repeated recessed ceiling panels above the upper hall, with
 // warm circular fittings, neutral metal rail and much finer rear glazing.
 const spans=[[-24.6,-20.2],[-18.2,-13.8],[-11.8,-7.4],[-5.4,5.4],[7.4,11.8],[13.8,18.2],[20.2,24.6]];
 const panels=new G.Geometry(),lights=new G.Geometry(),tube='#aeb5ad';
 const panel=(l,r,y,back,front)=>panels.quad([l,y,back],[r,y,back],[r,y,front],[l,y,front]);
 function lamp(x,y,z,r){
  const n=12;for(let i=0;i<n;i++){
   const a=2*Math.PI*i/n,b=2*Math.PI*(i+1)/n;
   lights.tri([x,y,z],[x+r*Math.cos(a),y,z+r*Math.sin(a)],[x+r*Math.cos(b),y,z+r*Math.sin(b)]);
  }
 }
 for(const [l,r]of spans){
  const width=r-l,mid=(l+r)/2,bays=Math.round(width/1.8);
  for(let j=0;j<bays;j++){
   const left=l+width*j/bays+.018,right=l+width*(j+1)/bays-.018;
   for(const [back,front]of[[-1.51,-.56],[-.53,.48]])panel(left,right,14.004,back,front);
   if(j%2===0)lamp((left+right)/2,13.997,-.10,.113);
  }
  box(mid,8.82,-.44,width,.08,.08,tube);
  box(mid,8.35,-.44,width,.047,.055,tube);
  const posts=Math.ceil(width/1.8);
  for(let i=0;i<=posts;i++)box(l+.055+(width-.11)*i/posts,8.40,-.44,.047,.85,.06,tube);
  const rearBays=Math.round(width/1.7);
  for(let i=1;i<rearBays;i++)box(l+width*i/rearBays,10.24,-1.294,.083,4.45,.068,'#9fa49d');
  box(mid,10.68,-1.294,width,.087,.068,'#9fa49d');
 }
 place('soffit-panels',panels,0,0,south,1,1,1,'#c7bfae',24);
 place('soffit-lamps',lights,0,0,south,1,1,1,'#f0deb1',24);
 northGallery(place,cube);
}
// North road elevation. The November 2020 completion view and the 2025 street
// frame register the five-slit western screen in FRONT of the upper glazing.
// The tree-obscured east end, bay widths and setbacks are photographic fits.
const sill=2.20/.8520306930049945,doorPlane=-36.75,front=-40.45;
const shellKey='v30-clipped-181-jiayuan-#a8aaa4|1|0';
const glassKey='v30-clipped-181-jiayuan-#546c76|5|0';
const shared=new Set(['v30-box','v30-plane','v30-recessFrametrue','v30-recessFramefalse']);
function handles(key){return shared.has(key)||key===shellKey||key===glassKey;}
function fit(key,rows,spatial,geometry){
 if(!handles(key))return null;
 const inverse=M.inverse(modelFrame());
 if(shared.has(key)){
  const removed=[];
  for(let i=0;i<rows.length;i+=28){
   if(rows[i+21]!==owner)continue;
   const [x,y,z]=M.apply(inverse,[rows[i+12],rows[i+13],rows[i+14],1]);
   if(Math.abs(x)<40&&y>2&&y<21&&z< -38.9&&z> -39.4)removed.push(i/28);
  }
  if(!removed.length)return null;
  const count=rows.length/28-removed.length,data=new Float32Array(count*28),bounds=new Float32Array(count*5);
  let from=0,offset=0;
  for(const n of [...removed,rows.length/28]){
   data.set(rows.subarray(from*28,n*28),offset*28);
   bounds.set(spatial.subarray(from*5,n*5),offset*5);offset+=n-from;from=n+1;
  }
  return {data,spatial:bounds,geometry,count};
 }
 // These two packets contain clipped world-space triangles shared with the
 // other elevations. Cut only inside the recessed north wing. Interpolate all
 // eight vertex fields at the aperture edges and retain the untouched records.
 if(rows.length!==28||rows[21]!==owner)return null;
 const old=geometry.v,mesh=new G.Geometry();
 const planes=[p=>p[8]+40.95,p=>40.95-p[8],p=>-36.58-p[10],p=>19.0-p[9]];
 let changed=false;
 for(let i=0;i<old.length;i+=24){
  const tri=[0,8,16].map(j=>{
   const v=Array.from(old.slice(i+j,i+j+8));
   return [...v,...M.apply(inverse,[v[0],v[1],v[2],1]).slice(0,3)];
  });
  if(planes.some(d=>tri.every(v=>d(v)<=1e-5))){
   mesh.v.push(...old.slice(i,i+24));continue;
  }
  let core=tri;const pieces=[];
  for(const distance of planes){
   if(!core.length)break;
   const inside=[],outside=[];let a=core.at(-1),da=distance(a);
   for(const b of core){
    const db=distance(b);
    if(da*db<0){
     const q=a.map((v,k)=>v+(b[k]-v)*da/(da-db));inside.push(q);outside.push(q);
    }
    if(db>=0)inside.push(b);
    if(db<=0)outside.push(b);
    a=b;da=db;
   }
   if(outside.length>=3)pieces.push(outside);core=inside;
  }
  if(core.length<3){mesh.v.push(...old.slice(i,i+24));continue;}
  changed=true;
  for(const poly of pieces)for(let j=2;j<poly.length;j++){
   const t=[poly[0],poly[j-1],poly[j]].map(v=>v.slice(0,8));
   const norm=M.cross(M.sub(t[1].slice(0,3),t[0]),M.sub(t[2].slice(0,3),t[0]));
   if(Math.hypot(...norm)>1e-8)mesh.v.push(...t.flat());
  }
 }
 if(!changed)return null;
 if(!mesh.v.length)return {geometry,data:new Float32Array(),spatial:new Float32Array(),count:0};
 return {data:rows,geometry:mesh,spatial:Y.Visibility.prepare(rows,mesh),count:1};
}
function northGallery(place,cube){
 const brick='#81837f',pale='#c5c4b9',metal='#454d4d',glass='#506267';
 const bx=(key,l,r,lo,hi,n,s,col,mat)=>place('north-'+key,cube,(l+r)/2,(lo+hi)/2,(n+s)/2,r-l,hi-lo,s-n,col,mat);
 const wall=(l,r,lo,hi,n,s,col=brick)=>bx('brick',l,r,lo,hi,n,s,col,27);
 const stone=(l,r,lo,hi,n,s)=>bx('cladding',l,r,lo,hi,n,s,pale,24);
 const frame=(l,r,lo,hi,n,s)=>bx('frames',l,r,lo,hi,n,s,metal,29);
 const pane=(l,r,lo,hi,n,s,col=glass)=>bx('panes',l,r,lo,hi,n,s,col,28);
 const west=-35.5,first=-14.25,last=31.35,east=35.9,slot=15.25,header=12.35;
 // Full-depth masonry sill/soffit and side returns close the cut in the old
 // envelope. The independent stone terrace lands level at the rear doors.
 wall(-40.95,40.95,18.96,19.08,-38.75,-36.53);
 wall(-40.95,40.95,0,19.03,-36.57,-36.41);
 wall(-40.95,-40.73,0,19.03,-38.76,-36.43);
 wall(40.73,40.95,0,19.03,-38.76,-36.43);
 wall(-43.74,43.74,19.0,22.805,-38.79,-38.74);
 bx('floor',first,last,sill-.16,sill,-39.4200,doorPlane+.08,'#bdbdb4',24);
 wall(west,east,header,slot,front,-36.58);
 stone(west-.06,east+.06,slot,slot+.14,front-.10,-37.40);
 // Western screen: five actual slit openings with deep brick reveals and a
 // pale spandrel across each slot. The 2025 frame resolves the side returns.
 const slots=[-28.55,-26.0,-23.45,-20.90,-18.35],slit=.91;
 bx('wing-bases',west,first,0,3.83,front,-38.44,pale,24);
 bx('wing-bases',last,east,0,3.83,front,-38.44,pale,24);
 let edge=west;
 for(const x of slots){
  wall(edge,x-slit/2,3.83,header,front,front+1.22);
  pane(x-slit/2,x+slit/2,3.83,header,-38.53,-38.48,'#3f5053');
  stone(x-slit/2,x+slit/2,6.27,7.60,front+.14,front+.54);
  edge=x+slit/2;
 }
 wall(edge,first,3.83,header,front,front+1.22);
 wall(last,east,3.83,header,front,front+1.22);
 // The main wall behind the lower screen has single tall windows towards
 // the west end, and shorter slits beside the long top-floor ribbon.
 for(const [l,r] of [[-40.95,west],[east,40.95]]){
  const x=(l+r)/2,w=.82;
  wall(l,x-w/2,sill,19,-38.79,-36.58);wall(x+w/2,r,sill,19,-38.79,-36.58);
  stone(l,r,0,sill,-38.81,-36.58);
  for(const y of [4.65,11.03])stone(x-w/2,x+w/2,y,y+1.24,-38.76,-37.85);
  pane(x-w/2,x+w/2,sill,19,-38.16,-38.10);
 }
 const upperWest=-22.05;
 for(const [l,r] of [[west,-34.4],[-33.56,-32.3],[-31.5,-30.24],[-29.44,-28.18],[-27.38,-26.12],[-25.32,-24.06],[-23.26,upperWest]]){
  wall(l,r,slot,19,-38.77,-36.58);
 }
 pane(west,upperWest,slot,19,-37.88,-37.82);
 pane(upperWest,east,slot,19,-37.91,-37.85,'#657578');
 // A corner of the ribbon projects toward the terrace above the western
 // open bays. The metal transom continues around its shallow glass return.
 const end=-8.13;
 pane(upperWest,end,slot+.14,18.97,-39.94,-39.87,'#738588');
 pane(end-.07,end,slot+.14,18.97,-39.87,-37.89);
 for(const [l,r,n] of [[upperWest,end,-40.00],[end,east,-37.97]]){
  const count=Math.round((r-l)/1.75);
  for(let i=0;i<=count;i++){
   const x=l+(r-l)*i/count;frame(x-.046,x+.046,slot+.14,19,n,n+.10);
  }
  frame(l,r,16.80,16.89,n,n+.10);
 }
 for(let i=0;i<=8;i++){
  const x=first+5.70*i;
  bx('pier-feet',x-.58,x+.58,sill,4.86,front,front+.87,pale,24);
  wall(x-.51,x+.51,4.86,header,front,front+.80);
  if(i===8)break;
  const right=x+5.70,mid=x+2.85,l=x+.51,r=right-.51;
  // First-floor dark framed glazing, recessed beneath the pale upper-storey
  // panels. The two door leaves align with the middle landing.
  const door=i===2,gap=door?1.91:r-l;
  bx('doors',x,right,sill,6.28,doorPlane,doorPlane+.07,door?'#405054':'#4b5b5f',28);
  for(const xx of [l,mid,r])frame(xx-.043,xx+.043,sill,6.32,doorPlane-.054,doorPlane+.07);
  frame(l,r,5.30,5.40,doorPlane-.065,doorPlane+.07);
  if(door){
   for(const xx of [mid-gap/2,mid+gap/2])frame(xx-.046,xx+.046,sill,5.34,doorPlane-.065,doorPlane+.07);
   for(const xx of [mid-.12,mid+.12])frame(xx-.024,xx+.024,sill+.94,sill+1.46,doorPlane-.16,doorPlane-.054);
  }
  stone(l,r,6.21,9.16,front+.55,-36.59);
  for(const yy of [7.15,8.18])frame(l,r,yy,yy+.032,front+.537,front+.557);
  frame(mid-.018,mid+.018,6.23,9.14,front+.537,front+.557);
  pane(l,r,9.16,header,doorPlane,doorPlane+.07);
  for(const xx of [l,mid,r])frame(xx-.043,xx+.043,9.16,header,doorPlane-.05,doorPlane+.07);
 }
}
Y.JiayuanFocus={emit,handles,fit};
})(YY);
