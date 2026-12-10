(function(Y){'use strict';
const F=Y.Footprints,G=Y.Geo,A=Y.Architecture30,BK=Y.BuilderKit,M=Y.M,previous=A.render,clip=BK.clip;
const builders=new Map(),zoneSpecs=[];
function reg(name,exp){Y[name]=exp;builders.set(exp.id,exp.render);zoneSpecs.push({id:exp.id,fn:exp.render});}
function ctx(O,R){const world=BK.world(O,R),local=BK.local(O,R);return{O,R,world,local,pieces:(f,box)=>BK.pieces(f,box,local),vertex:(u,y,v)=>{const p=world(u,v);return[p[0],y,p[1]];},frame:(b,u,v,r,fn)=>{const p=world(u,v);b.local(p[0],0,p[1],R+r,fn);},boundary:(b,a,c,fn)=>{const dx=c[0]-a[0],dz=c[1]-a[1];b.local(a[0],0,a[1],Math.atan2(-dz,dx),()=>fn(Math.hypot(dx,dz)));}};}
function group(b,tag,name,fn){const old=b.e.add,desc=Object.getOwnPropertyDescriptor(b.e,'add'),wrapped=function(k,...args){return old.call(this,tag+'-'+name+'-'+k,...args);};Object.defineProperty(b.e,'add',desc&&!desc.configurable?{value:wrapped}:{value:wrapped,writable:true,configurable:true,enumerable:desc?desc.enumerable:true});try{fn();}finally{if(desc)Object.defineProperty(b.e,'add',desc);else delete b.e.add;}}
function blockMesh(f,pieces,vertex,base,top,opts={}){
 const g=new G.Geometry(),cap=opts.cap?new G.Geometry():null,floor=opts.floor??0;
 for(let p of pieces(f,opts.box)){
  if(opts.sections)for(const[axis,k,greater]of opts.sections)if(p.length)p=opts.section(p,axis,k,greater);
  if(p.length<3)continue;
  for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length];g.quad(vertex(a[0],base,a[1]),vertex(c[0],base,c[1]),vertex(c[0],top,c[1]),vertex(a[0],top,a[1]));}
  const roofRing=opts.roofClip?opts.roofClip(p):p;
  if(cap){for(let i=1;i<roofRing.length-1;i++)cap.tri(...[roofRing[0],roofRing[i],roofRing[i+1]].map(q=>vertex(q[0],top,q[1])));if(base>floor)for(let i=1;i<p.length-1;i++){const vs=[p[0],p[i],p[i+1]].map(q=>vertex(q[0],base,q[1]));g.tri(...(opts.revBot?vs.reverse():[vertex(p[0][0],base,p[0][1]),vertex(p[i+1][0],base,p[i+1][1]),vertex(p[i][0],base,p[i][1])]));}}
  else for(let i=1;i<p.length-1;i++){g.tri(...[p[0],p[i],p[i+1]].map(q=>vertex(q[0],top,q[1])));if(base>floor){const vs=[p[0],p[i],p[i+1]].map(q=>vertex(q[0],base,q[1]));g.tri(...(opts.revBot?vs.reverse():[vertex(p[0][0],base,p[0][1]),vertex(p[i+1][0],base,p[i+1][1]),vertex(p[i][0],base,p[i][1])]));}}
 }
 return{g,cap};
}
function surf(g,fn,n,m){
 const norm=(u,v)=>M.norm(M.cross(M.sub(fn(u+.0001,v),fn(u-.0001,v)),M.sub(fn(u,v+.0001),fn(u,v-.0001))));
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){const u=i*2*Math.PI/n,w=(i+1)*2*Math.PI/n,v=.00001+j*(Math.PI-.00002)/m,t=.00001+(j+1)*(Math.PI-.00002)/m,a=fn(u,v),b=fn(w,v),c=fn(w,t),d=fn(u,t);g.tri(a,b,c,undefined,[norm(u,v),norm(w,v),norm(w,t)]);g.tri(a,c,d,undefined,[norm(u,v),norm(w,t),norm(u,t)]);}
}
function ell(g,x,y,z,rx,ry,rz,wrinkle=0,n=24,m=16){surf(g,(u,v)=>{const k=wrinkle?1+wrinkle*Math.sin(u*3+v*7)*Math.sin(v):1;return[x+rx*Math.cos(u)*Math.sin(v)*k,y+ry*Math.cos(v),z+rz*Math.sin(u)*Math.sin(v)*k];},n,m);}
function loft(g,x,z,rings,n=32){
 const p=(j,a)=>{const[y,rx,rz,dz=0]=rings[j];return[x+rx*Math.cos(a),y,z+dz+rz*Math.sin(a)];};
 const norm=(j,a)=>M.norm(M.cross(M.sub(p(Math.min(j+1,rings.length-1),a),p(Math.max(0,j-1),a)),[-rings[j][1]*Math.sin(a),0,rings[j][2]*Math.cos(a)]));
 for(let j=0;j<rings.length-1;j++)for(let k=0;k<n;k++){const a=k*2*Math.PI/n,b=(k+1)*2*Math.PI/n;g.tri(p(j,a),p(j+1,a),p(j+1,b),undefined,[norm(j,a),norm(j+1,a),norm(j+1,b)]);g.tri(p(j,a),p(j+1,b),p(j,b),undefined,[norm(j,a),norm(j+1,b),norm(j,b)]);}
}
function tube(g,points,r,n=8){
 const rings=points.map((p,i)=>{const t=M.norm(M.sub(points[Math.min(i+1,points.length-1)],points[Math.max(0,i-1)])),a=M.norm(M.cross(t,Math.abs(t[2])>.9?[0,1,0]:[0,0,1])),b=M.cross(t,a);return Array.from({length:n},(_,j)=>p.map((v,k)=>v+r*(a[k]*Math.cos(j*2*Math.PI/n)+b[k]*Math.sin(j*2*Math.PI/n))));});
 for(let i=1;i<rings.length;i++)for(let j=0;j<n;j++)g.quad(rings[i-1][j],rings[i-1][(j+1)%n],rings[i][(j+1)%n],rings[i][j]);
}
function scanRoad(road,local,world,fixed,range,minLim,maxLim,onU){
 if(!road||road.geometry.type!=='LineString'||!(road.properties.width>0))return null;
 const ribbon=G.ribbon(road.geometry.coordinates,road.properties.width,.12).v;let best=null;
 for(let i=0;i<ribbon.length;i+=48)for(const[j,k]of[[0,8],[40,16]]){
  const a=local([ribbon[i+j],ribbon[i+j+2]]),c=local([ribbon[i+k],ribbon[i+k+2]]),d=onU?c[1]-a[1]:c[0]-a[0];
  if(Math.abs(d)<1e-8)continue;
  const t0=(range[0]-(onU?a[1]:a[0]))/d,t1=(range[1]-(onU?a[1]:a[0]))/d;
  if(Math.min(t0,t1)<0||Math.max(t0,t1)>1)continue;
  const p0=(onU?a[0]:a[1])+t0*(onU?c[0]-a[0]:c[1]-a[1]),p1=(onU?a[0]:a[1])+t1*(onU?c[0]-a[0]:c[1]-a[1]);
  if(onU?(Math.min(p0,p1)<=minLim||Math.max(p0,p1)>maxLim):(Math.min(p0,p1)<=minLim||Math.max(p0,p1)>maxLim))continue;
  if(!best||p0+p1<best.p0+best.p1)best={p0,p1,a,c};
 }
 return best;
}

/* --- 003 Micro & Nanoelectronics --- */
{
 const ID='relation/11975583',X=ctx([321.562,-171.304],Math.atan2(5.541,41.276)),{world,local,pieces,vertex,boundary}=X;
 const C={silver:'#b8c3c6',panel:'#9eafb5',glass:'#74959f',dark:'#354e59',frame:'#becfd0',roof:'#a3a9a6',warm:'#776955',stair:'#a2aaa8'};
 const H={base:8.4,main:20.5,boxBase:14.25,boxTop:20.5},boxes=[{name:'north',v0:14.0,v1:28.5},{name:'south',v0:46.0,v1:62.0}];
 function render(b,f,add){
  const id=f.properties.pickId;b.id=id;
  const frame=(u,v,r,fn)=>X.frame(b,u,v,r,fn);
  function block(name,box,base,top,color=C.silver){
   const glassRoof=name.endsWith('-cantilever-glass');
   const{g,cap}=blockMesh(f,pieces,vertex,base,top,{box,cap:true,roofClip:glassRoof?p=>clip(p,0,3.5,false):null});
   add('003-'+name,g,color,color===C.glass?28:24,id);add('003-'+name+'-cap',cap,glassRoof?C.glass:C.roof,glassRoof?28:22,id);
  }
  block('two-storey-glass-base',[4.9,-1,43,36.5],0,H.base,C.glass);block('base-south-of-entry',[4.9,42.5,43,79],0,H.base,C.glass);
  block('base-entry-head',[4.9,36.5,43,42.5],3.75,H.base,C.glass);block('base-behind-entry',[7.2,36.5,43,42.5],0,3.75,C.glass);
  block('inset-upper-main',[3.5,-1,43,79],H.base,H.main,C.panel);
  for(const q of boxes){const mid=(q.v0+q.v1)/2;
   block(q.name+'-cantilever-floor',[.10,q.v0,4.3,q.v1],H.boxBase,H.boxBase+.42,C.silver);
   block(q.name+'-cantilever-glass',[.10,q.v0,4.3,q.v1],H.boxBase+.42,H.boxTop,C.glass);
   block(q.name+'-narrow-support',[2.5,mid-2.5,3.55,mid+2.5],H.base,H.boxBase,C.glass);
   frame(0,0,0,()=>{for(let i=0;i<=7;i++)b.box(1.8,H.boxTop+.027,q.v0+(q.v1-q.v0)*i/7,3.46,.054,.065,C.dark,29,1.1);for(const u of[.10,1.80,3.50])b.box(u,H.boxTop+.027,mid,.065,.054,q.v1-q.v0,C.dark,29,1.1);});
   frame(.10,q.v0,-Math.PI/2,()=>{const len=q.v1-q.v0;for(let i=0;i<=7;i++)b.box(i*len/7,17.55,.055,.065,5.85,.085,C.dark,29);for(const yy of[14.70,15.10,17.3,20.38])b.box(len/2,yy,.055,len,.07,.085,C.dark,29);});
   for(const[vv,ang]of[[q.v0,Math.PI],[q.v1,0]])frame(.10,vv,ang,()=>{const sign=ang===0?1:-1;for(const x of[0,1.4,2.8,4.2])b.box(sign*x,17.55,.055,.065,5.85,.085,C.dark,29);for(const yy of[14.7,15.1,17.3,20.38])b.box(sign*2.1,yy,.055,4.2,.07,.085,C.dark,29);});
   frame(2.5,mid-2.5,-Math.PI/2,()=>{for(let i=0;i<=3;i++)b.box(i*5/3,11.3,.055,.06,5.8,.085,C.dark,29);for(const yy of[8.5,11.2,14.15])b.box(2.5,yy,.055,5,.065,.085,C.dark,29);});
  }
  frame(3.5,0,-Math.PI/2,()=>{for(let i=1;i<48;i++)b.box(i*1.62,14.45,.025,.025,12.05,.035,C.silver,24);for(let j=1;j<7;j++)b.box(39,8.4+j*1.7,.025,78,.025,.035,C.silver,24);
   if(b.lettering){b.lettering('微纳电子大厦',38.5,12.3,.085,11.5,1.15,0,'#e0e4de');b.lettering('Micro & Nanoelectronics Building',38.5,11.2,.085,12.5,.42,0,'#dbe0d9');b.lettering('IMNE',4.0,18.8,.085,3.8,.9,0,'#e0e4de');}
  });
  frame(4.9,.4,-Math.PI/2,()=>{for(let i=0;i<=30;i++){const v=.4+i*2.56;if(v>36.5&&v<42.5)b.box(i*2.56,6.025,.055,.055,4.45,.075,C.dark,29);else b.box(i*2.56,4.15,.055,.055,8.2,.075,C.dark,29);}for(const yy of[1.0,4.2,8.2]){if(yy<3.75){b.box(18.0,yy,.055,36,.08,.08,C.dark,29);b.box(59.55,yy,.055,34.9,.08,.08,C.dark,29);}else b.box(38.5,yy,.055,77,.08,.08,C.dark,29);}});
  for(let v=3.5;v<78;v+=7.5){if(v>36.5&&v<42.5)continue;frame(3.55,v,0,()=>b.cyl(0,0,0,.32,8.35,C.silver,16,1,24));}
  frame(4.2,39,0,()=>b.box(0,8.23,0,1.4,.16,77.5,C.warm,24));
  const runs=[{v0:1.2,v1:13.2,y0:16.8,y1:11.95},{v0:17.0,v1:31.0,y0:11.95,y1:8.4},{v0:40.0,v1:54.0,y0:8.4,y1:4.2},{v0:61.0,v1:76.0,y0:4.2,y1:.45}];
  const rail=(v0,v1,y0,y1,u)=>frame(0,0,0,()=>{b.beam([u,y0+1.03,v0],[u,y1+1.03,v1],.045,C.frame,29);const n=Math.ceil(Math.abs(v1-v0)/1.1);for(let i=0;i<=n;i++){const t=i/n;b.box(u,y0+(y1-y0)*t+.52,v0+(v1-v0)*t,.035,1.02,.035,C.frame,29);}});
  runs.forEach((r,index)=>{const mesh=new G.Geometry(),u0=.50,u1=2.45,th=.19;
   mesh.quad(vertex(u0,r.y0,r.v0),vertex(u0,r.y1,r.v1),vertex(u1,r.y1,r.v1),vertex(u1,r.y0,r.v0));
   mesh.quad(vertex(u1,r.y0-th,r.v0),vertex(u1,r.y1-th,r.v1),vertex(u0,r.y1-th,r.v1),vertex(u0,r.y0-th,r.v0));
   for(const u of[u0,u1])mesh.quad(vertex(u,r.y0-th,r.v0),vertex(u,r.y1-th,r.v1),vertex(u,r.y1,r.v1),vertex(u,r.y0,r.v0));
   add('003-suspended-stair-run-'+index,mesh,C.stair,24,id);
   const n=Math.ceil((r.v1-r.v0)/.31);frame(0,0,0,()=>{for(let i=0;i<n;i++){const t=(i+.5)/n,y=r.y0+(r.y1-r.y0)*t;b.box((u0+u1)/2,y+.07,r.v0+(r.v1-r.v0)*t,u1-u0,.14,(r.v1-r.v0)/n,C.stair,24);}});
   const cheek=new G.Geometry();cheek.quad(vertex(u0,r.y0,r.v0),vertex(u0,r.y1,r.v1),vertex(u0,r.y1+.85,r.v1),vertex(u0,r.y0+.85,r.v0));add('003-stair-cheek-'+index,cheek,C.silver,24,id);rail(r.v0,r.v1,r.y0,r.y1,u1);
  });
  for(const[v0,v1,y]of[[13.2,17,11.95],[31,40,8.4],[54,61,4.2]])frame(0,0,0,()=>{b.box(1.5,y-.1,(v0+v1)/2,2,.2,v1-v0,C.stair,24);b.box(.5,y+.42,(v0+v1)/2,.09,.84,v1-v0,C.silver,24);b.box(2.45,y-.18,(v0+v1)/2,3.5,.20,.55,C.silver,24);});
  for(const[v0,v1,y]of[[13.2,17,11.95],[31,40,8.4],[54,61,4.2]])rail(v0,v1,y,y,2.45);
  frame(7.12,39.5,-Math.PI/2,()=>{b.box(0,.55,1.75,6,.10,3.5,C.silver,10);for(const x of[-2.95,0,2.95])b.box(x,2.15,0,.09,3.1,.12,C.dark,29);for(const yy of[.64,3.68])b.box(0,yy,0,6,.09,.12,C.dark,29);for(const x of[-1.48,1.48])b.box(x,2.15,-.025,2.86,2.98,.055,C.glass,28);for(const x of[-.23,.23]){b.beam([x,1.63,.14],[x,2.28,.14],.024,C.frame,29);for(const y of[1.68,2.23])b.beam([x,y,.025],[x,y,.14],.020,C.frame,29);}});
  frame(3.5,39.5,-Math.PI/2,()=>{b.box(0,4.15,.8,12.8,.32,3.6,C.silver,24);b.box(0,3.95,.8,12.5,.10,3.4,C.warm,24);b.box(0,4.76,2.56,12.0,.95,.16,C.stair,24);if(b.lettering)b.lettering('集成电路学院',0,4.76,2.67,7.4,.70,0,'#e6e8df');
   for(let j=0;j<4;j++)b.box(0,.075+j*.15,2.45-j*.38,9.8,.15,1.20,C.silver,10);b.box(0,.55,-.25,9.8,.10,2.4,C.silver,10);
   for(let i=0;i<78;i++)b.box(-6.16+i*.16,3.875,.80,.105,.055,3.30,'#856e53',20,.9);
   for(const x of[-4.8,-2.4,0,2.4,4.8])for(const z of[-.2,1.65]){b.cyl(x,3.83,z,.115,.025,'#454b48',32,1,29,.91);b.cyl(x,3.825,z,.083,.009,'#e3ded0',32,1,24,.92);}
   for(const x of[-6.25,-4.69,-3.13,-1.57,0,1.57,3.13,4.69,6.25])b.box(x,4.15,2.605,.015,.27,.014,'#7e898b',29,.9);
   for(const side of[-1,1]){const x=side*4.7;for(const offset of[0,-.42]){b.beam([x,1.60+offset,-1.0],[x,1.60+offset,1.0],.028,C.frame,29);b.beam([x,1.60+offset,1.0],[x,1.05+offset,3.2],.028,C.frame,29);}for(const z of[-.9,.1,1.0,2.0,3.1]){const top=1.60-Math.max(0,z-1)*.25;b.beam([x,top-1,z],[x,top,z],.025,C.frame,29);b.cyl(x,top-1,z,.064,.025,C.frame,24,1,29);}}
  });
  const pg=F.polygons(f.geometry)[0];
  for(const[a,c]of[[pg[0][3],pg[0][0]],[pg[0][1],pg[0][2]]]){const aa=local(a),cc=local(c),positive=cc[0]>aa[0];boundary(b,c,a,len=>{const n=24;for(let i=0;i<n;i++){const x=(i+.5)*len/n;if((positive?41.646-x:x)<4.9)continue;b.box(x,14.45,.07,len/n-.07,12.0,.1,i%3===1?'#7192a0':i%3===2?'#abc2c9':'#c1ccce',24);if(i%3!==0){b.box(x,12.9,.14,len/n-.18,4.0,.035,C.glass,28);b.box(x,18.1,.14,len/n-.18,2.3,.035,C.glass,28);}b.box(x,4.15,.055,.06,8.25,.075,C.dark,29);}const lo=positive?0:4.9,hi=positive?len-4.9:len;for(const yy of[4.2,8.3,16.2,20.4])b.box((lo+hi)/2,yy,.12,hi-lo,.06,.075,C.frame,29);});}
  for(const ring of pg.slice(1)){const positive=F.area(ring)>0;for(let i=1;i<ring.length;i++){let a=ring[i-1],c=ring[i];if(!positive)[a,c]=[c,a];boundary(b,a,c,len=>{const n=Math.max(1,Math.round(len/2.7));for(let j=0;j<5;j++)for(let k=0;k<n;k++){const x=(k+.5)*len/n;b.box(x,2.0+j*4.05,.08,Math.min(2.4,len/n-.2),3.10,.09,C.glass,28);b.box(x,2+j*4.05,.15,.05,3.1,.045,C.frame,29);}for(let j=1;j<5;j++)b.box(len/2,j*4.05,.08,len,.15,.15,C.silver,24);});}}
  boundary(b,pg[0][1],pg[0][0],len=>{for(let j=0;j<5;j++)for(let k=0;k<26;k++){const x=(k+.5)*len/26;b.box(x,2+j*4.05,.08,2.35,3.0,.08,j<2?C.glass:(k%3===0?C.glass:C.silver),j<2||k%3===0?28:24);}for(let k=0;k<26;k++)b.box(k*len/26,10.2,.1,.055,20.3,.075,C.frame,29);});
  for(const polygon of F.polygons(f.geometry))for(let ri=0;ri<polygon.length;ri++){let ring=polygon[ri].slice(0,-1).map(local);for(const[axis,k,greater]of[[0,3.5,true],[0,43,false],[1,-1,true],[1,79,false]])if(ring.length)ring=clip(ring,axis,k,greater);if(ring.length<3)continue;if((F.area([...ring,ring[0]])>0)===(ri===0))ring.reverse();for(let i=0;i<ring.length;i++){const a=ring[i],c=ring[(i+1)%ring.length],du=c[0]-a[0],dv=c[1]-a[1],length=Math.hypot(du,dv);if(length<.02)continue;frame(a[0],a[1],Math.atan2(-dv,du),()=>{b.box(length/2,H.main+.14,-.095,length,.28,.19,C.silver,24,1.1);b.box(length/2,H.main+.30,-.095,length,.04,.22,C.frame,29,1.12);});}}
  frame(0,0,0,()=>{for(const[u,v,w,d,h]of[[27,7,6,6,3],[19,37.5,5,5,2.7],[36.7,40,3,6,2.1]])b.box(u,H.main+h/2,v,w,h,d,'#d5dcda',24);for(const v of[4,8,12])b.box(37,H.main+.5,v,2.6,.95,1.8,'#cbd3d1',24);});
  return{strategy:'building003-v46',floors:5,sourceOutline:true,twoCourts:true,westCantilevers:true,suspendedStairs:true,dimensionFitted:true};
 }
 reg('Building003',{id:ID,render,world,local,pieces,heights:H,boxes});
}

/* --- 004 Liu Shui Building --- */
{
 const ID='relation/11975584',C={stone:'#aaa9a2',pale:'#d7d9cd',glass:'#42616f',joint:'#8c8e88',grid:'#cbd0c7',roof:'#818582',rail:'#95afb0'},H={main:20.5,bridgeBase:15.0,bridgeTop:15.75,frameBase:19.4,frameTop:20.5};
 const local=p=>p,world=(x,z)=>[x,z],pieces=(f,box)=>BK.pieces(f,box,local);
 const southA=[384.189,-96.234],southB=[414.704,-98.232],southLength=Math.hypot(southB[0]-southA[0],southB[1]-southA[1]);
 const southU=southB.map((v,i)=>(v-southA[i])/southLength),southN=[-southU[1],southU[0]];
 const southCoord=p=>[(p[0]-southA[0])*southU[0]+(p[1]-southA[1])*southU[1],-(p[0]-southA[0])*southN[0]-(p[1]-southA[1])*southN[1]],southPoint=(u,n)=>southA.map((v,i)=>v+southU[i]*u+southN[i]*n);
 function southApproach(road){
  if(!road||road.geometry.type!=='LineString')return null;
  const[a,c]=road.geometry.coordinates,dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),v=[dx/len,dz/len],half=road.properties.width/2,edge=[a[0]-v[1]*half,a[1]+v[0]*half],end=edge.map((x,i)=>x+v[i]*6),q=southCoord(edge),front=u=>southPoint(u,3.5+(-q[1]-3.5)*u/q[0]),left=front(15.9),right=front(18.3),start=southPoint(0,3.5);
  return{outline:[start,edge,end,southPoint(0,9.5),start],walk:[southPoint(15.9,0),left,right,southPoint(18.3,0)],curbs:[[start,left],[right,edge]],roadEdge:[edge,end]};
 }
 function section(p,axis,k,greater){const out=[];for(let i=0;i<p.length;i++){const s=p[i],e=p[(i+1)%p.length],sv=southCoord(s)[axis],ev=southCoord(e)[axis],si=greater?sv>=k:sv<=k,ei=greater?ev>=k:ev<=k;if(si)out.push(s);if(si!==ei){const t=(k-sv)/(ev-sv);out.push(s.map((v,j)=>v+t*(e[j]-v)));}}return out;}
 const southWindowCount=Math.max(1,Math.round(southLength/4.8)),southWindowStep=(southLength-1.7)/southWindowCount;
 const southWindows=Array.from({length:4},(_,j)=>Array.from({length:southWindowCount},(_,k)=>{const x=.85+(k+.5)*southWindowStep,y=2.4+(j+1)*4.05,w=Math.min(2.65,southWindowStep-.65),h=2.15;return{x,y,w,h,l:x-w/2-.20,r:x+w/2+.20,lo:y-h/2-.93,hi:y+h/2+.20,depth:.52};})).flat();
 function cutSouthWindows(geometry){
  const out=new G.Geometry(),cut=(poly,evalSide,inside)=>{const res=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],av=evalSide(a),bv=evalSide(b),ai=inside?av>=0:av<=0,bi=inside?bv>=0:bv<=0;if(ai)res.push(a);if(ai!==bi){const t=av/(av-bv);res.push(a.map((v,j)=>v+t*(b[j]-v)));}}return res;};
  for(let i=0;i<geometry.v.length;i+=24){let polys=[Array.from({length:3},(_,j)=>geometry.v.slice(i+j*8,i+j*8+8))];
   for(const q of southWindows){const next=[];for(const p of polys){const coords=p.map(v=>{const c=southCoord([v[0],v[2]]);return[c[0],v[1],c[1]];});if(coords.every(v=>v[0]<=q.l)||coords.every(v=>v[0]>=q.r)||coords.every(v=>v[1]<=q.lo)||coords.every(v=>v[1]>=q.hi)||coords.every(v=>v[2]<=-.10)||coords.every(v=>v[2]>=.60)){next.push(p);continue;}const sides=[v=>southCoord([v[0],v[2]])[0]-q.l,v=>q.r-southCoord([v[0],v[2]])[0],v=>v[1]-q.lo,v=>q.hi-v[1],v=>southCoord([v[0],v[2]])[1]+.10,v=>.60-southCoord([v[0],v[2]])[1]];let carry=p;for(const side of sides){if(carry.length<3)break;const outside=cut(carry,side,false);if(outside.length>=3)next.push(outside);carry=cut(carry,side,true);}}polys=next;}
   for(const p of polys)for(let j=1;j<p.length-1;j++){const tri=[p[0],p[j],p[j+1]],a=tri[0],u=tri[1].slice(0,3).map((x,k)=>x-a[k]),v=tri[2].slice(0,3).map((x,k)=>x-a[k]);if(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])<1e-10)continue;for(const v of tri)out.v.push(...v);}
  }return out;
 }
 function render(b,f,add){const id=f.properties.pickId;b.id=id;
  function block(name,box,base,top,color=C.stone,sections=[]){const{g,cap}=blockMesh(f,pieces,(x,y,z)=>[x,y,z],base,top,{box,cap:true,sections,section,revBot:true});add('004-'+name,name==='south-wing'?cutSouthWindows(g):g,color,24,id);add('004-'+name+'-roof',cap,C.roof,22,id);}
  block('north-wing',[370,-190,420,-153.416],0,H.main);block('south-wing',[370,-133.619,420,-90],4.15,H.main);
  block('south-ground-back',[370,-133.619,420,-90],0,4.15,C.stone,[[1,5.8,true]]);
  block('south-ground-west',[370,-133.619,420,-90],0,4.15,C.stone,[[1,5.8,false],[0,4,false]]);
  block('south-ground-east',[370,-133.619,420,-90],0,4.15,C.stone,[[1,5.8,false],[0,21,true]]);
  block('west-court-wing',[370,-153.416,404.9,-133.619],0,H.main,C.pale);
  block('upper-open-bridge',[404.9,-153.416,420,-133.619],H.bridgeBase,H.bridgeTop,C.pale);
  block('high-roof-frame',[404.9,-153.416,420,-133.619],H.frameBase,H.frameTop,C.pale);
  const boundary=(a,c,fn)=>{const dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz);b.local(a[0],0,a[1],Math.atan2(-dz,dx),()=>fn(len));};
  function window(x,y,w,h,detailed,recessed=false,inCavity=false){
   if(recessed){const old=b.e.add;b.e.add=function(k,...a){return old.call(this,'004-south-recess-'+k,...a);};try{b.local(0,0,-.52,0,()=>window(x,y,w,h,detailed,false,true));}finally{b.e.add=old;}
    const key='004-south-window-reveals-'+w+'-'+h,g=b.geo(key,()=>{const l=-w/2-.20,r=w/2+.20,lo=-h/2-.93,hi=h/2+.20,depth=.52,g=new G.Geometry();g.quad([l,lo,0],[l,lo,-depth],[l,hi,-depth],[l,hi,0]);g.quad([r,hi,0],[r,hi,-depth],[r,lo,-depth],[r,lo,0]);g.quad([l,hi,0],[l,hi,-depth],[r,hi,-depth],[r,hi,0]);g.quad([r,lo,0],[r,lo,-depth],[l,lo,-depth],[l,lo,0]);return g;});
    b.mesh(key,g,x,y,0,1,1,1,'#686d6b',24);return;
   }
   if(inCavity){for(const sx of[-1,1])b.box(x+sx*(w/2+.04),y,.075,.08,h+.16,.12,C.pale,29);for(const sy of[-1,1])b.box(x,y+sy*(h/2+.04),.075,w,.08,.12,C.pale,29);}
   else b.box(x,y,.075,w+.16,h+.16,.12,C.pale,29);
   b.box(x,y,.15,w,h,.055,C.glass,28);b.box(x,y,.193,.055,h,.045,C.joint,29);
   if(detailed){const gy=y-h/2-.46,step=w/7,rise=.77/4;b.box(x,gy,.07,w+.04,.81,.10,C.grid,24);
    for(const[name,z,bw,bh,depth,color]of[['body',.142,step-.034,rise-.027,.09,'#a9beb4'],['face',.193,step-.072,rise-.055,.016,'#c4d0c3']]){
     const key='004-glass-blocks-'+name+'-'+w,geometry=b.geo(key,()=>{const mesh=new G.Geometry(),box=G.box();for(let row=0;row<4;row++)for(let col=0;col<7;col++){const xx=-w/2+(col+.5)*step,yy=-.385+(row+.5)*rise;for(let i=0;i<box.v.length;i+=8)mesh.vertex([xx+box.v[i]*bw,yy+box.v[i+1]*bh,box.v[i+2]*depth],box.v.slice(i+3,i+6),box.v.slice(i+6,i+8));}return mesh;});
     b.mesh(key,geometry,x,gy,z,1,1,1,color,28);
    }
   }
  }
  const pg=F.polygons(f.geometry)[0];
  for(let ri=0;ri<pg.length;ri++){const ring=pg[ri],positive=F.area(ring)>0;for(let i=1;i<ring.length;i++){let a=ring[i-1],c=ring[i];if(positive===(ri===0))[a,c]=[c,a];const mid=[(a[0]+c[0])/2,(a[1]+c[1])/2],east=ri===0&&mid[0]>411,open=east&&mid[1]>-153.5&&mid[1]<-133.5;if(open||(ri>0&&mid[0]>400))continue;
   boundary(a,c,len=>{if(len<3)return;const south=ri===0&&mid[1]>-100&&len>20,detailed=(east||south)&&len>20,slender=ri>0||(ri===0&&mid[1]<-180&&len>20),n=Math.max(1,Math.round(len/(detailed?4.8:slender?3.1:4.2))),step=(len-1.7)/n,w=Math.min(detailed?2.65:slender?1.02:2.25,step-.65);
    for(let j=1;j<15;j++){if(south&&j*1.35<4.15){for(const[lo,hi]of[[0,4],[21,len]])b.box((lo+hi)/2,j*1.35,.018,hi-lo-.06,.022,.028,C.joint,24);}else if(south){let spans=[[.03,len-.03]];for(const q of southWindows.filter(q=>j*1.35+.011>q.lo&&j*1.35-.011<q.hi))spans=spans.flatMap(([a,c])=>q.r<=a||q.l>=c?[[a,c]]:[[a,Math.max(a,q.l)],[Math.min(c,q.r),c]].filter(([l,r])=>r-l>.001));for(const[a,c]of spans)b.box((a+c)/2,j*1.35,.018,c-a,.022,.028,C.joint,24);}else b.box(len/2,j*1.35,.018,len-.06,.022,.028,C.joint,24);}
    for(let k=1;k<len/1.8;k++){const base=south&&k*1.8>4&&k*1.8<21?4.15:.05;if(south){let spans=[[base,20.35]];for(const q of southWindows.filter(q=>k*1.8+.01>q.l&&k*1.8-.01<q.r))spans=spans.flatMap(([a,c])=>q.hi<=a||q.lo>=c?[[a,c]]:[[a,Math.max(a,q.lo)],[Math.min(c,q.hi),c]].filter(([l,r])=>r-l>.001));for(const[a,c]of spans)b.box(k*1.8,(a+c)/2,.018,.02,c-a,.028,C.joint,24);}else b.box(k*1.8,(base+20.35)/2,.018,.02,20.35-base,.028,C.joint,24);}
    for(let j=0;j<5;j++)for(let k=0;k<n;k++){const x=.85+(k+.5)*step;if(south&&j===0)continue;if(east&&detailed&&((mid[1]>-133.619&&(k===0||x>len-5.6))||(mid[1]<-153.416&&x<4.8)))continue;window(x,2.4+j*4.05,w,detailed?2.15:slender?2.9:2.45,detailed,south&&j>0);}
    if(east&&detailed&&b.lettering){if(mid[1]>-133.619){b.lettering('刘水楼',len-2.7,17.65,.24,4.0,.8,0,'#eeeeea');b.lettering('LIU SHUI BUILDING',len-2.7,16.76,.24,4.1,.35,0,'#eeeeea');}else{for(const[i,ch]of[...'环境科学与工程学院'].entries())b.lettering(ch,2.2,16.8-i*.63,.24,.45,.49,0,'#eeeeea');}}
    if(east&&detailed&&mid[1]>-133.619){const x=.85+step*.5;window(x,10.15,Math.min(3.4,step-.5),17.1,false);for(let j=1;j<5;j++)for(let q=0;q<4;q++)b.box(x,j*4.05+q*.14,.21,Math.min(3.4,step-.5),.06,.05,C.joint,29);}
   });
  }}
  boundary(southA,southB,()=>{
   const frame='#303b3b',pane='#506563';
   b.box(12.5,.10,-2.9,17,.20,5.8,'#b7b3a8',24);b.box(12.5,2.05,-.42,.66,3.9,.66,C.pale,24);b.box(12.5,3.99,-1.97,.66,.32,3.76,C.pale,24);b.box(12.5,3.99,-.28,17,.32,.48,C.stone,24);
   for(const x of[8.25,16.75])b.box(x,4.015,-1.965,.24,.27,3.45,C.pale,24);
   b.box(12.5,4.015,-3.58,17,.27,.24,C.pale,24);
   const edges=[4,5.7,7.4,9.1,10.8,12.5,14.2,15.9,18.3,21],z=-3.65;
   for(const x of edges)b.box(x,2.04,z,.075,3.78,.11,frame,29);for(const y of[.22,3.03,3.92])b.box(12.5,y,z,17,.075,.11,frame,29);
   for(let i=1;i<edges.length;i++){const lo=edges[i-1],hi=edges[i],w=hi-lo-.075,x=(lo+hi)/2;b.box(x,3.475,z,w,.815,.045,pane,28);
    if(lo===15.9){for(const cx of[16.5,17.7]){b.box(cx,1.62,z,1.115,2.735,.045,pane,28);for(const dx of[-.575,.575])b.box(cx+dx,1.62,z,.045,2.78,.095,frame,29);b.box(cx,.30,z,1.15,.16,.10,frame,29);const hx=cx+(cx<17?.39:-.39),metal='#aeb2ab';b.beam([hx,1.19,z+.13],[hx,1.81,z+.13],.018,metal,29);for(const y of[1.25,1.75]){b.beam([hx,y,z+.019],[hx,y,z+.13],.014,metal,29);b.box(hx,y,z+.023,.045,.045,.014,metal,29);}}}
    else{b.box(x,1.62,z,w,2.735,.045,pane,28);b.box(x,.62,z,w,.065,.10,frame,29);}
   }
  });
  const approach=southApproach(Y.CAMPUS?.features.find(q=>q.properties.id==='way/1111656405'));
  if(approach){add('004-south-forecourt',F.surface({type:'Polygon',coordinates:[approach.outline]},.12),'#9a9f96',15,id);const ramp=new G.Geometry();ramp.quad(...approach.walk.map((p,i)=>[p[0],i===0||i===3?.20:.12,p[1]]));add('004-south-entry-approach',ramp,'#cbc7b7',7,id);for(const[a,c]of approach.curbs)boundary(a,c,len=>b.box(len/2,.14,0,len,.12,.16,C.pale,24));}
  for(const[z,flip]of[[-153.416,false],[-133.619,true]]){const a=flip?[414.15,z]:[404.9,z],c=flip?[406.55,z]:[412.5,z];boundary(a,c,len=>{b.box(len/2,10.1,.025,len-.15,20.0,.08,C.pale,24);window(len/2,10.2,Math.min(2.0,len-.8),17.4,false);for(let j=1;j<5;j++)b.box(len/2,j*4.05,.205,Math.min(2,len-.8),.1,.045,C.joint,29);});}
  const outer=pg[0],ea=outer[15],ec=outer[16];
  for(const[name,base,top]of[['bridge',H.bridgeBase,H.bridgeTop],['frame',H.frameBase,H.frameTop]]){
   const seams=new G.Geometry(),thin=.025,seam=box=>{for(const p of pieces(f,box))for(let i=1;i<p.length-1;i++)seams.tri(...[p[0],p[i+1],p[i]].map(q=>[q[0],base-.012,q[1]]));};
   for(let z=-152.4;z<-133.619;z+=1.35)seam([404.9,z-thin/2,420,z+thin/2]);for(let x=406.25;x<420;x+=1.35)seam([x-thin/2,-153.416,x+thin/2,-133.619]);
   add('004-'+name+'-soffit-panel-joints',seams,C.joint,24,id);
   boundary(ea,ec,len=>{for(let z=-152.4;z<-133.619;z+=1.35){const t=(z-ea[1])/(ec[1]-ea[1]);if(t>0&&t<1)b.box(t*len,(base+top)/2,.015,thin,top-base-.025,.025,C.joint,24);}});
  }
  boundary(ea,ec,len=>{b.box(len/2,16.3,.06,len,.99,.075,C.rail,28);b.box(len/2,16.84,.09,len,.065,.065,C.pale,29);for(let i=0;i<=10;i++)b.box(i*len/10,16.3,.09,.055,1.05,.075,C.pale,29);});
  boundary(ea,ec,len=>{b.box(len/2,17.575,-1.35,len-.15,3.65,.09,C.glass,28);for(let i=0;i<=13;i++)b.box(i*len/13,17.575,-1.27,.07,3.65,.06,C.pale,29);b.box(len/2,17.575,-1.26,len,.075,.07,C.pale,29);});
  for(const[x,z]of[[402,-182],[405,-182],[408,-181],[401,-177],[404,-177],[407,-177],[401,-160],[398,-160],[405,-125],[402,-125],[399,-124],[410,-104],[406,-104],[402,-103]])if([[-.36,-.36],[.36,-.36],[.36,.36],[-.36,.36]].every(([dx,dz])=>F.inside([x+dx,z+dz],f.geometry))){b.cyl(x,20.5,z,.20,1.6,C.pale,24,1,12);b.cyl(x,22.05,z,.35,.15,C.pale,24,1,12);}
  for(const[x,z,w,d,h]of[[399,-102,1.0,1.5,2.0],[404,-102,1.0,1.5,2.0],[411,-117,1.0,1.5,1.7],[411,-111,1.0,1.5,1.7],[390,-180,3.2,2.2,.8],[389,-140,3,3,1.0]])if([[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2],[0,0]].every(([dx,dz])=>F.inside([x+dx,z+dz],f.geometry)))b.box(x,H.main+h/2,z,w,h,d,C.pale,24);
  return{strategy:'building004-v46',floors:5,sourceOutline:true,openEastCourt:true,heightFitted:true};
 }
 reg('Building004',{id:ID,render,pieces,local,world,heights:H,southCoord,southApproach,southWindows,cutSouthWindows});
}

/* --- 008 Lui Che Woo Building --- */
{
 const ID='relation/13259482',X=ctx([222.409,55.384],Math.atan2(3.609,66.384)),{O,R,world,local,pieces,vertex}=X;
 const C={brick:'#777c7a',stone:'#d7d8ce',glass:'#698a99',frame:'#424f53',roof:'#6b7474',wood:'#94745a'},H={floor:-3.8,brick:18,eave:22,ridge:24.4,platform:18.2};
 const ring=[[242.581,82.132],[254.947,81.488],[256.177,83.676],[261.131,81.166],[267.323,80.844],[268.091,95.645],[255.306,96.3],[253.94,93.869],[248.85,96.633],[243.35,96.922],[242.581,82.132]];
 const groundCut={id:ID,pickId:19,ring,floor:H.floor,geometry:{type:'Polygon',coordinates:[ring]}},westNorth=local(ring[0]),westSouth=local(ring[9]);
 const recessRing=[ring[0],ring[9],world(15,westSouth[1]),world(15,westNorth[1]),ring[0]];
 groundCut.excavationRing=[...ring.slice(0,10),world(15,westSouth[1]),world(15,westNorth[1]),ring[0]];
 function entranceApproach(road,crossing){
  if(!road||road.geometry.type!=='LineString'||road.geometry.coordinates.length<2||!crossing||crossing.geometry.type!=='LineString')return null;
  const line=road.geometry.coordinates,w=road.properties.width;if(!(w>0))return null;
  const centre=world(67.76,35.1),distance=p=>Math.hypot(p[0]-centre[0],p[1]-centre[1]);
  const i=distance(line[0])<distance(line.at(-1))?0:line.length-1,p=line[i],a=line[Math.max(0,i-1)],c=line[Math.min(line.length-1,i+1)],dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz);if(!len)return null;
  const edge=[[p[0]-dz/len*w/2,p[1]+dx/len*w/2],[p[0]+dz/len*w/2,p[1]-dx/len*w/2]],front=[world(67.76,35.1-w/2),world(67.76,35.1+w/2)];
  const ribbon=G.ribbon(line,w,.12).v,part=i===0?ribbon.slice(0,48):ribbon.slice(-48),far=i===0?[[part[8],part[10]],[part[16],part[18]]]:[[part[0],part[2]],[part[40],part[42]]];
  if(Math.hypot(front[0][0]-edge[0][0],front[0][1]-edge[0][1])>Math.hypot(front[0][0]-edge[1][0],front[0][1]-edge[1][1])){edge.reverse();far.reverse();}
  const crossLine=crossing.geometry.coordinates,j=Math.hypot(crossLine[0][0]-far[0][0],crossLine[0][1]-far[0][1])<Math.hypot(crossLine.at(-1)[0]-far[0][0],crossLine.at(-1)[1]-far[0][1])?0:crossLine.length-1;
  const q=crossLine[j],n=crossLine[j===0?1:j-1],tx=n[0]-q[0],tz=n[1]-q[1],tl=Math.hypot(tx,tz),half=crossing.properties.width/2;if(!tl||!(half>0))return null;
  const sides=[[q[0]-tz/tl*half,q[1]+tx/tl*half],[q[0]+tz/tl*half,q[1]-tx/tl*half]],near=sides.sort((a,b)=>distance(a)-distance(b))[0],cross2=(a,b)=>a[0]*b[1]-a[1]*b[0];
  for(let k=0;k<2;k++){const delta=[far[k][0]-edge[k][0],far[k][1]-edge[k][1]],den=cross2(delta,[tx,tz]);if(Math.abs(den)<1e-8)return null;const t=cross2([near[0]-edge[k][0],near[1]-edge[k][1]],[tx,tz])/den;far[k]=[edge[k][0]+delta[0]*t,edge[k][1]+delta[1]*t];}
  return{front,edge,far,outline:[front[0],front[1],edge[1],far[1],far[0],edge[0],front[0]]};
 }
 function tiledRoof(b,name,w,d){
  const prefix='008-tiles176-'+name+'-',rise=H.ridge-H.eave,specs=[['north',w,d/2,.36*w,0,-d/2,0],['south',w,d/2,.36*w,0,d/2,Math.PI],['west',d,.14*w,0,-w/2,0,Math.PI/2],['east',d,.14*w,0,w/2,0,-Math.PI/2]],area=poly=>Math.abs(F.area([...poly,poly[0]]));
  for(const[face,L,depth,topHalf,x,z,rot]of specs){
   const N=Math.ceil(L/.30),pitch=L/N,rows=Math.ceil(depth/.36),course=depth/rows,slope=rise/depth,polygon=[[-L/2,0],[L/2,0],[topHalf,depth],[-topHalf,depth]];
   function column(a,partial,start=0,end=rows,hipInterior=false,lod=0){const segments=lod===1?4:lod===2?2:8,g=new G.Geometry();
    for(let row=start;row<end;row++){const t0=row*course,t1=(row+1)*course,shape=u=>.012+.025*(1-Math.cos(2*Math.PI*u/pitch))/2;
     for(let k=0;k<segments;k++){const u0=k*pitch/segments,u1=(k+1)*pitch/segments;let p=partial?polygon.map(v=>v.slice()):[[a+u0,t0],[a+u1,t0],[a+u1,t1],[a+u0,t1]];
      if(partial)for(const[axis,value,greater]of[[0,a+u0,true],[0,a+u1,false],[1,t0,true],[1,t1,false]])if(p.length)p=clip(p,axis,value,greater);
      p=p.filter((v,i)=>Math.hypot(v[0]-p[(i+p.length-1)%p.length][0],v[1]-p[(i+p.length-1)%p.length][1])>1e-8);
      for(let again=true;again&&p.length>2;){again=false;for(let i=0;i<p.length;i++){const a=p[(i+p.length-1)%p.length],v=p[i],c=p[(i+1)%p.length];if(Math.abs((v[0]-a[0])*(c[1]-v[1])-(v[1]-a[1])*(c[0]-v[0]))<1e-10){p.splice(i,1);again=true;break;}}}
      if(p.length<3||area(p)<1e-11)continue;
      if(!partial&&hipInterior)p.push(p.shift());
      const high=v=>{const u=v[0]-a,f=(u-u0)/(u1-u0);return[u,H.eave+slope*v[1]+shape(u0)*(1-f)+shape(u1)*f+.010*(1-(v[1]-t0)/course),v[1]];},low=v=>[v[0]-a,H.eave+slope*v[1]-.003,v[1]];
      if(F.area([...p,p[0]])<0)p.reverse();
      const up=p.map(high),dn=p.map(low);
      for(let i=1;i<p.length-1;i++){g.tri(up[0],up[i+1],up[i]);g.tri(dn[0],dn[i],dn[i+1]);}
      for(let i=0;i<p.length;i++){const j=(i+1)%p.length,x=p[i][0]-a,xx=p[j][0]-a;if(Math.abs(x-xx)<1e-9&&((k>0&&Math.abs(x-u0)<1e-9)||(k<segments-1&&Math.abs(x-u1)<1e-9)))continue;g.quad(dn[i],up[i],up[j],dn[j]);}
     }
    }
    for(let i=0;i<g.v.length;i+=8){g.v[i+6]=g.v[i];g.v[i+7]=g.v[i+2];}if(!lod){g.qualityRole='roof';g.qualityMetric=pitch;g.qualityLods=[column(a,partial,start,end,hipInterior,1),column(a,partial,start,end,hipInterior,2)];}return g;
   }
   b.local(x,0,z,rot,()=>{const cuts=new G.Geometry();cuts.qualityRole='roof';cuts.qualityMetric=pitch;cuts.qualityLods=[new G.Geometry(),new G.Geometry()];let shared;
    for(let i=0;i<N;i++){const a=-L/2+i*pitch,full=a>=-topHalf-1e-9&&a+pitch<=topHalf+1e-9;
     if(full){shared=shared||b.geo(prefix+face+'-column',()=>column(a,false));b.mesh(prefix+face+'-column',shared,a,0,0,1,1,1,'#7c827f',25);}
     else{const topAtEdge=depth*Math.max(0,(L/2-Math.max(Math.abs(a),Math.abs(a+pitch)))/(L/2-topHalf)),whole=Math.min(rows,Math.max(0,Math.floor((topAtEdge+1e-9)/course)));let at=0,left=whole;
      if(whole){const key=prefix+face+'-courses-first',g=b.geo(key,()=>column(0,false,0,1));b.mesh(key,g,a,0,0,1,1,1,'#7c827f',25);at=1;left--;}
      for(let size=2**Math.floor(Math.log2(Math.max(1,whole)));size>=1;size/=2)if(left>=size){const key=prefix+face+'-courses-'+size,g=b.geo(key,()=>column(0,false,0,size,true));b.mesh(key,g,a,slope*at*course,at*course,1,1,1,'#7c827f',25);at+=size;left-=size;}
      const g=column(a,true,whole);for(let j=0;j<g.v.length;j+=8)cuts.v.push(g.v[j]+a,...g.v.slice(j+1,j+8));for(let l=0;l<2;l++)for(let j=0;j<g.qualityLods[l].v.length;j+=8){const v=g.qualityLods[l].v;cuts.qualityLods[l].v.push(v[j]+a,...v.slice(j+1,j+8));}
     }
    }
    b.mesh(prefix+face+'-hip-cuts',b.geo(prefix+face+'-hip-cuts',()=>cuts),0,0,0,1,1,1,'#7c827f',25);
   });
  }
  const lines=[[[-.36*w,H.ridge,0],[.36*w,H.ridge,0]]];for(const sx of[-1,1])for(const sz of[-1,1])lines.push([[sx*w/2,H.eave,sz*d/2],[sx*.36*w,H.ridge,0]]);
  lines.forEach(([a,c],i)=>{const dx=c[0]-a[0],dz=c[2]-a[2],length=Math.hypot(dx,dz),slope=(c[1]-a[1])/length,count=Math.ceil(length/.36),run=length/count,key=prefix+'cap-'+i,g=b.geo(key,()=>{const q=new G.Geometry();for(let k=0;k<8;k++){const x0=-.11+.22*k/8,x1=-.11+.22*(k+1)/8,up=x=>.045+.075*Math.sin(Math.PI*(x+.11)/.22),A=[x0,up(x0)+.008,0],B=[x1,up(x1)+.008,0],C=[x1,up(x1)+slope*run,run],D=[x0,up(x0)+slope*run,run],a0=[x0,-.01,0],b0=[x1,-.01,0],c0=[x1,slope*run-.01,run],d0=[x0,slope*run-.01,run];q.quad(A,D,C,B);q.quad(a0,b0,c0,d0);q.quad(a0,A,B,b0);q.quad(d0,c0,C,D);if(k===0)q.quad(a0,d0,D,A);if(k===7)q.quad(b0,B,C,c0);}for(let j=0;j<q.v.length;j+=8){q.v[j+6]=q.v[j];q.v[j+7]=q.v[j+2];}return q;});b.local(a[0],a[1],a[2],Math.atan2(dx,dz),()=>{for(let j=0;j<count;j++)b.mesh(key,g,0,slope*j*run,j*run,1,1,1,'#858a84',25);});});
 }
 const door304={x0:1.85,x1:3.45,height:2.50,bases:[9.4,13.8],depth:.30};
 function cut304(geometry){
  let triangles=[];for(let j=0;j<geometry.v.length;j+=24)triangles.push([0,8,16].map(i=>Array.from(geometry.v.slice(j+i,j+i+8))));
  const coord=(v,k)=>k===1?v[1]:local([v[0],v[2]])[k===0?0:1];
  const split=(poly,k,h,greater)=>{const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],c=poly[(i+1)%poly.length],av=coord(a,k),cv=coord(c,k),ai=greater?av>=h:av<=h,ci=greater?cv>=h:cv<=h;if(ai)out.push(a);if(ai!==ci){const t=(h-av)/(cv-av);out.push(a.map((x,j)=>x+(c[j]-x)*t));}}return out;};
  for(const y of door304.bases){const planes=[[0,7.79,true],[0,8.45,false],[1,y,true],[1,y+door304.height,false],[2,23+door304.x0,true],[2,23+door304.x1,false]],out=[];
   for(const triangle of triangles){if(planes.some(([k,h,g])=>triangle.every(v=>g?coord(v,k)<h:coord(v,k)>h))){out.push(triangle);continue;}let inside=triangle;for(const[k,h,g]of planes){if(inside.length<3)break;const outside=split(inside,k,h,!g);for(let n=1;n+1<outside.length;n++)out.push([outside[0],outside[n],outside[n+1]]);inside=split(inside,k,h,g);}}triangles=out;}
  const g=new G.Geometry();for(const t of triangles){const a=t[0],b=t[1],c=t[2],u=M.sub(b,a),v=M.sub(c,a);if(Math.hypot(...M.cross(u,v))<1e-9)continue;for(const p of t)g.vertex(p.slice(0,3),p.slice(3,6),p.slice(6,8));}return g;
 }
 function render(b,f,add){
  const id=f.properties.pickId;b.id=id;
  const frame=(u,v,r,fn)=>X.frame(b,u,v,r,fn);
  function block(name,box,base,top,color=C.brick){
   const{g,cap}=blockMesh(f,pieces,vertex,base,top,{box,cap:true,floor:H.floor,revBot:true});
   add('008-'+name,name==='west-core'?cut304(g):g,color,color===C.glass?28:color===C.brick?30:24,id);add('008-'+name+'-cap',cap,C.roof,22,id);
  }
  const win=(x,y,w,h,z=.05)=>{b.box(x,y,z,w+.12,h+.10,.09,C.frame,29);b.box(x,y,z+.065,w,h,.028,C.glass,28);if(w>1.2)b.box(x,y,z+.09,.055,h,.04,C.frame,29);b.box(x,y+h*.25,z+.09,w,.06,.04,C.frame,29);};
  const glass=(w,base,top,z=0)=>{b.box(w/2,(top+base)/2,z,w,top-base,.10,C.glass,28);for(let x=0;x<=w;x+=2.1)b.box(x,(top+base)/2,z+.08,.055,top-base,.08,C.frame,29);for(let y=base+.04;y<=top-.03;y+=2.2)b.box(w/2,y,z+.09,w,.06,.09,C.frame,29);};
  for(const[name,lo,hi]of[['north',-1,23],['south',47.2,71]]){block(name+'-brick',[-1,lo,68,hi],H.floor,H.brick);block(name+'-top',[-1,lo,68,hi],H.brick,H.eave,C.stone);}
  block('east-glass-upper',[19,23,68,47.2],3.55,H.platform,C.glass);block('east-glass-plinth',[19,23,68,47.2],H.floor,.585,C.glass);
  block('east-glass-back',[19,23,62.2,47.2],.585,3.55,C.glass);block('east-entry-north',[62.2,23,68,33.45],.585,3.55,C.glass);
  block('east-entry-south',[62.2,36.75,68,47.2],.585,3.55,C.glass);block('west-core',[7.8,23,15,47.2],H.floor,H.platform,C.glass);
  block('court-west-upper',[15,23,19,47.2],.6,H.platform,C.glass);block('court-west-north-support',[15,23,19,27.75],H.floor,.6,C.stone);
  block('court-west-south-support',[15,42.7,19,47.2],H.floor,.6,C.stone);block('court-central-support',[16,34,19,36.6],H.floor,.6,C.stone);
  block('west-brick-screen',[-1,28,7.8,42],H.floor,17.8);
  for(const[a,c]of[[23,28],[42,47.2]]){
   for(const y of[.6,5.0,9.4,13.8,18.2])block('west-gallery-'+a+'-'+y,[-1,a,7.8,c],y-.20,y,C.stone);
   frame(7.8,a,-Math.PI/2,()=>{
    if(a!==23){glass(c-a,H.floor,18.2);return;}
    const box=b.box,owned=Object.hasOwn(b,'box');
    b.box=function(x,y,z,w,h,d,...rest){let rects=[[x-w/2,y-h/2,x+w/2,y+h/2]];for(const base of door304.bases){const cut=[door304.x0,base-.01,door304.x1,base+door304.height],out=[];for(const r of rects){const l=Math.max(r[0],cut[0]),lo=Math.max(r[1],cut[1]),rr=Math.min(r[2],cut[2]),hi=Math.min(r[3],cut[3]);if(l>=rr||lo>=hi){out.push(r);continue;}if(r[0]<l)out.push([r[0],r[1],l,r[3]]);if(rr<r[2])out.push([rr,r[1],r[2],r[3]]);if(r[1]<lo)out.push([l,r[1],rr,lo]);if(hi<r[3])out.push([l,hi,rr,r[3]]);}rects=out;}if(rects.length===1&&rects[0][0]===x-w/2&&rects[0][1]===y-h/2&&rects[0][2]===x+w/2&&rects[0][3]===y+h/2)return box.call(this,x,y,z,w,h,d,...rest);for(const r of rects)box.call(this,(r[0]+r[2])/2,(r[1]+r[3])/2,z,r[2]-r[0],r[3]-r[1],d,...rest);};
    try{glass(c-a,H.floor,18.2);}finally{if(owned)b.box=box;else delete b.box;}
    const saved=b.e.add,addOwned=Object.hasOwn(b.e,'add');b.e.add=function(k,...args){return saved.call(this,'lui19-door304-'+k,...args);};
    try{for(const base of door304.bases){const l=door304.x0,r=door304.x1,h=door304.height,mid=(l+r)/2,z=-door304.depth;b.box(l-.025,base+h/2,-.32,.05,h,.66,C.frame,29);b.box(r+.025,base+h/2,-.32,.05,h,.66,C.frame,29);b.box(mid,base+h+.025,-.32,r-l+.10,.05,.66,C.frame,29);b.box(mid,base+h/2,-.65,r-l,h,.03,'#34434a',29);b.box(mid,base+.0225,-.32,r-l,.045,.66,C.stone,24);const transom=base+2.12;for(const x of[l+.035,mid,r-.035]){const top=x===mid?transom:base+h;b.box(x,(base+top)/2,z,.07,top-base,.09,C.frame,29);}for(const yy of[base+.045,transom,base+h-.035])b.box(mid,yy,z,r-l,.07,.09,C.frame,29);for(const x of[(l+mid)/2,(mid+r)/2])b.box(x,(base+.08+transom-.035)/2,z-.025,(r-l)/2-.07,transom-base-.115,.025,C.glass,28);b.box(mid,(transom+.035+base+h-.07)/2,z-.025,r-l-.07,h-(transom-base)-.105,.025,C.glass,28);}}finally{if(addOwned)b.e.add=saved;else delete b.e.add;}
   });
   frame(1.8,a,-Math.PI/2,()=>{const width=c-a;for(const y of[5,9.4,13.8,18.2]){b.box(width/2,y-.425,.035,width,.85,.20,C.stone,24);b.box(width/2,y-.035,.08,width,.07,.32,'#b6beb8',24);}for(const y of[.6,5,9.4,13.8]){const lo=.10,hi=width-.10,count=Math.ceil((hi-lo)/1.35),pitch=(hi-lo)/count;for(const h of[.27,.53,.79,1.05])b.beam([lo,y+h,0],[hi,y+h,0],h===1.05?.026:.018,C.frame,29);for(let i=0;i<=count;i++){const xx=lo+i*pitch;b.beam([xx,y,0],[xx,y+1.05,0],.023,C.frame,29);b.box(xx,y+.018,0,.13,.036,.13,C.frame,29);}}});
  }
  for(const[name,u,v,w,d]of[['north',33.24,11.50,67.5,24.2],['south',33.12,58.52,66.7,23.9]])frame(u,v,0,()=>{b.mesh('008-hip-'+name,b.geo('008-hip',()=>{const g=new G.Geometry(),a=[-.5,0,-.5],c=[.5,0,-.5],d=[.5,0,.5],e=[-.5,0,.5],l=[-.36,1,0],r=[.36,1,0];g.quad(l,r,c,a);g.tri(r,d,c);g.quad(r,l,e,d);g.tri(l,a,e);return g;}),0,H.eave,0,w,H.ridge-H.eave,d,C.roof,2);b.box(0,H.eave-.16,0,w,.32,d,C.stone,24);tiledRoof(b,name,w,d);});
  for(const vv of[28.9,35.0,41.1])frame(11.6,vv,0,()=>{for(const x of[-1.5,1.5])b.box(x,18.65,0,.16,.9,2.7,C.frame,29);b.box(0,20.1,0,4.2,2.1,2.7,'#a7b0b0',29);b.box(0,19.55,-1.38,3.8,.7,.12,C.frame,29);for(let j=0;j<5;j++)b.box(0,19.9+j*.22,1.38,3.8,.08,.08,'#6d8289',29);});
  frame(15.5,24.8,0,()=>{b.box(0,18.9,0,2.2,1.4,1.9,'#bdc4bf',29);b.box(2.1,18.55,0,2.0,.6,.9,'#b4bdbb',29);});
  frame(64.46,47.1,Math.PI/2,()=>{
   const x=12,base=.6,doorTop=3.55,doorLeft=10.4,doorRight=13.6;
   for(const[lo,hi]of[[0,doorLeft],[doorRight,24]])b.box((lo+hi)/2,(base+18.2)/2,0,hi-lo,18.2-base,.10,C.glass,28);
   b.box(x,(doorTop+18.2)/2,0,doorRight-doorLeft,18.2-doorTop,.10,C.glass,28);
   for(let xx=0;xx<=24;xx+=2.1){const low=xx>doorLeft&&xx<doorRight?doorTop:base;b.box(xx,(low+18.2)/2,.08,.055,18.2-low,.08,C.frame,29);}
   for(let y=base+.04;y<=18.17;y+=2.2){if(y<doorTop)for(const[lo,hi]of[[0,doorLeft],[doorRight,24]])b.box((lo+hi)/2,y,.09,hi-lo,.06,.09,C.frame,29);else b.box(12,y,.09,24,.06,.09,C.frame,29);}
   const canopyBack=.04,canopyFront=3.15,canopyDepth=canopyFront-canopyBack,steel='#737d79',seal='#3c4847';
   for(const zz of[canopyBack+.07,canopyFront-.07]){b.box(x,5.16,zz,8.8,.26,.14,steel,29);b.box(x,5.302,zz,8.8,.035,.22,steel,29);}
   for(const xx of[x-4.32,x+4.32]){b.box(xx,5.16,(canopyBack+canopyFront)/2,.16,.26,canopyDepth,steel,29);b.box(xx,5.302,(canopyBack+canopyFront)/2,.22,.035,canopyDepth,steel,29);}
   for(const xx of[x-2.2,x,x+2.2]){b.box(xx,5.18,(canopyBack+canopyFront)/2,.09,.20,canopyDepth-.14,steel,29);b.box(xx,5.30,(canopyBack+canopyFront)/2,.075,.05,canopyDepth-.14,steel,29);}
   b.box(x,5.27,(canopyBack+canopyFront)/2,8.6,.104,.07,steel,29);
   for(let i=0;i<4;i++)for(let j=0;j<2;j++){const cx=x-4.4+(i+.5)*2.2,cz=canopyBack+(j+.5)*canopyDepth/2;b.box(cx,5.332,cz,2.2-.024,.026,canopyDepth/2-.024,'#9cbbb7',28);}
   for(const xx of[x-2.2,x,x+2.2])b.box(xx,5.326,(canopyBack+canopyFront)/2,.018,.012,canopyDepth,seal,29);
   b.box(x,5.326,(canopyBack+canopyFront)/2,8.8,.012,.018,seal,29);
   for(const xx of[x-4.0,x+4.0]){b.box(xx,5.20,1.59,.14,.24,3.02,steel,29);b.box(xx,5.355,2.9,.32,.055,.34,steel,29);for(const side of[-1,1])b.box(xx+side*.06,5.43,2.9,.035,.14,.18,steel,29);b.beam([xx-.12,5.43,2.9],[xx+.12,5.43,2.9],.034,steel,29);const wallX=Math.round(xx/2.1)*2.1;b.beam([xx,5.43,2.9],[wallX,8.2,.16],.035,steel,29);b.box(wallX,8.2,.09,.23,.32,.10,steel,29);for(const side of[-1,1])b.box(wallX+side*.06,8.2,.17,.035,.19,.14,steel,29);b.beam([wallX-.12,8.2,.16],[wallX+.12,8.2,.16],.034,steel,29);}
   for(let j=0;j<5;j++)b.box(x,.08+j*.11,2.8-j*.4,7.8,.16,1.0,C.stone,10);
   const leafH=2.89,leafW=1.56,z=.14;
   for(const xx of[doorLeft,doorRight])b.box(xx,(base+doorTop)/2,z,.085,doorTop-base,.12,C.frame,29);b.box(x,doorTop,z,3.28,.10,.12,C.frame,29);
   for(const side of[1,-1]){const hinge=side===1?doorLeft:doorRight;b.local(hinge,base+.02,z,side*1.02,()=>{const cx=side*leafW/2;b.box(cx,leafH/2,0,leafW-.08,leafH-.09,.04,C.glass,28);for(const dx of[-leafW/2,leafW/2])b.box(cx+dx,leafH/2,.015,.045,leafH,.085,C.frame,29);for(const yy of[.04,leafH-.04])b.box(cx,yy,.015,leafW,.075,.085,C.frame,29);const hx=side*(leafW-.13);for(const face of[-1,1]){b.beam([hx,.18,face*.115],[hx,2.66,face*.115],.018,C.frame,29);for(const yy of[.3,2.54])b.beam([hx,yy,0],[hx,yy,face*.115],.014,C.frame,29);}});}
   for(const xx of[8.4,15.6]){b.cyl(xx,base,-.22,.17,4.7,C.frame,20,1,29);b.cyl(xx,base,-.22,.27,.22,C.frame,20,1,29);}
   b.box(x,.35,-.75,7.8,.5,3.9,C.stone,10);b.noPlant(x,.3,7.8,6.0);
  });
  const approach=entranceApproach(Y.CAMPUS?.features.find(q=>q.properties.id==='way/970687429'),Y.CAMPUS?.features.find(q=>q.properties.id==='way/970687428'));
  if(approach){add('008-entry-approach-bed',F.surface({type:'Polygon',coordinates:[approach.outline]},.124),'#a9aaa0',10,id);const poly=approach.outline.slice(0,-1).map(local),us=poly.map(p=>p[0]),vs=poly.map(p=>p[1]),tiles=new G.Geometry();for(let u=Math.floor(Math.min(...us)/.8)*.8;u<Math.max(...us);u+=.8)for(let v=Math.floor(Math.min(...vs)/.4)*.4;v<Math.max(...vs);v+=.4){let part=poly;for(const[axis,k,greater]of[[0,u+.003,true],[0,u+.797,false],[1,v+.003,true],[1,v+.397,false]])if(part.length)part=clip(part,axis,k,greater);if(part.length<3)continue;const ring=[...part,part[0]];for(const tri of F.capTriangles([ring]))tiles.tri(...tri.map(p=>{const q=world(...p);return[q[0],.127,q[1]];}));}add('008-entry-approach-slabs',tiles,'#ceccbd',10,id);const mid=approach.outline.slice(0,-1).reduce((a,p)=>[a[0]+p[0]/6,a[1]+p[1]/6],[0,0]);for(let i=0;i<2;i++)for(const[a,c]of[[approach.front[i],approach.edge[i]],[approach.edge[i],approach.far[i]]]){const dx=c[0]-a[0],dz=c[1]-a[1],length=Math.hypot(dx,dz),centre=[(a[0]+c[0])/2,(a[1]+c[1])/2];let nx=-dz/length,nz=dx/length;if(nx*(centre[0]-mid[0])+nz*(centre[1]-mid[1])<0){nx=-nx;nz=-nz;}b.local(centre[0]+nx*.07,0,centre[1]+nz*.07,Math.atan2(-dz,dx),()=>{const n=Math.ceil(length/1.0),pitch=length/n;for(let j=0;j<n;j++)b.box(-length/2+(j+.5)*pitch,.174,0,pitch-.005,.10,.14,C.stone,10);});}const xs=approach.outline.map(p=>p[0]),zs=approach.outline.map(p=>p[1]),lo=[Math.min(...xs),Math.min(...zs)],hi=[Math.max(...xs),Math.max(...zs)];b.noPlant((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,hi[0]-lo[0]+.3,hi[1]-lo[1]+.3);}
  frame(1.79,28,-Math.PI/2,()=>{for(let i=0;i<10;i++)win(.95+i*1.34,8.9,.42,15.6,.06);});
  for(const[u,v,len,r]of[[.02,0,22.6,-Math.PI/2],[66.47,23,23,Math.PI/2],[.43,47.2,22.6,-Math.PI/2],[65.83,69.8,22.6,Math.PI/2]])frame(u,v,r,()=>{win(len/2,8.4,2.15,15.2);for(const d of[-5.1,-3.4,3.4,5.1]){win(len/2+d,6.7,.67,11.2);win(len/2+d,15.3,.67,2.3);}for(let i=0;i<3;i++){win((i+.5)*len/3,20,Math.min(5.8,len/3-.85),3.2);if(i)b.box(i*len/3,20,-.04,.55,4,.32,C.stone,24);}});
  frame(.6,69.84,0,()=>{for(let i=0;i<12;i++){const x=2.7+i*5.4;win(x,2.0,3.25,3.1);win(x,8.8,3.25,9.7);win(x,15.55,3.25,2.8);win(x,20,4.4,3.25);b.box(x,8.5,.18,3.3,.90,.12,'#929c99',29);for(let k=0;k<7;k++)b.box(x,8.15+k*.115,.26,3.3,.045,.045,'#586663',29);if(i<11)b.box(x+2.7,20,-.08,.6,4,.42,C.stone,24);}if(b.lettering)b.lettering('吕志和楼  LUI CHE WOO BUILDING',32.3,17.6,.12,31.0,.84,0,'#dce0d8');});
  frame(66.1,0,Math.PI,()=>{for(let i=0;i<11;i++){const x=3.0+i*5.95;win(x,2.0,3.0,3.1);win(x,8.8,3.0,9.7);win(x,15.55,3.0,2.8);win(x,20,4.6,3.25);b.box(x,8.5,.15,3.05,.85,.12,'#929c99',29);}});
  for(let i=1;i<ring.length;i++){const a=ring[i-1],c=ring[i],dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),west=local(a)[0]<19&&local(c)[0]<19;b.local(a[0],0,a[1],Math.atan2(-dz,dx),()=>{for(let j=0;j<5;j++){const y=H.floor+j*4.4;if(west&&j===0)continue;b.box(len/2,y+.30,.04,len,.60,.16,C.stone,24);const n=Math.max(1,Math.floor(len/1.7));for(let k=0;k<n;k++)win((k+.5)*len/n,y+2.35,len/n-.11,3.25,.05);}b.box(len/2,18.0,.04,len,.4,.16,C.stone,24);});}
  add('008-court-grass-floor',F.surface(groundCut.geometry,H.floor),'#727e59',3,id);
  add('008-undercroft-floor',F.surface({type:'Polygon',coordinates:[recessRing]},H.floor),'#aaa99c',10,id);
  for(const[u,v,w,d]of[[24.0,35.3,5.8,5.2],[37.8,35.0,5.4,5.8]])frame(u,v,0,()=>{b.box(0,H.floor+.09,0,w,.18,d,C.wood,6);for(let x=-w/2+.2;x<w/2;x+=.24)b.box(x,H.floor+.19,0,.035,.025,d,'#78634e',6);});
  const path=new G.Geometry();for(let j=0;j<20;j++){const p=t=>[20.2+22*t,35.1+1.8*Math.sin(t*Math.PI*2)],a=p(j/20),c=p((j+1)/20),dx=c[0]-a[0],dz=c[1]-a[1],l=Math.hypot(dx,dz),n=[-dz/l*.45,dx/l*.45];path.quad(...[[a[0]+n[0],a[1]+n[1]],[c[0]+n[0],c[1]+n[1]],[c[0]-n[0],c[1]-n[1]],[a[0]-n[0],a[1]-n[1]]].map(p=>{const w=world(...p);return[w[0],H.floor+.025,w[1]];}));}
  add('008-court-curved-path',path,'#c1bfb0',10,id);
  return{strategy:'building008-v46',visibleBands:5,officialStoreysUnresolved:true,courtFloor:H.floor,groundCutRequired:true};
 }
 reg('Building008',{id:ID,render,world,local,pieces,heights:H,groundCut,entranceApproach,door304});
}

/* --- 010 --- */
{
 const ID='relation/14320161',X=ctx([2.391,-429.459],Math.atan2(5.452,38.389)),{O,R,world,local,pieces,vertex,boundary}=X;
 const C={brick:'#a4a7a0',roof:'#737b77',tile:'#89918a',wood:'#983f31',green:'#286a59',blue:'#376d86',gold:'#c7b26b',glass:'#586e6b',stone:'#b7b6a2'};
 const H={wall:3.15,roof:4.95,gate:5.75},gate={u:19.4,v:60.65,width:2.7,orientation:'south-inferred',confidence:'spatial-inference-not-survey'};
 function doorStone(){
  const g=new G.Geometry(),rings=[[0,.19,.205],[.025,.195,.21],[.075,.19,.205],[.09,.175,.19],[.18,.175,.19],[.205,.195,.21],[.24,.185,.20]];
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<4;i++){const p=(r,k)=>{const[y,x,z]=rings[r];return[[-x,-z],[x,-z],[x,z],[-x,z]][k%4];},a=p(j,i),b=p(j,i+1),c=p(j+1,i+1),d=p(j+1,i);g.quad([b[0],rings[j][0],b[1]],[a[0],rings[j][0],a[1]],[d[0],rings[j+1][0],d[1]],[c[0],rings[j+1][0],c[1]]);}
  g.quad([-.185,.24,.20],[.185,.24,.20],[.185,.24,-.20],[-.185,.24,-.20]);g.tri([-.17,.24,.211],[0,.105,.222],[.17,.24,.211]);
  g.tri([-.13,.235,.214],[0,.13,.229],[0,.23,.235]);g.tri([0,.23,.235],[0,.13,.229],[.13,.235,.214]);
  loft(g,0,-.035,[[.24,.095,.10],[.31,.12,.125],[.40,.135,.12],[.49,.17,.13,.015],[.55,.155,.115,.025],[.60,.105,.085,.01],[.66,.085,.07]],32);
  for(const side of[-1,1]){ell(g,side*.105,.33,-.045,.077,.095,.095);loft(g,side*.119,.086,[[.24,.035,.055,.014],[.28,.036,.045,.012],[.36,.033,.034],[.43,.041,.044,-.012],[.49,.055,.054,-.025],[.54,.040,.040,-.045]],32);ell(g,side*.119,.257,.128,.048,.029,.068);for(let t=-1;t<=1;t++)ell(g,side*.119+t*.025,.25,.177,.014,.019,.025);}
  const gauss=(x,y,cx,cy,rx,ry)=>Math.exp(-(((x-cx)/rx)**2+((y-cy)/ry)**2));
  surf(g,(u,v)=>{const x=.118*Math.cos(u)*Math.sin(v),y=.685+.113*Math.cos(v),front=Math.max(0,Math.sin(u));let z=.012+.105*Math.sin(u)*Math.sin(v);if(front>0){let d=.051*gauss(x,y,0,.663,.083,.034)+.065*gauss(x,y,0,.690,.033,.017)+.022*gauss(x,y,0,.717,.023,.036)-.052*gauss(x,y,0,.638+.014*(x/.08)**2,.077,.009);for(const side of[-1,1])d+=.021*gauss(x,y,side*.041,.662,.028,.019)-.026*gauss(x,y,side*.019,.684,.009,.006);for(const side of[-1,1])d+=.039*gauss(x,y,side*.059,.731-.16*Math.abs(x),.042,.013)-.035*gauss(x,y,side*.061,.704,.023,.009);z+=d*front*front;}return[x,y,z];},48,32);
  for(const side of[-1,1]){ell(g,side*.106,.725,-.005,.037,.043,.03,.12);for(let i=0;i<4;i++)ell(g,side*(.102-i*.006),.714-i*.032,-.045-i*.009,.043,.040,.043,.10);}
  for(let i=-2;i<=2;i++)ell(g,i*.038,.776-Math.abs(i)*.009,-.011,.027,.022,.069,.08);
  return g;
 }
 function forecourtLion(side=0,part='core'){
  const g=new G.Geometry(),ballSide=-side,gauss=(x,y,cx,cy,rx,ry)=>Math.exp(-(((x-cx)/rx)**2+((y-cy)/ry)**2));
  if(part==='mane'){surf(g,(u,v)=>{const r=Math.sin(v),rr=Math.hypot(Math.cos(u)*r,Math.cos(v)),theta=Math.atan2(Math.cos(v),Math.cos(u)*r),phase=Math.atan2(Math.sin(theta-3*Math.PI*(1-rr/.85)),Math.cos(theta-3*Math.PI*(1-rr/.85))),cut=Math.sin(u)>0?.018*Math.exp(-((phase*Math.max(rr,.16)/.22)**2))*Math.min(1,rr/.12)*Math.max(0,Math.min(1,(.96-rr)/.12)):0;return[.115*Math.cos(u)*r,.14*Math.cos(v),.085*Math.sin(u)*r-cut];},80,56);return g;}
  if(part==='base'){const tiers=[[0,1.08,1.18],[.07,1.08,1.18],[.12,1.0,1.10],[.19,.89,.97],[.24,.81,.89],[.34,.81,.89],[.39,.92,1.0],[.46,1.08,1.18],[.53,1.10,1.20],[.56,1.06,1.16]],ring=([y,w,d])=>[[-w/2,y,-d/2],[-w/2,y,d/2],[w/2,y,d/2],[w/2,y,-d/2]];for(let i=1;i<tiers.length;i++){const a=ring(tiers[i-1]),b=ring(tiers[i]);for(let j=0;j<4;j++)g.quad(a[j],a[(j+1)%4],b[(j+1)%4],b[j]);}g.quad(...ring(tiers.at(-1)));g.tri([-.53,.52,.606],[0,.12,.620],[.53,.52,.606]);tube(g,[[-.53,.52,.61],[0,.12,.625],[.53,.52,.61]],.017);if(side<0){for(let y=.22;y<.50;y+=.052){const half=(y-.12)/.40*.53-.035;for(let x=-half;x<half;x+=.068){const pts=[];for(let k=0;k<=20;k++){const a=k*2*Math.PI/20;pts.push([x+.029*Math.cos(a),y+.021*Math.sin(2*a),.626]);}tube(g,pts,.0035,6);}}}else for(const x of[-.28,0,.28]){const pts=[];for(let k=0;k<=40;k++){const t=k/40,a=t*Math.PI*3,r=.09*(1-t)+.009;pts.push([x+r*Math.cos(a),.405+r*Math.sin(a),.629]);}tube(g,pts,.009);}return g;}
  if(part==='legs'){for(const q of[-1,1]){const lifted=q===ballSide,base=lifted?.72:.57,x=q*.285;if(lifted)surf(g,(u,v)=>{const k=1+.04*Math.sin(8*u)*Math.sin(v);return[x+.16*Math.cos(u)*Math.sin(v)*k,.665+.105*Math.cos(v),.37+.15*Math.sin(u)*Math.sin(v)*k];},40,24);const rings=[];for(let j=0;j<=28;j++){const t=j/28,y=base+(1.32-base)*t;let r=.087+.055*t*t;if(!lifted&&y<1.09&&y>.69)r*=1-.11*Math.exp(-(((Math.sin((y-.69)/.088*Math.PI))/.18)**2));rings.push([y,r,r*.95,-.15*t*t]);}rings.push([1.40,.10,.095,-.17],[1.44,.06,.07,-.18]);loft(g,x,.29,rings,36);ell(g,x,base+.024,.36,.125,.064,.17,0,28,20);for(let j=-1;j<=2;j++)ell(g,x+(j-.5)*.053,base+.012,.49,.034,.038,.064,0,28,20);}return g;}
  loft(g,0,-.19,[[.80,.11,.12],[.88,.21,.22],[1.03,.33,.29],[1.19,.41,.35,.025],[1.32,.395,.35,.07],[1.43,.32,.29,.09],[1.54,.26,.24,.09],[1.64,.23,.20,.08]],48);
  for(const q of[-1,1])ell(g,q*.27,.77,-.19,.19,.23,.24,0,28,20);
  const collar=[];for(let i=0;i<=48;i++){const a=i*2*Math.PI/48;collar.push([.315*Math.cos(a),1.405,.035+.272*Math.sin(a)]);}tube(g,collar,.018);
  ell(g,0,1.25,.305,.10,.135,.043,0,28,20);tube(g,[[0,1.41,.307],[0,1.34,.335]],.022);
  const headStart=g.v.length,shape=(q,p)=>Math.sign(q)*Math.abs(q)**p,profile=[[1.415,.14],[1.455,.35],[1.49,.445],[1.52,.40],[1.56,.265],[1.59,.34],[1.62,.49],[1.665,.515],[1.70,.52],[1.75,.53],[1.83,.49],[1.93,.37],[2.025,.075]];
  function faceDepth(y){const found=profile.findIndex(p=>p[0]>=y),i=found<0?profile.length-2:Math.max(0,found-1),a=profile[i],c=profile[i+1],lo=profile[Math.max(0,i-1)],hi=profile[Math.min(profile.length-1,i+2)],h=c[0]-a[0],t=Math.max(0,Math.min(1,(y-a[0])/h)),m=(c[1]-lo[1])/(c[0]-lo[0])*h,n=(hi[1]-a[1])/(hi[0]-a[0])*h;return Math.max(Math.min(a[1],c[1]),Math.min(Math.max(a[1],c[1]),(2*t*t*t-3*t*t+1)*a[1]+(t*t*t-2*t*t+t)*m+(-2*t*t*t+3*t*t)*c[1]+(t*t*t-t*t)*n));}
  surf(g,(u,v)=>{const x=.395*shape(Math.cos(u)*Math.sin(v),.88),y=1.72+.305*shape(Math.cos(v),.88),front=Math.max(0,Math.sin(u)),middle=.075+.31*Math.sin(v);let z=.075+.31*Math.sin(u)*Math.sin(v);if(front>0){const lipRise=.045*(x/.32)**2*Math.exp(-(((y-1.56)/.10)**2));let d=(faceDepth(y-lipRise)-middle)*front;for(const q of[-1,1])d+=.055*gauss(x,y,q*.24,1.77,.095,.035)-.035*gauss(x,y,q*.25,1.722,.029,.016)-.041*gauss(x,y,q*.07,1.645,.028,.018);d+=(.010*Math.cos(x*31)+.004*Math.cos(x*67))*gauss(x,y,0,1.755,.34,.025);d+=(.009*Math.cos(x*39)+.003*Math.sin(x*73))*gauss(x,y,0,1.625,.27,.025);z+=d*front*front;}return[x,y,z];},96,96);
  const co=Math.cos(.20),si=Math.sin(.20);
  for(let i=headStart;i<g.v.length;i+=8){const y=g.v[i+1]-1.72,z=g.v[i+2]-.075,ny=g.v[i+4],nz=g.v[i+5];g.v[i+1]=1.76+y*co-z*si;g.v[i+2]=.075+y*si+z*co;g.v[i+4]=ny*co-nz*si;g.v[i+5]=ny*si+nz*co;}
  return g;
 }
 function entranceApproach(road){
  const best=scanRoad(road,local,world,null,[gate.u-1.75,gate.u+1.75],gate.v+.40,gate.v+.40+25,false);
  if(!best)return null;const poly=[[gate.u-1.75,gate.v+.40],[gate.u+1.75,gate.v+.40],[gate.u+1.75,best.p1],[gate.u-1.75,best.p0]];
  return{poly,outline:[...poly,poly[0]].map(p=>world(...p)),edge:[world(...best.a),world(...best.c)]};
 }
 function render(b,f,add){
  const id=f.properties.pickId;b.id=id;const approach=entranceApproach(Y.CAMPUS?.features.find(q=>q.properties.id==='way/595764208')),frame=(u,v,r,fn)=>X.frame(b,u,v,r,fn);
  const block=(name,box,base,top,color=C.brick)=>add('010-'+name,blockMesh(f,pieces,vertex,base,top,{box}).g,color,color===C.brick?30:24,id);
  block('north-main',[-1,-1,40,10.93],0,H.wall);block('west-body',[-1,10.93,8.69,51.87],0,H.wall);block('east-body',[29.51,10.93,40,51.87],0,H.wall);
  for(const[name,v0,v1]of[['middle',20.52,36.48],['south',51.70,61]]){
   if(name==='south')for(const[wing,u0,u1,cx]of[['west',-1,18.05,15.4],['east',20.75,40,23.4]]){const a=cx-1.25,c=cx+1.25;block(name+'-'+wing+'-back',[u0,v0,u1,60.1],0,H.wall);block(name+'-'+wing+'-left',[u0,60.1,a,v1],0,H.wall);block(name+'-'+wing+'-right',[c,60.1,u1,v1],0,H.wall);block(name+'-'+wing+'-sill',[a,60.1,c,v1],0,.87);block(name+'-'+wing+'-head',[a,60.1,c,v1],2.53,H.wall);}
   else{block(name+'-west',[-1,v0,18.05,v1],0,H.wall);block(name+'-east',[20.75,v0,40,v1],0,H.wall);}
   block(name+'-passage-lintel',[18.05,v0,20.75,v1],2.85,H.wall,C.wood);
  }
  for(const[u,v0,v1]of[[9.0,11.1,20.5],[29.1,11.1,20.5],[9.8,36.5,51.7],[29.2,36.5,51.7]])frame(u,v0,0,()=>{for(let v=0;v<=v1-v0;v+=3.0)b.cyl(0,.05,v,.11,2.8,C.wood,10,1,6);b.box(0,2.86,(v1-v0)/2,.48,.2,v1-v0,C.green,6);});
  function rolled(name,box,axis,base=3.15,rise=1.65){
   const cross=axis==='u'?1:0,mid=(box[cross]+box[cross+2])/2,half=(box[cross+2]-box[cross])/2,mesh=new G.Geometry(),ends=new G.Geometry(),tiles=new G.Geometry(),ridge=new G.Geometry();
   const height=p=>{const u=Math.max(0,1-Math.abs((p[cross]-mid)/half));return base+rise*Math.pow(u,1.35);};
   for(let j=0;j<24;j++){const region=box.slice();region[cross]=box[cross]+j*(half*2)/24;region[cross+2]=box[cross]+(j+1)*(half*2)/24;for(const p of pieces(f,region)){for(let i=1;i<p.length-1;i++)mesh.tri(...[p[0],p[i],p[i+1]].map(p=>vertex(p[0],height(p),p[1])));for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length];ends.quad(vertex(a[0],base,a[1]),vertex(c[0],base,c[1]),vertex(c[0],height(c),c[1]),vertex(a[0],height(a),a[1]));}}}
   add('010-'+name+'-rolled-roof',mesh,C.roof,25,id);add('010-'+name+'-roof-end',ends,C.brick,30,id);
   const along=1-cross;for(let s=box[along]+.2;s<box[along+2];s+=.34)for(let j=0;j<24;j++){const rr=box.slice();rr[along]=s-.026;rr[along+2]=s+.026;rr[cross]=box[cross]+j*half*2/24;rr[cross+2]=box[cross]+(j+1)*half*2/24;for(const p of pieces(f,rr))for(let i=1;i<p.length-1;i++)tiles.tri(...[p[0],p[i],p[i+1]].map(p=>vertex(p[0],height(p)+.045,p[1])));}
   add('010-'+name+'-tile-ribs',tiles,C.tile,25,id);
   const rb=box.slice();rb[cross]=mid-.11;rb[cross+2]=mid+.11;for(const p of pieces(f,rb))for(let i=1;i<p.length-1;i++)ridge.tri(...[p[0],p[i],p[i+1]].map(q=>vertex(q[0],base+rise+.075,q[1])));if(ridge.v.length)add('010-'+name+'-ridge-cap',ridge,C.tile,25,id);
  }
  rolled('north',[-.05,0,38.78,10.93],'u',3.17,1.75);rolled('middle-back',[-.05,20.52,38.82,28.4],'u');rolled('middle-front',[-.05,28.4,38.82,36.48],'u',3.17,1.45);rolled('south',[-.05,51.7,38.84,60.65],'u',3.17,1.42);
  rolled('north-west',[0,10.93,8.69,20.52],'v',3.0,1.3);rolled('north-east',[28.75,10.93,38.81,20.67],'v',3.0,1.4);rolled('south-west',[0,36.48,9.52,51.86],'v',3.0,1.4);rolled('south-east',[29.51,36.32,38.83,51.71],'v',3.0,1.4);
  const lattice=(x,y,w,h,z=.15)=>{b.box(x,y,z,w+.14,h+.14,.15,C.wood,6);b.box(x,y,z+.1,w,h,.04,C.glass,5);for(let i=0;i<=4;i++)b.box(x-w/2+w*i/4,y,z+.15,.04,h,.06,C.wood,6);for(let i=1;i<=4;i++)b.box(x,y-h/2+h*i/5,z+.15,w,.035,.06,C.wood,6);b.box(x,y-h/2-.14,z+.10,w+.17,.22,.13,C.wood,6);};
  function gateWindow(x,y,w,h,z){
   const left=x-w/2,bottom=y-h/2,top=y+h/2,step=w/4,glassBottom=bottom+.31,glassTop=top-.095,timber=C.wood,shade='#69392f';
   b.box(x,y,z,w+.17,h+.17,.17,shade,20);b.box(x,(glassBottom+glassTop)/2,z+.10,w-.09,glassTop-glassBottom,.025,C.glass,5);
   for(const xx of[left-.04,left+w+.04])b.box(xx,y,z+.16,.075,h+.12,.13,timber,20);for(const yy of[bottom-.035,top+.035])b.box(x,yy,z+.16,w+.15,.07,.13,timber,20);
   for(let i=0;i<4;i++){const cx=left+(i+.5)*step,a=cx-step/2+.023,c=cx+step/2-.023;for(const xx of[a,c])b.box(xx,y,z+.19,.043,h,.095,timber,20);b.box(cx,bottom+.15,z+.177,step-.064,.285,.07,timber,20);b.box(cx,bottom+.15,z+.218,step-.17,.17,.022,shade,20);for(const xx of[cx-(step-.17)/2,cx+(step-.17)/2])b.box(xx,bottom+.15,z+.241,.021,.18,.021,timber,20);for(const yy of[bottom+.06,bottom+.24])b.box(cx,yy,z+.241,step-.17,.021,.021,timber,20);for(const yy of[glassBottom,glassTop])b.box(cx,yy,z+.19,step-.04,.05,.10,timber,20);const lo=glassBottom+.16,hi=glassTop-.14,half=step*.245;for(const xx of[cx-half,cx+half])b.box(xx,(lo+hi)/2,z+.23,.027,hi-lo,.045,timber,20);for(const yy of[lo,hi])b.box(cx,yy,z+.23,half*2+.027,.027,.045,timber,20);const middle=(lo+hi)/2;for(const side of[-1,1]){const inner=cx+side*half,outer=cx+side*(step/2-.05);for(const yy of[middle-.047,middle+.047])b.box((inner+outer)/2,yy,z+.23,Math.abs(outer-inner),.024,.045,timber,20);}for(const yy of[glassBottom+.085,glassTop-.067]){b.box(cx,yy,z+.23,.08,.022,.045,timber,20);for(const xx of[cx-.025,cx+.025])b.box(xx,yy,z+.23,.020,.09,.045,timber,20);}}
   for(const cx of[x-w/4,x+w/4]){for(const xx of[cx-w/4+.012,cx+w/4-.012])b.box(xx,y,z+.253,.008,h+.015,.008,C.gold,9);for(const yy of[bottom-.008,top+.008])b.box(cx,yy,z+.253,w/2-.024,.008,.008,C.gold,9);}
   b.box(x,bottom-.13,z+.09,w+.25,.12,.29,timber,20);
  }
  const pg=F.polygons(f.geometry)[0];for(let ri=0;ri<pg.length;ri++){const ring=pg[ri],positive=F.area(ring)>0;for(let i=1;i<ring.length;i++){let a=ring[i-1],c=ring[i];if(positive===(ri===0))[a,c]=[c,a];const aa=local(a),cc=local(c),south=ri===0&&aa[1]>60&&cc[1]>60;boundary(b,a,c,len=>{const n=Math.max(1,Math.round(len/4.8));for(let k=0;k<n;k++){const x=(k+.5)*len/n,p=[aa[0]+(cc[0]-aa[0])*x/len,aa[1]+(cc[1]-aa[1])*x/len];if(south||(Math.abs(p[0]-19.4)<2.9&&ri>0))continue;lattice(x,1.7,Math.min(2.4,len/n-.8),1.5);}if(Math.abs(cc[0]-aa[0])>10&&(south||ri>0)){const gx=(19.4-aa[0])/(cc[0]-aa[0])*len;for(const[lo,hi]of[[0,gx-1.45],[gx+1.45,len]])if(hi>lo)b.box((lo+hi)/2,.40,.035,hi-lo,.10,.12,'#818a82',24);}else b.box(len/2,.40,.035,len,.10,.12,'#818a82',24);});}}
  frame(gate.u,gate.v,0,()=>{
   for(const x of[-1.63,1.63])b.box(x,1.68,.10,.40,3.36,.58,C.green,20);b.box(0,3.62,.1,4.05,.78,.65,C.blue,20);b.box(0,4.50,1.28,5.15,.22,.38,'#244b5c',20);b.box(0,4.635,1.43,5.40,.075,.22,C.wood,20);
   for(const x of[-1.63,1.63]){b.box(x,4.055,.31,.30,.12,.43,C.green,20);b.beam([x,4.04,.31],[x,4.44,1.26],.12,C.green,20);b.box(x,4.38,1.15,.37,.16,.55,C.green,20);}
   for(const x of[-1.0,-.34,.34,1.0])b.beam([x,4.0,.28],[x,4.40,1.27],.05,C.green,20);
   const ink='#193c4c',ochre='#baa36c',faded='#a0ada3',faceLine=(points,z,width,color)=>{for(let i=1;i<points.length;i++)b.beam([...points[i-1],z],[...points[i],z],width/2,color,9);};
   const insetFrame=(cx,cy,w,h,z,color)=>{const c=.035;faceLine([[-w/2+c,-h/2],[w/2-c,-h/2],[w/2,-h/2+c],[w/2,h/2-c],[w/2-c,h/2],[-w/2+c,h/2],[-w/2,h/2-c],[-w/2,-h/2+c],[-w/2+c,-h/2]].map(p=>[p[0]+cx,p[1]+cy]),z,.015,color);};
   for(let i=0;i<5;i++){const x=(i-2)*.675;b.box(x,3.63,.455,.59,.37,.065,i%2?C.green:'#25496c',20);b.box(x,3.63,.495,.43,.23,.015,ink,20);insetFrame(x,3.63,.44,.24,.509,ochre);}
   for(const y of[3.34,3.92]){b.box(0,y,.448,3.36,.16,.04,C.green,20);for(const x of[-1.10,0,1.10]){b.box(x,y,.479,.94,.133,.024,faded,20);for(const side of[-1,1])faceLine([[x+side*.49,y-.077],[x+side*.455,y-.035],[x+side*.478,y],[x+side*.455,y+.035],[x+side*.49,y+.077]],.50,.020,ochre);}for(const yy of[y-.085,y+.085])b.box(0,yy,.481,3.4,.016,.025,ochre,9);}
   for(let i=0;i<6;i++)b.box((i-2.5)*.675,3.63,.478,.073,.39,.042,ochre,20);
   for(const side of[-1,1]){const x=side*1.77;b.box(x,3.66,.44,.25,1.08,.18,ochre,20);for(const dx of[-.105,.105])b.box(x+dx,3.66,.542,.014,1.01,.024,C.gold,9);b.box(x,3.13,.46,.28,.07,.21,ochre,20);}
   const relief=(name,points,back,front,color)=>{const g=new G.Geometry(),cap=G.polygon(points,0);for(let i=0;i<cap.v.length;i+=24){const q=[];for(let j=0;j<3;j++){const k=i+j*8;q.push([cap.v[k],cap.v[k+2],front]);}g.tri(q[0],q[2],q[1]);g.tri([q[0][0],q[0][1],back],[q[1][0],q[1][1],back],[q[2][0],q[2][1],back]);}for(let i=0;i<points.length;i++){const a=points[i],c=points[(i+1)%points.length];g.quad([...a,back],[...c,back],[...c,front],[...a,front]);}b.mesh(name,b.geo(name,()=>g),0,0,0,1,1,1,color,20);};
   for(const side of[-1,1]){const points=[[1.03,3.23],[1.71,3.23],[1.71,3.055],[1.54,3.055],[1.48,3.09],[1.30,3.12],[1.18,3.10]].map(([x,y])=>[x*side,y]);relief('010-gate-shoulder-'+side,points,.16,.47,C.blue);faceLine([...points,points[0]],.49,.019,C.gold);}
   for(const x of[-1.02,-.34,.34,1.02]){const points=[[x-.13,3.23],[x+.13,3.23],[x+.095,3.14],[x,3.115],[x-.095,3.14]];relief('010-gate-pendant-'+x,points,.16,.45,C.blue);faceLine(points.slice(1).concat([points[0]]),.469,.019,C.gold);}
   for(const side of[-1,1]){const cx=side*1.07;b.box(cx,1.67,.015,.66,3.04,.16,C.wood,20);for(const[lo,hi]of[[.20,.53],[.68,.99],[1.22,3.00]]){b.box(cx,(lo+hi)/2,.103,.43,hi-lo,.02,'#80372d',20);for(const xx of[cx-.225,cx+.225])b.box(xx,(lo+hi)/2,.122,.024,hi-lo+.024,.022,C.gold,9);for(const yy of[lo,hi])b.box(cx,yy,.122,.474,.024,.022,C.gold,9);}}
   b.box(0,3.015,.015,1.48,.33,.16,C.wood,20);for(const xx of[-.75,.75])b.box(xx,1.50,.118,.026,2.70,.026,C.gold,9);b.box(0,2.86,.118,1.526,.026,.026,C.gold,9);
   for(const side of[-1,1])b.local(side*.74,.16,.025,-side*Math.PI/2,()=>{const direction=-side,w=.72,h=2.67,cx=direction*w/2;b.box(cx,h/2,0,w,h,.095,C.wood,20);const hx=direction*(w-.15),metal='#3c4b3e';b.box(hx,1.69,.063,.14,.18,.028,metal,9);b.sphere(hx,1.75,.095,.034,.034,.035,metal,9,0,true);b.mesh('010-door-ring',b.geo('010-door-ring',()=>G.torus(24,8)),hx,1.65,.108,.075,.095,.045,metal,9);});
   b.box(0,.075,.1,2.75,.15,.60,C.wood,20);if(!approach)b.box(0,.045,2.1,3.5,.09,4.7,'#b8b9ac',10);
   for(const x of[-4.0,4.0])gateWindow(x,1.7,2.4,1.55,-.11);
   b.box(2.26,2.20,.14,.65,.26,.1,'#99895f',9);if(b.lettering)b.lettering('教育基金会',2.26,2.20,.205,.56,.14,0,'#514b38');
   for(const x of[-.89,.89])b.mesh('010-small-door-lion',b.geo('010-small-door-lion',doorStone),x,.09,.65,1,1,1,C.stone,10);
   for(const side of[-1,1]){b.mesh('010-forecourt-lion-core',b.geo('010-forecourt-lion-core',()=>forecourtLion()),side*5.8,0,3.8,1,1,1,C.stone,10);for(const part of['base','legs']){const key='010-forecourt-lion-'+part+'-'+side;b.mesh(key,b.geo(key,()=>forecourtLion(side,part)),side*5.8,0,3.8,1,1,1,C.stone,10);}const co=Math.cos(.20),si=Math.sin(.20),tilt=new Float32Array([1,0,0,0,0,co,si,0,0,-si,co,0,0,1.76-1.72*co+.075*si,.075-1.72*si-.075*co,1]),root=M.multiply(M.transform(b.world([side*5.8,0,3.8]),[1,1,1],b.rotation),tilt),mesh=b.geo('010-forecourt-mane',()=>forecourtLion(0,'mane'));const lock=(x,y,z,angle,sx=1,sy=1)=>{b.e.add('010-forecourt-mane',mesh,M.multiply(root,M.transform([x,y,z],[sx,sy,1],angle)),C.stone,[10,id,b.anim,0]);};for(const q of[-1,1])for(let i=0;i<4;i++)lock(q*(.345-i*.018),1.90-i*.12,i<2?.14-i*.10:-.09-i*.012,q*.72);for(let i=-2;i<=2;i++)lock(i*.14,1.99-Math.abs(i)*.025,.12,i*.20,.85,.65);}
  });
  if(approach){add('010-approach-bed',F.surface({type:'Polygon',coordinates:[approach.outline]},.121),'#999d92',10,id);const poly=approach.poly,tiles=new G.Geometry(),border=new G.Geometry(),u0=poly[0][0],u1=poly[1][0],v0=poly[0][1],end=Math.max(poly[2][1],poly[3][1]);const patch=(mesh,lo,hi,start,end,y)=>{let p=poly;for(const[axis,k,greater]of[[0,lo,true],[0,hi,false],[1,start,true],[1,end,false]])if(p.length)p=clip(p,axis,k,greater);if(p.length<3)return;for(const tri of F.capTriangles([[...p,p[0]]]))mesh.tri(...tri.map(q=>vertex(q[0],y,q[1])));};for(let row=0,v=v0;v<end;row++,v+=.55)for(let u=u0+.16-(row%2)*.53;u<u1-.16;u+=1.06)patch(tiles,Math.max(u+.004,u0+.16),Math.min(u+1.056,u1-.16),v+.004,v+.546,.124);for(const[a,c]of[[u0,u0+.15],[u1-.15,u1]])for(let v=v0;v<end;v+=1.1)patch(border,a,c,v+.003,v+1.097,.124);add('010-approach-slabs',tiles,'#c1c0b2',10,id);add('010-approach-borders',border,'#aaaea1',10,id);const sides=new G.Geometry();for(const[a,c]of[[poly[0],poly[3]],[poly[2],poly[1]]])sides.quad(vertex(a[0],0,a[1]),vertex(c[0],0,c[1]),vertex(c[0],.121,c[1]),vertex(a[0],.121,a[1]));add('010-approach-sides',sides,'#999d92',10,id);const xs=approach.outline.map(p=>p[0]),zs=approach.outline.map(p=>p[1]);b.noPlant((Math.min(...xs)+Math.max(...xs))/2,(Math.min(...zs)+Math.max(...zs))/2,Math.max(...xs)-Math.min(...xs),Math.max(...zs)-Math.min(...zs));}
  const roof=new G.Geometry(),ribs=new G.Geometry(),roofY=(x,z)=>4.35+1.25*Math.pow(Math.max(0,1-Math.abs(z/2.0)),1.35)+.16*Math.pow(Math.abs(x/3.0),4);
  for(let i=0;i<24;i++)for(let j=0;j<12;j++){const x=-3+i*.25,xx=x+.25,z=-2+j/3,zz=z+1/3;roof.quad(vertex(gate.u+x,roofY(x,z),gate.v+z-.5),vertex(gate.u+x,roofY(x,zz),gate.v+zz-.5),vertex(gate.u+xx,roofY(xx,zz),gate.v+zz-.5),vertex(gate.u+xx,roofY(xx,z),gate.v+z-.5));}
  add('010-decorated-gate-rolled-roof',roof,C.roof,25,id);
  const soffit=new G.Geometry();for(let i=0;i<roof.v.length;i+=24){const p=[];for(let j=0;j<3;j++){const k=i+j*8;p.push([roof.v[k],roof.v[k+1]-.05,roof.v[k+2]]);}soffit.tri(p[0],p[2],p[1]);}add('010-gate-roof-boarding',soffit,C.wood,20,id);
  frame(gate.u,gate.v,0,()=>{for(let x=-2.7;x<=2.701;x+=.30)for(let j=0;j<24;j++){const z=-2+j/6,zz=Math.min(z+1/6,1.90);b.beam([x,roofY(x,z)-.11,z-.5],[x,roofY(x,zz)-.11,zz-.5],.055,C.wood,20);}});
  for(let x=-2.85;x<3;x+=.30)for(let j=0;j<24;j++){const z=-2+j/6,zz=z+1/6;ribs.quad(vertex(gate.u+x-.035,roofY(x,z)+.05,gate.v+z-.5),vertex(gate.u+x-.035,roofY(x,zz)+.05,gate.v+zz-.5),vertex(gate.u+x+.035,roofY(x,zz)+.05,gate.v+zz-.5),vertex(gate.u+x+.035,roofY(x,z)+.05,gate.v+z-.5));}
  for(let i=0;i<24;i++){const x=-3+i*.25,xx=x+.25;ribs.quad(vertex(gate.u+x,roofY(x,0)+.08,gate.v-.60),vertex(gate.u+x,roofY(x,0)+.08,gate.v-.40),vertex(gate.u+xx,roofY(xx,0)+.08,gate.v-.40),vertex(gate.u+xx,roofY(xx,0)+.08,gate.v-.60));}
  add('010-gate-tile-ribs',ribs,C.tile,25,id);
  frame(19.4,36.4,0,()=>{for(const x of[-1.48,1.48])b.box(x,1.45,.10,.28,2.9,.35,C.wood,6);b.box(0,2.72,.10,3.20,.30,.35,C.wood,6);});
  frame(19.4,10.94,0,()=>{b.box(0,1.28,.13,2.65,2.56,.15,C.wood,6);for(const x of[-.67,.67])lattice(x,1.67,1.15,1.38,.24);});
  const ground=(name,u0,u1,v0,v1,top,color)=>{const g=new G.Geometry(),a=vertex(u0,top,v0),c=vertex(u1,top,v0),d=vertex(u1,top,v1),e=vertex(u0,top,v1);g.quad(a,e,d,c);for(const[p,q]of[[a,c],[c,d],[d,e],[e,a]])g.quad([p[0],0,p[2]],[q[0],0,q[2]],q,p);add('010-'+name,g,color,10,id);};
  ground('court-axis-path',17.7,21.1,39.55,51.7,.04,'#b8b9ac');ground('gate-passage-path',18.1,20.7,51.7,60.65,.04,'#b8b9ac');
  ground('court-grass-west',10.0,17.65,39.55,51.5,.018,'#819879');ground('court-grass-east',21.15,29.0,39.55,51.5,.018,'#819879');
  for(let i=0;i<3;i++)ground('inner-stair-'+(i+1),17.15,21.65,39.1-i*.45,39.55-i*.45,.18+i*.14,'#a8ada4');
  ground('inner-platform',17.15,21.65,36.48,38.2,.46,'#a8ada4');ground('passage-landing',18.1,20.7,35.7,36.48,.46,'#a8ada4');
  {const g=new G.Geometry();g.quad(vertex(18.1,.04,32.7),vertex(18.1,.46,35.7),vertex(20.7,.46,35.7),vertex(20.7,.04,32.7));add('010-passage-level-transition',g,'#a8ada4',10,id);}
  ground('middle-passage-floor',18.1,20.7,20.52,32.7,.04,'#b8b9ac');
  const originalAdd=b.e.add;b.e.add=function(key,...args){return originalAdd.call(this,'010-vegetation-cypress-'+key,...args);};b.id=0;
  try{for(const[u,v,h]of[[13.0,43.1,8.8],[25.5,41.2,9.3]])frame(u,v,0,()=>{b.cyl(0,0,0,.26,h*.74,'#685d4a',10,.62,6);b.sphere(0,h*.66,0,1.8,h*.35,1.55,'#496b4c',33);b.sphere(.5,h*.85,.1,1.3,h*.18,1.1,'#54784f',33);});}finally{b.id=id;b.e.add=originalAdd;}
  return{strategy:'building010-v46',floors:1,sourceOutline:true,twoCourts:true,throughGate:true,gatePlacementInferred:true};
 }
 reg('Building010',{id:ID,render,world,local,pieces,heights:H,gate,entranceApproach,excludeGeneratedTree(point){const[u,v]=local(point);return u>8.69&&u<29.51&&v>36.48&&v<51.70;}});
}

/* --- 012 Remote Sensing Building --- */
{
 const ID='way/104345641',X=ctx([186.676,7.006],Math.atan2(3.597,66.615)),{world,local,pieces,vertex}=X,split=30.2;
 const H={wall:14.2,lowRoof:14.45,upperBase:14.2,eave:17.35,ridge:18.15},C={wall:'#b6b8ac',column:'#bfc1b5',panel:'#a5b4a4',glass:'#718c98',frame:'#d0d8d1',dark:'#39464a',roof:'#b9c1bb',stone:'#b7b9b1',ac:'#c6c6b8'};
 function entranceApproach(road){
  const u0=38.5-(16-.15)/2,u1=38.5+(16-.15)/2,start=15.051+1.95+.20,best=scanRoad(road,local,world,null,[u0,u1],start,start+15,false);
  return best?{front:[world(u0,start),world(u1,start)],roadEdge:[world(u0,best.p0),world(u1,best.p1)]}:null;
 }
 function render(b,f,add){
  const id=f.properties.pickId;b.id=id;const frame=(u,v,r,fn)=>X.frame(b,u,v,r,fn);
  function solid(name,box,base,top,color=C.wall){const{g,cap}=blockMesh(f,pieces,vertex,base,top,{box,cap:true});add('012-'+name,g,color,24,id);add('012-'+name+'-cap',cap,C.roof,22,id);}
  solid('upper-four-storey',[-1,-9,68,16],3.5,H.wall);solid('ground-back',[-1,-9,68,10.5],0,3.5);
  solid('entry-back-west',[-1,10.5,37.32,12],0,3.5);solid('entry-back-east',[39.98,10.5,68,12],0,3.5);solid('entry-back-head',[37.32,10.5,39.98,12],2.65,3.5);
  for(const[name,a,c]of[['west-end',-1,5.2],['between-entrances',12.8,30.5],['east-end',46.5,68]])solid(name,[a,12,c,16],0,3.5);
  solid('west-flat-roof',[-1,-9,split,16],H.wall,H.lowRoof);
  const window=(x,y,w=2.7,h=1.9,z=.11)=>{b.box(x,y,z,w+.13,h+.13,.13,C.frame,29);b.box(x,y,z+.10,w,h,.045,C.glass,28);b.box(x,y,z+.14,.065,h,.05,C.frame,29);b.box(x,y+h*.23,z+.14,w,.065,.05,C.frame,29);};
  frame(0,15.051,0,()=>{const n=16,step=66.62/n;for(let i=0;i<=n;i++){const x=i*step;b.box(x,!((x>5.2&&x<12.8)||(x>30.5&&x<46.5))?7.1:8.85,.10,.44,!((x>5.2&&x<12.8)||(x>30.5&&x<46.5))?14.2:10.7,.65,C.column,24);}b.box(33.31,13.75,.05,66.62,.90,.58,C.column,24);for(let i=0;i<n;i++){const x=(i+.5)*step;for(let j=0;j<4;j++){if(j===0&&((x>5.2&&x<12.8)||(x>30.5&&x<46.5)))continue;const y=1.7+j*3.45;b.box(x,y-1.05,-.02,step-.48,.80,.12,C.panel,24);window(x,y,step-1.0,1.92,.0);}}for(const[x,y]of[[18.7,5.0],[27.1,8.3],[35.4,11.7],[43.7,8.4],[52.0,5.0],[60.3,11.7],[56.2,8.5]]){b.box(x,y,.70,.72,.56,.50,C.ac,24);for(let q=0;q<4;q++)b.box(x,y-.18+q*.12,.97,.55,.025,.03,'#838c87',29);}});
  const pg=F.polygons(f.geometry)[0][0];for(let i=1;i<pg.length;i++){const a=pg[i-1],c=pg[i],aa=local(a),cc=local(c);if(aa[1]>14&&cc[1]>14)continue;if((aa[0]<1&&cc[0]<1)||(aa[0]>66&&cc[0]>66))continue;const dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz);b.local(a[0],0,a[1],Math.atan2(-dz,dx),()=>{const n=Math.max(1,Math.round(len/4.2));for(let k=0;k<n;k++)for(let j=0;j<4;j++)window((k+.5)*len/n,1.7+j*3.45,Math.min(2.8,len/n-.7),1.92);});}
  frame(66.77,15.02,Math.PI/2,()=>{for(let j=0;j<4;j++)window(7.1,1.7+j*3.45,.78,1.9,.20);for(let j=1;j<9;j++)b.box(7.1,j*1.55,.02,14.2,.026,.04,'#9da79e',24);b.box(7.7,7.1,.03,.4,14.2,.50,C.column,24);});
  frame(.03,.1,-Math.PI/2,()=>{for(let j=1;j<9;j++)b.box(7.2,j*1.55,.04,14.3,.026,.045,'#9da79e',24);});
  for(const[u,v,r,len]of[[split,15.10,0,66.85-split],[66.85,.10,Math.PI,66.85-split]])frame(u,v,r,()=>{b.box(len/2,15.73,.04,len,3.02,.07,C.glass,28);for(let x=0;x<=len;x+=1.45)b.box(x,15.73,.10,.055,3.05,.08,C.frame,29);b.box(len/2,16.62,.10,len,.055,.08,C.frame,29);});
  function endGlass(u,reverse){const g=new G.Geometry(),p=[[.08,H.upperBase],[15.1,H.upperBase],[15.1,H.eave],[7.6,H.ridge],[.08,H.eave]];for(let i=1;i<p.length-1;i++){const tri=[p[0],p[i],p[i+1]].map(p=>vertex(u,p[1],p[0]));g.tri(...(reverse?tri.reverse():tri));}add('012-upper-glazed-end-'+u,g,C.glass,28,id);frame(u,15.1,Math.PI/2,()=>{for(let x=.2;x<15;x+=1.4){const top=H.eave+.8*(1-Math.abs((15.1-x)-7.6)/7.52);b.box(x,(14.2+top)/2,.06,.055,top-14.2,.07,C.frame,29);}b.box(7.5,16.55,.06,15,.055,.07,C.frame,29);});}
  endGlass(66.88,false);endGlass(split,true);
  {const roof=new G.Geometry();for(const[v0,v1,y0,y1]of[[-.10,7.6,H.eave,H.ridge],[7.6,15.35,H.ridge,H.eave]])roof.quad(vertex(split-.1,y0,v0),vertex(split-.1,y1,v1),vertex(67.0,y1,v1),vertex(67.0,y0,v0));add('012-east-shallow-roof',roof,C.roof,22,id);}
  for(const[u,v,w,d]of[[8,6,1.8,1.4],[18,-3.2,1.3,1.0],[24,8,1.4,1.4]])frame(u,v,0,()=>b.box(0,14.73,0,w,.56,d,'#adb2a9',24));
  function legacyEntry(name,u,width,label){frame(u,15.051,0,()=>{b.box(0,3.42,1.10,width+1.1,.44,3.0,C.column,24);for(const x of[-width/2,width/2])b.box(x,1.6,-.25,.34,3.2,.42,C.column,24);if(label){const left=-width/2+.125,divider=3.4,right=width/2-.125;b.box((left+divider)/2,1.85,-2.82,divider-left,2.95,.08,C.glass,28);b.box((divider+right)/2,2.1625,-2.82,right-divider,2.325,.08,C.glass,28);b.box((divider+right)/2,.62,-2.83,right-divider,.76,.18,C.wall,24);b.box((divider+right)/2,1.0,-2.75,right-divider,.08,.20,C.stone,24);}else b.box(0,1.85,-2.82,width-.25,2.95,.08,C.glass,28);for(let x=-width/2+.2;x<width/2;x+=1.75){const side=label&&x>3.4;b.box(x,side?2.1625:1.85,-2.74,.065,side?2.325:2.95,.075,C.dark,29);}b.box(0,2.24,-2.74,width-.25,.065,.075,C.dark,29);const door=label?1.25:0.6;for(const x of[door-.85,door,door+.85])b.box(x,1.26,-2.66,.075,2.1,.08,C.dark,29);b.box(door,2.30,-2.66,1.8,.075,.08,C.dark,29);for(let k=0;k<3;k++)b.box(0,.08+.08*k,1.95-.40*k,width-.15,.16+.16*k,.40,C.stone,24);b.box(0,.24,-.975,width-.15,.48,3.85,C.stone,24);if(label&&b.lettering)b.lettering('遥 感 楼',0,3.43,2.64,4.8,.44,0,'#b4a56c');if(label){b.box(3.2,1.60,-2.80,.42,3.20,.35,C.column,24);b.box(3.2,1.85,-2.58,.48,2.05,.08,'#b7a577',24);for(let i=0;i<9;i++)b.cyl(-width/2+.8+i*(width-1.6)/8,3.15,1.65,.10,.08,'#c7c8b8',24,1,8);}});}
  function entry(name,u,width,label){
   if(!label){legacyEntry(name,u,width,label);return;}
   frame(u,15.051,0,()=>{const base=.48,head=2.47,top=3.18,z=-2.82,left=-1.03,right=1.33,edges=[-7.52,-5.80,-4.01,-2.23,left,right,2.51];
    b.box(0,3.42,1.10,width+1.1,.44,3.0,C.column,24);for(const x of[-width/2,width/2])b.box(x,1.6,-.25,.34,3.2,.42,C.column,24);
    for(let i=0;i<edges.length-1;i++){const a=edges[i],c=edges[i+1],cx=(a+c)/2,w=c-a-.065;b.box(cx,(head+top)/2,z,w,top-head-.065,.035,C.glass,28);if(i!==4)b.box(cx,(base+head)/2,z,w,head-base-.065,.035,C.glass,28);}
    for(const x of edges)b.box(x,(base+top)/2,z+.055,.065,top-base+.065,.08,C.dark,29);for(const y of[base,head,top])b.box((edges[0]+edges.at(-1))/2,y,z+.055,edges.at(-1)-edges[0],.065,.08,C.dark,29);
    for(const side of[-1,1]){const hinge=side<0?left:right,direction=-side,angle=-side*1.30,w=(right-left-.065)/2,h=head-base-.09;b.local(hinge,base+.025,z+.07,angle,()=>{const cx=direction*w/2;b.box(cx,h/2,0,w-.055,h-.085,.030,C.glass,28);for(const x of[0,direction*w])b.box(x,h/2,0,.050,h,.067,C.dark,29);for(const y of[.028,h-.028])b.box(cx,y,0,w,.056,.067,C.dark,29);});const metal='#b9c2bf',body=hinge+direction*.25;b.box(body,head+.035,z+.15,.28,.058,.085,metal,29);const tip=[hinge+direction*.36*Math.cos(angle),head-.075,z+.07-direction*.36*Math.sin(angle)],elbow=[hinge+direction*.43,head-.06,z-.13];b.beam([body,head-.02,z+.15],elbow,.013,metal,29);b.beam(elbow,tip,.013,metal,29);}
    const a=3.31,c=7.78,cx=(a+c)/2,vents=[a,a+.64,a+1.44,a+2.24,a+3.04,c-.64,c];
    b.box(cx,.73,z,c-a,.54,.16,C.wall,24);b.box(cx,1.0,z+.06,c-a,.07,.20,C.stone,24);b.box(cx,1.895,z,c-a,1.73,.035,C.glass,28);
    for(const x of[a,a+(c-a)/3,a+2*(c-a)/3,c])b.box(x,1.895,z+.055,.062,1.80,.08,C.dark,29);
    for(let i=0;i<vents.length-1;i++){const x=(vents[i]+vents[i+1])/2,w=vents[i+1]-vents[i];b.box(x,2.97,z+.005,w-.028,.40,.06,i===0||i===vents.length-2?C.frame:C.dark,29);b.box(x,2.97,z+.044,w*.56,.24,.025,'#243236',29);}
    for(const y of[2.76,3.18])b.box(cx,y,z+.055,c-a,.062,.08,C.dark,29);
    b.box(2.91,1.6,-2.80,.80,3.2,.35,C.column,24);b.box(2.91,1.85,-2.58,.53,2.05,.08,'#b7a577',24);
    for(let k=0;k<3;k++)b.box(0,.08+.08*k,1.95-.40*k,width-.15,.16+.16*k,.40,C.stone,24);
    b.box(0,.24,-.975,width-.15,.48,3.85,C.stone,24);b.box((left+right)/2,.24,-3.75,2.60,.48,1.70,C.stone,24);b.noPlant(0,-.65,width+1,5.65);
    if(b.lettering)b.lettering('遥 感 楼',0,3.43,2.64,4.8,.44,0,'#b4a56c');
    for(let i=0;i<9;i++)b.cyl(-width/2+.8+i*(width-1.6)/8,3.15,1.65,.10,.08,'#c7c8b8',24,1,24);
   });
  }
  entry('main',38.5,16,true);entry('west',9.0,7.6,false);
  const approach=entranceApproach(Y.CAMPUS?.features.find(q=>q.properties.id==='way/1154086721'));
  if(approach){const outline=[approach.front[0],approach.front[1],approach.roadEdge[1],approach.roadEdge[0]],g=new G.Geometry(),vs=outline.map((p,i)=>[p[0],i<2?.025:.12,p[1]]);g.quad(vs[0],vs[3],vs[2],vs[1]);add('012-main-entry-approach',g,'#858780',21,id);const xs=outline.map(p=>p[0]),zs=outline.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);b.noPlant((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0);}
  frame(0,15.40,0,()=>{for(const[x,y,w,h]of[[2.4,5.2,.30,7.0],[14.2,6.1,.25,6.2],[16.7,9.4,.22,4.0]])b.box(x,y,0,w,h,.035,'#5f725a',24);});
  return{strategy:'building012-v46',westFloors:4,eastFloors:5,sourceOutline:true,heightFitted:true,orientationConflictRecorded:true};
 }
 reg('Building012',{id:ID,render,world,local,pieces,heights:H,split,entranceApproach});
}

/* --- 013 Leo KoGuan Building --- */
{
 const ID='way/163926083',X=ctx([404.592,-342.086],Math.atan2(8.045,129.533)),{O,R,world,local,pieces,vertex}=X,length=129.7826;
 const C={wall:'#8e9080',joint:'#a4a593',frame:'#c4cdca',glass:'#526e67',louvre:'#929e94',roof:'#969990',plant:'#d1d6ca'},H={ground:4.2,wall:21.6,roof:21.8,plant:25},bays=[{name:'north',v0:24,v1:47},{name:'south',v0:116,v1:128}];
 function entranceApron(road){
  const best=scanRoad(road,local,world,null,[24,47],-3.6,8,true);
  return best?{back:[world(-3.6,24),world(-3.6,47)],roadEdge:[world(best.p0,24),world(best.p1,47)]}:null;
 }
 function render(b,f,add){
  const id=f.properties.pickId;b.id=id;const grp=(name,fn)=>group(b,'013',name,fn);
  const block=(name,box,base,top,color=C.wall)=>add('013-'+name,blockMesh(f,pieces,vertex,base,top,{box}).g,color,24,id);
  block('ground-core',[-100,-10,-3.6,35.5],0,H.ground);block('ground-core-after-entry',[-100,40.5,-3.6,150],0,H.ground);
  block('entry-back',[-100,35.5,-6.4,40.5],0,H.ground);block('entry-head',[-6.4,35.5,-3.6,40.5],3.5,H.ground);
  block('upper-core',[-100,-10,-3.6,150],H.ground,H.wall);
  for(const[a,c]of[[-10,24],[47,116],[128,150]]){block('upper-solid-'+a,[-3.6,a,1,c],H.ground,H.wall);block('ground-back-'+a,[-3.6,a,-2.3,c],0,H.ground);}
  block('thin-flat-roof',[-100,-10,1,150],H.wall,H.roof,C.roof);
  b.local(O[0],0,O[1],R,()=>{
   for(const[a,c]of[[.5,24],[47,116],[128,length-.2]]){
    const n=Math.max(1,Math.round((c-a)/4.5)),step=(c-a)/n;
    for(let i=0;i<n;i++){const v=a+(i+.5)*step,w=step-.72;
     if(![[19.5,24],[47,51.5],[110,116]].some(([lo,hi])=>v+w/2+.08>lo&&v-w/2-.08<hi))grp('east-windows',()=>{for(const y of[6.4,10.7,15,19.3]){b.box(.025,y,v,.075,3.05,w,C.glass,5);for(const vv of[v-w/2,v,v+w/2])b.box(.10,y,vv,.14,3.18,.09,C.frame,29);for(const yy of[y-1.54,y+1.54])b.box(.10,yy,v,.14,.09,w+.12,C.frame,29);b.box(.11,y-.42,v,.15,.065,w,C.frame,29);b.box(.12,y+.78,v+w*.30,.12,1.4,w*.17,C.joint,24);}});
     grp('ground-open-bays',()=>{b.box(-2.25,1.85,v,.08,3.45,w,C.glass,5);for(const vv of[v-w/2,v+w/2])b.box(-2.17,1.85,vv,.12,3.55,.10,C.frame,29);b.box(-.62,2.1,a+i*step,1.24,4.2,.65,C.wall,24);for(const yy of[.7,1.13])b.box(-.07,yy,v,.07,.055,w-.15,C.frame,29);for(let t=-w/2+.2;t<w/2;t+=.7)b.box(-.07,.89,v+t,.055,.45,.045,C.frame,29);});
    }
    grp('east-stone-joints',()=>{for(let y=.5;y<21.5;y+=.65)if(y>=4.2)b.box(.035,y,(a+c)/2,.04,.024,c-a,C.joint,24);});
   }
   for(const q of bays){const mid=(q.v0+q.v1)/2,w=q.v1-q.v0;
    grp(q.name+'-recess-glass',()=>{if(q.name==='north'){b.box(-3.53,12.55,mid,.07,17.9,w-.12,C.glass,5);for(const[a,c]of[[q.v0,35.5],[40.5,q.v1]])b.box(-3.53,1.8,(a+c)/2,.07,3.6,c-a-.12,C.glass,5);}else b.box(-3.53,10.8,mid,.07,21.4,w-.12,C.glass,5);for(let v=q.v0+.15;v<q.v1;v+=2.35){const door=q.name==='north'&&v>35.5&&v<40.5;b.box(-3.43,door?12.55:10.8,v,.11,door?17.9:21.45,.07,C.frame,29);}for(let y=4.2;y<21.6;y+=4.3)b.box(-3.40,y,mid,.13,.16,w-.16,C.frame,29);});
    grp(q.name+'-open-louvres',()=>{for(let y=.65;y<21.3;y+=.39){if(q.name==='north'&&y<3.6){for(const[a,c]of[[q.v0,35.5],[40.5,q.v1]])b.box(-.87,y,(a+c)/2,.52,.075,c-a-.10,C.louvre,29);}else b.box(-.87,y,mid,.52,.075,w-.10,C.louvre,29);}for(let v=q.v0+.3;v<q.v1;v+=3.1){const door=q.name==='north'&&v>35.5&&v<40.5;b.box(-1.02,door?12.45:10.9,v,.17,door?17.9:21.3,.07,C.frame,29);}});
   }
   grp('north-entry',()=>{for(const v of[35.55,40.45])b.box(-4.9,1.75,v,2.9,3.5,.10,C.wall,24);for(const v of[36.5,39.5])b.box(-4.45,1.55,v,.12,3.1,.09,C.frame,29);b.box(-4.45,3.1,38,.12,.10,3.1,C.frame,29);for(const[v,ang,sign]of[[36.5,-Math.PI/4,1],[39.5,Math.PI/4,-1]])b.local(-4.45,0,v,ang,()=>{b.box(0,1.52,sign*.55,.07,2.95,1.1,C.glass,5);for(const z of[0,sign*1.1])b.box(0,1.52,z,.11,3.02,.07,C.frame,29);for(const y of[.05,3.0])b.box(0,y,sign*.55,.11,.07,1.1,C.frame,29);});});
   grp('north-entry-floor',()=>{b.box(-5,.015,38,2.8,.03,5,C.joint,24);b.noPlant(-5,38,2.8,5);});
   grp('north-canopy',()=>{b.box(-.55,4.09,35.5,6.1,.42,23.7,C.plant,24);for(const v of[25,34.2,46])b.box(.65,1.94,v,1.22,3.88,.85,C.wall,24);});
   grp('north-high-pillars',()=>{for(const v of[29.2,41.8]){b.box(.20,12.57,v,1.18,16.54,1.25,C.plant,24);b.cyl(.20,20.84,v,.32,.66,C.plant,16,1,24);}});
   grp('south-small-canopy',()=>{b.box(-.25,4.1,122,4.9,.30,11.3,C.plant,24);for(const v of[117.2,126.8])b.box(.4,2,v,.45,4,.45,C.wall,24);});
   grp('north-roof-screen',()=>{b.box(-8.4,23.15,34,4.2,2.7,32,'#87a49b',5);for(const u of[-10.52,-6.28]){for(let v=18;v<=50;v+=2.1)b.box(u,23.15,v,.075,2.7,.085,C.frame,29);for(const y of[21.84,24.5])b.box(u,y,34,.10,.10,32.2,C.frame,29);}b.box(-8.4,24.55,34,4.35,.10,32.2,C.plant,24);});
   grp('north-roof-plant',()=>{for(const v of[14,54]){b.box(-9.1,23.35,v,6.4,3.10,5.8,C.plant,24);b.box(-9.1,24.96,v,6.6,.08,6,C.roof,24);}for(const v of[18,48]){b.box(-12.3,22.6,v,1.8,1.6,2.8,'#aebbb2',24);b.cyl(-12.3,23.4,v,.42,.8,C.frame,12,1,24);}for(const v of[23,30,37,44]){b.box(-14.7,22.35,v,1.7,1.1,2.1,C.plant,24);b.cyl(-14.7,22.9,v,.40,.5,C.frame,12,1,24);}});
   grp('south-roof-sparse',()=>{for(const[u,v]of[[-5.8,76],[-4.9,96]]){b.box(u,22.05,v,1,.5,1.2,C.plant,24);b.cyl(u,22.3,v,.18,.40,C.frame,10,1,24);}});
   grp('east-eave',()=>{b.box(.13,21.72,length/2,.6,.20,length+.25,C.frame,24);b.box(-.3,22.0,length/2,.18,.30,length,C.roof,24);});
   if(b.lettering)grp('name',()=>{b.local(.15,0,112.7,Math.PI/2,()=>{b.lettering('廖凯原楼',0,19.6,0,4.9,.75,0,'#d1d6cd');b.lettering('Leo KoGuan Building',0,18.75,0,4.8,.33,0,'#c9d1c9');});});
  });
  const apron=entranceApron(Y.CAMPUS?.features.find(q=>q.properties.id==='way/638620293'));
  if(apron){const outline=[apron.back[0],apron.back[1],apron.roadEdge[1],apron.roadEdge[0]],g=new G.Geometry();g.quad(...outline.map((p,i)=>[p[0],i<2?.03:.12,p[1]]));add('013-north-entry-apron',g,C.joint,24,id);const xs=outline.map(p=>p[0]),zs=outline.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);b.noPlant((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0);}
  const ring=F.polygons(f.geometry)[0][0],positive=F.area(ring)>0;
  for(let i=1;i<ring.length;i++){let a=ring[i-1],c=ring[i];if(positive)[a,c]=[c,a];const aa=local(a),cc=local(c);if(Math.abs(aa[0])<.02&&Math.abs(cc[0])<.02)continue;const dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz);if(len<.5)continue;b.local(a[0],0,a[1],Math.atan2(-dz,dx),()=>grp('other-facades',()=>{const n=Math.max(1,Math.round(len/4.4)),step=len/n;for(let k=0;k<n;k++){const x=(k+.5)*step,w=Math.max(.4,step-.75);for(const y of[1.95,6.4,10.7,15,19.3]){b.box(x,y,.025,w,3.05,.08,C.glass,5);for(const xx of[x-w/2,x,x+w/2])b.box(xx,y,.11,.075,3.17,.13,C.frame,29);for(const yy of[y-1.54,y+1.54])b.box(x,yy,.11,w+.12,.08,.13,C.frame,29);}}for(let y=4.4;y<21.5;y+=.65)b.box(len/2,y,.025,len,.024,.035,C.joint,24);b.box(len/2,21.72,.12,len+.15,.20,.45,C.frame,24);b.box(len/2,22,.01,len,.30,.18,C.roof,24);}));}
  return{strategy:'building013-v46',floors:5,sourceOutline:true,noInventedCourt:true,recesses:2,dimensionFitted:true};
 }
 reg('Building013',{id:ID,render,world,local,pieces,heights:H,bays,entranceApron});
}

/* --- 015 --- */
{
 const ID='way/226702307',X=ctx([-1.981,42.582],Math.atan2(3.831,60.474)),{O,R,world,local,pieces,vertex}=X;
 const C={brick:'#92958d',joint:'#acafa4',stone:'#b9bcb2',red:'#873e34',glass:'#658081',roof:'#777f79',tile:'#939a91',green:'#35665b',blue:'#496c75',gold:'#bdac76'};
 const H={wall:10.65,eave:11.30,ridge:15.50,top:16.4},W=60.60,D=19.21,mid=W/2;
 function gableRelief(){
  function path(start){const points=[start];return{points,line(p){points.push(p);return this;},curve(a,b,c){const p=points.at(-1);for(let i=1;i<=16;i++){const t=i/16,u=1-t;points.push([0,1].map(k=>u*u*u*p[k]+3*u*u*t*a[k]+3*u*t*t*b[k]+t*t*t*c[k]));}return this;}};}
  const half=path([0,15.24]).line([.92,14.80]).curve([.78,14.73],[.74,14.50],[.59,14.41]).curve([.88,14.44],[1.02,14.10],[.94,13.80]).curve([.88,13.49],[.54,13.35],[.24,13.28]).curve([.08,13.26],[.06,13.18],[0,13.13]).points;
  const outer=[...half,...half.slice(1,-1).reverse().map(([x,y])=>[-x,y]),half[0]];
  const curl=path([.54,14.30]).curve([.24,14.33],[.17,14.00],[.38,13.93]).curve([.56,13.85],[.67,14.10],[.51,14.18]).curve([.57,14.01],[.39,13.99],[.40,14.13]).curve([.40,14.22],[.47,14.27],[.54,14.30]).points;
  const holes=[curl,curl.map(([x,y])=>[-x,y])];
  function extrude(rings,back,front){const g=new G.Geometry();for(const t of F.capTriangles(rings)){g.tri(...[...t].reverse().map(([x,y])=>[x,y,front]));g.tri(...t.map(([x,y])=>[x,y,back]));}rings.forEach((ring,j)=>{let p=ring;if((F.area(p)>0)!==(j===0))p=[...p].reverse();for(let i=1;i<p.length;i++){const a=p[i-1],c=p[i];g.quad([a[0],a[1],back],[c[0],c[1],back],[c[0],c[1],front],[a[0],a[1],front]);}});return g;}
  const red=extrude([outer,...holes],.03,.16),gold=extrude([outer],-.02,.03),wing=path([.53,14.60]).curve([.76,14.58],[.85,14.73],[.98,14.76]).line([1.02,14.60]).curve([.90,14.57],[.90,14.40],[.91,14.28]).line([.65,14.35]).line([.53,14.60]).points;
  for(const side of[-1,1])gold.v.push(...extrude([wing.map(([x,y])=>[x*side,y])],-.02,.07).v);
  return{red,gold};
 }
 function render(b,f,add){
  const id=f.properties.pickId;b.id=id;const grp=(name,fn)=>group(b,'015',name,fn);
  const block=(name,box,base,top,color=C.brick)=>add('015-'+name,blockMesh(f,pieces,vertex,base,top,{box}).g,color,color===C.brick?30:24,id);
  block('body-west',[-1,-1,mid-1.5,21],0,H.wall);block('body-east',[mid+1.5,-1,62,21],0,H.wall);block('door-back-body',[mid-1.5,-1,mid+1.5,17.8],0,H.wall);block('door-lintel',[mid-1.5,17.8,mid+1.5,21],3.35,H.wall);
  const x0=-1.2,x1=61.8,g0=4,g1=56.6,z0=-1.2,z1=20.41,zm=9.605,zg=3.0,zgs=16.21,roofY=v=>{const t=1-Math.abs(v-zm)/(zm-z0);return 11.05+4.45*Math.pow(Math.max(0,t),1.4)+.25*Math.pow(1-t,10);};
  const polygons=[{name:'north-main',p:[[x0,z0],[x1,z0],[g1,zg],[g1,zm],[g0,zm],[g0,zg]],axis:1,y:p=>roofY(p[1])},{name:'south-main',p:[[g0,zm],[g1,zm],[g1,zgs],[x1,z1],[x0,z1],[g0,zgs]],axis:1,y:p=>roofY(p[1])},{name:'west-hip',p:[[x0,z0],[g0,zg],[g0,zgs],[x0,z1]],axis:0,y:p=>roofY(z0+(p[0]-x0)/(g0-x0)*(zg-z0))},{name:'east-hip',p:[[g1,zg],[x1,z0],[x1,z1],[g1,zgs]],axis:0,y:p=>roofY(z0+(x1-p[0])/(x1-g1)*(zg-z0))}];
  polygons.forEach(q=>{const mesh=new G.Geometry(),axis=q.axis,lo=Math.min(...q.p.map(p=>p[axis])),hi=Math.max(...q.p.map(p=>p[axis]));for(let j=0;j<30;j++){const p=clip(clip(q.p,axis,lo+(hi-lo)*j/30,true),axis,lo+(hi-lo)*(j+1)/30,false);for(let i=1;i<p.length-1;i++)mesh.tri(...[p[0],p[i],p[i+1]].map(p=>vertex(p[0],q.y(p),p[1])));}add('015-roof-'+q.name,mesh,C.roof,25,id);Y.RoofTiles.render(b,q,{origin:O,rotation:R,key:'015',color:C.tile,eaveHigh:q.name==='south-main'||q.name==='east-hip'});});
  const base=roofY(zg);for(const x of[g0,g1]){const g=new G.Geometry();for(let j=0;j<32;j++){const v=zg+(zgs-zg)*j/32,vv=zg+(zgs-zg)*(j+1)/32;g.quad(vertex(x,base,v),vertex(x,base,vv),vertex(x,roofY(vv),vv),vertex(x,roofY(v),v));}add('015-solid-gable-'+x,g,C.stone,24,id);}
  b.local(O[0],0,O[1],R,()=>{
   grp('gable-red-bargeboards',()=>{const board=new G.Geometry(),half=(zgs-zg)/2,back=-.015,front=.18;for(let j=0;j<32;j++){const a=-half+2*half*j/32,c=-half+2*half*(j+1)/32,ya=roofY(zm+a),yc=roofY(zm+c),A=[a,ya+.025],B=[a,ya-.62],C=[c,yc-.62],D=[c,yc+.025],at=(p,z)=>[...p,z];board.quad(at(A,front),at(B,front),at(C,front),at(D,front));board.quad(at(D,back),at(C,back),at(B,back),at(A,back));board.quad(at(A,back),at(A,front),at(D,front),at(D,back));board.quad(at(C,back),at(C,front),at(B,front),at(B,back));if(j===0)board.quad(at(A,back),at(B,back),at(B,front),at(A,front));if(j===31)board.quad(at(D,front),at(C,front),at(C,back),at(D,back));}const stud=new G.Geometry(),point=(a,p)=>[Math.cos(p)*Math.cos(a),Math.cos(p)*Math.sin(a),Math.sin(p)];for(let j=0;j<6;j++)for(let k=0;k<24;k++){const a=k*Math.PI/12,c=(k+1)*Math.PI/12,p=j*Math.PI/12,q=(j+1)*Math.PI/12,A=point(a,p),B=point(c,p),C=point(c,q),D=point(a,q);stud.tri(A,B,C,undefined,[A,B,C]);if(j<5)stud.tri(A,C,D,undefined,[A,C,D]);}for(const[x,face]of[[g0,-1],[g1,1]])b.local(x,0,zm,face*Math.PI/2,()=>{b.mesh('flat-board',board,0,0,0,1,1,1,C.red,20);for(const centre of[-5,-1.1,1.1,5]){const slope=(roofY(zm+centre+.001)-roofY(zm+centre-.001))/.002,len=Math.hypot(1,slope);for(const row of[-1,0,1])for(const col of row===0?[-1,0,1]:[-.5,.5]){const along=col*.17,inward=row*.147;b.mesh('gold-stud',stud,centre+(along+inward*slope)/len,roofY(zm+centre)-.30+(along*slope-inward)/len,.18,.045,.045,.05,C.gold,29);}}});grp('gable-scroll',()=>{const relief=gableRelief();for(const[x,face]of[[g0-.02,-1],[g1+.02,1]])b.local(x,0,zm,face*Math.PI/2,()=>{b.mesh('red-relief',relief.red,0,0,0,1,1,1,C.red,20);b.mesh('gold-backing',relief.gold,0,0,0,1,1,1,C.gold,20);b.beam([0,13.68,.16],[0,13.68,.29],.095,'#7d8279',24);b.sphere(0,13.68,.29,.095,.095,.032,'#8b9086',24,0,true);});});});
   grp('ridge',()=>{b.box(mid,15.55,zm,g1-g0+.25,.20,.34,C.tile,25);for(const x of[g0,g1]){b.box(x,15.86,zm,.25,.52,.30,C.tile,25);b.sphere(x,16.18,zm,.23,.20,.20,C.tile,25,0,true);}});
   grp('seven-ridge-beasts',()=>{for(const east of[false,true])for(const south of[false,true])for(let j=0;j<7;j++){const t=.13+j*.10,x=east?x1-(x1-g1)*t:x0+(g0-x0)*t,v=south?z1-(z1-zgs)*t:z0+(zg-z0)*t,y=roofY(v);b.sphere(x,y+.17,v,.13,.16,.12,C.roof,25,0,true);b.sphere(x,y+.35,v,.075,.08,.075,C.roof,25,0,true);}});
   const diamond=(x,y,z,w,h)=>{const g=new G.Geometry();g.quad([-w/2,0,0],[0,-h/2,0],[w/2,0,0],[0,h/2,0]);b.mesh('diamond-'+w+'x'+h,g,x,y,z,1,1,1,'#8d9d9e',24);};
   const window=(x,y,z,w,h)=>{b.box(x,y,z,w,h,.08,C.glass,5);for(const xx of[x-w/2,x,x+w/2])b.box(xx,y,z+.075,.07,h+.1,.12,C.red,20);for(const yy of[y-h/2,y+h/2,y+h*.21])b.box(x,yy,z+.075,w+.12,.065,.12,C.red,20);};
   for(const south of[true,false])b.local(south?0:W,0,south?D:0,south?0:Math.PI,()=>{
    grp('long-windows',()=>{for(const x of[3.6,8.5,13.4,18.3,23.2,37.4,42.3,47.2,52.1,57])for(const y of[2.05,5.65,9.0])window(x,y,.025,3.10,2.60);for(const x of[27.05,33.55])for(const y of[2.05,5.65,9.0])window(x,y,.025,1.05,1.35);if(!south)for(const y of[2.05,5.65,9])window(mid,y,.025,2.2,2.6);else window(mid,9,.025,2.5,2.6);});
    grp('waist-and-panels',()=>{if(south){for(const[a,c]of[[0,mid-1.5],[mid+1.5,W]])b.box((a+c)/2,.48,.025,c-a,.90,.10,C.stone,24);}else b.box(mid,.48,.025,W,.90,.10,C.stone,24);b.box(mid,3.68,.055,W,.24,.18,C.stone,24);for(const x of[3.6,8.5,13.4,18.3,23.2,37.4,42.3,47.2,52.1,57]){b.box(x,7.32,.065,3.40,.65,.16,C.stone,24);diamond(x,7.32,.17,.48,.38);for(const dx of[-1.08,1.08])diamond(x+dx,7.32,.17,.42,.32);}});
    grp('long-eave-paint',()=>{b.box(mid,10.65,.12,W+.8,.34,.55,C.red,20);b.box(mid,10.91,.30,W+1,.17,.70,C.green,20);for(let x=.4;x<W;x+=.45){b.box(x,11.08,.55,.14,.14,1.25,C.red,20);b.box(x,11.08,1.19,.15,.14,.10,C.gold,9);}for(let x=1.0;x<W;x+=1.60){b.box(x,10.38,.31,.32,.18,.55,C.green,20);b.box(x,10.55,.43,.70,.12,.60,C.blue,20);b.box(x,10.43,.75,.34,.045,.045,C.gold,9);}});
   });
   grp('south-three-bay-porch',()=>{b.box(mid,3.86,D+1.7,13.2,.28,3.85,C.stone,24);for(const x of[mid-6,mid-2,mid+2,mid+6])b.box(x,2.16,D+3.1,.38,3.12,.38,C.red,20);b.box(mid,.30,D+1.6175,13.2,.60,3.735,C.stone,24);});
   grp('south-front-stairs',()=>{for(let i=0;i<4;i++){const top=.15*(i+1),z=D+4.75-i*.36;b.box(mid,top/2,z,13.2,top,.37,C.stone,24);}});
   grp('terrace-balustrade',()=>{for(const x of[mid-6.3,mid-3.15,mid,mid+3.15,mid+6.3]){b.box(x,4.58,D+3.48,.22,1.16,.22,C.stone,24);b.box(x,5.19,D+3.48,.32,.12,.32,C.stone,24);}for(let j=0;j<4;j++){const x=mid-4.725+j*3.15;b.box(x,4.38,D+3.48,2.92,.63,.14,C.stone,24);b.box(x,4.98,D+3.48,3.15,.13,.18,C.stone,24);}for(const x of[mid-6.3,mid+6.3]){b.box(x,4.38,D+1.7,.14,.63,3.45,C.stone,24);b.box(x,4.98,D+1.7,.18,.13,3.55,C.stone,24);}});
   grp('south-door',()=>{b.box(mid,1.965,17.86,2.9,2.73,.09,C.glass,5);for(const x of[mid-1.48,mid,mid+1.48])b.box(x,1.965,17.95,.09,2.73,.12,C.red,20);b.box(mid,3.31,17.95,3.06,.10,.12,C.red,20);b.box(mid,.30,18.39,2.96,.60,1.14,C.stone,24);window(mid,5.58,D+.025,1.8,2.95);});
  });
  const ring=F.polygons(f.geometry)[0][0],positive=F.area(ring)>0;
  for(let i=1;i<ring.length;i++){let a=ring[i-1],c=ring[i];if(positive)[a,c]=[c,a];const aa=local(a),cc=local(c);if(Math.abs(aa[1]-cc[1])<1)continue;const dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz);b.local(a[0],0,a[1],Math.atan2(-dz,dx),()=>grp('end-facades',()=>{const n=Math.max(1,Math.round(len/4.7));for(let k=0;k<n;k++)for(const y of[2.05,5.65,9]){const x=(k+.5)*len/n;b.box(x,y,.04,2.35,2.6,.09,C.glass,5);for(const xx of[x-1.18,x,x+1.18])b.box(xx,y,.11,.07,2.7,.10,C.red,20);for(const yy of[y-1.3,y+1.3,y+.55])b.box(x,yy,.11,2.45,.07,.10,C.red,20);}b.box(len/2,3.68,.08,len,.24,.18,C.stone,24);b.box(len/2,10.65,.12,len,.34,.55,C.red,20);grp('short-end-dougong',()=>{b.box(len/2,10.92,.30,len+.15,.15,.70,C.green,20);for(let x=.8;x<len-.4;x+=1.6){b.box(x,10.55,.32,.32,.22,.55,C.green,20);b.box(x,10.73,.45,.59,.14,.72,C.green,20);b.box(x,10.85,.55,.78,.10,.82,C.blue,20);for(const side of[-1,1])b.beam([x+side*.13,10.47,.63],[x+side*.36,10.79,.84],.065,C.green,20);b.box(x,10.57,.62,.19,.035,.04,C.gold,9);b.box(x,10.76,.83,.48,.025,.035,C.gold,9);}});for(let x=.3;x<len;x+=.45)b.box(x,11.08,.5,.14,.14,1.2,C.red,20);}));}
  return{strategy:'building015-v46',floors:3,sourceOutline:true,xieshan:true,southThreeBays:true,auxiliaryDoorsUnplaced:true,dimensionFitted:true};
 }
 reg('Building015',{id:ID,render,world,local,pieces,heights:H,gableRelief});
}

/* --- 016 Daya Hall --- */
{
 const ID='way/226704221',X=ctx([-385.445,-110.479],Math.atan2(-.244,59.775)),{O,R,world,local,pieces,vertex}=X,W=59.776,D=23.828,mid=W/2;
 const C={wall:'#e0e1d5',stone:'#aeb7b1',red:'#77382f',frame:'#714132',glass:'#779291',roof:'#737d79',tile:'#96a19a',green:'#287368',blue:'#357292',gold:'#c3b773'},H={wall:8.70,eave:9.85,ridge:14.2,top:15.2},entrance={side:'north',inferred:true,u:mid,v:0};
 function ridgeEnd(){
  const outline=[[-.36,0]],curve=(a,b,c)=>{const p=outline.at(-1);for(let i=1;i<=16;i++){const t=i/16,u=1-t;outline.push([0,1].map(k=>u*u*u*p[k]+3*u*u*t*a[k]+3*u*t*t*b[k]+t*t*t*c[k]));}},line=p=>outline.push(p);
  line([.36,0]);line([.39,.13]);line([.31,.24]);curve([.31,.45],[.49,.67],[.48,.80]);curve([.49,1.01],[.20,1.01],[.17,.82]);curve([.12,.78],[.08,.78],[.02,.75]);line([-.10,.67]);line([-.11,.92]);line([-.31,.92]);line([-.31,.63]);curve([-.37,.52],[-.35,.37],[-.38,.28]);line([-.49,.24]);line([-.36,.15]);line([-.36,0]);
  const g=new G.Geometry(),back=-.20,front=.20;for(const t of F.capTriangles([outline])){g.tri(...[...t].reverse().map(([x,y])=>[x,y,front]));g.tri(...t.map(([x,y])=>[x,y,back]));}for(let i=1;i<outline.length;i++){const a=outline[i-1],b=outline[i];g.quad([a[0],a[1],back],[b[0],b[1],back],[b[0],b[1],front],[a[0],a[1],front]);}return g;
 }
 function windowLattice(){
  const g=new G.Geometry(),box=(x,y,w,h)=>{const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,z=.024;g.quad([l,b,z],[r,b,z],[r,t,z],[l,t,z]);g.quad([r,b,0],[l,b,0],[l,t,0],[r,t,0]);g.quad([l,b,0],[r,b,0],[r,b,z],[l,b,z]);g.quad([l,t,z],[r,t,z],[r,t,0],[l,t,0]);g.quad([l,b,0],[l,b,z],[l,t,z],[l,t,0]);g.quad([r,b,z],[r,b,0],[r,t,0],[r,t,z]);};
  for(const r of[.33,.20]){for(const y of[-r,r])box(0,y,2*r+.025,.025);for(const x of[-r,r])box(x,0,.025,2*r-.025);}
  for(const side of[-1,1]){for(const x of[-.16,.16])box(x,side*.415,.025,.17);for(const y of[-.12,.12])box(side*.415,y,.17,.025);}
  for(const[x,y]of[[0,.265],[0,-.265],[.265,0],[-.265,0]]){const n=16,outer=.065,inner=.042,z=.024;for(let j=0;j<n;j++){const a=j*2*Math.PI/n,b=(j+1)*2*Math.PI/n,p=(r,t,d)=>[x+r*Math.cos(t),y+r*Math.sin(t),d];g.quad(p(outer,a,z),p(outer,b,z),p(inner,b,z),p(inner,a,z));g.quad(p(inner,a,0),p(inner,b,0),p(outer,b,0),p(outer,a,0));g.quad(p(outer,a,0),p(outer,b,0),p(outer,b,z),p(outer,a,z));g.quad(p(inner,b,0),p(inner,a,0),p(inner,a,z),p(inner,b,z));}}
  return g;
 }
 function render(b,f,add){
  const id=f.properties.pickId;b.id=id;const grp=(name,fn)=>group(b,'016',name,fn);
  const block=(name,box,base,top,color=C.wall)=>add('016-'+name,blockMesh(f,pieces,vertex,base,top,{box}).g,color,24,id);
  block('body-west',[-1,-1,mid-1.7,25],0,H.wall);block('body-east',[mid+1.7,-1,61,25],0,H.wall);block('door-back-body',[mid-1.7,1.2,mid+1.7,25],0,H.wall);block('door-lintel',[mid-1.7,-1,mid+1.7,1.2],3.95,H.wall);
  const x0=-1.4,x1=W+1.4,z0=-1.4,z1=D+1.4,zm=D/2,g0=7,g1=W-7,roofY=v=>{const t=Math.max(0,1-Math.abs(v-zm)/(zm-z0));return 9.63+4.57*Math.pow(t,1.25)+.22*Math.pow(1-t,10);};
  const faces=[{name:'north',p:[[x0,z0],[x1,z0],[g1,zm],[g0,zm]],axis:1,y:p=>roofY(p[1])},{name:'south',p:[[g0,zm],[g1,zm],[x1,z1],[x0,z1]],axis:1,y:p=>roofY(p[1])},{name:'west',p:[[x0,z0],[g0,zm],[x0,z1]],axis:0,y:p=>roofY(z0+(p[0]-x0)/(g0-x0)*(zm-z0))},{name:'east',p:[[g1,zm],[x1,z0],[x1,z1]],axis:0,y:p=>roofY(z0+(x1-p[0])/(x1-g1)*(zm-z0))}];
  for(const q of faces){const mesh=new G.Geometry(),axis=q.axis,lo=Math.min(...q.p.map(p=>p[axis])),hi=Math.max(...q.p.map(p=>p[axis]));for(let j=0;j<32;j++){const p=clip(clip(q.p,axis,lo+(hi-lo)*j/32,true),axis,lo+(hi-lo)*(j+1)/32,false);for(let i=1;i<p.length-1;i++)mesh.tri(...[p[0],p[i],p[i+1]].map(p=>vertex(p[0],q.y(p),p[1])));}add('016-hip-roof-'+q.name,mesh,C.roof,25,id);Y.RoofTiles.render(b,q,{origin:O,rotation:R,key:'016',color:C.tile,eaveHigh:q.name==='south'||q.name==='east',offset:.1});}
  b.local(O[0],0,O[1],R,()=>{
   grp('ridge-and-end-ornaments',()=>{b.box(mid,14.27,zm,g1-g0+.3,.22,.38,C.tile,25);for(const[x,side]of[[g0,1],[g1,-1]])b.mesh('016-ridge-end',b.geo('016-ridge-end',ridgeEnd),x,14.27,zm,1,.93,1,C.tile,25,0,side<0?Math.PI:0);for(const east of[false,true])for(const south of[false,true])for(let j=0;j<24;j++){const t=j/24,tt=(j+1)/24,x=east?x1-(x1-g1)*t:x0+(g0-x0)*t,xx=east?x1-(x1-g1)*tt:x0+(g0-x0)*tt,v=south?z1-(z1-zm)*t:z0+(zm-z0)*t,vv=south?z1-(z1-zm)*tt:z0+(zm-z0)*tt;b.beam([x,roofY(v)+.06,v],[xx,roofY(vv)+.06,vv],.13,C.tile,25);}});
   function lattice(x,y,z,w,h,detailed=false){
    if(detailed){const count=w<2.5?2:w>3.2?4:3,span=w/count,top=y+h/2,transom=top-.78;b.box(x,y,z,w,h,.07,C.glass,5);for(let i=0;i<=count;i++)b.box(x-w/2+i*span,y,z+.07,.065,h+.08,.11,C.frame,20);for(const yy of[y-h/2,y+.10,transom,top])b.box(x,yy,z+.07,w+.10,.065,.11,C.frame,20);for(let i=0;i<count;i++)b.mesh('016-window-transom-grid',b.geo('016-window-transom-grid',windowLattice),x-w/2+(i+.5)*span,(transom+top)/2,z+.095,span-.065,.715,1,C.frame,20);return;}
    b.box(x,y,z,w,h,.07,C.glass,5);for(const xx of[x-w/2,x,x+w/2])b.box(xx,y,z+.07,.065,h+.08,.11,C.frame,20);for(const yy of[y-h/2,y+.10,y+h/2-.65,y+h/2])b.box(x,yy,z+.07,w+.10,.065,.11,C.frame,20);for(let xx=x-w/2+.12;xx<x+w/2;xx+=.28){b.box(xx,y+h/2-.32,z+.09,.035,.59,.06,C.frame,20);for(const yy of[y+h/2-.49,y+h/2-.18])b.box(xx+.09,yy,z+.09,.19,.025,.06,C.frame,20);}
   }
   const breaks=[.35,8.55,16.75,24.95,34.83,43.03,51.23,W-.35];
   for(const north of[true,false])b.local(north?W:0,0,north?0:D,north?Math.PI:0,()=>{
    grp((north?'north':'south')+'-two-storey-windows',()=>{for(let i=1;i<breaks.length;i++){const a=breaks[i-1],c=breaks[i],span=c-a;if(i===4){for(const y of[2.40,6.52]){for(const x of[a+1.65,c-1.65])lattice(x,y,.02,2.35,3.03,north);if(!north||y>3)lattice((a+c)/2,y,.02,3.35,3.03,north);}}else for(const x of[a+span*.265,a+span*.735])for(const y of[2.40,6.52])lattice(x,y,.02,span*.36,3.03,north);}});
    grp((north?'north':'south')+'-continuous-red-columns',()=>{for(const x of breaks)b.cyl(x,.70,.18,.30,8.57,C.red,20,1,20);});
    grp('white-waist-plinth',()=>{b.box(mid,4.48,.065,W,.94,.17,C.wall,24);for(const y of[4.0,4.96])b.box(mid,y,.13,W,.09,.22,'#c8d2c9',24);if(north){for(const[a,c]of[[0,mid-1.7],[mid+1.7,W]])b.box((a+c)/2,.36,.035,c-a,.72,.11,C.stone,24);}else b.box(mid,.36,.035,W,.72,.11,C.stone,24);});
    grp('painted-eave',()=>{b.box(mid,8.59,.2,W+.6,1.00,.7,C.green,20);b.box(mid,9.26,.28,W+.9,.24,.9,C.red,20);for(let i=1;i<breaks.length;i++){const a=breaks[i-1],c=breaks[i],x=(a+c)/2,w=c-a-.55;for(const cy of[8.34,8.84]){b.box(x,cy,.58,w,.40,.08,C.blue,20);for(const yy of[cy-.20,cy+.20])b.box(x,yy,.64,w,.038,.055,C.gold,9);b.box(x,cy,.65,w*.56,.19,.06,'#c9d6be',24);for(const side of[-1,1]){const sx=x+side*w*.36;b.box(sx,cy,.65,.60,.28,.055,C.green,20);for(const yy of[cy-.115,cy+.115])b.box(sx,yy,.69,.47,.03,.045,C.gold,9);for(const xx of[sx-.235,sx+.235])b.box(xx,cy,.69,.03,.23,.045,C.gold,9);b.box(sx,cy,.70,.18,.10,.045,C.gold,9);}}}for(const x of breaks){b.box(x,9.05,.48,.61,.32,.64,C.green,20);b.box(x,9.30,.57,.92,.18,.85,C.blue,20);b.box(x,9.04,.81,.27,.18,.05,C.gold,9);}for(let x=.2;x<W;x+=.40){b.box(x,9.57,.67,.15,.15,1.37,C.red,20);b.box(x,9.57,1.37,.16,.14,.09,C.gold,9);}});
   });
   b.local(W,0,0,Math.PI,()=>{
    grp('north-daya-door',()=>{const plane=-1.04,paint=20;const pane=(left,right,bottom,top)=>{b.box((left+right)/2,(bottom+top)/2,plane-.025,right-left,top-bottom,.035,C.glass,5);for(const slope of[-.58,.58]){const h=top-bottom,lo=Math.min(left,left-slope*h),hi=Math.max(right,right-slope*h);for(let x=Math.ceil(lo/.23)*.23;x<hi;x+=.23){const ya=(left-x)/slope,yb=(right-x)/slope,low=Math.max(0,Math.min(ya,yb)),high=Math.min(h,Math.max(ya,yb));if(high-low>.018)b.beam([x+slope*low,bottom+low,plane+.012],[x+slope*high,bottom+high,plane+.012],.011,C.frame,37);}}};
     for(const[left,right]of[[mid-1.60,mid-.99],[mid-.98,mid-.01],[mid+.01,mid+.98],[mid+.99,mid+1.60]]){const x=(left+right)/2,w=right-left;for(const edge of[left+.045,right-.045])b.box(edge,1.94,plane+.04,.09,2.32,.13,C.red,paint);b.box(x,1.12,plane+.015,w-.09,.68,.10,C.red,paint);b.box(x,1.13,plane+.07,w-.25,.43,.025,C.frame,paint);for(const[y,h]of[[.825,.09],[1.50,.12],[3.025,.15]])b.box(x,y,plane+.04,w,h,.13,C.red,paint);pane(left+.09,right-.09,1.56,2.95);pane(left+.055,right-.055,3.19,3.79);}
     for(const x of[mid-1.65,mid+1.65])b.box(x,2.33,plane+.04,.10,3.13,.16,C.red,paint);for(const y of[3.13,3.86])b.box(mid,y,plane+.04,3.38,.12,.16,C.red,paint);for(const x of[mid-.99,mid,mid+.99])b.box(x,3.49,plane+.04,.08,.65,.13,C.red,paint);
     for(const x of[mid-.12,mid+.12]){b.box(x,1.66,plane+.17,.035,.38,.055,'#b7afa0',29);for(const y of[1.50,1.82])b.box(x,y,plane+.11,.035,.035,.12,'#b7afa0',29);}
     b.box(mid,.375,-.91,3.38,.75,.58,C.stone,24);
    });
    grp('daya-signs',()=>{b.box(mid,4.49,.19,2.70,.64,.10,'#252e2b',6);if(b.lettering)b.lettering('堂雅大',mid,4.49,.25,2.42,.45,0,C.gold);for(const x of[mid-1.94,mid+1.94]){b.box(x,2.41,.15,.35,3.0,.08,'#252e2b',6);for(let y=1.2;y<3.8;y+=.27)b.box(x,y,.20,.105,.055,.025,C.gold,9);}});
    grp('small-stairs',()=>{for(let i=0;i<5;i++){const z=2.0-i*.38,top=.15*(i+1);b.box(mid,top/2,z,3.55,top,.39,C.stone,24);}b.box(mid,.375,-.1675,3.55,.75,.905,C.stone,24);for(const side of[-1,1]){const x=mid+side*1.91;for(const[z,y]of[[.1,.75],[2.12,.15]])b.cyl(x,y,z,.028,.86,'#45514c',8,1,37);b.beam([x,1.61,.1],[x,1.01,2.12],.034,'#45514c',37);grp('stair-rail-infill',()=>{const top=z=>1.61-.6*(z-.1)/2.02,bar=(za,da,zb,db)=>b.beam([x,top(za)-da,za],[x,top(zb)-db,zb],.018,'#45514c',37);bar(.12,.72,2.10,.72);for(const d of[.19,.54])bar(.68,d,1.54,d);for(const z of[.68,1.54])bar(z,.19,z,.54);bar(.12,.365,.68,.365);bar(1.54,.365,2.10,.365);for(const z of[.68,1.54]){bar(z,0,z,.19);bar(z,.54,z,.72);}});}});
   });
  });
  const ring=F.polygons(f.geometry)[0][0],positive=F.area(ring)>0;for(let i=1;i<ring.length;i++){let a=ring[i-1],c=ring[i];if(positive)[a,c]=[c,a];const aa=local(a),cc=local(c);if(Math.abs(aa[1]-cc[1])<1)continue;const dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz);b.local(a[0],0,a[1],Math.atan2(-dz,dx),()=>grp('short-ends',()=>{for(let j=0;j<4;j++)for(const y of[2.4,6.52]){const x=(j+.5)*len/4;b.box(x,y,.04,3.25,3.03,.09,C.glass,5);for(const xx of[x-1.63,x,x+1.63])b.box(xx,y,.11,.08,3.14,.10,C.frame,20);for(const yy of[y-1.515,y+.85,y+1.515])b.box(x,yy,.11,3.35,.08,.10,C.frame,20);}b.box(len/2,4.48,.06,len,.94,.17,C.wall,24);b.box(len/2,.36,.03,len,.72,.11,C.stone,24);b.box(len/2,8.84,.20,len,.56,.70,C.green,20);b.box(len/2,9.26,.28,len,.24,.9,C.red,20);for(let x=.2;x<len;x+=.4)b.box(x,9.57,.67,.15,.15,1.37,C.red,20);}));}
  return{strategy:'building016-v46',floors:2,sourceOutline:true,hipRoof:true,continuousColumns:true,entranceInferred:true,dimensionFitted:true};
 }
 reg('Building016',{id:ID,render,world,local,pieces,heights:H,entrance,windowLattice,ridgeEnd});
}

function clipHipFaces(f,pieces,vertex,box,surfaces,height){
 const mesh=new G.Geometry();
 for(const sf of surfaces){for(const tri of pieces(f,box)){let p=tri;const poly=sf.p,sign=Math.sign(F.area([...poly,poly[0]]));for(let i=0;i<poly.length&&p.length;i++){const aa=poly[i],cc=poly[(i+1)%poly.length],out=[],d=s=>sign*((cc[0]-aa[0])*(s[1]-aa[1])-(cc[1]-aa[1])*(s[0]-aa[0]));for(let j=0;j<p.length;j++){const s=p[j],e=p[(j+1)%p.length],ds=d(s),de=d(e),si=ds>=-1e-8,ei=de>=-1e-8;if(si)out.push(s);if(si!==ei){const t=ds/(ds-de);out.push(s.map((x,k)=>x+t*(e[k]-x)));}}p=out;}for(let j=1;j<p.length-1;j++)mesh.tri(...[p[0],p[j],p[j+1]].map(q=>vertex(q[0],height(q),q[1])));}}
 return mesh;
}
function roofSeamGrid(f,pieces,vertex,box,axis,height,stepS=.45,segs=24,dy=.035){
 const seams=new G.Geometry(),c=1-axis,amin=box[axis],amax=box[axis+2],cmin=box[c],cmax=box[c+2];
 for(let s=amin+.2;s<amax;s+=stepS){const rr=box.slice();rr[axis]=s-.025;rr[axis+2]=s+.025;for(let j=0;j<segs;j++){rr[c]=cmin+(cmax-cmin)*j/segs;rr[c+2]=cmin+(cmax-cmin)*(j+1)/segs;for(const p of pieces(f,rr))for(let k=1;k<p.length-1;k++)seams.tri(...[p[0],p[k],p[k+1]].map(q=>vertex(q[0],height(q)+dy,q[1])));}}
 return seams;
}

/* --- 025 --- */
{
 const ID='way/240825551',X=ctx([-297.931,586.373],Math.atan2(.999,27.03)),{O,R,world,local,pieces,vertex}=X;
 const C={wall:'#747b77',frame:'#e4e5dc',glass:'#718b91',roof:'#727e78',tile:'#929e96',stone:'#a8afa5',door:'#526762'};
 const H={floor:3.2,wall:19.2,eave:19.4,ridge:22.5},entrances=[{name:'main-north',u:21.23,v:.92,face:'north-main',axis:0,outward:-1,width:6.5,sill:.75},{name:'west-end',u:0,v:10.7,face:'west-end',axis:1,outward:-1,width:1.8,sill:.3},{name:'east-end',u:45.14,v:10.7,face:'east',axis:1,outward:1,width:1.8,sill:.3},{name:'northwing-west',u:27.05,v:-10.0,face:'west-northwing',axis:1,outward:-1,width:1.8,sill:.3}];
 function render(b,f,add){
  const id=f.properties.pickId;b.id=id;const grp=(name,fn)=>group(b,'025',name,fn);
  add('025-source-roof-deck',F.surface(f.geometry,H.wall),C.roof,24,id);
  const p=F.polygons(f.geometry)[0][0].slice(0,-1).map(local),[sw,se,ne,nw,re,wm]=p,rw=[9.573,9.573],rj=[36.555,9.573],rn=[36.555,-2.211];
  const faces=[[wm,rw,sw],[sw,rw,rj,se],[se,rj,rn,ne],[ne,rn,nw],[nw,rn,rj,re],[re,rj,rw,wm]],isRidge=q=>q===rw||q===rj||q===rn;
  faces.forEach((face,i)=>{const mesh=new G.Geometry();for(let k=1;k<face.length-1;k++)mesh.tri(...[face[0],face[k],face[k+1]].map(q=>vertex(q[0],isRidge(q)?H.ridge:H.eave,q[1])));add('025-continuous-hip-face-'+i,mesh,C.roof,2,id);});
  const map=x=>(x-210)/(1438-210)*46.065,cells=(xs,ratio=.68)=>xs.slice(1).map((x,i)=>[xs[i],x,ratio]);
  const south=cells([210,308,402,495,590,685,778,871,965,1057,1151,1245,1338,1438].map(map)),north=cells([210,308,402,495,590,685,778,871,970].map(map));
  const eastY=y=>-11.72+(y-195)/(1003-195)*30.866,east=cells([195,294,385,480,574,666,758,818,909,1003].map(eastY));
  const ring=F.polygons(f.geometry)[0][0],positive=F.area(ring)>0;
  for(let i=1;i<ring.length;i++){
   let a=ring[i-1],c=ring[i];if(positive)[a,c]=[c,a];
   const la=local(a),lc=local(c),dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),du=lc[0]-la[0],dv=lc[1]-la[1],horizontal=Math.abs(du)>Math.abs(dv),mx=(la[0]+lc[0])/2,mv=(la[1]+lc[1])/2;
   let face='return',source=[];
   if(horizontal&&mv>19){face='south';source=south;}else if(horizontal&&Math.abs(mv)<.1){face='north-main';source=north;}else if(horizontal&&mv<-11){face='north-end';source=cells([27.05,31.8,36.55,41.3,46.06],.25);}else if(!horizontal){face=mx<1?'west-end':mx<30?'west-northwing':'east';source=east;}
   const balcony=face==='south'?[[0,len]]:face==='east'?[[eastY(195),eastY(758)]]:face==='north-main'?[[map(210),map(590)],[map(685),map(970)]]:face==='west-northwing'?[[eastY(294),eastY(385)]]:[];
   const ax=horizontal?0:1,d=horizontal?du:dv,bands=face==='south'?balcony:balcony.map(([s,e])=>[(s-la[ax])/d*len,(e-la[ax])/d*len].sort((a,b)=>a-b)),setback=balcony.length?.92:0;
   const positions=source.map(([s,e,ratio])=>{const t0=(s-la[ax])/d*len,t1=(e-la[ax])/d*len,mid=(t0+t1)/2,w=Math.abs(t1-t0)*ratio;return[mid-w/2,mid+w/2];}).filter(([s,e])=>s>.12&&e<len-.12&&e-s>.4).sort((a,c)=>a[0]-c[0]);
   b.local(a[0],0,a[1],Math.atan2(-dz,dx),()=>grp('facade-'+face,()=>{
    const panel=(x0,x1,y0,y1)=>{if(x1>x0&&y1>y0)b.box((x0+x1)/2,(y0+y1)/2,-setback-.035,x1-x0,y1-y0,.07,C.wall,24);};
    for(let floor=0;floor<6;floor++){const base=floor*H.floor;let openings=positions.map(([s,e])=>({s,e,bottom:base+.84,top:base+2.70,door:false}));
     if(floor===0)for(const door of entrances.filter(q=>q.face===face)){const x=(door.axis===0?(door.u-la[0])/du:(door.v-la[1])/dv)*len,s=Math.max(0,x-door.width/2),e=Math.min(len,x+door.width/2);if(e>s+.15){openings=openings.filter(q=>q.e<s-.12||q.s>e+.12);openings.push({s,e,bottom:door.sill,top:3.03,door:true});}}
     openings.sort((a,c)=>a.s-c.s);let cursor=0;
     for(const q of openings){panel(cursor,q.s,base,base+H.floor);panel(q.s,q.e,base,q.bottom);panel(q.s,q.e,q.top,base+H.floor);const w=q.e-q.s,h=q.top-q.bottom,y=(q.top+q.bottom)/2,x=(q.s+q.e)/2,depth=q.door?.34:.55;for(const xx of[q.s,q.e])b.box(xx,y,-setback-depth/2,.045,h,depth,C.frame,24);for(const yy of[q.bottom,q.top])b.box(x,yy,-setback-depth/2,w,.045,depth,C.frame,24);b.box(x,y,-setback-depth,w-.08,h-.06,.055,q.door?C.door:C.glass,5);for(const xx of[q.s+.05,x,q.e-.05])b.box(xx,y,-setback-depth+.05,.045,h,.07,C.frame,6);for(const yy of[q.bottom+.035,q.top-.035])b.box(x,yy,-setback-depth+.05,w,.055,.07,C.frame,6);if(!q.door)b.box(x,base+1.95,-setback-depth+.055,w,.035,.07,C.frame,6);cursor=q.e;}
     panel(cursor,len,base,base+H.floor);b.box(len/2,base+3.14,-setback+.025,len,.12,.16,C.frame,24);
     let activeBands=bands;if(floor===0&&face==='north-main'){const doorX=(21.23-la[0])/du*len;activeBands=bands.flatMap(([s,e])=>[[s,Math.min(e,doorX-3.3)],[Math.max(s,doorX+3.3),e]]).filter(([s,e])=>e>s);}
     for(const[ss,ee]of activeBands){const s=Math.max(.05,ss),e=Math.min(len-.05,ee);if(e<=s)continue;b.box((s+e)/2,base+.11,-setback/2,e-s,.20,setback,C.stone,24);b.box((s+e)/2,base+.66,-.055,e-s,.90,.11,C.wall,24);b.box((s+e)/2,base+1.13,-.055,e-s,.05,.15,C.frame,24);for(const[ps,pe]of positions){const x=(ps+pe)/2;if(x>s&&x<e)b.box(x,base+.65,-.055,.04,1.1,.12,C.frame,24);}for(const x of[s,e])b.box(x,base+.65,-setback/2,.09,1.1,setback,C.wall,24);}
    }
    b.box(len/2,H.wall+.04,.035,len,.16,.18,C.frame,24);
   }));
  }
  b.local(O[0],0,O[1],R,()=>{
   for(const q of entrances)grp('entrance-'+q.name,()=>{const w=q.width,s=q.outward;if(q.name==='main-north'){b.box(q.u,.375,q.v-.60,w+.4,.75,1.2,C.stone,24);for(let k=0;k<5;k++){const h=.15*(k+1);b.box(q.u,h/2,q.v-3.705+(k+.5)*.501,w+.4,h,.501,C.stone,24);}}else if(q.axis===1){const extension=q.name==='northwing-west'?.92:0;b.box(q.u+s*.35-s*extension/2,.15,q.v,.7+extension,.3,w+.25,C.stone,24);b.box(q.u+s*.88,.075,q.v,.38,.15,w+.25,C.stone,24);}});
   grp('separate-narrow-stair',()=>{b.box(26.15,.375,-1.5,1.15,.75,1.5,C.stone,24);for(let k=0;k<5;k++){const h=.15*(k+1);b.box(26.15,h/2,-4.455+(k+.5)*.441,1.15,h,.441,C.stone,24);}b.box(27.0375,.375,-.70,.625,.75,.85,C.stone,24);b.box(26.3875,.375,-.5125,.675,.75,.475,C.stone,24);});
  });
  return{strategy:'building025-v46',floors:6,basementFloors:2,sourceOutline:true,northwestVoid:true,continuousLRoof:true,northMainEntrance:true,separateOutsideStair:true,floorCountAsBuiltVerified:false,dimensionFitted:true};
 }
 reg('Building025',{id:ID,render,world,local,pieces,heights:H,entrances});
}

/* --- 026 --- */
{
 const ID='way/240825557',C={brick:'#827d76',stone:'#a5a49b',glass:'#71868b',frame:'#394747',top:'#dedbc9',roof:'#686c69'},levels={low:10.5,body:14,top:17.5,ridge:20};
 function plan(f){const r=f.geometry.coordinates[0],a=r[0],b=r[1],c=r[2],d=r[3],e=r[4],h=r[5],cross=(u,v)=>u[0]*v[1]-u[1]*v[0],sub=(u,v)=>[u[0]-v[0],u[1]-v[1]],t=cross(sub(c,a),sub(d,c))/cross(sub(h,a),sub(d,c));return{north:[a,b,c,[a[0]+(h[0]-a[0])*t,a[1]+(h[1]-a[1])*t]],west:[[a[0]+(h[0]-a[0])*t,a[1]+(h[1]-a[1])*t],d,e,h],ring:r};}
 const point=(q,u,v)=>[0,1].map(i=>(1-v)*((1-u)*q[0][i]+u*q[1][i])+v*((1-u)*q[3][i]+u*q[2][i]));
 const patch=(q,u0,u1,v0,v1)=>{const r=[point(q,u0,v0),point(q,u1,v0),point(q,u1,v1),point(q,u0,v1)];return{type:'Polygon',coordinates:[[...r,r[0]]]};};
 function inset(r,d){const lines=r.slice(1).map((b,i)=>{const a=r[i],x=b[0]-a[0],z=b[1]-a[1],l=Math.hypot(x,z);return{a:[a[0]-z/l*d,a[1]+x/l*d],v:[x,z]};}),cross=(a,b)=>a[0]*b[1]-a[1]*b[0],q=lines.map((b,i)=>{const a=lines[(i+lines.length-1)%lines.length],t=cross([b.a[0]-a.a[0],b.a[1]-a.a[1]],b.v)/cross(a.v,b.v);return[a.a[0]+t*a.v[0],a.a[1]+t*a.v[1]];});return[...q,q[0]];}
 function render(b,f,add){
  const id=f.properties.pickId,p=plan(f);b.id=id;let count=0;
  const mass=(name,q,u0,u1,v0,v1,y,h,col=C.brick)=>{const g=patch(q,u0,u1,v0,v1);add('026-'+name+'-'+count++,F.walls(g,y,h),col,name.startsWith('west-')?18:24,id);add('026-cap-'+count++,F.surface(g,h),C.roof,22,id);};
  const face=(a,c,fn)=>{const dx=c[0]-a[0],dz=c[1]-a[1];b.local(a[0],0,a[1],Math.atan2(-dz,dx),()=>fn(Math.hypot(dx,dz)));};
  const win=(x,y,w,h,z=0)=>{b.box(x,y,z,w+.15,h+.15,.10,C.frame,29);b.box(x,y,z+.065,w,h,.035,C.glass,28);if(w>1.2)b.box(x,y,z+.10,.065,h,.05,C.frame,29);b.box(x,y+h*.23,z+.10,w,.065,.05,C.frame,29);};
  const curtain=(x,width,height,z=0,columns=2,doorTop=null)=>{b.box(x,height/2+.15,z,width,height,.14,C.glass,28);for(let k=0;k<=Math.ceil(height/1.6);k++)b.box(x,k===1&&doorTop!==null?doorTop:.15+k*height/Math.ceil(height/1.6),z+.10,width,.08,.09,C.frame,29);for(let k=0;k<=columns;k++)b.box(x-width/2+k*width/columns,height/2+.15,z+.11,.085,height,.09,C.frame,29);};
  const shaft=(x,width,height,depth,doorTop=null)=>{curtain(x,width,height,depth,2,doorTop);if(doorTop!==null)b.box(x,.075,depth/2,width,.15,depth+.16,C.stone,24);for(const s of[-1,1]){b.box(x+s*width/2,height/2+.15,depth/2,.10,height,depth,C.glass,28);for(let k=0;k<=Math.ceil(height/1.6);k++)b.box(x+s*width/2,.15+k*height/Math.ceil(height/1.6),depth/2,.09,.08,depth,C.frame,29);}b.box(x,height+.18,depth/2,width,.10,depth,C.glass,28);};
  mass('north-body',p.north,0,1,0,1,0,levels.body);mass('west-core',p.west,.15,.78,0,1,0,levels.body);mass('west-road-high',p.west,0,.15,0,.16,0,levels.body);mass('west-road-entry-lintel',p.west,0,.15,.16,.36,5.1,levels.body);mass('west-road-low',p.west,0,.15,.36,.88,0,levels.low);mass('west-road-end',p.west,0,.15,.88,1,0,levels.body);mass('west-court-south',p.west,.78,1,.56,1,0,levels.body);mass('west-court-lintel',p.west,.78,1,.40,.56,5.5,levels.body);mass('west-court-north',p.west,.78,1,0,.40,0,levels.body);
  const eaves=inset(p.ring,3.5),upper=inset(p.ring,4.1),upperG={type:'Polygon',coordinates:[upper]};
  add('026-inset-fifth',F.walls(upperG,levels.body,levels.top),C.top,24,id);
  const v=(p,y)=>[p[0],y,p[1]],cs=eaves.slice(0,6).map(p=>v(p,levels.top)),elbow=v([(eaves[0][0]+eaves[3][0])/2,(eaves[0][1]+eaves[3][1])/2],levels.ridge),east=v(point(p.north,.86,.5),levels.ridge),south=v(point(p.west,.5,.80),levels.ridge);
  const planes=[[cs[0],cs[1],east,elbow],[cs[1],cs[2],east],[cs[2],cs[3],elbow,east],[cs[3],cs[4],south,elbow],[cs[4],cs[5],south],[cs[5],cs[0],elbow,south]],roof=new G.Geometry();
  for(const ps of planes)ps.length===3?roof.tri(...ps):roof.quad(...ps);
  add('026-continuous-L-roof',roof,C.roof,2,id);
  const light=(plane,u0,u1,v0,v1,name)=>{const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t),at=(u,v)=>mix(mix(plane[0],plane[1],u),mix(plane[3],plane[2],u),v).map((x,i)=>i===1?x+.035:x),g=new G.Geometry();g.quad(at(u0,v0),at(u1,v0),at(u1,v1),at(u0,v1));add('026-rooflight-'+name,g,C.glass,28,id);};
  for(const[i,a,c]of[[0,.13,.33],[1,.40,.59],[2,.66,.82]])light(planes[2],a,c,.55,.77,'north-'+i);
  light(planes[3],.22,.77,.52,.75,'west');
  face(p.north[0],p.west[3],len=>{const joint=Math.hypot(p.west[0][0]-p.north[0][0],p.west[0][1]-p.north[0][1])/len,entry0=joint+(1-joint)*.16,entry1=joint+(1-joint)*.36,low0=entry1,low1=joint+(1-joint)*.88;for(let i=0;i<22;i++){const u=(i+.5)/22,x=u*len;if(u>low0&&u<low1){if(i%3!==0)win(x,5.5,1.65,7.5);else win(x,8.8,.65,.55);continue;}for(let j=0;j<4;j++){if(u>entry0-.015&&u<entry1+.015&&j<2)continue;win(x,1.9+j*3.5,i===6?.7:2.35,2.35);}}shaft(len*.075,2.7,14.1,.9);shaft(len*.88,2.7,14.1,.9);const x=len*(entry0+entry1)/2,w=len*(entry1-entry0)*.92;b.box(x,4.3,.9,w,.18,2.1,C.frame,29);const front=point(p.west,0,.26),back=point(p.west,.135,.26),dx=p.west[3][0]-p.north[0][0],dz=p.west[3][1]-p.north[0][1],recess=-((back[0]-front[0])*(-dz/len)+(back[1]-front[1])*(dx/len));b.box(x,.34,(.45-recess)/2,w,.68,.45+recess,C.stone,10);for(let j=0;j<5;j++){const h=.136*(j+1);b.box(x,h/2,2.10-(j+.5)*.33,w,h,.33,C.stone,10);}});
  face(point(p.west,.135,.16),point(p.west,.135,.36),len=>{const x=len/2,w=len*.83,bottom=.68,top=3.85,transom=3.13,leaf=Math.min(1.2,w*.22),z=.10;b.box(x,(top+transom)/2,0,w,.72,.14,C.glass,28);for(const side of[-1,1]){b.box(x+side*leaf/2,(bottom+transom)/2,0,leaf-.055,transom-bottom-.06,.14,C.glass,28);const sideWidth=w/2-leaf;b.box(x+side*(leaf+sideWidth/2),(bottom+transom)/2,0,sideWidth-.055,transom-bottom-.06,.14,C.glass,28);}for(const dx of[-w/2,-leaf,0,leaf,w/2])b.box(x+dx,(bottom+top)/2,z,.07,top-bottom,.09,C.frame,29);for(const y of[bottom,transom,top])b.box(x,y,z,w,.07,.09,C.frame,29);});
  face(p.west[2],p.west[1],len=>{for(let i=0;i<16;i++){const u=(i+.5)/16,x=u*len;if(Math.abs(u-.33)<.06||Math.abs(u-.91)<.06)continue;for(let j=0;j<4;j++){if(u>.13&&u<.27&&j<3)continue;if(u>.42&&u<.62&&j<2)continue;if(u>.62&&u<.80&&j<2)continue;win(x,1.9+j*3.5,i%7===3?.65:2.10,2.25);}}for(const u of[.17,.23])curtain(len*u,2.2,9.8,.12);curtain(len*.71,len*.15,5.35,.12,4);shaft(len*.33,2.75,14.35,1.2,2.55);shaft(len*.91,2.7,14.15,1.2);});
  face(point(p.west,.79,.56),point(p.west,.79,.40),len=>curtain(len/2,len*.8,4.8));
  face(p.west[3],p.west[2],len=>{curtain(len*.62,len*.51,10.2,.12);for(const u of[.15,.35,.65,.85])win(u*len,12.4,1.8,2.1);});
  for(const[a,c,n]of[[p.north[1],p.north[0],22],[p.north[3],p.north[2],19],[p.north[2],p.north[1],4]])face(a,c,len=>{for(let i=0;i<n;i++)for(let j=0;j<4;j++)win((i+.5)*len/n,1.9+j*3.5,i%6===0?.75:2.1,2.1);});
  for(let k=0;k<6;k++)face(upper[k+1],upper[k],len=>{for(let i=0;i<Math.floor(len/4);i++)win((i+.5)*len/Math.floor(len/4),15.55,2.35,1.75);});
  return{strategy:'building026-v46',floors:5,lowFloors:3,westFloors:5,sourceOutline:true,fittedHeights:true};
 }
 reg('Building026',{render,plan,point,patch,inset,levels,id:ID});
}

/* --- 027 --- */
{
 const ID='way/240825567',X=ctx([248.252,-311.052],Math.atan2(5.274,22.461)),{world,local,pieces}=X,H=16;
 const zones=[{name:'north-head',box:[-5,0,29,15],color:'#aaa99b'},{name:'north-middle',box:[-5,15,29,44],color:'#a7b2ac'},{name:'central-service-roof',box:[-5,44,29,59.5],color:'#757f78'},{name:'south-long-west',box:[-5,59.5,14.3,113],color:'#aaa999'},{name:'south-long-east-band',box:[14.3,59.5,29,113],color:'#9caeb0'},{name:'south-end',box:[-5,113,29,131],color:'#a8ada4'}];
 const ARC=[[250.814,-296.296],[249.388,-292.443],[249.114,-288.812],[249.712,-285.459],[251.079,-282.383],[252.975,-279.885],[256.331,-277.286]],TOP=6.8,LAND=.84;
 const nearArc=p=>ARC.slice(1).some((q,i)=>F.distSegment(p,ARC[i],q)<.38),nearChord=p=>F.distSegment(p,ARC[0],ARC[ARC.length-1])<.38;
 const upperGeometry=g=>({...g,coordinates:g.coordinates.map(r=>r.filter(p=>!ARC.slice(1,-1).some(a=>Math.hypot(p[0]-a[0],p[1]-a[1])<1e-5)))});
 function entryWalls(g,chordOnly=false){const mesh=new G.Geometry();for(const pg of F.polygons(g))pg.forEach((r,ri)=>{const reverse=(F.area(r)>0)!==(ri>0);for(let i=1;i<r.length;i++){let a=r[i-1],c=r[i];const entry=nearChord([(a[0]+c[0])/2,(a[1]+c[1])/2]);if(entry!==chordOnly)continue;if(reverse)[a,c]=[c,a];mesh.quad([a[0],entry?TOP:.30,a[1]],[c[0],entry?TOP:.30,c[1]],[c[0],H,c[1]],[a[0],H,a[1]]);}});return mesh;}
 const railSupports=[];
 function lobby(b,add,id){
  railSupports.length=0;const glass=new G.Geometry(),metal=new G.Geometry(),stone=new G.Geometry(),floor=new G.Geometry();
  const normals=ARC.slice(1).map((p,i)=>{const a=ARC[i],l=Math.hypot(p[0]-a[0],p[1]-a[1]);return[-(p[1]-a[1])/l,(p[0]-a[0])/l];});
  const offset=(i,d)=>{const a=normals[Math.max(0,i-1)],c=normals[Math.min(normals.length-1,i)],dot=1+a[0]*c[0]+a[1]*c[1];return[ARC[i][0]+d*(a[0]+c[0])/dot,ARC[i][1]+d*(a[1]+c[1])/dot];};
  const q=(g,a,c,lo,hi)=>g.quad([a[0],lo,a[1]],[c[0],lo,c[1]],[c[0],hi,c[1]],[a[0],hi,a[1]]);
  const strip=(g,inner,outer,lo,hi)=>{for(let i=0;i<ARC.length-1;i++){const a=offset(i,inner),c=offset(i+1,inner),d=offset(i+1,outer),e=offset(i,outer),topStart=g.v.length;g.quad([a[0],hi,a[1]],[c[0],hi,c[1]],[d[0],hi,d[1]],[e[0],hi,e[1]],[0,1,0]);for(let t=topStart;t<g.v.length;t+=24)for(let k=0;k<8;k++){const v=g.v[t+8+k];g.v[t+8+k]=g.v[t+16+k];g.v[t+16+k]=v;}q(g,e,d,lo,hi);if(i===0)q(g,a,e,lo,hi);if(i===ARC.length-2)q(g,d,c,lo,hi);}};
  for(let j=0;j<6;j++)strip(stone,0,2.6-j*.34,0,(j+1)*LAND/6);
  strip(stone,-.12,.18,TOP-.34,TOP);strip(metal,-.1,.65,3.52,3.62);strip(floor,-1.6,0,0,LAND);
  stone.v.push(...F.surface({type:'Polygon',coordinates:[[...ARC,ARC[0]]]},TOP).v);
  for(const i of[1,5]){const posts=[];for(const[d,h]of[[.3,.84],[1.45,.56],[2.5,.14]]){const p=offset(i,d),foot=[p[0],h,p[1]],top=[p[0],h+1.02,p[1]];railSupports.push({foot,top});posts.push(top);b.beam(foot,top,.04,'#aeb6b2',29,65);}for(let k=1;k<posts.length;k++){b.beam(posts[k-1],posts[k],.04,'#aeb6b2',29,65);b.beam(posts[k-1].map((v,j)=>j===1?v-.43:v),posts[k].map((v,j)=>j===1?v-.43:v),.026,'#aeb6b2',29,65);}}
  for(let i=0;i<ARC.length-1;i++){const a=ARC[i],c=ARC[i+1],n=normals[i],len=Math.hypot(c[0]-a[0],c[1]-a[1]),count=Math.ceil(len/1.25),ux=(c[0]-a[0])/len,uz=(c[1]-a[1])/len,at=(t,d=0)=>[a[0]+ux*t+n[0]*d,a[1]+uz*t+n[1]*d];q(metal,at(0,.045),at(len,.045),LAND,LAND+.06);q(metal,at(len-.035,.045),at(len,.045),LAND,TOP-.34);for(let k=0;k<count;k++){const l=k*len/count,r=(k+1)*len/count,door=(i===1||i===2);q(glass,at(l-.005),at(r+.005),LAND-.005,TOP-.335);q(metal,at(l-.035,.045),at(l+.035,.045),LAND,TOP-.34);for(const h of door?[3.5,5.1]:[1.05,3.5,5.1])q(metal,at(l,.05),at(r,.05),h,h+.065);if(door)q(metal,at(r-.18,.09),at(r-.13,.09),1.65,2.25);}}
  for(const[name,g,col,mat]of[['glass',glass,'#71858a',28],['frame',metal,'#b9c1bb',29],['steps-cap',stone,'#b2b3a8',24],['landing',floor,'#a7a99e',24]])add('027-west-lobby-'+name,g,col,mat,id);
  return{arc:ARC,top:TOP,landing:LAND};
 }
 function render(b,f,add){
  const id=f.properties.pickId;b.id=id;const upper=upperGeometry(f.geometry),fallback={...f,geometry:upper,properties:{...f.properties,height:H,floors:5,roofTreatment:'flat',architecture:{...f.properties.architecture,strategy:'footprint',style:'modern'}}};
  const window=b.window,box=b.box;
  b.window=function(x,y,z,...args){if(y<TOP&&nearChord([x,z]))return;return window.call(this,x,y,z,...args);};
  b.box=function(x,y,z,...args){const w=this.world([x,y,z]);if(w[1]<TOP&&nearChord([w[0],w[2]]))return;return box.call(this,x,y,z,...args);};
  try{A.footprint(b,fallback,(key,g,...args)=>{if(key.startsWith('v30-flat-roof-'))return;if(key.startsWith('v30-walls-')){g=entryWalls(upper);add('v30-walls-100-027-west-upper-brick',entryWalls(upper,true),'#565761',27,id);}if(key.startsWith('v30-plinth-'))g=F.walls(f.geometry,.03,.30);add(key,g,...args);},{height:H,floors:5,roof:'flat',style:'modern',key:'027-unverified-facade'});}finally{b.window=window;b.box=box;}
  lobby(b,add,id);
  for(const q of zones){const g=new G.Geometry();for(const p of pieces({...f,geometry:upper},q.box))for(let k=1;k<p.length-1;k++)g.tri(...[p[0],p[k],p[k+1]].map(p=>{const w=world(...p);return[w[0],H+.035,w[1]];}));add('027-roof-'+q.name,g,q.color,24,id);}
  return{strategy:'building027-v46',sourceOutline:true,satelliteRoofZones:6,floors:null,heightVerified:false,facadeVerified:false,genericFacadeRetained:true,westCurvedLobbyHistorical:true,westLobbyCurrentStateVerified:false,placeholderWindowRows:5,secondTower:false,secondMottoStone:false,curvedEastLobbyCopied:false};
 }
 reg('Building027',{id:ID,render,world,local,pieces,zones,height:H,entryArc:ARC,entryTop:TOP,nearArc,nearChord,upperGeometry,railSupports});
}

/* --- 031 --- */
{
 const ID='way/240832229',X=ctx([-426.643,225.422],Math.atan2(1.599,48.654)),{O,R,world,local,pieces,vertex}=X,H={floor:3.1,wall:15.5,eave:15.7,ridge:18.8,lobby:3.1};
 const lobby={u0:28.81,u1:35.61,v0:11.732,v1:17.30,doorV:14.85},exits=[{face:'east-end',axis:1,u:51.083,v:5.73,width:1.9},{face:'southwest-end',axis:0,u:6.25,v:17.831,width:1.9}];
 function render(b,f,add){
  const id=f.properties.pickId;b.id=id;const grp=(name,fn)=>group(b,'031',name,fn);
  add('031-source-roof-deck',F.surface(f.geometry,H.wall),'#788178',24,id);
  for(const q of[{name:'west-south-short',box:[0,0,12.163,17.831],axis:1},{name:'east-west-long',box:[12.163,0,48.68,11.74],axis:0},{name:'east-service',box:[48.68,0,51.09,11.74],axis:0,low:true}]){
   const a=q.axis,c=1-a,box=q.box,amin=box[a],amax=box[a+2],cmin=box[c],cmax=box[c+2],half=(cmax-cmin)/2,mid=(cmin+cmax)/2;
   const height=p=>{if(q.low)return H.eave-.10*(p[0]-48.68)/(51.09-48.68);const t=Math.max(0,Math.min(1,(p[a]-amin)/half,(amax-p[a])/half,1-Math.abs(p[c]-mid)/half));return H.eave+3.1*t;},mesh=new G.Geometry(),tiles=new G.Geometry();
   for(let u=box[0];u<box[2];u+=.7)for(let v=box[1];v<box[3];v+=.7)for(const p of pieces(f,[u,v,Math.min(u+.7,box[2]),Math.min(v+.7,box[3])]))for(let k=1;k<p.length-1;k++)mesh.tri(...[p[0],p[k],p[k+1]].map(p=>vertex(p[0],height(p),p[1])));
   add(q.low?'031-east-service-cap':'031-hip-roof-'+q.name,mesh,'#69776e',2,id);if(q.low)continue;
   for(let t=amin+.2;t<amax;t+=.45){const rr=box.slice();rr[a]=t-.025;rr[a+2]=t+.025;for(let n=0;n<18;n++){rr[c]=cmin+(cmax-cmin)*n/18;rr[c+2]=cmin+(cmax-cmin)*(n+1)/18;for(const p of pieces(f,rr))for(let k=1;k<p.length-1;k++)tiles.tri(...[p[0],p[k],p[k+1]].map(p=>vertex(p[0],height(p)+.03,p[1])));}}add('031-roof-tiles-'+q.name,tiles,'#929d90',2,id);
  }
  const map=x=>(x-59)/(1316-59)*48.68,first=x=>(x-38)/(857-38)*48.68,cells=xs=>xs.slice(1).map((e,i)=>[xs[i],e]);
  const north=cells([138,216,295,372,383,467,553,637,721,807,892,975,1062,1147,1230,1316].map(map)).filter(([s,e])=>e-s>1);
  const southUpper=[...cells([383,467,553,637,721,807].map(map)),...cells([892,975,1062,1147,1230,1316].map(map))],southFirst=[...cells([249,304,360,415,470,523].map(first)),...cells([637,691,746,801,857].map(first))];
  const ring=F.polygons(f.geometry)[0][0],positive=F.area(ring)>0;
  for(let i=1;i<ring.length;i++){
   let a=ring[i-1],c=ring[i];if(positive)[a,c]=[c,a];
   const dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),la=local(a),lc=local(c),du=lc[0]-la[0],dv=lc[1]-la[1],hor=Math.abs(du)>Math.abs(dv),mu=(la[0]+lc[0])/2,mv=(la[1]+lc[1])/2;
   const face=hor?(mv<.1?'north':mv>17?'southwest-end':mv>11?'south':'small-return'):(mu>50?'east-end':mu>47?'east-return':mu>10?'westwing-east':'west-end');
   b.local(a[0],0,a[1],Math.atan2(-dz,dx),()=>grp('facade-'+face,()=>{const panel=(s,e,lo,hi)=>{if(e>s&&hi>lo)b.box((s+e)/2,(lo+hi)/2,-.035,e-s,hi-lo,.07,'#cbcabe',24);};
    for(let floor=0;floor<5;floor++){const base=floor*H.floor,source=face==='north'?north:face==='south'?(floor?southUpper:southFirst):cells(Array.from({length:Math.max(2,Math.ceil(len/3.1)+1)},(_,k)=>Math.min(la[hor?0:1],lc[hor?0:1])+k*len/Math.max(1,Math.ceil(len/3.1))));
     let openings=source.map(([s,e])=>{const ax=hor?0:1,d=hor?du:dv,ss=(s-la[ax])/d*len,ee=(e-la[ax])/d*len,mid=(ss+ee)/2,w=Math.abs(ee-ss)*(face==='west-end'||face==='westwing-east'?.35:.66);return{s:mid-w/2,e:mid+w/2,bottom:base+.75,top:base+2.63};}).filter(q=>q.s>.1&&q.e<len-.1&&q.e-q.s>.35);
     if(floor===0){for(const door of exits.filter(q=>q.face===face)){const x=(door.axis===0?(door.u-la[0])/du:(door.v-la[1])/dv)*len,s=x-door.width/2,e=x+door.width/2;openings=openings.filter(q=>q.e<s||q.s>e);openings.push({s,e,bottom:.15,top:2.8,door:true});}if(face==='south'){const s=(lobby.u0-la[0])/du*len,e=(lobby.u1-la[0])/du*len;openings.push({s:Math.min(s,e),e:Math.max(s,e),bottom:0,top:H.floor,passage:true});}}
     openings.sort((a,b)=>a.s-b.s);let cursor=0;for(const q of openings){panel(cursor,q.s,base,base+H.floor);panel(q.s,q.e,base,q.bottom);panel(q.s,q.e,q.top,base+H.floor);if(!q.passage){const mid=(q.s+q.e)/2,w=q.e-q.s,h=q.top-q.bottom,y=(q.top+q.bottom)/2;for(const x of[q.s,q.e])b.box(x,y,-.20,.05,h,.40,'#e3e3d7',24);for(const yy of[q.bottom,q.top])b.box(mid,yy,-.20,w,.05,.40,'#e3e3d7',24);b.box(mid,y,-.42,w-.09,h-.08,.05,q.door?'#596965':'#637d7b',5);b.box(mid,y,-.37,.055,h,.08,'#d4dacf',6);if(!q.door)b.box(mid,q.bottom+h*.64,-.37,w,.045,.08,'#d4dacf',6);}cursor=q.e;}panel(cursor,len,base,base+H.floor);b.box(len/2,base+3.03,.015,len,.12,.10,'#e0e0d5',24);
    }
   }));
  }
  b.local(O[0],0,O[1],R,()=>grp('single-storey-south-lobby',()=>{const w=lobby.u1-lobby.u0,d=lobby.v1-lobby.v0;b.box((lobby.u0+lobby.u1)/2,H.lobby,lobby.v0+d/2,w,.16,d,'#92988c',24);b.box(lobby.u0,H.lobby/2,lobby.v0+d/2,.10,H.lobby,d,'#cbcabe',24);b.box((lobby.u0+lobby.u1)/2,H.lobby/2,lobby.v1,w,H.lobby,.10,'#cbcabe',24);const s=lobby.doorV-.9,e=lobby.doorV+.9;for(const[a,c]of[[lobby.v0,s],[e,lobby.v1]])b.box(lobby.u1,H.lobby/2,(a+c)/2,.1,H.lobby,c-a,'#cbcabe',24);b.box(lobby.u1,.075,lobby.doorV,.10,.15,1.8,'#cbcabe',24);b.box(lobby.u1,2.95,lobby.doorV,.10,.30,1.8,'#cbcabe',24);b.box(lobby.u1-.38,1.48,lobby.doorV,.055,2.66,1.72,'#596965',5);for(const z of[s,e])b.box(lobby.u1-.19,1.48,z,.38,2.66,.06,'#e3e3d7',24);b.box(lobby.u1+.30,.075,lobby.doorV,.6,.15,2.0,'#b2b4a8',24);grp('lobby-door-detail',()=>{for(const y of[.175,2.785])b.box(lobby.u1-.19,y,lobby.doorV,.38,.05,1.8,'#e3e3d7',24);b.box(lobby.u1-.34,1.48,lobby.doorV,.08,2.61,.055,'#d4dacf',6);b.box(lobby.u1-.19,.075,lobby.doorV,.38,.15,1.8,'#b2b4a8',24);});grp('lobby-plan-partition',()=>{const split=32.21,planV=y=>lobby.v0+(y-495)/(599-495)*(lobby.v1-lobby.v0),roomNorth=planV(515),doorStart=planV(526),doorEnd=planV(542);b.box((lobby.u0+split)/2,H.lobby/2,roomNorth,split-lobby.u0,H.lobby,.10,'#cbcabe',24);for(const[a,c]of[[roomNorth,doorStart],[doorEnd,lobby.v1]])b.box(split,H.lobby/2,(a+c)/2,.10,H.lobby,c-a,'#cbcabe',24);b.box(split,2.75,(doorStart+doorEnd)/2,.10,.70,doorEnd-doorStart,'#cbcabe',24);});}));
  return{strategy:'building031-v46',floors:5,floorEvidence:'historical-only-current-unverified',sourceOutline:true,oneStoreyLobby:true,eastFacingLobbyDoor:true,balconies:false,threeExits:true};
 }
 reg('Building031',{id:ID,render,world,local,pieces,heights:H,lobby,exits});
}

/* --- 032 --- */
{
 const ID='way/240832236',X=ctx([-392.448,256.756],Math.atan2(2.676,53.096)),{world,local,pieces,vertex}=X,H={floor:3.1,lowerWall:15.5,wall:18.6,eave:18.8,ridge:21.6},SETBACK=.85;
 function insetRing(ring,d){const pts=ring.slice(0,-1),sg=Math.sign(F.area(ring)),lines=pts.map((a,i)=>{const b=pts[(i+1)%pts.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);return{a:[a[0]-dz/len*sg*d,a[1]+dx/len*sg*d],dx,dz};}),out=[];for(let i=0;i<lines.length;i++){const p=lines[(i+lines.length-1)%lines.length],q=lines[i],cross=p.dx*q.dz-p.dz*q.dx;if(Math.abs(cross)<1e-8)out.push(q.a);else{const t=((q.a[0]-p.a[0])*q.dz-(q.a[1]-p.a[1])*q.dx)/cross;out.push([p.a[0]+p.dx*t,p.a[1]+p.dz*t]);}}return[...out,out[0]];}
 function jointSpans(len,count,y){const stride=len/count,out=[];let cursor=0;for(let k=0;k<count;k++){const x=(k+.5)*stride,w=Math.min(2.3,stride*.62),s=x-w/2,e=x+w/2;if(y>.77-.0125&&y<2.53+.0125){if(s>cursor)out.push([cursor,s]);cursor=e;}}if(cursor<len)out.push([cursor,len]);return out;}
 function fanGrille(){const g=new G.Geometry(),n=32;for(let i=0;i<n;i++){const a=i/n*Math.PI*2,c=(i+1)/n*Math.PI*2,p=(r,t)=>[r*Math.cos(t),r*Math.sin(t),0];g.quad(p(.148,a),p(.166,a),p(.166,c),p(.148,c));}for(let y=-.12;y<=.12001;y+=.04){const x=Math.sqrt(.148*.148-y*y);g.quad([-x,y-.004,0],[x,y-.004,0],[x,y+.004,0],[-x,y+.004,0]);}return g;}
 function render(b,f,add){
  const id=f.properties.pickId;b.id=id;const grp=(name,fn)=>group(b,'032',name,fn);
  add('032-setback-ledge',F.surface(f.geometry,H.lowerWall),'#e0dfcc',24,id);add('032-source-roof-deck',F.surface(f.geometry,H.wall),'#c9cab8',24,id);
  for(const q of[{name:'west-long',box:[0,-.01,51.205,19.40]},{name:'east-offset',box:[51.205,-.01,73.91,21.11]}]){
   const box=q.box,half=(box[3]-box[1])/2,mid=(box[3]+box[1])/2,height=p=>H.eave+2.8*Math.max(0,Math.min(1,(p[0]-box[0])/half,(box[2]-p[0])/half,1-Math.abs(p[1]-mid)/half)),mesh=new G.Geometry(),tiles=new G.Geometry();
   for(let u=box[0];u<box[2];u+=.7)for(let v=box[1];v<box[3];v+=.7)for(const p of pieces(f,[u,v,Math.min(u+.7,box[2]),Math.min(v+.7,box[3])]))for(let k=1;k<p.length-1;k++)mesh.tri(...[p[0],p[k],p[k+1]].map(p=>vertex(p[0],height(p),p[1])));add('032-hip-roof-'+q.name,mesh,'#667269',2,id);
   const skirt=new G.Geometry(),ring=F.polygons(f.geometry)[0][0];for(let i=1;i<ring.length;i++){const a=local(ring[i-1]),c=local(ring[i]),n=Math.ceil(Math.hypot(c[0]-a[0],c[1]-a[1])/.4);for(let k=0;k<n;k++){const p=a.map((v,j)=>v+(c[j]-v)*k/n),t=a.map((v,j)=>v+(c[j]-v)*(k+1)/n),mid=p.map((v,j)=>(v+t[j])/2);if(mid[0]<box[0]||mid[0]>box[2]||mid[1]<box[1]||mid[1]>box[3])continue;skirt.quad(vertex(p[0],H.wall,p[1]),vertex(t[0],H.wall,t[1]),vertex(t[0],height(t),t[1]),vertex(p[0],height(p),p[1]));}}add('032-roof-edge-skirt-'+q.name,skirt,'#d8d9c7',24,id);
   for(let u=box[0]+.2;u<box[2];u+=.5)for(let v=box[1];v<box[3];v+=.8)for(const p of pieces(f,[u-.025,v,u+.025,Math.min(v+.8,box[3])]))for(let k=1;k<p.length-1;k++)tiles.tri(...[p[0],p[k],p[k+1]].map(p=>vertex(p[0],height(p)+.025,p[1])));add('032-roof-tile-lines-'+q.name,tiles,'#8a9489',2,id);
  }
  const source=F.polygons(f.geometry)[0][0],upper=insetRing(source,SETBACK);
  const facade=(ring,upperOnly)=>{const positive=F.area(ring)>0;for(let i=1;i<ring.length;i++){let a=ring[i-1],c=ring[i];if(positive)[a,c]=[c,a];const dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),la=local(a),lc=local(c),mv=(la[1]+lc[1])/2,hor=Math.abs(lc[0]-la[0])>Math.abs(lc[1]-la[1]),north=hor&&mv<4.4,count=Math.max(1,Math.round(len/(upperOnly?4.1:3.7))),stride=len/count;
   b.local(a[0],0,a[1],Math.atan2(-dz,dx),()=>grp(upperOnly?'cream-setback':'lower-'+(north?'north-candidate':'secondary'),()=>{for(let floor=upperOnly?5:0;floor<(upperOnly?6:5);floor++){const base=floor*H.floor,color=upperOnly?'#e4dfc4':floor===0?'#c1c5c2':'#845145',bottom=base+.77,top=base+2.53,panel=(s,e,lo,hi)=>{if(e>s&&hi>lo)b.box((s+e)/2,(lo+hi)/2,-.035,e-s,hi-lo,.07,color,24);};let cursor=0;
    for(let k=0;k<count;k++){const x=(k+.5)*stride,w=Math.min(2.3,stride*.62),s=x-w/2,e=x+w/2;panel(cursor,s,base,base+H.floor);panel(s,e,base,bottom);panel(s,e,top,base+H.floor);for(const xx of[s,e])b.box(xx,(bottom+top)/2,-.18,.065,top-bottom,.36,'#3e4747',24);for(const yy of[bottom,top])b.box(x,yy,-.18,w,.065,.36,'#3e4747',24);b.box(x,(bottom+top)/2,-.38,w-.10,top-bottom-.1,.05,'#687f86',5);b.box(x,(bottom+top)/2,-.335,.065,top-bottom,.07,'#354445',24);b.box(x,bottom+(top-bottom)*.75,-.335,w,.055,.07,'#354445',24);
     if(north&&!upperOnly&&floor>0&&len>8){const acx=Math.min(len-.45,x+w/2+.25);b.box(acx,base+.57,.22,.67,.47,.44,'#c8ceca',24);b.box(acx,base+.57,.45,.42,.30,.025,'#87968f',24);grp('ac-fan-detail',()=>b.mesh('032-fan-grille',b.geo('032-fan-grille',fanGrille),acx,base+.57,.468,1,1,1,'#d6dcd6',24));}cursor=e;}panel(cursor,len,base,base+H.floor);
    if(floor===0){b.box(len/2,H.floor+.015,.04,len,.14,.16,'#dee0d7',24);for(let y=.4;y<3.1;y+=.65)for(const[s,e]of jointSpans(len,count,y))b.box((s+e)/2,y,.013,e-s,.025,.025,'#9ea8a4',24);if(north&&len>8)grp('stone-joints',()=>{for(let k=1;k<count;k++)b.box(k*stride,1.55,.013,.018,3.1,.025,'#9ea8a4',24);});}}
    if(north&&!upperOnly&&len>8)for(let k=0;k<count;k+=2)b.box((k+1)*stride-.18,7.9,.11,.075,15.0,.095,'#d1d7cd',24);
    if(upperOnly){b.box(len/2,H.wall+.01,.20,len+.05,.18,.65,'#e5e1c9',24);b.box(len/2,H.lowerWall+.12,.14,len,.16,.40,'#d9d8c6',24);}
   }));
  }};
  facade(source,false);facade(upper,true);
  return{strategy:'building032-v46',visualRows:6,officialFloorCount:null,floorCountVerified:false,sourceOutline:true,creamSetback:true,restaurantDoorPlaced:false,restaurantWestSideKnown:true,dormMainDoorVerified:false};
 }
 reg('Building032',{id:ID,render,world,local,pieces,heights:H,insetRing,setback:SETBACK,jointSpans,fanGrille});
}

/* --- 035 --- */
{
 const ID='way/240832243',X=ctx([-292.764,468.443],Math.atan2(1.077,41.702)),{world,local,pieces,vertex}=X,H={low:4.4,main:9,total:9.2};
 function render(b,f,add){
  const id=f.properties.pickId;b.id=id;const grp=(key,fn)=>group(b,'035',key,fn);
  for(const z of[{name:'west-low',box:[-1,-1,14,34],h:H.low,c:'#7e857a'},{name:'east-main',box:[14,-1,44,34],h:H.main,c:'#9ba192'}]){const g=new G.Geometry();for(const p of pieces(f,z.box))for(let i=1;i<p.length-1;i++)g.tri(...[p[0],p[i],p[i+1]].map(p=>vertex(p[0],z.h,p[1])));add('035-flat-roof-'+z.name,g,z.c,24,id);}
  const ring=F.polygons(f.geometry)[0][0],positive=F.area(ring)>0;
  for(let i=1;i<ring.length;i++){let a=ring[i-1],c=ring[i];if(positive)[a,c]=[c,a];const la=local(a),lc=local(c),dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),east=(la[0]+lc[0])/2>40;
   b.local(a[0],0,a[1],Math.atan2(-dz,dx),()=>grp(east?'east-main':'secondary-'+i,()=>{
    const panel=(s,e,lo,hi,col='#b8bdb5')=>{if(e>s&&hi>lo)b.box((s+e)/2,(lo+hi)/2,-.045,e-s,hi-lo,.09,col,24);};
    const win=(s,e,lo,hi)=>{const w=e-s,x=(s+e)/2;for(const xx of[s,e])b.box(xx,(lo+hi)/2,-.15,.08,hi-lo,.30,'#656e68',24);for(const yy of[lo,hi])b.box(x,yy,-.15,w,.08,.30,'#656e68',24);b.box(x,(lo+hi)/2,-.34,w-.12,hi-lo-.1,.05,'#596f73',5);for(let y=lo+.52;y<hi;y+=.52)b.box(x,y,-.285,w,.055,.07,'#89938c',24);};
    if(east){const centres=[.165,.356,.451,.547,.640,.827].map(t=>t*len),ww=len*.054;let cursor=0;for(const x of centres){const s=x-ww/2,e=x+ww/2;panel(cursor,s,4.25,9);panel(s,e,4.25,5.72);panel(s,e,8.62,9);win(s,e,5.72,8.62);b.box(s-.25,6.64,.12,.16,4.4,.26,'#747f74',24);b.box(e+.25,6.64,.12,.16,4.4,.26,'#747f74',24);cursor=e;}panel(cursor,len,4.25,9);
     grp('east-pier-joints',()=>{const joints=new G.Geometry(),line=(s,e,lo,hi)=>joints.quad([s,lo,.014],[e,lo,.014],[e,hi,.014],[s,hi,.014],[0,0,1]);for(const[s,e]of[[0,len*.11],[len*.89,len]]){for(let y=.28;y<8.95;y+=.28)line(s,e,y-.008,y+.008);for(let x=s+.40;x<e-.02;x+=.40)line(x-.007,x+.007,.20,8.96);}b.mesh('tile-joints',joints,0,0,0,1,1,1,'#939c93',24);});
     const ds=len*.30,de=len*.70;panel(0,ds,0,4.25);panel(de,len,0,4.25);panel(ds,de,3.65,4.25);b.box(len/2,4.22,1.05,len*.51,.19,2.35,'#d6d9ca',24);
     grp('entrance',()=>{grp('threshold',()=>b.box(len/2,.10,-.19,de-ds+.12,.20,.32,'#b9c0b1',24));grp('perimeter',()=>{b.box(len/2,3.64,-.19,de-ds,.10,.28,'#667268',24);for(const x of[ds-.09,de+.09])b.box(x,1.91,-.18,.12,3.48,.36,'#b8bdb5',24);});b.box(len/2,.10,1.05,len*.45,.2,2.2,'#b9c0b1',24);for(const x of[ds,de])b.box(x,1.91,-.10,.12,3.48,.22,'#667268',24);b.box(len/2,1.9,-.29,de-ds-.18,3.4,.05,'#91a6a1',5);for(let k=1;k<4;k++)b.box(ds+(de-ds)*k/4,1.9,-.24,.065,3.4,.08,'#647469',24);});
     b.box(len/2,4.85,.21,len*.75,.12,.32,'#909c8d',24);for(let x=len*.13;x<len*.87;x+=.5)b.box(x,5.27,.31,.04,.73,.05,'#626e60',24);b.box(len/2,5.63,.31,len*.75,.06,.06,'#626e60',24);b.box(len/2,9.06,.60,len+1.6,.22,1.4,'#d1d4c4',24);
    }else{const n=Math.max(1,Math.round(len/3.6)),cuts=Array.from({length:n+1},(_,k)=>len*k/n),split=len*(14-la[0])/(lc[0]-la[0]);if(split>0&&split<len)cuts.push(split);cuts.sort((a,b)=>a-b);for(let k=0;k<cuts.length-1;k++){const s=cuts[k],e=cuts[k+1],u=la[0]+(lc[0]-la[0])*(s+e)/(2*len),h=u<14?H.low:H.main,levels=h===H.low?1:2;for(let fl=0;fl<levels;fl++){const base=fl*4.5,top=Math.min(base+4.5,h),x=(s+e)/2,w=(e-s)*.55;panel(s,x-w/2,base,top);panel(x+w/2,e,base,top);panel(x-w/2,x+w/2,base,base+1.1);panel(x-w/2,x+w/2,base+2.9,top);win(x-w/2,x+w/2,base+1.1,base+2.9);}}}
   }));
  }
  const rise=new G.Geometry();rise.quad(vertex(14,4.4,.0),vertex(14,4.4,32.27),vertex(14,9,32.27),vertex(14,9,0));add('035-high-low-riser',rise,'#aeb6a8',24,id);
  return{strategy:'building035-v46',floors:2,eastUpperWindowGroups:6,sourceOutline:true,westLowerVolume:true,heightMeasured:false,entranceLeafCountVerified:false};
 }
 reg('Building035',{id:ID,render,world,local,pieces,heights:H});
}

/* --- 036 --- */
{
 const ID='way/240832244',X=ctx([-136.416,509.87],Math.atan2(1.166,31.976)),{O,R,world,local,pieces,vertex}=X;
 const C={wall:'#747b77',frame:'#e4e5dc',glass:'#718b91',roof:'#727e78',tile:'#929e96',stone:'#a8afa5',door:'#526762'},H={floor:3.2,wall:19.2,eave:19.4,ridge:22.5};
 const entrances=[{name:'main-east',u:18.76,v:36.8,face:'court-main',axis:1,outward:1,width:5.4,sill:.3},{name:'north-east',u:31.995,v:7.7,face:'north-east',axis:1,outward:1,width:1.9,sill:.3},{name:'south-east',u:31.753,v:69.4,face:'south-east',axis:1,outward:1,width:1.9,sill:.3},{name:'north-west',u:0,v:7.7,face:'west',axis:1,outward:-1,width:1.9,sill:.3},{name:'south-west',u:-.12,v:69.4,face:'west',axis:1,outward:-1,width:1.9,sill:.3},{name:'north-stair',u:19.7,v:0,face:'north',axis:0,outward:-1,width:1.9,sill:.3},{name:'south-stair',u:19.7,v:77.22,face:'south',axis:0,outward:1,width:1.9,sill:.3}];
 function render(b,f,add){
  const id=f.properties.pickId;b.id=id;const grp=(name,fn)=>group(b,'036',name,fn);
  add('036-source-roof-deck',F.surface(f.geometry,H.wall),C.roof,24,id);
  for(const q of[{name:'north-wing',box:[-1.648,0,32,19.084],axis:0,rise:3.1},{name:'south-wing',box:[-1.648,58.483,32,77.224],axis:0,rise:3.1},{name:'west-long',box:[-1.648,19.084,18.764,58.483],axis:1,rise:3.1}]){
   const a=q.axis,c=1-a,box=q.box,amin=box[a],amax=box[a+2],cmin=box[c],cmax=box[c+2],cmid=(cmin+cmax)/2,hip=(cmax-cmin)*.42,r0=amin+hip,r1=amax-hip;
   const xyz=(u,v)=>a===0?[u,v]:[v,u],height=p=>{const along=p[a],across=p[c],t=Math.min(1,Math.max(0,Math.min((along-amin)/hip,(amax-along)/hip,1-Math.abs(across-cmid)/((cmax-cmin)/2))));return H.eave+q.rise*t;};
   const surfaces=[{p:[xyz(amin,cmin),xyz(amax,cmin),xyz(r1,cmid),xyz(r0,cmid)]},{p:[xyz(r0,cmid),xyz(r1,cmid),xyz(amax,cmax),xyz(amin,cmax)]},{p:[xyz(amin,cmin),xyz(r0,cmid),xyz(amin,cmax)]},{p:[xyz(r1,cmid),xyz(amax,cmin),xyz(amax,cmax)]}];
   add('036-hip-roof-'+q.name,clipHipFaces(f,pieces,vertex,box,surfaces,height),C.roof,2,id);
   add('036-roof-tile-seams-'+q.name,roofSeamGrid(f,pieces,vertex,box,a,height,.45,24,.035),C.tile,2,id);
  }
  const mapX=x=>(1653-x)/(1653-228)*77.223,mapY=y=>(1010-y)/(1010-415)*31.997,cells=(xs,ratio=.68)=>xs.slice(1).map((x,i)=>[Math.min(xs[i],x),Math.max(xs[i],x),ratio]);
  const main=cells([588,653,718,782,845,910,975,1039,1103,1167,1231,1295].map(mapX)),outer=cells([228,350,394,519,584,649,714,779,844,909,974,1039,1104,1169,1234,1299,1364,1488,1531,1653].map(mapX)),wing=cells([415,484,551,617,684,750,816,881,946,1010].map(mapY));
  const ring=F.polygons(f.geometry)[0][0],positive=F.area(ring)>0;
  for(let i=1;i<ring.length;i++){let a=ring[i-1],c=ring[i];if(positive)[a,c]=[c,a];const la=local(a),lc=local(c),dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),du=lc[0]-la[0],dv=lc[1]-la[1],horizontal=Math.abs(du)>Math.abs(dv),mx=(la[0]+lc[0])/2,mv=(la[1]+lc[1])/2;let face='return',source=[];
   if(horizontal){face=mv<1?'north':mv>76?'south':mv<20?'north-court':'south-court';source=wing;}else{face=mx<1?'west':mx<25?'court-main':mv<30?'north-east':'south-east';source=face==='court-main'?main:face==='west'?outer:cells([Math.min(la[1],lc[1]),(la[1]+lc[1])/2,Math.max(la[1],lc[1])],.35);}
   const balcony=['court-main','north-court','south-court'].includes(face),setback=balcony?1.1:0,axis=horizontal?0:1,delta=horizontal?du:dv;
   const positions=source.map(([s,e,ratio])=>{const t0=(s-la[axis])/delta*len,t1=(e-la[axis])/delta*len,mid=(t0+t1)/2,w=Math.abs(t1-t0)*ratio;return[mid-w/2,mid+w/2];}).filter(([s,e])=>s>.1&&e<len-.1&&e-s>.3).sort((a,b)=>a[0]-b[0]);
   const stairX=(42.0-la[1])/dv*len,stairRange=face==='court-main'&&stairX>1.8&&stairX<len-1.8?[stairX-1.8,stairX+1.8]:null;
   b.local(a[0],0,a[1],Math.atan2(-dz,dx),()=>grp('facade-'+face,()=>{
    for(let floor=0;floor<6;floor++){const base=floor*3.2,col=floor===5?C.frame:C.wall,panel=(s,e,lo,hi)=>{if(e>s&&hi>lo)b.box((s+e)/2,(lo+hi)/2,-setback-.035,e-s,hi-lo,.07,col,24);};
     let openings=positions.map(([s,e])=>({s,e,bottom:base+.85,top:base+2.65}));if(stairRange){openings=openings.filter(q=>q.e<stairRange[0]||q.s>stairRange[1]);openings.push({s:stairX-.6,e:stairX+.6,bottom:base+1.2,top:base+2.2,stair:true});}
     const doorIntervals=[];if(floor===0)for(const door of entrances.filter(q=>q.face===face)){const x=(door.axis===0?(door.u-la[0])/du:(door.v-la[1])/dv)*len,s=Math.max(0,x-door.width/2),e=Math.min(len,x+door.width/2);if(e>s+.15){openings=openings.filter(q=>q.e<s-.1||q.s>e+.1);openings.push({s,e,bottom:.3,top:3.03,door:true});doorIntervals.push([s,e]);}}
     openings.sort((a,b)=>a.s-b.s);let cursor=0;for(const q of openings){panel(cursor,q.s,base,base+3.2);panel(q.s,q.e,base,q.bottom);panel(q.s,q.e,q.top,base+3.2);const x=(q.s+q.e)/2,w=q.e-q.s,h=q.top-q.bottom,y=(q.top+q.bottom)/2;for(const xx of[q.s,q.e])b.box(xx,y,-setback-.2,.055,h,.40,C.frame,24);for(const yy of[q.bottom,q.top])b.box(x,yy,-setback-.2,w,.055,.40,C.frame,24);b.box(x,y,-setback-.43,w-.1,h-.1,.055,q.door?C.door:C.glass,5);for(const xx of[x-w*.24,x+w*.24])b.box(xx,y,-setback-.385,.05,h,.065,C.frame,24);b.box(x,q.top-.45,-setback-.385,w,.055,.065,C.frame,24);if(q.door)grp('door-threshold',()=>{b.box(x,.15,-setback-.42,w,.30,.85,C.stone,24);for(const xx of[q.s,q.e])b.box(xx,y,-setback-.43,.055,h,.10,C.frame,24);b.box(x,q.top,-setback-.43,w,.055,.10,C.frame,24);});cursor=q.e;}panel(cursor,len,base,base+3.2);
     if(balcony){let bands=[[0,len]];for(const cut of[...doorIntervals,...(stairRange?[stairRange]:[])])bands=bands.flatMap(([s,e])=>[[s,Math.min(e,cut[0])],[Math.max(s,cut[1]),e]]).filter(([s,e])=>e>s);for(const[s,e]of bands){b.box((s+e)/2,base+.12,-.55,e-s,.22,1.1,C.frame,24);b.box((s+e)/2,base+.70,-.075,e-s,.94,.15,C.frame,24);b.box((s+e)/2,base+1.20,-.05,e-s,.06,.20,'#c3ccc0',24);if(face==='court-main'||face==='north-court')grp('apron-border',()=>{for(const[ps,pe]of positions){const mid=(ps+pe)/2,left=Math.max(s+.16,ps-.25),right=Math.min(e-.16,pe+.25);if(mid>s&&mid<e&&right-left>.5){for(const yy of[base+.34,base+1.05])b.box((left+right)/2,yy,.015,right-left,.035,.04,C.frame,24);for(const xx of[left,right])b.box(xx,base+.695,.015,.035,.745,.04,C.frame,24);}}});for(const[ps,pe]of positions){const x=(ps+pe)/2;if(x>s&&x<e){const end=Math.min(e,pe+.45);b.box(end,base+1.72,-.55,.13,2.98,1.1,C.frame,24);}}}if(stairRange){const c=floor===5?C.frame:'#89938a';b.box(stairX-1.2,base+1.6,-.08,1.2,3.2,.08,c,24);b.box(stairX+1.2,base+1.6,-.08,1.2,3.2,.08,c,24);b.box(stairX,base+.60,-.08,1.2,1.2,.08,c,24);b.box(stairX,base+2.70,-.08,1.2,1,.08,c,24);}}
     if(!balcony)b.box(len/2,base+3.1,.03,len,.16,.18,C.frame,24);
    }b.box(len/2,19.30,.10,len,.24,.42,C.frame,24);
   }));
  }
  b.local(O[0],0,O[1],R,()=>{for(const q of entrances)grp('entrance-'+q.name,()=>{const s=q.outward,depth=q.face==='court-main'?1.1:0;if(q.axis===1){b.box(q.u+s*(.35-depth/2),.15,q.v,.7+depth,.3,q.width+.2,C.stone,24);b.box(q.u+s*.9,.075,q.v,.4,.15,q.width+.2,C.stone,24);}else{b.box(q.u,.15,q.v+s*.35,q.width+.2,.3,.7,C.stone,24);b.box(q.u,.075,q.v+s*.9,q.width+.2,.15,.4,C.stone,24);}});});
  return{strategy:'building036-v46',floors:6,basementFloors:2,sourceOutline:true,eastOpenCourt:true,deepBalconies:true,entranceCount:7,groundHallOnly:true,heightMeasured:false};
 }
 reg('Building036',{id:ID,render,world,local,pieces,heights:H,entrances});
}

/* --- 040 --- */
{
 const ID='way/240832250',X=ctx([129.148,556.216],Math.atan2(1.377,24.186)),{O,R,world,local,pieces}=X;
 const C={brick:'#81857e',red:'#794237',glass:'#71868a',light:'#d2d4c9',roof:'#6e7771',tile:'#939b92',metal:'#697970'},H={floor:3.4,front:6.8,low:10.2,attic:13.6,wall:16.15,eave:16.3,ridge:19.15};
 const core=[9,8.64,24.22,64.52],roofBox=[8.42,8.06,24.8,65.10],entrances=[{name:'west-main',u:4.94,v:35.7,width:12.4,directionVerified:true}];
 const profile=(u,v)=>u>=core[0]-1e-7&&u<=core[2]+1e-7&&v>=core[1]-1e-7&&v<=core[3]+1e-7?H.wall:v<15.78||v>55.78?H.low:H.front;
 function render(b,f,add){
  const id=f.properties.pickId;b.id=id;const grp=(name,fn)=>group(b,'040',name,fn);
  b.local(O[0],0,O[1],R,()=>{
   const emit=(key,g,col,mat=24)=>b.mesh('040-'+key,g,0,0,0,1,1,1,col,mat);
   const cap=(box,y,key,col=C.light)=>{const g=new G.Geometry();for(const p of pieces(f,box))for(let k=1;k<p.length-1;k++)g.tri([p[0][0],y,p[0][1]],[p[k+1][0],y,p[k+1][1]],[p[k][0],y,p[k][1]]);if(g.v.length)emit(key,g,col);};
   const us=[-.02,4.94,9,24.22,27.82],vs=[-.02,8.64,15.78,55.78,64.52,71.37];
   for(let i=1;i<us.length;i++)for(let j=1;j<vs.length;j++){const box=[us[i-1],vs[j-1],us[i],vs[j]],h=profile((box[0]+box[2])/2,(box[1]+box[3])/2);cap(box,h,'cap-'+i+'-'+j,h===H.wall?C.brick:'#a4ada2');}
   const bays=Array.from({length:13},(_,i)=>11.8+i*3.98);
   function face(a,c,y0,y1,name,opts={}){
    const du=c[0]-a[0],dv=c[1]-a[1],len=Math.hypot(du,dv),holes=[];if(len<.03||y1<=y0)return;
    const longitudinal=Math.abs(dv)>Math.abs(du),at=t=>a.map((x,i)=>x+(c[i]-x)*t),pos=v=>(v-a[1])/dv*len;
    const centers=opts.southDecor?[60.10,63.55,67.0].map(pos).filter(x=>x>.35&&x<len-.35):longitudinal&&opts.main?bays.map(pos).filter(x=>x>.65&&x<len-.65):Array.from({length:Math.max(1,Math.round(len/3.9))},(_,i)=>len*(i+.5)/Math.max(1,Math.round(len/3.9)));
    for(let fl=0;fl<5;fl++){const lo=fl*3.4,hi=fl===4?H.wall:lo+3.4;if(hi<=y0+.02||lo>=y1-.02)continue;for(const x of centers){const pt=at(x/len);if(opts.southDecor&&fl===0)continue;if(opts.entry&&fl===0&&Math.abs(pt[1]-35.7)<7.5)continue;if(opts.entry&&fl===1&&Math.abs(pt[1]-35.7)<4.6)continue;if(opts.southDecor&&Math.abs(pt[1]-63.55)>5.2)continue;let w=Math.min(opts.main?2.4:2.25,len/centers.length*.61),wy=lo+.8,wh=1.95;if(opts.southDecor&&fl===2){wy=lo+.3;wh=1.82;}if(fl===4){w=Math.min(3.25,len/centers.length*.81);wy=lo+.48;wh=1.24;}if(opts.main&&fl===3&&name.startsWith('west-high')&&Math.abs(pt[1]-35.7)<.6)holes.push({x,y:lo+.64,w:3.25,h:2.25,kind:'window'});else if((opts.main&&fl===3)||(opts.end&&!opts.southDecor&&fl===2)){for(const s of[-1,1])holes.push({x:x+s*.67,y:lo+.64,w:.83,h:2.25,kind:'window'});}else holes.push({x,y:wy,w,h:wh,kind:'window'});}}
    if(opts.entry){holes.push({x:pos(35.7),y:0,w:12.4,h:3.4,kind:'entry'});holes.push({x:pos(35.7),y:4.15,w:5.65,h:2.18,kind:'window'});}
    if(opts.stair){const x=pos(22.65);if(x>0&&x<len){for(let i=holes.length-1;i>=0;i--)if(Math.abs(holes[i].x-x)<1.8)holes.splice(i,1);holes.push({x,y:6.8,w:1.55,h:6.35,kind:'stair'});}}
    const hs=holes.map(h=>({...h,l:Math.max(0,h.x-h.w/2),r:Math.min(len,h.x+h.w/2),lo:Math.max(y0,h.y),hi:Math.min(y1,h.y+h.h)})).filter(h=>h.r>h.l&&h.hi>h.lo);
    const xs=[0,len,...hs.flatMap(h=>[h.l,h.r])].sort((x,y)=>x-y),ys=[y0,y1,...[3.4,6.8,10.2,13.6].filter(y=>y>y0&&y<y1),...hs.flatMap(h=>[h.lo,h.hi])].sort((x,y)=>x-y);
    b.local(a[0],0,a[1],Math.atan2(-dv,du),()=>grp(name,()=>{
     const panel=(s,e,lo,hi,col)=>{if(e-s>.001&&hi-lo>.001)b.box((s+e)/2,(lo+hi)/2,-.07,e-s,hi-lo,.14,col,24);};
     for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++){const x=(xs[i-1]+xs[i])/2,y=(ys[j-1]+ys[j])/2;if(hs.some(h=>x>h.l-1e-7&&x<h.r+1e-7&&y>h.lo-1e-7&&y<h.hi+1e-7))continue;const pt=at(x/len),white=opts.main&&y>=13.6||opts.east&&y>=3.4&&y<6.8&&pt[1]>19&&pt[1]<61;panel(xs[i-1],xs[i],ys[j-1],ys[j],white?C.light:C.brick);}
     for(const h of hs){if(h.kind==='entry')continue;const x=(h.l+h.r)/2,y=(h.lo+h.hi)/2,w=h.r-h.l,hh=h.hi-h.lo;for(const xx of[h.l,h.r])b.box(xx,y,-.025,.075,hh,.22,C.red,24);for(const yy of[h.lo,h.hi])b.box(x,yy,-.025,w,.075,.22,C.red,24);b.box(x,y,-.19,w-.08,hh-.08,.04,C.glass,5);b.box(x,y,-.11,.055,hh,.07,C.red,24);if(w>1.2)b.box(x,h.hi-.45,-.105,w,.055,.065,C.red,24);if(h.kind==='stair')for(let yy=h.lo+.85;yy<h.hi;yy+=1.05)b.box(x,yy,-.07,w,.065,.075,C.red,24);b.box(x,h.lo-.08,.045,w+.16,.12,.28,C.light,24);}
     if(opts.main&&y1>13.6)b.box(len/2,13.66,.06,len,.16,.28,C.light,24);
     if(opts.end){b.box(len/2,y1-.10,.02,len,.19,.24,C.light,24);for(const x of centers)b.box(x,y1-.35,.065,1.2,.7,.18,C.light,24);}
    }));
   }
   const raw=F.polygons(f.geometry)[0][0].map(local),positive=F.area(raw)>0;
   for(let i=1;i<raw.length;i++){let a=raw[i-1],c=raw[i];if(positive)[a,c]=[c,a];const d=c.map((x,j)=>x-a[j]),ts=[0,1];for(const u of us){const t=(u-a[0])/d[0];if(t>1e-7&&t<1-1e-7)ts.push(t);}for(const v of vs){const t=(v-a[1])/d[1];if(t>1e-7&&t<1-1e-7)ts.push(t);}ts.sort((a,b)=>a-b);for(let j=1;j<ts.length;j++){const p=a.map((x,k)=>x+d[k]*ts[j-1]),q=a.map((x,k)=>x+d[k]*ts[j]),mid=p.map((x,k)=>(x+q[k])/2),h=profile(...mid),west=Math.abs(d[1])>Math.abs(d[0])&&mid[0]<5.05,east=mid[0]>27,entry=west&&mid[1]>15.78&&mid[1]<55.78;face(p,q,0,h,'outer-'+i+'-'+j,{entry,east,end:h===H.low,southDecor:west&&mid[1]>55.78});}}
   for(const[a,c,name]of[[[9,8.64],[9,64.52],'west-high'],[[24.22,64.52],[24.22,8.64],'east-high'],[[24.22,8.64],[9,8.64],'north-high'],[[9,64.52],[24.22,64.52],'south-high']]){face(a,c,H.low,H.wall,name+'-upper',{main:true,stair:name==='east-high'});if(Math.abs(c[1]-a[1])>.1){const northFirst=c[1]>a[1];face([a[0],northFirst?15.78:55.78],[a[0],northFirst?55.78:15.78],H.front,H.low,name+'-middle',{main:true,stair:name==='east-high'});}}
   const[u0,v0,u1,v1]=roofBox,um=(u0+u1)/2,r0=v0+(u1-u0)/2,r1=v1-(u1-u0)/2,ry=H.ridge,roof=new G.Geometry();
   roof.quad([u0,H.eave,v0],[u0,H.eave,v1],[um,ry,r1],[um,ry,r0]);roof.quad([um,ry,r0],[um,ry,r1],[u1,H.eave,v1],[u1,H.eave,v0]);roof.tri([u1,H.eave,v0],[u0,H.eave,v0],[um,ry,r0]);roof.tri([u0,H.eave,v1],[u1,H.eave,v1],[um,ry,r1]);emit('inset-ns-hip',roof,C.roof,2);
   b.box(um,H.wall+.025,(v0+v1)/2,u1-u0,.15,v1-v0,C.light,24);
   for(const[a,c]of[[[u0,v0],[u1,v0]],[[u1,v0],[u1,v1]],[[u1,v1],[u0,v1]],[[u0,v1],[u0,v0]]]){const du=c[0]-a[0],dv=c[1]-a[1];b.box((a[0]+c[0])/2,H.eave-.10,(a[1]+c[1])/2,Math.hypot(du,dv),.25,.18,C.light,24,0,Math.atan2(-dv,du));}
   const roofY=(u,v)=>H.eave+(H.ridge-H.eave)*Math.max(0,Math.min(1,(u-u0)/(um-u0),(u1-u)/(u1-um),(v-v0)/(r0-v0),(v1-v)/(v1-r1))),seams=new G.Geometry();
   for(let v=v0+.35;v<v1;v+=.46)for(let side=0;side<2;side++){const start=side?um:u0,end=side?u1:um;for(let i=0;i<8;i++){const a=start+(end-start)*i/8,c=start+(end-start)*(i+1)/8;seams.quad([a,roofY(a,v)+.027,v-.015],[c,roofY(c,v)+.027,v-.015],[c,roofY(c,v)+.027,v+.015],[a,roofY(a,v)+.027,v+.015]);}}emit('hip-tile-seams',seams,C.tile,2);
   b.box(um,H.ridge+.04,(r0+r1)/2,.22,.15,r1-r0,C.roof,2);
   const su=4.94,eu=9,sv=15.78,ev=55.78,sy=7.62,ey=9.67,glass=new G.Geometry();glass.quad([su,sy,sv],[su,sy,ev],[eu,ey,ev],[eu,ey,sv]);glass.quad([su,H.front,sv],[su,sy,sv],[eu,ey,sv],[eu,H.front,sv]);glass.quad([eu,H.front,ev],[eu,ey,ev],[su,sy,ev],[su,H.front,ev]);glass.quad([su,H.front,sv],[su,H.front,ev],[su,sy,ev],[su,sy,sv]);emit('west-glass-slope',glass,'#92afb0',5);
   grp('glass-ribs',()=>{for(let v=sv;v<=ev+.01;v+=2.4){b.beam([su,sy+.035,v],[eu,ey+.035,Math.min(ev,v+2.35)],.045,C.metal,24);if(v+2.35<=ev)b.beam([su,sy+.035,v+2.35],[eu,ey+.035,v],.045,C.metal,24);}for(const[u,y]of[[su,sy],[eu,ey]])b.beam([u,y+.035,sv],[u,y+.035,ev],.06,C.metal,24);});
   b.local(4.94,0,35.7,-Math.PI/2,()=>grp('west-portico',()=>{
    for(const x of[-6.2,-3.1,3.1,6.2])b.box(x,1.72,-.02,.68,3.44,.72,C.brick,24);
    b.box(0,3.43,.015,13.0,.36,.90,C.light,24);for(const s of[-1,1]){b.box(s*4.14,1.78,-2.05,4.1,2.92,.16,C.brick,24);b.box(s*6.2,1.78,-1.02,.15,2.92,2.2,C.brick,24);}
    b.box(0,3.20,-2.05,4.2,.35,.16,C.brick,24);b.box(0,3.25,-1.02,12.4,.12,2.2,C.light,24);
    grp('door',()=>{const bronze='#806e48',bottom=.38,top=2.4;for(const x of[-2.1,2.1])b.box(x,1.66,-2.09,.095,2.56,.15,C.red,24);for(const x of[-1.04,0,1.04])b.box(x,(bottom+top)/2,-2.055,.095,top-bottom,.19,bronze,24);for(const y of[bottom,top])b.box(0,y,-2.055,2.18,.095,.19,bronze,24);for(const s of[-1,1]){b.box(s*.52,.555,-2.055,.94,.35,.14,bronze,24);b.box(s*.52,1.56,-2.15,.94,1.63,.04,C.glass,5);b.box(s*1.57,.48,-2.09,.96,.2,.15,C.red,24);b.box(s*1.57,1.485,-2.15,.96,1.81,.04,C.glass,5);b.box(s*1.57,top,-2.09,1.06,.09,.16,C.red,24);}for(const x of[-1.04,1.04])b.box(x,2.67,-2.09,.095,.54,.15,C.red,24);for(const x of[-1.57,0,1.57])b.box(x,2.67,-2.15,x===0?1.98:.96,.44,.04,C.glass,5);b.box(0,2.94,-2.09,4.26,.09,.16,C.red,24);});
    grp('sign-fascia',()=>b.box(0,3.48,.51,5.52,.62,.16,C.light,24));
    b.box(0,.19,-.9,12.8,.38,2.7,C.light,24);for(let k=0;k<3;k++){const h=.126*(k+1);b.box(0,h/2,.6+(2-k)*.4,12.8,h,.43,C.light,24);}
    for(const y of[3.74,4.05])b.box(0,y,.04,12.4,.055,.065,C.metal,24);for(let x=-6;x<=6;x+=.6)b.box(x,3.88,.04,.04,.40,.055,C.metal,24);
    grp('lanterns',()=>{for(const s of[-1,1]){const x=s*3.1,dark='#38483f';b.box(x,2.72,.37,.11,.57,.08,dark,24);b.box(x,2.93,.47,.075,.065,.28,dark,24);b.box(x,2.66,.55,.24,.36,.21,'#bac5af',5);for(const dx of[-.13,.13])b.box(x+dx,2.66,.68,.035,.38,.035,dark,24);for(const y of[2.45,2.87])b.box(x,y,.55,.32,.065,.30,dark,24);b.box(x,2.37,.55,.06,.10,.06,dark,24);}});
   }));
   b.local(0,0,63.55,-Math.PI/2,()=>grp('southwest-three-caps',()=>{
    for(const x of[-3.45,0,3.45]){b.mesh('roof-cap',b.geo('fang040-small-cap',()=>G.roof(.66)),x,9.20,.25,3.25,.85,1.8,C.roof,2,1);b.box(x,10.005,.25,2.14,.10,.13,C.roof,2);b.box(x,8.96,.29,2.8,.22,.42,C.red,24);for(const s of[-1,1])b.box(x+s*1.18,8.78,.33,.20,.46,.68,C.red,24);}
    b.box(0,3.37,.65,10.7,.30,1.35,C.light,24);for(const x of[-5.3,-2.65,0,2.65,5.3]){b.box(x,4.04,1.25,.21,1.12,.24,C.light,24);b.box(x,4.62,1.25,.30,.13,.32,C.light,24);}for(let i=0;i<4;i++)b.box(-3.975+i*2.65,4.07,1.25,2.45,.67,.18,C.light,24);
   }));
  });
  return{strategy:'building040-v46',bodyVisualRows:5,totalFloorsVerified:true,sourceOutline:true,mainRoofNorthSouth:true,insetMainRoof:true,lowEndRows:3,entranceDirectionVerified:true,entranceFace:'west',heightMeasured:false,unresolved:['northwest ornamental face tree-occluded','precise bay counts and dimensions fitted','current whole exterior after 2018 incomplete']};
 }
 reg('Building040',{id:ID,render,world,local,pieces,heights:H,entrances,core,roofBox,profile});
}

/* --- 041 --- */
{
 const ID='way/240832251',X=ctx([134.998,656.325],Math.atan2(1.277,25.126)),{O,R,world,local,pieces,vertex}=X;
 const C={wall:'#747b77',frame:'#e4e5dc',glass:'#718b91',roof:'#727e78',tile:'#929e96',stone:'#a8afa5',door:'#526762'},H={floor:3.4,wall:17.0,eave:17.15,ridge:20.5,low:13.6,front:7.6},entrances=[{name:'west',u:6.61,v:35.5,width:17.2,directionVerified:true}];
 const mainRoofBox=[9.60,8.218,25.16,62.974],roofHalf=(mainRoofBox[2]-mainRoofBox[0])/2,roofHip=(mainRoofBox[2]-mainRoofBox[0])*.42;
 const roofFactors=(u,v)=>[1,(v-mainRoofBox[1])/roofHip,(mainRoofBox[3]-v)/roofHip,(u-mainRoofBox[0])/roofHalf,(mainRoofBox[2]-u)/roofHalf],roofHeight=(u,v)=>H.eave+3.35*Math.max(0,Math.min(...roofFactors(u,v)));
 function render(b,f,add){
  const id=f.properties.pickId;b.id=id;const grp=(name,fn)=>group(b,'041',name,fn);
  for(const q of[{name:'north-south-main',box:mainRoofBox,axis:1,rise:3.35}]){
   const a=q.axis,c=1-a,box=q.box,amin=box[a],amax=box[a+2],cmin=box[c],cmax=box[c+2],cmid=(cmin+cmax)/2,hip=(cmax-cmin)*.42,r0=amin+hip,r1=amax-hip;
   const xyz=(u,v)=>a===0?[u,v]:[v,u],height=p=>roofHeight(p[0],p[1]);
   const surfaces=[{p:[xyz(amin,cmin),xyz(amax,cmin),xyz(r1,cmid),xyz(r0,cmid)]},{p:[xyz(r0,cmid),xyz(r1,cmid),xyz(amax,cmax),xyz(amin,cmax)]},{p:[xyz(amin,cmin),xyz(r0,cmid),xyz(amin,cmax)]},{p:[xyz(r1,cmid),xyz(amax,cmin),xyz(amax,cmax)]}];
   add('041-hip-roof-'+q.name,clipHipFaces(f,pieces,vertex,box,surfaces,height),C.roof,2,id);
   add('041-roof-tile-seams-'+q.name,roofSeamGrid(f,pieces,vertex,box,a,height,.45,24,.035),C.tile,2,id);
  }
  const raw=F.polygons(f.geometry)[0][0],ring=raw,positive=F.area(ring)>0;
  for(const q of[{name:'north-end',box:[-.01,-.01,28.51,8.218],h:H.low},{name:'northwest',box:[-.01,8.218,9.60,15.56],h:H.low},{name:'south-end',box:[-.01,62.974,28.51,70.97],h:H.low},{name:'southwest',box:[-.01,56.04,9.60,62.974],h:H.low},{name:'east-legacy-unresolved',box:[25.16,8.21,28.51,62.98],h:3.78}]){const g=new G.Geometry();for(const p of pieces(f,q.box))for(let k=1;k<p.length-1;k++)g.tri(...[p[0],p[k],p[k+1]].map(p=>vertex(p[0],q.h,p[1])));add('041-low-flat-'+q.name,g,'#afb4a6',24,id);}
  function facade(u,v,yaw,len,height,name,{door=false,wideTop=false,levels=5,floor=3.4,minY=0}={}){
   b.local(O[0],0,O[1],R,()=>b.local(u,0,v,yaw,()=>grp(name,()=>{
    const panel=(a,c,lo,hi,color='#858e84')=>{lo=Math.max(lo,minY);if(c>a&&hi>lo)b.box((a+c)/2,(lo+hi)/2,-.045,c-a,hi-lo,.09,color,24);},n=Math.max(1,Math.round(len/3.7)),bay=len/n,doorX=35.5-v;
    const bays=door?[[0,doorX-8.6],[doorX+8.6,len]].flatMap(([a,c])=>{const n=Math.max(1,Math.round((c-a)/3.7));return Array.from({length:n},(_,k)=>[a+(c-a)*k/n,a+(c-a)*(k+1)/n]);}):Array.from({length:n},(_,k)=>[k*bay,(k+1)*bay]);
    for(let fl=0;fl<levels;fl++){const base=fl*floor,top=Math.min(height,(fl+1)*floor);if(top<=base||top<=minY)continue;
     for(const[a,c]of bays){const x=(a+c)/2,ribbon=wideTop&&fl===4,tallFront=door&&fl===1,w=ribbon?Math.max(.2,c-a-.32):Math.min(2.0,(c-a)*.60),lo=tallFront?base+.2:base+.8,hi=ribbon?Math.min(top-.35,base+2.27):tallFront?top-.35:Math.min(base+2.78,top-.12);if(c-a<.6||hi<=lo){panel(a,c,base,top);continue;}panel(a,x-w/2,base,top,ribbon?'#d5d8cb':undefined);panel(x+w/2,c,base,top,ribbon?'#d5d8cb':undefined);panel(x-w/2,x+w/2,base,lo);panel(x-w/2,x+w/2,hi,top,ribbon?'#d5d8cb':undefined);for(const xx of[x-w/2,x+w/2])b.box(xx,(lo+hi)/2,-.13,.065,hi-lo,.26,ribbon?'#d5d8cb':'#773e31',24);for(const yy of[lo,hi])b.box(x,yy,-.13,w,.065,.26,ribbon?'#d5d8cb':'#773e31',24);b.box(x,(lo+hi)/2,-.31,w-.12,hi-lo-.1,.05,'#687e80',5);b.box(x,(lo+hi)/2,-.25,.06,hi-lo,.065,'#773e31',24);if(!ribbon)b.box(x,hi-.45,-.25,w,.055,.065,'#773e31',24);if(tallFront){b.box(x,base-.2,-.18,w+.25,.65,.32,'#d5d8cb',24);for(const y of[lo+.12,lo+.65])b.box(x,y,.03,w,.055,.07,'#8e9d96',24);for(let z=-w/2;z<=w/2+.001;z+=.30)b.box(x+z,lo+.38,.03,.045,.53,.055,'#8e9d96',24);}}
     if(top-base>.9)b.box(len/2,top-.09,.02,len,.18,.22,'#d5d8cb',24);
    }
   })));
  }
  for(let i=1;i<ring.length;i++){let a=local(ring[i-1]),c=local(ring[i]);if(positive)[a,c]=[c,a];const du=c[0]-a[0],dv=c[1]-a[1],len=Math.hypot(du,dv),mu=(a[0]+c[0])/2,mv=(a[1]+c[1])/2;if(Math.abs(du)<.08&&(mu<2||mu>6.5&&mu<6.8&&mv>15.55&&mv<56.05))continue;const cuts=[0,1];for(const u of[9.6,25.16]){const t=(u-a[0])/du;if(t>0&&t<1)cuts.push(t);}cuts.sort((a,b)=>a-b);for(let k=1;k<cuts.length;k++){const s=cuts[k-1],e=cuts[k],u=a[0]+du*(s+e)/2,h=mv<8.218||mv>62.974?H.low:u<9.6?H.low:u>25.17?3.78:H.wall;facade(a[0]+du*s,a[1]+dv*s,Math.atan2(-dv,du),len*(e-s),h,'legacy-face-'+i+'-'+k);}}
  facade(6.61,15.555,-Math.PI/2,40.493,H.front,'west-lower-front',{door:true,levels:2,floor:3.8});
  const canopy=new G.Geometry(),slopeHeight=u=>7.68+(u-6.61)/(9.60-6.61)*2.27;
  canopy.quad(vertex(6.61,7.68,15.56),vertex(6.61,7.68,56.04),vertex(9.60,9.95,56.04),vertex(9.60,9.95,15.56));add('041-west-glazed-lean-to',canopy,'#8ba1a2',5,id);
  b.local(O[0],0,O[1],R,()=>grp('west-canopy-frame',()=>{for(let v=15.56;v<56.1;v+=1.15)b.beam([6.61,7.73,v],[9.60,10.0,v],.055,'#596b67',24);for(const u of[6.61,8.105,9.60])b.beam([u,slopeHeight(u)+.05,15.56],[u,slopeHeight(u)+.05,56.04],.065,'#596b67',24);}));
  facade(9.60,8.218,-Math.PI/2,54.756,H.wall,'west-main-upper',{wideTop:true,minY:7.6});facade(25.16,62.974,Math.PI/2,54.756,H.wall,'inset-east-main',{minY:3.78});facade(9.60,62.974,0,15.56,H.wall,'main-south-upper',{minY:H.low,wideTop:true});facade(25.16,8.218,Math.PI,15.56,H.wall,'main-north-upper',{minY:H.low,wideTop:true});
  b.local(O[0],0,O[1],R,()=>grp('west-portico',()=>{
   const u=6.61,v=35.5;
   for(const x of[-7.2,-3.6,3.6,7.2]){b.box(u,3.8,v+x,.78,7.6,.78,'#858e84',24);b.box(u,.50,v+x,.86,1.0,.86,'#aeb5aa',24);}
   for(const z of[-8.09,8.09])b.box(u,3.8,v+z,.12,7.6,1.02,'#858e84',24);
   b.box(u-.08,3.52,v,.98,.36,18.0,'#d5d8cb',24);b.box(u-.06,7.51,v,.60,.18,17.8,'#d5d8cb',24);
   for(const x of[-5.4,0,5.4]){const w=x===0?6.35:2.72;for(const y of[3.97,4.41])b.box(u-.14,y,v+x,.075,.065,w,'#8e9d96',24);for(let z=-w/2;z<=w/2+.001;z+=.61)b.box(u-.14,4.18,v+x+z,.065,.52,.05,'#8e9d96',24);}
   grp('side-portal-glazing',()=>{for(const x of[-5.575,5.575]){const w=2.15,lo=.45,hi=3.10;for(const z of[-1,1])b.box(u+2.3,1.925,v+x+z*(3.25+w)/4,.12,2.95,(3.25-w)/2,'#858e84',24);b.box(u+2.3,(hi+3.4)/2,v+x,.12,3.4-hi,w,'#858e84',24);b.box(u+2.39,(lo+hi)/2,v+x,.05,hi-lo-.10,w-.10,'#657b7b',5);for(const z of[-w/2,0,w/2])b.box(u+2.31,(lo+hi)/2,v+x+z,.14,hi-lo,.09,'#783d30',24);for(const y of[lo,1.13,2.73,hi])b.box(u+2.31,y,v+x,.14,.09,w,'#783d30',24);}});
   for(const x of[-7.2,7.2])b.box(u+1.15,1.925,v+x,2.42,2.95,.12,'#858e84',24);
   b.box(u+2.3,3.275,v,.12,.25,7.90,'#858e84',24);b.box(u+2.39,1.76,v,.05,2.62,7.8,'#657b7b',5);
   for(const z of[-3.95,0,3.95])b.box(u+2.31,1.78,v+z,.14,2.66,.10,'#783d30',24);for(const y of[.45,2.73,3.1])b.box(u+2.31,y,v,.14,.09,8.05,'#783d30',24);
   grp('central-door-sashes',()=>{for(const z of[-2.05,2.05])b.box(u+2.31,1.78,v+z,.14,2.66,.10,'#783d30',24);b.box(u+2.31,1.13,v,.14,.09,8.05,'#783d30',24);});
   for(const z of[-5.4,0,5.4]){const w=z===0?6.35:2.72;b.box(u+2.32,5.5,v+z,.06,3.1,w,'#657b7b',5);for(const y of[3.95,5.3,6.7,7.08])b.box(u+2.24,y,v+z,.12,.07,w,'#783d30',24);for(let x=-w/2;x<=w/2+.001;x+=w/3)b.box(u+2.24,5.5,v+z+x,.12,3.18,.07,'#783d30',24);}
   b.box(u+1.15,3.70,v,2.42,.18,14.4,'#858e84',24);b.box(u+1.15,7.51,v,2.42,.18,14.4,'#858e84',24);
   b.box(u+1.15,.225,v,3.1,.45,15.0,'#b5bdae',24);for(let k=0;k<3;k++){const h=.15*(k+1);b.box(u-1.6+k*.5,h/2,v,.51,h,17.6,'#b5bdae',24);}
   grp('pier-lanterns',()=>{for(const z of[-7.2,7.2]){b.box(u-.395,2.70,v+z+.22,.06,.60,.10,'#303d35',24);b.beam([u-.42,2.36,v+z+.22],[u-.42,3.04,v+z+.22],.035,'#303d35',24);b.beam([u-.40,2.85,v+z+.22],[u-.57,2.85,v+z+.22],.035,'#303d35',24);const pts=Array.from({length:13},(_,i)=>[u-.57,2.85+.28*Math.sin(i/12*Math.PI*1.5),v+z+.22*Math.cos(i/12*Math.PI*1.5)]);for(let j=1;j<pts.length;j++)b.beam(pts[j-1],pts[j],.025,'#303d35',24);b.box(u-.58,2.40,v+z,.24,.42,.26,'#35463c',24);b.box(u-.72,2.40,v+z,.025,.27,.18,'#b8c3af',5);}});
  }));
  const roofSkirt=new G.Geometry(),skirtEdge=(a,c)=>{const factorsA=roofFactors(...a),factorsC=roofFactors(...c),cuts=[0,1];for(let i=0;i<factorsA.length;i++)for(let j=i+1;j<factorsA.length;j++){const start=factorsA[i]-factorsA[j],end=factorsC[i]-factorsC[j],t=start/(start-end);if(t>1e-8&&t<1-1e-8)cuts.push(t);}cuts.sort((a,b)=>a-b);for(let i=1;i<cuts.length;i++){const point=t=>a.map((x,k)=>x+(c[k]-x)*t),p=point(cuts[i-1]),q=point(cuts[i]);roofSkirt.quad(vertex(p[0],H.wall,p[1]),vertex(q[0],H.wall,q[1]),vertex(q[0],roofHeight(...q),q[1]),vertex(p[0],roofHeight(...p),p[1]));}};
  let mainBoundary=ring.slice(0,-1).map(local);for(const[axis,k,greater]of[[0,mainRoofBox[0],true],[0,mainRoofBox[2],false],[1,mainRoofBox[1],true],[1,mainRoofBox[3],false]])mainBoundary=clip(mainBoundary,axis,k,greater);
  for(let i=0;i<mainBoundary.length;i++)skirtEdge(mainBoundary[i],mainBoundary[(i+1)%mainBoundary.length]);
  add('041-main-roof-wall-closure',roofSkirt,'#858e84',24,id);
  b.local(O[0],0,O[1],R,()=>{
   for(const q of[{name:'northwest',u:.002,v:0,len:15.555,south:false},{name:'southwest',u:1.236,v:56.052,len:14.909,south:true}])grp(q.name+'-west-decorated-wall',()=>{
    const mid=q.v+q.len/2,cols=[{v:mid-2.7,w:1.35},{v:mid,w:2.5},{v:mid+2.7,w:1.35}],panel=(a,c,lo,hi)=>{if(c>a&&hi>lo)b.box(q.u,(lo+hi)/2,(a+c)/2,.12,hi-lo,c-a,'#858e84',24);};
    for(const row of[{base:4.2,top:8.1,lo:4.85,hi:7.35},{base:8.1,top:H.low,lo:8.75,hi:10.95}]){let a=q.v;for(const c of cols){panel(a,c.v-c.w/2,row.base,row.top);panel(c.v-c.w/2,c.v+c.w/2,row.base,row.lo);panel(c.v-c.w/2,c.v+c.w/2,row.hi,row.top);a=c.v+c.w/2;b.box(q.u+.20,(row.lo+row.hi)/2,c.v,.05,row.hi-row.lo-.12,c.w-.1,'#687e80',5);for(const z of[c.v-c.w/2,c.v,c.v+c.w/2])b.box(q.u-.04,(row.lo+row.hi)/2,z,.18,row.hi-row.lo,.065,'#783d30',24);for(const y of[row.lo,row.hi-.52,row.hi])b.box(q.u-.04,y,c.v,.18,.065,c.w,'#783d30',24);b.box(q.u-.08,row.lo-.10,c.v,.22,.17,c.w+.2,'#d5d8cb',24);}panel(a,q.v+q.len,row.base,row.top);}
    const dw=2.8;panel(q.v,mid-dw/2,0,4.2);panel(mid+dw/2,q.v+q.len,0,4.2);
    if(q.south){const centre=2.35,radius=dw/2,g=new G.Geometry();for(let k=0;k<28;k++){const a=-Math.PI/2+k*Math.PI/28,c=a+Math.PI/28,va=mid+radius*Math.sin(a),vc=mid+radius*Math.sin(c),ha=centre+radius*Math.cos(a),hc=centre+radius*Math.cos(c);g.quad(vertex(q.u-.02,ha,va),vertex(q.u-.02,hc,vc),vertex(q.u-.02,4.2,vc),vertex(q.u-.02,4.2,va));b.beam([q.u-.10,ha,va],[q.u-.10,hc,vc],.12,'#a6aa98',24);}add('041-southwest-ground-arch-masonry',g,'#858e84',24,id);b.box(q.u+.22,1.82,mid,.05,3.60,2.66,'#617a77',5);}
    else{panel(mid-dw/2,mid+dw/2,3.45,4.2);b.box(q.u+.22,1.75,mid,.05,3.4,2.66,'#617a77',5);}
    for(const z of[mid-dw/2,mid,mid+dw/2])b.box(q.u-.06,1.7,z,.17,3.4,.08,'#783d30',24);
    b.box(q.u-.77,4.18,mid,1.58,.25,8.5,'#c5c4b2',24);
    for(const z of[mid-4.10,mid-1.37,mid+1.37,mid+4.10]){b.box(q.u-1.48,4.80,z,.23,1.3,.23,'#d2cebb',24);b.box(q.u-1.48,5.48,z,.27,.16,.27,'#d2cebb',24);}
    for(const z of[mid-2.74,mid,mid+2.74]){b.box(q.u-1.45,4.75,z,.17,.94,2.57,'#c5c4b2',24);b.box(q.u-1.55,4.75,z,.025,.70,2.29,'#b7bbaa',24);}for(const z of[mid-4.12,mid+4.12])b.box(q.u-.73,4.75,z,1.45,.94,.16,'#c5c4b2',24);
    for(const z of[mid-5.5,mid+5.5]){b.box(q.u-.06,11.08,z,.18,.16,1.5,'#d5d8cb',24);b.box(q.u-.06,4.68,z,.18,.14,1.45,'#d5d8cb',24);}
    for(const c of[{v:mid-2.7,w:2.35,h:11.35},{v:mid,w:3.25,h:11.85},{v:mid+2.7,w:2.35,h:11.35}]){b.box(q.u-.38,c.h-.16,c.v,.67,.24,c.w-.05,'#713e2d',24);b.box(q.u-.63,c.h+.01,c.v,.23,.10,c.w+.18,'#466b59',24);const g=new G.Geometry(),rise=t=>c.h+.12+.30*Math.pow(Math.abs(t),5);for(let k=0;k<24;k++){const a=-1+k/12,z=a+1/12;g.quad(vertex(q.u-1.10,rise(a),c.v+a*c.w/2),vertex(q.u-1.10,rise(z),c.v+z*c.w/2),vertex(q.u-.05,rise(z)+.28,c.v+z*c.w/2),vertex(q.u-.05,rise(a)+.28,c.v+a*c.w/2));}add('041-small-west-wall-rooflet-'+q.name+'-'+c.v,g,C.roof,2,id);for(let z=-c.w/2;z<=c.w/2;z+=.23){const y=rise(2*z/c.w);b.beam([q.u-1.12,y+.03,c.v+z],[q.u-.05,y+.31,c.v+z],.046,'#929e96',2);b.box(q.u-.68,c.h-.04,c.v+z,.45,.07,.10,'#466b59',24);}}
    b.box(q.u,H.low-.04,mid,.27,.12,q.len+.14,'#d5d8cb',24);
   });
  });
  return{strategy:'building041-v46',minimumAboveGroundFloors:5,basementPresent:true,topFloorFormVerified:false,westTopWindowBandVerified:true,sourceOutline:true,westLowRoofs:2,eastLowRoof:true,mainRoofNorthSouth:true,entranceDirectionVerified:true,decoratedEndDirectionVerified:true,entranceFace:'west',decoratedFaces:['northwest-wing-west','southwest-wing-west'],heightMeasured:false,eastFacadeStillUnverified:true,roofDimensionsFitted:true};
 }
 reg('Building041',{id:ID,render,world,local,pieces,heights:H,entrances,mainRoofBox});
}

/* --- 042 --- */
{
 const ID='way/240832252',X=ctx([164.069,740.678],Math.atan2(7.606,222.494)),{O,R,world,local,vertex}=X;
 const segments=[{name:'west-annex',lo:-16,hi:0,h:3.7,rows:1,roof:'#898f86'},{name:'west-main',lo:0,hi:72.2,h:13.2,rows:4,roof:'#baa28b'},{name:'middle-west',lo:72.2,hi:94.35,h:6.4,rows:2,roof:'#929a90'},{name:'middle-centre',lo:94.35,hi:121.75,h:3.8,rows:1,roof:'#8b948b'},{name:'middle-east',lo:121.75,hi:143.2,h:6.4,rows:2,roof:'#959d92'},{name:'east-main',lo:143.2,hi:224,h:14.0,rows:4,roof:'#a3aaa0'}];
 const entrance={u:-9.05,v:0,width:2.5,sill:.45,face:'south',annexOnly:true};
 function pierMortar(){
  const g=new G.Geometry(),half=.22,back=-.17,front=.33,t=.008,row=.17,face=(x0,x1,y0,y1,z)=>g.quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]);
  for(let y=row;y<3.7;y+=row){face(-half,half,y-t/2,y+t/2,front+.003);for(const x of[-half,half])g.quad([x,y-t/2,back],[x,y-t/2,front],[x,y+t/2,front],[x,y+t/2,back]);}
  for(let i=0;i<Math.ceil(3.7/row);i++){const lo=i*row+t/2,hi=Math.min(3.7,(i+1)*row-t/2);for(const x of(i%2?[-.11,.11]:[0]))face(x-t/2,x+t/2,lo,hi,front+.004);for(const x of[-half,half]){const z=i%2?.08:-.05;g.quad([x,lo,z-t/2],[x,lo,z+t/2],[x,hi,z+t/2],[x,hi,z-t/2]);}}return g;
 }
 function render(b,f,add){
  const id=f.properties.pickId;b.id=id;const grp=(name,fn)=>group(b,'042',name,fn);
  const sourceRing=F.polygons(f.geometry)[0][0],ring=[world(0,0),...sourceRing.slice(2,-1),sourceRing[0],world(0,-8.5),world(-16,-8.5),world(-16,0),world(0,0)],polygons=[[ring]],raw=ring.map(local),positive=F.area(ring)>0;
  for(const q of segments){
   const roof=new G.Geometry();for(const pg of polygons)for(const tri of F.capTriangles(pg)){let p=clip(clip(tri.map(local),0,q.lo,true),0,q.hi,false);for(let k=1;k<p.length-1;k++)roof.tri(...[p[0],p[k],p[k+1]].map(p=>vertex(p[0],q.h,p[1])));}add('042-flat-roof-'+q.name,roof,q.roof,24,id);
   for(let i=1;i<ring.length;i++){let a=ring[i-1],c=ring[i];if(positive)[a,c]=[c,a];const la=local(a),lc=local(c),du=lc[0]-la[0];let lo=0,hi=1;if(Math.abs(du)<1e-9){if(la[0]<q.lo||la[0]>q.hi)continue;}else{const ts=[(q.lo-la[0])/du,(q.hi-la[0])/du].sort((a,b)=>a-b);lo=Math.max(0,ts[0]);hi=Math.min(1,ts[1]);if(hi<=lo)continue;}const start=la.map((x,j)=>x+(lc[j]-x)*lo),end=la.map((x,j)=>x+(lc[j]-x)*hi);a=world(...start);c=world(...end);const dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz);if(len<.01)continue;const south=Math.abs(start[1])+Math.abs(end[1])<.1,station=q.name==='west-annex'&&south;
    b.local(a[0],0,a[1],Math.atan2(-dz,dx),()=>grp(q.name+'-facade-'+i,()=>{
     const wall=station?'#77796f':'#b2b5a8',frame=station?'#9b3b2d':'#77877f',floor=q.h/q.rows,panel=(s,e,lo,hi)=>{if(e>s&&hi>lo)b.box((s+e)/2,(lo+hi)/2,-.045,e-s,hi-lo,.09,wall,24);},count=Math.max(1,Math.round(len/(station?3.3:3.7))),spacing=len/count;
     for(let fl=0;fl<q.rows;fl++){const base=fl*floor,holes=[];for(let j=0;j<count;j++){const x=(j+.5)*spacing,w=Math.min(station?2.4:1.65,spacing*.62);if(x-w/2<.15||x+w/2>len-.15)continue;holes.push({s:x-w/2,e:x+w/2,lo:base+(station?.45:.85),hi:base+floor-.65});}
      if(station){const x=(entrance.u-start[0])/(end[0]-start[0])*len,s=x-entrance.width/2,e=x+entrance.width/2;for(let k=holes.length-1;k>=0;k--)if(holes[k].e>s-.25&&holes[k].s<e+.25)holes.splice(k,1);holes.push({s,e,lo:.45,hi:3.08,door:true});}
      holes.sort((a,b)=>a.s-b.s);let cursor=0;for(const h of holes){panel(cursor,h.s,base,base+floor);panel(h.s,h.e,base,h.lo);panel(h.s,h.e,h.hi,base+floor);const x=(h.s+h.e)/2,w=h.e-h.s,hh=h.hi-h.lo,cy=(h.hi+h.lo)/2,set=h.door?.95:.28;for(const xx of[h.s,h.e])b.box(xx,cy,-set/2,.10,hh,set,frame,24);for(const yy of[h.lo,h.hi])b.box(x,yy===h.lo?yy-.05:yy+.05,-set/2,w,.10,set,frame,24);b.box(x,cy,-set,w-.10,hh-.10,.05,h.door?'#617d78':'#6c807d',5);if(station&&!h.door){for(const xx of[x-w*.32,x+w*.32])b.box(xx,cy,-set+.045,.045,hh,.055,frame,24);for(const yy of[cy-hh*.3,cy,cy+hh*.3])b.box(x,yy,-set+.045,w,.045,.055,frame,24);for(const side of[-1,1]){b.box(x+side*w*.17,cy,-set+.045,.035,hh*.4,.055,frame,24);b.box(x+side*w*.25,cy+side*hh*.2,-set+.045,w*.17,.035,.055,frame,24);}}else b.box(x,cy,-set+.045,.055,hh,.065,frame,24);cursor=h.e;}panel(cursor,len,base,base+floor);if(!station)b.box(len/2,base+floor-.10,.025,len,.20,.16,'#ced1c4',24);
     }b.box(len/2,q.h-.06,.035,len,.12,.22,'#bac1b1',24);
    }));
   }
  }
  for(let i=1;i<segments.length;i++){const x=segments[i].lo,ys=[];for(let k=1;k<raw.length;k++){const a=raw[k-1],c=raw[k];if((a[0]<=x&&c[0]>=x)||(c[0]<=x&&a[0]>=x))if(Math.abs(c[0]-a[0])>1e-9)ys.push(a[1]+(c[1]-a[1])*(x-a[0])/(c[0]-a[0]));}if(ys.length<2)continue;const lo=Math.min(segments[i-1].h,segments[i].h),hi=Math.max(segments[i-1].h,segments[i].h),g=new G.Geometry();g.quad(vertex(x,lo,Math.min(...ys)),vertex(x,hi,Math.min(...ys)),vertex(x,hi,Math.max(...ys)),vertex(x,lo,Math.max(...ys)));add('042-height-junction-'+i,g,'#a8b0a2',24,id);}
  b.local(O[0],0,O[1],R,()=>grp('annex-south-entry',()=>{
   const x=entrance.u;
   b.box(x,.225,-.05,3.1,.45,2.1,'#b5bdae',24);for(let k=0;k<3;k++){const h=.15*(k+1);b.box(x,h/2,2.15-k*.5,2.65,h,.51,'#b5bdae',24);}
   for(const side of[-1,1]){const a=x+side*1.48,w=.32,p=[a-w/2,a+w/2],g=new G.Geometry();g.quad(vertex(p[0],0,2.4),vertex(p[1],0,2.4),vertex(p[1],.45,.9),vertex(p[0],.45,.9));g.tri(vertex(p[0],0,.9),vertex(p[0],0,2.4),vertex(p[0],.45,.9));g.tri(vertex(p[1],0,2.4),vertex(p[1],0,.9),vertex(p[1],.45,.9));g.quad(vertex(p[0],0,.9),vertex(p[1],0,.9),vertex(p[1],.45,.9),vertex(p[0],.45,.9));g.quad(vertex(p[0],0,2.4),vertex(p[1],0,2.4),vertex(p[1],0,.9),vertex(p[0],0,.9));add('042-step-cheek-'+side,g,'#c3c9ba',24,id);}
   for(const side of[-1,1]){b.box(x+side*1.65,1.85,.08,.44,3.7,.50,'#6d756c',24);grp('pier-mortar',()=>b.mesh('042-pier-mortar',b.geo('042-pier-mortar',pierMortar),x+side*1.65,0,0,1,1,1,'#a7a69a',24));grp('red-door-jamb',()=>b.box(x+side*1.34,1.765,.065,.18,2.63,.22,'#9d342a',24));b.box(x+side*1.65,2.48,.40,.18,.48,.18,'#3e4c47',24);b.box(x+side*1.65,2.48,.51,.13,.33,.035,'#c6d8c1',5);}
   b.box(x,3.39,.10,3.5,.64,.55,'#9d342a',24);b.box(x,3.36,.42,2.45,.52,.07,'#543629',24);b.sign('南门驿站',x,3.36,.47,2.38,.48,0);
   const canopy=new G.Geometry(),ribs=new G.Geometry(),height=(u,v)=>4.22-.37*(v+.45)/1.5+.38*Math.pow(Math.abs(u)/2.35,6)*Math.pow((v+.45)/1.5,3),pt=(u,v,extra=0)=>vertex(x+u,height(u,v)+extra,v);
   for(let j=0;j<8;j++)for(let i=0;i<32;i++){const u=-2.35+i*4.7/32,v=-.45+j*1.5/8;canopy.quad(pt(u,v),pt(u+4.7/32,v),pt(u+4.7/32,v+1.5/8),pt(u,v+1.5/8));}
   for(let i=0;i<40;i++){const u=-2.30+i*4.6/39;for(let j=0;j<8;j++){const v=-.45+j*1.5/8;ribs.quad(pt(u-.025,v,.025),pt(u+.025,v,.025),pt(u+.025,v+1.5/8,.025),pt(u-.025,v+1.5/8,.025));}}
   add('042-annex-door-curved-canopy',canopy,'#727f79',2,id);add('042-annex-door-tile-ribs',ribs,'#a8afa3',2,id);
   b.box(x,3.82,.12,4.0,.32,.55,'#91392e',24);const support=new G.Geometry();for(let i=2;i<30;i++){const u=-2.35+i*4.7/32,du=4.7/32,a=pt(u,-.45,-.001),c=pt(u+du,-.45,-.001),d=pt(u+du,-.2625,-.001),e=pt(u,-.2625,-.001),low=p=>[p[0],3.65,p[2]];support.quad(a,c,d,e);support.quad(low(a),low(c),c,a);support.quad(low(d),low(e),e,d);support.quad(low(e),low(a),a,e);support.quad(low(c),low(d),d,c);}add('042-canopy-back-support',support,'#6d756c',24,id);
   for(let u=-1.9;u<2;u+=.24){b.box(x+u,3.75,.42,.12,.14,.5,'#355b47',24);b.box(x+u,3.82,.58,.18,.08,.8,'#95402e',24);}
  }));
  return{strategy:'building042-v46',flatRoofSegments:6,westAnnexFloors:1,westMainTotalFloors:null,eastMainTotalFloors:null,westAnnexSouthDoorVerified:true,mainEntrancesVerified:false,heightMeasured:false};
 }
 reg('Building042',{id:ID,render,world,local,segments,entrance,pierMortar});
 const f=Y.CAMPUS?.features?.find(f=>f.properties.id===ID);if(f){const p=f.properties,q=world(entrance.u,0);p.displayBounds46=[147.5,0,714.374,386.563,14,744];p.frontObservation46={target:[q[0],2.15,q[1]+.65],bounds:[q[0]-3.1,0,q[1]-1.1,q[0]+3.1,4.5,q[1]+2.5],yaw:R,elevation:.16};p.architecture={...p.architecture,summary:'南门旁一层西配楼为驿站；主楼沿街向东延伸'};p.scopeNote='驿站西配楼按多角度街景补至主楼西侧，入口及门前短阶靠近南门东翼；原始地图楼组轮廓保留，配楼范围与高度为参考拟合、非实测。主楼未见门口细部仍待证。';}
}

/* --- 043 May Fourth Sports Center --- */
{
 const ID='way/240832253',X=ctx([182.329,572.683],Math.atan2(.989,19.677)),{O,R,world,local,pieces,vertex}=X;
 function entryDoor(b,o){
  const x=o.x,lo=o.lo,hi=o.hi,w=o.w,split=hi-.82,y=(lo+split)/2,box=(part,x,y,z,w,h,d,c,mat=24)=>b.mesh('043-door-'+part,b.geo('box',G.box),x,y,z,w,h,d,c,mat),frame='#3f5b53',glass='#637e79';
  for(const xx of[x-w/2+.045,x+w/2-.045])box('jamb-reveal',xx,(lo+hi)/2,-.16,.09,hi-lo,.24,'#dddcd0');
  box('head-reveal',x,hi-.045,-.16,w,.09,.24,'#dddcd0');
  for(const xx of[x-w/2+.07,x-.97,x,x+.97,x+w/2-.07])box('frame',xx,y,-.19,.055,split-lo,.10,frame);
  for(const yy of[lo+.035,split,hi-.035])box('rail',x,yy,-.19,w-.09,.07,.10,frame);
  for(const xx of[x-w/2+.07,x-.97,x+.97,x+w/2-.07])box('transom-mullion',xx,(split+hi)/2,-.19,.055,hi-split,.10,frame);
  for(const[a,c]of[[-w/2+.10,-1.005],[-.935,-.035],[.035,.935],[1.005,w/2-.10]])box('pane',x+(a+c)/2,y,-.23,c-a,split-lo-.08,.04,glass,5);
  for(const[a,c]of[[-w/2+.10,-1.005],[-.935,.935],[1.005,w/2-.10]])box('transom-pane',x+(a+c)/2,(split+hi)/2,-.23,c-a,hi-split-.08,.04,glass,5);
  for(const xx of[x-.12,x+.12]){box('pull',xx,lo+1.05,-.095,.028,.42,.035,'#b4beb4',29);for(const yy of[lo+.88,lo+1.22])box('pull-mount',xx,yy,-.14,.028,.028,.08,'#b4beb4',29);}
 }
 function roadApron(road){if(!road)return null;const[a,c]=road.geometry.coordinates.map(local),dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),half=road.properties.width/2,offset=[dz/len*half,-dx/len*half],edge=v=>[a[0]+offset[0]+(v-a[1]-offset[1])*dx/dz,v];return[edge(89.286),[-3.6,89.286],[-3.6,103],edge(103)];}
 function render(b,f,add){
  const id=f.properties.pickId;b.id=id;const grp=(name,fn)=>group(b,'043',name,fn);
  for(const q of[{name:'long-main',box:[-.2,0,15.2,98.283],h:10.7},{name:'south-low',box:[-.2,98.283,19.75,131.81],h:6.3},{name:'west-entry-high',box:[-3.45,85.786,5.2,98.283],h:13.6}]){const g=new G.Geometry();for(const p of pieces(f,q.box))for(let k=1;k<p.length-1;k++)g.tri(...[p[0],p[k],p[k+1]].map(p=>vertex(p[0],q.h,p[1])));add('043-flat-roof-'+q.name,g,'#aaa99a',24,id);}
  function face(name,u,v,angle,len,h,opens){const p=world(u,v);b.local(p[0],0,p[1],R+angle,()=>grp(name,()=>{
   const panel=(s,e,lo,hi)=>{if(e>s+1e-6&&hi>lo+1e-6)b.box((s+e)/2,(hi+lo)/2,-.055,e-s,hi-lo,.11,'#dddcd0',24);},cuts=[0,h,...opens.flatMap(o=>[o.lo,o.hi])].filter(y=>y>=0&&y<=h).sort((a,b)=>a-b);
   for(let j=1;j<cuts.length;j++){const lo=cuts[j-1],hi=cuts[j],os=opens.filter(o=>o.lo<hi-1e-6&&o.hi>lo+1e-6).sort((a,b)=>a.x-b.x);let x=0;for(const o of os){panel(x,Math.max(x,o.x-o.w/2),lo,hi);x=Math.max(x,o.x+o.w/2);}panel(x,len,lo,hi);}
   for(const o of opens){if(o.air)continue;if(o.door){entryDoor(b,o);continue;}const w=o.w,hh=o.hi-o.lo,y=(o.lo+o.hi)/2;b.box(o.x,y,-.23,w-.08,hh-.08,.04,'#637e79',5);for(const x of[o.x-w/2,o.x+w/2])b.box(x,y,-.075,.055,hh,.15,'#3f5b53',24);for(const yy of[o.lo,o.hi])b.box(o.x,yy,-.075,w,.055,.15,'#3f5b53',24);const n=o.grille?Math.ceil(w/.18):Math.max(1,Math.round(w/.7));for(let k=1;k<n;k++)b.box(o.x-w/2+w*k/n,y,-.025,.025,hh,.09,o.grille?'#c6ccbc':'#3f5b53',24);if(!o.grille)b.box(o.x,o.hi-.55,-.025,w,.035,.09,'#3f5b53',24);}
   b.box(len/2,h-.10,0,len,.20,.22,'#e8e6d9',24);
  }));}
  const pairRows=(len,lo,hi,step=6.3)=>{const os=[];for(let x=2.4;x<len-1.5;x+=step)for(const off of[-.78,.78])os.push({x:x+off,w:1.1,lo,hi});return os;};
  face('east-upper',15.2,98.283,Math.PI/2,98.283,10.7,[...pairRows(98.283,8.0,10.05),...pairRows(98.283,4.9,6.65)]);
  const grills=[];for(let x=2.5;x<97;x+=6.3)grills.push({x,w:4.2,lo:.45,hi:2.55,grille:true});
  face('east-under-stands',19.73,98.283,Math.PI/2,98.283,3.05,grills);face('west-main',0,0,-Math.PI/2,85.786,10.7,[...pairRows(85.786,4.5,6.4),...pairRows(85.786,7.9,9.9)]);
  face('west-south',-.14,98.283,-Math.PI/2,33.52,6.3,pairRows(33.52,3.7,5.4));face('east-south',19.74,131.8,Math.PI/2,33.517,6.3,pairRows(33.517,3.2,5.3));face('north-end',15.2,0,Math.PI,15.2,10.7,[]);
  {const g=new G.Geometry(),p=[[15.2,0],[19.73,0],[19.73,3.05],[18.865,3.05],[18.865,3.39],[18.085,3.39],[18.085,3.73],[17.305,3.73],[17.305,4.07],[16.525,4.07],[16.525,4.41],[15.2,4.41]];for(let i=1;i<p.length-1;i++)g.tri(...[p[0],p[i+1],p[i]].map(q=>vertex(q[0],q[1],0)));add('043-north-low-stand-closure',g,'#dddcd0',24,id);}
  face('south-end',-.134,131.8,0,19.873,6.3,[]);face('south-step',0,98.283,0,15.2,10.7,[{x:7.6,w:15.2,lo:0,hi:6.3,air:true}]);
  face('west-entrance',-3.44,85.786,-Math.PI/2,12.497,13.6,[{x:5.9,w:3.2,lo:.45,hi:3.7,door:true},{x:10.3,w:1.25,lo:1.4,hi:3.3},{x:10.3,w:1.15,lo:4.5,hi:6.2},{x:5.9,w:3.3,lo:7.0,hi:9.1},{x:10.3,w:1.15,lo:7.0,hi:9.1},{x:5.9,w:3.3,lo:10,hi:12.1},{x:10.3,w:1.15,lo:10,hi:12.1}]);
  face('entry-north-return',5.2,85.786,Math.PI,8.64,13.6,[]);face('entry-south-return',-3.44,98.283,0,8.64,13.6,[]);face('entry-upper-east',5.2,98.283,Math.PI/2,12.497,13.6,[{x:6.2485,w:12.497,lo:0,hi:10.7,air:true}]);
  b.local(O[0],0,O[1],R,()=>{
   grp('east-seating',()=>{for(let row=0;row<5;row++){const u=19.25-row*.78,h=3.05+row*.34;b.box(u,h-.17,49.1415,.79,.34,98.283,'#d0d0c2',24);for(let v=1;v<97.5;v+=.83){if((v%12.6)<1.5)continue;b.box(u,h+.09,v,.56,.16,.58,'#3996bd',24);b.box(u-.25,h+.30,v,.08,.45,.58,'#378ab0',24);}}});
   grp('east-central-terrace',()=>{b.box(17.3,4.84,55.0,4.2,.24,27.0,'#dddccc',24);b.box(17.15,7.36,55.0,4.5,.18,29.0,'#e0dfd1',24);for(const v of[42,49,56,63,68])b.box(19.1,6.11,v,.18,2.32,.20,'#d7d7c9',24);for(const y of[5.32,5.7,6.05])b.box(19.35,y,55,.055,.045,27,'#c9d0c2',24);for(let v=41.5;v<=68.5;v+=2)b.box(19.35,5.49,v,.05,1.12,.05,'#c9d0c2',24);});
   grp('terrace-front-wall',()=>b.box(19.35,4.55,55,.18,.82,27,'#dddccc',24));
   grp('west-entry-apron',()=>{const v=91.686;b.box(-3.32,.225,v,.28,.45,3.2,'#bcbfb4',24);b.box(-4.4,.225,v,2.0,.45,4.6,'#bcbfb4',24);b.box(-4.55,3.95,v,2.4,.18,6.0,'#e1e0d4',24);for(let k=0;k<3;k++){const h=(k+1)*.15;b.box(-6.35+k*.48,h/2,v,.49,h,4.8,'#bcbfb4',24);}const g=new G.Geometry();g.quad(vertex(-5.2,.45,93.986),vertex(-3.6,.45,93.986),vertex(-3.6,.03,101.5),vertex(-5.2,.03,101.5));add('043-west-ramp-slope',g,'#b9bdb1',24,id);for(const u of[-5.2,-3.6]){b.beam([u,1.35,93.986],[u,.93,101.5],.045,'#aebaae',24);b.beam([u,.98,93.986],[u,.56,101.5],.035,'#aebaae',24);for(let j=0;j<=6;j++){const z=93.986+(101.5-93.986)*j/6,y=.45-.42*j/6;b.box(u,y+.45,z,.04,.9,.04,'#aebaae',24);}}});
  });
  const apron=roadApron(Y.CAMPUS?.features.find(q=>q.properties.id==='way/1101754965'));
  if(apron){const g=new G.Geometry();g.quad(...apron.map(p=>vertex(p[0],.025,p[1])).reverse());add('043-road-entry-paving',g,'#b9bdb1',24,id);}
  const wp=world(-3.56,85.786);b.local(wp[0],0,wp[1],R-Math.PI/2,()=>grp('west-sign',()=>{const mesh=b.mesh;b.mesh=function(key,g,x,y,z,sx,sy,sz,color,mat,part,r,uv){if(key==='plane'&&mat===8&&uv){const[u,v,w,h]=uv;return mesh.call(this,key,g,x,y,z,sx*.25,sy*.75,sz,color,mat,part,r,[u+w*.375,v+h*.125,w*.25,h*.75]);}return mesh.apply(this,arguments);};try{[...'五四体育活动中心'].forEach((ch,i)=>b.lettering(ch,8.75,11.6-i*.85,.04,.58,.66,0,'#b49a56'));}finally{b.mesh=mesh;}}));
  return{strategy:'building043-v46',formalFloorsKnown:false,flatRoofZones:3,eastStands:true,westEntrance:true,entryVisibleLevels:4,mainUniformFourFloors:false,allEntrancesVerified:false};
 }
 reg('Building043',{id:ID,render,world,local,pieces,roadApron});
}

BK.registerZone('m2b-west-central',zoneSpecs);
A.render=function(b,f,add){const fn=builders.get(f?.properties?.id);return fn?fn(b,f,add):previous(b,f,add);};
})(YY);
