/* YanyuanCore BuilderKit: shared offline geometry, clipping, lettering, facade
   primitives and building-registration helpers for consolidated campus clusters. */
(function(Y){'use strict';
 const Core=(Y.YanyuanCore=Y.YanyuanCore||{});
 const registry=new Map();
 const zones=new Map();

 function registerBuilding(id,fn){
  if(!registry.has(id))registry.set(id,[]);
  registry.get(id).push(fn);
 }
 function getBuilders(id){return registry.get(id)||null;}

 function registerZone(name,specs){
  if(!zones.has(name))zones.set(name,[]);
  const list=zones.get(name);
  const items=Array.isArray(specs)?specs:Object.entries(specs||{}).map(([id,fn])=>({id,fn}));
  for(const item of items){
   if(!item||!item.id||typeof item.fn!=='function')continue;
   list.push(item);
   registerBuilding(item.id,item.fn);
  }
  return list;
 }
 function getZones(name){return name!==undefined?(zones.get(name)||null):zones;}

 function pose(origin,angle,u,v,y,rotOffset=-Math.PI/2){
  const c=Math.cos(angle),s=Math.sin(angle);
  return Y.M.transform([origin[0]+u*c+v*s,y,origin[1]-u*s+v*c],[1,1,1],angle+rotOffset);
 }

 function world(origin,angle){
  const c=Math.cos(angle),s=Math.sin(angle);
  return (u,v)=>[origin[0]+u*c+v*s,origin[1]-u*s+v*c];
 }

 function local(origin,angle){
  const c=Math.cos(angle),s=Math.sin(angle);
  return p=>[(p[0]-origin[0])*c-(p[1]-origin[1])*s,(p[0]-origin[0])*s+(p[1]-origin[1])*c];
 }

 function frame(origin,angle){
  const c=Math.cos(angle),s=Math.sin(angle);
  return{
   origin,angle,cos:c,sin:s,
   world:(u,v)=>[origin[0]+u*c+v*s,origin[1]-u*s+v*c],
   local:p=>[(p[0]-origin[0])*c-(p[1]-origin[1])*s,(p[0]-origin[0])*s+(p[1]-origin[1])*c],
   world3:(u,y,v)=>[origin[0]+u*c+v*s,y,origin[1]-u*s+v*c],
   local3:p=>[(p[0]-origin[0])*c-(p[2]-origin[1])*s,p[1],(p[0]-origin[0])*s+(p[2]-origin[1])*c]
  };
 }

 function clip(poly,axis,k,greater){
  const out=[];
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],ai=greater?a[axis]>=k:a[axis]<=k,bi=greater?b[axis]>=k:b[axis]<=k;
   if(ai)out.push(a);
   if(ai!==bi){
    const t=(k-a[axis])/(b[axis]-a[axis]);
    out.push(a.map((x,j)=>x+t*(b[j]-x)));
   }
  }
  return out;
 }

 function clipFn(poly,fn,sign=1,eps=1e-10){
  const out=[];
  for(let i=0;i<poly.length;i++){
   const p=poly[i],q=poly[(i+1)%poly.length],a=fn(p)*sign,b=fn(q)*sign;
   if(a<=eps)out.push(p);
   if((a<=0)!==(b<=0)){
    const t=a/(a-b);
    out.push(p.map((v,j)=>v+(q[j]-v)*t));
   }
  }
  return out;
 }

 function pieces(feature,boxBounds,toLocal){
  const out=[],F=Y.Footprints;
  for(const pg of F.polygons(feature.geometry))for(const tri of F.capTriangles(pg)){
   let p=toLocal?tri.map(toLocal):tri;
   for(const [a,k,g]of[[0,boxBounds[0],true],[0,boxBounds[2],false],[1,boxBounds[1],true],[1,boxBounds[3],false]]){
    if(p.length)p=clip(p,a,k,g);
   }
   if(p.length>=3&&Math.abs(F.area([...p,p[0]]))>1e-8)out.push(p);
  }
  return out;
 }

 function splitRecordPoly(poly,axis,value,sign){
  const inside=[],outside=[],d=v=>sign*(v.q[axis]-value);
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],da=d(a),db=d(b);
   if(da>=0)inside.push(a);
   if(da<=0)outside.push(a);
   if((da>0&&db<0)||(da<0&&db>0)){
    const t=da/(da-db),mix=k=>a[k].map((v,j)=>v+(b[k][j]-v)*t);
    const v={q:mix('q'),p:mix('p'),lp:mix('lp'),n:mix('n'),uv:mix('uv')};
    inside.push(v);outside.push(v);
   }
  }
  return{inside,outside};
 }

 function diffRecordPoly(poly,cbox){
  if([0,1,2].some(i=>Math.max(...poly.map(v=>v.q[i]))<=cbox.min[i]||Math.min(...poly.map(v=>v.q[i]))>=cbox.max[i]))return{parts:[poly],changed:false};
  let rest=poly,parts=[];
  for(let i=0;i<3;i++)for(const[v,sign]of[[cbox.min[i],1],[cbox.max[i],-1]]){
   const q=splitRecordPoly(rest,i,v,sign);
   if(q.outside.length>=3)parts.push(q.outside);
   rest=q.inside;
   if(rest.length<3)return{parts:[poly],changed:false};
  }
  return{parts,changed:true};
 }

 function cutOpenings(r,fr,cuts){
  const G=Y.Geo,M=Y.M,v=r.g.v,triangles=[],g=new G.Geometry();let changed=false;
  for(let i=0;i<v.length;i+=24){
   let polys=[[]];
   for(let j=0;j<3;j++){
    const k=i+j*8,lp=[v[k],v[k+1],v[k+2]],p=M.apply(r.m,[...lp,1]).slice(0,3),n=[v[k+3],v[k+4],v[k+5]];
    polys[0].push({p,lp,n,q:fr.local(p),uv:[v[k+6],v[k+7]]});
   }
   for(const cbox of cuts){
    const next=[];
    for(const p of polys){const q=diffRecordPoly(p,cbox);changed||=q.changed;next.push(...q.parts);}
    polys=next;
   }
   triangles.push(...polys);
  }
  if(!changed)return null;
  for(const p of triangles)for(let j=1;j+1<p.length;j++){
   const t=[p[0],p[j],p[j+1]],a=M.sub(t[1].p,t[0].p),b=M.sub(t[2].p,t[0].p);
   if(Math.hypot(...M.cross(a,b))<1e-9)continue;
   for(const vert of t)g.vertex(vert.lp,vert.n,vert.uv);
  }
  if(r.g.detailWidth)g.detailWidth=r.g.detailWidth;
  return g;
 }

 function box(g,x,y,z,w,h,d){
  const raw=Y.Geo.box();
  for(let i=0;i<raw.v.length;i+=8)g.v.push(x+raw.v[i]*w,y+raw.v[i+1]*h,z+raw.v[i+2]*d,...raw.v.slice(i+3,i+8));
  return g;
 }

 function mirroredBox(g,fr,u,y,d,w,h,t){
  const bg=Y.Geo.box(),M=Y.M,base=fr.world(0,0,0),axis=(x,ay,z)=>fr.world(x,ay,z).map((v,j)=>v-base[j]);
  const mirrored=M.dot(M.cross(axis(1,0,0),axis(0,1,0)),axis(0,0,1))<0;
  for(let tri=0;tri<bg.v.length;tri+=24)for(const off of mirrored?[0,16,8]:[0,8,16]){
   const i=tri+off,v=bg.v,p=fr.world(u+v[i]*w,y+v[i+1]*h,d+v[i+2]*t),nx=fr.world(v[i+3],v[i+4],v[i+5]).map((val,j)=>val-base[j]);
   g.vertex(p,nx,v.slice(i+6,i+8));
  }
  return g;
 }

 function prism(ring,y0,y1,{capBottom=true,capTop=true}={}){
  const F=Y.Footprints,g=new Y.Geo.Geometry();
  const poly=ring[0][0]===ring[ring.length-1][0]&&ring[0][1]===ring[ring.length-1][1]?ring:ring.concat([ring[0]]);
  const geo={type:'Polygon',coordinates:[poly]};
  const walls=F.walls(geo,y0,y1);g.v.push(...walls.v);
  if(capTop){const top=F.surface(geo,y1);g.v.push(...top.v);}
  if(capBottom){
   const bot=F.surface(geo,y0);
   for(let i=0;i<bot.v.length;i+=24){
    const a=bot.v.slice(i,i+8),b=bot.v.slice(i+8,i+16),c=bot.v.slice(i+16,i+24);
    a[4]=-a[4];b[4]=-b[4];c[4]=-c[4];
    g.v.push(...a,...c,...b);
   }
  }
  return g;
 }

 function gableRoof({w,d,yEave,yRidge,overhangX=0,overhangZ=0,axis='x',thickness=0}={}){
  const G=Y.Geo,g=new G.Geometry(),hw=w/2+overhangX,hd=d/2+overhangZ;
  if(axis==='x'){
   g.quad([-hw,yEave,-hd],[hw,yEave,-hd],[hw,yRidge,0],[-hw,yRidge,0]);
   g.quad([hw,yEave,hd],[-hw,yEave,hd],[-hw,yRidge,0],[hw,yRidge,0]);
   g.tri([-hw,yEave,hd],[-hw,yEave,-hd],[-hw,yRidge,0]);
   g.tri([hw,yEave,-hd],[hw,yEave,hd],[hw,yRidge,0]);
   if(thickness>0)g.quad([-hw,yEave-thickness,-hd],[-hw,yEave-thickness,hd],[hw,yEave-thickness,hd],[hw,yEave-thickness,-hd]);
  }else{
   g.quad([-hw,yEave,-hd],[-hw,yEave,hd],[0,yRidge,hd],[0,yRidge,-hd]);
   g.quad([hw,yEave,hd],[hw,yEave,-hd],[0,yRidge,-hd],[0,yRidge,hd]);
   g.tri([-hw,yEave,-hd],[hw,yEave,-hd],[0,yRidge,-hd]);
   g.tri([hw,yEave,hd],[-hw,yEave,hd],[0,yRidge,hd]);
  }
  return g;
 }

 function hipRoof({w,d,yEave,yRidge,ridgeSpan,overhang=0}={}){
  const g=new Y.Geo.Geometry(),hw=w/2+overhang,hd=d/2+overhang;
  const r=ridgeSpan!==undefined?ridgeSpan/2:Math.max(0,hw-hd);
  g.quad([-hw,yEave,-hd],[hw,yEave,-hd],[r,yRidge,0],[-r,yRidge,0]);
  g.quad([hw,yEave,hd],[-hw,yEave,hd],[-r,yRidge,0],[r,yRidge,0]);
  g.tri([-hw,yEave,hd],[-hw,yEave,-hd],[-r,yRidge,0]);
  g.tri([hw,yEave,-hd],[hw,yEave,hd],[r,yRidge,0]);
  return g;
 }

 function windowBay(b,{x=0,y=0,z=0,w=1.8,h=1.5,frameW=.07,frameD=.12,glassD=.04,mullions=1,
   glassColor='#546f71',frameColor='#424f53',sillColor=null,lintelColor=null,sillH=.08,lintelH=.12}={}){
  if(b.box){
   b.box(x,y,z-frameD*.3,w-frameW,h-frameW,glassD,glassColor,5);
   for(const sx of[-1,1])b.box(x+sx*(w-frameW)/2,y,z,frameW,h,frameD,frameColor,9);
   for(const sy of[-1,1])b.box(x,y+sy*(h-frameW)/2,z,w,frameW,frameD,frameColor,9);
   for(let m=1;m<=mullions;m++){
    const mx=x-w/2+w*m/(mullions+1);
    b.box(mx,y,z,frameW*.7,h-frameW,frameD*.85,frameColor,9);
   }
   if(sillColor)b.box(x,y-h/2-sillH/2,z+frameD*.25,w+.12,sillH,frameD+.08,sillColor,24);
   if(lintelColor)b.box(x,y+h/2+lintelH/2,z+frameD*.2,w+.14,lintelH,frameD+.06,lintelColor,24);
  }
 }

 function stairFlight(b,{x=0,y=0,z=0,w=2.4,count=6,rise=.16,run=.30,dir=1,stepColor='#c8c7bc',cheekColor='#b5b5aa',cheekW=.16,mat=24}={}){
  if(!b.box||count<=0)return;
  for(let i=0;i<count;i++){
   const sh=(i+1)*rise,sz=z+dir*(i+.5)*run;
   b.box(x,y+sh/2,sz,w,sh,run,stepColor,mat);
  }
  if(cheekW>0){
   const totalRun=count*run,totalRise=count*rise;
   for(const s of[-1,1])b.box(x+s*(w/2+cheekW/2),y+totalRise/2,z+dir*totalRun/2,cheekW,totalRise,totalRun,cheekColor,mat);
  }
 }

 function balustrade(b,{x=0,y=0,z=0,w=3.0,h=.95,postStep=.45,postW=.06,railH=.06,railD=.08,color='#d0cec2',mat=24}={}){
  if(!b.box)return;
  b.box(x,y+h-railH/2,z,w,railH,railD,color,mat);
  b.box(x,y+railH/2,z,w,railH*.8,railD*.9,color,mat);
  const n=Math.max(2,Math.round(w/postStep)+1);
  for(let i=0;i<n;i++){
   const px=x-w/2+(w-postW)*(n>1?i/(n-1):.5);
   b.box(px,y+h/2,z,postW,h,postW,color,mat);
  }
 }

 function lettering(contours,source,face,depth=.003){
  const mesh=new Y.Geo.Geometry();
  const rings=contours.map(path=>{
   const ring=typeof path==='string'?path.split(' ').map(p=>p.split(',').map(Number)):path;
   return ring.concat([ring[0]]);
  });
  const vertex=([x,y],z)=>[(x/source.width-.5)*face.width,(.5-y/source.height)*face.height,z];
  const proj=face.projection||depth;
  for(const tri of Y.Footprints.capTriangles(rings))mesh.tri(...tri.map(p=>vertex(p,proj)));
  if(face.projection){
   for(const ring of rings)for(let i=1;i<ring.length;i++){
    const a=ring[i-1],b=ring[i];
    mesh.quad(vertex(b,0),vertex(a,0),vertex(a,face.projection),vertex(b,face.projection));
   }
  }
  return mesh;
 }

 function lathe(profile,sides=36){
  const g=new Y.Geo.Geometry();
  const pt=(i,[r,z])=>[r*Math.cos(2*Math.PI*i/sides),r*Math.sin(2*Math.PI*i/sides),z];
  for(let j=1;j<profile.length;j++)for(let i=0;i<sides;i++){
   const o=profile[j-1],inn=profile[j],a=pt(i,o),b=pt(i+1,o);
   if(inn[0]===0)g.tri(a,b,[0,0,inn[1]]);
   else g.quad(a,b,pt(i+1,inn),pt(i,inn));
  }
  return g;
 }

 Core.BuilderKit=Y.BuilderKit={
  registerBuilding,getBuilders,registerZone,getZones,
  pose,world,local,frame,
  clip,clipFn,pieces,cutOpenings,
  box,mirroredBox,prism,gableRoof,hipRoof,windowBay,stairFlight,balustrade,
  lettering,lathe
 };
})(YY);
