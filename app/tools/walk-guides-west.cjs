'use strict';
const {bounds,clip,pavingFaces}=require('./red-lake-guides.cjs').surfaceGeometry;
const {onFinishedPaving,eachTri}=require('./teaching-health-guides.cjs');
const near=(a,b,e=.002)=>Math.abs(a-b)<e;
function westGatePassage(){
 const rings=[],slab=[],counts={leaf:0,pier:0,wing:0,column:0,drum:0};
 const outline=pts=>{
  const sorted=Array.from(new Map(pts.map(p=>[p.join(','),p])).values()).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const side=arr=>{const out=[];for(const p of arr){while(out.length>=2){const a=out.at(-2),b=out.at(-1);if((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])>1e-8)break;out.pop();}out.push(p);}out.pop();return out;};
  const ring=[...side(sorted),...side(sorted.reverse())];return [...ring,ring[0]];
 };
 return {
  collect(key,geometry,rows,Y,paving){
   const leaf=key.startsWith('west-door-normal186-box-'),drum=key==='westgate-centre-door-drum';
   if(!leaf&&!drum&&!['v30-box','v30-cyl16_1'].includes(key))return;
   for(let i=0;i<rows.length;i+=28){
    if(rows[i+21]!==54)continue;
    const m=rows.subarray(i,i+16),w=Math.hypot(m[0],m[2]),h=m[5],d=Math.hypot(m[8],m[10]),mat=rows[i+20];
    const plate=key==='v30-box'&&mat===10&&w>17&&w<18&&d>8&&d<9&&h<.25;let part;
    if(leaf&&w>1.25&&h>2.5&&d<.16)part='leaf';else if(drum)part='drum';
    else if(key==='v30-cyl16_1'&&mat===20&&h>3&&w<.2)part='column';else if(key==='v30-box'&&mat===24&&h>3)part='wing';
    else if(key==='v30-box'&&mat===20&&w<.21&&d>6&&h>2.8)part='pier';
    else if(key!=='v30-box'||mat!==10||!near(w,.270)||!near(d,.569)){if(!plate)continue;}
    const points=[],v=geometry().v;for(let j=0;j<v.length;j+=8){const p=Y.M.apply(m,[v[j],v[j+1],v[j+2],1]);points.push([p[0],p[2]]);}
    const ring=outline(points);
    if(plate){const y=m[13]+h/2,[a,b,c,d]=ring.map(([x,z])=>[x,y,z]);for(const tri of [[a,c,b],[a,d,c]]){paving(tri);slab.push(tri);}}
    else{rings.push(ring);if(part)counts[part]++;}
   }
  },
  packet(){if(slab.length!==2||counts.leaf!==6||counts.pier!==6||counts.wing!==6||counts.column!==4||counts.drum!==2)throw Error('Review West Gate passage geometry: '+JSON.stringify(counts)+' slab '+slab.length);return {rings,bounds:bounds(slab.flat())};},
  guides(Y,graph){
   const fitted=Y.WalkNetwork.walkingGraph(graph),guide={},points=slab.flat(),faces=pavingFaces({points:points.flat(),paving:[0,1,2,3,4,5]},bounds(points));
   const nodes=new Set(fitted.edges.filter(e=>e.source==='way/240825501').flatMap(e=>[e.a,e.b]));
   for(const e of fitted.edges){if(!nodes.has(e.a)&&!nodes.has(e.b))continue;const v=Y.CampusTerrain.warp('route-'+e.id,Y.Landscape42.warp(Y.Geo.ribbon(e.points,1.5,.32))).v,xyz=[];for(let j=0;j<v.length;j+=8)xyz.push([v[j],v[j+1],v[j+2]]);guide[e.id]=onFinishedPaving(xyz,faces);}
   return guide;
  }
 };
}
const westGateLionWalls=(()=>{
 const keys=new Set(['v30-westgate-native318-north','v30-westgate-native318-south']);
 const section=(v,y)=>{const edges=[];for(let i=0;i<v.length;i+=24){const pts=[];for(let n=0;n<3;n++){const a=i+n*8,b=i+(n+1)%3*8,ya=v[a+1],yb=v[b+1];if((ya<=y)===(yb<=y))continue;const t=(y-ya)/(yb-ya);pts.push([v[a]+t*(v[b]-v[a]),v[a+2]+t*(v[b+2]-v[a+2])]);}if(pts.length===2)edges.push(pts);}return edges;};
 const outerPoint=(edges,angle,y)=>{const dx=Math.cos(angle),dz=Math.sin(angle);let r=0;for(const [[x,z],[xx,zz]] of edges){const sx=xx-x,sz=zz-z,den=dx*sz-dz*sx;if(Math.abs(den)<1e-9)continue;const dist=(x*sz-z*sx)/den,along=(x*dz-z*dx)/den;if(along>=-1e-7&&along<=1.0000001)r=Math.max(r,dist);}if(r<.25||r>1.2)throw Error('West Gate lion pedestal section changed');return [dx*r,y,dz*r];};
 return {collect(key,geometry,rows,Y,floor,wall){
  if(!keys.has(key))return;if(rows.length!==28||rows[21]!==54)throw Error('Unexpected West Gate lion owner');
  const v=geometry().v,heights=[.27,.36],sections=heights.map(y=>section(v,y)),angles=Array.from({length:32},(_,i)=>i*Math.PI/16),pts=sections[0].flat(),xx=pts.map(p=>p[0]),zz=pts.map(p=>p[1]);
  for(const x of [Math.min(...xx),Math.max(...xx)])for(const z of [Math.min(...zz),Math.max(...zz)])angles.push((Math.atan2(z,x)+2*Math.PI)%(2*Math.PI));
  angles.sort((a,b)=>a-b);const rings=sections.map((edges,i)=>angles.map(a=>Y.M.apply(rows,[...outerPoint(edges,a,heights[i]),1]).slice(0,3)));
  for(let i=0;i<angles.length;i++){const j=(i+1)%angles.length;wall(54,[rings[0][i],rings[0][j],rings[1][j]]);wall(54,[rings[0][i],rings[1][j],rings[1][i]]);}
 }};
})();
function westBridgeGuides(graph,walkways){
 const sources=new Set(['way/835960151','way/970687416','way/1192032408']),guides={},p=walkways.points,indices=walkways.crossings;
 for(const edge of graph.edges){
  if(!sources.has(edge.source))continue;
  const [a,b]=edge.points,length=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length,half=.9;
  const x0=Math.min(a[0],b[0])-half,x1=Math.max(a[0],b[0])+half,z0=Math.min(a[1],b[1])-half,z1=Math.max(a[1],b[1])+half;
  const along=v=>(v[0]-a[0])*dx+(v[2]-a[1])*dz,across=v=>(v[2]-a[1])*dx-(v[0]-a[0])*dz,points=[];
  for(let i=0;i<indices.length;i+=3){
   const tri=[indices[i]*3,indices[i+1]*3,indices[i+2]*3];if(tri.every(k=>p[k]<x0)||tri.every(k=>p[k]>x1)||tri.every(k=>p[k+2]<z0)||tri.every(k=>p[k+2]>z1))continue;
   let poly=tri.map(k=>[p[k],p[k+1],p[k+2]]);for(const side of [along,v=>length-along(v),v=>half-across(v),v=>half+across(v)])poly=clip(poly,side);
   for(let j=2;j<poly.length;j++){const [u,v,w]=[poly[0],poly[j-1],poly[j]];if((v[2]-u[2])*(w[0]-u[0])-(v[0]-u[0])*(w[2]-u[2])>1e-9)for(const q of [u,v,w])points.push(...q.map(Math.fround));}
  }
  if(points.length)guides[edge.id]=points;
 }
 return guides;
}
const alumniBankContact=(()=>{
 const prefix='alumnibridge1131-',halfLength=11.25,shoulder=6.7,rise=1.21,tieIn=halfLength-4*(halfLength-shoulder)/32;
 const oldGrade=rise/(halfLength-shoulder),oldTop=x=>1.23-oldGrade*Math.max(0,Math.min(halfLength,Math.abs(x))-shoulder);
 const drop=oldGrade*(tieIn-shoulder),tangentDrop=oldGrade*tieIn/2;
 const top=x=>{const s=Math.abs(x);if(s>=tieIn)return oldTop(x);const t2=(s/tieIn)**2;return 1.23-t2*((2*drop-tangentDrop)+(tangentDrop-drop)*t2);};
 const displacement=x=>top(x)-oldTop(x),outerArch=6.7*7.5/10.54,archCentre=x=>Math.abs(x)<outerArch/2?0:Math.sign(x)*outerArch;
 const approachFaces=face=>{let polys=[face];const start=Math.min(...face.map(p=>p[0])),end=Math.max(...face.map(p=>p[0]));for(let at=Math.floor(start*2+1)/2;at<end;at+=.5){const next=[];for(const poly of polys)if(poly.some(p=>p[0]<at)&&poly.some(p=>p[0]>at))next.push(clip(poly,p=>at-p[0]),clip(poly,p=>p[0]-at));else next.push(poly);polys=next;}return polys;};
 function fitGeometry(key,getGeometry,rows){
  if(!key.startsWith(prefix)||rows[21]!==1131)return null;
  const part=key.slice(prefix.length);if(part==='scroll-head'||part==='pierced-baluster')return null;
  const arch=part.startsWith('arch-'),pier=part.startsWith('pier-'),bank=part==='bank-masonry',curb=part.startsWith('rail-');
  if(!arch&&!pier&&!bank&&!curb&&!/^(?:deck|slope--?1|stone-parapet|stone-carving)$/.test(part))return null;
  const geometry=getGeometry(),src=geometry.v,out=[],archMove=arch?displacement(archCentre(parseFloat(part.slice(5))*7.5/10.54)):0;
  for(let i=0;i<src.length;i+=24){
   const face=[0,8,16].map(j=>Array.from(src.subarray(i+j,i+j+8)));
   for(const poly of bank||curb?approachFaces(face):[face]){
    const points=poly.map(orig=>{const p=orig.slice(),x=p[0],y=p[1];if(arch&&Math.abs(y-(oldTop(x)-.22))>.001)p[1]+=archMove;else if(!(pier||bank)||y>-1.149)p[1]+=displacement(x);return p;});
    for(let k=2;k<poly.length;k++){
     const a=points[0],b=points[k-1],c=points[k],shifts=[a[1]-poly[0][1],b[1]-poly[k-1][1],c[1]-poly[k][1]];let normal=null;
     if(Math.max(...shifts)-Math.min(...shifts)>1e-8){const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...n);if(len>1e-12)normal=n.map(val=>val/len);}
     for(const p of [a,b,c])out.push(p[0],p[1],p[2],...(normal||p.slice(3,6)),p[6],p[7]);
    }
   }
  }
  return {...geometry,v:new Float32Array(out)};
 }
 return Y=>{
  const [a,b]=Y.CAMPUS.features.find(f=>f.properties.pickId===251).geometry.coordinates,dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),cx=(a[0]+b[0])/2,cz=(a[1]+b[1])/2;
  return {fitGeometry,fitRows(key,rows){
   const ring=key==='cyl8_1';if(!ring&&key!==prefix+'scroll-head'&&key!==prefix+'pierced-baluster')return false;
   let changed=false;for(let i=0;i<rows.length;i+=28){if(rows[i+21]!==1131||(ring&&Math.abs(rows[i+23]-.54)>.001))continue;const dy=displacement(ring?archCentre(((rows[i+12]-cx)*dx+(rows[i+14]-cz)*dz)/length):((rows[i+12]-cx)*dx+(rows[i+14]-cz)*dz)/length);if(dy){rows[i+13]+=dy;changed=true;}}return changed;
  }};
 };
})();
const beigongForecourt=(()=>{
 const origin=[-313.46021,-146.81154],u=[.015488,.999880],v=[-.999880,.015488],world=(a,b)=>[origin[0]+a*u[0]+b*v[0],origin[1]+a*u[1]+b*v[1]];
 const bounds=[-.12,9.2,-18.2,19.45],[back,front,north,south]=bounds,ring=[[north,front],[south,front],[south,.52],[1.335,.52],[1.335,back],[-1.335,back],[-1.335,.52],[north,.52],[north,front]].map(([a,b])=>world(a,b));
 const extent=[0,1].map(i=>[Math.min(...ring.map(p=>p[i])),Math.max(...ring.map(p=>p[i]))]),ranged=(x,z,ax)=>(x-origin[0])*ax[0]+(z-origin[1])*ax[1];
 const walls=new Set(['office105-entry163-panels','office105-entry163-frame','office105-entry163-glass','office105-entry163-return']);
 const stone=new Set(['v30-office105-stair-landing','office105-entry163-floor','v30-clipped-105-office-#adada2|10|0','v30-clipped-105-office-#c1c0b2|10|0']);
 const stairBox=m=>{const hw=Math.hypot(m[0],m[2])/2,c=Math.abs(ranged(m[12],m[14],u)),d=ranged(m[12],m[14],v);return d>2.4&&d<5.5&&Math.abs(c-hw-.65)<.025&&Math.abs(Math.hypot(m[8],m[10])-.67)<.03;};
 const section=tri=>{let p=tri;for(const [ax,edge,sign] of [[v,bounds[0],1],[v,bounds[1],-1],[u,bounds[2],1],[u,bounds[3],-1]]){const out=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],da=(ranged(a[0],a[2],ax)-edge)*sign,db=(ranged(b[0],b[2],ax)-edge)*sign;if(da>=0)out.push(a);if((da>0&&db<0)||(da<0&&db>0))out.push(a.map((x,k)=>x+(b[k]-x)*da/(da-db)));}p=out;}return p;};
 const roundToward=(val,dir)=>{const r=Math.fround(val);return (r-val)*dir>=0?r:Math.fround(r+dir*2**(Math.floor(Math.log2(Math.abs(val)))-23));};
 return {areas:()=>[{pickId:105,ring}],collect(key,geometry,rows,Y,floor,wall){
  if(key==='beigong-garden-rail'){const verts=geometry().v;for(let j=0;j<verts.length;j+=24){const h=[verts[j+1],verts[j+9],verts[j+17]];if(Math.min(...h)<.530||Math.max(...h)>.562||Math.max(...h)-Math.min(...h)<.02)continue;for(let i=0;i<rows.length;i+=28){const m=rows.subarray(i,i+28);wall(105,[0,8,16].map(k=>Y.M.apply(m,[verts[j+k],verts[j+k+1],verts[j+k+2],1]).slice(0,3)));}}return;}
  const ground=key==='campus-land-pond-ground-cut-2'||key==='site-walk-beigong-paving',isStone=stone.has(key),isDoor=walls.has(key),boxes=key==='v30-box',nosing=key==='beigong105-step-faces',upperSteps=key==='beigong105-door-steps',column=key==='v30-cyl16_1',protectedPart=key==='v30-office105-scan-dragons318'||key==='beigong105-stair-cheeks'||key==='beigong105-cover-frame'||key.startsWith('beigong105-cover-glass-');
  if(!ground&&!isStone&&!isDoor&&!boxes&&!nosing&&!upperSteps&&!protectedPart&&!column)return;
  let verts;
  for(let i=0;i<rows.length;i+=28){
   const m=rows.subarray(i,i+28);if(!ground&&m[21]!==105)continue;
   if(column&&(Math.abs(Math.abs(ranged(m[12],m[14],u))-1.58)>.03||Math.abs(ranged(m[12],m[14],v)-.55)>.03))continue;
   const steps=boxes&&stairBox(m),sill=boxes&&Math.abs(ranged(m[12],m[14],u))<.1&&Math.abs(ranged(m[12],m[14],v))<.5&&m[5]<.3&&Math.hypot(m[0],m[2])>2;if(boxes&&!steps&&!sill)continue;
   verts??=geometry().v;
   eachTri(m,verts,Y,(tri,normal,length,j)=>{
    if(tri.every(p=>p[0]<extent[0][0])||tri.every(p=>p[0]>extent[0][1])||tri.every(p=>p[2]<extent[1][0])||tri.every(p=>p[2]>extent[1][1])||length<1e-9)return;
    const doorSideBlock=upperSteps&&Math.abs(tri.reduce((s,p)=>s+ranged(p[0],p[2],u),0)/3)>1.56;
    const top=normal[1]>(nosing?1e-6:.85)*length&&!isDoor&&!protectedPart&&!column&&!doorSideBlock,barrier=protectedPart||doorSideBlock||!nosing&&!ground&&!upperSteps&&!steps&&!sill&&Math.abs(normal[1])<.20*length;
    if(!top&&!barrier)return;
    if(nosing&&normal[1]>.85*length){const rear=Math.min(verts[j+2],verts[j+10],verts[j+18]),high=Math.max(tri[0][1],tri[1][1],tri[2][1]);for(let k=0;k<3;k++)if(verts[j+k*8+2]===rear&&tri[k][1]===high){tri[k][0]=roundToward(tri[k][0],-Math.sign(v[0]));tri[k][2]=roundToward(tri[k][2],-Math.sign(v[1]));}}
    const p=section(tri);for(let k=2;k<p.length;k++){const face=[p[0],p[k-1],p[k]];if(top)floor(105,face);else wall(105,face);}
   });
  }
 }};
})();
const beigongEntranceWalk=(()=>{
 const owner=105,origin=[-303.98405,-180.6908],angle=.015488602403984619,u=[-Math.cos(angle),Math.sin(angle)],v=[-Math.sin(angle),-Math.cos(angle)];
 const world=(a,b)=>[origin[0]+a*u[0]+b*v[0],origin[1]+a*u[1]+b*v[1]],coord=(p,ax)=>(p[0]-origin[0])*ax[0]+(p[2]-origin[1])*ax[1];
 const lower=[5.012-1.55,5.012+1.55],terraceFront=1.1375990886738236,back=.01,approach=4.4,upperHalf=1.575;
 const root='office105-north-next-',stairs=new Set(['large-steps','small-steps','threshold'].map(p=>root+p)),stone='v30-clipped-105-office-#c1c0b2|10|0',path='footpaths-pond-ground-cut-6',barriers=new Set(['large-cheeks','frames','panels','glass'].map(p=>root+p));
 const clipped=(tri,b,emit)=>{let poly=tri;for(const [ax,edge,sign] of [[u,b[0],1],[u,b[1],-1],[v,b[2],1],[v,b[3],-1]]){if(poly.length<3)return;const next=[];let a=poly.at(-1),da=(coord(a,ax)-edge)*sign;for(const q of poly){const db=(coord(q,ax)-edge)*sign;if((da<0)!==(db<0))next.push(a.map((x,k)=>x+(q[k]-x)*da/(da-db)));if(db>=0)next.push(q);a=q;da=db;}poly=next;}for(let j=2;j<poly.length;j++)emit([poly[0],poly[j-1],poly[j]]);};
 return {
  areas:()=>[{pickId:owner,ring:[[-upperHalf,back],[lower[1],back],[lower[1],approach],[lower[0],approach],[lower[0],terraceFront],[-upperHalf,terraceFront],[-upperHalf,back]].map(p=>world(...p))}],
  fit(key,srcGeom,rows,Y){
   if(key!==root+'large-steps'||rows.length!==28||rows[21]!==owner)return null;
   const g=srcGeom(),src=g.v,levels=new Set();let toe=-Infinity;for(let i=0;i<src.length;i+=8){levels.add(src[i+1]);toe=Math.max(toe,src[i+2]);}
   const heights=Array.from(levels).sort((a,b)=>a-b);if(heights.length!==9)throw Error('Expected Beigong north flight with eight levels and a base');
   const road=world(5.012,toe),T=Y.CampusTerrain,ground=T.height(...road)+.12-T.objectHeight(owner,...road),inc=(heights[8]-ground)/8,fitted=new Map(heights.slice(1,-1).map((old,i)=>[old,ground+(i+1)*inc])),verts=Float32Array.from(src);
   for(let i=1;i<verts.length;i+=8)verts[i]=fitted.get(src[i])??src[i];return {...g,v:verts};
  },
  collect(key,geometry,rows,Y,court,wall){
   const ap=key===path,terrace=key===stone,barrier=barriers.has(key);if(!ap&&!terrace&&!barrier&&!stairs.has(key))return;
   const verts=geometry().v;
   for(let i=0;i<rows.length;i+=28){
    if(!ap&&rows[i+21]!==owner)continue;const m=rows.subarray(i,i+16);
    for(let j=0;j<verts.length;j+=24){
     if(ap&&(Math.max(verts[j],verts[j+8],verts[j+16])<-311||Math.min(verts[j],verts[j+8],verts[j+16])>-307||Math.max(verts[j+2],verts[j+10],verts[j+18])<-186||Math.min(verts[j+2],verts[j+10],verts[j+18])>-183))continue;
     const tri=[0,8,16].map(k=>Y.M.apply(m,[verts[j+k],verts[j+k+1],verts[j+k+2],1]).slice(0,3)),normal=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0])),len=Math.hypot(...normal);
     if(len<1e-9)continue;if(barrier){if(Math.abs(normal[1])<.05*len)wall(owner,tri);continue;}
     const top=normal[1]>.95*len;
     if(ap){if(top)clipped(tri,[...lower,3.39,approach],t=>court(owner,t));}
     else if(terrace){if(!top&&Math.abs(normal[1])>=.05*len)continue;if(top){clipped(tri,[upperHalf,lower[1],back,terraceFront+.001],t=>court(owner,t));clipped(tri,[-upperHalf,upperHalf,1.11,terraceFront+.001],t=>court(owner,t));}else clipped(tri,[-upperHalf,lower[1],back,terraceFront+.001],t=>wall(owner,t));}
     else if(top){if(key===root+'threshold')clipped(tri,[-1.5,1.5,back,.18],t=>court(owner,t));else court(owner,tri);}
    }
   }
  }
 };
})();
const shaoyuanRestaurantWalk=(()=>{
 const p='032-restaurant-candidate-',floors=new Set(['steps','runner','landing'].map(s=>p+s)),walls=new Set(['side-walls','piers','glass','door-frames'].map(s=>p+s).concat('shaoyuan124-planter'));
 return {collect(key,geometry,rows,Y,floor,wall,paving){const sup=floors.has(key);if(!sup&&!walls.has(key))return;const v=geometry().v;for(let i=0;i<rows.length;i+=28)if(rows[i+21]===124)eachTri(rows.subarray(i,i+16),v,Y,(tri,n,len)=>{if(!len)return;if(sup&&n[1]>.99*len)paving(tri);if(!sup&&Math.abs(n[1])<.01*len)wall(124,tri);});}};
})();
function shaoyuanRestaurantGuide(Y,graph,walkways,gradedRoute){
 const edge=graph.edges.find(e=>e.source===Y.ShaoyuanRestaurantApproach.source);if(!edge)return {};
 const graded=gradedRoute(edge.id),xyz=[];for(let i=0;i<graded.length;i+=8)xyz.push([graded[i],graded[i+1],graded[i+2]]);
 const faces=pavingFaces(walkways,bounds(xyz)),top=({tri})=>tri.every(p=>Math.abs(p[1]-tri[0][1])<1e-6)?tri[0][1]:-Infinity;
 return {[edge.id]:onFinishedPaving(xyz,faces.sort((a,b)=>top(b)-top(a)))};
}
const changchunDiningPavement={
 sourceKey:'footpaths-pond-ground-cut-6',asphaltKey:'changchun-dining-west-asphalt',
 partition(geometry,network){
  const way='way/1150086655',southNode=[-555.108,-47.823],northNode=[-560.531,-85.130],start=18;
  const edge=network.edges.find(e=>e.source===way&&e.points.length===2&&e.points.every(([x,z],i)=>Math.hypot(x-[northNode,southNode][i][0],z-[northNode,southNode][i][1])<.01));
  if(!edge||edge.w!==2.4)throw Error('Review the mapped Changchun dining west aisle');
  const [a,b]=edge.points,ux=(b[0]-a[0])/edge.length,uz=(b[1]-a[1])/edge.length,half=edge.w/2,station=(x,z)=>(x-a[0])*ux+(z-a[1])*uz,offset=(x,z)=>(z-a[1])*ux-(x-a[0])*uz;
  const minX=Math.min(a[0],b[0])-half-1,maxX=Math.max(a[0],b[0])+half+1,minZ=Math.min(a[1],b[1])-half-1,maxZ=Math.max(a[1],b[1])+half+1;
  const input=geometry.v,parts=[],fan=poly=>{const out=[];for(let j=2;j<poly.length;j++)out.push(...poly[0],...poly[j-1],...poly[j]);return out;};
  for(let i=0;i<input.length;i+=24){
   const x=input[i],z=input[i+2];if(x<minX||x>maxX||z<minZ||z>maxZ)continue;
   const tri=[0,8,16].map(j=>input.subarray(i+j,i+j+8)),st=tri.map(p=>station(p[0],p[2]));
   if(Math.min(...st)<-.005||Math.max(...st)<=start||Math.max(...st)>edge.length+half||tri.some(p=>Math.abs(offset(p[0],p[2]))>half+.005))continue;
   const north=[],south=[];for(let j=0;j<3;j++){const k=(j+2)%3,p=tri[k],r=tri[j],s=st[k],t=st[j];if((s<start)!==(t<start)){const lo=s<t?p:r,hi=s<t?r:p,f=(start-Math.min(s,t))/Math.abs(t-s),cr=lo.map((n,ax)=>n+(hi[ax]-n)*f);north.push(cr);south.push(cr);}(t<start?north:south).push(r);}
   parts.push({at:i,north:fan(north),south:fan(south)});
  }
  if(parts.length!==4)throw Error('Review the delivered triangles at the Changchun dining aisle');
  const kept=new Float32Array(input.length+parts.reduce((n,p)=>n+p.north.length-24,0)),asphalt=[];let read=0,write=0;
  for(const p of parts){kept.set(input.subarray(read,p.at),write);write+=p.at-read;kept.set(p.north,write);write+=p.north.length;read=p.at+24;asphalt.push(...p.south);}
  kept.set(input.subarray(read),write);return {path:{...geometry,v:kept},asphalt:{v:Float32Array.from(asphalt),detailWidth:geometry.detailWidth||0}};
 }
};
const diningWestWalk=(()=>{
 const hospital=[353.486,-406.764,-2.39],shao=[-379.475,153.205,Math.atan2(-1.155,-25.723)];
 const world=([x,z,r],u,v)=>[x+u*Math.cos(r)+v*Math.sin(r),z-u*Math.sin(r)+v*Math.cos(r)],local=([x,z,r],p)=>{const dx=p[0]-x,dz=p[1]-z;return [dx*Math.cos(r)-dz*Math.sin(r),dx*Math.sin(r)+dz*Math.cos(r)];};
 const floors17=new Set(['hospital17-vestibule-floor','hospital17-entrance-approach']),walls17=new Set(['hospital17-vestibule-side','hospital17-door-leaf','site-chengfu17-box']);
 return {
  areas(){const p=(x,z)=>world(hospital,x,z),s=(x,z)=>world(shao,x,z),a=[p(-2.48,.14),p(-2.48,1.25),[343.393,-417.97],[343.702,-413.03],p(2.48,1.25),p(2.48,.14)],b=[s(-5.40,1.10),s(-.04,1.10),s(-.04,-7.49),s(-5.40,-7.49)];return [{pickId:17,ring:[...a,a[0]]},{pickId:190,ring:[...b,b[0]]}];},
  collect(key,geometry,rows,Y,floor,wall){
   const shaoBox=key==='site-shaoyuan190-box';if(!shaoBox&&!floors17.has(key)&&!walls17.has(key))return;
   const id=shaoBox?190:17,base=Y.CampusTerrain.objectHeight(id,0,0),v=geometry().v;
   for(let i=0;i<rows.length;i+=28){
    if(rows[i+21]!==id)continue;const m=rows.subarray(i,i+16);let isFloor=floors17.has(key),isWall=walls17.has(key);
    if(shaoBox){const [u,z]=local(shao,[m[12],m[14]]),y=m[13]-base,lo=y-m[5]/2,hi=y+m[5]/2;if(u>=0||z<-7.76||z>1.12)continue;isFloor=hi<=.66&&hi>.03&&m[0]*m[0]+m[2]*m[2]>25;isWall=lo>=.63&&lo<.68&&hi>1.16&&u<-3.61||lo>=.63&&lo<.68&&Math.abs(hi-3.98)<.05&&z>-.55||hi>2.90&&z<-7.50&&Math.abs(u+1.99)<1.50;}
    if(isFloor||isWall)eachTri(m,v,Y,(tri,n,len)=>{if(isFloor&&n[1]>.8*len)floor(id,tri);if(isWall&&Math.abs(n[1])<.25*len)wall(id,tri);});
   }
  }
 };
})();
const diningSouthWalk=(()=>{
 const owners=new Map([['yiyuan46-lower-tread',46],['yiyuan46-porch-guards',46],['yiyuan46-platform-box',46],['yiyuan46-threshold-box',46],...['door-glass','fixed-glass','door-lower-panel','fixed-lower-panel','central-stone','stone-pier'].map(p=>['yiyuan46-'+p+'-box',46]),['xuewu128-focus-door-pier',128],['035-east-main-035-entrance-box',128],['035-east-main-035-entrance-035-threshold-box',128],['053-face-1-053-east-canopy-user-confirmed-box',179],['053-face-1-053-east-canopy-user-confirmed-cyl8_1',179],['053-face-1-box',179],['053-face-2-box',179]]);
 return {owners,part(key,rows,i){
  const owner=owners.get(key);if(!owner||rows[i+21]!==owner)return null;
  if(owner===46)return key==='yiyuan46-lower-tread'||key==='yiyuan46-platform-box'||key==='yiyuan46-threshold-box'?'landing':'wall';
  const h=rows[i+5],w=Math.hypot(rows[i],rows[i+2]),d=Math.hypot(rows[i+8],rows[i+10]);
  if(owner===128)return key==='xuewu128-focus-door-pier'?'wall':near(h,.20)&&(key.endsWith('-threshold-box')||near(d,2.20))?'landing':rows[i+20]===5?'wall':null;
  if(key.endsWith('-cyl8_1'))return 'wall';if(key==='053-face-1-box'||key==='053-face-2-box')return rows[i+20]===5&&w>4?'wall':null;
  return near(w,7.34)&&(near(d,1.94)||near(d,.35))?'stair':near(w,1)&&near(h,4.34)?'wall':null;
 }};
})();
const zhihuaWestEntrance=(()=>{
 const step='zh38-west-long-stair',slab='zh38-west-entry-platform',bed='zh38-west-planter',shrubs='zh38-west-planter-foliage',column='zh38-west-entry-column';
 const inner=4.9,outer=12.6,half=29.55/2,intervals=[[-outer,-inner],[inner,outer]],bedIntervals=[[0,inner],[outer,half]],fittedKeys=new Set([step,bed,shrubs,column]);
 const appendMesh=(out,src,centre,scale)=>{for(let j=0;j<src.length;j+=8){const n=scale.map((s,k)=>src[j+3+k]/s),len=Math.hypot(...n)||1;out.push(...centre.map((c,k)=>c+scale[k]*src[j+k]),...n.map(v=>v/len),src[j+6],src[j+7]);}};
 const shrubCrown=(Y,random)=>{const g=Y.Geo.sphere(8,5,.18);for(let i=0;i<40;i++){const angle=(i+random()*.4)*2.39996,y=.12+.83*random(),ring=Math.sqrt(1-y*y),dx=Math.cos(angle),dz=Math.sin(angle),a=[dx*ring*.92,y*.95,dz*ring*.92],reach=.18+.16*random(),h=.06+.05*random(),tip=[a[0]+dx*reach,a[1]+.2*random(),a[2]+dz*reach],mid=[(a[0]+tip[0])/2,(a[1]+tip[1])/2+.035,(a[2]+tip[2])/2];g.tri(a,[mid[0]-dz*h,mid[1]-.04,mid[2]+dx*h],tip);g.tri(a,tip,[mid[0]+dz*h,mid[1]-.04,mid[2]-dx*h]);}return g.v;};
 return {
  fit(key,sourceMesh,rows,Y){
   if(!fittedKeys.has(key))return null;const source=sourceMesh(),out=[];
   if(key===column){appendMesh(out,source.v,[0,0,0],[.48/.27,1,.54/.35]);return {...source,v:Float32Array.from(out)};}
   if(key===step){for(const [a,b] of intervals)appendMesh(out,source.v,[(a+b)/(4*half),0,0],[(b-a)/(2*half),1,1]);return {...source,v:Float32Array.from(out)};}
   if(rows.length!==56||rows[21]!==187||rows[49]!==187)throw Error('Review Zhihua planting bed registration');
   const x=(rows[12]+rows[40])/2,z=(rows[14]+rows[42])/2,foliage=key===shrubs,depth=1.97;
   for(let i=0;i<rows.length;i+=28){const m=rows.subarray(i,i+16),w=Math.hypot(m[0],m[2]),d=Math.hypot(m[8],m[10]),side=Math.sign((m[12]-x)*m[0]+(m[14]-z)*m[2]);m[12]=x+1.18*m[8]/d;m[14]=z+1.18*m[10]/d;for(const k of [0,2]){m[k]*=side/w;m[k+8]*=side/d;}m[5]=1;m[13]=0;if(foliage)rows.set(Y.M.color('#566746'),i+16);}
   const random=Y.M.rng(187);
   for(const [a,b] of bedIntervals){
    if(!foliage){appendMesh(out,source.v,[(a+b)/2,.4375,0],[b-a,.945,depth]);continue;}
    const count=Math.ceil((b-a)/.7),spacing=(b-a)/count;
    for(let i=0;i<count;i++)for(const side of [-1,1]){const px=a+(i+.48+.16*(random()-.5))*spacing,pz=side*(.28+.07*random()),r=.20+.15*random();appendMesh(out,shrubCrown(Y,random),[px,.99,pz],[spacing*.63,r,.38+.13*random()]);}
   }
   return {...source,v:Float32Array.from(out)};
  },
  collect(key,geometry,rows,Y,court,wall,paving){
   const floor=key===step||key===slab,glazing=key==='zh38-window-glass';if(!floor&&key!==column&&key!==bed&&key!=='zhihua187-door-metal'&&!glazing)return;
   const v=geometry().v;for(let i=0;i<rows.length;i+=28){if(rows[i+21]!==187)continue;const m=rows.subarray(i,i+16);if(glazing&&(Math.abs(m[5]-3.02)>.001||Math.abs(Math.hypot(m[0],m[2])-3.42)>.001||m[8]>=-.99*Math.hypot(m[8],m[10])))continue;eachTri(m,v,Y,(tri,n,len)=>{if(floor&&n[1]>.99*len)paving(tri);else if(!floor)wall(187,tri);});}
  }
 };
})();
const dorm43EastRamp=(()=>{
 const prefix='055-face-1-055-east-entry-photo-association-provisional-',upper=prefix+'055-ramp-3.3-0.2',lower=prefix+'055-ramp-3.3-1.96',box=prefix+'box',rail=prefix+'cyl8_1',porchFaces=new Map();
 return {
  prefix,
  fitLanding(key,rows){if(key!==box)return false;for(let i=0;i<rows.length;i+=28){const m=rows.subarray(i,i+16),w=Math.hypot(m[0],m[2]);if(rows[i+21]!==182||!near(w,6.4)||!near(m[5],.72)||!near(Math.hypot(m[8],m[10]),1.64))continue;for(const j of [0,2]){m[12+j]-=.15*m[j]/w;m[j]*=6.1/w;}return true;}return false;},
  collect(key,geometry,rows,Y,court,wall,paving){
   if(key!==upper&&key!==lower&&key!==box&&key!==rail)return;const v=geometry().v;
   for(let i=0;i<rows.length;i+=28){
    if(rows[i+21]!==182)continue;const m=rows.subarray(i,i+16);
    if(key===box&&!near(m[13]-m[5]/2,Y.CampusTerrain.objectHeight(182,m[12],m[14])))continue;if(key===rail&&near(m[5],1))continue;
    const depth=Math.hypot(m[8],m[10]),porch=key===upper?'upper':key===box&&near(depth,1.64)?'landing':key===box&&near(depth,3.06)?'turn':null,corners=new Map();
    eachTri(m,v,Y,(tri,n,len)=>{if(key===rail){wall(182,tri);return;}if(!len)return;if(n[1]>.98*len){if(porch){court(182,tri);for(const [x,,z] of tri)corners.set(x+','+z,[x,z]);}paving(tri);}else if(Math.abs(n[1])<.01*len)wall(182,tri);});
    if(corners.size){const ring=[...corners.values()],x=ring.reduce((s,p)=>s+p[0],0)/ring.length,z=ring.reduce((s,p)=>s+p[1],0)/ring.length;ring.sort((a,b)=>Math.atan2(a[1]-z,a[0]-x)-Math.atan2(b[1]-z,b[0]-x));porchFaces.set(porch,{pickId:182,ring:[...ring,ring[0]]});}
   }
  },
  areas:()=>[...porchFaces.values()]
 };
})();
const marketWestStair=(()=>{
 const owner=876,boxes='151-west-exterior-stair-box',rails='151-west-exterior-stair-cyl8_1',headWall='151-body-14-box';
 return {
  fitSteps(key,rows,Y){
   if(key!==boxes)return false;const treads=[];for(let i=0;i<rows.length;i+=28)if(rows[i+21]===owner&&rows[i+20]===24)treads.push(rows.subarray(i,i+16));
   if(treads.length!==16)return false;treads.sort((a,b)=>a[5]-b[5]);const first=treads[0],last=treads.at(-1),depth=Math.hypot(last[8],last[10]);
   if(Math.abs(depth-(7/16+.015))>.001)return false;
   const toeX=first[12]-first[8]/2,toeZ=first[14]-first[10]/2,T=Y.CampusTerrain,toe=T.ground(toeX,toeZ)+.08-T.objectHeight(owner,toeX,toeZ),top=last[13]+last[5]/2;
   for(let i=0;i<treads.length-1;i++){const m=treads[i],bottom=m[13]-m[5]/2,h=toe+(top-toe)*(i+1)/treads.length-bottom;m[5]=h;m[13]=bottom+h/2;}
   const ext=11.196-(3.65+7+.015/2);for(const j of [8,10]){const along=last[j]/depth;last[j+4]+=along*ext/2;last[j]+=along*ext;}return true;
  },
  collect(key,geometry,rows,Y,court,wall,paving){
   if(key!==boxes&&key!==rails&&key!==headWall)return;const v=geometry().v;
   for(let i=0;i<rows.length;i+=28){if(rows[i+21]!==owner)continue;const tread=key===boxes&&rows[i+20]===24,m=rows.subarray(i,i+16);for(let j=0;j<v.length;j+=24){const tri=[0,8,16].map(k=>Y.M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));if(tread){if(v[j+4]>.99)paving(tri);else if(Math.abs(v[j+4])<.01)wall(owner,tri);}else wall(owner,tri);}}
  },
  areas:()=>[]
 };
})();
function weixiuBridgeSurfaces(Y){
 const F=Y.Footprints,features=Y.CAMPUS.features,ways=features.filter(f=>f.properties.kind==='road'&&f.geometry.type==='LineString');
 const tags=new Set(['way/1159153756','way/1159153759']),bridges=ways.filter(f=>tags.has(f.properties.id)&&f.properties.tags.bridge==='yes'&&f.properties.tags.layer==='1');
 if(bridges.length!==2)throw Error('The mapped Weixiu service bridges changed');
 const ring=features.find(f=>f.properties.id==='way/1030346272'&&f.properties.pickId===866).geometry.coordinates[0];
 const sign=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]),same=(a,b)=>a[0]===b[0]&&a[1]===b[1],heads=bridges.flatMap(f=>[f.geometry.coordinates[0],f.geometry.coordinates.at(-1)]),faces=[];
 const add=(road,first,last,bridge)=>{const verts=Y.Geo.ribbon(road.geometry.coordinates,road.properties.width,.12,false).v;for(let k=48*first;k<48*last;k+=24){const tri=[0,8,16].map(n=>[verts[k+n],verts[k+n+2]]),w=Math.sign(sign(...tri)),sides=tri.map((a,i)=>{const b=tri[(i+1)%3],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return p=>w*sign(a,b,p)/l;}),xs=tri.map(p=>p[0]),zs=tri.map(p=>p[1]);faces.push({bridge,source:road.properties.id,box:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],sides});}};
 for(const road of bridges)add(road,0,road.geometry.coordinates.length-1,true);
 for(const road of ways){if(tags.has(road.properties.id))continue;const line=road.geometry.coordinates;if(heads.some(p=>same(p,line[0])))add(road,0,1,false);if(heads.some(p=>same(p,line.at(-1))))add(road,line.length-2,line.length-1,false);}
 const eps=.00012,west=Math.min(...faces.map(f=>f.box[0]))-eps,north=Math.min(...faces.map(f=>f.box[1]))-eps,east=Math.max(...faces.map(f=>f.box[2]))+eps,south=Math.max(...faces.map(f=>f.box[3]))+eps;
 const containsWater=tri=>{if(tri.some(p=>F.insideRing(p,ring)))return true;for(let j=1;j<ring.length;j++){const a=ring[j-1],b=ring[j];if(tri.every((p,i)=>sign(p,tri[(i+1)%3],a)>=0)||tri.every((p,i)=>sign(p,tri[(i+1)%3],a)<=0))return true;for(let i=0;i<3;i++){const p=tri[i],q=tri[(i+1)%3];if(sign(p,q,a)*sign(p,q,b)<0&&sign(a,b,p)*sign(a,b,q)<0)return true;}}return false;};
 return function identify(verts,k){
  const x=verts[k],z=verts[k+2];if(x<west||x>east||z<north||z>south)return null;
  const tri=[0,8,16].map(n=>[verts[k+n],verts[k+n+2]]);
  for(const face of faces){const [x0,z0,x1,z1]=face.box;if(x<x0-eps||x>x1+eps||z<z0-eps||z>z1+eps)continue;if(!tri.every(p=>face.sides.every(s=>s(p)>=-eps)))continue;if(face.bridge||containsWater(tri))return face.source;}
  return null;
 };
}
module.exports={westGatePassage,westGateLionWalls,westBridgeGuides,alumniBankContact,beigongForecourt,beigongEntranceWalk,shaoyuanRestaurantWalk,shaoyuanRestaurantGuide,changchunDiningPavement,diningWestWalk,diningSouthWalk,zhihuaWestEntrance,dorm43EastRamp,marketWestStair,weixiuBridgeSurfaces};
