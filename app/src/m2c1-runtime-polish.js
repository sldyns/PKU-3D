/* Consolidated Stage-2 Campus Polish Modules (M2c1) */
(function(Y){'use strict';
const M=Y.M,Geo=Y.Geo,Kit=Y.BuilderKit;
const box=()=>Geo?Geo.box():null;
const near=(a,b,e=0.003)=>Math.abs(a-b)<e;
const rgbNear=(rows,off,rgb,tol=2e-3)=>Math.abs(rows[off+16]-rgb[0])<=tol&&Math.abs(rows[off+17]-rgb[1])<=tol&&Math.abs(rows[off+18]-rgb[2])<=tol;
const paintRow=(out,i,rgb,mat)=>{out[i+16]=rgb[0];out[i+17]=rgb[1];out[i+18]=rgb[2];if(mat!==undefined)out[i+20]=mat;};
const prepSp=(out,geom,sp)=>Y.Visibility?.prepare&&geom?Y.Visibility.prepare(out,geom):sp;
const rebuild=(out,geom,sp)=>({data:out,geometry:geom,spatial:prepSp(out,geom,sp),count:out.length/28});
const th=(t,x,z)=>t&&t.ready!==false?t.height(x,z):0;
const oh=(t,id,x,z)=>t&&t.ready!==false?t.objectHeight(id,x,z):0;
const addCubeBox=(g,u0,u1,y0,y1,v0,v1)=>{
 const v=box().v,du=u1-u0,dy=y1-y0,dv=v1-v0,uc=(u0+u1)/2,yc=(y0+y1)/2,vc=(v0+v1)/2;
 for(let i=0;i<v.length;i+=8)g.v.push(uc+du*v[i],yc+dy*v[i+1],vc+dv*v[i+2],v[i+3],v[i+4],v[i+5],v[i+6],v[i+7]);
};
const addQuadBox=(g,x0,x1,y0,y1,z0,z1)=>{
 const loX=Math.min(x0,x1),hiX=Math.max(x0,x1),loY=Math.min(y0,y1),hiY=Math.max(y0,y1),loZ=Math.min(z0,z1),hiZ=Math.max(z0,z1);
 g.quad([loX,hiY,loZ],[loX,hiY,hiZ],[hiX,hiY,hiZ],[hiX,hiY,loZ]);
 g.quad([loX,loY,loZ],[hiX,loY,loZ],[hiX,loY,hiZ],[loX,loY,hiZ]);
 g.quad([loX,loY,loZ],[loX,hiY,loZ],[hiX,hiY,loZ],[hiX,loY,loZ]);
 g.quad([hiX,loY,hiZ],[hiX,hiY,hiZ],[loX,hiY,hiZ],[loX,loY,hiZ]);
 g.quad([loX,loY,hiZ],[loX,hiY,hiZ],[loX,hiY,loZ],[loX,loY,loZ]);
 g.quad([hiX,loY,loZ],[hiX,hiY,loZ],[hiX,hiY,hiZ],[hiX,loY,hiZ]);
};
const boxMatrix=(x,y,z,sx,sy,sz,yaw)=>{const c=Math.cos(yaw||0),s=Math.sin(yaw||0);return new Float32Array([c*sx,0,-s*sx,0,0,sy,0,0,s*sz,0,c*sz,0,x,y,z,1]);};
const beamMatrix=(a,b,w,h,oy=0)=>{
 const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dx,dy,dz);if(len<1e-5)return null;
 const ux=dx/len,uy=dy/len,uz=dz/len;let wx=-uz,wz=ux,wLen=Math.hypot(wx,wz);
 if(wLen<1e-4){wx=1;wz=0;wLen=1;}wx/=wLen;wz/=wLen;
 return new Float32Array([ux*len,uy*len,uz*len,0,(-wz*uy)*h,(wz*ux-wx*uz)*h,(wx*uy)*h,0,wx*w,0,wz*w,0,0.5*(a[0]+b[0]),0.5*(a[1]+b[1])-oy,0.5*(a[2]+b[2]),1]);
};
const signedArea2=ring=>{let a=0;for(let i=0;i<ring.length;i++){const p=ring[i],q=ring[(i+1)%ring.length];a+=p[0]*q[1]-q[0]*p[1];}return a;};
const ringEdges=(ring,isHole=false,minLen=0.05)=>{
 const out=[];if(!ring||ring.length<4)return out;
 const s=(Y.Footprints?Y.Footprints.area(ring):signedArea2(ring))>0?1:-1,sgn=s*(isHole?-1:1);
 for(let i=1;i<ring.length;i++){
  const a=ring[i-1],c=ring[i],dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz);
  if(len<minLen)continue;
  const ux=dx/len,uz=dz/len,nx=uz*sgn,nz=-ux*sgn;
  out.push({a,b:c,c,len,ux,uz,nx,nz,mx:(a[0]+c[0])*0.5,mz:(a[1]+c[1])*0.5,yaw:Math.atan2(nx,nz)});
 }
 return out;
};
const polyEdges=(g,F,minLen=1e-5)=>{
 const out=[];
 for(const pg of F.polygons(g))for(let ri=0;ri<pg.length;ri++){
  const ring=pg[ri],sgn=(F.area(ring)>0?1:-1)*(ri?-1:1);
  for(let i=1;i<ring.length;i++){
   const a=ring[i-1],c=ring[i],len=Math.hypot(c[0]-a[0],c[1]-a[1]);if(len<minLen)continue;
   const ux=(c[0]-a[0])/len,uz=(c[1]-a[1])/len;out.push({a,c,len,ux,uz,nx:uz*sgn,nz:-ux*sgn,inner:ri>0});
  }
 }
 return out;
};

// 1. CampusBuildingPolishV22
(()=>{
const EXCLUDED=new Set([422,433,913,144]);
const SLOPED_SKIRT_PIDS=new Set([113,292,25,110,115,154,387,15,388,295,192,338,406,291,139,402,403,290,307,391,344,989,112,57,107,405,854,980]);
const PURGED_DOOR_PIDS=new Set([404,567,989,335,985,861,862,863,864,883,386,387,388,223,873,874,894,896,902,906,912,984,986,987,988,319,422,433,913,144]);
const P1_PODIUM_LANDMARKS=new Set([247,89,90,91,134,101,249,389,1350,1351,1352,253,183,184]);
const P1_CANTEEN_CULTURE=new Set([45,46,128,119,318,190,192,194,181,199,414,416]);
const P1_JINGYUAN_HILLS=new Set([165,166,167,168,169,170]);
const P1_COURTYARDS=new Set([258,259,260,261,262,263,264,265,266,267,268,269,801,802,803,804,270,271,272,273,274,275,276,277]);
const P1_WEST_CHENGZE=new Set([856,876,898,979,980,981,982,983,1134]);
const BESPOKE_FOOTPRINT_PIDS=new Set([4,22,25,290,291,292,336,338,422,433,857,865,867,875,878,879,880,884,885,886,888,889,890,893,895,899,900,903,904,905,908,909,910,911,978,979,982,989]);
const MAX_TRIS=56000;
const handles=key=>key==='box'||key.startsWith('v30-box-');
function fit(key,rows,spatial,geometry){
 if(!handles(key)||!rows||rows.length%28!==0)return null;
 let changed=false;const next=new Float32Array(rows);
 for(let i=0;i<next.length;i+=28){
  if(next[i+21]!==1353)continue;
  const sy=Math.hypot(next[i+4],next[i+5],next[i+6]),sz=Math.hypot(next[i+8],next[i+9],next[i+10]),y=next[i+13];
  if(sy>0.50&&y>4.0&&sz<0.65){
   const target=0.34,scale=target/sy;
   next[i+4]*=scale;next[i+5]*=scale;next[i+6]*=scale;next[i+13]=y-(sy-target)*0.5;changed=true;
  }
 }
 return changed?{data:next,spatial:prepSp(next,geometry,spatial)}:null;
}
function approxBodyHeight(p,ring){
 const h=p.height||6.0,roof=p.roofTreatment||'flat',classic=['heritage','courtyard','redgallery','redvilla'].includes(p.architecture?.style||'modern');
 if(roof==='hip'||roof==='gable'){
  let minX=1e9,maxX=-1e9,minZ=1e9,maxZ=-1e9;
  for(const pt of ring){if(pt[0]<minX)minX=pt[0];if(pt[0]>maxX)maxX=pt[0];if(pt[1]<minZ)minZ=pt[1];if(pt[1]>maxZ)maxZ=pt[1];}
  return Math.max(2.4,h-Math.min(classic?4.4:5.4,Math.max(1.1,Math.min(maxX-minX,maxZ-minZ)*0.17),h*0.29));
 }
 return roof==='barrel'?Math.max(2.6,h-Math.min(5.0,h*0.28)):h;
}
function emit(engine){
 const CUBE=box();if(!engine||typeof engine.add!=='function'||!Y.CAMPUS?.features||!CUBE||!M?.transform)return;
 const terrain=engine.terrain,tH=(x,z)=>terrain?terrain.height(x,z):0,oH=(pid,x,z)=>terrain?terrain.objectHeight(pid,x,z):0;
 let tris=0;
 const addBox=(bkt,pos,scale,yaw,hex,mat,pid)=>{if(tris+12>MAX_TRIS)return false;engine.add(bkt,CUBE,M.transform(pos,scale,yaw),hex,[mat,pid,0,0]);tris+=12;return true;};
 for(const f of Y.CAMPUS.features){
  const p=f.properties||{},pid=p.pickId;if(!Number.isInteger(pid)||EXCLUDED.has(pid))continue;
  const ring=(Y.Footprints?Y.Footprints.polygons(f.geometry):null)?.[0]?.[0];if(!ring||ring.length<4)continue;
  const es=ringEdges(ring,false,0.5);if(!es.length)continue;
  const n=Math.max(1,ring.length-1);let cx=0,cz=0;for(let i=0;i<n;i++){cx+=ring[i][0];cz+=ring[i][1];}cx/=n;cz/=n;
  const datum=oH(pid,cx,cz),body=approxBodyHeight(p,ring),roof=p.roofTreatment||'flat',style=p.architecture?.style||'modern',strategy=p.architecture?.strategy||'footprint',floors=p.floors||Math.max(1,Math.round(body/3.4)),area=p.area||0;
  if(pid===189){
   for(let i=0;i<8;i++){const ang=(i+.5)/8*Math.PI*2,rad=6.72*Math.cos(Math.PI/8),segW=2*6.72*Math.sin(Math.PI/8)+.08;addBox('v22-slope-skirts',[cx+Math.cos(ang)*rad,-.22,cz+Math.sin(ang)*rad],[segW,.66,.28],Math.PI/2-ang,'#9c9d94',21,189);}
  }else if(!SLOPED_SKIRT_PIDS.has(pid)){
   for(const e of es){const minH=Math.min(tH(e.a[0],e.a[1]),tH(e.c[0],e.c[1]),tH(e.mx,e.mz));if(minH<datum-0.12){const topY=datum+0.08,botY=minH-0.18;addBox('v22-slope-skirts',[e.mx-e.nx*0.09,(topY+botY)*0.5-datum,e.mz-e.nz*0.09],[e.len+0.06,topY-botY,0.24],e.yaw,'#9c9d94',21,pid);}}
  }
  const longest=[...es].sort((a,b)=>b.len-a.len)[0],shortEdges=es.filter(e=>e.len>=4.5&&e.len<=19);
  const addPil=(edges,fracs,y,sy,d,off,col)=>{for(const e of edges)for(const frac of fracs)addBox('v22-p1-pilasters',[e.a[0]+e.ux*(e.len*frac)+e.nx*off,y,e.a[1]+e.uz*(e.len*frac)+e.nz*off],[0.38-(d===0.09?0.08:d===0.10&&!P1_WEST_CHENGZE.has(pid)?0.02:0),sy,d],e.yaw,col,24,pid);};
  if(P1_PODIUM_LANDMARKS.has(pid)){
   if(roof==='flat'){for(const e of es)addBox('v22-p1-coping',[e.mx-e.nx*0.05,body+0.15,e.mz-e.nz*0.05],[e.len+0.08,0.16,0.26],e.yaw,'#cfd3c7',24,pid);if(area>=350)addBox('v22-p1-rooftop',[cx,body+0.42,cz],[Math.min(5.2,longest.len*0.18),0.84,3.4],longest.yaw,'#aeb4aa',24,pid);}
   for(const e of shortEdges)for(const frac of[0.24,0.76])addBox('v22-p1-pilasters',[e.a[0]+e.ux*(e.len*frac)+e.nx*0.04,body*0.5,e.a[1]+e.uz*(e.len*frac)+e.nz*0.04],[0.38,body-0.2,0.12],e.yaw,'#d8d7cc',24,pid);
   if(longest&&longest.len>=12&&!PURGED_DOOR_PIDS.has(pid)&&strategy==='footprint'){const px=longest.mx,pz=longest.mz;addBox('v22-p1-entries',[px+longest.nx*0.55,0.14,pz+longest.nz*0.55],[4.6,0.28,1.25],longest.yaw,'#b4b3a8',21,pid);addBox('v22-p1-entries',[px+longest.nx*0.72,3.45,pz+longest.nz*0.72],[4.8,0.22,1.55],longest.yaw,'#c4c8be',24,pid);addBox('v22-p1-entries',[px+longest.nx*0.08,1.72,pz+longest.nz*0.08],[3.1,2.95,0.10],longest.yaw,'#4b615f',28,pid);}
  }else if(P1_CANTEEN_CULTURE.has(pid)){
   if(pid===181){
    for(const e of shortEdges){for(const frac of[0.22,0.50,0.78])addBox('v22-p1-pilasters',[e.a[0]+e.ux*(e.len*frac)+e.nx*0.04,body*0.5,e.a[1]+e.uz*(e.len*frac)+e.nz*0.04],[0.40,body-0.3,0.12],e.yaw,'#d2d1c4',24,pid);addBox('v22-p1-pilasters',[e.mx+e.nx*0.05,4.15,e.mz+e.nz*0.05],[e.len,0.20,0.12],e.yaw,'#d8d8cc',24,pid);}
    if(longest)addBox('v22-p1-entries',[longest.mx+longest.nx*1.35,0.09,longest.mz+longest.nz*1.35],[longest.len*0.85,0.18,2.8],longest.yaw,'#b4b3a8',21,pid);
   }else{
    for(const e of shortEdges.slice(0,2))for(const frac of[0.28,0.72])addBox('v22-p1-pilasters',[e.a[0]+e.ux*(e.len*frac)+e.nx*0.04,body*0.48,e.a[1]+e.uz*(e.len*frac)+e.nz*0.04],[0.36,Math.max(2.5,body-0.3),0.10],e.yaw,'#d4d2c6',24,pid);
    if(roof==='flat')for(const e of es)addBox('v22-p1-coping',[e.mx-e.nx*0.05,body+0.14,e.mz-e.nz*0.05],[e.len+0.06,0.15,0.24],e.yaw,'#cfd3c7',24,pid);
    if(longest&&longest.len>=9&&!PURGED_DOOR_PIDS.has(pid)&&strategy==='footprint'){addBox('v22-p1-entries',[longest.mx+longest.nx*0.45,0.12,longest.mz+longest.nz*0.45],[3.4,0.24,1.0],longest.yaw,'#b4b3a8',21,pid);addBox('v22-p1-entries',[longest.mx+longest.nx*0.58,3.25,longest.mz+longest.nz*0.58],[3.6,0.18,1.25],longest.yaw,'#bfc4ba',24,pid);}
   }
  }else if(P1_JINGYUAN_HILLS.has(pid)){
   for(const e of shortEdges.slice(0,2))for(const frac of[0.12,0.88])addBox('v22-p1-pilasters',[e.a[0]+e.ux*(e.len*frac)+e.nx*0.03,body*0.48,e.a[1]+e.uz*(e.len*frac)+e.nz*0.03],[0.30,Math.max(2.4,body-0.25),0.09],e.yaw,'#b8b4a6',24,pid);
  }else if(P1_COURTYARDS.has(pid)){
   for(const e of es)addBox('v22-p1-plinths',[e.mx+e.nx*0.02,0.15,e.mz+e.nz*0.02],[e.len+0.04,0.32,0.10],e.yaw,'#9e9f95',21,pid);
   if(longest&&!PURGED_DOOR_PIDS.has(pid)&&strategy==='footprint'){addBox('v22-p1-entries',[longest.mx+longest.nx*0.42,0.12,longest.mz+longest.nz*0.42],[2.8,0.24,0.92],longest.yaw,'#b2b0a4',21,pid);addBox('v22-p1-entries',[longest.mx+longest.nx*0.06,1.45,longest.mz+longest.nz*0.06],[1.9,2.45,0.08],longest.yaw,'#6b3428',24,pid);}
  }else if(P1_WEST_CHENGZE.has(pid)){
   if(roof==='flat')for(const e of es)addBox('v22-p1-coping',[e.mx-e.nx*0.05,body+0.14,e.mz-e.nz*0.05],[e.len+0.06,0.15,0.24],e.yaw,'#cfd3c7',24,pid);
   for(const e of shortEdges.slice(0,2))for(const frac of[0.26,0.74])addBox('v22-p1-pilasters',[e.a[0]+e.ux*(e.len*frac)+e.nx*0.04,body*0.5,e.a[1]+e.uz*(e.len*frac)+e.nz*0.04],[0.34,body-0.25,0.10],e.yaw,'#d6d5ca',24,pid);
   if(pid===876&&longest){addBox('v22-p1-entries',[longest.mx+longest.nx*0.50,0.14,longest.mz+longest.nz*0.50],[4.4,0.28,1.15],longest.yaw,'#b4b3a8',21,pid);addBox('v22-p1-entries',[longest.mx+longest.nx*0.58,3.25,longest.mz+longest.nz*0.58],[4.6,0.20,1.35],longest.yaw,'#b8c0b8',24,pid);}
  }else if(strategy==='footprint'&&!BESPOKE_FOOTPRINT_PIDS.has(pid)){
   if(roof==='flat'&&floors>=2&&body>=6.2){for(const e of es)addBox('v22-p2-coping',[e.mx-e.nx*0.05,body+0.13,e.mz-e.nz*0.05],[e.len+0.06,0.14,0.22],e.yaw,'#cdd1c5',24,pid);if(area>=420&&longest)addBox('v22-p2-rooftop',[cx,body+0.36,cz],[Math.min(4.2,longest.len*0.16),0.72,2.6],longest.yaw,'#aeb4aa',24,pid);}
   if(floors>=3&&['modern','dorm','science','stoneglass','graybrick'].includes(style))for(const e of shortEdges.slice(0,2))for(const frac of[0.28,0.72])addBox('v22-p2-pilasters',[e.a[0]+e.ux*(e.len*frac)+e.nx*0.035,body*0.5,e.a[1]+e.uz*(e.len*frac)+e.nz*0.035],[0.30,body-0.3,0.09],e.yaw,'#d5d4c8',24,pid);
   if(floors>=2&&!PURGED_DOOR_PIDS.has(pid)&&longest&&longest.len>=10){const px=longest.mx,pz=longest.mz;addBox('v22-p2-thresholds',[px+longest.nx*0.42,0.12,pz+longest.nz*0.42],[3.0,0.24,0.92],longest.yaw,'#b4b3a8',21,pid);addBox('v22-p2-thresholds',[px+longest.nx*0.48,3.15,pz+longest.nz*0.48],[3.2,0.16,1.10],longest.yaw,'#bfc4ba',24,pid);addBox('v22-p2-thresholds',[px+longest.nx*0.06,1.55,pz+longest.nz*0.06],[2.2,2.55,0.08],longest.yaw,'#485b59',28,pid);}
  }
 }
}
Y.CampusBuildingPolishV22={handles,fit,emit};
})();

// 2. LibraryPolish
(()=>{
const LIBRARY_PICK_ID=1;
const CLEARED_TREE_IDS=new Set([811650,811575,811641,811508,811522,811517,811549,811509,811500,812013,812315,812023,812011,812003,812036,812009,812000]);
const SHIFTED_TREE_SPECS=[
 {id:850381,orig:[-81,119],point:[-80.40,119.0],scaleXZ:1,scaleY:1,crownScale:1,origHeight:19,species:'upright-2'},
 {id:850383,orig:[-79,131],point:[-78.80,131.5],scaleXZ:1,scaleY:1,crownScale:1,origHeight:22,species:'upright-2'},
 {id:850387,orig:[-81,167],point:[-79.60,167.0],scaleXZ:1,scaleY:1,crownScale:1,origHeight:21,species:'upright-2'},
 {id:850390,orig:[-77,185],point:[-77.00,185.0],scaleXZ:1,scaleY:1,crownScale:1,origHeight:22,species:'broad-5'},
 {id:850393,orig:[-77,203],point:[-77.40,203.0],scaleXZ:1,scaleY:1,crownScale:1,origHeight:19,species:'broad-5'},
 {id:850397,orig:[-77,215],point:[-77.00,214.0],scaleXZ:1,scaleY:1,crownScale:1,origHeight:21,species:'broad-5'}
];
const SHIFTED_TREES=new Map(SHIFTED_TREE_SPECS.map(s=>[s.id,s]));
const WEST_OUTER_RING=[[-76.761,108.704],[-4,105.188],[-4,214.701],[-13.56,215.698],[-13.56,209.727],[-73.014,211.468],[-73.513,198.032],[-48.533,194.548],[-50.281,170.412],[-74.263,172.403],[-75.762,148.018],[-51.78,146.774],[-52.53,122.638],[-77.011,122.887]];
const WEST_COURTYARD_RING=[[-41.288,122.39],[-18.306,120.648],[-16.058,145.281],[-39.54,147.521]];
const EAST_NORTH_LAWN_RING=[[47.818,137.494],[53.326,136.917],[58.587,128.6],[57.742,115.942],[47.297,116.897]];
const EAST_SOUTH_LAWN_RING=[[50.696,170.771],[57.801,170.46],[63.985,176.933],[63.669,190.702],[58.997,191.224],[51.627,191.09]];
const WEST_DOME_CENTER=[-29.7,174.0],EAST_RAIL_SPEC={x:37.0298,bottomY:19.9371,topCenterY:20.5871,midCenterY:20.2621,returnX:29.35,northZ0:117.95,northZ1:136.84,southZ0:168.16,southZ1:187.05};
const vecClose=(a,b,eps=1e-3)=>Math.abs(a[0]-b[0])<=eps&&Math.abs(a[1]-b[1])<=eps&&Math.abs(a[2]-b[2])<=eps;
const scaleColumn=(r,o,f)=>{r[o]*=f;r[o+1]*=f;r[o+2]*=f;};
function describeTree(tree){
 if(!tree||typeof tree!=='object')return tree;
 const spec=SHIFTED_TREES.get(tree.id);if(!spec)return tree;
 return {...tree,point:[spec.point[0],spec.point[1]],scaleXZ:spec.scaleXZ,scaleY:spec.scaleY,crownScale:spec.crownScale,height:Number.isFinite(tree.height)?+(tree.height*spec.scaleY).toFixed(2):+(spec.origHeight*spec.scaleY).toFixed(2),crownRadius:Number.isFinite(tree.crownRadius)?+(tree.crownRadius*spec.scaleXZ).toFixed(2):tree.crownRadius};
}
function fitTrees(key,rows,spatial,geometry){
 if(!rows||rows.length<28)return null;
 const count=(rows.length/28)|0;let data=null,nextSpatial=null;
 for(let i=0;i<count;i++){
  const base=i*28,spec=SHIFTED_TREES.get(Math.round(rows[base+21]));if(!spec)continue;
  const targetXZ=spec.origHeight*spec.scaleXZ,targetY=spec.origHeight*spec.scaleY;
  const curX=Math.hypot(rows[base],rows[base+1],rows[base+2])||1,curY=Math.hypot(rows[base+4],rows[base+5],rows[base+6])||1,curZ=Math.hypot(rows[base+8],rows[base+9],rows[base+10])||1;
  if(Math.hypot(rows[base+12]-spec.point[0],rows[base+14]-spec.point[1])<0.05&&Math.abs(curX-targetXZ)<0.05&&Math.abs(curY-targetY)<0.05&&Math.abs(curZ-targetXZ)<0.05)continue;
  if(!data){data=new Float32Array(rows);nextSpatial=spatial?new Float32Array(spatial):prepSp(data,geometry,null);}
  data[base+12]=spec.point[0];data[base+14]=spec.point[1];
  scaleColumn(data,base,targetXZ/curX);scaleColumn(data,base+4,targetY/curY);scaleColumn(data,base+8,targetXZ/curZ);
  if(nextSpatial&&geometry&&Y.Visibility?.prepare)nextSpatial.set(Y.Visibility.prepare(data.subarray(base,base+28),geometry),i*5);
 }
 return data?{data,spatial:nextSpatial,count}:null;
}
const handles=key=>key==='v30-flat-roof-1-west'||key==='v30-box';
function fit(key,rows,spatial,geometry){
 if(!handles(key)||!rows||rows.length<28)return null;
 const count=(rows.length/28)|0,westDeck=M.color('#a8a79c'),eastCore=M.color('#c6c6b9'),eastSoffit=M.color('#696f67');
 let data=null;
 const assignRow=(i,rgb,mat)=>{
  const base=i*28;if(vecClose([rows[base+16],rows[base+17],rows[base+18]],rgb)&&Math.round(rows[base+20])===mat)return;
  if(!data)data=new Float32Array(rows);paintRow(data,base,rgb,mat);
 };
 if(key==='v30-flat-roof-1-west'){for(let i=0;i<count;i++)if(Math.round(rows[i*28+21])===LIBRARY_PICK_ID)assignRow(i,westDeck,24);}
 else for(let i=0;i<count;i++){
  const base=i*28;if(Math.round(rows[base+21])!==LIBRARY_PICK_ID)continue;
  const ty=rows[base+13],part=rows[base+23];
  if(ty>18&&Math.abs(part-1.2)<0.005)assignRow(i,eastCore,24);
  else if(ty>24&&Math.abs(part-2.17)<0.005)assignRow(i,eastSoffit,24);
 }
 return data?{data,spatial,geometry,count}:null;
}
function terrainDeltaY(terrain,x,z){
 if(!terrain||!terrain.ready)return 0;
 const h=terrain.height(x,z),objH=terrain.objectHeight(LIBRARY_PICK_ID,x,z);
 return Number.isFinite(h)&&Number.isFinite(objH)?h-objH:0;
}
function addQuadOut(geom,p0,p1,p2,p3,hint){
 const ab=[p1[0]-p0[0],p1[1]-p0[1],p1[2]-p0[2]],ac=[p2[0]-p0[0],p2[1]-p0[1],p2[2]-p0[2]];
 const nx=ab[1]*ac[2]-ab[2]*ac[1],ny=ab[2]*ac[0]-ab[0]*ac[2],nz=ab[0]*ac[1]-ab[1]*ac[0];
 if(nx*hint[0]+ny*hint[1]+nz*hint[2]>=0)geom.quad(p0,p1,p2,p3);else geom.quad(p0,p3,p2,p1);
}
function addStripBand(geom,leftPts,rightPts,closed){
 const n=leftPts.length;if(n<2)return;const segCount=closed?n:n-1;
 for(let i=0;i<segCount;i++){
  const j=(i+1)%n,l0=leftPts[i],l1=leftPts[j],r0=rightPts[i],r1=rightPts[j];
  const mx=0.25*(l0.x+l1.x+r0.x+r1.x),mz=0.25*(l0.z+l1.z+r0.z+r1.z),dL=[0.5*(l0.x+l1.x)-mx,0,0.5*(l0.z+l1.z)-mz];
  addQuadOut(geom,[l0.x,l0.y1,l0.z],[l1.x,l1.y1,l1.z],[r1.x,r1.y1,r1.z],[r0.x,r0.y1,r0.z],[0,1,0]);
  addQuadOut(geom,[l0.x,l0.y0,l0.z],[r0.x,r0.y0,r0.z],[r1.x,r1.y0,r1.z],[l1.x,l1.y0,l1.z],[0,-1,0]);
  addQuadOut(geom,[l0.x,l0.y0,l0.z],[l0.x,l0.y1,l0.z],[l1.x,l1.y1,l1.z],[l1.x,l1.y0,l1.z],dL);
  addQuadOut(geom,[r0.x,r0.y0,r0.z],[r1.x,r1.y0,r1.z],[r1.x,r1.y1,r1.z],[r0.x,r0.y1,r0.z],[-dL[0],0,-dL[2]]);
 }
 if(!closed){
  const last=n-1;
  addQuadOut(geom,[leftPts[0].x,leftPts[0].y0,leftPts[0].z],[rightPts[0].x,rightPts[0].y0,rightPts[0].z],[rightPts[0].x,rightPts[0].y1,rightPts[0].z],[leftPts[0].x,leftPts[0].y1,leftPts[0].z],[-(leftPts[1].x-leftPts[0].x),0,-(leftPts[1].z-leftPts[0].z)]);
  addQuadOut(geom,[leftPts[last].x,leftPts[last].y0,leftPts[last].z],[leftPts[last].x,leftPts[last].y1,leftPts[last].z],[rightPts[last].x,rightPts[last].y1,rightPts[last].z],[rightPts[last].x,rightPts[last].y0,rightPts[last].z],[leftPts[last].x-leftPts[last-1].x,0,leftPts[last].z-leftPts[last-1].z]);
 }
}
function offsetPolyline(pts,closed,leftOff,rightOff){
 const n=pts.length,left=[],right=[],uN=(a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;return[-dz/l,dx/l];};
 for(let i=0;i<n;i++){
  const hasPrev=closed||i>0,hasNext=closed||i<n-1,pPrev=pts[(i-1+n)%n],pCurr=pts[i],pNext=pts[(i+1)%n];
  let nx=0,nz=0;
  if(hasPrev&&hasNext){
   const n0=uN(pPrev,pCurr),n1=uN(pCurr,pNext),sx=n0[0]+n1[0],sz=n0[1]+n1[1],sl=Math.hypot(sx,sz);
   if(sl>1e-4){const ux=sx/sl,uz=sz/sl,sc=Math.min(2.0,1/Math.max(0.5,ux*n0[0]+uz*n0[1]));nx=ux*sc;nz=uz*sc;}else{nx=n0[0];nz=n0[1];}
  }else if(hasNext)[nx,nz]=uN(pCurr,pNext);else [nx,nz]=uN(pPrev,pCurr);
  left.push([pCurr[0]+nx*leftOff,pCurr[1]+nz*leftOff]);right.push([pCurr[0]+nx*rightOff,pCurr[1]+nz*rightOff]);
 }
 return {left,right};
}
function buildEastParapetRail(){
 const geom=new Geo.Geometry(),s=EAST_RAIL_SPEC,x0=s.x-0.04,x1=s.x+0.04,topY0=s.topCenterY-0.03,topY1=s.topCenterY+0.03,midY0=s.midCenterY-0.018,midY1=s.midCenterY+0.018;
 const addSpan=(z0,z1)=>{addQuadBox(geom,x0,x1,topY0,topY1,z0,z1);addQuadBox(geom,s.x-0.02,s.x+0.02,midY0,midY1,z0,z1);};
 const addRet=zc=>{addQuadBox(geom,s.returnX,s.x+0.04,topY0,topY1,zc-0.04,zc+0.04);addQuadBox(geom,s.returnX,s.x+0.02,midY0,midY1,zc-0.02,zc+0.02);for(let i=0;i<4;i++){const px=s.returnX+((s.x-s.returnX)*i)/3;addQuadBox(geom,px-0.015,px+0.015,s.bottomY,s.topCenterY,zc-0.015,zc+0.015);}};
 addSpan(s.northZ0-0.04,s.northZ1+0.04);addRet(s.northZ0);addRet(s.northZ1);
 addSpan(s.southZ0-0.04,s.southZ1+0.04);addRet(s.southZ0);addRet(s.southZ1);
 return geom;
}
function buildEastClerestoryTrim(){
 const geom=new Geo.Geometry(),xMin=3.4713,xMax=28.2566,zMin=128.0221,zMax=176.9779,yBot=19.94,yTop=24.28,halfW=0.28,proj=0.18;
 addQuadBox(geom,xMin-proj,xMax,yTop-0.34,yTop,zMin-proj,zMin+0.02);addQuadBox(geom,xMin-proj,xMax,yTop-0.34,yTop,zMax-0.02,zMax+proj);addQuadBox(geom,xMin-proj,xMin+0.02,yTop-0.34,yTop,zMin-proj,zMax+proj);
 addQuadBox(geom,xMin-0.14,xMax,yBot,yBot+0.30,zMin-0.14,zMin+0.02);addQuadBox(geom,xMin-0.14,xMax,yBot,yBot+0.30,zMax-0.02,zMax+0.14);addQuadBox(geom,xMin-0.14,xMin+0.02,yBot,yBot+0.30,zMin-0.14,zMax+0.14);
 for(const px of [3.75,9.88,16.00,22.13,27.98]){addQuadBox(geom,px-halfW,px+halfW,yBot,yTop,zMin-proj,zMin+0.02);addQuadBox(geom,px-halfW,px+halfW,yBot,yTop,zMax-0.02,zMax+proj);}
 for(const pz of [128.30,129.434,136.025,142.615,149.205,155.795,162.385,168.976,175.566,176.70])addQuadBox(geom,xMin-proj,xMin+0.02,yBot,yTop,pz-halfW,pz+halfW);
 return geom;
}
function buildWestDomeCollar(){
 const geom=new Geo.Geometry(),[cx,cz]=WEST_DOME_CENTER;
 for(const [rIn,rOut,y0,y1] of [[7.72,8.26,15.29,15.50],[7.66,8.16,15.96,16.16]]){
  const inner=[],outer=[];
  for(let i=0;i<64;i++){const a=(i/64)*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a);inner.push({x:cx+ca*rIn,z:cz+sa*rIn,y0,y1});outer.push({x:cx+ca*rOut,z:cz+sa*rOut,y0,y1});}
  addStripBand(geom,inner,outer,true);
 }
 return geom;
}
function buildWestParapetCoping(){
 const geom=new Geo.Geometry(),band=(pts,closed,lO,rO)=>{const {left,right}=offsetPolyline(pts,closed,lO,rO);addStripBand(geom,left.map(([x,z])=>({x,z,y0:16.08,y1:16.20})),right.map(([x,z])=>({x,z,y0:16.08,y1:16.20})),closed);};
 band([[-4,187.45],...WEST_OUTER_RING.slice(2),WEST_OUTER_RING[0],WEST_OUTER_RING[1],[-4,117.55]],false,0.37,-0.05);
 band(WEST_COURTYARD_RING,true,0.05,-0.37);
 return geom;
}
function buildEastLawnCurb(){
 const geom=new Geo.Geometry();
 for(const ring of [EAST_NORTH_LAWN_RING,EAST_SOUTH_LAWN_RING]){
  const sgn=signedArea2(ring)>=0?1:-1,{left,right}=offsetPolyline(ring,true,0.04*sgn,-0.20*sgn),lOut=[],rOut=[],n=left.length;
  for(let i=0;i<n;i++){
   const j=(i+1)%n,la=left[i],lb=left[j],ra=right[i],rb=right[j],steps=Math.max(1,Math.ceil(Math.max(Math.hypot(lb[0]-la[0],lb[1]-la[1]),Math.hypot(rb[0]-ra[0],rb[1]-ra[1]))/2.5));
   for(let s=0;s<steps;s++){const t=s/steps;lOut.push({x:la[0]+(lb[0]-la[0])*t,z:la[1]+(lb[1]-la[1])*t,y0:-0.04,y1:0.26});rOut.push({x:ra[0]+(rb[0]-ra[0])*t,z:ra[1]+(rb[1]-ra[1])*t,y0:-0.04,y1:0.26});}
  }
  addStripBand(geom,lOut,rOut,true);
 }
 return geom;
}
function addGroundedRect(geom,terrain,x0,x1,z0,z1,yLo,yHi){
 const nx=Math.max(1,Math.ceil(Math.abs(x1-x0)/2)),nz=Math.max(1,Math.ceil(Math.abs(z1-z0)/2)),yAt=(x,z,l)=>terrainDeltaY(terrain,x,z)+l;
 for(let ix=0;ix<nx;ix++){const xa=x0+((x1-x0)*ix)/nx,xb=x0+((x1-x0)*(ix+1))/nx;for(let iz=0;iz<nz;iz++){const za=z0+((z1-z0)*iz)/nz,zb=z0+((z1-z0)*(iz+1))/nz;geom.quad([xa,yAt(xa,za,yHi),za],[xa,yAt(xa,zb,yHi),zb],[xb,yAt(xb,zb,yHi),zb],[xb,yAt(xb,za,yHi),za]);geom.quad([xa,yAt(xa,za,yLo),za],[xb,yAt(xb,za,yLo),za],[xb,yAt(xb,zb,yLo),zb],[xa,yAt(xa,zb,yLo),zb]);}}
 for(let ix=0;ix<nx;ix++){const xa=x0+((x1-x0)*ix)/nx,xb=x0+((x1-x0)*(ix+1))/nx;geom.quad([xa,yAt(xa,z0,yLo),z0],[xa,yAt(xa,z0,yHi),z0],[xb,yAt(xb,z0,yHi),z0],[xb,yAt(xb,z0,yLo),z0]);geom.quad([xb,yAt(xb,z1,yLo),z1],[xb,yAt(xb,z1,yHi),z1],[xa,yAt(xa,z1,yHi),z1],[xa,yAt(xa,z1,yLo),z1]);}
 for(let iz=0;iz<nz;iz++){const za=z0+((z1-z0)*iz)/nz,zb=z0+((z1-z0)*(iz+1))/nz;geom.quad([x0,yAt(x0,zb,yLo),zb],[x0,yAt(x0,zb,yHi),zb],[x0,yAt(x0,za,yHi),za],[x0,yAt(x0,za,yLo),za]);geom.quad([x1,yAt(x1,za,yLo),za],[x1,yAt(x1,za,yHi),za],[x1,yAt(x1,zb,yHi),zb],[x1,yAt(x1,zb,yLo),zb]);}
}
function buildEastClerestoryWindows(){
 const stone=new Geo.Geometry(),frame=new Geo.Geometry(),glass=new Geo.Geometry(),xMin=3.4713,zMin=128.0221,zMax=176.9779,yLo=20.12,yHi=22.62,yTLo=22.86,yTHi=23.56;
 const westZs=[129.434,136.025,142.615,149.205,155.795,162.385,168.976,175.566],nsXs=[3.75,9.88,16.00,22.13,27.98];
 for(let i=0;i<westZs.length-1;i++){
  const zc=0.5*(westZs[i]+westZs[i+1]),span=5.45,hw=span*0.5;
  addQuadBox(stone,xMin-0.14,xMin+0.01,yLo-0.14,yLo,zc-hw-0.16,zc+hw+0.16);addQuadBox(stone,xMin-0.10,xMin+0.01,yHi,yHi+0.14,zc-hw-0.14,zc+hw+0.14);
  addQuadBox(frame,xMin-0.08,xMin+0.01,yLo,yHi,zc-hw,zc+hw);addQuadBox(glass,xMin-0.095,xMin-0.07,yLo+0.12,yHi-0.12,zc-hw+0.12,zc+hw-0.12);
  for(let k=1;k<4;k++){const mz=zc-hw+(span*k)/4;addQuadBox(frame,xMin-0.11,xMin-0.07,yLo+0.08,yHi-0.08,mz-0.035,mz+0.035);}
  addQuadBox(frame,xMin-0.11,xMin-0.07,yLo+0.85,yLo+0.92,zc-hw+0.08,zc+hw-0.08);addQuadBox(frame,xMin-0.11,xMin-0.07,yHi-0.65,yHi-0.58,zc-hw+0.08,zc+hw-0.08);
  addQuadBox(frame,xMin-0.08,xMin+0.01,yTLo,yTHi,zc-hw,zc+hw);addQuadBox(glass,xMin-0.095,xMin-0.07,yTLo+0.08,yTHi-0.08,zc-hw+0.10,zc+hw-0.10);
  for(let k=1;k<6;k++){const mz=zc-hw+(span*k)/6;addQuadBox(frame,xMin-0.105,xMin-0.07,yTLo+0.05,yTHi-0.05,mz-0.03,mz+0.03);}
 }
 for(let i=0;i<nsXs.length-1;i++){
  const xc=0.5*(nsXs[i]+nsXs[i+1]),span=4.95,hw=span*0.5;
  for(const [zFace,dir] of [[zMin,-1],[zMax,1]]){
   const z0=dir<0?zFace-0.08:zFace-0.01,z1=dir<0?zFace+0.01:zFace+0.08,g0=dir<0?zFace-0.095:zFace+0.07,g1=dir<0?zFace-0.07:zFace+0.095;
   addQuadBox(stone,xc-hw-0.14,xc+hw+0.14,yLo-0.14,yLo,dir<0?zFace-0.14:zFace-0.01,dir<0?zFace+0.01:zFace+0.14);
   addQuadBox(frame,xc-hw,xc+hw,yLo,yHi,z0,z1);addQuadBox(glass,xc-hw+0.12,xc+hw-0.12,yLo+0.12,yHi-0.12,g0,g1);
   for(let k=1;k<4;k++){const mx=xc-hw+(span*k)/4;addQuadBox(frame,mx-0.035,mx+0.035,yLo+0.08,yHi-0.08,g0-0.01,g1+0.01);}
   addQuadBox(frame,xc-hw,xc+hw,yTLo,yTHi,z0,z1);addQuadBox(glass,xc-hw+0.10,xc+hw-0.10,yTLo+0.08,yTHi-0.08,g0,g1);
  }
 }
 return {stone,frame,glass};
}
function buildEastTerraceAndBalustrade(terrain){
 const terrace=new Geo.Geometry(),balustrade=new Geo.Geometry(),lanternMetal=new Geo.Geometry(),yAt=(x,z,off)=>terrainDeltaY(terrain,x,z)+off;
 const wings=[{z0:117.6,z1:147.55,postZs:[118.2,124.0,129.8,135.6,141.4,147.2]},{z0:157.45,z1:187.4,postZs:[157.8,163.6,169.4,175.2,181.0,186.8]}],xInner=36.95,xOuter=42.35,xRail=42.12;
 const addSpan=(x0,x1,z0,z1,alongZ)=>{
  const len=alongZ?Math.abs(z1-z0):Math.abs(x1-x0),cx=0.5*(x0+x1),cz=0.5*(z0+z1),base=yAt(cx,cz,0.20);
  if(alongZ){addQuadBox(balustrade,cx-0.13,cx+0.13,base,base+0.16,z0,z1);addQuadBox(balustrade,cx-0.12,cx+0.12,base+0.72,base+0.84,z0,z1);}
  else{addQuadBox(balustrade,x0,x1,base,base+0.16,cz-0.13,cz+0.13);addQuadBox(balustrade,x0,x1,base+0.72,base+0.84,cz-0.12,cz+0.12);}
  const n=Math.max(2,Math.round(len/0.46));
  for(let i=1;i<n;i++){const t=i/n,bx=x0+(x1-x0)*t,bz=z0+(z1-z0)*t,by=yAt(bx,bz,0.20);addQuadBox(balustrade,bx-0.055,bx+0.055,by+0.16,by+0.72,bz-0.055,bz+0.055);}
 };
 for(const w of wings){
  addGroundedRect(terrace,terrain,xInner,xOuter,w.z0,w.z1,-0.04,0.20);addGroundedRect(terrace,terrain,xOuter-0.34,xOuter+0.04,w.z0-0.04,w.z1+0.04,-0.04,0.22);
  addSpan(xRail,xRail,w.z0+0.2,w.z1-0.2,true);addSpan(xInner+0.2,xRail-0.2,w.z0+0.12,w.z0+0.12,false);addSpan(xInner+0.2,xRail-0.2,w.z1-0.12,w.z1-0.12,false);
  for(const pz of w.postZs){
   const by=yAt(xRail,pz,0.20);
   addQuadBox(balustrade,xRail-0.20,xRail+0.20,by,by+0.96,pz-0.20,pz+0.20);addQuadBox(balustrade,xRail-0.23,xRail+0.23,by+0.96,by+1.08,pz-0.23,pz+0.23);
   addQuadBox(balustrade,xRail-0.18,xRail+0.18,by+1.08,by+1.56,pz-0.18,pz+0.18);addQuadBox(lanternMetal,xRail-0.195,xRail+0.195,by+1.14,by+1.50,pz-0.195,pz+0.195);
   addQuadBox(balustrade,xRail-0.24,xRail+0.24,by+1.56,by+1.66,pz-0.24,pz+0.24);addQuadBox(balustrade,xRail-0.14,xRail+0.14,by+1.66,by+1.76,pz-0.14,pz+0.14);
  }
 }
 return {terrace,balustrade,lanternMetal};
}
function buildEastOuterShrubs(){
 const geom=new Geo.Geometry();
 for(const [cx,cz,sx,sy,sz] of [[62.2,114.5,2.2,1.35,3.8],[64.0,121.0,2.2,1.35,3.8],[63.2,128.0,2.2,1.35,3.8],[59.8,134.5,2.1,1.30,3.4],[62.6,171.2,2.2,1.35,3.6],[66.2,177.8,2.2,1.35,3.8],[67.0,185.0,2.2,1.35,3.8],[67.8,192.5,2.2,1.35,3.8]]){
  addQuadBox(geom,cx-sx*0.5,cx+sx*0.5,-0.05,sy*0.72,cz-sz*0.5,cz+sz*0.5);addQuadBox(geom,cx-sx*0.42,cx+sx*0.42,sy*0.72,sy,cz-sz*0.42,cz+sz*0.42);
 }
 return geom;
}
function buildEastPlazaGeometry(){
 const plaza=new Geo.Geometry(),wusiApron=new Geo.Geometry();
 if(Y.Footprints?.capTriangles){
  const outer=[[42.35,114.5],[42.35,147.55],[37.0,147.55],[37.0,157.45],[42.35,157.45],[42.35,192.5],[66.5,192.5],[76.0,178.0],[80.8,166.0],[80.8,138.0],[74.5,125.0],[63.5,114.5]];
  if(signedArea2(outer)<0)outer.reverse();
  const northHole=[...EAST_NORTH_LAWN_RING],southHole=[...EAST_SOUTH_LAWN_RING];
  if(signedArea2(northHole)>0)northHole.reverse();if(signedArea2(southHole)>0)southHole.reverse();
  for(const tri of Y.Footprints.capTriangles([[...outer,outer[0]],[...northHole,northHole[0]],[...southHole,southHole[0]]])){
   const area=(tri[1][0]-tri[0][0])*(tri[2][1]-tri[0][1])-(tri[1][1]-tri[0][1])*(tri[2][0]-tri[0][0]),pts=area<0?tri:[tri[0],tri[2],tri[1]];
   plaza.tri([pts[0][0],0.132,pts[0][1]],[pts[1][0],0.132,pts[1][1]],[pts[2][0],0.132,pts[2][1]],pts.map(([x,z])=>[x,z]));
  }
 }
 for(let ix=0;ix<2;ix++){const xa=86.0+1.6*ix,xb=86.0+1.6*(ix+1);for(let iz=0;iz<6;iz++){const za=145.5+(12.4*iz)/6,zb=145.5+(12.4*(iz+1))/6,p0=[xa,0.132,za],p1=[xa,0.132,zb],p2=[xb,0.132,zb],p3=[xb,0.132,za];wusiApron.tri(p0,p1,p2,[[xa,za],[xa,zb],[xb,zb]]);wusiApron.tri(p0,p2,p3,[[xa,za],[xb,zb],[xb,za]]);}}
 return {plaza,wusiApron};
}
const addUVQuad=(g,a,b,c,d)=>{g.tri(a,b,c,[[0,0],[1,0],[1,1]]);g.tri(a,c,d,[[0,0],[1,1],[0,1]]);};
function addStepFlightX(geom,heightFn,xStart,xEnd,z0,z1,count,startY,endY,addCheek){
 const dx=(xEnd-xStart)/count,desc=endY<startY;
 for(let i=0;i<count;i++){
  const xa=xStart+dx*i,xb=xStart+dx*(i+1),t0=i/count,t1=(i+1)/count,yTop=desc?startY+(endY-startY)*t0:startY+(endY-startY)*t1,yNext=desc?startY+(endY-startY)*t1:startY+(endY-startY)*t0;
  const yBot=Math.min(heightFn(xa,(z0+z1)*0.5),heightFn(xb,(z0+z1)*0.5),yNext)-0.04,xLo=Math.min(xa,xb),xHi=Math.max(xa,xb),frontX=desc?xb:xa;
  addUVQuad(geom,[xLo,yTop,z0],[xLo,yTop,z1],[xHi,yTop,z1],[xHi,yTop,z0]);
  if(desc)addUVQuad(geom,[frontX,yTop,z1],[frontX,yTop,z0],[frontX,yBot,z0],[frontX,yBot,z1]);
  else addUVQuad(geom,[frontX,yTop,z0],[frontX,yTop,z1],[frontX,yBot,z1],[frontX,yBot,z0]);
  addUVQuad(geom,[xLo,yBot,z0],[xLo,yTop,z0],[xHi,yTop,z0],[xHi,yBot,z0]);addUVQuad(geom,[xHi,yBot,z1],[xHi,yTop,z1],[xLo,yTop,z1],[xLo,yBot,z1]);
 }
 if(addCheek){const yMin=Math.min(startY,endY)-0.08,yMax=Math.max(startY,endY)+0.09,xLo=Math.min(xStart,xEnd),xHi=Math.max(xStart,xEnd);addQuadBox(geom,xLo,xHi,yMin,yMax,z0-0.40,z0);addQuadBox(geom,xLo,xHi,yMin,yMax,z1,z1+0.40);}
}
function buildEastStepsForTerrain(heightFn){
 const geom=new Geo.Geometry(),libTop=Math.max(heightFn(47.0,153.7)+0.16,2.94),libBot=heightFn(50.3,153.7)+0.132;
 addStepFlightX(geom,heightFn,47.0,50.3,148.8,158.6,6,libTop,libBot,true);
 addStepFlightX(geom,heightFn,80.8,86.3,145.5,157.9,10,heightFn(80.8,151.7)+0.132,heightFn(86.3,151.7)+0.132,true);
 for(const [za,zb] of [[136.0,145.1],[158.3,168.0]])for(let i=0;i<4;i++){const s0=za+((zb-za)*i)/4,s1=za+((zb-za)*(i+1))/4,ym=0.5*(heightFn(80.9,s0)+heightFn(80.9,s1));addQuadBox(geom,80.75,81.20,ym-0.12,ym+0.24,s0,s1);}
 return {v:new Float32Array(geom.v),detailWidth:0};
}
function emit(engine){
 if(!engine||typeof engine.add!=='function')return {};
 const terrain=engine.terrain||Y.CampusTerrain,identity=M.identity(),win5f=buildEastClerestoryWindows(),eastTerrace=buildEastTerraceAndBalustrade(terrain),{plaza,wusiApron}=buildEastPlazaGeometry(),stepStub=new Geo.Geometry();
 addQuadBox(stepStub,80.8,81.2,0.12,0.14,151.5,151.9);
 const parts=[
  ['library-polish-east-parapet-rail',buildEastParapetRail(),'#9c9f93',29,LIBRARY_PICK_ID],['library-polish-east-clerestory-trim',buildEastClerestoryTrim(),'#d2d0c2',24,LIBRARY_PICK_ID],
  ['library-polish-east-clerestory-win-stone',win5f.stone,'#d2d0c2',24,LIBRARY_PICK_ID],['library-polish-east-clerestory-win-frame',win5f.frame,'#313d3e',20,LIBRARY_PICK_ID],
  ['library-polish-east-clerestory-win-glass',win5f.glass,'#4e656b',5,LIBRARY_PICK_ID],['library-polish-west-dome-collar',buildWestDomeCollar(),'#c2c0b5',21,LIBRARY_PICK_ID],
  ['library-polish-west-parapet-coping',buildWestParapetCoping(),'#c2c0b5',21,LIBRARY_PICK_ID],['site-verge-library-east-lawn-curb',buildEastLawnCurb(),'#b9b6aa',21,0],
  ['site-walk-library-east-plaza',plaza,'#c5c2b8',55,0],['site-walk-library-east-wusi-apron',wusiApron,'#c5c2b8',55,0],['site-walk-library-east-steps',stepStub,'#c4c1b7',56,0],
  ['library-polish-east-terrace',eastTerrace.terrace,'#c6c4b8',21,LIBRARY_PICK_ID],['library-polish-east-balustrade',eastTerrace.balustrade,'#d8d6cb',24,LIBRARY_PICK_ID],
  ['library-polish-east-lantern-metal',eastTerrace.lanternMetal,'#484338',9,LIBRARY_PICK_ID],['site-verge-library-east-shrubs',buildEastOuterShrubs(),'#586e48',13,0]
 ],emitted={};
 for(const [key,geom,hex,mat,pid] of parts)if(geom?.v?.length){engine.add(key,geom,identity,hex,[mat,pid,0,0]);emitted[key]=geom;}
 return emitted;
}
Y.LibraryPolish={clearedTreeIds:CLEARED_TREE_IDS,shiftedTrees:SHIFTED_TREES,fitTrees,describeTree,handles,fit,buildEastStepsForTerrain,emit};
})();

// 3. NewSunPolish
(()=>{
const ID=195,EPS=1e-4,O=[35.246,460.116],R=.05620279059964731,COS=Math.cos(R),SIN=Math.sin(R);
const clearedTreeIds=new Set([850512,850513,850514]),crowdedTreeIds=new Set([850520,850521,850522]);
const world=([u,v])=>Y.StudentCenterSouth46?.world?Y.StudentCenterSouth46.world([u,v]):[O[0]+COS*u+SIN*v,O[1]-SIN*u+COS*v];
const sunMatrix=(u,y,v,scale=[1,1,1],yaw=0)=>{const [x,z]=world([u,v]);return M.transform([x,y,z],scale,R+yaw);};
const PALETTE={brick:'#8c908a',stone:'#c9c5ba',joint:'#959892',door:'#854836',slateRoof:'#4d5557',slateRib:'#5d6668',flatRoof:'#575e5c',flashing:'#495152',arcadeSlab:'#c5c2b7',apron:'#bab7ab',atriumGlass:'#b6c3c0'};
const FLAT_ROOF_KEYS=new Set(['studentcenter46-north-flat-shoulder','studentcenter46-south-flat-shoulder','studentcenter46-northwest-flat-link','studentcenter46-southwest-flat-link']);
const ROOF_KEYS=new Set(['studentcenter46-north-hip','studentcenter46-south-hip','studentcenter46-west-hip','studentcenter46-north-tile-lines','studentcenter46-south-tile-lines','studentcenter46-west-tile-lines','studentcenter46-north-soffit','studentcenter46-south-soffit','studentcenter46-west-soffit','studentcenter46-north-ridge-cyl8_1','studentcenter46-south-ridge-cyl8_1','studentcenter46-west-ridge-cyl8_1']);
const FINISH_KEYS=new Set([
 'studentcenter46-west-ceiling','studentcenter46-north-ceiling','studentcenter46-south-ceiling','studentcenter46-west-outside-masonry-box','studentcenter46-west-north-end-masonry-box','studentcenter46-west-south-end-masonry-box',
 'studentcenter46-west-above-atrium-masonry-box','studentcenter46-west-northeast-upper-masonry-box','studentcenter46-west-southeast-upper-masonry-box','studentcenter46-atrium-rear-support-box','studentcenter46-north-outside-masonry-box','studentcenter46-north-shoulder-outer-masonry-box',
 'studentcenter46-south-outside-masonry-box','studentcenter46-south-shoulder-outer-masonry-box','studentcenter46-southwest-south-masonry-box','studentcenter46-southwest-west-masonry-box','studentcenter46-north-inner-masonry-box','studentcenter46-north-shoulder-inner-masonry-box',
 'studentcenter46-south-inner-masonry-box','studentcenter46-south-shoulder-inner-masonry-box','studentcenter46-north-east-masonry-box','studentcenter46-south-east-masonry-box','studentcenter46-north-shoulder-upper-step-masonry-box','studentcenter46-south-shoulder-upper-step-masonry-box',
 'studentcenter46-northwest-north-masonry-box','studentcenter46-northwest-west-masonry-box','studentcenter46-east-front-masonry-box','studentcenter46-main-door-box','studentcenter195-main-door-bottom-box','studentcenter46-original-occupied-floor','studentcenter46-atrium-raised-floor',
 'studentcenter46-court-stone-walls-box','studentcenter46-stair-bridge-box','studentcenter195-endcaps181-brick-north','studentcenter195-endcaps181-joint-north','studentcenter195-endcaps181-stone-north','studentcenter195-profile146-cap-north',
 'studentcenter195-endcaps181-brick-south','studentcenter195-endcaps181-joint-south','studentcenter195-endcaps181-stone-south','studentcenter195-profile146-cap-south'
]);
const sN=2.60/7.873,sS=2.60/7.6585;
const yNorth=(u,v)=>17.20+sN*Math.min(u-19.45,57.25-u,v+7.302,8.444-v),ySouth=(u,v)=>17.20+sS*Math.min(u-19.45,57.15-u,v-48.982,64.299-v);
function unindex(g){const v=g.v;if(!g.indices)return v;const idx=g.indices,out=new Float32Array(idx.length*8);for(let i=0;i<idx.length;i++)for(let j=0;j<8;j++)out[i*8+j]=v[idx[i]*8+j];return out;}
function clipPoly(poly,fn){
 const vals=poly.map(fn);if(vals.every(d=>d<=EPS))return [];if(vals.every(d=>d>=-EPS))return [poly];
 const out=[];
 for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=vals[i],db=vals[(i+1)%poly.length];if(da>=-EPS)out.push(a);if((da>EPS&&db<-EPS)||(da<-EPS&&db>EPS)){const t=da/(da-db);out.push(a.map((x,k)=>x+t*(b[k]-x)));}}
 return out.length>=3?[out]:[];
}
function packPolys(polys,flatNormals){
 const buf=[];
 for(const poly of polys)for(let i=1;i+1<poly.length;i++){
  let a=poly[0],b=poly[i],c=poly[i+1],ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const len=Math.hypot(nx,ny,nz);if(len<1e-8)continue;
  if(flatNormals){nx/=len;ny/=len;nz/=len;if(nx*a[3]+ny*a[4]+nz*a[5]<0){[b,c]=[c,b];nx=-nx;ny=-ny;nz=-nz;}buf.push(a[0],a[1],a[2],nx,ny,nz,a[6],a[7],b[0],b[1],b[2],nx,ny,nz,b[6],b[7],c[0],c[1],c[2],nx,ny,nz,c[6],c[7]);}
  else{const n=q=>{const l=Math.hypot(q[3],q[4],q[5])||1;return [q[3]/l,q[4]/l,q[5]/l];};buf.push(a[0],a[1],a[2],...n(a),a[6],a[7],b[0],b[1],b[2],...n(b),b[6],b[7],c[0],c[1],c[2],...n(c),c[6],c[7]);}
 }
 return new Float32Array(buf);
}
function fitTrees(key,rows,spatial,geometry){
 if(!rows?.length)return null;
 let keep=0,changed=false;for(let i=0;i<rows.length;i+=28)if(!clearedTreeIds.has(rows[i+21]))keep++;else changed=true;
 const out=new Float32Array(keep*28),foliage=!key.endsWith('-wood');let write=0;
 for(let i=0;i<rows.length;i+=28){
  const pid=rows[i+21];if(clearedTreeIds.has(pid))continue;
  out.set(rows.subarray(i,i+28),write);
  if(crowdedTreeIds.has(pid)){
   const sx=Math.hypot(out[write],out[write+2]),sy=Math.hypot(out[write+4],out[write+5],out[write+6]);
   if(sy>0&&Math.abs(sx/sy-1)<.01){for(const k of [0,1,2,8,9,10])out[write+k]*=.78;changed=true;}
   if(foliage&&out[write+20]===45&&out[write+19]!==7){out[write+19]=7;changed=true;}
  }
  write+=28;
 }
 return changed?rebuild(out,geometry,spatial):null;
}
const handles=key=>key.startsWith('site-wusi-')||key==='studentcenter46-atrium-glass'||FLAT_ROOF_KEYS.has(key)||ROOF_KEYS.has(key)||FINISH_KEYS.has(key);
function fit(key,rows,spatial,geometry){
 if(!handles(key)||!rows?.length)return null;
 if(key.startsWith('site-wusi-'))return fitTrees(key,rows,spatial,geometry);
 const out=new Float32Array(rows);let rowChanged=false,newGeo=null;
 const setColor=(i,hex,mat)=>{const rgb=M.color(hex);if(!rgbNear(out,i,rgb,2e-3-1e-9)||(mat!==undefined&&out[i+20]!==mat)){paintRow(out,i,rgb,mat);rowChanged=true;}};
 if(key==='studentcenter46-atrium-glass'){for(let i=0;i<out.length;i+=28)if(out[i+20]===28)setColor(i,PALETTE.atriumGlass,29);}
 else if(FLAT_ROOF_KEYS.has(key)){for(let i=0;i<out.length;i+=28)setColor(i,PALETTE.flatRoof,22);}
 else if(ROOF_KEYS.has(key)){
  const ridge=key.endsWith('-ridge-cyl8_1'),soffit=key.endsWith('-soffit'),tile=key.endsWith('-tile-lines');
  for(let i=0;i<out.length;i+=28)setColor(i,soffit?PALETTE.stone:(tile||ridge?PALETTE.slateRib:PALETTE.slateRoof));
  if(!ridge){
   const src=unindex(geometry),tris=[];for(let i=0;i<src.length;i+=24)tris.push([0,8,16].map(o=>Array.from(src.subarray(i+o,i+o+8))));
   let clipped=tris;
   if(!key.includes('-west-')){const uMax=key.includes('-north-')?56.70:56.60;clipped=[];for(const t of tris)for(const p of clipPoly(t,q=>q[0]-20.0).flatMap(q=>clipPoly(q,r=>uMax-r[0])))clipped.push(p);}
   const packed=packPolys(clipped,!tile);
   if(packed.length!==src.length||packed.some((val,idx)=>Math.abs(val-src[idx])>1e-4))newGeo={v:packed,detailWidth:geometry.detailWidth||0};
  }
 }else if(FINISH_KEYS.has(key)){
  const isJoint=key.includes('-endcaps181-joint-'),isDoor=key.includes('-main-door'),isEastFront=key==='studentcenter46-east-front-masonry-box';
  for(let i=0;i<out.length;i+=28){
   const mat=out[i+20];
   if(isJoint)setColor(i,PALETTE.joint);else if(isDoor&&mat===6)setColor(i,PALETTE.door);else if(mat===18)setColor(i,PALETTE.brick);else if(mat===24)setColor(i,PALETTE.stone);
   if(isEastFront&&mat===18&&Math.abs(out[i+5]-8.10)<.01&&Math.abs(out[i+13]-6.15)<.01){out[i+5]=7.60;out[i+13]=5.90;rowChanged=true;}
  }
 }
 if(!rowChanged&&!newGeo)return null;
 return rebuild(out,newGeo||geometry,spatial);
}
function emit(engine){
 const frame=sunMatrix(0,0,0),add=(k,g,c,mat)=>{if(g.v.length)engine.add(k,g,frame,c,[mat,ID,0,0]);};
 const flashing=new Geo.Geometry(),stepBrick=new Geo.Geometry(),stepStone=new Geo.Geometry(),cornerSlate=new Geo.Geometry(),parapetBrick=new Geo.Geometry(),cornerStone=new Geo.Geometry();
 for(const [u0,u1,vPos,y0,y1,t] of [[20.00,56.70,-7.302,17.01,17.22,.09],[20.00,56.70,8.444,17.01,17.22,.09],[20.00,56.60,64.299,17.01,17.22,.09],[20.00,56.60,48.982,17.01,17.22,.09],[-0.55,20.550,-0.550,17.21,17.42,.09],[-0.55,20.550,59.490,17.21,17.42,.09]])addCubeBox(flashing,u0,u1,y0,y1,vPos-t/2,vPos+t/2);
 for(const [uPos,v0,v1,y0,y1,t] of [[-0.550,-0.55,59.49,17.21,17.42,.09],[20.550,-0.55,59.49,17.21,17.42,.09]])addCubeBox(flashing,uPos-t/2,uPos+t/2,y0,y1,v0,v1);
 for(const [u,v0,v1,fn] of [[56.70,-7.302,8.444,yNorth],[56.60,48.982,64.299,ySouth],[20.00,-7.302,8.444,yNorth],[20.00,48.982,64.299,ySouth]]){
  const pts=[v0],vMid=(v0+v1)/2;if(vMid>v0&&vMid<v1)pts.push(vMid);pts.push(v1);
  for(let i=0;i+1<pts.length;i++){const a=pts[i],b=pts[i+1],ya=fn(u,a)+.028,yb=fn(u,b)+.028,u0=u-.05,u1=u+.05;flashing.quad([u0,17.01,a],[u0,17.01,b],[u0,yb,b],[u0,ya,a]);flashing.quad([u1,17.01,b],[u1,17.01,a],[u1,ya,a],[u1,yb,b]);flashing.quad([u0,ya,a],[u0,yb,b],[u1,yb,b],[u1,ya,a]);}
 }
 for(const [v0,v1] of [[-6.752,0],[58.940,63.749]]){addCubeBox(stepBrick,19.75,20.25,15.70,16.94,v0,v1);addCubeBox(stepStone,19.75,20.29,16.63,16.77,v0-.02,v1+.02);addCubeBox(stepStone,19.75,20.48,16.94,17.20,v0-.16,v1+.16);}
 for(const c of [{u0:56.700,u1:61.255,v0:-6.752,v1:7.894,edges:['n','e','s'],southEast:false},{u0:56.600,u1:61.133,v0:49.532,v1:63.749,edges:['s','e','n'],southEast:true},{u0:4.927,u1:20.000,v0:-6.752,v1:0.000,edges:['w','n'],southEast:false},{u0:10.358,u1:20.000,v0:58.940,v1:63.749,edges:['w','s'],southEast:false}]){
  const hasW=c.edges.includes('w'),hasE=c.edges.includes('e'),hasN=c.edges.includes('n'),hasS=c.edges.includes('s'),inU0=c.u0+(hasW?.42:0),inU1=c.u1-(hasE?.42:0),inV0=c.v0+(hasN?.42:0),inV1=c.v1-(hasS?.42:0);
  addCubeBox(cornerSlate,inU0,inU1,15.70,15.75,inV0,inV1);
  const para=(u0,u1,v0,v1)=>{addCubeBox(parapetBrick,u0,u1,15.70,15.98,v0,v1);addCubeBox(cornerStone,u0-.03,u1+.03,15.98,16.08,v0-.03,v1+.03);};
  if(hasN)para(c.u0,c.u1,c.v0,c.v0+.42);if(hasS)para(c.u0,c.u1,c.v1-.42,c.v1);
  if(hasW)para(c.u0,c.u0+.42,c.v0+(hasN?.42:0),c.v1-(hasS?.42:0));if(hasE)para(c.u1-.42,c.u1,c.v0+(hasN?.42:0),c.v1-(hasS?.42:0));
  addCubeBox(flashing,inU0,inU1,15.75,15.80,inV0,inV0+.06);addCubeBox(flashing,inU0,inU1,15.75,15.80,inV1-.06,inV1);
  for(const [y0,y1] of [[10.76,10.92],[6.36,6.52]]){
   if(hasN)addCubeBox(cornerStone,c.u0-.055,c.u1+.055,y0,y1,c.v0-.055,c.v0+.02);if(hasS)addCubeBox(cornerStone,c.u0-.055,c.u1+.055,y0,y1,c.v1-.02,c.v1+.055);
   if(hasW)addCubeBox(cornerStone,c.u0-.055,c.u0+.02,y0,y1,c.v0-.055,c.v1+.055);if(hasE){const ev1=(c.southEast&&y0<7)?54.26:c.v1+.055;if(ev1>c.v0)addCubeBox(cornerStone,c.u1-.02,c.u1+.055,y0,y1,c.v0-.055,ev1);}
  }
 }
 add('new-sun-roof-flashing',flashing,PALETTE.flashing,25);add('new-sun-step-brick',stepBrick,PALETTE.brick,18);add('new-sun-step-stone',stepStone,PALETTE.stone,24);
 add('new-sun-corner-roof-slate',cornerSlate,PALETTE.flatRoof,22);add('new-sun-corner-parapet-brick',parapetBrick,PALETTE.brick,18);add('new-sun-corner-stone',cornerStone,PALETTE.stone,24);
 const slab=new Geo.Geometry();addCubeBox(slab,36.09,40.78,5.50,5.78,7.894,25.463);addCubeBox(slab,36.09,40.78,5.50,5.78,31.963,49.532);
 engine.add('new-sun-arcade-second-floor',slab,frame,PALETTE.arcadeSlab,[24,ID,0,0]);
 const backing=new Geo.Geometry(),glass=new Geo.Geometry(),mullions=new Geo.Geometry(),mid=28.713,hw=.91;
 for(const s of[-12.85,-9.25,-5.65,5.65,9.25,12.85]){
  const vc=mid+s;addCubeBox(backing,41.10,41.28,-2.28,.20,vc-hw,vc+hw);addCubeBox(glass,41.31,41.36,-2.24,.16,vc-hw+.05,vc+hw-.05);
  addCubeBox(mullions,41.35,41.42,-2.28,-2.20,vc-hw,vc+hw);addCubeBox(mullions,41.35,41.42,.12,.20,vc-hw,vc+hw);addCubeBox(mullions,41.35,41.42,-.86,-.78,vc-hw,vc+hw);
  for(const dv of[-hw,0,hw])addCubeBox(mullions,41.35,41.42,-2.28,.20,vc+dv-.035,vc+dv+.035);
 }
 engine.add('new-sun-undercroft-backing',backing,frame,'#2b3435',[24,ID,0,0]);engine.add('new-sun-undercroft-glass',glass,frame,'#3e5256',[29,ID,0,0]);engine.add('new-sun-undercroft-mullions',mullions,frame,'#4f443b',[29,ID,0,0]);
 const wStone=new Geo.Geometry();addCubeBox(wStone,19.92,20.22,15.10,15.32,7.80,49.60);addCubeBox(wStone,-0.16,20.16,17.16,17.44,-0.16,59.10);
 for(let i=0;i<=11;i++){const vc=7.894+((49.532-7.894)*i)/11;addCubeBox(wStone,19.90,20.18,15.32,17.18,vc-.22,vc+.22);}
 engine.add('new-sun-west-clerestory-stone',wStone,frame,'#e0e2da',[24,ID,0,0]);
 const terrain=engine.terrain||Y.CampusTerrain,ready=!!terrain?.ready,datum=ready?terrain.objectHeight(ID,frame[12],frame[14]):0;
 const pt=(u,v,off)=>{const [x,z]=world([u,v]);return [u,(ready?terrain.height(x,z)-datum:0)+off,v];};
 const apronG=new Geo.Geometry();
 for(const s of [{u0:-1.600,u1:0.000,v0:-1.600,v1:60.540,kW:1,kE:0,kN:1,kS:1},{u0:0.000,u1:3.327,v0:-1.600,v1:0.000,kW:0,kE:0,kN:1,kS:0},{u0:3.327,u1:4.927,v0:-8.352,v1:-1.600,kW:1,kE:0,kN:1,kS:0},{u0:3.327,u1:4.927,v0:-1.600,v1:0.000,kW:0,kE:0,kN:0,kS:0},{u0:4.927,u1:61.260,v0:-8.352,v1:-6.752,kW:0,kE:0,kN:1,kS:0},{u0:0.000,u1:8.758,v0:58.940,v1:60.540,kW:0,kE:0,kN:0,kS:1},{u0:8.758,u1:10.358,v0:58.940,v1:60.540,kW:0,kE:0,kN:0,kS:0},{u0:8.758,u1:10.358,v0:60.540,v1:65.349,kW:1,kE:0,kN:0,kS:1},{u0:10.358,u1:61.260,v0:63.749,v1:65.349,kW:0,kE:1,kN:0,kS:1}]){
  const du=s.u1-s.u0,dv=s.v1-s.v0,nu=Math.max(1,Math.ceil(du/2.4)),nv=Math.max(1,Math.ceil(dv/2.4)),curb=.14;
  const offAt=(u,v)=>{const ed=Math.min(s.kW?u-s.u0:9,s.kE?s.u1-u:9,s.kN?v-s.v0:9,s.kS?s.v1-v:9);return ed<curb?-.04+.12*(ed/curb):.08;};
  const us=[],vs=[];for(let i=0;i<=nu;i++)us.push(s.u0+du*i/nu);if(s.kW&&du>curb*2)us.push(s.u0+curb);if(s.kE&&du>curb*2)us.push(s.u1-curb);
  for(let j=0;j<=nv;j++)vs.push(s.v0+dv*j/nv);if(s.kN&&dv>curb*2)vs.push(s.v0+curb);if(s.kS&&dv>curb*2)vs.push(s.v1-curb);
  const uniq=a=>[...new Set(a.map(x=>Math.round(x*1e4)/1e4))].sort((x,y)=>x-y),U=uniq(us),V=uniq(vs);
  for(let i=0;i+1<U.length;i++)for(let j=0;j+1<V.length;j++){const a=U[i],b=U[i+1],c=V[j],d=V[j+1];apronG.quad(pt(a,d,offAt(a,d)),pt(b,d,offAt(b,d)),pt(b,c,offAt(b,c)),pt(a,c,offAt(a,c)));}
 }
 engine.add('new-sun-perimeter-apron',apronG,frame,PALETTE.apron,[7,ID,0,0]);
}
Y.NewSunPolish={handles,fit,emit,fitTrees,clearedTreeIds,crowdedTreeIds};
})();

// 4. CampusWallUpgrade
(()=>{
const copingHeights={rubble:3.21,masonry:3.25};
const heights={rubbleBodyTop:3.05,rubbleCapY:3.12,masonryBodyTop:3.00,masonryBandY:3.04,masonryCapY:3.19,pilasterTop:3.24,fencePostTop:2.95,fenceTopRail:2.86,fenceBotRail:0.68,fencePlinthTop:0.62};
const fenceHeight=2.79,offsets={rowlock:0.13,moulding:0.90},yannanScale=2.45/1.80;
const rubbleKey=/^perimeter335-rubble-\d-([0-3])$/,northRailKey=/^north336-rail-(panel|post)$/;
const eastLine=(x,z)=>z>=-344&&z<=-18&&Math.abs(x-(z<-101.108?438.967+(z+101.108)*12.623/240.892:438.967+(z+101.108)*4.9718/81.108))<0.45;
const handles=key=>key==='box'||key==='perimeter336-east-tile-coping'||key==='perimeter-east-rowlock'||key==='perimeter-south-cap-moulding'||rubbleKey.test(key)||northRailKey.test(key);
function scaleMeshY(g,remap){
 const v=new Float32Array(g.v);
 for(let k=0;k<v.length;k+=8){const [y,sy]=remap(v[k+1]);v[k+1]=y;if(sy!==1){const ny=v[k+4]/sy,n=Math.hypot(v[k+3],ny,v[k+5]);if(n>0){v[k+3]/=n;v[k+4]=ny/n;v[k+5]/=n;}}}
 return {v,detailWidth:g.detailWidth||0};
}
function scaleYannanVertices(v,baseAt){
 let changed=false;
 for(let k=0;k<v.length;k+=24){
  const tri=[0,8,16];let lifted=false;
  for(const o of tri){const base=baseAt?baseAt(v[k+o],v[k+o+2]):0,ly=v[k+o+1]-base;if(ly>0.001){v[k+o+1]=base+ly*yannanScale;lifted=true;}}
  if(lifted){
   changed=true;
   const ux=v[k+8]-v[k],uy=v[k+9]-v[k+1],uz=v[k+10]-v[k+2],vx=v[k+16]-v[k],vy=v[k+17]-v[k+1],vz=v[k+18]-v[k+2];
   const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,nl=Math.hypot(nx,ny,nz);
   if(nl>1e-9){const s=(v[k+3]*(nx/nl)+v[k+4]*(ny/nl)+v[k+5]*(nz/nl))<0?-1:1;for(const o of tri){v[k+o+3]=s*nx/nl;v[k+o+4]=s*ny/nl;v[k+o+5]=s*nz/nl;}}
  }
 }
 return changed;
}
function fitBoxes(rows,spatial,geometry){
 let out=null,bounds=null;
 for(let i=0;i<rows.length;i+=28){
  if(rows[i+21]!==0)continue;const x=rows[i+12],y=rows[i+13],z=rows[i+14],h=rows[i+5],mat=rows[i+20];if(y<-100)continue;
  const w=Math.hypot(rows[i],rows[i+2]),depth=Math.hypot(rows[i+8],rows[i+10]);let ny=y,nh=h,dScale=1,changed=false;
  if(mat===10&&near(y,1.275)&&near(h,2.49)&&near(depth,.42)){ny=1.54;nh=3.02;changed=true;}
  else if(mat===10&&near(y,2.59)&&near(h,.14)&&near(depth,.55)){ny=3.12;changed=true;}
  else if(z>740&&x>=-304&&x<=152&&mat===24&&near(y,1.37)&&near(h,2.14)&&near(depth,.40)){ny=1.65;nh=2.70;changed=true;}
  else if(z>740&&x>=-304&&x<=152&&mat===18&&near(y,2.49)&&near(h,.20)&&near(depth,.43)){ny=3.04;changed=true;}
  else if(z>740&&x>=-304&&x<=152&&mat===10&&near(y,2.63)&&near(h,.08)&&near(depth,.52)){ny=3.19;changed=true;}
  else if(mat===10&&near(y,.21)&&near(h,.42)&&near(depth,.26)){ny=0.28;nh=0.56;changed=true;}
  else if(eastLine(x,z)){
   if(mat===27&&near(y,.335)&&near(h,.77)&&near(depth,.454)){ny=0.40;nh=0.90;changed=true;}
   else if(mat===27&&near(y,1.27)&&near(h,2.62)&&near(depth,.49)){ny=1.48;nh=3.04;changed=true;}
   else if(mat===29&&near(y,1.555)&&near(h,1.73)&&near(depth,.075)){ny=1.76;nh=2.16;changed=true;}
  }else if(mat===10&&near(h,.26)&&near(depth,.34)&&near(y,.29)){ny=0.31;nh=0.62;dScale=0.40/0.34;changed=true;}
  else if(mat===29&&near(h,2.34)&&near(w,.09)&&near(depth,.09)&&near(y,1.33)){ny=1.555;nh=2.79;changed=true;}
  else if(mat===29&&near(h,.065)&&near(depth,.065)&&(near(y,.48)||near(y,2.41))){ny=near(y,.48)?0.68:2.86;changed=true;}
  else if(mat===29&&near(h,1.94)&&near(w,.035)&&near(depth,.035)&&near(y,1.45)){ny=1.77;nh=2.18;changed=true;}
  if(changed){
   out??=rows.slice();out[i+13]=ny;out[i+5]=nh;if(dScale!==1){out[i+8]*=dScale;out[i+9]*=dScale;out[i+10]*=dScale;}
   bounds??=spatial.slice();bounds.set(Y.Visibility.prepare(out.subarray(i,i+28),geometry),i/28*5);
  }
 }
 return out?{data:out,geometry,spatial:bounds||spatial,count:out.length/28}:null;
}
function fit(key,rows,spatial,geometry){
 if(!handles(key))return null;
 if(key==='box')return fitBoxes(rows,spatial,geometry);
 if(rubbleKey.test(key)){const s=3.05/2.52;return rebuild(rows.slice(),scaleMeshY(geometry,y=>[-0.16+(y+0.16)*s,s]));}
 if(key==='perimeter-south-cap-moulding')return rebuild(rows.slice(),scaleMeshY(geometry,y=>[y+0.56,1]));
 const rail=northRailKey.exec(key);
 if(rail)return rebuild(rows.slice(),rail[1]==='panel'?scaleMeshY(geometry,y=>{const s=(2.66-0.38)/(2.22-0.2375);return [0.38+(y-0.2375)*s,s];}):scaleMeshY(geometry,y=>{if(y<=0.001)return [-0.16,1];const s=(2.76-0.40)/(2.32-0.26);return [0.40+(y-0.26)*s,s];}));
 if(key==='perimeter336-east-tile-coping')return rebuild(rows.slice(),scaleMeshY(geometry,y=>{const s=(2.69-0.79)/(2.2515-0.665);return [0.79+(y-0.665)*s,s];}));
 if(key==='perimeter-east-rowlock')return rebuild(rows.slice(),scaleMeshY(geometry,y=>[y+offsets.rowlock,1]));
 return null;
}
function clipPoly2(poly,nx,ny,limit){
 const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],c=poly[(i+1)%poly.length],da=a[0]*nx+a[1]*ny-limit,dc=c[0]*nx+c[1]*ny-limit;if(da<=0)out.push(a);if((da<0)!==(dc<0)){const t=da/(da-dc);out.push([a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t]);}}
 return out;
}
function tigerStonePanels(){
 let seed=4165;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const meshes=Array.from({length:4},()=>new Geo.Geometry()),sites=[],W=1.0,loY=0.36,H=1.98;
 for(let r=0;r<7;r++)for(let c=0;c<5;c++)sites.push([(c+0.5+(rand()-0.5)*0.68)*W/5,(r+0.5+(rand()-0.5)*0.68)*H/7]);
 for(const side of[-1,1])for(let i=0;i<sites.length;i++){
  const center=sites[i];let shape=[[0.008,0.012],[W-0.008,0.012],[W-0.008,H-0.012],[0.008,H-0.012]];
  for(let j=0;j<sites.length;j++){if(i===j)continue;const p=sites[j],nx=p[0]-center[0],ny=p[1]-center[1];if(Math.hypot(nx,ny)>0.65)continue;shape=clipPoly2(shape,nx,ny,(p[0]*p[0]+p[1]*p[1]-center[0]*center[0]-center[1]*center[1])/2-0.011*Math.hypot(nx,ny));if(shape.length<3)break;}
  if(shape.length<3)continue;
  const cx=shape.reduce((s,p)=>s+p[0],0)/shape.length,cy=shape.reduce((s,p)=>s+p[1],0)/shape.length,rim=[];
  for(let j=0;j<shape.length;j++){const a=shape[j],c=shape[(j+1)%shape.length],t=0.07+rand()*0.11;rim.push([a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t]);const mx=(a[0]+c[0])/2,my=(a[1]+c[1])/2;rim.push([mx+(cx-mx)*0.04,my+(cy-my)*0.04]);}
  const g=meshes[Math.floor(rand()*4)],crown=[cx-0.5,loY+cy,side*(0.246+rand()*0.016)/0.40],pts=rim.map(p=>[p[0]-0.5,loY+p[1],side*0.232/0.40]);
  for(let j=0;j<pts.length;j++){const k=(j+1)%pts.length;g.tri(crown,...(side>0?[pts[j],pts[k]]:[pts[k],pts[j]]));}
 }
 for(const g of meshes)for(let i=5;i<g.v.length;i+=8){const nx=g.v[i-2],ny=g.v[i-1],nz=g.v[i]*0.40,l=Math.hypot(nx,ny,nz)||1;g.v[i-2]=nx/l;g.v[i-1]=ny/l;g.v[i]=nz/l;}
 return meshes;
}
function tileCapUnit(){
 const g=new Geo.Geometry(),S=1/0.40,half=0.34*S,base=2.48,rise=0.22;
 for(const side of[-1,1]){
  const z=side*half,slope=[[-0.5,base,z],[0.5,base,z],[0.5,base+rise,0],[-0.5,base+rise,0]];g.quad(...(side>0?slope:slope.slice().reverse()));
  for(let j=0;j<7;j++){const cx=-0.5+(j+0.5)/7;for(let k=0;k<6;k++){const a=k*Math.PI/6,c=(k+1)*Math.PI/6,pt=(ang,t)=>[cx+0.028*Math.cos(ang),base+rise*(1-t)+0.036*Math.sin(ang),side*(half*t+0.008*S)];const p=pt(a,0),q=pt(c,0),s=pt(c,1),t=pt(a,1);if(side>0)g.quad(q,s,t,p);else g.quad(p,t,s,q);}}
 }
 g.quad([-0.5,base,-half],[0.5,base,-half],[0.5,base,half],[-0.5,base,half]);
 const rW=0.045*S,rLo=base+rise-0.01,rHi=base+rise+0.055;g.quad([-0.5,rHi,-rW],[0.5,rHi,-rW],[0.5,rHi,rW],[-0.5,rHi,rW]);
 for(const side of[-1,1]){const q=[[-0.5,rLo,side*rW],[0.5,rLo,side*rW],[0.5,rHi,side*rW],[-0.5,rHi,side*rW]];g.quad(...(side>0?q:q.slice().reverse()));}
 for(let i=5;i<g.v.length;i+=8){const nx=g.v[i-2],ny=g.v[i-1],nz=g.v[i]*0.40,l=Math.hypot(nx,ny,nz)||1;g.v[i-2]=nx/l;g.v[i-1]=ny/l;g.v[i]=nz/l;}
 return g;
}
function addPilaster(engine,key,cube,x,z,yaw,hTop,w=0.56,d=0.58,bodyCol='#8e8c81',capCol='#aba89c',mat=18){
 engine.add(key,cube,M.transform([x,0.12,z],[w+0.08,0.56,d+0.08],yaw),'#96998f',[10,0,0,0]);
 engine.add(key,cube,M.transform([x,(hTop-0.12+0.36)/2,z],[w,hTop-0.48,d],yaw),bodyCol,[mat,0,0,0]);
 engine.add(key,cube,M.transform([x,hTop-0.06,z],[w+0.10,0.12,d+0.10],yaw),capCol,[10,0,0,0]);
}
function emitChain(engine,pts,opts){
 const {maxStep=2.2,pilasterPitch=6.0,skipStartPilaster=false,skipEndPilaster=false,prefix,cube,spec,pilasterKey,pilasterTop,pilasterW,pilasterD,pilasterMat,pilasterCol}=opts;
 for(let i=1;i<pts.length;i++){
  const p=pts[i-1],q=pts[i],dist=Math.hypot(q[0]-p[0],q[1]-p[1]);if(dist<0.05)continue;
  const yaw=Math.atan2(-(q[1]-p[1]),q[0]-p[0]),n=Math.max(1,Math.ceil(dist/maxStep));
  for(let k=0;k<n;k++){
   const a=[p[0]+(q[0]-p[0])*k/n,p[1]+(q[1]-p[1])*k/n],b=[p[0]+(q[0]-p[0])*(k+1)/n,p[1]+(q[1]-p[1])*(k+1)/n],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
   if(len>=0.05){const ay=Math.atan2(-(b[1]-a[1]),b[0]-a[0]),mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;for(const part of spec)engine.add(prefix+part.sub,part.geo||cube,M.transform([mx,part.y,mz],[len,part.sy??1,part.sz??1],ay),part.col,[part.mat,0,0,0]);}
  }
  if(pilasterKey&&pilasterPitch>0){
   const m=Math.max(1,Math.round(dist/pilasterPitch));
   for(let j=0;j<=m;j++){if((j===0&&(i>1||skipStartPilaster))||(j===m&&i===pts.length-1&&skipEndPilaster))continue;const t=j/m;addPilaster(engine,pilasterKey,cube,p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,yaw,pilasterTop,pilasterW,pilasterD,pilasterCol,'#aba89c',pilasterMat||18);}
  }
 }
}
function emit(engine){
 const cube=box(),prefix='perimeter335-jingyuan-',tiger=tigerStonePanels(),cap=tileCapUnit(),stoneCols=['#a6a290','#95988c','#b4ac97','#8b8f84'];
 const wallSpec=[{sub:'plinth',y:0.05,sy:0.60,sz:0.56,col:'#98998f',mat:10},{sub:'core',y:1.35,sy:2.00,sz:0.46,col:'#9e9c90',mat:18},...tiger.map((geo,i)=>({sub:'stone-'+i,geo,y:0,sy:1,sz:1,col:stoneCols[i],mat:21})),{sub:'cornice',y:2.42,sy:0.14,sz:0.58,col:'#aba89c',mat:10},{sub:'tilecap',geo:cap,y:0,sy:1,sz:1,col:'#636b65',mat:19}];
 for(const seg of [
  {pts:[[-202.262,109.813],[-202.065,119.073],[-201.92,125.02]],skipStart:false,skipEnd:true,pitch:5.0},
  {pts:[[-201.86,129.52],[-201.664,137.905],[-201.485,146.421],[-201.143,162.632],[-200.964,171.248],[-203.16,171.25],[-203.03,177.66]],skipStart:true,skipEnd:false,pitch:5.2},
  {pts:[[-202.90,183.86],[-202.76,190.18],[-200.562,190.180],[-200.374,199.229],[-200.067,213.741],[-199.853,223.901],[-200.52,223.901],[-200.52,229.62]],skipStart:false,skipEnd:false,pitch:5.2},
  {pts:[[-200.40,234.52],[-200.40,242.344],[-199.461,242.344],[-199.290,250.782]],skipStart:false,skipEnd:false,pitch:5.2},
  {pts:[[-127.081,107.981],[-126.910,117.241],[-126.76,124.67]],skipStart:false,skipEnd:true,pitch:4.8},
  {pts:[[-126.70,128.13],[-126.551,135.562],[-126.389,144.756],[-126.150,159.723],[-125.996,170.394],[-125.87,176.87]],skipStart:true,skipEnd:true,pitch:5.2},
  {pts:[[-125.80,180.93],[-125.663,188.192],[-125.518,198.763],[-125.185,214.530],[-124.980,224.090],[-124.95,229.87]],skipStart:true,skipEnd:true,pitch:5.2},
  {pts:[[-124.93,233.95],[-124.903,239.668],[-124.707,248.895]],skipStart:true,skipEnd:false,pitch:5.0}
 ])emitChain(engine,seg.pts,{maxStep:2.2,pilasterPitch:seg.pitch,skipStartPilaster:seg.skipStart,skipEndPilaster:seg.skipEnd,prefix,cube,spec:wallSpec,pilasterKey:prefix+'pilaster',pilasterTop:2.76,pilasterW:0.56,pilasterD:0.60,pilasterCol:'#939387',pilasterMat:18});
 if(Y.CAMPUS&&Y.Fences35){
  const runs=Y.Fences35.plan(Y.CAMPUS),upPref='perimeter335-upgrade-',chainRuns=arr=>{const out=[];for(const r of arr){const c=out[out.length-1],l=c?.[c.length-1];if(l&&Math.hypot(l[0]-r.a[0],l[1]-r.a[1])<0.05)c.push(r.c);else out.push([r.a,r.c]);}return out;};
  for(const pts of chainRuns(runs.filter(r=>r.campus&&r.style==='rubble'))){let acc=0,next=4.8;for(let i=1;i<pts.length;i++){const p=pts[i-1],q=pts[i],d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(d<0.01)continue;const yaw=Math.atan2(-(q[1]-p[1]),q[0]-p[0]);while(acc+d>=next){const t=(next-acc)/d;addPilaster(engine,upPref+'rubble-pilaster',cube,p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,yaw,heights.rubbleCapY+0.12,0.56,0.62,'#939589','#aba698',10);next+=9.6;}acc+=d;}}
  for(const [px,pz,yaw] of [[-461.54,-135.76,1.53],[-461.85,-152.20,1.53],[-461.40,-128.71,1.53],[-461.90,-154.55,1.53]])addPilaster(engine,upPref+'westgate-pier',cube,px,pz,yaw,heights.rubbleCapY+0.20,0.74,0.74,'#a8a596','#bab5a4',10);
  const rubCoping=Y.PerimeterMasonryDetails?.coping()||cube,a=[-457.901,33.777+4.9],c=[-453.30,38.21],len=Math.hypot(c[0]-a[0],c[1]-a[1]),n=Math.max(1,Math.ceil(len/2.2)),dx=c[0]-a[0],dz=c[1]-a[1],yaw=Math.atan2(-dz,dx);
  for(let j=0;j<n;j++){const mx=a[0]+dx*(j+.5)/n,mz=a[1]+dz*(j+.5)/n,w=len/n;engine.add(upPref+'westside-seal',cube,M.transform([mx,1.54,mz],[w,3.02,0.42],yaw),'#a09d90',[10,0,0,0]);engine.add(upPref+'westside-seal',cube,M.transform([mx,3.12,mz],[w,0.14,0.55],yaw),'#b4a38e',[10,0,0,0]);engine.add('site-wall-coping',rubCoping,M.transform([mx,copingHeights.rubble,mz],[Math.max(0.02,w-0.012),0.036,0.565],yaw),'#a6a195',[21,0,0,0]);}
  addPilaster(engine,upPref+'rubble-pilaster',cube,a[0],a[1],yaw,heights.rubbleCapY+0.12,0.58,0.62,'#939589','#aba698',10);
  const isQiu=(x,z)=>x>468&&z>440&&z<466;
  for(const pts of chainRuns(runs.filter(r=>r.campus&&!r.style&&!r.mesh&&!(r.a[0]<-300&&r.c[0]<-300&&r.a[1]>620)))){let acc=0,next=7.2;for(let i=1;i<pts.length;i++){const p=pts[i-1],q=pts[i],d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(d<0.01)continue;const yaw=Math.atan2(-(q[1]-p[1]),q[0]-p[0]);if(i===1&&!isQiu(p[0],p[1]))addPilaster(engine,upPref+'iron-pier',cube,p[0],p[1],yaw,heights.fencePostTop+0.09,0.44,0.48,'#85877e','#aba89b',27);while(acc+d>=next){const t=(next-acc)/d,px=p[0]+(q[0]-p[0])*t,pz=p[1]+(q[1]-p[1])*t;if(!isQiu(px,pz))addPilaster(engine,upPref+'iron-pier',cube,px,pz,yaw,heights.fencePostTop+0.09,0.44,0.48,'#85877e','#aba89b',27);next+=9.6;}acc+=d;if(i===pts.length-1&&!isQiu(q[0],q[1]))addPilaster(engine,upPref+'iron-pier',cube,q[0],q[1],yaw,heights.fencePostTop+0.09,0.44,0.48,'#85877e','#aba89b',27);}}
  addPilaster(engine,upPref+'iron-pier',cube,476.36,572.78,1.52,heights.fencePostTop+0.12,0.50,0.50,'#85877e','#aba89b',27);
 }
 if(Y.CAMPUS&&Y.Footprints){
  const roads=Y.CAMPUS.features.filter(f=>f.properties?.kind==='road'&&f.geometry?.type==='LineString'),F=Y.Footprints;
  const spec=[{sub:'plinth',y:0.06,sy:0.56,sz:0.50,col:'#94968c',mat:10},{sub:'body',y:1.42,sy:2.18,sz:0.38,col:'#8e9087',mat:27},{sub:'cap',y:2.56,sy:0.12,sz:0.48,col:'#a9a699',mat:10}];
  const emitCompound=(pref,polys)=>{
   for(const poly of polys)for(let i=1;i<poly.length;i++){
    const a=poly[i-1],c=poly[i],dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz);if(len<2)continue;
    const n=Math.max(1,Math.ceil(len/1.5)),clear=[];let runStart=null;
    for(let k=0;k<n;k++){const t0=k/n,t1=(k+1)/n,q=[a[0]+dx*(t0+t1)/2,a[1]+dz*(t0+t1)/2],blocked=roads.some(r=>{const mD=Math.max(1.8,(r.properties.width||3)/2)+1.1,cr=r.geometry.coordinates;for(let j=1;j<cr.length;j++)if(F.distSegment(q,cr[j-1],cr[j])<mD)return true;return false;});if(!blocked){if(runStart===null)runStart=t0;}else if(runStart!==null){if((t0-runStart)*len>=2.0)clear.push([[a[0]+dx*runStart,a[1]+dz*runStart],[a[0]+dx*t0,a[1]+dz*t0]]);runStart=null;}}
    if(runStart!==null&&(1-runStart)*len>=2.0)clear.push([[a[0]+dx*runStart,a[1]+dz*runStart],c]);
    for(const seg of clear)emitChain(engine,seg,{maxStep:2.2,pilasterPitch:8.0,prefix:pref,cube,spec,pilasterKey:pref+'pier',pilasterTop:2.68,pilasterW:0.48,pilasterD:0.52,pilasterCol:'#888b82',pilasterMat:27});
   }
  };
  emitCompound('perimeter335-enclave-',[[[-494,-416],[-810,-416],[-918,-312],[-1102,-256],[-1196,-138]],[[-1196,-136],[-1190,-38],[-1095,8],[-930,62],[-494,68]],[[-494,-416],[-494,-24]]]);
  emitCompound('perimeter335-ne-',[[[170,-691],[402,-691],[407,-522],[438,-433]]]);
 }
}
Y.CampusWallUpgrade={copingHeights,heights,fenceHeight,offsets,yannanScale,scaleYannanVertices,handles,fit,emit};
})();

// 5. CampusBaseEntrancePolish
(()=>{
const SLOPED_SKIRT_PIDS=[113,292,25,110,115,154,387,15,388,295,192,338,406,291,139,402,403];
const APRON_PIDS=[89,249,44,2,137,138,1338],PLINTH_CAP_PIDS=new Set([8,15,17,25,45,46,100,101,120]),GENERIC_ENTRY_PIDS=[261,882];
const PLINTH_KEY_RE=/v30-plinth-(8|15|17|25|45|46|100|101|120)(?:-|$)/;
const SCIENCE3_ENTRY={center:[408.5635,172.442],u:[-0.044309183925647574,-0.9990178658161439],n:[0.9990178658161439,-0.044309183925647574]};
const recordedPlinthEdges=new Map();
const handles=key=>typeof key==='string'&&PLINTH_KEY_RE.test(key);
function extractPlinthSegments(geometry,rowMatrix){
 const v=geometry?.v;if(!v||v.length<48)return [];const out=[];
 for(let i=0;i+47<v.length;i+=48){
  let minY=Infinity,maxY=-Infinity;const pts=[];
  for(let k=0;k<6;k++){const off=i+k*8,x=v[off],y=v[off+1],z=v[off+2];if(y<minY)minY=y;if(y>maxY)maxY=y;if(!pts.some(p=>Math.hypot(p[0]-x,p[1]-z)<1e-4))pts.push([x,z]);}
  if(pts.length!==2||maxY-minY<0.05)continue;
  let nx=v[i+3],nz=v[i+5];
  if(rowMatrix){
   const tx=p=>[rowMatrix[0]*p[0]+rowMatrix[8]*p[1]+rowMatrix[12],rowMatrix[2]*p[0]+rowMatrix[10]*p[1]+rowMatrix[14]];
   const p0=tx(pts[0]),p1=tx(pts[1]),rnx=rowMatrix[0]*nx+rowMatrix[8]*nz,rnz=rowMatrix[2]*nx+rowMatrix[10]*nz,nl=Math.hypot(rnx,rnz)||1,len=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]);
   if(len>0.05)out.push({a:p0,b:p1,len,nx:rnx/nl,nz:rnz/nl});
  }else{const nl=Math.hypot(nx,nz)||1,len=Math.hypot(pts[1][0]-pts[0][0],pts[1][1]-pts[0][1]);if(len>0.05)out.push({a:pts[0],b:pts[1],len,nx:nx/nl,nz:nz/nl});}
 }
 return out;
}
function fit(key,rows,spatial,geometry){
 if(!handles(key))return null;const match=PLINTH_KEY_RE.exec(key);if(!match||!geometry?.v||!rows?.length)return null;
 const pid=Number(match[1]),segs=extractPlinthSegments(geometry,rows.length>=16?rows.subarray(0,16):null);
 if(segs.length){let list=recordedPlinthEdges.get(pid);if(!list){list=[];recordedPlinthEdges.set(pid,list);}for(const s of segs)list.push(s);}
 return null;
}
function addOrientedTri(g,a,b,c,ref){const ab=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],ac=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],cr=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];if(Math.hypot(cr[0],cr[1],cr[2])<1e-10)return;if(cr[0]*ref[0]+cr[1]*ref[1]+cr[2]*ref[2]<0)g.tri(a,c,b);else g.tri(a,b,c);}
const addOrientedQuad=(g,a,b,c,d,ref)=>{addOrientedTri(g,a,b,c,ref);addOrientedTri(g,a,c,d,ref);};
function isInsideOtherBuilding(bldgs,selfPid,x,z){
 for(const f of bldgs){
  const p=f.properties;if(p.pickId===selfPid)continue;
  const bb=p.bounds;if(bb&&(x<bb[0]-0.2||x>bb[2]+0.2||z<bb[1]-0.2||z>bb[3]+0.2))continue;
  if(Y.Footprints.inside([x,z],f.geometry))return true;
  for(const pg of Y.Footprints.polygons(f.geometry))for(const r of pg)for(let i=1;i<r.length;i++)if(Y.Footprints.distSegment([x,z],r[i-1],r[i])<0.22)return true;
 }
 return false;
}
function resolveScienceLinkGeom(fallbackGeom){
 const raw=Y.SCIENCE_LINK35?.geometry||fallbackGeom;if(!raw||!Y.Footprints)return fallbackGeom;
 const kept=Y.Footprints.polygons(raw).filter(p=>!p[0].every(q=>q[0]>390&&q[1]>300));return kept.length?{type:'MultiPolygon',coordinates:kept}:raw;
}
function emit(engine){
 if(!engine||!Geo?.box||!M?.transform||!Y.Footprints||!Y.CAMPUS?.features)return;
 const terrain=engine.terrain||(Y.CampusTerrain?.ready?Y.CampusTerrain:null),tH=(x,z)=>terrain?terrain.height(x,z):0,oH=(pid,x,z)=>terrain?terrain.objectHeight(pid,x,z):0;
 const byPid=new Map(),bldgs=[],cube=box();
 for(const f of Y.CAMPUS.features){const p=f.properties,g=f.geometry;if(p?.kind==='building'&&!p.supersededBy43){if(p.pickId!==undefined)byPid.set(p.pickId,f);if(g?.type==='Polygon'||g?.type==='MultiPolygon')bldgs.push(f);}}
 for(const pid of SLOPED_SKIRT_PIDS){
  const f=byPid.get(pid);if(!f?.geometry)continue;
  const datum=oH(pid,f.properties.centre[0],f.properties.centre[1]),geom=pid===25?resolveScienceLinkGeom(f.geometry):f.geometry;
  for(const pg of Y.Footprints.polygons(geom))for(let ri=0;ri<pg.length;ri++)for(const e of ringEdges(pg[ri],ri>0)){
   if(pid===25&&Math.max(e.a[1],e.b[1])>265&&Math.max(e.a[0],e.b[0])>390)continue;
   const sub=Math.max(1,Math.ceil(e.len/5.0));
   for(let k=0;k<sub;k++){
    const t0=k/sub,t1=(k+1)/sub,ax=e.a[0]+(e.b[0]-e.a[0])*t0,az=e.a[1]+(e.b[1]-e.a[1])*t0,bx=e.a[0]+(e.b[0]-e.a[0])*t1,bz=e.a[1]+(e.b[1]-e.a[1])*t1,mx=(ax+bx)*0.5,mz=(az+bz)*0.5;
    if(pid===25&&(mz<200||(Math.abs(mz-214.8)<0.8&&e.len>20)||isInsideOtherBuilding(bldgs,25,mx,mz)))continue;
    const minH=Math.min(tH(ax+e.nx*0.12,az+e.nz*0.12),tH(mx+e.nx*0.12,mz+e.nz*0.12),tH(bx+e.nx*0.12,bz+e.nz*0.12),tH(ax-e.nx*0.10,az-e.nz*0.10),tH(bx-e.nx*0.10,bz-e.nz*0.10));
    if(minH>=datum+0.03)continue;
    const topY=datum+0.045,botY=minH-0.225;
    engine.add('campus-base-foundation-skirt',cube,M.transform([mx-e.nx*0.10,(topY+botY)*0.5-datum,mz-e.nz*0.10],[Math.hypot(bx-ax,bz-az)+0.06,topY-botY,0.26],e.yaw),'#a2a39a',[21,pid,0,0]);
   }
  }
 }
 for(const pid of APRON_PIDS){
  const f=byPid.get(pid);if(!f?.geometry)continue;const polys=Y.Footprints.polygons(f.geometry);if(!polys.length)continue;
  const refX=f.properties.centre[0],refZ=f.properties.centre[1],refDatum=oH(pid,refX,refZ),apronGeo=new Geo.Geometry(),curbGeo=new Geo.Geometry(),lx=x=>x-refX,lz=z=>z-refZ;
  for(const pg of polys){
   const es=ringEdges(pg[0],false);if(es.length<3)continue;
   const miters=es.map((curr,i)=>{const prev=es[(i-1+es.length)%es.length],denom=1+prev.nx*curr.nx+prev.nz*curr.nz;if(denom<=0.28)return [curr.nx,curr.nz];let mx=(prev.nx+curr.nx)/denom,mz=(prev.nz+curr.nz)/denom,ml=Math.hypot(mx,mz);if(ml>2.2){mx*=2.2/ml;mz*=2.2/ml;}return [mx,mz];});
   for(let i=0;i<es.length;i++){
    const e=es[i];if((pid===1338&&(e.a[0]+e.b[0])*0.5>-306.5)||isInsideOtherBuilding(bldgs,pid,(e.a[0]+e.b[0])*0.5+e.nx*0.75,(e.a[1]+e.b[1])*0.5+e.nz*0.75))continue;
    const mA=miters[i],mB=miters[(i+1)%es.length],inA=[e.a[0]-mA[0]*0.15,e.a[1]-mA[1]*0.15],inB=[e.b[0]-mB[0]*0.15,e.b[1]-mB[1]*0.15],outA=[e.a[0]+mA[0]*1.4,e.a[1]+mA[1]*1.4],outB=[e.b[0]+mB[0]*1.4,e.b[1]+mB[1]*1.4],cOutA=[e.a[0]+mA[0]*1.54,e.a[1]+mA[1]*1.54],cOutB=[e.b[0]+mB[0]*1.54,e.b[1]+mB[1]*1.54];
    const sub=Math.max(1,Math.ceil(e.len/3.5)),lerp2=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t],pt=(p,y)=>[lx(p[0]),y,lz(p[1])];
    for(let k=0;k<sub;k++){
     const t0=k/sub,t1=(k+1)/sub,i0=lerp2(inA,inB,t0),i1=lerp2(inA,inB,t1),o0=lerp2(outA,outB,t0),o1=lerp2(outA,outB,t1),co0=lerp2(cOutA,cOutB,t0),co1=lerp2(cOutA,cOutB,t1);
     if(pid===1338&&Math.max(o0[0],o1[0],co0[0],co1[0])>-306.5)continue;
     const hi0=tH(i0[0],i0[1]),hi1=tH(i1[0],i1[1]),ho0=tH(o0[0],o0[1]),ho1=tH(o1[0],o1[1]),hco0=tH(co0[0],co0[1]),hco1=tH(co1[0],co1[1]);
     addOrientedQuad(apronGeo,pt(i0,hi0+0.055),pt(i1,hi1+0.055),pt(o1,ho1+0.055),pt(o0,ho0+0.055),[0,1,0]);
     addOrientedQuad(apronGeo,pt(o0,ho0+0.055),pt(o1,ho1+0.055),pt(o1,ho1-0.10),pt(o0,ho0-0.10),[e.nx,0,e.nz]);
     addOrientedQuad(curbGeo,pt(o0,ho0+0.135),pt(o1,ho1+0.135),pt(co1,hco1+0.135),pt(co0,hco0+0.135),[0,1,0]);
     addOrientedQuad(curbGeo,pt(co0,hco0+0.135),pt(co1,hco1+0.135),pt(co1,hco1-0.10),pt(co0,hco0-0.10),[e.nx,0,e.nz]);
     addOrientedQuad(curbGeo,pt(o0,ho0+0.055),pt(o1,ho1+0.055),pt(o1,ho1+0.135),pt(o0,ho0+0.135),[-e.nx,0,-e.nz]);
    }
   }
  }
  const m=M.transform([refX,-refDatum,refZ],[1,1,1],0);
  if(apronGeo.v.length)engine.add('campus-base-granite-apron-'+pid,apronGeo,m,'#b4b3a8',[21,pid,0,0]);
  if(curbGeo.v.length)engine.add('campus-base-granite-apron-curb-'+pid,curbGeo,m,'#a2a39a',[21,pid,0,0]);
 }
 const capGeo=new Geo.Geometry(),prof=[[-0.03,-0.05],[0.075,-0.05],[0.075,0.005],[0.015,0.05],[-0.03,0.05]];
 for(let i=0;i<prof.length;i++){const [z0,y0]=prof[i],[z1,y1]=prof[(i+1)%prof.length];addOrientedQuad(capGeo,[-0.5,y0,z0],[0.5,y0,z0],[0.5,y1,z1],[-0.5,y1,z1],[0,-(z1-z0),y1-y0]);}
 for(const x of [-0.5,0.5])for(let j=1;j+1<prof.length;j++)addOrientedTri(capGeo,[x,prof[0][1],prof[0][0]],[x,prof[j][1],prof[j][0]],[x,prof[j+1][1],prof[j+1][0]],[Math.sign(x),0,0]);
 for(const pid of PLINTH_CAP_PIDS){
  let segs=recordedPlinthEdges.get(pid);
  if(!segs){
   if(engine?.buckets){const bSegs=[];for(const [k,b] of engine.buckets){if(!handles(k))continue;const m=PLINTH_KEY_RE.exec(k);if(!m||Number(m[1])!==pid)continue;const rows=b.instances||b.data;bSegs.push(...extractPlinthSegments(b.geometry,rows?.length>=16?rows.slice(0,16):null));}if(bSegs.length)segs=bSegs;}
   if(!segs){
    const f=byPid.get(pid);segs=[];
    if(f?.geometry){
     if(pid===25&&Y.Architecture30?.clipGeometry){const g25=resolveScienceLinkGeom(f.geometry);for(const bb of [[-1000,-1000,1000,235],[-1000,235,1000,265],[-1000,265,390,1000]])for(const pg of Y.Footprints.polygons(Y.Architecture30.clipGeometry(g25,bb)))for(let ri=0;ri<pg.length;ri++)segs.push(...ringEdges(pg[ri],ri>0));}
     else if(pid===120){for(const sid of ['way/1086578215','way/1086578214','way/1086578216']){const sf=Y.CAMPUS?.features?.find(item=>item.properties?.id===sid);if(sf?.geometry)for(const pg of Y.Footprints.polygons(sf.geometry))for(let ri=0;ri<pg.length;ri++)segs.push(...ringEdges(pg[ri],ri>0));}}
     if(!segs.length)for(const pg of Y.Footprints.polygons(f.geometry))for(let ri=0;ri<pg.length;ri++)segs.push(...ringEdges(pg[ri],ri>0));
    }
   }
  }
  for(const s of segs){
   const mx=(s.a[0]+s.b[0])*0.5,mz=(s.a[1]+s.b[1])*0.5;
   if(pid===25&&((Math.abs(s.a[1]-235)<0.15&&Math.abs(s.b[1]-235)<0.15)||(Math.abs(s.a[1]-265)<0.15&&Math.abs(s.b[1]-265)<0.15)||mz<200||(Math.abs(mz-214.8)<0.6&&s.len>20)||(mx>368.5&&mz<252)))continue;
   if(pid===8){const dx=mx-SCIENCE3_ENTRY.center[0],dz=mz-SCIENCE3_ENTRY.center[1];if(Math.abs(dx*SCIENCE3_ENTRY.n[0]+dz*SCIENCE3_ENTRY.n[1])<0.5&&Math.abs(dx*SCIENCE3_ENTRY.u[0]+dz*SCIENCE3_ENTRY.u[1])<8.7)continue;}
   engine.add('campus-base-plinth-cap',capGeo,M.transform([mx,0.33,mz],[s.len+0.06,1,1],Math.atan2(s.nx,s.nz)),'#aba89e',[21,pid,0,0]);
  }
 }
 const roads=[];for(const f of Y.CAMPUS.features)if(f.properties?.kind==='road'&&f.geometry?.type==='LineString'){const pts=f.geometry.coordinates,hw=(f.properties.width||3)*0.5;for(let i=1;i<pts.length;i++)roads.push({a:pts[i-1],b:pts[i],hw});}
 const closestRoad=(x,z)=>{let bestD=Infinity,best=null;for(const s of roads){const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],l2=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-s.a[0])*dx+(z-s.a[1])*dz)/l2)),qx=s.a[0]+t*dx,qz=s.a[1]+t*dz,d=Math.hypot(x-qx,z-qz);if(d<bestD){bestD=d;best={d,hw:s.hw,qx,qz};}}return best;};
 const floorLayout=f=>{
  const p=f.properties,style=p.architecture?.style||'modern',roof=p.roofTreatment||'flat',h=p.height||7.5,fr=Y.ArchitectureAdapter?Y.ArchitectureAdapter.frame(f.geometry):{w:12,d:12},classic=['heritage','courtyard','redgallery','redvilla'].includes(style);
  const rise=['hip','gable'].includes(roof)?Math.min(classic?4.4:5.4,Math.max(1.1,Math.min(fr.w,fr.d)*0.17),h*0.29):roof==='barrel'?Math.min(5.0,h*0.28):0,body=h-rise,floors=Math.max(1,Math.min(24,p.floors||Math.round(body/(classic?4.2:3.6)))),fh=(body-0.55)/floors,wh=Math.min(classic?3.05:2.65,fh*0.63);
  return {body,win1Bot:floors>1?0.55+fh*1.52-wh*0.5:body};
 };
 const addPortal=(pid,mx,mz,nx,nz,len,doorW,win1Bot,body,keyPrefix)=>{
  const datum=oH(pid,mx,mz),yaw=Math.atan2(nx,nz),pt=(u,y,v)=>[mx+nz*u+nx*v,y,mz-nx*u+nz*v];
  const bx=(k,u,y,v,w,h,d,col,mat)=>engine.add(keyPrefix+k,cube,M.transform(pt(u,y,v),[w,h,d],yaw),col,[mat,pid,0,0]);
  const nr=closestRoad(mx,mz),roadD=nr?nr.d:10,roadHw=nr?nr.hw:1.5,canopyBot=Math.max(2.65,Math.min(3.22,Math.min(win1Bot-0.10,body-0.30)-0.11)),doorTop=canopyBot-0.08,doorH=doorTop-0.30,transomY=Math.min(doorTop-0.42,2.42);
  bx('portal',0,0.30+doorH*0.5,0.09,doorW+0.26,doorH+0.10,0.26,'#353e42',29);bx('door-glass',0,0.30+doorH*0.5,0.20,doorW-0.14,doorH-0.12,0.04,'#435e66',5);
  for(const sx of [-doorW*0.5+0.05,0,doorW*0.5-0.05])bx('door-frame',sx,0.30+doorH*0.5,0.21,0.075,doorH,0.08,'#475358',29);
  bx('door-frame',0,transomY,0.21,doorW,0.075,0.08,'#475358',29);bx('door-frame',0,doorTop-0.035,0.21,doorW+0.18,0.09,0.09,'#475358',29);
  for(const sx of [-0.14,0.14])bx('door-frame',sx,1.35,0.255,0.028,0.44,0.04,'#b2bbb7',29);
  const landingW=doorW+0.68;let clearRoadDist=Math.max(0,roadD-roadHw);
  for(const su of [-landingW*0.45,landingW*0.45]){const sp=pt(su,0,0),r=closestRoad(sp[0],sp[2]);if(r)clearRoadDist=Math.min(clearRoadDist,Math.max(0,r.d-r.hw));}
  const canopyProj=Math.min(1.45,Math.max(0.85,Math.min(len*0.25,clearRoadDist+0.25))),canopyCy=canopyBot+0.055;
  bx('canopy-glass',0,canopyCy,canopyProj*0.5+0.02,landingW-0.16,0.035,canopyProj-0.12,'#6b8b93',28);bx('canopy-frame',0,canopyCy,0.04,landingW,0.11,0.12,'#475358',29);bx('canopy-frame',0,canopyCy,canopyProj,landingW,0.11,0.09,'#475358',29);
  for(const sx of [-landingW*0.5+0.045,landingW*0.5-0.045])bx('canopy-frame',sx,canopyCy,canopyProj*0.5,0.09,0.11,canopyProj,'#475358',29);
  const avail=Math.max(0.51,Math.min(1.65,Math.max(0.55,clearRoadDist-0.35))-0.04),landingD=Math.min(0.95,avail*0.54),landingZ=landingD*0.5+0.04;
  let minTerr=Infinity;for(const su of [-landingW*0.5,0,landingW*0.5])for(const sv of [0.05,0.04+landingD]){const wp=pt(su,0,sv);minTerr=Math.min(minTerr,tH(wp[0],wp[2]));}
  const landingH=Math.max(0.24,0.30-((minTerr-0.14)-datum));bx('landing',0,0.30-landingH*0.5,landingZ,landingW,landingH,landingD,'#b4b4aa',21);
  const stepSpace=Math.max(0.22,avail-landingD),toeWorld=pt(0,0,0.04+landingD+stepSpace),terrToe=tH(toeWorld[0],toeWorld[2]),drop=(datum+0.30)-terrToe;
  const stepCount=Math.max(1,Math.min(drop<=0.04?1:Math.max(1,Math.min(4,Math.ceil(drop/0.16))),Math.floor(stepSpace/0.22)||1)),treadD=Math.min(0.34,stepSpace/stepCount);
  for(let k=0;k<stepCount;k++){
   const sz=landingD+0.04+(k+0.5)*treadD,sp=pt(0,0,sz),sTerr=tH(sp[0],sp[2]),stepTopLocal=Math.max(sTerr-datum+0.04,(drop<=0.04?datum+0.26:(datum+0.30)-drop*(k+1)/(stepCount+0.2))-datum),stepBotLocal=(Math.min(sTerr,terrToe)-0.16)-datum,sh=Math.max(0.14,stepTopLocal-stepBotLocal);
   bx('step',0,stepTopLocal-sh*0.5,sz,landingW,sh,treadD,'#aba99f',21);
  }
 };
 for(const pid of GENERIC_ENTRY_PIDS){
  const f=byPid.get(pid);if(!f?.geometry)continue;const cands=[];
  for(const pg of Y.Footprints.polygons(f.geometry))for(const e of ringEdges(pg[0],false)){if(e.len<4.0)continue;const nr=closestRoad(e.mx,e.mz);if(!nr)continue;const vx=nr.qx-e.mx,vz=nr.qz-e.mz,vl=Math.hypot(vx,vz)||1;cands.push({...e,roadD:nr.d,dot:(vx*e.nx+vz*e.nz)/vl,blocked:isInsideOtherBuilding(bldgs,pid,e.mx+e.nx*1.6,e.mz+e.nz*1.6)});}
  if(!cands.length)continue;const facing=cands.filter(c=>!c.blocked&&c.dot>0.25).sort((a,b)=>a.roadD-b.roadD),edge=facing[0]||cands.sort((a,b)=>a.roadD-b.roadD)[0],{body,win1Bot}=floorLayout(f);
  addPortal(pid,edge.mx,edge.mz,edge.nx,edge.nz,edge.len,edge.len>=12?2.40:edge.len>=7?2.10:1.70,win1Bot,body,'campus-base-entry-');
 }
 for(const target of [{pid:91,cx:347.7,cz:480.7,doorW:2.8},{pid:91,cx:304.0,cz:482.5,doorW:2.4},{pid:92,cx:279.54,cz:378.38,doorW:2.8},{pid:92,cx:327.61,cz:376.08,doorW:2.6}]){
  const f=byPid.get(target.pid);if(!f?.geometry)continue;let best=null,bestD=Infinity;
  for(const pg of Y.Footprints.polygons(f.geometry))for(const e of ringEdges(pg[0],false)){if(e.len<target.doorW+1.5)continue;const t=Math.max(.12,Math.min(.88,((target.cx-e.a[0])*e.ux+(target.cz-e.a[1])*e.uz)/e.len)),px=e.a[0]+e.ux*t*e.len,pz=e.a[1]+e.uz*t*e.len,d=Math.hypot(target.cx-px,target.cz-pz);if(d<bestD){bestD=d;best={px,pz,nx:e.nx,nz:e.nz,len:e.len};}}
  if(best&&bestD<4.0&&!isInsideOtherBuilding(bldgs,target.pid,best.px+best.nx*1.5,best.pz+best.nz*1.5)){const {body,win1Bot}=floorLayout(f);addPortal(target.pid,best.px,best.pz,best.nx,best.nz,best.len,target.doorW,win1Bot,body,'campus-base-path-entry-');}
 }
}
Y.CampusBaseEntrancePolish={handles,fit,emit};
})();

// 6. CampusRoofPolish
(()=>{
const FLAT_ROOF_SHADERS=new Map([['022-flat-roof-33','#989992'],['022-flat-roof-34A','#989992'],['022-flat-roof-34B-placeholder','#989992'],['031-east-service-cap','#9a9a92'],['040-southwest-three-caps-roof-cap','#96978f'],['173-flat-roof-centre','#96968f'],['resource-hotel338-flat-roof','#97968e']]);
const WARM_V30_FLAT_IDS=new Set([45,120]),DARK_V30_FLAT_IDS=new Set([17,101,853,855,860,861,862,863,864,865,867,868,873,874,875,877,879,880,882,883,884,885,886,887,888,889,890,892]);
const PAVILION_ROOF_RE=/^04[89]-(?:lower-annular|upper-pointed)-roof$/,PAVILION_RIB_RE=/^04[89]-(?:lower-annular|upper-pointed)-tile-ribs$/,PAVILION_HIP_RIB_RE=/^04[89]-(?:lower|upper)-hip-ribs-cyl8_1$/,PAVILION_HIP_CROWN_RE=/^04[89]-(?:lower|upper)-hip-ribs-crown$/;
const ROOFLIGHT_RE=/^(?:006-.*-rooflights|026-rooflight-.*|centennial-court-(?:glazing|lantern)|hall-court-roof)$/;
const NEUTRAL_CAP_RE=/^(?:003-.*-cap|004-.*-roof|007-.*-cap|042-flat-roof-.*|043-flat-roof-.*|044-source-roof-deck|045-source-roof-deck|046-source-roof|012-west-flat-roof-cap|012-east-shallow-roof)$/,V30_ROOF_RE=/^v30-roof-(?!ends-|cut-)/;
const handles=key=>!!key&&key!=='v30-flat-roof-1-west'&&(key==='box'||FLAT_ROOF_SHADERS.has(key)||key.startsWith('v30-flat-roof-')||PAVILION_ROOF_RE.test(key)||PAVILION_RIB_RE.test(key)||PAVILION_HIP_RIB_RE.test(key)||PAVILION_HIP_CROWN_RE.test(key)||ROOFLIGHT_RE.test(key)||NEUTRAL_CAP_RE.test(key)||V30_ROOF_RE.test(key));
function fit(key,rows,spatial,geometry){
 if(!handles(key)||!rows||rows.length<28||!M?.color)return null;
 const count=(rows.length/28)|0;let out=null;
 const paint=(i,hex,mat)=>{const base=i*28,rgb=M.color(hex);if(rgbNear(rows,base,rgb,2e-3)&&(mat===undefined||Math.round(rows[base+20])===mat))return;if(!out)out=new Float32Array(rows);paintRow(out,base,rgb,mat);};
 if(key==='box'){for(let i=0;i<count;i++){const b=i*28;if(Math.round(rows[b+21])===6&&rows[b+13]>20.9&&Math.round(rows[b+20])===24&&rows[b+16]>0.78)paint(i,'#9c9f9b');}}
 else if(FLAT_ROOF_SHADERS.has(key)){const hex=FLAT_ROOF_SHADERS.get(key);for(let i=0;i<count;i++)paint(i,hex,22);}
 else if(key.startsWith('v30-flat-roof-')){for(let i=0;i<count;i++){const pid=Math.round(rows[i*28+21]);paint(i,WARM_V30_FLAT_IDS.has(pid)?'#a5a092':DARK_V30_FLAT_IDS.has(pid)?'#8c8d88':'#9e9d95',22);}}
 else if(PAVILION_ROOF_RE.test(key)||PAVILION_HIP_CROWN_RE.test(key)){for(let i=0;i<count;i++)paint(i,'#727971');}
 else if(PAVILION_RIB_RE.test(key)||PAVILION_HIP_RIB_RE.test(key)){for(let i=0;i<count;i++)paint(i,'#848a80');}
 else if(ROOFLIGHT_RE.test(key)){for(let i=0;i<count;i++)paint(i,'#4b585e',29);}
 else if(NEUTRAL_CAP_RE.test(key)){const is003=key.startsWith('003-');for(let i=0;i<count;i++)if(!(is003&&Math.round(rows[i*28+20])===28))paint(i,'#94958e',22);}
 else if(V30_ROOF_RE.test(key)){for(let i=0;i<count;i++)if(Math.round(rows[i*28+20])===19)paint(i,'#6d7375');}
 return out?{data:out,spatial,geometry,count}:null;
}
function clipRingToAxisBox(ring,bb){
 let out=ring.slice(0,-1);
 for(const [axis,value,sign] of [[0,bb[0],1],[0,bb[2],-1],[1,bb[1],1],[1,bb[3],-1]]){
  const input=out;out=[];
  for(let i=0;i<input.length;i++){const p=input[i],q=input[(i+1)%input.length],dp=(p[axis]-value)*sign,dq=(q[axis]-value)*sign;if(dp>=-1e-8)out.push(p);if((dp>=0)!==(dq>=0)){const t=dp/(dp-dq);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}}
 }
 if(out.length>2)out.push(out[0]);return out;
}
function clipGeom(g,bb,F,minArea,map){
 const polygons=[];
 for(const pg of F.polygons(g)){
  const clipR=r=>{const c=clipRingToAxisBox(map?r.map(map[0]):r,bb);return c.length>3?(map?c.map(map[1]):c):[];};
  const outer=clipR(pg[0]);if(outer.length<4||Math.abs(F.area(outer))<minArea)continue;
  polygons.push([outer,...pg.slice(1).map(clipR).filter(r=>r.length>3&&Math.abs(F.area(r))>minArea)]);
 }
 return {type:'MultiPolygon',coordinates:polygons};
}
const clipGeometryAxis=(g,bb,F)=>clipGeom(g,bb,F,0.01,null);
const clipGeometryLocal=(g,origin,rot,bb,F)=>{const co=Math.cos(rot),si=Math.sin(rot);return clipGeom(g,bb,F,0.05,[p=>[(p[0]-origin[0])*co-(p[1]-origin[1])*si,(p[0]-origin[0])*si+(p[1]-origin[1])*co],p=>[origin[0]+p[0]*co+p[1]*si,origin[1]-p[0]*si+p[1]*co]]);};
function isSafeInteriorPoint(pt,g,F,minClear=3.5,excludeBoxes=null){
 if(!g||!F.inside(pt,g))return false;
 if(excludeBoxes&&excludeBoxes.some(([x0,z0,x1,z1])=>pt[0]>=x0&&pt[0]<=x1&&pt[1]>=z0&&pt[1]<=z1))return false;
 for(const pg of F.polygons(g))for(const ring of pg)for(let i=1;i<ring.length;i++)if(F.distSegment(pt,ring[i-1],ring[i])<minClear)return false;
 return true;
}
function isSafeCurbFootprint(pt,yaw,g,F,minClear=3.5,excludeBoxes=null){
 if(!isSafeInteriorPoint(pt,g,F,minClear,excludeBoxes))return false;
 const cs=Math.cos(yaw),sn=Math.sin(yaw),cClear=Math.max(1.5,minClear-2.0);
 for(const sx of [-2.3,2.3])for(const sz of [-1.7,1.7])if(!isSafeInteriorPoint([pt[0]+cs*sx+sn*sz,pt[1]-sn*sx+cs*sz],g,F,cClear,excludeBoxes))return false;
 return true;
}
function findSafeCurbPoints(g,F,count=2,minClear=3.5,excludeBoxes=null,yaw=0){
 const pts=F.flat(g.coordinates);if(!pts.length)return [];
 let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;for(const p of pts){if(p[0]<x0)x0=p[0];if(p[0]>x1)x1=p[0];if(p[1]<z0)z0=p[1];if(p[1]>z1)z1=p[1];}
 const edges=polyEdges(g,F),cands=[];
 for(let x=x0+minClear;x<=x1-minClear;x+=1.5)for(let z=z0+minClear;z<=z1-minClear;z+=1.5){
  const cand=[x,z];if(!isSafeCurbFootprint(cand,yaw,g,F,minClear,excludeBoxes))continue;
  let d=Infinity;for(const e of edges)d=Math.min(d,F.distSegment(cand,e.a,e.c));cands.push([x,z,d]);
 }
 cands.sort((a,b)=>b[2]-a[2]);const picked=[];
 for(const c of cands)if(picked.every(p=>Math.hypot(p[0]-c[0],p[1]-c[1])>=11)){picked.push([c[0],c[1]]);if(picked.length>=count)break;}
 return picked;
}
const ARC_100_INNER=[[249.388,-292.443],[249.114,-288.812],[249.712,-285.459],[251.079,-282.383],[252.975,-279.885]];
const COMPOUND_RIDGES=new Map([
 ['1-north',[[[45.65,100.74],[46.46,101.18]]]],['1-south',[[[44.84,201.73],[45.01,202.42]]]],['4',[[[-276.74,363.45],[-239.32,361.20]],[[-238.29,353.05],[-239.32,361.20]]]],
 ['120-north',[[[-285.15,122.49],[-280.84,122.49]]]],['120-middle',[[[-296.59,144.21],[-296.00,169.82]]]],['261',[[[-88.55,373.56],[-80.14,373.56]]]],
 ['404',[[[-226.76,-464.23],[-205.60,-466.64]],[[-207.36,-488.11],[-205.60,-466.64]]]],['894',[[[-915.08,-7.76],[-915.06,-6.38]]]],['983',[[[-930.28,-129.04],[-929.50,-129.12]]]]
]);
const segTransform=(a,b,w,h)=>{
 const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dx,dy,dz);if(len<1e-4)return null;
 const xx=dx/len,xy=dy/len,xz=dz/len,hL=Math.hypot(dx,dz)||1,zx=-dz/hL,zz=dx/hL,yx=xy*zz,yy=xz*zx-xx*zz,yz=-xy*zx;
 return new Float32Array([xx*len,xy*len,xz*len,0,yx*h,yy*h,yz*h,0,zx*w,0,zz*w,0,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,1]);
};
function emit(engine){
 const F=Y.Footprints,Adapter=Y.ArchitectureAdapter,features=Y.CAMPUS?.features;
 if(!engine||typeof engine.add!=='function'||!F||!M||!Geo||!Adapter||!features)return {};
 const cube=box(),byPid=new Map(),byId=new Map(),counts={};
 for(const f of features){const p=f?.properties;if(!p)continue;if(p.id)byId.set(p.id,f);if(Number.isFinite(p.pickId)&&!byPid.has(p.pickId))byPid.set(p.pickId,f);}
 const addBox=(key,cx,y,cz,w,h,d,yaw,color,mat,pid)=>{if(!(w>0.01&&h>0.005&&d>0.01)||!Number.isFinite(cx+y+cz+yaw))return;engine.add(key,cube,M.transform([cx,y,cz],[w,h,d],yaw),color,[mat,pid,0,0]);counts[key]=(counts[key]||0)+1;};
 const addHvac=(pid,x,topY,z,w,h,d,yaw)=>{addBox('campus-roof-hvac-unit',x,topY+0.08,z,w+0.24,0.16,d+0.24,yaw,'#7f837d',24,pid);addBox('campus-roof-hvac-unit',x,topY+0.16+h*0.5,z,w,h,d,yaw,'#a8aba4',24,pid);addBox('campus-roof-hvac-unit',x,topY+0.16+h+0.04,z,w*0.92,0.08,d*0.92,yaw,'#4e5456',29,pid);};
 const emitShort=(pid,geom,body,hasParapet,classic)=>{
  for(const e of polyEdges(geom,F)){
   if(e.len<0.05||e.len>=3.4)continue;
   const cx=(e.a[0]+e.c[0])/2,cz=(e.a[1]+e.c[1])/2,yaw=Math.atan2(e.nx,e.nz);
   addBox('campus-shell-cornice',cx+e.nx*0.01,body-0.18,cz+e.nz*0.01,e.len,0.24,0.30,yaw,classic?'#8b624d':'#c7cbbf',classic?6:24,pid);
   if(hasParapet){addBox('campus-shell-parapet',cx-e.nx*0.16,body+0.35,cz-e.nz*0.16,e.len,0.75,0.29,yaw,'#b1b8ac',24,pid);addBox('campus-shell-cap',cx-e.nx*0.16,body+0.76,cz-e.nz*0.16,e.len+0.06,0.13,0.42,yaw,'#cbd0c2',21,pid);}
  }
 };
 for(const spec of [{pid:17,body:18.0,hasP:true,cl:false},{pid:15,body:22.32,hasP:true,cl:false},{pid:101,body:15.75,hasP:true,cl:false},{pid:853,body:15.0,hasP:true,cl:false},{pid:886,body:11.25,hasP:true,cl:false},{pid:45,body:10.5,hasP:true,cl:false},{pid:261,body:null,hasP:false,cl:true},{pid:891,body:null,hasP:false,cl:false},{pid:892,body:15.0,hasP:true,cl:false}]){
  const f=byPid.get(spec.pid);if(!f)continue;let body=spec.body;
  if(body===null){const p=f.properties,fr=Adapter.frame(f.geometry);body=p.height-Math.min(spec.cl?4.4:5.4,Math.max(1.1,Math.min(fr.w,fr.d)*0.17),p.height*0.29);}
  emitShort(spec.pid,f.geometry,body,spec.hasP,spec.cl);
 }
 const f100=byPid.get(100);if(f100)emitShort(100,{...f100.geometry,coordinates:f100.geometry.coordinates.map(r=>r.filter(pt=>!ARC_100_INNER.some(a=>Math.hypot(pt[0]-a[0],pt[1]-a[1])<1e-4)))},16.0,true,false);
 if(byId.get('way/1086578214'))emitShort(120,byId.get('way/1086578214').geometry,12.44,false,false);
 if(byId.get('way/1086578216'))emitShort(120,byId.get('way/1086578216').geometry,11.8,true,false);
 const O137=[164.069,740.678],R137=Math.atan2(7.606,222.494),O138=[182.329,572.683],R138=Math.atan2(0.989,19.677),O006=[354.793,68.0],R006=Math.atan2(1.632,46.955),O6=[321.562,-171.304],R6=Math.atan2(5.541,41.276),O41=[186.676,7.006],R41=Math.atan2(3.597,66.615),O18=[116.26,258.2],R18=Math.atan2(3.288,68.708),O19=[222.409,55.384],R19=Math.atan2(3.609,66.384),O44=[404.592,-342.086],R44=Math.atan2(8.045,129.533);
 for(const spec of [
  {pid:137,topY:13.20,coping:true,curbs:2,geom:g=>clipGeometryLocal(g,O137,R137,[0,-50,72.2,50],F)},{pid:137,topY:14.00,coping:true,curbs:2,geom:g=>clipGeometryLocal(g,O137,R137,[143.2,-50,224,50],F)},
  {pid:137,topY:6.40,coping:true,curbs:0,geom:g=>clipGeometryLocal(g,O137,R137,[72.2,-50,94.35,50],F)},{pid:137,topY:6.40,coping:true,curbs:0,geom:g=>clipGeometryLocal(g,O137,R137,[121.75,-50,143.2,50],F)},
  {pid:138,topY:10.70,coping:true,curbs:2,exclude:[[182,657,194,672]],geom:g=>clipGeometryLocal(g,O138,R138,[-0.2,0,15.2,98.283],F)},{pid:138,topY:6.30,coping:true,curbs:1,geom:g=>clipGeometryLocal(g,O138,R138,[-0.2,98.283,19.75,131.81],F)},
  {pid:1338,topY:20.65,coping:true,curbs:2,exclude:[[-376,640,-352,743]],geom:g=>g},{pid:6,topY:20.50,coping:true,curbs:2,geom:g=>clipGeometryLocal(g,O6,R6,[3.5,-1,43,79],F)},
  {pid:16,topY:18.50,coping:true,curbs:1,curbKind:'hvac',geom:g=>clipGeometryLocal(g,O006,R006,[9.7,18.6,55.0,27.7],F)},
  {pid:7,topY:20.50,coping:true,curbs:1,geom:g=>clipGeometryAxis(g,[370,-190,420,-153.416],F)},{pid:7,topY:20.50,coping:true,curbs:1,geom:g=>clipGeometryAxis(g,[370,-133.619,420,-90],F)},{pid:7,topY:20.50,coping:true,curbs:0,geom:g=>clipGeometryAxis(g,[370,-153.416,404.9,-133.619],F)},
  {pid:41,topY:14.45,coping:true,curbs:1,exclude:[[209,-5,256,24],[192.5,10,197.5,15.5],[202,0.5,207,5.5],[208.5,11,213.5,16.5]],geom:g=>clipGeometryLocal(g,O41,R41,[-1,-9,30.2,16],F)},
  {pid:44,topY:21.80,coping:true,curbs:0,geom:g=>clipGeometryLocal(g,O44,R44,[-100,-10,1,150],F)},{pid:18,topY:11.40,coping:true,curbs:1,geom:g=>clipGeometryLocal(g,O18,R18,[-5,-5,24,16.25],F)},{pid:18,topY:11.40,coping:true,curbs:1,geom:g=>clipGeometryLocal(g,O18,R18,[-5,45.3,56.65,65.5],F)},
  {pid:19,topY:18.20,coping:true,curbs:1,exclude:[[222,51,292,79],[225,98,293,126],[231,77,244,102]],geom:g=>clipGeometryLocal(g,O19,R19,[18,22,69,46],F)},{pid:133,topY:12.14,coping:false,curbs:0,geom:g=>clipGeometryAxis(g,[-1000,457.7,1000,548.4],F)},
  {pid:139,topY:19.20,coping:true,curbs:2,geom:g=>g},{pid:140,topY:19.68,coping:true,curbs:2,geom:g=>g},{pid:141,topY:19.20,coping:true,curbs:2,geom:g=>g},
  {pid:190,topY:13.35,coping:true,curbs:2,geom:g=>{const r=g.coordinates[0],zLo=Math.min(r[1][1],r[6][1]),zHi=Math.max(r[1][1],r[6][1]);return clipGeometryAxis(g,[-500,zLo+1.2,500,zHi-1.2],F);}},
  {pid:194,topY:15.70,coping:false,curbs:0,exclude:[[-370,168.5,-350,183.5]],geom:g=>g},{pid:8,topY:26.00,coping:false,curbs:2,geom:g=>g},{pid:17,topY:18.00,coping:false,curbs:2,geom:g=>g},{pid:46,topY:9.00,coping:false,curbs:2,geom:g=>g},{pid:101,topY:15.75,coping:false,curbs:0,geom:g=>g},
  {pid:15,topY:22.32,coping:false,curbs:2,exclude:[[225,294.5,305,333],[231,229,302,238],[231,336,302,344],[230,238,241,295],[292,238,303,295]],geom:g=>g},{pid:100,topY:16.03,coping:false,curbs:2,exclude:[[246,-298,258,-274]],geom:g=>g},{pid:45,topY:10.50,coping:false,curbs:1,exclude:[[2,338,86,422]],geom:g=>g}
 ]){
  const f=byPid.get(spec.pid);if(!f)continue;const outerGeom=spec.pid===25?(Y.SCIENCE_LINK35?.geometry||f.geometry):f.geometry,deckGeom=spec.geom(f.geometry);
  if(!F.polygons(deckGeom).length)continue;
  const outerEdges=outerGeom?polyEdges(outerGeom,F):null;
  for(const e of polyEdges(deckGeom,F)){
   if(e.len<0.25)continue;
   const mx=(e.a[0]+e.c[0])/2,mz=(e.a[1]+e.c[1])/2;
   if(outerEdges&&!outerEdges.some(oe=>Math.abs(e.ux*oe.ux+e.uz*oe.uz)>0.99&&F.distSegment([mx,mz],oe.a,oe.c)<0.15))continue;
   if(spec.pid===100&&mx<257&&mz>-297&&mz<-276)continue;
   if(spec.pid===15){const minX=Math.min(e.a[0],e.c[0]),maxX=Math.max(e.a[0],e.c[0]),minZ=Math.min(e.a[1],e.c[1]),maxZ=Math.max(e.a[1],e.c[1]);if((maxX>225&&minX<243.0&&maxZ>294.8&&minZ<326.8)||(maxX>289.6&&minX<304.0&&maxZ>297.6&&minZ<332.3))continue;}
   const yaw=Math.atan2(e.nx,e.nz);
   if(spec.coping){addBox('campus-flat-coping',mx-e.nx*0.14,spec.topY+0.08,mz-e.nz*0.14,e.len+0.04,0.16,0.34,yaw,'#b4b1a6',21,spec.pid);addBox('campus-flat-flashing',mx-e.nx*0.36,spec.topY+0.045,mz-e.nz*0.36,e.len,0.09,0.10,yaw,'#4f5456',29,spec.pid);}
   else addBox('campus-flat-flashing',mx-e.nx*0.35,spec.topY+0.045,mz-e.nz*0.35,e.len,0.09,0.09,yaw,'#4f5456',29,spec.pid);
  }
  if(spec.curbs>0){
   const yaw=-Adapter.frame(outerGeom).r;
   findSafeCurbPoints(deckGeom,F,spec.curbs,3.5,spec.exclude,yaw).forEach((pt,idx)=>{
    if(!isSafeCurbFootprint(pt,yaw,deckGeom,F,3.5,spec.exclude))return;
    const [x,z]=pt,kind=spec.curbKind||(idx===0?'stair':'hvac'),nx=Math.sin(yaw),nz=Math.cos(yaw);
    if(kind==='stair'){const low=spec.pid===139||spec.pid===140||spec.pid===141,bH=low?0.94:1.75;addBox('campus-roof-curb-stone',x,spec.topY+0.125,z,4.4,0.25,3.2,yaw,'#8e9088',24,spec.pid);addBox('campus-roof-curb-stone',x,spec.topY+0.25+bH*0.5,z,4.0,bH,2.8,yaw,'#b5b3a8',24,spec.pid);addBox('campus-roof-curb-cap',x,spec.topY+(low?1.18:2.06),z,4.24,0.12,3.04,yaw,'#9a9b93',21,spec.pid);addBox('campus-roof-curb-metal',x+nx*1.42,spec.topY+(low?0.68:0.90),z+nz*1.42,1.35,low?0.84:1.25,0.06,yaw,'#4f5456',29,spec.pid);}
    else{addBox('campus-roof-curb-metal',x,spec.topY+0.11,z,3.4,0.22,2.0,yaw,'#4f5456',29,spec.pid);addBox('campus-roof-curb-stone',x,spec.topY+0.645,z,3.2,0.85,1.8,yaw,'#a8aaa2',24,spec.pid);addBox('campus-roof-curb-metal',x,spec.topY+1.11,z,3.32,0.08,1.92,yaw,'#5c6163',29,spec.pid);for(const s of [-1,1])for(const ly of [0.48,0.82])addBox('campus-roof-curb-metal',x+s*nx*0.91,spec.topY+ly,z+s*nz*0.91,2.5,0.12,0.04,yaw,'#4f5456',29,spec.pid);}
   });
  }
 }
 const emitPitched=(pid,g,props,roof,classic,ridgeKey,skipEdge)=>{
  const fr=Adapter.frame(g),rise=Math.min(classic?4.4:5.4,Math.max(1.1,Math.min(fr.w,fr.d)*0.17),props.height*0.29),body=props.height-rise,edges=polyEdges(g,F),segsList=edges.map(e=>[e.a,e.c]),dist=q=>Math.min(...segsList.map(e=>F.distSegment(q,e[0],e[1])));
  let maxD=0.01;for(const pg of F.polygons(g))for(const t of F.capTriangles(pg))for(let u=0;u<=8;u++)for(let v=0;v<=8-u;v++)maxD=Math.max(maxD,dist([t[0][0]+(t[1][0]-t[0][0])*u/8+(t[2][0]-t[0][0])*v/8,t[0][1]+(t[1][1]-t[0][1])*u/8+(t[2][1]-t[0][1])*v/8]));
  const cs=Math.cos(fr.r),sn=Math.sin(fr.r),loc=q=>[cs*(q[0]-fr.centre[0])-sn*(q[1]-fr.centre[1]),sn*(q[0]-fr.centre[0])+cs*(q[1]-fr.centre[1])],polys=F.polygons(g),simple=polys.length===1&&polys[0].length===1&&Math.abs(F.area(polys[0][0]))/(fr.w*fr.d)>0.91;
  const profile=q=>{const t=Math.max(0,Math.min(1,roof==='gable'&&simple?1-Math.abs(loc(q)[fr.w>=fr.d?1:0])/(Math.min(fr.w,fr.d)/2):dist(q)/maxD));return body+rise*(classic?Math.pow(t,1.42):t);};
  const is980=pid===980,wIdx=is980?edges.reduce((b,e,idx)=>(e.a[0]+e.c[0])<(edges[b].a[0]+edges[b].c[0])?idx:b,0):-1;
  edges.forEach((e,idx)=>{
   if(e.len<0.2||(skipEdge&&skipEdge(e))||(is980&&idx===wIdx))return;
   const mid=[(e.a[0]+e.c[0])/2,(e.a[1]+e.c[1])/2];if(profile(mid)>body+0.08||profile(e.a)>body+0.08||profile(e.c)>body+0.08)return;
   addBox('campus-pitched-eave-fascia',mid[0]+e.nx*0.10,body-0.05,mid[1]+e.nz*0.10,e.len+0.36,0.14,0.22,Math.atan2(e.nx,e.nz),classic?'#5a5751':'#4f5456',29,pid);
  });
  let rSegs=COMPOUND_RIDGES.get(ridgeKey);
  if(!rSegs&&simple){
   const longW=fr.w>=fr.d,L=Math.max(fr.w,fr.d),W=Math.min(fr.w,fr.d),toW=(lx,lz)=>[fr.centre[0]+cs*lx+sn*lz,fr.centre[1]-sn*lx+cs*lz];
   let p0=longW?toW(-L/2,0):toW(0,-L/2),p1=longW?toW(L/2,0):toW(0,L/2);
   if(roof!=='gable'){const i0=is980&&p0[0]<p1[0]?0:W/2,i1=is980&&p1[0]<p0[0]?0:W/2,dx=p1[0]-p0[0],dz=p1[1]-p0[1],len=Math.hypot(dx,dz)||1,t0=Math.min(i0,len*0.45),t1=Math.min(i1,len*0.45);p0=[p0[0]+dx/len*t0,p0[1]+dz/len*t0];p1=[p1[0]-dx/len*t1,p1[1]-dz/len*t1];}
   rSegs=[[p0,p1]];
  }
  if(rSegs)for(const [a,c] of rSegs){const dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz);if(len>=0.1)addBox('campus-pitched-ridge-cap',(a[0]+c[0])/2,props.height+0.03,(a[1]+c[1])/2,len+0.12,0.13,0.28,Math.atan2(-dz,dx),pid===261?'#7a533c':classic?'#5a5f5d':'#585e60',classic?25:29,pid);}
 };
 const f1=byPid.get(1);if(f1)for(const [key,bb,cutZ] of [['1-north',[-4,0,200,117.5],117.5],['1-south',[-4,187.5,200,300],187.5]]){const g=clipGeometryAxis(f1.geometry,bb,F);if(F.polygons(g).length)emitPitched(1,g,{...f1.properties,height:10.3},'hip',true,key,e=>(Math.abs(e.a[1]-cutZ)<0.05&&Math.abs(e.c[1]-cutZ)<0.05)||(Math.abs(e.a[0]+4)<0.05&&Math.abs(e.c[0]+4)<0.05));}
 for(const [sid,rKey] of [['way/1086578215','120-north'],['way/1086578214','120-middle']]){const f=byId.get(sid);if(f)emitPitched(120,f.geometry,{...f.properties,height:14.8},'hip',false,rKey);}
 for(const item of [{pid:4,roof:'hip',classic:false,key:'4'},{pid:404,roof:'hip',classic:true,key:'404'},{pid:223,roof:'gable',classic:false,key:'223'},{pid:261,roof:'gable',classic:true,key:'261'},{pid:386,roof:'gable',classic:false,key:'386'},{pid:388,roof:'gable',classic:false,key:'388'},{pid:894,roof:'hip',classic:false,key:'894'},{pid:904,roof:'hip',classic:false,key:'904'},{pid:981,roof:'gable',classic:false,key:'981'},{pid:983,roof:'hip',classic:false,key:'983'},{pid:984,roof:'hip',classic:false,key:'984'},{pid:985,roof:'hip',classic:false,key:'985'},{pid:986,roof:'hip',classic:false,key:'986'},{pid:987,roof:'hip',classic:false,key:'987'},{pid:988,roof:'hip',classic:false,key:'988'}]){
  const f=byPid.get(item.pid);if(!f)continue;
  emitPitched(item.pid,item.pid===4&&f.geometry.type==='MultiPolygon'?{type:'Polygon',coordinates:f.geometry.coordinates[0]}:f.geometry,item.pid===404?{...f.properties,height:5.5}:f.properties,item.roof,item.classic,item.key);
 }
 if(byPid.has(8)){const yaw=0.0606,cs=Math.cos(yaw),sn=Math.sin(yaw),ax=374.79,az=184.06,topY=26.00;addBox('campus-roof-skylight-frame',ax,topY+0.18,az,26.2,0.36,25.8,yaw,'#8f928b',24,8);addBox('campus-roof-skylight-glass',ax,topY+0.42,az,24.8,0.12,24.4,yaw,'#4b585e',29,8);for(let k=-3;k<=3;k++){const off=k*3.45;addBox('campus-roof-skylight-frame',ax-sn*off,topY+0.50,az+cs*off,25.0,0.08,0.09,yaw,'#4f5456',29,8);addBox('campus-roof-skylight-frame',ax+cs*off,topY+0.50,az+sn*off,0.09,0.08,24.6,yaw,'#4f5456',29,8);}for(const [hx,hz] of [[351,174],[351,186],[374,155],[382,155],[374,206],[382,206]])addHvac(8,hx,topY,hz,2.8,1.05,1.9,yaw);}
 if(byPid.has(15)){const topY=22.32,yaw=0.055;for(const [mx,mz,mw,md] of [[240,268,11.5,42.0],[268,241,44.0,12.0],[272,333,44.0,12.0],[290,272,13.0,32.0],[310,250,16.0,22.0]])addBox('campus-roof-membrane',mx,topY+0.025,mz,mw,0.05,md,yaw,'#686d6b',22,15);for(const [hx,hz] of [[240,250],[240,286],[294,244],[294,254],[270,333],[280,333]])addHvac(15,hx,topY+0.04,hz,3.0,1.15,2.0,yaw);}
 if(byPid.has(17)){const topY=18.00,yaw=0.045;for(const hx of [380.0,388.0])for(const hz of [-401.0,-393.0,-375.0,-367.0])addHvac(17,hx,topY,hz,3.2,1.15,2.1,yaw);addBox('campus-roof-hvac-unit',384.0,topY+0.45,-384.0,0.24,0.90,38.0,yaw,'#565d5f',29,17);}
 if(byPid.has(190)){const topY=13.35,yaw=-0.045;addBox('campus-roof-membrane',-388.0,topY+0.03,176.0,16.0,0.06,26.0,yaw,'#6c706d',22,190);for(const hx of [-392.0,-384.5])for(const hz of [167.0,176.0,185.0])addHvac(190,hx,topY+0.04,hz,2.8,1.05,1.9,yaw);}
 if(byPid.has(125)){
  const ox=-335.5,oz=296.0;addBox('campus-roof-skylight-frame',ox,14.42,oz,10.6,0.44,10.6,0,'#96988e',24,125);addBox('campus-roof-skylight-frame',ox,14.42,oz,10.6,0.44,10.6,Math.PI/4,'#96988e',24,125);
  addBox('campus-roof-skylight-glass',ox,14.76,oz,8.8,0.28,8.8,0,'#4b585e',29,125);addBox('campus-roof-skylight-glass',ox,14.76,oz,8.8,0.28,8.8,Math.PI/4,'#4b585e',29,125);
  for(let k=0;k<4;k++)addBox('campus-roof-skylight-frame',ox,14.94,oz,9.2,0.09,0.11,k*(Math.PI/4),'#4f5456',29,125);addBox('campus-roof-skylight-frame',ox,15.06,oz,1.4,0.22,1.4,Math.PI/8,'#4f5456',29,125);
  for(const sx of [-344.5,-333.5]){addBox('campus-roof-skylight-frame',sx,11.84,350.0,4.4,0.44,12.0,0.03,'#96988e',24,125);addBox('campus-roof-skylight-glass',sx,12.14,350.0,3.8,0.26,11.2,0.03,'#4b585e',29,125);for(let t=-4.5;t<=4.5;t+=2.25)addBox('campus-roof-skylight-frame',sx,12.29,350.0+t,3.9,0.07,0.08,0.03,'#4f5456',29,125);}
 }
 if(byPid.has(120)){addBox('campus-roof-sunken-deck',-277.5,11.84,207.5,27.0,0.08,33.0,-0.022,'#b86f54',22,120);addBox('campus-roof-curb-metal',-277.5,11.94,191.0,27.4,0.14,0.24,-0.022,'#a9a69a',24,120);addBox('campus-roof-curb-metal',-277.5,11.94,224.0,27.4,0.14,0.24,-0.022,'#a9a69a',24,120);addBox('campus-roof-curb-metal',-291.0,11.94,207.5,0.24,0.14,33.4,-0.022,'#a9a69a',24,120);addBox('campus-roof-curb-metal',-264.0,11.94,207.5,0.24,0.14,33.4,-0.022,'#a9a69a',24,120);}
 if(byPid.has(389)){const yaw=Math.atan2(-9.30,75.926),sn=Math.sin(yaw),cs=Math.cos(yaw);addBox('campus-roof-skylight-frame',219.0,16.22,-513.3,7.0,0.44,34.4,yaw,'#8f928b',24,389);addBox('campus-roof-skylight-glass',219.0,16.56,-513.3,6.2,0.30,33.4,yaw,'#4b585e',29,389);for(let t=-15.0;t<=15.0;t+=3.0)addBox('campus-roof-skylight-frame',219.0+sn*t,16.72,-513.3+cs*t,6.4,0.08,0.09,yaw,'#4f5456',29,389);addBox('campus-roof-skylight-frame',219.0,16.74,-513.3,0.12,0.10,33.6,yaw,'#4f5456',29,389);}
 if(byPid.has(405)){
  const a=[199.913,-86.074],b=[258.791,-87.251],len=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len,nx=uz,nz=-ux;
  const pt405=(p0,p1,y)=>[a[0]+ux*p0+nx*p1,y,a[1]+uz*p0+nz*p1],profileY=p1=>6.98+2.2+3.0*Math.sin(Math.PI*Math.max(0,Math.min(1,(p1-10.0)/12.0)));
  const addSeg=(pA,pB,w,h,col)=>{const xf=segTransform(pA,pB,w,h);if(!xf)return;engine.add('campus-roof-rib-metal',cube,xf,col,[29,405,0,0]);counts['campus-roof-rib-metal']=(counts['campus-roof-rib-metal']||0)+1;};
  for(let p0=2.0;p0<=30.0;p0+=3.5)for(let k=0;k<6;k++){const t0=10.0+k*2.0,t1=10.0+(k+1)*2.0;addSeg(pt405(p0,t0,profileY(t0)+0.03),pt405(p0,t1,profileY(t1)+0.03),0.07,0.06,'#555c5e');}
  addSeg(pt405(0.2,16.0,12.22),pt405(31.3,16.0,12.22),0.14,0.10,'#4f5456');
  const yaw405=Math.atan2(nx,nz);for(const [p0,p1] of [[10,5],[18,5],[25,5],[36,26],[42,26],[36,38],[42,38]]){const hp=pt405(p0,p1,6.98);addHvac(405,hp[0],6.98,hp[2],2.4,0.92,1.7,yaw405);}
 }
 return counts;
}
Y.CampusRoofPolish={handles,fit,emit,isSafeInteriorPoint};
})();

// 7. CampusLandmarkPolish
(()=>{
const TONE_LIST=[
 {keys:new Set(['058-south-porch-provisional-box','058-south-porch-provisional-cyl24_1','058-south-porch-provisional-stone-fascia-bracket','058-south-porch-provisional-west-along-wall-ramp','052-central-tiled-entry-provisional-box']),color:[0.690,0.675,0.612],mat:21},
 {keys:new Set(['052-white-gable-4.9','052-white-gable-61.48']),color:[0.725,0.710,0.647],mat:24},
 {prefix:/^058-(?:main|west|east)-red-gable-/,color:[0.545,0.345,0.302],mat:24},
 {keys:new Set(['052-red-gable-boards-wide-board-4.875','052-red-gable-boards-cyl8_1','052-red-gable-boards-wide-board-61.504999999999995','052-west-low-red-canopy-provisional-box','052-west-low-red-canopy-provisional-cyl8_1']),color:[0.486,0.298,0.267],mat:24},
 {key:'052-red-gable-boards-sphereSmooth',color:[0.659,0.592,0.420],mat:24}
];
const resolveTone=key=>TONE_LIST.find(s=>(s.keys&&s.keys.has(key))||(s.prefix&&s.prefix.test(key))||s.key===key)||null;
const handles=key=>resolveTone(key)!==null;
function fit(key,rows,spatial,geometry){
 const spec=resolveTone(key);if(!spec||!rows||rows.length<28)return null;
 const count=Math.floor(rows.length/28),[tr,tg,tb]=spec.color;let data=null;
 for(let i=0;i<count;i++){
  const o=i*28,mat=rows[o+20];if(mat!==24&&mat!==21)continue;
  if(Math.abs(rows[o+16]-tr)<5e-4&&Math.abs(rows[o+17]-tg)<5e-4&&Math.abs(rows[o+18]-tb)<5e-4&&Math.round(mat)===spec.mat)continue;
  if(!data)data=new Float32Array(rows);data[o+16]=tr;data[o+17]=tg;data[o+18]=tb;data[o+20]=spec.mat;
 }
 return data?{data,spatial,geometry,count}:null;
}
function buildWindowFrameMesh(){
 const g=new Geo.Geometry(),d=0.075,outer=0.585,inner=0.485;
 const qB=(x0,x1,y0,y1,z0,z1)=>{g.quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]);g.quad([x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]);g.quad([x0,y0,z0],[x0,y0,z1],[x1,y0,z1],[x1,y0,z0]);g.quad([x0,y0,z0],[x0,y1,z0],[x0,y1,z1],[x0,y0,z1]);g.quad([x1,y0,z1],[x1,y1,z1],[x1,y1,z0],[x1,y0,z0]);};
 qB(-outer-0.025,outer+0.025,inner,outer+0.015,-0.01,d);qB(-outer-0.03,outer+0.03,-outer-0.02,-inner,-0.01,d+0.02);qB(-outer,-inner,-inner,inner,-0.01,d*0.85);qB(inner,outer,-inner,inner,-0.01,d*0.85);
 return g;
}
function emit(engine){
 if(!engine||typeof engine.add!=='function')return {buckets:0,instances:0,triangles:0};
 const unitBox=box()||(()=>{const g=new Geo.Geometry(),n=0.5;g.quad([-n,-n,n],[n,-n,n],[n,n,n],[-n,n,n]);g.quad([n,-n,-n],[-n,-n,-n],[-n,n,-n],[n,n,-n]);g.quad([-n,-n,-n],[-n,-n,n],[-n,n,n],[-n,n,-n]);g.quad([n,-n,n],[n,-n,-n],[n,n,-n],[n,n,n]);g.quad([-n,n,n],[n,n,n],[n,n,-n],[-n,n,-n]);g.quad([-n,-n,-n],[n,-n,-n],[n,-n,n],[-n,-n,n]);return g;})();
 const terrain=engine.terrain||Y.CampusTerrain,stats={buckets:0,instances:0,triangles:0,byKey:{}};
 const push=(key,geom,mat4,color,matId,pid)=>{engine.add(key,geom,mat4,color,[matId,pid,0,0]);const tris=Math.round(geom.v.length/24);if(!stats.byKey[key]){stats.byKey[key]={count:0,trisPer:tris};stats.buckets++;}stats.byKey[key].count++;stats.instances++;stats.triangles+=tris;};
 const addB=(k,wx,wy,wz,sx,sy,sz,yaw,col,mId,pid)=>push(k,unitBox,boxMatrix(wx,wy-oh(terrain,pid,wx,wz),wz,sx,sy,sz,yaw),col,mId,pid);
 const addGB=(k,wx,wz,yB,yT,sx,sz,yaw,col,mId,pid)=>push(k,unitBox,boxMatrix(wx,th(terrain,wx,wz)+0.5*(yB+yT)-oh(terrain,pid,wx,wz),wz,sx,yT-yB,sz,yaw),col,mId,pid);
 const addBm=(k,a,b,w,h,col,mId,pid)=>{const m4=beamMatrix(a,b,w,h,oh(terrain,pid,0.5*(a[0]+b[0]),0.5*(a[2]+b[2])));if(m4)push(k,unitBox,m4,col,mId,pid);};
 const addCurb=(k,p0,p1,w,bO,tO,col,mId,pid,maxS=3.5)=>{const n=Math.max(1,Math.ceil(Math.hypot(p1[0]-p0[0],p1[1]-p0[1])/maxS));for(let i=0;i<n;i++){const t0=i/n,t1=(i+1)/n,ax=p0[0]+(p1[0]-p0[0])*t0,az=p0[1]+(p1[1]-p0[1])*t0,bx=p0[0]+(p1[0]-p0[0])*t1,bz=p0[1]+(p1[1]-p0[1])*t1;addBm(k,[ax,th(terrain,ax,az)+0.5*(bO+tO),az],[bx,th(terrain,bx,bz)+0.5*(bO+tO),bz],w,tO-bO,col,mId,pid);}};
 const addRail=(k,a,b,h,col,mId,pid,ep=1)=>{const n=2+ep;for(let i=0;i<n;i++){const t=i/(n-1);addB(k,a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+h*0.5,a[2]+(b[2]-a[2])*t,0.05,h,0.05,0,col,mId,pid);}addBm(k,[a[0],a[1]+h,a[2]],[b[0],b[1]+h,b[2]],0.055,0.05,col,mId,pid);addBm(k,[a[0],a[1]+h*0.52,a[2]],[b[0],b[1]+h*0.52,b[2]],0.032,0.032,col,mId,pid);};
 // 45 Centennial Hall
 {
  const ID=45,METAL='#56615f',GRAN='#b3b1a5',REV='#78807c',cx=19.885,cz=398.039,yaw=0.1085,pitch=5.86/4,apex=[cx,17.14,cz];
  const oct=[[-1,-2],[1,-2],[2,-1],[2,1],[1,2],[-1,2],[-2,1],[-2,-1]].map(([ox,oz])=>{const px=ox*pitch,pz=oz*pitch,c=Math.cos(yaw),s=Math.sin(yaw);return [cx+c*px+s*pz,15.71,cz-s*px+c*pz];});
  for(let i=0;i<8;i++){const a=oct[i],b=oct[(i+1)%8],la=[cx+(a[0]-cx)*0.24,17.02,cz+(a[2]-cz)*0.24],lb=[cx+(b[0]-cx)*0.24,17.02,cz+(b[2]-cz)*0.24];addBm('landmark-polish-hall45-roof-ribs',a,apex,0.075,0.08,METAL,29,ID);addBm('landmark-polish-hall45-roof-ribs',[0.5*(a[0]+b[0]),15.71,0.5*(a[2]+b[2])],apex,0.055,0.065,METAL,29,ID);addBm('landmark-polish-hall45-roof-ribs',a,b,0.09,0.09,METAL,29,ID);addBm('landmark-polish-hall45-roof-ribs',la,lb,0.065,0.11,METAL,29,ID);addB('landmark-polish-hall45-roof-ribs',la[0],17.12,la[2],0.06,0.24,0.06,yaw,METAL,29,ID);}
  addB('landmark-polish-hall45-roof-ribs',cx,17.24,cz,0.34,0.16,0.34,yaw,METAL,29,ID);
  for(const tw of [{pos:[30.304,14.92,414.222],sx:12.35/12,sz:12.15/12,ang:1.6122},{pos:[78.087,14.92,360.170],sx:12.02/12,sz:12.05/12,ang:0.0421}]){
   const c=Math.cos(tw.ang),s=Math.sin(tw.ang),l2w=(lx,ly,lz)=>[tw.pos[0]+c*lx*tw.sx+s*lz*tw.sz,tw.pos[1]+ly,tw.pos[2]-s*lx*tw.sx+c*lz*tw.sz];
   const copingPts=[[-6.12,-6.12],[6.12,-6.12],[6.12,6.12],[-6.12,6.12]].map(([lx,lz])=>l2w(lx,10.33,lz));
   for(let i=0;i<4;i++){const a=copingPts[i],b=copingPts[(i+1)%4];addBm('landmark-polish-hall45-tower-coping',a,b,0.28,0.14,GRAN,21,ID);addBm('landmark-polish-hall45-tower-trim',[a[0],a[1]-0.11,a[2]],[b[0],b[1]-0.11,b[2]],0.14,0.06,METAL,29,ID);}
   for(const ry of [3.25,6.38,8.95]){const pts=[[-5.9,-5.9],[5.9,-5.9],[5.9,5.9],[-5.9,5.9]].map(([lx,lz])=>l2w(lx,ry,lz));for(let i=0;i<4;i++)addBm('landmark-polish-hall45-tower-trim',pts[i],pts[(i+1)%4],0.12,0.075,REV,29,ID);}
   for(const fc of [{nx:0,nz:1,fy:tw.ang},{nx:0,nz:-1,fy:tw.ang+Math.PI},{nx:1,nz:0,fy:tw.ang-Math.PI/2},{nx:-1,nz:0,fy:tw.ang+Math.PI/2}]){
    const perpX=-fc.nz,perpZ=fc.nx;for(const bayOff of [-2.74,2.74]){
     const lx=fc.nx*5.83+perpX*bayOff,lz=fc.nz*5.83+perpZ*bayOff,[wx,wyMid,wz]=l2w(lx,7.64,lz);
     for(const side of [-2.22,2.22]){const [px,py,pz]=l2w(lx+perpX*side,7.64,lz+perpZ*side);addB('landmark-polish-hall45-tower-trim',px,py,pz,0.09,2.04,0.09,fc.fy,METAL,29,ID);}
     for(const by of [6.65,7.05,7.45,7.85,8.25,8.63]){const [bx,bwy,bz]=l2w(lx,by,lz);addB('landmark-polish-hall45-tower-trim',bx,bwy,bz,4.50,(by===6.65||by===8.63)?0.08:0.045,0.085,fc.fy,METAL,29,ID);}
     addB('landmark-polish-hall45-tower-trim',wx,wyMid,wz,0.075,2.02,0.085,fc.fy,METAL,29,ID);
    }
   }
  }
  for(let i=-18;i<=18;i++)if(i%4!==0){const d=i*(47.2/36);addB('landmark-polish-hall45-arcade-mullions',48.235+0.6379*d,9.99,385.323-0.7701*d,0.055,9.80,0.09,0.879,METAL,29,ID);}
  for(const ty of [6.75,10.28,13.52])addB('landmark-polish-hall45-arcade-mullions',48.235,ty,385.323,47.4,0.055,0.09,0.879,METAL,29,ID);
  for(const rp of [
   {pos:[35.595,13.73,408.355],span:4.481,ux:-0.0414,uz:-0.9991,yaw:Math.atan2(0.9991,-0.0414)},{pos:[35.786,13.73,412.952],span:4.481,ux:-0.0414,uz:-0.9991,yaw:Math.atan2(0.9991,-0.0414)},{pos:[35.976,13.73,417.549],span:4.481,ux:-0.0414,uz:-0.9991,yaw:Math.atan2(0.9991,-0.0414)},
   {pos:[68.406,13.73,368.845],span:4.368,ux:0.9991,uz:-0.0421,yaw:Math.atan2(0.0421,0.9991)},{pos:[72.890,13.73,368.656],span:4.368,ux:0.9991,uz:-0.0421,yaw:Math.atan2(0.0421,0.9991)},{pos:[77.373,13.73,368.468],span:4.368,ux:0.9991,uz:-0.0421,yaw:Math.atan2(0.0421,0.9991)},{pos:[81.857,13.73,368.279],span:4.368,ux:0.9991,uz:-0.0421,yaw:Math.atan2(0.0421,0.9991)}
  ]){for(const f of [-0.33,0,0.33])addB('landmark-polish-hall45-arcade-mullions',rp.pos[0]+rp.ux*rp.span*f,13.73,rp.pos[2]+rp.uz*rp.span*f,0.05,2.48,0.08,rp.yaw,METAL,29,ID);addB('landmark-polish-hall45-arcade-mullions',rp.pos[0],13.73,rp.pos[2],rp.span,0.05,0.08,rp.yaw,METAL,29,ID);}
  const front=34.08,wF=-34.3+(-49+34.3)*(front-30.1)/(43.7-30.1),eF=34.3+(51.3-34.3)*(front-30.1)/(49.4-30.1),hW=(u,v)=>{const lu=u*(51.85/73),lv=(v+0.75)*(45.85/66.5),c=Math.cos(0.879),s=Math.sin(0.879);return [34.218+c*lu+s*lv,373.711-s*lu+c*lv];};
  const plazaEdges=[[wF,front],[-49,43.7],[-48.5,53.7],[-16.7,95.2],[-5.8,101],[7,101],[16.3,94.7],[51.3,49.4],[eF,front]].map(([u,v])=>hW(u,v));
  for(let i=0;i<plazaEdges.length-1;i++)addCurb('landmark-polish-hall45-plaza-curb',plazaEdges[i],plazaEdges[i+1],0.24,-0.08,0.14,GRAN,21,ID,4.0);
  for(const pl of [{x:46.325,z:420.863,yaw:1.5076},{x:57.281,z:419.959,yaw:1.5076},{x:68.241,z:419.049,yaw:1.5076},{x:77.429,z:420.278,yaw:1.5076},{x:82.800,z:376.831,yaw:-0.124},{x:83.950,z:387.764,yaw:-0.124},{x:85.096,z:398.702,yaw:-0.124},{x:88.014,z:407.501,yaw:-0.124}]){
   const c=Math.cos(pl.yaw),s=Math.sin(pl.yaw),corners=[[-1.94,-2.89],[1.94,-2.89],[1.94,2.89],[-1.94,2.89]].map(([lx,lz])=>[pl.x+c*lx+s*lz,pl.z-s*lx+c*lz]);
   for(let i=0;i<4;i++)addCurb('landmark-polish-hall45-planter-curb',corners[i],corners[(i+1)%4],0.20,-0.08,0.15,GRAN,21,ID,3.0);
  }
 }
 // 57 History Museum
 {
  const ID=57,GRAN='#b3b1a5',xTop=-345.465,zTop=-7.358,topElev=4.47,xBot=-345.356,zBot=4.041,botElev=1.5245;
  for(let k=0;k<20;k++){const t=k/19;addB('landmark-polish-museum57-steps',xTop+(xBot-xTop)*t,topElev+(botElev-topElev)*t-0.015,zTop+(zBot-zTop)*t,0.64,0.055,3.04,-1.5612,GRAN,21,ID);}
  for(const sideSign of [-1,1]){
   const wxOff=sideSign*1.64,pTop=[xTop+wxOff-0.0096*0.35,topElev,zTop-0.35],pBot=[xBot+wxOff+0.0096*0.35,botElev,zBot+0.35],oy=oh(terrain,ID,pTop[0],pTop[2]),cw=new Geo.Geometry(),hw=0.12,yBase=1.25-oy,yTA=pTop[1]+0.12-oy,yTB=pBot[1]+0.12-oy;
   const a0=[pTop[0]-hw,yBase,pTop[2]],a1=[pTop[0]+hw,yBase,pTop[2]],a2=[pTop[0]+hw,yTA,pTop[2]],a3=[pTop[0]-hw,yTA,pTop[2]],b0=[pBot[0]-hw,yBase,pBot[2]],b1=[pBot[0]+hw,yBase,pBot[2]],b2=[pBot[0]+hw,yTB,pBot[2]],b3=[pBot[0]-hw,yTB,pBot[2]];
   cw.quad(a0,a3,b3,b0);cw.quad(b1,b2,a2,a1);cw.quad(a3,a2,b2,b3);cw.quad(a0,a1,a2,a3);cw.quad(b1,b0,b3,b2);cw.quad(a0,b0,b1,a1);
   push(sideSign<0?'landmark-polish-museum57-cheek-west':'landmark-polish-museum57-cheek-east',cw,M.identity(),'#a6a499',21,ID);
   addBm('landmark-polish-museum57-cheek-caps',[pTop[0],pTop[1]+0.15,pTop[2]],[pBot[0],pBot[1]+0.15,pBot[2]],0.28,0.08,GRAN,21,ID);
   addRail('landmark-polish-museum57-handrails',[pTop[0],pTop[1]+0.17,pTop[2]],[pBot[0],pBot[1]+0.17,pBot[2]],0.86,'#4d5452',29,ID,4);
  }
  const arcPts=[[-351.116,-7.504],[-352.634,-4.089],[-351.816,-2.197],[-353.391,0.418],[-355.269,2.636],[-359.558,3.877],[-363.867,2.919],[-367.909,-1.443],[-372.466,-7.400],[-376.010,-11.966],[-376.057,-16.866],[-373.483,-19.590],[-364.280,-19.278],[-359.688,-20.222],[-356.184,-19.756],[-354.295,-20.974],[-351.253,-21.803]];
  for(let i=0;i<arcPts.length-1;i++)addCurb('landmark-polish-museum57-plaza-curb',arcPts[i],arcPts[i+1],0.24,-0.08,0.13,GRAN,21,ID,3.0);
  const rW=[-340.594,12.556,0.782],rE=[-329.685,12.556,0.678],nw=[-342.021,9.257,-19.770],sw=[-341.628,9.257,21.357],ne=[-328.652,9.257,-19.898],se=[-328.258,9.257,21.229],wN=[-343.319,9.238,-15.644],wS=[-343.000,9.240,17.260],eN=[-327.280,9.240,-15.800],eS=[-326.961,9.238,17.104],ring=[nw,ne,eN,eS,se,sw,wS,wN];
  addBm('landmark-polish-museum57-roof-ribs',rW,rE,0.24,0.18,'#535b5a',29,ID);
  for(const [a,c] of [[rW,nw],[rW,sw],[rE,ne],[rE,se],[rW,wN],[rW,wS],[rE,eN],[rE,eS]])addBm('landmark-polish-museum57-roof-ribs',a,c,0.14,0.12,'#535b5a',29,ID);
  for(let i=0;i<ring.length;i++)addBm('landmark-polish-museum57-roof-ribs',ring[i],ring[(i+1)%ring.length],0.16,0.16,'#535b5a',29,ID);
 }
 // Courtyards & Villas
 {
  const PLINTH='#9f9e95',CORNICE='#c9c7ba',ARCH='#8b877d';
  for(const [a,b] of [[[-127.45,2.48,22.66],[-108.64,2.48,22.66]],[[-127.45,2.48,63.83],[-108.64,2.48,63.83]],[[-108.64,2.48,22.66],[-108.64,2.48,63.83]]])addBm('landmark-polish-courtyard-plinths',a,b,0.24,0.28,PLINTH,21,163);
  for(const gz of [22.66,63.83]){addBm('landmark-polish-courtyard-cornices',[-127.55,11.78,gz],[-108.54,11.78,gz],0.24,0.16,CORNICE,24,163);addBm('landmark-polish-courtyard-cornices',[-127.50,6.85,gz],[-108.59,6.85,gz],0.18,0.14,CORNICE,24,163);}
  addBm('landmark-polish-courtyard-cornices',[-108.62,11.78,22.66],[-108.62,11.78,63.83],0.22,0.16,CORNICE,24,163);
  for(const [a,b] of [[[-238.90,2.48,110.56],[-202.35,2.48,109.86]],[[-239.50,2.48,147.18],[-201.60,2.48,146.42]],[[-202.25,2.48,109.90],[-202.07,2.48,119.00]],[[-201.66,2.48,137.95],[-201.49,2.48,146.38]]])addBm('landmark-polish-courtyard-plinths',a,b,0.24,0.26,PLINTH,21,165);
  for(const sz of [125.04,129.52]){addB('landmark-polish-jingyuan165-gate-arch',-202.60,3.65,sz,0.96,2.72,0.34,0,ARCH,21,165);addB('landmark-polish-jingyuan165-gate-arch',-202.60,5.04,sz,1.04,0.14,0.42,0,CORNICE,24,165);}
  for(const faceX of [-200.62,-203.12]){
   addB('landmark-polish-jingyuan165-gate-arch',faceX,3.55,127.28-1.15,0.26,2.24,0.22,0,ARCH,21,165);addB('landmark-polish-jingyuan165-gate-arch',faceX,3.55,127.28+1.15,0.26,2.24,0.22,0,ARCH,21,165);
   for(let k=0;k<9;k++){const a0=(Math.PI*k)/9,a1=(Math.PI*(k+1))/9,isK=k===4;addBm('landmark-polish-jingyuan165-gate-arch',[faceX,4.65+Math.sin(a0)*1.15,127.28-Math.cos(a0)*1.15],[faceX,4.65+Math.sin(a1)*1.15,127.28-Math.cos(a1)*1.15],isK?0.28:0.24,isK?0.24:0.18,ARCH,21,165);}
  }
  for(const [a,b] of [[[-237.90,2.78,163.10],[-201.20,2.78,162.66]],[[-238.40,2.78,199.72],[-200.45,2.78,199.22]],[[-201.14,2.78,162.70],[-200.97,2.78,171.20]],[[-200.56,2.78,190.22],[-200.38,2.78,199.18]]])addBm('landmark-polish-courtyard-plinths',a,b,0.24,0.26,PLINTH,21,166);
  for(const railX of [135.02,139.48,146.18,150.65])addRail('landmark-polish-courtyard-handrails',[railX,2.95,86.78],[railX,2.27,88.78],0.88,'#49504e',29,188,1);
  for(const railX of [144.72,153.22])addRail('landmark-polish-courtyard-handrails',[railX,3.28,133.85],[railX,2.64,135.48],0.88,'#49504e',29,178,1);
  for(const v of [
   {id:258,rCol:'#865c47',ridges:[[[-126.73,14.70,331.32],[-124.50,14.70,331.29]],[[-124.50,14.70,331.29],[-121.25,12.44,331.24]],[[-121.25,12.44,330.77],[-108.35,12.44,330.65]]],chimneys:[[-124.20,11.4,14.65,329.85],[-113.50,10.6,12.65,330.10]]},
   {id:259,rCol:'#865c47',ridges:[[[-90.60,12.60,333.05],[-75.45,12.60,333.23]]],chimneys:[[-87.20,10.8,13.55,332.45],[-79.10,10.8,13.55,333.85]]},{id:260,ridges:[[[-83.27,12.31,389.59],[-77.26,12.31,389.77]]],chimneys:[[-81.40,10.8,13.25,388.85]]},
   {id:262,ridges:[[[-79.80,9.25,423.50],[-76.00,9.25,423.50]],[[-73.99,9.12,426.40],[-73.99,9.12,433.60]]],chimneys:[[-77.95,8.0,10.10,423.85]]},{id:263,ridges:[[[-44.07,12.67,329.83],[-30.24,12.67,330.41]]],chimneys:[[-39.85,11.0,13.65,329.10],[-32.40,11.0,13.65,331.15]]},
   {id:264,ridges:[[[-57.56,12.85,363.49],[-32.98,12.85,363.54]]],chimneys:[[-51.80,11.2,13.85,362.75],[-38.70,11.2,13.85,364.30]]},{id:265,ridges:[[[-57.34,9.18,401.91],[-37.59,9.18,402.21]]],chimneys:[[-52.10,7.9,10.15,401.20],[-42.60,7.9,10.15,402.95]]},
   {id:266,ridges:[[[-129.95,9.39,470.19],[-100.95,9.39,470.40]]],chimneys:[[-122.40,8.1,10.35,469.45],[-107.80,8.1,10.35,471.15]]},{id:267,ridges:[[[-123.34,13.05,438.24],[-117.09,13.05,438.44]]],chimneys:[[-120.95,11.3,14.02,437.45]]},
   {id:268,ridges:[],chimneys:[[-25.50,8.0,10.18,396.64],[-15.54,8.0,10.18,408.50]]},{id:269,ridges:[[[-190.50,8.22,332.90],[-178.50,8.22,332.90]]],chimneys:[[-188.10,7.2,9.35,336.35],[-180.50,7.2,9.35,336.60]]},
   {id:801,ridges:[[[-149.19,11.82,337.54],[-146.85,11.82,337.48]],[[-144.55,11.82,337.42],[-142.25,11.82,337.36]]],chimneys:[[-148.10,10.4,12.75,336.60]]},{id:802,ridges:[[[-153.15,9.91,362.04],[-151.02,9.97,361.96]]],chimneys:[[-152.20,8.4,10.98,360.85]]},
   {id:803,ridges:[[[-164.48,8.91,406.39],[-135.96,8.87,405.10]]],chimneys:[[-156.80,7.7,9.88,405.35],[-143.20,7.7,9.88,406.10]]},{id:804,ridges:[[[-157.75,9.13,427.35],[-149.33,9.13,427.56]]],chimneys:[[-154.60,7.6,10.12,426.55]]}
  ]){
   const rCol=v.rCol||'#525958';
   for(const [ra,rb] of v.ridges){
    const len=Math.hypot(rb[0]-ra[0],rb[2]-ra[2]),nC=Math.max(2,Math.floor(len/2.8)+1),yaw=Math.atan2(-(rb[2]-ra[2]),rb[0]-ra[0]);
    addBm('landmark-polish-villa-ridge-tiles',[ra[0],ra[1]+0.04,ra[2]],[rb[0],rb[1]+0.04,rb[2]],0.24,0.14,rCol,25,v.id);
    for(let i=0;i<nC;i++){const t=nC===1?0.5:i/(nC-1),isE=i===0||i===nC-1;addB('landmark-polish-villa-ridge-tiles',ra[0]+(rb[0]-ra[0])*t,ra[1]+(rb[1]-ra[1])*t+(isE?0.11:0.08),ra[2]+(rb[2]-ra[2])*t,isE?0.22:0.14,isE?0.18:0.10,0.30,yaw,rCol,25,v.id);}
   }
   for(const [cx,y0,y1,cz] of v.chimneys){addB('landmark-polish-villa-chimney-shaft',cx,0.5*(y0+y1),cz,0.54,y1-y0,0.54,0,'#6e7169',30,v.id);addB('landmark-polish-villa-chimney-cap',cx,y1+0.06,cz,0.68,0.12,0.68,0,'#c7c5b9',24,v.id);addB('landmark-polish-villa-chimney-pot',cx-0.11,y1+0.20,cz,0.16,0.22,0.16,0,'#3c4140',29,v.id);addB('landmark-polish-villa-chimney-pot',cx+0.11,y1+0.20,cz,0.16,0.22,0.16,0,'#3c4140',29,v.id);}
  }
  const winMesh=buildWindowFrameMesh();
  for(const [id,yaw,w,h,pts] of [
   [258,-3.128,1.65,1.43,[[-122.27,6.31,321.42],[-118.71,6.31,321.37],[-115.14,6.31,321.32],[-111.57,6.31,321.27],[-122.27,9.16,321.42],[-118.71,9.16,321.37],[-115.14,9.16,321.32],[-111.57,9.16,321.27]]],[258,0.014,1.65,1.43,[[-122.01,6.31,340.30],[-111.32,6.31,340.15],[-122.01,9.16,340.30],[-118.45,9.16,340.25],[-114.88,9.16,340.20],[-111.32,9.16,340.15]]],
   [258,1.585,1.51,1.31,[[-107.86,6.31,325.79],[-107.73,6.31,335.53],[-107.86,9.16,325.79],[-107.73,9.16,335.53]]],[259,-3.139,1.36,1.43,[[-91.22,6.44,324.65],[-88.26,6.44,324.64],[-85.30,6.44,324.63],[-91.22,9.29,324.65],[-88.26,9.29,324.64],[-85.30,9.29,324.63]]],
   [259,0.003,1.36,1.43,[[-88.21,6.44,341.66],[-79.33,6.44,341.64],[-88.21,9.29,341.66],[-85.25,9.29,341.65],[-82.29,9.29,341.64],[-79.33,9.29,341.64]]],[259,-1.568,1.18,1.31,[[-94.61,6.44,328.77],[-94.61,9.29,328.77]]],[259,1.574,1.18,1.31,[[-75.94,6.44,337.51],[-75.94,9.29,337.51]]],
   [260,0.001,1.04,1.25,[[-83.42,6.67,392.82],[-80.26,6.67,392.82]]],[260,-3.141,0.69,1.36,[[-83.84,9.53,384.34],[-81.53,9.53,384.34],[-79.01,9.53,384.33],[-76.70,9.53,384.33]]],[260,0.001,0.69,1.36,[[-83.41,9.53,395.03],[-82.05,9.53,395.03],[-78.48,9.53,395.03],[-77.11,9.53,395.02]]],
   [260,-1.570,1.14,1.29,[[-85.57,6.68,386.51],[-85.57,6.68,389.68]]],[260,-1.570,0.81,1.36,[[-85.57,9.53,386.51],[-85.57,9.53,389.68]]],[260,1.571,1.14,1.29,[[-74.96,6.68,386.51],[-74.96,6.68,389.68]]],[260,1.571,0.81,1.36,[[-74.96,9.53,386.51],[-74.96,9.53,389.68]]],
   [262,-3.137,1.23,1.14,[[-83.96,6.77,417.66],[-80.97,6.77,417.65],[-77.98,6.77,417.63],[-74.99,6.77,417.62]]],[262,0.005,1.23,1.14,[[-83.91,6.77,429.09],[-80.92,6.77,429.08],[-77.93,6.77,429.06],[-74.94,6.77,429.05]]],[262,1.576,2.42,1.14,[[-71.93,6.77,420.41],[-71.88,6.77,429.92]]],
   [263,-1.598,0.92,1.58,[[-43.42,6.82,326.43],[-43.46,6.82,328.20],[-43.51,6.82,329.97],[-43.56,6.82,331.74],[-43.61,6.82,333.51],[-43.42,9.63,326.43],[-43.46,9.63,328.20],[-43.51,9.63,329.97],[-43.56,9.63,331.74],[-43.61,9.63,333.51]]],
   [263,-0.028,0.83,1.58,[[-42.07,6.82,334.40],[-32.49,6.82,334.67],[-42.07,9.63,334.40],[-38.88,9.63,334.49],[-35.68,9.63,334.58],[-32.49,9.63,334.67]]],
   [263,1.543,0.83,1.58,[[-30.86,6.82,332.52],[-30.74,6.82,328.07],[-30.86,9.63,332.52],[-30.74,9.63,328.07],[-26.88,6.82,324.53],[-26.80,6.82,321.69]]],
   [263,3.114,0.92,1.58,[[-36.38,6.82,325.77],[-39.20,6.82,325.69],[-42.02,6.82,325.62],[-36.38,9.63,325.77],[-39.20,9.63,325.69],[-42.02,9.63,325.62]]],
   [263,3.115,0.90,0.60,[[-40.86,11.89,326.42],[-37.06,11.89,326.53],[-33.26,11.89,326.63]]],[263,-0.027,0.90,0.60,[[-41.06,11.89,333.65],[-37.26,11.89,333.75],[-33.46,11.89,333.86]]],[263,-1.598,0.84,0.83,[[-43.53,11.74,329.97]]],
   [264,-3.130,1.61,1.43,[[-52.85,6.69,351.14],[-52.85,9.54,351.14]]],[264,0.012,1.61,1.43,[[-48.84,6.69,376.02],[-45.12,6.69,375.98],[-41.41,6.69,375.94],[-48.84,9.54,376.02],[-45.12,9.54,375.98],[-41.41,9.54,375.94]]],[264,-1.559,1.86,1.31,[[-57.04,6.69,357.22],[-57.04,9.54,357.22]]],
   [265,-3.140,1.28,1.14,[[-53.07,6.71,397.61],[-49.34,6.71,397.60],[-45.60,6.71,397.60],[-41.87,6.71,397.59]]],[265,0.002,1.28,1.14,[[-53.05,6.71,406.52],[-49.32,6.71,406.52],[-45.59,6.71,406.51],[-41.85,6.71,406.50]]],
   [265,-1.569,1.83,1.14,[[-56.87,6.71,399.81],[-56.86,6.71,404.35],[-56.85,6.71,407.23],[-56.84,6.71,413.41]]],[265,1.573,1.83,1.14,[[-38.07,6.71,399.77],[-38.06,6.71,404.31],[-51.31,6.71,407.22],[-51.29,6.71,413.40]]],
   [266,3.142,1.25,1.68,[[-123.83,7.46,465.77],[-118.25,7.46,465.77],[-112.65,7.46,465.77],[-107.07,7.46,465.77],[-127.43,7.46,466.07],[-124.57,7.46,466.07],[-104.91,7.46,465.77],[-102.69,7.46,465.77]]],
   [266,0,1.25,1.68,[[-123.83,7.46,474.83],[-118.25,7.46,474.83],[-112.65,7.46,474.83],[-107.07,7.46,474.83],[-127.43,7.46,478.13],[-124.57,7.46,478.13],[-104.91,7.46,477.13],[-102.69,7.46,477.13]]],
   [266,-1.571,1.13,1.68,[[-129.49,7.46,467.97],[-129.49,7.46,472.63],[-129.64,7.46,468.99],[-129.64,7.46,475.21]]],[266,1.571,1.13,1.68,[[-101.41,7.46,467.97],[-101.41,7.46,472.63],[-100.96,7.46,468.52],[-100.96,7.46,474.38]]],
   [267,-3.135,0.97,1.43,[[-123.63,6.89,428.45],[-120.63,6.89,428.43],[-123.63,9.78,428.45],[-120.63,9.78,428.43]]],[267,0.007,0.97,1.43,[[-120.49,6.89,448.26],[-123.50,9.78,448.28],[-120.49,9.78,448.26]]],[267,-1.564,1.27,1.31,[[-125.90,6.89,433.26],[-125.83,6.89,443.50],[-125.90,9.78,433.26],[-125.83,9.78,443.50]]],[267,1.578,1.27,1.31,[[-118.29,6.89,433.21],[-118.22,6.89,443.45],[-118.29,9.78,433.21],[-118.22,9.78,443.45]]],
   [268,3.142,1.35,1.17,[[-27.35,6.79,391.28],[-23.74,6.79,391.28],[-20.14,6.79,391.28],[-16.53,6.79,391.28]]],[268,0,1.35,1.17,[[-27.35,6.79,402.01],[-23.74,6.79,402.01],[-20.14,6.79,402.01],[-16.53,6.79,402.01]]],[268,0,1.26,1.17,[[-16.58,6.79,413.88],[-14.49,6.79,413.88]]],[268,-1.571,1.89,1.17,[[-31.02,6.79,399.39],[-18.22,6.79,402.87],[-18.22,6.79,410.34]]],[268,1.571,1.89,1.17,[[-12.86,6.79,402.87],[-12.86,6.79,410.34]]],
   [269,-3.130,1.22,1.57,[[-174.79,6.21,329.01],[-180.32,6.21,329.07],[-185.86,6.21,329.14],[-191.40,6.21,329.21]]],[269,0.013,1.15,1.57,[[-186.10,6.21,339.19],[-181.00,6.21,339.13]]],[269,1.582,1.22,1.57,[[-171.90,6.21,342.56],[-171.96,6.21,337.11],[-172.02,6.21,331.66]]],[269,-1.559,1.22,1.57,[[-197.20,6.21,336.10],[-197.13,6.21,342.04]]],
   [801,0.062,1.11,1.25,[[-149.13,6.18,341.77],[-145.47,6.18,341.54]]],[801,-3.079,0.73,1.36,[[-150.32,9.04,330.58],[-147.63,9.04,330.41],[-144.70,9.04,330.23],[-142.02,9.04,330.06]]],[801,0.062,0.73,1.36,[[-149.42,9.04,344.84],[-146.74,9.04,344.68],[-143.81,9.04,344.49]]],[801,-1.508,1.57,1.29,[[-152.14,6.19,333.61],[-151.88,6.19,337.84]]],[801,-1.508,1.11,1.36,[[-152.14,9.04,333.61],[-151.88,9.04,337.84]]],[801,-1.508,1.87,1.36,[[-151.63,9.04,341.78]]],[801,0.062,1.06,0.59,[[-145.64,11.95,338.83]]],
   [802,-3.065,1.28,1.48,[[-155.99,6.54,357.60],[-152.40,6.54,357.32],[-148.81,6.54,357.05]]],[802,1.648,1.28,1.48,[[-146.57,6.54,358.87],[-146.34,6.54,361.86],[-146.13,6.54,364.65]]],[802,-1.494,1.28,1.48,[[-157.51,6.54,365.08],[-157.74,6.54,362.09],[-157.96,6.54,359.30]]],[802,0.077,1.70,1.48,[[-147.25,6.54,366.29]]],[802,0.077,1.10,2.04,[[-149.67,6.31,366.06]]],
   [804,3.142,1.00,1.14,[[-157.86,6.56,441.31],[-155.33,6.56,441.31],[-152.80,6.56,441.31],[-150.27,6.56,441.31],[-147.74,6.56,441.31]]],[804,0,1.00,1.14,[[-157.86,6.56,446.54],[-155.33,6.56,446.54],[-150.27,6.56,446.54],[-147.74,6.56,446.54]]],[804,0,1.15,2.05,[[-152.80,6.26,446.54]]],[804,-1.571,0.95,1.14,[[-160.76,6.56,442.59],[-160.76,6.56,445.26]]],[804,1.571,0.95,1.14,[[-144.84,6.56,442.59],[-144.84,6.56,445.26]]]
  ])for(const [px,py,pz] of pts)push('landmark-polish-villa-window-trim',winMesh,boxMatrix(px,py-oh(terrain,id,px,pz),pz,w,h,1,yaw),'#d8d6ca',24,id);
  for(const st of [{id:266,x:-115.45,z:475.70},{id:804,x:-152.80,z:447.70}])for(let s=0;s<3;s++)addGB('landmark-polish-villa-steps',st.x,st.z+(0.84-s*0.34),-0.06,0.14+s*0.13,2.30-s*0.12,0.38,0,'#b3b1a5',21,st.id);
 }
 // Bridges & Causeway
 {
  const pathPts=[[-403.88,50.19],[-396.78,53.85],[-388.96,59.33],[-383.33,67.45]],GRAN='#b3b1a5',TIMB='#7a624a',MET='#4d5452';
  for(const side of [-1,1]){
   const edgePts=pathPts.map((pt,idx)=>{const pr=pathPts[Math.max(0,idx-1)],nxP=pathPts[Math.min(3,idx+1)],tx=nxP[0]-pr[0],tz=nxP[1]-pr[1],l=Math.hypot(tx,tz)||1;return [pt[0]+(-tz/l)*side*3.05,pt[1]+(tx/l)*side*3.05];});
   for(let i=0;i<edgePts.length-1;i++){
    const a=edgePts[i],b=edgePts[i+1],bays=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/3.2));
    for(let k=0;k<bays;k++){const t0=k/bays,t1=(k+1)/bays,p0=[a[0]+(b[0]-a[0])*t0,a[1]+(b[1]-a[1])*t0],p1=[a[0]+(b[0]-a[0])*t1,a[1]+(b[1]-a[1])*t1],ha=th(terrain,p0[0],p0[1]),hb=th(terrain,p1[0],p1[1]);addBm('landmark-polish-westgate-causeway-parapet',[p0[0],ha+0.08,p0[1]],[p1[0],hb+0.08,p1[1]],0.28,0.36,GRAN,21,451);addBm('landmark-polish-westgate-causeway-parapet',[p0[0],ha+0.72,p0[1]],[p1[0],hb+0.72,p1[1]],0.22,0.12,GRAN,21,451);addBm('landmark-polish-westgate-causeway-parapet',[p0[0],ha+0.45,p0[1]],[p1[0],hb+0.45,p1[1]],0.14,0.12,GRAN,21,451);addGB('landmark-polish-westgate-causeway-parapet',p0[0],p0[1],-0.08,0.82,0.32,0.32,0,GRAN,21,451);}
    if(i===edgePts.length-2)addGB('landmark-polish-westgate-causeway-parapet',b[0],b[1],-0.08,0.84,0.34,0.34,0,GRAN,21,451);
   }
  }
  const emitSpanBridge=(id,kPref,sx,sz,ex,ez,tS,tE,nSpan,baseTop,sW,tW,rOff,rW,pS,abW,abH,abD,yAb,pY,pH,pD,eOff,eY,eH,eD)=>{
   const len=Math.hypot(ex-sx,ez-sz),ux=(ex-sx)/len,uz=(ez-sz)/len,px=-uz,pz=ux,yaw=Math.atan2(-uz,ux),cmb=u=>baseTop+0.26*Math.sin(Math.PI*u);
   for(let i=0;i<nSpan;i++){
    const u0=i/nSpan,u1=(i+1)/nSpan,t0=tS+(tE-tS)*u0,t1=tS+(tE-tS)*u1,ax=sx+(ex-sx)*t0,az=sz+(ez-sz)*t0,bx=sx+(ex-sx)*t1,bz=sz+(ez-sz)*t1,top0=cmb(u0),top1=cmb(u1);
    addBm(kPref+'stone',[ax,top0-0.15,az],[bx,top1-0.15,bz],sW,0.30,GRAN,21,id);addBm(kPref+'timber',[ax,top0-(id===472?0.015:0.02),az],[bx,top1-(id===472?0.015:0.02),bz],tW,0.06,TIMB,20,id);
    for(const side of [-1,1]){const lx0=ax+px*side*rOff,lz0=az+pz*side*rOff,lx1=bx+px*side*rOff,lz1=bz+pz*side*rOff;addBm(kPref+'rails',[lx0,top0+0.95,lz0],[lx1,top1+0.95,lz1],rW,0.06,MET,29,id);addBm(kPref+'rails',[lx0,top0+0.50,lz0],[lx1,top1+0.50,lz1],0.04,0.04,MET,29,id);addB(kPref+'rails',lx0,top0+0.48,lz0,pS,0.96,pS,yaw,MET,29,id);if(i===nSpan-1)addB(kPref+'rails',lx1,top1+0.48,lz1,pS,0.96,pS,yaw,MET,29,id);}
   }
   for(const [tAb,eSign] of [[tS,-1],[tE,1]]){const abX=sx+(ex-sx)*tAb,abZ=sz+(ez-sz)*tAb;addB(kPref+'stone',abX,yAb,abZ,abW,abH,abD,yaw,GRAN,21,id);for(const side of [-1,1]){const pxO=abX+px*side*(id===472?2.15:2.12),pzO=abZ+pz*side*(id===472?2.15:2.12);addB(kPref+'stone',pxO,pY,pzO,pD[0],pH,pD[1],yaw,GRAN,21,id);addB(kPref+'stone',pxO+ux*eSign*eOff[0],eY,pzO+uz*eSign*eOff[0],eOff[1],eH,eD,yaw,GRAN,21,id);}}
  };
  emitSpanBridge(472,'landmark-polish-langrun472-bridge-',58.8,-484.3,53.2,-495.5,0,1,12,1.30,4.40,3.80,2.10,0.075,0.07,1.10,1.66,4.90,0.48,0.65,1.90,[0.54,0.48],[0.52,0.62],0.45,1.60,0.38);
  emitSpanBridge(477,'landmark-polish-langrun-se-bridge-',67.554,-369.356,67.315,-356.476,0.28,0.96,10,0.17,4.24,3.68,2.04,0.07,0.065,0.90,1.33,4.64,-0.485,0.25,1.65,[0.52,0.44],[0.42,0.56],-0.15,1.15,0.36);
 }
 // Yannan 258 Dormers
 {
  const zF=0.975,zR=-0.975,zRf=1.14,zRb=-1.45,hw=0.91,hr=1.06,rh=0.50,eh=-0.05,th=0.095,tymp=new Geo.Geometry(),pRoof=new Geo.Geometry();
  tymp.tri([-hw,0,zF],[hw,0,zF],[0,rh,zF]);tymp.tri([hw,0,zR],[-hw,0,zR],[0,rh,zR]);tymp.quad([-hw,0,zF],[0,rh,zF],[0,rh,zR],[-hw,0,zR]);tymp.quad([0,rh,zF],[hw,0,zF],[hw,0,zR],[0,rh,zR]);tymp.quad([-hw,0,zR],[hw,0,zR],[hw,0,zF],[-hw,0,zF]);
  for(const s of [-1,1]){const a0=[0,rh+th,zRf],a1=[0,rh+th,zRb],b0=[s*hr,eh+th,zRf],b1=[s*hr,eh+th,zRb],c0=[0,rh,zRf],c1=[0,rh,zRb],d0=[s*hr,eh,zRf],d1=[s*hr,eh,zRb];if(s>0){pRoof.quad(a0,b0,b1,a1);pRoof.quad(c1,d1,d0,c0);pRoof.quad(a0,c0,d0,b0);pRoof.quad(b1,d1,c1,a1);pRoof.quad(b0,d0,d1,b1);}else{pRoof.quad(a1,b1,b0,a0);pRoof.quad(c0,d0,d1,c1);pRoof.quad(b0,d0,c0,a0);pRoof.quad(a1,c1,d1,b1);pRoof.quad(b1,d1,d0,b0);}}
  for(const [dz,fd] of [[323.75,-1],[337.75,1]]){
   const yaw=fd<0?Math.PI:0;
   for(const dx of [-119.60,-112.40]){
    const fz=dz+fd*0.95,oy=oh(terrain,258,dx,dz),apex=[dx,12.86,dz+fd*zRf];
    addB('landmark-polish-yannan258-dormers',dx,11.72,dz,1.82,1.18,1.95,0,'#a4a49b',18,258);addB('landmark-polish-yannan258-dormers',dx,11.82,fz+fd*0.03,1.16,0.88,0.08,0,'#5b6b68',5,258);
    addB('landmark-polish-yannan258-dormers',dx,11.82,fz+fd*0.06,0.05,0.90,0.07,0,'#d8d6ca',24,258);addB('landmark-polish-yannan258-dormers',dx,12.28,fz+fd*0.06,1.24,0.06,0.09,0,'#d8d6ca',24,258);addB('landmark-polish-yannan258-dormers',dx,11.35,fz+fd*0.07,1.28,0.08,0.14,0,'#b3b4a9',21,258);
    push('landmark-polish-yannan258-dormer-gable',tymp,boxMatrix(dx,12.31-oy,dz,1,1,1,yaw),'#a4a49b',18,258);push('landmark-polish-yannan258-dormer-roof',pRoof,boxMatrix(dx,12.31-oy,dz,1,1,1,yaw),'#966c51',19,258);
    addBm('landmark-polish-yannan258-dormers',apex,[dx,12.86,dz+fd*zRb],0.20,0.11,'#865c47',25,258);
    for(const sx of [-1,1])addBm('landmark-polish-yannan258-dormers',[dx+sx*hr,12.28,dz+fd*zRf],apex,0.11,0.10,'#83483c',20,258);
   }
  }
 }
 // Luce 144
 {
  const cx=-40.69545,cz=-155.09135,a0=Math.atan2(-153.36-cz,-44.94-cx),cols=Array.from({length:8},(_,k)=>{const a=a0-k*(Math.PI/4);return [cx+4.59*Math.cos(a),cz+4.59*Math.sin(a)];});
  for(let k=0;k<8;k++){
   const a=cols[k],b=cols[(k+1)%8],mx=0.5*(a[0]+b[0]),mz=0.5*(a[1]+b[1]),dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),yaw=Math.atan2(-dz,dx),inL=Math.hypot(cx-mx,cz-mz)||1,ix=(cx-mx)/inL,iz=(cz-mz)/inL;
   addB('landmark-polish-luce144-caihua',mx,7.10,mz,len-0.30,0.16,0.22,yaw,'#3a635e',24,144);addB('landmark-polish-luce144-caihua',mx,7.10,mz,len*0.42,0.14,0.24,yaw,'#3c5268',24,144);addB('landmark-polish-luce144-caihua',mx,7.01,mz,len-0.34,0.04,0.24,yaw,'#b59a5b',24,144);
   addB('landmark-polish-luce144-lattice',mx,6.56,mz,len-0.28,0.06,0.09,yaw,'#4e695a',29,144);addB('landmark-polish-luce144-lattice',mx,6.94,mz,len-0.28,0.06,0.09,yaw,'#4e695a',29,144);
   for(const frac of [-0.38,-0.20,0,0.20,0.38])addB('landmark-polish-luce144-lattice',mx+dx*frac,6.75,mz+dz*frac,0.045,0.38,0.06,yaw,'#4e695a',29,144);
   if(k===7)continue;
   const bx=mx+ix*0.26,bz=mz+iz*0.26,bLen=len-0.56;
   addB('landmark-polish-luce144-benches',bx,4.06,bz,bLen,0.065,0.46,yaw,'#8a4a3a',20,144);addB('landmark-polish-luce144-benches',bx-ix*0.19,4.35,bz-iz*0.19,bLen,0.52,0.06,yaw,'#7b382d',24,144);addB('landmark-polish-luce144-benches',bx-ix*0.19,4.62,bz-iz*0.19,bLen+0.06,0.07,0.09,yaw,'#7b382d',24,144);
   for(const frac of [-0.42,0,0.42])addB('landmark-polish-luce144-benches',bx+dx*frac,3.83,bz+dz*frac,0.07,0.44,0.42,yaw,'#7b382d',24,144);
  }
 }
 // Zhibeizi 290 & Honghu 337/339
 for(const [a,b] of [[[367.06,465.40],[367.60,449.20]],[[367.60,449.20],[391.40,448.10]],[[391.40,448.10],[393.00,494.60]],[[393.00,494.60],[373.40,495.45]],[[368.12,486.40],[368.45,495.60]]]){addCurb('landmark-polish-zhibeizi-walls',a,b,0.36,-0.10,0.28,'#8d8d84',21,290,4.5);addCurb('landmark-polish-zhibeizi-walls',a,b,0.30,0.28,2.26,'#9a9a91',18,290,4.5);addCurb('landmark-polish-zhibeizi-walls',a,b,0.40,2.26,2.42,'#575b56',25,290,4.5);}
 for(const [gx,gz] of [[368.65,495.58],[373.25,495.45]]){addGB('landmark-polish-zhibeizi-walls',gx,gz,-0.10,2.58,0.56,0.56,0,'#9a9a91',18,290);addGB('landmark-polish-zhibeizi-walls',gx,gz,2.58,2.74,0.68,0.68,0,'#575b56',25,290);}
 const zMin=-384.8,zMax=-366.8,zMid=0.5*(zMin+zMax),zLen=zMax-zMin,xMin=-293.2,xMax=-265.6,xMid=0.5*(xMin+xMax),xLen=xMax-xMin;
 for(const [tx,tw,y0,y1,col] of [[-293.68,1.12,-0.25,0.38,'#c5c5bc'],[-292.60,1.04,-0.40,0.08,'#b4b4ab'],[-291.50,1.16,-0.62,-0.22,'#c5c5bc']]){addB('landmark-polish-honghu-terrace',tx,0.5*(y0+y1),zMid,tw,y1-y0,zLen,0,col,21,337);addB('landmark-polish-honghu-terrace',tx+tw*0.5-0.08,y1+0.03,zMid,0.16,0.06,zLen+0.04,0,'#9f9f96',21,337);}
 for(const ez of [zMin,zMax])addB('landmark-polish-honghu-terrace',-292.60,-0.08,ez,3.30,0.96,0.24,0,'#9f9f96',21,337);
 for(const [tz,td,y0,y1,col] of [[-410.00,1.30,-0.25,0.32,'#c5c5bc'],[-408.70,1.30,-0.40,0.02,'#b4b4ab'],[-407.30,1.50,-0.62,-0.26,'#c5c5bc']]){addB('landmark-polish-honghu-terrace',xMid,0.5*(y0+y1),tz,xLen,y1-y0,td,0,col,21,339);addB('landmark-polish-honghu-terrace',xMid,y1+0.03,tz+td*0.5-0.08,xLen+0.04,0.06,0.16,0,'#9f9f96',21,339);}
 for(const bx of [-293.1,-284.0,-274.8,-265.7])addB('landmark-polish-honghu-terrace',bx,0.02,-406.75,0.34,0.52,0.34,0,'#c5c5bc',21,339);
 return stats;
}
Y.CampusLandmarkPolish={handles,fit,emit};
})();

// 8. CampusFacadePolish
(()=>{
const BARCODE_KEYS=new Set(['v30-v17-glass','v30-v17-window-frame','v30-v17-lattice']),BARCODE_IDS=new Set([352,377]),DORM_45_IDS=new Set([139,140,141]);
const BOYA_RE=/^080-.*(?:-box|aperture-boundary-#91958e-13)$/,DORM45_RE=/^(?:044|045|046)-/,LAW102_RE=/^law102-/,SCI3_RETAINED_RE=/^science3-east119-retained-.*-v30-walls-8-/;
const RETIRED_V30_SIGN_PIDS=new Set([163,200,189,20,90,119,318]),RETIRED_SIGN_BUCKETS=new Set(['v30-clipped-20-lawcourt-#ffffff|8|0','058-south-porch-provisional-plane','018-west-entry-plane','v30-v16-west-flank-name','v30-clipped-247-yanyuantower-#ffffff|8|0']);
const SILL_RUNS = new Float64Array([8,422.142,1.817,208.679,2.91,1.6192,8,403.411,1.817,213.74,2.91,0.0484,8,408.796,1.817,213.479,2.91,0.0484,8,414.181,1.817,213.218,2.91,0.0484,8,419.566,1.817,212.957,2.91,0.0484,8,378.514,1.817,214.848,42.918,0.044,8,356.066,1.817,212.23,2.91,-1.527,8,352.171,1.817,208.963,2.91,0.0434,8,347.893,1.817,201.062,2.91,-1.5258,8,348.132,1.817,206.387,2.91,-1.5258,8,346.881,1.817,179.808,35.484,-1.5228,8,355.396,1.817,160.718,2.91,-3.0979,8,349.178,1.817,160.99,2.91,-3.0979,8,358.052,1.817,152.21,2.91,-1.5269,8,358.299,1.817,157.85,2.91,-1.5269,8,378.177,1.817,148.413,38.799,-3.0976,8,398.609,1.817,151.558,2.91,1.615,8,401.77,1.817,155.297,2.91,-3.0982,8,409.307,1.817,187.29,2.91,1.6151,8,407.99,1.817,157.587,2.91,1.6151,8,416.993,1.817,191.438,13.014,-3.0976,8,424.952,1.817,197.826,11.772,1.6158,8,361.42,1.817,184.867,25.047,1.6319,8,375.592,1.817,197.229,25.37,-3.081,8,388.153,1.817,183.246,25.047,-1.5097,8,373.98,1.817,170.884,25.37,0.0606,8,422.142,6.907,208.679,2.91,1.6192,8,403.411,6.907,213.74,2.91,0.0484,8,408.796,6.907,213.479,2.91,0.0484,8,414.181,6.907,213.218,2.91,0.0484,8,419.566,6.907,212.957,2.91,0.0484,8,378.514,6.907,214.848,42.918,0.044,8,356.066,6.907,212.23,2.91,-1.527,8,352.171,6.907,208.963,2.91,0.0434,8,347.893,6.907,201.062,2.91,-1.5258,8,348.132,6.907,206.387,2.91,-1.5258,8,346.881,6.907,179.808,35.484,-1.5228,8,355.396,6.907,160.718,2.91,-3.0979,8,349.178,6.907,160.99,2.91,-3.0979,8,358.052,6.907,152.21,2.91,-1.5269,8,358.299,6.907,157.85,2.91,-1.5269,8,378.177,6.907,148.413,38.799,-3.0976,8,398.609,6.907,151.558,2.91,1.615,8,401.77,6.907,155.297,2.91,-3.0982,8,416.993,6.907,191.438,13.014,-3.0976,8,424.952,6.907,197.826,11.772,1.6158,8,361.42,6.907,184.867,25.047,1.6319,8,375.592,6.907,197.229,25.37,-3.081,8,388.153,6.907,183.246,25.047,-1.5097,8,373.98,6.907,170.884,25.37,0.0606,8,422.142,11.997,208.679,2.91,1.6192,8,403.411,11.997,213.74,2.91,0.0484,8,408.796,11.997,213.479,2.91,0.0484,8,414.181,11.997,213.218,2.91,0.0484,8,419.566,11.997,212.957,2.91,0.0484,8,378.514,11.997,214.848,42.918,0.044,8,356.066,11.997,212.23,2.91,-1.527,8,352.171,11.997,208.963,2.91,0.0434,8,347.893,11.997,201.062,2.91,-1.5258,8,348.132,11.997,206.387,2.91,-1.5258,8,346.881,11.997,179.808,35.484,-1.5228,8,355.396,11.997,160.718,2.91,-3.0979,8,349.178,11.997,160.99,2.91,-3.0979,8,358.052,11.997,152.21,2.91,-1.5269,8,358.299,11.997,157.85,2.91,-1.5269,8,378.177,11.997,148.413,38.799,-3.0976,8,398.609,11.997,151.558,2.91,1.615,8,401.77,11.997,155.297,2.91,-3.0982,8,416.993,11.997,191.438,13.014,-3.0976,8,424.952,11.997,197.826,11.772,1.6158,8,361.42,11.997,184.867,25.047,1.6319,8,375.592,11.997,197.229,25.37,-3.081,8,388.153,11.997,183.246,25.047,-1.5097,8,373.98,11.997,170.884,25.37,0.0606,8,422.142,17.087,208.679,2.91,1.6192,8,403.411,17.087,213.74,2.91,0.0484,8,408.796,17.087,213.479,2.91,0.0484,8,414.181,17.087,213.218,2.91,0.0484,8,419.566,17.087,212.957,2.91,0.0484,8,378.514,17.087,214.848,42.918,0.044,8,356.066,17.087,212.23,2.91,-1.527,8,352.171,17.087,208.963,2.91,0.0434,8,347.893,17.087,201.062,2.91,-1.5258,8,348.132,17.087,206.387,2.91,-1.5258,8,346.881,17.087,179.808,35.484,-1.5228,8,355.396,17.087,160.718,2.91,-3.0979,8,349.178,17.087,160.99,2.91,-3.0979,8,358.052,17.087,152.21,2.91,-1.5269,8,358.299,17.087,157.85,2.91,-1.5269,8,378.177,17.087,148.413,38.799,-3.0976,8,398.609,17.087,151.558,2.91,1.615,8,401.77,17.087,155.297,2.91,-3.0982,8,416.993,17.087,191.438,13.014,-3.0976,8,424.952,17.087,197.826,11.772,1.6158,8,361.42,17.087,184.867,25.047,1.6319,8,375.592,17.087,197.229,25.37,-3.081,8,388.153,17.087,183.246,25.047,-1.5097,8,373.98,17.087,170.884,25.37,0.0606,8,422.142,22.177,208.679,2.91,1.6192,8,403.411,22.177,213.74,2.91,0.0484,8,408.796,22.177,213.479,2.91,0.0484,8,414.181,22.177,213.218,2.91,0.0484,8,419.566,22.177,212.957,2.91,0.0484,8,378.514,22.177,214.848,42.918,0.044,8,356.066,22.177,212.23,2.91,-1.527,8,352.171,22.177,208.963,2.91,0.0434,8,347.893,22.177,201.062,2.91,-1.5258,8,348.132,22.177,206.387,2.91,-1.5258,8,346.881,22.177,179.808,35.484,-1.5228,8,355.396,22.177,160.718,2.91,-3.0979,8,349.178,22.177,160.99,2.91,-3.0979,8,358.052,22.177,152.21,2.91,-1.5269,8,358.299,22.177,157.85,2.91,-1.5269,8,378.177,22.177,148.413,38.799,-3.0976,8,398.609,22.177,151.558,2.91,1.615,8,401.77,22.177,155.297,2.91,-3.0982,8,408.648,22.177,172.438,32.643,1.6151,8,416.993,22.177,191.438,13.014,-3.0976,8,424.952,22.177,197.826,11.772,1.6158,8,361.42,22.177,184.867,25.047,1.6319,8,375.592,22.177,197.229,25.37,-3.081,8,388.153,22.177,183.246,25.047,-1.5097,8,373.98,22.177,170.884,25.37,0.0606,15,238.306,1.434,327.395,2.556,-3.0879,15,239.785,1.434,323.853,2.91,-1.5142,15,237.919,1.434,320.497,2.551,0.0569,15,234.473,1.434,291.576,12.66,-1.5153,15,235.932,1.434,317.948,2.91,-1.5154,15,236.856,1.434,334.585,12.266,-1.5154,15,237.055,1.434,304.916,2.551,-3.0847,15,238.559,1.434,301.791,2.91,-1.5159,15,236.723,1.434,298.857,2.551,0.0569,15,235.263,1.434,279.573,7.542,-1.5154,15,233.119,1.434,266.265,2.91,-1.5162,15,233.418,1.434,271.739,2.91,-1.5162,15,234.135,1.434,258.948,7.97,-1.5168,15,232.107,1.434,247.34,11.768,-1.5174,15,230.262,1.434,237.857,2.91,-1.5197,15,231.922,1.434,234.753,2.515,-3.0902,15,233.439,1.434,232.267,2.91,-1.5178,15,252.077,1.434,228.728,2.91,-3.0902,15,246.737,1.434,229.003,2.91,-3.0902,15,241.397,1.434,229.278,2.91,-3.0902,15,236.057,1.434,229.553,2.91,-3.0902,15,276.286,1.434,230.823,40.948,-3.0902,15,300.862,1.434,233.041,7.461,2.333,15,311.408,1.434,235.897,12.883,-3.0867,15,319.803,1.434,250.611,28.024,1.6264,15,301.892,1.434,266.776,2.91,0.0551,15,307.226,1.434,266.481,2.91,0.0551,15,312.559,1.434,266.187,2.91,0.0551,15,317.893,1.434,265.893,2.91,0.0551,15,299.968,1.434,278.775,22.047,1.6262,15,298.209,1.434,290.934,2.91,0.0544,15,296.09,1.434,293.487,2.91,1.6268,15,297.239,1.434,314.179,34.768,1.6262,15,296.121,1.434,332.556,2.91,0.0542,15,294.391,1.434,336.774,2.91,1.6267,15,272.674,1.434,342.265,42.339,0.055,15,243.995,1.434,341.305,11.805,0.0549,15,269.504,1.434,299.567,27.374,0.0439,15,284.626,1.434,311.139,22.605,-1.5264,15,270.59,1.434,323.991,27.373,-3.0977,15,255.468,1.434,312.419,22.605,1.6152,15,263.087,1.434,253.738,31.294,0.048,15,280.189,1.434,266.398,25.495,-1.5226,15,264.384,1.434,280.638,31.294,-3.0936,15,247.282,1.434,267.978,25.495,1.619,15,238.306,5.788,327.395,2.556,-3.0879,15,239.785,5.788,323.853,2.91,-1.5142,15,237.919,5.788,320.497,2.551,0.0569,15,234.473,5.788,291.576,12.66,-1.5153,15,235.647,5.788,312.811,13.2,-1.5154,15,236.856,5.788,334.585,12.266,-1.5154,15,237.055,5.788,304.916,2.551,-3.0847,15,238.559,5.788,301.791,2.91,-1.5159,15,236.723,5.788,298.857,2.551,0.0569,15,235.263,5.788,279.573,7.542,-1.5154,15,233.119,5.788,266.265,2.91,-1.5162,15,233.418,5.788,271.739,2.91,-1.5162,15,234.135,5.788,258.948,7.97,-1.5168,15,232.107,5.788,247.34,11.768,-1.5174,15,230.262,5.788,237.857,2.91,-1.5197,15,231.922,5.788,234.753,2.515,-3.0902,15,233.439,5.788,232.267,2.91,-1.5178,15,252.077,5.788,228.728,2.91,-3.0902,15,246.737,5.788,229.003,2.91,-3.0902,15,241.397,5.788,229.278,2.91,-3.0902,15,236.057,5.788,229.553,2.91,-3.0902,15,276.286,5.788,230.823,40.948,-3.0902,15,300.862,5.788,233.041,7.461,2.333,15,311.408,5.788,235.897,12.883,-3.0867,15,319.803,5.788,250.611,28.024,1.6264,15,301.892,5.788,266.776,2.91,0.0551,15,307.226,5.788,266.481,2.91,0.0551,15,312.559,5.788,266.187,2.91,0.0551,15,317.893,5.788,265.893,2.91,0.0551,15,299.968,5.788,278.775,22.047,1.6262,15,298.209,5.788,290.934,2.91,0.0544,15,296.09,5.788,293.487,2.91,1.6268,15,297.239,5.788,314.179,34.768,1.6262,15,296.121,5.788,332.556,2.91,0.0542,15,294.391,5.788,336.774,2.91,1.6267,15,272.674,5.788,342.265,42.339,0.055,15,243.995,5.788,341.305,11.805,0.0549,15,269.504,5.788,299.567,27.374,0.0439,15,284.626,5.788,311.139,22.605,-1.5264,15,270.59,5.788,323.991,27.373,-3.0977,15,255.468,5.788,312.419,22.605,1.6152,15,263.087,5.788,253.738,31.294,0.048,15,280.189,5.788,266.398,25.495,-1.5226,15,264.384,5.788,280.638,31.294,-3.0936,15,247.282,5.788,267.978,25.495,1.619,15,238.306,10.142,327.395,2.556,-3.0879,15,239.785,10.142,323.853,2.91,-1.5142,15,237.919,10.142,320.497,2.551,0.0569,15,234.473,10.142,291.576,12.66,-1.5153,15,235.647,10.142,312.811,13.2,-1.5154,15,236.856,10.142,334.585,12.266,-1.5154,15,237.055,10.142,304.916,2.551,-3.0847,15,238.559,10.142,301.791,2.91,-1.5159,15,236.723,10.142,298.857,2.551,0.0569,15,235.263,10.142,279.573,7.542,-1.5154,15,233.119,10.142,266.265,2.91,-1.5162,15,233.418,10.142,271.739,2.91,-1.5162,15,234.135,10.142,258.948,7.97,-1.5168,15,232.107,10.142,247.34,11.768,-1.5174,15,230.262,10.142,237.857,2.91,-1.5197,15,231.922,10.142,234.753,2.515,-3.0902,15,233.439,10.142,232.267,2.91,-1.5178,15,252.077,10.142,228.728,2.91,-3.0902,15,246.737,10.142,229.003,2.91,-3.0902,15,241.397,10.142,229.278,2.91,-3.0902,15,236.057,10.142,229.553,2.91,-3.0902,15,276.286,10.142,230.823,40.948,-3.0902,15,300.862,10.142,233.041,7.461,2.333,15,311.408,10.142,235.897,12.883,-3.0867,15,319.803,10.142,250.611,28.024,1.6264,15,301.892,10.142,266.776,2.91,0.0551,15,307.226,10.142,266.481,2.91,0.0551,15,312.559,10.142,266.187,2.91,0.0551,15,317.893,10.142,265.893,2.91,0.0551,15,299.968,10.142,278.775,22.047,1.6262,15,298.209,10.142,290.934,2.91,0.0544,15,296.09,10.142,293.487,2.91,1.6268,15,297.239,10.142,314.179,34.768,1.6262,15,296.121,10.142,332.556,2.91,0.0542,15,294.391,10.142,336.774,2.91,1.6267,15,272.674,10.142,342.265,42.339,0.055,15,243.995,10.142,341.305,11.805,0.0549,15,269.504,10.142,299.567,27.374,0.0439,15,284.626,10.142,311.139,22.605,-1.5264,15,270.59,10.142,323.991,27.373,-3.0977,15,255.468,10.142,312.419,22.605,1.6152,15,263.087,10.142,253.738,31.294,0.048,15,280.189,10.142,266.398,25.495,-1.5226,15,264.384,10.142,280.638,31.294,-3.0936,15,247.282,10.142,267.978,25.495,1.619,15,238.306,14.496,327.395,2.556,-3.0879,15,234.337,14.496,289.142,7.785,-1.5153,15,236.856,14.496,334.585,12.266,-1.5154,15,235.263,14.496,279.573,7.542,-1.5154,15,233.119,14.496,266.265,2.91,-1.5162,15,233.418,14.496,271.739,2.91,-1.5162,15,234.135,14.496,258.948,7.97,-1.5168,15,232.107,14.496,247.34,11.768,-1.5174,15,230.262,14.496,237.857,2.91,-1.5197,15,231.922,14.496,234.753,2.515,-3.0902,15,233.439,14.496,232.267,2.91,-1.5178,15,252.077,14.496,228.728,2.91,-3.0902,15,246.737,14.496,229.003,2.91,-3.0902,15,241.397,14.496,229.278,2.91,-3.0902,15,236.057,14.496,229.553,2.91,-3.0902,15,276.286,14.496,230.823,40.948,-3.0902,15,300.862,14.496,233.041,7.461,2.333,15,311.408,14.496,235.897,12.883,-3.0867,15,319.803,14.496,250.611,28.024,1.6264,15,301.892,14.496,266.776,2.91,0.0551,15,307.226,14.496,266.481,2.91,0.0551,15,312.559,14.496,266.187,2.91,0.0551,15,317.893,14.496,265.893,2.91,0.0551,15,299.968,14.496,278.775,22.047,1.6262,15,298.209,14.496,290.934,2.91,0.0544,15,296.09,14.496,293.487,2.91,1.6268,15,296.3,14.496,297.25,0.857,1.6262,15,296.121,14.496,332.556,2.91,0.0542,15,294.391,14.496,336.774,2.91,1.6267,15,272.674,14.496,342.265,42.339,0.055,15,243.995,14.496,341.305,11.805,0.0549,15,269.504,14.496,299.567,27.374,0.0439,15,284.626,14.496,311.139,22.605,-1.5264,15,270.59,14.496,323.991,27.373,-3.0977,15,255.468,14.496,312.419,22.605,1.6152,15,263.087,14.496,253.738,31.294,0.048,15,280.189,14.496,266.398,25.495,-1.5226,15,264.384,14.496,280.638,31.294,-3.0936,15,247.282,14.496,267.978,25.495,1.619,15,238.306,18.85,327.395,2.556,-3.0879,15,234.337,18.85,289.142,7.785,-1.5153,15,236.856,18.85,334.585,12.266,-1.5154,15,235.263,18.85,279.573,7.542,-1.5154,15,233.119,18.85,266.265,2.91,-1.5162,15,233.418,18.85,271.739,2.91,-1.5162,15,234.135,18.85,258.948,7.97,-1.5168,15,232.107,18.85,247.34,11.768,-1.5174,15,230.262,18.85,237.857,2.91,-1.5197,15,231.922,18.85,234.753,2.515,-3.0902,15,233.439,18.85,232.267,2.91,-1.5178,15,252.077,18.85,228.728,2.91,-3.0902,15,246.737,18.85,229.003,2.91,-3.0902,15,241.397,18.85,229.278,2.91,-3.0902,15,236.057,18.85,229.553,2.91,-3.0902,15,276.286,18.85,230.823,40.948,-3.0902,15,300.862,18.85,233.041,7.461,2.333,15,311.408,18.85,235.897,12.883,-3.0867,15,319.803,18.85,250.611,28.024,1.6264,15,301.892,18.85,266.776,2.91,0.0551,15,307.226,18.85,266.481,2.91,0.0551,15,312.559,18.85,266.187,2.91,0.0551,15,317.893,18.85,265.893,2.91,0.0551,15,299.968,18.85,278.775,22.047,1.6262,15,298.209,18.85,290.934,2.91,0.0544,15,296.09,18.85,293.487,2.91,1.6268,15,296.3,18.85,297.25,0.857,1.6262,15,296.121,18.85,332.556,2.91,0.0542,15,294.391,18.85,336.774,2.91,1.6267,15,272.674,18.85,342.265,42.339,0.055,15,243.995,18.85,341.305,11.805,0.0549,15,269.504,18.85,299.567,27.374,0.0439,15,284.626,18.85,311.139,22.605,-1.5264,15,270.59,18.85,323.991,27.373,-3.0977,15,255.468,18.85,312.419,22.605,1.6152,15,263.087,18.85,253.738,31.294,0.048,15,280.189,18.85,266.398,25.495,-1.5226,15,264.384,18.85,280.638,31.294,-3.0936,15,247.282,18.85,267.978,25.495,1.619,17,338.251,1.21,-364.033,12.909,-3.106,17,330.884,1.21,-367.745,2.91,1.5613,17,328.177,1.21,-381.313,17.327,1.6219,17,330.197,1.21,-390.823,2.91,0,17,335.256,1.21,-396.827,2.91,1.5723,17,336.644,1.21,-401.556,2.531,1.5757,17,332.258,1.21,-403.295,2.91,-3.121,17,328.087,1.21,-405.164,2.91,1.5542,17,323.967,1.21,-407.093,2.91,-3.0924,17,315.308,1.21,-409.574,7.421,-3.1109,17,310.721,1.21,-407.63,2.501,-1.5685,17,295.368,1.21,-404.95,29.433,-3.0741,17,280.037,1.21,-401.148,2.91,-1.5015,17,280.407,1.21,-395.815,2.91,-1.5015,17,280.777,1.21,-390.482,2.91,-1.5015,17,283.719,1.21,-387.692,2.91,-0.0166,17,286.863,1.21,-378.578,16.659,-1.5102,17,287.478,1.21,-367.305,2.91,-1.5426,17,288.136,1.21,-363.339,2.758,-1.2548,17,289.826,1.21,-359.996,2.682,-0.9462,17,297.136,1.21,-353.766,2.54,-0.3769,17,303.398,1.21,-349.568,7.384,-0.036,17,311.152,1.21,-351.667,2.91,0.0115,17,323.788,1.21,-350.778,16.594,0.064,17,332.972,1.21,-353.378,2.788,1.5708,17,339.581,1.21,-355.447,11.837,0.0332,17,349.657,1.21,-355.714,2.91,0.0131,17,361.898,1.21,-353.827,16.252,0.0437,17,373.375,1.21,-356.058,2.91,0.0747,17,377.868,1.21,-356.514,2.652,0.1399,17,381.544,1.21,-357.311,2.779,0.2834,17,398.237,1.21,-390.952,41.245,1.5629,17,380.436,1.21,-411.773,34.24,-3.0954,17,349.587,1.21,-401.808,2.872,-3.1306,17,347.654,1.21,-396.879,7.731,-1.5407,17,351.369,1.21,-378.268,25.948,-1.5152,17,348.982,1.21,-364.428,2.91,-3.1021,17,307.768,1.21,-388.214,2.91,0.0825,17,313.952,1.21,-388.725,2.91,0.0825,17,317.767,1.21,-379.303,17.593,-1.4874,17,315.568,1.21,-369.382,2.91,-3.0583,17,309.385,1.21,-368.866,2.91,-3.0583,17,305.57,1.21,-378.29,17.601,1.6542,17,363.314,1.21,-384.705,2.91,0.0762,17,367.57,1.21,-377.611,12.887,-1.4954,17,364.433,1.21,-369.957,2.91,-3.0667,17,360.177,1.21,-377.051,12.88,1.6468,17,338.251,4.7,-364.033,12.909,-3.106,17,330.884,4.7,-367.745,2.91,1.5613,17,328.177,4.7,-381.313,17.327,1.6219,17,330.197,4.7,-390.823,2.91,0,17,335.256,4.7,-396.827,2.91,1.5723,17,336.644,4.7,-401.556,2.531,1.5757,17,332.258,4.7,-403.295,2.91,-3.121,17,328.087,4.7,-405.164,2.91,1.5542,17,323.967,4.7,-407.093,2.91,-3.0924,17,315.308,4.7,-409.574,7.421,-3.1109,17,310.721,4.7,-407.63,2.501,-1.5685,17,295.368,4.7,-404.95,29.433,-3.0741,17,280.037,4.7,-401.148,2.91,-1.5015,17,280.407,4.7,-395.815,2.91,-1.5015,17,280.777,4.7,-390.482,2.91,-1.5015,17,283.719,4.7,-387.692,2.91,-0.0166,17,286.863,4.7,-378.578,16.659,-1.5102,17,287.478,4.7,-367.305,2.91,-1.5426,17,288.136,4.7,-363.339,2.758,-1.2548,17,289.826,4.7,-359.996,2.682,-0.9462,17,297.136,4.7,-353.766,2.54,-0.3769,17,303.398,4.7,-349.568,7.384,-0.036,17,311.152,4.7,-351.667,2.91,0.0115,17,323.788,4.7,-350.778,16.594,0.064,17,332.972,4.7,-353.378,2.788,1.5708,17,339.581,4.7,-355.447,11.837,0.0332,17,349.657,4.7,-355.714,2.91,0.0131,17,361.898,4.7,-353.827,16.252,0.0437,17,373.375,4.7,-356.058,2.91,0.0747,17,377.868,4.7,-356.514,2.652,0.1399,17,381.544,4.7,-357.311,2.779,0.2834,17,398.237,4.7,-390.952,41.245,1.5629,17,380.436,4.7,-411.773,34.24,-3.0954,17,349.587,4.7,-401.808,2.872,-3.1306,17,347.654,4.7,-396.879,7.731,-1.5407,17,351.369,4.7,-378.268,25.948,-1.5152,17,348.982,4.7,-364.428,2.91,-3.1021,17,307.768,4.7,-388.214,2.91,0.0825,17,313.952,4.7,-388.725,2.91,0.0825,17,317.767,4.7,-379.303,17.593,-1.4874,17,315.568,4.7,-369.382,2.91,-3.0583,17,309.385,4.7,-368.866,2.91,-3.0583,17,305.57,4.7,-378.29,17.601,1.6542,17,363.314,4.7,-384.705,2.91,0.0762,17,367.57,4.7,-377.611,12.887,-1.4954,17,364.433,4.7,-369.957,2.91,-3.0667,17,360.177,4.7,-377.051,12.88,1.6468,17,338.251,8.19,-364.033,12.909,-3.106,17,330.884,8.19,-367.745,2.91,1.5613,17,328.177,8.19,-381.313,17.327,1.6219,17,330.197,8.19,-390.823,2.91,0,17,335.256,8.19,-396.827,2.91,1.5723,17,336.644,8.19,-401.556,2.531,1.5757,17,332.258,8.19,-403.295,2.91,-3.121,17,328.087,8.19,-405.164,2.91,1.5542,17,323.967,8.19,-407.093,2.91,-3.0924,17,315.308,8.19,-409.574,7.421,-3.1109,17,310.721,8.19,-407.63,2.501,-1.5685,17,295.368,8.19,-404.95,29.433,-3.0741,17,280.037,8.19,-401.148,2.91,-1.5015,17,280.407,8.19,-395.815,2.91,-1.5015,17,280.777,8.19,-390.482,2.91,-1.5015,17,283.719,8.19,-387.692,2.91,-0.0166,17,286.863,8.19,-378.578,16.659,-1.5102,17,287.478,8.19,-367.305,2.91,-1.5426,17,288.136,8.19,-363.339,2.758,-1.2548,17,289.826,8.19,-359.996,2.682,-0.9462,17,297.136,8.19,-353.766,2.54,-0.3769,17,303.398,8.19,-349.568,7.384,-0.036,17,311.152,8.19,-351.667,2.91,0.0115,17,323.788,8.19,-350.778,16.594,0.064,17,332.972,8.19,-353.378,2.788,1.5708,17,339.581,8.19,-355.447,11.837,0.0332,17,349.657,8.19,-355.714,2.91,0.0131,17,361.898,8.19,-353.827,16.252,0.0437,17,373.375,8.19,-356.058,2.91,0.0747,17,377.868,8.19,-356.514,2.652,0.1399,17,381.544,8.19,-357.311,2.779,0.2834,17,398.237,8.19,-390.952,41.245,1.5629,17,380.436,8.19,-411.773,34.24,-3.0954,17,349.587,8.19,-401.808,2.872,-3.1306,17,347.654,8.19,-396.879,7.731,-1.5407,17,351.369,8.19,-378.268,25.948,-1.5152,17,348.982,8.19,-364.428,2.91,-3.1021,17,307.768,8.19,-388.214,2.91,0.0825,17,313.952,8.19,-388.725,2.91,0.0825,17,317.767,8.19,-379.303,17.593,-1.4874,17,315.568,8.19,-369.382,2.91,-3.0583,17,309.385,8.19,-368.866,2.91,-3.0583,17,305.57,8.19,-378.29,17.601,1.6542,17,363.314,8.19,-384.705,2.91,0.0762,17,367.57,8.19,-377.611,12.887,-1.4954,17,364.433,8.19,-369.957,2.91,-3.0667,17,360.177,8.19,-377.051,12.88,1.6468,17,338.251,11.68,-364.033,12.909,-3.106,17,330.884,11.68,-367.745,2.91,1.5613,17,328.177,11.68,-381.313,17.327,1.6219,17,330.197,11.68,-390.823,2.91,0,17,335.256,11.68,-396.827,2.91,1.5723,17,336.644,11.68,-401.556,2.531,1.5757,17,332.258,11.68,-403.295,2.91,-3.121,17,328.087,11.68,-405.164,2.91,1.5542,17,323.967,11.68,-407.093,2.91,-3.0924,17,315.308,11.68,-409.574,7.421,-3.1109,17,310.721,11.68,-407.63,2.501,-1.5685,17,295.368,11.68,-404.95,29.433,-3.0741,17,280.037,11.68,-401.148,2.91,-1.5015,17,280.407,11.68,-395.815,2.91,-1.5015,17,280.777,11.68,-390.482,2.91,-1.5015,17,283.719,11.68,-387.692,2.91,-0.0166,17,286.863,11.68,-378.578,16.659,-1.5102,17,287.478,11.68,-367.305,2.91,-1.5426,17,288.136,11.68,-363.339,2.758,-1.2548,17,289.826,11.68,-359.996,2.682,-0.9462,17,297.136,11.68,-353.766,2.54,-0.3769,17,303.398,11.68,-349.568,7.384,-0.036,17,311.152,11.68,-351.667,2.91,0.0115,17,323.788,11.68,-350.778,16.594,0.064,17,332.972,11.68,-353.378,2.788,1.5708,17,339.581,11.68,-355.447,11.837,0.0332,17,349.657,11.68,-355.714,2.91,0.0131,17,361.898,11.68,-353.827,16.252,0.0437,17,373.375,11.68,-356.058,2.91,0.0747,17,377.868,11.68,-356.514,2.652,0.1399,17,381.544,11.68,-357.311,2.779,0.2834,17,398.237,11.68,-390.952,41.245,1.5629,17,380.436,11.68,-411.773,34.24,-3.0954,17,349.587,11.68,-401.808,2.872,-3.1306,17,347.654,11.68,-396.879,7.731,-1.5407,17,351.369,11.68,-378.268,25.948,-1.5152,17,348.982,11.68,-364.428,2.91,-3.1021,17,307.768,11.68,-388.214,2.91,0.0825,17,313.952,11.68,-388.725,2.91,0.0825,17,317.767,11.68,-379.303,17.593,-1.4874,17,315.568,11.68,-369.382,2.91,-3.0583,17,309.385,11.68,-368.866,2.91,-3.0583,17,305.57,11.68,-378.29,17.601,1.6542,17,363.314,11.68,-384.705,2.91,0.0762,17,367.57,11.68,-377.611,12.887,-1.4954,17,364.433,11.68,-369.957,2.91,-3.0667,17,360.177,11.68,-377.051,12.88,1.6468,17,338.251,15.17,-364.033,12.909,-3.106,17,330.884,15.17,-367.745,2.91,1.5613,17,328.177,15.17,-381.313,17.327,1.6219,17,330.197,15.17,-390.823,2.91,0,17,335.256,15.17,-396.827,2.91,1.5723,17,336.644,15.17,-401.556,2.531,1.5757,17,332.258,15.17,-403.295,2.91,-3.121,17,328.087,15.17,-405.164,2.91,1.5542,17,323.967,15.17,-407.093,2.91,-3.0924,17,315.308,15.17,-409.574,7.421,-3.1109,17,310.721,15.17,-407.63,2.501,-1.5685,17,295.368,15.17,-404.95,29.433,-3.0741,17,280.037,15.17,-401.148,2.91,-1.5015,17,280.407,15.17,-395.815,2.91,-1.5015,17,280.777,15.17,-390.482,2.91,-1.5015,17,283.719,15.17,-387.692,2.91,-0.0166,17,286.863,15.17,-378.578,16.659,-1.5102,17,287.478,15.17,-367.305,2.91,-1.5426,17,288.136,15.17,-363.339,2.758,-1.2548,17,289.826,15.17,-359.996,2.682,-0.9462,17,297.136,15.17,-353.766,2.54,-0.3769,17,303.398,15.17,-349.568,7.384,-0.036,17,311.152,15.17,-351.667,2.91,0.0115,17,323.788,15.17,-350.778,16.594,0.064,17,332.972,15.17,-353.378,2.788,1.5708,17,339.581,15.17,-355.447,11.837,0.0332,17,349.657,15.17,-355.714,2.91,0.0131,17,361.898,15.17,-353.827,16.252,0.0437,17,373.375,15.17,-356.058,2.91,0.0747,17,377.868,15.17,-356.514,2.652,0.1399,17,381.544,15.17,-357.311,2.779,0.2834,17,398.237,15.17,-390.952,41.245,1.5629,17,380.436,15.17,-411.773,34.24,-3.0954,17,349.587,15.17,-401.808,2.872,-3.1306,17,347.654,15.17,-396.879,7.731,-1.5407,17,351.369,15.17,-378.268,25.948,-1.5152,17,348.982,15.17,-364.428,2.91,-3.1021,17,307.768,15.17,-388.214,2.91,0.0825,17,313.952,15.17,-388.725,2.91,0.0825,17,317.767,15.17,-379.303,17.593,-1.4874,17,315.568,15.17,-369.382,2.91,-3.0583,17,309.385,15.17,-368.866,2.91,-3.0583,17,305.57,15.17,-378.29,17.601,1.6542,17,363.314,15.17,-384.705,2.91,0.0762,17,367.57,15.17,-377.611,12.887,-1.4954,17,364.433,15.17,-369.957,2.91,-3.0667,17,360.177,15.17,-377.051,12.88,1.6468,22,297.164,1.128,-653.295,43.919,-1.3987,22,303.017,1.128,-619.626,2.91,-1.3987,22,305.837,1.128,-678.16,23.264,-2.9581,22,332.847,1.128,-672.599,31.113,2.6426,22,358.999,1.128,-649.918,2.91,2.2394,22,355.662,1.128,-654.143,2.91,2.2394,22,352.325,1.128,-658.368,2.91,2.2394,22,348.987,1.128,-662.592,2.91,2.2394,22,362.949,1.128,-640.483,13.096,1.8721,22,369.209,1.128,-633.636,2.91,-3.0467,22,374.682,1.128,-623.819,18.232,1.6982,22,334.418,1.128,-606.037,82.822,0.1801,22,290.861,1.128,-611.886,2.91,-1.4245,22,291.646,1.128,-606.553,2.91,-1.4245,22,292.432,1.128,-601.219,2.91,-1.4245,22,297.003,1.128,-616.064,11.74,-2.9262,22,343.355,1.128,-641.294,21.361,-1.406,22,332.294,1.128,-651.067,16.999,0.1639,22,324.99,1.128,-638.262,21.352,1.7357,22,336.05,1.128,-628.489,16.996,-2.9783,22,298.334,4.218,-646.561,57.589,-1.3987,22,305.837,4.218,-678.16,23.264,-2.9581,22,332.847,4.218,-672.599,31.113,2.6426,22,358.999,4.218,-649.918,2.91,2.2394,22,355.662,4.218,-654.143,2.91,2.2394,22,352.325,4.218,-658.368,2.91,2.2394,22,348.987,4.218,-662.592,2.91,2.2394,22,362.949,4.218,-640.483,13.096,1.8721,22,369.209,4.218,-633.636,2.91,-3.0467,22,374.682,4.218,-623.819,18.232,1.6982,22,334.418,4.218,-606.037,82.822,0.1801,22,290.861,4.218,-611.886,2.91,-1.4245,22,291.646,4.218,-606.553,2.91,-1.4245,22,292.432,4.218,-601.219,2.91,-1.4245,22,297.003,4.218,-616.064,11.74,-2.9262,22,343.355,4.218,-641.294,21.361,-1.406,22,332.294,4.218,-651.067,16.999,0.1639,22,324.99,4.218,-638.262,21.352,1.7357,22,336.05,4.218,-628.489,16.996,-2.9783,22,298.334,7.308,-646.561,57.589,-1.3987,22,305.837,7.308,-678.16,23.264,-2.9581,22,332.847,7.308,-672.599,31.113,2.6426,22,358.999,7.308,-649.918,2.91,2.2394,22,355.662,7.308,-654.143,2.91,2.2394,22,352.325,7.308,-658.368,2.91,2.2394,22,348.987,7.308,-662.592,2.91,2.2394,22,362.949,7.308,-640.483,13.096,1.8721,22,369.209,7.308,-633.636,2.91,-3.0467,22,374.682,7.308,-623.819,18.232,1.6982,22,334.418,7.308,-606.037,82.822,0.1801,22,290.861,7.308,-611.886,2.91,-1.4245,22,291.646,7.308,-606.553,2.91,-1.4245,22,292.432,7.308,-601.219,2.91,-1.4245,22,297.003,7.308,-616.064,11.74,-2.9262,22,343.355,7.308,-641.294,21.361,-1.406,22,332.294,7.308,-651.067,16.999,0.1639,22,324.99,7.308,-638.262,21.352,1.7357,22,336.05,7.308,-628.489,16.996,-2.9783,22,298.334,10.398,-646.561,57.589,-1.3987,22,305.837,10.398,-678.16,23.264,-2.9581,22,332.847,10.398,-672.599,31.113,2.6426,22,358.999,10.398,-649.918,2.91,2.2394,22,355.662,10.398,-654.143,2.91,2.2394,22,352.325,10.398,-658.368,2.91,2.2394,22,348.987,10.398,-662.592,2.91,2.2394,22,362.949,10.398,-640.483,13.096,1.8721,22,369.209,10.398,-633.636,2.91,-3.0467,22,374.682,10.398,-623.819,18.232,1.6982,22,334.418,10.398,-606.037,82.822,0.1801,22,290.861,10.398,-611.886,2.91,-1.4245,22,291.646,10.398,-606.553,2.91,-1.4245,22,292.432,10.398,-601.219,2.91,-1.4245,22,297.003,10.398,-616.064,11.74,-2.9262,22,343.355,10.398,-641.294,21.361,-1.406,22,332.294,10.398,-651.067,16.999,0.1639,22,324.99,10.398,-638.262,21.352,1.7357,22,336.05,10.398,-628.489,16.996,-2.9783,22,298.334,13.488,-646.561,57.589,-1.3987,22,305.837,13.488,-678.16,23.264,-2.9581,22,332.847,13.488,-672.599,31.113,2.6426,22,358.999,13.488,-649.918,2.91,2.2394,22,355.662,13.488,-654.143,2.91,2.2394,22,352.325,13.488,-658.368,2.91,2.2394,22,348.987,13.488,-662.592,2.91,2.2394,22,362.949,13.488,-640.483,13.096,1.8721,22,369.209,13.488,-633.636,2.91,-3.0467,22,374.682,13.488,-623.819,18.232,1.6982,22,334.418,13.488,-606.037,82.822,0.1801,22,290.861,13.488,-611.886,2.91,-1.4245,22,291.646,13.488,-606.553,2.91,-1.4245,22,292.432,13.488,-601.219,2.91,-1.4245,22,297.003,13.488,-616.064,11.74,-2.9262,22,343.355,13.488,-641.294,21.361,-1.406,22,332.294,13.488,-651.067,16.999,0.1639,22,324.99,13.488,-638.262,21.352,1.7357,22,336.05,13.488,-628.489,16.996,-2.9783,25,335.811,1.757,231.444,7.862,-2.3579,25,362.963,1.757,215.362,11.801,-3.0976,25,356.236,1.757,212.222,2.91,1.6146,25,352.163,1.757,208.794,2.91,-3.0981,25,348.302,1.757,206.379,2.91,1.6157,25,348.063,1.757,201.054,2.91,1.6157,25,341.397,1.757,202.089,8.039,-2.3582,25,338.516,1.757,216.895,20.745,-1.501,25,319.615,1.757,250.29,27.472,-1.5152,25,323.179,1.757,265.085,2.91,0,25,328.499,1.757,265.085,2.91,0,25,353.671,1.757,265.085,7.831,0,25,339.933,1.757,264.538,16.087,0.0623,25,358.315,1.757,257.72,12.623,1.6205,25,360.85,1.757,250.387,2.91,0.0493,25,366.807,1.757,250.093,2.91,0.0493,25,335.811,6.732,231.444,7.862,-2.3579,25,362.963,6.732,215.362,11.801,-3.0976,25,356.236,6.732,212.222,2.91,1.6146,25,352.163,6.732,208.794,2.91,-3.0981,25,348.302,6.732,206.379,2.91,1.6157,25,348.063,6.732,201.054,2.91,1.6157,25,341.397,6.732,202.089,8.039,-2.3582,25,338.516,6.732,216.895,20.745,-1.501,25,319.615,6.732,250.29,27.472,-1.5152,25,323.179,6.732,265.085,2.91,0,25,328.499,6.732,265.085,2.91,0,25,353.671,6.732,265.085,7.831,0,25,339.933,6.732,264.538,16.087,0.0623,25,358.315,6.732,257.72,12.623,1.6205,25,360.85,6.732,250.387,2.91,0.0493,25,366.807,6.732,250.093,2.91,0.0493,45,8.139,1.757,415.994,2.91,0.0522,45,13.801,1.757,415.698,2.91,0.0522,45,19.463,1.757,415.402,2.91,0.0522,45,22.346,1.757,417.789,2.91,-1.5169,45,29.1,1.757,420.217,11.617,0.0408,45,35.421,1.757,412.967,12.112,1.6122,45,68.793,1.757,368.464,2.91,0.0419,45,74.083,1.757,368.242,2.91,0.0419,45,79.372,1.757,368.02,2.91,0.0419,45,83.011,1.757,343.789,45.778,1.6196,45,41.105,1.757,322.221,79.796,-3.0891,45,2.43,1.757,363.271,76.091,-1.5179,45,4.852,1.757,409.077,12.235,-1.5182,45,8.139,6.732,415.994,2.91,0.0522,45,13.801,6.732,415.698,2.91,0.0522,45,19.463,6.732,415.402,2.91,0.0522,45,22.346,6.732,417.789,2.91,-1.5169,45,29.1,6.732,420.217,11.617,0.0408,45,35.421,6.732,412.967,12.112,1.6122,45,68.793,6.732,368.464,2.91,0.0419,45,74.083,6.732,368.242,2.91,0.0419,45,79.372,6.732,368.02,2.91,0.0419,45,83.011,6.732,343.789,45.778,1.6196,45,41.105,6.732,322.221,79.796,-3.0891,45,2.43,6.732,363.271,76.091,-1.5179,45,4.852,6.732,409.077,12.235,-1.5182,46,-289.997,1.367,523.287,2.91,-1.5596,46,-289.928,1.367,529.422,2.91,-1.5596,46,-287.161,1.367,532.545,2.91,0.0105,46,-281.866,1.367,532.49,2.91,0.0105,46,-279.09,1.367,552.003,37.802,-1.5599,46,-267.74,1.367,571.597,20.593,0.0105,46,-256.707,1.367,562.138,16.795,1.5819,46,-256.969,1.367,538.224,7.925,1.5816,46,-259.734,1.367,533.153,2.91,-3.131,46,-264.984,1.367,533.208,2.91,-3.131,46,-270.235,1.367,533.264,2.91,-3.131,46,-275.485,1.367,533.319,2.91,-3.131,46,-278.097,1.367,526.758,11.809,1.5817,46,-281.178,1.367,520.033,2.91,-3.1301,46,-287.024,1.367,520.101,2.91,-3.1301,46,-289.997,5.592,523.287,2.91,-1.5596,46,-289.928,5.592,529.422,2.91,-1.5596,46,-287.161,5.592,532.545,2.91,0.0105,46,-281.866,5.592,532.49,2.91,0.0105,46,-279.09,5.592,552.003,37.802,-1.5599,46,-267.74,5.592,571.597,20.593,0.0105,46,-256.707,5.592,562.138,16.795,1.5819,46,-256.969,5.592,538.224,7.925,1.5816,46,-259.734,5.592,533.153,2.91,-3.131,46,-264.984,5.592,533.208,2.91,-3.131,46,-270.235,5.592,533.264,2.91,-3.131,46,-275.485,5.592,533.319,2.91,-3.131,46,-278.097,5.592,526.758,11.809,1.5817,46,-281.178,5.592,520.033,2.91,-3.1301,46,-287.024,5.592,520.101,2.91,-3.1301,100,249.449,1.128,-303.659,12.894,-1.3989,100,258.874,1.128,-266.052,21.339,-1.3408,100,260.339,1.128,-246.616,13.268,-1.3424,100,272.896,1.128,-192.762,2.91,-1.342,100,274.079,1.128,-187.682,2.91,-1.342,100,264.52,1.128,-228.673,13.057,-1.3415,100,268.559,1.128,-211.363,13.163,-1.3417,100,274.405,1.128,-200.414,2.91,-1.3377,100,287.181,1.128,-186.977,16.782,0.2314,100,295.584,1.128,-191.987,2.91,1.804,100,294.26,1.128,-197.561,2.91,1.804,100,292.937,1.128,-203.135,2.91,1.804,100,294.432,1.128,-206.336,2.91,0.2285,100,290.622,1.128,-232.67,51.361,1.8035,100,279.453,1.128,-257.344,8.006,-2.9231,100,280.959,1.128,-259.06,12.223,0.2179,100,286.408,1.128,-267.062,11.643,1.7917,100,282.97,1.128,-273.056,2.819,-2.9036,100,277.709,1.128,-280.044,7.776,1.8127,100,276.963,1.128,-286.735,2.91,1.3649,100,277.208,1.128,-290.784,2.91,1.6572,100,276.348,1.128,-294.594,2.733,1.938,100,274.497,1.128,-297.934,2.799,2.2125,100,275.73,1.128,-302.13,2.91,0.1922,100,278.239,1.128,-305.379,2.91,1.7723,100,275.651,1.128,-311.986,2.91,1.79,100,272.786,1.128,-315.776,2.726,-2.91,100,259.463,1.128,-313.772,21.368,-2.911,100,249.449,4.218,-303.659,12.894,-1.3989,100,258.874,4.218,-266.052,21.339,-1.3408,100,260.339,4.218,-246.616,13.268,-1.3424,100,272.896,4.218,-192.762,2.91,-1.342,100,274.079,4.218,-187.682,2.91,-1.342,100,264.52,4.218,-228.673,13.057,-1.3415,100,268.559,4.218,-211.363,13.163,-1.3417,100,274.405,4.218,-200.414,2.91,-1.3377,100,287.181,4.218,-186.977,16.782,0.2314,100,295.584,4.218,-191.987,2.91,1.804,100,294.26,4.218,-197.561,2.91,1.804,100,292.937,4.218,-203.135,2.91,1.804,100,294.432,4.218,-206.336,2.91,0.2285,100,290.622,4.218,-232.67,51.361,1.8035,100,279.453,4.218,-257.344,8.006,-2.9231,100,280.959,4.218,-259.06,12.223,0.2179,100,286.408,4.218,-267.062,11.643,1.7917,100,282.97,4.218,-273.056,2.819,-2.9036,100,277.709,4.218,-280.044,7.776,1.8127,100,276.963,4.218,-286.735,2.91,1.3649,100,277.208,4.218,-290.784,2.91,1.6572,100,276.348,4.218,-294.594,2.733,1.938,100,274.497,4.218,-297.934,2.799,2.2125,100,275.73,4.218,-302.13,2.91,0.1922,100,278.239,4.218,-305.379,2.91,1.7723,100,275.651,4.218,-311.986,2.91,1.79,100,272.786,4.218,-315.776,2.726,-2.91,100,259.463,4.218,-313.772,21.368,-2.911,100,249.449,7.308,-303.659,12.894,-1.3989,100,253.491,7.308,-286.767,17.756,-1.2883,100,258.874,7.308,-266.052,21.339,-1.3408,100,260.339,7.308,-246.616,13.268,-1.3424,100,272.896,7.308,-192.762,2.91,-1.342,100,274.079,7.308,-187.682,2.91,-1.342,100,264.52,7.308,-228.673,13.057,-1.3415,100,268.559,7.308,-211.363,13.163,-1.3417,100,274.405,7.308,-200.414,2.91,-1.3377,100,287.181,7.308,-186.977,16.782,0.2314,100,295.584,7.308,-191.987,2.91,1.804,100,294.26,7.308,-197.561,2.91,1.804,100,292.937,7.308,-203.135,2.91,1.804,100,294.432,7.308,-206.336,2.91,0.2285,100,290.622,7.308,-232.67,51.361,1.8035,100,279.453,7.308,-257.344,8.006,-2.9231,100,280.959,7.308,-259.06,12.223,0.2179,100,286.408,7.308,-267.062,11.643,1.7917,100,282.97,7.308,-273.056,2.819,-2.9036,100,277.709,7.308,-280.044,7.776,1.8127,100,276.963,7.308,-286.735,2.91,1.3649,100,277.208,7.308,-290.784,2.91,1.6572,100,276.348,7.308,-294.594,2.733,1.938,100,274.497,7.308,-297.934,2.799,2.2125,100,275.73,7.308,-302.13,2.91,0.1922,100,278.239,7.308,-305.379,2.91,1.7723,100,275.651,7.308,-311.986,2.91,1.79,100,272.786,7.308,-315.776,2.726,-2.91,100,259.463,7.308,-313.772,21.368,-2.911,100,249.449,10.398,-303.659,12.894,-1.3989,100,253.491,10.398,-286.767,17.756,-1.2883,100,258.874,10.398,-266.052,21.339,-1.3408,100,260.339,10.398,-246.616,13.268,-1.3424,100,272.896,10.398,-192.762,2.91,-1.342,100,274.079,10.398,-187.682,2.91,-1.342,100,264.52,10.398,-228.673,13.057,-1.3415,100,268.559,10.398,-211.363,13.163,-1.3417,100,274.405,10.398,-200.414,2.91,-1.3377,100,287.181,10.398,-186.977,16.782,0.2314,100,295.584,10.398,-191.987,2.91,1.804,100,294.26,10.398,-197.561,2.91,1.804,100,292.937,10.398,-203.135,2.91,1.804,100,294.432,10.398,-206.336,2.91,0.2285,100,290.622,10.398,-232.67,51.361,1.8035,100,279.453,10.398,-257.344,8.006,-2.9231,100,280.959,10.398,-259.06,12.223,0.2179,100,286.408,10.398,-267.062,11.643,1.7917,100,282.97,10.398,-273.056,2.819,-2.9036,100,277.709,10.398,-280.044,7.776,1.8127,100,276.963,10.398,-286.735,2.91,1.3649,100,277.208,10.398,-290.784,2.91,1.6572,100,276.348,10.398,-294.594,2.733,1.938,100,274.497,10.398,-297.934,2.799,2.2125,100,275.73,10.398,-302.13,2.91,0.1922,100,278.239,10.398,-305.379,2.91,1.7723,100,275.651,10.398,-311.986,2.91,1.79,100,272.786,10.398,-315.776,2.726,-2.91,100,259.463,10.398,-313.772,21.368,-2.911,100,249.449,13.488,-303.659,12.894,-1.3989,100,253.491,13.488,-286.767,17.756,-1.2883,100,258.874,13.488,-266.052,21.339,-1.3408,100,260.339,13.488,-246.616,13.268,-1.3424,100,272.896,13.488,-192.762,2.91,-1.342,100,274.079,13.488,-187.682,2.91,-1.342,100,264.52,13.488,-228.673,13.057,-1.3415,100,268.559,13.488,-211.363,13.163,-1.3417,100,274.405,13.488,-200.414,2.91,-1.3377,100,287.181,13.488,-186.977,16.782,0.2314,100,295.584,13.488,-191.987,2.91,1.804,100,294.26,13.488,-197.561,2.91,1.804,100,292.937,13.488,-203.135,2.91,1.804,100,294.432,13.488,-206.336,2.91,0.2285,100,290.622,13.488,-232.67,51.361,1.8035,100,279.453,13.488,-257.344,8.006,-2.9231,100,280.959,13.488,-259.06,12.223,0.2179,100,286.408,13.488,-267.062,11.643,1.7917,100,282.97,13.488,-273.056,2.819,-2.9036,100,277.709,13.488,-280.044,7.776,1.8127,100,276.963,13.488,-286.735,2.91,1.3649,100,277.208,13.488,-290.784,2.91,1.6572,100,276.348,13.488,-294.594,2.733,1.938,100,274.497,13.488,-297.934,2.799,2.2125,100,275.73,13.488,-302.13,2.91,0.1922,100,278.239,13.488,-305.379,2.91,1.7723,100,275.651,13.488,-311.986,2.91,1.79,100,272.786,13.488,-315.776,2.726,-2.91,100,259.463,13.488,-313.772,21.368,-2.911,101,299.646,1.274,-315.808,12.912,-1.3486,101,303.126,1.274,-308.815,2.565,0.2218,101,307.862,1.274,-295.483,26.464,-1.3487,101,314.873,1.274,-282.484,2.91,0.2202,101,319.221,1.274,-280.505,2.91,-1.3486,101,323.956,1.274,-278.442,2.91,0.2208,101,327.376,1.274,-282.179,2.91,1.7943,101,326.458,1.274,-299.751,27.13,1.7933,101,325.921,1.274,-314.437,2.91,0.221,101,331.39,1.274,-315.666,2.91,0.221,101,336.858,1.274,-316.895,2.91,0.221,101,339.044,1.274,-320.414,2.91,1.7862,101,337.817,1.274,-326.021,2.91,1.7862,101,336.59,1.274,-331.629,2.91,1.7862,101,321.378,1.274,-333.677,27.132,-3.085,101,307.465,1.274,-329.853,2.91,-1.3421,101,304.612,1.274,-326.246,2.91,-2.9196,101,299.646,5.074,-315.808,12.912,-1.3486,101,303.126,5.074,-308.815,2.565,0.2218,101,307.862,5.074,-295.483,26.464,-1.3487,101,314.873,5.074,-282.484,2.91,0.2202,101,319.221,5.074,-280.505,2.91,-1.3486,101,323.956,5.074,-278.442,2.91,0.2208,101,327.376,5.074,-282.179,2.91,1.7943,101,326.458,5.074,-299.751,27.13,1.7933,101,325.921,5.074,-314.437,2.91,0.221,101,331.39,5.074,-315.666,2.91,0.221,101,336.858,5.074,-316.895,2.91,0.221,101,339.044,5.074,-320.414,2.91,1.7862,101,337.817,5.074,-326.021,2.91,1.7862,101,336.59,5.074,-331.629,2.91,1.7862,101,321.378,5.074,-333.677,27.132,-3.085,101,307.465,5.074,-329.853,2.91,-1.3421,101,304.612,5.074,-326.246,2.91,-2.9196,101,299.646,8.874,-315.808,12.912,-1.3486,101,303.126,8.874,-308.815,2.565,0.2218,101,307.862,8.874,-295.483,26.464,-1.3487,101,314.873,8.874,-282.484,2.91,0.2202,101,319.221,8.874,-280.505,2.91,-1.3486,101,323.956,8.874,-278.442,2.91,0.2208,101,327.376,8.874,-282.179,2.91,1.7943,101,326.458,8.874,-299.751,27.13,1.7933,101,325.921,8.874,-314.437,2.91,0.221,101,331.39,8.874,-315.666,2.91,0.221,101,336.858,8.874,-316.895,2.91,0.221,101,339.044,8.874,-320.414,2.91,1.7862,101,337.817,8.874,-326.021,2.91,1.7862,101,336.59,8.874,-331.629,2.91,1.7862,101,321.378,8.874,-333.677,27.132,-3.085,101,307.465,8.874,-329.853,2.91,-1.3421,101,304.612,8.874,-326.246,2.91,-2.9196,101,299.646,12.674,-315.808,12.912,-1.3486,101,303.126,12.674,-308.815,2.565,0.2218,101,307.862,12.674,-295.483,26.464,-1.3487,101,314.873,12.674,-282.484,2.91,0.2202,101,319.221,12.674,-280.505,2.91,-1.3486,101,323.956,12.674,-278.442,2.91,0.2208,101,327.376,12.674,-282.179,2.91,1.7943,101,326.458,12.674,-299.751,27.13,1.7933,101,325.921,12.674,-314.437,2.91,0.221,101,331.39,12.674,-315.666,2.91,0.221,101,336.858,12.674,-316.895,2.91,0.221,101,339.044,12.674,-320.414,2.91,1.7862,101,337.817,12.674,-326.021,2.91,1.7862,101,336.59,12.674,-331.629,2.91,1.7862,101,321.378,12.674,-333.677,27.132,-3.085,101,307.465,12.674,-329.853,2.91,-1.3421,101,304.612,12.674,-326.246,2.91,-2.9196,120,-295.941,1.255,124.599,12.558,-1.5495,120,-278.5,1.255,131.522,32.403,0.0229,120,-261.426,1.255,121.87,16.671,1.5936,120,-278.914,1.255,113.009,32.39,-3.1187,120,-294.954,1.264,207.031,42.541,-1.5501,120,-277.393,1.264,184.593,31.159,-3.119,120,-257.314,1.264,208.71,42.973,1.5931,120,-275.626,1.264,231.464,35.687,0.0222,120,-298.481,1.308,136.299,2.857,-3.1025,120,-293.184,1.308,136.149,2.91,-3.1199,120,-289.315,1.308,156.829,39.664,1.5935,120,-291.477,1.308,177.64,2.91,0.0218,120,-296.621,1.308,177.934,2.91,0.0915,120,-300.965,1.308,178.212,2.524,0.0224,120,-303.268,1.308,157.349,39.931,-1.5478,120,-295.941,4.962,124.599,12.558,-1.5495,120,-278.5,4.962,131.522,32.403,0.0229,120,-261.426,4.962,121.87,16.671,1.5936,120,-278.914,4.962,113.009,32.39,-3.1187,120,-294.954,5.014,207.031,42.541,-1.5501,120,-277.393,5.014,184.593,31.159,-3.119,120,-257.314,5.014,208.71,42.973,1.5931,120,-275.626,5.014,231.464,35.687,0.0222,120,-298.481,5.272,136.299,2.857,-3.1025,120,-293.184,5.272,136.149,2.91,-3.1199,120,-289.315,5.272,156.829,39.664,1.5935,120,-291.477,5.272,177.64,2.91,0.0218,120,-296.621,5.272,177.934,2.91,0.0915,120,-300.965,5.272,178.212,2.524,0.0224,120,-303.268,5.272,157.349,39.931,-1.5478,120,-295.941,8.669,124.599,12.558,-1.5495,120,-278.5,8.669,131.522,32.403,0.0229,120,-261.426,8.669,121.87,16.671,1.5936,120,-278.914,8.669,113.009,32.39,-3.1187,120,-294.954,8.764,207.031,42.541,-1.5501,120,-277.393,8.764,184.593,31.159,-3.119,120,-257.314,8.764,208.71,42.973,1.5931,120,-275.626,8.764,231.464,35.687,0.0222,120,-298.481,9.235,136.299,2.857,-3.1025,120,-293.184,9.235,136.149,2.91,-3.1199,120,-289.315,9.235,156.829,39.664,1.5935,120,-291.477,9.235,177.64,2.91,0.0218,120,-296.621,9.235,177.934,2.91,0.0915,120,-300.965,9.235,178.212,2.524,0.0224,120,-303.162,9.235,161.975,30.676,-1.5478,126,-405.933,1.127,288.083,7.95,-3.0932,126,-414.742,1.127,291.159,2.858,-3.0914,126,-416.612,1.127,295.328,6.856,-1.5226,126,-413.538,1.127,299.256,2.91,0.0478,126,-410.642,1.127,302.995,6.809,-1.5221,126,-405.399,1.127,306.79,7.878,0.0481,126,-382.998,1.127,307.917,33.64,0.048,126,-357.983,1.127,304.769,14.477,0.0478,126,-350.468,1.127,297.307,12.255,1.619,126,-350.891,1.127,288.563,2.534,1.6198,126,-361.493,1.127,287.245,19.614,-3.0932,126,-386.294,1.127,290.215,27.953,-3.094,126,-405.933,4.212,288.083,7.95,-3.0932,126,-414.742,4.212,291.159,2.858,-3.0914,126,-416.612,4.212,295.328,6.856,-1.5226,126,-413.538,4.212,299.256,2.91,0.0478,126,-410.642,4.212,302.995,6.809,-1.5221,126,-405.399,4.212,306.79,7.878,0.0481,126,-382.998,4.212,307.917,33.64,0.048,126,-357.983,4.212,304.769,14.477,0.0478,126,-350.468,4.212,297.307,12.255,1.619,126,-350.891,4.212,288.563,2.534,1.6198,126,-361.493,4.212,287.245,19.614,-3.0932,126,-386.294,4.212,290.215,27.953,-3.094,126,-405.933,7.297,288.083,7.95,-3.0932,126,-414.742,7.297,291.159,2.858,-3.0914,126,-416.612,7.297,295.328,6.856,-1.5226,126,-413.538,7.297,299.256,2.91,0.0478,126,-410.642,7.297,302.995,6.809,-1.5221,126,-405.399,7.297,306.79,7.878,0.0481,126,-382.998,7.297,307.917,33.64,0.048,126,-357.983,7.297,304.769,14.477,0.0478,126,-350.468,7.297,297.307,12.255,1.619,126,-350.891,7.297,288.563,2.534,1.6198,126,-361.493,7.297,287.245,19.614,-3.0932,126,-386.294,7.297,290.215,27.953,-3.094,126,-405.933,10.382,288.083,7.95,-3.0932,126,-414.742,10.382,291.159,2.858,-3.0914,126,-416.612,10.382,295.328,6.856,-1.5226,126,-413.538,10.382,299.256,2.91,0.0478,126,-410.642,10.382,302.995,6.809,-1.5221,126,-405.399,10.382,306.79,7.878,0.0481,126,-382.998,10.382,307.917,33.64,0.048,126,-357.983,10.382,304.769,14.477,0.0478,126,-350.468,10.382,297.307,12.255,1.619,126,-350.891,10.382,288.563,2.534,1.6198,126,-361.493,10.382,287.245,19.614,-3.0932,126,-386.294,10.382,290.215,27.953,-3.094,126,-405.933,13.467,288.083,7.95,-3.0932,126,-414.742,13.467,291.159,2.858,-3.0914,126,-416.612,13.467,295.328,6.856,-1.5226,126,-413.538,13.467,299.256,2.91,0.0478,126,-410.642,13.467,302.995,6.809,-1.5221,126,-405.399,13.467,306.79,7.878,0.0481,126,-382.998,13.467,307.917,33.64,0.048,126,-357.983,13.467,304.769,14.477,0.0478,126,-350.468,13.467,297.307,12.255,1.619,126,-350.891,13.467,288.563,2.534,1.6198,126,-361.493,13.467,287.245,19.614,-3.0932,126,-386.294,13.467,290.215,27.953,-3.094,305,227.274,1.233,-635.275,12.227,-1.4031,305,249.907,1.233,-646.249,46.659,-2.9752,305,252.639,1.233,-586.287,12.978,-1.4032,305,260.728,1.233,-595.384,17.022,-2.9756,305,269.433,1.233,-599.816,2.91,-1.403,305,266.858,1.233,-602.356,2.91,0.1674,305,262.67,1.233,-613.39,21.298,-1.4028,305,263.401,1.233,-625.252,2.91,-2.9753,305,265.168,1.233,-630.007,7.392,-1.4032,305,246.528,1.233,-631.336,34.833,0.1663,305,227.274,4.833,-635.275,12.227,-1.4031,305,249.907,4.833,-646.249,46.659,-2.9752,305,252.639,4.833,-586.287,12.978,-1.4032,305,260.728,4.833,-595.384,17.022,-2.9756,305,269.433,4.833,-599.816,2.91,-1.403,305,266.858,4.833,-602.356,2.91,0.1674,305,262.67,4.833,-613.39,21.298,-1.4028,305,263.401,4.833,-625.252,2.91,-2.9753,305,265.168,4.833,-630.007,7.392,-1.4032,305,246.528,4.833,-631.336,34.833,0.1663,305,227.274,8.433,-635.275,12.227,-1.4031,305,249.907,8.433,-646.249,46.659,-2.9752,305,252.639,8.433,-586.287,12.978,-1.4032,305,260.728,8.433,-595.384,17.022,-2.9756,305,269.433,8.433,-599.816,2.91,-1.403,305,266.858,8.433,-602.356,2.91,0.1674,305,262.67,8.433,-613.39,21.298,-1.4028,305,263.401,8.433,-625.252,2.91,-2.9753,305,265.168,8.433,-630.007,7.392,-1.4032,305,246.528,8.433,-631.336,34.833,0.1663,305,227.274,12.033,-635.275,12.227,-1.4031,305,249.907,12.033,-646.249,46.659,-2.9752,305,252.639,12.033,-586.287,12.978,-1.4032,305,260.728,12.033,-595.384,17.022,-2.9756,305,269.433,12.033,-599.816,2.91,-1.403,305,266.858,12.033,-602.356,2.91,0.1674,305,262.67,12.033,-613.39,21.298,-1.4028,305,263.401,12.033,-625.252,2.91,-2.9753,305,265.168,12.033,-630.007,7.392,-1.4032,305,246.528,12.033,-631.336,34.833,0.1663,305,227.274,15.633,-635.275,12.227,-1.4031,305,249.907,15.633,-646.249,46.659,-2.9752,305,252.639,15.633,-586.287,12.978,-1.4032,305,260.728,15.633,-595.384,17.022,-2.9756,305,269.433,15.633,-599.816,2.91,-1.403,305,266.858,15.633,-602.356,2.91,0.1674,305,262.67,15.633,-613.39,21.298,-1.4028,305,263.401,15.633,-625.252,2.91,-2.9753,305,265.168,15.633,-630.007,7.392,-1.4032,305,246.528,15.633,-631.336,34.833,0.1663,861,-552.294,1.236,-354.423,17.219,-1.5543,861,-546.284,1.236,-344.983,10.43,0.0164,861,-540.615,1.236,-354.751,18.11,1.5877,861,-546.607,1.236,-364.328,10.423,-3.1252,861,-552.294,4.848,-354.423,17.219,-1.5543,861,-546.284,4.848,-344.983,10.43,0.0164,861,-540.615,4.848,-354.751,18.11,1.5877,861,-546.607,4.848,-364.328,10.423,-3.1252,861,-552.294,8.461,-354.423,17.219,-1.5543,861,-546.284,8.461,-344.983,10.43,0.0164,861,-540.615,8.461,-354.751,18.11,1.5877,861,-546.607,8.461,-364.328,10.423,-3.1252,861,-552.294,12.073,-354.423,17.219,-1.5543,861,-546.284,12.073,-344.983,10.43,0.0164,861,-540.615,12.073,-354.751,18.11,1.5877,861,-546.607,12.073,-364.328,10.423,-3.1252,862,-553.365,1.236,-389.83,17.233,-1.5542,862,-547.347,1.236,-380.403,10.423,0.0165,862,-541.678,1.236,-390.165,18.1,1.5873,862,-547.666,1.236,-399.737,10.423,-3.1252,862,-553.365,4.848,-389.83,17.233,-1.5542,862,-547.347,4.848,-380.403,10.423,0.0165,862,-541.678,4.848,-390.165,18.1,1.5873,862,-547.666,4.848,-399.737,10.423,-3.1252,862,-553.365,8.461,-389.83,17.233,-1.5542,862,-547.347,8.461,-380.403,10.423,0.0165,862,-541.678,8.461,-390.165,18.1,1.5873,862,-547.666,8.461,-399.737,10.423,-3.1252,862,-553.365,12.073,-389.83,17.233,-1.5542,862,-547.347,12.073,-380.403,10.423,0.0165,862,-541.678,12.073,-390.165,18.1,1.5873,862,-547.666,12.073,-399.737,10.423,-3.1252,863,-631.407,1.087,-398.645,10.518,-1.5502,863,-592.261,1.087,-393.555,76.869,0.0202,863,-553.281,1.087,-396.994,2.91,1.5874,863,-553.34,1.087,-402.8,2.91,1.576,863,-592.444,1.087,-405.327,76.988,-3.1211,863,-631.407,3.977,-398.645,10.518,-1.5502,863,-592.261,3.977,-393.555,76.869,0.0202,863,-553.281,3.977,-396.994,2.91,1.5874,863,-553.34,3.977,-402.8,2.91,1.576,863,-592.444,3.977,-405.327,76.988,-3.1211,863,-631.407,6.867,-398.645,10.518,-1.5502,863,-592.261,6.867,-393.555,76.869,0.0202,863,-553.281,6.867,-396.994,2.91,1.5874,863,-553.34,6.867,-402.8,2.91,1.576,863,-592.444,6.867,-405.327,76.988,-3.1211,863,-631.407,9.757,-398.645,10.518,-1.5502,863,-592.261,9.757,-393.555,76.869,0.0202,863,-553.281,9.757,-396.994,2.91,1.5874,863,-553.34,9.757,-402.8,2.91,1.576,863,-592.444,9.757,-405.327,76.988,-3.1211,863,-631.407,12.647,-398.645,10.518,-1.5502,863,-592.261,12.647,-393.555,76.869,0.0202,863,-553.281,12.647,-396.994,2.91,1.5874,863,-553.34,12.647,-402.8,2.91,1.576,863,-592.444,12.647,-405.327,76.988,-3.1211,864,-613.417,1.087,-326.462,10.279,-1.5489,864,-582.303,1.087,-321.377,60.817,0.0214,864,-551.372,1.087,-324.655,2.91,1.5927,864,-551.496,1.087,-330.324,2.91,1.5926,864,-582.554,1.087,-332.877,60.818,-3.12,864,-613.417,3.977,-326.462,10.279,-1.5489,864,-582.303,3.977,-321.377,60.817,0.0214,864,-551.372,3.977,-324.655,2.91,1.5927,864,-551.496,3.977,-330.324,2.91,1.5926,864,-582.554,3.977,-332.877,60.818,-3.12,864,-613.417,6.867,-326.462,10.279,-1.5489,864,-582.303,6.867,-321.377,60.817,0.0214,864,-551.372,6.867,-324.655,2.91,1.5927,864,-551.496,6.867,-330.324,2.91,1.5926,864,-582.554,6.867,-332.877,60.818,-3.12,864,-613.417,9.757,-326.462,10.279,-1.5489,864,-582.303,9.757,-321.377,60.817,0.0214,864,-551.372,9.757,-324.655,2.91,1.5927,864,-551.496,9.757,-330.324,2.91,1.5926,864,-582.554,9.757,-332.877,60.818,-3.12,864,-613.417,12.647,-326.462,10.279,-1.5489,864,-582.303,12.647,-321.377,60.817,0.0214,864,-551.372,12.647,-324.655,2.91,1.5927,864,-551.496,12.647,-330.324,2.91,1.5926,864,-582.554,12.647,-332.877,60.818,-3.12,873,-816.232,1.04,-20.375,8.825,-3.1154,873,-826.711,1.04,-20.101,2.74,-3.1154,873,-805.846,1.236,-20.637,6.574,-3.1154,873,-842.101,1.236,-19.688,25.662,-3.1154,873,-801.374,1.236,-15.109,10.13,1.6728,873,-828.188,1.236,-8.781,53.611,0.025,873,-855.558,1.236,-13.718,10.049,-1.5739,873,-816.232,3.97,-20.375,8.825,-3.1154,873,-826.711,3.97,-20.101,2.74,-3.1154,873,-805.846,4.848,-20.637,6.574,-3.1154,873,-842.101,4.848,-19.688,25.662,-3.1154,873,-801.374,4.848,-15.109,10.13,1.6728,873,-828.188,4.848,-8.781,53.611,0.025,873,-855.558,4.848,-13.718,10.049,-1.5739,873,-816.232,6.9,-20.375,8.825,-3.1154,873,-826.711,6.9,-20.101,2.74,-3.1154,873,-805.846,8.461,-20.637,6.574,-3.1154,873,-842.101,8.461,-19.688,25.662,-3.1154,873,-801.374,8.461,-15.109,10.13,1.6728,873,-828.188,8.461,-8.781,53.611,0.025,873,-855.558,8.461,-13.718,10.049,-1.5739,873,-816.232,9.83,-20.375,8.825,-3.1154,873,-826.711,9.83,-20.101,2.74,-3.1154,873,-805.846,12.073,-20.637,6.574,-3.1154,873,-842.101,12.073,-19.688,25.662,-3.1154,873,-801.374,12.073,-15.109,10.13,1.6728,873,-828.188,12.073,-8.781,53.611,0.025,873,-855.558,12.073,-13.718,10.049,-1.5739,873,-816.232,12.76,-20.375,8.825,-3.1154,873,-826.711,12.76,-20.101,2.74,-3.1154,874,-842.041,1.236,14.905,52.385,-3.1154,874,-814.672,1.236,19.833,10.131,1.6727,874,-841.486,1.236,26.161,53.61,0.025,874,-868.855,1.236,21.224,10.049,-1.5739,874,-842.041,4.848,14.905,52.385,-3.1154,874,-814.672,4.848,19.833,10.131,1.6727,874,-841.486,4.848,26.161,53.61,0.025,874,-868.855,4.848,21.224,10.049,-1.5739,874,-842.041,8.461,14.905,52.385,-3.1154,874,-814.672,8.461,19.833,10.131,1.6727,874,-841.486,8.461,26.161,53.61,0.025,874,-868.855,8.461,21.224,10.049,-1.5739,874,-842.041,12.073,14.905,52.385,-3.1154,874,-814.672,12.073,19.833,10.131,1.6727,874,-841.486,12.073,26.161,53.61,0.025,874,-868.855,12.073,21.224,10.049,-1.5739,882,-706.028,1.087,-194.253,9.982,-1.5467,882,-689.677,1.087,-189.057,31.143,0.0237,882,-673.594,1.087,-195.023,9.982,1.5949,882,-689.945,1.087,-200.219,31.143,-3.1179,882,-706.028,3.977,-194.253,9.982,-1.5467,882,-689.677,3.977,-189.057,31.143,0.0237,882,-673.594,3.977,-195.023,9.982,1.5949,882,-689.945,3.977,-200.219,31.143,-3.1179,882,-706.028,6.867,-194.253,9.982,-1.5467,882,-689.677,6.867,-189.057,31.143,0.0237,882,-673.594,6.867,-195.023,9.982,1.5949,882,-689.945,6.867,-200.219,31.143,-3.1179,882,-706.028,9.757,-194.253,9.982,-1.5467,882,-689.677,9.757,-189.057,31.143,0.0237,882,-673.594,9.757,-195.023,9.982,1.5949,882,-689.945,9.757,-200.219,31.143,-3.1179,882,-706.028,12.647,-194.253,9.982,-1.5467,882,-689.677,12.647,-189.057,31.143,0.0237,882,-673.594,12.647,-195.023,9.982,1.5949,882,-689.945,12.647,-200.219,31.143,-3.1179,883,-706.609,1.236,-228.757,9.992,-1.5514,883,-690.288,1.236,-223.478,31.132,0.0189,883,-674.179,1.236,-229.366,9.981,1.5894,883,-690.5,1.236,-234.645,31.14,-3.123,883,-706.609,4.848,-228.757,9.992,-1.5514,883,-690.288,4.848,-223.478,31.132,0.0189,883,-674.179,4.848,-229.366,9.981,1.5894,883,-690.5,4.848,-234.645,31.14,-3.123,883,-706.609,8.461,-228.757,9.992,-1.5514,883,-690.288,8.461,-223.478,31.132,0.0189,883,-674.179,8.461,-229.366,9.981,1.5894,883,-690.5,8.461,-234.645,31.14,-3.123,883,-706.609,12.073,-228.757,9.992,-1.5514,883,-690.288,12.073,-223.478,31.132,0.0189,883,-674.179,12.073,-229.366,9.981,1.5894,883,-690.5,12.073,-234.645,31.14,-3.123,896,-907.04,1.093,-61.589,2.91,-1.5568,896,-904.993,1.093,-57.847,2.756,0.0147,896,-903.124,1.093,-54.644,2.91,-1.5566,896,-899.991,1.093,-51.285,2.91,0.013,896,-893.991,1.093,-51.363,2.91,0.013,896,-890.95,1.093,-54.675,2.91,1.5843,896,-889.27,1.093,-57.803,2.617,0.0155,896,-887.432,1.093,-61.726,2.91,1.5843,896,-897.288,1.093,-65.49,17.49,-3.1284,896,-907.04,4.01,-61.589,2.91,-1.5568,896,-904.993,4.01,-57.847,2.756,0.0147,896,-903.124,4.01,-54.644,2.91,-1.5566,896,-899.991,4.01,-51.285,2.91,0.013,896,-893.991,4.01,-51.363,2.91,0.013,896,-890.95,4.01,-54.675,2.91,1.5843,896,-889.27,4.01,-57.803,2.617,0.0155,896,-887.432,4.01,-61.726,2.91,1.5843,896,-897.288,4.01,-65.49,17.49,-3.1284,896,-907.04,6.926,-61.589,2.91,-1.5568,896,-904.993,6.926,-57.847,2.756,0.0147,896,-903.124,6.926,-54.644,2.91,-1.5566,896,-899.991,6.926,-51.285,2.91,0.013,896,-893.991,6.926,-51.363,2.91,0.013,896,-890.95,6.926,-54.675,2.91,1.5843,896,-889.27,6.926,-57.803,2.617,0.0155,896,-887.432,6.926,-61.726,2.91,1.5843,896,-897.288,6.926,-65.49,17.49,-3.1284,902,-998.665,1.093,-38.61,7.48,-1.5494,902,-966.274,1.093,-34.641,62.735,0.0212,902,-934.084,1.093,-39.974,7.475,1.5924,902,-966.474,1.093,-43.943,62.733,-3.1206,902,-998.665,4.01,-38.61,7.48,-1.5494,902,-966.274,4.01,-34.641,62.735,0.0212,902,-934.084,4.01,-39.974,7.475,1.5924,902,-966.474,4.01,-43.943,62.733,-3.1206,902,-998.665,6.926,-38.61,7.48,-1.5494,902,-966.274,6.926,-34.641,62.735,0.0212,902,-934.084,6.926,-39.974,7.475,1.5924,902,-966.474,6.926,-43.943,62.733,-3.1206,906,-1083.829,1.093,-99.535,7.48,-1.5492,906,-1068.413,1.093,-95.205,29.027,0.0211,906,-1036.207,1.093,-95.888,32.015,0.0213,906,-1019.248,1.093,-100.893,7.469,1.5923,906,-1051.639,1.093,-104.862,62.734,-3.1207,906,-1083.829,4.01,-99.535,7.48,-1.5492,906,-1068.413,4.01,-95.205,29.027,0.0211,906,-1036.207,4.01,-95.888,32.015,0.0213,906,-1019.248,4.01,-100.893,7.469,1.5923,906,-1051.639,4.01,-104.862,62.734,-3.1207,906,-1083.829,6.926,-99.535,7.48,-1.5492,906,-1068.413,6.926,-95.205,29.027,0.0211,906,-1036.207,6.926,-95.888,32.015,0.0213,906,-1019.248,6.926,-100.893,7.469,1.5923,906,-1051.639,6.926,-104.862,62.734,-3.1207,912,-1173.196,1.093,-126.362,2.91,-1.5637,912,-1175.723,1.093,-122.206,2.91,-3.1353,912,-1181.005,1.093,-122.173,2.91,-3.1353,912,-1183.714,1.093,-119.343,2.91,-1.5645,912,-1183.68,1.093,-113.887,2.91,-1.5645,912,-1183.645,1.093,-108.432,2.91,-1.5645,912,-1180.718,1.093,-105.636,2.91,0.0058,912,-1175.068,1.093,-105.67,2.91,0.0058,912,-1172.206,1.093,-112.956,12.489,1.5773,912,-1147.763,1.093,-120.204,47.593,0.0061,912,-1123.118,1.093,-123.051,2.91,1.5765,912,-1123.148,1.093,-128.275,2.91,1.5765,912,-1148.195,1.093,-130.822,48.268,-3.1356,912,-1173.196,4.01,-126.362,2.91,-1.5637,912,-1175.723,4.01,-122.206,2.91,-3.1353,912,-1181.005,4.01,-122.173,2.91,-3.1353,912,-1183.714,4.01,-119.343,2.91,-1.5645,912,-1183.68,4.01,-113.887,2.91,-1.5645,912,-1183.645,4.01,-108.432,2.91,-1.5645,912,-1180.718,4.01,-105.636,2.91,0.0058,912,-1175.068,4.01,-105.67,2.91,0.0058,912,-1172.206,4.01,-112.956,12.489,1.5773,912,-1147.763,4.01,-120.204,47.593,0.0061,912,-1123.118,4.01,-123.051,2.91,1.5765,912,-1123.148,4.01,-128.275,2.91,1.5765,912,-1148.195,4.01,-130.822,48.268,-3.1356,912,-1173.196,6.926,-126.362,2.91,-1.5637,912,-1175.723,6.926,-122.206,2.91,-3.1353,912,-1181.005,6.926,-122.173,2.91,-3.1353,912,-1183.714,6.926,-119.343,2.91,-1.5645,912,-1183.68,6.926,-113.887,2.91,-1.5645,912,-1183.645,6.926,-108.432,2.91,-1.5645,912,-1180.718,6.926,-105.636,2.91,0.0058,912,-1175.068,6.926,-105.67,2.91,0.0058,912,-1172.206,6.926,-112.956,12.489,1.5773,912,-1147.763,6.926,-120.204,47.593,0.0061,912,-1123.118,6.926,-123.051,2.91,1.5765,912,-1123.148,6.926,-128.275,2.91,1.5765,912,-1148.195,6.926,-130.822,48.268,-3.1356]);
let lastBarcodeWindows=[];
const hexToRgb01=hex=>{const n=parseInt(hex.slice(1),16);return[((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255];};
const RGB_BOYA_MASONRY=hexToRgb01('#a5a79e'),RGB_DORM_GLASS_DARK=hexToRgb01('#4c5d63'),RGB_KAI_DARK_OLD=hexToRgb01('#273c3e'),RGB_KAI_DARK_PREV=hexToRgb01('#384448'),RGB_KAI_DARK_NEW=hexToRgb01('#5b7177'),RGB_KAI_LIGHT_A=hexToRgb01('#c9cac3'),RGB_KAI_LIGHT_B=hexToRgb01('#c2c6bd'),RGB_KAI_LIGHT_PREV=hexToRgb01('#b9bab2'),RGB_KAI_LIGHT_NEW=hexToRgb01('#b6b7b1'),RGB_KAI_LOUVER_OLD=hexToRgb01('#475653'),RGB_KAI_LOUVER_NEW=hexToRgb01('#566562'),RGB_405_GLASS=hexToRgb01('#4f6668'),RGB_405_FRAME_A=hexToRgb01('#5d6966'),RGB_405_FRAME_B=hexToRgb01('#67726e'),RGB_405_WALL=hexToRgb01('#ccc7b8'),RGB_SCI3_BRICK=hexToRgb01('#858d8b'),RGB_SCI3_RED=hexToRgb01('#653633'),RGB_SCI3_GLASS=hexToRgb01('#4c6872');
const handles=key=>!!key&&(BARCODE_KEYS.has(key)||BOYA_RE.test(key)||DORM45_RE.test(key)||key==='box'||key==='recessFrametrue'||key==='v30-box'||key==='v30-v12-kai-screen'||key==='v30-plane'||RETIRED_SIGN_BUCKETS.has(key)||LAW102_RE.test(key)||SCI3_RETAINED_RE.test(key));
function fitBarcode(key,rows,spatial,geometry){
 if(key==='v30-v17-glass'){
  const groups=new Map();
  for(let i=0;i<rows.length;i+=28){
   const pid=Math.round(rows[i+21]);if(!BARCODE_IDS.has(pid))continue;
   const gw=Math.hypot(rows[i],rows[i+2]);if(gw<=0.01)continue;
   const ux=rows[i]/gw,uz=rows[i+2]/gw,d=Math.hypot(rows[i+8],rows[i+10])||1,nx=rows[i+8]/d,nz=rows[i+10]/d,cx=rows[i+12],cy=rows[i+13],cz=rows[i+14],nProj=cx*nx+cz*nz,uProj=cx*ux+cz*uz;
   const gKey=pid+'|'+Math.round(cy*10)+'|'+Math.round(nx*50)+'|'+Math.round(nz*50)+'|'+Math.round(nProj*5);
   if(!groups.has(gKey))groups.set(gKey,[]);groups.get(gKey).push({off:i,pid,gw,ux,uz,nx,nz,cx,cy,cz,uProj,nProj});
  }
  const windows=[];
  for(const arr of groups.values()){
   arr.sort((a,b)=>a.uProj-b.uProj);let start=0;
   while(start<arr.length){
    let end=start;while(end+1<arr.length&&arr[end+1].uProj-arr[end].uProj<=1.30&&arr[end].gw<0.75&&arr[end+1].gw<0.75)end++;
    const len=end-start+1;
    if(len>1&&arr[start].gw<0.75){
     let sumW=0;for(let k=start;k<=end;k++)sumW+=arr[k].gw;
     const avgW=sumW/len,targetW=Math.min(0.95,Math.max(0.78,avgW*1.48)),scale=targetW/avgW,firstU=arr[start].uProj,lastU=arr[end].uProj,newStep=((lastU-firstU)/(len-1))*1.32,midU=0.5*(firstU+lastU);
     for(let k=0;k<len;k++){const item=arr[start+k];windows.push({off:item.off,pid:item.pid,gw:item.gw,targetW,scale,ux:item.ux,uz:item.uz,nx:item.nx,nz:item.nz,cy:item.cy,oldU:item.uProj,newU:midU+(k-0.5*(len-1))*newStep,nProj:item.nProj});}
    }
    start=end+1;
   }
  }
  lastBarcodeWindows=windows;if(!windows.length)return null;
  const out=new Float32Array(rows);for(const w of windows){const i=w.off,shift=w.newU-w.oldU;out[i]*=w.scale;out[i+2]*=w.scale;out[i+12]+=w.ux*shift;out[i+14]+=w.uz*shift;}
  return rebuild(out,geometry,spatial);
 }
 if(!lastBarcodeWindows.length)return null;
 const already=new Set();
 for(let i=0;i<rows.length;i+=28){
  const pid=Math.round(rows[i+21]);if(!BARCODE_IDS.has(pid)||Math.abs(rows[i+5])>0.25)continue;
  const barW=Math.hypot(rows[i],rows[i+2]),cx=rows[i+12],cy=rows[i+13],cz=rows[i+14];
  for(let wi=0;wi<lastBarcodeWindows.length;wi++){const w=lastBarcodeWindows[wi];if(w.pid===pid&&Math.abs(cy-w.cy)<=1.15&&Math.abs(cx*w.nx+cz*w.nz-w.nProj)<=0.22&&Math.abs(cx*w.ux+cz*w.uz-w.newU)<=w.targetW*0.5+0.16&&barW>=w.targetW-0.03)already.add(wi);}
 }
 const out=new Float32Array(rows);let dirty=false;
 for(let i=0;i<out.length;i+=28){
  const pid=Math.round(out[i+21]);if(!BARCODE_IDS.has(pid))continue;
  const cx=out[i+12],cy=out[i+13],cz=out[i+14];let best=null,bestDist=Infinity,bestDu=0;
  for(let wi=0;wi<lastBarcodeWindows.length;wi++){
   if(already.has(wi))continue;const w=lastBarcodeWindows[wi];if(w.pid!==pid||Math.abs(cy-w.cy)>1.15)continue;
   const dn=cx*w.nx+cz*w.nz-w.nProj;if(Math.abs(dn)>0.22)continue;const du=cx*w.ux+cz*w.uz-w.oldU;if(Math.abs(du)>w.gw*0.5+0.14)continue;
   const d2=du*du+dn*dn;if(d2<bestDist){bestDist=d2;best=w;bestDu=du;}
  }
  if(!best)continue;const shift=(best.newU+bestDu*best.scale)-(best.oldU+bestDu);
  out[i+12]+=best.ux*shift;out[i+14]+=best.uz*shift;if(Math.abs(out[i+5])<=0.25){out[i]*=best.scale;out[i+2]*=best.scale;}dirty=true;
 }
 return dirty?rebuild(out,geometry,spatial):null;
}
function fit(key,rows,spatial,geometry){
 if(!rows||!rows.length)return null;
 if(key==='v30-plane'||RETIRED_SIGN_BUCKETS.has(key)){
  if(RETIRED_SIGN_BUCKETS.has(key))return {data:new Float32Array(0),spatial:new Float32Array(0),geometry,count:0};
  const keep=[];for(let i=0;i<rows.length;i+=28){if(Math.round(rows[i+20])!==8){keep.push(i);continue;}const pid=Math.round(rows[i+21]);if(RETIRED_V30_SIGN_PIDS.has(pid)||(pid===181&&rows[i+14]>550))continue;keep.push(i);}
  if(keep.length*28===rows.length)return null;
  const data=new Float32Array(keep.length*28),outSp=new Float32Array(keep.length*5);
  for(let k=0;k<keep.length;k++){const off=keep[k];data.set(rows.subarray(off,off+28),k*28);if(spatial&&spatial.length>=(off/28)*5+5)outSp.set(spatial.subarray((off/28)*5,(off/28)*5+5),k*5);}
  return {data,spatial:outSp,geometry,count:keep.length};
 }
 if(BARCODE_KEYS.has(key))return fitBarcode(key,rows,spatial,geometry);
 let out=null,gDirty=false;
 if(BOYA_RE.test(key)){for(let i=0;i<rows.length;i+=28)if(Math.round(rows[i+21])===286&&Math.round(rows[i+20])===13){out??=new Float32Array(rows);paintRow(out,i,RGB_BOYA_MASONRY,24);}return out?{data:out,spatial,geometry,count:out.length/28}:null;}
 if(DORM45_RE.test(key)){
  const isB44=/^(?:044|045)-.*-04[45]-balcony-\d+-box$/.test(key),isB46=key==='046-wing-balconies-box';
  for(let i=0;i<rows.length;i+=28){
   if(!DORM_45_IDS.has(Math.round(rows[i+21])))continue;const mat=Math.round(rows[i+20]);
   if(mat===5&&!rgbNear(rows,i,RGB_DORM_GLASS_DARK,0.008-1e-9)){out??=new Float32Array(rows);paintRow(out,i,RGB_DORM_GLASS_DARK);const d=Math.hypot(out[i+8],out[i+10]);if(d>1e-4){out[i+12]-=(out[i+8]/d)*0.035;out[i+14]-=(out[i+10]/d)*0.035;gDirty=true;}}
   if(isB44&&mat===24){
    const d=Math.hypot(rows[i+8],rows[i+10]),h=rows[i+5];
    if(d>1.30&&d<1.80){out??=new Float32Array(rows);const sc=(d-0.64)/d,nx=out[i+8]/d,nz=out[i+10]/d;out[i+8]*=sc;out[i+10]*=sc;out[i+12]+=nx*0.32;out[i+14]+=nz*0.32;gDirty=true;}
    if((h>0.158&&h<0.162)||(h>0.298&&h<0.302)){out??=new Float32Array(rows);out[i+5]=h-0.006;out[i+13]+=0.003;gDirty=true;}
   }else if(isB46&&mat===24){const w=Math.hypot(rows[i],rows[i+2]);if(w>0.90){out??=new Float32Array(rows);const sc=0.66/w,tr=w-0.66,ux=out[i]/w,uz=out[i+2]/w;out[i]*=sc;out[i+2]*=sc;out[i+12]-=ux*(tr*0.5);out[i+14]-=uz*(tr*0.5);gDirty=true;}}
  }
  return out?{data:out,spatial:gDirty?prepSp(out,geometry,spatial):spatial,geometry,count:out.length/28}:null;
 }
 if(key==='v30-box'||key==='v30-v12-kai-screen'||LAW102_RE.test(key)){
  if(key.startsWith('law102-roof321-'))return null;
  const isSF=key.includes('screen172')||key.includes('east292')||key.includes('envelope171');
  for(let i=0;i<rows.length;i+=28){
   if(Math.round(rows[i+21])!==102)continue;const mat=Math.round(rows[i+20]);if(mat===8)continue;
   if(mat===20&&!rgbNear(rows,i,RGB_KAI_DARK_NEW,0.004-1e-9)&&(rgbNear(rows,i,RGB_KAI_DARK_OLD,0.03-1e-9)||rgbNear(rows,i,RGB_KAI_DARK_PREV,0.02-1e-9))){out??=new Float32Array(rows);paintRow(out,i,RGB_KAI_DARK_NEW);}
   else if((mat===24||mat===9)&&!rgbNear(rows,i,RGB_KAI_LIGHT_NEW,0.004-1e-9)&&(rgbNear(rows,i,RGB_KAI_LIGHT_A,0.025-1e-9)||rgbNear(rows,i,RGB_KAI_LIGHT_B,0.025-1e-9)||rgbNear(rows,i,RGB_KAI_LIGHT_PREV,0.01-1e-9))){out??=new Float32Array(rows);paintRow(out,i,RGB_KAI_LIGHT_NEW);}
   else if(mat===9&&(rows[i+23]>=1.45||isSF)&&rgbNear(rows,i,RGB_KAI_LOUVER_OLD,0.025-1e-9)){out??=new Float32Array(rows);paintRow(out,i,RGB_KAI_LOUVER_NEW);}
  }
  return out?{data:out,spatial,geometry,count:out.length/28}:null;
 }
 if(key==='box'){
  for(let i=0;i<rows.length;i+=28){
   const pid=Math.round(rows[i+21]),mat=Math.round(rows[i+20]);
   if(pid===405){
    if(mat===28&&!rgbNear(rows,i,RGB_405_GLASS,0.01-1e-9)){out??=new Float32Array(rows);paintRow(out,i,RGB_405_GLASS);}
    else if(mat===29){const tgt=rows[i+5]<0.5?RGB_405_FRAME_B:RGB_405_FRAME_A;if(!rgbNear(rows,i,tgt,0.01-1e-9)){out??=new Float32Array(rows);paintRow(out,i,tgt);}}
    else if(mat===24&&!rgbNear(rows,i,RGB_405_WALL,0.01-1e-9)){out??=new Float32Array(rows);paintRow(out,i,RGB_405_WALL);}
   }else if(pid===8){
    if(mat===5&&!rgbNear(rows,i,RGB_SCI3_GLASS,0.01-1e-9)){out??=new Float32Array(rows);paintRow(out,i,RGB_SCI3_GLASS);}
    else if(mat===24&&rows[i+13]<28.0&&!rgbNear(rows,i,RGB_SCI3_BRICK,0.01-1e-9)){out??=new Float32Array(rows);paintRow(out,i,RGB_SCI3_BRICK,18);}
   }
  }
  return out?{data:out,spatial,geometry,count:out.length/28}:null;
 }
 if(key==='recessFrametrue'){for(let i=0;i<rows.length;i+=28)if(Math.round(rows[i+21])===8&&(Math.round(rows[i+20])!==29||!rgbNear(rows,i,RGB_SCI3_RED,0.01-1e-9))){out??=new Float32Array(rows);paintRow(out,i,RGB_SCI3_RED,29);}return out?{data:out,spatial,geometry,count:out.length/28}:null;}
 if(SCI3_RETAINED_RE.test(key)){for(let i=0;i<rows.length;i+=28)if(Math.round(rows[i+21])===8&&(Math.round(rows[i+20])!==18||!rgbNear(rows,i,RGB_SCI3_BRICK,0.01-1e-9))){out??=new Float32Array(rows);paintRow(out,i,RGB_SCI3_BRICK,18);}return out?{data:out,spatial,geometry,count:out.length/28}:null;}
 return null;
}
function planeSeg(x0,z0,x1,z1,oNx,oNz){
 const dx=x1-x0,dz=z1-z0,L=Math.hypot(dx,dz);let nx=-dz/L,nz=dx/L;if(oNx!==undefined&&nx*oNx+nz*oNz<0){nx=-nx;nz=-nz;}
 const ux=nz,uz=-nx;return {nx,nz,d:x0*nx+z0*nz,u0:x0*ux+z0*uz,u1:x1*ux+z1*uz,len:L};
}
function emit(engine){
 if(!engine||typeof engine.add!=='function'||!Geo||!M)return;
 const b=box(),wBox=(key,nx,nz,pD,u0,u1,y0,y1,oN,d,hex,mat,pid)=>engine.add(key,b,M.transform([(pD+oN)*nx+0.5*(u0+u1)*nz,0.5*(y0+y1),(pD+oN)*nz-0.5*(u0+u1)*nx],[Math.abs(u1-u0),Math.abs(y1-y0),d],Math.atan2(nx,nz)),hex,[mat,pid,0,1.0]);
 for(let i=0;i<SILL_RUNS.length;i+=6)engine.add('facade-polish-sill-stone',b,M.transform([SILL_RUNS[i+1],SILL_RUNS[i+2],SILL_RUNS[i+3]],[SILL_RUNS[i+4],0.11,0.22],SILL_RUNS[i+5]),'#c6c3b6',[21,SILL_RUNS[i],0,1.0]);
 {
  const nx=0.99918,nz=-0.04050,d=455.669*nx+600.484*nz,uC=455.669*nz-600.484*nx;
  for(const du of [-4.64,-3.71,-2.78,-0.93,0,0.93,2.78,3.71,4.64]){const u=uC+du;wBox('facade-polish-mullion-247',nx,nz,d,u-0.0325,u+0.0325,9.341,52.861,0.075,0.11,'#495257',29,247);}
  const ys=[9.34];for(let j=0;j<10;j++)ys.push(12.167+j*3.7868);ys.push(50.03,51.93);
  for(const y of ys)wBox('facade-polish-mullion-247',nx,nz,d,uC-5.565,uC+5.565,y-0.045,y+0.045,0.085,0.13,'#495257',29,247);
 }
 {
  const R=Math.atan2(3.609,66.384),CO=Math.cos(R),SI=Math.sin(R),eastN=[CO,-SI],westN=[-CO,SI],southN=[SI,CO],northN=[-SI,-CO];
  const addGrid=(cx,cy,cz,w,h,n,nV,ys,offN)=>{
   const [nx,nz]=n,d=cx*nx+cz*nz,uc=cx*nz-cz*nx;
   for(let k=0;k<nV;k++){const u=uc+(k-0.5*(nV-1))*(w/(nV+1));wBox('facade-polish-mullion-19',nx,nz,d,u-0.03,u+0.03,cy-h*0.5,cy+h*0.5,offN,0.08,'#495257',29,19);}
   for(const y of ys)wBox('facade-polish-mullion-19',nx,nz,d,uc-w*0.5,uc+w*0.5,y-0.035,y+0.035,offN,0.09,'#495257',29,19);
  };
  addGrid(289.05,9.40,93.72,10.40,17.60,eastN,5,[3.74,7.54,11.34,15.14],0.055);addGrid(288.31,9.40,80.14,10.40,17.60,eastN,5,[3.74,7.54,11.34,15.14],0.055);addGrid(288.68,10.88,86.93,3.20,14.65,eastN,1,[7.54,11.34,15.14],0.055);
  addGrid(231.50,7.20,78.85,1.85,22.00,westN,1,[-0.06,3.74,7.54,11.34,15.14],0.055);addGrid(231.70,7.24,82.10,1.55,22.00,westN,1,[-0.06,3.74,7.54,11.34,15.14],0.055);addGrid(231.60,2.84,80.60,1.60,13.19,westN,1,[-0.06,3.74,7.54],0.055);addGrid(232.60,7.24,99.50,5.20,22.00,westN,3,[-0.06,3.74,7.54,11.34,15.14],0.055);
  for(let k=0;k<12;k++)addGrid(229.50+k*5.392,8.80,125.06-k*0.2934,3.25,9.70,southN,1,[6.34,10.14],0.025);
  for(let k=0;k<11;k++)addGrid(226.00+k*5.941,8.80,55.07-k*0.323,3.00,9.70,northN,1,[6.34,10.14],0.025);
  const addBlank=(seg,dP,sK,spans)=>{for(const [z0,z1] of spans){const uA=((dP+sK*z0)/0.9985)*eastN[1]-z0*eastN[0],uB=((dP+sK*z1)/0.9985)*eastN[1]-z1*eastN[0],uLo=Math.min(uA,uB),uHi=Math.max(uA,uB),nR=Math.max(2,Math.round((uHi-uLo)/1.9));for(let k=0;k<nR;k++){const u=uLo+(k+0.5)*((uHi-uLo)/nR);wBox('facade-polish-mullion-19',seg.nx,seg.nz,dP,u-0.06,u+0.06,0.0,17.85,0.04,0.10,'#495257',29,19);}for(const y of [0.55,4.40,8.80,13.40,17.75])wBox('facade-polish-mullion-19',seg.nx,seg.nz,dP,uLo,uHi,y-0.08,y+0.08,0.045,0.09,'#9da299',24,19);}};
  addBlank(planeSeg(288.793,51.775,290.05,74.74,eastN[0],eastN[1]),285.54,0.0543,[[51.90,57.65],[60.35,61.95],[64.55,66.15],[68.85,74.60]]);
  addBlank(planeSeg(290.69,98.942,291.936,121.527,eastN[0],eastN[1]),284.80,0.0549,[[99.10,104.60],[107.35,108.95],[111.55,113.10],[115.85,121.40]]);
  for(const [z0,z1] of [[75.1,85.1],[88.8,98.7]]){const uA=((283.43+0.0549*z0)/0.9985)*eastN[1]-z0*eastN[0],uB=((283.43+0.0549*z1)/0.9985)*eastN[1]-z1*eastN[0],uLo=Math.min(uA,uB),uHi=Math.max(uA,uB);for(let k=0;k<5;k++){const u=uLo+(k+0.5)*((uHi-uLo)/5);wBox('facade-polish-mullion-19',eastN[0],eastN[1],283.43,u-0.05,u+0.05,0.60,3.52,0.04,0.09,'#495257',29,19);}wBox('facade-polish-mullion-19',eastN[0],eastN[1],283.43,uLo,uHi,3.40,3.55,0.045,0.09,'#9da299',24,19);}
  for(const [x,z,span] of [[227.35,125.17,1.4],[291.12,121.65,1.5]]){const [nx,nz]=southN,d=x*nx+z*nz,uc=x*nz-z*nx;wBox('facade-polish-mullion-19',nx,nz,d,uc-0.04,uc+0.04,0.0,17.85,0.03,0.06,'#4e5658',29,19);for(const y of [2.04,7.14,12.24,17.34])wBox('facade-polish-mullion-19',nx,nz,d,uc-span*0.48,uc+span*0.48,y-0.07,y+0.07,0.04,0.08,'#b9beb3',21,19);}
 }
 {
  const yaw=0.24012303081,CO=Math.cos(yaw),SI=Math.sin(yaw),toW=(lx,y,lz)=>[114.5+lx*CO+lz*SI,y,-291.0-lx*SI+lz*CO];
  for(const z of [{lx:-0.37,y:4.94,lz:-11.4,h:7.4,d:3.0,col:'#7b837e'},{lx:-0.37,y:7.34,lz:-7.4,h:7.2,d:2.8,col:'#938a78'},{lx:-0.37,y:6.34,lz:-2.2,h:9.8,d:3.4,col:'#846e64'},{lx:-0.37,y:2.74,lz:2.8,h:4.0,d:3.2,col:'#7b837e'},{lx:-0.37,y:5.94,lz:7.4,h:7.8,d:2.8,col:'#938a78'},{lx:-0.37,y:7.94,lz:11.6,h:7.0,d:2.6,col:'#846e64'}])engine.add('facade-polish-768-climb',b,M.transform(toW(z.lx,z.y,z.lz),[0.04,z.h,z.d],yaw),z.col,[24,177,0,1.0]);
  for(const s of [{zc:-9.5,w:9.0,h:12.8},{zc:0.0,w:10.0,h:15.0},{zc:9.5,w:9.0,h:12.8}]){
   const yTop=0.20+s.h,z0=s.zc-s.w*0.5,z1=s.zc+s.w*0.5;
   for(let lz=z0+1.5;lz<=z1-1.4;lz+=1.5){if(lz>1.3&&lz<5.2){engine.add('facade-polish-768-climb',b,M.transform(toW(-0.37,2.89,lz),[0.05,5.3,0.05],yaw),'#495257',[29,177,0,1.0]);engine.add('facade-polish-768-climb',b,M.transform(toW(-0.37,13.84,lz),[0.05,2.4,0.05],yaw),'#495257',[29,177,0,1.0]);}else engine.add('facade-polish-768-climb',b,M.transform(toW(-0.37,0.20+s.h*0.5,lz),[0.05,s.h-0.2,0.05],yaw),'#495257',[29,177,0,1.0]);}
   for(let y=2.24;y<yTop-0.6;y+=2.2)engine.add('facade-polish-768-climb',b,M.transform(toW(-0.37,y,s.zc===0&&y>5.54&&y<11.74?-1.8:s.zc),[0.05,0.05,s.zc===0&&y>5.54&&y<11.74?6.2:s.w-0.2],yaw),'#495257',[29,177,0,1.0]);
   for(let lz=z0+1.2;lz<=z1-1.0;lz+=3.0)engine.add('facade-polish-768-climb',b,M.transform(toW(-1.66,0.20+s.h*0.5,lz),[0.12,s.h-0.3,0.12],yaw),'#495257',[29,177,0,1.0]);
   for(const y of [2.94,6.94,10.94])if(y<yTop-0.4)engine.add('facade-polish-768-climb',b,M.transform(toW(-1.66,y,s.zc),[0.12,0.14,s.w-0.3],yaw),'#495257',[29,177,0,1.0]);
   for(let lz=z0+0.5;lz<=z1-0.4;lz+=2.0)engine.add('facade-polish-768-climb',b,M.transform(toW(0.9,yTop+0.34,lz),[5.8,0.14,0.10],yaw),'#495257',[29,177,0,1.0]);
  }
  const gCO=Math.cos(-0.24),gSI=Math.sin(-0.24),gW=(lx,y,lz)=>[146.0+lx*gCO+lz*gSI,y,-295.0-lx*gSI+lz*gCO];
  for(const px of [-6.0,6.0])for(const y of [4.24,7.24,10.19])engine.add('facade-polish-768-climb',b,M.transform(gW(px,y,0),[0.36,0.18,0.36],-0.24),'#495257',[29,768,0,1.0]);
  for(const px of [-4.0,-2.0,0.0,2.0,4.0])engine.add('facade-polish-768-climb',b,M.transform(gW(px,10.56,0),[0.10,0.24,1.15],-0.24),'#495257',[29,768,0,1.0]);
 }
 for(const [p,nP,yT,sI] of [[planeSeg(251.11,-382.34,265.02,-348.09,0.926,-0.376),6,26.27,0.2],[planeSeg(265.02,-348.09,258.18,-347.31,0.114,0.994),0,26.27,0.1],[planeSeg(237.69,-403.02,235.26,-424.25,-0.994,0.114),4,28.47,0.2]]){
  const uS=Math.min(p.u0,p.u1),uE=Math.max(p.u0,p.u1);
  if(nP)for(let k=1;k<=nP;k++){const u=uS+(k/(nP+1))*(uE-uS);wBox('facade-polish-249-pilasters',p.nx,p.nz,p.d,u-0.22,u+0.22,0.52,yT,0.06,0.14,'#c6c3b6',21,249);}
  else for(const u of [uS+0.45,uE-0.45])wBox('facade-polish-249-pilasters',p.nx,p.nz,p.d,u-0.22,u+0.22,0.52,yT,0.06,0.14,'#c6c3b6',21,249);
  for(const y of [5.47,11.47,17.47,23.47])wBox('facade-polish-249-pilasters',p.nx,p.nz,p.d,uS+sI,uE-sI,y-0.14,y+0.14,0.07,0.16,'#c6c3b6',21,249);
  wBox('facade-polish-249-pilasters',p.nx,p.nz,p.d,uS,uE,0.46,1.31,0.08,0.18,'#a8a9a1',21,249);
 }
 {
  const nx=0.1820,nz=0.9833,zAtX=x=>(-149.663-nx*x)/nz,u0=326.35*nz-zAtX(326.35)*nx,u1=341.25*nz-zAtX(341.25)*nx,uLo=Math.min(u0,u1),uHi=Math.max(u0,u1);
  wBox('facade-polish-99-south',nx,nz,-149.663,uLo,uLo+0.52,0.04,22.14,0.06,0.14,'#c6c3b6',21,99);wBox('facade-polish-99-south',nx,nz,-149.663,uHi-0.52,uHi,0.04,22.14,0.06,0.14,'#c6c3b6',21,99);
  for(let k=1;k<=4;k++){const u=uLo+(k/5)*(uHi-uLo);wBox('facade-polish-99-south',nx,nz,-149.663,u-0.05,u+0.05,1.09,21.64,0.03,0.06,'#9ea39b',24,99);}
  for(const y of [3.84,7.44,11.04,14.64,18.24])wBox('facade-polish-99-south',nx,nz,-149.663,uLo+0.50,uHi-0.50,y-0.05,y+0.05,0.03,0.06,'#9ea39b',24,99);
  wBox('facade-polish-99-south',nx,nz,-149.663,uLo,uHi,0.00,1.05,0.07,0.16,'#b4b5ac',21,99);
 }
 for(const [x0,z0,x1,z1,oNx,oNz,y0,y1,nFins,ys] of [[308.49,-304.12,313.28,-282.22,0.977,-0.214,1.21,22.01,10,[5.41,9.61,13.81,18.01]],[322.60,-306.50,310.69,-303.90,0.214,0.977,16.71,29.11,6,[19.81,22.91,26.01]],[310.69,-303.90,307.88,-316.71,-0.977,0.214,16.71,29.71,6,[19.81,22.91,26.01]],[307.88,-316.71,332.45,-322.08,-0.214,-0.977,16.71,29.71,10,[19.81,22.91,26.01]]]){
  const p=planeSeg(x0,z0,x1,z1,oNx,oNz),uLo=Math.min(p.u0,p.u1),uHi=Math.max(p.u0,p.u1);
  for(let k=1;k<=nFins;k++){const u=uLo+(k/(nFins+1))*(uHi-uLo);wBox('facade-polish-101-core',p.nx,p.nz,p.d,u-0.05,u+0.05,y0,y1,0.08,0.18,'#495257',29,101);}
  for(const y of ys)wBox('facade-polish-101-core',p.nx,p.nz,p.d,uLo+0.15,uHi-0.15,y-0.08,y+0.08,0.04,0.10,'#50585d',29,101);
 }
 {
  const R=Math.atan2(5.541,41.276),CO=Math.cos(R),SI=Math.sin(R),toW=(u,v)=>[321.562+u*CO+v*SI,-171.304-u*SI+v*CO];
  for(const [uA,vA,uB,vB,oNx,oNz,y0,y1,step,tr,pierUs,offN] of [
   [4.90,36.2,4.90,0.2,-CO,SI,0.00,8.40,2.8,[0.12,1.95,3.85,6.15,8.28],[0.02,0.34,0.67,0.98],0.05],[4.90,77.8,4.90,42.8,-CO,SI,0.00,8.40,2.8,[0.12,1.95,3.85,6.15,8.28],[0.02,0.34,0.67,0.98],0.05],
   [4.90,42.5,4.90,36.5,-CO,SI,3.75,8.40,2.0,[3.85,6.15,8.28],null,0.05],[7.20,42.4,7.20,36.6,-CO,SI,0.00,3.75,2.0,[0.12,1.95,3.68],null,0.05],
   [41.75,0.2,41.75,77.8,CO,-SI,0.00,8.40,2.6,[0.12,1.95,3.85,6.15,8.28],[0.02,0.21,0.40,0.60,0.80,0.98],0.06],[41.6,0.00,5.0,0.00,-SI,-CO,0.00,8.40,2.6,[0.12,1.95,3.85,6.15,8.28],[0.02,0.26,0.50,0.74,0.98],0.06],[5.0,78.06,41.6,78.06,SI,CO,0.00,8.40,2.6,[0.12,1.95,3.85,6.15,8.28],[0.02,0.26,0.50,0.74,0.98],0.06]
  ]){
   const a=toW(uA,vA),c=toW(uB,vB),p=planeSeg(a[0],a[1],c[0],c[1],oNx,oNz),uLo=Math.min(p.u0,p.u1),uHi=Math.max(p.u0,p.u1),span=uHi-uLo,cnt=Math.max(2,Math.floor(span/step));
   for(let k=1;k<cnt;k++){const u=uLo+(k/cnt)*span;wBox('facade-polish-6-lobby',p.nx,p.nz,p.d,u-0.04,u+0.04,y0,y1,offN,0.14,'#495257',29,6);}
   for(const y of tr)wBox('facade-polish-6-lobby',p.nx,p.nz,p.d,uLo,uHi,y-0.065,y+0.065,offN+0.01,0.15,'#495257',29,6);
   if(pierUs)for(const frac of pierUs){const u=uLo+frac*span;wBox('facade-polish-6-lobby',p.nx,p.nz,p.d,u-0.22,u+0.22,y0,y1,offN+0.03,0.22,'#c6c3b6',21,6);}
  }
 }
 {
  const west=planeSeg(127.26,-189.01,110.14,-250.35,-0.963,0.269),wLo=Math.min(west.u0,west.u1),wHi=Math.max(west.u0,west.u1),cLo=wLo+12.6,cHi=wHi-12.6;
  for(let k=0;k<=14;k++){const u=wLo+0.5+(k/14)*(wHi-wLo-1.0),inC=u>=cLo&&u<=cHi;wBox('facade-polish-115-wall',west.nx,west.nz,west.d,u-0.17,u+0.17,0.00,inC?5.40:5.00,inC?0.38:0.04,0.12,'#b8b6aa',21,115);}
  wBox('facade-polish-115-wall',west.nx,west.nz,west.d,wLo,cLo,4.93,5.15,0.04,0.22,'#c6c3b6',21,115);wBox('facade-polish-115-wall',west.nx,west.nz,west.d,cLo,cHi,5.33,5.55,0.38,0.22,'#c6c3b6',21,115);wBox('facade-polish-115-wall',west.nx,west.nz,west.d,cHi,wHi,4.93,5.15,0.04,0.22,'#c6c3b6',21,115);
  for(const p of [planeSeg(110.14,-250.35,120.70,-253.30,-0.269,-0.963),planeSeg(137.82,-191.96,127.26,-189.01,0.269,0.963)]){const uL=Math.min(p.u0,p.u1),uH=Math.max(p.u0,p.u1);wBox('facade-polish-115-wall',p.nx,p.nz,p.d,uL,uH,4.93,5.15,0.04,0.22,'#c6c3b6',21,115);for(const u of [uL+1.5,0.5*(uL+uH),uH-1.5])wBox('facade-polish-115-wall',p.nx,p.nz,p.d,u-0.17,u+0.17,0.00,5.00,0.04,0.12,'#b8b6aa',21,115);}
 }
 {
  const p=planeSeg(255.56,431.80,254.97,419.49,-0.999,0.048),uLo=Math.min(p.u0,p.u1),uHi=Math.max(p.u0,p.u1);
  wBox('facade-polish-92-void',p.nx,p.nz,p.d,uLo+0.08,uHi-0.08,0.68,5.07,0.05,0.06,'#62787d',28,92);
  for(let k=0;k<=6;k++){const u=uLo+0.18+(k/6)*(uHi-uLo-0.36);wBox('facade-polish-92-void',p.nx,p.nz,p.d,u-0.04,u+0.04,0.68,5.07,0.09,0.09,'#495257',29,92);}
  for(const y of [0.72,3.85,5.01])wBox('facade-polish-92-void',p.nx,p.nz,p.d,uLo+0.08,uHi-0.08,y-0.045,y+0.045,0.09,0.09,'#495257',29,92);
 }
 {
  const fl5=[3.04,6.14,9.24,12.34,15.44,18.60],fl34=[3.04,6.14,9.24,12.34,15.44,17.02];
  for(const [nx,nz,pD,uS,uE,yM,pilUs,fYs] of [
   [-0.99941,0.03427,61.006,668.38,684.08,19.09,[668.65,669.85,675.20,676.23,677.25,682.65,683.82],fl5],[0.99940,-0.03471,-2.455,-684.08,-668.38,19.09,[-683.82,-682.65,-677.25,-676.23,-675.20,-669.85,-668.65],fl5],
   [-0.99939,0.03485,61.421,715.41,732.80,19.09,[715.68,717.00,722.70,724.10,725.50,731.20,732.52],fl5],[0.99940,-0.03471,-2.455,-732.83,-715.38,19.09,[-732.55,-731.20,-725.50,-724.10,-722.70,-717.00,-715.65],fl5],
   [0.99940,-0.03471,-2.455,-715.38,-684.08,17.49,[-715.00,-710.40,-706.80,-702.90,-698.30,-694.20,-690.80,-687.40,-684.30],fl34],[-0.99941,0.03434,18.243,686.38,711.98,17.49,[686.70,690.90,694.30,698.30,702.90,706.90,711.40],fl34]
  ]){
   for(const u of pilUs)wBox('facade-polish-83-sidewalls',nx,nz,pD,u-0.19,u+0.19,0.00,yM-0.05,0.05,0.12,'#c6c3b6',21,83);
   for(const y of fYs)wBox('facade-polish-83-sidewalls',nx,nz,pD,uS,uE,y-0.07,y+0.07,0.04,0.09,'#a9aea4',24,83);
   wBox('facade-polish-83-sidewalls',nx,nz,pD,uS,uE,0.00,0.80,0.06,0.14,'#b4b5ac',21,83);
  }
 }
 {
  const addWin=(p,u,y,w,h)=>{wBox('facade-polish-391-north',p.nx,p.nz,p.d,u-w*0.5-0.07,u+w*0.5+0.07,y-h*0.5-0.07,y+h*0.5+0.07,0.05,0.09,'#5a625d',29,391);wBox('facade-polish-391-north',p.nx,p.nz,p.d,u-w*0.5,u+w*0.5,y-h*0.5,y+h*0.5,0.07,0.05,'#536762',28,391);wBox('facade-polish-391-north',p.nx,p.nz,p.d,u-0.03,u+0.03,y-h*0.5,y+h*0.5,0.10,0.05,'#5a625d',29,391);wBox('facade-polish-391-north',p.nx,p.nz,p.d,u-w*0.5-0.12,u+w*0.5+0.12,y-h*0.5-0.15,y-h*0.5-0.05,0.09,0.18,'#b6b8ae',21,391);};
  const wSeg=planeSeg(-377.767,-446.880,-390.611,-444.460,0.185,-0.983),wLo=Math.min(wSeg.u0,wSeg.u1),wHi=Math.max(wSeg.u0,wSeg.u1);
  for(let k=0;k<3;k++)addWin(wSeg,wLo+2.3+k*((wHi-wLo-4.6)/2),1.92,1.80,1.42);
  const mSeg=planeSeg(-359.110,-446.756,-377.767,-446.880,-0.007,-1.000),mLo=Math.min(mSeg.u0,mSeg.u1),mHi=Math.max(mSeg.u0,mSeg.u1);
  for(let k=0;k<5;k++){const u=mLo+2.1+k*((mHi-mLo-4.2)/4);for(const y of [1.94,5.27])addWin(mSeg,u,y,1.65,1.80);}
  const eSeg=planeSeg(-329.556,-446.558,-359.110,-446.756,-0.007,-1.000),eLo=Math.min(eSeg.u0,eSeg.u1),eHi=Math.max(eSeg.u0,eSeg.u1);
  for(let k=0;k<8;k++){const u=eLo+2.2+k*((eHi-eLo-4.4)/7);for(const y of [1.93,5.30,8.52])addWin(eSeg,u,y,1.90,1.60);}
  for(const y of [6.32,9.54])wBox('facade-polish-391-north',eSeg.nx,eSeg.nz,eSeg.d,eLo+1.0,eHi-1.0,y-0.08,y+0.08,0.14,0.28,'#754c3f',24,391);
 }
 {
  const ring405=[[199.913,-86.074],[199.401,-111.690],[205.746,-118.152],[228.729,-118.618],[228.404,-134.552],[246.680,-134.918],[247.347,-102.152],[258.483,-102.374],[258.791,-87.251],[199.913,-86.074]];
  for(let i=1;i<ring405.length;i++){
   const [x0,z0]=ring405[i-1],[x1,z1]=ring405[i],len=Math.hypot(x1-x0,z1-z0);if(len<7)continue;
   const ux=(x1-x0)/len,uz=(z1-z0)/len,p=planeSeg(x0,z0,x1,z1,uz,-ux),u0=x0*p.nz-z0*p.nx,sign=(x1*p.nz-z1*p.nx)>=u0?1:-1;
   for(let t=3;t<len-2;t+=5.5){const wx=x0+ux*t,wz=z0+uz*t;if(wx<200.5&&wz>-105.0&&wz<-99.0)continue;const u=u0+sign*t;wBox('facade-polish-405-bays',p.nx,p.nz,p.d,u-0.04,u+0.04,0.82,5.98,0.10,0.09,'#5d6966',29,405);for(const ty of [1.65,4.95])wBox('facade-polish-405-bays',p.nx,p.nz,p.d,u-1.24,u+1.24,ty-0.04,ty+0.04,0.10,0.09,'#67726e',29,405);wBox('facade-polish-405-bays',p.nx,p.nz,p.d,u-1.32,u+1.32,0.72,0.84,0.11,0.18,'#b9b6a8',21,405);}
  }
 }
 {
  const P8_BAYS=[422.023,208.685,1.6192,419.56,212.838,0.0484,414.175,213.099,0.0484,408.79,213.36,0.0484,403.406,213.621,0.0484,398.493,213.849,0.044,394.052,214.044,0.044,389.611,214.24,0.044,385.17,214.435,0.044,380.729,214.63,0.044,376.288,214.826,0.044,371.847,215.021,0.044,367.406,215.217,0.044,362.965,215.412,0.044,358.524,215.607,0.044,356.186,212.224,-1.527,352.165,208.844,0.0434,348.252,206.381,-1.5258,348.013,201.057,-1.5258,347.781,196.07,-1.5228,347.558,191.422,-1.5228,347.335,186.774,-1.5228,347.112,182.126,-1.5228,346.889,177.478,-1.5228,346.666,172.83,-1.5228,346.443,168.182,-1.5228,346.22,163.533,-1.5228,349.183,161.11,-3.0979,355.401,160.838,-3.0979,358.419,157.845,-1.5269,358.172,152.205,-1.5269,360.255,149.322,-3.0976,364.737,149.125,-3.0976,369.219,148.927,-3.0976,373.701,148.73,-3.0976,378.183,148.532,-3.0976,382.664,148.335,-3.0976,387.146,148.138,-3.0976,391.628,147.94,-3.0976,396.11,147.743,-3.0976,398.489,151.564,1.615,401.775,155.416,-3.0982,411.951,191.78,-3.0976,416.999,191.558,-3.0976,422.046,191.336,-3.0976,424.633,193.405,1.6158,424.832,197.832,1.6158,425.031,202.258,1.6158,360.624,173.827,1.6319,360.895,178.246,1.6319,361.165,182.665,1.6319,361.435,187.084,1.6319,361.706,191.503,1.6319,361.976,195.923,1.6319,364.39,198.029,-3.081,368.874,197.757,-3.081,373.358,197.485,-3.081,377.842,197.213,-3.081,382.325,196.941,-3.081,386.809,196.669,-3.081,388.949,194.286,-1.5097,388.678,189.867,-1.5097,388.408,185.448,-1.5097,388.137,181.029,-1.5097,387.867,176.61,-1.5097,387.596,172.19,-1.5097,385.182,170.084,0.0606,380.698,170.356,0.0606,376.215,170.628,0.0606,371.731,170.9,0.0606,367.247,171.172,0.0606,362.764,171.444,0.0606],floors=[3.20,8.29,13.38,18.47,23.56];
  for(let i=0;i<P8_BAYS.length;i+=3){const yaw=P8_BAYS[i+2],px=P8_BAYS[i]+Math.sin(yaw)*0.08,pz=P8_BAYS[i+1]+Math.cos(yaw)*0.08;for(const y of floors){engine.add('facade-polish-8-walls',b,M.transform([px,y,pz],[0.06,2.62,0.08],yaw),'#653633',[29,8,0,1.0]);engine.add('facade-polish-8-walls',b,M.transform([px,y+0.38,pz],[2.75,0.055,0.08],yaw),'#653633',[29,8,0,1.0]);}}
  for(const [x0,z0,x1,z1,onx,onz,addSlit] of [[404.848,155.248,407.795,155.115,-0.045,-0.999,true],[409.332,189.769,409.426,191.856,0.999,-0.045,false],[425.166,204.470,421.861,204.625,0.047,0.999,true]]){
   const p=planeSeg(x0,z0,x1,z1,onx,onz),uMid=0.5*(p.u0+p.u1),uSpan=Math.abs(p.u1-p.u0);
   wBox('facade-polish-8-walls',p.nx,p.nz,p.d,uMid-uSpan*0.48,uMid+uSpan*0.48,0.38,25.90,0.025,0.06,'#858d8b',18,8);
   if(addSlit)for(const y of floors){wBox('facade-polish-8-walls',p.nx,p.nz,p.d,uMid-0.42,uMid+0.42,y-1.31,y+1.31,0.06,0.08,'#653633',29,8);wBox('facade-polish-8-walls',p.nx,p.nz,p.d,uMid-0.34,uMid+0.34,y-1.23,y+1.23,0.08,0.05,'#4c6872',5,8);wBox('facade-polish-8-walls',p.nx,p.nz,p.d,uMid-0.46,uMid+0.46,y-1.39,y-1.29,0.11,0.18,'#bfc1b8',24,8);}
  }
  for(const [x0,z0,x1,z1,onx,onz] of [[422.254,212.742,356.305,215.740,0.045,0.999],[347.858,198.396,346.073,161.211,-0.999,0.048],[358.013,149.386,398.349,147.609,-0.044,-0.999],[409.426,191.856,424.568,191.190,-0.044,-0.999],[424.568,191.190,425.166,204.470,0.999,-0.045]]){
   const p=planeSeg(x0,z0,x1,z1,onx,onz),uLo=Math.min(p.u0,p.u1),uHi=Math.max(p.u0,p.u1);wBox('facade-polish-8-walls',p.nx,p.nz,p.d,uLo+0.1,uHi-0.1,25.00,25.88,0.03,0.06,'#858d8b',18,8);wBox('facade-polish-8-walls',p.nx,p.nz,p.d,uLo+0.1,uHi-0.1,24.94,25.04,0.06,0.08,'#653633',29,8);
  }
 }
}
Y.CampusFacadePolish={handles,fit,emit};
})();

// 9. CampusRoadVegetationPolish
(()=>{
const STEP_IDS=[438,518,558,562,574,575,580,581,582,586,590,594,600,601,611,612,621,634,637,641,644,647,650,672,676,681,683,704,713,714];
const CURB_EXCLUDED_IDS=new Set([28,36,64,88,482]),CURB_ROAD_IDS=new Set((Y.CAMPUS?.features||[]).filter(f=>{const p=f.properties,t=p?.tags;return p?.kind==='road'&&f.geometry?.type==='LineString'&&['residential','service'].includes(t?.highway)&&!t.bridge&&!t.tunnel&&!t.layer&&!CURB_EXCLUDED_IDS.has(p.pickId);}).map(f=>f.properties.pickId));
const JUNCTION_SITES=[{node:[215.081,369.356],roads:[36,37,88],radius:.60},{node:[106.517913,433.978],roads:[31,30,87],radius:3.20},{node:[-309.042,419.777],roads:[62,417],radius:3.60},{node:[-202.006,92.247],roads:[43,155,161],radius:2.60},{node:[-128.934,262.275],roads:[74,162],radius:2.40},{node:[-38.005,261.109],roads:[74,446],radius:2.40},{node:[108.01,109.325],roads:[172,174],radius:2.40},{node:[71.107,233.439],roads:[173,418],radius:2.40},{node:[26.228,494.07],roads:[60,77],radius:2.40},{node:[33.828,653.926],roads:[59,60,458],radius:2.80},{node:[-45.708,656.891],roads:[59,79,470],radius:2.80}],JUNCTION_CENTRES=JUNCTION_SITES.map(s=>s.node);
const PROTECTED_TREE_IDS=new Set([810500,850545,850546,800706,850426,850266,805420,805421,800412,850522,850242,800434,850218,850219,850298,800120,800251,800309,800486,800556,800589,800249,800422,800200,850252,850539,850472,815503,815010,813588,813515,814000,816011,816000,817001,817010,815247,850456,850517,850467,850518,850468,850519,850470,850520,850521,850085,850113,850123,850547,804438,898982,819071,858983,827050,811650,811575,811641,811508,811522,811517,811549,811509,811500,812013,812315,812023,812011,812003,812036,812009,812000,850381,850383,850387,850390,850393,850397,800011,800153,800366,800504,850209,850210,850240,850243,850247,850248,850260,850292,800583,800574,800007,800100,800260,800538,800578,800586,800590,800634,800736,800751,800760,800764,800773,800774,817501,850001,850002,850005,850006,850017,850018,850020,850040,850067,850068,850096,850117,850190,850211,850216,850220,850221,850224,850251,850256,850259,850263,850303,850309,850328,850329,850335,850365,850368,850369,850371,850378,850379,850386,850388,850392,850394,850396,850398,850405,850409,850413,850414,850417,850419,850420,850423,850428,850431,850453,850460,850461,850462,850469,850480,850481,850482,850489,850502]);
const WINTER_CONIFER_VEG46_IDS=new Set([890145,890146,890147,890158,890177,890232,890251,890276,890296,890353,890374,890376,890455,890500,890542,890569,890659,890674,890678,890689,890700,890716,890719,890721,890826]);
const TYPE_CROWN_RATIO={pine:0.49,broad:0.49,upright:0.40,spreading:0.56,cypress:0.25};
const FACADE_CLIP_OVERRIDES=new Map([[850375,{shift:1.6,xzScale:0.62}],[812533,{shift:1.4,xzScale:0.64}],[812734,{shift:1.4,xzScale:0.66}],[812539,{shift:1.4,xzScale:0.62}],[850506,{shift:0,xzScale:0.55}],[850505,{shift:0,xzScale:0.60}],[850498,{shift:0,xzScale:0.58}],[850497,{shift:0,xzScale:0.62}],[850493,{shift:1.5,xzScale:0.60}],[850491,{shift:1.4,xzScale:0.62}],[815687,{shift:1.2,xzScale:0.64}],[850484,{shift:1.4,xzScale:0.60}],[850378,{dx:2.2,dz:0,xzScale:0.58}],[850368,{shift:0,xzScale:0.68}],[800673,{shift:1.2,xzScale:0.60}],[800689,{shift:1.2,xzScale:0.62}],[800600,{shift:1.4,xzScale:0.58}],[800682,{shift:1.2,xzScale:0.64}],[850430,{shift:1.6,xzScale:0.60}],[800625,{shift:1.4,xzScale:0.56}],[850418,{shift:0,xzScale:0.56}],[850048,{shift:1.6,xzScale:0.60}]]);
let cachedSpatial=null,cachedJunctionFillets=null;
const baseY=(x,z)=>Y.CampusTerrain?.ready?Y.CampusTerrain.height(x,z):0;
function addQuad(g,a,b,c,d,uvs){
 const ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2],bx=c[0]-a[0],by=c[1]-a[1],bz=c[2]-a[2],nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,n=Math.hypot(nx,ny,nz)||1,norm=[nx/n,ny/n,nz/n],u=uvs||[[0,0],[1,0],[1,1],[0,1]];
 const emitP=(p,t)=>g.v.push(p[0],p[1],p[2],norm[0],norm[1],norm[2],t[0],t[1]);
 emitP(a,u[0]);emitP(b,u[1]);emitP(c,u[2]);emitP(a,u[0]);emitP(c,u[2]);emitP(d,u[3]);
}
function polySignedDist(rings,x,z){
 let inside=false,best=Infinity;
 for(const ring of rings)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const ax=ring[j][0],az=ring[j][1],bx=ring[i][0],bz=ring[i][1];
  if(((az>z)!==(bz>z))&&(x<(bx-ax)*(z-az)/(bz-az+1e-12)+ax))inside=!inside;
  const dx=bx-ax,dz=bz-az,u=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));
  best=Math.min(best,Math.hypot(x-ax-u*dx,z-az-u*dz));
 }
 return inside?-best:best;
}
function buildPolyEntry(f){
 const coords=f.geometry.coordinates,polys=f.geometry.type==='Polygon'?[coords]:coords;let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
 for(const poly of polys)for(const ring of poly)for(const p of ring){if(p[0]<minX)minX=p[0];if(p[1]<minZ)minZ=p[1];if(p[0]>maxX)maxX=p[0];if(p[1]>maxZ)maxZ=p[1];}
 return {polys,minX,minZ,maxX,maxZ};
}
function minShapeDistance(entries,x,z){
 let best=Infinity;
 for(const e of entries){if(Math.hypot(Math.max(e.minX-x,0,x-e.maxX),Math.max(e.minZ-z,0,z-e.maxZ))>=best)continue;for(const poly of e.polys){const d=polySignedDist(poly,x,z);if(d<best)best=d;}}
 return best;
}
function closestShapePoint(entries,x,z){
 let bestD=Infinity,bestPx=x,bestPz=z;
 for(const e of entries){
  if(Math.hypot(Math.max(e.minX-x,0,x-e.maxX),Math.max(e.minZ-z,0,z-e.maxZ))>=bestD)continue;
  for(const poly of e.polys){
   let inside=false,rBest=Infinity,rpx=x,rpz=z;
   for(const ring of poly)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const ax=ring[j][0],az=ring[j][1],bx=ring[i][0],bz=ring[i][1];if(((az>z)!==(bz>z))&&(x<(bx-ax)*(z-az)/(bz-az+1e-12)+ax))inside=!inside;
    const ex=bx-ax,ez=bz-az,u=Math.max(0,Math.min(1,((x-ax)*ex+(z-az)*ez)/(ex*ex+ez*ez||1))),qx=ax+u*ex,qz=az+u*ez,d=Math.hypot(x-qx,z-qz);if(d<rBest){rBest=d;rpx=qx;rpz=qz;}
   }
   const sd=inside?-rBest:rBest;if(sd<bestD){bestD=sd;bestPx=rpx;bestPz=rpz;}
  }
 }
 return bestD<Infinity?{dist:bestD,px:bestPx,pz:bestPz}:null;
}
function getSpatialIndex(){
 if(cachedSpatial||!Y.CAMPUS?.features)return cachedSpatial;
 const vehSegs=[],allRoadSegs=[],roadGrid=new Map(),bldgs=[],bldgGrid=new Map(),tallBldgs=[],waters=[],sports=[],roadPlazas=[],featuresById=new Map(),nodeCounts=new Map(),nodeRoads=new Map(),vehNodeRoads=new Map();
 const addGrid=(grid,x0,z0,x1,z1,val,pad)=>{const minX=Math.floor((x0-pad)/20),maxX=Math.floor((x1+pad)/20),minZ=Math.floor((z0-pad)/20),maxZ=Math.floor((z1+pad)/20);for(let gx=minX;gx<=maxX;gx++)for(let gz=minZ;gz<=maxZ;gz++){const k=gx+','+gz;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(val);}};
 for(const f of Y.CAMPUS.features){
  const p=f.properties,g=f.geometry;if(!p||!g)continue;if(p.pickId!==undefined)featuresById.set(p.pickId,f);
  if(p.kind==='road'&&g.type==='LineString'){
   const pts=g.coordinates,t=p.tags||{},w=p.width||4,hw=w/2,ordV=['residential','service','pedestrian','cycleway'].includes(t.highway)&&!t.bridge&&!t.tunnel&&!t.layer,isV=['residential','service','tertiary','secondary'].includes(t.highway)&&!t.bridge&&!t.tunnel&&!t.layer;
   for(let i=0;i<pts.length;i++){
    const k=pts[i][0].toFixed(2)+','+pts[i][1].toFixed(2);nodeCounts.set(k,(nodeCounts.get(k)||0)+1);
    if(!nodeRoads.has(k))nodeRoads.set(k,new Set());nodeRoads.get(k).add(p.pickId);
    if(isV){if(!vehNodeRoads.has(k))vehNodeRoads.set(k,new Set());vehNodeRoads.get(k).add(p.pickId);}
    if(i>0){const ax=pts[i-1][0],az=pts[i-1][1],bx=pts[i][0],bz=pts[i][1],dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz);if(len>1e-5){const seg={id:p.pickId,segIdx:i,highway:t.highway||'',ax,az,bx,bz,dx,dz,len,ux:dx/len,uz:dz/len,hw,len2:dx*dx+dz*dz};allRoadSegs.push(seg);addGrid(roadGrid,Math.min(ax,bx)-hw,Math.min(az,bz)-hw,Math.max(ax,bx)+hw,Math.max(az,bz)+hw,seg,12);if(ordV)vehSegs.push(seg);}}
   }
  }else if(p.kind==='road'&&(g.type==='Polygon'||g.type==='MultiPolygon'))roadPlazas.push(buildPolyEntry(f));
  else if(p.kind==='building'&&(g.type==='Polygon'||g.type==='MultiPolygon')){const e=buildPolyEntry(f);bldgs.push(e);addGrid(bldgGrid,e.minX,e.minZ,e.maxX,e.maxZ,e,10);if(!p.supersededBy43&&(p.height||0)>=4)tallBldgs.push(e);}
  else if(p.kind==='water'&&(g.type==='Polygon'||g.type==='MultiPolygon'))waters.push(buildPolyEntry(f));
  else if(p.kind==='sport'&&(p.pickId===50||p.pickId===51)&&(g.type==='Polygon'||g.type==='MultiPolygon'))sports.push(buildPolyEntry(f));
 }
 return cachedSpatial={vehSegs,allRoadSegs,roadGrid,bldgs,bldgGrid,tallBldgs,waters,sports,roadPlazas,featuresById,nodeCounts,nodeRoads,vehNodeRoads};
}
const isProtectedTree=id=>!Number.isFinite(id)||PROTECTED_TREE_IDS.has(id)||id>=870000||(id>=839260&&id<=839283)||!!Y.WusiCrowns?.profiles?.has(id)||!!Y.YannanRoadside?.whiteTrunks?.has(id)||!!Y.AcademicYardBoundaries?.treeRoots?.has(id)||Y.LinhuCourt?.pineId===id||Y.KangqiaoBankPlants?.treeId===id||!!Y.SiteFabric?.willowIds?.has?.(id);
const closestRoadSeg=(segs,x,z)=>{let bM=Infinity,best=null;for(const s of segs){const u=Math.max(0,Math.min(1,((x-s.ax)*s.dx+(z-s.az)*s.dz)/s.len2)),px=s.ax+u*s.dx,pz=s.az+u*s.dz,dist=Math.hypot(x-px,z-pz),margin=dist-s.hw;if(margin<bM){bM=margin;best={dist,hw:s.hw,px,pz,margin};}}return best;};
const treeCrownR=(type,sx,er)=>Number.isFinite(er)&&er>0?er:sx*(TYPE_CROWN_RATIO[type]||0.48);
function isCandidateClear(spatial,cx,cz,minBD,minVR,origZ){
 if((origZ>740&&cz>748.5)||minShapeDistance(spatial.bldgs,cx,cz)<Math.max(minBD,2.0)||minShapeDistance(spatial.waters,cx,cz)<1.5)return false;
 const rA=spatial.allRoadSegs.length?closestRoadSeg(spatial.allRoadSegs,cx,cz):null;if(rA&&rA.margin<0.6)return false;
 const rV=spatial.vehSegs.length?closestRoadSeg(spatial.vehSegs,cx,cz):null;return !(rV&&rV.margin<minVR);
}
function computeTreeAdjustment(id,x,z,sx,type,explicitRadius){
 const spatial=getSpatialIndex();if(!spatial||(!spatial.vehSegs.length&&!spatial.tallBldgs.length))return null;
 const ov=FACADE_CLIP_OVERRIDES.get(id);
 if(ov){
  let nx=x,nz=z,shifted=false;
  if(ov.dx||ov.dz){const cx=x+(ov.dx||0),cz=z+(ov.dz||0);if(isCandidateClear(spatial,cx,cz,2.0,0.8,z)){nx=cx;nz=cz;shifted=true;}}
  else if(ov.shift>0&&spatial.tallBldgs.length){const bH=closestShapePoint(spatial.tallBldgs,x,z);if(bH){const ds=bH.dist<0?-1:1,vx=(x-bH.px)*ds,vz=(z-bH.pz)*ds,vn=Math.hypot(vx,vz);if(vn>1e-4)for(const s of [ov.shift,Math.min(ov.shift,1.2),0.8]){const cx=x+(vx/vn)*s,cz=z+(vz/vn)*s;if(isCandidateClear(spatial,cx,cz,bH.dist+0.3,0.8,z)){nx=cx;nz=cz;shifted=true;break;}}}}
  return {nx,nz,shifted,xzScale:ov.xzScale};
 }
 if(isProtectedTree(id))return null;
 const cr=treeCrownR(type,sx,explicitRadius),is850=id>=850000&&id<860000,is810=id>=810000&&id<820000,is800=id>=800000&&id<810000;if(!is850&&!is810&&!is800)return null;
 let nx=x,nz=z,shifted=false,shiftedRoad=false,xzScale=1;
 const near=spatial.vehSegs.length?closestRoadSeg(spatial.vehSegs,x,z):null,vehMinM=near?near.margin:0.8;
 if(near){
  let distAfter=near.dist,hwAfter=near.hw;
  if(((is850||is810)&&near.dist<near.hw+2.0)||(is800&&near.dist<near.hw+cr*0.5)){
   let vx=x-near.px,vz=z-near.pz,vn=Math.hypot(vx,vz);if(vn<1e-4){const s0=spatial.vehSegs[0];vx=-s0.uz;vz=s0.ux;vn=1;}
   const shift=Math.max(1.4,Math.min(2.4,(near.hw+2.0)-near.dist)),cx=x+(vx/vn)*shift,cz=z+(vz/vn)*shift;
   const tB=spatial.tallBldgs.length?minShapeDistance(spatial.tallBldgs,x,z):Infinity,tC=spatial.tallBldgs.length?minShapeDistance(spatial.tallBldgs,cx,cz):Infinity,cR=closestRoadSeg(spatial.vehSegs,cx,cz);
   if(!(z>740&&cz>748.5)&&minShapeDistance(spatial.bldgs,cx,cz)>=2.0&&tC>=Math.min(4.2,tB)&&minShapeDistance(spatial.waters,cx,cz)>=1.5&&cR&&cR.dist>=cR.hw+0.6&&cR.margin>near.margin+0.4){nx=cx;nz=cz;shifted=true;shiftedRoad=true;distAfter=cR.dist;hwAfter=cR.hw;}
  }
  if(cr>6.2&&distAfter<hwAfter+cr*0.85)xzScale=Math.max(0.80,Math.min(0.88,(Math.max(5.5,distAfter-hwAfter))/cr));
 }
 const bHit=spatial.tallBldgs.length?closestShapePoint(spatial.tallBldgs,nx,nz):null,clipThresh=Math.max(Math.min(6.0,cr*0.68),cr-2.6);
 if(bHit&&bHit.dist<clipThresh){
  const ds=bHit.dist<0?-1:1,vx=(nx-bHit.px)*ds,vz=(nz-bHit.pz)*ds,vn=Math.hypot(vx,vz);let edgeAfter=bHit.dist;
  if(vn>1e-4){
   const ux=vx/vn,uz=vz/vn,des=Math.min(1.8,Math.max(0.8,clipThresh-bHit.dist+0.5)),minVR=shiftedRoad?Math.max(0.8,vehMinM+0.4):0.8;
   for(const s of [des,1.4,1.1,0.8])if(s<=des+0.01&&isCandidateClear(spatial,nx+ux*s,nz+uz*s,bHit.dist+0.3,minVR,nz)){nx+=ux*s;nz+=uz*s;shifted=true;const nh=closestShapePoint(spatial.tallBldgs,nx,nz);edgeAfter=nh?nh.dist:bHit.dist+s;break;}
  }
  if(cr>edgeAfter*1.02)xzScale=Math.min(xzScale,Math.max(0.62,Math.min(0.85,(edgeAfter*0.92)/cr)));
 }
 const sHit=spatial.sports?.length?closestShapePoint(spatial.sports,nx,nz):null;
 if(sHit&&sHit.dist<Math.max(2.6,cr*0.72)){
  const ds=sHit.dist<0?-1:1;let vx=(nx-sHit.px)*ds,vz=(nz-sHit.pz)*ds,vn=Math.hypot(vx,vz);if(vn<1e-4){vx=0.707;vz=-0.707;vn=1;}
  const need=Math.max(2.8,cr*0.75)-sHit.dist;for(const s of [need,need*0.75,2.4,1.6])if(isCandidateClear(spatial,nx+(vx/vn)*s,nz+(vz/vn)*s,1.8,0.6,nz)){nx+=(vx/vn)*s;nz+=(vz/vn)*s;shifted=true;break;}
 }
 return shifted||xzScale!==1?{nx,nz,shifted,xzScale}:null;
}
function fitTreeRows(key,data,spatial,geometry){
 if(!key||!key.startsWith('tree46-')||!data?.length||!spatial?.length)return null;
 const type=key.split('-')[1]||'spreading',isFol=key.endsWith('-light')||key.endsWith('-shade'),elev=Y.Landscape42?.elevation,changedIdx=[];
 let out=null,bounds=null;
 for(let i=0;i<data.length;i+=28){
  const id=data[i+21],adj=computeTreeAdjustment(id,data[i+12],data[i+14],Math.hypot(data[i],data[i+1],data[i+2]),type),modRgb=isFol&&!isProtectedTree(id);
  if(!adj&&!modRgb)continue;
  if(!out){out=data.slice();bounds=spatial.slice();}
  if(adj){
   if(adj.shifted){out[i+12]=adj.nx;out[i+13]=elev?elev(adj.nx,adj.nz):out[i+13];out[i+14]=adj.nz;}
   if(adj.xzScale!==1){for(const k of [0,1,2,8,9,10])out[i+k]*=adj.xzScale;out[i+19]=7;}
   changedIdx.push(i);
  }
  if(modRgb){
   const h1=((Math.imul(id|0,2654435761)>>>0)/4294967295)*2-1,h2=((Math.imul((id|0)^0x9e3779b9,2246822519)>>>0)/4294967295)*2-1,lum=1+0.045*h1,warm=0.04*h2;
   out[i+16]=Math.max(0,Math.min(1,out[i+16]*(lum+warm)));out[i+17]=Math.max(0,Math.min(1,out[i+17]*(lum+0.01*Math.abs(h2))));out[i+18]=Math.max(0,Math.min(1,out[i+18]*(lum-warm*0.9)));
  }
 }
 if(!out)return null;
 if(changedIdx.length&&geometry&&Y.Visibility?.prepare){
  const sub=new Float32Array(changedIdx.length*28);for(let n=0;n<changedIdx.length;n++)sub.set(out.subarray(changedIdx[n],changedIdx[n]+28),n*28);
  const upd=Y.Visibility.prepare(sub,geometry);for(let n=0;n<changedIdx.length;n++)bounds.set(upd.subarray(n*5,n*5+5),(changedIdx[n]/28)*5);
 }
 return {data:out,spatial:bounds,count:out.length/28};
}
function describeTree(t){
 if(!t||!t.point)return t;
 const cr=t.crownRadius??(t.crownDiameter?t.crownDiameter*0.5:undefined),adj=computeTreeAdjustment(t.id,t.point[0],t.point[1],cr?cr/(TYPE_CROWN_RATIO[t.type]||0.48):(t.height||10),t.type,cr);
 if(!adj)return t;const next={...t};if(adj.shifted)next.point=[adj.nx,adj.nz];
 if(adj.xzScale!==1&&cr){const nCr=+(cr*adj.xzScale).toFixed(3);next.crownRadius=nCr;if(Number.isFinite(next.crownDiameter))next.crownDiameter=+(nCr*2).toFixed(3);}
 return next;
}
function buildStepsGeometry(heightFn){
 const spatial=getSpatialIndex();if(!spatial)return null;
 const g=new Geo.Geometry(),READY=typeof heightFn==='function'||!!Y.CampusTerrain?.ready,yAt=typeof heightFn==='function'?heightFn:baseY;
 for(const id of STEP_IDS){
  const f=spatial.featuresById.get(id),pts=f?.geometry?.type==='LineString'?f.geometry.coordinates:null;if(!pts||pts.length<2)continue;
  const halfW=(f.properties.width||2.0)*0.5-0.035,segs=[];
  for(let i=1;i<pts.length;i++){
   const a=pts[i-1],b=pts[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<0.1)continue;
   const ux=dx/len,uz=dz/len,count=Math.max(1,Math.round(len/0.34)),seg={a,b,dx,dz,len,ux,uz,count,startOffset:0,endOffset:0},pr=segs[segs.length-1];
   if(pr){const c=pr.ux*uz-pr.uz*ux,d=pr.ux*ux+pr.uz*uz,off=halfW*c/(1+d);if(Math.abs(off)<Math.min(pr.len/pr.count,len/count)){pr.endOffset=-off;seg.startOffset=off;}}
   segs.push(seg);
  }
  if(segs.reduce((s,q)=>s+q.len,0)<0.4)continue;
  const hStart=yAt(pts[0][0],pts[0][1]),hEnd=yAt(pts[pts.length-1][0],pts[pts.length-1][1]),descAll=hEnd<hStart,totalSteps=segs.reduce((s,q)=>s+q.count,0),totalDrop=Math.max(Math.abs(hEnd-hStart),totalSteps*0.012);
  let stepIndex=0;
  for(const s of segs){
   const pt=(j,side,y,w=halfW)=>{const sh=j===0?s.startOffset:j===s.count?s.endOffset:0,t=j/s.count;return [s.a[0]+t*s.dx+side*(s.ux*sh-s.uz*w),y,s.a[1]+t*s.dz+side*(s.uz*sh+s.ux*w)];};
   const desc=descAll||(Math.abs(hEnd-hStart)<0.02&&yAt(s.b[0],s.b[1])<yAt(s.a[0],s.a[1])),cheekW=halfW+0.13;
   for(let j=0;j<s.count;j++,stepIndex++){
    const f0=stepIndex/totalSteps,f1=(stepIndex+1)/totalSteps,t0=j/s.count,t1=(j+1)/s.count,y0=yAt(s.a[0]+t0*s.dx,s.a[1]+t0*s.dz),y1=yAt(s.a[0]+t1*s.dx,s.a[1]+t1*s.dz);
    const localTop=READY?Math.max(hStart+(desc?-1:1)*totalDrop*(desc?f0:f1)+0.138,Math.max(y0,y1)+0.138):0.138,baseFoot=READY?Math.min(y0,y1)+0.095:0.095,rBot=baseFoot+0.012,fr=desc?j+1:j,bk=desc?j:j+1;
    const lT=pt(fr,1,localTop),rT=pt(fr,-1,localTop),lH=pt(bk,1,localTop),rH=pt(bk,-1,localTop),lB=pt(fr,1,rBot),rB=pt(fr,-1,rBot),lBB=pt(bk,1,baseFoot),rBB=pt(bk,-1,baseFoot);
    if(desc){addQuad(g,lT,rT,rH,lH,[[0,0],[1,0],[1,1],[0,1]]);addQuad(g,rT,lT,lB,rB,[[0,0],[1,0],[1,1],[0,1]]);addQuad(g,lH,rH,rBB,lBB,[[0,0],[1,0],[1,1],[0,1]]);addQuad(g,lH,lT,lB,lBB);addQuad(g,rT,rH,rBB,rB);}
    else{addQuad(g,rT,lT,lH,rH,[[0,0],[1,0],[1,1],[0,1]]);addQuad(g,lT,rT,rB,lB,[[0,0],[1,0],[1,1],[0,1]]);addQuad(g,rH,lH,lBB,rBB,[[0,0],[1,0],[1,1],[0,1]]);addQuad(g,lT,lH,lBB,lB);addQuad(g,rH,rT,rB,rBB);}
   }
   const yA=yAt(s.a[0],s.a[1]),yB=yAt(s.b[0],s.b[1]);
   for(const side of [-1,1]){
    const i0b=pt(0,side,yA+0.09,halfW),i0t=pt(0,side,yA+0.19,halfW),i1b=pt(s.count,side,yB+0.09,halfW),i1t=pt(s.count,side,yB+0.19,halfW),o0b=pt(0,side,yA+0.09,cheekW),o0t=pt(0,side,yA+0.19,cheekW),o1b=pt(s.count,side,yB+0.09,cheekW),o1t=pt(s.count,side,yB+0.19,cheekW);
    if(side*halfW<side*cheekW){addQuad(g,i0t,o0t,o1t,i1t);addQuad(g,o0b,o1b,o1t,o0t);addQuad(g,i1b,i0b,i0t,i1t);addQuad(g,i0b,o0b,o0t,i0t);addQuad(g,o1b,i1b,i1t,o1t);}
    else{addQuad(g,o0t,i0t,i1t,o1t);addQuad(g,o1b,o0b,o0t,o1t);addQuad(g,i0b,i1b,i1t,i0t);addQuad(g,o0b,i0b,i0t,o0t);addQuad(g,i1b,o1b,o1t,i1t);}
   }
  }
 }
 return g.v.length?g:null;
}
const buildStepsForTerrain=h=>{const b=buildStepsGeometry(h);return {v:new Float32Array(b?b.v:[]),detailWidth:0};};
function getExcludedEntries(spatial){
 const entries=[...(spatial.roadPlazas||[])];
 for(const c of [Y.NewSunCourt,Y.TeachingCourtyard,Y.QiuNorthPlaza,...(Y.EastFrontagePaving?.cuts||[]),...(Y.SouthGateFrontagePaving?.cuts||[]),...(Y.WestSouthStreetApproaches?.cuts?.('roads-pond-ground-cut-5')||[]),Y.WusiFieldEntry?.streetCut]){
  if(!c?.cutPolygons?.length)continue;let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
  const polys=c.cutPolygons.map(r=>{for(const p of r){if(p[0]<minX)minX=p[0];if(p[1]<minZ)minZ=p[1];if(p[0]>maxX)maxX=p[0];if(p[1]>maxZ)maxZ=p[1];}return [r];});
  if(Array.isArray(c.bounds)&&c.bounds.length===4)[minX,minZ,maxX,maxZ]=c.bounds;entries.push({polys,minX,minZ,maxX,maxZ});
 }
 return entries;
}
const minBldgDist=(sp,x,z)=>{const n=sp.bldgGrid.get(Math.floor(x/20)+','+Math.floor(z/20));return n?minShapeDistance(n,x,z):Infinity;};
const isCurbExcluded=(sp,ex,x,z)=>(x>=40&&x<=89.2&&z>=114&&z<=193)||(x>=94&&x<=111&&z>=145.5&&z<=156)||(x>=287&&x<=348&&z>=140&&z<=237)||(x>=350.5&&x<=415.5&&z>=-345&&z<=-201)||(x>=359&&x<=364&&z>=383&&z<=392)||minBldgDist(sp,x,z)<0.35||minShapeDistance(sp.waters,x,z)<0.45||(ex.length&&minShapeDistance(ex,x,z)<0.25);
const ptSegD=(px,pz,s)=>{const u=Math.max(0,Math.min(1,((px-s.ax)*s.dx+(pz-s.az)*s.dz)/s.len2));return Math.hypot(px-s.ax-u*s.dx,pz-s.az-u*s.dz);};
function subtractIntervals(totalLen,gaps,minLen){
 let spans=[[0,totalLen]];for(const [gs,ge] of gaps){if(ge<=gs)continue;const next=[];for(const [a,b] of spans){if(ge<=a||gs>=b){next.push([a,b]);continue;}if(gs>a)next.push([a,gs]);if(ge<b)next.push([ge,b]);}spans=next;}
 return spans.filter(([a,b])=>b-a>=minLen);
}
function computeJunctionFillets(){
 if(cachedJunctionFillets)return cachedJunctionFillets;
 const spatial=getSpatialIndex();if(!spatial)return {filletGeo:null,curbArcs:[],curbBridges:[],armGaps:new Map()};
 const excluded=getExcludedEntries(spatial),nodeArms=new Map();
 for(const f of Y.CAMPUS.features){
  const p=f.properties,t=p?.tags;if(p?.kind!=='road'||f.geometry?.type!=='LineString'||!['residential','service'].includes(t?.highway)||t.bridge||t.tunnel||t.layer)continue;
  const id=p.pickId,pts=f.geometry.coordinates,hw=(p.width||4)/2;
  for(let i=1;i<pts.length;i++){
   const ax=pts[i-1][0],az=pts[i-1][1],bx=pts[i][0],bz=pts[i][1],len=Math.hypot(bx-ax,bz-az);if(len<1)continue;
   const ux=(bx-ax)/len,uz=(bz-az)/len,addA=(px,pz,endIdx,dx,dz)=>{const k=px.toFixed(2)+','+pz.toFixed(2);if(!nodeArms.has(k))nodeArms.set(k,{pt:[px,pz],arms:[]});nodeArms.get(k).arms.push({id,segIdx:i,endIdx,ux:dx,uz:dz,hw,segLen:len,angle:Math.atan2(dz,dx),trimPlus:0,trimMinus:0});};
   addA(ax,az,0,ux,uz);addA(bx,bz,1,-ux,-uz);
  }
 }
 const filletGeo=new Geo.Geometry(),curbArcs=[],curbBridges=[],armGaps=new Map();
 const addGap=(id,segIdx,side,lo,hi)=>{const k=`${id}:${segIdx}:${side}`;if(!armGaps.has(k))armGaps.set(k,[]);armGaps.get(k).push([lo,hi]);};
 const emitTri=(a,b,c)=>{
  const cXZ=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(cXZ)<1e-6)return;
  const mx=(a[0]+b[0]+c[0])/3,mz=(a[1]+b[1]+c[1])/3;
  if(minShapeDistance(spatial.bldgs,mx,mz)<0.05||minShapeDistance(spatial.waters,mx,mz)<0.8||(excluded.length&&minShapeDistance(excluded,mx,mz)<-0.05))return;
  const tri=cXZ<0?[[a[0],.1215,a[1]],[b[0],.1215,b[1]],[c[0],.1215,c[1]]]:[[a[0],.1215,a[1]],[c[0],.1215,c[1]],[b[0],.1215,b[1]]];filletGeo.tri(...tri,tri.map(([x,,z])=>[x,z]));
 };
 for(const {pt,arms} of nodeArms.values()){
  if(arms.length<2)continue;const intra=new Set(arms.map(a=>a.id)).size<2,junc=!intra?JUNCTION_SITES.find(s=>Math.hypot(pt[0]-s.node[0],pt[1]-s.node[1])<0.6):null;
  arms.sort((a,b)=>a.angle-b.angle);let bendAngle=0;
  if(intra&&arms.length===2){let sep=Math.abs(arms[1].angle-arms[0].angle);if(sep>Math.PI)sep=2*Math.PI-sep;bendAngle=Math.abs(Math.PI-sep);if(bendAngle<=25*Math.PI/180)continue;}
  const corners=new Array(arms.length).fill(null);
  for(let i=0;i<arms.length;i++){
   const a=arms[i],b=arms[(i+1)%arms.length];if(a.id===b.id&&a.segIdx===b.segIdx)continue;
   let dA=b.angle-a.angle;if(dA<=0)dA+=Math.PI*2;
   if(dA>172*Math.PI/180&&dA<188*Math.PI/180){
    if(CURB_ROAD_IDS.has(a.id)&&CURB_ROAD_IDS.has(b.id)&&Math.abs(a.hw-b.hw)<=0.8&&a.segLen>=1.5&&b.segLen>=1.5){
     const tr=0.55,aS=a.endIdx===0?1:-1,bS=b.endIdx===0?-1:1;
     if(a.endIdx===0)addGap(a.id,a.segIdx,aS,0,tr);else addGap(a.id,a.segIdx,aS,a.segLen-tr,a.segLen);if(b.endIdx===0)addGap(b.id,b.segIdx,bS,0,tr);else addGap(b.id,b.segIdx,bS,b.segLen-tr,b.segLen);
     const inA=[pt[0]+tr*a.ux+a.hw*(-a.uz),pt[1]+tr*a.uz+a.hw*a.ux],outA=[pt[0]+tr*a.ux+(a.hw+0.16)*(-a.uz),pt[1]+tr*a.uz+(a.hw+0.16)*a.ux],inB=[pt[0]+tr*b.ux+b.hw*b.uz,pt[1]+tr*b.uz-b.hw*b.ux],outB=[pt[0]+tr*b.ux+(b.hw+0.16)*b.uz,pt[1]+tr*b.uz-(b.hw+0.16)*b.ux];
     if(!isCurbExcluded(spatial,excluded,(inA[0]+inB[0])*0.5,(inA[1]+inB[1])*0.5))curbBridges.push({inA,outA,inB,outB,aId:a.id,aSeg:a.segIdx,bId:b.id,bSeg:b.segIdx});
    }
    continue;
   }
   if(dA<12*Math.PI/180||dA>172*Math.PI/180)continue;
   const det=-(a.ux*b.uz-a.uz*b.ux);if(Math.abs(det)<1e-4)continue;
   const r0=b.hw*b.uz+a.hw*a.uz,r1=-b.hw*b.ux-a.hw*a.ux,sC=(r0*(-b.uz)-r1*(-b.ux))/det,tC=(a.ux*r1-a.uz*r0)/det;
   const tR=junc?junc.radius:(dA<Math.PI/3?1.8:dA<2*Math.PI/3?2.6:3.2),rawR=tR/Math.tan(dA/2),maxA=junc?Math.min(a.segLen*.90,9.0)-0.10:Math.min(a.segLen*.44,Math.max(5.2,sC+3.0)),maxB=junc?Math.min(b.segLen*.90,9.0)-0.10:Math.min(b.segLen*.44,Math.max(5.2,tC+3.0)),run=Math.min(rawR,maxA-sC,maxB-tC);
   if(sC<-0.35||tC<-0.35||run<0.35)continue;
   const cx=pt[0]+sC*a.ux+a.hw*(-a.uz),cz=pt[1]+sC*a.uz+a.hw*a.ux;if(minShapeDistance(spatial.bldgs,cx,cz)<0.20||minShapeDistance(spatial.waters,cx,cz)<0.35||(excluded.length&&minShapeDistance(excluded,cx,cz)<0.15))continue;
   const tax=cx+run*a.ux,taz=cz+run*a.uz,tbx=cx+run*b.ux,tbz=cz+run*b.uz,R=run*Math.tan(dA/2),ox=tax+R*(-a.uz),oz=taz+R*a.ux,angA=Math.atan2(taz-oz,tax-ox),angB=Math.atan2(tbz-oz,tbx-ox);
   let sweep=angB-angA;if(sweep>Math.PI)sweep-=2*Math.PI;if(sweep<-Math.PI)sweep+=2*Math.PI;
   const arc=[];for(let k=0;k<=6;k++){const ang=angA+sweep*k/6;arc.push([ox+R*Math.cos(ang),oz+R*Math.sin(ang)]);}
   corners[i]={cx,cz,arc,ta:[tax,taz],tb:[tbx,tbz]};const aTr=Math.max(0,sC+run),bTr=Math.max(0,tC+run);a.trimPlus=Math.max(a.trimPlus,aTr);b.trimMinus=Math.max(b.trimMinus,bTr);
   const aS=a.endIdx===0?1:-1,bS=b.endIdx===0?-1:1;
   if(a.endIdx===0)addGap(a.id,a.segIdx,aS,0,aTr);else addGap(a.id,a.segIdx,aS,a.segLen-aTr,a.segLen);if(b.endIdx===0)addGap(b.id,b.segIdx,bS,0,bTr);else addGap(b.id,b.segIdx,bS,b.segLen-bTr,b.segLen);
   if(R>=0.35&&CURB_ROAD_IDS.has(a.id)&&CURB_ROAD_IDS.has(b.id))curbArcs.push({ox,oz,R,angA,sweep,steps:Math.max(6,Math.min(18,Math.ceil(Math.abs(sweep)*R/0.40))),ta:[tax,taz],tb:[tbx,tbz],aId:a.id,bId:b.id,aSeg:a.segIdx,bSeg:b.segIdx});
  }
  if(junc)continue;
  if(!intra||bendAngle>50*Math.PI/180){
   const ring=[],minC=intra?0.25:3.8;
   for(let i=0;i<arms.length;i++){const a=arms[i],pC=corners[(i+arms.length-1)%arms.length],cC=corners[i],cM=Math.min(a.segLen*.44,Math.max(a.trimMinus,minC)),cP=Math.min(a.segLen*.44,Math.max(a.trimPlus,minC));ring.push(pC?pC.tb:[pt[0]+cM*a.ux+a.hw*a.uz,pt[1]+cM*a.uz-a.hw*a.ux],cC?cC.ta:[pt[0]+cP*a.ux-a.hw*a.uz,pt[1]+cP*a.uz+a.hw*a.ux]);if(cC)for(let k=1;k<cC.arc.length-1;k++)ring.push(cC.arc[k]);}
   for(let i=0;i<ring.length;i++)emitTri(pt,ring[i],ring[(i+1)%ring.length]);
  }else for(const corner of corners)if(corner)for(let k=0;k<corner.arc.length-1;k++)emitTri(corner.arc[k],corner.arc[k+1],[corner.cx,corner.cz]);
 }
 return cachedJunctionFillets={filletGeo:filletGeo.v.length?filletGeo:null,curbArcs,curbBridges,armGaps};
}
const CROSSWALK_SPECS=[
 {id:31,seg:15,at:'end',offset:0,stop:'both'},{id:31,seg:14,at:'start',offset:8.5,stop:'end'},{id:31,seg:14,at:'end',offset:-8.5,stop:'start'},{id:31,seg:5,at:'end',offset:-11.0,stop:'both'},{id:31,seg:16,at:'end',offset:-8.5,stop:'start'},{id:31,seg:2,at:'end',offset:-9.0,stop:'start'},{id:31,seg:0,at:'start',offset:12.5,stop:'end'},
 {id:30,seg:0,at:'end',offset:-8.0,stop:'start'},{id:87,seg:0,at:'start',offset:8.5,stop:'end'},{id:172,seg:0,at:'start',offset:8.5,stop:'end'},{id:173,seg:0,at:'end',offset:-8.5,stop:'start'},{id:173,seg:1,at:'start',offset:7.5,stop:'end'},{id:418,seg:0,at:'start',offset:8.5,stop:'end'},
 {id:77,seg:11,at:'end',offset:-9.0,stop:'start'},{id:77,seg:0,at:'start',offset:9.0,stop:'end'},{id:38,seg:5,at:'end',offset:-7.5,stop:'start'},{id:38,seg:1,at:'end',offset:-9.0,stop:'start'},{id:36,seg:0,at:'start',offset:10.5,stop:'end'},{id:36,seg:10,at:'end',offset:-9.0,stop:'start'},
 {id:37,seg:0,at:'start',offset:11.0,stop:'end'},{id:37,seg:7,at:'start',offset:9.0,stop:'end'},{id:62,seg:22,at:'end',offset:-8.5,stop:'start'},{id:62,seg:14,at:'start',offset:9.0,stop:'end'},{id:62,seg:0,at:'start',offset:9.5,stop:'end'},{id:59,seg:9,at:'end',offset:-9.0,stop:'start'},
 {id:43,seg:1,at:'end',offset:-8.5,stop:'start'},{id:64,seg:4,at:'start',offset:2.2,stop:null},{id:162,seg:2,at:'start',offset:2.2,stop:null},{id:33,seg:10,at:'end',offset:-8.0,stop:'start'},{id:70,seg:0,at:'start',offset:10.0,stop:'end'},{id:114,seg:16,at:'end',offset:-9.0,stop:'start'},
 {id:28,seg:0,at:'start',offset:12.0,stop:'end'},{id:28,seg:4,at:'end',offset:-10.0,stop:'start'},{id:451,seg:9,at:'end',offset:-9.0,stop:'start'}
];
const PRIMARY_MARKING_ROADS=[31,62,59,43,61,38,36,53,37,64,204,451,88],MARKING_ROADS=[...PRIMARY_MARKING_ROADS,27,28,30,33,70,74,77,87,95,98,114,122,123,158,161,162,171,172,173,174,205,206,207,236,320,418,447,448,449,452,477,482],PRIMARY_MARKING_SET=new Set(PRIMARY_MARKING_ROADS);
const GROVE_TYPES=['broad','spreading','upright','pine','cypress'];
const GROVE_PALETTE={broad:['#4d6d3f','#5a7945','#637f4b'],spreading:['#4c693e','#567342','#68814d'],upright:['#567039','#627c3e','#6e8547'],pine:['#3d5e42','#466849','#4e704d'],cypress:['#3c5e44','#45674a','#4d6f4e']};
const RESTORED_GROVES=[[890001,1,2,-932.15,-252,10.12,4.72],[890002,2,2,-860.15,-270.7,11.48,5.15],[890003,0,5,-842.85,-198,10.77,4.17],[890004,3,4,-913.8,-215.3,11.73,4.48],[890005,0,0,-833.5,-260.65,13.3,2.95],[890006,2,4,-838,-266.2,12.29,0.75],[890007,0,2,-878.5,-260.65,9.81,1.82],[890008,4,5,-932.15,-239.2,10.57,1.53],[890009,1,1,-850.8,-273.8,12.94,2.16],[890010,4,0,-865.35,-265.5,13.1,5.47],[890011,3,0,-883.35,-134.65,12.04,3.42],[890012,0,1,-932.15,-162,8.75,2.61],[890013,0,0,-931.8,-176.2,12.94,0.44],[890014,3,4,-847.7,-264.8,8.6,5.3],[890015,3,5,-855.65,-265.15,11.63,2.9],[890016,3,4,-895.8,-198.35,11.83,1.94],[890017,0,2,-910.35,-207.7,11.98,2.25],[890018,0,1,-887.85,-198,10.77,4.73],[890019,1,5,-910.35,-220.5,12.44,0.34],[890020,3,4,-730.65,-72.35,12.54,6],[890021,3,4,-852.5,-135,11.03,1.66],[890022,0,0,-828.3,-265.85,12.99,5.89],[890023,0,5,-913.8,-202.5,9.96,2.85],[890024,0,0,-857.7,-129.8,9.36,1.33],[890025,3,2,-825.2,-139.5,12.14,3.6],[890026,0,2,-860.15,-135.7,11.83,6.1],[890027,1,5,-869.85,-211.5,13.05,2.9],[890028,0,4,-904.8,-252.7,9.46,4.03],[890029,1,4,-915.2,-229.5,8.7,4.88],[890030,2,5,-834.85,-134.3,9.86,2.15],[890031,4,5,-901,-135.35,12.09,0.43],[890032,0,0,-731.7,-49.15,13.45,4.9],[890033,0,0,-823.8,-260.3,11.83,3.38],[890034,2,2,-864.3,-198.7,12.09,1.43],[890035,0,3,-731.35,-63.35,8.8,2.98],[890036,2,3,-825.85,-126.7,9.16,0.73],[890037,3,4,-739.65,-49.5,9.01,3.02],[890038,1,1,-878.15,-139.85,13.25,1.38],[890039,0,3,-891.65,-255.8,9.36,2.73],[890040,4,0,-754.2,-26.65,12.89,2.79],[890041,1,3,-850.8,-198.35,12.84,0.3],[890042,1,2,-861.2,-279.7,13.25,2.22],[890043,0,1,-888.2,-261,12.94,3.44],[890044,0,3,-896.15,-261.35,10.92,1.04],[890045,0,3,-837.65,-203.2,11.68,4.07],[890046,1,2,-842.5,-257.2,8.9,6.08],[890047,0,4,-904.8,-193.15,12.49,4.07],[890048,0,2,-924.2,-193.85,12.44,4.34],[890049,4,2,-874,-197.3,12.99,0.61],[890050,0,5,-820.35,-252.7,9.66,1.67],[890051,0,1,-855.65,-252.35,10.92,3.48],[890052,0,5,-927.3,-185.2,12.59,5.37],[890053,4,0,-717.15,-72,10.17,1.97],[890054,1,5,-865.35,-252.7,12.54,0.8],[890055,4,0,-828.65,-193.85,10.07,3.47],[890056,3,0,-905.85,-202.15,9.01,3.38],[890057,4,5,-856,-193.15,9.56,1.65],[890058,2,5,-913.8,-157.5,10.97,2.49],[890059,1,4,-744.85,-44.3,9.71,5.16],[890060,3,4,-896.85,-252.35,12.94,4.44],[890061,4,5,-914.5,-148.5,9.46,4.19],[890062,2,5,-932.85,-153,12.89,4.15],[890063,0,1,-879.2,-193.85,11.93,1.4],[890064,1,2,-941.5,-174.8,12.24,4.3],[890065,0,4,-945.3,-234.35,11.38,5.69],[890066,2,2,-874.7,-278.3,9.06,1.39],[890067,3,1,-847.7,-252,8.9,1.8],[890068,1,0,-870.15,-135.7,8.6,2.18],[890069,1,0,-842.85,-275.2,13.05,5.9],[890070,1,3,-847.3,-125.65,8.9,4.96],[890071,0,4,-896.15,-306.35,10.22,3.18],[890072,1,2,-937,-183.8,11.73,5.2],[890073,0,3,-833.15,-274.85,10.97,3.21],[890074,1,3,-842.5,-135,11.03,5.38],[890075,0,3,-879.2,-283.85,13.25,0.22],[890076,1,1,-811.35,-256.15,12.64,0.98],[890077,2,3,-909.65,-274.5,10.27,5.19],[890078,3,5,-740.7,-58.5,11.43,0.22],[890079,0,0,-736.2,-40.15,9.61,4.86],[890080,2,4,-882.65,-293.2,13.2,4.49],[890081,0,4,-905.5,-153.7,12.04,2.42],[890082,1,0,-744.85,-31.5,10.52,4.04],[890083,4,5,-891.3,-192.8,12.09,0.43],[890084,0,5,-941.15,-201.8,12.84,2.42],[890085,0,0,-820.7,-283.5,10.72,0.88],[890086,2,2,-946,-225.35,11.58,3.45],[890087,0,0,-828.65,-134.3,11.53,5.2],[890088,0,4,-846.3,-192.8,10.07,2.47],[890089,3,4,-820.7,-193.5,9.81,4.14],[890090,0,5,-919,-197.3,9.86,4.55],[890091,3,1,-28.8,-123.2,12.68,4.36],[890092,3,4,-28.8,-132.8,10.77,2.86],[890093,3,2,-25.6,-142.4,12.65,2.35],[890094,3,5,-60.8,-129.6,10.31,0.02],[890095,3,0,-70.4,-142.4,10.23,1.28],[890096,3,0,-64,-142.4,10.65,3.39],[890097,3,5,-76.8,-164.8,12.03,2.03],[890098,3,1,-83.2,-155.2,11.15,1.8],[890099,3,1,-70.4,-164.8,9.12,4.27],[890100,3,2,-51.2,-123.2,9.69,4.86],[890101,3,5,-76.8,-155.2,12.61,4.18],[890102,3,0,-76.8,-145.6,11.69,5.94],[890103,3,3,-57.6,-168,12.72,1.93],[890104,3,3,-48,-161.6,9.65,6.13],[890105,0,4,-76.8,-171.2,11.49,1.98],[890106,1,3,-76.8,-187.2,9.11,5.67],[890107,2,5,-64,-180.8,9.83,4.57],[890108,0,2,-70.4,-171.2,8.94,4.35],[890109,2,1,-83.2,-139.2,11.37,5.95],[890110,1,0,-48,-132.8,11.89,5.52],[890111,2,4,-83.2,-161.6,9.19,2.41],[890112,1,0,-38.4,-129.6,11.01,3.02],[890113,2,2,-25.6,-155.2,9.99,2.77],[890114,1,5,-64,-161.6,10.56,2.47],[890115,2,3,-51.2,-184,11.73,2.76],[890116,1,4,-60.8,-152,10.08,5.35],[890117,0,4,-57.6,-180.8,11.01,1.58],[890118,0,1,-70.4,-184,9.47,3.48],[890119,2,1,-70.4,-155.2,9.55,2.22],[890120,2,1,-51.2,-171.2,11.01,5.58],[890121,2,1,-83.2,-168,10.04,2.62],[890122,2,3,-76.8,-132.8,10.44,4.44],[890123,0,0,-25.6,-171.2,12.34,1.35],[890124,0,3,-48,-142.4,8.62,5.71],[890125,3,1,-323.6,-152.8,11.78,0.28],[890126,3,3,-323.4,-140.8,11.15,2.51],[890127,1,1,-350.3,-9.35,9.67,4.09],[890128,3,1,-354.15,-5.5,11.75,3.68],[890129,1,4,-364.3,11.3,11.19,3.52],[890130,0,1,-351.7,-16.35,8.82,2.85],[890131,3,3,-361.85,2.2,9.31,2.99],[890132,0,4,-347.5,7.8,11.19,2.24],[890133,0,2,-344,-22.3,11.54,4.62],[890134,3,0,-368.85,-5.85,8.78,6.12],[890135,0,3,-357.65,-13.2,10.02,2.19],[890136,1,5,-365,-9.7,11.61,0.64],[890137,3,4,-364.65,-16.7,11.79,5.97],[890138,0,5,-354.5,1.5,9.56,6.06],[890139,3,0,-375.85,-16.7,11.05,2.76],[890140,0,5,-223.3,134.03,8.04,0.44],[890141,1,1,-222.25,122.23,6.71,5.17],[890142,0,5,-212.25,122.23,7.27,2.12],[890143,0,3,-221.14,176.34,6.25,2.42],[890144,1,2,-219.69,187.39,7.34,4.87],[890145,0,4,-213.64,183.84,8.33,0],[890146,0,1,-217.9,238.86,6.3,1.88],[890147,1,3,-217.9,228.86,7.34,0.31],[890148,0,1,-211.45,228.16,7.36,2.32],[890149,1,4,-107.57,174.84,8.02,0.47],[890150,1,5,-104.37,183.79,7.15,3.11],[890151,1,1,-119.37,183.79,8.31,4.87],[890152,0,1,-105.93,129.03,8.28,6.14],[890153,1,0,-113.43,131.53,6.42,4.37],[890154,0,2,-112.38,119.73,7.51,2.82],[890155,1,2,133.5,162.15,8.87,4.74],[890156,0,5,105.5,137.3,9.73,4.53],[890157,2,4,98.85,138.35,10.63,2.77],[890158,1,4,126.5,156.2,9.66,1.95],[890159,0,5,105.85,144.3,8.54,6.21],[890160,2,4,116.35,155.85,9.85,5.28],[890161,0,1,139.8,158.3,9.17,0.54],[890162,2,5,105.5,172.3,8.72,4.98],[890163,0,4,133.15,155.15,11.64,4.48],[890164,0,0,99.2,145.35,11.42,4.98],[890165,0,4,105.15,165.3,9.06,4.07],[890166,0,2,115.65,141.85,10.56,3.47],[890167,1,2,123.35,161.8,10.18,3.09],[890168,1,1,211.85,95.65,11.38,0.57],[890169,1,3,98.85,173.35,8.8,4],[890170,2,1,104.8,155.85,8.8,3],[890171,2,5,211.85,233.2,10.56,5.51],[890172,1,0,105.85,179.3,10.93,1.29],[890173,0,3,379.85,319.7,10.71,3.47],[890174,0,3,158,187.35,10.18,0.25],[890175,2,3,98.15,155.15,10.56,1.47],[890176,1,4,98.5,166.35,11.08,3.61],[890177,1,2,369.7,315.15,9.21,0.07],[890178,0,5,211.15,219.2,11.71,3.82],[890179,0,0,101.65,194,11.34,3.4],[890180,1,4,312.2,77.65,9.92,5.06],[890181,0,3,102.7,184.2,11.04,2.32],[890182,0,3,116.7,162.85,10.44,3.16],[890183,0,3,371.8,321.8,11.3,2.63],[890184,0,0,294,81.15,11.71,0.54],[890185,2,2,415.2,322.5,10.71,3.91],[890186,1,4,211.5,86.2,9.99,1.2],[890187,2,1,192.3,173.35,9.96,3.91],[890188,2,4,365.5,329.85,11.56,2.7],[890189,0,4,294,113.7,8.65,0.44],[890190,2,1,222.35,247.2,10.93,1.05],[890191,1,5,185.3,169.85,9.06,1.67],[890192,2,2,293.65,74.15,10.74,0.28],[890193,1,1,300.65,77.65,10.33,3.17],[890194,0,1,318.85,78.35,9.92,2.78],[890195,0,2,214.65,50.5,10.29,3.56],[890196,1,1,218.85,239.15,12.16,5.66],[890197,2,1,301.7,67.85,11,2.35],[890198,0,1,308.7,71.35,10.63,5.25],[890199,1,5,294.35,120.7,10.89,3.04],[890200,1,1,-293.85,378.15,9.17,2.75],[890201,1,2,-377.3,490.35,10.37,2.37],[890202,2,4,-392,606.2,11.29,5.07],[890203,1,5,-303.65,417.7,9.45,0.55],[890204,0,3,-370.65,493.85,10.52,5.41],[890205,1,0,-342.8,663.35,9.03,5.31],[890206,0,3,-315.2,420.5,10.44,4.11],[890207,2,5,-343.7,499.8,9.67,2.61],[890208,1,1,-293.5,529.35,8.64,4.48],[890209,1,5,-301.2,504.85,10.69,4.34],[890210,0,3,-300.85,374.3,10.87,1.23],[890211,0,3,-332.15,497,11.86,6.23],[890212,1,2,-303.3,532.15,8.5,2.44],[890213,0,3,-335.8,702.2,11.93,2.57],[890214,2,2,-296.65,568.2,10.09,4.61],[890215,1,0,-367.5,485.8,10.66,0.17],[890216,0,0,-293.15,675.65,8.71,5.38],[890217,0,3,-389.2,490.35,11.75,0.76],[890218,0,4,-297,699.8,9.35,2.28],[890219,1,2,-297,456.2,11.86,4.95],[890220,0,0,-391.3,476,9.28,4.34],[890221,1,3,-294.2,620.35,12,2.59],[890222,2,2,-300.15,560.85,9.07,3.32],[890223,1,5,-322.5,700.8,9.03,1.47],[890224,1,5,135.3,-502.85,10.54,1.7],[890225,2,4,202.15,-475.2,8.73,2.13],[890226,3,1,-33,-381.65,9.29,1.79],[890227,3,5,-93.2,-323.2,10.91,5.75],[890228,2,0,-82,-361,11.63,2.93],[890229,3,1,-64.5,-378.5,9.94,5.51],[890230,3,1,-72.2,-375.35,11.07,3.79],[890231,2,5,199,-488.15,11.15,6.01],[890232,1,1,-85.85,-322.15,11.35,2.58],[890233,1,4,195,-527.5,8.44,4.62],[890234,2,1,174.7,-559.35,10.18,5.61],[890235,1,4,188.35,-610.8,8.6,1.22],[890236,3,2,215.8,-417.8,10.42,4.99],[890237,3,5,194.8,-512.3,8.64,1.39],[890238,2,4,104.5,-334.15,10.34,3.81],[890239,0,1,-71.15,-356.8,9.65,2.16],[890240,0,2,187.65,-629,9.98,4.84],[890241,3,5,-40.7,-340.7,11.39,2.03],[890242,2,5,94.7,-499.35,11.96,4.61],[890243,1,0,185.2,-622.7,8.77,5.54],[890244,1,1,-42.8,-441.85,9.57,3.42],[890245,0,0,-103.35,-374.65,8.68,2.48],[890246,2,2,48.15,714.47,9.25,5.93],[890247,3,5,-249.11,611.81,12.25,0.95],[890248,0,0,4.08,749.88,10.82,0.96],[890249,1,2,29.71,748.08,11.09,3.87],[890250,0,0,-18.09,603.81,9.96,4.98],[890251,1,0,13.33,477.76,12.28,0.52],[890252,0,0,-116.78,649.95,13.07,2.22],[890253,2,2,-152.4,652.24,13.09,4.79],[890254,2,2,-151.68,666.61,12.74,0.65],[890255,2,4,-168.75,750.4,13.56,5.9],[890256,0,4,27.89,713.94,11.48,0.3],[890257,0,3,-284.62,558.84,13.32,5.88],[890258,0,5,-104.9,561.98,12.37,2.77],[890259,0,1,-79.22,748.9,12.13,4.27],[890260,0,4,-252.05,516.93,13.35,5.48],[890261,1,4,-88.29,652.12,9.57,5.04],[890262,1,3,-17.46,485.76,10.02,5.71],[890263,1,1,53.77,747.24,13.07,2.01],[890264,4,3,38.93,585.16,11.2,1.84],[890265,0,0,4.33,468.61,12.84,5.44],[890266,0,5,-250.08,542,12.38,4.49],[890267,2,4,-99.39,616.13,11.21,3.09],[890268,1,5,-285.08,567.18,9.56,0.94],[890269,2,5,-234.21,588.77,9.66,0.19],[890270,2,4,-212.89,612.8,12.39,4.61],[890271,2,2,-338.84,486.92,13.35,0.08],[890272,2,5,-340.04,585.29,10.29,1.47],[890273,2,2,-8.99,606.57,11.88,1.01],[890274,2,3,-204.11,611.67,11.41,0.39],[890275,4,5,-230.99,487.04,9.7,2.74],[890276,1,5,-13.65,534.53,11.69,5.33],[890277,2,3,-70.63,651.05,9.73,4.07],[890278,0,3,-304.41,686.27,13.7,3.72],[890279,1,5,37.38,595.53,9.88,3.94],[890280,2,0,-169.99,668.06,12.3,2.27],[890281,2,4,-33.97,750.22,12.45,6.08],[890282,4,2,38.32,647.81,11.81,3.55],[890283,0,5,-304.27,694.51,9.83,1.99],[890284,0,5,-268.04,523.54,9.96,4.89],[890285,2,0,-88.95,746.87,10.55,1.55],[890286,4,4,46.89,552.78,13.3,0.88],[890287,3,0,-196.55,497.37,9.38,4.19],[890288,0,2,-106.35,543.46,10.23,1.89],[890289,0,0,-133.56,593.85,11.77,5.16],[890290,4,4,28.77,731.61,12.27,5.97],[890291,2,1,-239.98,480.83,11.36,5.22],[890292,2,3,-196.77,616.23,11.63,5.58],[890293,2,3,-286.75,614.7,12.65,5.07],[890294,2,5,45.23,723.38,11.51,4.23],[890295,2,5,-231.67,498.31,11.51,3.28],[890296,0,0,0.88,480.76,9.49,5.16],[890297,3,2,-258.86,669.87,11.43,4.09],[890298,1,2,-297.03,666.68,12.41,3.67],[890299,1,4,39.48,614.48,11.49,3.56],[890300,1,5,-143.04,748.85,13.4,1.68],[890301,2,0,-206.57,623.44,11.78,4.41],[890302,2,1,28.93,674.91,9.55,0.81],[890303,0,3,30.11,697.35,13.36,2.98],[890304,3,4,45.59,701.7,9.56,5.24],[890305,0,0,19.34,746.92,12.79,4.85],[890306,3,3,-233.17,622.94,12.79,2.98],[890307,1,1,13.05,586.57,9.54,6.28],[890308,2,3,-0.15,648.18,10.57,0.9],[890309,0,0,-116.47,747.78,12.64,4.36],[890310,2,0,-15.21,477.09,9.62,0.52],[890311,0,3,-13.66,615.75,9.55,4.39],[890312,0,2,-323.42,544.12,13.12,2.43],[890313,1,3,-331.57,621.04,12.41,5.61],[890314,1,0,-323.58,489.9,10.29,1.68],[890315,2,1,-203.35,705.62,11.51,3.13],[890316,1,3,-211.83,489.75,10.93,5.58],[890317,2,0,-205.3,720.22,10.54,5.89],[890318,1,3,39.93,604.96,10.2,4.74],[890319,3,2,-205.32,668.6,10.54,1.61],[890320,2,3,46.84,668.93,12.31,4.21],[890321,2,4,35.75,569.55,11.24,0.71],[890322,0,2,-220.75,615.3,11.95,1.58],[890323,3,2,-230,477.44,11.65,2.03],[890324,2,3,-295.94,517.17,11.66,0.08],[890325,2,2,-301.89,676.14,9.76,6.13],[890326,2,2,-150.82,639.38,10.74,0.02],[890327,0,2,-206.5,749.61,10.51,0.65],[890328,2,4,-79.68,470.64,11.67,0.1],[890329,0,4,-285.09,623.2,9.99,5.78],[890330,4,0,-303.21,478.26,11.91,2.24],[890331,1,1,-251.26,623.3,10.95,3.91],[890332,4,4,-16.85,747.53,13.2,1.05],[890333,0,0,-8.28,549.84,9.77,4.66],[890334,0,1,-107.96,651.53,11.62,2.04],[890335,1,2,-106.51,748.46,10.31,0.52],[890336,1,1,-313.43,621.32,9.82,5.63],[890337,2,5,29.29,660.79,13.79,1.24],[890338,3,4,-338.67,539.77,9.87,0.95],[890339,2,1,-276.12,621.9,12.42,2.74],[890340,1,4,-131.28,712.91,10,0.91],[890341,0,3,28.42,641.15,9.81,3.54],[890342,3,1,-186.87,612.88,9.55,5.42],[890343,2,0,-105.59,665.81,12.88,5.86],[890344,1,1,-142.07,643.01,13.18,5.8],[890345,1,3,-323.62,579.79,13.73,1.33],[890346,1,0,-197.23,750.14,11.06,5.3],[890347,0,4,-239.28,559.52,12.02,4.37],[890348,4,5,-297.36,551.34,13.56,5.51],[890349,2,3,-125.16,652.13,13.54,0.99],[890350,2,1,48.41,640.87,11.38,2.48],[890351,0,1,56.53,642.88,9.44,1.74],[890352,1,3,-134.73,705,13.02,5.33],[890353,2,0,-8.3,472.18,9.88,3.94],[890354,1,3,21.85,585.32,12.44,1.82],[890355,0,0,-243.2,496.7,12.34,1.4],[890356,4,3,-331.42,576.64,11.03,2.76],[890357,4,2,-80.72,612.14,10.56,3.94],[890358,3,5,-98.49,750.8,11.07,2.16],[890359,0,5,-186.45,750.87,11.69,3.97],[890360,3,3,18.21,486.68,13.03,3.57],[890361,4,2,-42.31,750.15,11.3,3.11],[890362,2,5,-53.44,651.43,11.91,6.13],[890363,0,2,-242.21,470.76,13.49,4.57],[890364,0,1,-293.19,686.92,11.15,0.28],[890365,2,5,-16.56,549.57,13.28,2.96],[890366,1,1,-320.69,616.27,12.75,4.83],[890367,2,1,-213.88,703.48,10.42,2.56],[890368,2,3,8.8,485.69,10.96,0.73],[890369,3,5,-240.15,550.63,13.06,1.61],[890370,1,4,-230.92,670.09,12.89,0.22],[890371,1,5,-203.29,730.3,13.05,5.12],[890372,1,3,-4.74,750.29,12.15,0.29],[890373,1,0,-221.07,711.53,10.9,3.63],[890374,1,1,-8.17,661.32,12.26,2.36],[890375,3,5,57.3,550.47,12.3,5.65],[890376,2,0,-90.4,611.6,12.36,4.18],[890377,0,1,-260.51,611.72,9.97,4.69],[890378,0,4,-215.83,670.04,10.55,1.52],[890379,2,5,-296.06,541.7,10.68,6.15],[890380,2,4,-332.9,525.77,10.85,5.91],[890381,2,2,27.58,622.8,10.79,1.41],[890382,2,4,-33.98,647.99,10.98,3.17],[890383,3,4,-139.7,496.53,12.3,1.87],[890384,1,5,-70.49,750.93,12.25,3.35],[890385,3,3,-179.34,666.76,10.46,1.18],[890386,2,4,-114.36,594.61,10.19,0.05],[890387,0,1,-59.13,747.94,12.74,3.77],[890388,1,3,-302.65,622.98,11.92,2.29],[890389,4,1,46.72,687.69,10.91,0.51],[890390,0,4,-23.01,650.12,11.23,0.88],[890391,2,4,241.81,358.42,9.61,4.63],[890392,3,2,312.19,441.79,9.27,5.55],[890393,1,5,409.89,709.34,12.66,4.95],[890394,2,2,418.27,352.16,10.02,4.23],[890395,1,4,61.93,307.3,10.47,1.13],[890396,4,3,300.9,451.5,10.71,6.19],[890397,2,2,97.98,405.44,11.32,4.27],[890398,1,2,356.03,314.76,12.68,3.1],[890399,4,5,150.08,530,11.04,5.11],[890400,1,2,267.8,263.15,11.65,3.72],[890401,0,4,115.07,477.9,12.88,0.35],[890402,1,3,321.37,413.59,12.67,2.26],[890403,1,3,169.26,524.16,12.04,0.44],[890404,3,3,294.01,351.8,9.51,3.78],[890405,0,5,123.4,370.97,9.22,0.24],[890406,0,4,420.67,224.45,11.65,5.88],[890407,0,2,238.97,486.12,11.8,0.19],[890408,0,2,295.81,424.71,12.83,6.04],[890409,0,3,314.23,308.05,13.5,2.78],[890410,3,3,112.49,402.61,11.65,2.94],[890411,0,0,230.33,450.67,12.23,3.15],[890412,0,0,214.79,483.68,10.6,4.58],[890413,3,2,340.79,322.96,11.01,5.21],[890414,2,5,123.09,386.27,11.93,5.29],[890415,1,3,85.73,297.9,11.11,0.44],[890416,0,0,140.45,208.26,10.41,0.85],[890417,4,0,130.19,208.53,11.22,3.62],[890418,0,0,150.88,397.93,10.4,4.05],[890419,1,0,58.74,240.88,12.71,1.06],[890420,3,1,384.1,366.83,12.34,4.04],[890421,1,0,267.98,348.95,12.42,5.89],[890422,1,1,294.8,548.38,9.67,1.48],[890423,1,1,322.88,699.92,10.82,0.85],[890424,4,1,340.44,701.41,10.38,0.11],[890425,0,1,158.75,208.72,12.32,0.64],[890426,4,3,320.52,619.49,9.27,5.02],[890427,1,2,142.1,532.52,13.22,1.75],[890428,0,1,386.23,505.66,12.28,2.4],[890429,2,2,318.89,207.67,9.54,1.65],[890430,2,5,140.26,740.33,11.7,2.59],[890431,0,2,382.08,350.17,10.87,5.91],[890432,0,0,292.21,458.81,13.37,1.77],[890433,4,4,420.39,718.65,9.62,4.25],[890434,4,0,201.92,280.67,10.09,0.67],[890435,1,3,134.37,188.84,11.57,3.51],[890436,2,2,195.87,384.61,11.8,4.71],[890437,1,1,404.09,343.6,12.64,4.54],[890438,1,2,319.9,448.52,12.6,5.84],[890439,2,3,331.53,226.97,9.22,4.54],[890440,0,3,166.03,334.08,9.99,2.3],[890441,4,0,332.1,187.87,10.09,6.11],[890442,0,4,428.63,235.51,11.65,0.06],[890443,1,0,428.61,260.84,12.82,1.55],[890444,1,1,321.82,628.21,11.46,2],[890445,2,0,203.24,331.19,9.31,1.55],[890446,3,2,313.3,187.52,13.01,3.85],[890447,1,0,430.15,415.46,11.13,1.43],[890448,2,1,168.87,538.2,13.08,2.96],[890449,1,4,97.48,367.9,11.89,4.28],[890450,3,3,210.93,187.63,9.6,1.34],[890451,2,2,67.92,549.94,10.89,0.64],[890452,2,2,366.61,739.66,11.07,2.66],[890453,2,1,131.16,334.45,10.54,4.93],[890454,1,3,131.66,738.14,10.53,3.46],[890455,1,4,176.07,187.81,10.69,4.51],[890456,1,3,282.8,539.76,11.68,3.57],[890457,2,1,429.72,333.51,13.52,3.19],[890458,0,5,428.39,720.91,10.34,4.35],[890459,0,4,373.71,584.84,11.56,2.46],[890460,4,3,231.17,442.23,9.61,1.04],[890461,1,5,294.88,416.13,9.26,1.88],[890462,4,3,322.32,640.97,13.44,0.63],[890463,2,3,267.49,486.91,9.25,6.12],[890464,2,5,400.75,325.51,12.44,2.46],[890465,1,3,328.25,424.35,9.23,1.08],[890466,2,2,340.86,178.49,12.55,4.31],[890467,1,0,205.39,352.86,9.46,5.7],[890468,3,4,386.34,514.22,9.89,2.6],[890469,3,4,313.91,423.5,12.56,4.82],[890470,1,5,374.77,342.15,13.13,5.54],[890471,1,3,391.88,335.21,10.85,1.83],[890472,1,1,70.48,296.89,12.03,2.77],[890473,3,0,310.17,334.74,12.05,2.58],[890474,0,0,431.21,709.37,11.83,4.38],[890475,2,5,283.79,486.64,11.1,5.96],[890476,1,0,403.84,368.33,9.33,5.02],[890477,4,1,186.28,179.86,9.48,1.15],[890478,3,1,221.92,187.61,11.72,4.92],[890479,0,2,355.02,324.86,12.96,3.02],[890480,1,1,193.31,376.53,10.91,6.17],[890481,0,4,311.04,432.01,12.37,6.13],[890482,2,2,204.67,343.73,9.9,3.11],[890483,0,4,402.95,334,11.84,2.11],[890484,2,3,149.98,279.74,13.75,4.53],[890485,1,5,131.58,440.7,12.45,3.51],[890486,2,0,304.19,711.3,12.8,6],[890487,1,4,131.16,531.6,11.11,5.45],[890488,0,0,346.07,313.05,13.36,0.29],[890489,0,3,323.26,186.85,10.11,4],[890490,0,3,375.75,186.85,9.97,0.72],[890491,4,3,329.96,350.87,9.68,2.52],[890492,2,4,276.64,350.29,9.78,2.16],[890493,0,1,202.89,378.85,11.22,5.77],[890494,0,5,382.75,402.76,12.32,5.13],[890495,1,0,68.39,658.76,12.7,1.85],[890496,2,5,323.12,664.9,13.67,2.69],[890497,1,1,147.61,334.32,10.18,1.1],[890498,1,0,258.71,359.35,12.17,5.39],[890499,4,1,340.18,371.31,9.92,6.26],[890500,0,5,121.2,494.93,10.87,3.75],[890501,4,2,115.15,367.53,9.73,1.91],[890502,0,2,268.58,359.26,12.29,0.33],[890503,1,5,213.05,460.5,9.39,0.75],[890504,3,5,287.09,477.9,9.94,4.37],[890505,1,3,150.47,740.21,13.24,2.45],[890506,2,4,87.59,253.19,13.54,1.83],[890507,2,1,319.26,216.68,11.28,3.06],[890508,3,5,114.71,413.62,11.28,1.12],[890509,2,3,412.74,233.23,12.27,4.84],[890510,2,5,320.3,584.32,11.67,3.83],[890511,4,3,428.35,296.57,9.29,1.34],[890512,0,4,95.54,443.09,13.27,1.08],[890513,1,5,296.38,441.55,11.1,0.6],[890514,2,1,104.51,270.05,12.62,1.55],[890515,4,1,123.29,477.62,10.55,4.73],[890516,1,1,246.87,376.64,13.65,3.42],[890517,2,3,291.78,538.82,9.69,2.46],[890518,2,3,429.65,568.83,10.91,4.43],[890519,0,0,115.34,439.99,9.39,6.08],[890520,4,3,305.17,547.55,10.99,5.99],[890521,3,1,355.47,340.8,9.75,0.78],[890522,2,2,88.8,323.95,9.48,5.16],[890523,1,2,391.47,639.57,11.8,1.2],[890524,0,0,59.65,538.22,10.67,5.81],[890525,4,5,394.37,720.7,11.58,1.61],[890526,2,2,392.46,397.69,11.96,5.15],[890527,0,3,412.54,737.79,9.31,1.8],[890528,0,3,310.31,179.1,12.61,5.66],[890529,0,2,365.07,367.19,10.91,2],[890530,2,2,115.24,467.1,10.27,2.38],[890531,0,0,347.94,350.17,12.54,4.48],[890532,0,1,322.59,487.71,12.62,1.96],[890533,2,4,310.31,350.11,9.52,2.93],[890534,4,2,427.6,349.59,13.7,4.38],[890535,0,1,401.89,649.04,11.34,3.69],[890536,1,2,330.68,217.48,13.08,4],[890537,4,0,417.73,340.77,12.09,3.4],[890538,4,3,211.06,178,13.49,3.45],[890539,0,3,430.77,386.71,12.94,4.69],[890540,0,5,187.11,331.1,10.58,2.91],[890541,3,0,431.16,286.72,9.24,0.89],[890542,2,5,157.26,331.24,11.91,2.21],[890543,0,4,338.51,486.94,11.25,5.08],[890544,0,0,311.12,315.97,11.14,3.47],[890545,0,1,196.66,295.52,11.15,4.22],[890546,2,4,249.12,-59.5,13.14,3.08],[890547,1,1,192.93,-104.33,12.53,2.16],[890548,2,3,346.6,94,9.55,3.41],[890549,3,3,446.45,43.24,9.9,2.9],[890550,1,2,311.44,42.37,9.62,3.55],[890551,1,5,334.68,68.71,13.67,2.81],[890552,0,5,357.38,50.92,11.63,5.66],[890553,1,0,273.48,-102.25,13.39,0.85],[890554,4,5,374.65,-60.09,9.77,2.63],[890555,0,1,364.87,-5.12,9.5,4.76],[890556,3,4,393.03,59.1,10.38,2.81],[890557,0,0,318.5,-76.34,12.47,3.3],[890558,2,4,283.01,-56.73,11.69,3.29],[890559,0,3,436.84,-32.75,10.09,0.2],[890560,4,5,410.57,-87.24,11.47,5.94],[890561,2,0,319.2,177.39,13.1,2.9],[890562,1,5,280.78,-85.34,10.36,0.88],[890563,1,4,344.61,-76.6,9.28,3.92],[890564,0,1,435.92,-138.76,10.79,5.31],[890565,3,2,209.19,-60,9.72,4.92],[890566,0,1,435.34,6.39,11.78,0.7],[890567,1,4,266.01,-199.6,12.57,1.98],[890568,0,3,211.61,156.41,13.03,0.61],[890569,0,0,271.99,-120.81,13.17,1.01],[890570,2,5,256.36,-140.13,10.24,4.34],[890571,1,3,294.1,5.09,9.77,0.71],[890572,0,1,343.77,-21.09,13.63,5.98],[890573,0,5,336.22,-3.04,9.58,5.62],[890574,3,4,408.33,56.97,11.6,2.16],[890575,1,2,353.19,-39.75,12.13,0.44],[890576,1,1,219.52,176.34,12.84,4.98],[890577,4,4,365.96,-29.92,11.24,4.67],[890578,2,4,383.94,-57.42,10.58,3.54],[890579,2,3,253.75,-47.36,11.2,0.61],[890580,3,0,240.26,-23.2,11.45,5.85],[890581,2,5,273.15,-154.62,10.89,4.54],[890582,1,3,282.88,-39.86,9.47,4.3],[890583,2,2,255.07,-127.83,11.34,4.86],[890584,1,4,335.96,-67.28,11,2.68],[890585,1,4,282.27,151.17,9.62,5.81],[890586,0,4,402.29,-114.36,13.79,4.38],[890587,0,4,379.63,5.33,11.58,0.99],[890588,0,4,220.29,129.4,9.53,5.66],[890589,1,0,327.49,-77.01,12.54,2.09],[890590,3,5,230.77,-49.66,9.56,0.35],[890591,3,5,401.74,-49.56,10.55,3.79],[890592,3,2,391.98,-74.96,11.08,2.17],[890593,2,4,221.17,-23.8,10.69,3.92],[890594,2,0,303.06,-21.62,9.66,3.09],[890595,1,1,383.64,-29.57,11.31,3.6],[890596,4,0,274.86,-131.27,12.09,5.87],[890597,2,3,427.11,-91.79,13.5,6.24],[890598,1,5,335.51,150.79,12.64,5.2],[890599,0,5,290.41,41.88,12.49,2.79],[890600,2,0,311.97,-6.28,11,5.3],[890601,0,2,373.86,13.64,12.3,6.03],[890602,2,4,357.3,-22.69,12.24,4.98],[890603,3,0,401.59,-91.83,13.14,2.07],[890604,2,4,275.75,3.4,13.05,0.36],[890605,1,2,352.77,-66.68,12.8,1.13],[890606,2,3,335.57,58.15,11.49,5.21],[890607,2,2,307.79,193.64,13.04,5.53],[890608,3,5,281.72,-68.98,12.21,1.11],[890609,0,5,330.12,159.3,12.38,1.62],[890610,1,4,346.11,130.93,13.77,5.69],[890611,2,4,436.58,-65.76,13,0.7],[890612,2,1,401.85,43.12,9.86,1.54],[890613,2,0,290.76,148.4,9.56,3.54],[890614,2,3,292.42,21.84,9.33,2.12],[890615,2,0,436.58,33.23,10.49,1.26],[890616,2,1,301.08,-50.68,10.47,3.44],[890617,4,1,284.42,-2.7,13.52,0.26],[890618,0,3,237.96,-60.3,12.35,3.68],[890619,2,0,139.54,93.17,13.79,1.95],[890620,0,5,335.65,40.66,12.69,2.71],[890621,3,1,173.06,50.75,12.16,0.16],[890622,1,4,354.86,-194.51,10.62,0.52],[890623,3,5,362.28,-201.75,10.06,2.49],[890624,1,5,320.02,-190.84,9.65,0.72],[890625,0,1,310.36,167.33,9.2,0.28],[890626,1,0,348.06,40.17,11.86,0.25],[890627,0,5,311.67,15,11.6,0.13],[890628,1,4,383.58,49.37,12.23,3.14],[890629,4,5,419.41,-3.2,10.66,4.06],[890630,1,1,302.73,-193.19,11.79,1.59],[890631,0,3,383.96,-68.67,10.17,1.03],[890632,1,4,419.81,-39.18,12.56,6.2],[890633,2,0,275.68,132.96,11.35,1.25],[890634,4,0,337.32,-41.59,12.83,5.84],[890635,4,2,192.43,186.36,9.46,0.24],[890636,2,0,398.79,-32.28,11.9,1.81],[890637,1,4,294.07,-4,13.58,4.47],[890638,2,3,352.89,-14.46,10.55,3.06],[890639,0,2,347.94,114.32,11.59,5.65],[890640,2,3,435.14,-155.96,11.73,1.45],[890641,2,5,228.62,49.47,13.59,4.03],[890642,4,1,364.41,-182.28,12.4,2.34],[890643,2,1,290.78,-11.78,12.79,5.41],[890644,4,2,272.95,-40.22,9.43,3.68],[890645,4,0,336.27,49.05,11.12,4.45],[890646,0,3,346.68,-30.61,10.38,5.49],[890647,3,1,338.12,113.84,12.89,4.43],[890648,1,3,237.66,-12.31,12.39,5.43],[890649,2,1,210.56,-32.32,9.61,4.46],[890650,1,0,429.09,-211.49,13.54,5.86],[890651,0,5,411.07,-76.48,10.99,4.36],[890652,2,3,371.15,3.81,10.68,0.87],[890653,1,4,384.08,-77.96,11.95,2.07],[890654,4,2,131.24,103.45,11.43,6.02],[890655,1,1,355.56,-6.23,10.39,2.42],[890656,0,1,348.35,-218.31,9.53,5.37],[890657,3,1,302.8,132.31,11.55,5.96],[890658,3,5,400.44,4.02,11.23,3.99],[890659,0,2,336.81,11.91,9.62,2.78],[890660,2,5,334.66,93.92,11.24,4.03],[890661,2,0,374.12,102.08,11.01,2.93],[890662,1,2,375.15,-49.48,10.43,4.65],[890663,2,3,228.23,-40.51,11.98,2.82],[890664,1,4,301.14,-76.65,10.84,0.8],[890665,2,2,230.75,-75.51,13.25,0.65],[890666,0,5,-361.35,-343.31,10.71,4.92],[890667,0,2,-444.92,101.65,11.76,4.06],[890668,1,2,-463.97,-240.12,12.85,3.41],[890669,2,5,85.93,75.61,9.54,4.01],[890670,4,3,-454.35,-391.57,12.87,2.24],[890671,4,3,-341.69,229.23,10.48,1.33],[890672,2,4,-179.26,-207.34,9.54,2.3],[890673,1,5,-408.12,-106.93,9.47,1.94],[890674,0,1,-329.74,-217.95,11.22,1.64],[890675,0,5,69.12,238.76,9.98,1.56],[890676,0,5,-207.02,-391.3,11.31,5.9],[890677,4,0,36.95,66.75,10.69,4.16],[890678,1,4,75.66,-12.06,11.15,1.47],[890679,4,0,-225.98,-379.26,11.8,3.11],[890680,2,3,-273.5,-278.33,12.19,4.32],[890681,0,5,-323.47,161.16,13.66,0.45],[890682,0,3,-445.72,92.96,9.53,2.56],[890683,3,3,-94.68,417.45,12.2,1.39],[890684,4,4,-257.55,141.35,9.94,6.05],[890685,0,2,-294.51,56.12,9.64,2.96],[890686,0,1,-38.51,73.24,9.93,2.31],[890687,2,4,-8.12,75.01,12.77,1.85],[890688,2,4,-304.84,73.66,12.02,0.65],[890689,2,2,-6.72,56.1,9.74,2.66],[890690,2,2,-273.61,168.39,10.27,1.37],[890691,3,1,-314.71,-324.46,12.67,1.47],[890692,1,5,-73.86,-335.36,9.45,3.08],[890693,4,4,-206.48,-351.15,9.61,1.12],[890694,1,4,85.57,265.65,13.44,4.02],[890695,2,4,-409.88,142.52,10.09,1.8],[890696,2,3,-267.77,104.5,10.46,3.89],[890697,4,4,-285.27,-268.11,13.79,4.62],[890698,2,1,-153.88,-135.21,10.36,6.01],[890699,0,1,-390.57,369.52,12.88,2.98],[890700,0,5,-30.23,275.78,9.71,1],[890701,2,0,-368.18,359.11,9.62,5.72],[890702,1,4,-283.72,104.53,13.6,1.22],[890703,4,4,-95.98,-387.96,12.37,4.19],[890704,4,5,-348.7,56.26,12.76,0.08],[890705,1,2,-436.59,131.18,10.04,2.47],[890706,1,4,-443.81,74.06,12.84,0.93],[890707,2,4,-371.46,-217.4,12.41,4.03],[890708,2,5,-381.53,-305.22,9.84,2.38],[890709,4,1,-150.66,-314.5,13.63,5.09],[890710,4,0,46.27,285.02,13.06,2.77],[890711,0,5,-17.84,68.1,12.43,0.9],[890712,1,1,-253.62,39.87,9.58,5.15],[890713,0,1,-408.7,329.94,10.68,4.99],[890714,1,4,-236.57,-220.6,13.06,3.69],[890715,2,2,-428.23,-38.6,13.46,5.98],[890716,2,3,-333.74,65.88,12.76,2],[890717,0,5,1.07,85.89,12.17,0.23],[890718,0,2,-409.71,-275.19,11.39,0.36],[890719,1,0,-16.9,275.6,10.38,5.91],[890720,3,3,-267.6,426.76,13.79,2.18],[890721,0,0,-171.56,-265.35,9.87,2.24],[890722,1,1,-426.42,105.46,12.47,2.09],[890723,1,1,-428.33,-257.83,11.74,0.89],[890724,1,2,-170.41,-392.15,11.37,5.77],[890725,1,2,-331.1,239.13,9.92,4.79],[890726,3,0,-447.51,47.61,9.63,6.17],[890727,2,2,-264.94,-190.89,13.59,5.03],[890728,0,4,21.84,219.26,9.87,4.16],[890729,4,1,-312.1,343.55,11.31,3.22],[890730,3,1,-106.08,457.22,9.46,4.45],[890731,0,3,-369.95,-306.52,10.16,2.85],[890732,2,2,-267.08,348.62,11.62,5.53],[890733,1,4,-133.4,7.3,11.92,1.12],[890734,1,0,-45.56,8.27,10.36,2.66],[890735,0,5,-407.9,-67.59,13.67,6.14]];
const GROVE_GINKGO_PAL=['#6a8a3e','#7a9846','#85a14d'],GROVE_LOCUST_PAL=['#446b40','#507949','#598350'];
const VEGETATION_ZONE_SPECIES=[[-475,-270,-210,-80,0,60],[-165,-75,-10,95,65,20],[-74,185,25,115,75,15],[-95,135,115,240,45,35],[105,225,325,440,65,20],[210,445,135,355,65,20],[225,435,355,505,65,20],[25,155,535,755,0,80],[-210,-10,298,495,10,65],[-230,-105,95,260,10,55],[-260,210,-280,-10,0,0],[-9999,9999,-9999,9999,0,45]];
function campusDeciduousForm(id,x,z){
 if(id>=890821&&id<=890824)return 8;if((x>=280&&x<=368&&z>=242&&z<=345)||(x>=405&&x<=475&&z>=85&&z<=185))return null;
 const h=(Math.imul(id|0,2654435761)>>>0)%100;for(const [x0,x1,z0,z1,gP,lP] of VEGETATION_ZONE_SPECIES)if(x>=x0&&x<=x1&&z>=z0&&z<=z1)return h<gP?8:h<gP+lP?11:null;
 return null;
}
function groveSpeciesType(id,origIdx,x,z){
 const oT=GROVE_TYPES[origIdx]||'broad';if(oT==='pine'||oT==='cypress'||WINTER_CONIFER_VEG46_IDS.has(id)||(x>=280&&x<=368&&z>=242&&z<=345)||(x>=405&&x<=475&&z>=85&&z<=185))return oT==='cypress'?'cypress':'pine';
 if(x>=25&&x<=155&&z>=535&&z<=755)return (id%5<2)?'pine':'spreading';if(x>=-210&&x<=-10&&z>=298&&z<=495)return (id%4===0)?'pine':'spreading';
 return campusDeciduousForm(id,x,z)===8?'upright':oT;
}
function emit(engine){
 if(!engine||!Geo?.Geometry||!M?.identity||!Y.CAMPUS?.features)return;
 const idMat=M.identity(),spatial=getSpatialIndex(),excluded=spatial?getExcludedEntries(spatial):[],steps=buildStepsGeometry();
 if(steps)engine.add('site-walk-campus-steps',steps,idMat,'#b8b6a9',[56,0,0,0]);
 const {filletGeo,curbArcs,curbBridges,armGaps}=computeJunctionFillets(),roadGeo=new Geo.Geometry(),footGeo=new Geo.Geometry();
 const cXZ=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),lerp2=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
 const emitPT=(tgt,a,b,c)=>{const cv=cXZ(a,b,c);if(Math.abs(cv)<1e-6)return;const tri=cv<0?[[a[0],.1213,a[1]],[b[0],.1213,b[1]],[c[0],.1213,c[1]]]:[[a[0],.1213,a[1]],[c[0],.1213,c[1]],[b[0],.1213,b[1]]];tgt.tri(...tri,tri.map(([x,,z])=>[x,z]));};
 for(const f of Y.CAMPUS.features){
  const p=f.properties,t=p?.tags,pts=f.geometry?.coordinates;if(p?.kind!=='road'||f.geometry?.type!=='LineString'||t?.bridge||t?.tunnel||t?.layer||t?.highway==='steps'||!pts||pts.length<3)continue;
  const isFoot=['footway','path'].includes(t?.highway),thresh=isFoot?0.72:0.85,n=pts.length,pinched=new Set();
  for(let i=1;i<n-1;i++){const p0=pts[i-1],pi=pts[i],p2=pts[i+1],l1=Math.hypot(pi[0]-p0[0],pi[1]-p0[1]),l2=Math.hypot(p2[0]-pi[0],p2[1]-pi[1]);if(l1<0.3||l2<0.3)continue;const cd=M.norm([p2[0]-p0[0],p2[1]-p0[1]]);if(Math.min(Math.abs(cd[0]*(pi[0]-p0[0])/l1+cd[1]*(pi[1]-p0[1])/l1),Math.abs(cd[0]*(p2[0]-pi[0])/l2+cd[1]*(p2[1]-pi[1])/l2))<thresh){pinched.add(i-1);pinched.add(i);}}
  if(!pinched.size)continue;
  const half=(p.width||4)/2,segs=[];for(let i=0;i<n-1;i++){const ax=pts[i][0],az=pts[i][1],bx=pts[i+1][0],bz=pts[i+1][1],len=Math.hypot(bx-ax,bz-az),ux=len>1e-6?(bx-ax)/len:1,uz=len>1e-6?(bz-az)/len:0;segs.push({ax,az,bx,bz,len,ux,uz,nx:-uz,nz:ux,sL0:0,sR0:0,sL1:len,sR1:len});}
  const corners=[];
  for(let i=1;i<n-1;i++){
   if(!pinched.has(i-1)||!pinched.has(i))continue;const sA=segs[i-1],sB=segs[i];if(sA.len<0.3||sB.len<0.3)continue;
   const turn=sA.ux*sB.uz-sA.uz*sB.ux,dot=Math.max(-1,Math.min(1,sA.ux*sB.ux+sA.uz*sB.uz)),pi=pts[i];
   if(Math.abs(turn)<1e-4){if(dot<0)corners.push({pi,capOnly:true,a0:Math.atan2(sA.nz,sA.nx),sweep:Math.PI,capN:Math.max(4,Math.ceil(Math.PI*half/0.75))});continue;}
   const inS=turn>0?1:-1,outS=-inS,inN1=[sA.nx*inS,sA.nz*inS],inN2=[sB.nx*inS,sB.nz*inS];let bx=inN1[0]+inN2[0],bz=inN1[1]+inN2[1],bl=Math.hypot(bx,bz);if(bl<1e-4){bx=inN1[0];bz=inN1[1];bl=1;}bx/=bl;bz/=bl;
   const cH=Math.max(0.01,bx*inN1[0]+bz*inN1[1]),sH=Math.sqrt(Math.max(0,1-cH*cH)),shift=Math.min((sH/cH)*half,0.45*Math.min(sA.len,sB.len));
   if(inS>0){sA.sL1=Math.min(sA.sL1,sA.len-shift);sB.sL0=Math.max(sB.sL0,shift);}else{sA.sR1=Math.min(sA.sR1,sA.len-shift);sB.sR0=Math.max(sB.sR0,shift);}
   const out1=[pi[0]+sA.nx*outS*half,pi[1]+sA.nz*outS*half],out2=[pi[0]+sB.nx*outS*half,pi[1]+sB.nz*outS*half],a1=Math.atan2(out1[1]-pi[1],out1[0]-pi[0]),a2=Math.atan2(out2[1]-pi[1],out2[0]-pi[0]);
   let sweep=a2-a1;if(sweep>Math.PI)sweep-=2*Math.PI;if(sweep<-Math.PI)sweep+=2*Math.PI;
   corners.push({pi,inMiterA:[pi[0]-sA.ux*shift+inN1[0]*half,pi[1]-sA.uz*shift+inN1[1]*half],inMiterB:[pi[0]+sB.ux*shift+inN2[0]*half,pi[1]+sB.uz*shift+inN2[1]*half],out1,out2,a0:a1,sweep,capN:Math.max(3,Math.ceil(Math.abs(sweep)*half/0.75))});
  }
  const tgt=isFoot?footGeo:roadGeo,okMid=(mx,mz)=>minBldgDist(spatial,mx,mz)>=0.06&&minShapeDistance(spatial.waters,mx,mz)>=0.8&&!(excluded.length&&minShapeDistance(excluded,mx,mz)<-0.05);
  for(const sI of pinched){
   const s=segs[sI];if(s.len<0.05)continue;
   const p0L=[s.ax+s.ux*s.sL0+s.nx*half,s.az+s.uz*s.sL0+s.nz*half],p1L=[s.ax+s.ux*s.sL1+s.nx*half,s.az+s.uz*s.sL1+s.nz*half],p0R=[s.ax+s.ux*s.sR0-s.nx*half,s.az+s.uz*s.sR0-s.nz*half],p1R=[s.ax+s.ux*s.sR1-s.nx*half,s.az+s.uz*s.sR1-s.nz*half],st=Math.max(1,Math.ceil(s.len/4.0));
   for(let k=0;k<st;k++){const t0=k/st,t1=(k+1)/st,q0L=lerp2(p0L,p1L,t0),q1L=lerp2(p0L,p1L,t1),q1R=lerp2(p0R,p1R,t1),q0R=lerp2(p0R,p1R,t0);if(okMid((q0L[0]+q1L[0]+q1R[0]+q0R[0])*0.25,(q0L[1]+q1L[1]+q1R[1]+q0R[1])*0.25)){emitPT(tgt,q0L,q1L,q1R);emitPT(tgt,q0L,q1R,q0R);}}
  }
  for(const c of corners){
   if(!okMid(c.pi[0],c.pi[1]))continue;
   if(!c.capOnly){emitPT(tgt,c.inMiterA,c.out1,c.pi);emitPT(tgt,c.inMiterB,c.pi,c.out2);if(Math.hypot(c.inMiterA[0]-c.inMiterB[0],c.inMiterA[1]-c.inMiterB[1])>0.02)emitPT(tgt,c.inMiterA,c.pi,c.inMiterB);}
   for(let k=0;k<c.capN;k++){const th0=c.a0+c.sweep*k/c.capN,th1=c.a0+c.sweep*(k+1)/c.capN;emitPT(tgt,c.pi,[c.pi[0]+Math.cos(th0)*half,c.pi[1]+Math.sin(th0)*half],[c.pi[0]+Math.cos(th1)*half,c.pi[1]+Math.sin(th1)*half]);}
  }
 }
 if(filletGeo||roadGeo.v.length){const m=new Geo.Geometry();if(filletGeo)for(let i=0;i<filletGeo.v.length;i++)m.v.push(filletGeo.v[i]);for(let i=0;i<roadGeo.v.length;i++)m.v.push(roadGeo.v[i]);engine.add('site-verge-campus-road-fillets',m,idMat,'#9a9f96',[15,0,0,0]);}
 if(footGeo.v.length)engine.add('site-verge-campus-footpath-patches',footGeo,idMat,'#cbc7b7',[7,0,0,0]);
 // Curbs
 const cBatches=[new Geo.Geometry()],tBatch=arr=>{let g=arr[arr.length-1];if(g.v.length>=10000*24){g=new Geo.Geometry();arr.push(g);}return g;};
 const emitCQ=(tgt,in0,out0,in1,out1,cS,cE)=>{
  const i0b=[in0[0],-0.05,in0[1]],i0t=[in0[0],0.185,in0[1]],i1b=[in1[0],-0.05,in1[1]],i1t=[in1[0],0.185,in1[1]],o0b=[out0[0],-0.05,out0[1]],o0t=[out0[0],0.185,out0[1]],o1b=[out1[0],-0.05,out1[1]],o1t=[out1[0],0.185,out1[1]];
  if(cXZ(in0,out0,out1)<0){addQuad(tgt,i0t,o0t,o1t,i1t);addQuad(tgt,i1b,i0b,i0t,i1t);addQuad(tgt,o0b,o1b,o1t,o0t);if(cS)addQuad(tgt,i0b,o0b,o0t,i0t);if(cE)addQuad(tgt,o1b,i1b,i1t,o1t);}
  else{addQuad(tgt,o0t,i0t,i1t,o1t);addQuad(tgt,i0b,i1b,i1t,i0t);addQuad(tgt,o1b,o0b,o0t,o1t);if(cS)addQuad(tgt,o0b,i0b,i0t,o0t);if(cE)addQuad(tgt,i1b,o1b,o1t,i1t);}
 };
 const nearRS=(x,z)=>spatial.roadGrid.get(Math.floor(x/20)+','+Math.floor(z/20))||[],candArcs=[],arcsByArm=new Map();
 for(const arc of curbArcs){
  if(arc.R<0.35)continue;let ok=true;const rM=(arc.R+Math.max(0.15,arc.R-0.16))*0.5;
  for(let k=0;k<=arc.steps;k++){const ang=arc.angA+arc.sweep*k/arc.steps,px=arc.ox+rM*Math.cos(ang),pz=arc.oz+rM*Math.sin(ang);if(isCurbExcluded(spatial,excluded,px,pz)){ok=false;break;}for(const o of nearRS(px,pz)){if(['footway','path','steps'].includes(o.highway))continue;const isCA=(o.id===arc.aId&&o.segIdx===arc.aSeg)||(o.id===arc.bId&&o.segIdx===arc.bSeg);if(ptSegD(px,pz,o)<(isCA?o.hw-0.05:o.hw+0.05)){ok=false;break;}}if(!ok)break;}
  if(ok){candArcs.push(arc);for(const [k,pt] of [[`${arc.aId}:${arc.aSeg}`,arc.ta],[`${arc.bId}:${arc.bSeg}`,arc.tb]]){if(!arcsByArm.has(k))arcsByArm.set(k,[]);arcsByArm.get(k).push(pt);}}
 }
 const arcEnds=[];for(const arc of candArcs)arcEnds.push(arc.ta,arc.tb);const nearArcEnd=(pt,l=arcEnds)=>l.some(q=>Math.hypot(pt[0]-q[0],pt[1]-q[1])<0.35),stRuns=[],stEnds=[];
 for(const id of CURB_ROAD_IDS){
  const f=spatial.featuresById.get(id);if(!f||f.geometry?.type!=='LineString')continue;const pts=f.geometry.coordinates,hw=(f.properties.width||4)/2,segs=[];
  for(let i=1;i<pts.length;i++){
   const ax=pts[i-1][0],az=pts[i-1][1],bx=pts[i][0],bz=pts[i][1],dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz);if(len<0.35)continue;
   const ux=dx/len,uz=dz/len,bGaps=[],kS=ax.toFixed(2)+','+az.toFixed(2),kE=bx.toFixed(2)+','+bz.toFixed(2);
   if(i===1&&(spatial.nodeRoads.get(kS)?.size||0)<=1)bGaps.push([0,0.5]);if(i===pts.length-1&&(spatial.nodeRoads.get(kE)?.size||0)<=1)bGaps.push([Math.max(0,len-0.5),len]);
   if(id===31&&Math.max(az,bz)>736){const sG=uz!==0?(737-az)/uz:0;if(uz<0)bGaps.push([0,Math.max(0,sG+3.5)]);else bGaps.push([Math.min(len,sG),len]);}
   segs.push({segIdx:i,ax,az,bx,bz,len,ux,uz,nx:-uz,nz:ux,kStart:kS,kEnd:kE,baseGaps:bGaps});
  }
  if(!segs.length)continue;
  for(const side of [-1,1]){
   const iO=side*hw,oO=side*(hw+0.16),ptO=(seg,s,off)=>[seg.ax+seg.ux*s+seg.nx*off,seg.az+seg.uz*s+seg.nz*off],chains=[];let curC=[];
   for(const seg of segs){
    const spans=subtractIntervals(seg.len,[...seg.baseGaps,...(armGaps.get(`${id}:${seg.segIdx}:${side}`)||[])],0.15);
    for(let si=0;si<spans.length;si++){
     const [sa,sb]=spans[si],in0=ptO(seg,sa,iO),out0=ptO(seg,sa,oO),in1=ptO(seg,sb,iO),out1=ptO(seg,sb,oO);let joined=false;
     if(si===0&&sa<=1e-4&&curC.length>0){
      const pL=curC[curC.length-1],pS=pL.seg;
      if(pS.segIdx+1===seg.segIdx&&pL.sb>=pS.len-1e-4&&(spatial.vehNodeRoads.get(seg.kStart)?.size||0)<2){
       let mx=pS.nx*side+seg.nx*side,mz=pS.nz*side+seg.nz*side,ml=Math.hypot(mx,mz);
       if(ml>1e-4){mx/=ml;mz/=ml;const cH=mx*pS.nx*side+mz*pS.nz*side,sH=Math.sqrt(Math.max(0,1-cH*cH));if(cH>=0.45&&(cH>1e-4?(hw+0.16)*sH/cH:Infinity)<=0.45*Math.min(pL.sb-pL.sa,sb-sa)){const mI=[seg.ax+mx*(hw/cH),seg.az+mz*(hw/cH)],mO=[seg.ax+mx*((hw+0.16)/cH),seg.az+mz*((hw+0.16)/cH)];pL.in1=mI;pL.out1=mO;curC.push({seg,sa,sb,in0:mI,out0:mO,in1,out1});joined=true;}}
      }
     }
     if(!joined){if(curC.length){chains.push(curC);curC=[];}curC.push({seg,sa,sb,in0,out0,in1,out1});}
    }
    if(spans.length===0&&curC.length){chains.push(curC);curC=[];}
   }
   if(curC.length)chains.push(curC);
   const isSV=(seg,mx,mz)=>{if((id===87&&mx>=155&&mx<=188&&mz>=428&&mz<=440)||isCurbExcluded(spatial,excluded,mx,mz))return false;const aA=arcsByArm.get(`${id}:${seg.segIdx}`),atA=!!aA&&aA.some(q=>Math.hypot(mx-q[0],mz-q[1])<0.48);for(const o of nearRS(mx,mz)){if(o.id===id&&o.segIdx===seg.segIdx)continue;if(ptSegD(mx,mz,o)<(o.id===id&&Math.abs(o.segIdx-seg.segIdx)===1?o.hw-0.10:atA?o.hw+0.02:o.hw+0.14))return false;}return true;};
   for(const chain of chains){
    let run=[];const flush=()=>{if(!run.length)return;const tL=run.reduce((a,s)=>a+Math.hypot(s.in1[0]-s.in0[0],s.in1[1]-s.in0[1]),0),pS=run[0].in0,pE=run[run.length-1].in1;if(tL>=2.8||(tL>=0.8&&nearArcEnd(pS)&&nearArcEnd(pE))){stRuns.push(run);stEnds.push(pS,pE);}run=[];};
    for(const link of chain){
     const sL=Math.hypot(link.in1[0]-link.in0[0],link.in1[1]-link.in0[1]);if(sL<0.05)continue;const nSt=Math.max(1,Math.ceil(sL/0.45));let subS=null;
     const pushSpan=(tA,tB)=>{if(sL*(tB-tA)<0.05)return;const ch=Math.max(1,Math.ceil(sL*(tB-tA)/3.2));for(let c=0;c<ch;c++){const c0=tA+(tB-tA)*c/ch,c1=tA+(tB-tA)*(c+1)/ch;run.push({in0:lerp2(link.in0,link.in1,c0),out0:lerp2(link.out0,link.out1,c0),in1:lerp2(link.in0,link.in1,c1),out1:lerp2(link.out0,link.out1,c1)});}};
     for(let k=0;k<nSt;k++){const t0=k/nSt,t1=(k+1)/nSt,tm=(t0+t1)*0.5,iM=lerp2(link.in0,link.in1,tm),oM=lerp2(link.out0,link.out1,tm);if(isSV(link.seg,(iM[0]+oM[0])*0.5,(iM[1]+oM[1])*0.5)){if(subS===null)subS=t0;}else{if(subS!==null){pushSpan(subS,t0);subS=null;}flush();}}
     if(subS!==null)pushSpan(subS,1);
    }
    flush();
   }
  }
 }
 for(const run of stRuns){const t=tBatch(cBatches);for(let k=0;k<run.length;k++)emitCQ(t,run[k].in0,run[k].out0,run[k].in1,run[k].out1,k===0,k===run.length-1);}
 for(const br of curbBridges)if(nearArcEnd(br.inA,stEnds)&&nearArcEnd(br.inB,stEnds))emitCQ(tBatch(cBatches),br.inA,br.outA,br.inB,br.outB,false,false);
 for(const arc of candArcs){const hA=nearArcEnd(arc.ta,stEnds),hB=nearArcEnd(arc.tb,stEnds);if(!hA&&!hB)continue;const rO=Math.max(0.15,arc.R-0.16),t=tBatch(cBatches);for(let k=0;k<arc.steps;k++){const a0=arc.angA+arc.sweep*k/arc.steps,a1=arc.angA+arc.sweep*(k+1)/arc.steps,pt=(ang,r)=>[arc.ox+r*Math.cos(ang),arc.oz+r*Math.sin(ang)];emitCQ(t,pt(a0,arc.R),pt(a0,rO),pt(a1,arc.R),pt(a1,rO),k===0&&!hA,k===arc.steps-1&&!hB);}}
 cBatches.filter(b=>b.v.length>0).forEach((curbs,idx)=>engine.add(idx?'site-verge-campus-road-curbs-'+idx:'site-verge-campus-road-curbs',curbs,idMat,'#b0aea4',[21,0,0,0]));
 // Crosswalks
 const cwG=new Geo.Geometry();
 const emitStrip=(tgt,cx,cz,ux,uz,nx,nz,u0,u1,w0,w1,topO,skO)=>{const pt=(uO,wO,yO)=>[cx+ux*uO+nx*wO,yO,cz+uz*uO+nz*wO],aT=pt(u0,w0,topO),bT=pt(u0,w1,topO),cT=pt(u1,w1,topO),dT=pt(u1,w0,topO),aB=pt(u0,w0,skO),bB=pt(u0,w1,skO),cB=pt(u1,w1,skO),dB=pt(u1,w0,skO);addQuad(tgt,aT,bT,cT,dT);addQuad(tgt,aB,bB,bT,aT);addQuad(tgt,bB,cB,cT,bT);addQuad(tgt,cB,dB,dT,cT);addQuad(tgt,dB,aB,aT,dT);};
 for(const sp of CROSSWALK_SPECS){
  const f=spatial.featuresById.get(sp.id),pts=f?.geometry?.type==='LineString'?f.geometry.coordinates:null;if(!pts||sp.seg<0||sp.seg+1>=pts.length)continue;
  const a=pts[sp.seg],b=pts[sp.seg+1],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<4)continue;
  const ux=dx/len,uz=dz/len,nx=-uz,nz=ux,s=(sp.at==='end'?len:0)+sp.offset;if(s<1.5||s>len-1.5)continue;
  const cx=a[0]+ux*s,cz=a[1]+uz*s,w=f.properties.width||4.0,pitch=0.90,bars=w>=5.0?5:4,span=(bars-1)*pitch,hL=1.4,hB=0.22,sHW=Math.max(1.2,w*0.5-0.38);
  for(let k=0;k<bars;k++){const off=-span*0.5+k*pitch;emitStrip(cwG,cx,cz,ux,uz,nx,nz,-hL,hL,off-hB,off+hB,0.130,0.121);}
  if((sp.stop==='start'||sp.stop==='both')&&s>3.4)emitStrip(cwG,cx,cz,ux,uz,nx,nz,-hL-1.55,-hL-1.33,-sHW,sHW,0.130,0.121);
  if((sp.stop==='end'||sp.stop==='both')&&s<len-3.4)emitStrip(cwG,cx,cz,ux,uz,nx,nz,hL+1.33,hL+1.55,-sHW,sHW,0.130,0.121);
 }
 if(cwG.v.length)engine.add('site-verge-campus-crosswalks',cwG,idMat,'#dcdad0',[15,0,0,0]);
 // Road markings
 const yB=[new Geo.Geometry()],wB=[new Geo.Geometry()],juncNodes=[],cwGaps=new Map();
 for(const [pt,ids] of spatial.vehNodeRoads)if(ids.size>=2){const [x,z]=pt.split(',').map(Number);juncNodes.push([x,z,5.6]);}
 for(const [jx,jz] of JUNCTION_CENTRES)juncNodes.push([jx,jz,6.4]);
 for(const sp of CROSSWALK_SPECS){const f=spatial.featuresById.get(sp.id),pts=f?.geometry?.coordinates;if(!pts||sp.seg<0||sp.seg+1>=pts.length)continue;const a=pts[sp.seg],b=pts[sp.seg+1],s=(sp.at==='end'?Math.hypot(b[0]-a[0],b[1]-a[1]):0)+sp.offset,k=`${sp.id}:${sp.seg+1}`;if(!cwGaps.has(k))cwGaps.set(k,[]);cwGaps.get(k).push([s-3.8,s+3.8]);}
 const emitRS=(arr,ax,az,ux,uz,nx,nz,s0,s1,latO,hW,topO,skO)=>{
  const steps=Math.max(1,Math.ceil((s1-s0)/3.5));
  for(let k=0;k<steps;k++){
   const sa=s0+(s1-s0)*k/steps,sb=s0+(s1-s0)*(k+1)/steps;if(isCurbExcluded(spatial,excluded,ax+ux*(sa+sb)*0.5+nx*latO,az+uz*(sa+sb)*0.5+nz*latO))continue;
   const pt=(s,o,y)=>[ax+ux*s+nx*o,y,az+uz*s+nz*o],l0=latO-hW,r0=latO+hW,tgt=tBatch(arr),aT=pt(sa,l0,topO),bT=pt(sa,r0,topO),cT=pt(sb,r0,topO),dT=pt(sb,l0,topO),aB=pt(sa,l0,skO),bB=pt(sa,r0,skO),cB=pt(sb,r0,skO),dB=pt(sb,l0,skO);
   addQuad(tgt,aT,bT,cT,dT);addQuad(tgt,aB,bB,bT,aT);addQuad(tgt,cB,dB,dT,cT);
  }
 };
 for(const id of MARKING_ROADS){
  const f=spatial.featuresById.get(id);if(!f||f.geometry?.type!=='LineString')continue;
  const pts=f.geometry.coordinates,w=f.properties.width||4,hw=w/2,isP=PRIMARY_MARKING_SET.has(id);
  for(let i=1;i<pts.length;i++){
   const ax=pts[i-1][0],az=pts[i-1][1],bx=pts[i][0],bz=pts[i][1],dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz);if(len<4.5)continue;
   const ux=dx/len,uz=dz/len,nx=-uz,nz=ux,cGaps=[...(cwGaps.get(`${id}:${i}`)||[])];
   if(i===1)cGaps.push([0,3.8]);if(i===pts.length-1)cGaps.push([Math.max(0,len-3.8),len]);
   if(id===31&&Math.max(az,bz)>730){const sG=uz!==0?(731-az)/uz:0;if(uz<0)cGaps.push([0,Math.max(0,sG+4)]);else cGaps.push([Math.min(len,sG),len]);}
   for(const [gx,gz,gr] of juncNodes){const proj=(gx-ax)*ux+(gz-az)*uz,perp=Math.abs((gx-ax)*nx+(gz-az)*nz);if(perp<=gr+hw+0.6){const r=Math.sqrt(Math.max(0,(gr+1.2)**2-Math.max(0,perp-hw)**2));if(r>0)cGaps.push([proj-r,proj+r]);}}
   for(const other of spatial.vehSegs){
    if(other.id===id)continue;const steps=Math.max(2,Math.ceil(len/4));let hS=null;
    for(let k=0;k<=steps;k++){const s=len*k/steps;if(ptSegD(ax+ux*s,az+uz*s,other)<other.hw+2.4){if(hS===null)hS=s;}else if(hS!==null){cGaps.push([Math.max(0,hS-2),s+2]);hS=null;}}
    if(hS!==null)cGaps.push([Math.max(0,hS-2),len]);
   }
   if(isP&&w>=5.0){const cg=[...cGaps];if(id===36&&Math.max(az,bz)>195&&Math.min(az,bz)<248)cg.push([0,len]);for(const [sa,sb] of subtractIntervals(len,cg,1.4))for(let pos=sa+0.4;pos+2.0<=sb-0.4;pos+=4.6)emitRS(yB,ax,az,ux,uz,nx,nz,pos,pos+2.0,0,0.06,0.129,0.121);}
   const eIn=isP?0.24:0.20,eHW=isP?0.045:0.04;for(const side of [-1,1])for(const [sa,sb] of subtractIntervals(len,cGaps,1.4))emitRS(wB,ax,az,ux,uz,nx,nz,sa,sb,side*(hw-eIn),eHW,0.1285,0.121);
  }
 }
 yB.filter(b=>b.v.length>0).forEach((g,idx)=>engine.add(idx?'site-verge-campus-road-markings-yellow-'+idx:'site-verge-campus-road-markings-yellow',g,idMat,'#cca74e',[15,0,0,0]));
 wB.filter(b=>b.v.length>0).forEach((g,idx)=>engine.add(idx?'site-verge-campus-road-markings-white-'+idx:'site-verge-campus-road-markings-white',g,idMat,'#cccac0',[15,0,0,0]));
 // Restored groves
 if(Y.Trees46?.geometry){
  const READY=!!Y.CampusTerrain?.ready,cache={},extra=[[890801,3,0,443.5,117.5,11.4,1.2],[890802,3,2,424.0,112.0,12.1,2.5],[890803,3,4,444.5,124.5,10.6,0.7],[890804,3,1,440.5,104.5,11.4,4.1],[890805,3,3,440.0,162.5,12.2,3.1],[890806,3,5,444.5,147.5,11.2,5.2],[890807,3,0,421.5,163.5,10.8,1.9],[890808,3,2,448.0,168.0,11.8,0.4],[890809,3,4,462.0,104.0,12.4,2.8],[890810,3,1,464.5,158.0,11.9,4.7],[890811,3,3,414.5,104.0,11.2,3.6],[890812,3,5,415.0,175.5,12.0,5.5],[890813,3,2,443.5,155.5,11.8,2.1],[890814,3,1,463.0,118.0,11.5,3.8],[890821,2,0,-142.0,26.0,11.2,0.9],[890822,2,2,-143.5,58.0,11.8,2.7],[890823,2,4,-98.0,18.0,11.5,4.2],[890824,2,1,-99.0,55.0,12.1,1.6],[890825,3,3,-345.0,-122.0,11.4,3.4],[890826,3,5,-342.0,-168.0,11.9,5.1]].filter(c=>!spatial||isCandidateClear(spatial,c[3],c[4],3.8,2.2,c[4]));
  for(const [id,tIdx,variant,x,z,h,rot] of [...RESTORED_GROVES,...extra]){
   const type=groveSpeciesType(id,tIdx,x,z),key='veg46-'+type+'-'+variant,bundle=cache[key]||(cache[key]=Y.Trees46.geometry(type,variant)),y=READY?Y.CampusTerrain.height(x,z):0,c=Math.cos(rot)*h,sn=Math.sin(rot)*h,m=[c,0,-sn,0,0,h,0,0,sn,0,c,0,x,y,z,1],eg=type==='pine'||type==='cypress',zf=eg?null:campusDeciduousForm(id,x,z),pal=zf===8?GROVE_GINKGO_PAL:zf===11?GROVE_LOCUST_PAL:GROVE_PALETTE[type],fM=eg?46:45;
   engine.add(key+'-wood',bundle.wood,m,type==='pine'?'#766b59':'#766f60',[6,id,0,0]);engine.add(key+'-shade',bundle.shade,m,pal[0],[fM,id,1,0]);engine.add(key+'-light',bundle.light,m,pal[1+(id%2)],[fM,id,1,0]);
  }
 }
}
Y.CampusRoadVegetationPolish={emit,fitTreeRows,describeTree,buildStepsForTerrain,campusDeciduousForm};
})();
})(YY);
