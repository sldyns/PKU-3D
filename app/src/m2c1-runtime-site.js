/* Consolidated Stage-2 site builders, terrain/route hooks, and focal entrances. */
(function(Y){
'use strict';
const {M,Geo,Geo:G,Footprints:F}=Y,TAU=2*Math.PI;
const fnv=a=>{
 const f=a instanceof Float32Array?a:Float32Array.from(a),w=new Uint32Array(f.buffer,f.byteOffset,f.length);
 let h=2166136261;for(let i=0;i<w.length;i++)h=Math.imul(h^w[i],16777619);return h>>>0;
};
const makeBld=(e,id)=>Object.assign(Object.create(Y.Builder.prototype),{e,cache:{},origin:[0,0,0],rotation:0,id,anim:0});
const addBox=(g,x,y,z,w,h,d)=>{
 const v=G.box().v;for(let i=0;i<v.length;i+=8)g.v.push(x+w*v[i],y+h*v[i+1],z+d*v[i+2],v[i+3],v[i+4],v[i+5],v[i+6],v[i+7]);
};
const polyClip=(poly,dist)=>{
 const out=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],da=dist(a),db=dist(b);
  if(da>=0)out.push(a);
  if((da>=0)!==(db>=0)){const t=da/(da-db);out.push(a.map((v,k)=>v+t*(b[k]-v)));}
 }
 return out;
};
const dropRows=(rows,spatial,geometry,skipSet)=>{
 const count=rows.length/28-skipSet.size,data=new Float32Array(count*28),stride=spatial?spatial.length/(rows.length/28):0;
 const bounds=spatial?new Float32Array(count*stride):null;
 for(let i=0,j=0;i<rows.length/28;i++)if(!skipSet.has(i)){
  data.set(rows.subarray(i*28,(i+1)*28),j*28);
  if(bounds)bounds.set(spatial.subarray(i*stride,(i+1)*stride),j*stride);
  j++;
 }
 return {data,geometry,spatial:bounds,count};
};
const frame2D=(cx,cz,r)=>{
 const c=Math.cos(r),s=Math.sin(r);
 return {c,s,world:(u,v)=>[cx+c*u+s*v,cz-s*u+c*v],local:(x,z)=>{const dx=x-cx,dz=z-cz;return[c*dx-s*dz,s*dx+c*dz];}};
};

// 1. Eager Exports (LiMemorialWalk, KaiyuanXiezhi, NewSunTablet, NewSunBridge, AlumniSpring, CentennialPorch)
{
 const src='way/1151417013';
 Y.LiMemorialWalk={source:src,guideWidth:.9,passage(edge){
  if(edge.source!==src)return null;
  const site=Y.CAMPUS.features.find(f=>f.properties.pickId===1111);if(!site)return null;
  const {centre:[x,z],rotation}=site.properties,{c,s,world}=frame2D(x,z,rotation);
  const a=edge.points[0],b=edge.points.at(-1),st=p=>(p[0]-x)*s+(p[1]-z)*c;
  if(Math.max(st(a),st(b))<5.4||Math.min(st(a),st(b))>-4.35)return null;
  const bends=[world(0,5.4),world(-2.7,3),world(-2.7,-2.8),world(0,-4.35)];
  return [a,...(st(a)>st(b)?bends:bends.reverse()),b];
 }};
}
{
 const id=1346,point=[267.15,-161.75],turn=-Math.PI/2+.033;
 const road=Y.CAMPUS.features.find(f=>f.properties.id==='way/33278312');
 const near=road.geometry.coordinates.slice(1).map((b,i)=>{
  const a=road.geometry.coordinates[i],dx=b[0]-a[0],dz=b[1]-a[1];
  const t=Math.max(0,Math.min(1,((point[0]-a[0])*dx+(point[1]-a[1])*dz)/(dx*dx+dz*dz)));
  return [a[0]+t*dx,a[1]+t*dz];
 }).sort((a,b)=>Math.hypot(a[0]-point[0],a[1]-point[1])-Math.hypot(b[0]-point[0],b[1]-point[1]))[0];
 const feature={type:'Feature',properties:{id:'site/kaiyuan-fa-su',pickId:id,kind:'heritage',
  name:'法·塑（獬豸）',label:'法·塑（獬豸）',category:'园林',aliases:['法塑','法学院獬豸','法兽','凯原楼西门'],
  centre:point,bounds:[point[0]-1.54,point[1]-1.18,point[0]+1.54,point[1]+1.18],height:3.16,floors:0,displayRadius:3.5,
  frontAngle46:-1.05,walkApproach:{p:near,yaw:Math.atan2(point[0]-near[0],near[1]-point[1]),pitch:0},
  tags:{tourism:'artwork',artwork_type:'sculpture'},source:'北京大学法学院、学院活动合影及 Harryswordsman 实拍',
  url:'https://www.law.pku.edu.cn/xwzx/xwdt/29396.htm',heightSource:'据人物、石台及独角比例估算',
  confidence:'photo-and-site-fit',scopeNote:'1992级校友捐赠，位于凯原楼西北侧、西门外。独角、三角形石兽和承座参考两个方向的照片。绿带内位置、尺寸及背面形态为估算。'},
  geometry:{type:'Point',coordinates:point}};
 const existing=Y.CAMPUS.features.find(f=>f.properties.id===feature.properties.id);
 if(!existing){
  if(Y.CAMPUS.features.some(f=>f.properties.pickId===id))throw Error('Fa Su picking identifier already in use');
  Y.CAMPUS={...Y.CAMPUS,features:[...Y.CAMPUS.features,feature]};
 }
 Y.KaiyuanXiezhi={feature:existing||feature,emit(engine){
  const soil=Y.Landscape42.elevation(...point)-.20,shape=Y.KaiyuanXiezhiShape(),m=M.transform([point[0],soil,point[1]],[1,1,1],turn);
  engine.add('kaiyuan-xiezhi-plinth',shape.plinth,m,'#c0b6a8',[10,id,0,.33]);
  engine.add('kaiyuan-xiezhi-animal',shape.animal,m,'#cfc9bb',[10,id,0,.34]);
  shape.plant(engine,point,turn,id);
 }};
}
Y.NewSunTablet={
 u:61.22,v:58.61,north:{u:61.34,v:3.90,height:1.636},width:4.12,height:4.12*300/652,bottom:.82,
 bed:{back:-.12,front:1.08,half:3.76,top:.54},
 bedRing({u,v}){
  const {back,front,half}=this.bed;
  return [[back,-half],[back,half],[front,half],[front,-half],[back,-half]].map(([x,z])=>Y.StudentCenterSouth46.world([u+x,v+z]));
 },
 approach(north,aspect){
  const {u,v}=north?this.north:this,dist=Math.max(4.3,4.45/aspect),world=Y.StudentCenterSouth46.world;
  const p=world([u+.323+dist,v]),q=world([u+.323,v]),eye=.158+1.68,centre=this.bottom+(north?this.north.height:this.height)/2;
  return {p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:Math.atan2(centre-eye,dist)};
 }
};
Y.NewSunBridge={
 front:61.01,back:58.64,centre:28.713,width:12.5,going:.65,floor:.20,rise:.285,
 inner:{front:48.40,back:47.24,going:.58,rise:.255,floor:1.34,count:2},
 topAt(u){return this.floor+this.rise*(1+Math.min(3,Math.max(0,Math.floor((this.front-u)/this.going))));},
 inFlight(x,z){
  if(x<82||x>100||z<478||z>494)return false;
  const [u,v]=Y.StudentCenterSouth46.local([x,z]);
  return Math.abs(v-this.centre)<this.width/2-.27&&((u>=this.back-.24&&u<=this.front+.30)||(u>=this.inner.back-.24&&u<=this.inner.front+.30));
 }
};
{
 const {frame:hall,sourceFrame}=Y.Hall45Entry,{c,s}=frame2D(hall.centre[0],hall.centre[1],hall.r);
 const world=(x,z)=>{
  const u=(x-sourceFrame.centre[0])*(hall.w-.15)/sourceFrame.w,v=(z-sourceFrame.centre[1])*(hall.d-.15)/sourceFrame.d;
  return [hall.centre[0]+c*u+s*v,hall.centre[1]-s*u+c*v];
 };
 const local=[-.5,83.4],centre=world(...local),p=world(local[0],96),frame=Y.CAMPUS.frame;
 const coords=[[116.3048196,39.9882868],[116.3048182,39.9883037],[116.3048491,39.9883263],[116.3049184,39.9883331],[116.3049478,39.9882970],[116.3049493,39.9882642],[116.3048948,39.9882342],[116.3048329,39.9882552]]
  .map(([lon,lat])=>[(lon-frame.origin[0])*frame.metresPerLongitudeDegree,(frame.origin[1]-lat)*frame.metresPerLatitudeDegree]);
 const xs=coords.map(v=>v[0]),zs=coords.map(v=>v[1]),id='way/1157945333';
 const feature={type:'Feature',geometry:{type:'Polygon',coordinates:[[...coords,coords[0]]]},
  properties:{id,pickId:1343,kind:'heritage',category:'园林',name:'校友泉',label:'校友泉',aliases:['百讲广场喷泉','百周年纪念讲堂喷泉'],
   tags:{amenity:'fountain',name:'百讲广场喷泉'},centre,bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],
   height:.62,floors:0,displayRadius:7,frontAngle46:hall.r,walkApproach:{p,yaw:Math.atan2(centre[0]-p[0],p[1]-centre[1]),pitch:-.10},
   url:'https://www.openstreetmap.org/way/1157945333',source:'北京大学校友泉落成记录、公开地图与广场照片',
   summary:'百讲广场南端的砚台形喷泉，1987 级校友捐建。',
   scopeNote:'蓄水时可见讲堂倒影。冬季照片中可见宽石沿、凹入的砚池和浅色出水口。泉体尺寸按地图与照片拟合。',
   references:[{title:'北京大学校友泉落成记录',url:'https://news.pku.edu.cn/xwzh/129-199288.htm'}],confidence:'mapped-site-and-photographic-fit'}};
 const existing=Y.CAMPUS.features.find(f=>f.properties.id===id);
 if(!existing){
  if(Y.CAMPUS.features.some(f=>f.properties.pickId===1343))throw Error('Alumni Spring picking identifier is in use');
  Y.CAMPUS={...Y.CAMPUS,features:[...Y.CAMPUS.features,feature]};
 }
 Y.AlumniSpring={feature:existing||feature,world,local,width:6.28,depth:6.12,radius:1.77,depthRadius:1.42};
 const porch=[[-32.65,25.79],[32.65,25.79],[32.65,30.10],[34.5,30.10],[34.5,34.10],[-34.5,34.10],[-34.5,30.10],[-32.65,30.10],[-32.65,25.79]].map(q=>world(...q));
 const front=34.08,westFront=-34.3+(-49+34.3)*(front-30.1)/(43.7-30.1),eastFront=34.3+(51.3-34.3)*(front-30.1)/(49.4-30.1);
 const plaza={height:.205,boundary:[[-49,43.7],[westFront,front],[eastFront,front],[51.3,49.4],[16.3,94.7],[7,101],[-5.8,101],[-16.7,95.2],[-48.5,53.7]]};
 const beds='way/1157945332',gallery='way/1160812166',planterCorner=[76.291,419.688],innerStone=world(-8.75,86.75);
 const galleryEnds=[[82.047,368.868],[69.203,369.412]],galleryBends=[world(45.827,48.396),world(35.641,36.768)];
 const same=(q,r)=>Math.hypot(q[0]-r[0],q[1]-r[1])<.001;
 function passage(source,points){
  if(source===beds&&points.some(q=>same(q,planterCorner)))return points.map(q=>same(q,planterCorner)?innerStone:q);
  if(source!==gallery)return null;
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],fwd=same(a,galleryEnds[0])&&same(b,galleryEnds[1]);
   if(fwd||same(a,galleryEnds[1])&&same(b,galleryEnds[0]))return [...points.slice(0,i),...(fwd?galleryBends:galleryBends.slice().reverse()),...points.slice(i)];
  }
  return null;
 }
 for(const f of Y.CAMPUS.features){
  if(f.properties.id!==beds&&f.properties.id!==gallery)continue;
  const pts=passage(f.properties.id,f.geometry.coordinates);
  if(pts)f.properties.modelPlan={type:'LineString',coordinates:pts};
 }
 Y.CentennialPorch={walkArea:{pickId:45,ring:porch},plaza,passage};
}

// 2. IslandGround, NongyuanTreads, LakeIslandBridgeGuide, BridgeGuides
{
 const land=Y.Landscape42,original=land.elevation,originalWalk=land.walkElevation;
 const ring=land.sourceIsland.coordinates[0],rim=Y.CAMPUS.features.find(f=>f.properties.id==='way/304218700').geometry.coordinates.slice(1);
 const channel=land.channel.coordinates[0],left=channel[0][0],top=channel[0][1],right=channel[2][0],bottom=channel[2][1];
 const edgeIndex=(line,radius)=>{
  const cells=new Map();
  for(let i=1;i<line.length;i++){
   const a=line[i-1],b=line[i],x0=Math.floor((Math.min(a[0],b[0])-radius)/8),x1=Math.floor((Math.max(a[0],b[0])+radius)/8);
   const z0=Math.floor((Math.min(a[1],b[1])-radius)/8),z1=Math.floor((Math.max(a[1],b[1])+radius)/8);
   for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const c=x+z*65536;let e=cells.get(c);if(!e)cells.set(c,e=[]);e.push(i);}
  }
  return (p,limit=radius)=>{
   const e=cells.get(Math.floor(p[0]/8)+65536*Math.floor(p[1]/8));let d=limit;
   if(e)for(const i of e)d=Math.min(d,F.distSegment(p,line[i-1],line[i]));
   return d;
  };
 };
 const shoreDistance=edgeIndex(ring,9.5),pathDistance=edgeIndex(rim,6.8);
 const elevation=(x,z)=>{
  if(x<=-101||x>=-7||z<=-205||z>=-115)return x>-315&&x<-277&&z>-350&&z<-311?original(x,z):0;
  if(x>left+1e-6&&x<right-1e-6&&z>top+1e-6&&z<bottom-1e-6)return 0;
  const p=[x,z];
  if(!F.inside(p,land.sourceIsland)&&shoreDistance(p,1e-6)>=1e-6)return 0;
  if(!F.insideRing(p,rim))return .8;
  const dp=pathDistance(p);if(dp<=2)return .8;
  const dc=Math.hypot(Math.max(left-x,0,x-right),Math.max(top-z,0,z-bottom));
  const t=M.clamp(Math.min((Math.min(shoreDistance(p),dc)-4.5)/5,(dp-2)/4.8),0,1);
  return .8+3.85*(t*t*(3-2*t));
 };
 land.elevation=elevation;
 land.walkElevation=(x,z)=>x>=-82.1&&x<=-79.45&&z>=-198.1&&z<=-190.7?originalWalk(x,z):elevation(x,z);
}
{
 const pitch=s=>(s.riseEndX-s.riseStartX)/s.steps,clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 const phase=(s,sec)=>{const step=pitch(s),d=(sec||0)*s.horizontalSpeed;return d-Math.floor(d/step)*step;};
 const level=(s,c)=>s.low+(s.high-s.low)*clamp((c-s.riseStartX)/(s.riseEndX-s.riseStartX),0,1);
 const supportHeight=(s,x,sec)=>{const step=pitch(s),t=phase(s,sec),i=Math.floor((x-s.riseStartX-t)/step+.5);return level(s,s.riseStartX+i*step+t);};
 function geometry(s){
  const g=new G.Geometry(),step=pitch(s),left=s.z-s.width/2,right=s.z+s.width/2;
  const first=Math.floor((s.boardingX-s.riseStartX)/step-.5),last=Math.ceil((s.exitX-s.riseStartX)/step+.5)-1;
  const face=(a,b,c,d,n)=>{for(const v of [a,b,c,a,c,d])g.vertex(v.p,n,v.uv);};
  for(let i=first;i<=last;i++){
   const centre=s.riseStartX+i*step,lo=clamp(centre-step/2,s.boardingX,s.exitX),hi=clamp(centre+step/2,s.boardingX,s.exitX);
   const top=level(s,centre),below=level(s,centre-step),vx=(x,y,z,role)=>({p:[x,y,z],uv:[i,role]});
   face(vx(lo,top,left,0),vx(lo,top,right,0),vx(hi,top,right,1),vx(hi,top,left,1),[0,1,0]);
   face(vx(lo,below,left,2),vx(lo,below,right,2),vx(lo,top,right,0),vx(lo,top,left,0),[-1,0,0]);
  }
  return g;
 }
 const vertexShader=s=>{const gl=x=>Number(x).toFixed(9);return `#version 300 es
precision highp float;
layout(location=0) in vec3 aPosition;layout(location=1) in vec3 aNormal;layout(location=2) in vec2 aPallet;
layout(location=3) in mat4 iMatrix;layout(location=7) in vec4 iColor;layout(location=8) in vec4 iMeta;
uniform mat4 uVP,uLightVP;uniform float uSelected,uExplode,uTreadPhase;
out vec3 vWorld,vNormal;out vec4 vColor,vShadow,vReflection;out vec2 vUV,vSurfaceUV;flat out float vId,vMat;
const float pitch=${gl(pitch(s))};
void main(){
 float centre=${gl(s.riseStartX)}+aPallet.x*pitch+uTreadPhase;
 float leading=centre-.5*pitch;
 float x=clamp(leading+(aPallet.y==1.?pitch:0.),${gl(s.boardingX)},${gl(s.exitX)});
 float sampleAt=centre-(aPallet.y==2.?pitch:0.);
 float y=mix(${gl(s.low)},${gl(s.high)},clamp((sampleAt-(${gl(s.riseStartX)}))/${gl(s.riseEndX-s.riseStartX)},0.,1.));
 vec4 w=iMatrix*vec4(x,y,aPosition.z,1.);
 if(abs(iMeta.y-uSelected)<.1&&uSelected>.5)w.y+=uExplode*iMeta.w;
 vec3 nx=iMatrix[0].xyz,ny=iMatrix[1].xyz,nz=iMatrix[2].xyz;
 vNormal=normalize(nx*aNormal.x/dot(nx,nx)+ny*aNormal.y/dot(ny,ny)+nz*aNormal.z/dot(nz,nz));
 float across=aPosition.z-(${gl(s.z)});
 vUV=vec2(x-leading,across);
 vSurfaceUV=aNormal.y>.5?vec2(x-leading,across):vec2(across,y);
 vWorld=w.xyz;vColor=iColor;vId=iMeta.y;vMat=9.;
 vShadow=uLightVP*w;vReflection=vec4(0.);gl_Position=uVP*w;
}`;};
 const fragmentShader=source=>{
  const metal=source.replace(/\bvMat\b/g,'9.').replace('flat in float 9.;',''),point='if(mat==9.){rough=.30;metal=.72;}';
  const finish=`
 float lineWidth=max(fwidth(vUV.y)/.009,.0001);
 float ribs=.5+.5*cos(6.2831853*vUV.y/.009)*(1.-smoothstep(.22,.95,lineWidth));
 float footprint=max(fwidth(vUV.x),.00015);
 float joint=(1.-smoothstep(.003-footprint*.5,.003+footprint*.5,vUV.x))*(1.-smoothstep(.012,.09,footprint));
 base*=mix(.75,1.045,ribs)*(1.-.48*joint);
 rough=mix(.50,.35,ribs);`;
  if(!metal.includes(point))throw Error('Missing Nongyuan tread metal finish');
  return metal.replace(point,point+finish);
 };
 Y.NongyuanTreads={key:'v37-nong37-north-stair-tread',geometry,phase,supportHeight,vertexShader,fragmentShader};
}
{
 const near=1e-7,clearance=.20,at=(s,z)=>s.y+s.slope*(z-s.z);
 const slice=(poly,d)=>polyClip(poly,d);
 function sections(walkways,x,low,high){
  const lines=[],cuts=[low,high],p=walkways.points,idx=walkways.crossings;
  for(let i=0;i<idx.length;i+=3){
   const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
   if(x<Math.min(p[a],p[b],p[c])||x>=Math.max(p[a],p[b],p[c])||low>Math.max(p[a+2],p[b+2],p[c+2])||high<Math.min(p[a+2],p[b+2],p[c+2]))continue;
   const ends=[];
   for(const [u,v] of [[a,b],[b,c],[c,a]]){
    if((p[u]>x)===(p[v]>x))continue;
    const t=(x-p[u])/(p[v]-p[u]);ends.push([p[u+2]+t*(p[v+2]-p[u+2]),p[u+1]+t*(p[v+1]-p[u+1])]);
   }
   ends.sort((u,v)=>u[0]-v[0]);const [[z,y],[end,last]]=ends;if(end-z<near)continue;
   const line={z,y,end,slope:(last-y)/(end-z)};
   for(const other of lines){
    const l=Math.max(low,z,other.z),r=Math.min(high,end,other.end);if(r-l<=near)continue;
    const f=at(line,l)-at(other,l),n=at(line,r)-at(other,r);
    if(f*n<0)cuts.push(l+(r-l)*f/(f-n));
   }
   lines.push(line);cuts.push(Math.max(low,z),Math.min(high,end));
  }
  cuts.sort((a,b)=>a-b);const bands=[];
  for(let i=1;i<cuts.length;i++){
   const z=cuts[i-1],end=cuts[i];if(end-z<near)continue;
   const mid=(z+end)*.5;let top=null;
   for(const l of lines)if(l.z<=mid&&mid<=l.end&&(!top||at(l,mid)>at(top,mid)))top=l;
   const last=bands.at(-1);
   if(last&&(last.top===top||last.top&&top&&Math.abs(last.top.slope-top.slope)<near&&Math.abs(at(last.top,z)-at(top,z))<near))last.end=end;
   else bands.push({z,end,top});
  }
  return bands;
 }
 const outline=pts=>{
  pts.sort((a,b)=>a[0]-b[0]||a[2]-b[2]);
  const chain=line=>{
   const side=[];
   for(const p of line){while(side.length>=2){const a=side.at(-2),b=side.at(-1);if((b[0]-a[0])*(p[2]-a[2])-(b[2]-a[2])*(p[0]-a[0])>1e-7)break;side.pop();}side.push(p);}
   side.pop();return side;
  };
  return chain(pts).concat(chain(pts.reverse())).reverse();
 };
 function fit(raw,bands){
  const xyz=[],path=p=>p[1];
  const tris=(poly,h)=>{for(let j=2;j<poly.length;j++){const u=poly[0],v=poly[j-1],w=poly[j];if(Math.abs((v[0]-u[0])*(w[2]-u[2])-(v[2]-u[2])*(w[0]-u[0]))<1e-10)continue;for(const q of [u,v,w])xyz.push(q[0],h(q),q[2]);}};
  const base=[];for(let i=0;i<raw.length;i+=24)base.push([i,i+8,i+16].map(k=>[raw[k],raw[k+1]-clearance,raw[k+2]]));
  for(const band of bands){
   const polys=[];
   for(const tri of base){if(tri.every(p=>p[2]<=band.z)||tri.every(p=>p[2]>=band.end))continue;const poly=slice(slice(tri,p=>p[2]-band.z),p=>band.end-p[2]);if(poly.length>=3)polys.push(poly);}
   if(!polys.length)continue;
   if(!band.top){for(const poly of polys)tris(poly,path);continue;}
   const stone=p=>at(band.top,p[2]),above=p=>stone(p)-path(p);
   if(polys.every(poly=>poly.every(p=>above(p)>=-near))){tris(outline(polys.flat()),stone);continue;}
   for(const poly of polys){
    if(poly.every(p=>above(p)<=near))tris(poly,path);
    else if(poly.every(p=>above(p)>=-near))tris(poly,stone);
    else{tris(slice(poly,above),stone);tris(slice(poly,p=>-above(p)),path);}
   }
  }
  return xyz;
 }
 Y.LakeIslandBridgeGuide={compile(graph,walkways,gradedGuide){
  const bridge=graph.edges.find(e=>e.source==='way/1098805615');if(!bridge)return {};
  const ends=new Set([bridge.a,bridge.b]);
  const edges=graph.edges.filter(e=>e===bridge||(e.source==='way/1098805614'||e.source==='way/304218700')&&(ends.has(e.a)||ends.has(e.b)));
  const x=(bridge.points[0][0]+bridge.points.at(-1)[0])/2,zs=edges.flatMap(e=>e.points.map(p=>p[1]));
  const bands=sections(walkways,x,Math.min(...zs)-1,Math.max(...zs)+1);
  if(!bands.some(b=>b.top))throw Error('Missing island bridge stone tops');
  const guides={};for(const edge of edges)guides[edge.id]=fit(gradedGuide(edge.id),bands);
  return guides;
 }};
}
{
 let guides={},decode,sample;
 Y.BridgeGuides={
  fit(key){
   const id=/^route-(\d+)(?:-|$)/.exec(key),points=id&&guides[id[1]];if(!points)return null;
   const {p,indices}=decode(points),g=new G.Geometry(),up=[[0,1,0],[0,1,0],[0,1,0]];
   for(let i=0;i<indices.length;i+=3){const v=[indices[i]*3,indices[i+1]*3,indices[i+2]*3].map(k=>[p[k],p[k+1]+.20,p[k+2]]);g.tri(...v,undefined,up);}
   return {v:new Float32Array(g.v)};
  },
  floor:(id,x,z)=>guides[id]&&sample?sample(guides[id],x,z):null,
  has:id=>Object.hasOwn(guides,id),
  install:(n,u,q)=>{guides=n||{};decode=u;sample=q;}
 };
}

// 3. DiningWestFacades
{
 const northFrame=g=>{const r=g.coordinates[0],o=r[0],w=Math.hypot(r[9][0]-o[0],r[9][1]-o[1]),co=(r[9][0]-o[0])/w,si=-(r[9][1]-o[1])/w;return{o,angle:Math.atan2(si,co),local:p=>[(p[0]-o[0])*co-(p[1]-o[1])*si,(p[0]-o[0])*si+(p[1]-o[1])*co]};};
 const northName=[["15,3 18,3 18,4 19,4 19,8 20,8 20,10 23,10 23,9 27,9 27,10 28,10 28,11 29,11 29,15 30,15 30,18 29,18 29,25 28,25 28,26 27,26 27,28 26,28 26,32 24,32 24,33 23,33 23,31 21,31 21,30 18,30 18,29 17,29 17,28 15,28 15,27 16,27 16,26 17,26 17,27 21,27 21,25 22,25 22,24 23,24 23,23 24,23 24,22 23,22 23,20 24,20 24,18 25,18 25,17 24,17 24,15 23,15 23,14 24,14 24,12 22,12 22,11 15,11 15,12 11,12 11,13 10,13 10,14 9,14 9,15 5,15 5,14 6,14 6,13 7,13 7,11 9,11 9,9 11,9 11,8 10,8 10,7 11,7 11,6 12,6 12,5 13,5 13,4 15,4","14,13 15,13 15,15 16,15 16,14 17,14 17,13 19,13 19,14 18,14 18,15 19,15 19,17 20,17 20,20 19,20 19,21 20,21 20,22 17,22 17,21 16,21 16,20 15,20 15,18 14,18"],["7,4 18,4 18,5 19,5 19,4 24,4 24,5 26,5 26,6 27,6 27,7 28,7 28,10 27,10 27,21 26,21 26,30 27,30 27,31 26,31 26,33 24,33 24,32 22,32 22,31 21,31 21,30 20,30 20,29 19,29 19,28 21,28 21,24 22,24 22,28 21,28 21,29 22,29 22,28 23,28 23,20 22,20 22,23 16,23 16,22 15,22 15,21 14,21 14,17 13,17 13,18 12,18 12,19 11,19 11,21 10,21 10,22 11,22 11,23 15,23 15,24 20,24 20,27 16,27 16,26 10,26 10,27 8,27 8,26 5,26 5,27 3,27 3,26 2,26 2,25 1,25 1,24 2,24 2,21 3,21 3,13 4,13 4,5 7,5","17,6 17,7 9,7 9,8 8,8 8,10 7,10 7,14 9,14 9,13 8,13 8,10 9,10 9,13 15,13 15,12 10,12 10,9 13,9 13,8 18,8 18,9 19,9 19,10 20,10 20,11 16,11 16,12 20,12 20,11 21,11 21,15 17,15 17,18 18,18 18,19 16,19 16,20 17,20 17,21 19,21 19,19 20,19 20,17 19,17 19,16 23,16 23,14 22,14 22,13 23,13 23,12 22,12 22,11 23,11 23,8 22,8 22,7 21,7 21,6","7,15 6,15 6,20 5,20 5,21 6,21 6,20 7,20 7,19 9,19 9,18 10,18 10,17 11,17 11,16 7,16","21,17 21,19 23,19 23,17","5,22 5,24 8,24 8,23 9,23 9,22"],["14,2 17,2 17,3 18,3 18,5 19,5 19,6 21,6 21,7 20,7 20,8 21,8 21,7 22,7 22,8 24,8 24,13 25,13 25,14 27,14 27,15 31,15 31,16 33,16 33,19 32,19 32,20 29,20 29,19 26,19 26,18 24,18 24,14 23,14 23,13 22,13 22,12 21,12 21,11 20,11 20,10 19,10 19,9 18,9 18,8 14,8 14,10 16,10 16,9 17,9 17,10 19,10 19,11 18,11 18,12 13,12 13,11 12,11 12,10 11,10 11,12 10,12 10,13 9,13 9,14 8,14 8,16 6,16 6,17 1,17 1,15 4,15 4,14 5,14 5,13 7,13 7,12 8,12 8,11 9,11 9,10 10,10 10,9 11,9 11,7 12,7 12,5 13,5 13,3 14,3","13,14 22,14 22,15 21,15 21,19 20,19 20,20 21,20 21,21 19,21 19,22 17,22 17,23 13,23 13,24 18,24 18,23 19,23 19,22 22,22 22,23 23,23 23,24 21,24 21,25 19,25 19,26 21,26 21,25 25,25 25,26 24,26 24,27 25,27 25,29 24,29 24,30 21,30 21,29 20,29 20,28 17,28 17,29 15,29 15,30 13,30 13,31 9,31 9,27 8,27 8,21 9,21 9,18 10,18 10,17 8,17 8,16 10,16 10,15 13,15","13,16 13,17 17,17 17,16","15,19 15,20 17,20 17,19","12,20 12,21 14,21 14,20","10,25 10,27 11,27 11,28 12,28 12,27 13,27 13,28 15,28 15,27 16,27 16,26 12,26 12,25"],["15,1 19,1 19,3 18,3 18,6 21,6 21,4 24,4 24,6 23,6 23,7 20,7 20,8 18,8 18,9 26,9 26,10 27,10 27,11 28,11 28,12 29,12 29,13 31,13 31,17 26,17 26,16 22,16 22,17 21,17 21,18 20,18 20,21 17,21 17,22 21,22 21,21 22,21 22,23 23,23 23,24 22,24 22,25 17,25 17,28 18,28 18,27 19,27 19,26 22,26 22,28 25,28 25,29 26,29 26,31 25,31 25,32 24,32 24,31 19,31 19,30 6,30 6,31 5,31 5,29 6,29 6,28 12,28 12,27 13,27 13,25 11,25 11,26 10,26 10,25 9,25 9,22 11,22 11,23 13,23 13,21 11,21 11,19 10,19 10,17 9,17 9,15 7,15 7,14 15,14 15,13 19,13 19,14 21,14 21,15 25,15 25,14 26,14 26,12 24,12 24,11 18,11 18,12 6,12 6,11 10,11 10,10 13,10 13,9 14,9 14,6 15,6 15,5 14,5 14,3 15,3","7,4 8,4 8,5 11,5 11,7 9,7 9,8 8,8 8,7 7,7","4,12 5,12 5,17 2,17 2,16 0,16 0,13 4,13","13,16 13,18 17,18 17,17 18,17 18,16"]];
 const doorKeys=new Set(['hospital17-door-leaf','hospital17-door-stile','hospital17-door-rail','hospital17-door-handle']);
 const doorHashes={'hospital17-door-leaf':[252417531,2471201736,4],'hospital17-door-stile':[3716879892,2467673252,8],'hospital17-door-rail':[3709895427,2241789686,12],'hospital17-door-handle':[1457560889,374684637,4]};
 const brickKey='shaoyuan190-central-brick';
 function centralBrick(src,fr){
  const mesh=new G.Geometry();
  for(let i=0;i<src.v.length;i+=48){
   const q=src.v.slice(i,i+48),a=[q[0],q[2]],b=[q[8],q[10]],[u,v]=fr.local(a),[w,z]=fr.local(b);
   if(Math.abs(v+7.505)>.02||Math.abs(z+7.505)>.02||Math.min(u,w)>-.5){mesh.v.push(...q);continue;}
   const cuts=[0,1];for(const e of [-3.42,-.56]){const t=(e-u)/(w-u);if(t>0&&t<1)cuts.push(t);}
   cuts.sort((x,y)=>x-y);const at=(t,y)=>[a[0]+(b[0]-a[0])*t,y,a[1]+(b[1]-a[1])*t];
   for(let j=1;j<cuts.length;j++){const s=cuts[j-1],e=cuts[j],mid=u+(w-u)*(s+e)/2,low=mid>-3.42&&mid<-.56?3.02:q[1];mesh.quad(at(s,low),at(e,low),at(e,q[17]),at(s,q[17]));}
  }
  return mesh;
 }
 function northEntrance(b,fr){
  b.local(fr.o[0],0,fr.o[1],fr.angle,()=>{
   const stone='#b4b0a3',trim='#ddd8c4',iron='#8d9b97',glass='#5c7777';
   for(let i=0;i<4;i++){const h=.65*(i+1)/4;b.box(-2.72,h/2,.96-i*.31,5.40,h,.31,stone,24);}
   b.box(-2.72,.325,-3.8625,5.40,.65,7.475,stone,24);
   const rise=3.67,run=5.27,base=-.30,count=21;
   for(let i=0;i<count;i++){const h=rise*(i+1)/count;b.box(-4.48,.65+h/2,base-(i+.5)*run/count,1.67,h,run/count,stone,24);}
   b.box(-1.99,4.15,-3.84,3.86,.34,7.30,trim,24);b.box(-4.48,4.15,-6.53,1.67,.34,1.93,trim,24);
   for(const x of [-3.78,-2.08,-.21])b.box(x,2.315,-.33,.26,3.33,.32,trim,24);
   for(const x of [-5.31,-3.65]){
    for(let i=0;i<=7;i++){const t=i/7;b.box(x,.65+rise*t+.49,base-run*t,.045,.98,.045,iron,29);}
    b.beam([x,1.63,base],[x,5.30,base-run],.029,iron,29);
   }
   for(const h of [4.42,5.30])b.beam([-3.84,h,-.20],[-.08,h,-.20],.029,iron,29);
   for(let i=0;i<=18;i++)b.box(-3.84+3.76*i/18,4.84,-.20,.031,.91,.031,iron,29);
   b.box(-1.99,1.83,-7.71,2.98,2.40,.055,'#4c5b57',28);
   for(const x of [-3.42,-1.99,-.56])b.box(x,1.83,-7.58,.06,2.36,.12,iron,29);
   b.box(-1.99,3.00,-7.58,2.90,.06,.12,iron,29);
   for(const u of [4.22,6.45,11.85,14.08,21.58,24.0]){
    const w=1.72;b.box(u,4.82,.045,w+.30,7.85,.10,'#bcb8a5',24);
    for(const [y,h] of [[2.26,2.03],[6.65,2.72],[11.18,1.72]]){
     b.box(u,y,.12,w+.16,h+.15,.12,trim,29);b.box(u,y,.20,w,h,.035,glass,28);
     b.box(u-.33,y,.24,.065,h,.065,trim,29);b.box(u,y+h*.25,.24,w,.065,.065,trim,29);
     b.box(u,y-h/2-.1,.16,w+.32,.14,.38,stone,24);
    }
   }
   {
    const mesh=new G.Geometry();
    for(const [i,paths] of northName.entries()){
     const loops=paths.map(s=>{const r=s.split(' ').map(p=>p.split(',').map(Number));r.push(r[0]);return r;});
     const xyz=([x,y],z)=>[1.61+(x-[16.5,17,21.5,21][i])*.024,8.07-i*1.13-y*.024,z];
     for(const tri of F.capTriangles(loops)){const v=tri.map(p=>xyz(p,.13));if((v[1][0]-v[0][0])*(v[2][1]-v[0][1])-(v[2][0]-v[0][0])*(v[1][1]-v[0][1])<0)v.reverse();mesh.tri(...v);}
     for(const loop of loops)for(let j=1;j<loop.length;j++){const a=loop[j-1],c=loop[j];mesh.quad(xyz(a,.055),xyz(c,.055),xyz(c,.13),xyz(a,.13));}
    }
    b.mesh('inscription',mesh,0,0,0,1,1,1,'#bfc3bc',29);
   }
   const centre=18.60,width=4.42,length=19.47;
   b.box(centre,9.15,length/2,width,.35,length,'#c9c7bb',24);b.box(centre,12.28,length/2,width,.18,length,'#979d96',22);
   for(const side of [-1,1]){
    const x=centre+side*(width/2-.06);b.box(x,10.67,length/2,.075,2.90,length,'#73959d',28);
    for(const y of [9.30,10.43,12.15])b.box(x+side*.05,y,length/2,.11,.07,length,'#a8b5b4',29);
    for(let i=0;i<=11;i++)b.box(x+side*.045,10.70,length*i/11,.10,2.90,.072,'#acb7b4',29);
   }
  });
 }
 const doors=(b,which)=>{const near=.09,leaf=.77;b.local(353.486,0,-406.764,-2.390,()=>{for(let i=0;i<4;i++){const x=(i-1.5)*leaf;if(which==='hospital17-door-leaf')b.box(x,1.405,near,leaf-.05,2.75,.055,'#62736e',28);if(which==='hospital17-door-stile')for(const side of [-1,1])b.box(x+side*(leaf-.06)/2,1.405,near+.04,.075,2.75,.065,'#b7c0bd',29);if(which==='hospital17-door-rail')for(const y of [.09,1.10,2.73])b.box(x,y,near+.04,leaf,y===1.10?.15:.10,.065,'#bdc5c1',29);if(which==='hospital17-door-handle')b.box(x+(i%2===0?.27:-.27),1.21,near+.075,.052,.15,.028,'#a9b4af',29);}});};
 const vestibule=b=>{b.local(353.486,0,-406.764,-2.390,()=>{for(const side of [-1,1])for(const [z,op] of [[1.25,2.65],[.09,3.08]]){const w=(4.86-op)/2,x=side*(2.43-w/2);b.box(x,1.405,z,w-.045,2.75,.035,'#748781',28);b.box(side*op/2,1.405,z,.05,2.75,.065,'#b8c0b8',29);for(const y of [.05,1.05,2.78])b.box(x,y,z+.018,w,.045,.065,'#b8c0b8',29);}b.box(0,2.88,.09,4.86,.25,.10,'#a9aea6',29);});};
 Y.DiningWestFacades={
  doorKeys,brickKey,
  emit(engine){
   const f=Y.CAMPUS.features.find(f=>f.properties.pickId===190),sc=(p,id)=>makeBld({add:(k,...a)=>engine.add(p+k,...a)},id);
   northEntrance(sc('site-shaoyuan190-',190),northFrame(f.geometry));vestibule(sc('site-chengfu17-',17));
  },
  fit(key,src,spatial,geom){
   if(key==='box'){
    const f=Y.CAMPUS.features.find(f=>f.properties.pickId===190),fr=northFrame(f.geometry),owned=[],removed=[],rej=new Set();
    for(let i=0;i<src.length;i+=28){if(src[i+21]!==190)continue;const r=src.subarray(i,i+28);owned.push(...r);const [u,v]=fr.local([r[12],r[14]]);if(u>0&&u<25.75&&v>.0&&v<.26){removed.push(...r);rej.add(i/28);}}
    if(owned.length===492*28&&fnv(owned)===622454044)return null;
    if(owned.length!==587*28||fnv(owned)!==4119917336||rej.size!==95||fnv(removed)!==3440359061)throw Error('Unrecognized Shaoyuan north window rows');
    return dropRows(src,spatial,geom,rej);
   }
   if(key===brickKey){
    const h=fnv(geom.v);if(h===442197133)return null;
    if(h!==3772794125||fnv(src)!==769380189)throw Error('Unrecognized Shaoyuan central brick');
    const f=Y.CAMPUS.features.find(f=>f.properties.pickId===190),g=centralBrick(geom,northFrame(f.geometry));
    if(fnv(g.v)!==442197133)throw Error('Unexpected Shaoyuan entrance aperture');
    return {geometry:g,data:src,count:1,spatial:Y.Visibility.prepare(src,g)};
   }
   if(!doorKeys.has(key))return null;
   const [before,after,count]=doorHashes[key],h=fnv(src);if(h===after&&src.length===count*28)return null;
   if(h!==before||src.length!==count*28)throw Error('Unrecognized Chengfuyuan door rows in '+key);
   const dst=[];doors(makeBld({add:(k,g,m,col,meta,uv=[0,0,1,1])=>dst.push(...m,...M.color(col),1,...meta,...uv)},17),key);
   const data=new Float32Array(dst);if(data.length!==src.length||fnv(data)!==after)throw Error('Unexpected Chengfuyuan door fit');
   return {data,count,geometry:geom,spatial:Y.Visibility.prepare(data,geom)};
  }
 };
}

// 4. DiningSouthFacades
{
 function yiyuan(b,key){
  const I=Y.Yiyuan46,[x,z]=I.origin;
  b.local(x,0,z,I.rotation,()=>{
   if(key==='yiyuan46-pier-inlay-box')for(const p of [-3.288,3.288])for(const y of [.54,.80,1.06,1.32]){b.box(p,y,.268,.424,.045,.014,'#4a5550',24);for(const s of [-1,1])b.box(p+s*.216,y,-.057,.008,.045,.63,'#4a5550',24);}
   else for(const y of [3.68,3.98]){b.box(0,y,1.720,7.16,.046,.026,'#929995',29);for(const s of [-1,1])b.box(s*3.573,y,.72,.026,.046,1.98,'#929995',29);}
  });
 }
 function xuewu(b){
  const model=Y.Building035,feat=Y.CAMPUS.features.find(f=>f.properties.id===model.id),ring=F.polygons(feat.geometry)[0][0],pos=F.area(ring)>0;
  const end=ring.findIndex((p,i)=>i&&(model.local(ring[i-1])[0]+model.local(p)[0])/2>40),[a,c]=pos?[ring[end],ring[end-1]]:[ring[end-1],ring[end]];
  const dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz);
  b.local(a[0],0,a[1],Math.atan2(-dz,dx),()=>{
   for(const [l,r] of [[.165,.356],[.640,.827]]){
    const hw=len*.054/2,s=l*len+hw+.34,e=r*len-hw-.34,mid=(s+e)/2;
    b.box(mid,6.98,.010,.020,3.78,.012,'#929b92',24);
    for(const y of [5.89,6.70,7.55,8.40])b.box(mid,y,.011,e-s,.021,.012,'#929b92',24);
   }
   for(let k=0;k<15;k++)b.box((len+1.4)*(k+.5)/15-.70,8.944,.66,.016,.014,1.18,'#989f94',24);
  });
 }
 function xueyi(b){
  const model=Y.Building053,mid=model.W/2,front=model.D-model.I,[x,z]=model.world(0,0),east=model.world(1,0);
  b.local(x,0,z,Math.atan2(z-east[1],east[0]-x),()=>b.local(mid,0,front,0,()=>{
   for(const cx of [32.20-mid,model.W-32.20-mid])for(const [lo,hi,muls] of [[1.26,3.26,[-2.60/6,2.60/6]],[3.65,5.47,[0]]]){
    const top=hi-.47;for(const dx of muls)b.box(cx+dx,(lo+top)/2,-.08,.043,top-lo-.07,.085,'#c8cec3',24);
   }
  }));
 }
 function songlin(b){
  const model=Y.Building054,o=model.world(0,0),toShop=M.transform([o[0],0,o[1]],[model.SX,1,model.SZ],Math.atan2(16.699,-.905)),emit=b.e.add;
  b.e.add=(k,g,m,...a)=>emit(k,g,M.multiply(toShop,m),...a);
  const x=19.65,z=model.FRONT+5.60;
  for(const dz of [-.17,0,.17])b.box(x,.61,z+dz,2.56,.065,.14,'#a6815e',24);
  for(const y of [.83,.99,1.15])b.box(x,y,z-.22,2.56,.112,.055,'#a6815e',24);
  for(const dx of [-.99,.99]){b.box(x+dx,.37,z+.17,.058,.44,.058,'#404c47',9);b.box(x+dx,.680,z-.22,.058,1.06,.058,'#404c47',9);b.box(x+dx,.55,z,.058,.055,.51,'#404c47',9);}
 }
 const groups=new Map([['yiyuan46-pier-inlay-box',[46,6,yiyuan,[[0,6,24]]]],['yiyuan46-canopy-box',[46,1,yiyuan,[[1,0,6]]]],['035-east-main-box',[128,146,xuewu,[[91,0,25]]]],['053-face-2-box',[179,317,xueyi,[[152,2,2],[161,2,1],[170,2,2],[179,2,1]]]],['054-hanging-garden-sign-box',[180,2,songlin,[[0,0,12]]]]]);
 const fps=new Map([['yiyuan46-pier-inlay-box',[3836599168,894956585]],['yiyuan46-canopy-box',[2816591279,3408737116]],['035-east-main-box',[2520381182,364833957]],['053-face-2-box',[61016521,433812659]],['054-hanging-garden-sign-box',[1982135613,2467961414]]]);
 Y.DiningSouthFacades={groups,fit(key,src,geometry){
  const grp=groups.get(key);if(!grp)return null;
  const [owner,initC,draw,edits]=grp,count=edits.reduce((n,[,rem,add])=>n+add-rem,initC),[before,after]=fps.get(key),inp=fnv(src);
  if(src.length===count*28&&inp===after)return null;
  if(inp!==before)throw Error('Unexpected source rows in '+key);
  if(src.length!==initC*28)throw Error('Unexpected exterior row count in '+key);
  for(let i=21;i<src.length;i+=28)if(src[i]!==owner)throw Error('Unexpected exterior owner in '+key);
  const auth=[];draw(makeBld({add(k,g,m,c,meta,uv=[0,0,1,1]){auth.push(...m,...M.color(c),1,...meta,...uv);}},owner),key);
  const data=new Float32Array(count*28);let s=0,d=0,p=0;
  for(const [at,rem,add] of edits){const u=at*28-s;data.set(src.subarray(s,at*28),d);d+=u;data.set(auth.slice(p,p+add*28),d);d+=add*28;p+=add*28;s=(at+rem)*28;}
  data.set(src.subarray(s),d);
  if(p!==auth.length||d+src.length-s!==data.length)throw Error('Incomplete exterior rows in '+key);
  if(fnv(data)!==after)throw Error('Unexpected fitted facade in '+key);
  return {data,count,geometry,spatial:Y.Visibility.prepare(data,geometry)};
 }};
}

// 5. ChangchunDiningWest & DiningHallFrontages
{
 const start=31.4,end=49.4,back=27.68,front=30.92,bowStart=35.8,bowEnd=48.0,depth=1.63;
 const half=(bowEnd-bowStart)/2,radius=(half*half+depth*depth)/(2*depth),len=Math.hypot(7.507,68.641),co=7.507/len,si=-68.641/len,org=[-526.617,-112.489],pfx='changchun854-west-';
 const door=[40.17,43.31],slits=[[43.96,44.34],[45.94,46.27],[46.66,47.00],[47.41,47.75]];
 const coordinate=(u,y,v)=>[org[0]+co*u+si*v,y,org[1]-si*u+co*v];
 const bow=u=>{const d=u-(bowStart+bowEnd)/2;return front+Math.sqrt(Math.max(0,radius*radius-d*d))-(radius-depth);};
 const wall=k=>k===pfx+'body'||k===pfx+'skirt'||k===pfx+'door'||k===pfx+'glass';
 function emit(engine){
  const body=new G.Geometry(),skirt=new G.Geometry(),doorGlass=new G.Geometry(),glass=new G.Geometry(),frame=new G.Geometry(),sill=new G.Geometry();
  const base=-.40,stoneTop=1.34,head=3.34,arcBase=4.53,arcTop=9.55,topSill=11.48,roof=14.58;
  const face=(g,l,r,lo,hi,v=front,w=v)=>g.quad(coordinate(l,lo,v),coordinate(r,lo,w),coordinate(r,hi,w),coordinate(l,hi,v));
  const ledge=(g,l,r,lo,inner,left,right,up)=>{const ch=[coordinate(l,lo,inner),coordinate(l,lo,left),coordinate(r,lo,right),coordinate(r,lo,inner)];g.quad(...(up?ch:ch.reverse()));};
  const aps=[{l:door[0],r:door[1],lo:base,hi:head,door:true},...slits.map(([l,r])=>({l,r,lo:1.46,hi:head}))];
  let cur=start;
  for(const o of aps){
   face(skirt,cur,o.l,base,stoneTop);face(body,cur,o.l,stoneTop,head);
   if(!o.door){face(skirt,o.l,o.r,base,stoneTop);face(body,o.l,o.r,stoneTop,o.lo);}
   face(o.door?doorGlass:glass,o.l,o.r,o.lo,o.hi,front-.045);
   for(const u of [o.l,o.r]){const a=coordinate(u,o.lo,front-.045),b=coordinate(u,o.lo,front),c=coordinate(u,o.hi,front),d=coordinate(u,o.hi,front-.045);frame.quad(...(u===o.l?[d,c,b,a]:[a,b,c,d]));}
   ledge(frame,o.l,o.r,o.hi,front-.045,front,front,false);ledge(frame,o.l,o.r,o.lo,front-.045,front,front,true);
   for(const u of [o.l,o.r])face(frame,u-.025,u+.025,o.lo,o.hi,front+.012);
   face(frame,o.l,o.r,head-.045,head,front+.013);
   if(o.door){for(const t of [.25,.50,.75]){const u=o.l+t*(o.r-o.l);face(frame,u-.022,u+.022,.10,head,front+.01);}face(frame,o.l,o.r,2.23,2.29,front+.015);}
   cur=o.r;
  }
  face(skirt,cur,end,base,stoneTop);face(body,cur,end,stoneTop,head);
  face(body,start,end,head,arcBase);face(body,start,bowStart,arcBase,arcTop);face(body,bowEnd,end,arcBase,arcTop);face(body,start,end,arcTop,topSill);
  for(const u of [start,end]){const a=coordinate(u,base,back),b=coordinate(u,base,front),c=coordinate(u,roof,front),d=coordinate(u,roof,back);body.quad(...(u===start?[a,b,c,d]:[d,c,b,a]));}
  face(glass,start,end,topSill,roof-.15,front-.035);
  for(let i=0;i<=8;i++){const u=start+(end-start)*i/8;face(frame,u-.024,u+.024,topSill,roof-.12,front+.008);}
  for(const y of [topSill,roof-.15])face(frame,start,end,y,y+.045,front+.012);
  face(sill,start,end,roof-.12,roof,front+.045);ledge(sill,start,end,roof,back,front+.045,front+.045,true);
  const bays=7,n=2*bays,bf=arcBase+.20,tf=arcTop-.19,pt=i=>bowStart+(bowEnd-bowStart)*i/n;
  for(let i=0;i<n;i++){
   const l=pt(i),r=pt(i+1),vl=bow(l),vr=bow(r);face(glass,l,r,bf,tf,vl,vr);
   for(const y of [bf+1.33,bf+2.67])face(frame,l,r,y-.022,y+.022,vl+.014,vr+.014);
   for(const [lo,hi] of [[arcBase,bf],[tf,arcTop]])face(sill,l,r,lo,hi,vl+.047,vr+.047);
   ledge(sill,l,r,arcTop,front-.015,vl+.047,vr+.047,true);ledge(sill,l,r,arcBase,front-.015,vl+.047,vr+.047,false);
  }
  for(let i=0;i<=bays;i++){const u=pt(2*i),l=Math.max(bowStart,u-.027),r=Math.min(bowEnd,u+.027);face(frame,l,r,bf,tf,bow(l)+.018,bow(r)+.018);}
  for(const [nm,g,col,kind] of [['body',body,'#bcb3a5',27],['skirt',skirt,'#a6a49e',24],['glass',glass,'#899da0',5],['door',doorGlass,'#647477',5],['frame',frame,'#737b7b',9],['sill',sill,'#b7b7b0',24]])engine.add(pfx+nm,g,M.identity(),col,[kind,854,0,.45]);
 }
 Y.ChangchunDiningWest={emit,wall,coordinate,bow,door};
}
{
 const lp=(o,a,x,y,z)=>{const c=Math.cos(a),s=Math.sin(a);return[o[0]+x*c+z*s,o[1]+y,o[2]-x*s+z*c];};
 Y.DiningHallFrontages={emit(engine){
  const cube=G.box();
  {
   const cen=Y.CAMPUS.features.find(f=>f.properties.pickId===133).properties.centre,org=[cen[0],0,cen[1]],ang=.0467,x0=4.7,x1=22.8,zF=-49.5;
   const draw=(k,g,xyz,sz,col,mat)=>engine.add(k,g,M.transform(lp(org,ang,...xyz),sz,ang),col,[mat,133,0,0]);
   const box=(k,x,y,z,w,h,d,c)=>draw(k,cube,[x,y,z],[w,h,d],c,24);
   const bo=zF-1.13,bi=zF-.10,cw=.15,bl=x0+.15,br=x1-.15,bw=br-bl,cnt=12;
   box('v37-nong-prism-bed-soil',(bl+br)/2,.20,(bi+bo)/2,bw-.08,.20,bi-bo-.08,'#514a3c');
   for(let i=0;i<cnt;i++){const w=bw/cnt;box('v37-nong-prism-bed-edge',bl+(i+.5)*w,.23,bo,w-.018,.30,cw,'#bcb3a1');}
   for(const x of [bl,br])box('v37-nong-prism-bed-edge',x,.23,(bi+bo+cw)/2,cw,.30,bi-bo,'#bcb3a1');
   const fol=(()=>{const g=new G.Geometry();let seed=133;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};for(let i=0;i<80;i++){const x=bl+.25+(bw-.50)*rnd(),z=bo+.16+rnd()*.67;for(let j=0;j<4;j++){const a=TAU*rnd(),dx=Math.cos(a),dz=Math.sin(a),r=.09+rnd()*.12,top=[x+r*dx,.40+.16*rnd(),z+r*dz],mid=[x+r*.48*dx,.40,z+r*.48*dz];g.tri([x+.038*dz,.30,z-.038*dx],mid,top);g.tri([x-.038*dz,.30,z+.038*dx],top,mid);}}return g;})();
   draw('nong37-prism-bed-foliage',fol,[0,0,0],[1,1,1],'#596441',24);
  }
  {
   const feat=Y.CAMPUS.features.find(f=>f.properties.pickId===181),fr=Y.ArchitectureAdapter.frame(feat.geometry,0);
   const sc=[(fr.w-.15)/96.5,.8520306930049945,(fr.d-.15)/85.92500000074506],root=M.multiply(M.transform([fr.centre[0],0,fr.centre[1]],sc,fr.r),M.transform([0,0,-3.33750000037253],[1,1,1],0));
   const draw=(k,g,x,y,z,t)=>engine.add('v30-jiayuan181-south223-'+k,g,M.multiply(root,M.transform([x,y,38.75+z],[1,1,1],0)),t,[10,181,0,0]);
   const bf=(()=>{const g=new G.Geometry(),hw=1.04,bk=-.645,ft=.645,sm=.016,fc=ft+.022;for(let r=0;r<3;r++){const lo=r*3.82/3+sm,hi=(r+1)*3.82/3-sm;for(let c=0;c<2;c++){const l=-hw+c*hw+sm,r2=l+hw-2*sm;g.quad([l,lo,fc],[r2,lo,fc],[r2,hi,fc],[l,hi,fc]);}for(const s of [-1,1]){const x=s*(hw+.022),q=[[x,lo,ft],[x,lo,bk],[x,hi,bk],[x,hi,ft]];g.quad(...(s===1?q:q.reverse()));}}return g;})();
   for(const x of [-25.6,-19.2,-12.8,-6.4,6.4,12.8,19.2,25.6])draw('pier-stone-panels',bf,x,.06,.19,'#d3d2c6');
   const spans=[[-24.6,-20.2],[-18.2,-13.8],[-11.8,-7.4],[-5.4,5.4],[7.4,11.8],[13.8,18.2],[20.2,24.6]];
   const ap=(()=>{const g=new G.Geometry(),z=-.45+.17+.022;for(const [l,r] of spans){const cols=Math.max(2,Math.round((r-l)/2.0));for(let row=0;row<3;row++)for(let col=0;col<cols;col++){const a=l+col*(r-l)/cols+.015,c=l+(col+1)*(r-l)/cols-.015,lo=4.98+row*2.92/3+.015,hi=4.98+(row+1)*2.92/3-.015;g.quad([a,lo,z],[c,lo,z],[c,hi,z],[a,hi,z]);}}return g;})();
   draw('gallery-stone-panels',ap,0,0,0,'#d0cec3');
  }
  {
   const ang=Math.atan2(.911,30.925),ww=Math.hypot(.911,30.925),org=lp([-5.731,0,297.939],ang,ww/2,0,0),wr=ang+Math.PI,cx=ww/2-5.35,d=2.65,st=(6.20-.15-.65)/2,ft=d+.145;
   const box=(x,y,z,w,h,dp,t,mat)=>engine.add('062-face-north-062-north-vestibule-062-north-entry-trim-box',cube,M.transform(lp(org,wr,x,y,z),[w,h,dp],wr),t,[mat,196,0,0]);
   for(const dx of [-.14,.14])for(const [lo,hi] of [[.47,2.08],[2.105,3.17]])box(cx+dx,(lo+hi)/2,ft,.25,hi-lo,.26,'#a9b2b1',24);
   const wp=st-.14,left=cx-st/2;for(const x of [left,cx+st/2])box(x,2.82,d+.085,wp,.065,.11,'#7e8c89',29);
   const lw=wp/2-.11,lx=left-wp/4;box(lx,3.00,d+.085,lw,.29,.075,'#515d5c',29);for(let i=0;i<4;i++)box(lx,2.89+i*.07,d+.14,lw-.035,.029,.068,'#a9b2b1',29);
  }
 }};
}

// 6. AcademicYardBoundaries
{
 const pfx='academic-yard-',courts=[
  {name:'heren',junction:[81.9713,598.8548],east:[115.42122,595.933],west:[61.495,600.508],north:[81.202,574.209],south:[82.748,623.7365],lane:2.35,shoulder:1.52,trees:[[85.65,582.90],[86.17,601.03],[100.91,593.17],[80,613.8],[109.63,592.69]],margins:[]},
  {name:'south',junction:[87.812,699.684],east:[121.376,698.407],west:[66.649,700.483],north:[86.992,680.541],south:[89.665,725.71],lane:2.44,shoulder:1.52,trees:[[92.33,714.68],[71,703],[99.28,701.71],[108.32,702.53],[91.31,704.98],[103,683]],margins:[[[49.6,658.9],[110.7,656.6],[111.5,666.1],[50.1,668.5]],[[42.0,671.3],[51.9,670.85],[54.6,719.4],[44.1,720.0]],[[66.0,740.3],[114.0,737.6],[114.5,746.6],[66.5,747.6]]]}
 ];
 const streetEdges={heren:{west:[112.67537,596.08392,.054974,.054974],east:[118.16708,595.78204,.054973,.054973]},south:{west:[118.63123,698.57654,.061815,.061713],east:[124.12077,698.23749,.061816,.061716]}};
 const streetX=(edge,z)=>edge[0]+(z-edge[1])*edge[z<edge[1]?2:3];
 const streetCuts=courts.map(c=>{
  const {west,east}=streetEdges[c.name],n=c.east[1]-4.5,s=c.east[1]+4.5,l=Math.min(streetX(west,n),streetX(west,s))-1.2,top=streetX(east,n),bot=streetX(east,s);
  return {bounds:[l,n,Math.max(top,bot),s],cutPolygons:[[n,east[1]],[east[1],s]].map(([a,b])=>[[l,a],[streetX(east,a),a],[streetX(east,b),b],[l,b]])};
 });
 const mats={grass:['#859063',0],asphalt:['#646667',15],paving:['#c0bbaa',55],soil:['#766d58',0],brick:['#777871',30],stone:['#aaa79b',24],plaque:['#d5c7a6',29],inscription:['#52493a',29],setts:['#898a85',55],fieldstone:['#a29983',21],darkstone:['#8b8574',21]};
 const sites=new Map();
 for(const c of courts)for(const p of Object.keys(mats)){if((p==='plaque'||p==='inscription')&&c.name!=='south')continue;if(['fieldstone','darkstone','setts'].includes(p)&&c.name!=='heren')continue;sites.set(pfx+c.name+'-'+p,{court:c,part:p});}
 const wallRun=(a,c,height,s)=>({a,c,height,source:'academic-yard-'+s,pickId:0,campus:false,mesh:false});
 const wallPairs={heren:[wallRun([106.59,572.79],[107.39,594.12],1.86,'heren-entry-north'),wallRun([108.32,622.62],[107.59,599.34],1.86,'heren-entry-south')],south:[wallRun([113.38,679.05],[114.38,696.00],1.88,'south-entry-north'),wallRun([115.45,724.60],[114.70,701.25],1.88,'south-entry-south')]};
 const westEdge=wallRun([32.88,551.8],[37.15,642.6],.57,'heren-west-retaining'),barriers=[...wallPairs.heren,...wallPairs.south,westEdge];
 const treeRoots=new Map([[815503,[83,695]],[850472,[109.8,563.5]],[815010,[108.2,573.0]]]),pits=[treeRoots.get(850472),treeRoots.get(815010)];
 const aprons=[[[105.95,560.38],[110.95,560.12],[111.84,574.20],[106.60,574.45]],[[108.20,621.32],[114.50,621.05],[115.29,635.17],[108.98,635.50]]];
 const align=runs=>{if(!runs)return runs;const src=new Set(runs.map(r=>r.source)),ext=barriers.filter(r=>!src.has(r.source));return ext.length?runs.concat(ext):runs;};
 const lerp=(a,b,t)=>a.map((x,k)=>x+(b[k]-x)*t),dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
 const frame=c=>{
  const {junction:j}=c,dirs={};for(const nm of ['east','west','north','south']){const p=c[nm],d=dist(j,p),sg=nm==='west'||nm==='north'?-1:1;dirs[nm]=p.map((q,i)=>sg*(q-j[i])/d);}
  return (u,v)=>{const x=u<0?dirs.west:dirs.east,z=v<0?dirs.north:dirs.south;return[j[0]+u*x[0]+v*z[0],j[1]+u*x[1]+v*z[1]];};
 };
 const surf=(g,ring,y,height)=>{
  const [a,b,c,d]=ring,n=Math.max(1,Math.ceil(Math.max(dist(a,b),dist(c,d))/3)),m=Math.max(1,Math.ceil(Math.max(dist(b,c),dist(d,a))/3));
  const at=(i,j)=>{const [x,z]=lerp(lerp(a,b,i/n),lerp(d,c,i/n),j/m);return[x,height(x,z)+(typeof y==='function'?y(x,z):y),z];};
  for(let i=0;i<n;i++)for(let j=0;j<m;j++)g.quad(at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j));
 };
 function westMargin(g,height){
  const [a,c]=[westEdge.a,westEdge.c],xAt=z=>a[0]+(z-a[1])*(c[0]-a[0])/(c[1]-a[1]),rows=32,cols=25,sts=[];
  for(let j=0;j<=rows;j++){
   const v=j/rows,z=549.40+v*99.1,x=xAt(z),east=106.3+4.46*v,row=[];
   for(let i=0;i<=cols;i++){const u=i/cols,px=x+.21+(east-x-.21)*u,pz=z-u*(4.1-1.2*v),er=.53*Math.max(0,1-(px-x-.21)/9)*Math.max(0,Math.min(1,(pz-549.40)/2.4,(645.0-pz)/2.4));row.push([px,height(px,pz)+.055+er,pz]);}
   sts.push(row);
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const vc=j>=24&&j<28?6:5;if(j>=5&&j<28&&i>=vc)continue;g.quad(sts[j][i],sts[j+1][i],sts[j+1][i+1],sts[j][i+1]);}
 }
 function gallerySteppingStones(g,height){
  const cnt=12,ctr=t=>[46.45+6.64*t,634.15*(1-t)**3+3*631.62*(1-t)**2*t+3*630.16*(1-t)*t*t+630.98*t**3];
  for(let i=0;i<cnt;i++){
   const a=ctr((i+.075)/cnt),b=ctr((i+.925)/cnt),l=dist(a,b),nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l,cn=(p,w)=>[p[0]+nx*w,p[1]+nz*w],ring=[cn(a,-.44),cn(b,-.44),cn(b,.44),cn(a,.44)];
   surf(g,ring,.12,height);
   for(let j=0;j<4;j++){const p=ring[j],q=ring[(j+1)%4],bs=x=>[x[0],height(...x)+.038,x[1]],tp=x=>[x[0],height(...x)+.12,x[1]];g.quad(bs(p),tp(p),tp(q),bs(q));}
  }
 }
 function galleryBamboo(engine){
  const plant=Y.TeachingCourtModel?.bambooGeometry();if(!plant)return;
  const rnd=M.rng(21630);
  for(const [cx,cz,w,l,cnt] of [[51.7,626.25,1.4,4.3,11],[51.4,634.65,1.8,2.5,12]])for(let i=0;i<cnt;i++){
   const x=cx+(rnd()-.5)*w,z=cz+(rnd()-.5)*l,sp=.86+.43*rnd(),sc=(2.25+2.02*rnd())/2.5,row=M.transform([x,.05,z],[sp,sc,sp],rnd()*TAU);
   engine.add('heren-west-gallery-culms',plant.wood,row,'#7d855a',[24,0,0,0]);engine.add('heren-west-gallery-leaves',plant.leaf,row,'#688250',[38,0,0,0]);
  }
 }
 function gableAprons(g,part,height){
  const r=.70,ed=.115;
  for(const ring of aprons){
   const [a,b,c,d]=ring,lp=pits.filter(p=>p[1]>a[1]-1&&p[1]<d[1]+1),west=z=>a[0]+(z-a[1])*(d[0]-a[0])/(d[1]-a[1]),east=z=>b[0]+(z-b[1])*(c[0]-b[0])/(c[1]-b[1]);
   if(part==='setts'){
    const zs=[Math.max(a[1],b[1]),...lp.flatMap(p=>[p[1]-r,p[1]+r]),Math.min(c[1],d[1])].sort((u,v)=>u-v);
    for(let k=1;k<zs.length;k++){
     const lo=zs[k-1],hi=zs[k],pit=lp.find(p=>Math.abs((lo+hi)/2-p[1])<r),l=west(lo),rt=east(lo),L=west(hi),R=east(hi);
     const strip=(u,v,U,V)=>surf(g,[[u,lo],[v,lo],[V,hi],[U,hi]],.163,height);
     if(pit){strip(l,pit[0]-r,L,pit[0]-r);strip(pit[0]+r,rt,pit[0]+r,R);}else strip(l,rt,L,R);
    }
   }
   for(const [x,z] of lp){
    const sq=(u,v,U,V,y)=>surf(g,[[x+u,z+v],[x+U,z+v],[x+U,z+V],[x+u,z+V]],y,height);
    if(part==='soil')sq(-r,-r,r,r,.148);
    if(part==='stone'){sq(-r-ed,-r-ed,r+ed,-r,.203);sq(-r-ed,r,r+ed,r+ed,.203);sq(-r-ed,-r,-r,r,.203);sq(r,-r,r+ed,r,.203);}
   }
  }
 }
 function ground(g,court,part,height){
  const {junction:j,lane,shoulder}=court,world=frame(court),rim=lane+shoulder,west=-dist(j,court.west)+1.9,east=dist(j,court.east)-2.76,north=-dist(j,court.north)+1.9,south=dist(j,court.south)-1.9,org=world(0,0);
  const local=p=>{for(const u of [-1,1])for(const v of [-1,1]){const px=world(u,0),pz=world(0,v),ux=(px[0]-org[0])/u,uz=(px[1]-org[1])/u,vx=(pz[0]-org[0])/v,vz=(pz[1]-org[1])/v,det=ux*vz-uz*vx,X=p[0]-org[0],Z=p[1]-org[1],x=(X*vz-Z*vx)/det,z=(ux*Z-uz*X)/det;if(u*x>=0&&v*z>=0)return[x,z];}};
  const beds=court.trees.map(local),r=.73;
  const patch=(x1,z1,x2,z2,y)=>{
   if(x2!==east){surf(g,[world(x1,z1),world(x2,z1),world(x2,z2),world(x1,z2)],y,height);return;}
   const inner=Math.max(x1,east-2),a=world(inner,z1),d=world(inner,z2);if(x1<inner)surf(g,[world(x1,z1),a,d,world(x1,z2)],y,height);
   const rm=streetEdges[court.name].west,axis=world(inner+1,z1).map((v,k)=>v-a[k]);
   const sp=st=>{const sl=rm[st[1]<rm[1]?2:3],rn=(streetX(rm,st[1])-st[0])/(axis[0]-axis[1]*sl),z=st[1]+rn*axis[1];return[streetX(rm,z),z];};
   const b=sp(a),c=sp(d),dp=z=>streetX(rm,z)-(a[0]+(d[0]-a[0])*(z-a[1])/(d[1]-a[1]));
   surf(g,[a,b,c,d],(x,z)=>.12+(y-.12)*Math.min(1,Math.max(0,(streetX(rm,z)-x)/dp(z))),height);
  };
  const tile=(x1,z1,x2,z2,y)=>{
   const cuts=beds.filter(([x,z])=>x+r>x1&&x-r<x2&&z+r>z1&&z-r<z2);if(!cuts.length)return patch(x1,z1,x2,z2,y);
   const xs=[x1,x2],zs=[z1,z2];for(const [x,z] of cuts){for(const t of [x-r,x+r])if(t>x1&&t<x2)xs.push(t);for(const t of [z-r,z+r])if(t>z1&&t<z2)zs.push(t);}
   xs.sort((a,b)=>a-b);zs.sort((a,b)=>a-b);
   for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){const mx=(xs[i-1]+xs[i])/2,mz=(zs[j-1]+zs[j])/2;if(!cuts.some(([x,z])=>Math.abs(mx-x)<r&&Math.abs(mz-z)<r))patch(xs[i-1],zs[j-1],xs[i],zs[j],y);}
  };
  if(part==='grass'){if(court.name==='heren')westMargin(g,height);for(const poly of court.margins)surf(g,poly,.055,height);for(const [x1,x2] of [[west,-rim],[rim,east-2.0]])for(const [z1,z2] of [[north,-rim],[rim,south]])tile(x1,z1,x2,court.name==='south'&&x2<0&&z1>0?z2-1.3:z2,.055);return;}
  if(part==='soil'){if(court.name==='heren')gableAprons(g,part,height);for(const [x,z] of beds)patch(x-r,z-r,x+r,z+r,.148);return;}
  if(part==='asphalt'){tile(west,-lane,east,lane,.158);tile(-lane,north,lane,-lane,.158);tile(-lane,lane,lane,south,.158);return;}
  for(const [a,b] of [[-rim,-lane],[lane,rim]]){tile(west,a,-lane,b,.163);tile(lane,a,east,b,.163);tile(a,north,b,-rim,.163);tile(a,rim,b,south,.163);}
 }
 function retaining(g,part,height){
  const {a,c}=westEdge,len=dist(a,c),dx=(c[0]-a[0])/len,dz=(c[1]-a[1])/len,at=(s,y,n)=>{const x=a[0]+dx*s-dz*n,z=a[1]+dz*s+dx*n;return[x,height(x,z)+y,z];},sts=88,pt=len/sts;
  for(let i=0;i<sts;i++){
   const l=i*pt,hi=(i+1)*pt;
   if(part==='stone'){g.quad(at(l,.58,.22),at(hi-.011,.58,.22),at(hi-.011,.58,-.30),at(l,.58,-.30));g.quad(at(l,.50,.22),at(hi-.011,.50,.22),at(hi-.011,.58,.22),at(l,.58,.22));}
   if(part!=='fieldstone'&&part!=='darkstone')continue;
   if(part==='darkstone')g.quad(at(l,.015,.18),at(hi,.015,.18),at(hi,.51,.18),at(l,.51,.18));
   for(let row=0;row<2;row++)for(let k=0;k<2;k++){
    if(((i+row+k)%4===0)!==(part==='darkstone'))continue;
    const l0=l+k*pt*.5+.015,h0=l+(k+1)*pt*.5-.015,mid=.245+.058*Math.sin(i*2.1+k*1.7),bot=row?mid+.012:.030,top=row?.497:mid-.007;
    const vs=[[l0+.025,bot],[h0-.09,bot+.004],[h0,bot+.055],[h0-.015,top-.024],[h0-.080,top],[l0+.072,top-.008],[l0,top-.063]],cen=at((l0+h0)/2,(bot+top)/2,.218+.009*Math.sin(i));
    for(let v=0;v<vs.length;v++)g.tri(cen,at(...vs[v],.188),at(...vs[(v+1)%vs.length],.188));
   }
  }
 }
 function wall(g,court,part,height,run,plaque){
  const north=court.name==='heren',{a,c}=run,len=dist(a,c),dx=(c[0]-a[0])/len,dz=(c[1]-a[1])/len;
  const pt=(s,y,n)=>{const x=a[0]+dx*s-dz*n,z=a[1]+dz*s+dx*n;return[x,height(x,z)+y,z];};
  const blk=(s0,s1,y0,y1,n0,n1)=>{const rg=n=>[[s0,y0],[s1,y0],[s1,y1],[s0,y1]].map(([s,y])=>pt(s,y,n)),lo=rg(n0),hi=rg(n1);g.quad(...hi);g.quad(...lo.slice().reverse());for(let i=0;i<4;i++){const k=(i+1)%4;g.quad(lo[i],lo[k],hi[k],hi[i]);}};
  const dp=.145,bot=north?.62:.69,top=north?1.72:1.74;
  if(part==='stone'){
   if(!north&&plaque){const st=len-2.00,en=len-.43,ins=.202;blk(0,st,top,run.height,-.202,ins);blk(st,en,top,top+.025,-dp,ins);blk(st,en,top+.025,top+.069,-.184,ins);blk(st,en,top+.069,top+.083,-.155,ins);blk(st,en,top+.083,run.height,-.202,ins);}
   else blk(0,len,top,run.height,-.202,.202);
   for(let i=0;i<5;i++){const lo=i*.408+.010,hi=(i+1)*.408;blk(len-.43,len+.08,lo,hi,-.21,.21);blk(len-.32,len+.04,lo,hi,-.28,.28);blk(len-.23,len-.04,lo,hi,-.303,.303);}
   return;
  }
  if(part==='inscription'){
   if(!plaque)return;const {width,height:rows,xy,triangles}=Y.AcademicYardPlaque,vs=[];
   for(let i=0;i<xy.length;i+=2)vs.push(pt(len-.67-.93*xy[i]/width,1.54-.57*xy[i+1]/rows,-.1865));
   for(let i=0;i<triangles.length;i+=3)g.tri(vs[triangles[i]],vs[triangles[i+1]],vs[triangles[i+2]]);return;
  }
  if(part==='plaque'){
   if(!plaque)return;blk(len-1.60,len-.67,.97,1.54,-.182,-.152);
   for(const y of [.985,1.515])blk(len-1.584,len-.686,y,y+.009,-.19,-.181);
   for(const s of [len-1.584,len-.695])blk(s,s+.009,.994,1.515,-.19,-.181);return;
  }
  blk(0,len,.025,bot,-dp,dp);
  const dRings=ol=>[-dp,dp].map(n=>ol.map(([s,y])=>pt(s,y,n)));
  const cell=(l,r,lo,hi)=>{
   const x=(l+r)/2,y=(lo+hi)/2,w=(r-l)/2,hh=(hi-lo)/2;
   const out=north?[[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]]:[[-.36,-1],[.36,-1],[1,-1],[1,-.35],[1,.35],[1,1],[.36,1],[-.36,1],[-1,1],[-1,.35],[-1,-.35],[-1,-1]];
   const inn=north?[[0,-.69],[.31,-.36],[.60,0],[.31,.36],[0,.69],[-.31,.36],[-.60,0],[-.31,-.36]]:[[-.18,-.72],[.18,-.72],[.18,-.26],[.55,-.26],[.55,.26],[.18,.26],[.18,.72],[-.18,.72],[-.18,.26],[-.55,.26],[-.55,-.26],[-.18,-.26]];
   const sc=v=>v.map(([u,v2])=>[x+u*w,y+v2*hh]),[bk,ft]=dRings(sc(out)),[rr,fc]=dRings(sc(inn));
   for(let k=0;k<out.length;k++){const n=(k+1)%out.length;g.quad(ft[k],ft[n],fc[n],fc[k]);g.quad(bk[n],bk[k],rr[k],rr[n]);g.quad(fc[k],fc[n],rr[n],rr[k]);}
  };
  const rows=north?4:3,cells=Math.round(len/(north?.44:.59)),pitch=len/cells;
  for(let row=0;row<rows;row++){
   const lo=bot+(top-bot)*row/rows,hi=bot+(top-bot)*(row+1)/rows,ph=row%2?pitch*.5:0;
   if(ph)blk(0,ph,lo,hi,-dp,dp);
   for(let k=0;k<cells-(ph?1:0);k++)cell(ph+k*pitch,ph+(k+1)*pitch,lo,hi);
   if(ph)blk(len-ph,len,lo,hi,-dp,dp);
  }
 }
 function shape(key,height=()=>0){
  const g=new G.Geometry(),spec=sites.get(key);if(!spec)return g;
  const {court,part}=spec;
  if(['brick','stone','plaque','inscription'].includes(part)){
   for(const [i,run] of wallPairs[court.name].entries())wall(g,court,part,height,run,i===0);
   if(court.name==='heren'&&part==='stone'){retaining(g,part,height);gableAprons(g,part,height);}
  }else if(part==='fieldstone'||part==='darkstone')retaining(g,part,height);
  else if(part==='setts'){gableAprons(g,part,height);gallerySteppingStones(g,height);}
  else ground(g,court,part,height);
  return g;
 }
 Y.AcademicYardBoundaries={shape,align,barriers,treeRoots,streetCuts,handles:k=>sites.has(k),isWalkSurface:k=>['grass','asphalt','paving','soil','setts'].includes(sites.get(k)?.part),isWall:k=>['brick','stone','fieldstone','darkstone','plaque'].includes(sites.get(k)?.part),emit(e,height){for(const [k,{part}] of sites){const [col,mat]=mats[part];e.add(k,shape(k,height),M.identity(),col,[mat,0,0,0]);}galleryBamboo(e);}};
}

// 7. CanteenFronts
{
 const glyphs={
  "艺":[[11,122,14,104,5,101,2,96,8,92,19,93,22,86,30,84,21,119,19,121,62,127,53,98,38,80,46,81,67,96,93,97,88,105,70,106,78,120,70,127,37,78,11,73,2,68,2,63,13,61,22,66,40,69,32,57,24,35,24,20,30,10,40,3,61,0,99,0,117,3,126,10,126,23,122,28,117,39,114,39,110,28,93,20,54,18,40,23,37,32,45,52,48,53,54,63,62,67,67,73,61,78],[[0,1,2,3,4,5,6,7,8,9],[10,11,12,13,14,15,16,17,18,19],[20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50]],[4,2,3,1,4,5,5,6,7,0,8,9,8,0,1,4,1,2,8,5,7,8,1,5,11,12,13,14,15,16,10,18,19,17,10,11,11,13,14,14,16,17,18,10,17,11,14,17,24,21,22,22,23,24,29,44,28,43,29,30,42,31,32,41,33,34,40,35,36,40,38,39,26,46,47,50,48,49,26,50,20,25,21,24,45,28,44,41,32,33,40,36,37,38,40,37,50,47,48,21,25,20,35,40,34,20,25,26,34,40,41,50,26,47,32,41,42,27,46,26,31,42,30,46,27,45,30,42,43,28,45,27,29,43,44]],
  "园":[[57,106,40,103,39,96,44,93,67,96,71,104,59,87,30,84,19,79,19,74,22,72,40,77,37,62,25,42,37,47,45,57,51,71,45,78,49,79,59,79,59,55,66,45,77,41,94,42,103,48,103,54,94,61,94,67,89,66,86,56,77,53,69,57,66,71,67,79,94,78,96,85,91,87,44,35,24,30,22,23,35,22,45,25,69,25,91,22,96,25,96,32,93,35,10,109,8,48,7,38,2,32,3,19,8,14,15,20,17,96,20,99,20,105,15,109,45,127,22,120,20,112,27,112,52,121,84,121,103,116,108,22,103,17,86,19,74,18,84,14,103,1,111,0,123,10,128,19,123,63,123,104,126,116,118,121,91,127],[[0,1,2,3,4,5],[6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36],[37,38,39,40,41,42,43,44,45,46],[47,48,49,50,51,52,53,54,55,56,57],[58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78]],[3,1,2,0,3,4,4,5,0,1,3,0,10,7,8,8,9,10,12,13,14,11,16,17,31,20,21,24,29,23,29,24,25,26,27,28,36,34,35,33,36,6,11,7,10,15,12,14,16,12,15,30,23,29,26,28,29,34,36,33,17,7,11,16,11,12,25,26,29,19,33,6,18,7,17,23,30,22,33,19,32,7,18,6,22,30,21,6,18,19,21,30,31,20,32,19,32,20,31,40,38,39,37,40,41,46,43,44,44,45,46,40,37,38,43,46,42,42,37,41,37,42,46,53,50,51,51,52,53,47,55,56,56,57,47,50,53,49,55,47,54,48,49,53,48,54,47,54,48,53,61,59,60,58,61,62,69,67,68,66,71,72,65,72,73,64,76,77,63,78,58,61,58,59,67,69,66,71,66,70,76,64,75,58,62,63,70,66,69,64,78,63,72,65,66,78,64,77,74,65,73,75,64,74,65,74,64]],
  "食":[[53,128,50,127,48,119,36,106,33,98,1,63,10,67,28,81,30,81,49,105,54,105,77,82,105,65,110,63,112,66,127,71,123,77,93,87,82,93,77,99,74,99,69,105,58,109,56,111,60,114,61,118,58,126,77,49,63,35,49,37,46,33,68,17,70,17,70,14,82,4,87,3,90,6,93,14,85,22,72,30,83,38,83,45,48,95,45,89,50,82,55,80,55,78,40,73,36,75,34,71,33,23,30,13,28,11,28,6,34,0,41,2,55,23,53,24,48,20,39,17,41,41,55,47,67,47,73,62,74,78,69,80,58,79,60,80,63,88,59,91,45,71,59,73,59,68,44,63,41,59,48,57,58,60,58,55,40,48,40,68],[[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26],[27,28,29,30,31,32,33,34,35,36,37,38,39,40,41],[42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69],[70,71,72,73,74,75,76,77,78,79]],[26,1,2,9,3,4,4,5,6,4,8,9,17,12,14,12,13,14,14,15,16,18,19,20,10,21,22,23,24,25,1,26,0,4,6,7,12,17,11,14,16,17,21,10,20,2,25,26,8,4,7,18,11,17,25,2,23,3,9,2,20,11,18,9,23,2,23,9,10,11,20,10,23,10,22,28,29,30,39,31,32,38,33,34,34,35,36,34,37,38,27,40,41,40,27,28,31,28,30,37,34,36,32,38,39,40,28,39,33,38,32,31,39,28,69,43,44,47,79,70,75,73,74,73,75,76,49,47,48,78,49,50,51,52,53,53,54,55,58,56,57,77,62,63,71,64,65,45,68,69,43,69,42,69,44,45,46,47,70,73,76,72,47,49,79,51,53,55,56,58,55,62,77,61,71,65,66,68,45,67,46,70,71,63,76,77,79,49,78,59,51,55,55,58,59,67,45,66,66,46,71,51,59,50,46,66,45,60,50,59,72,64,71,50,60,78,64,72,63,61,78,60,76,63,72,78,61,77]],
  "堂":[[28,108,25,105,27,98,33,92,38,92,41,97,39,103,37,106,49,128,48,92,33,89,19,81,13,83,10,80,8,71,0,62,0,51,3,48,10,48,15,51,18,71,24,78,43,85,49,85,49,83,53,80,57,81,60,86,81,86,93,84,101,79,94,66,100,68,122,68,127,73,127,80,112,87,63,93,68,98,93,110,94,116,81,123,77,121,71,110,63,104,66,123,60,127,76,74,47,72,35,65,43,44,46,42,52,42,51,33,39,31,37,26,41,24,51,26,51,14,24,8,24,5,28,1,33,0,44,6,72,7,100,4,104,7,104,13,99,18,67,18,67,26,79,24,82,31,76,37,67,37,63,44,70,44,72,47,72,55,85,63,85,71,53,67,66,66,58,55,49,53,46,59,46,63],[[0,1,2,3,4,5,6,7],[8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46],[47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80],[81,82,83,84,85,86]],[0,1,2,5,3,4,3,5,6,2,7,0,3,6,2,7,2,6,13,20,11,11,12,13,19,16,18,16,17,18,14,19,20,23,24,25,23,26,27,30,31,32,35,33,34,33,35,36,42,39,40,40,41,42,44,45,46,44,8,9,20,13,14,16,19,15,26,23,25,33,30,32,28,36,37,43,39,42,8,44,46,11,21,10,15,19,14,9,23,27,33,36,30,39,43,38,11,20,21,30,36,29,44,38,43,22,10,21,36,28,29,38,44,37,10,22,9,27,28,37,37,44,9,23,9,22,27,37,9,86,48,49,85,49,50,49,85,86,84,51,52,56,54,55,54,56,57,61,59,60,59,61,62,67,65,66,65,67,68,73,71,72,70,73,74,75,76,77,47,79,80,48,86,81,84,85,50,54,57,53,63,59,62,65,68,64,71,73,70,75,77,78,82,79,47,48,81,47,51,84,50,70,53,57,59,63,58,69,64,68,52,74,75,79,82,78,47,81,82,84,52,83,69,57,58,64,58,63,53,74,52,83,78,82,75,83,52,64,69,58,78,83,75,70,57,69,74,53,70]],
  "松":[[104,110,97,106,99,100,115,84,125,87,128,92,125,102,114,110,82,83,68,54,59,43,60,23,69,22,87,27,95,32,100,39,105,34,107,28,110,25,114,25,118,27,120,34,120,47,115,48,100,62,94,61,94,50,97,47,74,44,75,49,92,71,92,76,85,83,31,128,28,119,28,98,1,89,5,79,10,79,16,85,24,88,26,88,26,84,9,45,0,34,0,30,8,31,18,41,20,49,28,59,26,14,28,6,31,1,34,1,38,9,38,47,40,61,53,59,55,75,79,100,79,105,73,112,70,112,49,75,41,74,39,76,41,91,53,89,54,101,40,102,43,119,38,125],[[0,1,2,3,4,5,6,7],[8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32],[33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71]],[0,1,2,5,3,4,3,5,6,2,7,0,7,2,3,3,6,7,12,10,11,28,12,13,27,14,15,19,17,18,17,19,20,23,21,22,26,24,25,24,26,27,8,30,31,31,32,8,10,28,9,28,14,27,17,20,16,15,23,27,24,27,23,9,30,8,21,16,20,16,23,15,30,9,29,23,16,21,29,9,28,14,28,13,10,12,28,69,34,35,38,36,37,36,38,39,46,44,45,43,46,47,54,51,53,51,52,53,50,55,49,63,57,58,62,59,60,60,61,62,66,67,68,34,70,71,34,71,33,36,39,35,46,43,44,51,54,50,59,62,58,58,62,63,66,68,69,34,69,70,35,39,40,48,43,47,55,50,54,57,63,56,35,66,69,41,35,40,49,43,48,49,55,56,56,63,64,66,35,41,43,49,42,65,56,64,42,66,41,65,42,49,56,65,49,66,42,65]],
  "林":[[79,127,77,121,77,89,59,81,61,75,67,75,71,79,74,79,62,51,60,51,60,57,52,65,43,65,43,67,49,72,48,80,56,81,59,85,56,91,52,95,49,95,44,91,47,117,41,121,38,89,20,79,25,69,28,69,34,74,36,74,36,72,27,56,21,50,21,48,8,33,1,23,12,29,33,50,35,50,31,14,35,6,39,6,39,22,57,32,72,47,74,53,76,51,74,19,74,6,76,0,84,1,86,7,86,48,110,22,128,28,126,32,101,48,86,68,86,73,88,74,87,81,107,81,110,87,107,91,102,93,95,93,94,91,87,90,89,123,84,127,41,61,49,49,52,47,56,48,59,47,50,36,40,30],[[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69],[70,71,72,73,74,75,76]],[67,1,2,5,3,4,3,5,6,71,10,11,29,14,15,18,16,17,15,18,19,19,20,21,24,22,23,27,25,26,25,27,28,37,32,33,36,34,35,33,36,37,41,39,40,39,41,42,38,76,70,73,71,72,75,76,42,8,44,45,51,48,50,48,49,50,47,52,46,55,53,54,53,55,56,58,59,60,63,61,62,61,63,64,64,65,66,1,68,69,1,69,0,3,6,2,70,11,12,18,15,16,22,24,21,25,28,24,36,33,34,76,39,42,10,73,9,43,75,42,44,74,43,48,51,47,53,56,52,66,61,64,1,67,68,2,6,7,21,15,19,29,24,28,32,37,31,39,76,38,9,73,74,43,74,75,52,47,51,52,56,57,61,66,60,60,2,7,24,15,21,15,24,29,38,31,37,31,38,70,57,46,52,60,66,67,45,7,8,14,29,13,31,70,30,46,57,45,2,60,67,30,13,29,13,30,70,7,57,58,60,7,58,13,70,12,57,7,45,71,11,70,44,8,74,73,10,71,74,8,9]],
  "快":[[9,91,4,86,1,78,1,66,3,59,10,60,16,67,17,81,15,89,67,127,63,103,51,98,48,93,39,95,33,92,34,86,39,81,46,81,51,87,49,91,63,92,61,73,58,71,40,67,36,63,38,57,44,57,47,61,58,63,52,33,38,14,37,8,47,14,57,26,60,33,65,39,68,51,71,51,83,25,100,8,109,4,113,4,116,7,126,8,127,16,100,30,89,42,77,60,77,66,118,63,121,68,120,72,113,75,93,75,98,91,101,96,100,102,92,105,77,105,74,123,71,127,77,96,83,96,81,75,73,74,26,120,24,117,22,109,22,55,19,18,19,5,22,0,26,0,30,6,30,83,35,110,34,116],[[0,1,2,3,4,5,6,7,8],[9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60],[61,62,63,64],[65,66,67,68,69,70,71,72,73,74,75,76]],[7,1,2,5,3,4,3,5,6,1,7,8,1,8,0,3,6,2,7,2,6,19,11,12,15,13,14,13,15,16,19,17,18,25,23,24,23,25,26,32,30,31,29,32,33,28,35,36,47,36,37,28,48,64,40,42,39,42,40,41,42,43,44,51,49,50,49,51,52,54,55,56,62,57,58,9,59,60,59,9,10,17,13,16,13,17,19,23,26,27,32,29,30,47,28,36,45,39,42,42,44,45,53,49,52,57,54,56,59,10,58,13,19,12,23,27,22,34,29,33,20,64,61,39,45,38,38,45,46,49,53,48,11,20,10,20,11,19,22,27,28,35,29,34,38,46,37,62,53,54,61,10,20,21,22,28,29,35,28,37,46,47,10,61,58,64,21,28,28,47,48,64,20,21,64,48,63,62,58,61,53,63,48,54,57,62,53,62,63,76,66,67,73,70,72,70,71,72,68,73,74,67,75,76,66,76,65,70,73,69,75,67,74,69,73,68,68,74,67]],
  "餐":[[40,127,40,102,20,84,26,83,36,89,39,82,18,62,28,66,43,77,49,77,52,79,53,87,62,94,62,99,58,102,54,102,53,106,49,109,50,111,60,113,60,120,53,121,47,119,47,126,47,100,50,97,48,92,45,88,39,89,39,93,45,93,89,120,72,117,73,112,80,113,80,109,75,102,63,102,63,99,69,97,70,95,66,91,61,91,59,88,58,84,54,82,53,77,41,61,19,39,16,39,4,25,1,25,1,23,32,42,58,67,63,60,50,56,50,22,47,14,48,3,50,1,55,1,66,12,69,19,79,17,90,6,96,7,97,15,89,22,82,24,82,26,92,31,92,36,88,40,86,40,83,35,75,29,66,29,66,32,76,35,80,46,85,52,85,59,78,62,72,62,72,67,60,70,62,76,69,76,89,56,110,44,127,49,127,56,94,69,79,80,69,84,69,86,76,92,81,92,99,82,103,83,105,85,103,93,86,99,89,106,95,110,96,117,58,53,70,57,70,51,56,45,63,41,68,43,67,40,63,40,56,34,56,41,56,29,61,29,59,25,61,22,65,22,65,19,59,16,56,16],[[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23],[24,25,26,27,28,29,30],[31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106],[107,108,109,110],[111,112,113,114,115,116],[117,118,119,120,121,122,123,124]],[4,2,3,1,4,29,1,30,24,28,29,4,5,6,7,8,9,10,14,12,13,25,14,15,24,16,17,21,19,20,18,21,22,22,23,0,4,1,2,5,28,4,5,7,8,27,10,11,14,25,12,19,21,18,22,0,1,30,1,29,28,5,27,27,8,10,24,15,16,17,18,22,17,1,24,8,27,5,1,17,22,15,24,25,27,11,26,12,25,11,25,26,11,34,32,33,39,37,38,41,42,43,87,45,46,48,49,50,50,51,52,47,53,54,124,59,61,59,60,61,111,110,116,110,111,112,78,115,118,115,117,118,121,119,120,56,116,110,122,62,63,67,65,66,65,67,68,73,75,72,75,73,74,112,79,80,83,81,82,108,83,84,55,86,54,93,90,92,90,91,92,88,94,95,101,99,100,99,101,102,31,105,106,32,34,31,37,39,36,95,43,44,53,50,52,59,124,58,110,112,109,115,78,114,119,121,118,57,116,56,65,68,64,72,75,71,81,109,80,90,93,89,103,99,102,104,31,34,36,39,40,86,46,54,50,53,48,58,124,57,57,117,115,69,64,68,71,75,70,89,93,88,99,103,98,105,31,104,54,46,47,53,47,48,116,57,115,57,124,117,76,64,69,70,75,76,94,88,93,36,98,103,35,104,34,87,46,86,56,110,107,123,124,61,76,69,70,63,76,77,87,88,95,104,35,103,95,44,87,55,56,107,62,123,61,64,76,63,43,96,41,36,103,35,43,95,96,55,107,108,123,62,122,98,36,97,84,55,108,121,122,63,40,97,36,77,121,63,97,40,96,121,77,118,41,96,40,118,77,78,45,87,44,114,78,113,86,55,85,79,113,78,85,55,84,113,79,112,81,83,108,112,80,109,81,108,109]]
 };
 const word=(text,cen,y,z,step,w,h,dp)=>{
  const m=new G.Geometry();
  [...text].forEach((ch,pos)=>{
   const [xy,rings,faces]=glyphs[ch],l=cen+(pos-(text.length-1)/2)*step-w/2,pt=(i,f)=>[l+xy[i*2]*w/128,y+xy[i*2+1]*h/128,z+f*dp];
   for(let i=0;i<faces.length;i+=3){const [a,b,c]=faces.slice(i,i+3);m.tri(pt(a,1),pt(b,1),pt(c,1));m.tri(pt(c,0),pt(b,0),pt(a,0));}
   for(const ring of rings)ring.forEach((a,i)=>{const b=ring[(i+1)%ring.length];m.quad(pt(a,0),pt(b,0),pt(b,1),pt(a,1));});
  });return m;
 };
 const bar=(m,x0,y0,x1,y1,z,th,dp)=>{
  const l=Math.hypot(x1-x0,y1-y0),ox=(y1-y0)/l*th/2,oy=(x0-x1)/l*th/2,c=[[x0+ox,y0+oy],[x1+ox,y1+oy],[x1-ox,y1-oy],[x0-ox,y0-oy]],ft=c.map(([x,y])=>[x,y,z+dp/2]),bk=c.map(([x,y])=>[x,y,z-dp/2]);
  m.quad(...ft);m.quad(...bk.slice().reverse());for(let i=0;i<4;i++){const j=(i+1)%4;m.quad(bk[i],bk[j],ft[j],ft[i]);}
 };
 const sLet='054-arched-dark-canopy-plane',sFrm='054-arched-dark-canopy-054-small-front-pediment',handles=k=>k===sLet||k===sFrm;
 const songGeometry=isT=>{
  const {ENTRY,FRONT}=Y.Building054;if(isT)return word('松林快餐',ENTRY,4.235,FRONT+1.58,1.12,.88,.53,.064);
  const m=new G.Geometry(),bk=FRONT+1.435,rl=FRONT+1.55;
  for(const s of [-1,1])bar(m,ENTRY+s*2.22,4.115,ENTRY,4.81,bk,.095,.12);
  bar(m,ENTRY,4.12,ENTRY,4.775,bk,.075,.12);
  for(const y of [4.27,4.59])bar(m,ENTRY-2.23,y,ENTRY+2.23,y,rl,.044,.12);
  return m;
 };
 const shopTransform=y=>{const m=Y.Building054,[x,z]=m.world(0,0),e=m.world(1,0);return M.transform([x,y,z],[m.SX,1,m.SZ],Math.atan2(z-e[1],e[0]-x));};
 Y.CanteenFronts={handles,
  fit(key,src,sp,geom){
   if(!handles(key))return null;
   const isT=key===sLet,old=isT?4132831109:105517633,next=isT?1047256569:2010315069,h=fnv(geom.v);
   if(src.length!==28||src[21]!==180)throw Error('Unexpected Songlin canopy ownership');
   if(h===next&&src[20]===(isT?6:24))return null;
   if(h!==old||src[20]!==(isT?8:24))throw Error('Unexpected Songlin canopy source');
   const data=src.slice(),up=songGeometry(isT);
   if(isT){data.set(shopTransform(src[13]-Math.fround(4.56)),0);data.set(M.color('#c7a855'),16);data[20]=6;data[23]=0;data.set([0,0,1,1],24);}
   return {data,geometry:up,spatial:Y.Visibility.prepare(data,up),count:1};
  },
  emit(engine){
   const d=Y.Yiyuan46,m=M.transform([d.origin[0],0,d.origin[1]],[1,1,1],d.rotation),p=new G.Geometry(),z=1.47;
   for(const x of [-1.98,-.66,.66,1.98])for(const o of [-.16,.17])bar(p,x+o,4.010,x+o,4.48,z,.032,.043);
   engine.add('yiyuan46-canopy-letter-feet',p,m,'#4d4240',[24,46,0,0]);
   engine.add('yiyuan46-canopy-raised-name',word('艺园食堂',0,4.14,z+.021,1.32,.83,.91,.078),m,'#87333d',[24,46,0,0]);
  }
 };
}

// 8. CijiGate (must precede CijiWillowBank)
{
 const id=1108,centre=[24.4,-86.5],angle=Math.PI+9.6*Math.PI/180,oldAngle=Math.PI-.16,original=[23,-86.5],sx=4.3/5.8,sz=3/3.5;
 const sin=Math.sin(angle),cos=Math.cos(angle),oldSin=Math.sin(oldAngle),oldCos=Math.cos(oldAngle);
 const ringKey='v24-temple-stone-arch-ring',wallKey='v24-temple-arched-spandrel',cornersKey='1108-pale-chamfer-corners';
 const warped=new Set([ringKey,wallKey,cornersKey]),legacy=new Set([...warped,'box','sphereSmooth','cyl8_1','v9-roof-hipgable','v9-cover-tiles-6.9-4.65-1.43-hipgable','1108-original-roof-soffit-contact']);
 const stations=[[0,.02],[.18,.46],[1.15,1.60],[2.30,2.13],[3.47,3.015],[4.425,3.52],[5.58,4.13],[7.42,5.66]],roofBase=4.13,roofScale=(5.66-roofBase)/(7.42-5.58);
 const level=y=>{let i=1;while(i<stations.length-1&&stations[i][0]<y)i++;const [a,b]=stations[i-1],[c,d]=stations[i];return b+(y-a)*(d-b)/(c-a);};
 const plan=(x,z)=>[centre[0]+cos*x+sin*z,centre[1]-sin*x+cos*z];
 const tv=(x,z)=>{const u=(oldCos*x-oldSin*z)*sx,v=(oldSin*x+oldCos*z)*sz;return[cos*u+sin*v,-sin*u+cos*v];};
 const local=(x,z)=>{const dx=x-centre[0],dz=z-centre[1];return[cos*dx-sin*dz,sin*dx+cos*dz];};
 function fitRow(key,rows,i){
  if(!legacy.has(key)||rows[i+21]!==id)return false;
  const x=rows[i+12]-original[0],y=rows[i+13]-.10,z=rows[i+14]-original[1],d=tv(x,z),fac=warped.has(key),half=key==='box'?Math.abs(rows[i+5])*.5:0;
  let sy=fac?1:(level(y+.002)-level(y-.002))/.004;if(key==='v9-roof-hipgable'||key.startsWith('v9-cover-tiles-'))sy=roofScale;
  let cy=fac?0:level(y);if(half>.0001){const a=level(y-half),b=level(y+half);sy=(b-a)/(2*half);cy=(a+b)*.5;}
  for(let col=0;col<12;col+=4){const v=tv(rows[i+col],rows[i+col+2]);rows[i+col]=v[0];rows[i+col+2]=v[1];rows[i+col+1]*=sy;}
  rows[i+12]=centre[0]+d[0];rows[i+13]=cy;rows[i+14]=centre[1]+d[1];
  if((key===wallKey||key==='box')&&rows[i+20]===24&&(Math.abs(rows[i+23]-.5)<.001||key===wallKey))rows.set(M.color('#973d40'),i+16);
  return true;
 }
 function fit(key,rows,geom){
  if(!warped.has(key))return null;
  const v=geom.v,out=new G.Geometry();
  for(let k=0;k<v.length;k+=24){const p=[],uv=[];for(let j=k;j<k+24;j+=8){p.push([v[j],level(v[j+1]),v[j+2]]);uv.push([v[j+6],v[j+7]]);}out.tri(...p,uv);}
  return {geometry:out,data:rows,spatial:Y.Visibility.prepare(rows,out),count:rows.length/28};
 }
 function ribbon(g,pts,face,base,rise,w){
  let prev;
  for(let i=0;i<pts.length;i++){
   const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,sc=(pts[i][2]??1)*w;
   const ring=[[-1,0],[-.67,.65],[0,1],[.67,.65],[1,0]].map(([d,h])=>[pts[i][0]-dy/l*d*sc,pts[i][1]+dx/l*d*sc,face*(base+h*rise)]);
   if(prev)for(let k=1;k<ring.length;k++)if(face>0)g.quad(prev[k-1],ring[k-1],ring[k],prev[k]);else g.quad(prev[k],ring[k],ring[k-1],prev[k-1]);
   prev=ring;
  }
 }
 function scrolledBand(face,stone,fillet,carving){
  const cy=2.13,rx=1.17*sx,ry=level(3.47)-cy,cv=(t,r,h)=>[Math.cos(t)*(rx+r),cy+Math.sin(t)*(ry+h)];
  const piece=(a,b,inR,outR)=>{const p=[cv(a,...inR),cv(b,...inR),cv(b,...outR),cv(a,...outR)].map(([x,y])=>[x,y,face*1.554]);if(face>0)p.reverse();stone.quad(...p);};
  const edge=[];for(let i=0;i<=64;i++){const t=i*Math.PI/64;edge.push(cv(t,.37,.35));if(i)piece(t-Math.PI/64,t,[0,0],[.38,.36]);}
  ribbon(fillet,edge,face,1.557,.022,.024);
  const spiral=(mid,side)=>{
   const list=[];for(let k=0;k<=27;k++){const t=k/27,phi=-1.35+t*5.85,r=.13*(1-.82*t),arc=mid+side*(r*Math.cos(phi)-.036)/1.05,dr=.188+r*Math.sin(phi);list.push([...cv(arc,dr,dr*.95),.94-.55*t]);}
   ribbon(carving,list,face,1.557,.049,.043);
   const leaf=[];for(let k=0;k<=12;k++){const t=k/12,arc=mid+side*(.014+.205*t),dr=.076+.188*t*t;leaf.push([...cv(arc,dr,dr*.95),.1+Math.sin(Math.PI*t)*1.05]);}
   ribbon(carving,leaf,face,1.558,.039,.044);
  };
  for(const side of [-1,1])for(let i=0;i<4;i++)spiral(side===1?.135+i*.355:Math.PI-.135-i*.355,side);
  for(const s of [-1,1]){
   const x0=s*rx,x1=s*(rx+.38),lo=1.60;let p=[[x0,lo],[x1,lo],[x1,cy],[x0,cy]].map(([x,y])=>[x,y,face*1.554]);if(s*face<0)p.reverse();stone.quad(...p);
   ribbon(fillet,[[x1,lo],[x1,cy]],face,1.557,.022,.024);
   const vine=[];for(let k=0;k<=46;k++){const t=k/46,phi=-1.55+6.05*t,r=.143*(1-.82*t);vine.push([s*(rx+.18+r*Math.cos(phi)),cy-.20+r*Math.sin(phi),1-.49*t]);}
   ribbon(carving,vine,face,1.558,.041,.030);
   for(let j=0;j<3;j++){const leaf=[];for(let k=0;k<=12;k++){const t=k/12;leaf.push([s*(rx+.035+.30*t),lo+.025+.12*Math.sin(Math.PI*t)+.075*j,.05+Math.sin(Math.PI*t)]);}ribbon(carving,leaf,face,1.558,.026,.018);}
  }
 }
 function ornament(face,stone,carving){
  for(const side of [-1,1])for(const top of [false,true]){
   const x=side*2.025,y=top?3.52:1.59,d=top?-1:1,w=.34;let v=[[x,y],[x-side*w,y],[x,y+d*w]].map(([u,h])=>[u,h,face*1.560]);
   if(side*d*face>0)v.reverse();stone.tri(...v);
   for(let j=0;j<3;j++){const line=[];for(let i=0;i<=16;i++){const t=i/16;line.push([x-side*(.045+.20*t),y+d*(.035+.08*Math.sin(Math.PI*t)+j*.033*(1-t)),.12+.84*Math.sin(Math.PI*t)]);}ribbon(carving,line,face,1.563,.016,.010);}
  }
 }
 const northEdge=u=>{const a=local(16.2,-87.75),b=local(31.6,-90.25);return a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]);};
 const westEnd=local(16.2,-87.75)[0],westSeam=4.7,shore=Y.CAMPUS.features.find(f=>f.properties.id==='way/240825571'),[shoreFrom,shoreTo]=shore.geometry.coordinates.slice(8,10).map(p=>local(...p));
 const shoreCentre=u=>shoreFrom[1]+(u-shoreFrom[0])*(shoreTo[1]-shoreFrom[1])/(shoreTo[0]-shoreFrom[0]);
 const roadFeature=Y.CAMPUS.features.find(f=>f.properties.pickId===438),mappedApproach=roadFeature?.geometry,roadHalfWidth=(roadFeature?.properties.width||2)/2;
 const approachRoad=mappedApproach?.type==='LineString'?mappedApproach.coordinates.map(p=>local(...p)):[];
 const roadCentreAt=v=>{for(let i=1;i<approachRoad.length;i++){const a=approachRoad[i-1],b=approachRoad[i];if(v>=Math.min(a[1],b[1])&&v<=Math.max(a[1],b[1])&&a[1]!==b[1])return a[0]+(v-a[1])*(b[0]-a[0])/(b[1]-a[1]);}return null;};
 function pavingHeight(x,z,ground,anchor){
  const [u,v]=local(x,z),end=northEdge(u),sm=t=>(t=Math.max(0,Math.min(1,t)),t*t*(3-2*t));
  const apron=.145+.106*sm((v+1.7)/(end+1.7)),north=sm((v-end+2.0)/2.0),inner=sm((v+5.7)/2.0)*sm((4.65-Math.abs(u))/1.30),road=roadCentreAt(v),edge=road===null?0:sm((roadHalfWidth+.40-Math.abs(u-road))/.80);
  const fitV=north+(1-north)*inner,verge=ground(x,z)+.035+.085*edge,orig=verge+(anchor+apron-verge)*fitV;
  if(u<=westSeam)return orig;
  const toe=shoreCentre(u),rt=ground(x,z)+.123,rh=rt+(anchor+.251-rt)*sm((v-toe)/(end-toe));
  return orig+(rh-orig)*sm((u-westSeam)/.8);
 }
 function apronMeshes(){
  const groups=Array.from({length:5},()=>new G.Geometry()),noise=(i,j,k)=>{const t=Math.sin(i*139.4+j*63.9+k*81.7)*16798.45;return t-Math.floor(t);};
  const clip=(poly,nx,nz,d)=>{const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],v=a[0]*nx+a[1]*nz-d,w=b[0]*nx+b[1]*nz-d;if(v<=0)out.push(a);if((v<0)!==(w<0)){const t=v/(v-w);out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);}}return out;};
  const pt=(a,h)=>{const [x,z]=plan(...a);return[x,pavingHeight(x,z,()=>0,0)+h,z];};
  const pave=(l,r,s,e,cols,rows,ol,seed)=>{
   const cells=[];for(let j=0;j<rows;j++){const row=[];cells.push(row);for(let i=0;i<cols;i++)row.push([l+(i+.13+.74*noise(i+seed,j,1))*(r-l)/cols,s+(j+.12+.76*noise(i+seed,j,2))*(e-s)/rows]);}
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const a=cells[j][i];let poly=ol;for(let v=Math.max(0,j-2);v<=Math.min(rows-1,j+2);v++)for(let u=Math.max(0,i-2);u<=Math.min(cols-1,i+2);u++){if(v===j&&u===i)continue;const b=cells[v][u],dx=b[0]-a[0],dz=b[1]-a[1];poly=clip(poly,dx,dz,(dx*(a[0]+b[0])+dz*(a[1]+b[1]))*.5);}
    if(poly.length<3)continue;
    const mid=poly.reduce((p,q)=>[p[0]+q[0]/poly.length,p[1]+q[1]/poly.length],[0,0]),ins=poly.map(p=>[mid[0]+(p[0]-mid[0])*.966,mid[1]+(p[1]-mid[1])*.966]),st=groups[1+Math.floor(noise(i+seed,j,3)*4)];
    for(let k=1;k<poly.length-1;k++)for(const [g,rg,h] of [[groups[0],poly,0],[st,ins,.006]]){const tri=[rg[0],rg[k],rg[k+1]].map(p=>pt(p,h));g.tri(...tri,tri.map(p=>[p[0],p[2]]));}
   }
  };
  pave(-westSeam,westSeam,-6.15,4,12,15,[[-westSeam,-6.15],[-westSeam,northEdge(-westSeam)],[westSeam,northEdge(westSeam)],[westSeam,-6.15]],0);
  pave(westSeam,westEnd,shoreCentre(westEnd),northEdge(westEnd),5,4,[[westSeam,shoreCentre(westSeam)],[westSeam,northEdge(westSeam)],[westEnd,northEdge(westEnd)],[westEnd,shoreCentre(westEnd)]],12);
  return groups;
 }
 function fitApron(key,geom,ground,anchor){
  if(!key.startsWith('site-walk-ciji-'))return null;
  const v=new Float32Array(geom.v),h=key==='site-walk-ciji-bed'?0:.006;
  for(let i=0;i<v.length;i+=24){const p=[];for(let j=i;j<i+24;j+=8){v[j+1]=pavingHeight(v[j],v[j+2],ground,anchor)+h;p.push([v[j],v[j+1],v[j+2]]);}const n=M.norm(M.cross(M.sub(p[1],p[0]),M.sub(p[2],p[0])));for(let j=i;j<i+24;j+=8)v.set(n,j+3);}
  return {v};
 }
 function moulding(g,path,sec){
  let prev;
  for(let i=0;i<path.length;i++){
   const p=path[i],d=M.norm(M.sub(path[Math.min(i+1,path.length-1)],path[Math.max(0,i-1)])),sd=M.norm(M.cross(d,Math.abs(d[1])>.98?[0,0,1]:[0,1,0])),up=M.cross(sd,d);
   const rg=sec.map(([u,v])=>M.add(M.add(p,M.mul(sd,u)),M.mul(up,v)));
   if(prev)for(let k=0;k<rg.length;k++){const j=(k+1)%rg.length;g.quad(prev[k],rg[k],rg[j],prev[j]);}
   if(i===0||i===path.length-1)for(let k=1;k<rg.length-1;k++)if(i===0)g.tri(rg[0],rg[k],rg[k+1]);else g.tri(rg[0],rg[k+1],rg[k]);
   prev=rg;
  }
 }
 function roofDetail(){
  const covers=new G.Geometry(),crests=new G.Geometry(),ends=new G.Geometry(),w=6.9*sx,d=4.65*sz,rise=1.43*roofScale,edge=t=>.5-.16*Math.min(1,t/.52);
  const surf=(t,x)=>roofBase+rise*(t**1.6+.12*(Math.abs(x)/(w*edge(t)))**10*(1-t)**2),circle=(r,h,n=10)=>Array.from({length:n},(_,i)=>{const a=TAU*i/n;return[r*Math.cos(a),h*Math.sin(a)];});
  const barrel=circle(.047,.052),lip=circle(.052,.057),crest=circle(.065,.073);
  for(const face of [-1,1]){
   for(let i=0;;i++){const x=(-3.45+.24+.205*i)*sx;if(x>(3.45-.14)*sx)break;const at=t=>[x,surf(t,x)+.027,face*d*.5*(1-t)];if(i%2){const line=[];for(let j=0;j<=28;j++){const t=j/28;if(Math.abs(x)>(w*edge(t)-.03))break;line.push(at(t));}if(line.length>1)moulding(covers,line,barrel);}const p=at(0),q=at(.042);moulding(ends,[[x,p[1],p[2]+face*.040],q],lip);}
   for(const side of [-1,1]){
    const sw=[],st=[];for(let j=0;j<=24;j++){const t=j/24,x=side*w*edge(t),z=face*d*.5*(1-t),y=surf(t,x);sw.push([x,y+.075+.19*(1-t)**6,z]);st.push([x,y-.015,z]);if(j){const q=[st[j-1],sw[j-1],sw[j],st[j]];if(M.cross(M.sub(q[1],q[0]),M.sub(q[2],q[0]))[0]*side<0)q.reverse();crests.quad(...q);}}
    moulding(crests,sw,crest);moulding(crests,sw.map(([x,y,z])=>[x-side*.048,y-.068,z]),circle(.030,.032));
   }
  }
  const top=roofBase+rise,span=w*.34;
  moulding(crests,[[-span,top+.025,0],[span,top+.025,0]],[[.14,-.036],[.14,-.004],[.11,.021],[.11,.055],[.081,.072],[-.081,.072],[-.11,.055],[-.11,.021],[-.14,-.004],[-.14,-.036]]);
  for(const side of [-1,1]){const sc=[];for(let i=0;i<=22;i++){const t=i/22,a=-2.58+4.55*t,r=.14-.072*t;sc.push([side*(span+.155+r*Math.cos(a)),top+.204+r*Math.sin(a),0]);}moulding(crests,sc,circle(.074,.048));}
  return [covers,crests,ends];
 }
 function vault(){
  const g=new G.Geometry(),segs=40,rx=1.17*sx-.008,cy=2.13,ry=level(3.47)-cy-.008,xyz=(t,z)=>[rx*Math.cos(t),cy+ry*Math.sin(t),z];
  for(let k=0;k<segs;k++){const a=Math.PI*k/segs,b=Math.PI*(k+1)/segs;g.quad(xyz(a,-1.55),xyz(a,1.55),xyz(b,1.55),xyz(b,-1.55));}
  for(const s of [-1,1]){const x=s*rx,z=s*1.55;g.quad([x,.46,-z],[x,.46,z],[x,cy,z],[x,cy,-z]);}
  return g;
 }
 function emit(engine){
  const paving=apronMeshes();for(let i=0;i<paving.length;i++)engine.add('site-walk-ciji-'+(i||'bed'),paving[i],M.identity(),['#817967','#a39e8c','#979c8d','#b0a58f','#909b92'][i],[21,id,0,0]);
  const base=M.transform([centre[0],0,centre[1]],[1,1,1],angle),mesh=(k,g,c,mat)=>engine.add('ciji-'+k,g,base,c,[mat,id,0,0]),cube=G.box(),cyl=G.cylinder(12);
  const blk=(k,x,y,z,w,h,d,c,mat=10)=>engine.add('ciji-'+k,cube,M.multiply(base,M.transform([x,y,z],[w,h,d])),c,[mat,id,0,0]);
  const rod=(k,a,b,r)=>{const d=M.sub(b,a),v=M.norm(d),u=M.norm(M.cross(v,Math.abs(v[1])>.9?[1,0,0]:[0,1,0])),w=M.cross(u,v);engine.add('ciji-'+k,cyl,M.multiply(base,new Float32Array([...M.mul(u,r),0,...d,0,...M.mul(w,r),0,...a,1])),'#48514e',[9,id,0,0]);};
  const stone=new G.Geometry(),fillet=new G.Geometry(),carved=new G.Geometry();
  for(const face of [-1,1]){scrolledBand(face,stone,fillet,carved);ornament(face,stone,carved);}
  mesh('arch-stone',stone,'#cbc6b6',10);mesh('edge-bead',fillet,'#d2cbb9',24);mesh('flower-relief',carved,'#d2ccbd',24);mesh('inner-vault',vault(),'#87847b',10);
  const [covers,crests,ends]=roofDetail();mesh('clay-covers',covers,'#797b75',25);mesh('ridge-mouldings',crests,'#6d7069',25);mesh('end-tiles',ends,'#686b65',25);
  for(const side of [-1,1]){
   blk('frieze',0,3.75,side*1.548,4.28,.455,.085,'#c4c2b2');
   for(const x of [-1.9,-.94,.94,1.9])blk('frieze-bracket',x,3.80,side*1.60,.073,.31,.08,'#aba99c');
   for(const x of [-2.075,2.075])blk('stone-border',x,2.59,side*1.554,.125,2.23,.064,'#c2beaf');
   for(let i=-14;i<=14;i++){const x=i*.166,lift=.102*(Math.abs(x)/2.40)**8;blk('eave-dentil',x,4.045+lift,side*1.835,.071,.075,.18,'#827f74',10);blk('eave-dentil',x+.02,4.105+lift,side*1.90,.080,.061,.19,'#89857b',10);}
   for(const x of [-1,1])blk('jamb-base',x*1.38,.46+.23,side*1.53,.97,.46,.06,'#b2ad9e');
  }
  const strokes=Y.CijiPlaque;
  if(strokes){
   const g=new G.Geometry(),p=k=>[(strokes.xy[k*2]/strokes.width-.5)*.86,3.745+(.5-strokes.xy[k*2+1]/strokes.height)*.18,1.605];
   for(let k=0;k<strokes.triangles.length;k+=3){const v=strokes.triangles.slice(k,k+3).map(p);if(M.cross(M.sub(v[1],v[0]),M.sub(v[2],v[0]))[2]<0)v.reverse();g.tri(...v);}
   mesh('plaque-ink',g,'#304785',20);blk('plaque',0,3.745,1.582,.99,.31,.039,'#cbc6b6');
   for(const s of [-1,1]){blk('plaque-moulding',s*.515,3.745,1.61,.024,.34,.020,'#a7a695');blk('plaque-moulding',0,3.745+s*.17,1.61,1.05,.025,.020,'#a7a695');}
  }
  for(const face of [-1,1]){const bed=face===1?.251:.145;for(let i=0;i<2;i++){const top=bed+(.46-bed)*(i+1)/2,z=face*(2.11-i*.285),bot=.03;blk('steps',0,(top+bot)/2,z,1.71,top-bot,.315,'#b8b3a0');}}
  const lt=new G.Geometry();
  for(const face of [-1,1]){
   const z=face*2.74,foot=face===1?.251:.145;
   for(const x of [-3.05,0,3.05])rod('rail-post',[x,foot-.03,z],[x,foot+1.02,z],.026);
   for(const y of [.51,1.00])rod('rail-tube',[-3.05,foot+y,z],[3.05,foot+y,z],.026);
   for(const x of [-2.39,2.39]){
    blk('lantern-foot',x,foot+.11,face*2.17,.254,.22,.254,'#9e957e');blk('lantern-crown',x,foot+.232,face*2.17,.282,.035,.282,'#aaa18c');
    for(const s of [-1,1]){blk('lantern-inset',x,foot+.117,face*2.17+s*.128,.158,.135,.008,'#615f54');for(let k=-1;k<=1;k++){const h=k===0?.149:.092;for(const ln of [-1,1]){const cx=x+k*.047,cy=foot+.117,z2=face*2.17+s*.134,dx=ln*h*.29,dy=h*.40,pan=[[cx-dx-.006,cy-dy,z2],[cx-dx+.006,cy-dy,z2],[cx+dx+.006,cy+dy,z2],[cx+dx-.006,cy+dy,z2]];if(s<0)pan.reverse();lt.quad(...pan);}}}
   }
  }
  mesh('lantern-grille',lt,'#ada58e',10);
  for(const x of [-3.05,3.05])for(const y of [.51,1.00])rod('rail-tube',[x,.145+y,-2.74],[x,.251+y,2.74],.026);
  for(const x of [1.09,1.75])rod('notice-post',[x,.145,-2.35],[x,1.65,-2.35],.018);
  blk('notice-foot',1.42,.168,-2.35,.86,.062,.28,'#464641',9);blk('notice-frame',1.42,1.46,-2.35,.72,.43,.055,'#464641',9);blk('notice-face',1.42,1.46,-2.384,.661,.365,.012,'#703a35',20);
 }
 function tombApproach(){const [foot,crest]=mappedApproach.coordinates,dx=crest[0]-foot[0],dz=crest[1]-foot[1],t=5.6/Math.hypot(dx,dz);return{p:[foot[0]+t*dx,foot[1]+t*dz],yaw:Math.atan2(dx,-dz),pitch:.09};}
 function approach(north,aspect=1.45){const face=north?1:-1,hv=Math.tan(1.05/2)*Math.max(.34,aspect),d=Math.max(7.35,Math.min(north?17.5:18,2.74+3.22/(.89*hv))),rd=roadCentreAt(-d),u=north?.15:rd===null?-.12:rd-.44,p=plan(u,face*d),q=plan(0,0);return{p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:Math.atan2(1.05,d)};}
 const feature=Y.CAMPUS.features.find(f=>f.properties.pickId===id),outline=[[-2.15,-1.50],[2.15,-1.50],[2.15,1.50],[-2.15,1.50],[-2.15,-1.50]].map(q=>plan(...q)),eaves=[[-2.63,-1.94],[2.63,-1.94],[2.63,1.94],[-2.63,1.94]].map(q=>plan(...q)),bound=eaves.map(p=>p[0]),depth=eaves.map(p=>p[1]);
 feature.geometry={type:'Polygon',coordinates:[outline]};
 Object.assign(feature.properties,{centre:centre.slice(),rotation:angle,height:5.66,bounds:[Math.min(...bound),Math.min(...depth),Math.max(...bound),Math.max(...depth)],frontObservation46:{target:[centre[0],2.45,centre[1]],bounds:[Math.min(...bound),0,Math.min(...depth),Math.max(...bound),5.66,Math.max(...depth)],yaw:angle,elevation:.14},aliases:['慈济寺','花神庙','慈济寺山门','花神庙山门'],summary:'从南面石券门望向未名湖，宝相花纹绕着拱口。湖侧的蓝字门额从右向左题作“重修慈濟寺”。',scopeNote:'门身面阔 4.3 米、进深 3 米采用馆藏记录。屋脊、阶高和护栏位置按两侧照片拟合。'});
 const westernLakeFork=plan(3.98,3.85),tombVisitorStop=plan(2.11,-15.70),visitorStop=k=>k===1108?westernLakeFork:k===1105?tombVisitorStop:null;
 const visitorEdge=edge=>(edge.source==='way/240825571'||edge.source==='way/1098805616'||edge.source==='way/1098805617')&&[edge.points[0],edge.points.at(-1)].some(p=>p===westernLakeFork||p===tombVisitorStop);
 function passage(edge){
  const {source,points}=edge;if(source!=='way/240825571'&&source!=='way/1098805616'&&source!=='way/1098805617')return null;
  const southLake=source==='way/240825571',fork=southLake||source==='way/1098805616'?[22.154,-87.939]:[25.297,-68.342],first=points[0],last=points.at(-1),near=(p,q)=>Math.abs(p[0]-q[0])<.01&&Math.abs(p[1]-q[1])<.01;
  if(!near(first,fork)&&!near(last,fork))return null;
  const rev=near(last,fork),outer=rev?first:last,int=points.slice(1,-1);if(rev)int.reverse();
  let line;
  if(southLake){const [u]=local(...outer),bends=u<0?[[-3.18,3.85],[-3.83,3.55],[-4.45,2.72]]:[[5.25,2.94],[6.40,.74],[8.15,.32]];line=[westernLakeFork,...bends.map(q=>plan(...q)),...int,outer];}
  else if(source==='way/1098805616'){if(!near(outer,[25.297,-68.342]))return null;line=[westernLakeFork,...[[4.08,2.70],[4.08,-2.70],[3.79,-3.50],[3.01,-3.88],[2.03,-4.05]].map(q=>plan(...q)),...int,tombVisitorStop];}
  else line=[tombVisitorStop,plan(4.66,-16.19),plan(6.07,-17.75),...int,outer];
  return rev?line.reverse():line;
 }
 Y.CijiGate={id,centre,angle,plan,local,passage,visitorStop,visitorEdge,level,warped,fitApron,fit,fitRow,emit,approach,tombApproach};
}

// 9. CijiWillowBank (immediately after CijiGate)
{
 const gate=Y.CijiGate,owner=gate.id,pfx='site-walk-willow-',profiles=new Map([[800200,{variant:4,height:14.6,lean:[-.225,-.095]}],[800422,{variant:5,height:13.6,lean:[.146,-.080]}]]),seats=[[5.75,9.6,-.21],[16.25,8.65,-.20]];
 let court,lake,ring,waterOffset,sections,cut;const smooth=t=>(t=M.clamp(t,0,1),t*t*(3-2*t));
 const configure=(src,off)=>{court=src;waterOffset=off;sections=null;cut=null;lake=Y.CAMPUS.features.find(f=>f.properties.pickId===252)?.geometry;ring=lake&&F.polygons(lake)[0][0].map(p=>gate.local(...p));};
 const shoreline=u=>{let r=Infinity;for(let i=1;i<ring.length;i++){const a=ring[i-1],b=ring[i];if((a[0]<=u)===(b[0]<=u))continue;const v=a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]);if(Math.abs(v)<Math.abs(r))r=v;}return r;};
 const wings=()=>sections??=[1,-1].map(side=>{const w=side===1,ft=gate.local(...court.edge[w?0:court.edge.length-1]),bk=gate.local(...court.rear[w?1:0]),len=w?16:12,rows=[];for(let i=0;i<=len;i++){const u=ft[0]+side*i,bl=smooth(i/4),en=smooth((i-len+5)/5),v=ft[1]+(shoreline(u)-ft[1])*bl-en*3.5;rows.push({back:[bk[0]+side*i+(ft[0]-bk[0])*bl,bk[1]+(v-6.9-bk[1])*bl],front:[u,v],blend:bl,end:en});}return rows;});
 function waterCut(){
  if(cut||!court||!ring)return cut;
  const [w,e]=wings(),prof=(r,i,rows)=>({p:r.front,weight:smooth((rows.length-1-i)/3)}),path=w.map((r,i)=>prof(r,i,w)).reverse().concat(court.edge.slice(1,-1).map(q=>({p:gate.local(...q),weight:1})),e.map((r,i)=>prof(r,i,e)));
  const strips=path.map(({p:[u,v],weight})=>{const rm=Math.max(v-.074,shoreline(u)-.074),far=rm+weight*(Math.max(26,rm+4.2)-rm);return[gate.plan(u,rm),gate.plan(u,far)];}),cutPolygons=[];
  for(let i=1;i<strips.length;i++){const a=strips[i-1],b=strips[i],cn=[a[0],a[1],b[1],b[0]],q=cn.filter((v,k)=>{const n=cn[(k+1)%4];return Math.hypot(v[0]-n[0],v[1]-n[1])>.00001;});if(F.area(q.concat([q[0]]))<0)q.reverse();cutPolygons.push(q);}
  const all=strips.flat(),xs=all.map(q=>q[0]),zs=all.map(q=>q[1]);
  return cut={bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],cutPolygons,strips};
 }
 const topFace=(g,pts)=>{if(M.cross(M.sub(pts[1],pts[0]),M.sub(pts[2],pts[0]))[1]<0)pts.reverse();for(let j=1;j<pts.length-1;j++){const p=[pts[0],pts[j],pts[j+1]];g.tri(...p,p.map(a=>[a[0],a[2]]));}};
 function bankMeshes(ground,terrace,water){
  const paving=new G.Geometry(),rock=new G.Geometry(),coping=new G.Geometry(),flags=new G.Geometry(),rnd=M.rng(881204);
  const pt=(row,t)=>{const a=row.back,b=row.front,p=gate.plan(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t),sh=row.blend*(1-smooth(t/.43)),tie=row.end+(1-row.end)*sh;return[p[0],terrace+tie*(ground(...p)+.035-terrace),p[1]];};
  function facing(a,b,out){
   const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz),nx=out*dz/len,nz=-out*dx/len;if(len<.02)return;
   const at=(s,y,ins)=>[a[0]+s*dx+nx*ins,y,a[2]+s*dz+nz*ins],lv=s=>a[1]+(b[1]-a[1])*s;
   const bk=[at(0,lv(0)-.08,-.050),at(1,lv(1)-.08,-.050),at(1,Math.min(lv(1)-.13,water-.31),-.050),at(0,Math.min(lv(0)-.13,water-.31),-.050)];
   if(out<0)bk.reverse();rock.quad(...bk);
   const cnt=Math.max(1,Math.round(len/.93));
   for(let c=0;c<3;c++){const sh=c===1?.47:0;for(let j=-1;j<cnt;j++){const l=Math.max(0,(j+sh)/cnt)+.007/len,r=Math.min(1,(j+1+sh)/cnt)-.007/len;if(r<=l)continue;const ns=.038+.055*rnd(),bed=t=>Math.min(lv(t)-.105,water-.30),y=(t,k)=>lv(t)-.105+(bed(t)-lv(t)+.105)*k/3,fc=[at(l,y(l,c)-.009,-.028),at(r,y(r,c)-.009,-.028),at(r,y(r,c+1)+.012,-.032),at(l,y(l,c+1)+.012,-.032)],mid=at(l+(r-l)*(.44+.12*rnd()),(y((l+r)/2,c)+y((l+r)/2,c+1))/2,ns);if(out<0)fc.reverse();for(let k=0;k<4;k++)rock.tri(fc[k],fc[(k+1)%4],mid);}}
   for(let i=0;i<cnt;i++){const l=i/cnt+.004/len,r=(i+1)/cnt-.004/len;if(r<=l)continue;const ns=.052+.055*rnd(),a0=at(l,lv(l)+.008,-.22),b0=at(r,lv(r)+.008,-.22),a1=at(l,lv(l)+.012,ns-.023),b1=at(r,lv(r)+.012,ns-.023),a2=at(l,lv(l)-.011,ns),b2=at(r,lv(r)-.011,ns);topFace(coping,[a0,b0,b1,a1]);for(const q of [[a1,b1,b2,a2],[a2,b2,at(r,lv(r)-.13,ns-.013),at(l,lv(l)-.13,ns-.013)]]){if(out<0)q.reverse();coping.quad(...q);}}
  }
  for(let j=1;j<court.edge.length;j++){const at=q=>[q[0],terrace,q[1]];facing(at(court.edge[j-1]),at(court.edge[j]),1);}
  for(const [side,rows] of wings().entries())for(let i=1;i<rows.length;i++){
   const a=rows[i-1],b=rows[i],steps=[0,.16,.32,.47,.64,.82,1];
   for(let j=1;j<steps.length;j++){const lo=steps[j-1],hi=steps[j],q=[pt(a,lo),pt(b,lo),pt(b,hi),pt(a,hi)];topFace(paving,q.slice());const cen=q.reduce((out,p)=>M.add(out,M.mul(p,.25)),[0,0,0]);if(![...profiles.values()].some(p=>p.point&&Math.hypot(cen[0]-p.point[0],cen[2]-p.point[1])<1.15)){const fl=q.map(p=>{const v=M.lerp(cen,p,.987);v[1]+=.006;return v;});topFace(flags,fl);}}
   if(side===0)facing(pt(b,1),pt(a,1),1);else facing(pt(a,1),pt(b,1),1);
  }
  const toe=waterCut().strips;for(let i=1;i<toe.length;i++){const bed=(q,out)=>[q[0],out?Math.min(water-.32,ground(...q)):water-.27,q[1]];topFace(rock,[bed(toe[i-1][0],false),bed(toe[i][0],false),bed(toe[i][1],true),bed(toe[i-1][1],true)]);}
  return {paving,flags,rock,coping};
 }
 function deform(tree,prof){
  const [sx,sz]=prof.lean;
  for(const part of [tree.wood,tree.shade,tree.light])for(const g of [part,...(part.qualityLods||[])]){
   const v=g.v;for(let i=0;i<v.length;i+=8){const y=v[i+1];if(y<=.076)continue;const dip=prof.variant===4?.098:.075,low=y<.43,st=low?-dip/(.43-.076):y<1?dip/(1-.43):0;v[i]+=sx*(y-.076);v[i+2]+=sz*(y-.076);v[i+1]+=low?st*(y-.076):y<1?st*(y-1):0;const n=M.norm([v[i+3],(v[i+4]-sx*v[i+3]-sz*v[i+5])/(1+st),v[i+5]]);v[i+3]=n[0];v[i+4]=n[1];v[i+5]=n[2];}
  }
 }
 function tipHeight(prof,x,z,shoot){
  const h=prof.height,p=[prof.point[0]+x*h,prof.point[1]+z*h],lc=gate.local(...p),nw=smooth((lc[1]-shoreline(lc[0])+1.05)/1.70),tr=Y.CampusTerrain;
  const off=tr?.ready?tr.objectHeight(252,...p)+.5-tr.objectHeight(owner,...gate.centre)-court.surface:waterOffset,dry=2.42+.34*shoot,wet=(off??0)+[.18,.65,.36,1.14,.24][shoot];
  return (dry+(wet-dry)*nw)/h;
 }
 function fixture(){
  const slats=new G.Geometry(),iron=new G.Geometry(),hw=.038,th=.015,ct=.005;
  const path=[[-hw+ct,-th],[hw-ct,-th],[hw,-th+ct],[hw,th-ct],[hw-ct,th],[-hw+ct,th],[-hw,th-ct],[-hw,-th+ct]],end=x=>path.map(([s,t])=>[x,s,t]),a=end(-.91),b=end(.91);
  for(let k=0;k<8;k++){const n=(k+1)%8;slats.quad(a[k],a[n],b[n],b[k]);}for(let k=1;k<7;k++){slats.tri(a[0],a[k+1],a[k]);slats.tri(b[0],b[k],b[k+1]);}
  const ironLine=(pts,r)=>{let last;for(let k=0;k<pts.length;k++){const l=pts[Math.max(0,k-1)],rt=pts[Math.min(pts.length-1,k+1)],dy=rt[0]-l[0],dz=rt[1]-l[1],ln=Math.hypot(dy,dz),rg=Array.from({length:8},(_,j)=>{const a=j*Math.PI/4,s=r*Math.sin(a)/ln;return[r*Math.cos(a),pts[k][0]-s*dz,pts[k][1]+s*dy];});if(last)for(let j=0;j<8;j++){const n=(j+1)%8;iron.quad(last[j],last[n],rg[n],rg[j]);}last=rg;}};
  for(const z of [-.279,.25]){const pd=G.box().v;for(let k=0;k<pd.length;k+=8)iron.vertex([.082*pd[k],.013+.026*pd[k+1],z+.101*pd[k+2]],pd.slice(k+3,k+6),pd.slice(k+6,k+8));}
  ironLine([[.018,.25],[.072,.213],[.19,.168],[.31,.112],[.381,.061],[.406,-.021],[.398,-.142],[.418,-.193],[.531,-.246],[.788,-.32]],.025);
  ironLine([[.018,-.279],[.055,-.245],[.180,-.176],[.263,-.111],[.311,-.044],[.325,.052],[.313,.111],[.287,.144]],.024);
  ironLine([[.399,.127],[.46,.158],[.528,.218],[.587,.201],[.612,.12],[.615,-.084],[.588,-.185],[.558,-.221]],.022);
  ironLine([[.388,-.178],[.405,-.04],[.414,.191]],.026);
  return {slats,iron};
 }
 Y.CijiWillowBank={profiles,configure,waterCut,deform,tipHeight,get surface(){return court?.surface||0;},get seats(){return seats;},
  emit(engine){
   if(!court||!ring)return;const parts=bankMeshes(()=>0,court.surface,-.65);
   for(const [k,c,m] of [['paving','#77766b',21],['flags','#a7a698',21],['rock','#65665f',21],['coping','#8b8c82',21]])engine.add(pfx+k,parts[k],M.identity(),c,[m,owner,0,0]);
   const mesh=fixture();
   for(const [i,[u,v,yaw]] of seats.entries()){
    const p=gate.plan(u,v),m=M.transform([p[0],court.surface+(i===1?.006:0),p[1]],[1,1,1],gate.angle+yaw);
    const slat=(y,z,dy,dz)=>engine.add('ciji-bench-slats',mesh.slats,M.multiply(m,new Float32Array([1,0,0,0,0,dy,dz,0,0,-dz,dy,0,0,y,z,1])),'#aa9875',[20,owner,0,0]);
    for(let j=0;j<5;j++)slat(.443+.026*((j-2)/2)**2,.205-j*.092,.025,1);
    for(let j=0;j<4;j++)slat(.524+j*.089,-.219-j*.024,.966,-.259);
    for(const x of [-.72,.72])engine.add('ciji-bench-iron',mesh.iron,M.multiply(m,M.transform([x,0,0],[1,1,1])),'#414641',[9,owner,0,0]);
   }
  },
  fit(key,tr){if(!key.startsWith(pfx))return null;const ter=court.surface+tr.objectHeight(owner,...gate.centre),wat=.5+tr.objectHeight(252,...gate.centre);return{v:new Float32Array(bankMeshes(tr.ground,ter,wat)[key.slice(pfx.length)].v)};},
  approach(aspect=1.45){const n=smooth((.92-aspect)/.43),p=gate.plan(19.4+2.3*n,5.85+1.85*n),q=gate.plan(7.1+5.65*n,9.35+.30*n);return{p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:.045-.058*n};}
 };
}

// 10. GeologyTeachingEntry & ChengfuEntranceLetters
{
 const owner=185,bearing=Math.atan2(3.453,62.874),co=Math.cos(bearing),si=Math.sin(bearing),half=62.974/2,singles='056-face-0-056-openings-0-box';
 const frameOf=single=>M.transform([116.841+half*co+(single?.80:18.06-.80)*si,0,166.352-half*si+(single?.80:18.06-.80)*co],[1,1,1],bearing+(single?Math.PI:0));
 const letG={
  地:['3,1 3,8','1,4 4.5,4','1,8.7 4.2,7.6','5,3.5 5,8.4 5.7,9 9.4,9 9.5,7.5','4.3,5.2 8.9,3.2 8.9,6.7 8.1,7','7,1.2 7,7.8'],
  学:['2,1.3 3,2.8','4.8,.8 5.5,2.6','8.3,.9 7.1,2.9','1,4.6 1.5,3.5 8.8,3.5 8.6,4.8','3,5.1 7.1,5.1 5.2,6.7 5.2,8.5 4.8,9.2 3.6,8.8','1.1,7.1 9.1,7.1'],
  楼:['2.5,1 2.5,9.2','1,3.1 4.1,3.1','2.5,3.4 .8,7.1','2.6,4.1 4,5.6','6.5,.8 6.5,5.4','4.6,1.6 5.5,2.8','8.7,1.5 7.7,2.8','4.2,3.4 9,3.4','6.2,3.6 4.2,5.1','6.9,3.6 9.1,5.1','4,6.2 9.3,6.2','6.4,5.2 5,7.4 8.8,9.1','8.2,6.4 7.3,7.8 6,8.6 4,9.1'],
  开:['1.5,1.7 8.4,1.7','1,4.8 9.2,4.8','3.5,1.8 3.5,5.8 2.9,7.7 1.5,9','6.9,1.8 6.9,9'],
  放:['2.5,.7 3.3,2','1,2.8 5.3,2.8','2.3,2.9 2.2,5.2 1.8,7.3 .9,9','2.4,4.7 4.6,4.7 4.3,8.5 3.8,9 2.9,8.7','6.9,.8 6.3,2.6 5.4,4.1','6.4,2.8 9.4,2.8','8.7,2.9 8.2,5.7 7.2,7.5 5.5,9.1','6.3,3.7 6.9,5.9 7.9,7.6 9.5,9'],
  时:['1,2 4.2,2 4.2,8.3 1,8.3 1,2','1.3,5.0 4.1,5.0','5,3.2 9.4,3.2','8,.9 8,8.6 7.5,9.2 6.1,8.9','5.1,4.6 6.3,6.5'],
  间:['1.7,.8 2.7,2.3','1.4,2.7 1.4,9.2','3.7,1.5 8.8,1.5 8.8,8.5 8.2,9.2 7.1,8.9','3.4,3.4 6.8,3.4 6.8,7.6 3.4,7.6 3.4,3.4','3.5,5.5 6.7,5.5']
 };
 const insc=w=>{const g=new G.Geometry();for(let i=0;i<w.length;i++)for(const st of letG[w[i]]){const p=st.split(' ').map(s=>{const [x,y]=s.split(',').map(Number);return[i-(w.length-1)/2+(x-5)/10,(5-y)/10];});for(let j=1;j<p.length;j++){const [a,b]=[p[j-1],p[j]],dx=b[0]-a[0],dy=b[1]-a[1],k=.048/Math.hypot(dx,dy),nx=-dy*k,ny=dx*k;g.quad([a[0]-nx,a[1]-ny,0],[b[0]-nx,b[1]-ny,0],[b[0]+nx,b[1]+ny,0],[a[0]+nx,a[1]+ny,0]);}}return g;};
 Y.GeologyTeachingEntry={
  handles:k=>k===singles,
  emit(engine){
   const cube=G.box();
   for(const single of [false,true]){
    const fr=frameOf(single),part=(g,x,y,z,w,h,d,col,mat,k='masonry')=>engine.add('geology185-teaching-'+k,g,M.multiply(fr,M.transform([x,y,z],[w,h,d],0)),col,[mat,owner,0,0]);
    const brick=(x,y,z,w,h,d)=>part(cube,x,y,z,w,h,d,'#9b9c92',30),stone=(x,y,z,w,h,d)=>part(cube,x,y,z,w,h,d,'#b6b6aa',24),jamb=(x,y,z,w,h)=>part(cube,x,y,z,w,h,.14,'#97443d',24);
    if(single){for(const x of [-4.65,4.65]){for(const s of [-1,1]){brick(x+s*1.241,2.51,.075,.81,2.80,.19);jamb(x+s*.871,2.70,.021,.076,2.27);}brick(x,1.33,.082,3.34,.50,.21);stone(x,1.51,.084,3.40,.15,.27);part(cube,x,1.608,.021,1.81,.081,.14,'#97443d',24);jamb(x,(1.61+3.22)/2,.021,.065,3.22-1.61);}}
    else for(const bay of [-3,-2,2]){const x=bay*4.65;for(const [lo,hi] of [[5.14,7.31],[8.62,10.82]]){brick(x,(lo+hi)/2,.047,.30,hi-lo+.10,.21);for(const s of [-1,1])jamb(x+s*.191,(lo+hi)/2,.010,.077,hi-lo);}}
    for(const bay of (single?[-1,0,1]:[-3,-2,-1,0,1,2]))for(const top of [7.31,10.82]){const x=bay*4.65;stone(x,top+.176,.019,3.24,.267,.16);part(cube,x,top+.049,.088,3.19,.045,.044,'#68685d',24);}
    const se=single?2.19:2.30;for(const s of [-1,1]){const x=s*se;stone(x,.99,.040,1.02,.92,.16);brick(x,.97,.130,.72,.64,.035);stone(s*(single?3.55:2.65),1.49,.078,single?3.63:2.05,.16,.22);}
    if(single){const g=new G.Geometry();for(let u=-3.28+.10;u<3.28-.06;u+=.25){const cr=4.16+.13*Math.pow(Math.abs(u/3.28),10);let pv=[u-.123,cr-.072,1.494];for(let j=1;j<=12;j++){const a=Math.PI*j/12,ed=[u-.123*Math.cos(a),cr-.072-.077*Math.sin(a),1.494];g.quad([pv[0],cr-.012,1.494],pv,ed,[ed[0],cr-.012,1.494]);pv=ed;}}part(g,0,0,0,1,1,1,'#813c35',24,'tile-apron');}
    const nx=single?2.15:-2.12;part(cube,nx,2.51,.139,.71,.49,.036,'#77796e',9);part(cube,nx,2.51,.161,.68,.46,.018,'#dbdcd3',24);
    if(single){part(insc('地学楼'),nx+.028,2.665,.172,.063,.063,1,'#744348',24,'plaque-title');part(insc('开放时间'),nx,2.494,.172,.094,.094,1,'#424743',24,'plaque-label');}
    for(const s of [-1,1])for(const lv of [-1,1])part(cube,nx+s*.302,2.51+lv*.195,.177,.017,.017,.014,'#92958c',9);
   }
  },
  fit(key,data,spatial,geom){
   if(key!==singles)return null;
   const fr=frameOf(true),skip=new Set();
   for(let i=0;i<data.length;i+=28){
    const x=(data[i+12]-fr[12])*fr[0]+(data[i+14]-fr[14])*fr[2],w=Math.hypot(data[i],data[i+2]);
    if(data[i+21]===owner&&Math.abs(w-.065)<.001&&Math.abs(data[i+5]-2.04)<.001&&Math.abs(Math.abs(Math.abs(x)-4.65)-3.15*.23)<.005)skip.add(i/28);
   }
   return skip.size?dropRows(data,spatial,geom,skip):null;
  }
 };
}
{
 const key='hospital17-canteen-title',root=M.transform([353.486,0,-406.764],[1,1,1],-2.390);
 const letters=[
  [98,77,["0,57 4,56 8,52 11,42 13,40 14,22 11,19 10,15 38,12 39,11 38,0 43,0 44,3 47,3 49,8 52,11 60,11 65,0 70,0 73,3 73,7 75,9 84,9 84,10 90,9 91,10 91,13 89,13 87,17 84,19 59,19 55,21 55,25 58,29 58,32 63,33 68,27 74,24 81,24 80,29 75,34 73,34 71,38 67,41 67,45 69,47 74,47 75,50 82,55 92,57 98,63 98,65 94,69 88,72 75,73 68,66 68,64 62,59 61,54 57,53 55,57 50,60 45,70 40,72 39,77 37,77 35,73 39,71 39,65 44,59 46,52 51,47 51,43 52,43 51,37 47,37 46,40 43,42 43,44 41,45 41,48 39,49 37,54 34,56 33,61 30,63 28,68 22,69 21,65 26,55 28,54 29,50 32,48 32,45 34,43 33,40 22,40 21,41 20,48 18,50 16,57 14,58 14,61 10,64 8,70 4,73 0,71","22,29 22,32 24,34 27,34 33,31 44,31 46,29 46,26 44,23 36,23 36,24 25,25 24,28"]],
  [104,74,["0,54 3,54 6,51 10,50 13,39 15,38 14,35 16,33 16,24 11,19 10,11 14,11 16,8 24,7 24,6 44,6 49,0 59,0 60,5 64,8 92,7 94,9 101,11 101,13 97,13 94,16 86,16 84,18 84,21 86,24 104,22 104,30 100,30 93,37 89,37 89,36 83,37 82,47 83,47 84,60 85,60 83,73 73,74 73,73 68,73 68,72 60,72 52,66 52,64 55,62 65,63 67,61 74,60 75,38 72,32 66,32 66,33 56,34 56,35 49,35 46,31 44,31 41,34 41,46 40,46 39,58 40,59 42,58 43,61 39,63 38,70 33,70 33,71 30,70 30,60 31,60 33,39 26,34 23,35 23,39 21,41 21,50 17,56 17,60 15,63 3,65 0,67","27,19 28,23 34,23 37,21 43,21 43,20 49,19 50,24 52,26 55,26 55,25 71,25 73,22 75,22 78,19 78,16 75,14 37,14 34,16 30,16","32,29 32,33 34,35 37,35 39,27 36,26","47,42 48,41 51,41 51,42 66,41 68,44 68,47 63,50 57,50 56,52 49,52 47,50","55,9 56,11 60,10 59,8","89,30 89,33 92,34 93,30 92,29"]],
  [83,69,["0,0 4,4 6,3 6,0 8,0 11,3 24,2 25,0 63,0 64,2 74,3 76,5 80,5 81,7 83,7 83,13 80,15 79,51 80,51 81,62 80,62 79,68 73,69 69,66 51,66 51,65 29,66 26,68 9,68 5,63 5,57 4,57 5,55 4,38 5,38 6,24 5,24 4,11 0,9","12,15 12,57 14,59 36,59 36,58 62,59 63,60 62,62 65,63 66,60 72,60 74,58 75,52 74,52 74,41 73,41 73,26 74,26 74,15 73,14 68,13 68,12 46,10 46,11 18,12","18,30 24,29 25,27 29,27 29,26 64,27 65,28 64,34 49,35 47,42 49,44 67,43 69,45 69,48 64,53 43,53 41,51 41,37 36,36 32,46 29,49 25,50 23,53 19,53 18,48 22,44 28,41 28,36 19,35","19,18 25,15 60,15 63,18 63,20 60,23 22,24 19,21"]],
  [83,70,["0,14 1,13 13,14 19,11 22,11 27,6 32,4 34,1 40,0 40,1 43,1 46,6 51,7 54,11 66,17 67,19 83,23 83,27 78,33 70,33 66,29 62,29 59,35 59,38 58,38 57,47 55,48 55,52 59,56 64,58 66,61 68,61 72,65 73,69 67,70 64,67 59,67 56,65 51,65 51,64 23,63 19,65 9,65 6,62 6,60 9,57 16,55 19,51 20,35 18,31 18,24 22,22 36,22 37,20 27,19 24,16 21,16 18,20 14,22 11,22 9,24 2,24 0,22","24,49 24,52 26,55 30,55 34,52 33,48","26,29 27,32 45,32 45,33 52,32 51,29 43,29 43,28 27,28","26,39 27,43 48,42 49,41 47,38 27,38","35,10 36,13 44,12 42,8 38,8","39,53 39,55 43,57 49,56 49,53 46,50 42,50","41,21 42,23 46,22 45,20","53,22 54,24 57,23 56,21"]],
  [73,68,["0,21 1,21 1,16 2,16 3,11 9,12 9,11 16,11 18,9 27,10 28,7 30,6 30,2 32,0 35,0 36,9 40,11 44,10 44,8 42,7 42,4 61,5 61,8 56,9 54,13 63,15 64,17 66,17 67,25 66,25 66,31 63,32 61,28 61,21 58,18 50,17 46,15 40,15 40,14 26,14 26,15 20,15 20,16 12,16 7,20 7,22 4,25 1,25","1,1 8,0 9,2 19,2 22,4 22,6 17,9 16,8 4,8 1,5","3,53 4,52 16,52 16,51 19,51 19,52 32,51 33,47 31,44 19,46 16,43 18,39 30,38 31,35 30,34 17,34 15,21 24,20 24,19 40,19 40,20 53,23 55,27 50,35 38,35 37,37 40,39 54,41 55,44 54,45 39,45 38,50 43,51 45,53 54,53 60,56 71,56 73,57 73,63 70,63 66,68 64,68 63,66 60,66 58,63 54,61 48,61 46,59 38,58 38,57 27,57 26,59 5,60 3,58","22,25 23,30 47,30 48,29 46,25 41,25 41,24 23,24"]]
 ];
 let formed;const geometry=()=>formed??=(()=>{
  const front=new G.Geometry(),returns=new G.Geometry(),mounts=[];
  for(const [idx,[w,h,paths]] of letters.entries()){
   const rings=paths.map(p=>{const r=p.split(' ').map(q=>q.split(',').map(Number));return r.concat([r[0]]);});
   const u=(idx-2)*.99,z=1.67+Math.sqrt(81-u*u)-9-.065,tr=Math.asin(u/9),co=Math.cos(tr),si=Math.sin(tr),ph=.66,pw=ph*w/h;
   const pos=([x,y],dp)=>{const a=(x/w-.5)*pw;return[u+a*co+dp*si,3.59+(1-y/h)*ph,z-a*si+dp*co];};
   for(const tri of F.capTriangles(rings))front.tri(...tri.map(p=>pos(p,.078)));
   for(const rg of rings)for(let i=1;i<rg.length;i++)returns.quad(pos(rg[i-1],.078),pos(rg[i],.078),pos(rg[i],0),pos(rg[i-1],0));
   const low=rings.flat().filter(p=>p[1]>=h-2).sort((a,b)=>Math.abs(a[0]-w/2)-Math.abs(b[0]-w/2)),ft=pos(low[0],.018),bt=3.487,tp=ft[1]+.03;
   mounts.push({centre:[ft[0],(bt+tp)/2,ft[2]],height:tp-bt});
  }
  return {front,returns,mounts};
 })();
 Y.ChengfuEntranceLetters={handles:n=>n===key,
  emit(engine){const parts=geometry(),box=G.box();engine.add('chengfu17-letter-edges',parts.returns,root,'#6c5350',[29,17,0,0]);for(const mt of parts.mounts)engine.add('chengfu17-letter-feet',box,M.multiply(root,M.transform(mt.centre,[.035,mt.height,.04],0)),'#8c8980',[29,17,0,0]);},
  fit(name,data,sp,src){
   if(name!==key)return null;if(data.length!==28||data[21]!==17)throw Error('Unexpected Chengfuyuan sign owner');
   if(data[20]===29&&src.v.length===geometry().front.v.length)return null;if(data[20]!==8||src.v.length!==48)throw Error('Unexpected Chengfuyuan entrance lettering');
   const rows=data.slice(),pose=root.slice();pose[13]=rows[13]-4;rows.set(pose,0);rows.set(M.color('#d7cddd'),16);rows[20]=29;rows.set([0,0,1,1],24);
   const g=geometry().front;return{data:rows,geometry:g,count:1,spatial:Y.Visibility.prepare(rows,g)};
  }
 };
}

// 11. CervantesManuscript, BeigongWestStairs, BeigongGarden, BeigongNorthRail, BeigongPorch
{
 const arm='cerv34-left-forearm',shared=new Set(['box','sphereSmooth']),near=(a,b)=>Math.abs(a-b)<.001;
 function manuscript(){
  const g=new G.Geometry();
  const outer=[[-.526,.990],[-.59,.975],[-.70,.948],[-.753,.952],[-.842,1.009],[-.884,1.029],[-.914,1.006],[-.937,.959],[-.938,.921],[-.922,.896],[-.884,.895],[-.815,.913],[-.721,.921],[-.63,.928],[-.533,.930]];
  const inner=[[-.533,.960],[-.625,.954],[-.710,.939],[-.779,.942],[-.844,.968],[-.889,.979],[-.905,.964],[-.908,.941],[-.893,.928],[-.855,.930],[-.783,.932],[-.713,.930],[-.635,.940],[-.537,.942]];
  const leaf=(ol,ft,bk)=>{
   const pr=M.catmull(ol,3),pt=(i,t,sd)=>{const [x,y]=pr[i],a=pr[Math.max(0,i-1)],b=pr[Math.min(i+1,pr.length-1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]),ed=Math.min(1,Math.abs(x+.71)/.20);return[x+.022*t+sd*(b[1]-a[1])/l,y+.025*t-.013*t*ed+sd*(a[0]-b[0])/l,ft+(bk-ft)*t-.019*(1-ed)];},fc=(a,b,c,d)=>g.quad(d,c,b,a);
   for(let i=0;i<pr.length-1;i++){const p=(idx,t)=>pt(idx,t,.0035),q=(idx,t)=>pt(idx,t,-.0035);fc(p(i,0),p(i+1,0),p(i+1,1),p(i,1));fc(q(i,1),q(i+1,1),q(i+1,0),q(i,0));fc(q(i,0),q(i+1,0),p(i+1,0),p(i,0));fc(p(i,1),p(i+1,1),q(i+1,1),q(i,1));if(i===0)fc(p(i,0),p(i,1),q(i,1),q(i,0));if(i===pr.length-2)fc(q(i+1,0),q(i+1,1),p(i+1,1),p(i+1,0));}
  };
  leaf(outer,.324,.158);leaf(inner,.314,.164);
  const digit=(pts,rad)=>{
   const path=M.catmull(pts,3),sides=8,rgs=path.map((p,i)=>{const d=M.norm(M.sub(path[Math.min(i+1,path.length-1)],path[Math.max(0,i-1)])),a=M.norm(M.cross(d,[1,0,0])),b=M.cross(d,a),r=rad*Math.min(1,.58+.42*Math.min(i,path.length-1-i));return Array.from({length:sides},(_,k)=>{const t=TAU*k/sides;return p.map((v,j)=>v+r*(a[j]*Math.cos(t)+b[j]*Math.sin(t)));});});
   for(let i=1;i<rgs.length;i++)for(let k=0;k<sides;k++){const n=(k+1)%sides;g.quad(rgs[i-1][k],rgs[i-1][n],rgs[i][n],rgs[i][k]);}
   for(let k=1;k<sides-1;k++){g.tri(rgs[0][0],rgs[0][k+1],rgs[0][k]);const tip=rgs[rgs.length-1];g.tri(tip[0],tip[k],tip[k+1]);}
  };
  digit([[-.651,1.025,.198],[-.665,1.011,.239],[-.690,.979,.274],[-.705,.955,.273]],.022);
  for(let j=0;j<3;j++){const x=-.696-j*.023;digit([[x,.997,.167],[x-.006,.963,.158],[x-.006,.940,.177],[x,.935,.197]],.013);}
  return g;
 }
 const oldProp=(k,r,i)=>{if(r[i+21]!==1112||r[i+20]!==10)return false;const x=r[i+12],z=r[i+14];return k==='box'?near(x,-354.36868)&&near(z,60.06538)&&near(r[i+5],.055)&&near(Math.hypot(r[i],r[i+2]),.35):(near(x,-354.51868)||near(x,-354.21869))&&near(z,60.07538)&&near(r[i],.07)&&near(r[i+5],.035)&&near(r[i+10],.12);};
 const lowestCourse=(r,i)=>r[i+21]===1112&&r[i+20]===10&&near(r[i+12],-353.64868)&&near(r[i+14],59.82538)&&near(r[i],1.55)&&near(r[i+5],.18)&&near(r[i+10],1.30);
 Y.CervantesManuscript={emit(){},handles:k=>k===arm||shared.has(k),fit(key,data,sp,src){
  if(shared.has(key)){
   const rem=[];let ft=-1;for(let i=0;i<data.length;i+=28){if(oldProp(key,data,i))rem.push(i/28);if(key==='box'&&lowestCourse(data,i)){if(ft!==-1)throw Error('Duplicate Cervantes bottom course');ft=i/28;}}
   if(!rem.length&&ft===-1)return null;
   const skip=new Set(rem),cnt=data.length/28-rem.length,rows=new Float32Array(cnt*28),bds=new Float32Array(cnt*5);
   for(let i=0,j=0;i<data.length/28;i++)if(!skip.has(i)){rows.set(data.subarray(i*28,i*28+28),j*28);if(i===ft){rows[j*28+5]+=.16;rows[j*28+13]-=.08;bds.set(Y.Visibility.prepare(rows.subarray(j*28,j*28+28),src),j*5);}else bds.set(sp.subarray(i*5,i*5+5),j*5);j++;}
   return {data:rows,spatial:bds,geometry:src,count:cnt};
  }
  if(key!==arm)return null;if(data.length!==28||data[21]!==1112)throw Error('Unexpected Cervantes forearm owner');
  for(let i=0;i<src.v.length;i+=8)if(src.v[i]<-.92)return null;
  const added=manuscript(),v=new Float32Array(src.v.length+added.v.length);v.set(src.v);v.set(added.v,src.v.length);
  const geom={v};return{data,geometry:geom,spatial:Y.Visibility.prepare(data,geom),count:1};
 }};
}
{
 const origin=[-313.46021,-146.81154],along=[.015488,.999880],out=[-.999880,.015488],project=(m,a)=>(m[12]-origin[0])*a[0]+(m[14]-origin[1])*a[1];
 const landing='v30-office105-stair-landing',carving='v30-office105-scan-dragons318',handles=k=>k==='v30-box'||k===landing||k===carving;
 const terraceTop=1.385,terraceDepth=2.567,terraceEnds=[-17.85,19.07],upperHalf=1.56,treadColour='#818581',terraceColour='#797e7b',riserColour='#555b5b';
 const treadRGB=M.color(treadColour),terraceRGB=M.color(terraceColour),frame=M.identity();
 frame[0]=along[0];frame[2]=along[1];frame[8]=out[0];frame[10]=out[1];frame[12]=origin[0];frame[14]=origin[1];
 function terrace(){
  const g=new G.Geometry(),w=terraceEnds[1]-terraceEnds[0],d=terraceDepth;
  const bands=[[0,.015],[.07,.015],[.095,-.014],[.18,-.014],[.23,-.060],[.70,-.060],[.74,-.035],[.78,-.035],[.82,-.058],[1.16,-.058],[1.19,-.017],[1.225,-.017],[1.26,.050],[1.355,.050],[terraceTop,.030]];
  const rg=([y,ed])=>{const x=.5+ed/w,z=.5+ed/d,h=y/terraceTop-.5;return[[-x,h,-.5],[-x,h,z],[x,h,z],[x,h,-.5]];};
  let lo=rg(bands[0]);g.quad(lo[3],lo[2],lo[1],lo[0]);
  for(const b of bands.slice(1)){const hi=rg(b);for(let i=0;i<4;i++){const j=(i+1)%4;g.quad(lo[i],lo[j],hi[j],hi[i]);}lo=hi;}
  g.quad(...lo);return g;
 }
 Y.BeigongWestStairs={handles,
  fit(key,rows,spatial,geom){
   if(!handles(key))return null;let data,bounds,g=geom;
   for(let k=0;k<rows.length;k+=28){
    if(rows[k+21]!==105)continue;
    const old=rows.subarray(k,k+28),u=project(old,along),v=project(old,out),w=Math.hypot(old[0],old[2]),d=Math.hypot(old[8],old[10]);let ch;
    if(key===landing&&Math.abs(w-13.196)<.02){
     ch=new Float32Array(old);const sz=terraceEnds[1]-terraceEnds[0],cen=(terraceEnds[0]+terraceEnds[1])/2,ext=terraceDepth-d;
     ch[0]*=sz/w;ch[2]*=sz/w;ch[8]*=terraceDepth/d;ch[10]*=terraceDepth/d;ch[12]+=out[0]*ext/2;ch[14]+=out[1]*ext/2;ch[5]=terraceTop;ch[13]=terraceTop/2;ch.set(terraceRGB,16);ch[12]+=(cen-u)*along[0];ch[14]+=(cen-u)*along[1];g=terrace();
    }else if(key===carving&&Math.abs(v-3.818)<.025){ch=new Float32Array(old);ch[12]+=.35*out[0];ch[14]+=.35*out[1];ch[13]-=.23;}
    else if(key==='v30-box'){
     const st=Math.round((5.355-v)/.351);
     if(Math.abs(w-5.948)<.025&&Math.abs(d-.668)<.012&&Math.abs(Math.abs(u)-3.624)<.025&&st>=0&&st<9&&Math.abs(v-(5.355-st*.351))<.015){
      ch=new Float32Array(old);const sh=Math.sign(u)*1.45-u,ow=5.355-st*.320-v;ch[12]+=along[0]*sh+out[0]*ow;ch[14]+=along[1]*sh+out[1]*ow;ch[0]*=1.60/w;ch[2]*=1.60/w;ch[13]=.297+st*.136-old[5]/2;ch.set(treadRGB,16);
     }else if(Math.abs(u)<.015&&Math.abs(v-.0835)<.012&&Math.abs(w-5.688)<.013&&Math.abs(d-.393)<.008&&Math.abs(old[16]-treadRGB[0])>.0001){ch=new Float32Array(old);ch.set(treadRGB,16);}
     else if(Math.abs(u)<.012&&Math.abs(w-1.30)<.012&&((Math.abs(v-5.355)<.02&&Math.abs(old[13]-.1195)<.006)||(Math.abs(v-2.330)<.02&&Math.abs(old[13]-1.603)<.007))){
      ch=new Float32Array(old);if(v>5)ch[13]=.135-old[5]/2;else{const ex=.32;ch[8]*=(d+ex)/d;ch[10]*=(d+ex)/d;ch[12]+=out[0]*ex/2;ch[14]+=out[1]*ex/2;ch[13]=terraceTop-old[5]/2;}
     }
    }
    if(!ch)continue;data??=new Float32Array(rows);bounds??=new Float32Array(spatial);data.set(ch,k);bounds.set(Y.Visibility.prepare(ch,g),k/28*5);
   }
   return data?{data,spatial:bounds,geometry:g,count:data.length/28}:null;
  },
  emit(engine){
   const add=(nm,g,col,mat=10)=>engine.add('beigong105-'+nm,g,frame,col,[mat,105,0,0]);
   const prism=(g,a,b,pr)=>{const l=pr.map(([z,y])=>[a,y,z]),r=pr.map(([z,y])=>[b,y,z]);for(let i=0;i<l.length;i++){const j=(i+1)%l.length;g.quad(l[i],r[i],r[j],l[j]);}for(let i=1;i+1<l.length;i++){g.tri(l[0],l[i],l[i+1]);g.tri(r[0],r[i+1],r[i]);}};
   const cheeks=new G.Geometry(),steps=new G.Geometry(),faces=new G.Geometry(),rails=new G.Geometry();
   for(const s of [-1,1])prism(cheeks,s<0?-2.70:2.25,s<0?-2.25:2.70,[[2.798,-.02],[5.73,-.02],[5.73,.297],[5.714,.314],[3.122,1.416],[3.104,1.426],[2.814,1.426],[2.798,1.417]]);
   add('stair-cheeks',cheeks,'#92968f');
   const levels=[[1.38,1.516],[1.03,1.647],[.68,1.778]];
   for(let i=0;i<levels.length;i++){const [ft,y]=levels[i],rr=i===2?.278:levels[i+1][0],bw=i?levels[i-1][1]:terraceTop;steps.quad([-upperHalf,y,rr],[-upperHalf,y,ft],[upperHalf,y,ft],[upperHalf,y,rr]);steps.quad([-upperHalf,bw,ft],[upperHalf,bw,ft],[upperHalf,y,ft],[-upperHalf,y,ft]);}
   for(const s of [-1,1])prism(steps,s<0?-1.86:upperHalf,s<0?-upperHalf:1.86,[[.278,terraceTop],[1.38,terraceTop],[1.38,1.498],[1.35,1.516],[.74,1.756],[.70,1.778],[.278,1.778]]);
   add('door-steps',steps,treadColour);
   const dressed=(a,b,v,y,h)=>{const cs=[[.002,y-h],[.006,y-h+.004],[.006,y-.027],[.015,y-.021],[.020,y-.012],[.016,y-.005],[.001,y]],sec=(u,end)=>cs.map(([d,lv])=>[u,lv,v+(end?.001:d)]),rgs=[sec(a,true),sec(a+.004,false),sec(b-.004,false),sec(b,true)];for(let k=1;k<rgs.length;k++){const l=rgs[k-1],r=rgs[k];for(let j=1;j<l.length;j++)faces.quad(l[j-1],r[j-1],r[j],l[j]);}};
   for(let i=0;i<9;i++){const v=5.689-i*.320,y=.297+i*.136;for(const s of [-1,1]){const a=s<0?-2.25:.65,b=a+1.60,jn=a+(i%3===0?.65:i%3===1?.98:.82);dressed(a+.002,jn-.004,v,y,.136);dressed(jn+.004,b-.002,v,y,.136);}}
   levels.forEach(([v,y],i)=>{const jn=i%2===0?.19:-.32;dressed(-upperHalf+.002,jn-.004,v,y,.131);dressed(jn+.004,upperHalf-.002,v,y,.131);});
   for(const [a,b] of [[terraceEnds[0]+.06,-2.69],[2.69,terraceEnds[1]-.06]]){const cnt=Math.ceil((b-a)/1.65);for(let i=0;i<cnt;i++){const l=a+(b-a)*i/cnt+.006,r=a+(b-a)*(i+1)/cnt-.006,v=2.809-.058+.006;faces.quad([l,.825,v],[r,.825,v],[r,1.155,v],[l,1.155,v]);}}
   add('step-faces',faces,riserColour);
   const back=2.73,front=5.77,half=.72,treadEdges=Array.from({length:9},(_,i)=>5.689-i*.320);
   const bed=v=>{let y=.16;for(let i=0;i<treadEdges.length;i++)if(v<=treadEdges[i])y=.297+i*.136;return y;},top=v=>1.773+(v-back)*(.466-1.773)/(front-back);
   const rail=(a,b,r)=>{const ax=M.norm(M.sub(b,a)),sd=M.norm(M.cross(ax,Math.abs(ax[1])>.9?[1,0,0]:[0,1,0])),nm=M.cross(ax,sd),rg=p=>[[1,1],[-1,1],[-1,-1],[1,-1]].map(([x,y])=>p.map((e,i)=>e+r*(x*sd[i]+y*nm[i]))),l=rg(a),h=rg(b);for(let i=0;i<4;i++){const j=(i+1)%4;rails.quad(l[i],l[j],h[j],h[i]);}rails.quad(...h);rails.quad(...l.reverse());};
   const cap=G.sphere(10,6);
   for(const v of [front,back]){for(const u of [-half,half]){rail([u,bed(v),v],[u,top(v)+.038,v],.020);const g=cap.v;for(let k=0;k<g.length;k+=8)rails.vertex([u+.039*g[k],top(v)+.062+.041*g[k+1],v+.039*g[k+2]],g.slice(k+3,k+6),g.slice(k+6,k+8));}for(const h of [bed,top])rail([-half,h(v),v],[half,h(v),v],.013);}
   for(const u of [-half,half]){rail([u,top(back),back],[u,top(front),front],.013);for(const t of [.333,.667]){const v=back+(front-back)*t;rail([u,bed(v),v],[u,top(v),v],.008);}}
   add('cover-frame',rails,'#756650',5);
   const glass=(nm,a,b,c,d)=>{const g=new G.Geometry();g.quad(a,b,c,d);add('cover-glass-'+nm,g,'#c8d1cf',44);};
   for(const [nm,u] of [['north',-half],['south',half]]){const g=new G.Geometry(),ed=[back,...treadEdges.slice().reverse(),front];for(let i=1;i<ed.length;i++){const a=ed[i-1],b=ed[i],h=bed((a+b)/2);g.quad([u,h,a],[u,h,b],[u,top(b),b],[u,top(a),a]);}add('cover-glass-'+nm,g,'#c8d1cf',44);}
   for(const [nm,v] of [['front',front],['back',back]])glass(nm,[-half,bed(v),v],[half,bed(v),v],[half,top(v),v],[-half,top(v),v]);
   glass('top',[-half,top(back),back],[-half,top(front),front],[half,top(front),front],[half,top(back),back]);
  }
 };
}
{
 const org=[-313.46021,-146.81154],yaw=Math.atan2(.999880,.015488),c=Math.cos(yaw),s=Math.sin(yaw),point=(u,v)=>[org[0]+c*u-s*v,org[1]+s*u+c*v],local=(x,z)=>{const dx=x-org[0],dz=z-org[1];return[c*dx+s*dz,-s*dx+c*dz];};
 const find=id=>Y.CAMPUS.features.find(f=>f.properties.pickId===id),roadKey='roads-pond-ground-cut-5',crossKey='footpaths-pond-ground-cut-6',handles=k=>k===roadKey||k===crossKey,width=2.12,extent=18.5;
 const atU=(a,b,u)=>a[1]+(u-a[0])/(b[0]-a[0])*(b[1]-a[1]),centreV=(id,seg)=>{const xy=find(id).geometry.coordinates.map(p=>local(...p));return atU(xy[seg],xy[seg+1],0);};
 const path68={points:[point(0,centreV(67,4)),point(0,centreV(66,3))],width},road=id=>{const f=find(id);return G.ribbon(f.geometry.coordinates,f.properties.width,.12);};
 const quads=id=>{const v=road(id).v,out=[];for(let i=0;i<v.length;i+=48)out.push([0,8,16,40].map(k=>local(v[i+k],v[i+k+2])));return out;},cross=quads(66).slice(2),ring=quads(67)[4];
 const edges=(lines,u)=>{const vs=[];for(const q of lines)for(let j=0;j<4;j++){const a=q[j],b=q[(j+1)%4];if(Math.abs(a[0]-b[0])>1e-8&&u>=Math.min(a[0],b[0])-1e-8&&u<=Math.max(a[0],b[0])+1e-8)vs.push(atU(a,b,u));}return[Math.min(...vs),Math.max(...vs)];};
 const sig=(buf,i)=>[0,8,16].map(k=>Math.fround(buf[i+k])+','+Math.fround(buf[i+k+2])).sort().join('/');
 const north=[[-15.2,7.45],[-4.4,7.45],[-3.6,7.25],[-3.02,6.84],[-2.73,6.21],[-2.70,5.67]],south=[[2.70,5.67],[3.04,5.90],[3.62,6.12],[4.33,6.20],[15.2,6.20]];
 const front=[[-extent,edges(cross,-extent)[0]],...north,...south,[extent,edges(cross,extent)[0]]];
 const gardenEdge=u=>{for(let i=1;i<front.length;i++)if(u<=front[i][0]+1e-8)return atU(front[i-1],front[i],u);return front.at(-1)[1];};
 const floor=(m,uv,y)=>{for(let j=2;j<uv.length;j++){const a=[uv[0],uv[j-1],uv[j]],xyz=a.map(([u,v])=>{const [x,z]=point(u,v);return[x,y,z];});if(M.cross(M.sub(xyz[1],xyz[0]),M.sub(xyz[2],xyz[0]))[1]<0){xyz.reverse();a.reverse();}m.tri(...xyz,a,[[0,1,0],[0,1,0],[0,1,0]]);}};
 const profile=[[-.375,.035],[-.449,.13],[-.486,.30],[-.491,.62],[-.485,.785],[-.459,.884],[-.402,.948],[-.302,.981],[-.155,.998],[0,1.006],[.155,.998],[.302,.981],[.402,.948],[.459,.884],[.485,.785],[.491,.62],[.486,.30],[.449,.13],[.375,.035]];
 function hedgeSkin(sec,t,seed){
  const j=Math.min(profile.length-2,Math.floor(sec)),f=sec-j,a=profile[j],b=profile[j+1],p=profile[Math.max(0,j-1)],q=profile[Math.min(profile.length-1,j+2)];
  const x=a[0]+f*(b[0]-a[0]),h=a[1]+f*(b[1]-a[1]),dx=(1-f)*(b[0]-p[0])+f*(q[0]-a[0]),dy=(1-f)*(b[1]-p[1])+f*(q[1]-a[1]),n=M.norm([-dy,dx,0]),env=Math.sin(Math.PI*(t+.5))**2;
  const rp=env*(.012*Math.sin(18*t+sec*.87+seed)+.006*Math.sin(31*t-sec*.64+seed*2));return{p:[x+n[0]*rp,h+n[1]*rp,t],n};
 }
 const hedgeMesh=seed=>{const g=new G.Geometry();for(let i=0;i<8;i++)for(let j=0;j<profile.length-1;j++){const a=hedgeSkin(j,i/8-.5,seed),b=hedgeSkin(j,(i+1)/8-.5,seed),d=hedgeSkin(j+1,i/8-.5,seed),c=hedgeSkin(j+1,(i+1)/8-.5,seed),tri=(a,b,c)=>g.tri(a.p,b.p,c.p,undefined,[a.n,b.n,c.n]);tri(a,b,c);tri(a,c,d);}return g;};
 const capMesh=()=>{const g=new G.Geometry();for(let i=1;i<profile.length;i++)g.tri([0,.50,0],[...profile[i-1],0],[...profile[i],0]);return g;};
 const leafMesh=seed=>{const g=new G.Geometry(),rnd=M.rng(seed),uv=[[2.002,.002],[2.998,.002],[2.998,.998],[2.002,.998]];for(let i=0;i<16;i++)for(let j=0;j<14;j++){const sec=1.0+(j+.22+.54*rnd())/14*(profile.length-3),t=Math.max(-.495,Math.min(.495,-.50+(i+.18+.64*rnd())/16)),{p,n}=hedgeSkin(sec,t,seed),tan=[n[1],-n[0],0],ang=(rnd()-.50)*2.76,ac=Math.cos(ang),as=Math.sin(ang),du=[tan[0]*ac,tan[1]*ac,as],dv=[-tan[0]*as,-tan[1]*as,ac],ww=.077+.039*rnd(),hh=.079+.051*rnd(),at=(w,h,o)=>p.map((v,k)=>v+ww*w*du[k]+hh*h*dv[k]+o*n[k]),pts=[at(-1,-.70,.033),at(1,-.70,.036),at(.76,1,.066),at(-.80,1,.056)],nm=M.norm([n[0]*.69,n[1]*.70+.39,(rnd()-.5)*.21]),tri=(a,b,c)=>g.tri(pts[a],pts[b],pts[c],[uv[a],uv[b],uv[c]],[nm,nm,nm]);tri(0,2,1);tri(0,3,2);}return g;};
 const railMesh=()=>{const g=new G.Geometry(),bar=(a,b,th)=>{const d=M.norm(M.sub(b,a)),sd=M.mul(M.norm(M.cross(d,[0,0,1])),th/2),dp=[0,0,th/2],rg=p=>[[1,1],[-1,1],[-1,-1],[1,-1]].map(([x,y])=>M.add(p,M.add(M.mul(sd,x),M.mul(dp,y)))),l=rg(a),r=rg(b);for(let j=0;j<4;j++){const k=(j+1)%4;g.quad(l[j],r[j],r[k],l[k]);}g.quad(l[3],l[2],l[1],l[0]);g.quad(...r);};bar([-.5,-.045,0],[-.5,.565,0],.034);for(const h of [.066,.45,.546])bar([-.50,h,0],[.50,h,0],h===.546?.030:.019);for(const x of [-.31,.31])bar([x,.066,0],[x,.45,0],.013);const path=[[-.50,.283],[-.34,.283],[-.34,.369],[-.22,.369],[-.22,.276],[0,.128],[.22,.276],[.22,.369],[.34,.369],[.34,.283],[.50,.283]];for(let i=1;i<path.length;i++)bar([...path[i-1],0],[...path[i],0],.011);return g;};
 const line=(a,b,sp,fn)=>{const dx=b[0]-a[0],dz=b[1]-a[1],ln=Math.hypot(dx,dz),n=Math.ceil(ln/sp);for(let i=0;i<n;i++){const v=(i+.5)/n;fn(a[0]+dx*v,a[1]+dz*v,ln/n,Math.atan2(dx,dz),i);}};
 let hedge,leaves,cap;
 function plantLine(engine,a,b,w,h){
  hedge??=Array.from({length:3},(_,i)=>hedgeMesh(7561+i));leaves??=Array.from({length:3},(_,i)=>leafMesh(4601+i));cap??=capMesh();
  line(a,b,1.18,(x,z,l,r,i)=>{const v=i%3,mat=M.transform([x,.015,z],[w,h,l+.008],r);engine.add('beigong-garden-hedge-'+v,hedge[v],mat,'#626f53',[33,0,0,0]);engine.add('beigong-garden-leaves-'+v,leaves[v],mat,['#5c684e','#606b51','#5b674d'][v],[46,0,0,0]);});
  const r=Math.atan2(b[0]-a[0],b[1]-a[1]);for(const [p,tr] of [[a,r],[b,r+Math.PI]])engine.add('beigong-garden-hedge-end',cap,M.transform([p[0],.015,p[1]],[w,h,1],tr),'#626f53',[33,0,0,0]);
 }
 Y.BeigongGarden={path68,handles,plantLine,
  fit(key,rows,sp,geom){
   if(!handles(key))return null;const way=key===roadKey?68:66,src=road(way).v,match=new Set();
   for(let i=way===68?0:96;i<src.length;i+=24)match.add(sig(src,i));
   const v=geom.v,out=[],seen=new Set(),removedTriangles=[];
   for(let i=0;i<v.length;i+=24){const x=v[i],z=v[i+2],k=x>-350&&x<-320&&z>-185&&z<-118?sig(v,i):'';if(!match.has(k)){for(let j=0;j<24;j++)out.push(v[i+j]);continue;}seen.add(k);removedTriangles.push(i/24);}
   if(!seen.size)return null;if(seen.size!==match.size)throw Error('Review Beigong road '+way+' against the west court');
   const mesh={v:new Float32Array(out),detailWidth:geom.detailWidth||0};return{geometry:mesh,data:rows,spatial:Y.Visibility.prepare(rows,mesh),count:rows.length/28,removedTriangles};
  },
  emit(engine){
   const ret=new G.Geometry(),v=new Float32Array(road(66).v);
   for(let i=96;i<v.length;i+=24){const tri=[0,8,16].map(k=>Array.from(v.slice(i+k,i+k+8)));for(const sg of [-1,1]){const poly=polyClip(tri,p=>sg*local(p[0],p[2])[0]-extent);for(let j=2;j<poly.length;j++)ret.v.push(...poly[0],...poly[j-1],...poly[j]);}}
   engine.add('footpaths-pond-beigong-retained',ret,M.identity(),'#cbc7b7',[7,0,0,0]);
   const pav=new G.Geometry(),sts=[...front.map(p=>p[0]),...cross.flat().map(p=>p[0])].filter(u=>Math.abs(u)<=extent).sort((a,b)=>a-b).filter((u,i,a)=>i===0||u-a[i-1]>.00001);
   for(let j=1;j<sts.length;j++){const a=sts[j-1],b=sts[j];floor(pav,[[a,gardenEdge(a)],[b,gardenEdge(b)],[b,edges(cross,b)[1]],[a,edges(cross,a)[1]]],.12);}
   floor(pav,[[-width/2,edges(cross,-width/2)[1]],[width/2,edges(cross,width/2)[1]],[width/2,edges([ring],width/2)[0]],[-width/2,edges([ring],-width/2)[0]]],.12);
   engine.add('site-walk-beigong-paving',pav,M.identity(),'#c8c7be',[26,105,0,0]);
   const soil=new G.Geometry();
   for(const p of [[[-9.65,6.9],[-10.18,6.32],[-10.24,4.25],[-9.60,3.37],[-7.38,3.08],[-6.12,4.25],[-6.16,6.28],[-6.94,6.91]],[[7.23,5.72],[7.15,4.05],[7.62,3.02],[10.12,2.99],[11.17,3.94],[10.95,5.42],[10.26,5.93],[8.06,5.95]]])floor(soil,p,.050);
   engine.add('mapped-green-beigong-plinth-earth',soil,M.identity(),'#887a64',[38,0,0,0]);
   const rail=railMesh(),plant=(a,b,w,h)=>plantLine(engine,point(...a),point(...b),w,h),fence=(a,b)=>line(point(...a),point(...b),1.27,(x,z,l,r)=>engine.add('beigong-garden-rail',rail,M.transform([x,.035,z],[l,1,1],r-Math.PI/2),'#426a58',[24,0,0,0]));
   for(const s of [-1,1]){const inner=s*2.10,outer=s*14.60,st=edges(cross,inner)[1]+.96,en=edges([ring],inner)[0]-.12;plant([inner,st],[inner,en],1.85,.83);plant([s*3.0,st],[outer,st],1.83,.76);fence([s*3.08,en-.02],[s*5.05,en-.02]);}
   for(const bank of [north,south]){const path=bank===north?[...bank.slice(0,-1),[-2.95,5.82],[-2.95,2.87]]:[[2.95,2.87],[2.95,5.73],...bank.slice(1)];for(let j=1;j<path.length;j++)fence([path[j-1][0],path[j-1][1]-.035],[path[j][0],path[j][1]-.035]);}
  }
 };
}
{
 const origin=[-303.98405,-180.6908],angle=.015488602403984619,c=Math.cos(angle),s=Math.sin(angle);
 const runs=[[[-3.55,5.53],[-2.10,5.76],[-.68,5.95],[.52,6.16],[1.53,6.28]],[[3.06,3.02],[3.06,3.95]],[[6.97,3.05],[6.97,3.95]]];
 const panelKey='beigong-north-green-panel',postKey='beigong-north-green-post',green='#284936',owner=105,pt=(u,v)=>[origin[0]-c*u-s*v,origin[1]+s*u-c*v];
 const ironPanel=()=>{
  const g=new G.Geometry(),cube=G.box(),bar=(x0,y0,x1,y1,w,d=w)=>{const dx=x1-x0,dy=y1-y0,ln=Math.hypot(dx,dy),cs=dx/ln,sn=dy/ln;for(let i=0;i<cube.v.length;i+=8){const [x,y,z,nx,ny,nz,u,v]=cube.v.slice(i,i+8);g.v.push((x0+x1)/2+dx*x-sn*w*y,(y0+y1)/2+dy*x+cs*w*y,z*d,cs*nx-sn*ny,sn*nx+cs*ny,nz,u,v);}};
  for(const h of [.051,.695])bar(-.5,h,.5,h,.033,.040);for(const h of [.176,.565])bar(-.45,h,.45,h,.014,.020);
  for(const x of [-.45,.45])bar(x,.051,x,.695,.014,.020);bar(0,.176,0,.565,.012,.015);bar(-.45,.371,.45,.371,.012,.015);
  for(const s2 of [-1,1])for(const top of [-1,1]){const ed=.371+top*.1945,cn=ed+top*.042;bar(s2*.45,cn,s2*.382,cn,.014,.020);bar(s2*.382,cn,s2*.382,ed,.014,.020);let x0=0,y0=.371+top*.188;for(let i=1;i<=5;i++){const t=i/5,x=s2*(.045*t+.391*t*t),y=.371+top*.188*(1-t)*(1-t);bar(x0,y0,x,y,.009,.013);x0=x;y0=y;}}
  return g;
 };
 Y.BeigongNorthRail={
  emit(engine){
   const tr=engine.terrain||Y.CampusTerrain,g=ironPanel(),cube=G.box(),post=new G.Geometry();
   for(const [lo,hi,w] of [[-.055,.718,.064],[.718,.735,.072],[.735,.752,.052]])for(let i=0;i<cube.v.length;i+=8)post.v.push(w*cube.v[i],(hi+lo)/2+(hi-lo)*cube.v[i+1],w*cube.v[i+2],...cube.v.slice(i+3,i+8));
   const add=(k,msh,m,col,mat)=>engine.add(k,msh,m,col,[mat,owner,0,0]);
   runs.forEach((run,idx)=>{
    const curb=idx===0,pts=run.map(([u,v])=>{const [x,z]=pt(u,v),fin=curb?.115:v>3.5?.12:.053;return[x,fin+(tr?.height(x,z)||0)-(tr?.objectHeight(owner,x,z)||0),z];});
    for(let i=0;i<pts.length;i++){
     const a=pts[i],b=pts[i+1]||pts[i-1],dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz),yw=Math.atan2(-dz,dx);
     add(postKey,post,M.transform(a,[1,1,1],yw),green,29);if(i+1===pts.length)break;
     const mid=a.map((p,k)=>(p+b[k])/2),m=M.transform(mid,[len,1,1],yw);m[1]=b[1]-a[1];add(panelKey,g,m,green,29);
     if(curb){const bed=M.transform([mid[0],mid[1]-.069,mid[2]],[len-.008,.14,.145],yw);bed[1]=(b[1]-a[1])*(len-.008)/len;add('beigong-north-curbstone',cube,bed,'#969285',10);}
    }
   });
  },
  collect(key,geom,rows,ctx,court,wall){if(key!==panelKey)return;for(let i=0;i<rows.length;i+=28){const m=rows.subarray(i,i+16),at=(x,y)=>ctx.M.apply(m,[x,y,0,1]).slice(0,3),a=at(-.5,0),b=at(.5,0),c=at(.5,.752),d=at(-.5,.752);wall(owner,[a,b,c]);wall(owner,[a,c,d]);}}
 };
}
{
 const O=[-313.46021,-146.81154],U=[.015488,.999880],V=[-.999880,.015488],ground=.82,sill=2.59765,oldHalf=1.82010,half=1.335,height=3.00,wallV=-.39265;
 const doors=new Set(['frame','panels','hardware','lattice','glass','relief','return','floor'].map(p=>'office105-entry163-'+p)),post='v30-cyl16_1',box='v30-box',diamond='v30-v9-painted-diamond',handles=k=>doors.has(k)||k===box||k===post||k===diamond;
 const axis=(r,a)=>(r[12]-O[0])*a[0]+(r[14]-O[1])*a[1],near=(a,b)=>Math.abs(a-b)<.013;
 const moved=(r,u,y,v,w=1,rs=1,dp=1)=>{const m=new Float32Array(r);for(let k=0;k<3;k++){m[k]*=w;m[4+k]*=rs;m[8+k]*=dp;}const du=u-axis(r,U),dv=v-axis(r,V);m[12]+=du*U[0]+dv*V[0];m[13]=y-ground;m[14]+=du*U[1]+dv*V[1];return m;};
 Y.BeigongPorch={handles,
  fit(key,rows,spatial,geom){
   if(!handles(key))return null;let data,bounds;
   for(let i=0;i<rows.length;i+=28){
    if(rows[i+21]!==105)continue;
    const row=rows.subarray(i,i+28),u=axis(row,U),v=axis(row,V),y=row[13]+ground,w=Math.hypot(row[0],row[2]),pt=row[23];let m;
    if(doors.has(key)&&near(w,1.13755)){const sy=height/(4.065*row[5]);m=moved(row,u,sill+(y-sill)*sy,v,half/oldHalf,sy);}
    else if(key===post&&near(Math.abs(u),3.754)&&near(y,2.563)&&near(v,1.412))m=moved(row,Math.sign(u)*1.58,sill,.55,.15/w,3.38/row[5],.15/Math.hypot(row[8],row[10]));
    else if(key===box&&near(u,0)&&near(w,5.688)&&near(v,.0835)&&near(y,2.518))m=moved(row,u,y,v,3.72/w);
    else if(key===box&&near(v,.602)&&near(y,7.761)&&near(w,8.645)&&near(pt,1.05))m=moved(row,0,6.82,.015,3.92/w,.53/row[5],1.85/Math.hypot(row[8],row[10]));
    else if(Math.abs(u)<4.25&&row[20]===20&&v>1.89&&v<2.07&&y>7.19&&y<7.89&&pt>=1.44&&pt<=1.51){const mt=key===diamond||near(pt,1.50);m=moved(row,(u-(mt?.626:0))*.45,5.89+(y-7.542)*.70,.48+(v-1.913)*.9,.45,.70,.9);}
    else if(key===box&&Math.abs(u)<4.35&&v>1.47&&v<1.63&&y>6.80&&y<7.43&&pt>=1.39&&pt<=1.61)m=moved(row,u*.427,5.99+(y-6.825)*.73,.56+(v-1.495)*.85,.427,.73,.85);
    if(!m)continue;data??=new Float32Array(rows);bounds??=new Float32Array(spatial);data.set(m,i);bounds.set(Y.Visibility.prepare(m,geom),i/28*5);
   }
   return data?{data,spatial:bounds,geometry:geom,count:data.length/28}:null;
  },
  emit(engine){
   const fr=M.identity();fr[0]=U[0];fr[2]=U[1];fr[8]=V[0];fr[10]=V[1];fr[12]=O[0];fr[13]=-ground;fr[14]=O[1];
   const add=(suf,g,col,mat,pt)=>engine.add('beigong105-porch-'+suf,g,fr,col,[mat,105,0,pt]);
   const pl=new G.Geometry(),ap=new G.Geometry(),sc=new G.Geometry(),pn=new G.Geometry(),pan=(g,x0,y0,x1,y1,z)=>g.quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]);
   for(const [a,b] of [[-oldHalf,-half],[half,oldHalf]])pan(pl,a,sill,b,6.646,wallV);pan(pl,-half,sill+height,half,6.646,wallV);add('infill',pl,'#d2d0c3',24,.50);
   const span=3.76,bay=span/6;addBox(ap,0,6.49,.91,3.90,.095,.12);addBox(ap,0,6.98,.92,3.94,.07,.11);addBox(ap,0,7.07,.925,3.99,.07,.13);addBox(ap,0,6.235,.878,span,.44,.10);
   for(let i=0;i<=6;i++){const x=-span/2+i*bay,w=.042;addBox(ap,x,6.223,.915,2*w,.47,.095);const p=[[x-w,5.99,.962],[x+w,5.99,.962],[x+w*.68,5.935,.962],[x,5.87,.962],[x-w*.68,5.935,.962]];for(let j=1;j+1<p.length;j++)ap.tri(p[0],p[j+1],p[j]);}
   const rib=(a,b,g=sc,z=.93,w=.024)=>{const dx=b[0]-a[0],dy=b[1]-a[1],s=w/(2*Math.hypot(dx,dy)),nx=-dy*s,ny=dx*s;g.quad([a[0]-nx,a[1]-ny,z],[b[0]-nx,b[1]-ny,z],[b[0]+nx,b[1]+ny,z],[a[0]+nx,a[1]+ny,z]);};
   for(let i=0;i<6;i++){const x=-span/2+(i+.5)*bay,ed=bay/2-.055;pan(sc,x-ed,6.408,x+ed,6.429,.93);for(const s of [-1,1]){pan(sc,x+s*ed-.009,6.048,x+s*ed+.009,6.429,.93);let a=[x,6.056];for(let j=0;j<=16;j++){const ag=Math.PI+j*Math.PI*1.68/16,r=.115-j*.0046,b=[x+s*(.117+r*Math.cos(ag)),6.24+r*Math.sin(ag)];rib(a,b);a=b;}}}
   const ft=.943,cy=6.75,hh=.118;addBox(ap,0,cy,.928,3.82,.31,.022);
   for(const s of [-1,1]){const ct=[[0,cy+hh],[.61*s,cy+hh],[.71*s,cy],[.61*s,cy-hh],[0,cy-hh]];for(let k=1;k<ct.length;k++)rib(ct[k-1],ct[k],pn,ft,.014);for(const dir of [-1,1]){let a=[s*1.68,cy];for(let k=0;k<=26;k++){const t=k/26,ag=dir*(Math.PI*.19+t*Math.PI*2.1),b=[s*(1.18+(.30-.23*t)*Math.cos(ag)),cy+(.083-.055*t)*Math.sin(ag)];rib(a,b,pn,ft,.012);a=b;}}}
   add('apron',ap,'#dadbd0',10,.81);add('scrolls',sc,'#648e87',20,.83);add('cornice-paint',pn,'#91adb6',20,.83);
  }
 };
}

// 12. CampusRoadJunctions & AthleticFieldAccess
{
 const roadKey='roads-pond-ground-cut-5',apronKey='site-walk-campus-road-junctions',armKey='roads-pond-junction-approaches';
 const sites=[
  {node:[215.081,369.356],roads:[36,37,88],radius:.60},{node:[106.517913,433.978],roads:[31,30,87],radius:3.20},{node:[-309.042,419.777],roads:[62,417],radius:3.60},
  {node:[-202.006,92.247],roads:[43,155,161],radius:2.60},{node:[-128.934,262.275],roads:[74,162],radius:2.40},{node:[-38.005,261.109],roads:[74,446],radius:2.40},
  {node:[108.01,109.325],roads:[172,174],radius:2.40},{node:[71.107,233.439],roads:[173,418],radius:2.40},{node:[26.228,494.07],roads:[60,77],radius:2.40},
  {node:[33.828,653.926],roads:[59,60,458],radius:2.80},{node:[-45.708,656.891],roads:[59,79,470],radius:2.80}
 ];
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1],cr=(a,b)=>a[0]*b[1]-a[1]*b[0],mn=(a,b)=>[a[0]-b[0],a[1]-b[1]],lr=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],pt=(a,d,t)=>[a[0]+d[0]*t,a[1]+d[1]*t],un=a=>{const n=Math.hypot(...a);return[a[0]/n,a[1]/n];};
 const sig=(v,i)=>[0,8,16].map(k=>Math.fround(v[i+k])+','+Math.fround(v[i+k+2])).sort().join('/');
 const upTri=(g,a,b,c,fin)=>{const ar=cr(mn(b,a),mn(c,a));if(Math.abs(ar)<1e-6)return;const ps=ar<0?[a,b,c]:[a,c,b];g.tri(...ps.map(p=>[p[0],.12,p[1]]),fin?ps.map(p=>[0,fin(p)]):undefined);};
 function armAt(f,node,idx,oth,faces,sleeves){
  const coords=f.geometry.coordinates,qd=G.ribbon(coords,f.properties.width,.12),off=48*Math.min(idx,oth);
  faces.add(sig(qd.v,off));faces.add(sig(qd.v,off+24));
  const [a,b,c,d]=[0,8,16,40].map(i=>[Math.fround(qd.v[off+i]),Math.fround(qd.v[off+i+2])]),[l,el,er,r]=oth>idx?[a,b,c,d]:[c,d,a,b],dl=mn(coords[oth],node),t=Math.min(.90,9/Math.hypot(...dl)),cl=lr(l,el,t),crr=lr(r,er,t),id=f.properties.pickId,fin=id===36||id===88?()=>-36:id===37?p=>p===cl||p===crr?-36:0:null;
  upTri(sleeves,cl,el,er,fin);upTri(sleeves,cl,er,crr,fin);
  return {left:l,right:r,cutLeft:cl,cutRight:crr,dirLeft:un(mn(el,l)),dirRight:un(mn(er,r)),angle:Math.atan2(dl[1],dl[0])};
 }
 function corner(a,b,rad){
  const d=a.dirLeft,e=b.dirRight,det=cr(d,e),turn=dot(d,e);if(det<.03||turn<-.97)return[lr(a.left,b.right,.5)];
  const c=pt(a.left,d,cr(mn(b.right,a.left),e)/det),th=Math.acos(Math.max(-1,Math.min(1,turn))),rn=Math.min(rad/Math.tan(th/2),dot(mn(a.cutLeft,c),d)-.10,dot(mn(b.cutRight,c),e)-.10);
  if(rn<=0)return[c];const st=pt(c,d,rn),en=pt(c,e,rn),out=[],r=rn*Math.tan(th/2),cen=pt(st,[-d[1],d[0]],r),fi=Math.atan2(st[1]-cen[1],st[0]-cen[0]),sw=th-Math.PI;
  for(let i=0;i<=6;i++){const t=fi+sw*i/6;out.push(i===0?st:i===6?en:[cen[0]+r*Math.cos(t),cen[1]+r*Math.sin(t)]);}return out;
 }
 function teachingLandings(ring,g){
  for(const [w,e,z,s] of [[217.68930,223.05055,365.8,-1],[218.05928,222.17928,372.3,1]]){
   const sts=[w,e];for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length];if(a[0]>w&&a[0]<e)sts.push(a[0]);if((a[1]>z)!==(b[1]>z)){const x=a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1]);if(x>w&&x<e)sts.push(x);}}
   const xs=[...new Set(sts)].sort((a,b)=>a-b),edgeAt=x=>{const cs=[];for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0];if(Math.abs(dx)<1e-9||x<Math.min(a[0],b[0])||x>Math.max(a[0],b[0]))continue;const sl=(b[1]-a[1])/dx;cs.push({height:a[1]+(x-a[0])*sl,slope:sl});}return cs.sort((a,b)=>s*(b.height-a.height))[0];};
   for(let i=1;i<xs.length;i++){const a=xs[i-1],b=xs[i],mid=(a+b)/2;if(b-a<1e-5)continue;const ed=edgeAt(mid);if(!ed||s*(z-ed.height)<.00001)continue;const ln=x=>ed.height+(x-mid)*ed.slope,cn=[[a,.145,z],[b,.145,z],[b,.12,ln(b)],[a,.12,ln(a)]];if(s<0)cn.reverse();g.quad(...cn);}
  }
 }
 let prep;const prepare=()=>{if(prep)return prep;const faces=new Set(),siteFaces=[],field=new G.Geometry(),sleeves=new G.Geometry(),landings=new G.Geometry();for(const site of sites){const arms=[],ofc=new Set();for(const id of site.roads){const f=Y.CAMPUS.features.find(f=>f.properties.pickId===id),cs=f.geometry.coordinates,n=cs.findIndex(p=>p[0]===site.node[0]&&p[1]===site.node[1]);if(n<0)throw Error('Review mapped campus road junction '+id);for(const j of [n-1,n+1])if(j>=0&&j<cs.length)arms.push(armAt(f,site.node,n,j,ofc,sleeves));}for(const s of ofc)faces.add(s);siteFaces.push(ofc);arms.sort((a,b)=>a.angle-b.angle);const ring=[];arms.forEach((a,i)=>ring.push(a.cutRight,a.cutLeft,...corner(a,arms[(i+1)%arms.length],site.radius)));const fin=site.roads.includes(36)?()=>-36:null;for(let i=0;i<ring.length;i++)upTri(field,site.node,ring[i],ring[(i+1)%ring.length],fin);if(site.roads.includes(36))teachingLandings(ring,landings);}return prep={faces,siteFaces,field,sleeves,landings};};
 Y.CampusRoadJunctions={handles:k=>k===roadKey,
  fit(key,rows,sp,g){
   if(key!==roadKey)return null;const {faces,siteFaces}=prepare(),v=g.v instanceof Float32Array?g.v:new Float32Array(g.v),mbs=siteFaces.map(()=>0),hits=[];
   for(let i=0;i<v.length;i+=24){const s=sig(v,i);if(!faces.has(s))continue;hits.push([i/24,s]);for(let k=0;k<siteFaces.length;k++)if(siteFaces[k].has(s))mbs[k]++;}
   if(!hits.length)return null;const active=new Set();for(let k=0;k<siteFaces.length;k++){if(mbs[k]===0)continue;if(mbs[k]!==siteFaces[k].size)throw Error('Review campus road intersection source faces');for(const s of siteFaces[k])active.add(s);}
   const removedTriangles=[];for(const [tri,s] of hits)if(active.has(s))removedTriangles.push(tri);
   const out=new Float32Array(v.length-removedTriangles.length*24);let rd=0,wr=0;for(const tri of removedTriangles){const stop=tri*24;out.set(v.subarray(rd,stop),wr);wr+=stop-rd;rd=stop+24;}out.set(v.subarray(rd),wr);
   const geom={v:out,detailWidth:g.detailWidth||0};return{geometry:geom,data:rows,spatial:Y.Visibility.prepare(rows,geom),count:rows.length/28,removedTriangles};
  },
  emit(engine){const {field,sleeves,landings}=prepare();for(const [k,g] of [[armKey,sleeves],[apronKey,field]])engine.add(k,g,M.identity(),'#9a9f96',[15,0,0,0]);engine.add('site-walk-campus-junction-landings',landings,M.identity(),'#c1c1b9',[55,0,0,0]);}
 };
}
{
 const prefix='athletic-field-access-',shared='shared-basketball-football-v36',zAt=x=>538.018+(x-321.93)*(535.375-538.018)/(363.795-321.93),north=x=>[x,zAt(x)];
 const west=230.3,east=319.130,left=north(304.15),middle=north(306.61),right=north(309.12),corner=[253.086,-153.15],sw=[162.788,-131.032],ne=[221.409,-281.439];
 const btw=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),inw=(a,b,d)=>btw(a,b,d/Math.hypot(b[0]-a[0],b[1]-a[1]));
 const south=inw(corner,sw,Math.hypot(corner[0]-sw[0],corner[1]-sw[1])*6/39),side=inw(corner,ne,Math.hypot(corner[0]-ne[0],corner[1]-ne[1])/56);
 const wkA=inw(corner,sw,1.70),wkB=inw(corner,sw,.32),fFold=[wkA[0]-.24,wkA[1]-1.14],tFold=[right[0]+.28,right[1]+2.05];
 const div=(wn,ws,en,es,t,ow)=>{const we=btw(wn,ws,t),ee=btw(en,es,t);return{a:inw(we,ee,.38),c:ee,kind:'divider-panel',owner:ow};};
 const pNW=[321.930,538.018],pSW=[325.619,615.975],pNE=[363.795,535.375],pSE=[367.604,613.710];
 const pieces=[{a:north(west),c:left,kind:'track-panel',owner:288},{a:right,c:north(east),kind:'track-panel',owner:288},{a:left,c:middle,kind:'track-leaf',owner:288},{a:right,c:tFold,kind:'track-leaf',owner:288},{a:south,c:wkA,kind:'field-panel',owner:49},{a:wkB,c:corner,kind:'field-post-bay',owner:49},{a:corner,c:side,kind:'field-panel',owner:49},{a:wkA,c:fFold,kind:'field-leaf',owner:49},{a:wkA,c:wkB,kind:'field-transom',owner:49},div(pNW,pSW,pNE,pSE,1/3,288),div(pNW,pSW,pNE,pSE,2/3,288),div(pSW,[327.788,664.697],[374.538,613.343],[377.630,662.043],.5,198)];
 Y.AthleticFieldAccess={handles:k=>k==='box',
  align(runs){
   if(!runs||runs.some(r=>r.source===prefix+'track-panel'||r.source===prefix+'field-panel'))return runs;
   const trk=runs.some(r=>r.source===shared),fld=runs.some(r=>r.pickId===49&&r.source==='way/226702532');if(!trk&&!fld)return runs;
   const out=runs.filter(r=>r.source!==shared||r.a[0]>=east-.001);
   for(const p of pieces){if((p.owner===49?!fld:!trk)||p.kind==='field-transom')continue;out.push({a:p.a,c:p.c,pickId:p.owner,height:p.kind.endsWith('leaf')?2.05:p.kind==='divider-panel'?2.45:p.owner===49?3.8:2.56,mesh:true,campus:false,source:prefix+p.kind});}
   return out;
  },
  fit(key,data,sp,geom){
   if(key!=='box')return null;const rem=[];
   for(let i=0;i<data.length;i+=28){const x=data[i+12];if(data[i+21]!==288||data[i+20]!==29||x<west-.001||x>=east-.001||Math.abs(data[i+14]-zAt(x))>.002)continue;const sx=Math.hypot(data[i],data[i+2]),sy=data[i+5],sz=Math.hypot(data[i+8],data[i+10]);if(Math.abs(data[i+2])>.08*sx||sz>.095)continue;if((sx<.10&&sy>3.5)||(sx>2.3&&sx<2.42&&sy<.07))rem.push(i/28);}
   if(!rem.length)return null;const cnt=data.length/28-rem.length,rows=new Float32Array(cnt*28),bds=new Float32Array(cnt*5);let old=0,at=0;
   for(const end of [...rem,data.length/28]){rows.set(data.subarray(old*28,end*28),at*28);bds.set(sp.subarray(old*5,end*5),at*5);at+=end-old;old=end+1;}
   return {geometry:geom,data:rows,spatial:bds,count:cnt};
  },
  emit(engine){
   const geom=new Map(),unit=G.box().v,width=2.5,blk=(g,x,y,w,h,d)=>{for(let i=0;i<unit.length;i+=8)g.v.push(x+unit[i]*w,y+unit[i+1]*h,unit[i+2]*d,...unit.slice(i+3,i+8));};
   const wires=(g,lo,hi)=>{const hw=width/2-.065,st=.115,r=.0033,dp=.025;for(const sg of [-1,1])for(let n=-Math.ceil((hi-lo+width)/st);n<=Math.ceil((hi-lo+width)/st);n++){const y=lo+n*st,t0=Math.min((lo-y)*sg,(hi-y)*sg),t1=Math.max((lo-y)*sg,(hi-y)*sg),a=Math.max(-hw,t0),b=Math.min(hw,t1);if(b-a<1e-5)continue;const pt=(x,j)=>[x+(j===1?-sg*r:j===2?sg*r:0),y+sg*x+(j===1?r:j===2?-r:0),dp+(j===0?r:-r)];for(let j=0;j<3;j++)g.quad(pt(a,j),pt(b,j),pt(b,(j+1)%3),pt(a,(j+1)%3));}};
   const shape=(kind,mat)=>{const k=kind+'-'+mat;if(geom.has(k))return geom.get(k);const g=new G.Geometry(),trk=kind.startsWith('track'),scr=kind==='track-panel',lf=kind.endsWith('leaf'),tr=kind==='field-transom',dv=kind==='divider-panel',lo=scr?.50:tr?2.20:.24,hi=dv?2.65:lf?2.14:trk?2.68:3.96;if(mat==='base'){blk(g,0,.112,width,.70,.28);blk(g,0,.458,width,.055,.32);}else if(mat==='frame'){blk(g,0,lo,width,.048,.052);blk(g,0,hi-.024,width,.048,.052);const ft=dv?.194:lo;for(const e of [-1,1])blk(g,e*(width/2-.031),(ft+hi)/2,.062,hi-ft,.072);if(lf)blk(g,0,(lo+hi)/2,.042,hi-lo,.045);if(!trk&&!lf&&!tr&&!dv)blk(g,0,2.17,width,.050,.055);}else wires(g,lo+.032,hi-.054);geom.set(k,g);return g;};
   const cols={base:'#c6c8b9',frame:'#49594f',wire:'#58685a'};
   for(const p of pieces){const l=Math.hypot(p.c[0]-p.a[0],p.c[1]-p.a[1]),yw=Math.atan2(p.a[1]-p.c[1],p.c[0]-p.a[0]),pans=p.kind.endsWith('panel')?Math.max(1,Math.round(l/2.5)):1,mats=p.kind==='track-panel'?['base','frame','wire']:['frame','wire'];for(let j=0;j<pans;j++){const c=btw(p.a,p.c,(j+.5)/pans),m=M.transform([c[0],0,c[1]],[l/pans/width,1,1],yw);for(const mt of mats)engine.add(prefix+p.kind+'-'+mt,shape(p.kind,mt),m,cols[mt],[mt==='base'?24:29,p.owner,0,0]);}}
   const rd=Y.CAMPUS.features.find(f=>f.properties.id==='way/1100821746'),rb=G.ribbon(rd.geometry.coordinates.slice(0,3),rd.properties.width,.12).v,ax=rb[0],az=rb[2],dx=rb[8]-ax,dz=rb[10]-az,str=([x,z])=>{const t=((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz);return[ax+t*dx,.12,az+t*dz];},tf=([x,z])=>[x,.20,z],sl=([x,,z])=>[x,.015,z],we=inw(corner,sw,1.85),a=str(we),b=str(corner),c=tf(corner),d=tf(we),ew=new G.Geometry();
   ew.quad(a,b,c,d);ew.quad(a,d,sl(d),sl(a));ew.quad(c,b,sl(b),sl(c));
   engine.add('site-walk-east-field-wicket',ew,M.identity(),'#a49b89',[24,49,0,0]);
  }
 };
}

// 13. EastFrontagePaving, EastFrontageVerge, EastStreetApproaches
{
 const pfx='site-walk-east-frontage-';
 const cycle=[[459.38,-99.72],[455.53,-80.4],[461.23,26.23],[466.88,114.45],[467.44,122.12],[470.64,132.85],[473.60,147.19],[474.44,151.26],[484.10,339.33],[487.69,354.29],[492.57,437.24],[493.38,451.20],[500.48,572.75],[500.95,580.72],[505.20,650.53],[505.29,652.02],[511.09,725.89],[511.35,732.74]];
 const northeast=[[426.344,-342],[438.967,-101.108],[443.9388,-20]];
 const eastAt=(line,z)=>{let i=1;while(i<line.length-1&&z>line[i][1])i++;const a=line[i-1],b=line[i];return a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1]);};
 const surfaces={planting:['#858e6c',0],paving:['#b4afa3',55],kerb:['#aaa79a',21],guide:['#c4a148',11],cycle:['#626563',15],drive:['#9a9f96',15],forecourt:['#b2aea2',55]};
 const entries=[{x:446.636,z:26.204,skew:-.059,lanew:2.75,streetHalf:2.0,stations:[[-15,-1.8,5.1],[-11,-4.1,8.1],[11,-4.1,8.1],[14,-1.9,4.9]]},{x:464.315,z:355.599,skew:-.058,lanew:2.75,streetHalf:3.2,stations:[[-16,-2,5.6],[-12,-5.2,9.4],[-6,-5.2,15.3],[6,-5.2,16.4],[12,-5.2,9.8],[16,-2,5.6]]}];
 const eastGate={x:453.289,z:133.297,skew:-.0514,lanew:2.75,streetHalf:2,stations:[[-20.2,-5.8,6.2],[-17.6,-6.2,6.8],[-11,-6.2,7.5],[-7,-6.2,7.5],[7,-6.2,7.5],[11,-6.2,7.5],[17.6,-6.2,6.8],[20.2,-5.8,6.2]]};
 const pos=(e,u,v)=>[e.x+u,e.z+v+e.skew*u],edges=(e,v)=>{const s=e.stations;let i=1;while(i<s.length-1&&v>s[i][0])i++;const a=s[i-1],b=s[i],t=(v-a[0])/(b[0]-a[0]);return[1,2].map(k=>a[k]+t*(b[k]-a[k]));};
 function partitions(e){
  const rows=[...new Set([...e.stations.map(p=>p[0]),-e.lanew,e.lanew])].sort((a,b)=>a-b),cells=[];
  for(let i=1;i<rows.length;i++){const lo=rows[i-1],hi=rows[i],a=edges(e,lo),b=edges(e,hi),part=lo>=-e.lanew&&hi<=e.lanew?'drive':'paving',secs=e===eastGate?[[a[0],b[0]],[-2.3,-2.3],[2.8,2.8],[a[1],b[1]]]:[[a[0],b[0]],[a[1],b[1]]];for(let j=1;j<secs.length;j++){const [l,L]=secs[j-1],[r,R]=secs[j];cells.push({part,ring:[pos(e,l,lo),pos(e,r,lo),pos(e,R,hi),pos(e,L,hi)]});}}
  for(let i=1;i<rows.length;i++){
   const end=v=>{const ed=pos(e,edges(e,v)[1],v),dv=Math.abs(v)===e.lanew?Math.sign(v)*e.streetHalf:v,z=e.z+dv+e.skew*(eastAt(cycle,e.z+dv)-1.65-e.x);return[ed,[eastAt(cycle,z)-1.65,z]];};
   const lo=rows[i-1],hi=rows[i],[a,b]=end(lo),[d,c]=end(hi),br=[b[1],...cycle.map(p=>p[1]).filter(z=>z>b[1]&&z<c[1]),c[1]],inn=z=>{const t=(z-b[1])/(c[1]-b[1]);return[a[0]+t*(d[0]-a[0]),a[1]+t*(d[1]-a[1])];};
   for(let j=1;j<br.length;j++){const z=br[j-1],Z=br[j];cells.push({part:lo>=-e.lanew&&hi<=e.lanew?'drive':'paving',height:[.12,.094,.094,.12],ring:[inn(z),[eastAt(cycle,z)-1.65,z],[eastAt(cycle,Z)-1.65,Z],inn(Z)]});}
  }
  return cells;
 }
 const cuts=[...entries,eastGate].map(e=>{const cells=partitions(e),rings=cells.map(c=>c.ring),pts=rings.flat();return{bounds:[Math.min(...pts.map(p=>p[0])),Math.min(...pts.map(p=>p[1])),Math.max(...pts.map(p=>p[0])),Math.max(...pts.map(p=>p[1]))],cutPolygons:rings};});
 const addFace=(g,ring,h,uv)=>{const a=ring.map((p,i)=>[p[0],Array.isArray(h)?h[i]:h,p[1]]),tx=ring.map(uv);for(const [i,j,k] of [[0,3,2],[0,2,1]])g.tri(a[i],a[j],a[k],[tx[i],tx[j],tx[k]]);};
 const along=(g,line,lo,hi,l,r,h1,h2=h1)=>{const zs=[lo,...line.map(p=>p[1]).filter(z=>z>lo&&z<hi),hi];for(let i=1;i<zs.length;i++){const z=zs[i-1],Z=zs[i],x=eastAt(line,z),X=eastAt(line,Z);addFace(g,[[x+l,z],[x+r,z],[X+r,Z],[X+l,Z]],[h1,h2,h2,h1],p=>[p[1],p[0]-eastAt(line,p[1])]);}};
 Y.EastFrontagePaving={cuts,northWalkEdge:z=>eastAt(northeast,z)+3.85,cityCycleEdge:(z,side)=>eastAt(cycle,z)+side*1.65,
  forecourtHeight(x,z,ground,lift,datum){const u=x-eastGate.x,v=z-eastGate.z-u*eastGate.skew,[inn,out]=edges(eastGate,v),bl=Math.max(0,Math.min(1,(u-inn)/(-2.3-inn),(out-u)/(out-2.8)));return ground+lift+bl*(Math.max(datum+.12,ground+.024)-ground-lift);},
  emit(engine){
   const m=Object.fromEntries(Object.keys(surfaces).map(k=>[k,new G.Geometry()]));
   for(const [lo,hi] of [[-342,-232],[-212,-20]]){
    const a=1.16,b=1.56,tp=.133;along(m.paving,northeast,lo,hi,.27,a,tp);along(m.paving,northeast,lo,hi,b,3.68,tp);along(m.kerb,northeast,lo,hi,3.68,3.85,tp,.105);
    let last=a;for(let j=0;j<4;j++){const st=a+.035+j*.09;along(m.guide,northeast,lo,hi,last,st,tp);along(m.guide,northeast,lo,hi,st,st+.013,tp,tp+.0045);along(m.guide,northeast,lo,hi,st+.013,st+.038,tp+.0045);along(m.guide,northeast,lo,hi,st+.038,st+.051,tp+.0045,tp);last=st+.051;}along(m.guide,northeast,lo,hi,last,b,tp);
   }
   along(m.cycle,cycle,cycle[0][1],cycle.at(-1)[1],-1.65,1.65,.094);
   for(const e of entries){const uv=p=>[(p[1]-e.z)-(p[0]-e.x)*e.skew,p[0]-e.x];for(const {part,ring,height=.12} of partitions(e))addFace(m[part],ring,height,uv);}
   const fcUV=([x,z])=>[(z-eastGate.z)*.70,(x-eastGate.x)*.57];for(const {ring,height=.12} of partitions(eastGate))addFace(m.forecourt,ring,height,fcUV);
   const se=entries[1],end=(x,v)=>pos(se,x-se.x,v);
   for(const bd of [{near:[end(457.4,-16),end(473.1,-16)],far:[[455.8,320],[471.3,320]],north:true},{near:[end(462.1,16),end(476.8,16)],far:[[463.2,389],[479.0,389]],north:false}]){
    const [l,r]=bd.near,[L,R]=bd.far,sg=bd.north?-1:1,ll=[l[0],l[1]+sg*.15],rr=[r[0]-.16,r[1]+sg*.15],far=[R[0]-.16,R[1]],bf=(k,rg,h)=>addFace(m[k],bd.north?rg.slice().reverse():rg,h,p=>[p[1],p[0]]);
    bf('planting',[ll,rr,far,L],.104);bf('kerb',[l,r,[r[0],rr[1]],ll],.139);bf('kerb',[rr,[r[0],rr[1]],R,far],.139);
   }
   for(const [pt,[col,mat]] of Object.entries(surfaces))engine.add(pfx+pt,m[pt],M.identity(),col,[mat,0,0,0]);
  }
 };
}
{
 const soilTop=.086,stoneTop=.178,asphaltTop=.094,lip=.16,finish={cycle:['#646763',15],kerb:['#b9b6aa',21],soil:['#766855',38],hedge:['#526344',33]};
 const pt=(u,h,z)=>[Y.EastFrontagePaving.northWalkEdge(z)+u,h,z],strip=(g,lo,hi,a,b)=>g.quad(pt(...a,lo),pt(...a,hi),pt(...b,hi),pt(...b,lo));
 const bed=(g,lo,hi,l,r,inn)=>{
  const k=g.kerb;if(inn){strip(k,lo,hi,[l-lip,asphaltTop],[l-lip,stoneTop-.018]);strip(k,lo,hi,[l-lip,stoneTop-.018],[l-.13,stoneTop]);strip(k,lo,hi,[l-.13,stoneTop],[l,stoneTop]);}
  strip(k,lo,hi,[l,inn?stoneTop:.105],[l,soilTop]);strip(g.soil,lo,hi,[l,soilTop],[r,soilTop]);strip(k,lo,hi,[r,soilTop],[r,stoneTop]);strip(k,lo,hi,[r,stoneTop],[r+.13,stoneTop]);strip(k,lo,hi,[r+.13,stoneTop],[r+lip,stoneTop-.018]);strip(k,lo,hi,[r+lip,stoneTop-.018],[r+lip,asphaltTop]);
 };
 const prof=[[.025,.035],[.034,.46],[.15,.86],[.36,.98],[.64,1],[.87,.85],[.965,.48],[.975,.035]];
 function shrubs(g,lo,hi,l,r){
  const cnt=Math.ceil((hi-lo)/.67),rnd=M.rng(Math.round(-lo*41));let last;
  for(let i=0;i<=cnt;i++){
   const z=lo+(hi-lo)*i/cnt,en=Math.min(1,i/2,(cnt-i)/2),tp=.09*(1-en),h=(.31+.052*Math.sin((z-lo)*.54)+.045*rnd())*(.68+.32*en);
   const row=prof.map(([u,v])=>pt(l+(r-l)*(tp+(1-2*tp)*u)+.022*(rnd()-.5),soilTop+.023+h*v+.023*(rnd()-.5),z));
   if(last){for(let j=1;j<row.length;j++)g.quad(last[j-1],row[j-1],row[j],last[j]);for(const j of [1,3,5]){const at=M.lerp(last[j],row[j],.16+.68*rnd()),sd=j===1?-1:j===5?1:0,tip=[at[0]+sd*(.025+.025*rnd()),at[1]+.034+.025*rnd(),at[2]+.046],rb=[(at[0]+tip[0])*.5,(at[1]+tip[1])*.5+.008,(at[2]+tip[2])*.5],a=[rb[0]-.022,rb[1],rb[2]+.008],b=[rb[0]+.022,rb[1],rb[2]-.008];g.tri(at,a,tip);g.tri(at,tip,b);}}
   if(i===0||i===cnt){const cap=i===0?row:row.slice().reverse();for(let j=1;j+1<cap.length;j++)g.tri(cap[0],cap[j],cap[j+1]);}
   last=row;
  }
 }
 Y.EastFrontageVerge={emit(engine){
  const g=Object.fromEntries(Object.keys(finish).map(k=>[k,new G.Geometry()]));
  bed(g,-342,-305,0,2.04,false);shrubs(g.hedge,-341.9,-305.1,0,2.04);strip(g.cycle,-342,-305,[2.04+lip,asphaltTop],[4.95,asphaltTop]);
  strip(g.kerb,-212,-104,[0,.105],[0,asphaltTop]);strip(g.cycle,-212,-104,[0,asphaltTop],[3.37-lip,asphaltTop]);bed(g,-212,-104,3.37,6.66,true);shrubs(g.hedge,-211.9,-104.1,3.37,6.66);
  for(const [pt,[col,mat]] of Object.entries(finish))engine.add(pt==='hedge'?'site-verge-east-hedge':'site-walk-east-verge-'+pt,g[pt],M.identity(),col,[mat,0,0,0]);
 }};
}
{
 const street=id=>{const f=Y.CAMPUS.features.find(f=>f.properties.pickId===id);return Float32Array.from(G.ribbon(f.geometry.coordinates,f.properties.width,.12).v);};
 const roadCut=v=>{const xs=[],zs=[],rings=[];for(let i=0;i<v.length;i+=24){const rg=[0,8,16].map(k=>[v[i+k],v[i+k+2]]),[a,b,c]=rg;if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])<0)rg.reverse();for(const [x,z] of rg){xs.push(x);zs.push(z);}rings.push(rg);}return{bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],cutPolygons:rings};};
 Y.EastStreetApproaches={emit(engine){
  const cycle=Y.EastFrontagePaving.cityCycleEdge,meshes=new Map(),paved='#b5b1a6',asphalt='#737673';
  const add=(k,rg,h,cut)=>{const v=Float32Array.from(G.polygon(rg,h).v),rows=cut?Y.CampusTerrain.cutFootprint(v,cut):v;if(!meshes.has(k))meshes.set(k,new G.Geometry());const out=meshes.get(k).v;for(let i=0;i<rows.length;i+=8)out.push(rows[i],rows[i+1],rows[i+2],rows[i+3],rows[i+4],rows[i+5],rows[i],rows[i+2]);};
  const band=(k,secs,h,cut)=>{for(let i=1;i<secs.length;i++){const [z,l,r]=secs[i-1],[Z,L,R]=secs[i];add(k,[[l,z],[r,z],[R,Z],[L,Z]],h,cut);}};
  const sw=(k,rows,cut)=>band(k,rows.map(([z,x])=>[z,x,cycle(z,-1)]),.094,cut),cl=(k,rows)=>band(k,rows.map(([z,e])=>[z,cycle(z,1),e]),.094);
  sw('plaza-paving',[[435.8,487.1],[437.24,487.1],[440.15,487.35],[440.70,474.15],[448.5,474.45],[451.20,474.9],[459.65,477.4],[460.25,487.85],[467.7,488.55]],roadCut(street(718)));
  cl('plaza-asphalt',[[435.8,505.7],[437.24,505.8],[451.2,506.5],[467.7,507.45]]);
  const inn=street(544),end=inn.length-48,st=[8,16].map(k=>[inn[end+k],inn[end+k+2]]).sort((a,b)=>a[1]-b[1]),mid=[[477.14,578.69],[477.14,582.69]],drv=new G.Geometry();
  const cs=(a,b,ha,hb)=>{const p=(s,j,h)=>[s[j][0],h,s[j][1]];drv.quad(p(a,0,ha),p(a,1,ha),p(b,1,hb),p(b,0,hb));};cs(st,mid,.12,.12);
  const eZ=[578.72,580.72,582.72];for(let i=1;i<eZ.length;i++){const z=eZ[i-1],Z=eZ[i],x=cycle(z,-1),X=cycle(Z,-1);cs([[mid[0][0],z-.03],[mid[0][0],Z-.03]],[[x,z],[X,Z]],.12,.094);}
  meshes.set('building-drive',drv);
  sw('building-paving',[[566.8,494.2],[572.75,494.55],[576.9,493.95],[577.65,478.2],[580.72,477.75],[582.85,478.1],[583.55,493.8],[592.7,495.8]],roadCut(Float32Array.from(drv.v)));
  cl('building-asphalt',[[566.8,513.6],[572.75,513.9],[580.72,514.4],[592.7,515.15]]);
  const nCut=roadCut(street(197)),nRow=[[-449.4,420.8,425.35,439.95],[-441.2,421.05,425.2,440.5],[-436.0,421.4,424.9,440.85],[-430.30,421.95,425.85,441.3],[-424.6,422.55,426.4,441.7],[-414.25,423.4,427.35,442.45]];
  band('north-paving',nRow.map(([z,l,r])=>[z,l,r]),.12,nCut);band('north-asphalt',nRow.map(([z,,l,r])=>[z,l,r]),.12,nCut);
  band('plaza-planting',[[435.8,474.2,487.1],[437.24,474.1,487.1],[440.15,474.15,487.35]],.052);
  band('plaza-planting',[[460.25,477.4,487.85],[464.6,476.7,488.28],[467.7,476.5,488.55],[474.0,476.6,489.0]],.052);
  band('building-planting',[[566.8,477.1,494.2],[572.75,477.3,494.55],[576.7,477.65,493.95]],.052);
  band('building-planting',[[589.3,481.4,495.25],[592.7,479.3,495.8],[598.9,478.4,495.9]],.052);
  for(const [k,g] of meshes){const ft=k.endsWith('paving'),pl=k.endsWith('planting');engine.add('site-walk-east-street-'+k,g,M.identity(),pl?'#94a47e':ft?paved:asphalt,[pl?0:ft?55:15,0,0,0]);}
 }};
}

// 14. CeremonialGateStonework & CampusPerimeterFinishes
{
 const sqCourses=(m,lvs)=>{const sq=r=>[[-r,-r],[-r,r],[r,r],[r,-r]];for(let i=1;i<lvs.length;i++){const [y,r]=lvs[i-1],[h,s]=lvs[i],bt=sq(r),tp=sq(s);for(let j=0;j<4;j++){const k=(j+1)%4,pt=(p,v)=>[p[0],v,p[1]];m.quad(pt(bt[j],y),pt(bt[k],y),pt(tp[k],h),pt(tp[j],h));}}};
 const surface=(m,a,b,c,d,nm)=>{for(const tri of [[a,b,c],[a,c,d]]){const ar=M.dot(M.cross(M.sub(tri[1],tri[0]),M.sub(tri[2],tri[0])),nm);if(Math.abs(ar)<1e-10)continue;if(ar<0)tri.reverse();m.tri(...tri,undefined,[nm,nm,nm]);}};
 const leafKey='east-iron-leaf',innerAxis=7.75,outerAxis=10.15;
 const isFormerTablet=(r,i)=>r[i+21]===764&&r[i+20]===10&&Math.abs(r[i+5]-3.9)<.001&&Math.abs(Math.hypot(r[i],r[i+2])-.83)<.001&&Math.abs(Math.hypot(r[i+8],r[i+10])-.08)<.001;
 const isFormerLetter=(r,i)=>r[i+21]===764&&r[i+20]===8&&Math.abs(r[i+5]-.97684)<.001&&Math.abs(Math.hypot(r[i],r[i+2])-3.90737)<.001;
 const smallGateClip='https://zwb.pku.edu.cn/images/content/2024-10/20241014142644216818.gif',smallGate=Y.CAMPUS?.features.find(f=>f.properties.id==='node/10080038172');
 if(smallGate){const p=smallGate.properties;if(!p.references?.some(r=>r.url===smallGateClip))p.references=[{title:'小东门门廊改造实景 · 北京大学总务部 · 2024',url:smallGateClip},...(p.references||[])];}
 Y.CeremonialGateStonework={leafKey,isFormerTablet,isFormerLetter,
  fitLeaves(src,geom){
   const gate=Y.CAMPUS.features.find(f=>f.properties.id==='node/2748949454'),data=new Float32Array(src),cz=gate.geometry.coordinates[1];
   if(data.length!==4*28)throw Error('Review the East Gate iron leaves');
   const sy=(4.0-.065)/(4.0-.18),w=(outerAxis-innerAxis)/(10.35-7.4);
   for(let i=0;i<data.length;i+=28){const x=cz-src[i+14],abs=Math.abs(x),inn=Math.abs(abs-7.4)<.002;if(src[i+21]!==764||(!inn&&Math.abs(abs-10.35)>.002))throw Error('Review the dressed East Gate jambs');data[i+14]-=Math.sign(x)*((inn?innerAxis:outerAxis)-abs);data[i]*=w;data[i+2]*=w;data[i+5]*=sy;data[i+13]+=.065-.18*sy;}
   return {geometry:geom,data,count:4,spatial:Y.Visibility.prepare(data,geom)};
  },
  emit(engine,westGateBoxes){
   const gate=Y.CAMPUS?.features.find(f=>f.properties.id==='node/2748949454');
   if(gate){
    const [gx,gz]=gate.geometry.coordinates,brick=new G.Geometry(),stone=new G.Geometry(),d=1.016,inn=.444,out=.914,lo=.97,hi=4.88,hd=5.22;
    const face=(a,b,y,h,dp)=>brick.quad([a,y,dp],[b,y,dp],[b,h,dp],[a,h,dp]);
    for(const s of [-1,1]){const a=s*inn,b=s*out;face(Math.min(a,b),Math.max(a,b),lo,hi,d);surface(brick,[a,lo,d],[a,hi,d],[a,hi,.906],[a,lo,.906],[-s,0,0]);surface(brick,[b,lo,d],[b,lo,.89],[b,hi,.89],[b,hi,d],[s,0,0]);}
    face(-inn,inn,lo,hi,.906);face(-out,out,hi,hd,d);surface(brick,[-inn,hi,.906],[inn,hi,.906],[inn,hi,d],[-inn,hi,d],[0,-1,0]);
    for(const s of [-1,1]){
     const x0=s*.89,x1=s*1.23,ft=.69,bk=-.69,band=(msh,x2,y,h)=>{surface(msh,[x0,y,ft],[x2,y,ft],[x2,h,ft],[x0,h,ft],[0,0,1]);surface(msh,[x0,h,bk],[x2,h,bk],[x2,y,bk],[x0,y,bk],[0,0,-1]);surface(msh,[x2,y,bk],[x2,h,bk],[x2,h,ft],[x2,y,ft],[s,0,0]);};
     band(stone,s*1.27,.02,.54);band(brick,x1,.54,4.68);band(stone,s*1.25,4.68,4.79);
     const pr=[[1.25,4.79],[1.25,4.85],[1.20,4.9],[1.18,4.98],[1.08,5.03],[1.01,5.12],[.96,5.24],[.94,5.38],[.89,5.45]];
     for(let i=1;i<pr.length;i++){const [u,y]=pr[i-1],[v,h]=pr[i],a=u*s,b=v*s;surface(stone,[x0,y,ft],[a,y,ft],[b,h,ft],[x0,h,ft],[0,0,1]);surface(stone,[x0,h,bk],[b,h,bk],[a,y,bk],[x0,y,bk],[0,0,-1]);surface(stone,[a,y,bk],[b,h,bk],[b,h,ft],[a,y,ft],M.norm([s*(h-y),u-v,0]));}
    }
    sqCourses(stone,[[.025,1.066],[.67,1.066],[.69,1.07],[.75,1.07],[.77,1.055],[.81,1.051],[.84,1.04],[.91,.997],[.95,.975],[.97,.968],[.97,.897]]);
    sqCourses(stone,[[5.215,.90],[5.215,1.025],[5.29,1.028],[5.68,1.028],[5.70,1.038],[5.73,1.038],[5.75,1.018],[5.91,1.018],[5.93,1.043]]);
    const base=M.transform([gx,.12,gz],[1,1,1],Math.PI/2),ow=gate.properties.pickId,sur=new G.Geometry(),piv=new G.Geometry(),pin=G.cylinder(16,1);
    addBox(sur,-.155,2.031,0,.245,4.042,.153);addBox(sur,-.157,.081,0,.259,.147,.167);addBox(sur,-.012,3.934,0,.345,.061,.164);addBox(sur,-.012,4.112,0,.345,.059,.164);
    for(const x of [-.151,.130])addBox(sur,x,4.022,0,.041,.142,.103);
    for(const y of [.45,1.85,3.25]){addBox(piv,-.068,y+.11,-.056,.169,.095,.109);for(let j=0;j<pin.v.length;j+=8)piv.vertex([.052*pin.v[j],y+.22*pin.v[j+1],.052*pin.v[j+2]],pin.v.slice(j+3,j+6),pin.v.slice(j+6,j+8));}
    for(const s of [-1,1])for(const ax of [innerAxis,outerAxis]){const m=M.multiply(base,M.transform([s*ax,0,0],[1,1,1],s*(ax===innerAxis?1:-1)===1?0:Math.PI));engine.add('east-gate-arch-end-stile',sur,m,'#384341',[29,ow,0,0]);engine.add('east-gate-leaf-pivot',piv,m,'#414b47',[29,ow,0,0]);}
    const ink=Y.EastGatePlaque;
    if(ink){
     const cx=6.4,tp=4.70,bs=1.06,w=.71,dp=.978,mld=new G.Geometry(),brd=(y0,y1,wi,z)=>[[cx-wi/2,y0,z],[cx+wi/2,y0,z],[cx+wi/2,y1,z],[cx-wi/2,y1,z]],rgs=[brd(bs,tp,w,.902),brd(bs,tp,w,dp-.012),brd(bs+.011,tp-.011,w-.022,dp)];
     for(let j=1;j<rgs.length;j++)for(let i=0;i<4;i++){const n=(i+1)%4;mld.quad(rgs[j-1][i],rgs[j-1][n],rgs[j][n],rgs[j][i]);}mld.quad(...rgs[2]);
     engine.add('east-gate-inscribed-tablet',mld,base,'#e6e7e1',[10,ow,0,0]);
     const paint=new G.Geometry(),[ux,uy]=ink.units;for(const gl of ink.glyphs){const {points:pts,triangles:tr}=gl,p=i=>[cx+w*(pts[i*2]/ux-.5),tp-(tp-bs)*pts[i*2+1]/uy,dp+.0018];for(let i=0;i<tr.length;i+=3)paint.tri(p(tr[i]),p(tr[i+1]),p(tr[i+2]));}
     engine.add('east-gate-vertical-calligraphy',paint,base,'#57434a',[24,ow,0,0]);
    }
    for(const off of [-6.4,6.4]){const m=M.multiply(base,M.transform([off,0,0]));engine.add('east-gate-main-pier-brick',brick,m,'#8d8e86',[27,ow,0,0]);engine.add('east-gate-main-pier-stone',stone,m,'#cbcabe',[10,ow,0,0]);}
   }
   if(westGateBoxes){
    const sides=24,wood=new G.Geometry(),gilt=new G.Geometry(),blue=new G.Geometry(),rad=.103;
    const pt=(cx,i,r,dp)=>{const th=i*TAU/sides,sc=r*(1+.065*Math.cos(6*th));return[cx+sc*Math.cos(th),sc*Math.sin(th),dp];};
    for(const cx of [-.99,-.33,.33,.99])for(let i=0;i<sides;i++){const j=(i+1)%sides;wood.quad(pt(cx,i,rad,-.003),pt(cx,j,rad,-.003),pt(cx,j,rad,.095),pt(cx,i,rad,.095));gilt.quad(pt(cx,i,rad,.095),pt(cx,j,rad,.095),pt(cx,j,.089,.101),pt(cx,i,.089,.101));blue.tri([cx,0,.101],pt(cx,i,.089,.101),pt(cx,j,.089,.101));}
    for(let i=0;i<westGateBoxes.length;i+=28){
     if(westGateBoxes[i+21]!==54||westGateBoxes[i+20]!==20||Math.abs(westGateBoxes[i+23]-1.1)>.0001||Math.abs(westGateBoxes[i+5]-.83336)>.001||Math.abs(Math.hypot(westGateBoxes[i],westGateBoxes[i+2])-3.1972)>.002)continue;
     const p=M.apply(westGateBoxes.slice(i,i+16),[0,-.225,.5,1]).slice(0,3),m=M.transform(p,[1,1,1],Math.atan2(westGateBoxes[i+8],westGateBoxes[i+10]));
     for(const [k,msh,col] of [['peg',wood,'#78332a'],['edge',gilt,'#d3aa63'],['face',blue,'#254468']])engine.add('west-gate-door-pin-'+k,msh,m,col,[20,54,0,0]);
    }
   }
   const fr=M.transform([255.248184,.12,-422.371246],[1,1,1],Math.atan2(1.69882752641945,6.4394481403424)),gl=new G.Geometry(),mt=new G.Geometry(),ft=-1.211,sill=2.536,cr=x=>2.63+.34*Math.cos(x/1.15*Math.PI/2)-.020;
   for(let i=0;i<24;i++){const a=-1.15+2.30*i/24,b=-1.15+2.30*(i+1)/24;gl.quad([b,sill,ft],[a,sill,ft],[a,cr(a),ft],[b,cr(b),ft]);}
   addBox(mt,0,sill-.004,-1.222,2.355,.091,.080);addBox(mt,0,(sill+cr(0))*.5,-1.229,.043,cr(0)-sill,.045);
   engine.add('small-east-canopy-end-pane',gl,fr,'#49545b',[28,1336,0,0]);engine.add('small-east-canopy-end-fascia',mt,fr,'#394648',[29,1336,0,0]);
  }
 };
}
{
 const oldCoping='perimeter336-east-tile-coping',stoneKey=/^perimeter335-rubble-\d-([0-3])$/;
 const westStone=['#b5a38c','#c0b09a','#a89d8d','#c1b3a1'].map(M.color),steel=M.color('#505964'),brick=M.color('#737570'),toe=M.color('#70726d'),westMortar=M.color('#b3a794'),westCap=M.color('#b4a38e'),southBand=M.color('#9b9181'),southCoping=M.color('#b1a593'),width=2.4;
 const handles=k=>k==='box'||k===oldCoping||stoneKey.test(k),near=(a,b)=>Math.abs(a-b)<.001,west=(x,z)=>x<-300&&z>=-428.1&&z<623;
 const east=(x,z)=>z>=-342&&z<=-20&&Math.abs(x-(z<-101.108?438.967+(z+101.108)*12.623/240.892:438.967+(z+101.108)*4.9718/81.108))<.12;
 const cuboid=(g,x,y,z,w,h,d)=>{const a=x-w/2,b=x+w/2,l=y-h/2,u=y+h/2,f=z+d/2,r=z-d/2;g.quad([a,l,f],[b,l,f],[b,u,f],[a,u,f]);g.quad([b,l,r],[a,l,r],[a,u,r],[b,u,r]);g.quad([a,l,r],[a,l,f],[a,u,f],[a,u,r]);g.quad([b,l,f],[b,l,r],[b,u,r],[b,u,f]);g.quad([a,u,f],[b,u,f],[b,u,r],[a,u,r]);g.quad([a,l,r],[b,l,r],[b,l,f],[a,l,f]);};
 const ironPanel=()=>{const g=new G.Geometry();for(const y of [.705,2.212])cuboid(g,0,y,0,width,.079,.071);for(let j=0;j<19;j++)cuboid(g,-width/2+(j+.5)*width/19,1.4585,0,.027,1.507,.038);cuboid(g,width/2-.026,1.4065,0,.052,1.691,.075);return g;};
 const rowlock=()=>{const g=new G.Geometry(),n=35,p=width/n;for(let j=0;j<n;j++)cuboid(g,-width/2+(j+.5)*p,.528,0,p-.004,.079,.464);return g;};
 const moulding=()=>{const g=new G.Geometry();for(const s of [-1,1]){const sec=[[.198,2.244],[.216,2.256],[.223,2.271],[.223,2.283],[.205,2.291],[.207,2.302],[.226,2.312],[.226,2.324],[.211,2.331]];for(let j=1;j<sec.length;j++){const [a,h]=sec[j-1],[b,k]=sec[j],fc=[[-width/2,h,s*a],[width/2,h,s*a],[width/2,k,s*b],[-width/2,k,s*b]];g.quad(...(s>0?fc:fc.reverse()));}}return g;};
 const portalEnds=[[764,[[0,-18.825],[0,18.825]]],[765,[[.20,-10.3975],[1.75,9.1875]]],[766,[[2.60,-11.6725],[2.60,11.6725]]]];
 const shiftedGeo=(g,dy)=>{if(!dy)return g;const out=new G.Geometry();out.v=g.v.slice();for(let i=1;i<out.v.length;i+=8)out.v[i]+=dy;return out;};
 Y.CampusPerimeterFinishes={handles,
  fit(key,rows,sp,geom){
   if(!handles(key))return null;const st=stoneKey.exec(key);let data=null,bds=null,pe=null,bay=0;
   if(key===oldCoping){const g={v:new Float32Array(ironPanel().v)},out=rows.slice();for(let i=0;i<out.length;i+=28){out.set(steel,i+16);out[i+19]=3;out[i+20]=29;}return{data:out,geometry:g,spatial:Y.Visibility.prepare(out,g),count:out.length/28};}
   for(let i=0;i<rows.length;i+=28){
    if(rows[i+21]!==0)continue;const x=rows[i+12],y=rows[i+13],z=rows[i+14],h=rows[i+5],mt=rows[i+20],dp=Math.hypot(rows[i+8],rows[i+10]);let col,pt;
    if(st){if(west(x,z))col=westStone[Number(st[1])];}
    else if(east(x,z)){if(mt===10&&near(y,.30)&&near(h,.28)&&near(dp,.44))col=toe;if(mt===24&&near(y,1.26)&&near(h,1.8)&&near(dp,.36)){col=brick;pt='sill';}if(mt===10&&near(y,2.10)&&near(h,.11)&&near(dp,.46))pt='post';}
    else if(west(x,z)&&mt===10){if(near(y,1.17)&&near(h,2.02)&&near(dp,.42))col=westMortar;if(near(y,2.25)&&near(h,.14)&&near(dp,.55))col=westCap;}
    else if(z>740&&x>=-303&&x<149){if(mt===18&&near(y,2.15)&&near(h,.20)&&near(dp,.43))col=southBand;if(mt===10&&near(y,2.29)&&near(h,.08)&&near(dp,.52))col=southCoping;}
    if(!col&&!pt)continue;data??=rows.slice();
    if(pt==='sill'){data[i+5]=.77;data[i+13]=.335;data[i+8]*=.454/.36;data[i+10]*=.454/.36;data[i+20]=27;}
    else if(pt==='post'){
     const dx=rows[i],dz=rows[i+2],s=[x-dx/2,z-dz/2];if(!pe||Math.hypot(s[0]-pe[0],s[1]-pe[1])>.01)bay=0;
     const pr=bay++%2===0,w=pr?.405:.067,d=pr?.49:.075;pe=[x+dx/2,z+dz/2];const l=Math.hypot(dx,dz);
     data[i]=dx*w/l;data[i+2]=dz*w/l;data[i+8]*=d/dp;data[i+10]*=d/dp;
     const ins=bay===1?w/2:0;data[i+12]=s[0]+dx*ins/l;data[i+14]=s[1]+dz*ins/l;
     const lo=pr?-.20:.53,hi=pr?2.42:2.26;data[i+5]=hi-lo;data[i+13]=.16+(hi+lo)/2;col=pr?brick:steel;data[i+20]=pr?27:29;
    }
    data.set(col,i+16);if(pt){bds??=sp.slice();bds.set(Y.Visibility.prepare(data.subarray(i,i+28),geom),i/28*5);}
   }
   return data?{data,geometry:geom,spatial:bds||sp,count:data.length/28}:null;
  },
  emitCourses(engine,fences){
   if(Y.CAMPUS){
    const plain=(fences||[]).filter(r=>r.campus&&!r.style&&!r.mesh),cube=G.box(),key='perimeter335-portal-railing',metal='#4b5b51';
    for(const [id,ends] of portalEnds){
     const f=Y.CAMPUS.features.find(f=>f.properties.pickId===id);if(!f)continue;const [gx,gz]=f.geometry.coordinates;
     for(const [ox,oz] of ends){
      const goal=[gx+ox,gz+oz],side=Math.sign(oz);let st,dist=6,ht;
      for(const r of plain)for(const p of [r.a,r.c]){if((p[1]-goal[1])*side<0)continue;const d=Math.hypot(p[0]-goal[0],p[1]-goal[1]);if(d<dist){dist=d;st=p;ht=r.height;}}
      if(!st||dist<.06)continue;const ex=(goal[0]-st[0])/dist,ez=(goal[1]-st[1])/dist,ang=Math.atan2(-ez,ex),bx=(at,y,w,h,d,c,m)=>engine.add(key,cube,M.transform([st[0]+at*ex,y,st[1]+at*ez],[w,h,d],ang),c,[m,0,0,0]);
      const U=Y.CampusWallUpgrade,sH=U?.fenceHeight??(ht+.24),pH=U?.heights?.fencePlinthTop?.toFixed?0.62:0.58,pD=U?.heights?.fencePlinthTop?.toFixed?0.40:0.34,bR=U?.heights?.fenceBotRail?U.heights.fenceBotRail-0.16:.32;
      bx(dist/2,.13,dist,pH,pD,'#a8aca0',10);for(const y of [bR,sH-.09])bx(dist/2,.16+y,dist,.065,.065,metal,29);
      const bays=Math.ceil(dist/2.4),span=dist/bays,cnt=Math.ceil(span/.18);
      for(let bay=0;bay<bays;bay++){if(bay)bx(bay*span,.16+sH/2,.09,sH,.09,metal,29);for(let j=1;j<cnt;j++)bx((bay+j/cnt)*span,.16+(bR+sH-.09)/2,.035,sH-.09-bR,.035,metal,29);}
      if(id===766)bx(dist-.045,.16+sH/2,.09,sH,.09,metal,29);
     }
    }
   }
   const off=Y.CampusWallUpgrade?.offsets;let bricks,edge;
   for(const r of fences||[]){
    if(!r.campus||!['tiled-wall','masonry'].includes(r.style))continue;
    const [x,z]=r.a,dx=r.c[0]-x,dz=r.c[1]-z,ln=Math.hypot(dx,dz);if(ln<.01)continue;
    const m=M.transform([x+dx/2,.16,z+dz/2],[ln/width,1,1],Math.atan2(-dz,dx));
    if(r.style==='tiled-wall')engine.add('perimeter-east-rowlock',bricks??=shiftedGeo(rowlock(),off?.rowlock||0),m,'#868781',[21,0,0,0]);
    else engine.add('perimeter-south-cap-moulding',edge??=shiftedGeo(moulding(),off?.moulding||0),m,'#a49887',[21,0,0,0]);
   }
  }
 };
}

// 15. AlumniBridgeSite & FangWestEntrance
{
 const stem='alumnibridge1131-',shared=new Set(['box','sphereSmooth','cyl8_1']),body=k=>k.startsWith(stem)&&/^(arch-|pier-|rail-|deck$|slope-)/.test(k.slice(stem.length));
 const halfSpan=7.5,halfWidth=2.24,railZ=2.06,oldHalfWidth=4.275,axial=halfSpan/(10.05+.49);
 const road=Y.CAMPUS.features.find(f=>f.properties.pickId===251),a=road.geometry.coordinates[0],b=road.geometry.coordinates.at(-1),angle=-Math.atan2(b[1]-a[1],b[0]-a[0]);
 const root=M.transform([(a[0]+b[0])/2,.1,(a[1]+b[1])/2],[1,1,1],angle),inverse=M.inverse(root);
 const top=x=>1.23-1.21*Math.max(0,Math.min(1,(Math.abs(x)-6.7)/4.55)),width=x=>halfWidth+.48*Math.max(0,Math.min(1,(Math.abs(x)-halfSpan)/(11.25-halfSpan)));
 const solid=(g,lo,hi,z0,z1,bt,up)=>{const p=(x,z,y)=>[x,top(x)+y,z],A=p(lo,z0,up),B=p(hi,z0,up),C=p(hi,z1,up),D=p(lo,z1,up),a2=p(lo,z0,bt),b2=p(hi,z0,bt),c2=p(hi,z1,bt),d2=p(lo,z1,bt);g.quad(A,D,C,B);g.quad(a2,b2,c2,d2);g.quad(a2,A,B,b2);g.quad(d2,c2,C,D);g.quad(a2,d2,D,A);g.quad(b2,B,C,c2);};
 Y.AlumniBridgeSite={body,shared,
  fitBody(key,rows,geom){
   if(!body(key)||rows.length!==28||rows[21]!==1131)return null;
   const g=new G.Geometry(),src=geom.v,dk=key===stem+'deck'||key.startsWith(stem+'slope-');
   if(key.startsWith(stem+'rail-')){
    const xs=[],zs=[];for(let i=0;i<src.length;i+=8){xs.push(src[i]);zs.push(src[i+2]);}
    const mid=(Math.min(...xs)+Math.max(...xs))/2,side=Math.sign(zs[0]),sg=Math.sign(mid),far=Math.abs(mid)>8,up=rows[23]>.875,lo=far?9.375:7.5,hi=far?11.25:9.375;
    const x0=sg>0?lo:-hi,x1=sg>0?hi:-lo,h0=up?.085:.002,h1=up?.14:.085,z=(x,o)=>side*(width(x)-(o?.04:.22));
    const a2=[x0,top(x0)+h0,z(x0,false)],b2=[x1,top(x1)+h0,z(x1,false)],c2=[x1,top(x1)+h0,z(x1,true)],d2=[x0,top(x0)+h0,z(x0,true)],A=a2.map((v,i)=>v+(i===1?h1-h0:0)),B=b2.map((v,i)=>v+(i===1?h1-h0:0)),C=c2.map((v,i)=>v+(i===1?h1-h0:0)),D=d2.map((v,i)=>v+(i===1?h1-h0:0)),qd=(...vs)=>g.quad(...(side>0?vs:vs.reverse()));
    qd(A,D,C,B);qd(a2,b2,c2,d2);qd(a2,A,B,b2);qd(d2,c2,C,D);qd(a2,d2,D,A);qd(b2,B,C,c2);
   }else{
    for(let i=0;i<src.length;i+=24){
     const pts=[],uv=[],nms=[];let wr=false;
     for(let n=i;n<i+24;n+=8){const x=src[n],y=src[n+1],z=src[n+2],X=dk?x:x*axial,sz=width(X)/oldHalfWidth,cp=!dk&&Math.abs(y-(top(x)-.22))<.002,Y2=cp?top(X)-.22:y;pts.push([X,Y2,z*sz]);uv.push([src[n+6],src[n+7]]);nms.push(M.norm([src[n+3]/(dk?1:axial),src[n+4],src[n+5]/sz]));wr||=Math.abs(Y2-y)>.0001||dk&&Math.abs(x)>halfSpan;}
     g.tri(...pts,uv,wr?undefined:nms);
    }
   }
   return {geometry:g,data:rows,spatial:Y.Visibility.prepare(rows,g),count:1};
  },
  fitShared(key,rows,sp,geom){
   if(!shared.has(key))return null;let kept=0,changed=0;
   for(let i=0;i<rows.length;i+=28){if(rows[i+21]!==1131){kept++;continue;}changed++;if(key==='cyl8_1'&&Math.abs(rows[i+23]-.54)<.001)kept++;}
   if(!changed)return null;const data=new Float32Array(kept*28),bds=new Float32Array(kept*5),refit=[],sc=M.multiply(M.multiply(root,M.transform([0,0,0],[axial,1,halfWidth/oldHalfWidth],0)),inverse);
   for(let i=0,j=0;i<rows.length;i+=28){const old=rows.subarray(i,i+28),br=old[21]===1131;if(br&&!(key==='cyl8_1'&&Math.abs(old[23]-.54)<.001))continue;data.set(old,j*28);if(br){data.set(M.multiply(sc,old.subarray(0,16)),j*28);refit.push(j);}else if(sp)bds.set(sp.subarray(i/28*5,i/28*5+5),j*5);j++;}
   if(!sp)return{geometry:geom,data,count:kept,spatial:Y.Visibility.prepare(data,geom)};
   for(const j of refit)bds.set(Y.Visibility.prepare(data.subarray(j*28,j*28+28),geom),j*5);
   return {geometry:geom,data,spatial:bds,count:kept};
  },
  emit(engine){
   const wall=new G.Geometry(),carved=new G.Geometry(),bank=new G.Geometry(),head=new G.Geometry(),flower=new G.Geometry(),heads=[],flowers=[];
   {
    const secs=[[.851,.133,.123],[.886,.151,.145],[.918,.166,.151],[.973,.163,.151],[1.017,.149,.137],[1.032,.136,.125],[1.052,.130,.118]],rg=([h,w,d])=>[[-w+.028,-d],[w-.028,-d],[w,-d+.028],[w,d-.028],[w-.028,d],[-w+.028,d],[-w,d-.028],[-w,-d+.028]].map(([u,v])=>[u,h,v]);
    let old=rg(secs[0]);for(const s of secs.slice(1)){const nx=rg(s);for(let i=0;i<8;i++)head.quad(old[i],nx[i],nx[(i+1)%8],old[(i+1)%8]);old=nx;}for(let i=1;i<7;i++)head.tri(old[0],old[i+1],old[i]);
    const pts=[[-.114,.933],[-.096,.961],[-.065,.986],[-.029,.991],[.004,.981],[.028,.959],[.032,.934],[.018,.916],[-.003,.916],[-.014,.926]];
    for(const fc of [-1,1])for(const fl of [-1,1]){let pv;for(let i=0;i<pts.length;i++){const [u,h]=pts[i],nx=pts[Math.min(pts.length-1,i+1)],p=pts[Math.max(0,i-1)],dx=nx[0]-p[0],dy=nx[1]-p[1],n=Math.hypot(dx,dy),hf=.010*(1-.55*i/(pts.length-1)),at=(o,r)=>[fl*(u-dy/n*o),h+dx/n*o,fc*(.147+r)],rw=[at(-hf,0),at(0,.009),at(hf,0)];if(pv)for(let k=0;k<2;k++)head.quad(pv[k],pv[k+1],rw[k+1],rw[k]);pv=rw;}}
   }
   {
    const pr=[[.454,.086,.054],[.478,.105,.060],[.509,.079,.048],[.541,.040,.034],[.562,.050,.038],[.588,.087,.053],[.625,.094,.057],[.671,.066,.047],[.72,.080,.051]],pt=(j,k)=>{const [h,rx,rz]=pr[j],t=TAU*k/8;return[rx*Math.cos(t),h,rz*Math.sin(t)];};
    for(let j=1;j<pr.length;j++)for(let k=0;k<8;k++)flower.quad(pt(j-1,k),pt(j,k),pt(j,k+1),pt(j-1,k+1));
   }
   const blk=(g,x0,x1,w,lo,hi)=>solid(g,x0,x1,-w,w,lo,hi),first=-7.35,step=1.47;
   for(let j=0;j<=10;j++){
    const x=first+j*step;blk(wall,x-.144,x+.144,.14,.043,.844);blk(carved,x-.151,x+.151,.143,.825,.864);heads.push(x);if(j===10)break;
    const a2=x+.144,b2=x+step-.144;blk(wall,x,x+step,.166,.006,.114);blk(wall,x,x+step,.142,.114,.152);blk(wall,a2,b2,.073,.149,.444);blk(carved,a2,b2,.087,.424,.461);blk(wall,a2,b2,.084,.714,.782);blk(carved,a2,b2,.099,.772,.797);
    for(let k=0;k<5;k++)flowers.push(a2+(b2-a2)*(k+.5)/5);
    for(const fc of [-1,1]){const ed=fc*.077;for(const h of [.175,.402])solid(carved,a2+.045,b2-.045,ed-.006,ed+.006,h,h+.012);for(const px of [a2+.045,b2-.057])solid(carved,px,px+.012,ed-.006,ed+.006,.175,.414);}
   }
   for(const sg of [-1,1]){
    const x0=sg*halfSpan,x1=sg*11.25,pt=(x,lt,h)=>[x,h,lt*width(x)],a2=pt(x0,-1,top(x0)-.22),b2=pt(x1,-1,top(x1)-.22),c2=pt(x1,1,top(x1)-.22),d2=pt(x0,1,top(x0)-.22),A=pt(x0,-1,-1.15),B=pt(x1,-1,-1.15),C=pt(x1,1,-1.15),D=pt(x0,1,-1.15),qd=(...vs)=>bank.quad(...(sg>0?vs:vs.reverse()));
    qd(a2,d2,c2,b2);qd(A,B,C,D);qd(A,a2,b2,B);qd(D,C,c2,d2);qd(A,D,d2,a2);qd(B,b2,c2,C);
   }
   for(const side of [-1,1]){
    const fr=M.multiply(root,M.transform([0,0,side*railZ]));engine.add(stem+'stone-parapet',wall,fr,'#bab7aa',[10,1131,0,.85]);engine.add(stem+'stone-carving',carved,fr,'#c4c1b5',[10,1131,0,.90]);
    for(const [k,m,cs] of [['scroll-head',head,heads],['pierced-baluster',flower,flowers]])for(const x of cs)engine.add(stem+k,m,M.multiply(fr,M.transform([x,top(x),0])),'#c4c1b5',[10,1131,0,.90]);
   }
   engine.add(stem+'bank-masonry',bank,root,'#9b9a8e',[10,1131,0,.4]);
  }
 };
}
{
 const source='way/1192032396',owner=135,way=Y.CAMPUS?.features?.find(f=>f.properties.id===source),survey=way?.geometry.coordinates;
 const angle=Math.atan2(1.377,24.186),cos=Math.cos(angle),sin=Math.sin(angle),point=(ac,dp)=>{const u=4.94-dp,v=35.7+ac;return[129.148+u*cos+v*sin,556.216-u*sin+v*cos];};
 const toe=1.4+.43/2,front=point(0,toe+1),stop=point(0,-1.55),same=(p,q)=>Math.abs(p[0]-q[0])<.002&&Math.abs(p[1]-q[1])<.002;
 const passage=(id,pts)=>{if(id!==source||survey?.length!==2||pts.length!==2)return null;const [st,wl]=survey,[a,b]=pts;if(same(a,st)&&same(b,wl))return[a,front,stop];if(same(b,st)&&same(a,wl))return[stop,front,b];return null;};
 const paving=survey&&[survey[0],front,point(0,toe)];
 if(way){const ln=passage(source,survey);way.properties.modelPlan={type:'LineString',coordinates:ln};const xs=ln.map(p=>p[0]),zs=ln.map(p=>p[1]);way.properties.modelPlanBounds=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];}
 const half=3.1-1.56/2,ring=[[-half,toe],[half,toe],[half,-2.25],[-half,-2.25],[-half,toe]].map(([u,d])=>point(u,d));
 Y.FangWestEntrance={source,owner,way,point,passage,paving,stop,area:{pickId:owner,ring}};
}

// 16. HerenEastEntry, HonghuMarker, HonghuFloor (after HonghuMarker), HonghuWestRail, HonghuWoodland
{
 const owner=10,wallKey='heren-19-end1-wall-box',prefix='heren19-east-',north=[106.080,561.390],south=[106.763,572.782];
 const width=Math.hypot(north[0]-south[0],north[1]-south[1]),centre=north.map((n,i)=>(n+south[i])/2),angle=-Math.atan2(north[1]-south[1],north[0]-south[0]),root=M.transform([centre[0],0,centre[1]],[1,1,1],angle);
 const openings=[{low:.56,high:3.16,half:.89},{low:4.38,high:6.48,half:.86},{low:7.58,high:9.48,half:.86}];
 function westGalleryDoor21(box){
  const lo=.48,hi=3.22,half=1.125,jamb=.13,frame=.085,je=half-jamb,lh=je-frame,wood='#963e32',rec='#84392f';
  for(const s of [-1,1]){box(s*(half-jamb/2),(lo+hi)/2,-.075,jamb,hi-lo,.31,'#b2b3a9',24);box(s*(je-frame/2),(lo+hi)/2,-.15,frame,hi-lo,.105,wood,6);}
  const head=hi-frame,tr=2.62,pt=1.45;box(0,hi-frame/2,-.15,je*2,frame,.105,wood,6);box(0,(head+tr)/2,-.214,lh*2,head-tr,.025,'#675b42',28);box(0,tr,-.145,lh*2,.13,.12,wood,6);box(0,(lo+tr)/2,-.15,.085,tr-lo,.115,wood,6);
  for(const s of [-1,1]){const cx=s*lh/2;box(cx,(pt+tr)/2,-.214,lh,tr-pt,.025,'#5e5949',28);box(cx,(lo+pt)/2,-.185,lh,pt-lo,.055,rec,6);for(const e of [-1,1])box(cx+e*(lh-.075)/2,(lo+pt)/2,-.137,.075,pt-lo,.07,wood,6);for(const [y,rl] of [[lo+.05,.1],[lo+.58,.085]])box(cx,y,-.137,lh-.15,rl,.07,wood,6);box(cx,pt,-.144,lh,.11,.12,wood,6);}
 }
 function westGallerySteps21(box){const fl=.20,sl=.48,ed=[1.51,1.20,.89,-.22];for(let i=0;i<3;i++){const tp=fl+(sl-fl)*(i+1)/3+(i===2?.001:0),ft=ed[i],rr=ed[i+1]-.001;box(0,(tp+fl)/2,(ft+rr)/2,2.67,tp-fl,ft-rr,'#b5b5a6',24);}}
 const westOpening='heren-21-end0-openings-box',westStair='heren-21-end0-end-entry-box',westA=[57.178,624.858],westB=[57.878,636.860],westAngle=-Math.atan2(westB[1]-westA[1],westB[0]-westA[0]),westWidth=Math.hypot(westB[0]-westA[0],westB[1]-westA[1]);
 function fitWest(key,rows,geom){
  const door=key===westOpening,near=(a,b)=>Math.abs(a-b)<.0001,legacy=i=>rows[i+21]===9&&(door?rows[i+20]===5&&near(rows[i+5],2.74)&&near(rows[i+13],1.85):near(rows[i+5],.16)&&near(rows[i+13],.07));
  let st=0;while(st<rows.length&&!legacy(st))st+=28;if(st===rows.length)return null;
  const data=Array.from(rows.subarray(0,st)),tmpl=rows.subarray(st,st+28),cos=Math.cos(westAngle),sin=Math.sin(westAngle);
  const box=(x,y,z,w,h,d,col,mat)=>{const u=x+westWidth/2;data.push(...M.transform([westA[0]+u*cos+z*sin,y,westA[1]-u*sin+z*cos],[w,h,d],westAngle),...M.color(col),tmpl[19],mat,...tmpl.subarray(21));};
  if(door)westGalleryDoor21(box);else westGallerySteps21(box);
  for(let i=st;i<rows.length;i+=28){const aff=rows[i+21]===9&&Math.hypot(rows[i+12]-57.528,rows[i+14]-630.859)<1.65&&(door?rows[i+13]<=3.2201:near(rows[i+5],.16)&&rows[i+13]<.36);if(!aff)data.push(...rows.subarray(i,i+28));}
  const res=new Float32Array(data);return{data:res,spatial:Y.Visibility.prepare(res,geom),geometry:geom,count:res.length/28};
 }
 Y.HerenEastEntry={handles:k=>k===wallKey||k===westOpening||k===westStair,
  fit(key,rows,sp,geom){
   if(key===westOpening||key===westStair)return fitWest(key,rows,geom);
   if(key!==wallKey)return null;const out=[];let changed=false;
   for(let i=0;i<rows.length;i+=28){
    const row=rows.subarray(i,i+28),w=Math.hypot(row[0],row[2]),h=row[5],lo=row[13]-h/2,hi=row[13]+h/2,holes=openings.filter(o=>o.low<hi-.001&&o.high>lo+.001);
    if(row[21]!==owner||Math.abs(w-width)>.002||!holes.length){out.push(...row);continue;}
    changed=true;
    const panel=(l,r,bt,tp)=>{const nx=row.slice(),mid=(l+r)/2,sc=(r-l)/w;nx[0]*=sc;nx[2]*=sc;nx[5]=tp-bt;nx[13]=(tp+bt)/2;nx[12]+=mid*row[0]/w;nx[14]+=mid*row[2]/w;out.push(...nx);};
    const lvs=[lo,hi];for(const o of holes){if(o.low>lo)lvs.push(o.low);if(o.high<hi)lvs.push(o.high);}lvs.sort((a,b)=>a-b);
    for(let j=1;j<lvs.length;j++){const a=lvs[j-1],b=lvs[j],mid=(a+b)/2,hole=holes.find(o=>mid>o.low&&mid<o.high);if(hole){panel(-w/2,-hole.half,a,b);panel(hole.half,w/2,a,b);}else panel(-w/2,w/2,a,b);}
   }
   if(!changed)return null;const data=new Float32Array(out);return{data,spatial:Y.Visibility.prepare(data,geom),geometry:geom,count:data.length/28};
  },
  emit(engine){
   const cube=G.box(),wood='#803b32',glass='#626d61',stone='#b1ada1',box=(k,x,y,z,w,h,d,col,mat)=>engine.add(prefix+k,cube,M.multiply(root,M.transform([x,y,z],[w,h,d],0)),col,[mat,owner,0,0]);
   const apron=.165,thresh=openings[0].low,depths=[1.94,1.61,1.28,.95,-.32];
   for(let i=0;i<4;i++){const h=apron+(thresh-apron)*(i+1)/4,out=depths[i],inn=depths[i+1]-(i<3?.001:0);box('steps',0,h/2,(out+inn)/2,2.86,h,out-inn,stone,24);}
   for(const [i,o] of openings.entries()){
    const w=2*o.half,h=o.high-o.low,mid=(o.low+o.high)/2,door=i===0;box('glass',0,mid,-.286,w,h,.050,glass,5);
    for(const x of [-o.half+.045,o.half-.045])box('frame',x,mid,-.239,.09,h,.065,wood,6);
    for(const y of [o.low+.045,o.high-.045])box('frame',0,y,-.239,w,.09,.065,wood,6);
    if(door){const sp=o.low+.83,hd=o.high-.65;box('frame',0,(o.low+hd)/2,-.237,.092,hd-o.low,.075,wood,6);box('frame',0,(hd+o.high)/2,-.237,.082,o.high-hd,.070,wood,6);for(const s of [-1,1])box('frame',s*w/4,(o.low+sp)/2,-.231,w/2-.093,sp-o.low,.072,wood,6);for(const y of [sp,hd])box('frame',0,y,-.223,w,.082,.082,wood,6);}
    else{const bar=o.low+.54;box('frame',0,bar,-.229,w,.095,.080,wood,6);box('frame',0,o.low+.27,-.231,.066,.54,.074,wood,6);for(const x of [-w/6,w/6])box('frame',x,(bar+o.high)/2,-.231,.080,o.high-bar,.077,wood,6);box('stone',0,o.low-.035,.014,w+.09,.085,.20,stone,24);}
   }
   box('stone',0,3.65,.25,2.86,.16,.67,stone,24);
  },
  collect(key,geom,rows,Y,_c,_w,paving){
   if(key!==prefix+'steps')return;const v=geom().v;
   for(let i=0;i<rows.length;i+=28){if(rows[i+21]!==owner)continue;const m=rows.subarray(i,i+16);for(let j=0;j<v.length;j+=24){const tri=[0,8,16].map(k=>Y.M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3)),n=M.cross(M.sub(tri[1],tri[0]),M.sub(tri[2],tri[0]));if(n[1]>.99*Math.hypot(...n))paving(tri);}}
  }
 };
}
{
 const foot=[-296.30,-313.95],yaw=Math.PI/20,c=Math.cos(yaw),s=Math.sin(yaw),pick=390,point=(st,rt=0)=>[foot[0]+c*rt-s*st,foot[1]-s*rt-c*st];
 const stations=[0,.78,1.51,2.17,2.79,3.38,3.96,4.54],left=[-.69,-.67,-.61,-.65,-.59,-.63,-.61,-.57],right=[.64,.69,.66,.68,.64,.61,.65,.64];
 const steps=()=>{const f=Y.Landscape42.elevation(...foot)+.27,l=Y.Landscape42.elevation(...point(stations.at(-1)))+.124;return stations.slice(1).map((en,i)=>({start:stations[i],end:en,front:point(stations[i]),back:point(en),height:f+(l-f)*i/(stations.length-2)}));};
 const ms=.69,msd=-1.09,stoneOrigin=point(ms,msd),levels=[[-.22,-.26,.25],[.02,-.27,.25],[.23,-.28,.27],[.43,-.25,.26],[.68,-.31,.28],[.89,-.30,.24],[1.07,-.29,.25],[1.22,-.24,.29],[1.37,-.22,.25],[1.50,-.15,.14],[1.59,-.087,.062],[1.63,-.037,.010]];
 const face=y=>.166-.036*y,sec=([y,l,r])=>{const f=face(y),w=r-l;return[[l+.10*w,y,f],[r-.16*w,y,f],[r,y,f-.068],[r-.022,y,-.134],[l+.27*w,y,-.193],[l,y,-.063],[l,y,f-.096]];};
 const breaks=[[.37,0,.56,0],[.37,.024,.57,0],[.25,.022,.56,0],[.14,.016,.55,.009],[.08,.007,.82,.007],[.07,0,.93,0]];
 const frontBand=(row,i)=>{const [a,b]=row,[le,ld,re,rd]=breaks[i],vx=(t,rec)=>[a[0]+(b[0]-a[0])*t,a[1],a[2]-rec];return[a,vx(le-.055,ld),vx(le,0),vx(re-.046,0),vx(re,rd),vx(re+.034,0),b];};
 function stone(){
  const g=new G.Geometry(),rows=levels.map(sec);
  for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i];for(let j=0;j<a.length;j++){const k=(j+1)%a.length;if(j!==0||i>breaks.length){g.quad(a[j],a[k],b[k],b[j]);continue;}const lo=frontBand(a,i-1);if(i===breaks.length){for(let n=1;n<lo.length;n++)g.tri(lo[n-1],lo[n],b[1]);g.tri(lo[0],b[1],b[0]);}else{const hi=frontBand(b,i);for(let n=1;n<lo.length;n++)g.quad(lo[n-1],lo[n],hi[n],hi[n-1]);}}}
  const cap=(row,bt)=>{const mid=row.reduce((a,p)=>a.map((v,i)=>v+p[i]/row.length),[0,0,0]);for(let j=0;j<row.length;j++){const a=row[j],b=row[(j+1)%row.length];if(bt)g.tri(mid,b,a);else g.tri(mid,a,b);}};
  cap(rows[0],true);cap(rows.at(-1),false);return g;
 }
 function footprint(){
  const pts=levels.flatMap(r=>sec(r).map(([x,,z])=>point(ms-z,msd+x))),cr=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]),srt=pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const ch=vs=>{const h=[];for(const p of vs){while(h.length>1&&cr(h.at(-2),h.at(-1),p)<=0)h.pop();h.push(p);}h.pop();return h;},rg=ch(srt).concat(ch(srt.slice().reverse()));rg.push(rg[0]);return{type:'Polygon',coordinates:[rg]};
 }
 const strokes=[[[[45,46],[59,34],[62,34],[67,29],[69,23],[73,24],[74,32],[69,37],[66,37],[52,49],[45,49]]],[[[70,57],[72,54],[86,54],[87,51],[79,51],[75,48],[76,42],[86,41],[101,41],[104,44],[104,48],[101,50],[102,52],[126,52],[126,58],[121,61],[100,63],[84,68],[75,67],[71,63]]],[[[25,103],[28,97],[38,90],[46,78],[45,74],[40,73],[44,61],[36,62],[32,58],[33,52],[41,51],[43,54],[59,52],[62,55],[62,59],[54,65],[62,73],[61,77],[32,108],[27,108]]],[[[0,205],[2,203],[9,203],[19,195],[22,195],[29,184],[33,180],[38,180],[41,175],[51,175],[55,178],[56,170],[62,167],[63,162],[53,161],[48,157],[48,154],[58,151],[64,145],[63,133],[65,130],[71,130],[77,138],[81,138],[83,145],[92,145],[95,142],[103,141],[105,135],[102,134],[96,139],[88,139],[83,134],[84,130],[101,127],[111,121],[117,121],[119,123],[119,130],[111,150],[112,197],[108,202],[104,201],[100,194],[103,189],[103,175],[94,176],[92,174],[90,185],[85,192],[85,202],[81,218],[78,225],[68,236],[61,239],[59,234],[70,220],[78,197],[78,187],[64,188],[59,185],[58,193],[49,195],[45,192],[45,179],[42,178],[41,182],[31,192],[30,197],[23,205],[23,209],[19,214],[6,216],[0,210]],[[55,178],[55,181],[60,184],[61,181]],[[74,155],[75,161],[83,165],[84,152],[80,150]],[[92,162],[94,166],[97,160],[96,150],[93,150]]],[[[32,134],[35,132],[43,133],[49,140],[48,145],[44,149],[39,149],[35,144]]],[[[24,158],[38,157],[41,165],[37,169],[30,169],[24,163]]]];
 const inscription=()=>{const g=new G.Geometry(),at=([u,v])=>{const y=(587-(730+2.5*v)*.24)*1.63/484;return[((740+2.5*u)*.24-211)*1.63/484,y,face(y)+.0016];};for(const loops of strokes)for(const t of F.capTriangles(loops.map(p=>p.concat([p[0]])))){const [a,b,c]=t.map(at);if(M.cross(M.sub(b,a),M.sub(c,a))[2]>0)g.tri(a,b,c);else g.tri(a,c,b);}return g;};
 const nearEdges=[[[0,.082,0,.019],[.045,.035,.018,.027],[.17,.014,.026,.016],[.34,.003,.034,.022],[.42,.022,.018,.034],[.49,.008,.027,.015],[.69,.006,.020,.018],[.86,.021,.017,.011],[.96,.010,.023,.018],[1,.058,0,.020]],[[0,.064,0,.021],[.028,.013,.014,.022],[.19,.007,.017,.014],[.37,.002,.019,.008],[.57,.009,.020,.012],[.72,.008,.017,.022],[.93,.015,.021,.013],[1,.049,0,.019]],[[0,.073,0,.017],[.051,.025,.016,.028],[.15,.008,.018,.019],[.24,.004,.013,.014],[.39,.012,.027,.016],[.54,.006,.020,.012],[.74,.013,.024,.021],[.93,.004,.014,.014],[1,.052,0,.020]]];
 const treadEdges=i=>{const a=stations[i],b=stations[i+1],L=left[i],R=right[i],lip=[.024,.036,.019,.031,.024,.029,.023][i],fr=nearEdges[i]||[[0,.075,0,.70*lip],[.066/(R-L),0,lip,.70*lip],[1-.048/(R-L),0,lip,.70*lip],[1,.043,0,.70*lip]],rm=fr.map(([t,bk,bv,dp])=>[L+t*(R-L),-a-bk,bv,dp]),end=i<stations.length-2?b+.09:b;rm.push([right[i+1],-end,0,.015],[left[i+1],-end,0,.015]);return rm;};
 const ends=stations.slice(1).flatMap((_,i)=>treadEdges(i).flatMap(([x,z,bv])=>[point(-z,x),point(-z+bv,x)])),xs=ends.map(p=>p[0]),zs=ends.map(p=>p[1]),stepBounds=Object.freeze([Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]);
 function stairMesh(){
  const g=new G.Geometry(),treads=steps(),uv=[0,1,2].map(t=>Array(3).fill([-11,t])),tri=(a,b,c,t)=>g.tri(a,b,c,uv[t]),strip=(a,b,c,d,t)=>{tri(a,b,c,t);tri(a,c,d,t);};
  for(const [i,st] of treads.entries()){
   const rim=treadEdges(i),bk=rim.length-2,h=st.height,top=[],ed=[],wst=[],bs=[],lo=[];
   for(const [j,[x,z,bv,dp]] of rim.entries()){const y=h+.018*x,bed=i?treads[i-1].height+.018*x:Y.Landscape42.elevation(...point(-z,x)),ch=i===2&&j<bk?Math.max(0,1-Math.abs((x+.55)/.145)):0,sh=.045*ch,d2=.048*ch;top.push([x,y,z-bv]);ed.push([x,y-dp,z]);wst.push([x,bed+.004+.057*ch,z]);bs.push([x+sh,bed+.001+.24*d2,z-d2]);lo.push([x+sh,Y.Landscape42.elevation(...point(-z,x))-.12,z-d2]);}
   const x=(left[i]+right[i])/2,mid=[x,h+.018*x,-(st.start+st.end)/2];
   for(let j=0;j<rim.length;j++){const k=(j+1)%rim.length;tri(mid,top[j],top[k],0);if(j===bk&&i<treads.length-1)continue;strip(ed[j],ed[k],top[k],top[j],0);if(i===2&&(bs[j][2]<ed[j][2]||bs[k][2]<ed[k][2])){strip(wst[j],wst[k],ed[k],ed[j],1);strip(bs[j],bs[k],wst[k],wst[j],1);strip(lo[j],lo[k],bs[k],bs[j],j<bk?2:1);}else strip(lo[j],lo[k],ed[k],ed[j],1);}
  }
  const chip=(pl,pk)=>{const bs=treads[1].height,hd=[pk[0],bs+.018*pk[0]+pk[2],-pk[1]],ed=pl.map(([x,st,rs])=>[x,bs+.018*x+rs,-st]);for(let j=0;j<ed.length;j++){const a=ed[j],b=ed[(j+1)%ed.length];tri(hd,a,b,1);strip([a[0],bs+.018*a[0]-.006,a[2]],[b[0],bs+.018*b[0]-.006,b[2]],b,a,1);}};
  chip([[-.480,1.509,.006],[-.452,1.473,.017],[-.375,1.450,.031],[-.244,1.457,.026],[-.187,1.474,.018],[-.079,1.466,.025],[.014,1.487,.016],[.037,1.523,.012],[-.289,1.538,.040],[-.442,1.538,.029]],[-.372,1.509,.054]);
  chip([[-.51,1.495,.002],[-.47,1.481,.005],[-.437,1.494,.003],[-.456,1.522,.011],[-.50,1.516,.006]],[-.478,1.504,.023]);
  return g;
 }
 Y.HonghuMarker={footprint,point,steps,stepBounds,emit(engine){const gr=Y.Landscape42.elevation(...stoneOrigin)+.05,body=M.transform([stoneOrigin[0],gr,stoneOrigin[1]],[1,1,1],yaw);engine.add('honghu-marker-stone',stone(),body,'#909184',[10,pick,0,0]);engine.add('honghu-marker-inscription',inscription(),body,'#ae6b68',[10,pick,0,0]);engine.add('honghu-south-stone-treads',stairMesh(),M.transform([foot[0],0,foot[1]],[1,1,1],yaw),'#a6a297',[10,pick,0,0]);}};
}
{
 const hillKey='xiaojing42-hill-pond-ground-cut-3',marker=Y.HonghuMarker,origin=marker.point(0),up=marker.point(1),side=marker.point(0,1);
 const ux=up[0]-origin[0],uz=up[1]-origin[1],rx=side[0]-origin[0],rz=side[1]-origin[1],local=(x,z)=>{const dx=x-origin[0],dz=z-origin[1];return[dx*ux+dz*uz,dx*rx+dz*rz];};
 function sampler(vs,idx){
  if(Y.PavilionNorthTerrace){vs=new Float32Array(vs);const fx=Y.PavilionNorthTerrace.prepareRoadSupport(vs,idx);for(let i=0;i<vs.length;i+=8){const x=vs[i],z=vs[i+2];if(!fx(x,z))vs[i+1]+=Y.PavilionNorthTerrace.cut(x,z);}}
  const cells=new Map(),cnt=idx?.length??vs.length/8;
  for(let i=0;i<cnt;i+=3){
   const a=8*(idx?.[i]??i),b=8*(idx?.[i+1]??i+1),c=8*(idx?.[i+2]??i+2),x=vs[a],z=vs[a+2],bx=vs[b]-x,bz=vs[b+2]-z,cx=vs[c]-x,cz=vs[c+2]-z,box=[x+Math.min(0,bx,cx),z+Math.min(0,bz,cz),x+Math.max(0,bx,cx),z+Math.max(0,bz,cz)];
   if(box[2]<-305||box[0]>-287||box[3]<-348||box[1]>-311)continue;const det=bx*cz-bz*cx;if(Math.abs(det)<=1e-10)continue;
   const f={x,z,y:vs[a+1],bx,bz,cx,cz,by:vs[b+1]-vs[a+1],cy:vs[c+1]-vs[a+1],det,box};
   for(let ix=Math.floor(box[0]-1e-7);ix<=Math.floor(box[2]+1e-7);ix++)for(let iz=Math.floor(box[1]-1e-7);iz<=Math.floor(box[3]+1e-7);iz++){const k=ix+65536*iz;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(f);}
  }
  return (x,z)=>{let top=null;for(const f of cells.get(Math.floor(x)+65536*Math.floor(z))||[]){if(x<f.box[0]-1e-7||z<f.box[1]-1e-7||x>f.box[2]+1e-7||z>f.box[3]+1e-7)continue;const dx=x-f.x,dz=z-f.z,u=(dx*f.cz-dz*f.cx)/f.det,v=(dz*f.bx-dx*f.bz)/f.det;if(u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7){const y=f.y+u*f.by+v*f.cy;if(top===null||y>top)top=y;}}return top;};
 }
 const cover=(x,z)=>{const [t,r]=local(x,z),patch=(at,rt,l,w)=>{const a=(t-at)/l,b=(r-rt)/w,k=Math.max(0,Math.min(1,(1-a*a-b*b)*1.85));return k*k*(3-2*k);};return Math.max(patch(1,-1.50,2.65,1.50),.74*patch(2.03,1.04,1.65,.77));};
 Y.HonghuFloor={hillKey,sampler,local,cover,emit(engine,clusters,broad,floor){
  const pt=marker.point,plants=[[-.47,-1.99,.43,.24],[.38,-2.16,.49,.38],[1.32,-1.85,.56,.54],[2.04,-1.62,.49,.48],[2.47,-1.97,.59,.66],[2.65,1.31,.49,.48],[3.24,1.47,.59,.62]];
  plants.forEach(([t,r,w,h],i)=>{const [x,z]=pt(t,r),y=floor(x,z);if(y===null)return;const v=i%3,g=clusters[v],m=M.transform([x,y-.018,z],[w,h,w],i*2.4);engine.add('site-island-shore-twigs-'+v,g.wood,m,'#675842',[6,390,0,0]);engine.add('site-island-shore-leaves-'+v,g.leaves,m,'#758341',[45,390,0,0],[2,-2,1,1]);if(broad&&i%2===0)engine.add('langrun-shoulder-broad-leaves',broad,m,'#698141',[45,390,0,0],[2,-2,1,1]);});
  const fall={...clusters[0].litter,plantSeasons:4},rng=M.rng(3901116);
  for(let i=0;i<34;i++){
   const rt=i%5===4,t=rt?1.18+rng()*2.2:-.81+rng()*3.3,r=rt?.99+rng()*.49:-1.05-rng()*1.28,[x,z]=pt(t,r);if(cover(x,z)<.20)continue;
   const y=floor(x,z),h=.17,smp=[floor(x+h,z),floor(x-h,z),floor(x,z+h),floor(x,z-h)];if(y===null||smp.includes(null))continue;
   const sz=.50+rng()*.34,m=M.transform([x,y+.004,z],[sz,1,sz],rng()*TAU),dx=(smp[0]-smp[1])/(2*h),dz=(smp[2]-smp[3])/(2*h);
   m[1]=dx*m[0]+dz*m[2];m[9]=dx*m[8]+dz*m[10];const v=Math.floor(i/3)%3,ss=i%3!==0;
   engine.add(ss?'honghu-autumn-leaf-fall':'site-island-litter-'+v,ss?fall:clusters[v].litter,m,'#8a7553',[3,390,0,0],[0,-8,1,1]);
  }
 }};
}
{
 const owner=337,railKey='honghu-west-frontage-bars',postKey='honghu-west-frontage-posts',pavingKey='site-walk-honghu-frontage-edge',top=.54,foot=.12;
 const edge=[[-292.128632,-366.901428],[-291.922089,-371.056030],[-291.910553,-377.141815],[-292.621429,-382.373871],[-293.881897,-386.635254],[-293.839783,-387.063141],[-295.673218,-388.377716],[-297.343567,-389.262756],[-298.106812,-389.315399],[-297.751007,-397.821594],[-297.255890,-398.446899],[-297.208832,-402.791168]];
 const edgeX=z=>{const i=edge.findIndex((p,j)=>j>0&&p[1]<=z),a=edge[i-1],b=edge[i];return a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]);};
 const retEdge=[[-383.55,0],[-384.60,.34],[-386.20,.39],[edge[4][1],.25],[edge[5][1],.14],[-387.62,0]].map(([z,w])=>({x:edgeX(z),z,width:w}));
 const outline=[...edge.slice(0,4),...retEdge.map(p=>[p.x+p.width,p.z]),...edge.slice(6)],dir=(a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);return[dx/l,dz/l];};
 const axis=outline.map((p,i)=>{const a=i?dir(outline[i-1],p):dir(p,outline[1]),b=i+1<outline.length?dir(p,outline[i+1]):a,ins=.095/(1+a[0]*b[0]+a[1]*b[1]);return[p[0]+(a[1]+b[1])*ins,p[1]-(a[0]+b[0])*ins];});
 Y.HonghuWestRail={
  emit(engine){
   const tr=engine.terrain||Y.CampusTerrain,cube=G.box(),bars=new G.Geometry(),pav=new G.Geometry();
   for(const [bs,h,d] of [[.16,.072,.085],[top-.083,.083,.104]])for(let i=0;i<cube.v.length;i+=8)bars.v.push(cube.v[i],bs+(.5+cube.v[i+1])*h,d*cube.v[i+2],...cube.v.slice(i+3,i+8));
   const vx=(p,y,out)=>[p.x+(out?p.width:0),y,p.z];
   for(let i=1;i<retEdge.length;i++){const a=retEdge[i-1],b=retEdge[i],l=vx(a,foot,false),r=vx(a,foot,true),nl=vx(b,foot,false),nr=vx(b,foot,true);if(a.width>0)pav.tri(l,r,nl);if(b.width>0)pav.tri(r,nr,nl);pav.quad(r,vx(a,-.05,true),vx(b,-.05,true),nr);}
   engine.add(pavingKey,pav,M.identity(),'#cbc7b7',[7,0,0,0]);
   const tint='#98968b',meta=[38,owner,0,0],lv=p=>foot+(tr?.height(...p)||0),loc=p=>lv(p)-(tr?.objectHeight(owner,...p)||0),post=(p,yw)=>engine.add(postKey,cube,M.transform([p[0],loc(p)-.055+(top+.078)/2,p[1]],[.12,top+.078,.12],yw),tint,meta);
   for(let i=1;i<axis.length;i++){
    const a=axis[i-1],b=axis[i],dx=b[0]-a[0],dz=b[1]-a[1],cnt=Math.ceil(Math.hypot(dx,dz)/1.57),yw=Math.atan2(-dz,dx);let p=a;
    for(let j=1;j<=cnt;j++){const q=[a[0]+dx*j/cnt,a[1]+dz*j/cnt],mid=[(p[0]+q[0])/2,(p[1]+q[1])/2];post(p,yw);const sp=M.transform([mid[0],(lv(p)+lv(q))/2-(tr?.objectHeight(owner,...mid)||0),mid[1]],[Math.hypot(q[0]-p[0],q[1]-p[1]),1,1],yw);sp[1]=lv(q)-lv(p);engine.add(railKey,bars,sp,tint,meta);p=q;}
    if(i===axis.length-1)post(b,yw);
   }
  },
  collect(key,geom,rows,ctx,court,wall){if(key!==railKey)return;for(let i=0;i<rows.length;i+=28){const m=rows.subarray(i,i+16),at=(x,y,z)=>ctx.M.apply(m,[x,y,z,1]).slice(0,3);for(const z of [-.052,.052]){const a=at(-.5,0,z),b=at(.5,0,z),c=at(.5,top,z),d=at(-.5,top,z);wall(owner,[a,b,c]);wall(owner,[a,c,d]);}}}
 };
}
{
 const roots=[[-298.152,-314.210],[-297.559,-316.206]],stems=[
  [[-0.008,0,0.001,0.0185],[-0.016,0.339,-0.009,0.0144],[-0.042,0.617,-0.061,0.0124],[-0.069,0.881,-0.111,0.0103],[-0.101,1.238,-0.201,0.0103],[-0.016,1.495,-0.301,0.0103],[0.084,1.788,-0.42,0.0103],[0.213,2.116,-0.487,0.0103]],
  [[0.012,0.006,-0.03,0.0144],[0.11,0.394,-0.09,0.0124],[0.226,0.892,-0.139,0.0103],[0.306,1.056,-0.198,0.0103],[0.317,1.256,-0.262,0.0103],[0.323,1.575,-0.348,0.0124],[0.345,1.916,-0.44,0.0082],[0.349,2.113,-0.512,0.0082]],
  [[0.026,-0.005,0.028,0.0124],[0.094,0.318,-0.015,0.0103],[0.155,0.64,-0.053,0.0082],[0.19,0.886,-0.108,0.0082],[0.2,1.067,-0.129,0.0062],[0.237,1.203,-0.215,0.0062],[0.28,1.408,-0.278,0.0062]],
  [[0,0,0,0.063],[0.03,0.321,-0.061,0.057],[0.029,0.693,-0.139,0.051],[-0.011,0.907,-0.213,0.042],[-0.059,1.125,-0.274,0.039],[-0.091,1.363,-0.32,0.036],[-0.079,1.546,-0.321,0.033],[-0.039,1.838,-0.402,0.03]],
  [[-0.056,0.038,-0.105,0.036],[-0.107,0.422,-0.149,0.03],[-0.136,0.755,-0.164,0.027],[-0.181,1.014,-0.209,0.024],[-0.234,1.28,-0.274,0.024],[-0.236,1.549,-0.3,0.021],[-0.255,1.832,-0.313,0.021]]
 ];
 const groups=[0,0,0,1,1],counts=[8,8,7,12,10],pick=390,centre=[(roots[0][0]+roots[1][0])/2,(roots[0][1]+roots[1][1])/2];
 const hull=pts=>{const tn=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]),asc=pts.sort((p,q)=>p[0]-q[0]||p[1]-q[1]),ch=sq=>{const rg=[];for(const p of sq){while(rg.length>1&&tn(rg.at(-2),rg.at(-1),p)<=0)rg.pop();rg.push(p);}return rg.slice(0,-1);},rg=ch(asc).concat(ch(asc.slice().reverse()));return rg.concat([rg[0]]);};
 const basalRing=i=>{const [x,,z,r]=stems[i][0],[rx,rz]=roots[groups[i]];return Array.from({length:counts[i]},(_,k)=>{const a=k*TAU/counts[i];return[rx+x+r*Math.cos(a),rz+z+r*Math.sin(a)];});};
 Y.HonghuWoodland={
  footprints:()=>roots.map((_,grp)=>({type:'Polygon',coordinates:[hull(stems.flatMap((_,i)=>groups[i]===grp?basalRing(i):[]))]})),
  emit(engine,localFloor){
   const wood=new G.Geometry(),retained=new G.Geometry(),flush=new G.Geometry();wood.plantSeasons=15;retained.plantSeasons=7;flush.plantSeasons=3;
   const rng=M.rng(3901116),ax=[1,0,0];
   const curvedLeader=(pts,rad)=>{const cv=[],wd=[];for(let i=0;i<pts.length-1;i++){const p=pts[i],q=pts[i+1],v=M.mul(M.sub(q,pts[Math.max(0,i-1)]),.42),w=M.mul(M.sub(pts[Math.min(pts.length-1,i+2)],p),.42);for(const t of [0,.333333,.666667]){const h=t*t*(3-2*t);cv.push(p.map((x,j)=>(1-h)*x+h*q[j]+t*(1-t)*((1-t)*v[j]-t*w[j])));wd.push(rad[i]+(rad[i+1]-rad[i])*t);}}cv.push(pts.at(-1));wd.push(rad.at(-1));return[cv,wd];};
   const tube=(pts,rad,sides,basal)=>{const rgs=pts.map((p,i)=>{const tg=M.norm(M.sub(pts[Math.min(pts.length-1,i+1)],pts[Math.max(0,i-1)])),rf=Math.abs(tg[0])>.88?[0,0,1]:ax,u=M.norm(M.sub(rf,M.mul(tg,M.dot(rf,tg)))),v=M.cross(u,tg);return Array.from({length:sides},(_,k)=>{const ag=k*TAU/sides,nm=M.add(M.mul(u,Math.cos(ag)),M.mul(v,Math.sin(ag))),q=M.add(p,M.mul(nm,rad[i]));if(i===0&&basal){const [x,z]=basal[k],fl=localFloor(x,z);if(!Number.isFinite(fl))throw Error('Missing pavilion soil on a stem contact ring');q[0]=x-centre[0];q[2]=z-centre[1];q[1]=fl-.010;}return{q,normal:nm};});});for(let i=1;i<rgs.length;i++){const lo=rgs[i-1],hi=rgs[i];for(let k=0;k<sides;k++){const j=(k+1)%sides,A=lo[k],B=hi[k],C=hi[j],D=lo[j];wood.tri(A.q,B.q,C.q,undefined,[A.normal,B.normal,C.normal]);wood.tri(A.q,C.q,D.q,undefined,[A.normal,C.normal,D.normal]);}}};
   const blade=(msh,p,vec,sp,tw)=>{const u=M.norm(vec),rt=M.norm(M.cross(u,[Math.sin(tw),1,Math.cos(tw)])),q=(t,w,y)=>M.add(M.add(p,M.mul(u,t)),M.add(M.mul(rt,w),[0,y,0])),lf=q(sp*.38,sp*.30,0),rs=q(sp*.38,-sp*.30,0),rg=q(sp*.48,0,sp*.045),tp=q(sp,0,-sp*.085);msh.tri(p,lf,rg);msh.tri(p,rg,rs);msh.tri(lf,tp,rg);msh.tri(rg,tp,rs);};
   const twig=(p,v,th,lv)=>{const en=M.add(p,v),el=M.lerp(p,en,.48);el[1]+=Math.hypot(...v)*.09;tube([p,el,en],[th,th*.60,.00065],5);if(!lv)return;const az=Math.atan2(v[2],v[0]);for(let j=1;j<=6;j++){const fr=M.lerp(el,en,j/7),yw=az+(j%2?1:-1)*(.53+.5*rng());blade(j%3===1?retained:flush,fr,[Math.cos(yw),.05+.41*rng(),Math.sin(yw)],.044+.047*rng(),yw+.65);}};
   const bough=(p,az,rc,rs,rd,fk)=>{const en=[p[0]+Math.cos(az)*rc,p[1]+rs,p[2]+Math.sin(az)*rc],el=M.lerp(p,en,.46);el[1]-=.12*rs;tube([p,el,en],[rd,rd*.58,.0014],7);for(let k=0;k<fk;k++){const f=(k+1)/(fk+1),sd=az+(k%2?1:-1)*(.50+.48*rng()),ln=rc*(.21+.35*rng()),vy=rs*(.12+.26*rng());twig(M.lerp(el,en,f),[Math.cos(sd)*ln,vy,Math.sin(sd)*ln],Math.min(.006,rd*.30),true);}};
   for(const [i,line] of stems.entries()){
    const grp=groups[i],[x,z]=roots[grp],base=localFloor(x,z);if(!Number.isFinite(base))throw Error('Missing rendered pavilion soil at observed tree root');
    const pts=line.map(([u,h,v])=>[x-centre[0]+u,base+h,z-centre[1]+v]),rad=line.map(v=>v[3]),last=pts.at(-1),rise=[1.55,1.40,1.18,3.42,2.58][i],axis=[[-.32,-.22],[.36,.13],[-.28,.32],[.54,-.42],[-.76,-.24]][i];
    for(const t of [.34,.71,1]){pts.push([last[0]+axis[0]*t**1.3,last[1]+rise*t,last[2]+axis[1]*t]);rad.push(line.at(-1)[3]*(1-.94*t));}
    const [cv,wd]=curvedLeader(pts,rad);tube(cv,wd,counts[i],basalRing(i));
    const junc=y=>{const j=cv.findIndex(p=>p[1]>=y);if(j<=0)return j===0?cv[0]:cv.at(-1);const lo=cv[j-1],hi=cv[j];return M.lerp(lo,hi,(y-lo[1])/(hi[1]-lo[1]));};
    const low=pts[Math.floor(line.length*.56)],high=pts[line.length-1],lAz=[2.74,2.22,-2.48,-.33,2.93][i];
    twig(low,[Math.cos(lAz)*.30,.41,Math.sin(lAz)*.30],grp?.005:.003,true);
    bough(junc(low[1]+(high[1]-low[1])*.72),lAz+.24,grp?.71:.39,grp?.74:.52,grp?.013:.006,3);
    for(let j=0;j<(grp?8:5);j++){const t=(j+.35)/(grp?8:5),p=junc(high[1]+(pts.at(-1)[1]-high[1])*t),ag=lAz+j*2.39996,rc=(grp?.99:.51)*(1-.54*t)*(.8+.37*rng());bough(p,ag,rc,(grp?1.06:.59)*(1-.52*t),(.009+.007*grp)*(1-.64*t),grp?5:4);}
   }
   const m=M.transform([centre[0],0,centre[1]]);engine.add('honghu-woodland-stems',wood,m,'#61594b',[6,pick,0,0]);engine.add('honghu-woodland-leaf-tips',retained,m,'#73824c',[45,pick,0,0],[0,-2,1,1]);engine.add('honghu-woodland-leaf-flush',flush,m,'#637d47',[45,pick,0,0],[0,-2,1,1]);
  }
 };
}

// 17. HumanitiesCourt, HaiyantangDisplay, JianEastGround, LiushuiSouthGround, MengWestEntrance, LaoziWestGate
{
 const centre=[138.19588,-366.93304],len=Math.hypot(.043234,.317066),dx=.043234/len,dz=.317066/len,point=(u,d)=>[centre[0]+u*dz+d*dx,centre[1]-u*dx+d*dz];
 const secs=[[.64,-4.30,4.30],[9.15,-5.45,3.20],[16.40,-5.82,2.84],[28.00,-6.10,2.68],[37.60,-6.20,2.70],[40.30,-4.55,1.08],[42.00,-3.89,-1.88]],faces=[],quad=(a,b,c,d,rim=false)=>faces.push({ring:[a,b,c,d],rim}),curb=.22;
 const span=(ft,bk,le=true,re=true)=>{const [a,l,r]=ft,[b,ll,rr]=bk,m=[l,l+curb,r-curb,r],e=[ll,ll+curb,rr-curb,rr];for(let i=0;i<3;i++)quad([m[i],a],[m[i+1],a],[e[i+1],b],[e[i],b],i===0&&le||i===2&&re);};
 for(const [l,r] of [[-4.30,-2.75],[2.75,4.30]])quad([l,.16],[r,.16],[r,.64],[l,.64]);
 const juncs=[{d:9.45,right:true},{d:16.28,right:false}];
 for(let i=1;i<secs.length;i++){const a=secs[i-1],b=secs[i],sts=[a[0],b[0]];for(const j of juncs)for(const d of [j.d-1.14,j.d+1.14])if(d>a[0]&&d<b[0])sts.push(d);sts.sort((u,v)=>u-v);const at=d=>[d,...[1,2].map(k=>a[k]+(b[k]-a[k])*(d-a[0])/(b[0]-a[0]))];for(let j=1;j<sts.length;j++){const mid=(sts[j-1]+sts[j])/2;span(at(sts[j-1]),at(sts[j]),!juncs.some(g=>!g.right&&Math.abs(mid-g.d)<1.14),!juncs.some(g=>g.right&&Math.abs(mid-g.d)<1.14));}}
 const xy=p=>point(p[0],p[1]),rings=faces.map(f=>f.ring.map(xy)),outer=secs.slice(1).map(([d,l,r],i)=>{const [a,la,ra]=secs[i];return[[la,a],[ra,a],[r,d],[l,d]].map(xy);});
 const cutPolygons=[rings[0],rings[1],...outer],all=cutPolygons.flat(),xs=all.map(p=>p[0]),zs=all.map(p=>p[1]),bounds=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
 Y.HumanitiesCourt={point,cutPolygons,bounds,fit(src,excavate){
  const tr=excavate(src,{bounds,cutPolygons}),res=new Float32Array(tr.length+faces.length*48);res.set(tr);let off=tr.length;
  for(const {ring,rim} of faces)for(const i of [0,2,1,0,3,2]){const [u,d]=ring[i],[x,z]=point(u,d),uv=rim?[d*.78,u*.25]:[u*.80,d*.85];res.set([x,.12,z,0,1,0,uv[0],4096+uv[1]],off);off+=8;}
  return res;
 }};
}
{
 const id=1121,pieces=[{name:'east',x:-451.10,z:-79.55644,yaw:(68.161+180)*Math.PI/180,length:2.90,width:.86,height:.70},{name:'west',x:-457.10,z:-78.81972,yaw:89.324*Math.PI/180,length:3.02,width:.78,height:.64}];
 const map=(p,u,v)=>{const c=Math.cos(p.yaw),s=Math.sin(p.yaw);return[p.x+c*u+s*v,p.z-s*u+c*v];};
 const support=(p,ter)=>{const rn=p.length/2+.145,hf=p.width/2+.097,lvs=[];for(const u of [-rn,0,rn])for(const v of [-hf,0,hf])lvs.push(ter(...map(p,u,v)));return{top:Math.max(...lvs)+.02+.073,bottom:Math.min(...lvs)+.02-.04};};
 const section=p=>{const r=.15,hf=p.width/2+.075,bt=.028,tp=p.height+.26,sd=tp-r,out=[[-hf,bt],[-hf,sd]];for(let j=1;j<=4;j++){const a=j*Math.PI/8;out.push([-hf+r*(1-Math.cos(a)),sd+r*Math.sin(a)]);}out.push([hf-r,tp]);for(let j=1;j<=4;j++){const a=j*Math.PI/8;out.push([hf-r+r*Math.sin(a),sd+r*Math.cos(a)]);}out.push([hf,bt]);return out;};
 const fanRings=['xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx','xxxwwvvvvvvvvwwwxxxxxxxxxxxxxxxxxxxx','wzxutrvussrrvvutxxwwwxwwvuyywvvwxwvu','yvtrouspolptqppwvuusywutqwxutrsyvurw','srplrolkhnnkjmrpprpxurqnusppoovrqouu','onkojhgehfeehiijllsoonkolllljpmmmpoo','kihc86431001137bfkkjihggfffgggghhijj'];
 Y.HaiyantangDisplay={pieces,section,support,
  place(key,rows,i,terrain){
   const p=pieces[rows[i+12]>-454?0:1],seat=support(p,terrain);
   if(key==='box'&&Math.abs(Math.hypot(rows[i],rows[i+2])-.10)<.0001&&Math.abs(rows[i+5]-p.height*.14)<.0001){
    const dx=rows[i+12]-p.x,dz=rows[i+14]-p.z,sd=Math.sign(dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw)),hf=p.length/2+.145,[x,z]=map(p,sd*hf/2,0);
    rows.set(M.transform([x,(seat.bottom-seat.top)/2,z],[hf,seat.top-seat.bottom,p.width+.194],p.yaw),i);rows.set(M.color('#aaa8a1'),i+16);
   }
   return seat.top;
  },
  emit(engine){
   const rod=(g,a,b,r)=>{const dl=M.norm(M.sub(b,a)),x=M.norm(M.cross(dl,Math.abs(dl[0])<.9?[1,0,0]:[0,1,0])),z=M.cross(x,dl),rg=(p,k)=>{const t=k*Math.PI/3;return M.add(p,M.add(M.mul(x,r*Math.cos(t)),M.mul(z,r*Math.sin(t))));};for(let i=0;i<6;i++)g.quad(rg(a,i),rg(a,i+1),rg(b,i+1),rg(b,i));};
   for(const p of pieces){
    const cr=section(p),gf=new G.Geometry(),m=M.transform([p.x,0,p.z],[1,1,1],p.yaw),end=p.length/2+.123,at=(u,[z,y])=>[u,y,z];
    for(const [pt,sc] of [['outer',cr.slice(0,2)],['roof',cr.slice(1,-1)],['inner',cr.slice(-2)]]){const pan=new G.Geometry();for(let j=1;j<sc.length;j++)pan.quad(at(-end,sc[j-1]),at(-end,sc[j]),at(end,sc[j]),at(end,sc[j-1]));engine.add('haiyantang-display-'+p.name+'-glass-'+pt,pan,m,'#b8c5c1',[44,id,0,0]);}
    for(const u of [-end,end])for(let j=1;j<cr.length;j++)rod(gf,at(u,cr[j-1]),at(u,cr[j]),.014);
    for(const j of [0,cr.length-1])rod(gf,at(-end,cr[j]),at(end,cr[j]),.010);
    engine.add('haiyantang-display-'+p.name+'-frame',gf,m,'#5c5e56',[9,id,0,0]);
    const g=new G.Geometry(),e2=p.name==='east'?1:-1;
    for(const sd of [-1,1]){const pt=(r,a)=>{const ag=TAU*a/36,ou=r===fanRings.length,rd=r<0?0:ou?1:(r+.25)/fanRings.length,lv=ou?0:parseInt(fanRings[Math.max(r,0)][a%36],36)/35;return[e2*(p.length/2-.0015+.048*lv),p.height*.29+p.width*.097*rd*Math.sin(ag),sd*p.width*(.337+.097*rd*Math.cos(ag))];},fc=(a,b,c)=>{if(e2*sd>0)g.tri(a,c,b);else g.tri(a,b,c);};for(let a=0;a<36;a++){fc(pt(-1,a),pt(0,a),pt(0,a+1));for(let r=0;r<fanRings.length;r++){const inn=pt(r,a),ou=pt(r+1,a),nx=pt(r+1,a+1);fc(inn,ou,nx);fc(inn,nx,pt(r,a+1));}}}
    engine.add('haiyantang-display-'+p.name+'-leaf-ends',g,m,'#b9b5a8',[10,id,0,0]);
   }
  },
  wall:k=>k.startsWith('haiyantang-display-')&&/-glass-(?:inner|outer)$/.test(k)||/^haiyantang1121-(?:east|west)-311-root315$/.test(k)
 };
}
{
 const reg={pickId:200,sourceX:26,sourceZ:9},root=new Float32Array([.618220865726471,0,-.06157808005809784,0,0,1.006847620010376,0,0,.03371134027838707,0,.3384492099285126,0,-52.88318634033203,0,-279.1607666015625,1]);
 const angle=.09927785542711298,normal=[Math.sin(angle),Math.cos(angle)],door=M.apply(root,[reg.sourceX,0,reg.sourceZ,1]),mainKey='jian238-approach-main',lowKey='jian238-approach-low';
 const mainPath=()=>{const S=Y.JianStair238.fit,foot=[door[0]+normal[0]*(S.landing+S.run),door[2]+normal[1]*(S.landing+S.run)],road=Y.CAMPUS.features.find(f=>f.properties.id==='way/240832225'),pts=road.geometry.coordinates;let near=null;for(let i=1;i<pts.length;i++){const a=pts[i-1],z=pts[i],v=[z[0]-a[0],z[1]-a[1]],t=Math.max(0,Math.min(1,((foot[0]-a[0])*v[0]+(foot[1]-a[1])*v[1])/(v[0]*v[0]+v[1]*v[1]))),q=[a[0]+t*v[0],a[1]+t*v[1]],dist=Math.hypot(q[0]-foot[0],q[1]-foot[1]);if(!near||dist<near.dist)near={q,dist,segment:i-1};}const unit=near.q.map((v,i)=>(foot[i]-v)/near.dist),end=near.q.map((v,i)=>v+unit[i]*road.properties.width/2);return{points:[foot,[(foot[0]+end[0])/2+.5,(foot[1]+end[1])/2],end],road,segment:near.segment};};
 const edges=v=>{const at=i=>[v[i],v[i+2]];return[[at(0),at(40)],[at(8),at(16)],[at(56),at(64)]];},lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 Y.JianEastGround={handles:k=>k===mainKey||k===lowKey,
  fitted(key,g){
   const {points,road,segment}=mainPath(),foot=points[0],main=edges(G.ribbon(points,1.65).v);
   main[0]=[-.825,.825].map(u=>[foot[0]+u*normal[1]+.004*normal[0],foot[1]-u*normal[0]+.004*normal[1]]);
   const [inner,bend,outer]=main,interp=(a,b,d)=>a.map((p,i)=>lerp(p,b[i],d/Math.hypot(b[i][0]-p[0],b[i][1]-p[1]))),join=interp(inner,bend,1.60);let secs;
   if(key===mainKey){const v=G.ribbon(road.geometry.coordinates,road.properties.width).v,i=segment*48,pt=j=>[v[i+j],v[i+j+2]],a=pt(0),b=pt(8),cr=(a,b)=>a[0]*b[1]-a[1]*b[0],sb=(a,b)=>a.map((n,i)=>n-b[i]);for(let k=0;k<2;k++){const ax=sb(outer[k],bend[k]),ed=sb(b,a);outer[k]=lerp(bend[k],outer[k],cr(sb(a,bend[k]),ed)/cr(ax,ed));}secs=[inner,join,interp(inner,bend,6),bend,outer];}
   else{secs=edges(g.v);secs[2]=[join[0],inner[0]];}
   const msh=new G.Geometry(),pt=(p,y)=>[p[0],y,p[1]];for(let i=1;i<secs.length;i++){const [a,d]=secs[i-1],[b,c]=secs[i],rg=[a,b,c,d];msh.quad(...rg.map(p=>pt(p,.12)));msh.quad(...rg.slice().reverse().map(p=>pt(p,0)));for(const [p,q] of [[a,b],[c,d],...(i===1?[[d,a]]:[]),...(i===secs.length-1?[[b,c]]:[])])msh.quad(pt(q,.12),pt(p,.12),pt(p,0),pt(q,0));}
   return {v:Float32Array.from(msh.v),weight:(x,z)=>key===lowKey?0:Math.max(0,Math.min(1,((x-foot[0])*normal[0]+(z-foot[1])*normal[1]-1.60)/4.40))};
  },
  walkArea(){const S=Y.JianStair238.fit,pt=(u,d)=>[door[0]+u*normal[1]+d*normal[0],door[2]-u*normal[0]+d*normal[1]],ac=S.width/2-.001,toe=S.landing+S.run+.003,rg=[pt(-ac,0),pt(ac,0),pt(ac,toe),pt(-ac,toe)];return{pickId:200,ring:[...rg,rg[0]]};},
  collect(key,geom,rows,Y,court,wall,paving){
   const path=key===mainKey||key===lowKey,box=key==='box',rail=key==='cyl8_1',thresh=key==='v30-jian238-door-threshold',bar=key.startsWith('jian238-stair-cheek-')||/^v30-jian238-(?:door-reveal|door-lintel|low-red-leaf|unverified-upper-recess)$/.test(key);
   if(!path&&!box&&!rail&&!thresh&&!bar)return;
   for(let i=0;i<rows.length;i+=28){
    if(rows[i+21]!==reg.pickId)continue;const m=rows.subarray(i,i+16),fit=Y.JianStair238.fit;
    if(rail&&rows[i+20]!==29)continue;
    if(box){const w=Math.hypot(m[0],m[2]),d=Math.hypot(m[8],m[10]),td=Math.abs(d-fit.run/fit.steps-.008)<.001&&Math.abs(m[5]-.18)<.001,ld=Math.abs(d-fit.landing)<.001&&Math.abs(m[5]-.24)<.001;if(rows[i+20]!==10||Math.abs(w-fit.width)>.001||!td&&!ld)continue;}
    if(thresh&&m[13]<Y.CampusTerrain.objectHeight(200,m[12],m[14])+fit.rise)continue;
    const v=geom().v;for(let j=0;j<v.length;j+=24){const tri=[0,8,16].map(k=>M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));if(bar||rail){wall(200,tri);continue;}const n=M.cross(M.sub(tri[1],tri[0]),M.sub(tri[2],tri[0]));if(n[1]>.8*Math.hypot(...n)){if(path)paving(tri);else court(200,tri);}else if(box&&Math.abs(n[1])<.05*Math.hypot(...n))wall(200,tri);}
   }
  }
 };
}
{
 const approach=()=>{const r=Y.CAMPUS?.features.find(f=>f.properties.id==='way/1111656405');return Y.Building004?.southApproach(r);};
 const southPoint=(u,n)=>{const {walk}=approach(),a=walk[0],b=walk[3],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),al=u-Y.Building004.southCoord(a)[0];return[a[0]+(al*dx-n*dz)/l,a[1]+(al*dz+n*dx)/l];};
 const fk='004-south-forecourt',ak='004-south-entry-approach';
 Y.LiushuiSouthGround={forecourtKey:fk,approachKey:ak,handles:k=>k===fk||k===ak,get porch(){return{pickId:7,ring:[[4,0],[4,-3.65],[21,-3.65],[21,0],[18.3,0],[18.3,.6],[15.9,.6],[15.9,0],[4,0]].map(([u,d])=>southPoint(u,d))};},
  southBedding(){const lo=approach();if(!lo)return null;const cp=[lo.outline.slice(0,-1),lo.walk.slice()].map(rg=>rg.reduce((a,p,i)=>{const q=rg[(i+1)%rg.length];return a+p[0]*q[1]-q[0]*p[1];},0)>0?rg:rg.reverse()),ps=cp.flat(),xs=ps.map(p=>p[0]),zs=ps.map(p=>p[1]);return{bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],cutPolygons:cp};},
  collect(key,geom,rows,Y,court,wall,paving){
   if(key!==fk&&key!==ak&&key!=='box'&&key!=='cyl8_1')return;const near=(a,b)=>Math.abs(a-b)<.002;let vs;
   for(let i=0;i<rows.length;i+=28){
    if(rows[i+21]!==7)continue;const m=rows.subarray(i,i+16);
    if(key===fk||key===ak){vs??=geom().v;for(let j=0;j<vs.length;j+=24){const tri=[0,8,16].map(k=>M.apply(m,[vs[j+k],vs[j+k+1],vs[j+k+2],1]).slice(0,3));paving(tri);if(key===ak)court(7,tri);}continue;}
    const [u,dp]=Y.Building004.southCoord([m[12],m[14]]),w=Math.hypot(m[0],m[2]),d=Math.hypot(m[8],m[10]);if(u<3.98||u>21.02||dp<0||dp>3.8)continue;
    if(key==='box'&&near(w,17)&&near(m[5],.2)&&near(d,5.8)){const y=m[13]+m[5]/2,qd=[[4,0],[21,0],[21,-3.65],[4,-3.65]].map(([x,z])=>{const p=southPoint(x,z);return[p[0],y,p[1]];});court(7,[qd[0],qd[1],qd[2]]);court(7,[qd[0],qd[2],qd[3]]);continue;}
    if(!(key==='box'&&near(w,.66)&&near(d,.66)&&near(m[5],3.9))&&!(dp>3.45&&dp<3.72&&m[13]<Y.CampusTerrain.objectHeight(7,m[12],m[14])+3.15))continue;
    vs??=geom().v;for(let j=0;j<vs.length;j+=24)wall(7,[0,8,16].map(k=>M.apply(m,[vs[j+k],vs[j+k+1],vs[j+k+2],1]).slice(0,3)));
   }
  },
  grade(key,vs,clipAgainst){
   if(key===ak)return{vertices:vs,height(p,ground,objH){const w=Math.max(0,Math.min(1,(p[1]-.12)/.08));return ground+.08+w*(objH(7,p[0],p[2])+.20-ground-.08);}};
   if(key!==fk)return null;const lo=approach();if(!lo)return null;
   const [a,b]=lo.roadEdge,dx=b[0]-a[0],dz=b[1]-a[1],ln=Math.hypot(dx,dz),sc=8/ln,l=[a[0]-dz*sc,a[1]+dx*sc],r=[b[0]-dz*sc,b[1]+dx*sc],sp=[];
   for(let i=0;i<vs.length;i+=24){const tri=[0,8,16].map(k=>Array.from(vs.subarray(i+k,i+k+8)));for(const p of [clipAgainst(tri,l,r),clipAgainst(tri,r,l)])for(let j=2;j<p.length;j++)sp.push(...p[0],...p[j-1],...p[j]);}
   return{vertices:new Float32Array(sp),height:(p,ground)=>ground+.08+.04*Math.max(0,1-Math.abs(dx*(p[2]-a[1])-dz*(p[0]-a[0]))/ln/8)};
  }
 };
}
{
 const source='way/1192032397',owner=136,way=Y.CAMPUS?.features?.find(f=>f.properties.id===source),survey=way?.geometry.coordinates;
 const angle=Math.atan2(1.277,25.126),cos=Math.cos(angle),sin=Math.sin(angle),point=(ac,dp)=>{const u=6.61-dp,v=35.5+ac;return[134.998+u*cos+v*sin,656.325-u*sin+v*cos];};
 const toe=1.6+.51/2,apronEnd=toe+1.15,turn=point(0,apronEnd+1),stop=point(0,-1.70),matches=(a,b)=>Math.abs(a[0]-b[0])<.002&&Math.abs(a[1]-b[1])<.002;
 const passage=(id,pts)=>id!==source||survey?.length!==2||pts.length!==2?null:matches(pts[0],survey[0])&&matches(pts[1],survey[1])?[pts[0],turn,stop]:matches(pts[1],survey[0])&&matches(pts[0],survey[1])?[stop,turn,pts[1]]:null;
 const paving=survey&&[survey[0],turn,point(0,apronEnd)];
 if(way){const ln=passage(source,survey),xs=ln.map(p=>p[0]),zs=ln.map(p=>p[1]);way.properties.modelPlan={type:'LineString',coordinates:ln};way.properties.modelPlanBounds=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];}
 const half=17.6/2,apron=[[half,toe],[half,apronEnd],[-half,apronEnd],[-half,toe]].map(([u,d])=>point(u,d)),xs=apron.map(p=>p[0]),zs=apron.map(p=>p[1]),apronBounds=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
 const fitApron=(src,exc)=>{const tr=exc(src,{bounds:apronBounds,cutPolygons:[apron]}),res=new Float32Array(tr.length+48);res.set(tr);let k=tr.length;for(const i of [0,2,1,0,3,2]){const [x,z]=apron[i];res.set([x,.12,z,0,1,0,0,-160],k);k+=8;}return res;};
 const ring=[[-half,toe],[half,toe],[half,.345],[7.5,.345],[7.5,-2.39],[-7.5,-2.39],[-7.5,.345],[-half,.345],[-half,toe]].map(([u,d])=>point(u,d));
 Y.MengWestEntrance={owner,source,way,point,passage,paving,stop,apron,apronBounds,fitApron,area:{pickId:owner,ring}};
}
{
 const source=[370.70382755830445,500.46570648688606],centre=[366.258,479.078],width=1.35,depth=.78,plinth=1.18,rotation=-84*Math.PI/180,cs=Math.cos(rotation),sn=Math.sin(rotation);
 const world=(u,v)=>[centre[0]+cs*u+sn*v,centre[1]-sn*u+cs*v],corners=[world(-width/2,-depth/2),world(width/2,-depth/2),world(width/2,depth/2),world(-width/2,depth/2)],footprint={type:'Polygon',coordinates:[[...corners,corners[0]]]};
 const datum=height=>Math.min(height(...corners[0]),height(...corners[1]))+.02,feet=.49,neck=1.70,headScale=.90,bodyWidth=.83,stretch=(2.40-(2.26-neck)*headScale)/neck;
 function fitRow(key,data,i){
  let sx=bodyWidth,sy=stretch,sz=bodyWidth,y=plinth+.10+(data[i+13]-feet)*sy;
  if(key==='box'){sx=width/1.62;sy=plinth/.16;sz=depth/1.35;y=.10+plinth/2;data.set(M.color('#c8c8bf'),i+16);}
  else if(key==='lao34-beard'||key==='sphereSmooth'&&data[i+13]>2.25||key==='cyl8_1'&&data[i+13]>1.90){sx=headScale;sy=headScale;sz=headScale;y=plinth+.10+neck*stretch+(data[i+13]-feet-neck)*headScale;}
  const x=(data[i+12]-source[0])*sx,z=(data[i+14]-source[1])*sz;data[i+12]=centre[0]+cs*x+sn*z;data[i+13]=y;data[i+14]=centre[1]-sn*x+cs*z;
  for(const off of [0,4,8]){const lx=data[i+off]*sx,lz=data[i+off+2]*sz;data[i+off]=cs*lx+sn*lz;data[i+off+1]*=sy;data[i+off+2]=-sn*lx+cs*lz;}
 }
 const f=Y.CAMPUS?.features.find(f=>f.properties.pickId===1116&&f.properties.id==='node/8190814095');
 if(f){
  f.geometry=footprint;const p=f.properties,x=corners.map(q=>q[0]),z=corners.map(q=>q[1]);
  p.focusObservation46={target:[366.84,1.53,477.85],bounds:[365.48,0,473.9,368.5,4.76,480.06],yaw:-.89,elevation:.13};p.frontObservation46=p.focusObservation46;
  p.centre=centre;p.rotation=rotation;p.bounds=[Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)];p.width=width;p.height=3.58;
  p.heightSource='街景与北大影片拟合，含台座约 3.6 米';p.footprintSource='校方院门实景、四处西路街景与公开院墙';
  p.scopeNote='像在治贝子园西门南侧，面向邱德拔路。模型据院墙和街景照片定位，沿墙方向约有 3 米误差。早期地图将像标在这里东南约 22 米处。';
  p.architecture={...p.architecture,summary:'汉白玉老子像立在西门外的长方形高台座上。从邱德拔路看去，像在朱门右侧。台座和全身比例依据街景与北大影片估计。'};
  const refs=[{title:'北京大学 · 燕园风物：治贝子园与农园（2024）',url:'https://www.youtube.com/watch?v=7FP6n9sLlXM&t=114s'},{title:'北京大学房管部 · 治贝子园与老子像',url:'https://fdcb.pku.edu.cn/yyww/wwxx/1d0478eae08a43408631fa4d44533fac.htm'},{title:'北京大学 · 治贝子园西侧道路实景',url:'https://news.pku.edu.cn/info/7921/2809061.htm'}];
  p.publicReferences=refs;p.references=[...refs,...p.references||[]];
  const look=(pt,tg)=>({p:pt,yaw:Math.atan2(tg[0]-pt[0],tg[1]-pt[1]),pitch:.02}),road=[364.247,476.338];
  p.westRoadView={landscape:look([360.3,476.575],[366.8,477.66]),portrait:{p:[348.168,487],yaw:1.078509,pitch:.035}};
  p.walkApproach={p:road,yaw:Math.atan2(centre[0]-road[0],road[1]-centre[1]),pitch:-.055};
 }
 Y.LaoziWestGate={footprint,datum,fitRow};
}

// 18. JiayuanPlazaFocus, JiayuanNorthTerrace, JiayuanNorthPlanting, JiayuanStreetTrees, JingchunLotus, JingchunPondBank, JingchunRoadShoulder
{
 const pavement=.036,dividerHeight=.65,dividerPrefix='jiayuan181-leaf-divider-',door=[-191.668,585.084],east=[.999594,-.028494],south=[.028494,.999594];
 const world=(u,v)=>[door[0]+u*east[0]+v*south[0],door[1]+u*east[1]+v*south[1]],oldSlot=[-205.8,600.2],planeLeaf=[-203.40,595.31],handles=k=>k.startsWith(dividerPrefix);
 const blade=(w,l,b=0)=>{const r=[];for(let i=0;i<=12;i++){const v=i/12;r.push([b*Math.sin(Math.PI*v)+w*Math.pow(Math.sin(Math.PI*v),.87)*.5,(v-.5)*l]);}for(let i=11;i>0;i--){const v=i/12;r.push([b*Math.sin(Math.PI*v)-w*Math.pow(Math.sin(Math.PI*v),.87)*.5,(v-.5)*l]);}return r;};
 const fan=()=>{const r=[[0,-.49],[.038,-.23]];for(let i=0;i<=18;i++){const a=-1.22+i*2.44/18,rd=.68-.07*(i===9)+.014*Math.cos(i*Math.PI);r.push([rd*Math.sin(-a),-.24+rd*Math.cos(a)]);}r.push([-.038,-.23]);return r;};
 const broad=blade(.85,1.01,.07),narrow=blade(.32,1.05,.085),fanLeaf=fan(),form=(r,x,z,rot)=>{const c=Math.cos(rot),s=Math.sin(rot);return r.map(([u,v])=>[x+c*u+s*v,z-s*u+c*v]);};
 const bamboo=[form(narrow,-.20,0,-.53),form(narrow,.12,.05,.18),form(blade(.23,.66,.03),.33,-.18,.8)];
 const shapes=[[-205.56,588.31,1,-.4,[broad]],[-205.07,589.99,.74,.26,[fanLeaf]],[-204.67,591.64,1.15,-.34,bamboo],[-204.05,593.55,1.38,.57,[broad]],[-202.45,596.91,1.05,-.56,[fanLeaf]],[-200.69,597.06,1,1.1,bamboo],[-198.46,597.34,1.15,.72,[broad]]];
 Y.JiayuanPlazaFocus={handles,
  fit(key,src,sp,geom){
   if(!handles(key))return null;let zmn=Infinity,zmx=-Infinity;for(let i=2;i<geom.v.length;i+=8){zmn=Math.min(zmn,geom.v[i]);zmx=Math.max(zmx,geom.v[i]);}
   const cen=(zmn+zmx)*.5;if(Math.abs(cen-planeLeaf[1])<.05)return null;if(src.length!==28||src[21]!==181||Math.abs(cen-oldSlot[1])>.05)throw Error('Unexpected Jiayuan divider geometry');
   const v=new Float32Array(geom.v);for(let i=0;i<v.length;i+=8){v[i]=planeLeaf[0]+(v[i]-oldSlot[0])*1.12;v[i+1]=pavement+Math.min(v[i+1],.46)*dividerHeight/.46+Math.max(0,v[i+1]-.46);v[i+2]=planeLeaf[1]+(v[i+2]-oldSlot[1])*1.12;}
   const mesh={...geom,v};return{data:src,spatial:Y.Visibility.prepare(src,mesh),geometry:mesh,count:1};
  },
  emit(engine){
   const add=(k,g,t,m)=>engine.add(k,g,M.identity(),t,[m,181,0,0]),ol=[[-19,1.33],[19,1.33],[19,12.75],[-14,12.75],[-18.7,11.9]].map(([u,v])=>world(u,v)),fl=G.polygon(ol,pavement);
   for(let i=0;i<fl.v.length;i+=8){const dx=fl.v[i]-door[0],dz=fl.v[i+2]-door[1];fl.v[i+6]=(dx*east[0]+dz*east[1])*1.12;fl.v[i+7]=(dx*south[0]+dz*south[1])*1.12;}
   add('site-walk-jiayuan181-forecourt',fl,'#c5bfb2',55);
   const sides=new G.Geometry(),rims=new G.Geometry(),caps=new G.Geometry();
   for(const [x,z,w,ang,lvs] of shapes)for(const lf of lvs){
    const h=dividerHeight,out=form(lf.map(([u,v])=>[u*w,v*w]),x,z,ang),cen=out.reduce(([a,b],[u,v])=>[a+u/out.length,b+v/out.length],[0,0]),inn=out.map(([u,v])=>[cen[0]+(u-cen[0])*.965,cen[1]+(v-cen[1])*.965]);
    if(out.reduce((s,[u,v],i)=>{const b=out[(i+1)%out.length];return s+u*b[1]-v*b[0];},0)<0){out.reverse();inn.reverse();}
    const pt=([a,b],y)=>[a,y+pavement,b];for(let i=0;i<out.length;i++){const j=(i+1)%out.length;sides.quad(pt(out[i],-.014),pt(out[i],h-.009),pt(out[j],h-.009),pt(out[j],-.014));rims.quad(pt(out[i],h-.009),pt(inn[i],h),pt(inn[j],h),pt(out[j],h-.009));}
    caps.v.push(...G.polygon(inn,h+pavement).v);
   }
   add('site-verge-jiayuan181-divider-edge',sides,'#858781',9);add('site-verge-jiayuan181-divider-rim',rims,'#c1c2bb',9);add('site-verge-jiayuan181-divider-cap',caps,'#afb0a9',9);
  }
 };
}
{
 const id=181,pfx='jiayuan181-north-terrace-',stairIds=new Set([513,621,672,676]),backingIds=[513,621,672,675,676,677,678,679];
 const origin=[-225.218,509.981],rotation=.028497528267859795,frame=M.transform([origin[0],0,origin[1]],[1,1,1],rotation),top=2.20,front=-1.12,back=2.97,edgeWest=-2.58,edgeEast=72.34,stairHead=15.05,stairFoot=10.85,landingEnd=24.0,stairNorth=-4.60,stairSouth=-2.60;
 const point=(u,v)=>[origin[0]+frame[0]*u+frame[8]*v,origin[1]+frame[2]*u+frame[10]*v];
 const area={pickId:id,ring:[[edgeWest,front],[edgeEast,front],[edgeEast,back],[55.166,back],[55.166,5.58],[20.593,5.58],[20.593,back],[edgeWest,back],[edgeWest,front]].map(p=>point(...p))};
 const walkWays=new Set(['way/1149802304','way/1159305408','way/1159305409','way/1161063856','way/1161063859','way/1161063860','way/1161063861','way/1161063862','way/1161063863']);
 Y.JiayuanNorthTerrace={area,point,walkWays,stairIds,backingIds,
  emit(engine){
   const groups=new Map(),mesh=k=>(groups.has(k)||groups.set(k,new G.Geometry()),groups.get(k)),box=(k,x,y,z,w,h,d)=>addBox(mesh(k),x,y,z,w,h,d);
   const paving=(c,y,k='paving')=>{const g=mesh(k),p=c.map(([u,v])=>[u,y,v]),uv=p.map(([u,,v])=>[u,v]);g.tri(p[0],p[1],p[2],[uv[0],uv[1],uv[2]]);g.tri(p[0],p[2],p[3],[uv[0],uv[2],uv[3]]);};
   const face=(k,a,b,lo,hi)=>{const p=[a,b].map(([u,v])=>[u,lo,v]),q=[a,b].map(([u,v])=>[u,hi,v]),ln=Math.hypot(b[0]-a[0],b[1]-a[1]);mesh(k).tri(p[0],q[0],q[1],[[0,lo],[0,hi],[ln,hi]]);mesh(k).tri(p[0],q[1],p[1],[[0,lo],[ln,hi],[ln,lo]]);};
   const slab=(x1,x2,z1,z2,y,th=.32)=>{paving([[x1,z1],[x1,z2],[x2,z2],[x2,z1]],y);const g=mesh('cheek'),bt=y-th,b=[[x1,bt,z1],[x1,bt,z2],[x2,bt,z2],[x2,bt,z1]],uv=b.map(([u,,v])=>[u,v]);g.tri(b[0],b[2],b[1],[uv[0],uv[2],uv[1]]);g.tri(b[0],b[3],b[2],[uv[0],uv[3],uv[2]]);face('edge',[x1,z1],[x2,z1],bt,y);face('edge',[x2,z1],[x2,z2],bt,y);face('edge',[x2,z2],[x1,z2],bt,y);face('edge',[x1,z2],[x1,z1],bt,y);};
   const solidWall=(k,a,b,lo,hi,th=.24)=>{const dx=b[0]-a[0],dz=b[1]-a[1],ln=Math.hypot(dx,dz);if(ln<1e-4)return;const ix=-dz/ln*th,iz=dx/ln*th,rA=[a[0]+ix,a[1]+iz],rB=[b[0]+ix,b[1]+iz];face(k,a,b,lo,hi);face(k,rB,rA,lo,hi);face(k,rA,a,lo,hi);face(k,b,rB,lo,hi);};
   const rail=(a,b,r)=>{const ax=M.norm(M.sub(b,a)),sd=M.norm(M.cross(ax,Math.abs(ax[1])>.9?[1,0,0]:[0,1,0])),up=M.cross(ax,sd),rg=p=>Array.from({length:8},(_,i)=>p.map((v,j)=>v+r*(sd[j]*Math.cos(i*Math.PI/4)+up[j]*Math.sin(i*Math.PI/4)))),s=rg(a),t=rg(b),g=mesh('handrail');for(let i=0;i<8;i++){const j=(i+1)%8;g.quad(s[i],s[j],t[j],t[i]);}};
   const guard=(a,b,bs)=>{const du=b[0]-a[0],dv=b[1]-a[1],n=Math.max(1,Math.round(Math.hypot(du,dv)/1.37)),xy=t=>[a[0]+du*t,a[1]+dv*t];for(let i=0;i<=n;i++){const [u,v]=xy(i/n);box('posts',u,bs+.48,v,.052,.96,.058);if(i<n)face('balustrade',xy((i+.030)/n),xy((i+.970)/n),bs+.070,bs+.91);}};
   const parapet=(a,b)=>{solidWall('brick',a,b,-.35,top-.09);solidWall('edge',a,b,top-.09,top);guard(a,b,top);};
   const flight=(from,along,len,w,cnt,hrs,{mid=0,skew=0,toe=0,joints=[]}={})=>{
    const sd=[along[1],-along[0]],sp=Math.ceil(cnt/2),cn=(s,t)=>[from[0]+along[0]*t+sd[0]*s,from[1]+along[1]*t+sd[1]*s+skew*t/len],going=(len-mid)/cnt,st=i=>i*going+(i>=sp?mid:0),lv=i=>toe+(top-toe)*i/cnt;
    for(let i=0;i<cnt;i++){
     const h=lv(i+1),lo=i?lv(i):-.35,nr=st(i),fr=st(i+1),strip=(l,r,jn)=>{paving([cn(l,nr),cn(l,fr),cn(r,fr),cn(r,nr)],h,jn?'stone-joints':'paving');face(jn?'stone-joints':'riser',cn(l,nr),cn(r,nr),lo,h);};
     let left=-w/2;for(const f of joints){const c=w*f;strip(left,c-.009,false);strip(c-.009,c+.009,true);left=c+.009;}strip(left,w/2,false);
     face('cheek',cn(-w/2,fr),cn(-w/2,nr),-.35,h);face('cheek',cn(w/2,nr),cn(w/2,fr),-.35,h);
    }
    for(const s of hrs){
     const at=(t,y)=>{const [u,v]=cn(s,t);return[u,y,v];},fst=Math.min(.12,going/2),lst=Math.max(len-.12,st(cnt-1)+going/2),hts=[[fst,lv(1)],[lst,top]];
     if(mid)hts.splice(1,0,[sp*going,lv(sp)],[st(sp),lv(sp)]);
     for(let j=1;j<hts.length;j++){const [s0,h0]=hts[j-1],[s1,h1]=hts[j];rail(at(s0,h0+.86),at(s1,h1+.86),.028);}
     for(const i of [0,sp-1,cnt-1]){const h=lv(i+1),t=st(i)+going/2,j=Math.max(1,hts.findIndex(([s])=>s>=t)),[s0,h0]=hts[j-1],[s1,h1]=hts[j];rail(at(t,h),at(t,h0+.86+(t-s0)/(s1-s0)*(h1-h0)),.023);}
    }
   };
   slab(edgeWest,edgeEast,front,back,top);slab(stairHead,landingEnd,stairNorth,front,top);
   flight([0,-4.55],[0,1],4.55+front,5.16,15,[-2.47,2.47],{mid:.47,joints:[-.25,0,.25]});
   flight([stairFoot,(stairNorth+stairSouth)/2],[1,0],stairHead-stairFoot,stairSouth-stairNorth,13,[-.92,.92],{toe:-.075});
   flight([70.78,-4.90],[0,1],4.90+front,3.12,13,[-1.46,1.46]);
   flight([76.40,-1.88],[-1,0],76.40-edgeEast,2.12,13,[-.98,.98],{skew:1.88});
   solidWall('cheek',[edgeWest,back],[edgeWest,front],-.35,top);solidWall('brick',[edgeWest,back],[5.2,back],-.35,top-.09);solidWall('edge',[edgeWest,back],[5.2,back],top-.09,top);
   solidWall('brick',[58.2,back],[edgeEast,back],-.35,top-.09);solidWall('edge',[58.2,back],[edgeEast,back],top-.09,top);solidWall('cheek',[edgeEast,-.82],[edgeEast,back],-.35,top);
   const rw=.20,rh=.10,ra=edgeWest+rw/2;box('edge',ra,top+rh/2,(back+front)/2,rw,rh,back-front);guard([ra,back],[ra,front],top+rh);
   parapet([2.58,front],[stairHead,front]);parapet([stairHead,front],[stairHead,stairSouth]);parapet([stairHead,stairNorth],[landingEnd,stairNorth]);parapet([landingEnd,stairNorth],[landingEnd,front]);parapet([landingEnd,front],[69.22,front]);
   const fin={paving:['#c9c6bc',55],brick:['#8b8d87',1],edge:['#c8c8c1',24],riser:['#adaea6',24],cheek:['#989992',24],'stone-joints':['#919187',24],balustrade:['#a8b7ae',44],posts:['#a9a99e',29],handrail:['#a5a7a1',29]};
   for(const [k,g] of groups){const [col,mat]=fin[k];engine.add(pfx+k,g,frame,col,[mat,id,0,0]);}
  },
  collect(key,geom,rows,Y,court,wall,paving){
   const gal='jiayuan181-focus-north-',fl=key===pfx+'paving'||key===pfx+'stone-joints'||key===gal+'floor',bw=key===gal+'brick',fp=key.startsWith(gal)&&['pier-feet','wing-bases','doors'].includes(key.slice(gal.length)),nm=key.startsWith(pfx)?key.slice(pfx.length):'';
   if(!fl&&!bw&&!fp&&!['balustrade','brick','cheek','handrail'].includes(nm))return;
   const v=geom().v;for(let i=0;i<rows.length;i+=28){const m=rows.subarray(i,i+16);if(bw&&(m[5]<15||Math.hypot(m[0],m[2])<60))continue;for(let j=0;j<v.length;j+=24){if(fl&&v[j+4]<.99||!fl&&Math.abs(v[j+4])>.63)continue;const tri=[0,8,16].map(k=>M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));if(fl){court(id,tri);paving(tri);}else wall(id,tri);}}
  },
  passage(edge){
   if(!walkWays.has(edge.source))return null;const a=edge.points[0],b=edge.points.at(-1),mt=()=>point(stairFoot-.95,(stairNorth+stairSouth)/2),mh=()=>point(stairHead+.95,(stairNorth+stairSouth)/2),er=()=>[point(77.35,-1.88),point(76.40,-1.88),point(edgeEast,0)],ew=a[0]<b[0],sw=a[1]<b[1];
   switch(edge.source){
    case 'way/1161063859':{const ln=[sw?a:b,point(stairFoot-.95,-5.45),mt()];return sw?ln:ln.reverse();}
    case 'way/1161063860':return ew?[mt(),mh()]:[mh(),mt()];
    case 'way/1161063861':{if(Math.abs(a[1]-b[1])<=Math.abs(a[0]-b[0]))return null;const ln=[mh(),point(stairHead+.95,0),sw?b:a];return sw?ln:ln.reverse();}
    case 'way/1159305408':{const ln=[sw?b:a,point(75.9,6.8),point(77.35,1.8),...er(),sw?a:b];return sw?ln.reverse():ln;}
    case 'way/1161063862':return sw?[a,point(0,2.25)]:[point(0,2.25),b];
    case 'way/1161063856':return ew?[a,...er().reverse(),b]:[a,...er(),b];
   }
   return null;
  }
 };
}
{
 const id=181,pfx='jiayuan181-north-planting-',beds=[[2.80,10.30,-2.42,-1.19,.57,.61],[2.80,9.13,-3.55,-2.47,.32,.19],[24.16,33.74,-4.44,-3.10,.34,.16],[24.34,28.74,-2.98,-1.20,.60,.57],[29.06,33.47,-2.98,-1.20,.60,.57],[64.18,68.96,-3.42,-1.20,.49,.37]];
 const pt=(u,h,v)=>{const [x,z]=Y.JiayuanNorthTerrace.point(u,v);return[x,h,z];},rim=(u0,u1,v0,v1,h,ins=0)=>[[u0+ins,v0+ins],[u0+ins,v1-ins],[u1-ins,v1-ins],[u1-ins,v0+ins]].map(([u,v])=>pt(u,h,v));
 Y.JiayuanNorthPlanting={
  footprints:()=>beds.map(([u0,u1,v0,v1])=>[[u0,v0],[u0,v1],[u1,v1],[u1,v0],[u0,v0]].map(p=>Y.JiayuanNorthTerrace.point(...p))),
  emit(engine){
   const stone=new G.Geometry(),soil=new G.Geometry(),hedge=new G.Geometry(),low=new G.Geometry(),rnd=M.rng(1812020),lip=.115;
   for(const [u0,u1,v0,v1,cap,ht] of beds){
    const bs=rim(u0,u1,v0,v1,-.28),tp=rim(u0,u1,v0,v1,cap),inn=rim(u0,u1,v0,v1,cap,lip),ea=rim(u0,u1,v0,v1,cap-.07,lip);
    for(let i=0;i<4;i++){const j=(i+1)%4;stone.quad(bs[i],bs[j],tp[j],tp[i]);stone.quad(tp[i],tp[j],inn[j],inn[i]);stone.quad(inn[i],inn[j],ea[j],ea[i]);}
    soil.quad(...ea);const lvs=ht>.45?hedge:low,sh=cap-.07,sl=Math.ceil((u1-u0)/.29),pr=[[0,.03],[.025,.63],[.16,.94],[.53,1],[.84,.93],[.975,.67],[1,.03]];let prev;
    for(let j=0;j<=sl;j++){const u=u0+.22+(u1-u0-.44)*j/sl,sc=pr.map(([a,b])=>pt(u,sh+ht*b*(.89+.15*rnd()),v0+.20+(v1-v0-.40)*a));if(prev)for(let k=1;k<sc.length;k++)lvs.quad(prev[k-1],prev[k],sc[k],sc[k-1]);if(j===0||j===sl){const fc=j===0?sc:sc.slice().reverse();for(let k=2;k<fc.length;k++)lvs.tri(fc[0],fc[k],fc[k-1]);}prev=sc;}
   }
   for(const [k,g,col,mat] of [['rim',stone,'#a4a39a',24],['earth',soil,'#71604d',38],['shrubs',hedge,'#485b41',33],['low',low,'#778052',33]])engine.add(pfx+k,g,M.identity(),col,[mat,id,0,0]);
  }
 };
}
{
 const pfx='site-walk-jiayuan-tree-',road=.12,top=.195,soilTop=.165,half=.47,west=10.85,east=33.74,front=-5.72,landingEnd=24;
 const trees=[[839280,13.50,-5.12,7.1,3.10,.42764668,1.03896034],[839281,19.93,-5.12,6.4,3.00,.44692489,1.02659130],[839282,32.13,-4.96,5.8,2.85,.44230049,1.03631902]];
 const buckets=new Map();for(const tr of trees)for(const p of ['wood','shade','light'])buckets.set('tree46-upright-'+tr[0]%6+'-'+p,tr);
 Y.JiayuanStreetTrees={
  records:()=>trees.map(([id,u,v,height,rad,r])=>({id,point:Y.JiayuanNorthTerrace.point(u,v),height,type:'upright',trunkRadius:rad*.027,crownRadius:rad*r,zone:'jiayuan-north-street',zoneLabel:'家园北侧沿街树穴',species:null,rootUncertaintyM:.7,basis:'2020 年 11 月 9 日校方竣工照可辨树脚和三处方形孔箅；根位按相邻台阶和挡墙配准，树高、冠宽依照片拟合。'})),
  fit(key,rows,sp,geom){
   const tr=buckets.get(key);if(!tr||!rows.length)return null;const [id,u,v,h,rad,,uh]=tr;
   for(let i=21;i<rows.length;i+=28)if(rows[i]===id)return null;
   const [x,z]=Y.JiayuanNorthTerrace.point(u,v),row=rows.slice(0,28),yw=M.rng(Y.Trees46.seedOf(id))()*TAU;
   row.set(M.transform([x,Y.Landscape42.elevation(x,z)+.08,z],[rad,h/uh,rad],yw));row[21]=id;if(!key.endsWith('-wood'))row[19]=7;
   const data=new Float32Array(rows.length+28),bounds=new Float32Array(sp.length+5);data.set(rows);data.set(row,rows.length);bounds.set(sp);bounds.set(Y.Visibility.prepare(row,geom),sp.length);
   return {data,spatial:bounds,count:data.length/28};
  },
  emit(engine){
   const pav=new G.Geometry(),met=new G.Geometry(),ear=new G.Geometry(),xyz=(u,v,y)=>{const p=Y.JiayuanNorthTerrace.point(u,v);return[p[0],y,p[1]];},rect=(g,x0,z0,x1,z1,h0,h1=h0)=>g.quad(xyz(x0,z0,h0),xyz(x0,z1,h0),xyz(x1,z1,h1),xyz(x1,z0,h1));
   const panel=(u,v)=>{
    const cell=half*2/7,slot=.035,cen=1.5*cell,vents=(x0,z0,cols,rows)=>{const x1=x0+cols*cell;for(let j=0;j<rows;j++){const z=z0+j*cell,nr=z+(cell-slot)/2,fr=nr+slot;rect(met,x0,z,x1,nr,top);rect(met,x0,fr,x1,z+cell,top);let l=x0;for(let i=0;i<cols;i++){const bd=x0+(i+.5)*cell-slot/2;rect(met,l,nr,bd,fr,top);l=bd+slot;}rect(met,l,nr,x1,fr,top);}};
    vents(u-half,v-half,7,2);vents(u-half,v+cen,7,2);vents(u-half,v-cen,2,3);vents(u+cen,v-cen,2,3);
    const rim=(i,sq)=>{const ag=Math.PI/4-i*Math.PI/8,dx=Math.cos(ag),dz=Math.sin(ag),r=sq?cen/Math.max(Math.abs(dx),Math.abs(dz)):.17;return xyz(u+dx*r,v+dz*r,top);};
    for(let i=0;i<16;i++)met.quad(rim(i,true),rim(i+1,true),rim(i+1,false),rim(i,false));rect(ear,u-half,v-half,u+half,v+half,soilTop);
   };
   const strip=(l,r,bk,ps)=>{let ed=l;for(const [,u,v] of ps){rect(pav,ed,front,u-half,bk,top);rect(pav,u-half,front,u+half,v-half,top);rect(pav,u-half,v+half,u+half,bk,top);panel(u,v);ed=u+half;}rect(pav,ed,front,r,bk,top);};
   strip(west,landingEnd,-4.60,trees.slice(0,2));strip(landingEnd,east,-4.44,trees.slice(2));
   rect(pav,west-.60,front,west,-4.60,road,top);rect(pav,east,front,east+.60,-4.44,top,road);
   for(const [u0,u1,y0,y1] of [[west-.60,west,road,top],[west,east,top,top],[east,east+.60,top,road]])pav.quad(xyz(u0,front,road-.04),xyz(u0,front,y0),xyz(u1,front,y1),xyz(u1,front,road-.04));
   for(const [k,g,c,m] of [['paving',pav,'#969795',26],['grates',met,'#6c7474',9],['soil',ear,'#514940',38]])engine.add(pfx+k,g,M.identity(),c,[m,181,0,0]);
  },
  collect(key,geom,rows,Y,c,w,paving){if(!key.startsWith(pfx))return;const vs=geom().v;for(let i=0;i<rows.length;i+=28){const m=rows.subarray(i,i+16);for(let j=0;j<vs.length;j+=24){if(vs[j+4]<.85)continue;paving([0,8,16].map(k=>M.apply(m,[vs[j+k],vs[j+k+1],vs[j+k+2],1]).slice(0,3)));}}}
 };
}
{
 const blade=lobed=>{const g=new G.Geometry(),segs=16,uv=[[.2,-1],[.5,-1],[.8,-1]],cen=[0,0,0],mid=[],ed=[];for(let i=0;i<segs;i++){const a=-TAU*i/segs,rd=1+.065*Math.sin(3*a+.6)+.035*Math.cos(5*a),ol=.42*rd,fd=.048*Math.sin(3*a+.7)+.029*Math.cos(5*a-.32);mid.push([Math.cos(a)*ol*.62,.038+.013*Math.sin(3*a),Math.sin(a)*ol*.57]);ed.push([Math.cos(a)*ol,.078+fd*(lobed?1:.5),Math.sin(a)*ol*.93]);}for(let i=0;i<segs;i++){const j=(i+1)%segs;g.tri(cen,mid[i],mid[j],uv);g.tri(mid[i],ed[i],ed[j],uv);g.tri(mid[i],ed[j],mid[j],uv);}return g;};
 const sprout=(tilt,h)=>{const g=new G.Geometry(),lf=blade(h>.2),c=Math.cos(tilt),s=Math.sin(tilt);for(let i=0;i<lf.v.length;i+=8){const [x,y,z,nx,ny,nz,u,v]=lf.v.slice(i,i+8);g.vertex([x,h+y*c-z*s,y*s+z*c],[nx,ny*c-nz*s,ny*s+nz*c],[u,v]);}for(let i=0;i<4;i++){const a=i*Math.PI/2,b=(i+1)*Math.PI/2,bs=t=>[.021+.009*Math.cos(t),-.018,.009*Math.sin(t)],tp=t=>[.008*Math.cos(t),h,.008*Math.sin(t)],uv=[[.2,-1],[.5,-1],[.8,-1]];g.tri(bs(a),tp(a),tp(b),uv);g.tri(bs(a),tp(b),bs(b),uv);}return g;};
 Y.JingchunLotus={emit(engine){
  const pond=Y.Water358;if(!pond)return;
  const ring=pond.ring,bed=[[83.7,-402.8,1.65,3.7],[82.1,-391.4,2.7,5.8],[85.7,-382.6,3.5,6.3],[89.4,-373.5,4.1,6.1],[89.2,-363.2,4.6,4.8],[81.6,-357.5,3.1,2.2]];
  const shapes=[sprout(.06,.04),sprout(.35,.25),sprout(-.50,.46),sprout(.61,.49)],pal=['#587b50','#526f4e','#648a5a','#4e7958','#749260'];
  let seed=3580720;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(const [cx,cz,rx,rz] of bed)for(let i=0;i<Math.ceil(rx*rz*3.35);i++){
   const r=Math.sqrt(rnd()),a=TAU*rnd(),x=cx+r*rx*Math.cos(a),z=cz+r*rz*Math.sin(a);
   if(!F.insideRing([x,z],ring)||ring.slice(1).some((b,j)=>F.distSegment([x,z],ring[j],b)<.63))continue;
   const tp=Math.floor(rnd()*shapes.length),sz=.55+.72*rnd(),rs=.63+.38*rnd();
   engine.add('jingchun-lotus-'+tp,shapes[tp],M.transform([x,pond.H.water,z],[sz,rs,sz],rnd()*TAU),pal[Math.floor(rnd()*pal.length)],[45,pond.pickId,0,0]);
  }
 }};
}
{
 Y.JingchunPondBank={emit(engine,terrain){
  const pond=Y.Water358,ring=pond.ring,water=pond.H.water,rock=[new G.Geometry(),new G.Geometry(),new G.Geometry()];
  let seed=3581302;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;},shrubs=[];
  for(let i=14;i<=16;i++){
   const a=ring[i],b=ring[i+1],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),pt=(u,d,y)=>[a[0]+(dx*u+dz*d)/len,y,a[1]+(dz*u-dx*d)/len];
   for(let u=.06;u<len-.32;){
    const sp=Math.min(.46+1.64*rnd(),len-u),mid=u+sp*.5,ed=pt(mid,0,0),h=terrain.height(ed[0],ed[2]),toe=.32+rnd()*.46;
    const cn=[[.06,.24],[.95,.22],[1,-toe*.70],[.77,-toe],[.15,-toe*.94],[0,-toe*.5]],g=rock[Math.floor(rnd()*rock.length)],bs=[],sh=[],cp=[],cr=h+.025+rnd()*.25;
    for(const [fr,d] of cn){const t=u+fr*sp;bs.push(pt(t,d*.94,water-.10));sh.push(pt(t,d,h-.025-rnd()*.09));cp.push(pt(t+(mid-t)*(.09+rnd()*.13),d*.79,cr+rnd()*.07));}
    const cen=pt(mid,-toe*.24,cr+.075);
    for(let j=0;j<cn.length;j++){const k=(j+1)%cn.length;g.quad(bs[k],bs[j],sh[j],sh[k]);g.quad(sh[k],sh[j],cp[j],cp[k]);g.tri(cp[k],cp[j],cen);}
    if(rnd()<.65&&sp>.75){
     const lo=[],hi=[],w=.27+rnd()*.31,tp=water+.12+.15*rnd();
     for(const [fr,d] of cn){const t=u+sp*(.28+.73*fr),ap=-toe*.88+w*d;lo.push(pt(t,ap-.11,water-.07));hi.push(pt(t+.04,ap-.07,tp+.048*rnd()));}
     const ch=rock[Math.floor(rnd()*3)],c=pt(mid+.12,-toe*.91,tp+.067);
     for(let j=0;j<6;j++){const k=(j+1)%6;ch.quad(lo[k],lo[j],hi[j],hi[k]);ch.tri(hi[k],hi[j],c);}
    }
    u+=sp+.012+rnd()*.07;
   }
   for(let u=.45;u<len-.30;u+=.46+rnd()*.75){const p=pt(u,.47+rnd()*1.15,0);shrubs.push([p[0],terrain.height(p[0],p[2])+.015,p[2],rnd(),rnd()]);if(rnd()<.68){const q=pt(Math.min(len,u+.35),1.32+rnd()*1.1,0);shrubs.push([q[0],terrain.height(q[0],q[2])+.015,q[2],.45+rnd()*.62,rnd()]);}}
  }
  ['#ada895','#999781','#b6a68c'].forEach((c,i)=>engine.add('jingchun-bank-stone-'+i,rock[i],M.identity(),c,[21,358,0,0]));
  const lvs=new G.Geometry(),wd=new G.Geometry(),uv=[[.2,-1],[.5,-1],[.8,-1]];
  for(let i=0;i<18;i++){
   const th=i*2.39996,r=.24+.35*rnd(),tl=.49+.35*rnd(),dir=[Math.cos(th),Math.sin(th)],at=(t,sd,y)=>[r*dir[0]*t-dir[1]*sd,y,r*dir[1]*t+dir[0]*sd];
   const st=[at(.02,-.009,-.035),at(.06,0,-.035),at(.02,.009,-.035)],tw=at(.9,0,tl*.93);for(let j=0;j<3;j++)wd.tri(st[j],tw,st[(j+1)%3]);
   for(let n=1;n<=4;n++)for(const sg of [-1,1]){const s=.19+n*.15,sp=.114+.12*rnd(),h=tl*s,rt=at(s,0,h),tp=at(s+.17,sg*sp,h+.047),md=at(s+.10,sg*sp*.52,h+.085),l=at(s+.016,sg*sp*.68,h+.041),r2=at(s+.16,sg*sp*.32,h+.04),sA=sg===1?l:r2,sB=sg===1?r2:l;lvs.tri(rt,sA,md,uv);lvs.tri(sA,tp,md,uv);lvs.tri(tp,sB,md,uv);lvs.tri(sB,rt,md,uv);}
  }
  for(const [x,y,z,tn,tr] of shrubs){const sc=.86+.86*tn,m=M.transform([x,y,z],[sc*1.18,sc*(.85+.35*tr),sc],tr*TAU);engine.add('jingchun-bank-shrub-leaves',lvs,m,tn>.5?'#548345':'#406e42',[45,358,0,0]);engine.add('jingchun-bank-shrub-stems',wd,m,'#676048',[18,358,0,0]);}
 }};
}
{
 Y.JingchunRoadShoulder={emit(engine){
  const rd=Y.CAMPUS.features.find(f=>f.properties.pickId===28),rb=G.ribbon(rd.geometry.coordinates,rd.properties.width,.12).v,i=rb.length-48;
  const ax=rb[i],az=rb[i+2],bx=rb[i+8],bz=rb[i+10],dx=bx-ax,dz=bz-az,ln=Math.hypot(dx,dz),nx=-dz/ln,nz=dx/ln,ed=s=>[ax+dx*s/ln,az+dz*s/ln];
  const gr=.02,rt=rb[i+1],w=.85,m=new G.Geometry(),sts=[[12,0],[14,1],[39,1],[41,0]],sec=([s,wt])=>{const [x,z]=ed(s);return[[x,gr+(rt-gr)*wt,z],[x+nx*w*wt,gr,z+nz*w*wt]];};
  for(let k=1;k<sts.length;k++){const [a,b]=sec(sts[k-1]),[c,d]=sec(sts[k]);if(sts[k-1][1]>0)m.tri(a,b,d);if(sts[k][1]>0)m.tri(a,d,c);}
  engine.add('site-walk-jingchun-shoulder',m,M.identity(),'#c6d3b4',[0,0,0,0]);
 }};
}

// 19. JingyuanThreeEntry, JingyuanFourGate, KangqiaoChannel, KangqiaoBankPlants, MinghePond, OldBiologyEntry, PerimeterMasonryDetails
{
 const prefix='jingyuan-three-entry-',angle=1.58390175,centre=[-200.44177,232.42163],landing=.278,opening=2.365,leaf=opening/2,sill=landing+.175,head=3.045,original='jingyuan167-gate-box';
 const place=Y.CAMPUS?.features.find(f=>f.properties.pickId===167)?.properties;
 if(place){place.label='静园三院';place.architecture={...place.architecture,summary:'从静园西路向西看，东门两侧是灰砖门垛，红色木门上有金属门钹，右侧木牌写着“三院”。'};place.scopeNote='院落轮廓来自地图。东门门扇姿态参照 2017 年照片，门槛和门枕尺寸按门框拟合。';place.references=[...(place.references||[]),{title:'静园一院至六院修缮 · 北京大学基建工程部',url:'https://jjgcb.pku.edu.cn/gcjs/jgxmly/1059jjgcb159265.htm'},{title:'静园三院现场照片 · 北京大学燕京学堂',url:'https://yenching.pku.edu.cn/info/1039/3850.htm'}];}
 Y.JingyuanThreeEntry={handles:k=>k===original||k.startsWith(prefix),
  collisionPart(key,rows,i){if(rows[i+21]!==167)return null;if(key===original){const m=rows[i+20],h=rows[i+5];if(m===21&&h>0&&h<.5)return'stair';if((m===18||m===20)&&h>2)return'wall';return null;}if(key===prefix+'threshold')return'stair';if(['doors','stone','brick'].some(p=>key===prefix+p))return'wall';return null;},
  emit(engine){
   const root=M.transform([centre[0],0,centre[1]],[1,1,1],angle),meshes=new Map(),part=n=>(meshes.has(n)||meshes.set(n,new G.Geometry()),meshes.get(n)),box=(n,x,y,z,w,h,d)=>addBox(part(n),x,y,z,w,h,d);
   box('threshold',0,(sill+landing)/2,-.035,opening,sill-landing,.205);
   for(const side of [-1,1]){const c=side*(leaf+.08),w=.32,d=.33,top=sill+.32,bot=landing-.014,ring=(y,cut)=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([a,b])=>[c+a*(w/2-cut),y,.10+b*(d/2-cut)]),a=ring(bot,0),b=ring(top-.032,0),t=ring(top,.026),g=part('stone');g.quad(...t);g.quad(...a.slice().reverse());for(let i=0;i<4;i++){const j=(i+1)%4;g.quad(a[j],b[j],b[i],a[i]);g.quad(b[j],t[j],t[i],b[i]);}}
   box('brick',2.475,1.52,-.236,.64,3.04,.50);box('board',2.475,2.22,.042,.50,.97,.056);
   const stroke=(pts,cx,cy)=>{const g=part('lettering'),u=.256,wt=.022;for(let i=1;i<pts.length;i++){const [a,b]=[pts[i-1],pts[i]],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),px=-dy/l*wt/2,py=dx/l*wt/2,v=(p,s)=>[cx+(p[0]-.5)*u+px*s,cy+(.5-p[1])*u-py*s,.072];g.quad(v(a,1),v(b,1),v(b,-1),v(a,-1));}};
   for(const ln of [[[.14,.16],[.85,.15]],[[.20,.48],[.81,.47]],[[.07,.84],[.91,.83]]])stroke(ln,2.475,2.40);
   for(const ln of [[[.10,.93],[.10,.14],[.31,.14],[.19,.42],[.30,.55],[.30,.67],[.25,.72],[.15,.70]],[[.62,.04],[.66,.15]],[[.39,.31],[.42,.20],[.92,.20],[.87,.33]],[[.46,.41],[.84,.41]],[[.36,.56],[.94,.56]],[[.56,.57],[.53,.72],[.47,.84],[.35,.94]],[[.72,.57],[.72,.84],[.76,.90],[.91,.90],[.95,.80]]])stroke(ln,2.475,2.04);
   const door=(side,rot)=>{
    const u=[-side*Math.cos(rot),0,-Math.sin(rot)],n=[-side*Math.sin(rot),0,Math.cos(rot)],v=(x,y,z)=>[side*leaf+u[0]*x+n[0]*z,y,-.145+u[2]*x+n[2]*z],inw=side===1,rect=(g,p)=>g.quad(...(inw?p.slice().reverse():p)),h=sill+.018,t=head-.018,L=leaf-.015,d=.07,f=[v(0,h,0),v(L,h,0),v(L,t,0),v(0,t,0)],b=[v(0,h,-d),v(L,h,-d),v(L,t,-d),v(0,t,-d)],dr=part('doors');
    rect(dr,f);rect(dr,b.slice().reverse());for(let i=0;i<4;i++){const j=(i+1)%4;rect(dr,[f[j],f[i],b[i],b[j]]);}
    const cx=L-.145,cy=h+(t-h)*.61,boss=(nm,sides,rings)=>{const g=part(nm),p=(rg,i)=>{const a=i/sides*TAU+Math.PI/2;return v(cx+rg[0]*Math.cos(a),cy+rg[1]*Math.sin(a),rg[2]);};for(let j=1;j<rings.length;j++)for(let i=0;i<sides;i++)rect(g,[p(rings[j-1],i),p(rings[j-1],i+1),p(rings[j],i+1),p(rings[j],i)]);const tp=rings.at(-1),m=v(cx,cy,tp[2]);for(let i=0;i<sides;i++){const a=p(tp,i),b2=p(tp,i+1);g.tri(m,inw?b2:a,inw?a:b2);}};
    boss('iron',6,[[.131,.133,.002],[.131,.133,.014]]);boss('patina',16,[[.088,.088,.014],[.080,.080,.038],[.054,.054,.064],[.021,.021,.073]]);
    const ol=[[0,-.082],[.021,-.057],[.020,-.018],[.007,.019],[-.010,.018],[-.018,-.027],[-.016,-.061]],g=part('pull'),a=ol.map(([x,y])=>v(cx+x,cy+y,.074)),q=ol.map(([x,y])=>v(cx+x,cy+y,.093));
    for(let i=1;i+1<q.length;i++)g.tri(q[0],inw?q[i+1]:q[i],inw?q[i]:q[i+1]);for(let i=0;i<a.length;i++){const j=(i+1)%a.length;rect(g,[a[i],a[j],q[j],q[i]]);}
   };
   door(-1,Math.PI/3);door(1,0);
   const pal={threshold:['#96352d',20],doors:['#a1312d',20],stone:['#bebeb2',10],brick:['#989c92',18],board:['#925f34',20],lettering:['#cdb97e',20],iron:['#575b57',37],patina:['#484d49',37],pull:['#6d6e65',37]};
   for(const [nm,g] of meshes){const [col,mat]=pal[nm];engine.add(prefix+nm,g,root,col,[mat,167,0,.8]);}
  }
 };
}
{
 const prefix='jingyuan-four-gate-',centre=[-124.941,231.910],angle=-1.56443;
 const place=Y.CAMPUS?.features.find(f=>f.properties.pickId===168)?.properties;
 if(place){place.label='静园四院';place.architecture={...place.architecture,summary:'从静园东路望向四院西门，灰砖门垛之间的朱门敞开，红门槛两端立着浅色石门枕，右侧木牌题“四院”。'};place.references=[...(place.references||[]),{title:'四院门前 · 北京大学燕京学堂',url:'https://yenchingacademy.pku.edu.cn/info/1040/4633.htm'}];}
 Y.JingyuanFourGate={
  collisionPart:k=>k===prefix+'sill'?'stair':['piers','timber','pillows'].some(p=>k===prefix+p)?'wall':null,
  emit(engine){
   const parts=new Map(),tf=M.transform([centre[0],0,centre[1]],[1,1,1],angle),mesh=n=>(parts.has(n)||parts.set(n,new G.Geometry()),parts.get(n)),box=(n,x,y,z,w,h,d)=>addBox(mesh(n),x,y,z,w,h,d),face=(n,x,y,z,w,h)=>mesh(n).quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z]);
   for(const side of [-1,1]){
    const x=side*1.64;box('piers',x,1.93,0,.80,4.10,1.08);
    for(let r=1;r<35;r++){const y=r*.112;face('joints',x,y,.541,.80,.006);for(const d of r%2?[-.19,.19]:[0])face('joints',x+d,y-.056,.542,.006,.105);}
    for(const [y,w,h] of [[3.42,.84,.10],[3.63,.90,.12],[3.81,.96,.12]])box('coping',x,y,0,w,h,1.1+(w-.8));
    box('timber',side*1.071,1.61,-.10,.212,3.14,.235);
    const leaf=mesh('timber'),u=[-side*.30,-.954],n=[side*.954,-.30],v=(l,y,t)=>[side*.965+l*u[0]+t*n[0],y,-.14+l*u[1]+t*n[1]],a=[v(0,.22,0),v(.98,.22,0),v(.98,2.984,0),v(0,2.984,0)],b=[v(0,.22,.065),v(.98,.22,.065),v(.98,2.984,.065),v(0,2.984,.065)],add=q=>leaf.quad(...(side===-1?q:q.reverse()));
    add(a);add(b.slice().reverse());for(let i=0;i<4;i++){const j=(i+1)%4;add([a[j],a[i],b[i],b[j]]);}
    const knob=mesh('pulls'),high=mesh('patina'),ol=(r,h,z,cy=1.80)=>Array.from({length:12},(_,i)=>v(.84+r*Math.cos(i*Math.PI/6),cy+h*Math.sin(i*Math.PI/6),z)),rgs=[ol(.094,.159,-.006),ol(.082,.14,-.023),ol(.052,.079,-.075,1.83),ol(.023,.041,-.099,1.83)];
    for(let j=1;j<rgs.length;j++)for(let i=0;i<12;i++){const k=(i+1)%12,q=[rgs[j-1][i],rgs[j-1][k],rgs[j][k],rgs[j][i]];(j===3?high:knob).quad(...(side===-1?q:q.reverse()));}
    const drp=[v(.84,1.84,-.103),v(.868,1.80,-.108),v(.847,1.667,-.077),v(.817,1.702,-.086)];high.quad(...(side===-1?drp:drp.reverse()));
    const px=side*1.075,st=mesh('pillows'),pr=[[-.09,.145,.21],[.27,.145,.21],[.33,.12,.18],[.38,.15,.20],[.48,.11,.152],[.59,.08,.12],[.64,.05,.066]],rg=([y,w,d])=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([a,b])=>[px+a*w,y,.27+b*d]);
    for(let i=1;i<pr.length;i++){const a2=rg(pr[i-1]),b2=rg(pr[i]);for(let j=0;j<4;j++){const k=(j+1)%4;st.quad(a2[k],b2[k],b2[j],a2[j]);}}st.quad(...rg(pr.at(-1)));
   }
   box('sill',0,.13,.088,1.94,.17,.21);box('beam',0,3.12,-.085,2.52,.28,.36);box('beam',0,3.59,0,3.27,.67,.55);box('beam',0,4.00,0,4.42,.16,1.58);
   for(const s of [-1,1]){face('green',s*1.22,3.63,.281,.245,.275);for(const dx of [-.055,0,.055])face('ochre',s*1.22+dx,3.63,.283,.011,.259);for(const dy of [-.06,0,.06])face('ochre',s*1.22,3.63+dy,.284,.23,.010);}
   const crest=(nm,w,z,d)=>{const a=Array.from({length:17},(_,i)=>{const t=i/8-1;return[w*t,3.77-d*Math.pow(Math.max(0,1-t*t),.45),z];});for(let i=1;i<a.length;i++)mesh(nm).quad(a[i-1],a[i],[a[i][0],3.83,z],[a[i-1][0],3.83,z]);};
   crest('ochre',.68,.286,.32);crest('green',.65,.289,.286);crest('cream',.61,.292,.248);crest('paint-red',.57,.295,.206);crest('ground-paint',.52,.298,.172);
   const paint=(nm,path,w,z)=>{const g=mesh(nm);for(let i=1;i<path.length;i++){const [a,b]=[path[i-1],path[i]],dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy),p=(v,s)=>[v[0]-s*w*dy/n,v[1]+s*w*dx/n,z];g.quad(p(a,-1),p(b,-1),p(b,1),p(a,1));}};
   for(const p of [[[-.47,3.71],[-.29,3.67],[-.08,3.65],[.19,3.657],[.42,3.69]],[[-.075,3.65],[-.106,3.70],[-.083,3.752],[-.055,3.78]],[[-.103,3.701],[-.17,3.732],[-.225,3.732]],[[-.09,3.733],[-.02,3.744],[.04,3.775]]])paint('paint-dark',p,.006,.301);
   for(let i=-7;i<=7;i++){const x=i*.224;box('beam',x,3.887,.510,.13,.14,.55);face('ochre',x,3.887,.787,.119,.093);paint('green',[[x-.03,3.917],[x+.032,3.917],[x+.032,3.866],[x-.005,3.866],[x-.005,3.891]],.005,.789);}
   const disk=(nm,x,y,z,r,n)=>{const p=t=>[x+r*Math.cos(t),y+r*Math.sin(t),z],m=mesh(nm);for(let i=0;i<n;i++)m.tri([x,y,z],p(i*TAU/n),p((i+1)*TAU/n));};
   for(const s of [-1,1])disk('ochre',s*.49,3.11,.098,.093,8);
   const roof=mesh('roof'),tiles=mesh('tiles'),ht=t=>4.07+.94*t*t;
   for(const s of [-1,1]){
    for(let i=0;i<5;i++){const t=i/5,u=(i+1)/5,z=s*(1-t)*.97,v=s*(1-u)*.97,pts=[[-2.20,ht(t),z],[2.20,ht(t),z],[2.20,ht(u),v],[-2.20,ht(u),v]];roof.quad(...(s===1?pts:pts.reverse()));for(let col=-9;col<=9;col++){const x=col*.231,p=(s2,k)=>[x+.088*Math.cos(k*Math.PI/5),ht(s2)+.078*Math.sin(k*Math.PI/5),s*(1-s2)*.97];for(let k=0;k<5;k++){const q=[p(t,k+1),p(t,k),p(u,k),p(u,k+1)];tiles.quad(...(s===1?q:q.reverse()));}}}
    for(const end of [-1,1]){const x=2.195*end;for(let i=0;i<5;i++){const t=i/5,u=(i+1)/5,z=s*.97*(1-t),v=s*.97*(1-u),q=[[x,4,z],[x,4,v],[x,ht(u),v],[x,ht(t),z]];roof.quad(...(s===end?q:q.reverse()));}}
   }
   for(let i=-9;i<=9;i++){disk('tiles',i*.231,4.074,.975,.093,10);disk('coping',i*.231,4.074,.978,.045,8);}
   box('coping',0,5.045,0,4.42,.15,.16);box('board',1.64,2.49,.566,.44,.82,.052);box('ochre',-1.64,2.49,.563,.53,.39,.042);
   const emb=mesh('seal');for(let i=0;i<16;i++){const arc=(k,r)=>[-1.64+r*Math.cos(k*Math.PI/8),2.55+r*Math.sin(k*Math.PI/8),.587];emb.quad(arc(i,.046),arc(i+1,.046),arc(i+1,.034),arc(i,.034));}
   const st={北:['40 49','02 42','05 45','60 68 79 98 97','93 65'],京:['40 51','02 92','24 74 76 26 24','56 59 49','38 19','68 89'],大:['04 94','51 54 36 09','54 76 99'],学:['10 22','40 51','80 62','04 03 93 94','25 75 56','56 59 49','07 97'],燕:['02 92','31 34','61 64','04 24 26 06 04','44 74 76 46 44','85 94','88 78','18 09','38 49','58 69','78 89'],堂:['50 53','10 22','90 72','04 03 93 94','25 75 76 26 25','08 98','57 59','09 99']};
   for(const [j,ch] of Array.from('北京大学燕京学堂').entries())for(const path of st[ch]){const pts=path.split(' ').map(s=>[-1.64+(j-3.5)*.052+(Number(s[0])/9-.5)*.045,2.449+(.5-Number(s[1])/9)*.045]);for(let i=1;i<pts.length;i++){const [a,b]=[pts[i-1],pts[i]],dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy),v=(p,s)=>[p[0]-s*.0023*dy/n,p[1]+s*.0023*dx/n,.587];emb.quad(v(a,-1),v(b,-1),v(b,1),v(a,1));}}
   const four=[[[.12,.13],[.12,.90]],[[.12,.14],[.88,.14],[.87,.88]],[[.40,.15],[.39,.39],[.33,.53],[.22,.63]],[[.59,.15],[.59,.48],[.63,.54],[.79,.53]],[[.12,.84],[.87,.84]]],yuan=[[[.10,.93],[.10,.14],[.31,.14],[.19,.42],[.30,.55],[.30,.67],[.25,.72],[.15,.70]],[[.62,.04],[.66,.15]],[[.39,.31],[.42,.20],[.92,.20],[.87,.33]],[[.46,.41],[.84,.41]],[[.36,.56],[.94,.56]],[[.56,.57],[.53,.72],[.47,.84],[.35,.94]],[[.72,.57],[.72,.84],[.76,.90],[.91,.90],[.95,.80]]];
   for(const [sts,cy] of [[four,2.65],[yuan,2.34]])for(const ln of sts)for(let i=1;i<ln.length;i++){const [a,b]=[ln[i-1],ln[i]],dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy),p=(v,s)=>[1.64+.255*(v[0]-.5)+s*.009*dy/n,cy+.255*(.5-v[1])+s*.009*dx/n,.595];mesh('letters').quad(p(a,-1),p(b,-1),p(b,1),p(a,1));}
   const wood=mesh('vine-stems');wood.plantSeasons=15;let seed=168031;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;},lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
   const twig=(a,b,ra,rb)=>{const ax=M.norm(M.sub(b,a)),ac=M.norm(M.cross(ax,Math.abs(ax[2])<.85?[0,0,1]:[1,0,0])),al=M.cross(ax,ac),ns=[ac,al,M.mul(ac,-1),M.mul(al,-1)];for(let i=0;i<4;i++){const j=(i+1)%4;wood.quad(M.add(a,M.mul(ns[i],ra)),M.add(a,M.mul(ns[j],ra)),M.add(b,M.mul(ns[j],rb)),M.add(b,M.mul(ns[i],rb)));}};
   const blade=(p,s,ag,l,w,sh)=>{const g=mesh(sh),dx=s*Math.cos(ag),dy=Math.sin(ag),bd=.014+.018*rnd(),v=(ln,wd,z)=>[p[0]+ln*dx-wd*dy,p[1]+ln*dy+wd*dx,p[2]+z],md=v(l*.43,0,bd),tp=v(l,0,-.015),lf=v(l*.38,w,0),rt=v(l*.38,-w,-.006);for(const f of [[p,rt,md],[md,rt,tp],[p,md,lf],[md,tp,lf]])g.tri(...f);g.plantSeasons=7;};
   for(const s of [-1,1])for(let sm=0;sm<3;sm++){
    const rz=[.40,-.11,.10][sm],ey=(s===1?4.01:3.66)-sm*.53,ln=.034+rnd()*.06;let a=[s*(2.09+sm*.065),s<0?-.081:-.086,rz];
    for(let j=1;j<=13;j++){const t=j/13,x=2.062+sm*.023+.047*Math.sin(t*9+sm)+ln*t,z=sm===0?.45+.123*Math.sin(t*2.96):rz+.19*t+.04*Math.sin(t*13+sm),b=[s*x,ey*t,z];twig(a,b,.010+.014*(1-t),.009+.013*(1-t));const st2=lerp(a,b,.32+.32*rnd()),rc=.14+.19*rnd(),af=sm===0&&j%4===0,en=[st2[0]+s*(af?-.14:rc),st2[1]+.11+.24*rnd(),af?.625:st2[2]+.08+.09*rnd()],md=lerp(st2,en,.52);md[1]+=.044;twig(st2,md,.007,.0045);twig(md,en,.0045,.002);for(let k=1;k<=5;k++){const f=k/6,org=f<.52?lerp(st2,md,f/.52):lerp(md,en,(f-.52)/.48),ang=(k%2?.66:-.92)+(rnd()-.5)*.54,sh=rnd()<.38?'vine-light':'vine-shade';blade(org,s,ang,.072+.056*rnd(),.024+.018*rnd(),sh);}a=b;}
   }
   const cols={piers:['#939287',18],joints:['#aaa79a',10],coping:['#a19c8f',10],pillows:['#c0b9a2',10],sill:['#9b3a35',20],timber:['#9e3630',20],'vine-stems':['#685740',6],'vine-light':['#74804c',45],'vine-shade':['#4f6943',45],cream:['#c8b794',20],'paint-red':['#a4563d',20],'ground-paint':['#a9aa91',20],'paint-dark':['#575b49',20],pulls:['#49483f',37],patina:['#786347',37],seal:['#98513a',20],beam:['#83342b',20],roof:['#676a68',10],tiles:['#85847b',10],green:['#455f50',20],ochre:['#b49b63',20],board:['#a77945',20],letters:['#ddc286',20]};
   for(const [nm,g] of parts){const [col,mat]=cols[nm];engine.add(prefix+nm,g,tf,col,[mat,168,0,mat===45?0:.78],mat===45?[0,-2,1,1]:undefined);}
  }
 };
}
{
 const bankKey='site-walk-kang741-bank',northKey='kang741-channel-north-water',southKey='kang741-channel-south-water',deckKey='site-walk-kang741-deck';
 const by=id=>Y.CAMPUS.features.find(f=>f.properties.pickId===id),[a,b]=by(741).geometry.coordinates,length=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length,ring=id=>by(id).geometry.coordinates[0];
 const portal=(id,st,en)=>{const r=ring(id),k=r.findIndex(p=>p[0]===st&&p[1]===en),p=r[k],q=r[k+1],d=Math.hypot(q[0]-p[0],q[1]-p[1]);return[(p[0]+q[0])/2,(p[1]+q[1])/2,(q[0]-p[0])/d,(q[1]-p[1])/d];};
 const n=portal(280,-441.76,-66.276),s=portal(278,-434.637,-29.802),mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
 const rows=[[n[0],n[1],1.09,.82,.82,-1.05,-.55,280,.02,1,n[2],n[3]],[-441.15,-64.6,1.48,.93,.93,-.87,-.55,280],[-442.55,-61.1,1.85,1.02,1.02,-.79,-.55,280],[mid[0]+1.5*uz,mid[1]-1.5*ux,2.07,1.05,1.05,-.79,-.55,280,.02,1,ux,uz],[mid[0]-1.5*uz,mid[1]+1.5*ux,2.07,1.05,1.05,-.79,-.55,280,.02,1,ux,uz],[-443.35,-51.1,1.9,.95,.95,-.76,-.55,280],[-442.55,-47.4,1.85,.79,.86,-.70,-.55,280],[-441.32,-44.2,1.78,.52,.78,-.62,-.55,280],[-440.55,-42.1,1.74,0,.69,-.55,-.55,280],[-439.92,-40.4,1.68,0,.67,-.42,-.42,0],[-439.43,-39.15,1.67,0,.67,-.45,-.45,278],[-438.52,-36.3,1.65,.58,.72,-.59,-.45,278],[-437.47,-33.2,1.60,.83,.83,-.67,-.45,278],[s[0],-30.702,1.32,.82,.82,-.77,-.45,278],[s[0],s[1],1.29,1.03,1.03,-.95,-.45,278,-.45,1]].map(([x,z,r,w,core,bed,level,pool,top=.02,weight=1,dx=1,dz=0])=>({x,z,r,w,core,bed,level,pool,top,weight,dx,dz}));
 const offset=(q,w)=>[q.x+q.dx*w,q.z+q.dz*w],shape=f=>[...rows.map(q=>offset(q,-q[f])),...rows.slice().reverse().map(q=>offset(q,q[f]))],polygon=pts=>({type:'Polygon',coordinates:[[...pts,pts[0]]]});
 const corridor=polygon(shape('r')),bedArea=polygon(shape('core')),bounds=[-447,-68,-433,-29],inside=(x,z)=>x>bounds[0]&&x<bounds[2]&&z>bounds[1]&&z<bounds[3],contains=(x,z)=>inside(x,z)&&F.inside([x,z],corridor);
 const rimCuts=rows.slice(1).map((q,i)=>[offset(rows[i],-rows[i].r),offset(rows[i],rows[i].r),offset(q,q.r),offset(q,-q.r)]),northCollar=rimCuts[0].map(p=>p.slice()),southCollar=rimCuts.at(-1).map(p=>p.slice());
 northCollar[0][1]-=.001;northCollar[1][1]-=.001;southCollar[2][1]+=.001;southCollar[3][1]+=.001;
 const deckLocal=(x,z)=>[(x-a[0])*ux+(z-a[1])*uz,-(x-a[0])*uz+(z-a[1])*ux],vertex=(q,t,h,w=0)=>[q.x+t*q.dx,h,q.z+t*q.dz,w],mix=(a2,b2,t)=>a2+(b2-a2)*t;
 const sourceSection=q=>{const toe=q.pool?q.w:q.core*.70;return[vertex(q,-q.r,q.top,q.weight),vertex(q,-toe,q.level),vertex(q,0,q.bed),vertex(q,toe,q.level),vertex(q,q.r,q.top,q.weight)];};
 const section=(p,q,u)=>{
  const [l,ll,bed,lr,r]=p.map((v,j)=>v.map((x,k)=>mix(x,q[j][k],u)));
  const side=(toe,rim,sg)=>{const ph=bed[2]*.81+sg*1.45,sp=Math.sin(ph)*.055,br=Math.max(0,1-Math.abs(deckLocal(bed[0],bed[2])[1])/2.8);return[0,.23+sp,.63+.7*sp,.85-.45*sp,1].map(t=>{const env=4*t*(1-t),f=t*t*(3-2*t),rl=env*(.024*Math.sin(ph+3*t)+.012*Math.sin(1.7*ph-t)+.045*br),cv=Math.max(0,Math.min(1,1-t+.19*env*Math.sin(.57*ph+sg)));return[mix(toe[0],rim[0],t),mix(toe[1],rim[1],f)+rl,mix(toe[2],rim[2],t),rim[3]*f,cv];});};
  return [...side(ll,l,-1).reverse(),[...bed,1],...side(lr,r,1)];
 };
 const faces=[],waters=new Map([[280,[]],[278,[]]]),tri=(o,a2,b2,c2)=>{if(Math.abs((b2[0]-a2[0])*(c2[2]-a2[2])-(b2[2]-a2[2])*(c2[0]-a2[0]))>1e-8)o.push([a2,b2,c2]);};
 for(let i=1;i<rows.length;i++){const a2=rows[i-1],b2=rows[i],pa=sourceSection(a2),pb=sourceSection(b2),steps=Math.ceil(Math.hypot(b2.x-a2.x,b2.z-a2.z)/1.4);let p=section(pa,pb,0);for(let k=1;k<=steps;k++){const q=section(pa,pb,k/steps);for(let j=1;j<p.length;j++){tri(faces,p[j-1],q[j-1],q[j]);tri(faces,p[j-1],q[j],p[j]);}p=q;}if(a2.pool&&a2.pool===b2.pool){const w=waters.get(a2.pool),v=(r,sd)=>vertex(r,sd*r.w,r.level);tri(w,v(a2,-1),v(b2,-1),v(b2,1));tri(w,v(a2,-1),v(b2,1),v(a2,1));}}
 for(const [q,nr] of [[rows[0],true],[rows.at(-1),false]]){const src=sourceSection(q),pr=section(src,src,0),ord=nr?pr.reverse():pr;for(let i=1;i<ord.length;i++){const a2=ord[i-1],b2=ord[i],loA=[a2[0],q.bed,a2[2],0],loB=[b2[0],q.bed,b2[2],0];if(a2[1]>q.bed)faces.push([a2,loA,b2]);if(b2[1]>q.bed)faces.push([loA,loB,b2]);}}
 const geometry=(fs,wt=false)=>{const m=new G.Geometry();for(const f of fs)m.tri(...f.map(p=>p.slice(0,3)),wt?[[0,0],[1,0],[1,1]]:f.map(p=>[p[4]??1,p[3]]));return m;};
 let cachedSoil=null;
 Y.KangqiaoChannel={bankKey,deckKey,northKey,southKey,cuts:{bounds,cutPolygons:rimCuts},bedArea,contains,reset(){cachedSoil=null;},
  onDeck:(x,z)=>{if(!inside(x,z))return false;const [s,t]=deckLocal(x,z);return s>=0&&s<=length&&Math.abs(t)<=1;},
  deckOffset:(x,z)=>{const s=deckLocal(x,z)[0];return.12+.07*Math.max(0,Math.min(1,s/.72,(length-s)/.72));},
  oldShore:k=>k==='water280-ground-section-280'||k==='water278-natural-bank'||k==='water278-submerged-side',
  trimShore(key,vs){const q=key==='water280-ground-section-280'?northCollar:southCollar;return new Float32Array(Y.Water244.createClip([...q,q[0]])({v:vs}).v);},
  finishBank(v,height){
   const nms=new Map(),ids=[];
   for(let i=0;i<v.length;i+=24){if(v[i+4]<=.02)continue;for(let k=0;k<3;k++){const j=i+k*8,oth=i+(k+1)%3*8,lst=i+(k+2)%3*8,id=[v[j],v[j+1],v[j+2]].map(x=>Math.round(x*10000)).join(','),a2=M.sub(v.subarray(oth,oth+3),v.subarray(j,j+3)),b2=M.sub(v.subarray(lst,lst+3),v.subarray(j,j+3)),ag=Math.atan2(Math.hypot(...M.cross(a2,b2)),M.dot(a2,b2)),sum=nms.get(id)||[0,0,0];for(let n2=0;n2<3;n2++)sum[n2]+=v[i+3+n2]*ag;nms.set(id,sum);ids.push([j,id]);}}
   for(const [i,id] of ids){let nm=M.norm(nms.get(id));const bl=Math.max(0,(v[i+7]-.84)/.16);if(bl>0&&v[i+2]<-30.75){const x=v[i],z=v[i+2],r=.04,adj=M.norm([height(x-r,z)-height(x+r,z),2*r,height(x,z-r)-height(x,z+r)]);nm=M.norm(nm.map((y,k)=>mix(y,adj[k],Math.min(1,bl))));}v.set(nm,i+3);}
   for(let i=7;i<v.length;i+=8)v[i]=-16384;
  },
  emit(engine){engine.add(bankKey,geometry(faces),M.identity(),'#c6d3b4',[0,0,0,0]);for(const [id,w] of waters)engine.add(id===280?northKey:southKey,geometry(w,true),M.identity(),'#689a91',[4,id,0,0]);},
  sectionAt(x,z){
   if(!contains(x,z))return null;if(!cachedSoil){const m=geometry(faces),tr=Y.CampusTerrain;cachedSoil=tr?.ready?tr.warp(bankKey,m).v:m.v;}
   let top=null;for(let i=0;i<cachedSoil.length;i+=24){const p=cachedSoil,dx=x-p[i],dz=z-p[i+2],ux2=p[i+8]-p[i],uz2=p[i+10]-p[i+2],vx=p[i+16]-p[i],vz=p[i+18]-p[i+2],det=ux2*vz-uz2*vx;if(Math.abs(det)<1e-9)continue;const u=(dx*vz-dz*vx)/det,v=(ux2*dz-uz2*dx)/det;if(u>=-1e-7&&v>=-1e-7&&u+v<=1.0000001)top=Math.max(top??-Infinity,p[i+1]+u*(p[i+9]-p[i+1])+v*(p[i+17]-p[i+1]));}
   return top;
  }
 };
}
{
 const treeId=850298,original=[-437,-65],crownHeight=18,bridge=Y.CAMPUS.features.find(f=>f.properties.pickId===741);
 if(bridge){
  const [west,east]=bridge.geometry.coordinates,len=Math.hypot(east[0]-west[0],east[1]-west[1]),ux=(east[0]-west[0])/len,uz=(east[1]-west[1])/len,pt=(s,t)=>[west[0]+ux*s-uz*t,west[1]+uz*s+ux*t];
  const st=(original[0]-west[0])*ux+(original[1]-west[1])*uz,root=pt(st,-2.12);
  const grassTuft=()=>{const g=new G.Geometry(),rand=M.rng(741251),turn=Math.PI*(3-Math.sqrt(5));g.plantSeasons=7;for(let i=0;i<24;i++){const az=i*turn+.44*rand(),dx=Math.cos(az),dz=Math.sin(az),rad=.013*rand(),rc=.11+.17*rand(),h=.12+.20*rand(),w=.007+.004*rand(),curl=(.12+.30*rand())*h,sw=(rand()-.5)*.06,at=(t,w2)=>[dx*(rad+rc*t*t)-dz*(w2+sw*t*t),h*(2*t-t*t)-curl*t*t,dz*(rad+rc*t*t)+dx*(w2+sw*t*t)],a=at(0,-w*.6),b=at(0,w*.6),c=at(.35,-w),d=at(.35,w),e=at(.71,-w*.64),f=at(.71,w*.64);g.quad(a,b,d,c);g.quad(c,d,f,e);g.tri(e,f,at(1,0));}return g;};
  Y.KangqiaoBankPlants={treeId,
   fitRow(key,rows,i){const lx=(original[0]-root[0])/crownHeight,lz=(original[1]-root[1])/crownHeight;for(const j of [i,i+4,i+8]){rows[j]+=rows[j+1]*lx;rows[j+2]+=rows[j+1]*lz;}rows[i+12]=root[0];rows[i+13]=Y.Landscape42.elevation(...root);rows[i+14]=root[1];if(key.endsWith('-wood'))rows[i+22]=6;},
   describe:tree=>({...tree,point:root.slice(),crownRadius:(tree.crownRadius??tree.height*.5)+Math.hypot(original[0]-root[0],original[1]-root[1]),basis:'康桥东侧北肩的斜干与涂白见于2017年和2026年实景。树干根位、倾角和既有树冠的对应为拟合，树种未确定。'}),
   shrubLeaf(g,p,ang,l,w,rs){const x=Math.cos(ang),z=Math.sin(ang),at=(t,sd,h)=>[p[0]+x*t*l-z*sd,p[1]+rs*t+h,p[2]+z*t*l+x*sd],a=at(.30,w*.52,.012),b=at(.30,-w*.52,.009),c=at(.62,w*.43,.015),d=at(.62,-w*.43,.011);g.tri(p,a,b);g.quad(a,c,d,b);g.tri(c,at(.90,0,-.012),d);},
   emit(engine,{twigs,bankLeaves}){
    const rnd=M.rng(7412017),base=Y.Landscape42.elevation,herbs=grassTuft(),ch=Y.KangqiaoChannel;
    const plant=(nm,g,s,t,w,h,yw,col,mat)=>{const [x,z]=pt(s,t),sh=nm==='ground-leaves'?ch?.sectionAt(x,z):null,y=Number.isFinite(sh)?sh-.006:base(x,z)+.028;engine.add('kangqiao-bank-'+nm,g,M.transform([x,y,z],[w,h,w],yw),col,[mat,0,0,0],[0,-2,1,1]);};
    [[-2.76,-2.55,1.52,1.55],[-1.50,-2.29,1.33,1.63],[-.43,-2.63,1.37,1.38],[-2.55,2.66,1.19,1.26],[-.87,2.47,1.26,1.34],[len+.90,3.05,1.12,1.23]].forEach(([s,t,w,h],i)=>{const yw=rnd()*TAU;plant('stems',twigs,s,t,w,h,yw,'#675e4c',6);plant('leaf-sprays',bankLeaves,s,t,w,h,yw,['#597747','#48663c','#526d42'][i%3],45);});
    for(const [s,t,al,ac,cnt,sc] of [[-1.53,-1.95,1.31,.43,11,1.43],[-1.18,2.18,1.18,.54,10,1.30],[len+1.16,-1.94,.83,.41,7,1.22],[len+1.19,2.13,.85,.48,8,1.34]])for(let i=0;i<cnt;i++){const a=2.40*i+.24*rnd(),r=Math.sqrt((i+.5)/cnt),sz=sc*(.79+.30*rnd());plant('ground-leaves',herbs,s+Math.cos(a)*r*al,t+Math.sin(a)*r*ac,sz,sz,rnd()*6.28,i%3?'#597845':'#677f46',45);}
    if(!ch)return;
    for(const [e,lo,hi,cnt] of [[false,-4.50,-1.78,14],[true,-3.77,-1.70,10],[false,1.68,3.68,11],[true,1.73,4.94,16]])for(let i=0;i<cnt;i++){const t=lo+(hi-lo)*(i+.12+.76*rnd())/cnt;let inn=len*.5,out=e?len+2:-2;for(let j=0;j<12;j++){const mid=(inn+out)*.5;if(ch.contains(...pt(mid,t)))inn=mid;else out=mid;}const dp=.07+.33*rnd(),s=inn+(e?-dp:dp),sz=.75+.34*rnd(),h=.72+.30*rnd();plant('ground-leaves',herbs,s,t,sz,h,rnd()*6.28,i%4?'#75844c':'#647943',45);}
   }
  };
 }
}
{
 const feat=Y.CAMPUS?.features?.find(f=>f.properties?.id==='way/679485581'&&f.properties.pickId===245),ol=feat?.geometry?.type==='Polygon'&&feat.geometry.coordinates?.[0];
 if(ol?.length===17&&ol.every(p=>p?.length===2&&p.every(Number.isFinite))&&ol[0][0]===ol[16][0]&&ol[0][1]===ol[16][1]){
  const ring=ol.slice(0,-1),level=0,bankKey='minghe245-earth-bank',convex=poly=>poly.every(([x,z],i)=>{const [u,v]=poly[(i+1)%poly.length],[s,t]=poly[(i+2)%poly.length];return(u-x)*(t-v)-(v-z)*(s-u)>1e-6;}),count=ring.length;
  const inward=ring.map(([x,z],i)=>{const [nx,nz]=ring[(i+1)%count],l=Math.hypot(nx-x,nz-z);return[(z-nz)/l,(nx-x)/l];});
  const offset=w=>ring.map(([x,z],i)=>{const a=inward[(i+count-1)%count],b=inward[i],m=w/(1+a[0]*b[0]+a[1]*b[1]);return[x+m*(a[0]+b[0]),z+m*(a[1]+b[1])];});
  const outer=offset(-.70),inner=offset(.70),closed=[...outer,outer[0]],bounds=[Math.min(...outer.map(p=>p[0])),Math.min(...outer.map(p=>p[1])),Math.max(...outer.map(p=>p[0])),Math.max(...outer.map(p=>p[1]))],cut={bounds,cutPolygons:[outer.slice(5,14),[...outer.slice(13),...outer.slice(0,6)]]};
  if(cut.cutPolygons.every(convex)){
   let leg;const fk=(v,i)=>[0,8,16].map(k=>[v[i+k],v[i+k+1],v[i+k+2]].join(',')).sort().join('/');
   Y.MinghePond={bankKey,level,cut,contains:(x,z)=>x>=bounds[0]&&x<=bounds[2]&&z>=bounds[1]&&z<=bounds[3]&&F.insideRing([x,z],closed),
    trimEdge(src){if(!leg){const old=new Float32Array(G.ribbon(ol,1.1,.25,false).v);leg=new Set();for(let i=0;i<old.length;i+=24)leg.add(fk(old,i));}const pcs=[];let fr=0;for(let i=0;i<src.length;i+=24){if(src[i]<bounds[0]||src[i]>bounds[2]||src[i+2]<bounds[1]||src[i+2]>bounds[3]||!leg.has(fk(src,i)))continue;if(i>fr)pcs.push(src.subarray(fr,i));fr=i+24;}if(!fr)return src;pcs.push(src.subarray(fr));const res=new Float32Array(pcs.reduce((s,p)=>s+p.length,0));let o=0;for(const p of pcs){res.set(p,o);o+=p.length;}return res;},
    emit(engine){const m=new G.Geometry(),lys=[[outer,.02,1],[ring,level,0],[inner,-.20,1]],vx=(ly,i)=>{const [ln,h,wt]=lys[ly],[x,z]=ln[i];return[[x,h,z],[0,wt]];},tri=(a,b,c)=>m.tri(a[0],b[0],c[0],[a[1],b[1],c[1]]);for(let j=0;j<2;j++)for(let i=0;i<count;i++){const n=(i+1)%count,a=vx(j,i),b=vx(j,n),c=vx(j+1,n),d=vx(j+1,i);tri(a,c,b);tri(a,d,c);}engine.add(bankKey,m,M.identity(),'#c6d3b4',[0,0,0,0]);}
   };
  }
 }
}
{
 const porch='058-south-porch-provisional-',boxes=porch+'box',west=porch+'west-along-wall-ramp',doors='058-main-058-face-2-058-window-0-058-photo-entrance-infill-box',prefix='old-biology-entry-',sourceKeys=new Set([boxes,west]);
 const angle=Math.atan2(3.620,92.808),cs=Math.cos(angle),sn=Math.sin(angle),origin=[96.25+45.7*cs+19.05*sn,65.788-45.7*sn+19.05*cs];
 const back=4,toe=5.47,top=.68,grade=.08,half=7.87,inner=2.76,strip=.91,rise=(top-grade)/3,going=(toe-back)/3,point=(x,z)=>[origin[0]+cs*x+sn*z,origin[1]-sn*x+cs*z];
 const outer=toe+2.50,apronRing=[point(-half,toe),point(half,toe),point(half,outer),point(-half,outer)],bed=.026,road=.12;
 const pathMouth=s=>{const a=[144.802,107.359],b=[143.905,83.143],du=(b[0]-a[0])*cs-(b[1]-a[1])*sn,ds=(b[0]-a[0])*sn+(b[1]-a[1])*cs,x0=(a[0]-origin[0])*cs-(a[1]-origin[1])*sn,s0=(a[0]-origin[0])*sn+(a[1]-origin[1])*cs,x=x0+(s-s0)*du/ds,hw=Math.hypot(du,ds)/Math.abs(ds);return[point(x-hw,s),point(x+hw,s)];};
 const nearMouth=pathMouth(outer),farMouth=pathMouth(outer+1.4),rings=[apronRing,[nearMouth[0],nearMouth[1],farMouth[1],farMouth[0]]],corners=rings.flat();
 const apronCut={cutPolygons:rings,bounds:[0,1].map(i=>Math.min(...corners.map(p=>p[i]))).concat([0,1].map(i=>Math.max(...corners.map(p=>p[i]))))};
 const solid=(g,x0,x1,z0,z1,h0,h1,bt)=>{const a=[x0,h0,z0],b=[x1,h0,z0],c=[x1,h1,z1],d=[x0,h1,z1],e=[x0,bt,z0],f=[x1,bt,z0],h=[x1,bt,z1],i=[x0,bt,z1];g.quad(a,d,c,b);g.quad(e,f,h,i);g.quad(a,b,f,e);g.quad(b,c,h,f);g.quad(c,d,i,h);g.quad(d,a,e,i);};
 Y.OldBiologyEntry={sourceKeys,point,apronCut,handles:k=>sourceKeys.has(k)||k===porch+'cyl8_1'||k===doors||k.startsWith(prefix),
  fit(key,src,geom){
   if(!sourceKeys.has(key))return null;
   if(key===west){if(src.length!==28||src[21]!==188)return null;const g=new G.Geometry(),[[x,l],[y,h]]=[[-16.2,.03],[-8.05,.68]],a=[x,l,1],b=[y,h,1],c=[y,h,2.7],d=[x,l,2.7],e=[x,0,1],f=[y,0,1],i=[y,0,2.7],j=[x,0,2.7];g.quad(a,d,c,b);g.quad(e,f,i,j);g.quad(a,b,f,e);g.quad(b,c,i,f);g.quad(c,d,j,i);g.quad(d,a,e,j);return{geometry:g,data:src,count:1,spatial:Y.Visibility.prepare(src,g)};}
   const kept=[];let rem=0;for(let i=0;i<src.length;i+=28){const w=Math.hypot(src[i],src[i+2]),d=Math.hypot(src[i+8],src[i+10]),lv=src[i+5]/.17,n=Math.round(lv);if(src[i+21]===188&&src[i+20]===24&&Math.abs(w-15.74)<.001&&Math.abs(d-.38)<.001&&n>=1&&n<=4&&Math.abs(lv-n)<.001){rem++;continue;}kept.push(...src.subarray(i,i+28));}
   if(!rem)return null;if(rem!==4)throw Error('Review old biology south tread dimensions');const data=Float32Array.from(kept);return{geometry:geom,data,count:data.length/28,spatial:Y.Visibility.prepare(data,geom)};
  },
  emit(engine){
   const granite=new G.Geometry(),slips=new G.Geometry();
   for(const [lo,hi] of [[-half,-inner-strip/2],[-inner+strip/2,inner-strip/2],[inner+strip/2,half]])for(let i=0;i<3;i++)solid(granite,lo,hi,back+i*going,back+(i+1)*going,top-i*rise,top-i*rise,0);
   for(const x of [-inner,inner])solid(slips,x-strip/2,x+strip/2,back,toe,top,grade,0);
   const m=M.transform([origin[0],0,origin[1]],[1,1,1],angle),paved=(rg,nr,fr)=>{const v=rg.map(([x,z],i)=>[x,i<2?nr:fr,z]);return new G.Geometry().quad(v[0],v[3],v[2],v[1]);};
   engine.add(prefix+'treads',granite,m,'#a5a7a2',[10,188,0,.65]);engine.add(prefix+'inclined-stone',slips,m,'#c9c9bf',[10,188,0,.65]);
   engine.add('site-walk-old-biology-forecourt',paved(apronRing,bed,bed),M.identity(),'#76736e',[15,188,0,.65]);engine.add('site-walk-old-biology-path-mouth',paved(rings[1],bed,road),M.identity(),'#cbc7b7',[7,0,0,0]);
  },
  routeRibbon(start,end){
   const g=new G.Geometry(),dx=end[0]-start[0],dz=end[1]-start[1],ln=Math.hypot(dx,dz);if(!ln)return g;
   const ed=[.9,-.9].map(w=>[start[0]-dz*w/ln,start[1]+dx*w/ln]),dp=p=>(p[0]-origin[0])*sn+(p[1]-origin[1])*cs,ax=dx*sn+dz*cs;if(ax>=0)return G.ribbon([start,end],1.8,.32);
   const sec=(at,y)=>ed.map(p=>{const t=Math.max(0,Math.min(1,(at-dp(p))/ax));return[p[0]+t*dx,.32+y,p[1]+t*dz];}),join=(a,b)=>g.quad(a[0],b[0],b[1],a[1]);
   let prev=sec(Infinity,0),off=0;for(let n=0;n<3;n++){const at=toe-n*going,lo=sec(at,off);join(prev,lo);off=(n+1)*rise;prev=sec(at,off);join(lo,prev);}join(prev,sec(-Infinity,off));return g;
  },
  collisionPart(key,r,i){if(r[i+21]!==188)return null;if(key===west||key.startsWith(prefix))return'stair';if(key===porch+'cyl8_1')return'wall';if(key===doors)return r[i+5]<.08?'stair':'wall';if(key!==boxes)return null;const h=r[i+5],w=Math.hypot(r[i],r[i+2]);if(Math.abs(h-.68)<.001&&(Math.abs(w-16.1)<.001||Math.abs(w-.2)<.001))return'stair';if(r[i+20]===9||Math.abs(w-.98)<.001&&h>3)return'wall';return null;}
 };
}
{
 Y.PerimeterMasonryDetails={
  coping(){const g=new G.Geometry(),sec=[[-.485,-.56],[.485,-.56],[.514,-.26],[.514,.42],[.478,.67],[.15,1.48],[-.15,1.48],[-.478,.67],[-.514,.42],[-.514,-.26]],at=(x,[z,y])=>[x,y,z];for(let i=0;i<sec.length;i++){const a=sec[i],b=sec[(i+1)%sec.length];g.quad(at(-.5,a),at(.5,a),at(.5,b),at(-.5,b));g.tri([-.5,.3,0],at(-.5,a),at(-.5,b));g.tri([.5,.3,0],at(.5,b),at(.5,a));}return g;},
  emit(engine){
   const f=Y.CAMPUS.features.find(f=>f.properties.pickId===763);if(!f)return;
   const [gx,gz]=f.geometry.coordinates,road=Y.CAMPUS.features.find(f=>f.properties.id==='way/628032111')?.geometry.coordinates,j=road?.findIndex(p=>Math.hypot(p[0]-gx,p[1]-gz)<.01);if(!(j>0&&j<road.length-1))return;
   const a=road[j-1],b=road[j+1],root=M.transform([gx,.12,gz],[1,1,1],Math.atan2(b[0]-a[0],b[1]-a[1])),box=G.box(),tube=G.cylinder(12);
   const add=(nm,gm,x,y,z,w,h,d,col,mat)=>engine.add('southwest-booth-'+nm,gm,M.multiply(root,M.transform([x,y,z],[w,h,d])),col,[mat,763,0,0]),pan=(x,y,z,w,h,d,col,mat)=>add('joinery',box,x,y,z,w,h,d,col,mat);
   const cr='#d3d1bc',sl='#999588',fr='#c5c8be';
   pan(-2.77,1.90,2.014,.76,1.20,.028,'#546360',5);for(const x of [-3.15,-2.77,-2.39])pan(x,1.90,2.039,.052,1.27,.052,fr,29);for(const y of [1.28,1.68,2.52])pan(-2.77,y,2.04,.81,.056,.054,fr,29);
   pan(-2.77,1.235,2.055,.91,.058,.128,sl,21);pan(-2.70,.755,2.012,2.29,.996,.027,cr,24);pan(-1.536,.755,0,.031,.996,3.97,cr,24);pan(-2.70,1.27,2.028,2.29,.032,.050,sl,21);pan(-1.525,1.27,0,.047,.032,3.98,sl,21);
   pan(-2.70,2.91,2.105,2.64,.225,.10,'#dbdfd6',29);pan(-3.975,2.91,.025,.09,.225,4.20,'#d5dbd2',29);pan(-2.70,2.79,2.10,2.65,.024,.122,'#b5b8ae',29);pan(-2.70,.18,2.074,2.47,.24,.15,'#978e82',21);pan(-1.50,.18,0,.11,.24,4.22,'#978e82',21);
   const px=-1.64,pz=2.076;add('downpipe',tube,px,.31,pz,.045,2.50,.045,'#e3e2d6',24);for(const y of [.56,1.55,2.61])add('downpipe',tube,px,y,pz,.054,.036,.054,'#b9b8ad',29);
  }
 };
}

// 20. JiayuanFocus, LangrunNorthFootbridge, LangrunNorthPath, LangrunWestBank, LangrunGarden, ChangchunFootbridge
{
 const owner=181,sill=2.20/.8520306930049945,doorPlane=-36.75,front=-40.45,shellKey='v30-clipped-181-jiayuan-#a8aaa4|1|0',glassKey='v30-clipped-181-jiayuan-#546c76|5|0';
 const shared=new Set(['v30-box','v30-plane','v30-recessFrametrue','v30-recessFramefalse']),handles=k=>shared.has(k)||k===shellKey||k===glassKey;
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
  A:['1.25,9.05 4.55,.85 5.45,.85 8.75,9.05','2.55,6.2 7.45,6.2'],Y:['.95,.85 5,5.25 9.05,.85','5,5.1 5,9.05'],
  U:['1.7,.85 1.7,6.6 2.2,8.15 3.5,9 6.5,9 7.8,8.15 8.3,6.6 8.3,.85'],
  N:['1.7,9.05 1.7,.85 2.15,.85 8.15,9.05 8.35,9.05 8.35,.85'],
  C:['8.4,2.3 7.4,1.3 6,.85 4.1,.85 2.8,1.5 1.95,2.9 1.65,4.7 1.9,6.8 2.85,8.25 4.1,9 6.2,9 7.35,8.55 8.4,7.45'],
  T:['.8,.85 9.2,.85','5,.9 5,9.05'],E:['8,.85 2,.85 2,9.05 8,9.05','2,4.8 7.25,4.8']
 };
 function textMesh(word,glyphs,height,pitch,width,depth,brushStyle=false){
  const g=new G.Geometry(),total=(word.length-1)*pitch,unit=(a,b)=>{const x=b[0]-a[0],y=b[1]-a[1],n=Math.hypot(x,y);return n?[x/n,y/n]:[0,0];};
  for(let i=0;i<word.length;i++){
   const sts=glyphs[word[i]];if(!sts)continue;
   for(const path of sts){
    const pts=path.split(' ').map(pr=>{const [x,y]=pr.split(',').map(Number);return[(i*pitch-total/2)+(x-5)*height/10,(5-y)*height/10];});
    if(brushStyle&&pts.length===2){const [a,b]=pts;pts.splice(1,0,[.58*a[0]+.42*b[0],.58*a[1]+.42*b[1]]);}
    const left=[],right=[];
    for(let j=0;j<pts.length;j++){const p=pts[j],pv=pts[Math.max(0,j-1)],nx=pts[Math.min(pts.length-1,j+1)],a=unit(pv,p),b=unit(p,nx),kx=-a[1]-b[1],ky=a[0]+b[0],tg=j===pts.length-1?a:b,off=width*.5/Math.max(.8,Math.abs(-kx*tg[1]+ky*tg[0])),t=brushStyle?(j===0?.56:j===pts.length-1?.34:1.15):1;left.push([p[0]+kx*off*t,p[1]+ky*off*t]);right.push([p[0]-kx*off*t,p[1]-ky*off*t]);}
    const fc=(a,b,c,d)=>g.quad([...a,depth],[...b,depth],[...c,depth],[...d,depth]),sd=(a,b)=>g.quad([...a,0],[...b,0],[...b,depth],[...a,depth]);
    for(let j=1;j<pts.length;j++){const a=left[j-1],b=right[j-1],c=right[j],d=left[j];fc(a,b,c,d);sd(b,c);sd(d,a);}
    sd(left[0],right[0]);sd(right.at(-1),left.at(-1));
   }
  }
  return g;
 }
 const modelFrame=()=>{const f=Y.CAMPUS.features.find(f=>f.properties.pickId===owner),fr=Y.ArchitectureAdapter.frame(f.geometry,0);return M.multiply(M.transform([fr.centre[0],0,fr.centre[1]],[(fr.w-.15)/96.5,.8520306930049945,(fr.d-.15)/85.92500000074506],fr.r),M.transform([0,0,-3.33750000037253],[1,1,1],0));};
 Y.JiayuanFocus={handles,
  emit(engine,cube=G.box()){
   const root=modelFrame(),south=38.75,east=43.75,place=(k,g,x,y,z,w,h,d,c,m,a=0)=>engine.add('jiayuan181-focus-'+k,g,M.multiply(root,M.transform([x,y,z],[w,h,d],a)),c,[m,owner,0,0]),box=(x,y,z,w,h,d,c,m=9)=>place('gallery-metal',cube,x,y,south+z,w,h,d,c,m);
   place('south-script',textMesh('家园食堂',brush,1.65,2.36,.125,.082,true),0,15.55,south+.617,1,1,1,'#eeeae0',9);
   place('south-building-english',textMesh('ZHENG GE RU BUILDING',roman,.36,.27,.031,.039),36.75,19.98,south+.057,1,1,1,'#655747',9);
   place('south-door-name',textMesh('南门',block,.42,.55,.033,.032),0,5.43,south-.247,1,1,1,'#ebe8dc',9);
   place('balcony-title',textMesh('家园食堂',block,2.09,2.26,.16,.105),east+.022,21.08,-32.95,1,1,1,'#e4e2d8',9,Math.PI/2);
   place('balcony-english',textMesh('JIA YUAN CANTEEN',roman,.56,.57,.042,.068),east+.022,19.52,-32.95,1,1,1,'#e4e2d8',9,Math.PI/2);
   for(const z of [-36.8,-34.95,-30.95,-29.1]){for(const y of [9.65,15.4]){place('slit-surround',cube,east+.031,y,z,.062,4.50,.71,'#343b39',9);place('slit-pane',cube,east+.075,y,z,.03,4.30,.56,'#526c74',5);place('slit-surround',cube,east+.103,y-.56,z,.04,.075,.56,'#353f40',9);}place('slit-sill',cube,east+.056,12.53,z,.11,1.34,.62,'#b9b7a8',24);}
   const spans=[[-24.6,-20.2],[-18.2,-13.8],[-11.8,-7.4],[-5.4,5.4],[7.4,11.8],[13.8,18.2],[20.2,24.6]],panels=new G.Geometry(),lights=new G.Geometry(),tube='#aeb5ad';
   const lamp=(x,y,z,r)=>{for(let i=0;i<12;i++){const a=TAU*i/12,b=TAU*(i+1)/12;lights.tri([x,y,z],[x+r*Math.cos(a),y,z+r*Math.sin(a)],[x+r*Math.cos(b),y,z+r*Math.sin(b)]);}};
   for(const [l,r] of spans){
    const w=r-l,mid=(l+r)/2,bays=Math.round(w/1.8);for(let j=0;j<bays;j++){const lf=l+w*j/bays+.018,rt=l+w*(j+1)/bays-.018;for(const [bk,ft] of [[-1.51,-.56],[-.53,.48]])panels.quad([lf,14.004,bk],[rt,14.004,bk],[rt,14.004,ft],[lf,14.004,ft]);if(j%2===0)lamp((lf+rt)/2,13.997,-.10,.113);}
    box(mid,8.82,-.44,w,.08,.08,tube);box(mid,8.35,-.44,w,.047,.055,tube);const posts=Math.ceil(w/1.8);for(let i=0;i<=posts;i++)box(l+.055+(w-.11)*i/posts,8.40,-.44,.047,.85,.06,tube);
    const rb=Math.round(w/1.7);for(let i=1;i<rb;i++)box(l+w*i/rb,10.24,-1.294,.083,4.45,.068,'#9fa49d');box(mid,10.68,-1.294,w,.087,.068,'#9fa49d');
   }
   place('soffit-panels',panels,0,0,south,1,1,1,'#c7bfae',24);place('soffit-lamps',lights,0,0,south,1,1,1,'#f0deb1',24);
   const brick='#81837f',pale='#c5c4b9',metal='#454d4d',glass='#506267',bx=(k,l,r,lo,hi,n,s,c,m)=>place('north-'+k,cube,(l+r)/2,(lo+hi)/2,(n+s)/2,r-l,hi-lo,s-n,c,m);
   const wall=(l,r,lo,hi,n,s,c=brick)=>bx('brick',l,r,lo,hi,n,s,c,27),stone=(l,r,lo,hi,n,s)=>bx('cladding',l,r,lo,hi,n,s,pale,24),frame=(l,r,lo,hi,n,s)=>bx('frames',l,r,lo,hi,n,s,metal,29),pane=(l,r,lo,hi,n,s,c=glass)=>bx('panes',l,r,lo,hi,n,s,c,28);
   const west=-35.5,first=-14.25,last=31.35,eastN=35.9,slot=15.25,header=12.35,slots=[-28.55,-26.0,-23.45,-20.90,-18.35],slit=.91,uW=-22.05,end=-8.13;
   wall(-40.95,40.95,18.96,19.08,-38.75,-36.53);wall(-40.95,40.95,0,19.03,-36.57,-36.41);wall(-40.95,-40.73,0,19.03,-38.76,-36.43);wall(40.73,40.95,0,19.03,-38.76,-36.43);wall(-43.74,43.74,19.0,22.805,-38.79,-38.74);
   bx('floor',first,last,sill-.16,sill,-39.4200,doorPlane+.08,'#bdbdb4',24);wall(west,eastN,header,slot,front,-36.58);stone(west-.06,eastN+.06,slot,slot+.14,front-.10,-37.40);
   bx('wing-bases',west,first,0,3.83,front,-38.44,pale,24);bx('wing-bases',last,eastN,0,3.83,front,-38.44,pale,24);
   let ed=west;for(const x of slots){wall(ed,x-slit/2,3.83,header,front,front+1.22);pane(x-slit/2,x+slit/2,3.83,header,-38.53,-38.48,'#3f5053');stone(x-slit/2,x+slit/2,6.27,7.60,front+.14,front+.54);ed=x+slit/2;}
   wall(ed,first,3.83,header,front,front+1.22);wall(last,eastN,3.83,header,front,front+1.22);
   for(const [l,r] of [[-40.95,west],[eastN,40.95]]){const x=(l+r)/2,w=.82;wall(l,x-w/2,sill,19,-38.79,-36.58);wall(x+w/2,r,sill,19,-38.79,-36.58);stone(l,r,0,sill,-38.81,-36.58);for(const y of [4.65,11.03])stone(x-w/2,x+w/2,y,y+1.24,-38.76,-37.85);pane(x-w/2,x+w/2,sill,19,-38.16,-38.10);}
   for(const [l,r] of [[west,-34.4],[-33.56,-32.3],[-31.5,-30.24],[-29.44,-28.18],[-27.38,-26.12],[-25.32,-24.06],[-23.26,uW]])wall(l,r,slot,19,-38.77,-36.58);
   pane(west,uW,slot,19,-37.88,-37.82);pane(uW,eastN,slot,19,-37.91,-37.85,'#657578');pane(uW,end,slot+.14,18.97,-39.94,-39.87,'#738588');pane(end-.07,end,slot+.14,18.97,-39.87,-37.89);
   for(const [l,r,n] of [[uW,end,-40.00],[end,eastN,-37.97]]){const cnt=Math.round((r-l)/1.75);for(let i=0;i<=cnt;i++){const x=l+(r-l)*i/cnt;frame(x-.046,x+.046,slot+.14,19,n,n+.10);}frame(l,r,16.80,16.89,n,n+.10);}
   for(let i=0;i<=8;i++){
    const x=first+5.70*i;bx('pier-feet',x-.58,x+.58,sill,4.86,front,front+.87,pale,24);wall(x-.51,x+.51,4.86,header,front,front+.80);if(i===8)break;
    const rt=x+5.70,mid=x+2.85,l=x+.51,r=rt-.51,dr=i===2,gap=dr?1.91:r-l;
    bx('doors',x,rt,sill,6.28,doorPlane,doorPlane+.07,dr?'#405054':'#4b5b5f',28);
    for(const xx of [l,mid,r])frame(xx-.043,xx+.043,sill,6.32,doorPlane-.054,doorPlane+.07);frame(l,r,5.30,5.40,doorPlane-.065,doorPlane+.07);
    if(dr){for(const xx of [mid-gap/2,mid+gap/2])frame(xx-.046,xx+.046,sill,5.34,doorPlane-.065,doorPlane+.07);for(const xx of [mid-.12,mid+.12])frame(xx-.024,xx+.024,sill+.94,sill+1.46,doorPlane-.16,doorPlane-.054);}
    stone(l,r,6.21,9.16,front+.55,-36.59);for(const yy of [7.15,8.18])frame(l,r,yy,yy+.032,front+.537,front+.557);frame(mid-.018,mid+.018,6.23,9.14,front+.537,front+.557);
    pane(l,r,9.16,header,doorPlane,doorPlane+.07);for(const xx of [l,mid,r])frame(xx-.043,xx+.043,9.16,header,doorPlane-.05,doorPlane+.07);
   }
  },
  fit(key,rows,sp,geom){
   if(!handles(key))return null;const inv=M.inverse(modelFrame());
   if(shared.has(key)){const rem=[];for(let i=0;i<rows.length;i+=28){if(rows[i+21]!==owner)continue;const [x,y,z]=M.apply(inv,[rows[i+12],rows[i+13],rows[i+14],1]);if(Math.abs(x)<40&&y>2&&y<21&&z<-38.9&&z>-39.4)rem.push(i/28);}return rem.length?dropRows(rows,sp,geom,new Set(rem)):null;}
   if(rows.length!==28||rows[21]!==owner)return null;const old=geom.v,msh=new G.Geometry(),planes=[p=>p[8]+40.95,p=>40.95-p[8],p=>-36.58-p[10],p=>19.0-p[9]];let ch=false;
   for(let i=0;i<old.length;i+=24){
    const tri=[0,8,16].map(j=>{const v=Array.from(old.slice(i+j,i+j+8));return[...v,...M.apply(inv,[v[0],v[1],v[2],1]).slice(0,3)];});
    if(planes.some(d=>tri.every(v=>d(v)<=1e-5))){msh.v.push(...old.slice(i,i+24));continue;}
    let core=tri;const pcs=[];
    for(const dist of planes){if(!core.length)break;const inn=[],out=[];let a=core.at(-1),da=dist(a);for(const b of core){const db=dist(b);if(da*db<0){const q=a.map((v,k)=>v+(b[k]-v)*da/(da-db));inn.push(q);out.push(q);}if(db>=0)inn.push(b);if(db<=0)out.push(b);a=b;da=db;}if(out.length>=3)pcs.push(out);core=inn;}
    if(core.length<3){msh.v.push(...old.slice(i,i+24));continue;}
    ch=true;for(const poly of pcs)for(let j=2;j<poly.length;j++){const t=[poly[0],poly[j-1],poly[j]].map(v=>v.slice(0,8));if(Math.hypot(...M.cross(M.sub(t[1].slice(0,3),t[0]),M.sub(t[2].slice(0,3),t[0])))>1e-8)msh.v.push(...t.flat());}
   }
   if(!ch)return null;if(!msh.v.length)return{geometry:geom,data:new Float32Array(),spatial:new Float32Array(),count:0};
   return {data:rows,geometry:msh,spatial:Y.Visibility.prepare(rows,msh),count:1};
  }
 };
}
{
 const source='way/1568420011',deckKey='langrun-north-footbridge-deck',ends=[[-130.249,-553.840],[-122.068,-554.828]];
 const dx=ends[1][0]-ends[0][0],dz=ends[1][1]-ends[0][1],length=Math.hypot(dx,dz),ux=dx/length,uz=dz/length,deckHeight=.76,soffit=.60,approachLength=6.5;
 const coord=(t,side)=>[ends[0][0]+t*ux-side*uz,ends[0][1]+t*uz+side*ux],section=end=>[coord(end*length,1),coord(end*length,-1)],atH=([x,z],y)=>[x,y,z];
 Y.LangrunNorthFootbridge={source,deckKey,ends,section,deckHeight,approachLength,
  onDeck:(x,z)=>{const rx=x-ends[0][0],rz=z-ends[0][1],t=rx*ux+rz*uz;return t>=-1e-6&&t<=length+1e-6&&Math.abs(rz*ux-rx*uz)<=1.000001;},
  approachHeight:(d,x,z,t)=>{const rd=t.ground(x,z)+.12;return deckHeight+(rd-deckHeight)*Math.min(1,Math.abs(d)/approachLength);},
  emit(engine,terrain){
   const top=new G.Geometry(),shell=new G.Geometry(),w=section(0).map(p=>atH(p,deckHeight)),e=section(1).map(p=>atH(p,deckHeight));top.quad(w[0],e[0],e[1],w[1]);
   const sts=[0,.48,length-.48,length],row=(t,bd)=>[1,-1].map(s=>{const p=coord(t,s);return atH(p,bd?Math.min(soffit,terrain.ground(...p))-.08:soffit);});
   for(let i=0;i<sts.length-1;i++){const br=i!==1,A=row(sts[i],br),B=row(sts[i+1],br),cap=p=>atH([p[0],p[2]],deckHeight);shell.quad(cap(A[0]),A[0],B[0],cap(B[0]));shell.quad(cap(B[1]),B[1],A[1],cap(A[1]));shell.quad(A[1],B[1],B[0],A[0]);if(br){const out=i===0?A:B,inn=i===0?B:A,ed=row(i===0?sts[i+1]:sts[i],false);if(i===0){shell.quad(cap(out[1]),out[1],out[0],cap(out[0]));shell.quad(ed[0],inn[0],inn[1],ed[1]);}else{shell.quad(cap(out[0]),out[0],out[1],cap(out[1]));shell.quad(ed[1],inn[1],inn[0],ed[0]);}}}
   engine.add(deckKey,top,M.identity(),'#c4c1b3',[10,218,0,0]);engine.add('langrun-north-footbridge-shell',shell,M.identity(),'#a6a497',[10,218,0,0]);
  },
  guides(graph){const res={};for(const ed of graph.edges){if(ed.source!==source)continue;const lms=[ed.points[0],ed.points.at(-1)].map(([x,z])=>Math.max(0,Math.min(length,(x-ends[0][0])*ux+(z-ends[0][1])*uz))).sort((a,b)=>a-b),[A,B]=lms.map(t=>[.9,-.9].map(s=>atH(coord(t,s),deckHeight)));res[ed.id]=[A[0],B[0],B[1],A[0],B[1],A[1]].flat();}return res;}
 };
}
{
 const source='way/595764205',continuation='way/1568420010',key='site-walk-langrun-north-path',first=612,deck=620,dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 const bends=[[[-134.178,-522.584]],[[-125.253,-525.970]],[[-119.446,-530.501]],[[-118.805,-531.589],[-118.566,-533.099]],[[-118.968,-534.920]],[[-121.026,-540.816]],[[-122.110,-542.548],[-130.488,-551.331]],[[-130.933,-552.596],[-130.249,-553.840]],[[-122.068,-554.828]],[[-115.056,-568.985]]];
 const feature=()=>Y.CAMPUS?.features.find(f=>f.properties.pickId===218&&f.properties.id===source),plan=f=>!f||f.properties.id!==source||f.properties.pickId!==218?null:{type:'LineString',coordinates:[f.geometry.coordinates[0],...bends.flat(),...f.geometry.coordinates.slice(bends.length+1)]};
 const sig=(v,i)=>[0,2,8,10,16,18].map(k=>v[i+k]).join('/');let layout;
 const sections=()=>{
  if(layout)return layout;const f=feature(),b=Y.LangrunNorthFootbridge,line=plan(f).coordinates,old=G.ribbon(f.geometry.coordinates,2,.12).v,last=bends.flat().length+1,west=bends.slice(0,deck-first).flat().length,s=[0];
  for(let i=1;i<line.length;i++)s.push(s.at(-1)+dist(line[i-1],line[i]));
  const cross=line.slice(0,last+1).map(([x,z],i)=>{if(i===west||i===west+1)return b.section(i-west);if(i<=1||i===last){const j=(i<=1?i:bends.length+1)*48;return[[old[j],old[j+2]],[old[j+40],old[j+42]]];}const a=line[i-1],c=line[i+1],l=dist(a,c);let nx=(a[1]-c[1])/l,nz=(c[0]-a[0])/l;if(i===west-2||i===west-1){const ag=(i===west-2?-10:35)*Math.PI/180;nx=Math.cos(ag);nz=Math.sin(ag);}return[[x+nx,z+nz],[x-nx,z-nz]];});
  const ids=bends.flatMap((v,i)=>v.map(()=>first+i));ids.push(first+bends.length);const segs=[];
  for(let i=1;i<last;i++){if(i===west)continue;const ref=i<west?s[west]:s[west+1],ln=s[i+1]-s[i],n=Math.ceil(ln/1.5),ts=Array.from({length:n+1},(_,j)=>j/n),cut=(ref+(i<west?-1:1)*b.approachLength-s[i])/ln;if(cut>1e-7&&cut<1-1e-7&&!ts.some(t=>Math.abs(t-cut)<1e-7))ts.push(cut);ts.sort((a,b)=>a-b);segs.push({id:ids[i],west:i<west,rows:ts.map(t=>({distance:Math.abs(s[i]+ln*t-ref),sides:cross[i].map((q,j)=>lerp(q,cross[i+1][j],t))}))});}
  const bef=Float32Array.from(old.slice(48,(bends.length+1)*48)),trs=new Set();for(let i=0;i<bef.length;i+=24)trs.add(sig(bef,i));
  return layout={segments:segs,triangles:trs,last};
 };
 const graded=(row,t)=>row.sides.map(([x,z])=>[x,Y.LangrunNorthFootbridge.approachHeight(row.distance,x,z,t),z]);
 const surface=(tr,id)=>{const g=new G.Geometry();for(const seg of sections().segments){if(id!=null&&seg.id!==id)continue;let pv;for(const row of seg.rows){let sd=graded(row,tr);if(id!=null)sd=[lerp(sd[0],sd[1],.05),lerp(sd[0],sd[1],.95)].map(([x,y,z])=>[x,y+.20,z]);if(pv)g.quad(pv[0],sd[0],sd[1],pv[1]);pv=sd;}}return g;};
 Y.LangrunNorthPath={plan,key,
  extend(g){if(!g||g.edges[deck]?.source!==source)return g;const nodes=g.nodes.slice(),edges=g.edges.slice();for(let i=0;i<bends.length;i++){const id=first+i,e=edges[id];if(e.source!==source||i&&e.a!==edges[id-1].b)throw Error('Review Langrun north path graph');const pts=[nodes[e.a].p,...bends[i]],ln=pts.slice(1).reduce((s,p,j)=>s+dist(p,pts[j]),0);edges[id]={...e,source:id===deck?Y.LangrunNorthFootbridge.source:id>deck?continuation:source,points:pts,length:ln};for(const nid of [e.a,e.b]){const n=nodes[nid];nodes[nid]={...n,p:nid===e.b?pts.at(-1):n.p,links:n.links.map(l=>l.edge===id?{...l,cost:ln}:l)};}}for(let i=deck+2;edges[i]?.source===source;i++)edges[i]={...edges[i],source:continuation};return{...g,nodes,edges};},
  removeOriginal(v){if(!feature())return v;const {triangles}=sections(),rem=[];for(let i=0;i<v.length;i+=24){if(v[i]<-170||v[i]>-105||v[i+2]<-583||v[i+2]>-486)continue;if(triangles.has(sig(v,i)))rem.push(i);}if(!rem.length)return v;if(rem.length!==triangles.size)throw Error('Incomplete Langrun north road archive');const out=new Float32Array(v.length-rem.length*24);let fr=0,to=0;for(const i of rem){out.set(v.subarray(fr,i),to);to+=i-fr;fr=i+24;}out.set(v.subarray(fr),to);return out;},
  approaches(t){const b=Y.LangrunNorthFootbridge;return[true,false].map(w=>{const rows=new Map();for(const s of sections().segments)if(s.west===w)for(const r of s.rows)if(r.distance<=b.approachLength+.00001)rows.set(r.distance.toFixed(5),{distance:r.distance,sides:graded(r,t)});return[...rows.values()].sort((a,b)=>a.distance-b.distance);});},
  guide(k,t){if(!k.startsWith('route-'))return null;const id=Number(k.slice(6));if(!Number.isInteger(id)||id<=first||id>=first+bends.length||id===deck||!feature())return null;return{v:Float32Array.from(surface(t,id).v)};},
  emit(e,t){if(feature())e.add(key,surface(t),M.identity(),'#cbc7b7',[7,0,0,0]);}
 };
}
{
 const water=Y.CAMPUS?.features?.find(f=>f.properties.id==='relation/11794417'&&f.properties.pickId===3);
 if(water){
  const polygon=water.geometry.coordinates[0],source=polygon[0],first=73,last=83;
  if(source[first]?.[0]!==-138.943||source[last]?.[0]!==-114.1)throw Error('Review the Langrun west bank source');
  const surveyed=[[-138.943,-506.750],[-133.213,-514.512],[-128.763,-518.764],[-124.971,-521.174],[-121.273,-522.406],[-118.797,-524.061],[-116.867,-527.769],[-116.089,-531.467],[-116.474,-535.208],[-119.600,-541.993],[-123.238,-546.656],[-128.524,-552.052],[-129.045,-555.572],[-133.093,-561.679],[-134.169,-562.045],[-140.421,-561.690],[-141.873,-562.567],[-142.795,-564.877],[-143.171,-568.097],[-142.479,-572.638],[-140.891,-575.725],[-137.961,-577.923],[-135.416,-578.479],[-133.119,-578.068],[-130.531,-575.114],[-129.472,-572.616],[-127.781,-562.567],[-127.235,-561.024],[-123.613,-556.494],[-122.614,-553.207],[-121.154,-551.930],[-118.720,-552.485],[-116.559,-555.417],[-114.100,-560.147]];
  const ring=[...source.slice(0,first),...surveyed,...source.slice(last+1)];
  water.geometry={...water.geometry,coordinates:[[ring,...polygon.slice(1)],...water.geometry.coordinates.slice(1)]};
  const join=pcs=>{const v=new Float32Array(pcs.reduce((n,p)=>n+p.length,0));let at=0;for(const p of pcs){v.set(p,at);at+=p.length;}return v;};
  const tri=(m,a,b,c)=>{if((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0])>0)m.tri(a,c,b);else m.tri(a,b,c);},strip=(m,a,b)=>{for(let i=1;i<a.length;i++){tri(m,a[i-1],b[i-1],b[i]);tri(m,a[i-1],b[i],a[i]);}};
  const bds=poly=>[Math.min(...poly.map(p=>p[0])),Math.min(...poly.map(p=>p[1])),Math.max(...poly.map(p=>p[0])),Math.max(...poly.map(p=>p[1]))];
  const cut=poly=>{let area=0;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];area+=a[0]*b[1]-a[1]*b[0];}return{bounds:bds(poly),cutPolygons:[area>0?poly:poly.slice().reverse()]};};
  const bank=t=>{const m=new G.Geometry(),bg=first-1,en=first+surveyed.length;let pv;for(let i=bg;i<=en;i++){const p=ring[i],a=ring[i-1],b=ring[i+1],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),jn=i===bg||i===en,d=jn?[-.55,-.19,0,.55]:[-.72,-.19,0,.35],rw=d.map((s,j)=>{const x=p[0]-s*dz/l,z=p[1]+s*dx/l,h=t.height(x,z);return[x,jn?h+.25:j===0?h+.032:j===1?.56:j===2?.5:h+.015,z];});if(pv)strip(m,pv,rw);pv=rw;}return Float32Array.from(m.v);};
  const exposed=(src,t)=>{
   const fs=[];for(let i=0;i<src.length;i+=24){const v=src.subarray(i,i+24),ps=[0,8,16].map(j=>[v[j],v[j+2]]),n=[v[3],v[4],v[5]];if(n[1]<1e-7)continue;fs.push({v,ps,level:([x,z])=>v[1]-(n[0]*(x-v[0])+n[2]*(z-v[2]))/n[1],b:bds(ps)});}
   return join(fs.map((f,i)=>{let vis=f.v;for(let j=0;j<fs.length&&vis.length;j++){const g=fs[j];if(i===j||f.b[0]>=g.b[2]||f.b[1]>=g.b[3]||f.b[2]<=g.b[0]||f.b[3]<=g.b[1])continue;const dh=g.ps.map((p,k)=>g.v[k*8+1]-f.level(p));if(Math.max(...dh)<1e-6&&(j>i||Math.min(...dh)<-1e-6))continue;const up=[];for(let k=0;k<3;k++){const m=(k+1)%3,a=g.ps[k],b=g.ps[m],h=dh[k],nx=dh[m];if(h>=-1e-6)up.push(a);if(h*nx<0&&Math.abs(h)>1e-6&&Math.abs(nx)>1e-6){const tt=h/(h-nx);up.push([a[0]+tt*(b[0]-a[0]),a[1]+tt*(b[1]-a[1])]);}}if(up.length>=3)vis=t.cutFootprint(vis,cut(up));}return vis;}));
  };
  Y.LangrunWestBank={join,
   sheet:()=>({v:Float32Array.from(F.surface(water.geometry,.5).v)}),
   trim(src){const fc=(v,i)=>[0,8,16].map(j=>[v[i+j],v[i+j+1],v[i+j+2]].join(',')).sort().join('/'),rem=new Set();for(const [ol,en] of [[source,last],[ring,first+surveyed.length-1]]){const rb=Float32Array.from(G.ribbon(ol,1.1,.25,false).v);for(let i=(first-1)*48;i<(en+1)*48;i+=24)rem.add(fc(rb,i));}const pcs=[];let fr=0;for(let i=0;i<src.length;i+=24){if(src[i]<-150||src[i]>-109||src[i+2]<-581||src[i+2]>-497||!rem.has(fc(src,i)))continue;pcs.push(src.subarray(fr,i));fr=i+24;}if(!fr)return src;pcs.push(src.subarray(fr));return join(pcs);},
   surfaces(t){let rm=bank(t);const msh=new G.Geometry(),pav=[];for(const rws of Y.LangrunNorthPath?.approaches(t)||[]){let pv;for(const rw of rws){const toes=rw.sides.map(([x,y,z],sd)=>{const op=rw.sides[1-sd],dx=x-op[0],dz=z-op[2],w=Math.hypot(dx,dz),rs=Math.max(0,y-t.height(x,z)-.035),rc=Math.min(.84,.12+rs*1.15),u=x+dx/w*rc,v=z+dz/w*rc;return[u,t.height(u,v)+.032,v];});if(pv){const cs=[pv.sides[0],rw.sides[0],rw.sides[1],pv.sides[1]].map(p=>[p[0],p[2]]);pav.push(cut(cs.slice(0,3)),cut([cs[0],cs[2],cs[3]]));for(const sd of [0,1])strip(msh,[pv.sides[sd],pv.toes[sd]],[rw.sides[sd],toes[sd]]);}pv={sides:rw.sides,toes};}}let sh=Float32Array.from(msh.v);for(const ar of pav){rm=t.cutFootprint(rm,ar);sh=t.cutFootprint(sh,ar);}return exposed(join([rm,sh]),t);}
  };
 }
}
{
 const road=Y.CAMPUS.features.find(f=>f.properties.pickId===472),[south,island]=road.geometry.coordinates,length=Math.hypot(island[0]-south[0],island[1]-south[1]);
 const axis=[(island[0]-south[0])/length,(island[1]-south[1])/length],right=[-axis[1],axis[0]],yaw=Math.atan2(-axis[0],-axis[1]);
 const topKey='water3-bridge309-top-472',shellKey='water3-bridge309-shell-472',railKey='langrun-bridge-balustrades',jointKey='langrun-bridge-paving-joints';
 const smooth=t=>(t=Math.max(0,Math.min(1,t)),t*t*(3-2*t)),world=(t,s=0)=>[south[0]+axis[0]*t+right[0]*s,south[1]+axis[1]*t+right[1]*s],local=(x,z)=>{const dx=x-south[0],dz=z-south[1];return[dx*axis[0]+dz*axis[1],dx*right[0]+dz*right[1]];};
 const marker=world(length+7.6,-.82),spanStart=5.7,spanEnd=length-4.1,knots=[0,...Array.from({length:8},(_,i)=>(i+1)*spanStart/8),spanEnd,...Array.from({length:8},(_,i)=>spanEnd+(length-spanEnd)*(i+1)/8)];
 const width=t=>road.properties.width/2+.71*smooth(Math.min(t/4.3,(length-t)/3.6));
 const grade=(t,s,g)=>{const end=t<length/2?0:length,en=world(end,Math.max(-road.properties.width/2,Math.min(road.properties.width/2,s))),bk=.12+g(...en),wt=smooth(t<spanStart?t/spanStart:t>spanEnd?(length-t)/(length-spanEnd):1);return bk+(1.28-bk)*wt;};
 const deckLevel=(t,s,g)=>{if(t<=0||t>=length)return grade(Math.max(0,Math.min(length,t)),s,g);let i=1;while(t>knots[i])i++;const a=knots[i-1],b=knots[i],f=(t-a)/(b-a);return grade(a,s,g)*(1-f)+grade(b,s,g)*f;},point=(t,s,y)=>{const [x,z]=world(t,s);return[x,y,z];};
 const atDeck=(x,z,g)=>{const [t,s]=local(x,z);return deckLevel(t,s,g);};
 function broadSprays(){
  const g=new G.Geometry(),r=M.rng(84221);g.sprayTips=[];
  for(let i=0;i<76;i++){
   const a=i*2.39996+.47*r(),v=(i+r())/76,rg=Math.sqrt(1-(1.45*v-.63)**2),arm=(.42+.14*r())*rg,end=[arm*Math.cos(a),.33+v*.71,arm*Math.sin(a)],dir=[Math.cos(a),.12+.30*r(),Math.sin(a)],acr=[-Math.sin(a),0,Math.cos(a)];
   if(i%2===0&&v>.35)g.sprayTips.push(M.add(end,M.mul(dir,.20)));
   for(let j=0;j<13;j++){const sg=j%2?1:-1,st=(j+.4*r())/13,bs=M.add(M.add(end,M.mul(dir,st*.22)),M.mul(acr,(r()-.5)*.026)),ax=M.norm(M.add(M.mul(dir,.13+.79*st),M.mul(acr,sg*(.68-.33*st)))),lt=M.norm(M.cross(ax,[0,1,0])),ln=.066+r()*.048,hf=.020+r()*.011,md=M.add(bs,M.mul(ax,ln*.48)),tp=M.add(M.add(bs,M.mul(ax,ln)),[0,(r()-.45)*.039,0]),l=M.add(md,M.mul(lt,hf)),h=M.add(md,[0,.004+.005*r(),0]),q=M.add(md,M.mul(lt,-hf));for(const [A,B] of [[bs,l],[l,tp],[tp,q],[q,bs]])g.tri(A,B,h);}
  }
  return g;
 }
 Y.LangrunGarden={topKey,shellKey,railKey,jointKey,atDeck,broadSprays,
  surface(key,ground){
   if(key!==topKey&&key!==shellKey)return null;const m=new G.Geometry(),sh=key===shellKey,nd=(t,f,o)=>{const s=width(t)*f;return point(t,s,grade(t,s,ground)+o);};
   for(let i=1;i<knots.length;i++){const a=knots[i-1],b=knots[i];for(let j=0;j<4;j++){const s=-1+j/2,v=s+.5;if(sh)m.quad(nd(a,s,-.22),nd(b,s,-.22),nd(b,v,-.22),nd(a,v,-.22));else m.quad(nd(a,s,0),nd(a,v,0),nd(b,v,0),nd(b,s,0));if(sh&&(i===1||i===knots.length-1)){const t=i===1?a:b,ed=[nd(t,s,0),nd(t,v,0),nd(t,v,-.22),nd(t,s,-.22)];m.quad(...(i===1?ed:ed.reverse()));}}if(sh)for(const s of [-1,1]){const ed=[nd(a,s,0),nd(a,s,-.22),nd(b,s,-.22),nd(b,s,0)];m.quad(...(s<0?ed:ed.reverse()));}}
   return {v:new Float32Array(m.v)};
  },
  ownsRoute:(x,z)=>{if(x<48||x>66||z<-502||z>-473)return false;const [t,s]=local(x,z);return t>=-.0002&&t<=length+.0002&&Math.abs(s)<=road.properties.width/2+.002;},
  bridgeDetail(key,mesh,ground){if(key!==railKey&&key!==jointKey)return null;const v=new Float32Array(mesh.v);for(let i=0;i<v.length;i+=24){for(const k of [i,i+8,i+16])v[k+1]+=atDeck(v[k],v[k+2],ground);const pts=[i,i+8,i+16].map(k=>Array.from(v.subarray(k,k+3))),n=M.norm(M.cross(M.sub(pts[1],pts[0]),M.sub(pts[2],pts[0])));for(const k of [i,i+8,i+16])v.set(n,k+3);}return{v};},
  plantShoulder(engine,clusters,rocks,sprays=broadSprays()){
   const rnd=M.rng(842472),lit=['#726447','#897750','#806e4d'],wd=['#665749','#5f5948','#6a6453'],lf=['#737947','#71844e','#778449','#626e41'];
   for(const [t,s] of [[5.5,-3.6],[6.5,-4.3],[6.6,-3.25],[7.9,-4.5],[8.2,-3.06],[9.2,-4.3],[10.0,-3.10],[10.7,-4.7],[11.6,-3.55],[12.7,-5.05],[13.9,-3.7],[10.35,-1.35],[12.3,-1.75],[13.1,-.1],[9.5,1.25],[10.5,2.45],[11.4,1.3],[12.1,3.3],[13.2,2.0],[14.6,2.95],[15.3,1.4],[15.6,-2.1]]){
    const va=Math.floor(rnd()*clusters.length),g=clusters[va],[x,z]=world(length+t,s),sz=.96+.90*rnd(),h=.68+.85*rnd(),m=M.transform([x,.10,z],[sz,h,sz],rnd()*TAU);
    engine.add('site-island-shore-twigs-'+va,g.wood,m,wd[va],[6,842,0,0]);engine.add('site-island-shore-leaves-'+va,g.leaves,m,lf[Math.floor(lf.length*rnd())],[45,842,0,0],[2,-2,1,1]);engine.add('langrun-shoulder-broad-leaves',sprays,m,lf[va],[45,842,0,0],[2,-2,1,1]);
    const sc=(s+.61)*.78-.61,al=(t-8.8)*.63+8.8;if(Math.hypot((al-8.8)/3.7,(sc+.61)/2.35)<.91){const [xx,zz]=world(length+al,sc);engine.add('site-island-litter-'+va,g.litter,M.transform([xx,.161,zz],[sz,.7,sz],rnd()*6),lit[va],[3,842,0,0],[0,-8,1,1]);}
   }
   [[5.43,-1.42,1.05,.49,.74,.25],[6.3,-2.15,1.28,.68,1.04,1.6],[7.85,-2.60,1.32,.93,1.08,2.3],[6.69,.78,.85,.54,.78,2.5],[8.68,1.2,1.16,.63,1.29,-.43],[9.38,-1.84,1.36,.71,.93,.29],[9.9,-.18,1.49,.58,1.29,.62]].forEach(([t,s,a,b,c,ag],i)=>{const [x,z]=world(length+t,s),n=i%rocks.length;engine.add('langrun-shoulder-ledge-'+n,rocks[n],M.transform([x,.055,z],[a,b,c],ag),['#918b73','#a09880','#8b8773'][n],[22,842,0,0],[0,-22,1,1]);});
   const soil=new G.Geometry(),cen=length+8.8,pos=(a,r)=>{const rc=(1+.08*Math.sin(3*a+.5)+.06*Math.cos(5*a))*r;return point(cen+4.18*rc*Math.cos(a),-.61+2.76*rc*Math.sin(a),.153);};
   for(let i=0;i<22;i++){const a=TAU*i/22,b=TAU*(i+1)/22,O=pos(a,0),A=pos(a,.75),B=pos(b,.75),C=pos(a,1),D=pos(b,1);soil.tri(O,B,A,[[1,0],[.89,0],[.89,0]]);soil.tri(A,B,C,[[.89,0],[.89,0],[0,0]]);soil.tri(C,B,D,[[0,0],[.89,0],[0,0]]);}
   engine.add('site-verge-langrun-soil',soil,M.identity(),'#a5b68d',[0,842,0,0],[0,-16,1,1]);
  },
  emit(engine){
   const rail=new G.Geometry(),joints=new G.Geometry(),prism=(g,t0,t1,s0,s1,y0,y1)=>{const q=(t,s,y)=>point(t,s,y),a=q(t0,s0,y0),b=q(t1,s0,y0),c=q(t1,s1,y0),d=q(t0,s1,y0),e=q(t0,s0,y1),f=q(t1,s0,y1),h=q(t1,s1,y1),j=q(t0,s1,y1);g.quad(e,j,h,f);g.quad(a,b,c,d);g.quad(e,f,b,a);g.quad(f,h,c,b);g.quad(h,j,d,c);g.quad(j,e,a,d);};
   const start=3.98,end=length-3.72;
   for(const sd of [-1,1]){const s=sd*2.50;for(let i=0;i<=8;i++){const t=start+(end-start)*i/8;prism(rail,t-.155,t+.155,s-.152,s+.152,-.035,.91);prism(rail,t-.169,t+.169,s-.165,s+.165,.856,.913);prism(rail,t-.135,t+.135,s-.130,s+.130,.912,1.015);const lo=[point(t-.135,s-.13,1.015),point(t+.135,s-.13,1.015),point(t+.135,s+.13,1.015),point(t-.135,s+.13,1.015)],up=[point(t-.085,s-.082,1.09),point(t+.085,s-.082,1.09),point(t+.085,s+.082,1.09),point(t-.085,s+.082,1.09)];for(let k=0;k<4;k++)rail.quad(up[k],up[(k+1)%4],lo[(k+1)%4],lo[k]);rail.quad(...up.reverse());if(i===8)continue;const a=t+.14,b=t+(end-start)/8-.14;prism(rail,a,b,s-.094,s+.094,-.028,.405);prism(rail,a,b,s-.107,s+.107,.387,.458);prism(rail,a,b,s-.099,s+.099,.661,.757);prism(rail,(a+b)/2-.043,(a+b)/2+.043,s-.074,s+.074,.45,.669);}}
   for(let i=0;i<=9;i++){const t=spanStart+(spanEnd-spanStart)*i/9,s=2.345;joints.quad(point(t-.008,-s,.0040),point(t-.008,s,.0040),point(t+.008,s,.0040),point(t+.008,-s,.0040));if(i===9)continue;const nx=spanStart+(spanEnd-spanStart)*(i+1)/9;for(const v of (i%2?[-1.52,0,1.52]:[-.78,.78]))joints.quad(point(t+.008,v-.007,.0040),point(t+.008,v+.007,.0040),point(nx-.008,v+.007,.0040),point(nx-.008,v-.007,.0040));}
   engine.add(railKey,rail,M.identity(),'#c8c4b7',[24,472,0,0]);engine.add(jointKey,joints,M.identity(),'#8c8981',[24,472,0,0]);
   const shell=new G.Geometry(),ink=new G.Geometry(),faces=[],ol=[[-.38,-1.02,1.05,-.59],[-.12,-1.10,1.08,-.69],[.12,-1.12,1.08,-.70],[.33,-1.10,1.05,-.67],[.56,-1.04,.99,-.62],[.80,-1.08,1.0,-.70],[1.02,-1.04,1.015,-.63],[1.24,-.99,.98,-.68],[1.46,-.97,.97,-.65],[1.65,-.97,.94,-.61],[1.78,-1.06,.92,-.53],[1.90,-1.16,.88,-.56],[2.04,-1.18,.84,-.65],[2.24,-1.13,.80,-.68],[2.42,-1.18,.73,-.60],[2.59,-1.03,.65,-.48],[2.70,-.75,.38,-.38],[2.76,-.50,.19,-.27]];
   const gs=x=>Math.exp(-(x*x)),rel=(x,y)=>{const sm=y-(1.77+.27*x+.13*Math.sin(3.4*x+.7));return.51+.072*x-.061*(y-1.15)+gs((x+.50)/.68)*(.22*gs((sm-.125)/.15)-.29*gs((sm+.065)/.105))+gs((x-.42)/.38)*.27*smooth((.79-y+.18*x)/.6)-.17*gs((x-(.01+.29*y-.15*Math.sin(y*4)))/.115)*smooth((1.22-y)/.67)+.072*Math.sin(6.7*x-3.2*y+.75*Math.sin(4.3*y))+.043*Math.sin(9.8*y+2.9*x)+.036*Math.sin(16.7*x+9.3*y)*Math.sin(5.9*y-7.4*x);};
   const rows=[],rgs=[],ffs=[],addF=(a,b,c)=>{const n=M.cross(M.sub(b.p,a.p),M.sub(c.p,a.p));for(const v of [a,b,c])v.n=M.add(v.n,n);const p=[a.p,b.p,c.p];ffs.push({vs:[a,b,c],n:M.norm(n)});faces.push({p,minX:Math.min(...p.map(q=>q[0])),maxX:Math.max(...p.map(q=>q[0])),minY:Math.min(...p.map(q=>q[1])),maxY:Math.max(...p.map(q=>q[1]))});};
   for(const [i,[h,l,r,b]] of ol.entries()){
    const row=Array.from({length:17},(_,j)=>{const u=j/16,ev=Math.sin(Math.PI*u),x=l+(r-l)*u+.026*ev*Math.sin(j*2.4+i*1.07),y=h+.105*x+.040*Math.sin(3.2*x+h*.75)+ev*.021*Math.sin(j*1.9+i*1.81);return{p:[x,y,rel(x,y)-.12*(1-ev)**3],n:[0,0,0]};});rows.push(row);
    const sd=(u,d,dh)=>[l+(r-l)*u,h+.105*(l+(r-l)*u)+dh,d],L=row[0].p,k=Math.sin(i*.91);
    const rg=[...row.map(v=>v.p),sd(1.023,.16+.08*k,-.012),sd(.982,-.18+.04*k,.04),sd(.86,b+.07,.06),sd(.63,b-.035*k,.035),sd(.40,b-.11,.084),sd(.14,b+.035*k,.07),sd(-.025,-.25-.06*k,-.018),sd(-.035,(L[2]-.12)*.57,.012)];rgs.push(rg);
    if(i===0)continue;const pv=rows[i-1],old=rgs[i-1];for(let j=0;j<16;j++)if((j+i)%2){addF(pv[j],pv[j+1],row[j]);addF(pv[j+1],row[j+1],row[j]);}else{addF(pv[j],pv[j+1],row[j+1]);addF(pv[j],row[j+1],row[j]);}for(let k2=16;k2<rg.length;k2++){const nx=(k2+1)%rg.length;shell.quad(old[k2],old[nx],rg[nx],rg[k2]);}
   }
   for(const {vs,n} of ffs)shell.tri(...vs.map(v=>v.p),undefined,vs.map(v=>M.norm(M.lerp(M.norm(v.n),n,.29))));
   const cap=rgs.at(-1),sole=rgs[0],top=[-.19,2.83,-.04],bot=[-.1,-.53,-.07];for(let j=0;j<cap.length;j++){const k=(j+1)%cap.length;shell.tri(cap[j],cap[k],top);shell.tri(sole[k],sole[j],bot);}
   const cr=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]),clp=(pl,a,b)=>{const o=[];let pv=pl.at(-1),d0=cr(a,b,pv);for(const p of pl){const d1=cr(a,b,p);if((d0<0)!==(d1<0)){const t=d0/(d0-d1);o.push([pv[0]+t*(p[0]-pv[0]),pv[1]+t*(p[1]-pv[1])]);}if(d1>=0)o.push(p);pv=p;d0=d1;}return o;};
   const st=Y.LangrunNameStrokes;
   if(st){const pts=[];for(let i=0;i<st.points.length;i+=2)pts.push([(st.points[i]-445)*.0089,(315-st.points[i+1])*.0076+.105]);for(let i=0;i<st.triangles.length;i+=3){const src=st.triangles.slice(i,i+3).map(k=>pts[k]),xs=src.map(p=>p[0]),ys=src.map(p=>p[1]),l=Math.min(...xs),r=Math.max(...xs),b=Math.min(...ys),t=Math.max(...ys);for(const f of faces){if(l>f.maxX||r<f.minX||b>f.maxY||t<f.minY)continue;const [A,B,C]=f.p,ar=cr(A,B,C);let pl=clp(src,A,B);if(pl.length>=3)pl=clp(pl,B,C);if(pl.length>=3)pl=clp(pl,C,A);if(pl.length<3)continue;const q=pl.map(p=>[p[0],p[1],(cr(B,C,p)*A[2]+cr(C,A,p)*B[2]+cr(A,B,p)*C[2])/ar+.0028]);for(let j=1;j<q.length-1;j++)if(cr(q[0],q[j],q[j+1])>1e-11)ink.tri(q[0],q[j],q[j+1]);}}}
   const m=M.transform([marker[0],-.57,marker[1]],[1,1,1],yaw);engine.add('langrun-name-rock',shell,m,'#a39b83',[22,842,0,0],[0,-22,1,1]);if(ink.v.length)engine.add('langrun-name-pigment',ink,m,'#97433b',[38,842,0,0]);
  },
  approach(close){const p=world(close?length+2.95:3.6,close?.17:-.32);return{p,yaw:Math.atan2(marker[0]-p[0],p[1]-marker[1]),pitch:close?.092:.043};}
 };
}
{
 const source='way/128753717',prefix='changchun-footbridge-',deckKey=prefix+'deck',teachingLink='way/628032102',half=1.78,edgeOffset=half-.075;
 const dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]),mix=(a,b,t)=>a+(b-a)*t,point=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));let plan;
 const alignment=()=>{if(plan)return plan;const foot=Y.CAMPUS.features.find(f=>f.properties.id===source&&f.properties.tags?.bridge==='yes');if(!foot)return null;const pts=foot.geometry.coordinates,s=[0],nms=[];for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],n=dist(a,b);s.push(s[i-1]+n);nms.push([-(b[1]-a[1])/n,(b[0]-a[0])/n]);}const sts=pts.map(([x,z],i)=>{const a=nms[Math.max(0,i-1)],b=nms[Math.min(i,nms.length-1)],d=1+a[0]*b[0]+a[1]*b[1];return{x,z,s:s[i],nx:(a[0]+b[0])/d,nz:(a[1]+b[1])/d};});return plan={foot,stations:sts,s};};
 const coord=(q,u,y)=>[q.x+u*q.nx,y,q.z+u*q.nz],stn=(i,t)=>{const q=alignment().stations,a=q[i],b=q[i+1];return{x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),s:mix(a.s,b.s,t),nx:mix(a.nx,b.nx,t),nz:mix(a.nz,b.nz,t)};};
 const range=t=>{const {stations:st,s}=alignment(),w=t.ground(st[0].x,st[0].z)+.12,e=t.ground(st.at(-1).x,st.at(-1).z)+.12,dk=t.ground(-466,255)+5.85,ds=[0];for(let i=3;i<st.length-1;i++){const rn=Math.min(...[-half,half].map(u=>{const a=coord(st[i],u,0),b=coord(st[i+1],u,0);return Math.hypot(b[0]-a[0],b[2]-a[2]);}));ds.push(ds.at(-1)+rn);}const lvs=st.map((q,i)=>i===0?w:i<=3?dk:mix(dk,e,ds[i-3]/ds.at(-1)));return at=>{const j=s.findIndex((end,i)=>i>0&&end>=at);return j<0?e:mix(lvs[j-1],lvs[j],(at-s[j-1])/(s[j]-s[j-1]));};};
 const shift=(x,z)=>z<=223||z>=296||Math.abs(x-(-428.30+.11748*(z-251)))>.14?0:-8.5*Math.min(1,(z-223)/19,(296-z)/20);
 Y.ChangchunFootbridge={source,teachingLink,prefix,deckKey,near:(x,z)=>x>=-501&&x<=-415&&z>=200&&z<=273,enterDeck:(wk,pt,t)=>wk.enterFloor(pt,t?.walkFloor(...pt,true)),
  emit(engine,terrain){
   const {stations,s}=alignment(),level=range(terrain),top=new G.Geometry(),shell=new G.Geometry(),rails=new G.Geometry(),cube=G.box(),cyl=G.cylinder(16),add=(k,g,m,c)=>engine.add(prefix+k,g,m,c,[10,42,0,0]),id=M.identity();
   const bar=(a,b,w,d)=>{const l=Math.hypot(b[0]-a[0],b[2]-a[2]),nx=-(b[2]-a[2])/l*w/2,nz=(b[0]-a[0])/l*w/2,cn=(p,sd,up)=>[p[0]+sd*nx,p[1]+up*d/2,p[2]+sd*nz],A=cn(a,-1,1),B=cn(b,-1,1),C=cn(b,1,1),D=cn(a,1,1),E=cn(a,-1,-1),F2=cn(b,-1,-1),H=cn(b,1,-1),I=cn(a,1,-1);rails.quad(D,C,B,A);rails.quad(E,F2,H,I);rails.quad(A,B,F2,E);rails.quad(C,D,I,H);};
   const sec=q=>{const y=level(q.s),dp=Math.min(.72,.14+.09*Math.min(q.s,s.at(-1)-q.s));return[[-half,y],[-half,y-.12],[-half+.18,y-.16],[-1.17,y-dp],[1.17,y-dp],[half-.18,y-.16],[half,y-.12],[half,y]].map(([u,h])=>coord(q,u,h));};
   for(let i=0;i<stations.length-1;i++){
    const a=stations[i],b=stations[i+1],A=sec(a),B=sec(b),strips=[-half,-.9,.9,half];for(let j=1;j<strips.length;j++)top.quad(coord(a,strips[j-1],level(a.s)),coord(a,strips[j],level(a.s)),coord(b,strips[j],level(b.s)),coord(b,strips[j-1],level(b.s)));
    for(let j=0;j<7;j++)shell.quad(A[j],B[j],B[j+1],A[j+1]);
    for(const sd of [-1,1]){const a0=coord(a,sd*edgeOffset,level(a.s)),b0=coord(b,sd*edgeOffset,level(b.s));for(const [h,w] of [[1.10,.066],[.48,.035],[.12,.038]])bar([a0[0],a0[1]+h,a0[2]],[b0[0],b0[1]+h,b0[2]],w,w);const cnt=Math.max(1,Math.round(dist([a0[0],a0[2]],[b0[0],b0[2]])/.19));for(let j=0;j<cnt+(i===stations.length-2?1:0);j++){const p=point(a0,b0,j/cnt),w=j%9===0?.052:.026;add('pickets',cube,[w,0,0,0,0,1.09,0,0,0,0,w,0,p[0],p[1]+.545,p[2],1],'#c1c4c2');}}
   }
   for(const [i,t] of [[0,.53],[1,.5],[2,.19],[2,.53],[3,.48],[4,.63],[7,.55]]){const q=stn(i,t),y=level(q.s)-.70,gr=terrain.ground(q.x,q.z);add('piers',cyl,[.46,0,0,0,0,y-gr-.30,0,0,0,0,.46,0,q.x,gr-.10,q.z,1],'#bfc2bf');add('capitals',G.cylinder(16,1.64),[.46,0,0,0,0,.43,0,0,0,0,.46,0,q.x,y-.40,q.z,1],'#b3b6b2');}
   add('deck',top,id,'#aeaaa1');add('girder',shell,id,'#a5a8a5');add('rails',rails,id,'#c7cac7');
  },
  splitLevels(graph,ds=source,mo=false){
   const des=graph.edges.filter(e=>e.source===ds);if(!des.length)return graph;
   const nodes=graph.nodes.slice(),edges=graph.edges.slice(),mv=new Map();
   for(const e of des)for(const id of [e.a,e.b]){if(mv.has(id))continue;const nd=nodes[id],up=nd.links.filter(l=>edges[l.edge].source===ds);if(up.length!==2||up.length===nd.links.length)continue;mv.set(id,nodes.length);nodes.push({...nd,id:nodes.length,links:up});nodes[id]={...nd,links:nd.links.filter(l=>edges[l.edge].source!==ds)};}
   if(!mv.size&&(!mo||des.every(e=>e.mapOnly)))return graph;
   for(const e of des){const a=mv.get(e.a)??e.a,b=mv.get(e.b)??e.b;if(a===e.a&&b===e.b&&!mo)continue;edges[e.id]=mo?{...e,a,b,mapOnly:true}:{...e,a,b};for(const [id,to] of [[a,b],[b,a]])nodes[id]={...nodes[id],links:nodes[id].links.map(l=>l.edge===e.id?{...l,to}:l)};if(mo)for(const id of [a,b])if(nodes[id].links.every(l=>edges[l.edge].source===ds))nodes[id]={...nodes[id],mapOnly:true};}
   return {...graph,nodes,edges};
  },
  removeSourceRibbon(src){const m=new Map();for(const ft of Y.CAMPUS.features){if(ft.properties.id!==source&&ft.properties.id!==teachingLink)continue;const ex=Float32Array.from(G.ribbon(ft.geometry.coordinates,ft.properties.width,.12).v);for(let j=0;j<ex.length;j+=24){const tr=ex.subarray(j,j+24);if(!m.has(tr[0]))m.set(tr[0],[]);m.get(tr[0]).push(tr);}}const ch=[];let fr=0;for(let i=0;i<src.length;i+=24)if(m.get(src[i])?.some(tr=>[0,2,8,10,16,18].every(k=>tr[k]===src[i+k]))){ch.push(src.subarray(fr,i));fr=i+24;}if(!fr)return src;ch.push(src.subarray(fr));const out=new Float32Array(ch.reduce((n,c)=>n+c.length,0));let p=0;for(const c of ch){out.set(c,p);p+=c.length;}return out;},
  guides(graph,terrain){const res={},md=alignment();if(!md)return res;const {stations}=md,lv=range(terrain);for(const e of graph.edges){if(e.source!==source)continue;const [a,b]=e.points,i=stations.findIndex((q,j)=>{const nx=stations[j+1];if(!nx)return false;const mid=point(a,b,.5),u=[q.x,q.z],v=[nx.x,nx.z];return dist(u,mid)+dist(mid,v)-dist(u,v)<.00001;});if(i<0)throw Error('Missing Changchun bridge route section');const q=stations[i],ln=stations[i+1].s-q.s,ends=[a,b].map(p=>stn(i,Math.min(1,dist([q.x,q.z],p)/ln))),[A,B]=ends.map(p=>[-.9,.9].map(s=>coord(p,s,lv(p.s))));res[e.id]=[A[0],A[1],B[1],A[0],B[1],B[0]].flat();}return res;},
  alignBoundary:runs=>runs.map(r=>{if(!r.campus||r.style!=='rubble')return r;const a=shift(...r.a),c=shift(...r.c);return a||c?{...r,a:[r.a[0]+a,r.a[1]],c:[r.c[0]+c,r.c[1]]}:r;}),
  fitBoundaryRow(key,row,i){const pn=key.startsWith('perimeter335-rubble-');if(!pn&&key!=='site-wall-coping')return false;const x=row[i+12],z=row[i+14],sc=pn?1.2:.5,a=shift(x-row[i]*sc,z-row[i+2]*sc),b=shift(x+row[i]*sc,z+row[i+2]*sc);if(!a&&!b)return false;row[i+12]+=(a+b)/2;row[i]+=(b-a)/(2*sc);return true;},
  approachStreet(add,at){
   const st=[105,-457.945],fk=[123.559,-456.355],west=[st,fk,[140.159,-463.871],[173.014,-468.833],[201.361,-473.112],[263.929,-465.852],[269.403,-465.331],[280.573,-464.272],[289.689,-463.333],[295.663,-462.718],[432.002,-446.927],[504.274,-438.557],[510.215,-437.763],[517.221,-436.841],[555,-432.210]],east=[st,fk,[172.792,-453.332],[180.475,-452.461],[261.775,-443.254],[267.093,-443.015],[278.408,-442.511],[287.602,-442.110],[291.765,-441.922],[505.151,-413.833],[555,-407.273]],uv=([x,z])=>[z,x];
   const edges=z=>{const w=at(west,z),e=at(east,z),t=Math.max(0,Math.min(1,(z-fk[0])/28)),hw=mix(4.05,4.8,t),he=mix(4.05,5.36,t),mid=(w+hw+e-he)/2;return[w-hw,Math.min(w+hw,mid),Math.max(e-he,mid),e+he];},band=(k,z0,z1,x0,x1,h)=>add(k,[[x0[0],z0],[x1[0],z1],[x1[1],z1],[x0[1],z0]],h,uv);
   const sts=[...new Set([...west,...east].map(p=>p[0]).concat([fk[0]+28,263,296]))].sort((a,b)=>a-b);
   for(let i=1;i<sts.length;i++){const a=sts[i-1],b=sts[i],A=edges(a),B=edges(b);band('asphalt',a,b,A.slice(0,2),B.slice(0,2),.097);band('asphalt',a,b,A.slice(2),B.slice(2),.097);if(b>263&&a<296)band('asphalt',a,b,A.slice(1,3),B.slice(1,3),.097);else if(B[2]>B[1]||A[2]>A[1])band('median',a,b,A.slice(1,3),B.slice(1,3),.098);}
   for(const [ln,hw,cs] of [[west,4.80,[269.403,289.689]],[east,5.36,[267.093,287.602]]]){
    for(const z of cs)for(let u=-hw+.38;u<hw-.3;u+=.85){const az=at(ln,z),a=z-1.58-.11*u,b=z+1.58-.11*u,x0=az+u-.18,x1=az+u+.18;add('paint',[[x0,a],[x0,b],[x1,b],[x1,a]],.116,uv);}
    for(let z=195;z<335;z+=7){if(cs.some(c=>Math.abs(c-z-1.5)<4))continue;const a=at(ln,z),b=at(ln,z+3);band('paint',z,z+3,[a-.06,a+.06],[b-.06,b+.06],.116);}
   }
  },
  isSolid:k=>['rails','piers','capitals','girder'].some(p=>k===prefix+p),
  collectWalls(g,rows,add){for(let i=0;i<rows.length;i+=28){const m=rows.subarray(i,i+16);for(let j=0;j<g.v.length;j+=24)add([j,j+8,j+16].map(k=>M.apply(m,[g.v[k],g.v[k+1],g.v[k+2],1])));}}
 };
}

// 60. LangrunCrossings
{
 const zero=()=>0,plans=new Map(),names=new Map([[527,'经济桥'],[710,'朗润园西桥']]),gate=1.44,north=1.28;
 for(const id of [527,528,529,710]){
  const f=Y.CAMPUS.features.find(v=>v.properties.pickId===id),[a,b]=f.geometry.coordinates;
  const L=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;
  const p={id,L,a,ux,uz,source:f.properties.id,point:(t,s,y)=>[a[0]+ux*t-uz*s,y,a[1]+uz*t+ux*s],
   local:(x,z)=>{const dx=x-a[0],dz=z-a[1];return [dx*ux+dz*uz,-dx*uz+dz*ux];}};
  const ends=id===527?[L-1.96,L-1.48,L-1.0]:id===710?[1.38,3.65,L-3.15,L-.72]:id===528?[1.12,L-1.70]:[.85,L-.95];
  const knots=[0,L,...ends];
  for(let i=1;i<Math.ceil(L/.72);i++)knots.push(L*i/Math.ceil(L/.72));
  p.knots=knots.sort((x,y)=>x-y).filter((t,i,k)=>!i||t-k[i-1]>.0001);
  plans.set(id,p);
 }
 const clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>(t=clamp(t),t*t*(3-2*t)),mix=(a,b,t)=>a+(b-a)*t;
 const width=(p,t)=>p.id===710?1+.43*smooth(Math.min(t/.42,(p.L-t)/.48)):p.id===527?1.42+.24*smooth((t-p.L+2.5)/1.50)+.10*(1-smooth(t/1.25)):p.id===528?1+.52*smooth((t-1.12)/(p.L-1.55)):1+.66*(1-smooth((t-.9)/(p.L-1.85)));
 const roadLevel=(p,t,s,ground)=>{const q=p.point(t,s,0);return ground(q[0],q[2])+.12;};
 function nodeHeight(p,t,s,ground,interior=t){
  const L=p.L;
  if(p.id===527){
   if(interior>L-1.0)return gate;if(interior>L-1.48)return gate+.12;if(interior>L-1.96)return gate+.24;
   const d=clamp(t/(L-1.96));return mix(north,gate+.24,d)+.68*Math.sin(Math.PI*d);
  }
  if(p.id===528)return t<=1.12?roadLevel(p,t,s,ground):mix(roadLevel(p,1.12,s,ground),north,smooth((t-1.12)/(L-2.82)));
  if(p.id===529)return t>=L-.95?roadLevel(p,t,s,ground):mix(gate,roadLevel(p,L-.95,s,ground),smooth((t-.85)/(L-1.80)));
  const end=t<L/2?0:L,body=1.38+.41*Math.sin(Math.PI*t/L),influence=smooth(Math.min(t/3.65,(L-t)/3.15));
  return mix(roadLevel(p,end,s,ground),body,influence);
 }
 function height(p,t,s,ground=zero,interior=t){
  const c=clamp(interior/p.L)*p.L;let i=1;while(i<p.knots.length-1&&p.knots[i]<c)i++;
  const a=p.knots[i-1],b=p.knots[i],mid=(a+b)*.5;
  return mix(nodeHeight(p,a,s,ground,mid),nodeHeight(p,b,s,ground,mid),clamp((t-a)/(b-a)));
 }
 const depth=p=>p.id===527?.245:p.id===710?.20:.22;
 function skin(p,shell,ground){
  const g=new G.Geometry(),th=depth(p);
  for(let i=1;i<p.knots.length;i++){
   const a=p.knots[i-1],b=p.knots[i],mid=(a+b)*.5;
   const pt=(t,f,d=0,side=mid)=>{const s=width(p,t)*f;return p.point(t,s,nodeHeight(p,t,s,ground,side)+d);};
   for(let j=0;j<4;j++){
    const s=j*.5-1,v=s+.5;
    if(!shell)g.quad(pt(a,s),pt(a,v),pt(b,v),pt(b,s));
    else{
     g.quad(pt(a,s,-th),pt(b,s,-th),pt(b,v,-th),pt(a,v,-th));
     if(i===1)g.quad(pt(a,v),pt(a,s),pt(a,s,-th),pt(a,v,-th));
     if(i===p.knots.length-1)g.quad(pt(b,s),pt(b,v),pt(b,v,-th),pt(b,s,-th));
     if(i>1){
      const prev=(a+p.knots[i-2])*.5;
      if(Math.abs(pt(a,s)[1]-pt(a,s,0,prev)[1])>.001){
       const riser=[pt(a,s,0,prev),pt(a,v,0,prev),pt(a,v),pt(a,s)];
       if(riser[0][1]<riser[2][1])riser.reverse();
       g.quad(...riser);g.quad(...riser.map(q=>[q[0],q[1]-th,q[2]]).reverse());
      }
     }
    }
   }
   if(shell)for(const side of [-1,1]){const face=[pt(a,side),pt(b,side),pt(b,side,-th),pt(a,side,-th)];g.quad(...(side===-1?face:face.reverse()));}
  }
  return g;
 }
 function cornerJoint(id,side,ground){
  const p=plans.get(527),q=plans.get(id),t=id===528?0:p.L,u=id===528?q.L:0,y=id===528?north:gate;
  const face=[p.point(t,0,y),p.point(t,side*width(p,t),y),q.point(u,side*width(q,u),y)];
  if(M.cross(M.sub(face[1],face[0]),M.sub(face[2],face[0]))[1]<0)face.reverse();
  const g=new G.Geometry(),bottom=face.map(r=>[r[0],r[1]-depth(p),r[2]]);
  g.tri(...face);g.tri(...bottom.slice().reverse());
  for(let i=0;i<3;i++){const j=(i+1)%3;g.quad(face[i],bottom[i],bottom[j],face[j]);}
  return g;
 }
 function stone(g,p,t0,t1,s0,s1,low,high){
  const corners=[[t0,s0],[t1,s0],[t1,s1],[t0,s1]],layer=fn=>corners.map(([t,s])=>p.point(t,s,fn(t,s))),a=layer(low),b=layer(high);
  g.quad(b[0],b[3],b[2],b[1]);g.quad(...a);for(let i=0;i<4;i++){const j=(i+1)%4;g.quad(b[i],b[j],a[j],a[i]);}
 }
 function masonry(p,ground){
  const g=new G.Geometry(),L=p.L,piers=p.id===710?[[.179,.25],[.349,.422],[.536,.606],[.704,.777]]:[[.312,.374],[.607,.669]];
  const supports=p.id===710?[[.035,.107],...piers,[.87,.97]]:[[.008,.092],...piers,[.829,.996]];
  for(const [lo,hi] of supports){
   const a=lo*L,b=hi*L,s=width(p,(a+b)/2)-.035,top=(t,v)=>height(p,t,v,ground)-depth(p)+.012;
   stone(g,p,a+.012,b-.012,-s+.014,s-.014,()=>-.20,top);
   const count=p.id===710?4:5,level=(j,t,v)=>mix(-.19,top(t,v),j/count);
   for(let j=0;j<count;j++){
    const cut=mix(a,b,j%2?.38:.64);
    for(const [l,r] of [[a,cut-.009],[cut+.009,b]])stone(g,p,l,r,-s,s,(t,v)=>level(j,t,v)+.009,(t,v)=>level(j+1,t,v)-.009);
   }
  }
  return g;
 }
 function turning(g,p,t,s,y,profile,square=false){
  const sides=square?4:12,offset=square?Math.PI/4:0,factor=square?Math.SQRT2:1;
  const rings=profile.map(([h,r])=>Array.from({length:sides},(_,i)=>{const a=offset+i*TAU/sides;return p.point(t+Math.cos(a)*r*factor,s+Math.sin(a)*r*factor,y+h);}));
  for(let i=0;i<sides;i++){const j=(i+1)%sides;for(let r=1;r<rings.length;r++)g.quad(rings[r-1][i],rings[r][i],rings[r][j],rings[r-1][j]);g.tri(p.point(t,s,y+profile.at(-1)[0]),rings.at(-1)[j],rings.at(-1)[i]);}
 }
 function rails(p,ground){
  const g=new G.Geometry(),west=p.id===710,L=p.L;
  const posts=west?[.092,.204,.308,.419,.528,.637,.746,.853].map(f=>f*L):Array.from({length:8},(_,i)=>mix(1.65,L-3.45,i/7));
  const dist=west?1.235:1.258,crossHeight=west?.64:.67;
  const profile=west?[[.75,.124],[.79,.151],[.875,.151],[.91,.125],[.927,.065]]:[[.70,.125],[.76,.142],[.795,.105],[.84,.116],[.885,.094],[.915,.107],[.955,.144],[1.005,.146],[1.08,.105],[1.155,.072],[1.178,.071]];
  for(const sign of [-1,1]){
   const s=sign*dist,relative=(a,b,l,r,lo,hi)=>stone(g,p,a,b,l,r,(t,v)=>height(p,t,v,ground)+lo,(t,v)=>height(p,t,v,ground)+hi);
   for(let i=0;i<posts.length;i++){
    const t=posts[i],base=height(p,t,s,ground);
    relative(t-.15,t+.15,s-.148,s+.148,-.03,west?.77:.73);relative(t-.152,t+.152,s-.152,s+.152,west?.66:.62,west?.72:.68);
    turning(g,p,t,s,base,profile,west);
    if(i===posts.length-1)continue;
    const a=t+.14,b=posts[i+1]-.14;
    relative(a,b,s-.092,s+.092,-.018,.32);relative(a,b,s-.105,s+.105,.298,.369);relative(a,b,s-.092,s+.092,crossHeight-.088,crossHeight);
    for(const f of [.245,.50,.755]){
     const k=mix(a,b,f),y=height(p,k,s,ground);
     turning(g,p,k,s,y,[[.354,.043],[.396,.050],[.437,.069],[.481,.043],[.51,.034],[crossHeight-.079,.053]]);
     relative(k-.098,k+.098,s-.078,s+.078,crossHeight-.131,crossHeight-.083);
    }
   }
   for(const end of [0,1]){
    const inner=end?posts.at(-1):posts[0],outer=west?(end?L-.40:.37):(end?L-2.03:.12);
    const wing=[[0,.104],[.15,.104],[.19,.17],[.29,.17],[.35,.288],[.46,.32],[.54,.48],[.65,.58],[.75,.59],[.83,.55],[.91,.61],[1,.64]];
    const at=(f,side,h)=>{const t=mix(outer,inner,f),v=s+sign*(1-f)*(west?.02:.14)+side*.111;return p.point(t,v,height(p,t,v,ground)+h);};
    for(let i=1;i<wing.length;i++){
     const [a,ha]=wing[i-1],[b,hb]=wing[i],top=[at(a,-1,ha),at(a,1,ha),at(b,1,hb),at(b,-1,hb)],bot=[at(a,-1,-.025),at(a,1,-.025),at(b,1,-.025),at(b,-1,-.025)];
     if(end){top.reverse();bot.reverse();}
     g.quad(...top);g.quad(...bot.slice().reverse());
     for(const j of [1,3]){const k=(j+1)%4;g.quad(top[j],bot[j],bot[k],top[k]);}
     if(i===1){const j=end?2:0,k=(j+1)%4;g.quad(top[j],bot[j],bot[k],top[k]);}
    }
    for(const face of [-1,1]){
     let last=null;
     for(let i=0;i<=30;i++){
      const a=i/30*Math.PI*3.31,rad=(west?.115:.168)*(.15+.85*i/30);
      const f=.691+Math.cos(a)*rad/Math.abs(inner-outer),h=.359+Math.sin(a)*rad,ring=[at(f,face*1.014,h-.009),at(f,face*1.031,h+.009)];
      if(last){g.quad(last[0],ring[0],ring[1],last[1]);g.quad(last[1],ring[1],ring[0],last[0]);}
      last=ring;
     }
    }
   }
  }
  return g;
 }
 function paving(p,ground){
  const g=new G.Geometry(),last=p.id===527?p.L-1.96:p.L-.52,start=p.id===527?.22:.57,rows=p.id===527?11:13;
  const line=(a,b,s,v)=>g.quad(...[[a,s],[a,v],[b,v],[b,s]].map(([t,k])=>p.point(t,k,height(p,t,k,ground)+.0036)));
  for(let i=0;i<=rows;i++){
   const t=mix(start,last,i/rows),side=Math.min(width(p,t)-.18,1.15);
   line(t-.008,t+.008,-side,side);if(i===rows)continue;
   const next=mix(start,last,(i+1)/rows);
   for(const s of (i%2?[-.57,.29]:[-.32,.67])){
    const cuts=[t+.008,...p.knots.filter(v=>v>t+.008&&v<next-.008),next-.008];
    for(let k=1;k<cuts.length;k++)line(cuts[k-1],cuts[k],s-.006,s+.006);
   }
  }
  return g;
 }
 const parts={masonry,rails,paving},finish={masonry:'#aba28d',rails:'#c9c5b7',paving:'#969183'};
 const emit=engine=>{for(const id of names.keys())for(const [name,build] of Object.entries(parts))engine.add('langrun-crossing-'+id+'-'+name,build(plans.get(id),zero),M.identity(),finish[name],[24,id,0,0]);};
 const clip=(poly,limit,above)=>polyClip(poly,p=>above?p[0]-limit:limit-p[0]);
 const routeJoints=[528,529].map(id=>{
  const bridge=plans.get(527),approach=plans.get(id),northEnd=id===528,t=northEnd?0:bridge.L,q=approach.point(northEnd?approach.L:0,.9,0);
  const corners=[[t,0],[t,.9],bridge.local(q[0],q[2])],sign=Math.sign(t-corners[2][0]);
  return {level:northEnd?north:gate,contains:pt=>corners.every((a,i)=>{const b=corners[(i+1)%3],dt=b[0]-a[0],ds=b[1]-a[1];return sign*(dt*(pt[1]-a[1])-ds*(pt[0]-a[0]))>=-.00004*Math.hypot(dt,ds);})};
 });
 function fitRoute(mesh,ground){
  const v=mesh.v;if(!v.length)return null;
  for(const p of plans.values()){
   const inside=([t,s])=>t>=-.002&&t<=p.L+.002&&Math.abs(s)<=1.01,joints=p.id===527?routeJoints:[],first=p.local(v[0],v[2]);
   if(!inside(first)&&!joints.some(j=>j.contains(first)))continue;
   const g=new G.Geometry(),up=[[0,1,0],[0,1,0],[0,1,0]];let matched=true;
   for(let i=0;i<v.length;i+=24){
    const tri=[0,8,16].map(k=>[...p.local(v[i+k],v[i+k+2]),v[i+k+6],v[i+k+7]]);
    if(!tri.every(inside)){
     const joint=joints.find(j=>tri.every(j.contains));if(!joint){matched=false;break;}
     g.tri(...[0,8,16].map(k=>[v[i+k],joint.level+.20,v[i+k+2]]),tri.map(q=>q.slice(2)),up);continue;
    }
    const ts=tri.map(q=>q[0]),lo=Math.min(...ts),hi=Math.max(...ts),last=p.knots.length-1;
    for(let k=1;k<=last;k++){
     const a=p.knots[k-1],b=p.knots[k];if((k<last&&lo>b)||(k>1&&hi<a))continue;
     const isMain=p.id===527;let poly=isMain&&k===1?tri:clip(tri,a-(k===1?.000001:0),true);
     if(!isMain||k!==last)poly=clip(poly,b+(k===last?.000001:0),false);
     const mid=(a+b)*.5;
     for(let j=1;j<poly.length-1;j++){
      const q=[poly[0],poly[j],poly[j+1]];
      if(Math.abs((q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[1][1]-q[0][1])*(q[2][0]-q[0][0]))<1e-10)continue;
      g.tri(...q.map(([t,s])=>p.point(t,s,height(p,t,s,ground,mid)+.20)),q.map(v=>v.slice(2)),up);
     }
    }
   }
   if(matched)return {v:new Float32Array(g.v)};
  }
  return null;
 }
 function fit(key,g,ground){
  let mesh=null,q;
  if(key.startsWith('route-'))return fitRoute(g,ground);
  if((q=/^water3-bridge309-(top|shell)-(527|528|529|710)$/.exec(key)))mesh=skin(plans.get(+q[2]),q[1]==='shell',ground);
  else if((q=/^water3-bridge309-joint-(528|529)-(-?1)$/.exec(key)))mesh=cornerJoint(+q[1],+q[2],ground);
  else if((q=/^langrun-crossing-(527|710)-(masonry|rails|paving)$/.exec(key)))mesh=parts[q[2]](plans.get(+q[1]),ground);
  return mesh?{v:new Float32Array(mesh.v)}:null;
 }
 function bankStone(seed){
  const g=new G.Geometry(),rnd=M.rng(9137+seed*233),n=8+seed;
  const outline=Array.from({length:n},(_,i)=>{const a=(i+(rnd()-.5)*.35)*TAU/n,r=.42+.16*rnd();return [Math.cos(a)*r,Math.sin(a)*r,rnd()];});
  const layer=(scale,y,slant)=>outline.map(([x,z,edge])=>[x*scale+(y+.13)*(.09*seed-.12),y+slant*x+.14*z+.095*(edge-.5),z*scale+.10*x]);
  const rings=[layer(.82,-.39,.14),layer(1,-.01,.22),layer(.95,.23,.28),layer(.69,.41,.32)];
  for(let k=1;k<rings.length;k++)for(let i=0;i<n;i++){const j=(i+1)%n,a=rings[k-1],b=rings[k];g.tri(a[i],b[i],b[j]);g.tri(a[i],b[j],a[j]);}
  const top=rings.at(-1);for(let i=0;i<n;i++)g.tri([.03,.46,-.05],top[(i+1)%n],top[i]);return g;
 }
 const banks=Array.from(names.keys(),id=>{const p=plans.get(id);return {p,ends:[p.point(0,0,0),p.point(p.L,0,0)],reach:id===710?15.4:11.2};});
 const bankDistance=(ends,x,z)=>Math.min(Math.hypot(x-ends[0][0],z-ends[0][2]),Math.hypot(x-ends[1][0],z-ends[1][2]));
 function bankMargin(x,z){let blend=0;for(const {ends,reach} of banks)blend=Math.max(blend,smooth((reach+2-bankDistance(ends,x,z))/3.1));return .31*blend;}
 function dressBanks(engine,clusters){
  const rocks=[bankStone(0),bankStone(1),bankStone(2)],water=Y.CAMPUS.features.find(f=>f.properties.pickId===3).geometry;
  for(const {p,ends,reach} of banks){
   const id=p.id,rnd=M.rng(id*941),near=(x,z)=>bankDistance(ends,x,z);
   const roads=Y.CAMPUS.features.filter(f=>f.properties.kind==='road'&&f.geometry.type==='LineString'&&f.geometry.coordinates.some(q=>near(...q)<37));
   const clearPath=(q,margin)=>roads.every(f=>{const a=f.geometry.coordinates,w=(f.properties.width||2)*.5+margin;return !a.slice(1).some((v,i)=>F.distSegment(q,a[i],v)<w);});
   const colours=['#84877a','#888471','#716f60','#969080'];
   for(const poly of F.polygons(water))for(const ring of poly){
    let along=0,next=0;
    for(let j=1;j<ring.length;j++){
     const a=ring[j-1],b=ring[j],dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz);if(!d)continue;
     if(Math.min(near(...a),near(...b))<19+d){
      for(next=Math.max(next,along);next<along+d;next+=1.15+1.23*rnd()){
       const f=(next-along)/d,x=a[0]+dx*f,z=a[1]+dz*f;if(near(x,z)>reach)continue;
       const sign=F.inside([x-dz/d*.32,z+dx/d*.32],water)?-1:1,nx=-dz/d*sign,nz=dx/d*sign,toe=.44*rnd()-.26,bank=[x+nx*toe,z+nz*toe];
       const [t,s]=p.local(...bank);if(t>-.45&&t<p.L+.45&&Math.abs(s)<width(p,clamp(t/p.L)*p.L)+.25)continue;
       if(!clearPath(bank,.35))continue;
       const v=Math.floor(rnd()*rocks.length),size=.74+rnd()*.91,angle=Math.atan2(-dz,dx);
       engine.add('langrun-bank-stone-'+v,rocks[v],M.transform([bank[0],.065,bank[1]],[size*1.31,size*(.53+rnd()*.51),size*.89],angle+(rnd()-.5)*1.38),colours[Math.floor(rnd()*colours.length)],[22,id,0,0],[0,-22,1,1]);
       const setback=1.65+rnd()*2.4,bed=[x+nx*setback,z+nz*setback];if(rnd()<.37||!clearPath(bed,.72)||F.inside(bed,water))continue;
       const k=Math.floor(rnd()*clusters.length),m=M.transform([bed[0],.025,bed[1]],[.84+rnd()*.68,.47+rnd()*.64,.77+rnd()*.75],rnd()*6.28);
       engine.add('site-island-shore-twigs-'+k,clusters[k].wood,m,'#665d48',[6,id,0,0]);
       engine.add('site-island-shore-leaves-'+k,clusters[k].leaves,m,['#68764b','#788454','#818851'][k],[45,id,0,0],[2,-2,1,1]);
      }
     }
     along+=d;
    }
   }
  }
 }
 function approach(id,bank=false,aspect=1.5){
  const p=plans.get(id===1120?527:id);
  if(bank&&id===710){const pt=aspect<.78?[-183.5,-463.2]:[-173.7,-470.9],mid=p.point(p.L*.53,0,0);return {p:pt,yaw:Math.atan2(mid[0]-pt[0],pt[1]-mid[2]),pitch:aspect<.78?-.039:-.075};}
  if(p.id===527){const road=plans.get(529),junction=road.point(road.L,0,0),pt=aspect<.78?[-33.38,-432.78]:[junction[0],junction[2]],mid=p.point(p.L-1.4,0,0);return {p:pt,yaw:Math.atan2(mid[0]-pt[0],pt[1]-mid[2]),pitch:.052};}
  const a=p.point(1.1,0,0);return {p:[a[0],a[2]],yaw:Math.atan2(p.ux,-p.uz),pitch:-.015};
 }
 Y.LangrunCrossings={names,plans,emit,fit,approach,height,width,dressBanks,bankMargin};
}

// 61. LinhuCourt
{
 const centre=15.2,basinV=10.18,pineId=800120,world=(u,v)=>Y.Building050.world(u,v),local=(x,z)=>Y.Building050.local([x,z]);
 const xyz=(u,y,v)=>{const [x,z]=world(u,v);return [x,y,z];},pinePoint=()=>world(10.2,14.6);
 const pathControls=[[-1.06,18.10,.82],[1.25,20.03,.86],[5.30,21.34,.90],[9.13,21.08,.91],[12.74,19.63,.92],[15.03,17.16,.95],[15.40,14.5,1.11],[15.22,12.32,2.12],[centre,11.25,2.51],[centre,9.80,2.51],[centre,8.15,2.15]];
 function stations(){
  const points=M.catmull(pathControls,9);
  return points.map(([u,v,r],i)=>{const prev=points[Math.max(0,i-1)],next=points[Math.min(i+1,points.length-1)],du=next[0]-prev[0],dv=next[1]-prev[1],len=Math.hypot(du,dv);return {u,v,r,nx:-dv/len,nz:du/len};});
 }
 function floorHeight(x,z,terrain,anchor){
  const [u,v]=local(x,z),start=pathControls[0],entry=M.clamp(1-Math.hypot(u-start[0],v-start[1])/2.6,0,1);
  const natural=terrain+.066+.054*entry,away=Math.max(Math.abs(u-centre)-1.12,Math.abs(v-basinV)-.89,0),fit=M.smooth(M.clamp(away/1.48,0,1));
  const apron=Math.max(terrain+.047,anchor+.238-M.clamp((9.29-v)/.96,0,1)*.114);
  return natural*fit+apron*(1-fit);
 }
 function emitGround(engine){
  const lanes=stations(),stone=new G.Geometry(),kerb=new G.Geometry(),slates=new G.Geometry(),point=(s,d,y=0)=>xyz(s.u+s.nx*d,y,s.v+s.nz*d);
  const face=(g,a,b,c,d)=>{const ps=[a,b,c,d];if(M.cross(M.sub(b,a),M.sub(c,a))[1]<0)ps.reverse();const uv=ps.map(p=>local(p[0],p[2]));g.tri(...ps.slice(0,3),uv.slice(0,3));g.tri(ps[0],ps[2],ps[3],[uv[0],uv[2],uv[3]]);};
  const divisions=[-1,-.60,-.32,0,.32,.60,1];let distance=0,nextSlate=2.1,count=0;
  for(let i=1;i<lanes.length;i++){
   const a=lanes[i-1],b=lanes[i];
   for(let j=1;j<divisions.length;j++){const l=divisions[j-1],r=divisions[j];face(stone,point(a,l*a.r),point(b,l*b.r),point(b,r*b.r),point(a,r*a.r));}
   for(const s of [-1,1]){const da=s*(a.r+.093),db=s*(b.r+.093),pa=point(a,da),pb=point(b,db);face(kerb,point(a,s*a.r),point(b,s*b.r),pb,pa);const corners=[pa,pb,point(b,db,-.32),point(a,da,-.32)];if(s>0)corners.reverse();kerb.quad(...corners);}
   distance+=Math.hypot(b.u-a.u,b.v-a.v);
   if(distance>=nextSlate&&b.v>13.25){
    const mid=(count%2?.15:-.13),half=.39+(count%3)*.042,t=.19+(count%2)*.025,corner=(d,l)=>xyz(b.u+b.nx*(mid+d)+b.nz*l,.009,b.v+b.nz*(mid+d)-b.nx*l);
    face(slates,corner(-half,-t),corner(half,-t),corner(half,t),corner(-half,t));nextSlate+=1.48+(count++%3)*.19;
   }
  }
  for(const [key,g,col,mat] of [['pebbles',stone,'#aaa799',55],['edging',kerb,'#88887d',24],['insets',slates,'#74776e',24]])engine.add('site-walk-linhu-'+key,g,M.identity(),col,[mat,154,0,0]);
 }
 const oldCourtKey='050-central-court-paving';
 function basinStones(warp,clip){
  let gravel;emitGround({add(key,geo){if(key==='site-walk-linhu-pebbles')gravel=geo;}});
  const bed=warp('site-walk-linhu-pebbles',gravel).v,out=[];
  for(const side of [-1,1]){
   const u=centre+side*1.18,v=basinV+.85,ring=[[-.38,-.13],[-.23,-.23],[.27,-.19],[.39,-.06],[.31,.16],[-.03,.23],[-.34,.13]].map(([du,dv])=>world(u+du,v+dv+side*du*.21));
   const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]),l=Math.min(...xs),r=Math.max(...xs),n=Math.min(...zs),s=Math.max(...zs);
   for(let i=0;i<bed.length;i+=24){
    let poly=[0,8,16].map(k=>Array.from(bed.subarray(i+k,i+k+8)));
    if(poly.every(p=>p[0]<l)||poly.every(p=>p[0]>r)||poly.every(p=>p[2]<n)||poly.every(p=>p[2]>s))continue;
    for(let k=0;k<ring.length&&poly.length>=3;k++)poly=clip(poly,ring[k],ring[(k+1)%ring.length]);
    for(let j=1;j+1<poly.length;j++){const face=[poly[0],poly[j],poly[j+1]];if(Math.abs((face[1][0]-face[0][0])*(face[2][2]-face[0][2])-(face[2][0]-face[0][0])*(face[1][2]-face[0][2]))<1e-9)continue;for(const p of face)out.push(p[0],p[1]+.009,p[2],...p.slice(3));}
   }
  }
  return {v:Float32Array.from(out),detailWidth:0};
 }
 const stepKey='050-bamboo-entry-provisional-box',basinKey='050-bamboo-entry-provisional-entry-basin-profile';
 const doorKey='050-court-center-south-050-bamboo-door-box',postKey='050-court-center-south-cyl10_1';
 const bambooWoodKey='050-bamboo-entry-provisional-cyl8_1',bambooLeafKey='050-bamboo-entry-provisional-050-bamboo-fine-leaves';
 const sourceKeys=new Set([stepKey,basinKey,doorKey,postKey,bambooWoodKey,bambooLeafKey]);
 const bambooRetreats=[[6,-.558,-.138],[9,-.627,-.114],[10,-.064,-.009],[12,-.713,-.023],[13,-.639,-.020],[21,.822,-.203],[24,.627,-.114],[25,.064,-.009],[27,.711,-.020],[28,.645,-.018]];
 function fitBamboo(key,rows,geometry){
  const wood=key===bambooWoodKey,data=wood?rows.slice():rows,mesh=wood?geometry:{...geometry,v:new Float32Array(geometry.v)};
  const stream=wood?data:mesh.v,stride=wood?28:8,offset=wood?12:0,perCulm=wood?6:70*6;
  if(stream.length!==30*perCulm*stride)throw Error('Review the Linhuxuan culm, branch and leaf grouping');
  const origin=world(0,0);
  for(const [culm,du,dv] of bambooRetreats){const target=world(du,dv),dx=target[0]-origin[0],dz=target[1]-origin[1];for(let i=culm*perCulm*stride+offset,end=i+perCulm*stride;i<end;i+=stride){stream[i]+=dx;stream[i+2]+=dz;}}
  return {geometry:mesh,data,spatial:Y.Visibility.prepare(data,mesh),count:data.length/28};
 }
 function fit(key,rows,geometry){
  if(!sourceKeys.has(key))return null;
  if(key===bambooWoodKey||key===bambooLeafKey)return fitBamboo(key,rows,geometry);
  let data=rows.slice();
  if(key===doorKey){const kept=[];for(let i=0;i<data.length;i+=28)if(Math.abs(data[i+13]-3.385)>.02)kept.push(...data.subarray(i,i+28));data=new Float32Array(kept);}
  else for(let i=0;i<data.length;i+=28){
   if(key===basinKey){data[i+13]+=.238;continue;}
   const [u,v]=local(data[i+12],data[i+14]);
   if(key===postKey){if(Math.abs(Math.abs(u-centre)-1.54)>.05)continue;const [x,z]=world(u,6.69);data[i+12]=x;data[i+14]=z;for(const j of [0,2,8,10])data[i+j]*=1.51;}
   else if(v>9)data[i+13]+=.238;
   else if(v>7.7){const h=v>8?.242:.361;data[i+5]=h;data[i+13]=h*.5;}
  }
  return {geometry,data,spatial:Y.Visibility.prepare(data,geometry),count:data.length/28};
 }
 function emitDoor(engine){
  const pieces=new Map(),part=(name,color,mat)=>(!pieces.has(name)&&pieces.set(name,{g:new G.Geometry(),color,mat}),pieces.get(name).g);
  const wood=part('timber','#784039',24),dark=part('lattice','#563d32',24),glass=part('transom-glass','#989c8f',5);
  const red=part('beam','#913a2d',24),blue=part('paint-blue','#4d6987',24),buff=part('paint-ochre','#c39b62',24),light=part('paint-light','#acaeb1',24);
  function plaque(g,outline,v,thickness){
   const ps=outline.map(([u,h])=>xyz(u,h,v)),back=outline.map(([u,h])=>xyz(u,h,v-thickness)),mid=M.mul(ps.reduce((a,b)=>M.add(a,b),[0,0,0]),1/ps.length);
   for(let i=0;i<ps.length;i++){const k=(i+1)%ps.length;g.tri(mid,ps[i],ps[k]);g.quad(back[i],back[k],ps[k],ps[i]);}
  }
  const rect=(g,u,y,w,h,v,t)=>plaque(g,[[u-w/2,y-h/2],[u+w/2,y-h/2],[u+w/2,y+h/2],[u-w/2,y+h/2]],v,t);
  const rail=(g,a,b,width,v,thickness)=>{const du=b[0]-a[0],dh=b[1]-a[1],scale=.5*width/Math.hypot(du,dh),dx=-dh*scale,dy=du*scale;plaque(g,[[a[0]-dx,a[1]-dy],[b[0]-dx,b[1]-dy],[b[0]+dx,b[1]+dy],[a[0]+dx,a[1]+dy]],v,thickness);};
  for(let j=0;j<4;j++){const x=centre+(j-1.5)*.508;for(const s of [-1,1]){rect(dark,x+s*.149,2.17,.018,1.52,6.325,.035);rect(dark,x,2.17+s*.752,.310,.020,6.325,.035);}}
  const railY=3.385;
  for(let bay=-1;bay<=1;bay++){
   const u=centre+bay*.673,w=.627,h=.552;rect(glass,u,railY,w,h,6.29,.024);
   for(const side of [-1,1])rect(wood,u+side*(w+.02)/2,railY,.039,h+.07,6.417,.09);
   for(const side of [-1,1])rect(wood,u,railY+side*(h+.026)/2,w,.044,6.417,.09);
   const cw=w/3,ch=h/2,cut=.047;
   for(let i=0;i<3;i++)for(let j=0;j<2;j++){const l=u-w/2+i*cw,r=l+cw,b=railY-h/2+j*ch,t=b+ch,outline=[[l+cut,b],[r-cut,b],[r,b+cut],[r,t-cut],[r-cut,t],[l+cut,t],[l,t-cut],[l,b+cut]];for(let k=0;k<8;k++)if(!(k===4&&j===0)&&!(k===2&&i<2))rail(dark,outline[k],outline[(k+1)%8],.012,6.375,.031);}
  }
  for(const side of [-1,1])engine.add('linhu-column-bases',G.cylinder(20,.91),M.transform(xyz(centre+side*1.54,.477,6.69),[.208,.085,.208]),'#c1bdae',[24,154,0,0]);
  rect(red,centre,3.83,3.57,.28,6.89,.26);rect(blue,centre,4.007,3.70,.10,6.92,.27);rect(buff,centre,3.974,3.67,.020,6.933,.02);
  for(let j=-8;j<=8;j++){const x=centre+j*.203;rect(buff,x,4.007,.071,.049,6.934,.013);rect(blue,x,4.010,.043,.031,6.939,.008);}
  for(const [n,g] of [[0,buff],[1,blue],[2,light]]){const v=6.919+n*.008,t=.012;for(let i=0;i<4;i++)rect(g,centre,3.905-i*.038+n*.009,.99-i*.127-n*.084,.061,v,t);}
  for(const sign of [-1,1]){const u=centre+sign*1.48;for(let j=0;j<3;j++){rect(j===2?buff:blue,u-sign*j*.043,3.665+j*.045,.25+j*.107,.063,6.911,.13);rect(light,u-sign*j*.043,3.665+j*.045,.10+j*.042,.014,6.922,.014);}}
  for(const [key,{g,color,mat}] of pieces)engine.add('linhu-door-'+key,g,M.identity(),color,[mat,154,0,0]);
 }
 function emitBamboo(engine){
  const rng=M.rng(50154),stems=new G.Geometry(),nodes=new G.Geometry(),shade=new G.Geometry(),sun=new G.Geometry();
  const tube=(g,a,b,r,R,n)=>{
   const axis=M.norm(M.sub(b,a)),side=M.norm(M.cross(axis,[0,0,1])),front=M.cross(axis,side);
   const ring=(p,h,i)=>M.add(p,M.add(M.mul(side,h*Math.cos(i*TAU/n)),M.mul(front,h*Math.sin(i*TAU/n))));
   for(let i=0;i<n;i++)g.quad(ring(a,r,i+1),ring(a,r,i),ring(b,R,i),ring(b,R,i+1));
  };
  for(let culm=0;culm<4;culm++){
   const bx=(rng()-.5)*.61,bz=(rng()-.5)*.64,h=2.95+rng()*1.78,lean=.31+rng()*.67,along=t=>[bx+lean*t*t,h*t,bz+Math.sin(culm+1)*.28*t*t];
   for(let j=0;j<9;j++){
    const lo=j/9,hi=(j+1)/9,a=along(lo),b=along(hi),r=.023-.012*lo,R=.023-.012*hi;
    tube(stems,a,b,r,R,7);if(j)tube(nodes,a,along(lo+.004),r*1.25,r*1.2,7);if(j<3)continue;
    for(let twig=0;twig<2;twig++){
     const ang=culm*2.4+j*1.89+twig*2.86,dx=Math.cos(ang),dz=Math.sin(ang),length=.46+rng()*.59,tip=t=>[a[0]+t*length*dx,a[1]+.32*t-.50*t*t,a[2]+t*length*dz];
     tube(stems,a,tip(.5),.009,.006,5);tube(stems,tip(.5),tip(1),.006,.002,5);
     for(let k=1;k<=7;k++)for(const sign of [-1,1]){
      const p=tip((k-.10*rng())/8),theta=ang+sign*(.38+rng()*.72),ux=Math.cos(theta),uz=Math.sin(theta),len=.19+rng()*.19,width=.017+rng()*.015,drop=.09+rng()*.16;
      const q=(t,side,y)=>[p[0]+len*t*ux-width*side*uz,p[1]+y,p[2]+len*t*uz+width*side*ux],a1=q(.43,1,-.14*drop),ridge=q(.48,0,-.07*drop),b1=q(.49,-1,-.16*drop),end=q(1,0,-drop),g=(culm+j+k+twig)%3?shade:sun;
      g.tri(p,a1,ridge);g.tri(a1,end,ridge);g.tri(p,ridge,b1);g.tri(ridge,end,b1);
     }
    }
   }
  }
  for(const [u,v,h,rot,burial] of [[12.502,8.351,.99,.35,.018],[11.4,9.8,1.12,-.41,.031],[12.5,11.9,1.03,.52,.021],[11.7,13.4,1.16,-.12,.022],[12.9,15.1,1.04,.66,.018],[12.4,16.6,.91,-.7,.017],[17.9,8.7,1.16,2.97,.012],[18.8,10.1,1.04,2.67,.015],[18.3,12.0,1.12,3.42,.015],[18.5,14.1,1.06,2.80,.014],[17.4,15.7,.96,3.46,.029],[17.8,17.2,.89,2.91,.023]]){
   const [x,z]=world(u,v),m=M.transform([x,Y.Landscape42.elevation(x,z)+.012-burial,z],[h,h,h],rot);
   for(const [key,g,col,mat] of [['culms',stems,'#778666',24],['nodes',nodes,'#9b9e73',24],['shade',shade,'#4d7452',3],['light',sun,'#6f925a',3]])engine.add('linhu-bamboo-'+key,g,m,col,[mat,154,0,0]);
  }
 }
 function emitFurniture(engine){
  const frame=new G.Geometry(),sign=new G.Geometry(),ink=new G.Geometry();
  const block=(g,x,y,z,w,h,d)=>{const f=(a,b,c)=>[x+a*w,y+b*h,z+c*d],a=.5;g.quad(f(-a,-a,a),f(a,-a,a),f(a,a,a),f(-a,a,a));g.quad(f(a,-a,-a),f(-a,-a,-a),f(-a,a,-a),f(a,a,-a));g.quad(f(-a,-a,-a),f(-a,-a,a),f(-a,a,a),f(-a,a,-a));g.quad(f(a,-a,a),f(a,-a,-a),f(a,a,-a),f(a,a,a));g.quad(f(-a,a,a),f(a,a,a),f(a,a,-a),f(-a,a,-a));};
  for(const s of [-1,1])block(frame,s*.38,.43,0,.046,.86,.05);
  block(frame,0,.867,0,.88,.048,.070);block(frame,0,.235,0,.80,.033,.045);block(sign,0,.537,0,.728,.336,.027);
  const glyphs={'临':['2,2 2,10','4.5,1 4.5,12','7.8,1 6.1,4.3','7.0,3 12.5,3','8.5,4.4 10.3,5.9','6.7,7.0 12.0,7.0 12.0,11.6 6.7,11.6 6.7,7.0','9.35,7 9.35,11.5'],'湖':['1,2 2.5,3','0.6,5.3 2.1,6.2','1.1,11.6 3.1,8.0','3.5,4.4 8.1,4.4','5.8,1.0 5.8,7.2','3.9,7.3 7.6,7.3 7.6,10.9 3.9,10.9 3.9,7.3','9.1,2 12.4,2 12.4,11.4 11.7,12 10.7,11.7','9.1,2 9.1,6.8 8.9,9.6 8.2,11.7','9.2,5.0 12.2,5.0','9.2,7.8 12.2,7.8'],'轩':['1,3 6.9,3','4.7,1 2.1,7.4 6.8,7.4','4.8,5.0 4.8,12','1.1,10.3 7.0,9.2','7.4,2.6 12.4,2.6','7,6.3 12.9,6.3','9.9,2.8 9.9,12'],L:['0,0 0,6 4,6'],I:['2,0 2,6'],N:['0,6 0,0 4,6 4,0'],H:['0,0 0,6','4,0 4,6','0,3 4,3'],U:['0,0 0,5 1,6 3,6 4,5 4,0'],X:['0,0 4,6','4,0 0,6'],A:['0,6 2,0 4,6','1,4 3,4']};
  const stroke=(points,x,y,scale,weight)=>{const path=points.split(' ').map(pair=>pair.split(',').map(Number));for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),px=dy*weight/len,pz=dx*weight/len,q=(v,s)=>[x+v[0]*scale+s*px,y-v[1]*scale+s*pz,.0145];ink.quad(q(a,1),q(a,-1),q(b,-1),q(b,1));}};
  for(const [j,char] of [...'临湖轩'].entries())for(const path of glyphs[char])stroke(path,-.297+j*.233,.637,.0100,.0040);
  let xt=-.294;for(const c of 'LIN HU XUAN'){if(c!==' ')for(const path of glyphs[c])stroke(path,xt,.469,.0080,.0035);xt+=c===' '?.037:.056;}
  const pose=(u,v,r)=>{const [x,z]=world(u,v);return M.transform([x,Y.Landscape42.elevation(x,z),z],[1,1,1],r);},stand=pose(13.03,17.52,-.48);
  for(const [key,g,col] of [['sign-frame',frame,'#b7b7a9'],['enamel',sign,'#dadbd2'],['sign-lettering',ink,'#345754']])engine.add('linhu-garden-'+key,g,stand,col,[24,154,0,0]);
  const panel=new G.Geometry(),mark=new G.Geometry(),small=pose(17.58,12.72,-.33);
  for(const x of [-.18,.18])block(panel,x,.19,0,.027,.38,.032);
  block(panel,0,.50,0,.47,.32,.034);
  const circle=(i,r)=>[Math.cos(i*Math.PI/8)*r,.50+Math.sin(i*Math.PI/8)*r,.0185];
  for(let i=0;i<16;i++)mark.quad(circle(i,.112),circle(i+1,.112),circle(i+1,.092),circle(i,.092));
  mark.quad([-.083,.569,.019],[.069,.417,.019],[.083,.431,.019],[-.069,.583,.019]);
  engine.add('linhu-garden-verge-panel',panel,small,'#c9c8b3',[24,154,0,0]);engine.add('linhu-garden-verge-mark',mark,small,'#965e4c',[24,154,0,0]);
  const metal=new G.Geometry(),lens=new G.Geometry();block(metal,0,.132,0,.045,.264,.045);
  const courses=(g,levels)=>{const pt=(i,r,h)=>[Math.sin((i+.5)*Math.PI/2)*r,h,Math.cos((i+.5)*Math.PI/2)*r];for(let j=1;j<levels.length;j++)for(let k=0;k<4;k++){const [a,y]=levels[j-1],[b,h]=levels[j];g.quad(pt(k,a,y),pt(k+1,a,y),pt(k+1,b,h),pt(k,b,h));}};
  courses(metal,[[.030,.24],[.089,.267],[.092,.29]]);courses(lens,[[.079,.286],[.115,.412]]);courses(metal,[[.13,.411],[.13,.426],[.065,.475],[.018,.481],[.008,.504]]);
  for(const [u,v] of [[5.7,22.72],[9.95,18.95],[14.55,18.8],[16.86,13.95]]){const m=pose(u,v,.2);engine.add('linhu-garden-lanterns',metal,m,'#495451',[24,154,0,0]);engine.add('linhu-garden-lantern-glass',lens,m,'#b3afa0',[24,154,0,0]);}
 }
 function visitorPath(roadEnd){
  const path=[roadEnd.slice()];
  for(const s of stations().slice(1)){if(s.v<8.61)break;const lamp=.24*M.smooth(M.clamp(1-Math.hypot(s.u-14.14,s.v-18.41)/2,0,1)),basin=1.58*M.smooth(M.clamp((14.4-s.v)/3.2,0,1));path.push(world(s.u-basin-s.nx*lamp,s.v-s.nz*lamp));}
  path.push(world(13.62,8.61));return path;
 }
 function guideHeight(x,z,terrain,anchor){const [u,v]=local(x,z),entry=pathControls[0],t=M.smooth(M.clamp((Math.hypot(u-entry[0],v-entry[1])-1.05)/1.7,0,1));return (terrain+.32)*(1-t)+(floorHeight(x,z,terrain,anchor)+.032)*t;}
 function approach(){const p=world(15.06,17.38),q=world(centre,6.64);return {p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:.029};}
 const landing={pickId:154,ring:[[13.66,6.29],[16.74,6.29],[16.74,7.35],[13.66,7.35],[13.66,6.29]].map(([u,v])=>world(u,v))};
 function collectLanding(key,geometry,rows,Y,floor,wall){
  const support=key===stepKey;if(!support&&key!==doorKey&&key!==postKey&&key!=='linhu-column-bases')return;
  const vs=geometry().v;
  for(let i=0;i<rows.length;i+=28){
   const m=rows.subarray(i,i+28);if(m[21]!==154)continue;
   const [u,v]=local(m[12],m[14]);if(u<13.4||u>17||v>7.38||v<6.15)continue;
   for(let j=0;j<vs.length;j+=24){const tri=[0,8,16].map(k=>M.apply(m,[vs[j+k],vs[j+k+1],vs[j+k+2],1]).slice(0,3)),normal=M.cross(M.sub(tri[1],tri[0]),M.sub(tri[2],tri[0])),length=Math.hypot(...normal);if(support&&normal[1]>.999*length)floor(154,tri);else if(!support&&Math.abs(normal[1])<.06*length)wall(154,tri);}
  }
 }
 const emit=engine=>{emitGround(engine);emitDoor(engine);emitBamboo(engine);emitFurniture(engine);};
 Y.LinhuCourt={oldCourtKey,basinStones,landing,collectLanding,world,local,floorHeight,guideHeight,visitorPath,stations,sourceKeys,stepKey,basinKey,bambooLeafKey,fit,emit,approach,pineId,pinePoint};
}

// 62. LuceCourt
{
 const id=144,centre=[-40.69545,-155.09135],soil=4.65,paved=soil+.075,deck=5.84,stepCount=7,landing=5.06,foot=7.13,gate=7.67;
 const at=(u,y,v)=>[centre[0]-u,y,centre[1]+v],plinthKeys=new Map([['v30-clipped-144-luce-#b0afa4|10|0','wall'],['v30-clipped-144-luce-#c2c1b6|10|0','coping'],['v30-clipped-144-luce-#bebbad|10|0','deck']]);
 const yaw=137*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw);
 function fitFrame(key,rows,i){
  if(plinthKeys.has(key)||key==='v30-footprint-base-144'||!(key.startsWith('v30-')||key==='luce144-stone-finial'))return false;
  for(const k of [0,4,8,12]){const pos=k===12,ox=pos?centre[0]:0,oz=pos?centre[1]:0,oy=pos?soil:0,x=rows[i+k]-ox,z=rows[i+k+2]-oz;rows[i+k]=ox+1.22*(c*x-s*z);rows[i+k+2]=oz+1.22*(s*x+c*z);rows[i+k+1]=oy+.84*(rows[i+k+1]-oy);}
  return true;
 }
 const quad=(g,a,b,c,d,normal)=>{if(M.dot(M.cross(M.sub(b,a),M.sub(c,a)),normal)<0)g.quad(d,c,b,a);else g.quad(a,b,c,d);};
 function strip(g,points,w,d=w){
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],axis=M.norm(M.sub(b,a)),ref=Math.abs(axis[0])<.9?[1,0,0]:[0,0,1];
   const u=M.mul(M.norm(M.sub(ref,M.mul(axis,M.dot(ref,axis)))),d/2),v=M.mul(M.norm(M.cross(axis,u)),w/2);
   const offsets=[M.sub(M.mul(u,-1),v),M.sub(u,v),M.add(u,v),M.sub(v,u)],lo=offsets.map(o=>M.add(a,o)),hi=offsets.map(o=>M.add(b,o));
   for(let j=0;j<4;j++){const k=(j+1)%4;g.quad(lo[j],lo[k],hi[k],hi[j]);}
   g.quad(...lo.reverse());g.quad(...hi);
  }
 }
 function stoneCourse(g,a,b,lo,hi,seed){
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),nx=dz/length,nz=-dx/length,outward=(a[0]+b[0]-2*centre[0])*nx+(a[1]+b[1]-2*centre[1])*nz>0?1:-1;
  const pt=(t,y,d)=>[a[0]+t*dx/length+outward*nx*d,y,a[1]+t*dz/length+outward*nz*d],n=[outward*nx,0,outward*nz],rows=3,rng=M.rng(seed);
  for(let j=0;j<rows;j++){
   let t=0;const y=lo+(j+.5)*(hi-lo)/rows;
   while(t<length-.06){
    const width=Math.min(length-t,.29+.38*rng()),h=(hi-lo)/rows,shape=[[-.49,.21],[-.34,-.45],[.18,-.47],[.49,-.12],[.39,.39],[-.14,.47]];
    const rim=shape.map(([u,v])=>pt(t+width*(.5+u+(rng()-.5)*.06),y+h*(v+(rng()-.5)*.11),.011+.010*rng())),middle=pt(t+width*(.4+.20*rng()),y+h*(rng()-.5)*.15,.032);
    for(let k=0;k<rim.length;k++){const p=rim[k],q=rim[(k+1)%rim.length];if(M.dot(M.cross(M.sub(p,middle),M.sub(q,middle)),n)>0)g.tri(middle,p,q);else g.tri(middle,q,p);}
    t+=width;
   }
  }
 }
 let baseMeshes;
 function base(){
  if(baseMeshes)return baseMeshes;
  const g={footprint:new G.Geometry(),wall:new G.Geometry(),coping:new G.Geometry(),deck:new G.Geometry(),rubble:new G.Geometry()},r=4.87/Math.cos(Math.PI/8),edge=[];
  for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4;edge.push([centre[0]+r*Math.cos(a),centre[1]+r*Math.sin(a)]);}
  for(let i=0;i<8;i++){
   const a=edge[i],b=edge[(i+1)%8],pt=(p,y,k=1)=>[centre[0]+(p[0]-centre[0])*k,y,centre[1]+(p[1]-centre[1])*k],n=[a[0]+b[0]-2*centre[0],0,a[1]+b[1]-2*centre[1]];
   quad(g.wall,pt(a,soil-.30),pt(b,soil-.30),pt(b,deck-.14),pt(a,deck-.14),n);
   quad(g.coping,pt(a,deck-.15,1.012),pt(b,deck-.15,1.012),pt(b,deck,1.012),pt(a,deck,1.012),n);
   g.deck.tri(at(0,deck,0),pt(b,deck,1.012),pt(a,deck,1.012));g.footprint.tri(at(0,soil+.018,0),pt(b,soil+.018,1.003),pt(a,soil+.018,1.003));
   stoneCourse(g.rubble,a,b,soil-.04,deck-.14,144+i);
  }
  return baseMeshes=g;
 }
 function fitWindows(key,rows){
  if(key!=='v30-cyl8_1')return;
  const group=[];
  for(let i=0;i<rows.length;i+=28){
   if(rows[i+21]!==id||rows[i+20]!==20||Math.abs(rows[i+23]-.86)>.001)continue;
   group.push(i);if(group.length!==28)continue;
   const j=group[0],len=Math.hypot(rows[j+4],rows[j+6]),tx=rows[j+4]/len,tz=rows[j+6]/len,nx=tz,nz=-tx,plane=nx*rows[j+12]+nz*rows[j+14];
   let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
   for(const k of group)for(const t of [0,1]){const u=tx*(rows[k+12]+t*rows[k+4])+tz*(rows[k+14]+t*rows[k+6]),y=rows[k+13]+t*rows[k+5];left=Math.min(left,u);right=Math.max(right,u);bottom=Math.min(bottom,y);top=Math.max(top,y);}
   const point=(u,h)=>[nx*plane+tx*(left+(right-left)*u),bottom+(top-bottom)*h,nz*plane+tz*(left+(right-left)*u)];
   let index=0;
   const bar=(u,v,x,y,r)=>{const k=group[index++],a=point(u,v),b=point(x,y),dir=M.sub(b,a),n=[nx,0,nz],side=M.norm(M.cross(n,dir));rows.set([...M.mul(n,r),0,...dir,0,...M.mul(side,r),0,...a,1],k);rows.set(M.color('#4e695a'),k+16);};
   for(const u of [.25,.5,.75])bar(u,0,u,1,.021);
   for(const h of [.16,.76,.95])bar(0,h,1,h,.020);
   for(let k=0;k<4;k++){const mid=(k+.5)/4;for(const sign of [-1,1]){const stile=mid+sign*.093,header=mid+sign*.054;bar(stile,.16,stile,.76,.011);bar(header,.79,header,.92,.013);}bar(mid-.091,.67,mid+.091,.67,.012);}
   for(const h of [.22,.86])bar(0,h,1,h,.010);
   group.length=0;
  }
  if(group.length)throw Error('Incomplete Luce Pavilion window bay');
 }
 function fit(key,rows){
  const part=key==='v30-footprint-base-144'?'footprint':plinthKeys.get(key);if(!part)return null;
  if(rows.length!==28||rows[21]!==id)throw Error('Review Luce Pavilion plinth registration');
  const geometry={v:new Float32Array(base()[part].v)},data=new Float32Array(rows);
  data.set(M.identity());data.set(M.color({wall:'#9b907e',coping:'#bebcb1',deck:'#aeaba2',footprint:'#918674'}[part]),16);
  return {geometry,data,count:1,spatial:Y.Visibility.prepare(data,geometry)};
 }
 function entranceFrame(g,glass,bars){
  const u=3.48,pt=(v,y,d=0)=>at(u+d,y,v);
  for(const v of [-1.25,1.25,-.82,.82])strip(g,[pt(v,deck),pt(v,8.96)],.074,.080);
  for(const y of [8.64,8.97])strip(g,[pt(-1.29,y),pt(1.29,y)],.120,.105);
  for(const side of [-1,1]){
   const a=side*.86,b=side*1.21;quad(glass,pt(a,deck+.65,-.024),pt(b,deck+.65,-.024),pt(b,8.62,-.024),pt(a,8.62,-.024),[-1,0,0]);
   for(const v of [a,b,(a+b)/2])strip(bars,[pt(v,deck+.66),pt(v,8.64)],.036,.044);
   for(const y of [deck+.66,7.49,8.29,8.55])strip(bars,[pt(a,y),pt(b,y)],.034,.043);
  }
 }
 function stairs(g){
  const half=1.33,edge=.27,run=(foot-landing)/stepCount,rise=(deck-paved)/stepCount,tread=(a,b,y)=>quad(g,at(a,y,-half),at(b,y,-half),at(b,y,half),at(a,y,half),[0,1,0]);
  tread(4.73,landing,deck);
  for(let i=0;i<stepCount;i++){const outer=foot-run*i,inner=outer-run,top=paved+rise*(i+1);tread(inner,outer,top);quad(g,at(outer,top-rise,-half),at(outer,top-rise,half),at(outer,top,half),at(outer,top,-half),[-1,0,0]);}
  for(const side of [-1,1]){
   const v=side*half,outer=v+side*edge,n=[0,0,side],a=landing-.18,b=foot+.09,hi=deck+.062,lo=paved+.045;
   quad(g,at(a,hi,outer),at(b,lo,outer),at(b,lo,v),at(a,hi,v),[0,1,0]);
   for(const [z,sign] of [[v,-1],[outer,1]])quad(g,at(a,soil-.05,z),at(b,soil-.05,z),at(b,lo,z),at(a,hi,z),M.mul(n,sign));
  }
 }
 function gardenGate(g,iron,bamboo){
  const stick=(v0,h0,v1,h1,w,d=w,u=gate)=>strip(g,[at(u,paved+h0,v0),at(u,paved+h1,v1)],w,d),crown=v=>1.27-.24*Math.pow(Math.abs(v)/.94,1.7);
  for(const v of [-1.68,-.98,.98,1.68])stick(v,-.04,v,1.27,.117,.14);
  for(const [lo,hi,moving] of [[-1.62,-1.04,false],[-.92,-.016,true],[.016,.92,true],[1.04,1.62,false]]){
   const top=v=>moving?crown(v):1.13,count=moving?7:4;
   for(const h of [.12,.58])stick(lo,h,hi,h,.066,.078);
   for(let k=0;k<=count;k++){const v=lo+(hi-lo)*k/count;stick(v,.595,v,top(v),k===0||k===count?.060:.038,.050);if(k){const prev=lo+(hi-lo)*(k-1)/count;stick(prev,top(prev),v,top(v),.07,.080);}}
   for(const dir of [-1,1])for(let t=lo-.46;t<hi;t+=.20){const a=Math.max(lo,t),b=Math.min(hi,t+.46);if(b-a<=.01)continue;const h=v=>dir>0?.13+v-t:.59-v+t;stick(a,h(a),b,h(b),.033,.032,gate+dir*.018);}
  }
  for(const x of [-1,1])for(const h of [.24,.94])strip(iron,[at(gate+.073,paved+h,x*.98),at(gate+.074,paved+h,x*.84)],.032,.018);
  for(const side of [-1,1]){const length=side<0?6.0:3.9,point=(v,y,u=0)=>at(gate+u,paved+y,side*(1.73+v));strip(bamboo,[point(0,.39),point(length,.39)],.043);for(let v=.12;v<length-.31;v+=.35){strip(bamboo,[point(v,0),point(v+.24,.54)],.026);strip(bamboo,[point(v+.24,0,.012),point(v,.54,.012)],.027);}}
 }
 function basementVent(g,slats){
  const u=4.95,v=-1.76,frame=(y,z)=>at(u,y,v+z);quad(g,frame(paved+.11,-.26),frame(paved+.11,.26),frame(paved+.68,.26),frame(paved+.68,-.26),[-1,0,0]);
  for(let i=0;i<8;i++){const y=paved+.15+i*.066;for(const [l,r] of [[-.22,-.018],[.018,.22]])quad(slats,at(u+.026,y,v+l),at(u+.026,y,v+r),at(u+.004,y+.041,v+r),at(u+.004,y+.041,v+l),[-1,0,0]);}
 }
 function paving(engine){
  const layers=[new G.Geometry(),new G.Geometry(),new G.Geometry(),new G.Geometry()],rand=M.rng(736144),rows=[],count=5;
  const lane=[[-12,17.4,20.2],[-8.9,10.8,15.2],[-4.4,7.58,12.0],[3.1,7.55,10.65],[5.9,7.9,10.55],[6.4,7.75,10.35],[8.60,4.45,7.15]];
  for(let j=1;j<lane.length;j++){
   const a=lane[j-1],b=lane[j],n=Math.ceil((b[0]-a[0])/.76);
   for(let k=j===1?0:1;k<=n;k++){const [v,left,right]=M.lerp(a,b,k/n),row=[];for(let i=0;i<=count;i++){const inset=i!==0&&i!==count,randomZ=inset&&k!==0&&k!==n?(rand()-.5)*.31:0;row.push([left+(right-left)*i/count+(inset?(rand()-.5)*.36:0),v+randomZ]);}rows.push(row);}
  }
  const xyz=(p,margin)=>{const [x,,z]=at(p[0],0,p[1]);return [x,Y.Landscape42.elevation(x,z)+margin,z];};
  for(let j=1;j<rows.length;j++)for(let i=1;i<=count;i++){
   const poly=[rows[j-1][i-1],rows[j-1][i],rows[j][i],rows[j][i-1]];quad(layers[0],...poly.map(q=>xyz(q,.066)),[0,1,0]);
   const pieces=rand()<.34?[[poly[0],poly[1],poly[2]],[poly[0],poly[2],poly[3]]]:[poly];
   for(const piece of pieces){
    const center=piece.reduce((s,q)=>[s[0]+q[0]/piece.length,s[1]+q[1]/piece.length],[0,0]),ring=piece.map(q=>xyz(M.lerp(q,center,.026),.078)),layer=layers[1+Math.floor(rand()*3)];
    for(let k=2;k<ring.length;k++){const [a,b,c]=[ring[0],ring[k-1],ring[k]];if(M.cross(M.sub(b,a),M.sub(c,a))[1]>0)layer.tri(a,b,c);else layer.tri(a,c,b);}
   }
  }
  layers.forEach((g,i)=>engine.add('site-walk-luce-flags-'+i,g,M.identity(),['#858375','#b6b3a7','#a7a89e','#b0afa2'][i],[24,id,0,0]));
 }
 function emit(engine){
  const add=(key,g,colour,material)=>engine.add('luce-court-'+key,g,M.identity(),colour,[material,id,0,0]);
  const step=new G.Geometry(),gateWood=new G.Geometry(),hardware=new G.Geometry(),bamboo=new G.Geometry(),vent=new G.Geometry(),slats=new G.Geometry(),jambs=new G.Geometry(),sidelights=new G.Geometry(),sashes=new G.Geometry();
  stairs(step);gardenGate(gateWood,hardware,bamboo);basementVent(vent,slats);entranceFrame(jambs,sidelights,sashes);
  add('door-frame',jambs,'#754438',20);add('side-glass',sidelights,'#929d92',5);add('side-sashes',sashes,'#4c6656',20);
  add('rubble',base().rubble,'#a2947c',10);add('steps',step,'#b9b8ae',24);add('gate',gateWood,'#64574c',20);
  add('hinges',hardware,'#535751',29);add('bamboo',bamboo,'#a29971',20);add('vent',vent,'#525d54',29);add('louvers',slats,'#879085',29);paving(engine);
 }
 const approach=(aspect=1.5)=>{const narrow=M.clamp((1.1-aspect)/.58,0,1),p=at(12.3+4*narrow,0,-2.55+2.35*narrow),q=at(3.55+1.9*narrow,0,.15*(1-narrow));return {p:[p[0],p[2]],yaw:Math.atan2(q[0]-p[0],p[2]-q[2]),pitch:.13-.01*narrow};};
 Y.LuceCourt={id,plinthKeys,fitWindows,fit,fitFrame,emit,approach};
}

// 63. NewSunNorthCourt
{
 const model=Y.StudentCenterSouth46;
 if(model){
  const mid=28.713,top=.22,landing=-2.65,lower=-5.47,upper={start:61.12,outer:61.98,tread:.35,steps:18,v0:10.18,v1:22.27};
  upper.end=upper.start-upper.tread*upper.steps;
  const acrossBridge=v=>2*mid-v,southUpper={...upper,v0:acrossBridge(upper.v1),v1:acrossBridge(upper.v0)};
  const well={u0:43.15,u1:51.90,v0:10.67,v1:21.98},southWell={u0:well.u0,u1:well.u1,v0:acrossBridge(well.v1),v1:acrossBridge(well.v0)};
  const inner={u0:49.78,u1:51.90,start:well.v0,tread:.31,steps:18};inner.end=inner.start+inner.steps*inner.tread;
  const garden={edge:inner.u0-.12,floor:lower-.45,step:.30,start:inner.end+.18,end:inner.end+2.22};
  const sign={east:58.94,top:1.33,pitch:.00413,face:upper.v1-.040},drainU=upper.end-.25,channel=.144,branchV=11.49;
  const drains=[[drainU-channel/2,drainU+channel/2,9.10,upper.v1],[well.u1+.07,drainU-channel/2,branchV-channel/2,branchV+channel/2]];
  const southDrains=drains.map(([a,b,c,d])=>[a,b,acrossBridge(d),acrossBridge(c)]);
  const pavingCuts=[[well.u0,well.u1,well.v0,well.v1],[southWell.u0,southWell.u1,southWell.v0,southWell.v1],...drains,...southDrains].map(([a,b,c,d])=>[a,b,c-mid,d-mid]);
  const o=model.world([0,0]),ex=model.world([1,0]),rotation=Math.atan2(o[1]-ex[1],ex[0]-o[0]),frame=M.transform([o[0],0,o[1]],[1,1,1],rotation),cube=G.box().v;
  const sourceKeys=new Set(['studentcenter195-side-stairs-north-box','studentcenter195-side-stairs-north-cyl8_1','studentcenter195-side-stairs-south-box','studentcenter195-side-stairs-south-cyl8_1','studentcenter195-side-stairs-boundary-box','studentcenter195-side-stairs-street-guard-box']);
  const stone='#bcbab4',steel='#747d7d';let meshes;
  function geometry(){
   if(meshes)return meshes;
   const names=['treads','tread-joints','rails','risers','walls','coping','floor','drain-metal','drain-bed','columns','joints','sign-enamel','well-surface','well-lining','well-planter','well-foliage'];
   const g=Object.fromEntries(names.map(n=>[n,new G.Geometry()])),treadBeds=[],guideFaces=[];
   const box=(part,u,U,y,Yh,v,V)=>{if(U<=u||Yh<=y||V<=v)return;for(let i=0;i<cube.length;i+=8)part.v.push(u+(cube[i]+.5)*(U-u),y+(cube[i+1]+.5)*(Yh-y),v+(cube[i+2]+.5)*(V-v),...cube.slice(i+3,i+8));};
   function rail(a,b,width,depth=width){
    const dir=M.norm(M.sub(b,a)),x=M.mul(M.norm(M.cross(dir,Math.abs(dir[1])>.95?[1,0,0]:[0,1,0])),width*.5),z=M.mul(M.norm(M.cross(dir,x)),depth*.5);
    const rim=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>M.add(p,M.add(M.mul(x,i),M.mul(z,j)))),l=rim(a),r=rim(b);
    g.rails.quad(...l.slice().reverse());g.rails.quad(...r);for(let i=0;i<4;i++){const j=(i+1)%4;g.rails.quad(l[i],l[j],r[j],r[i]);}
   }
   function flight(at,startY,endY,length,count,width){
    const rise=(startY-endY)/count;
    for(let i=0;i<count;i++){
     const a=i*length,b=(i+1)*length,h=startY-i*rise,next=h-rise,q=(atD,y,side)=>at(atD,y,side*width*.5),support=h-.004;
     treadBeds.push([q(a,support,-1),q(b,support,-1),q(b,support,1),q(a,support,1)]);
     for(const [d1,y1,d2,y2] of [[a,h,b-.004,h],[b-.004,h,b,support]])guideFaces.push([q(d1,y1,-1),q(d2,y2,-1),q(d2,y2,1),q(d1,y1,1)]);
     const cells=Math.max(2,Math.round(width/1.2)),pitch=width/cells,edges=[0];for(let x=(i%2?.5:1)*pitch;x<width-.001;x+=pitch)edges.push(x);edges.push(width);
     const stoneStrip=(left,right,joint,slab)=>{
      const face=(d1,y1,d2,y2,part)=>{
       const p=at(d1,y1,left),q=at(d2,y2,left),r=at(d2,y2,right),s=at(d1,y1,right);
       if(joint){part.quad(p,q,r,s);return;}
       const tex=(d,y,x)=>[slab*2+x-left,y1===y2?4+b-d:6+(h-y)/rise],A=tex(d1,y1,left),B=tex(d2,y2,left),C=tex(d2,y2,right),D=tex(d1,y1,right);
       part.tri(p,q,r,[A,B,C]);part.tri(p,r,s,[A,C,D]);
      };
      const cap=joint?g['tread-joints']:g.treads,riser=joint?g['tread-joints']:g.risers;
      face(a,h,b-.004,h,cap);face(b-.004,h,b,h-.004,cap);face(b,h-.004,b,h-.031,cap);face(b,h-.031,b-.012,h-.034,cap);face(b-.012,h-.034,b-.012,next,riser);face(b-.012,next,b,next,riser);
     };
     for(let j=1;j<edges.length;j++){const left=edges[j-1]-width*.5,right=edges[j]-width*.5;if(j>1)stoneStrip(left-.003,left+.003,true);stoneStrip(left+(j>1?.003:0),right-(j<edges.length-1?.003:0),false,(startY===top?0:320)+i*16+j);}
     for(const sign of [-1,1]){const edge=[q(a,endY,sign),q(b,endY,sign),q(b,h-.004,sign),q(a,h,sign)];if(sign>0)edge.reverse();g.risers.quad(...edge);}
    }
   }
   const northMid=(upper.v0+upper.v1)*.5,lowerMid=(inner.u0+inner.u1)*.5;
   flight((d,y,x)=>[upper.start-d,y,northMid+x],top,landing,upper.tread,upper.steps,upper.v1-upper.v0);
   const upperGuideFaces=guideFaces.slice();
   box(g.treads,upper.start,upper.outer,top-.13,top,upper.v0,upper.v1);
   const wallSteps=[[upper.end-.15,59.06,1.335],[59.06,59.71,1.045],[59.71,60.36,.760],[60.36,61.01,.475],[61.01,upper.start,top]];
   const wallHeadAt=u=>(wallSteps.find(([a,b])=>u>=a-1e-4&&u<=b+1e-4)||wallSteps.at(-1))[2];
   for(const [a,b,head] of wallSteps)box(g.walls,a,b,landing,head,upper.v1,upper.v1+.195);
   for(const [a,b,head] of wallSteps)if(head>top+.05)box(g.coping,a,b,head,head+.06,upper.v1-.03,upper.v1+.20);
   box(g.walls,upper.end,upper.start,landing,top+.18,upper.v0-.16,upper.v0);
   box(g.walls,upper.start-2.24,upper.start,top+.18,top+1.05,upper.v0-.16,upper.v0);
   box(g.coping,upper.start-2.24,upper.start,top+1.05,top+1.13,upper.v0-.20,upper.v0+.02);
   const flank=upper.v1-.012;
   for(let u=upper.end;u<upper.start-.001;u+=.91){
    const end=Math.min(u+.91,upper.start),foot=top-(upper.start-u)*(top-landing)/(upper.start-upper.end)-.16;
    for(const [sa,sb,head] of wallSteps){
     const u0=Math.max(u,sa),u1=Math.min(end,sb);if(u1-u0<=.006)continue;
     for(let y=head;y>foot;y-=.63){const bottom=Math.max(foot,y-.63)+.003;g.columns.quad([u1-.003,y-.003,flank],[u1-.003,bottom,flank],[u0+.003,bottom,flank],[u0+.003,y-.003,flank]);}
    }
   }
   const broadHeight=d=>top-d*(top-landing)/(upper.start-upper.end);
   for(const [v,side] of [[upper.v0+.12,-1],[upper.v1-.12,1]]){
    rail([upper.start,broadHeight(0)+.89,v],[upper.end,landing+.89,v],.055);
    rail([upper.end,landing+.89,v],[upper.end-.15,landing+.89,v],.055);
    rail([upper.end-.15,landing+.89,v],[upper.end-.15,landing+.89,side<0?upper.v0:upper.v1],.055);
    if(side<0)rail([upper.start,top+.89,v],[upper.start,top+.89,upper.v0],.055);
    for(let i=0;i<=6;i++){const d=(upper.start-upper.end)*i/6,u=upper.start-d,y=broadHeight(d)+.87;if(side>0&&y-.045>wallHeadAt(u)-.04)rail([u,broadHeight(d)-.01,v],[u,y+.02,v],.042);else rail([u,y,v],[u,y-.045,v+side*.16],.029);}
   }
   rail([61.15,.33,upper.v0-.16],[61.15,1.33,upper.v0-.16],.065);
   flight((d,y,x)=>[lowerMid+x,y,inner.start+d],landing,lower,inner.tread,inner.steps,inner.u1-inner.u0);
   box(g.floor,garden.edge,well.u1,garden.floor-.05,lower,well.v0,well.v1);
   box(g['well-surface'],well.u0,garden.edge,garden.floor-.13,garden.floor,well.v0,well.v1);
   for(let i=0;i<g['well-surface'].v.length;i+=8){const p=g['well-surface'].v;p[i+6]=p[i]-well.u0;p[i+7]=p[i+2]-well.v0;}
   for(let i=1;i<3;i++)box(g.floor,garden.edge-i*garden.step,garden.edge-(i-1)*garden.step,garden.floor,lower-i*.15,garden.start,garden.end);
   const toe=garden.edge-2*garden.step;
   for(const u of [toe,inner.u0+.075]){const foot=u===toe?garden.floor:lower;rail([u,foot,garden.start],[u,foot+1.02,garden.start],.037);}
   for(const h of [.30,.55,.80,1.02])rail([toe,garden.floor+h,garden.start],[inner.u0+.075,lower+h,garden.start],.032);
   for(const h of [.55,.80,1.02])rail([inner.u0+.075,lower+h,garden.start],[inner.u0+.075,lower+h,inner.end],.043);
   const pot={u:garden.edge-.94,U:garden.edge-.38,v:inner.end-3.14,V:garden.start-.20},rim=.047,base=garden.floor,lip=base+.48;
   box(g['well-planter'],pot.u,pot.u+rim,base,lip,pot.v,pot.V);box(g['well-planter'],pot.U-rim,pot.U,base,lip,pot.v,pot.V);
   box(g['well-planter'],pot.u+rim,pot.U-rim,base,lip,pot.v,pot.v+rim);box(g['well-planter'],pot.u+rim,pot.U-rim,base,lip,pot.V-rim,pot.V);
   box(g['well-planter'],pot.u+rim,pot.U-rim,lip-.10,lip-.08,pot.v+rim,pot.V-rim);
   const rand=M.rng(195304),leaves=g['well-foliage'];
   for(let i=0;i<9;i++){
    const x=Math.max(pot.u+.12,Math.min(pot.U-.12,(pot.u+pot.U)*.5+(rand()-.5)*.22)),z=pot.v+.23+i*(pot.V-pot.v-.46)/8,h=.22+.16*rand();
    const stem=[[x-.009,lip-.08,z-.009],[x+.009,lip-.08,z-.009],[x+.009,lip-.08,z+.009],[x-.009,lip-.08,z+.009]];
    for(let j=0;j<4;j++)leaves.tri(stem[j],stem[(j+1)%4],[x,lip+h*.72,z]);
    for(let j=0;j<17;j++){
     const angle=j*2.39996+rand()*.82,dx=Math.cos(angle),dz=Math.sin(angle),reach=.11+.13*rand(),w=.028+.032*rand();
     const y=lip-.06+j*h/24,root=[x,y,z],ridge=[x+dx*reach*.52,y+.12,z+dz*reach*.52],tip=[x+dx*reach,y+.025+.12*rand(),z+dz*reach];
     const left=[ridge[0]-dz*w,ridge[1]-.018,ridge[2]+dx*w],right=[ridge[0]+dz*w,ridge[1]-.018,ridge[2]-dx*w];
     for(const tri of [[root,left,ridge],[ridge,left,tip],[root,ridge,right],[ridge,tip,right]]){leaves.tri(...tri);leaves.tri(tri[2],tri[1],tri[0]);}
    }
   }
   box(g.floor,inner.u0-.10,well.u1,lower-.15,lower,well.v1,well.v1+1.10);
   const lining=g['well-lining'];
   box(lining,well.u0,inner.u0-.10,garden.floor,landing,well.v1,well.v1+.17);box(lining,inner.u0-.25,inner.u0-.10,lower,landing,well.v1,well.v1+1.10);
   box(lining,well.u1,well.u1+.15,lower,landing,well.v0,well.v1+1.10);box(lining,inner.u0-.10,well.u1+.15,lower,landing,well.v1+1.10,well.v1+1.23);
   box(lining,well.u0-.16,well.u0,garden.floor,landing,well.v0,well.v1);box(lining,well.u0,inner.u0,garden.floor,landing,well.v0-.17,well.v0);
   function guard(u,U,v,V,withCurb=true){
    const baseY=withCurb?landing+.26:landing,a=[u,baseY,v],b=[U,baseY,V],distance=Math.hypot(U-u,V-v),n=Math.ceil(distance/1.58);
    if(withCurb)box(g.coping,Math.min(u,U)-.065,Math.max(u,U)+.065,landing,landing+.26,Math.min(v,V)-.065,Math.max(v,V)+.065);
    for(let i=0;i<=n;i++){const t=i/n,x=a[0]+t*(b[0]-a[0]),z=a[2]+t*(b[2]-a[2]);rail([x,baseY,z],[x,landing+1.04,z],.052);}
    for(const y of [.55,.78,1.04])rail([u,landing+y,v],[U,landing+y,V],.048);
   }
   guard(well.u1+.02,well.u1+.02,well.v0+.10,well.v1+.06,true);guard(well.u0+.06,inner.u0-.14,well.v0-.06,well.v0-.06,true);
   for(const [va,vb] of [[well.v0-.08,11.00],[11.72,14.21],[14.93,17.42],[18.14,20.63],[21.35,well.v1+.08]])guard(43.61,43.61,va,vb,false);
   for(const h of [.55,.80,1.02])rail([inner.u0+.075,landing+h,inner.start],[inner.u0+.075,lower+h,inner.end],.043);
   for(let i=0;i<=6;i++){const t=i/6,z=inner.start+(inner.end-inner.start)*t,y=landing+(lower-landing)*t;rail([inner.u0+.075,y-.02,z],[inner.u0+.075,y+1.02,z],.05);}
   rail([inner.u1-.10,landing+.9,inner.start],[inner.u1-.10,lower+.9,inner.end],.05);
   for(let i=0;i<=5;i++){const t=i/5,z=inner.start+(inner.end-inner.start)*t,y=landing+(lower-landing)*t+.9;rail([inner.u1-.10,y,z],[well.u1,y,z],.028);}
   for(const v of [11.36,14.57,17.78,20.99]){
    const c=43.61,w=.76,h=.72;box(g.joints,c-w/2+.01,c+w/2-.01,garden.floor,.18,v-h/2+.01,v+h/2-.01);box(g.columns,c-w/2,c+w/2,garden.floor,lower-.0045,v-h/2,v+h/2);
    for(let j=0;j<9;j++){const y=lower+(.18-lower)*j/9,Yh=lower+(.18-lower)*(j+1)/9;box(g.columns,c-w/2,c+w/2,y+.0045,Yh-.0045,v-h/2,v+h/2);}
    box(g.columns,41.68,c-w/2,-.18,.18,v-h/2,v+h/2);
   }
   box(g.columns,43.23,43.99,-.22,.22,10.99,21.38);
   for(const [u,U,v,V] of drains){
    const alongV=V-v>U-u,L=alongV?V-v:U-u,width=alongV?U-u:V-v,part=(mesh,d,D,s,S,y,Yh)=>alongV?box(mesh,u+s,u+S,y,Yh,v+d,v+D):box(mesh,u+d,u+D,y,Yh,v+s,v+S);
    part(g['drain-bed'],0,L,0,width,landing-.035,landing-.018);
    for(const [a,b] of [[0,.020],[width*.5-.007,width*.5+.007],[width-.020,width]])part(g['drain-metal'],0,L,a,b,landing-.012,landing);
    const slots=Math.round(L/.076);
    for(let i=0;i<slots;i++){const a=L*i/slots,b=a+.027;for(const [s,S] of [[.020,width*.5-.007],[width*.5+.007,width-.020]])part(g['drain-metal'],a,b,s,S,landing-.012,landing);}
   }
   const south={};
   for(const name of ['treads','tread-joints','risers','rails','walls','coping','floor','drain-metal','drain-bed','columns','joints','well-surface','well-lining','well-planter','well-foliage']){
    const src=g[name].v,dst=new G.Geometry();
    for(let i=0;i<src.length;i+=24)for(const j of [i,i+16,i+8])dst.v.push(src[j],src[j+1],acrossBridge(src[j+2]),src[j+3],src[j+4],-src[j+5],src[j+6],src[j+7]);
    south[name]=dst;
   }
   const reflectedFaces=quads=>quads.map(quad=>quad.map(([u,y,v])=>[u,y,acrossBridge(v)]).reverse());
   south.treadBeds=reflectedFaces(treadBeds);south.guideFaces=reflectedFaces(upperGuideFaces);
   for(const [x,y] of [[0,0],[488,0],[488,140]])box(g['sign-enamel'],sign.east-(x+480)*sign.pitch,sign.east-x*sign.pitch,sign.top-(y+134)*sign.pitch,sign.top-y*sign.pitch,sign.face,flank+.002);
   for(const part of [g.walls,g.coping,south.walls,south.coping])for(let i=0;i<part.v.length;i+=8){const p=part.v,up=Math.abs(p[i+4])>.8;p[i+6]=(up||Math.abs(p[i+3])<.5?p[i]:p[i+2])*.60/.85;p[i+7]=(up?p[i+2]:p[i+1])*.60/.68;}
   return meshes={...g,treadBeds,guideFaces,south};
  }
  function built(g,src,colour,mat){
   const geometry={v:new Float32Array(g.v)},data=new Float32Array(src.slice(0,28));
   data.set(frame);data.set(M.color(colour),16);data[19]=1;data.set([mat,195,0,0,0,0,1,1],20);
   return {geometry,data,count:1,spatial:Y.Visibility.prepare(data,geometry)};
  }
  function edgeRows(src){
   const rows=[],nEdge=upper.v0-.16,sEdge=southUpper.v1+.16;
   for(let i=0;i<src.length;i+=28){
    const a=src.slice(i,i+28),[u,v]=model.local([a[12],a[14]]);
    if(Math.abs(v-mid)>6.35){const length=Math.hypot(a[8],a[10]),lo=v<mid?v-length*.5:Math.max(sEdge,v-length*.5),hi=v<mid?Math.min(nEdge,v+length*.5):v+length*.5;if(hi<=lo+.0001)continue;if(length>1){const factor=(hi-lo)/length;a[8]*=factor;a[10]*=factor;const p=model.world([u,(lo+hi)*.5]);a[12]=p[0];a[14]=p[1];}}
    rows.push(...a);
   }
   return new Float32Array(rows);
  }
  function fit(key,src,shape){
   if(key==='studentcenter195-side-stairs-boundary-box'||key==='studentcenter195-side-stairs-street-guard-box'){const data=edgeRows(src);return {geometry:shape,data,count:data.length/28,spatial:Y.Visibility.prepare(data,shape)};}
   const wing=key.includes('-south-')?geometry().south:geometry();
   return key.endsWith('-box')?built(wing.treads,src,stone,24):built(wing.rails,src,steel,9);
  }
  function emit(e){
   const g=geometry();
   for(const [name,color,mat] of [['risers','#bab7b0',24],['tread-joints','#898982',24],['walls','#b4b2a9',26],['coping','#b1afa6',26],['floor','#a4a49d',24],['drain-metal','#757a79',9],['drain-bed','#363b39',21],['columns','#c2c0b7',24],['joints','#96958e',21],['sign-enamel','#8b3033',38],['well-surface','#a2a49c',26],['well-lining','#b8b9af',36],['well-planter','#9d9c94',24],['well-foliage','#4f6b3f',38]]){
    e.add('new-sun-court-north-'+name,g[name],frame,color,[mat,195,0,0]);
    if(g.south[name])e.add('new-sun-court-south-'+name,g.south[name],frame,color,[mat,195,0,0]);
   }
   const data=Y.NewSunEntranceSigns,ink=new G.Geometry(),point=i=>[sign.east-data.points[i*2]*sign.pitch,sign.top-data.points[i*2+1]*sign.pitch,sign.face-.002];
   for(let i=0;i<data.triangles.length;i+=3)ink.tri(point(data.triangles[i]),point(data.triangles[i+1]),point(data.triangles[i+2]));
   e.add('new-sun-court-north-sign-lettering',ink,frame,'#f5eee3',[38,195,0,0]);
  }
  const approach=(court=false,south=false)=>{const flight=south?southUpper:upper,v=(flight.v0+flight.v1)*.5,p=model.world(court?[upper.end-1.20,14.65]:[upper.start+.67,v]),q=model.world(court?[well.u0+1.1,17.3]:[upper.end-.65,v]);return {p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:court?-.14:-.48};};
  const stairWay='way/1119535555';
  function passage(source,points){
   if(source!==stairWay||points.length!==2)return null;
   const reverse=model.local(points[0])[0]<model.local(points[1])[0],street=points[reverse?1:0],v=model.local(street)[1];
   const landingU=upper.end-.85,turnV=well.v0-.85,lowerU=(inner.u0+inner.u1)/2,line=[street,...[[landingU,v],[landingU,turnV],[lowerU,turnV],[lowerU,well.v1-.82]].map(model.world)];
   return reverse?line.reverse():line;
  }
  const mappedStair=Y.CAMPUS?.features?.find(f=>f.properties.id===stairWay);
  if(mappedStair){const line=passage(stairWay,mappedStair.geometry.coordinates);if(line){mappedStair.properties.modelPlan={type:'LineString',coordinates:line};mappedStair.properties.modelPlanBounds=[0,1].map(k=>Math.min(...line.map(p=>p[k]))).concat([0,1].map(k=>Math.max(...line.map(p=>p[k]))));}}
  const wellApproach=()=>{const p=model.world([inner.u1-.47,well.v1-.82]),q=model.world([garden.edge-1.32,inner.end-1.35]);return {p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:-.19};};
  Y.NewSunNorthCourt={stairWay,passage,upper,southUpper,inner,well,garden,top,landing,lower,pavingCuts,sourceKeys,treadBeds:(south=false)=>(south?geometry().south:geometry()).treadBeds,guideFaces:(south=false)=>(south?geometry().south:geometry()).guideFaces,fit,edgeRows,emit,approach,wellApproach};
 }
}

// 64. NewSunCourt
{
 const model=Y.StudentCenterSouth46;
 if(model){
  const owner=195,front=41.69,back=41.43,east=61.18,mid=28.713,half=20.819;
  const floor=model.heights.court,head=model.heights.entrance,sideHead=-.17,local=(u,s)=>model.world([u,mid+s]),stoneWidth=.84,stoneHeight=.62;
  const corners=[{s:16.45,half:.79,head:.085,depth:1.30},{s:19.77,half:.88,head:-.34,depth:.62}];
  const sourceKeys=new Set(['studentcenter46-sunken-court-floor','studentcenter46-court-stone-walls-box','studentcenter46-east-basement-box','studentcenter46-east-front-masonry-box']);
  const openings=[-1,1].flatMap(sign=>corners.map(o=>({...o,s:sign*o.s}))).sort((a,b)=>a.s-b.s),sideBack=half+.37,oldEdge=half-.12;
  const boxes=[[-sideBack,-oldEdge+.095],[oldEdge-.095,sideBack]].map(([a,b])=>[back-.05,east,a,b]);
  for(const o of openings)boxes.push([front-o.depth-.065,back+.05,o.s-o.half-.015,o.s+o.half+.015]);
  const north=Y.NewSunNorthCourt;
  for(const key of north.sourceKeys)sourceKeys.add(key);
  const cutPolygons=boxes.map(([u,U,s,S])=>[[u,s],[U,s],[U,S],[u,S]].map(q=>local(...q))),{upper,southUpper}=north;
  const outline=[[back,-sideBack],[east,-sideBack],[east,upper.v0-mid],[upper.outer,upper.v0-mid],[upper.outer,upper.v1-mid],[east,upper.v1-mid],[east,southUpper.v0-mid],[southUpper.outer,southUpper.v0-mid],[southUpper.outer,southUpper.v1-mid],[east,southUpper.v1-mid],[east,sideBack],[back,sideBack]];
  for(const o of openings.slice().reverse()){const b=front-o.depth-.065;outline.push([back,o.s+o.half+.015],[b,o.s+o.half+.015],[b,o.s-o.half-.015],[back,o.s-o.half-.015]);}
  const ring=outline.map(q=>local(...q));ring.push(ring[0]);
  const bounds=[0,1].map(i=>Math.min(...ring.map(p=>p[i]))).concat([0,1].map(i=>Math.max(...ring.map(p=>p[i]))));
  model.walkArea={pickId:owner,ring};
  let floorMeshes;
  function pavingMeshes(){
   if(floorMeshes)return floorMeshes;
   const centre=new G.Geometry(),joints=new G.Geometry(),slabs=[new G.Geometry(),new G.Geometry()];
   function rect(g,u,U,s,S){
    if(U<=u||S<=s)return;let pieces=[[u,U,s,S]];
    for(const [x,X,z,Z] of north.pavingCuts){
     const next=[];
     for(const [a,b,c,d] of pieces){
      const l=Math.max(a,x),r=Math.min(b,X),n=Math.max(c,z),t=Math.min(d,Z);
      if(l>=r||n>=t){next.push([a,b,c,d]);continue;}
      if(a<l)next.push([a,l,c,d]);if(r<b)next.push([r,b,c,d]);if(c<n)next.push([l,r,c,n]);if(t<d)next.push([l,r,t,d]);
     }
     pieces=next;
    }
    for(const [a,b,c,d] of pieces)g.quad([a,floor,c],[a,floor,d],[b,floor,d],[b,floor,c],[0,1,0]);
   }
   function band(u,U,s,S,alongWing){
    const [a,A,b,B]=alongWing?[s,S,u,U]:[u,U,s,S],rows=Math.max(1,Math.round((A-a)/.72)),part=(g,x,X,y,Y)=>alongWing?rect(g,y,Y,x,X):rect(g,x,X,y,Y);
    for(let i=0;i<rows;i++){
     const x=a+i*(A-a)/rows,X=a+(i+1)*(A-a)/rows,lead=x+(i?.007:0),end=X-(i+1<rows?.007:0);
     part(joints,x,lead,b,B);part(joints,end,X,b,B);
     let y=b,j=0;
     while(y<B-.0001){const Y=Math.min(B,y+(i%2&&j===0?.70:1.40)),left=y+(j?.007:0),right=Y-(Y<B?.007:0);part(joints,lead,end,y,left);part(joints,lead,end,right,Y);part(slabs[(i+2*j)%7===2?1:0],lead,end,left,right);y=Y;j++;}
    }
   }
   const end=front+2.15,side=oldEdge-2.12;rect(centre,end,east,-side,side);
   for(let i=0;i<centre.v.length;i+=8){centre.v[i+6]=centre.v[i]-end;centre.v[i+7]=centre.v[i+2]+side;}
   band(back,end,-oldEdge,oldEdge,false);band(end,east,-oldEdge,-side,true);band(end,east,side,oldEdge,true);
   return floorMeshes={centre,joints,slabs};
  }
  function fit(key,src,geometry){
   if(north.sourceKeys.has(key))return north.fit(key,src,geometry);
   if(key==='studentcenter46-sunken-court-floor'){
    if(src.length!==28||src[21]!==owner)throw Error('Review the New Sun paving footprint');
    const {centre}=pavingMeshes(),shape={v:new Float32Array(centre.v)},data=src.slice(),origin=local(0,0);
    data[12]=origin[0];data[14]=origin[1];data.set(M.color('#a0a29d'),16);data[20]=26;data.set([0,0,1,1],24);
    return {geometry:shape,data,count:1,spatial:Y.Visibility.prepare(data,shape)};
   }
   const kept=[];
   for(let i=0;i<src.length;i+=28){
    const a=src.slice(i,i+28),[u,v]=model.local([a[12],a[14]]),s=Math.abs(v-mid);
    if(a[21]!==owner)throw Error('Unexpected owner in New Sun court '+key);
    if(key==='studentcenter46-court-stone-walls-box'){
     if(a[5]>1)continue;
     const sign=Math.sign(v-mid),q=local(u,sign*(half+.085));
     a[8]*=.73/.42;a[10]*=.73/.42;a[13]=sideHead+.060;a[5]=.12;a[12]=q[0];a[14]=q[1];a.set(M.color('#b7b1a5'),16);
    }else if(key==='studentcenter46-east-basement-box'){if(Math.abs(s-16.45)<1.03)continue;}
    else if(key==='studentcenter46-east-front-masonry-box'&&a[13]-.5*a[5]<1.8&&Math.abs(u-41.39)<.03){if(Math.abs(s-16.45)<.03||s>18)continue;a.set(M.color('#bdbcb6'),16);}
    kept.push(...a);
   }
   const data=new Float32Array(kept),n=data.length/28;
   if(n!==({'studentcenter46-court-stone-walls-box':2,'studentcenter46-east-basement-box':42,'studentcenter46-east-front-masonry-box':40})[key])throw Error('Review the New Sun basement openings in '+key);
   return {geometry,data,count:n,spatial:Y.Visibility.prepare(data,geometry)};
  }
  function trimPlateWalls(src){
   const out=[],coordinate=p=>model.local([p[0],p[2]]);
   function halfPlane(poly,edge,sign){
    const dst=[];let a=poly.at(-1),da=sign*(coordinate(a)[1]-mid-edge);
    for(const b of poly){const db=sign*(coordinate(b)[1]-mid-edge);if(da*db<0){const t=da/(da-db);dst.push(a.map((v,k)=>v+t*(b[k]-v)));}if(db>=0)dst.push(b);a=b;da=db;}
    return dst;
   }
   for(let i=0;i<src.length;i+=24){
    const tri=[0,8,16].map(j=>Array.from(src.subarray(i+j,i+j+8))),uv=tri.map(coordinate);
    if(uv.every(([u])=>u>=back-.005&&u<=east+.005)&&[-1,1].some(sign=>uv.every(([,v])=>Math.abs(v-mid-sign*oldEdge)<.005)))continue;
    if(!uv.every(([u,v])=>Math.abs(u-back)<.005&&Math.abs(v-mid)<half)){out.push(...src.subarray(i,i+24));continue;}
    let from=-oldEdge;
    for(const [to,next] of [...openings.map(o=>[o.s-o.half-.015,o.s+o.half+.015]),[oldEdge,oldEdge]]){
     const u=halfPlane(tri,to,-1);if(u.length){const section=halfPlane(u,from,1);for(let k=2;k<section.length;k++)out.push(...section[0],...section[k-1],...section[k]);}
     from=next;
    }
   }
   return new Float32Array(out);
  }
  function emit(engine){
   const parts=new Map(),cube=G.box().v,origin=local(0,0),xaxis=local(1,0);
   const frame=M.transform([origin[0],0,origin[1]],[1,1,1],Math.atan2(origin[1]-xaxis[1],xaxis[0]-origin[0]));
   const geometry=k=>(!parts.has(k)&&parts.set(k,new G.Geometry()),parts.get(k)),rear=(t,y,d)=>[front+d,y,t],side=sign=>(t,y,d)=>[t,y,sign*(half-d)];
   function block(k,at,t0,t1,y0,y1,d0,d1){
    if(t1<=t0||y1<=y0||d1<=d0)return;
    const g=geometry(k),a=at(t0,y0,d0),b=at(t1,y1,d1),lo=a.map((v,j)=>Math.min(v,b[j])),hi=a.map((v,j)=>Math.max(v,b[j]));
    for(let i=0;i<cube.length;i+=8){for(let j=0;j<3;j++)g.v.push(lo[j]+(.5+cube[i+j])*(hi[j]-lo[j]));g.v.push(...cube.slice(i+3,i+8));}
   }
   function facing(at,t0,t1,y0,y1,d){
    block('backing',at,t0,t1,y0,y1,d-.12,d-.026);
    const cols=Math.max(1,Math.round((t1-t0)/stoneWidth)),rows=Math.max(1,Math.round((y1-y0)/stoneHeight));
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const u=t0+(t1-t0)*i/cols,v=y0+(y1-y0)*j/rows;block((i+2*j)%5===1?'stone-warm':'stone',at,u+.005,u+(t1-t0)/cols-.005,v+.005,v+(y1-y0)/rows-.005,d-.029,d);}
   }
   function glazing(at,lo,hi,sill,lintel,depth,door){
    const d=-depth,edge=.047,t=(lo+hi)/2,transom=door?lintel-.48:sill+.44,fr=door?'door-frames':'frames';
    block('glass',at,lo,hi,sill,lintel,d-.05,d);
    for(const k of [lo+edge,t,hi-edge])block(fr,at,k-edge,k+edge,sill,lintel,d,d+.074);
    for(const h of [sill+.046,transom,lintel-.046])block(fr,at,lo,hi,h-.043,h+.043,d+.001,d+.075);
    if(door)for(const c of [t-.14,t+.14])block('hardware',at,c-.017,c+.017,sill+.79,sill+1.17,d+.071,d+.115);
   }
   function recess(at,o,door){
    const lo=o.s-o.half,hi=o.s+o.half,d=-o.depth;
    block('stone',at,lo-.08,lo,floor,o.head,d,.012);block('stone',at,hi,hi+.08,floor,o.head,d,.012);block('soffit',at,lo,hi,o.head,o.head+.065,d,.014);
    if(door)glazing(at,lo,hi,floor+.022,o.head,-d,true);
    else{block('pocket',at,lo,hi,floor,o.head,d-.06,d);const rail=Math.sign(o.s)>0?hi-.13:lo+.13;block('hardware',at,rail-.025,rail+.025,floor+.87,floor+.92,d+.055,-.095);for(const off of [d+.18,-.24])block('hardware',at,Math.min(rail,Math.sign(o.s)>0?hi:lo),Math.max(rail,Math.sign(o.s)>0?hi:lo),floor+.83,floor+.865,off-.023,off+.023);}
   }
   const paving=geometry('thresholds'),pavement=(u,U,s,S)=>paving.quad([u,floor,s],[u,floor,S],[U,floor,S],[U,floor,s],[0,1,0]);
   for(const sign of [-1,1]){
    const ordered=openings.filter(o=>Math.sign(o.s)===sign);let edge=sign<0?-half:15.525;
    for(const o of ordered){const lo=o.s-o.half,hi=o.s+o.half;facing(rear,edge,lo,floor,head,.015);facing(rear,lo,hi,o.head,head,.015);recess(rear,o,Math.abs(o.s)>18);pavement(front-o.depth-.055,back,lo-.012,hi+.012);edge=hi;}
    facing(rear,edge,sign<0?-15.525:half,floor,head,.015);
    const at=side(sign),d=-.25,from=front-.011,to=sign<0?east:61.133,windows=sign<0?[[44.0,45.22],[46.18,47.68],[48.52,50.51],[52.02,54.11,true]]:[[44.0,45.22],[46.18,47.68],[48.52,50.51]];
    let u=from;
    for(const [lo,hi,door] of windows){const sill=floor+(door?.04:.55),lintel=sideHead-.045;facing(at,u,lo,floor,sideHead,d);facing(at,lo,hi,floor,sill,d);block('soffit',at,lo,hi,lintel,sideHead,d-.14,d);block('stone',at,lo,lo+.07,sill,lintel,d-.13,d);block('stone',at,hi-.07,hi,sill,lintel,d-.13,d);glazing(at,lo+.045,hi-.045,sill,lintel,.365,!!door);u=hi;}
    facing(at,u,to,floor,sideHead,d);facing(at,from,to,sideHead,head,.055);
    const a=sign*sideBack,b=sign*oldEdge,end=sign*half;
    facing(rear,Math.min(a,end),Math.max(a,end),floor,sideHead,.015);pavement(back,to,Math.min(a,b),Math.max(a,b));
    block('stone',rear,Math.min(a,b),Math.max(a,b),floor,sideHead,to-front-.10,to-front);
   }
   north.emit(engine);
   const {joints,slabs}=pavingMeshes();parts.set('paving-joints',joints);parts.set('paving',slabs[0]);parts.set('paving-warm',slabs[1]);
   const finish={'paving-joints':['#90928c',24],paving:['#a3a59f',24],'paving-warm':['#aba9a0',24],backing:['#9a9588',21],stone:['#bdbcb6',24],'stone-warm':['#bbb9b2',24],soffit:['#bcb7ad',24],pocket:['#807c72',21],glass:['#4c5554',28],frames:['#51473c',6],'door-frames':['#804438',6],hardware:['#88867c',9],thresholds:['#a7a79f',24]};
   for(const [name,g] of parts){const [colour,material]=finish[name];engine.add('new-sun-court-'+name,g,frame,colour,[material,owner,0,0]);}
  }
  Y.NewSunCourt={cutPolygons,bounds,sourceKeys,fit,trimPlateWalls,emit,approach:()=>north.approach(true)};
 }
}

// 65. NongyuanFocus
{
 const rotation=.0467,corner={left:4.7,right:22.8,front:-49.5,back:-42.57,low:.55,rise:5.1};
 const faces=[{length:18.1,retreat:2.45,bays:11,normal:[0,2.65,-5.1],point:(u,t)=>[corner.left+u,corner.low+corner.rise*t,corner.front+2.65*t]},
  {length:6.93,retreat:2.65,bays:6,normal:[5.1,2.45,0],point:(u,t)=>[corner.right-2.45*t,corner.low+corner.rise*t,corner.back-u]}];
 const end=(face,t)=>face.length-face.retreat*t;
 const frontQuad=(g,a,b,c,d,normal)=>{if(M.dot(M.cross(M.sub(b,a),M.sub(c,a)),normal)<0)g.quad(d,c,b,a);else g.quad(a,b,c,d);};
 const panel=(g,face,t0,t1)=>{const p=face.point;frontQuad(g,p(0,t0),p(end(face,t0),t0),p(end(face,t1),t1),p(0,t1),face.normal);};
 function cap(g,a,b,normal,width,height,base=0){
  const n=M.norm(normal),across=M.mul(M.norm(M.cross(M.sub(b,a),n)),width/2),offset=(p,dir,h)=>M.add(M.add(p,M.mul(across,dir)),M.mul(n,h));
  const A=offset(a,-1,base),B=offset(b,-1,base),C=offset(b,1,base),D=offset(a,1,base),A1=offset(a,-1,base+height),B1=offset(b,-1,base+height),C1=offset(b,1,base+height),D1=offset(a,1,base+height);
  frontQuad(g,A1,B1,C1,D1,n);frontQuad(g,A,B,B1,A1,M.mul(across,-1));frontQuad(g,D,D1,C1,C,across);frontQuad(g,A,A1,D1,D,M.sub(a,b));frontQuad(g,B,C,C1,B1,M.sub(b,a));
 }
 const escalator=Object.freeze({rotation,z:-44.15,width:1.14,lowerX:-8.45,riseStartX:-7,riseEndX:1.3,upperX:3.3,low:.825,high:5.38,boardingX:-8.05,exitX:2.6,steps:26,horizontalSpeed:.45});
 const flights=new Map([['v37-nong37-north-stair-tread',[1331000799,'treads','#687078',9]],['nong37-north-stair-solid-cheek--1',[3133425907,'skirt','#9ca8a9',29]],['v37-nong37-north-stair-rail-post',[4170501338,'glass','#96b3b3',44]]]);
 const origin=()=>Y.CAMPUS.features.find(f=>f.properties.pickId===133).properties.centre,frame=()=>{const [x,z]=origin();return M.transform([x,0,z],[1,1,1],rotation);};
 const approach=(portrait=false)=>{const [cx,cz]=origin(),x=portrait?-13.75:-13.15,z=escalator.z;return {p:[cx+x*Math.cos(rotation)+z*Math.sin(rotation),cz-x*Math.sin(rotation)+z*Math.cos(rotation)],yaw:Math.PI/2-rotation,pitch:portrait?.075:.085};};
 function sidePanel(g,profile,z,thickness){
  const area=profile.reduce((v,[x,y],i)=>{const [xx,yy]=profile[(i+1)%profile.length];return v+x*yy-xx*y;},0);
  const pts=area>0?profile:profile.slice().reverse(),a=pts.map(([x,y])=>[x,y,z-thickness/2]),b=pts.map(([x,y])=>[x,y,z+thickness/2]);
  for(let i=1;i<a.length-1;i++){g.tri(a[0],a[i+1],a[i]);g.tri(b[0],b[i],b[i+1]);}
  for(let i=0;i<a.length;i++){const j=(i+1)%a.length;g.quad(a[i],a[j],b[j],b[i]);}
 }
 function escalatorMeshes(){
  const e=escalator,z=e.z,skirt=new G.Geometry(),glass=new G.Geometry(),rubber=new G.Geometry(),landing=new G.Geometry(),treadHalf=e.width/2,railOffset=treadHalf+.18;
  const railBand=(g,points,d,w)=>{for(let i=1;i<points.length;i++){const [x0,y0]=points[i-1],[x1,y1]=points[i],dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy);if(!len)continue;const nx=-dy/len*w/2,ny=dx/len*w/2;sidePanel(g,[[x0+nx,y0+ny],[x1+nx,y1+ny],[x1-nx,y1-ny],[x0-nx,y0-ny]],d,.084);}};
  const segments=[[e.boardingX-.1,e.low,e.riseStartX,e.low],[e.riseStartX,e.low,e.riseEndX,e.high],[e.riseEndX,e.high,e.exitX-.72,e.high]];
  for(const sign of [-1,1]){
   const d=z+sign*railOffset;
   for(const [a,h,b,k] of segments){
    sidePanel(skirt,[[a,h-.60],[b,k-.60],[b,k+.15],[a,h+.15]],z+sign*(treadHalf+.10),.19);
    const n=Math.ceil((b-a)/1.3);
    for(let i=0;i<n;i++){const t=(i+.008)/n,u=(i+.992)/n,pt=(s,y)=>[a+(b-a)*s,h+(k-h)*s+y];sidePanel(glass,[pt(t,.12),pt(u,.12),pt(u,.86),pt(t,.86)],d,.032);}
    railBand(rubber,[[a,h+.886],[b,k+.886]],d,.080);
   }
   for(const [cx,base,side] of [[e.boardingX-.1,e.low,-1],[e.exitX-.72,e.high,1]]){
    const pts=[],r=.34,cy=base+.886-r;for(let j=0;j<=10;j++){const a=j*Math.PI/10;pts.push([cx+side*r*Math.sin(a),cy+r*Math.cos(a)]);}
    railBand(rubber,pts,d,.080);sidePanel(glass,pts,d,.032);sidePanel(skirt,[[cx-.10,base+.045],[cx+.10,base+.045],[cx+.10,base+.236],[cx-.10,base+.236]],d,.13);
   }
  }
  const deck=(a,b,n,s,y,h)=>{const A=[a,y,n],B=[b,y,n],C=[b,y,s],D=[a,y,s],dn=p=>[p[0],p[1]-h,p[2]];landing.quad(D,C,B,A);landing.quad(dn(A),dn(B),dn(C),dn(D));for(const [u,v] of [[A,B],[B,C],[C,D],[D,A]])landing.quad(u,v,dn(v),dn(u));};
  deck(e.lowerX,e.boardingX,z-.83,z+.83,e.low+.009,.06);deck(e.exitX-.016,3.86,z-.86,z+.86,e.high-.002,.19);
  deck(1.32,3.88,z+.854,-40.17,e.high,.19);deck(1.34,e.exitX,z-.86,z-treadHalf-.20,e.high,.19);deck(e.exitX-.31,e.exitX,z+treadHalf,z+.86,e.high,.19);
  const guard=new G.Geometry(),galleryRail=(a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],n=Math.ceil(Math.hypot(dx,dz)/1.15);for(const dy of [.53,.99])cap(guard,[a[0],e.high+dy,a[1]],[b[0],e.high+dy,b[1]],[0,1,0],.048,.038);for(let i=0;i<=n;i++){const x=a[0]+dx*i/n,zz=a[1]+dz*i/n;cap(guard,[x,e.high,zz],[x,e.high+1.01,zz],[1,0,0],.048,.045);}};
  galleryRail([1.35,z-.84],[3.82,z-.84]);galleryRail([3.82,z-.84],[3.82,-42.53]);galleryRail([1.37,z+.88],[1.37,-42.55]);
  const combs=new G.Geometry();
  for(const [x,run,y] of [[e.boardingX,-.23,e.low+.013],[e.exitX,.26,e.high+.003]])for(let i=-63;i<=62;i++){const zz=z+(i+.5)*.009,tip=x-Math.sign(run)*.018,half=.0018;frontQuad(combs,[tip,y,zz-half],[x+run,y,zz-half],[x+run,y,zz+half],[tip,y,zz+half],[0,1,0]);}
  return {skirt,glass,rubber,landing,guard,combs};
 }
 let liftMeshes;const lift=()=>liftMeshes||(liftMeshes=escalatorMeshes());
 function replaceFlight(key,source,geometry){
  const [hash,part,tone,material]=flights.get(key),data=source.slice(0,28);
  data.set(frame(),0);data.set(M.color(tone),16);data[20]=material;
  if(source.length===28&&fnv(source)===fnv(data))return null;
  if(fnv(source)!==hash)throw Error('Unrecognized Nongyuan north flight '+key);
  const g=part==='treads'?Y.NongyuanTreads.geometry(escalator):lift()[part];
  return {data,geometry:g,spatial:Y.Visibility.prepare(data,g),count:1};
 }
 function lowerGlass(){const g=new G.Geometry();for(const f of faces){panel(g,f,0,.66);const a=f.point(0,0),b=f.point(f.length,0);frontQuad(g,[a[0],.37,a[2]],[b[0],.37,b[2]],b,a,f.normal);}return g;}
 function northDoorLetters(){
  const strokes=[[[3.2,.5],[4.2,.5],[4.2,9.4],[3.2,9.4],[3.2,7.7],[.7,8.9],[.2,8.0],[3.2,6.6],[3.2,4.0],[.4,4.0],[.4,3.1],[3.2,3.1]],[[5.6,.5],[6.6,.5],[6.6,4.0],[9.0,2.1],[9.7,2.9],[6.6,5.2],[6.6,8.2],[6.8,8.5],[8.6,8.5],[8.8,8.2],[9.0,6.8],[9.9,7.2],[9.6,8.9],[9.1,9.4],[6.5,9.4],[5.8,9.0],[5.6,8.4]],[[14.5,.6],[15.2,.2],[16.5,1.8],[15.7,2.4]],[[14.1,2.6],[15.1,2.6],[15.1,9.7],[14.1,9.7]],[[16.8,.9],[22.6,.9],[22.6,8.7],[22.3,9.4],[21.7,9.7],[20.1,9.7],[19.8,8.7],[21.3,8.7],[21.6,8.5],[21.6,1.9],[16.8,1.9]]];
  const g=new G.Geometry();for(const stroke of strokes){const v=G.polygon(stroke).v;for(let i=0;i<v.length;i+=24){const p=j=>[-14.25-(v[j]-11.4)*.024,5.63-(v[j+2]-5)*.024,-42.575];g.tri(p(i),p(i+8),p(i+16));}}return g;
 }
 function emit(engine,cube=G.box()){
  const center=origin(),root=M.transform([center[0],0,center[1]],[1,1,1],rotation);
  const draw=(key,geometry,color,material,local)=>engine.add('nongyuan133-focus-'+key,geometry,local?M.multiply(root,local):root,color,[material,133,0,0]);
  const box=(key,x,y,z,w,h,d,color,material)=>draw(key,cube,color,material,M.transform([x,y,z],[w,h,d],0));
  const fascia=new G.Geometry(),lo=[-16.45,5.12,-42.560],hi=[-16.45,6.10,-42.560],eastLo=[1.32,5.12,-42.560],eastHi=[1.32,6.10,-42.560],w=129*.24,h=22*.060;
  fascia.tri(lo,hi,eastHi,[[0,0],[0,h],[w,h]]);fascia.tri(lo,eastHi,eastLo,[[0,0],[w,h],[w,0]]);draw('north-door-fascia',fascia,'#b8ac9d',31);
  box('north-door-light',-14.25,5.055,-42.11,.17,.13,.19,'#454747',29);
  const lettering=northDoorLetters();frontQuad(lettering,[-14.31,4.988,-42.17],[-14.19,4.988,-42.17],[-14.19,4.988,-42.05],[-14.31,4.988,-42.05],[0,-1,0]);
  draw('north-door-lettering-and-lens',lettering,'#e4e0d6',24);
  const liftGeometry=lift();
  for(const [k,g,c] of [['combs',liftGeometry.combs,'#57616a'],['handrails',liftGeometry.rubber,'#283033'],['landings',liftGeometry.landing,'#a4abac'],['landing-rail',liftGeometry.guard,'#a6b0ac']])draw('escalator-'+k,g,c,29);
  const caps=new G.Geometry(),gaskets=new G.Geometry();
  for(const [index,f] of faces.entries()){
   const clear=new G.Geometry();panel(clear,f,.66,1);draw('upper-glass-'+index,clear,'#779393',44);
   for(let i=0;i<f.bays;i++){const u=i*f.length/f.bays,t=Math.min(1,(f.length-u)/f.retreat),a=f.point(u,0),b=f.point(u,t);cap(gaskets,a,b,f.normal,.125,.025);cap(caps,a,b,f.normal,.080,.052,.025);}
   for(const [t,width,height] of [[0,.145,.050],[.45,.042,.025],[.66,.10,.055],[1,.20,.095]])cap(caps,f.point(0,t),f.point(end(f,t),t),f.normal,width,height);
  }
  const face=faces[0],normal=M.add(M.norm(faces[0].normal),M.norm(faces[1].normal));
  cap(caps,face.point(end(face,0),0),face.point(end(face,1),1),normal,.18,.085);
  draw('pressure-caps',caps,'#485864',29);draw('glazing-gaskets',gaskets,'#293a43',29);
  const returns=new G.Geometry(),f=faces[0],e=faces[1];
  for(const [surface,back,nrm] of [[f,[corner.left,5.65,corner.back],[-1,0,0]],[e,[corner.left,5.65,corner.back],[0,0,1]]]){const a=surface.point(0,0),b=surface.point(0,1),foot=[back[0],.37,back[2]];frontQuad(returns,[a[0],.37,a[2]],b,back,foot,nrm);}
  draw('cafe-returns',returns,'#a89d90',24);
  const rail=new G.Geometry();
  for(const [lo2,hi2] of [[-16.45,1.32],[3.88,4.65]]){cap(rail,[lo2,6.235,-42.49],[hi2,6.235,-42.49],[0,0,-1],.040,.045);const sections=Math.ceil((hi2-lo2)/1.22);for(let i=0;i<=sections;i++){const x=lo2+(hi2-lo2)*i/sections;cap(rail,[x,6.10,-42.49],[x,6.4,-42.49],[0,0,-1],.040,.046);}}
  draw('gallery-rails',rail,'#a4b0af',29);
  const x0=-13.8,x1=19.6,z=-39.17;box('clerestory-masonry',(x0+x1)/2,12.46,z+.26,x1-x0,2.16,.52,'#aaa394',24);
  const panes=new G.Geometry(),sash=new G.Geometry(),y0=11.66,y1=12.33,groups=5,bay=(x1-x0-1.0)/groups;
  for(let group=0;group<groups;group++){
   const lo2=x0+.5+group*bay+.11,hi2=lo2+bay-.22;frontQuad(panes,[lo2,y0,z-.025],[hi2,y0,z-.025],[hi2,y1,z-.025],[lo2,y1,z-.025],[0,0,-1]);
   for(const y of [y0,y1])cap(sash,[lo2,y,z-.035],[hi2,y,z-.035],[0,0,-1],.060,.045);
   for(let i=0;i<=4;i++){const x=lo2+(hi2-lo2)*i/4;cap(sash,[x,y0,z-.035],[x,y1,z-.035],[0,0,-1],.060,.045);}
  }
  draw('clerestory-glass',panes,'#596f77',28);draw('clerestory-sash',sash,'#68706c',29);box('east-end-wall',23.19,7.14,-40.69,.78,14.0,3.76,'#aaa394',24);
 }
 const prism='nong37-enclosed-glass',columns='nong37-grounded-column',rods='cyl8_1',COLUMN_AFTER=2559702540,RODS_AFTER=1052318590;
 function fit(key,source,spatial,geometry){
  if(flights.has(key))return replaceFlight(key,source,geometry);
  if(key===prism){
   const h=fnv(geometry.v);if((h===3027289591||h===439017773)&&fnv(source)===3013486091)return null;
   if((h!==3252818773&&h!==662206265)||fnv(source)!==1630931018)throw Error('Unrecognized Nongyuan glass prism');
   const g=lowerGlass(),data=source.slice();data.set(M.color('#9eb3b8'),16);return {data,geometry:g,spatial:Y.Visibility.prepare(data,g),count:1};
  }
  if(key===columns){
   const before=fnv(source);if(before!==3346371896){if(before===COLUMN_AFTER)return null;throw Error('Unrecognized Nongyuan canopy columns');}
   const data=source.slice(),center=origin();
   for(const [row,x] of [[4,11],[5,20.0]]){const z=-46.48;data[row*28+12]=center[0]+x*Math.cos(rotation)+z*Math.sin(rotation);data[row*28+14]=center[1]-x*Math.sin(rotation)+z*Math.cos(rotation);}
   return {data,geometry,spatial:Y.Visibility.prepare(data,geometry),count:6};
  }
  if(key!==rods)return null;
  const indices=[],owner=[],removed=[],stairRails=[];
  for(let i=0;i<source.length;i+=28){
   if(source[i+21]!==133)continue;const row=source.subarray(i,i+28);owner.push(...row);
   if(row[20]===29&&Math.round(row[16]*255)===182&&Math.round(row[17]*255)===191&&Math.round(row[18]*255)===183){indices.push(i/28);stairRails.push(...row);}
   else if(row[20]===29&&Math.round(row[16]*255)===119&&Math.round(row[17]*255)===121&&Math.round(row[18]*255)===110){indices.push(i/28);removed.push(...row);}
  }
  const before=fnv(owner);if(!indices.length&&(before===1997219550||before===1520153544))return null;
  const priorGlass=before===RODS_AFTER&&removed.length===0;
  if((!priorGlass&&(before!==3606928405||removed.length!==17*28||fnv(removed)!==2292452662))||stairRails.length!==2*28||fnv(stairRails)!==4097921869)throw Error('Unrecognized Nongyuan glass or stair rails');
  return dropRows(source,spatial,geometry,new Set(indices));
 }
 Y.NongyuanFocus={emit,handles:key=>flights.has(key)||key===prism||key===columns||key===rods,fit,approach,escalator};
}

// 66. NongyuanSouthPorch
{
 const angle=.0467,c=Math.cos(angle),s=Math.sin(angle),centre=()=>Y.CAMPUS.features.find(f=>f.properties.pickId===133).properties.centre;
 function world(x,y,z){const [cx,cz]=centre();return [cx+c*x+s*z,y,cz-s*x+c*z];}
 const matrix=(x,y,z,w,h,d)=>M.transform(world(x,y,z),[w,h,d],angle);
 const windowKeys=new Set(['v37-window-recess','v37-window-glass','v37-window-head','v37-window-jamb','v37-window-mullion','v37-window-transom']);
 const portalKeys=new Set(['nong37-south-strip-curtain','v37-nong-south-entry-canopy','v37-nong-south-entry-column','v37-nong-south-entry-step']);
 const shells=new Set(['v37-nong-south-wing-wall','v37-nong-main-wall','v37-nong-main-wall-head','v37-nong-main-wall-rear']);
 const handles=key=>shells.has(key)||portalKeys.has(key)||windowKeys.has(key)||key==='plane'||key==='v37-nong-brick-course';
 function subtract(box,cut){
  const lo=box.slice(0,3).map((v,i)=>Math.max(v,cut[i])),hi=box.slice(3).map((v,i)=>Math.min(v,cut[i+3]));
  if(lo.some((v,i)=>hi[i]-v<.005))return [box];
  const core=box.slice(),pieces=[];
  for(let i=0;i<3;i++){if(lo[i]-core[i]>.005){const slab=core.slice();slab[i+3]=lo[i];pieces.push(slab);core[i]=lo[i];}if(core[i+3]-hi[i]>.005){const slab=core.slice();slab[i]=hi[i];pieces.push(slab);core[i+3]=hi[i];}}
  return pieces;
 }
 const southHall=[-22.2,-1,13.4,-7.12,8.9,19.68],counter=[-7.17,-1,29.25,-3.75,10.08,39.38],eastDoor=[20.75,-1,-37.65,23.58,7.35,-25.15];
 function fit(key,source,spatial,geometry){
  if(!handles(key))return null;
  const [cx,cz]=centre(),rows=[];let changed=false;
  const relocated=(row,m)=>{const copy=row.slice();copy.set(m,0);rows.push(copy);changed=true;};
  for(let i=0;i<source.length;i+=28){
   const row=source.subarray(i,i+28);if(row[21]!==133){rows.push(row);continue;}
   const dx=row[12]-cx,dz=row[14]-cz,x=dx*c-dz*s,z=dx*s+dz*c,y=row[13];
   if(shells.has(key)){
    const w=Math.hypot(row[0],row[2]),h=row[5],d=Math.hypot(row[8],row[10]),box=[x-w/2,y-h/2,z-d/2,x+w/2,y+h/2,z+d/2];
    let pieces=[box];for(const cut of key==='v37-nong-south-wing-wall'?[counter]:[southHall,eastDoor])pieces=pieces.flatMap(b=>subtract(b,cut));
    if(pieces.length===1&&pieces[0]===box){rows.push(row);continue;}
    for(const [a,b,n,e,f,t] of pieces)relocated(row,matrix((a+e)/2,(b+f)/2,(n+t)/2,e-a,f-b,t-n));
    changed=true;continue;
   }
   if(x>-22.6&&x<-8.2&&z>19.68&&z<24.1){
    if(key==='plane'){changed=true;continue;}
    if(windowKeys.has(key)||portalKeys.has(key)){
     const sign=windowKeys.has(key)&&y>8,outside=portalKeys.has(key)&&key!=='nong37-south-strip-curtain',east=sign?23.55:outside?23.55:20.80;
     const target=world(east+z-19.79,y,-31.40-(x+15.42)),m=M.multiply(M.transform([0,0,0],[1,1,1],Math.PI/2),row);
     m.set(target,12);relocated(row,m);continue;
    }
   }
   const genericZ=key==='v37-window-jamb'?[-38.222,-35.642,-31.786,-29.206]:[-36.932,-30.496];
   if(windowKeys.has(key)&&x>23.6&&x<23.95&&genericZ.some(v=>Math.abs(z-v)<.006)&&Math.abs(row[0])<Math.abs(row[2])){changed=true;continue;}
   if(key==='v37-nong-brick-course'&&x>23.6&&x<23.8&&Math.hypot(row[0],row[2])>88){
    const half=Math.hypot(row[0],row[2])/2;for(const [a,b] of [[z-half,-37.66],[-25.14,z+half]])relocated(row,M.transform(world(x,y,(a+b)/2),[b-a,row[5],Math.hypot(row[8],row[10])],angle+Math.PI/2));
    continue;
   }
   rows.push(row);
  }
  if(!changed)return null;
  const data=new Float32Array(rows.length*28);rows.forEach((r,i)=>data.set(r,i*28));
  return {data,geometry,spatial:Y.Visibility.prepare(data,geometry),count:rows.length};
 }
 function westRoadEdge(){
  const road=Y.CAMPUS.features.find(f=>f.properties.id==='way/595764178'),[a,b]=road.geometry.coordinates,dx=b[0]-a[0],dz=b[1]-a[1],half=road.properties.width/(2*Math.hypot(dx,dz)),[cx,cz]=centre();
  const [start,end]=[a,b].map(([x,z])=>{x+=dz*half-cx;z-=dx*half+cz;return [c*x-s*z,s*x+c*z];});
  return z=>start[0]+(end[0]-start[0])*(z-start[1])/(end[1]-start[1]);
 }
 function paveWestCourt(apron,terrain,bottom){
  const street=westRoadEdge(),landingX=-22.12,north=19.70,corner=28.60,south=31.85,datum=terrain?.ready?terrain.objectHeight(133,...centre()):0;
  const ground=(x,z,offset)=>{const p=world(x,0,z);return (terrain?.height(p[0],p[2])||0)+offset-datum;},southHeight=x=>ground(x,south,.02),endX=-7.12;
  apron.quad([landingX,bottom,corner],[landingX,southHeight(landingX),south],[endX,southHeight(endX),south],[endX,bottom,corner]);
  const inner=z=>z<=corner?bottom:bottom+(southHeight(landingX)-bottom)*(z-corner)/(south-corner),section=z=>{const x=street(z);return [[x,ground(x,z,.12),z],[landingX,inner(z),z]];};
  for(const [a,b] of [[north,corner],[corner,south]]){
   const count=Math.ceil((b-a)/.5);let [road,door]=section(a);
   for(let i=1;i<=count;i++){const [nextRoad,nextDoor]=section(a+(b-a)*i/count);apron.quad(road,nextRoad,nextDoor,door);road=nextRoad;door=nextDoor;}
  }
  const endOfPaving=-15.8,firstZ=32.98,lastZ=38.18,southAt=x=>southHeight(landingX)+(southHeight(endX)-southHeight(landingX))*(x-landingX)/(endX-landingX);
  const yardSection=(z,t)=>{const road=street(z),edge=-17.75+(endOfPaving+17.75)*t,h=ground(landingX,z,.035);return [[road,ground(road,z,.12),z],[landingX,h+(southHeight(landingX)-h)*(1-t),z],[edge,southAt(-17.75)*(1-t)+bottom*t,z]];};
  const sections=[yardSection(south,0),yardSection(firstZ,1),yardSection(lastZ,1)];
  for(let i=1;i<sections.length;i++){const a=sections[i-1],b=sections[i];for(let j=0;j<2;j++)apron.quad(a[j],b[j],b[j+1],a[j+1]);}
  const outside=sections[2];for(let i=0;i<2;i++){const a=outside[i],b=outside[i+1];apron.quad(a,[a[0],ground(a[0],lastZ,-.025),lastZ],[b[0],ground(b[0],lastZ,-.025),lastZ],b);}
  const a=sections[0][2],b=sections[1][2];apron.quad(a,b,[b[0],ground(b[0],b[2],-.025),b[2]],[a[0],ground(a[0],a[2],-.025),a[2]]);
  for(const z of [north,south]){
   const [road,door]=section(z),top=t=>[road[0]+(door[0]-road[0])*t,road[1]+(door[1]-road[1])*t,z],toe=p=>[p[0],ground(p[0],z,-.025),z],spans=Math.ceil(door[0]-road[0]);
   for(let i=0;i<spans;i++){const a2=top(i/spans),b2=top((i+1)/spans);if(z===north)apron.quad(toe(a2),a2,b2,toe(b2));else apron.quad(toe(b2),b2,a2,toe(a2));}
  }
 }
 function emit(engine){
  const frame=matrix(0,0,0,1,1,1),parts={},mesh=(key,color,material)=>(parts[key]||(parts[key]={g:new G.Geometry(),color,material})).g;
  const stone=mesh('steps','#bbbaae',24),brick=mesh('masonry','#a79d90',24),frames=mesh('frames','#76817e',29),glass=mesh('glass','#688385',28),rail=mesh('guards','#a4afac',29),white=mesh('stair-stringer','#e7e6db',24);
  const high=5.38,bottom=.18,counterTop=1.98;
  const box=(g,a,y,n,b,h,t)=>{const p=[a,y,n],q=[b,y,n],r=[b,y,t],v=[a,y,t],A=[a,h,n],B=[b,h,n],C=[b,h,t],D=[a,h,t];g.quad(D,C,B,A);g.quad(p,q,r,v);g.quad(p,A,B,q);g.quad(q,B,C,r);g.quad(r,C,D,v);g.quad(v,D,A,p);};
  function beam(g,a,b,r,vertical=[0,1,0]){
   const axis=M.norm(M.sub(b,a)),u=M.mul(M.norm(M.cross(axis,vertical)),r),v=M.mul(M.norm(M.cross(axis,u)),r);
   const cross=p=>[M.add(M.add(p,u),v),M.add(M.sub(p,u),v),M.sub(M.sub(p,u),v),M.add(M.sub(p,v),u)],f=cross(a),t=cross(b);
   for(let i=0;i<4;i++){const j=(i+1)%4;g.quad(f[i],f[j],t[j],t[i]);}g.quad(...f.slice().reverse());g.quad(...t);
  }
  function handrail(a,b,spacing=1.3){
   const length=Math.hypot(b[0]-a[0],b[2]-a[2]),count=Math.ceil(length/spacing);
   for(const h of [.50,.97])beam(rail,[a[0],a[1]+h,a[2]],[b[0],b[1]+h,b[2]],.027);
   for(let i=0;i<=count;i++){const t=i/count,p=a.map((x,j)=>x+(b[j]-x)*t);box(rail,p[0]-.025,p[1],p[2]-.025,p[0]+.025,p[1]+.97,p[2]+.025);}
  }
  paveWestCourt(mesh('court-paving','#aca99f',24),engine.terrain||Y.CampusTerrain,bottom);
  const z=35.58;box(stone,-15.8,.025,z-2.6,-10.79,bottom,z+2.60);
  function outline(x,half,r){
   const p=[[-10.79,z-half],[x+r,z-half]];
   for(const sign of [-1,1])for(let i=0;i<=8;i++){const a2=Math.PI/2*i/8,u=sign<0?a2:Math.PI/2-a2,q=[x+r-r*Math.sin(u),z+sign*(half-r+r*Math.cos(u))];if(i||sign===1)p.push(q);}
   p.push([-10.79,z+half]);return p;
  }
  const stepEdges=Array.from({length:3},(_,i)=>outline(-12.72+i*.33,2.28-i*.18,.74-i*.17));
  for(let i=0;i<3;i++){
   const edge=stepEdges[i],next=stepEdges[i+1],lo=bottom+i*.15,hi=lo+.15,point=([x,zz],y)=>[x,y,zz];
   for(let j=0;j<edge.length-1;j++){const a=edge[j],b=edge[j+1];stone.quad(point(a,hi),point(a,lo),point(b,lo),point(b,hi));if(next)stone.quad(point(a,hi),point(b,hi),point(next[j+1],hi),point(next[j],hi));else stone.tri([-11.2,hi,z],point(a,hi),point(b,hi));}
   if(!next)stone.tri([-11.2,hi,z],point(edge.at(-1),hi),point(edge[0],hi));
  }
  for(let i=0;i<9;i++){const x=-10.79+i*.30;box(stone,x,.035,z-1.42,x+.30,.63+(i+1)*.15,z+1.42);}
  box(stone,-8.09,.035,30.08,-3.77,counterTop,37.10);
  for(const side of [-1,1]){
   const zz=z+side*1.50,profile=[[-11.63,.63],[-10.79,.63],[-8.09,counterTop],[-7.87,counterTop]];
   for(let i=1;i<profile.length;i++){
    const [xa,ya]=profile[i-1],[xb,yb]=profile[i],half=.085,A=[xa,ya+.41,zz-half],B=[xb,yb+.41,zz-half],C=[xb,yb+.41,zz+half],D=[xa,ya+.41,zz+half],foot=p=>[p[0],.06,p[2]];
    brick.quad(D,C,B,A);brick.quad(A,B,foot(B),foot(A));brick.quad(D,foot(D),foot(C),C);if(i===1)brick.quad(D,A,foot(A),foot(D));if(i===profile.length-1)brick.quad(B,C,foot(C),foot(B));
    handrail([xa,ya,zz],[xb,yb,zz]);
   }
   handrail([-7.87,counterTop,zz],[-6.94,counterTop,zz]);
  }
  handrail([-8.09,counterTop,30.10],[-8.09,counterTop,z-1.51]);
  box(frames,-7.56,7.88,29.30,-3.77,8.07,39.32);box(frames,-8.12,8.12,34.08,-3.77,8.30,39.32);
  engine.add('nongyuan133-south-column',G.cylinder(18),matrix(-6.98,counterTop,34.12,.36,6.12,.36),'#bebcb0',[24,133,0,0]);
  function glazing(g,axis,face,lo,hi,y,h,bays){
   const rect=(mesh2,deep,a,b,bot,top,thick)=>axis==='x'?box(mesh2,face+deep,bot,a,face+deep+thick,top,b):box(mesh2,a,bot,face+deep,b,top,face+deep+thick),step=(hi-lo)/bays;
   for(let i=0;i<bays;i++){const a=lo+i*step+.035,b=lo+(i+1)*step-.035;if(axis==='z'&&face>19)g.quad([a,y+.06,face+.02],[b,y+.06,face+.02],[b,h-.07,face+.02],[a,h-.07,face+.02]);else rect(g,.02,a,b,y+.06,h-.07,.025);}
   for(let i=0;i<=bays;i++)rect(frames,0,lo+i*step-.028,lo+i*step+.028,y,h,.08);
   for(const level of [y+.035,h-.56,h-.035])rect(frames,0,lo,hi,level-.03,level+.03,.08);
  }
  glazing(glass,'x',-3.98,30.05,37.65,counterTop,4.92,6);
  box(stone,-22.12,.025,13.48,-7.12,bottom,28.60);
  const stairWest=-9.67,stairEast=-7.20,topZ=19.70,footZ=29.16;
  box(stone,-21.94,high-.20,13.48,-7.16,high,topZ);box(stone,-21.94,high-.20,topZ,stairWest,high,22.35);box(stone,-11.18,high-.20,22.35,stairWest,high,28.55);
  handrail([-21.83,high,22.30],[-11.18,high,22.30]);handrail([-11.14,high,22.32],[-11.14,high,28.51]);handrail([-11.14,high,28.51],[stairWest-.04,high,28.51]);handrail([stairWest-.04,high,28.51],[stairWest-.04,high,topZ+.05]);
  box(white,-22.08,8.70,13.44,-7.15,8.9,19.65);
  const fascia=mesh('gallery-fascia','#adb1b1',29),skirtBottom=high-.73,front=.034,rear=.002;
  function clad(a,b,normalA,normalB,panels,first,last){
   const len=Math.hypot(b[0]-a[0],b[1]-a[1]),halfJoint=.009/len,point=(t,offset,y)=>[a[0]+(b[0]-a[0])*t+offset*(normalA[0]+(normalB[0]-normalA[0])*t),y,a[1]+(b[1]-a[1])*t+offset*(normalA[1]+(normalB[1]-normalA[1])*t)],profile=[[0,front]];
   for(let i=1;i<panels;i++){const t=i/panels;profile.push([t-halfJoint,front],[t,front-.010],[t+halfJoint,front]);}
   profile.push([1,front]);
   for(let i=1;i<profile.length;i++){const [lo,d0]=profile[i-1],[hi,d1]=profile[i],A=point(lo,d0,skirtBottom),B=point(hi,d1,skirtBottom),C=point(hi,d1,high),D=point(lo,d0,high);fascia.quad(A,B,C,D);fascia.quad(D,C,point(hi,rear,high),point(lo,rear,high));fascia.quad(B,A,point(lo,rear,skirtBottom),point(hi,rear,skirtBottom));}
   fascia.quad(point(1,rear,skirtBottom),point(0,rear,skirtBottom),point(0,rear,high),point(1,rear,high));
   if(first)fascia.quad(point(0,rear,skirtBottom),point(0,front,skirtBottom),point(0,front,high),point(0,rear,high));
   if(last)fascia.quad(point(1,front,skirtBottom),point(1,rear,skirtBottom),point(1,rear,high),point(1,front,high));
  }
  clad([-21.94,22.35],[-11.18,22.35],[0,1],[-1,1],8,true,false);clad([-11.18,22.35],[-11.18,28.55],[-1,1],[-1,0],5,false,true);
  const canopy=mesh('gallery-glass','#a1b6b5',44);box(canopy,-21.93,8.35,19.65,-7.16,8.40,22.42);box(canopy,-11.18,8.35,22.42,-7.16,8.40,28.55);
  for(let x=-21.9;x<-7.19;x+=2.05)box(frames,x,8.28,19.54,x+.07,8.35,22.44);
  for(let zz=22.45;zz<28.55;zz+=1.86)box(frames,-11.18,8.28,zz,-7.16,8.35,zz+.07);
  const face=19.54,doorLeft=-16.18,doorRight=-13.18,lintel=bottom+2.85;
  for(const [lo,hi] of [[-21.96,-21.39],[-7.87,-7.22]])box(brick,lo,bottom,face-.30,hi,high-.20,face+.08);
  glazing(glass,'z',face,-21.39,doorLeft,bottom,lintel,3);glazing(glass,'z',face,doorRight,-7.87,bottom,lintel,3);glazing(glass,'z',face,-21.39,-7.87,lintel,high-.20,8);
  for(const [a,b] of [[doorLeft-1.45,doorLeft],[doorRight,doorRight+1.45]]){glazing(glass,'z',face-.14,a,b,bottom,lintel,1);const x=b===doorLeft?b-.12:a+.12;box(frames,x-.023,bottom+.76,face+.015,x+.023,bottom+1.27,face+.13);}
  box(frames,doorLeft-.07,lintel-.10,face-.03,doorRight+.07,lintel+.02,face+.15);glazing(glass,'z',13.58,-20.9,-8.25,high+.09,8.50,7);
  box(brick,-22.10,bottom,13.46,-7.14,8.72,13.55);box(brick,-22.10,bottom,13.48,-21.98,8.72,19.58);box(brick,-7.24,bottom,13.48,-7.13,8.72,19.58);
  const count=30,depth=(footZ-topZ)/count,rise=(high-bottom)/count;box(stone,stairWest,.025,footZ,stairEast,bottom,footZ+.83);
  const waist=.22;
  for(let i=0;i<count;i++){
   const front2=footZ-i*depth,back2=footZ-(i+1)*depth,low=bottom+i*rise,top2=low+rise,a=[stairWest,top2,front2],b=[stairEast,top2,front2],d=[stairWest,top2,back2],e=[stairEast,top2,back2];
   stone.quad(a,b,e,d);stone.quad([stairWest,low,front2],[stairEast,low,front2],b,a);
   for(const x of [stairWest,stairEast]){const side=[[x,low-waist,front2],[x,top2-waist,back2],[x,top2,back2],[x,top2,front2]];if(x===stairWest)side.reverse();white.quad(...side);}
  }
  white.quad([stairWest,bottom-waist,footZ],[stairWest,high-waist,topZ],[stairEast,high-waist,topZ],[stairEast,bottom-waist,footZ]);
  for(const x of [stairWest+.075,stairEast-.075])handrail([x,bottom,footZ],[x,high,topZ]);
  box(stone,20.76,.04,-37.62,23.58,.60,-25.18);
  for(const [key,{g,color,material}] of Object.entries(parts))engine.add('nongyuan133-south-'+key,g,frame,color,[material,133,0,0]);
 }
 const ring=rect=>{const [a,n,b,t]=rect;return [[a,n],[a,t],[b,t],[b,n],[a,n]].map(([x,z])=>{const p=world(x,0,z);return [p[0],p[2]];});};
 const site={fit,handles,emit,subtractBox:subtract};
 Object.defineProperty(site,'walkArea',{get:()=>({pickId:133,ring:ring([-22.05,13.49,-7.13,31.83])})});
 Object.defineProperty(site,'counterArea',{get:()=>({pickId:133,ring:ring([-18,32.99,-3.76,38.17])})});
 Y.NongyuanSouthPorch=site;
}

// 67. NongyuanRoofVolumes
{
 const rotation=.0467;
 const northern={alongX:true,lo:-19.4,hi:15.6,left:-39.23,right:-25.45,eave:13.53,ridge:16.13,bays:57};
 const eastern={alongX:false,lo:-24.85,hi:16.1,left:7.25,right:23.40,eave:12.24,ridge:15.36,bays:67};
 const originals=new Map([['nong37-gable-main',northern],['nong37-gable-south',eastern]]);
 const root=()=>{const [x,z]=Y.CAMPUS.features.find(f=>f.properties.pickId===133).properties.centre;return M.transform([x,0,z],[1,1,1],rotation);};
 const point=(roof,along,across,y)=>roof.alongX?[along,y,across]:[across,y,along];
 const section=(roof,along,offset=0)=>{const mid=(roof.left+roof.right)/2;return [point(roof,along,roof.left,roof.eave+offset),point(roof,along,mid,roof.ridge+offset),point(roof,along,roof.right,roof.eave+offset)];};
 const quad=(g,a,b,c,d,n)=>{if(M.dot(M.cross(M.sub(b,a),M.sub(c,a)),n)>0)g.quad(a,b,c,d);else g.quad(d,c,b,a);};
 function sheets(roof){const g=new G.Geometry(),a=section(roof,roof.lo),b=section(roof,roof.hi);for(let i=0;i<2;i++)quad(g,a[i],b[i],b[i+1],a[i+1],[0,1,0]);return g;}
 const beamMatrix=(a,b)=>{const delta=M.sub(b,a),up=M.norm(delta),side=M.norm(M.cross(up,Math.abs(up[2])>.95?[1,0,0]:[0,0,1]));return new Float32Array([...M.mul(side,.028),0,...delta,0,...M.mul(M.cross(side,up),.028),0,...a,1]);};
 function fitRibs(rows,bounds,g){
  const offsets=[];
  for(let i=0;i<rows.length;i+=28){
   if(rows[i+21]!==133||rows[i+20]!==38||Math.round(rows[i+16]*255)!==119||Math.round(rows[i+17]*255)!==124||Math.round(rows[i+18]*255)!==116)continue;
   if(Math.abs(rows[i+13]-12.27)<.001||Math.abs(rows[i+13]-14.47)<.001)offsets.push(i);
  }
  if(!offsets.length)return null;if(offsets.length!==252)throw Error('Unrecognized Nongyuan roof rib count');
  const data=rows.slice(),spatial=bounds.slice(),frame=root(),changed=new Float32Array(offsets.length*28);let index=0;
  for(const roof of [northern,eastern])for(let k=0;k<=roof.bays;k++){
   const along=roof.lo+(roof.hi-roof.lo)*k/roof.bays,[a,b,c]=section(roof,along,.026);
   for(const [start,end] of [[a,b],[b,c]]){const offset=offsets[index];data.set(M.multiply(frame,beamMatrix(start,end)),offset);changed.set(data.subarray(offset,offset+28),index*28);index++;}
  }
  const newBounds=Y.Visibility.prepare(changed,g);offsets.forEach((offset,k)=>spatial.set(newBounds.subarray(k*5,k*5+5),offset/28*5));
  return {data,spatial,geometry:g,count:data.length/28};
 }
 const windowKeys=new Set(['v37-window-recess','v37-window-glass','v37-window-jamb','v37-window-head','v37-window-mullion','v37-window-transom']);
 const wingKey='v37-nong-south-wing-wall',courseKey='v37-nong-brick-course';
 const wingParts=new Set([wingKey,'v37-nong-south-wing-roof','v37-nong-south-wing-parapet-x','v37-nong-south-wing-parapet-z']);
 const dock=[-7.20,-.2,44.65,12.56,5.12,50.38],upperOpening=[9.46,6.18,47.10,12.56,10.04,50.38],westReturn=[-7.20,-.2,41.15,-4.05,4.93,44.66];
 const returns=[[-7.20,-.2,48.86,-5.40,17,50.38],[16.27,-.2,47.86,23.56,17,50.38],[-7.20,10.94,41.0,-5.40,17,50.38],[16.27,10.94,39.4,23.56,17,50.38]];
 const panels=[[-1.60,19.68,13.85,29.15],[-6.38,33.20,-1.14,38.65]],cuts=[dock,upperOpening,westReturn,...returns,...panels.map(([a,n,b,t])=>[a,11.82,n,b,17,t])];
 function fitLoading(key,rows,geometry){
  const frame=root(),inverse=M.inverse(frame),result=[];let changed=false;
  const part=(row,x,y,z,w,h,d)=>{const next=row.slice();next.set(M.multiply(frame,M.transform([x,y,z],[w,h,d])),0);result.push(next);};
  for(let i=0;i<rows.length;i+=28){
   let row=rows.subarray(i,i+28);if(row[21]!==133){result.push(row);continue;}
   const [x,y,z]=M.apply(inverse,[row[12],row[13],row[14],1]),w=Math.hypot(row[0],row[2]),h=row[5],d=Math.hypot(row[8],row[10]);
   if(wingParts.has(key)){
    if(key!=='v37-nong-south-wing-roof'&&row[20]!==27){row=row.slice();row.set(M.color('#ada9a2'),16);row[20]=27;changed=true;}
    const body=[x-w/2,y-h/2,z-d/2,x+w/2,y+h/2,z+d/2];let pieces=[body];
    for(const cut of cuts)pieces=pieces.flatMap(b=>Y.NongyuanSouthPorch.subtractBox(b,cut));
    if(pieces.length===1&&pieces[0]===body){result.push(row);continue;}
    changed=true;for(const [a,b,n,e,f,t] of pieces)part(row,(a+e)/2,(b+f)/2,(n+t)/2,e-a,f-b,t-n);
   }else if((z>50.32&&z<50.72&&Math.abs(row[0])>Math.abs(row[2]))||(windowKeys.has(key)&&x>23.6&&x<24.0&&z>37.8))changed=true;
   else if(key===courseKey&&x>23.6&&x<23.8&&z+w/2>36.01){
    const start=z-w/2,end=36.0;
    if(start<end){const next=row.slice(),length=end-start;next[0]*=length/w;next[2]*=length/w;next.set(M.apply(frame,[x,y,(start+end)/2,1]).slice(0,3),12);result.push(next);}
    changed=true;
   }else result.push(row);
  }
  if(!changed)return null;
  const data=new Float32Array(result.length*28);result.forEach((r,i)=>data.set(r,i*28));
  return {data,spatial:Y.Visibility.prepare(data,geometry),geometry,count:result.length};
 }
 function loadingCourt(engine,frame){
  const yard=new G.Geometry(),stone=new G.Geometry(),walls=new G.Geometry(),glass=new G.Geometry(),metal=new G.Geometry(),guards=new G.Geometry();
  const terrain=engine.terrain||Y.CampusTerrain,datum=terrain?.ready?terrain.objectHeight(133,frame[12],frame[14]):0;
  const road=Y.CAMPUS.features.find(f=>f.properties.id==='way/595764176'),inverse=M.inverse(frame);
  const [r,l]=road.geometry.coordinates.slice(-2).map(([x,z])=>M.apply(inverse,[x,0,z,1])),half=road.properties.width/2,south=x=>l[2]+(r[2]-l[2])*(x-l[0])/(r[0]-l[0])-half;
  const ground=(x,z)=>{const [wx,,wz]=M.apply(frame,[x,0,z,1]);return (terrain?.height(wx,wz)||0)-datum;};
  for(const [west,east,back] of [[-7.15,-5.4,48.86],[-5.4,16.27,50.30],[16.27,23.5,47.86]]){
   const cols=Math.ceil((east-west)/2),rows=5;
   const at=(i,j)=>{const x=west+(east-west)*i/cols,t=j/rows,z=back+(south(x)-back)*t,near=Math.max(.12,ground(x,z)+.035),grade=ground(x,z)+.065;return [x,near+(grade-near)*Math.min(1,Math.max(0,(z-51.96)/2.3)),z];};
   for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)quad(yard,at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),[0,1,0]);
  }
  const westCurb=id=>{const way=Y.CAMPUS.features.find(f=>f.properties.id===id),h=way.properties.width/2,points=way.geometry.coordinates.map(([x,z])=>M.apply(inverse,[x,0,z,1]));return z=>{const seg=points.slice(1).map((b,i)=>[points[i],b]).filter(([a,b])=>Math.abs(b[2]-a[2])>.3),dist=([a,b])=>Math.max(0,z-Math.max(a[2],b[2]),Math.min(a[2],b[2])-z),[a,b]=seg.reduce((near,s)=>dist(s)<dist(near)?s:near),dx=b[0]-a[0],dz=b[2]-a[2];return a[0]+dx/dz*(z-a[2])+h*Math.hypot(dx,dz)/Math.abs(dz);};};
  const approach=westCurb('way/595764174'),counterRoad=westCurb('way/595764178'),sections=[[38.18,-15.8],[42.0,-12.0],[46.6,-11.7],[48.86,-7.15],[51.96,-7.15],[south(-7.15),-7.15]];
  const cross=(z,end)=>{const first=z===38.18,left=first?counterRoad(z):approach(z),curb=[left,ground(left,z)+.12,z],toe=first?-22.12:(left+end)/2,bed=[toe,ground(toe,z)+(first?.035:.065),z];let y=first?.18:ground(end,z)+.065;if(z>=48.86){const t=Math.min(1,Math.max(0,(z-51.96)/2.3));y=.12+(y-.12)*t;}return [curb,bed,[end,y,z]];};
  let prev=cross(...sections[0]);
  for(let n=1;n<sections.length;n++){const [a,start]=sections[n-1],[b,end]=sections[n],rows=Math.ceil((b-a)/1.5);for(let k=1;k<=rows;k++){const t=k/rows,next=cross(a+(b-a)*t,start+(end-start)*t);for(let j=0;j<2;j++)quad(yard,prev[j],prev[j+1],next[j+1],next[j],[0,1,0]);prev=next;}}
  block(stone,-7.15,-.01,44.67,12.54,.12,48.86);block(stone,-5.4,-.01,48.86,12.54,.12,50.30);block(stone,-2.64,.115,44.68,12.47,.91,49.02);block(stone,-2.64,.115,49.02,12.47,.91,50.36);
  for(let i=0;i<5;i++){const back=50.36+i*.32;block(stone,-.84,.115,back,1.16,.91-(i+1)*(.79/6),back+.32);}
  block(metal,9.38,.78,50.36,13.55,.91,52.10);quad(stone,[9.38,.912,50.36],[13.55,.912,50.36],[13.55,.912,52.1],[9.38,.912,52.1],[0,1,0]);
  for(const x of [9.49,13.42])for(const z of [50.49,51.97])block(walls,x-.055,.12,z-.055,x+.055,.78,z+.055);
  for(const [x,z] of [[-6.86,48.48],[-5.08,48.48],[-.43,49.05],[5.85,49.05]]){block(walls,x-.235,.115,z-.28,x+.235,5.12,z+.28);block(walls,x-.25,4.79,44.67,x+.25,5.12,x<-5.4?48.84:50.28);}
  block(walls,-7.09,.15,41.18,-6.86,4.49,43.54);block(walls,-7.09,.15,41.18,-4.06,4.49,41.37);
  for(const z of [46.34,48.64])block(walls,-5.38,4.89,z-.14,12.55,5.12,z+.14);
  function glazing(x0,y0,x1,y1,z,bays,transom,alongEast=false){
   const loc=(u,y,d)=>alongEast?[z+d,y,u]:[u,y,z+d],out=alongEast?[1,0,0]:[0,0,1],bar=(a,b,low,high)=>block(metal,...loc(a,low,.013),...loc(b,high,.072));
   quad(glass,loc(x0,y0,.006),loc(x1,y0,.006),loc(x1,y1,.006),loc(x0,y1,.006),out);
   for(let i=0;i<=bays;i++){const x=x0+(x1-x0)*i/bays;bar(x-.028,x+.028,y0,y1);}
   for(const y of [y0,transom,y1])bar(x0,x1,y-.029,y+.029);
  }
  for(const [a,b] of [[-4.73,-3.14],[.14,1.75],[2.39,4.01],[7.09,8.71]])glazing(a,6.77,b,9.32,50.30,2,7.96);
  glazing(19.78,6.16,21.18,8.41,47.86,2,7.24);glazing(19.36,2.15,22.93,3.82,47.86,3,3.24);glazing(19.36,.40,22.93,.83,47.86,3,.61);
  for(const [a,b] of [[37.83,41.66],[42.14,47.15]]){glazing(a,2.15,b,3.82,23.50,3,3.24,true);glazing(a,.40,b,.83,23.50,3,.61,true);}
  for(const a of [38.70,41.04,45.43])glazing(a,6.25,a+1.30,8.39,23.50,2,7.28,true);
  for(const [lo,hi] of [[.92,2.16],[3.74,6.09],[7.68,8.76]])glazing(48.11,lo,49.22,hi,16.27,1,(lo+hi)/2,true);
  glazing(-6.12,1.20,-3.47,3.77,44.67,2,2.77);glazing(3.12,.92,9.08,4.12,44.67,4,2.85);glazing(10.0,.92,11.52,3.19,44.67,1,2.78);
  quad(walls,[-5.4,5.113,44.66],[12.55,5.113,44.66],[12.55,5.113,50.29],[-5.4,5.113,50.29],[0,-1,0]);
  function rail(a,b){
   const along=M.norm(M.sub(b,a)),side=M.norm(M.cross(along,[0,1,0])),up=M.norm(M.cross(side,along)),corner=(p,i,j)=>M.add(p,M.add(M.mul(side,i*.031),M.mul(up,j*.031)));
   for(const [i,j,k,l] of [[1,1,-1,1],[-1,1,-1,-1],[-1,-1,1,-1],[1,-1,1,1]])quad(guards,corner(a,i,j),corner(b,i,j),corner(b,k,l),corner(a,k,l),M.add(M.mul(side,(i+k)/2),M.mul(up,(j+l)/2)));
  }
  const guard=(a,b,y=.91)=>{for(const [x,z] of [a,b])block(guards,x-.035,y,z-.035,x+.035,y+.90,z+.035);rail([a[0],y+.90,a[1]],[b[0],y+.90,b[1]]);};
  for(const x of [-.96,1.28])guard([x,50.24],[x,49.02]);guard([-2.56,50.24],[-.96,50.24]);guard([1.28,50.24],[3.66,50.24]);guard([13.46,52.00],[13.46,50.43]);guard([13.46,50.43],[12.60,50.43]);
  engine.add('nongyuan133-loading-paving',yard,frame,'#9d9991',[24,133,0,0]);
  for(const [key,g,color,mat] of [['deck',stone,'#afa998',24],['walls',walls,'#a9a59e',27],['glass',glass,'#52666a',28],['frames',metal,'#797d72',29],['guards',guards,'#8e9288',29]])engine.add('nongyuan133-loading-'+key,g,frame,color,[mat,133,0,0]);
 }
 function fit(key,rows,bounds,g){
  if(key==='cyl8_1')return fitRibs(rows,bounds,g);
  if(wingParts.has(key)||key===courseKey||windowKeys.has(key))return fitLoading(key,rows,g);
  const roof=originals.get(key);if(!roof||g.v.length!==144||rows.length!==28||rows[21]!==133)return null;
  const geometry=sheets(roof);return {data:rows,spatial:Y.Visibility.prepare(rows,geometry),geometry,count:1};
 }
 function block(g,x0,y0,z0,x1,y1,z1){
  const a=[x0,y0,z0],b=[x1,y0,z0],c=[x1,y0,z1],d=[x0,y0,z1],A=[x0,y1,z0],B=[x1,y1,z0],C=[x1,y1,z1],D=[x0,y1,z1];
  g.quad(b,a,A,B);g.quad(c,b,B,C);g.quad(d,c,C,D);g.quad(a,d,D,A);g.quad(A,D,C,B);
 }
 function emit(engine){
  const masonry=new G.Geometry(),plant=new G.Geometry(),curbs=new G.Geometry(),frame=root();
  for(const roof of [northern,eastern])for(const [along,dir] of [[roof.lo,-1],[roof.hi,1]]){const [a,b,c]=section(roof,along),out=roof.alongX?[dir,0,0]:[0,0,dir];if(M.dot(M.cross(M.sub(b,a),M.sub(c,a)),out)>0)masonry.tri(a,b,c);else masonry.tri(c,b,a);}
  block(masonry,northern.lo,12.09,northern.left+.34,northern.hi,northern.eave,northern.right-.08);
  block(masonry,8.15,12.10,40.7,16.27,13.28,48.6);block(masonry,12.56,12.10,41.3,16.27,15.03,50.30);
  block(plant,-17.25,12.13,-21.5,-14.8,13.00,1.9);block(plant,-14.2,12.13,-12.8,-8.1,13.13,-9.45);block(plant,-7.55,12.13,-6.5,1.55,13.02,-3.25);
  const middle=(eastern.left+eastern.right)/2,pitch=x=>eastern.eave+(eastern.ridge-eastern.eave)*(x-eastern.left)/(middle-eastern.left);
  for(const z of [-19.15,-8.70,2.48]){const x0=11.35,x1=13.50,z1=z+2.34,low=pitch(x0)-.04,high=pitch(x1)+.44;block(curbs,x0,low,z,x1,high,z1);}
  const inserts=new G.Geometry();for(const [a,n,b,t] of panels)block(inserts,a,11.823,n,b,11.86,t);
  engine.add('nongyuan133-roof-insets',inserts,frame,'#515854',[38,133,0,0]);
  loadingCourt(engine,frame);
  engine.add('nongyuan133-roof-masonry',masonry,frame,'#aaa394',[24,133,0,0]);
  engine.add('nongyuan133-roof-central-plant',plant,frame,'#a09e93',[29,133,0,0]);
  engine.add('nongyuan133-roof-east-caps',curbs,frame,'#898981',[29,133,0,0]);
 }
 Y.NongyuanRoofVolumes={emit,handles:key=>originals.has(key)||key==='cyl8_1'||wingParts.has(key)||key===courseKey||windowKeys.has(key),fit,get walkArea(){const frame=root(),ring=[[-7.14,44.73],[-7.14,52.53],[13.55,52.53],[13.55,50.31],[12.54,50.31],[12.54,44.73],[-7.14,44.73]].map(([x,z])=>{const p=M.apply(frame,[x,0,z,1]);return [p[0],p[2]];});return {pickId:133,ring};}};
}
})(YY);
