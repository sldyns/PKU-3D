'use strict';
const {bounds,clip:clipByPlane,emit,pavingFaces,corridor}=require('./red-lake-guides.cjs').surfaceGeometry;
const {onFinishedPaving,porchApproachGuide,clipPoly,eachTri}=require('./teaching-health-guides.cjs');
const near=(a,b,e=.002)=>Math.abs(a-b)<e;
const diningEntranceWalk=(()=>{
 const sites=[{id:133,centre:[168.451,458.596],out:[-.046681,-.998910],half:2.10,depth:15.8,landStart:12.3},{id:180,centre:[-160.237395,610.337065],out:[.998535,-.054115],half:1.799,depth:9.2,landStart:7.35},{id:181,centre:[-191.668,585.084],out:[.028494,.999594],half:20.45,depth:13.0,landStart:.12}];
 const point=(s,side,depth)=>{const [x,z]=s.centre,[dx,dz]=s.out;return [x+side*dz+depth*dx,z-side*dx+depth*dz];};
 const rampRing=[[-2.10,.12],[2.10,.12],[2.10,7.85],[9.35,7.85],[9.36,-2.55],[13.43,-2.55],[13.43,-.80],[11.04,-.80],[11.04,10.10],[9.35,10.14],[9.35,11.77],[13.48,11.79],[13.48,13.75],[2.10,13.78],[2.10,15.8],[-2.10,15.8],[-2.10,13.75],[-18.06,13.75],[-18.06,.12],[-2.10,.12]];
 const finishedDoorLandings=new Map(),xuewuApron='035-east-main-035-entrance-box',xuewuSill='035-east-main-035-entrance-035-threshold-box',xueyiPortal='053-face-2-053-south-glazed-portal-box';
 const land='campus-land-pond-ground-cut-2',songlinPath='footpaths-pond-ground-cut-6',eastGallery={centre:[-163.843613,548.732406],out:[.999593973,-.028493671],half:26.55,depth:8.35},eastParts='v30-jiayuan181-east223-';
 const rampFaces=['v37-nong-ramp-upper-landing','v37-nong-ramp-bottom-landing','nong37-side-ramp','nong37-ramp-road-connection','nong37-apron-road-connection'];
 const floors=new Map([['v37-nong-forecourt-apron',133],['v37-nong-forecourt-step',133],['v37-nong-forecourt-platform',133],['v30-jiayuan181-south223-floor',181],['site-walk-jiayuan181-forecourt',181],['054-entry-steps-box',180],['054-forecourt-paving-box',180],...rampFaces.map(k=>[k,133])]);
 const walls=new Map([['054-front-glazing-box',180],['nong37-grounded-column',133],['v37-nong-ramp-post',133],['v37-nong-ramp-corner-post',133],['v30-jiayuan181-south223-box',181]]);
 const tongRamp='059-steps-and-left-ramp-059-left-ramp-surface',tongSteps='059-steps-and-left-ramp-box',tongPorch='059-silver-glass-vestibule-box';
 const clip=(poly,site,first,left=-site.half,right=site.half,far=site.depth)=>{const [dx,dz]=site.out,[x,z]=site.centre,side=p=>(p[0]-x)*dz-(p[2]-z)*dx,depth=p=>(p[0]-x)*dx+(p[2]-z)*dz;for(const [d,lim,sgn] of [[side,left,1],[side,right,-1],[depth,first,1],[depth,far,-1]]){poly=clipPoly(poly,p=>(d(p)-lim)*sgn);if(poly.length<3)return [];}return poly;};
 const areas=()=>sites.map(s=>s.id===133?{pickId:s.id,ring:rampRing.map(([u,d])=>point(s,u,d))}:{pickId:s.id,ring:[point(s,-s.half,.12),point(s,s.half,.12),point(s,s.half,s.depth),point(s,-s.half,s.depth),point(s,-s.half,.12)]}).concat([...finishedDoorLandings.values()],{pickId:181,ring:[[-1,.10],[1,.10],[1,eastGallery.depth],[-1,eastGallery.depth],[-1,.10]].map(([side,d])=>point(eastGallery,side*eastGallery.half,d))});
 function collectDoorLanding(key,geometry,rows,Y,floor,wall){
  const owner=key===xueyiPortal?179:128,v=geometry().v;
  for(let i=0;i<rows.length;i+=28){
   const m=rows.subarray(i,i+28);if(m[21]!==owner)continue;
   const w=Math.hypot(m[0],m[2]),d=Math.hypot(m[8],m[10]),jamb=key===xueyiPortal&&near(d,.11)&&(near(w,.065)||near(w,.062)),landing=key===xuewuSill||key===xuewuApron&&near(d,2.20)||key===xueyiPortal&&near(w,7.53)&&near(d,1.79);
   if(!landing&&!jamb)continue;
   if(landing&&key!==xuewuApron){const front=key===xuewuSill?.5+.55/d:.5;finishedDoorLandings.set(owner,{pickId:owner,ring:[[-.5,-.5],[.5,-.5],[.5,front],[-.5,front],[-.5,-.5]].map(([x,z])=>[m[12]+x*m[0]+z*m[8],m[14]+x*m[2]+z*m[10]])});}
   eachTri(m,v,Y,(tri,n,len)=>{if(landing&&n[1]>.999*len)floor(owner,tri);if(jamb&&Math.abs(n[1])<.01*len)wall(owner,tri);});
  }
 }
 function collectEastGallery(key,geometry,rows,Y,floor,wall){
  const soil=key===land,box=key===eastParts+'box',v=geometry().v,datum=Y.CampusTerrain.objectHeight(181,...eastGallery.centre);
  for(let i=0;i<rows.length;i+=28){
   const m=rows.subarray(i,i+16);if(!soil&&rows[i+21]!==181)continue;
   const w=Math.hypot(m[0],m[2]),d=Math.hypot(m[8],m[10]),slab=box&&rows[i+20]===24&&d>53&&w>4&&m[13]<datum+.12,sill=box&&rows[i+20]===24&&near(w,.243)&&near(d,12.476);
   if(box&&m[13]-.5*m[5]>datum+2.15)continue;
   for(let j=0;j<v.length;j+=24){
    if(soil&&(Math.max(v[j],v[j+8],v[j+16])<-165||Math.min(v[j],v[j+8],v[j+16])>-154||Math.max(v[j+2],v[j+10],v[j+18])<521||Math.min(v[j+2],v[j+10],v[j+18])>576))continue;
    const tri=[0,8,16].map(k=>Y.M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));
    if(!soil&&!slab&&!sill){if(tri.some(p=>p[1]<datum+2.15))wall(181,tri);continue;}
    const n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0]));if(n[1]<=.8*Math.hypot(...n))continue;if(!soil){floor(181,tri);continue;}
    const poly=clip(tri,eastGallery,4.30,-eastGallery.half-.02,eastGallery.half+.02,eastGallery.depth+.02);for(let k=2;k<poly.length;k++)floor(181,[poly[0],poly[k-1],poly[k]]);
   }
  }
 }
 return {
  areas,
  collect(key,geometry,rows,Y,floor,wall,paving){
   if(key===land||key.startsWith(eastParts))collectEastGallery(key,geometry,rows,Y,floor,wall);
   if(key===xuewuSill||key===xuewuApron||key===xueyiPortal){collectDoorLanding(key,geometry,rows,Y,floor,wall);return;}
   if(key===tongRamp||key===tongSteps||key===tongPorch){
    const v=geometry().v;let faces=0;
    for(let i=0;i<rows.length;i+=28){if(rows[i+21]!==191||rows[i+20]!==24)continue;if(key!==tongRamp){const [w,d]=key===tongSteps?[4.92,.34]:[5.70,2.16];if(!near(Math.hypot(rows[i],rows[i+2]),w)||!near(Math.hypot(rows[i+8],rows[i+10]),d))continue;}eachTri(rows.subarray(i,i+16),v,Y,(tri,n,len)=>{if((key===tongRamp?-n[1]:n[1])<=.98*len)return;if(key===tongRamp)tri.reverse();paving(tri);faces++;});}
    if(faces!==(key===tongSteps?8:2))throw Error('Unexpected Tongyuan entrance floor triangles for '+key);return;
   }
   const publicPath=key===songlinPath,owner=publicPath?180:floors.get(key)||walls.get(key);if(key!==land&&!owner)return;const v=geometry().v;
   for(const site of sites){
    if(owner&&owner!==site.id)continue;
    const corners=areas().find(a=>a.pickId===site.id).ring,left=Math.min(...corners.map(p=>p[0]))-.35,right=Math.max(...corners.map(p=>p[0]))+.35,top=Math.min(...corners.map(p=>p[1]))-.35,bottom=Math.max(...corners.map(p=>p[1]))+.35,ground=Y.CampusTerrain.objectHeight(site.id,...site.centre),isWall=walls.has(key);
    for(let i=0;i<rows.length;i+=28){
     if(owner&&!publicPath&&rows[i+21]!==owner)continue;if(key==='054-front-glazing-box'&&rows[i+20]!==5)continue;
     const m=rows.subarray(i,i+16),stairSide=key==='054-entry-steps-box'&&Math.abs(Math.hypot(m[0],m[2])-3.597)>.01;
     for(let j=0;j<v.length;j+=24){
      if((key===land||publicPath)&&(Math.max(v[j],v[j+8],v[j+16])<left||Math.min(v[j],v[j+8],v[j+16])>right||Math.max(v[j+2],v[j+10],v[j+18])<top||Math.min(v[j+2],v[j+10],v[j+18])>bottom))continue;
      const tri=[0,8,16].map(k=>Y.M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));if(tri.every(p=>p[0]<left)||tri.every(p=>p[0]>right)||tri.every(p=>p[2]<top)||tri.every(p=>p[2]>bottom))continue;
      if(isWall||stairSide){if(!tri.every(p=>p[1]>ground+3))wall(site.id,tri);continue;}
      const n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0])),sheet=rampFaces.includes(key)&&key.startsWith('nong37-');if((sheet?Math.abs(n[1]):n[1])<=.8*Math.hypot(...n))continue;if(sheet&&n[1]<0)tri.reverse();
      const polys=rampFaces.includes(key)?[tri]:[clip(tri,site,key===land?site.landStart:.12,-site.half,site.half,site.depth+(key===land&&site.id===181?.02:0))];
      if(!rampFaces.includes(key)&&site.id===133&&key!==land)polys.push(clip(tri,site,7.85,site.half,11.08,13.78),clip(tri,site,3.60,-18.10,-site.half,13.78));
      for(const poly of polys)for(let k=2;k<poly.length;k++)floor(site.id,[poly[0],poly[k-1],poly[k]]);
     }
    }
   }
  },
  songlinGuide(graph,walkways,gradedRoute){
   const guides={};
   for(const edge of graph.edges){
    if(edge.source!=='way/1101754973')continue;const raw=gradedRoute(edge.id),xyz=[];for(let i=0;i<raw.length;i+=8)xyz.push([raw[i],raw[i+1],raw[i+2]]);
    const tops=walkways.courts.get(180);if(!tops?.length)throw Error('Missing Songlin east entrance floor');
    const faces=pavingFaces({points:walkways.points,paving:tops},bounds(xyz)).filter(f=>f.tri.every(p=>Math.abs(p[1]-f.tri[0][1])<1e-6));if(!faces.length)continue;
    faces.sort((a,b)=>b.tri[0][1]-a.tri[0][1]);const pathH=p=>p[1]-.20;
    guides[edge.id]=onFinishedPaving(xyz,faces,(out,poly,height)=>{const d=p=>height(p)-pathH(p);emit(out,clipByPlane(poly,d),height);if(poly.some(p=>d(p)<0))emit(out,clipByPlane(poly,p=>-d(p)),pathH);});
   }
   return guides;
  }
 };
})();
const diningFocusNongyuanWalk=(()=>{
 const owner=133,prefix='nongyuan133-focus-',floors=new Set(['nongyuan133-loading-paving','nongyuan133-loading-deck','nongyuan133-south-court-paving','nongyuan133-south-steps','v37-nong37-north-stair-tread',prefix+'escalator-landings','v37-nong-north-balcony-landing','v37-nong-north-balcony']);
 const barrierKeys=new Set(['nongyuan133-loading-walls','nongyuan133-loading-glass','nongyuan133-loading-guards','nongyuan133-south-guards','nongyuan133-south-column','nongyuan133-south-glass','nongyuan133-south-gallery-glass','nongyuan133-south-masonry','nong37-enclosed-glass','nong37-grounded-column',prefix+'upper-glass-0',prefix+'upper-glass-1',prefix+'cafe-returns',prefix+'east-end-wall',prefix+'gallery-rails','nong37-north-stair-solid-cheek--1','v37-nong37-north-stair-rail-post',prefix+'escalator-landing-rail','v37-nong-north-solid-balustrade175','v37-nong-balcony-handrail','v37-nong-balcony-post']);
 const cafeColumn=(row,Y)=>{const center=Y.CAMPUS.features.find(f=>f.properties.pickId===owner).properties.centre,dx=row[12]-center[0],dz=row[14]-center[1],co=Math.cos(.0467),si=Math.sin(.0467),x=dx*co-dz*si,z=dx*si+dz*co;return Math.abs(z+46.48)<.01&&(Math.abs(x-11)<.01||Math.abs(x-20)<.01);};
 return {collect(key,geometry,rows,Y,floor,wall,paving){const standing=floors.has(key);if(!standing&&!barrierKeys.has(key))return;const v=geometry().v;for(let offset=0;offset<rows.length;offset+=28){if(rows[offset+21]!==owner)continue;const row=rows.subarray(offset,offset+28);if(key==='nong37-grounded-column'&&!cafeColumn(row,Y))continue;eachTri(row,v,Y,(tri,n,len)=>{if(standing){const apron=key==='nongyuan133-south-court-paving'||key==='nongyuan133-loading-paving';if(n[1]>(apron?.95:.999)*len){floor(owner,tri);if(apron)paving?.(tri);}}else if(Math.abs(n[1])<.8*len)wall(owner,tri);});}}};
})();
const diningNorthWalk=(()=>{
 const changchun='854-detail-box',north='062-face-north-062-north-vestibule-',east='062-face-east-062-east-vestibule-',trim=north+'062-north-entry-trim-box',sidePaving='yannan196-focus-north-side-paving',sideRail='yannan196-focus-north-side-handrail',yannan=new Map();
 for(const [prefix,width,depth,first,count] of [[north,6.05,2.65,12,4],[east,10.50,1.90,20,5]]){const box=prefix+'box';yannan.set(box,{box,width,depth});for(let n=first;n<first+count;n++)yannan.set(prefix+'062-clear-pane-'+n,{pane:true});}
 return {
  collect(key,geometry,rows,Y,floor,wall,paving){
   const vestibule=yannan.get(key);if(key!==changchun&&key!==trim&&!vestibule&&key!==sidePaving&&key!==sideRail)return;
   const v=geometry().v,id=key===changchun?854:196;
   for(let i=0;i<rows.length;i+=28){
    if(rows[i+21]!==id)continue;const m=rows.subarray(i,i+16),mat=rows[i+20],w=Math.hypot(m[0],m[2]),d=Math.hypot(m[8],m[10]);
    const eastFloor=key===changchun&&mat===24&&(near(w,4.35)&&near(d,.62)||near(w,28.10)&&near(d,2.20)),tread=key===vestibule?.box&&mat===21&&near(w,vestibule.width+.46)&&near(d,.35),apron=key===vestibule?.box&&mat===21&&near(w,vestibule.width+.44)&&near(d,vestibule.depth+.28),jamb=key===vestibule?.box&&mat===24&&near(w,.24)&&near(d,.22),mullion=key===trim&&mat===24&&near(w,.25)&&near(d,.26),barrier=jamb||mullion||vestibule?.pane||key===sideRail;
    if(!eastFloor&&!tread&&!apron&&!barrier&&key!==sidePaving)continue;const draw=p=>Y.M.apply(m,[...p,1]).slice(0,3);
    for(let j=0;j<v.length;j+=24){
     const local=[0,8,16].map(k=>[v[j+k],v[j+k+1],v[j+k+2]]),tri=local.map(draw),n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0])),len=Math.hypot(...n);
     if(barrier){if(Math.abs(n[1])<(key===sideRail?.5:.15)*len)wall(id,tri);continue;}if(n[1]<.98*len)continue;if(!apron){paving(tri);continue;}
     const front=p=>p[2]*d-(vestibule.depth/2-.055),back=clipPoly(local,p=>-front(p)),strips=[clipPoly(local,front)];
     if(back.length)strips.push(clipPoly(back,p=>p[0]*w-(vestibule.width/2-.055)),clipPoly(back,p=>-p[0]*w-(vestibule.width/2+.055)));
     for(const strip of strips)for(let k=2;k<strip.length;k++)paving([strip[0],strip[k-1],strip[k]].map(draw));
    }
   }
  },
  guides(Y,graph,walkways){
   const guides={};
   for(const edge of Y.WalkNetwork.walkingGraph(graph).edges){
    const terrace=Y.JiayuanNorthTerrace?.walkWays.has(edge.source),xueyi=Y.WalkNetwork.xueyiLandings?.has(edge.source),yiyuan=edge.source===Y.YiyuanEntrance?.source;if(!terrace&&!xueyi&&!yiyuan&&edge.source!=='way/1192032389')continue;
    const verts=Y.CampusTerrain.warp('route-'+edge.id,Y.Geo.ribbon(edge.points,terrace||yiyuan?.86:1.42,.32)).v,xyz=[];for(let i=0;i<verts.length;i+=8)xyz.push([verts[i],verts[i+1],verts[i+2]]);
    const area=bounds(xyz),faces=pavingFaces(walkways,area);if(xueyi&&walkways.courts.has(179))faces.push(...pavingFaces({points:walkways.points,paving:walkways.courts.get(179)},area));
    const lift=({tri})=>tri.reduce((tot,[x,y,z])=>tot+y-Y.CampusTerrain.height(x,z),0);guides[edge.id]=onFinishedPaving(xyz,faces.sort((a,b)=>lift(b)-lift(a)));
   }
   return guides;
  }
 };
})();
const yannanHouseSteps=(()=>{
 const gate={owner:5,x:-60.216381,back:470.798,nose:471.31,toe:472.06,upperHalf:1.008,lowerHalf:1.145,lower:.073,upper:.155,step:'v30-clipped-5-villa-pair-857-#b3b4a9|10|0',sill:'v30-queue005-57-original-threshold',piers:'v30-yannan57-pier254'};
 const porch60={stone:'v30-clipped-260-villa-#bcbeba|10|0',owner:260,x:-80.266502,z:389.681,r:.0006574,half:1.09418,upper:5.66,middle:6.13,toe:6.55};
 const point60=(u,v)=>{const c=Math.cos(porch60.r),s=Math.sin(porch60.r);return [porch60.x+u*c+v*s,porch60.z-u*s+v*c];};
 const area60=()=>{const h=porch60.half-.004;return {pickId:260,ring:[[-h,porch60.toe-.003],[h,porch60.toe-.003],[h,4.88],[3.95,4.88],[3.95,3.05],[-h,3.05],[-h,porch60.toe-.003]].map(([u,v])=>point60(u,v))};};
 const existingUpper60=m=>m[21]===260&&m[20]===10&&Math.abs(m[23]-.05)<.001&&Math.abs(m[0]-2.18836)<.001,landings=new Map();
 const floorParts=new Map([['v30-yannan258-porch-approach-step',258],['v30-yannan258-porch-floor',258],['yannan259-entry-step',259],['yannan259-door-threshold',259]]);
 const wallParts=new Map([...['porch-stone-base','porch-base-cap','porch-brick-pier','door-reveal','leaf-glass','leaf-stile','lower-panel'].map(p=>['v30-yannan258-'+p,258]),...['door-leaf','door-jamb','door-glass','door-panel','porch-pier'].map(p=>['yannan259-'+p,259])]);
 function fitStairs60(geometry,rows,Y){
  if(rows.length!==28||rows[21]!==260)return null;const old=geometry();for(let i=0;i<old.v.length;i+=8){const x=old.v[i],y=old.v[i+1],z=old.v[i+2];if(x<-78.22||x>-76.00||y<-.001||y>.246||z<394.75||z>395.78)throw Error('No.60 clipped stone registration changed');}
  const g=new Y.Geo.Geometry(),t=Y.CampusTerrain,base=t.objectHeight(260,porch60.x,porch60.z),bed=Math.min(...[-1,1].flatMap(side=>[porch60.upper,porch60.toe].map(v=>t.ground(...point60(side*porch60.half,v))-base)))-.01,unit=Y.Geo.box().v;
  for(const [back,front,rise] of [[porch60.upper,porch60.middle,.215],[porch60.middle,porch60.toe,.111]])for(let i=0;i<unit.length;i+=8){const [x,z]=point60(2*porch60.half*unit[i],back+(front-back)*(unit[i+2]+.5)),c=Math.cos(porch60.r),s=Math.sin(porch60.r);g.vertex([x,bed+(rise-bed)*(unit[i+1]+.5),z],[unit[i+3]*c+unit[i+5]*s,unit[i+4],-unit[i+3]*s+unit[i+5]*c],unit.slice(i+6,i+8));}
  return {...old,v:Float32Array.from(g.v)};
 }
 function collect60(key,geometry,rows,Y,floor,wall,paving){
  const porchWall=['wangli60-east-infill','wangli60-glass','wangli60-west-return'].includes(key);if(key!==porch60.stone&&key!=='v30-box'&&!porchWall)return;let v;
  for(let i=0;i<rows.length;i+=28){
   const m=rows.subarray(i,i+28);if(m[21]!==260)continue;
   if(m[20]===10&&Math.abs(m[0]-10.77766)<.001&&Math.abs(m[5]-.320071)<.001){const top=m[13]+m[5]/2,emitPatch=(l,r,b,f)=>{const pts=[[l,b],[l,f],[r,f],[r,b]].map(([u,v])=>{const [x,z]=point60(u,v);return [x,top,z];});for(const tri of [[pts[0],pts[1],pts[2]],[pts[0],pts[2],pts[3]]]){floor(260,tri);paving(tri);}};emitPatch(-porch60.half,porch60.half,3.05,Math.hypot(m[8],m[10])/2);emitPatch(porch60.half,3.955,3.05,4.885);landings.set(260,area60());continue;}
   const isFloor=key===porch60.stone||existingUpper60(m)||m[20]===10&&Math.abs(m[0]-1.422432)<.001&&Math.abs(m[14]-392.867)<.005;
   const isWall=porchWall||key==='v30-box'&&(m[20]===18&&(near(m[5],2.609)&&m[14]>394.7&&m[14]<394.9||near(m[0],10.504)&&near(m[14],388.565)||Math.abs(m[14]-392.78)<.03&&m[5]>1.4)||m[20]===20&&near(m[5],1.774,.003)&&near(m[14],392.867,.004));
   if(isFloor||isWall){v??=geometry().v;eachTri(m,v,Y,(tri,n,len)=>{if(isFloor&&n[1]>.999*len){floor(260,tri);paving(tri);}else if(isWall&&Math.abs(n[1])<.01*len)wall(260,tri);});}
  }
 }
 function collect53(key,geometry,rows,Y,floor,wall,paving){
  if(key!=='v30-box')return;let v;
  for(let i=0;i<rows.length;i+=28){
   const m=rows.subarray(i,i+28);if(m[21]!==263||m[12]<-40||m[12]>-34||m[14]<334.4||m[14]>337.5)continue;
   const w=Math.hypot(m[0],m[2]),d=Math.hypot(m[8],m[10]),landing=m[20]===10&&near(w,4.65)&&near(d,2.187),tread=m[20]===10&&near(w,3.85)&&near(d,.31),sill=m[20]===10&&near(w,1.60)&&near(m[5],.16),pier=m[20]===18&&near(w,.42)&&near(m[5],2.76),door=m[20]===20&&near(m[5],2.42)&&near(d,.09);
   if(!landing&&!tread&&!sill&&!pier&&!door)continue;
   if(landing)landings.set(263,{pickId:263,ring:[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5],[-.5,-.5]].map(([x,z])=>[m[12]+x*m[0]+z*m[8],m[14]+x*m[2]+z*m[10]])});
   v??=geometry().v;eachTri(m,v,Y,(tri,n,len)=>{if((pier||door)&&Math.abs(n[1])<.01*len)wall(263,tri);if((landing||tread||sill)&&n[1]>.999*len){floor(263,tri);paving(tri);}});
  }
 }
 return {
  fitRows(key,rows){if(key!=='v30-box')return false;for(let i=0;i<rows.length;i+=28){const m=rows.subarray(i,i+28);if(!existingUpper60(m))continue;const z=porch60.upper-Math.hypot(m[8],m[10])/2;[m[12],m[14]]=point60(0,z);const top=m[13]+m[5]/2,bed=-.012;m[5]=top-bed;m[13]=(bed+top)/2;return true;}return false;},
  fitGeometry(key,geometry,rows,Y){
   if(key===porch60.stone)return fitStairs60(geometry,rows,Y);if(key!==gate.step||rows.length!==28||rows[21]!==gate.owner)return null;
   const old=geometry();for(let i=0;i<old.v.length;i+=8){const x=old.v[i],y=old.v[i+1],z=old.v[i+2];if(Math.abs(x-gate.x)>1.42||y<-.001||y>.157||z<470.79||z>471.80)throw Error('No.57 approach stone registration changed');}
   const t=Y.CampusTerrain,g=new Y.Geo.Geometry(),unit=Y.Geo.box().v,base=t.objectHeight(gate.owner,gate.x,gate.toe),bed=Math.min(...[-gate.lowerHalf,gate.lowerHalf].flatMap(u=>[gate.back,gate.toe].map(z=>t.ground(gate.x+u,z)-base)))-.008;
   const layer=(half,front,bottom,top,hidden)=>{for(let i=0;i<unit.length;i+=8)if(unit[i+4]!==hidden)g.vertex([gate.x+2*half*unit[i],bottom+(unit[i+1]+.5)*(top-bottom),gate.back+(unit[i+2]+.5)*(front-gate.back)],unit.slice(i+3,i+6),unit.slice(i+6,i+8));};
   layer(gate.lowerHalf,gate.toe,bed,gate.lower,1);layer(gate.upperHalf,gate.nose,gate.lower,gate.upper,-1);
   const cap=(l,r,b,f)=>g.quad([gate.x+l,gate.lower,b],[gate.x+l,gate.lower,f],[gate.x+r,gate.lower,f],[gate.x+r,gate.lower,b]);
   cap(-gate.lowerHalf,gate.lowerHalf,gate.nose,gate.toe);cap(-gate.lowerHalf,-gate.upperHalf,gate.back,gate.nose);cap(gate.upperHalf,gate.lowerHalf,gate.back,gate.nose);
   return {...old,v:Float32Array.from(g.v)};
  },
  collect(key,geometry,rows,Y,floor,wall,paving){const isFloor=floorParts.has(key),owner=isFloor?floorParts.get(key):wallParts.get(key);if(!owner)return;const v=geometry().v;for(let i=0;i<rows.length;i+=28){const m=rows.subarray(i,i+28);if(m[21]!==owner)continue;if(key==='v30-yannan258-porch-floor'||key==='yannan259-entry-step'&&near(m[5],.36))landings.set(owner,{pickId:owner,ring:[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5],[-.5,-.5]].map(([x,z])=>[m[12]+x*m[0]+z*m[8],m[14]+x*m[2]+z*m[10]])});eachTri(m,v,Y,(tri,n,len)=>{if(isFloor&&n[1]>.999*len){floor(owner,tri);paving(tri);}else if(!isFloor&&Math.abs(n[1])<.01*len)wall(owner,tri);});}},
  collectGardenEntries(key,geometry,rows,Y,floor,wall,paving){
   collect53(key,geometry,rows,Y,floor,wall,paving);collect60(key,geometry,rows,Y,floor,wall,paving);
   const isFloor=key===gate.step||key===gate.sill,owner=gate.owner;if(!isFloor&&key!==gate.piers&&key!=='v30-box')return;let v;
   for(let i=0;i<rows.length;i+=28){
    const m=rows.subarray(i,i+28);if(m[21]!==owner||key==='v30-box'&&!(m[21]===gate.owner&&Math.abs(m[14]-470.5)<=.20&&Math.abs(m[12]-gate.x)<=1.06&&(m[20]===20&&Math.abs(m[5]-2.63)<.001||m[20]===18&&Math.abs(m[5]-3.2)<.001)))continue;
    v??=geometry().v;if(key===gate.sill){const half=gate.upperHalf-.012,back=m[14]-m[10]/2+.003,front=gate.toe-.003;landings.set(owner,{pickId:owner,ring:[[-half,back],[half,back],[half,front],[-half,front],[-half,back]].map(([u,z])=>[gate.x+u,z])});}
    for(let j=0;j<v.length;j+=24){if(key===gate.piers&&j>=11*6*2*24)break;const tri=[0,8,16].map(k=>Y.M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3)),n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0])),len=Math.hypot(...n);if(isFloor&&n[1]>.999*len){floor(owner,tri);paving(tri);}else if(!isFloor&&Math.abs(n[1])<.01*len)wall(owner,tri);}
   }
  },
  areas:()=>Array.from(landings.values())
 };
})();
const newSunStairGuide=(()=>{
 function treadFaces(Y,box,datum,south){const treads={points:[],paving:[]};for(const quad of Y.NewSunNorthCourt.guideFaces(south)){const start=treads.points.length/3;for(const [u,h,v] of quad){const [x,z]=Y.StudentCenterSouth46.world([u,v]);treads.points.push(Math.fround(x),Math.fround(h+datum),Math.fround(z));}treads.paving.push(start,start+1,start+2,start,start+2,start+3);}return pavingFaces(treads,box);}
 function fn(Y,graph,walkways){
  const court=Y.NewSunNorthCourt,edge=graph.edges.find(e=>e.source===court.stairWay);if(!edge)return {};
  const line=court.passage(edge.source,edge.points),strip=corridor(Y,line,.86),xyz=[],terrain=Y.CampusTerrain;for(let i=0;i<strip.v.length;i+=8)xyz.push([strip.v[i],terrain.height(strip.v[i],strip.v[i+2])+.20,strip.v[i+2]]);
  const box=bounds(xyz),tops=walkways.courts.get(195);if(!tops?.length)throw Error('Missing New Sun stone stair surfaces');
  const ceiling=terrain.objectHeight(195,...line[0])+court.top+.01,faces=pavingFaces({points:walkways.points,paving:tops},box).filter(f=>f.tri.every(p=>p[1]<=ceiling)),mean=f=>f.tri.reduce((v,p)=>v+p[1],0)/3;faces.sort((a,b)=>mean(b)-mean(a));
  return {[edge.id]:onFinishedPaving(xyz,[...treadFaces(Y,box,terrain.objectHeight(195,...line[0]),false),...faces,...pavingFaces(walkways,box)])};
 }
 fn.treadFaces=treadFaces;return fn;
})();
function newSunSouthGuides(Y,graph,walkways){
 const upperWays=new Set(['way/1100981979','way/1119535553']),lowerWay='way/1119535554',stairWay='way/1157605809',streetWay='way/1159305417';
 const site=Y.StudentCenterSouth46,stairs=Y.StudentCenter195SideStairs,terrain=Y.CampusTerrain,tops=walkways.courts.get(195);if(!tops?.length)throw Error('Missing New Sun courtyard floors');
 const datum=terrain.objectHeight(195,...site.world([0,0])),routes={};
 for(const edge of Y.WalkNetwork.walkingGraph(graph).edges){
  const way=edge.source,upper=upperWays.has(way)||way===streetWay;if(!upper&&way!==lowerWay&&way!==stairWay)continue;
  if(way===streetWay&&edge.points.every(p=>site.local(p)[0]>Y.NewSunBridge.front))continue;
  const strip=corridor(Y,edge.points,way===stairWay?.86:1.8),xyz=[];for(let i=0;i<strip.v.length;i+=8)xyz.push([strip.v[i],terrain.height(strip.v[i],strip.v[i+2])+.12+.20,strip.v[i+2]]);
  const box=bounds(xyz),ceiling=datum+(upper?site.heights.entrance:stairs.top)+.01,faces=pavingFaces({points:walkways.points,paving:tops},box).filter(f=>f.tri.every(p=>p[1]<=ceiling)),mean=f=>(f.tri[0][1]+f.tri[1][1]+f.tri[2][1])/3;faces.sort((a,b)=>mean(b)-mean(a));
  routes[edge.id]=onFinishedPaving(xyz,[...(way===stairWay?newSunStairGuide.treadFaces(Y,box,datum,true):[]),...faces,...pavingFaces(walkways,box)]);
 }
 return routes;
}
function centennialPlazaGuides(Y,graph,walkways,gradedRoute){
 const plazaEdges=new Set([997,998,999,1000,1372,1373,1374,1377,1379,1480,1481,1482,1490,1491]),terrain=Y.CampusTerrain,routes={},plaza=Y.CentennialPorch.plaza;
 const rim=plaza.boundary.map(p=>{const [x,z]=Y.AlumniSpring.world(...p);return [Math.fround(x),0,Math.fround(z)];}),stones=[];
 for(let i=2;i<rim.length;i++){const tri=[rim[0],rim[i-1],rim[i]];stones.push({tri,box:bounds(tri),height:p=>terrain.height(p[0],p[2])+plaza.height,lift:plaza.height});}
 for(const edge of graph.edges){
  const stair=edge.source==='way/1157605811',passage=Y.CentennialPorch.passage?.(edge.source,edge.points);if(!stair&&!plazaEdges.has(edge.id)&&!passage)continue;
  let strip;
  if(passage){
   const line=Y.CAMPUS.features.find(f=>f.properties.id===edge.source).properties.modelPlan.coordinates,station=p=>line.findIndex(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<.001),first=station(passage[0]),last=station(passage.at(-1));
   if(first<0||last<0||Math.abs(last-first)!==passage.length-1)throw Error('Disconnected Hall plaza passage');
   const width=edge.source==='way/1157945332'?1:.62,ends=line.slice();for(const [i,j] of [[0,1],[line.length-1,line.length-2]]){const [x,z]=line[i],dx=x-line[j][0],dz=z-line[j][1],pad=.0001/Math.hypot(dx,dz);ends[i]=[x+pad*dx,z+pad*dz];}
   const section={v:corridor(Y,ends,width).v.slice(48*Math.min(first,last),48*Math.max(first,last))};for(let i=1;i<section.v.length;i+=8)section.v[i]=.32;strip=terrain.warp('site-walk-hall-guide',section).v;
  }else strip=gradedRoute(edge.id);
  const xyz=[];for(let i=0;i<strip.length;i+=8)xyz.push([strip[i],strip[i+1],strip[i+2]]);
  const box=bounds(xyz),faces=pavingFaces(walkways,box),lift=f=>f.tri.reduce((s,[x,y,z])=>s+y-terrain.height(x,z),0)/3;for(const face of faces)face.lift=lift(face);
  if(!stair)faces.unshift(...stones);faces.sort((a,b)=>Math.round(b.lift*1e5)-Math.round(a.lift*1e5));
  const owner=stair?195:45,top=stair?terrain.objectHeight(195,...edge.points[0])+Y.NewSunNorthCourt.top+.01:Infinity;
  faces.unshift(...pavingFaces({points:walkways.points,paving:walkways.courts.get(owner)},box).filter(f=>f.tri.every(p=>p[1]<=top)).sort((a,b)=>b.tri[0][1]-a.tri[0][1]));
  routes[edge.id]=onFinishedPaving(xyz,faces);
 }
 return routes;
}
const yingjieEntranceWalk={collect(key,geometry,rows,Y,court,wall,paving){const floor=new Set(['v19-forecourt','v19-entry-step','yingjie-front-recess','yingjie-front-apron']).has(key)||Y.YingjiePlazaGround?.handles(key),barrier=new Set(['yingjie-front-doors','yingjie-front-recess','v19-entrance-pier','v19-planter-edge','v19-low-hedge']).has(key);if(!floor&&!barrier)return;const v=geometry().v;for(let i=0;i<rows.length;i+=28)if(rows[i+21]===184)eachTri(rows.subarray(i,i+16),v,Y,(tri,n,len)=>{if(floor&&n[1]>.97*len){court(184,tri);paving(tri);}if(barrier&&Math.abs(n[1])<.05*len)wall(184,tri);});}};
function fangWestEntrance(Y){
 const site=Y.FangWestEntrance,portico='040-west-portico-box',door='040-west-portico-040-door-box';let floorCount=0;
 return {
  collect(key,geometry,rows,court,wall){if(key!==portico&&key!==door)return;const v=geometry().v;for(let i=0;i<rows.length;i+=28){const m=rows.subarray(i,i+28);if(m[21]!==site.owner)continue;const width=Math.hypot(m[0],m[2]),h=m[5],floor=key===portico&&near(width,12.8)&&h<=.381,barrier=key===door||key===portico&&h>2.9;if(!floor&&!barrier)continue;if(floor)floorCount++;eachTri(m,v,Y,(tri,n,len)=>{if(floor&&n[1]>.99*len)court(site.owner,tri);if(barrier&&Math.abs(n[1])<.01*len)wall(site.owner,tri);});}},
  areas(){if(floorCount&&floorCount!==4)throw Error('Expected three west treads and one landing at Fang Libangqin');return floorCount?[site.area]:[];},
  guides:(graph,walkways)=>porchApproachGuide(Y,site,graph,walkways)
 };
}
function mengWestEntrance(Y){
 const portico='041-west-portico-box',sideBays='041-west-portico-041-side-portal-glazing-box',site=Y.MengWestEntrance;let floors=0;
 return {
  fitRows(key,rows){if(key!==portico)return false;for(let i=0;i<rows.length;i+=28){const d=Math.hypot(rows[i],rows[i+2]);if(rows[i+21]!==site.owner||!near(d,3.1)||!near(rows[i+5],.45))continue;const ov=.055,dx=rows[i]/d,dz=rows[i+2]/d;rows[i+12]+=dx*ov/2;rows[i+14]+=dz*ov/2;rows[i]-=dx*ov;rows[i+2]-=dz*ov;return true;}return false;},
  collect(key,geometry,rows,court,wall){if(key!==portico&&key!==sideBays)return;const v=geometry().v;for(let i=0;i<rows.length;i+=28){const m=rows.subarray(i,i+28);if(m[21]!==site.owner)continue;const span=Math.hypot(m[8],m[10]),h=m[5],floor=key===portico&&(near(span,17.6)||near(span,15))&&h<=.451,foot=key===portico&&(near(h,1)||near(h,.52))&&near(Math.hypot(m[0],m[2]),.86),barrier=key===sideBays?h>2.4:near(h,7.6)||foot||near(h,2.95)||near(h,2.62)||near(h,2.66);if(!floor&&!barrier)continue;if(floor)floors++;eachTri(m,v,Y,(tri,n,len)=>{if(len<1e-8)return;if(floor&&n[1]>.99*len)court(site.owner,tri);if(barrier&&(Math.abs(n[1])<.01*len||foot&&n[1]>.99*len))wall(site.owner,tri);if(key===portico&&near(h,7.6)&&near(span,1.82)&&n[1]>.99*len)wall(site.owner,tri.map(([x,y,z])=>[x,y-h+1.3,z]));});}},
  areas(){if(floors&&floors!==4)throw Error('Missing Meng Minwei landing or stone tread');return floors?[site.area]:[];},
  guides:(graph,walkways)=>porchApproachGuide(Y,site,graph,walkways)
 };
}
module.exports={diningEntranceWalk,diningFocusNongyuanWalk,diningNorthWalk,yannanHouseSteps,newSunStairGuide,newSunSouthGuides,centennialPlazaGuides,yingjieEntranceWalk,fangWestEntrance,mengWestEntrance};
