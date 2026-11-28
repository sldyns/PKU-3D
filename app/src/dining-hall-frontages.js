/* Entrance finishes fitted to PKU's Jiayuan south plaza, Nongyuan reopening
 * and Yannan entrance photographs. Match the archived feature frames so the
 * same additive geometry is available to the scene baker and runtime fallback. */
(function(Y){
'use strict';
const G=Y.Geo,M=Y.M,PI=Math.PI;

function localPoint(origin,angle,x,y,z){
 const c=Math.cos(angle),s=Math.sin(angle);
 return [origin[0]+x*c+z*s,origin[1]+y,origin[2]-x*s+z*c];
}

function nongyuan(engine,cube){
 const center=Y.CAMPUS.features.find(f=>f.properties.pickId===133).properties.centre;
 const origin=[center[0],0,center[1]],angle=.0467;
 const x0=4.7,x1=22.8,zFront=-49.5;
 function draw(key,g,xyz,size,col,mat){
  engine.add(key,g,M.transform(localPoint(origin,angle,...xyz),size,angle),col,[mat,133,0,0]);
 }
 function box(key,x,y,z,w,h,d,col){draw(key,cube,[x,y,z],[w,h,d],col,24);}
 // The August 2025 reopening photograph shows a narrow stone-edged
 // planted strip against the low edge of the sloping glass. The planter
 // ends before the adjacent entrance stair. Depth and planting are fits.
 const bedOuter=zFront-1.13,bedInner=zFront-.10,curbWidth=.15;
 const bedLeft=x0+.15,bedRight=x1-.15,bedWidth=bedRight-bedLeft;
 box('v37-nong-prism-bed-soil',(bedLeft+bedRight)/2,.20,(bedInner+bedOuter)/2,
     bedWidth-.08,.20,bedInner-bedOuter-.08,'#514a3c');
 const count=12;
 for(let i=0;i<count;i++){
  const width=bedWidth/count;
  box('v37-nong-prism-bed-edge',bedLeft+(i+.5)*width,.23,bedOuter,
      width-.018,.30,curbWidth,'#bcb3a1');
 }
 for(const x of[bedLeft,bedRight])
  box('v37-nong-prism-bed-edge',x,.23,(bedInner+bedOuter+curbWidth)/2,
      curbWidth,.30,bedInner-bedOuter,'#bcb3a1');
 const foliage=(()=>{
  const g=new G.Geometry();let seed=133;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<80;i++){
   const x=bedLeft+.25+(bedWidth-.50)*random(),z=bedOuter+.16+random()*.67;
   for(let j=0;j<4;j++){
    const angle=2*PI*random(),dx=Math.cos(angle),dz=Math.sin(angle),reach=.09+random()*.12;
    const top=[x+reach*dx,.40+.16*random(),z+reach*dz],middle=[x+reach*.48*dx,.40,z+reach*.48*dz];
    g.tri([x+.038*dz,.30,z-.038*dx],middle,top);
    g.tri([x-.038*dz,.30,z+.038*dx],top,middle);
   }
  }
  return g;
 })();
 draw('nong37-prism-bed-foliage',foliage,[0,0,0],[1,1,1],'#596441',24);
}

function jiayuan(engine){
 // The original architecture adapter fits the 96.5 by 85.925 source
 // envelope, including its 3.3375 m longitudinal offset. Its frozen vertical
 // fit is shared with the existing stone boots and gallery apron.
 const feature=Y.CAMPUS.features.find(f=>f.properties.pickId===181);
 const fr=Y.ArchitectureAdapter.frame(feature.geometry,0);
 const scale=[(fr.w-.15)/96.5,.8520306930049945,(fr.d-.15)/85.92500000074506];
 const root=M.multiply(M.transform([fr.centre[0],0,fr.centre[1]],scale,fr.r),
                       M.transform([0,0,-3.33750000037253],[1,1,1],0));
 function draw(key,g,x,y,z,tone){
  const matrix=M.multiply(root,M.transform([x,y,38.75+z],[1,1,1],0));
  engine.add('v30-jiayuan181-south223-'+key,g,matrix,tone,[10,181,0,0]);
 }
 // PKU Campus Services, June 2024: the pale column boots are faced in
 // stone panels, with joints returning around the sides. The bay dimensions
 // and course spacing follow the existing photo fit.
 const baseFacing=(()=>{
  const g=new G.Geometry(),halfW=1.04,back=-.645,front=.645,seam=.016,face=front+.022;
  for(let row=0;row<3;row++){
   const lo=row*3.82/3+seam,hi=(row+1)*3.82/3-seam;
   for(let col=0;col<2;col++){
    const l=-halfW+col*halfW+seam,r=l+halfW-2*seam;
    g.quad([l,lo,face],[r,lo,face],[r,hi,face],[l,hi,face]);
   }
   for(const side of[-1,1]){
    const x=side*(halfW+.022),quad=[[x,lo,front],[x,lo,back],[x,hi,back],[x,hi,front]];
    g.quad(...(side===1?quad:quad.reverse()));
   }
  }
  return g;
 })();
 for(const x of[-25.6,-19.2,-12.8,-6.4,6.4,12.8,19.2,25.6])
  draw('pier-stone-panels',baseFacing,x,.06,.19,'#d3d2c6');
 const spans=[[-24.6,-20.2],[-18.2,-13.8],[-11.8,-7.4],[-5.4,5.4],[7.4,11.8],[13.8,18.2],[20.2,24.6]];
 // Rectangular stone panels are visible on the front of the balcony apron.
 // End each run behind the flanking piers to keep the doorway clear below.
 const apron=(()=>{
  const g=new G.Geometry(),z=-.45+.17+.022;
  for(const [l,r] of spans){
   const cols=Math.max(2,Math.round((r-l)/2.0));
   for(let row=0;row<3;row++)for(let col=0;col<cols;col++){
    const a=l+col*(r-l)/cols+.015,c=l+(col+1)*(r-l)/cols-.015;
    const lo=4.98+row*2.92/3+.015,hi=4.98+(row+1)*2.92/3-.015;
    g.quad([a,lo,z],[c,lo,z],[c,hi,z],[a,hi,z]);
   }
  }
  return g;
 })();
 draw('gallery-stone-panels',apron,0,0,0,'#d0cec3');
}

function yannan(engine,cube){
 const angle=Math.atan2(.911,30.925),widthOfWall=Math.hypot(.911,30.925);
 const origin=localPoint([-5.731,0,297.939],angle,widthOfWall/2,0,0);
 const wallRotation=angle+PI,cx=widthOfWall/2-5.35,depth=2.65,step=(6.20-.15-.65)/2;
 function box(x,y,z,w,h,d,tone,mat){
  const matrix=M.transform(localPoint(origin,wallRotation,x,y,z),[w,h,d],wallRotation);
  engine.add('062-face-north-062-north-vestibule-062-north-entry-trim-box',cube,matrix,tone,[mat,196,0,0]);
 }
   // The university's June 2023 before/after photograph resolves a divided
   // clad centre pier, an over-door transom and a louvre above the left leaf.
   // Keep both paired doorways and their existing clear panes.
    const front=depth+.145;
    for(const dx of[-.14,.14]){
     for(const [lo,hi] of [[.47,2.08],[2.105,3.17]])
      box(cx+dx,(lo+hi)/2,front,.25,hi-lo,.26,'#a9b2b1',24);
    }
    const widthOfPair=step-.14,left=cx-step/2;
    for(const x of[left,cx+step/2])box(x,2.82,depth+.085,widthOfPair,.065,.11,'#7e8c89',29);
    const louverWidth=widthOfPair/2-.11,x=left-widthOfPair/4;
    box(x,3.00,depth+.085,louverWidth,.29,.075,'#515d5c',29);
    for(let i=0;i<4;i++)box(x,2.89+i*.07,depth+.14,louverWidth-.035,.029,.068,'#a9b2b1',29);

}

function emit(engine){
 const cube=G.box();
 nongyuan(engine,cube);
 jiayuan(engine);
 yannan(engine,cube);
}
Y.DiningHallFrontages={emit};
})(YY);
