'use strict';
const {bounds,overlaps,partition,clip,emit,pavingFaces,corridor}=require('./red-lake-guides.cjs').surfaceGeometry;
const {onFinishedPaving,eachTri}=require('./teaching-health-guides.cjs');
const dorm43=require('./walk-guides-west.cjs').dorm43EastRamp;
const near=(a,b,e=.002)=>Math.abs(a-b)<e;
function cijiGateGuides(Y,graph,walkways){
 const paths=graph.edges.map(edge=>[edge,Y.CijiGate.passage(edge)]).filter(([,line])=>line);if(!paths.length)return {};
 const terrain=Y.CampusTerrain,box=bounds(paths.flatMap(([,line])=>line.map(([x,z])=>[x,0,z]))),area=[box[0]-2,box[1]-2,box[2]+2,box[3]+2],paving=pavingFaces(walkways,area);
 if(walkways.crossings?.length)paving.push(...pavingFaces({points:walkways.points,paving:walkways.crossings},area));
 const avgY=f=>f.tri.reduce((a,p)=>a+p[1],0)/3;paving.sort((a,b)=>avgY(b)-avgY(a));
 const roadFaces=[];
 for(const f of Y.CAMPUS.features){const q=f.properties;if(q.kind!=='road'||f.geometry.type!=='LineString'||q.supersededBy43)continue;const b=q.bounds,r=(q.width||3)/2;if(!overlaps(area,[b[0]-r,b[1]-r,b[2]+r,b[3]+r]))continue;const road=Y.Geo.ribbon(f.geometry.coordinates,2*r,0).v;for(let i=0;i<road.length;i+=24){const tri=[0,8,16].map(k=>[road[i+k],0,road[i+k+2]]),ext=bounds(tri);if(overlaps(ext,area))roadFaces.push({tri,box:ext,height:p=>p[1]+.10});}}
 const guides={},shore=Y.CAMPUS.features.find(f=>f.properties.id==='way/240825571'),bridgeNode=shore?.geometry.coordinates[9];
 const apron=walkways.erfenEastApron?pavingFaces({points:walkways.points,paving:walkways.erfenEastApron},area):[],surfaces=[...paving,...roadFaces];
 for(const [edge,line] of paths){
  const landsOnApron=apron.length&&bridgeNode&&edge.source===shore.properties.id&&[edge.points[0],edge.points.at(-1)].some(p=>p[0]===bridgeNode[0]&&p[1]===bridgeNode[1]);
  const supports=landsOnApron?[...apron,...surfaces]:surfaces,verts=terrain.warp('site-walk-memorial-guide',Y.Landscape42.warp(corridor(Y,line,1.8))).v,out=[];
  for(let i=0;i<verts.length;i+=24){
   const tri=[0,8,16].map(k=>[verts[i+k],verts[i+k+1],verts[i+k+2]]),ext=bounds(tri);let pieces=[tri];
   for(const face of supports){if(!overlaps(ext,face.box))continue;const next=[];for(const piece of pieces){const {inside,outside}=partition(piece,face.tri);if(inside)emit(out,inside,face.height);next.push(...outside);}pieces=next;if(!pieces.length)break;}
   for(const piece of pieces)emit(out,piece,p=>p[1]+.015);
  }
  guides[edge.id]=out;
 }
 return guides;
}
function zhongtingShoreGuide(Y,graph,walkways,gradedRoute){
 const stele=Y.QianlongStele,foot=stele.world(...stele.stations[0]),route=graph.edges.find(e=>e.source==='way/240825571'&&e.points.slice(1).some((q,i)=>Y.Footprints.distSegment(foot,e.points[i],q)<.01));
 if(!route)return {};
 const v=gradedRoute(route.id),xyz=[];for(let i=0;i<v.length;i+=8)xyz.push([v[i],v[i+1],v[i+2]]);
 const faces=pavingFaces(walkways,bounds(xyz));for(const face of faces)face.lift=face.tri.reduce((s,[x,y,z])=>s+y-Y.CampusTerrain.ground(x,z),0);
 return {[route.id]:onFinishedPaving(xyz,faces.sort((a,b)=>b.lift-a.lift))};
}
function pavilionFloorWalk(){
 let lower=0,upper=0,columns=0,rails=0;
 return {
  collect(key,geometry,rows,Y,wall,paving){
   if(key!=='box'&&key!=='pavilion390-square-column'&&key!=='pavilion390-north-rail')return;
   for(let i=0;i<rows.length;i+=28){
    if(rows[i+21]!==390)continue;const m=rows.subarray(i,i+16);let floor=false;
    if(key==='box'){if(rows[i+20]!==10)continue;const w=Math.hypot(m[0],m[2]),d=Math.hypot(m[8],m[10]);if(near(w,7.7)&&near(d,7.7)&&near(m[5],.36)){floor=true;lower++;}else if(near(w,7.25)&&near(d,7.25)&&near(m[5],.16)){floor=true;upper++;}else if(!(near(w,.59)&&near(d,.59)&&near(m[5],.24)))continue;}
    else if(key==='pavilion390-square-column')columns++;else rails++;
    eachTri(m,geometry().v,Y,(p,n,len)=>{if(!len)return;if(floor){if(n[1]>.95*len)paving(p);}else if(Math.abs(n[1])<.2*len)wall(390,p);});
   }
  },
  complete:()=>lower===1&&upper===1&&columns===4&&rails>0
 };
}
function wusiFieldGuides(Y,graph){
 const faces=[];for(const part of ['asphalt','threshold','apron']){const key='wusi-field-entry-'+part,v=Y.CampusTerrain.warp(key,Y.WusiFieldEntry.shape(key)).v;for(let i=0;i<v.length;i+=24){const tri=[0,8,16].map(j=>[v[i+j],v[i+j+1],v[i+j+2]]);faces.push({tri,box:bounds(tri)});}}
 const guides={};
 for(const edge of graph.edges){
  if(edge.source!=='way/1157605791')continue;
  const [a,b]=edge.points,length=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length,half=.9;
  const along=p=>(p[0]-a[0])*dx+(p[2]-a[1])*dz,across=p=>(p[2]-a[1])*dx-(p[0]-a[0])*dz,box=[Math.min(a[0],b[0])-half,Math.min(a[1],b[1])-half,Math.max(a[0],b[0])+half,Math.max(a[1],b[1])+half];
  const sides=[along,p=>length-along(p),p=>half-across(p),p=>half+across(p)],out=[];
  for(const face of faces){if(!overlaps(box,face.box))continue;let poly=face.tri;for(const side of sides){poly=clip(poly,side);if(!poly.length)break;}emit(out,poly);}
  guides[edge.id]=out;
 }
 return guides;
}
const firstgymEntranceWalk=(()=>{
 const prefix='firstgym-entry161-',stair=prefix+'stair',barriers=new Set(['stone-side','recess','jamb-0','jamb-1'].map(s=>prefix+s)),portalHalf=1.125,facade=-.07;let porch;
 return {
  collect(key,geometry,rows,Y,court,wall){
   if(key!==stair&&!barriers.has(key))return;const v=geometry().v;
   for(let i=0;i<rows.length;i+=28){
    if(rows[i+21]!==115)continue;const m=rows.subarray(i,i+16),world=p=>Y.M.apply(m,[...p,1]).slice(0,3);
    let left=Infinity,right=-Infinity,front=-Infinity,rear=Infinity,landingFront=-Infinity;
    for(let j=0;j<v.length;j+=24){
     const tri=[0,8,16].map(k=>[v[j+k],v[j+k+1],v[j+k+2]]);if(key!==stair){wall(115,tri.map(world));continue;}
     const [a,b,c]=tri,n=Y.M.cross(Y.M.sub(b,a),Y.M.sub(c,a));
     if(n[1]>0&&a[1]===b[1]&&a[1]===c[1]){for(const [x,y,z] of tri){left=Math.min(left,x);right=Math.max(right,x);front=Math.max(front,z);if(y===0){rear=Math.min(rear,z);landingFront=Math.max(landingFront,z);}}if(a[1]!==0)court(115,tri.map(world));}
     else if(a[0]===b[0]&&a[0]===c[0])wall(115,tri.map(world));
    }
    if(key!==stair)continue;if(!(rear<facade&&facade<landingFront&&landingFront<front&&left<-portalHalf&&right>portalHalf))throw Error('First Gym east landing no longer matches the retained arch');
    const landing=(l,r,n,f)=>{const q=[[l,0,n],[l,0,f],[r,0,f],[r,0,n]].map(world);court(115,[q[0],q[1],q[2]]);court(115,[q[0],q[2],q[3]]);};
    landing(left,right,facade,landingFront);landing(-portalHalf,portalHalf,rear,facade);
    porch={pickId:115,ring:[[left,front],[right,front],[right,facade],[portalHalf,facade],[portalHalf,rear],[-portalHalf,rear],[-portalHalf,facade],[left,facade],[left,front]].map(([x,z])=>{const p=world([x,0,z]);return [p[0],p[2]];})};
   }
  },
  areas:()=>porch?[porch]:[]
 };
})();
const teachingPorchSurfaces=(()=>{
 const foundationFloor=new Set(['010-gate-passage-path','010-court-axis-path','010-inner-stair-1','010-inner-stair-2','010-inner-stair-3','010-inner-platform']);
 const approach=new Set(['010-approach-bed','010-approach-slabs','010-approach-borders']),rail=new Set(['016-small-stairs-cyl8_1','016-small-stairs-016-stair-rail-infill-cyl8_1']);
 const area=(id,origin,rot,ring)=>{const c=Math.cos(rot),s=Math.sin(rot);return {pickId:id,ring:[...ring,ring[0]].map(([x,z])=>[origin[0]+c*x+s*z,origin[1]-s*x+c*z])};};
 const west=[[17.152,36.482],[17.152,39.548],[17.702,39.548],[17.702,51.698],[18.102,51.698],[18.102,59.75],[18.76,59.75],[18.76,61.047]];
 return {
  areas:()=>[area(24,[2.391,-429.459],Math.atan2(5.452,38.389),[...west,...west.slice().reverse().map(([x,z])=>[38.8-x,z])]),area(55,[-385.445,-110.479],Math.atan2(-.244,59.775),[[28.116,-2.193],[31.660,-2.193],[31.660,.618],[31.575,.618],[31.575,.984],[28.201,.984],[28.201,.618],[28.116,.618]])],
  collect(key,geometry,rows,Y,floor,wall,paving){
   const foundation=foundationFloor.has(key),approachFloor=approach.has(key),outerGate=key==='box',daya=key==='016-north-daya-door-box',dayaStep=key==='016-small-stairs-box',dayaRail=rail.has(key),arc=key==='027-west-lobby-steps-cap',glass=key==='027-west-lobby-glass',arcRail=key==='cyl8_1';
   if(!(foundation||approachFloor||outerGate||daya||dayaStep||dayaRail||arc||glass||arcRail))return;
   let vertices;
   for(let i=0;i<rows.length;i+=28){
    const owner=rows[i+21],material=rows[i+20];let obstacle=dayaRail||glass||arcRail;
    if(outerGate||foundation||approachFloor){if(owner!==24)continue;if(outerGate){if(material!==20)continue;const w=Math.hypot(rows[i],rows[i+2]),h=rows[i+5],sill=near(w,2.75)&&near(h,.15),leaf=near(w,.72)&&near(h,2.67),panel=near(w,.66)&&near(h,3.04);if(!(sill||leaf||panel))continue;obstacle=leaf||panel;}}
    else if(daya||dayaStep||dayaRail){if(owner!==55)continue;if(daya){obstacle=material!==24;if(obstacle&&(material!==20||!near(rows[i+5],.68)))continue;}}
    else if(owner!==100||(arcRail&&rows[i+23]!==65))continue;
    vertices??=geometry().v;const m=rows.subarray(i,i+16);
    for(let j=0;j<vertices.length;j+=24){
     if(arc&&vertices[j+1]>.841)continue;
     const tri=[0,8,16].map(k=>Y.M.apply(m,[vertices[j+k],vertices[j+k+1],vertices[j+k+2],1]).slice(0,3)),n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0])),len=Math.hypot(...n);
     if(obstacle){if(len&&Math.abs(n[1])<.85*len)wall(owner,tri);}else if((arc||dayaStep||foundation&&key.startsWith('010-inner-'))&&len&&Math.abs(n[1])<.01*len)wall(owner,tri);else if(n[1]>.99*len){if(arc||approachFloor)paving(tri);else floor(owner,tri);}
    }
   }
  }
 };
})();
const southEntrySurfaces=(()=>{
 const stationBoxes='042-annex-south-entry-box',stationFront='042-west-annex-facade-18-box',stationStairs='south-gate-station-stairs',stationCheeks='south-gate-station-cheeks',porches=new Map();
 const parts=new Map([[stationBoxes,137],['south-gate-station-annex-base',137],[stationFront,137],[stationStairs,137],[stationCheeks,137],['071-stairs-box',254],['071-portico-box',254],['071-portico-071-doorway-glazing-box',254],['071-stairs-071-stair-cheek--1',254],['071-stairs-071-stair-cheek-1',254],['079-entrance-door-box',283],['079-entrance-landing-box',283],['079-entrance-posts-cyl12_1',283],['079-main-west-079-gallery-box',283],['079-main-west-079-columns-cyl12_1',283],['079-main-west-079-columns-box',283],['079-main-west-079-wall-box',283],['079-main-west-north-flank-079-wall-box',283],['079-main-west-south-flank-079-wall-box',283],['401-steps-box',401],['401-court-wall-box',401],['401-jamb-box',401],['401-door-frame-box',401],['401-closed-leaves-box',401],...['steps','threshold','gate-leaf','jamb','stone','step-edging','west-masonry','east-masonry'].map(s=>['huaining79-'+s,402])]);
 function role(key,m,base){
  const mat=m[20],h=m[5];
  if(key===stationBoxes){const w=Math.hypot(m[0],m[2]),d=Math.hypot(m[8],m[10]);return near(w,3.1,.001)&&near(d,2.1,.001)&&near(h,.45,.001)?'porch':h>2?'wall':null;}
  if(key===stationFront)return h>.5?'wall':null;if(key===stationStairs)return 'paving';if(key===stationCheeks)return 'cheek';if(key==='huaining79-step-edging')return 'incline';
  if(key==='071-stairs-box'||key==='huaining79-steps'||key==='huaining79-threshold')return 'paving';if(key==='071-portico-box'&&mat===21)return 'porch';
  if(key==='079-entrance-door-box'&&mat===10)return 'paving';if(key==='079-entrance-landing-box'&&near(h,.80,.001))return 'paving';
  if(key==='079-main-west-079-gallery-box')return mat===24&&near(m[13]+h/2-base-.80,.001)?'porch':null;
  return key==='401-steps-box'&&h<=.321?'paving':'wall';
 }
 return {
  collect(key,geometry,rows,Y,court,wall,paving){
   const owner=parts.get(key);if(!owner)return;const v=geometry().v;
   for(let i=0;i<rows.length;i+=28){
    const m=rows.subarray(i,i+28);if(m[21]!==owner)continue;const base=Y.CampusTerrain.objectHeight(owner,m[12],m[14]),kind=role(key,m,base);
    if(!kind||m[13]-Math.abs(m[5])/2>base+2.9)continue;
    if(kind==='porch')porches.set(owner,{pickId:owner,ring:[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5],[-.5,-.5]].map(([x,z])=>[m[12]+x*m[0]+z*m[8],m[14]+x*m[2]+z*m[10]])});
    eachTri(m,v,Y,(tri,n,len,j)=>{if(kind!=='wall'&&n[1]>(kind==='cheek'?.90:kind==='incline'?.96:.999)*len){if(key===stationBoxes&&kind==='porch'){const dz=.0005/Math.hypot(m[8],m[10]);for(let k=0;k<3;k++)if(v[j+8*k+2]>0){tri[k][0]+=dz*m[8];tri[k][2]+=dz*m[10];}}if(kind==='porch')court(owner,tri);paving(tri);}else if(Math.abs(n[1])<.01*len)wall(owner,tri);});
   }
  },
  areas:()=>Array.from(porches.values())
 };
})();
const historicPorchWalk=(()=>{
 const frame=(id,origin,across,out,half,toe,door)=>{const det=across[0]*out[1]-across[1]*out[0];return {id,half,toe,door,point:(u,s)=>[origin[0]+u*across[0]+s*out[0],origin[1]+u*across[1]+s*out[1]],local:p=>{const x=p[0]-origin[0],z=p[2]-origin[1];return [(x*out[1]-z*out[0])/det,(z*across[0]-x*across[1])/det];}};};
 const angle=Math.atan2(-.277,19.857),cu=Math.cos(angle),su=Math.sin(angle),cb=Math.cos(.00792),sb=Math.sin(.00792),bei=(x,z)=>[-94.051+x*cb+z*sb,-238.7355-x*sb+z*cb];
 const cai=frame(109,[-203.231,-207.107],[16.526/16.529136,-.322/16.529136],[.02393,.99975],1.6,1.02,-2.38),jun=frame(111,[-151.5105,-212.5035],[cu,su],[-su,cu],1.75,1.73,-4.12);
 const south=frame(112,bei(0,25.875),[cb,-sb],[sb,cb],1.75,1.935,-4.19),west=frame(112,bei(-9.575,-1.85),[sb,cb],[-cb,sb],1.75,2.29,-.485),sites=[cai,jun,south,west];
 const steps=new Map([['caizhai109-body163-steps',cai],['jun111-steps-box',jun],['bei112-south-step',south],['bei112-west-step',west]]),slabs=new Map([['caizhai109-body163-base',[cai]],['jun111-base-top',[jun]],['caizhai109-body163-threshold',[cai]],['bei112-stone-platform',[south,west]]]);
 const barriers=new Map([['caizhai109-body163-step-cheeks',cai],['caizhai109-body163-door-panel',cai],['caizhai109-body163-door-glass',cai],['caizhai109-body163-door-meeting',cai],['jun111-south-recess-openings-box',jun],['bei112-west-door',west],['bei112-south-door',south]]),westSill=.405,westHalfOpening=1.25;
 function platformGeometry(G){
  const W=19.15,D=51.75,SW=W/2,porch=3.7,B=.86,g=G.box(),v=g.v,top=.5,low=westSill/B-.5,front=-.5,back=(-SW+.68)/(W+.45),z0=(-porch/2-westHalfOpening)/(D+.45),z1=(-porch/2+westHalfOpening)/(D+.45);
  g.v=[];for(let i=0;i<v.length;i+=24)if(v[i+3]>-.99&&v[i+4]<.99)g.v.push(...v.slice(i,i+24));
  const face=(a,b,c,d,uv)=>{for(const tri of [[a,b,c],[a,c,d]])g.tri(...tri,tri.map(uv));},flat=([x,,z])=>[x+.5,.5-z],end=([,y,z])=>[z+.5,y+.5],side=([x,y])=>[x+.5,y+.5];
  const deck=(l,r,n,s,y)=>face([l,y,s],[r,y,s],[r,y,n],[l,y,n],flat),westF=(x,n,s,b,t)=>face([x,b,n],[x,b,s],[x,t,s],[x,t,n],end);
  deck(front,.5,-.5,z0,top);deck(front,.5,z1,.5,top);deck(back,.5,z0,z1,top);deck(front,back,z0,z1,low);westF(front,-.5,z0,-.5,top);westF(front,z1,.5,-.5,top);westF(front,z0,z1,-.5,low);westF(back,z0,z1,low,top);
  face([front,low,z0],[back,low,z0],[back,top,z0],[front,top,z0],side);face([back,low,z1],[front,low,z1],[front,top,z1],[back,top,z1],side);return g;
 }
 return {
  areas:()=>sites.map(f=>{const h=f.half-.007,t=f.toe-.007;return {pickId:f.id,ring:[[-h,t],[h,t],[h,.23],[.98,.23],[.98,f.door-.15],[-.98,f.door-.15],[-.98,.23],[-h,.23],[-h,t]].map(([u,s])=>f.point(u,s))};}),
  collect(key,geometry,rows,Y,floor,wall){
   const tread=steps.get(key),slab=slabs.get(key),block=barriers.get(key),site=tread||block||slab?.[0];if(!site)return;const v=geometry().v;
   for(let i=0;i<rows.length;i+=28){
    if(rows[i+21]!==site.id)continue;const mat=rows[i+20],m=rows.subarray(i,i+16);if(block===jun&&(mat!==6||!near(m[5],3.27)))continue;
    eachTri(m,v,Y,(tri,n,len)=>{
     if(len<1e-10)return;
     if(block){if(Math.abs(n[1])<.01*len)wall(site.id,tri);}
     else if(n[1]>.99*len){if(tread)floor(tread.id,tri);else for(const f of slab){let p=tri;for(const [k,edge,sign] of [[0,-.98,1],[0,.98,-1],[1,f.door-.15,1],[1,.235,-1]]){const out=[];for(let u=0;u<p.length;u++){const a=p[u],b=p[(u+1)%p.length],da=(f.local(a)[k]-edge)*sign,db=(f.local(b)[k]-edge)*sign;if(da>=0)out.push(a);if((da<0)!==(db<0)){const t=da/(da-db);out.push(a.map((v,j)=>v+t*(b[j]-v)));}}p=out;}for(let t=2;t<p.length;t++)floor(f.id,[p[0],p[t-1],p[t]]);}}
     else if(tread&&Math.abs(n[1])<.01*len){const us=tri.map(p=>tread.local(p)[0]);if(Math.max(...us)-Math.min(...us)<.003)wall(site.id,tri);}
    });
   }
  },
  fitGeometry(key,geometry,rows,Y){
   if(key==='caizhai109-body163-steps'||key==='caizhai109-body163-step-cheeks'){
    if(rows.length!==28||rows[21]!==109)return null;const terrain=Y.CampusTerrain,toe=cai.point(0,cai.toe),start=terrain.ground(...toe)+.02-terrain.objectHeight(109,...toe),bed=Math.min(...[-1.9,1.9].map(u=>terrain.ground(...cai.point(u,cai.toe))-.005-terrain.objectHeight(109,...toe))),g=geometry(),v=Float32Array.from(g.v),cheek=key.endsWith('cheeks')?.16:0;
    for(let i=1;i<v.length;i+=8){if(Math.abs(v[i])<1e-6){v[i]=bed;continue;}const step=Math.round((v[i]-cheek)/.24);if(step>=1&&step<=3)v[i]=start+(.72-start)*step/3+cheek;}return {...g,v};
   }
   return key==='bei112-stone-platform'&&rows.length===28&&rows[21]===112?{...geometry(),v:Float32Array.from(platformGeometry(Y.Geo).v)}:null;
  },
  fitRows(key,rows){
   if(!['bei112-west-step','bei112-west-door','bei112-joint263-leaf-joint'].includes(key))return false;let changed=false;
   for(let i=0;i<rows.length;i+=28){if(rows[i+21]!==112)continue;const h=rows[i+5],sill=westSill,delta=.86-sill;if(key==='bei112-west-step'){const level=Math.round(h/(.86/3));if(level<1||level>3||Math.abs(h-level*.86/3)>.001)continue;rows[i+5]=sill*level/3;rows[i+13]+=(rows[i+5]-h)/2;}else{if(Math.abs(h-(key==='bei112-west-door'?2.64:2.65))>.001)continue;rows[i+5]=h+delta;rows[i+13]-=delta/2;}changed=true;}
   return changed;
  }
 };
})();
const campusFrontSteps=(()=>{
 const residences=new Map([['019',80],['020',81],['021',82],['022',83],['023',84],['024',85],['025',86],['036',129],['037',130],['038',131],['039',132],['044',139],['045',140],['046',141],['098',315]]);
 const frontSurfaces=new Map([['science3-entry8-apron',8],['science3-entry8-step',8],['science3-entry8-landing',8],['v30-foreign104-entry-restored-v16-west-flank-step',104],['v30-foreign104-entry-landing-box',104],['v37-nong-south-entry-step',133],['061-entrance-061-entry-steps-box',193],['061-entrance-approach-paving',193],['entry83-872-hotwater-east-platform',872]]);
 for(const [prefix,count,owner] of [['f389-',10,389],['f389-n133-',12,389],['changchun871-north-',5,871],['changchun871-west-',5,871],['changchun871-east-',5,871],['entry83-872-north-lobby-',3,872],['entry83-872-east-corridor-',3,872],['entry83-872-north-hotwater-west-',3,872]]){frontSurfaces.set(prefix+'landing',owner);for(let i=0;i<count;i++)frontSurfaces.set(prefix+'step-'+i,owner);}
 const foreignBarriers=new Set(['f389-door-glass','f389-n133-leaf-east','f389-n133-leaf-west','f389-n133-east-fixed','f389-n133-west-fixed','cyl8_1']);
 const westRamp='043-west-entry-apron-043-west-ramp-slope',eastDorm='055-face-1-055-east-entry-photo-association-provisional-055-ramp-3.3-',legacyInclines=new Map([[westRamp,138],[eastDorm+'0.2',182],[eastDorm+'1.96',182],['064-entry-approach-064-entrance-incline',224]]);
 const sportsPaving='043-road-entry-paving',sportsBox='043-west-entry-apron-box',sportsRail='043-west-entry-apron-cyl8_1',ramp='020-entrance-42-ramp',libraryIncline='064-entry-approach-064-entrance-incline',libraryPorch='064-south-porch-box';
 const libraryBarriers=new Set(['064-entry-approach-box','064-entry-approach-cyl8_1','064-revolving-entrance-064-revolving-clear-0','064-revolving-entrance-064-revolving-clear-1','064-revolving-entrance-064-revolving-clear-2','064-revolving-fixed-drum-064-fixed-drum-clear-east','064-revolving-fixed-drum-064-fixed-drum-clear-west']);
 const courtFloors=new Map([['weili199-paved-apron',199],['weili199-step',199],['weili199-landing',199],['weili199-door-threshold',199],['jingyuan166-gate159-step-0',166],['jingyuan166-gate159-step-1',166],['jingyuan166-gate159-step-2',166],['jingyuan166-gate159-landing',166],['jingyuan166-gate159-court-walk',166],['144-61a-north-steps',869],...['outer-tread','landing','red-sill','inner-paving'].map(k=>['jingyuan-five-'+k,169])]);
 const courtBarriers=new Map([...['door-leaf','door-panel','door-jamb','door-meeting-stile','door-stile','door-rail'].map(k=>['weili199-'+k,199]),...['leaf','lower-rail','jamb','collar','pier','pier-foot','wall','wall-cap','fence','fence-head'].map(k=>['jingyuan166-gate159-'+k,166]),['144-61a-north-entry',869],['144-61a-entry-divider',869],['jingyuan-five-stone-pillows',169]]),openGates=new Map([['jingyuan165-gate-box',165],['jingyuan169-gate-box',169]]);
 return {
  areas(){
   const centre=[-355.712,-185.018],angle=Math.atan2(.0686,3.6255),world=([x,z])=>[centre[0]+x*Math.cos(angle)+z*Math.sin(angle),centre[1]-x*Math.sin(angle)+z*Math.cos(angle)],r=.06522232487687138,c=Math.cos(r),s=Math.sin(r);
   return [{pickId:104,ring:[[-1.67,-.33],[1.67,-.33],[1.67,2.54],[-1.67,2.54],[-1.67,-.33]].map(world)},...dorm43.areas(),{pickId:199,ring:[[-1.18,-.20],[1.18,-.20],[1.18,.45],[-1.18,.45],[-1.18,-.20]].map(([x,z])=>[32.876939907591336+x*c+z*s,-20.645851670175443-x*s+z*c])}];
  },
  correctedIncline(key,rows,geometry){
   const owner=legacyInclines.get(key);if(!owner||rows.length!==28||rows[21]!==owner)return null;const original=geometry(),src=original.v;let v;
   for(let i=0;i<Math.min(48,src.length);i+=24){const dx=src[i+8]-src[i],dz=src[i+10]-src[i+2],ex=src[i+16]-src[i],ez=src[i+18]-src[i+2];if(dz*ex-dx*ez>=0||src[i+4]>-.95)continue;if(!v)v=Float32Array.from(src);for(const [to,from] of [[0,0],[8,16],[16,8]])for(let k=0;k<8;k++)v[i+to+k]=src[i+from+k]*(k>=3&&k<=5?-1:1);}
   return v?{...original,v}:null;
  },
  collect(key,geometry,rows,Y,court,wall,paving){
   if(key===westRamp||key===sportsPaving||key===sportsBox||key===sportsRail){const v=geometry().v;for(let i=0;i<rows.length;i+=28){if(rows[i+21]!==138)continue;const m=rows.subarray(i,i+16),rail=key===sportsRail||key===sportsBox&&Math.abs(m[5]-.9)<.001;if(key===sportsBox&&Math.abs(m[5]-.18)<.001)continue;eachTri(m,v,Y,(tri,n,len)=>{if(!rail&&n[1]>.95*len)paving(tri);if(rail||key===sportsBox)wall(138,tri);});}return;}
   if(key.startsWith(dorm43.prefix))return dorm43.collect(key,geometry,rows,Y,court,wall,paving);
   const residence=residences.get(key.slice(0,3)),entry=residence&&/^(?:\d{3}-entrance-|039-facade-\d+-039-entrance-)/.test(key),box=(entry&&key.endsWith('-box'))||key==='025-separate-narrow-stair-box',apron=entry&&key.endsWith('-fitted-apron'),library=key===libraryIncline||key===libraryPorch||libraryBarriers.has(key);
   const owner=library?224:foreignBarriers.has(key)?389:box||apron||key===ramp?residence:frontSurfaces.get(key);if(!owner)return;const v=geometry().v;
   for(let i=0;i<rows.length;i+=28){
    if(rows[i+21]!==owner)continue;const m=rows.subarray(i,i+16);let barrier=libraryBarriers.has(key)||foreignBarriers.has(key);
    if(owner===389&&key==='cyl8_1'){const base=Y.CampusTerrain.objectHeight(owner,m[12],m[14]);if(rows[i+20]!==29||m[13]-base>3.56)continue;}
    if(key===libraryPorch){const base=Y.CampusTerrain.objectHeight(owner,m[12],m[14]);if(m[13]-base>3.5)continue;barrier=Math.abs(Math.hypot(m[0],m[2])-23.06)>.002;}
    if(box){const base=Y.CampusTerrain.objectHeight(owner,m[12],m[14]);if(rows[i+20]!==24||Math.abs(m[13]-m[5]/2-base)>.002||m[5]>.76)continue;}
    if(key==='061-entrance-061-entry-steps-box'&&(rows[i+20]!==21||Math.hypot(m[8],m[10])<2))continue;
    eachTri(m,v,Y,(tri,n,len)=>{if(barrier||(key===libraryPorch||owner===389)&&Math.abs(n[1])<.05*len){wall(owner,tri);return;}if(n[1]<=.95*len)return;if(owner===104)court(owner,tri);paving(tri);});
   }
  },
  collectCourtyardEntries(key,geometry,rows,Y,court,wall,paving){
   const surface=courtFloors.get(key),gate=openGates.get(key),owner=surface||courtBarriers.get(key)||gate;if(!owner)return;const v=geometry().v;
   for(let i=0;i<rows.length;i+=28){
    if(rows[i+21]!==owner)continue;const m=rows.subarray(i,i+16);
    if(gate){const base=Y.CampusTerrain.objectHeight(owner,m[12],m[14]);if(m[13]-m[5]/2>base+.201)continue;if(owner===169&&rows[i+20]===10&&Math.abs(m[5]-.13)<.001)continue;}
    for(let j=0;j<v.length;j+=24){
     const tri=[0,8,16].map(k=>{const x=v[j+k],z=v[j+k+2],p=Y.M.apply(m,[x,v[j+k+1],z,1]).slice(0,3);if((key==='144-61a-north-steps'||key==='weili199-step')&&z===.5&&i+28<rows.length&&rows[i+49]===owner){const next=rows.subarray(i+28,i+44);p[0]=next[12]+x*next[0]-.5*next[8];p[2]=next[14]+x*next[2]-.5*next[10];}return p;});
     const n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0])),len=Math.hypot(...n);if(!len)continue;
     if(surface&&n[1]>.85*len){paving(tri);if(key==='weili199-landing'||key==='weili199-door-threshold')court(owner,tri);}else if(Math.abs(n[1])<.02*len)wall(owner,tri);
    }
   }
  },
  fifthGateGuide(graph,walkways,gradedRoute){
   const edge=graph.edges.find(e=>e.source==='way/1192032415');if(!edge)return {};
   const faces=pavingFaces(walkways,[-127.4,177.1,-123.3,180.7]).sort((a,b)=>Math.max(...b.tri.map(p=>p[1]))-Math.max(...a.tri.map(p=>p[1]))),mesh=gradedRoute(edge.id),xyz=[];
   for(let i=0;i<mesh.length;i+=8)xyz.push([mesh[i],mesh[i+1],mesh[i+2]]);return {[edge.id]:onFinishedPaving(xyz,faces)};
  }
 };
})();
module.exports={cijiGateGuides,zhongtingShoreGuide,pavilionFloorWalk,wusiFieldGuides,firstgymEntranceWalk,teachingPorchSurfaces,southEntrySurfaces,historicPorchWalk,campusFrontSteps};
