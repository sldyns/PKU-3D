/* Consolidated offline zone: South & East Buildings (bc-3, bc-4, bc-5, 109-145, 159-983) */
;
(function(Y){'use strict';
 const A=Y.Architecture30,F=Y.Footprints,G=Y.Geo,M=Y.M,BK=Y.BuilderKit,CK=Y._CK;
 function splitWallsByY(g,yA,yB){
  const lo=new G.Geometry(),mid=new G.Geometry(),hi=new G.Geometry();
  const clip=(poly,fn)=>{const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],c=poly[(i+1)%poly.length],da=fn(a),dc=fn(c);if(da>=0)out.push(a);if((da>=0)!==(dc>=0)){const t=da/(da-dc);out.push(a.map((v,k)=>v+t*(c[k]-v)));}}return out;};
  const emit=(dst,poly)=>{for(let j=1;j<poly.length-1;j++)for(const v of[poly[0],poly[j],poly[j+1]])dst.v.push(...v);};
  for(let i=0;i<g.v.length;i+=24){const tri=[0,8,16].map(k=>Array.from(g.v.slice(i+k,i+k+8))),pLo=clip(tri,v=>yA-v[1]),rem=clip(tri,v=>v[1]-yA),pMid=clip(rem,v=>yB-v[1]),pHi=clip(rem,v=>v[1]-yB);if(pLo.length>=3)emit(lo,pLo);if(pMid.length>=3)emit(mid,pMid);if(pHi.length>=3)emit(hi,pHi);}
  return{lo,mid,hi};
 }

 // --- 167 ---
 {const previous=A.render,ID='way/876533990';
  A.render=function(b,f,add){if(f.properties.id!==ID)return previous.call(this,b,f,add);
   const ring=f.geometry.coordinates[0],a=ring[1],c=ring[2],dx=c[0]-a[0],dz=c[1]-a[1],length=Math.hypot(dx,dz),height=f.properties.height,original=b.window,owned=Object.prototype.hasOwnProperty.call(b,'window');let omitted=0;
   b.window=function(x,y,z,...args){const along=((x-a[0])*dx+(z-a[1])*dz)/length,distance=Math.abs((x-a[0])*dz-(z-a[1])*dx)/length;if(distance<.12&&along>=0&&along<=length&&y>=height*.5){omitted++;return;}return original.call(this,x,y,z,...args);};
   try{return{...A.footprint(b,f,add),strategy:'building167-observed-upper-west-gable',omittedTemplateWindows:omitted,sourceOutline:true,heightMeasured:false,storeysVerified:false,lowerWestWallVerified:false,otherFacadesVerified:false};}finally{if(owned)b.window=original;else delete b.window;}
  };Y.Building167={id:ID,scope:'upper-west-gable-template-windows-only',observationDates:['2015-03-29','2016-01-07'],heightMeasured:false};
 }

 // --- 176 + pick 901 ---
 {const previous=A.render,ID='way/916931889',EAVE=9.6,EDGE=.70,RISE=.45;
  function render(b,f,add){const g=f.geometry,id=f.properties.pickId,ring=g.coordinates[0].slice(0,-1),sign=F.area(g.coordinates[0])>0?1:-1;
   const es=ring.map((p,i)=>{const c=ring[(i+1)%ring.length],len=Math.hypot(c[0]-p[0],c[1]-p[1]),ux=(c[0]-p[0])/len,uz=(c[1]-p[1])/len;return{a:p,c,len,ux,uz,nx:uz*sign,nz:-ux*sign};});
   add('176-t-body',F.walls(g,.30,EAVE),'#d0d0c8',24,id);add('176-t-plinth',F.walls(g,.03,.30),'#aaa99e',10,id);add('176-original-t-flat-roof',F.surface(g,EAVE),'#777c72',22,id);
   const old=[b.origin,b.rotation,b.id,b.anim];b.id=id;b.anim=0;
   const local=(e,fn)=>b.local(e.a[0],0,e.a[1],-Math.atan2(e.uz,e.ux),fn),window=(e,t,cy,w,h,panes=2)=>local(e,()=>{b.box(t,cy,.042,w,h,.065,'#617978',5);for(let j=0;j<=panes;j++)b.box(t-w/2+w*j/panes,cy,.084,.055,h+.08,.09,'#e4e2d8',24);for(const yy of[cy-h/2,cy+h/2])b.box(t,yy,.084,w+.10,.07,.09,'#e4e2d8',24);});
   try{
    for(let k=0;k<es.length;k++){const e=es[k];
     if(k===3){const stride=e.len/4;for(let floor=0;floor<3;floor++){const base=.30+floor*3.05;for(let j=0;j<4;j++){const mid=j===1||j===2;window(e,(j+.5)*stride,base+1.78,mid?2.36:1.90,1.60,mid?3:2);}if(floor>0)local(e,()=>{for(const j of[1,2])b.box((j+.5)*stride,base+.43,.072,stride-.09,.78,.12,'#ad6756',24);});}local(e,()=>{for(const t of[0,e.len])b.box(t,EAVE/2,.06,.20,EAVE,.14,'#ece8dc',24);});}
     else if(k===2||k===4){const t=k===2?1.10:e.len-1.10;for(let floor=0;floor<3;floor++)window(e,t,.30+floor*3.05+1.78,.62,1.60,1);}
     else if(e.len>=3.4){const count=Math.max(1,Math.floor(e.len/4.35)),stride=e.len/count;for(let floor=0;floor<3;floor++)for(let j=0;j<count;j++)window(e,(j+.5)*stride,.55+(EAVE-.55)/3*(floor+.52),Math.min(2.75,stride*.68),1.88);}
     local(e,()=>b.box(e.len/2,EAVE-.10,.015,e.len,.20,.24,'#e1ded2',24));
    }
    const cross=(u,v)=>u[0]*v[1]-u[1]*v[0],inner=ring.map((p,i)=>{const a=es[(i+es.length-1)%es.length],c=es[i],p1=[p[0]-a.nx*EDGE,p[1]-a.nz*EDGE],p2=[p[0]-c.nx*EDGE,p[1]-c.nz*EDGE],u=[a.ux,a.uz],v=[c.ux,c.uz],t=cross([p2[0]-p1[0],p2[1]-p1[1]],v)/cross(u,v);return[p1[0]+u[0]*t,p1[1]+u[1]*t];}),cap=new G.Geometry(),innerWall=new G.Geometry(),pt=(p,y)=>[p[0],y,p[1]],tri=(a,c,d)=>{if((c[2]-a[2])*(d[0]-a[0])-(c[0]-a[0])*(d[2]-a[2])<0)[c,d]=[d,c];cap.tri(a,c,d);};
    for(let i=0;i<ring.length;i++){const j=(i+1)%ring.length,a=pt(ring[i],EAVE+.03),c=pt(ring[j],EAVE+.03),d=pt(inner[j],EAVE+RISE),e=pt(inner[i],EAVE+RISE);tri(a,c,d);tri(a,d,e);innerWall.quad(pt(inner[i],EAVE),pt(inner[j],EAVE),d,e);}
    add('176-observed-shallow-perimeter-cap',cap,'#a18476',19,id);add('176-inner-cap-upstand',innerWall,'#b4b3a6',24,id);
   }finally{[b.origin,b.rotation,b.id,b.anim]=old;}
   return{id:ID,strategy:'building176-three-floor-v46',sourceOutline:true,officialFloors:3,structuralRoofVerified:true,heightMeasured:false,heightFit:EAVE,roofEdgeRiseFit:RISE,roofEdgeWidthFit:EDGE,southProjectionPhotoDate:'2019-02-24',southBalconyStripsObserved:2,facadesVerified:false,entranceVerified:false,currentTileColourVerified:false,limits:'2019 south facade and perimeter cap shape are attributable; three floors and flat structural roof confirmed in 2025. Exact dimensions, present material, entrance and unseen elevations remain open.'};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):previous(b,f,add);};Y.Building176={id:ID,render,heightFit:EAVE,roofEdgeWidthFit:EDGE,roofEdgeRiseFit:RISE};
  const prior901=A.render;
  A.render=function(b,f,add){if(f.properties.pickId!==901||f.properties.id!==ID)return prior901.call(this,b,f,add);
   const ring=f.geometry.coordinates[0],a=ring[2],z=ring[3],len=Math.hypot(z[0]-a[0],z[1]-a[1]),u=[(z[0]-a[0])/len,(z[1]-a[1])/len],n=[-u[1],u[0]],original=b.e.add,close=(x,y)=>Math.abs(x-y)<.002;let changed=0;
   b.e.add=function(k,g,m,c,p,uv){if(p[1]!==901)return original.call(this,k,g,m,c,p,uv);const w=Math.hypot(m[0],m[1],m[2]),h=Math.hypot(m[4],m[5],m[6]),t=(m[12]-a[0])*u[0]+(m[14]-a[1])*u[1],d=(m[12]-a[0])*n[0]+(m[14]-a[1])*n[1];let width,shift;
    if(w&&Math.abs((m[0]*u[0]+m[2]*u[1])/w-1)<1e-5){if(p[0]===5&&close(t,1.10)&&close(d,.042)&&close(m[13],2.08)&&close(w,.62)&&close(h,1.60))width=1.80;if(p[0]===24&&close(d,.084)){if(close(t,1.10)&&(close(m[13],1.28)||close(m[13],2.88))&&close(w,.72)&&close(h,.07))width=1.90;if(close(m[13],2.08)&&close(w,.055)&&close(h,1.68)&&(close(t,.79)||close(t,1.41)))shift=(t<1.10?-1:1)*(.90-.31);}}
    if(width!==undefined||shift!==undefined){const out=new Float32Array(m);if(width!==undefined)for(const i of[0,1,2])out[i]*=width/w;if(shift!==undefined){out[12]+=u[0]*shift;out[14]+=u[1]*shift;}changed++;return original.call(this,k,g,out,c,p,uv);}
    return original.call(this,k,g,m,c,p,uv);
   };
   let result;try{result=prior901.call(this,b,f,add);}finally{b.e.add=original;}return{...result,westGroundReturnWindowPhotoVerified:true,westGroundReturnWindowWidthFit:1.80,westGroundReturnWindowChangedRecords:changed,windowDimensionsMeasured:false,entranceVerified:false};
  };
 }

 // --- 166 ---
 {const previous=A.render,ID='way/876533989';
  function render(b,f,add){const p=f.properties,result=A.footprint(b,{...f,properties:{...p,roofTreatment:'hip',architecture:{...p.architecture,strategy:'footprint'}}},(key,...args)=>{if(!key.startsWith('v30-roof-'))add(key,...args);},{key:'166-fitted-body',roof:'hip',height:15,floors:4});
   const ring=f.geometry.coordinates[0].slice(0,-1),eave=result.bodyHeight,top=15,mix=(a,c,t)=>[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t],w=mix(mix(ring[0],ring[5],.102),mix(ring[2],ring[4],.102),.5),e=mix(mix(ring[0],ring[5],.898),mix(ring[2],ring[4],.898),.5),pt=(q,h)=>[q[0],h,q[1]],roof=new G.Geometry(),wr=pt(w,top),er=pt(e,top),r=ring.map(q=>pt(q,eave)),tri=(a,c,d)=>{if((c[2]-a[2])*(d[0]-a[0])-(c[0]-a[0])*(d[2]-a[2])<0)[c,d]=[d,c];roof.tri(a,c,d);};
   tri(r[0],wr,er);tri(r[0],er,r[5]);tri(r[2],r[3],wr);tri(r[3],r[4],er);tri(r[3],er,wr);for(let i=0;i<2;i++)tri(r[i],r[i+1],wr);tri(r[4],r[5],er);
   b.id=p.pickId;b.mesh('166-pale-hip-four-faces',roof,0,0,0,1,1,1,'#9ca69f',25);
   for(let i=1,s=F.area(f.geometry.coordinates[0])>0?1:-1,pts=f.geometry.coordinates[0];i<pts.length;i++){const a=pts[i-1],c=pts[i],len=Math.hypot(c[0]-a[0],c[1]-a[1]);if(len<.5)continue;b.local((a[0]+c[0])/2,eave,(a[1]+c[1])/2,Math.atan2((c[1]-a[1])/len*s,-(c[0]-a[0])/len*s),()=>b.box(0,-.04,-.08,len+.16,.28,.26,'#b4bbb2',24));}
   b.local((wr[0]+er[0])/2,top+.06,(wr[2]+er[2])/2,-Math.atan2(er[2]-wr[2],er[0]-wr[0]),()=>b.box(0,0,0,Math.hypot(er[0]-wr[0],er[2]-wr[2])+.12,.16,.24,'#d1d8ce',25));
   return{...result,id:ID,strategy:'building166-roof-v46',roof:'hip',roofAxis:'east-west',roofShapeObserved:true,sourceOutline:true,westLowBlockExcluded:true,heightMeasured:false,storeysVerified:false,facadesVerified:false,existingDisplayEnvelopeRetained:true,limits:'Roof topology alone is directly registered. The 15 m envelope, four floors, windows and hip rise remain fitted; the west attached low building is a separate object.'};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):previous(b,f,add);};Y.Building166={id:ID,render};
 }

 // --- 156 ---
 {const previous=A.render,ID='way/876533972',O=[-790.156,-270.558],R=Math.atan2(1.876,64.821),W=Math.hypot(64.821,1.876),D=11.064;
  const H={base:.24,floor:2.94,eave:14.94,parapet:15.24},C={wall:'#aba99f',frame:'#e4e3da',glass:'#657775',roof:'#8f968c',door:'#968574',base:'#777e74'},world=BK.world(O,R),local=BK.local(O,R),stairBays=[1,6,11,16],northBayCount=20;
  function render(b,f){b.id=f.properties.pickId;const ring=f.geometry.coordinates[0].slice(0,-1).map(local),bay=W/northBayCount,mesh=(n,g,c,mat=24)=>b.mesh('156-'+n,g,0,0,0,1,1,1,c,mat),group=(n,fn)=>CK.group(b,'156-',n,fn);
   function face(name,a,c,holes){const width=Math.hypot(c[0]-a[0],c[1]-a[1]);b.local(a[0],0,a[1],-Math.atan2(c[1]-a[1],c[0]-a[0]),()=>group(name,()=>{
    const ys=[H.base,H.eave,...holes.flatMap(h=>[h.lo,h.hi])].filter((v,i,s)=>s.indexOf(v)===i).sort((a,b)=>a-b);
    for(let j=1;j<ys.length;j++){const lo=ys[j-1],hi=ys[j],cuts=holes.filter(h=>h.lo<=lo+.0001&&h.hi>=hi-.0001).sort((a,b)=>a.x-b.x);let at=0;const wall=(l,r)=>{if(r>l)b.box((l+r)/2,(lo+hi)/2,-.16,r-l,hi-lo,.32,C.wall,24);};for(const h of cuts){wall(at,h.x-h.w/2);at=h.x+h.w/2;}wall(at,width);}
    for(const h of holes){const cy=(h.lo+h.hi)/2,hh=h.hi-h.lo;b.box(h.x,cy,-.10,h.w,hh,.05,h.door?C.door:C.glass,h.door?24:5);const panes=h.stair?2:3;for(let j=0;j<=panes;j++)b.box(h.x-h.w/2+h.w*j/panes,cy,.012,.06,hh+.06,.15,C.frame,24);for(const yy of[h.lo,h.hi])b.box(h.x,yy,.015,h.w+.08,.065,.16,C.frame,24);if(!h.door)b.box(h.x,h.lo-.05,.07,h.w+.18,.09,.24,C.frame,24);}
   }));}
   b.local(O[0],0,O[1],R,()=>{
    mesh('original-footprint-base',G.polygon(ring,H.base),C.base);mesh('original-flat-roof',G.polygon(ring,H.eave),C.roof);
    const north=[];for(let i=0;i<northBayCount;i++)for(let floor=0;floor<5;floor++){const stair=stairBays.includes(i),y=H.base+floor*H.floor;north.push({x:(i+.5)*bay,w:stair?.94:1.70,lo:floor===0&&stair?H.base:y+.78,hi:y+(stair?2.40:2.20),stair,door:floor===0&&stair});}
    face('north-photo-openings',ring[3],ring[0],north.map(h=>({...h,x:W-h.x})));
    const fitted=(width,count)=>Array.from({length:count*5},(_,j)=>{const y=H.base+Math.floor(j/count)*H.floor;return{x:width*(j%count+.5)/count,w:Math.min(1.65,width/count*.58),lo:y+.82,hi:y+2.18};});
    face('south-unverified-fitted',ring[1],ring[2],fitted(W,20));face('east-partly-visible-fitted',ring[2],ring[3],fitted(D,3));face('west-unverified-fitted',ring[0],ring[1],fitted(D,3));
    group('north-white-grid',()=>{for(let j=0;j<=northBayCount;j++)b.box(j*bay,(H.base+H.eave)/2,-.055,.17,H.eave-H.base,.15,C.frame,24);for(let floor=0;floor<=5;floor++){const y=H.base+floor*H.floor;for(let i=0;i<northBayCount;i++){if(floor===0&&stairBays.includes(i))continue;b.box((i+.5)*bay,y,-.055,bay,.15,.15,C.frame,24);}}for(const i of stairBays){const x=(i+.5)*bay;b.box(x,2.79,-.44,1.62,.12,.9,C.frame,24);b.box(x,.15,-.38,1.48,.30,.75,C.base,24);}});
    group('roof-low-edge',()=>{for(let i=0;i<ring.length;i++){const p=ring[i],q=ring[(i+1)%ring.length],len=Math.hypot(q[0]-p[0],q[1]-p[1]);b.local(p[0],0,p[1],-Math.atan2(q[1]-p[1],q[0]-p[0]),()=>b.box(len/2,(H.eave+H.parapet)/2,0,len,H.parapet-H.eave,.18,C.frame,24));}});
   });
   return{id:ID,strategy:'building156-v46',floors:5,roof:'flat',northBaysFitted:20,northStairStripsObserved:4,northFacePhoto:true,sourceOutline:true,heightMeasured:false,southFacadeVerified:false,westFacadeVerified:false,allFacadesVerified:false};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):previous(b,f,add);};Y.Building156={id:ID,render,local,world,H,stairBays,northBayCount};
 }

 // --- 102 ---
 {const previous=A.render,ID='way/1009051995',TOTAL=5.3,PARAPET_TOP_OFFSET=.825;
  function render(b,f,add){const result=A.footprint(b,f,add,{key:'building102-v46',style:'modern',roof:'flat',height:TOTAL-PARAPET_TOP_OFFSET,floors:1}),ring=f.geometry.coordinates[0],sgn=F.area(ring)>0?1:-1;
   const inwardCorner=i=>{const n=ring.length-1,a=ring[(i+n-1)%n],p=ring[i%n],c=ring[(i+1)%n];return((p[0]-a[0])*(c[1]-p[1])-(p[1]-a[1])*(c[0]-p[0]))*sgn<-1e-6;};
   for(let i=0;i<ring.length-1;i++){const a=ring[i],c=ring[i+1],len=Math.hypot(c[0]-a[0],c[1]-a[1]);if(len>=3.4||len<1e-7)continue;b.local((a[0]+c[0])/2,0,(a[1]+c[1])/2,Math.atan2((c[1]-a[1])/len*sgn,-(c[0]-a[0])/len*sgn),()=>{b.box(0,result.bodyHeight-.18,.01,len,.24,.30,'#c7cbbf',24);b.box(0,result.bodyHeight+.35,-.16,len,.75,.29,'#b1b8ac',24);b.box(0,result.bodyHeight+.76,-.16,len+.06,.13,.42,'#cbd0c2',24);});}
   for(let i=0;i<ring.length-1;i++)if(inwardCorner(i))b.box(ring[i][0],result.bodyHeight+.35,ring[i][1],.08,.75,.08,'#b1b8ac',24);
   return{...result,strategy:'building102-v46',floors:1,documentedHeight:TOTAL,basementFloors:2,sourceOutline:true,facadesVerified:false,entranceVerified:false,scope:'documented-massing-correction; retained-fitted-facades'};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):previous(b,f,add);};Y.Building102={id:ID,render,totalHeight:TOTAL,bodyHeight:TOTAL-PARAPET_TOP_OFFSET};
 }

 // --- 108 + pick 340 entry306 ---
 {const previous=A.render,ID='way/1009052001',HEIGHTS={west:10.5,east:7};
  function parts(f){const r=f.geometry.coordinates[0];if(r.length!==12)throw Error('108 original eleven-corner outline required');const ring=indices=>{const p=indices.map(i=>r[i]);return{type:'Polygon',coordinates:[[...p,p[0]]]};};return[{name:'west',geometry:ring([3,4,5,6]),height:HEIGHTS.west},{name:'east',geometry:ring([0,1,2,3,6,7,8,9,10]),height:HEIGHTS.east}];}
  function render(b,f,add){const id=f.properties.pickId,r=f.geometry.coordinates[0],sign=F.area(r)>0?1:-1,walls=new G.Geometry();b.id=id;
   for(let i=0;i<11;i++){const a=r[i],c=r[i+1],west=i>=3&&i<=5,h=west?HEIGHTS.west:HEIGHTS.east,len=Math.hypot(c[0]-a[0],c[1]-a[1]),ux=(c[0]-a[0])/len,uz=(c[1]-a[1])/len,nx=uz*sign,nz=-ux*sign,rot=Math.atan2(nx,nz),p=sign>0?c:a,q=sign>0?a:c;walls.quad([p[0],.3,p[1]],[q[0],.3,q[1]],[q[0],h,q[1]],[p[0],h,p[1]]);const bands=west?3:2,fh=(h-.55)/bands,count=Math.max(1,Math.floor(len/4.35)),stride=len/count,ww=Math.min(2.75,stride*.68),wh=Math.min(2.65,fh*.63);if(len>=3.4)for(let row=0;row<bands;row++)for(let k=0;k<count;k++){const t=(k+.5)*stride;b.window(a[0]+ux*t+nx*.045,.55+fh*(row+.52),a[1]+uz*t+nz*.045,ww,wh,rot,'#aeb8b4');}b.local((a[0]+c[0])/2,0,(a[1]+c[1])/2,rot,()=>{b.box(0,h-.18,.01,len,.24,.30,'#e1e4dc',24);b.box(0,h+.35,-.16,len,.75,.29,'#e1e4dc',24);b.box(0,h+.76,-.16,len+.06,.13,.42,'#e1e4dc',24);});}
   add('108-original-exterior-walls',walls,'#e7e9e1',24,id);add('108-original-plinth',F.walls(f.geometry,.03,.30),'#afb5a9',10,id);for(const p of parts(f))add('108-'+p.name+'-flat-roof',F.surface(p.geometry,p.height),'#899187',22,id);
   const a=r[3],c=r[6],step=new G.Geometry(),len=Math.hypot(c[0]-a[0],c[1]-a[1]),nx=(c[1]-a[1])/len,nz=-(c[0]-a[0])/len,u0=len*.58-.75,u1=len*.58+.75,y0=8.05,y1=9.65,depth=.18,point=(u,y,v=0)=>[a[0]+(c[0]-a[0])*u/len+nx*v,y,a[1]+(c[1]-a[1])*u/len+nz*v],panel=(lo,hi,bottom,top)=>step.quad(point(hi,bottom),point(lo,bottom),point(lo,top),point(hi,top));
   panel(0,u0,HEIGHTS.east,HEIGHTS.west+.825);panel(u1,len,HEIGHTS.east,HEIGHTS.west+.825);panel(u0,u1,HEIGHTS.east,y0);panel(u0,u1,y1,HEIGHTS.west+.825);add('108-roof-step-face',step,'#e7e9e1',24,id);
   const reveal=new G.Geometry();reveal.quad(point(u0,y0),point(u0,y0,-depth),point(u1,y0,-depth),point(u1,y0));reveal.quad(point(u1,y1),point(u1,y1,-depth),point(u0,y1,-depth),point(u0,y1));reveal.quad(point(u0,y0),point(u0,y1),point(u0,y1,-depth),point(u0,y0,-depth));reveal.quad(point(u1,y1),point(u1,y0),point(u1,y0,-depth),point(u1,y1,-depth));add('108-step-window-reveal',reveal,'#e7e9e1',24,id);
   b.local(a[0]+(c[0]-a[0])*.58+nx*.055,8.85,a[1]+(c[1]-a[1])*.58+nz*.055,Math.atan2(nx,nz),()=>{b.v16box('108-step-window-glass',0,0,0,1.5,1.6,.10,'#52766c',28);for(const x of[-.77,0,.77])b.v16box('108-step-window-vertical',x,0,.06,.065,1.68,.12,'#c4d0c5',29);for(const y of[-.82,.82])b.v16box('108-step-window-horizontal',0,y,.06,1.60,.065,.12,'#c4d0c5',29);});
   return{id:ID,strategy:'building108-v46',parts:2,westVisibleWindowRows:3,eastFloors:null,eastDisplayBands:2,westWallHeight:HEIGHTS.west,eastWallHeight:HEIGHTS.east,roof:'stepped-flat',stepWindowPairs:1,stepWindowDimensionsMeasured:false,originalOutline:true,sourceVertices:11,junctionMeasured:false,heightMeasured:false,eastFloorCountVerified:false,roofEquipmentVerified:false,facadesAndEntranceVerified:false,windowLayout:'provisional inherited spacing',westCanopyVerified:false,currentCaptureDateVerified:false};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):previous(b,f,add);};Y.Building108={id:ID,render,parts,heights:HEIGHTS};
  const prev306=A.render,restore=(o,k,d)=>{if(d)Object.defineProperty(o,k,d);else delete o[k];};
  function frame(f){const a=f.geometry.coordinates[0][4],z=f.geometry.coordinates[0][5],L=Math.hypot(z[0]-a[0],z[1]-a[1]),u=[(z[0]-a[0])/L,(z[1]-a[1])/L],n=[-u[1],u[0]],t=L*.52;return{a,z,L,u,n,t,rotation:Math.atan2(n[0],n[1]),centre:[a[0]+u[0]*t,a[1]+u[1]*t]};}
  function render306(b,f,add){const Fr=frame(f),r=f.geometry.coordinates[0],sign=F.area(r)>0?1:-1,oldWindow=b.window,ownWindow=Object.getOwnPropertyDescriptor(b,'window'),door={width:1.70,bottom:.42,top:2.78,grilleTop:3.04},windows=[{bottom:4.65,top:6.4,width:1.50,halfOpen:true},{bottom:8,top:9.65,width:1.50,halfOpen:false}],point=(u,y,v=0)=>[Fr.a[0]+Fr.u[0]*u+Fr.n[0]*v,y,Fr.a[1]+Fr.u[1]*u+Fr.n[1]*v],walls=new G.Geometry(),panel=(lo,hi,y0,y1)=>walls.quad(point(lo,y0),point(hi,y0),point(hi,y1),point(lo,y1));
   for(let i=0;i<11;i++){if(i===4){let bottom=.3;for(const hole of[{bottom:door.bottom,top:door.grilleTop,width:door.width},...windows]){panel(0,Fr.L,bottom,hole.bottom);panel(0,Fr.t-hole.width/2,hole.bottom,hole.top);panel(Fr.t+hole.width/2,Fr.L,hole.bottom,hole.top);bottom=hole.top;}panel(0,Fr.L,bottom,10.5);continue;}const a=r[i],c=r[i+1],h=i>=3&&i<=5?10.5:7,p=sign>0?c:a,q=sign>0?a:c;walls.quad([p[0],.3,p[1]],[q[0],.3,q[1]],[q[0],h,q[1]],[p[0],h,p[1]]);}
   b.window=function(x,y,z,...args){const du=(x-Fr.a[0])*Fr.u[0]+(z-Fr.a[1])*Fr.u[1],dv=(x-Fr.a[0])*Fr.n[0]+(z-Fr.a[1])*Fr.n[1];if(du>0&&du<Fr.L&&Math.abs(dv-.045)<.001)return;return oldWindow.call(this,x,y,z,...args);};
   let result;try{result=prev306.call(this,b,f,(k,g,c,m,id)=>add(k,k==='108-original-exterior-walls'?walls:g,c,m,id));}finally{restore(b,'window',ownWindow);}
   b.id=340;const old=b.e.add,ownAdd=Object.getOwnPropertyDescriptor(b.e,'add');b.e.add=function(k,...a){return old.call(this,'340-entry306-'+k,...a);};
   try{b.local(Fr.centre[0],0,Fr.centre[1],Fr.rotation,()=>{
    const wall='#d5d8d0',frameC='#c9cfc4',leaf='#d2d6ca',stone='#a9ada3',metal='#4c554f';
    b.box(0,(door.bottom+door.grilleTop)/2,-.20,door.width,door.grilleTop-door.bottom,.10,'#434b43',38);for(const side of[-1,1])b.box(side*(door.width/2+.065),(door.bottom+door.grilleTop)/2,-.075,.13,door.grilleTop-door.bottom,.25,wall,24);b.box(0,door.grilleTop+.065,-.075,door.width+.26,.13,.25,wall,24);
    for(const side of[-1,1]){const cx=side*(door.width-.10)/4,w=(door.width-.10)/2;b.box(cx,(door.bottom+door.top)/2,-.09,w-.022,door.top-door.bottom-.06,.12,leaf,38);for(const yy of[door.bottom+.43,door.top-.38]){b.box(cx,yy,-.017,w-.17,.035,.022,frameC,38);for(const xx of[-1,1])b.box(cx+xx*(w-.17)/2,yy+.10,-.017,.027,.20,.022,frameC,38);}}
    for(const x of[-door.width/2,0,door.width/2])b.box(x,(door.bottom+door.top)/2,.025,.055,door.top-door.bottom+.06,.12,frameC,38);for(const y of[door.bottom,door.top,door.grilleTop])b.box(0,y,.025,door.width+.10,.055,.12,frameC,38);b.box(-.065,1.60,.08,.032,.30,.05,metal,9);b.box(-.105,1.72,.08,.11,.025,.05,metal,9);
    for(let i=-8;i<=8;i++){const x=i*.095;b.beam([x-.045,door.top+.03,.025],[x+.045,door.grilleTop-.03,.025],.012,metal,9);b.beam([x+.045,door.top+.03,.025],[x-.045,door.grilleTop-.03,.025],.012,metal,9);}
    for(const w of windows){const cy=(w.bottom+w.top)/2,h=w.top-w.bottom;b.box(0,cy,-.355,w.width,h,.05,'#3e4840',38);for(const x of[-1,1])b.box(x*(w.width/2+.055),cy,-.16,.11,h+.20,.32,wall,24);for(const y of[w.bottom-.05,w.top+.05])b.box(0,y,-.16,w.width,.10,.32,wall,24);for(const x of[-1,1])b.box(x*(w.width/2-.032),cy,-.075,.064,h,.075,frameC,9);for(const y of[w.bottom+.032,w.top-.032])b.box(0,y,-.075,w.width,.064,.075,frameC,9);b.box(0,cy,-.075,.052,h,.075,frameC,9);for(const x of(w.halfOpen?[1]:[-1,1]))b.box(x*w.width/4,cy,-.13,w.width/2-.065,h-.13,.05,w.halfOpen?'#78918c':'#a6bcb0',28);b.box(0,w.bottom-.045,.075,w.width+.24,.09,.23,'#bdc4b8',24);}
    b.box(0,3.40,.91,4.0,.46,1.90,'#b1b4aa',24);b.box(0,3.175,.93,3.86,.045,1.81,'#c6c9be',24);b.box(0,.21,.80,3.20,.42,1.64,stone,24);
    const a=1.60,c=5.65,v0=.02,v1=1.62,h=.42,geo=new G.Geometry();geo.quad([a,h,v0],[a,h,v1],[c,.018,v1],[c,.018,v0]);geo.quad([a,0,v1],[a,0,v0],[c,0,v0],[c,0,v1]);geo.quad([a,0,v0],[a,h,v0],[c,.018,v0],[c,0,v0]);geo.quad([c,0,v1],[c,.018,v1],[a,h,v1],[a,0,v1]);geo.quad([a,0,v1],[a,h,v1],[a,h,v0],[a,0,v0]);geo.quad([c,0,v0],[c,.018,v0],[c,.018,v1],[c,0,v1]);b.mesh('south-ramp',geo,0,0,0,1,1,1,stone,24);
   });}finally{restore(b.e,'add',ownAdd);}
   return{...result,westCanopyVerified:true,westEntrancePhotoDate:'2013-09-16',westEntranceDimensionsMeasured:false,westEntry306:{...door,centre:Fr.centre,rotation:Fr.rotation,platformHeight:.42,rampSouthLength:4.05,sourceEdge:4,upperWindows:windows},currentCaptureDateVerified:false};
  }
  A.render=function(b,f,add){return f.properties.pickId===340&&f.properties.id===ID?render306.call(this,b,f,add):prev306.call(this,b,f,add);};Y.Building340Entry306={id:ID,frame,render:render306};
 }

 // --- 162 ---
 {const previous=A.render,ID='way/876533985';
  function render(b,f,add){return{...A.footprint(b,f,add,{key:'building162-v46',floors:5}),strategy:'building162-v46',floors:5,heightMeasured:false,displayHeightRetained:true,facadesVerified:false,entranceVerified:false,scope:'documented-floor-count-only; retained-display-height-and-fitted-facades'};}
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):previous(b,f,add);};Y.Building162={id:ID,render};
 }

 // --- 150 ---
 {const previous=A.render,ID='way/849765898';
  function render(b,f,add){if(f.properties.id!==ID)return previous.call(this,b,f,add);
   const ring=f.geometry.coordinates[0],sign=F.area(ring)>0?1:-1,northAngle=Math.atan2((ring[1][1]-ring[0][1])*sign,-(ring[1][0]-ring[0][0])*sign),box=b.box;
   b.box=function(x,y,z,w,h,d,col,...rest){const north=Math.cos(this.rotation-northAngle)>.9999,beam=(Math.abs(h-.38)<1e-8&&Math.abs(d-.42)<1e-8)||(Math.abs(h-.08)<1e-8&&Math.abs(d-.29)<1e-8)||(Math.abs(h-.13)<1e-8&&Math.abs(d-.11)<1e-8);return box.call(this,x,y,z,w,h,d,north&&beam?'#a4634e':col,...rest);};
   let result;try{result=previous.call(this,b,f,(key,g,col,mat,id)=>add(key,g,key.startsWith('v30-walls-')?'#d4d5cb':col,mat,id));}finally{b.box=box;}
   const body=result.bodyHeight,old=[b.origin,b.rotation,b.id,b.anim];b.id=f.properties.pickId;b.anim=0;
   try{for(const edgeIndex of[0,3]){const a=ring[edgeIndex],c=ring[edgeIndex+1],len=Math.hypot(c[0]-a[0],c[1]-a[1]),nx=(c[1]-a[1])/len*sign,nz=-(c[0]-a[0])/len*sign;b.local((a[0]+c[0])/2+nx*.008,0,(a[1]+c[1])/2+nz*.008,Math.atan2(nx,nz),()=>{if(edgeIndex===3)b.box(0,(body+.30)/2,0,len,body-.30,.015,'#995b48',24);else for(let floor=1;floor<6;floor++)b.box(0,.55+floor*(body-.55)/6-.05,.015,len,.74,.020,'#a4634e',24);});}}finally{[b.origin,b.rotation,b.id,b.anim]=old;}
   return{...result,strategy:'building150-v46',observedNorthSpandrelBands:true,observedWestRedWall:true,facadeBaysVerified:false};
  }
  Y.Building150={id:ID,documentedFloors:6,bandHeightFit:.74};A.render=render;
 }

 // --- 170 + chengze895 ---
 {const previous=A.render,ID='way/916931883',H=9.3;
  function render(b,f,add){if(f.properties.id!==ID)return previous.call(this,b,f,add);
   const g=f.geometry,ring=g.coordinates[0],id=f.properties.pickId,sign=F.area(ring)>0?1:-1,edges=ring.slice(1).map((c,k)=>{const a=ring[k],len=Math.hypot(c[0]-a[0],c[1]-a[1]),ux=(c[0]-a[0])/len,uz=(c[1]-a[1])/len;return{a,c,len,ux,uz,nx:uz*sign,nz:-ux*sign};});
   const offset=distance=>{const r=edges.map((e,k)=>{const p=edges[(k+edges.length-1)%edges.length],a=[e.a[0]+p.nx*distance,e.a[1]+p.nz*distance],c=[e.a[0]+e.nx*distance,e.a[1]+e.nz*distance],t=((c[0]-a[0])*e.uz-(c[1]-a[1])*e.ux)/(p.ux*e.uz-p.uz*e.ux);return[a[0]+p.ux*t,a[1]+p.uz*t];});r.push(r[0]);return r;};
   const outer=offset(.24),inner=offset(-1.10);
   add('170-original-t-walls',F.walls(g,.30,H),'#d5d7d0',24,id);add('170-original-t-plinth',F.walls(g,.03,.30),'#aaa99e',10,id);add('170-shallow-eave-fascia',F.walls({type:'Polygon',coordinates:[outer]},H-.05,H+.12),'#bac0b8',24,id);
   const tiles=new G.Geometry();for(let k=0;k<edges.length;k++)tiles.quad([outer[k][0],H+.12,outer[k][1]],[outer[k+1][0],H+.12,outer[k+1][1]],[inner[k+1][0],H+.70,inner[k+1][1]],[inner[k][0],H+.70,inner[k][1]]);
   add('170-observed-grey-shallow-rim',tiles,'#727b77',19,id);add('170-aerial-central-flat-roof',F.surface({type:'Polygon',coordinates:[inner]},H+.70),'#83877e',22,id);
   const old=[b.origin,b.rotation,b.id,b.anim];b.id=id;b.anim=0;
   try{const fh=(H-.55)/3;for(const e of edges)if(e.len>=3.4){const r=Math.atan2(e.nx,e.nz),count=Math.max(1,Math.floor(e.len/4.35)),stride=e.len/count,ww=Math.min(2.75,stride*.68),wh=Math.min(2.65,fh*.63);for(let floor=0;floor<3;floor++)for(let k=0;k<count;k++){const t=(k+.5)*stride;b.window(e.a[0]+e.ux*t+e.nx*.045,.55+fh*(floor+.52),e.a[1]+e.uz*t+e.nz*.045,ww,wh,r,'#d5d9d2');}}}finally{[b.origin,b.rotation,b.id,b.anim]=old;}
   return{id:ID,strategy:'building170-v46',roof:'flat-with-shallow-tile-rim',bodyHeight:H,roofRise:.70,sourceOutline:true,floors:3,wholeRoofProfileVerified:false,facadeBaysVerified:false};
  }
  Y.Building170={id:ID,wallHeightFit:H,rimRiseFit:.70,rimInsetFit:1.10};A.render=render;
  const prev895=A.render;
  A.render=function(b,f,add){if(f.properties.pickId!==895||f.properties.id!==ID)return prev895.call(this,b,f,add);
   const original=b.e.add;let fascia;b.e.add=function(k,g,m,c,p,uv){if(k==='170-shallow-eave-fascia'&&p[1]===895)fascia={g,m:Array.from(m),c,p};return original.call(this,k,g,m,c,p,uv);};
   let result;try{result=prev895.call(this,b,f,add);}finally{b.e.add=original;}if(!fascia)return result;
   const wall=f.geometry.coordinates[0],soffit=new G.Geometry();
   for(let k=0;k<wall.length-1;k++){const j=k*48,outer=[0,8].map(i=>M.apply(fascia.m,[...fascia.g.v.slice(j+i,j+i+3),1]).slice(0,3)),y=outer[0][1],a=[wall[k][0],y,wall[k][1]],c=[wall[k+1][0],y,wall[k+1][1]],q=[outer[0],a,c,outer[1]],uv=q.map(p=>[p[0]-wall[0][0],p[2]-wall[0][1]]);soffit.tri(q[0],q[1],q[2],uv.slice(0,3));soffit.tri(q[0],q[2],q[3],[uv[0],uv[2],uv[3]]);}
   add('chengze895-original-eave-soffit',soffit,fascia.c,fascia.p[0],895);return{...result,eaveUndersideClosed:true,entranceVerified:false,facadeBaysVerified:false};
  };
 }

 // --- 132, 152, 153 ---
 {const previous=A.render,ID='way/849765888';
  function render(b,f,add){const ring=f.geometry.coordinates[0],a=ring[4],c=ring[5],dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),onEast=(x,z)=>{const t=((x-a[0])*dx+(z-a[1])*dz)/(len*len);return t>=-.03&&t<=1.03&&Math.abs((x-a[0])*dz-(z-a[1])*dx)/len<.6;},body=f.properties.height,lowestTop=.55+(body-.55)/6,baseY=b.origin[1],window=b.window,box=b.box;let suppressedWindows=0,result;
   b.window=function(x,y,z,...args){if(onEast(x,z)&&y>lowestTop){suppressedWindows++;return;}return window.call(this,x,y,z,...args);};
   b.box=function(x,y,z,...args){const q=this.world([x,y,z]),height=q[1]-baseY;if(onEast(q[0],q[2])&&height>lowestTop&&height<body-.5)return;return box.call(this,x,y,z,...args);};
   try{result=A.footprint(b,f,add,{key:'building132-v46',floors:6});}finally{b.window=window;b.box=box;}
   const sign=F.area(ring)>0?1:-1,nx=dz/len*sign,nz=-dx/len*sign,skin=.012,finish=new G.Geometry(),q=[[a[0]+nx*skin,lowestTop,a[1]+nz*skin],[c[0]+nx*skin,lowestTop,c[1]+nz*skin],[c[0]+nx*skin,body,c[1]+nz*skin],[a[0]+nx*skin,body,a[1]+nz*skin]];if(sign>0)q.reverse();finish.quad(...q);
   b.id=f.properties.pickId;b.mesh('132-observed-east-upper-wall-finish',finish,0,0,0,1,1,1,'#dedfd7',24);
   return{...result,strategy:'building132-v46',floors:6,heightMeasured:false,displayHeightRetained:true,facadesVerified:false,entranceVerified:false,eastUpperWallObserved:true,eastUpperWallFinishObserved:true,eastLowestLevelVerified:false,suppressedEastUpperWindows:suppressedWindows,scope:'six-floor-count-and-observed-plain-east-upper-wall; other-facades-and-height-fitted'};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):previous(b,f,add);};Y.Building132={id:ID,render};
 }
 {const previous=A.render,ID='way/849765900';
  function render(b,f,add){const ring=F.polygons(f.geometry)[0][0],sign=F.area(ring)>0?1:-1,edges=ring.slice(1).map((c,i)=>{const a=ring[i],len=Math.hypot(c[0]-a[0],c[1]-a[1]),ux=(c[0]-a[0])/len,uz=(c[1]-a[1])/len;return{a,c,len,ux,uz,nx:uz*sign,nz:-ux*sign};}),south=edges.find(e=>e.nz>.9),onWindowLine=(e,x,z)=>Math.abs(((x-e.a[0])*e.nx+(z-e.a[1])*e.nz)-.045)<1e-5,window=b.window,local=b.local;let result;
   try{b.window=function(x,y,z,w,h,r){if(onWindowLine(south,x,z)&&y>f.properties.height/5)return;return window.call(this,x,y,z,w,h,r,'#d8dddb');};b.local=function(x,y,z,r,fn){if(y===0&&edges.some(e=>onWindowLine(e,x,z)))return;return local.call(this,x,y,z,r,fn);};result=A.footprint(b,f,(key,g,col,mat,id)=>add(key,g,key.startsWith('v30-walls-')?'#c5d0cf':col,key.startsWith('v30-walls-')?29:mat,id),{key:'building152-v46',floors:5});}finally{b.window=window;b.local=local;}
   const fh=(result.bodyHeight-.55)/5,width=south.len-.24,r=Math.atan2(south.nx,south.nz),panes=Math.round(width/1.05),step=width/panes;b.id=f.properties.pickId;
   b.local((south.a[0]+south.c[0])/2,0,(south.a[1]+south.c[1])/2,r,()=>{for(let floor=1;floor<5;floor++){const lo=.55+fh*floor,spandrel=fh*.22,glassHeight=fh-spandrel-.08,gy=lo+spandrel+glassHeight/2;b.mesh('building152-south-glass',b.geo('box',G.box),0,gy,.10,width,glassHeight,.12,'#789398',5,.7);b.box(0,lo+spandrel/2,.075,width,spandrel,.15,'#c9d4d2',29);for(const y of[lo+spandrel,lo+fh-.08])b.box(0,y,.19,width,.075,.09,'#e0e4e1',9);b.box(0,gy+glassHeight*.24,.19,width,.055,.085,'#e0e4e1',9);for(let k=0;k<=panes;k++)b.box(-width/2+k*step,gy,.19,.06,glassHeight,.095,'#e0e4e1',9);for(let k=0;k<panes*2;k++)b.box(-width/2+(k+.5)*step/2,lo+spandrel/2,.158,.018,spandrel,.018,'#acbab9',29);}});
   return{...result,strategy:'building152-v46',floors:5,heightMeasured:false,displayHeightRetained:true,southGlazedBands:4,southFacadeObserved:true,northPunchedWindowsObserved:true,facadesVerified:false,entranceVerified:false,scope:'dated-five-storey-south-glazing-and-metal-cladding; retained-display-envelope; other-window-spacing-fitted'};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):previous(b,f,add);};Y.Building152={id:ID,render};
 }
 for(const[ID,exp,key,floors,tag]of[['way/849765901','Building153','153-six-floor-mass',6,'153'],['way/876533970','Building154','154-five-floor-mass',5,'154'],['way/876533987','Building164','164-five-floor-mass',5,'164']]){
  if(tag!=='153')continue;
  const previous=A.render;A.render=function(b,f,add){if(f.properties.id!==ID)return previous.call(this,b,f,add);return{...A.footprint(b,f,add,{height:15,floors,roof:'flat',style:'dorm',key}),strategy:'building153-six-floor-mass',officialFloors:floors,northWindowLevels:floors,heightMeasured:false,sourceFootprintPreserved:true,allFacadesVerified:false,entranceVerified:false,northeastReturnVerified:false};};Y[exp]={id:ID,officialFloors:floors,heightFit:15};
 }

 // --- 172 + pick 897 & 182 ---
 {const previous=A.render,ID='way/916931885';
  function render(b,f,add){const total=Math.max(10.2,f.properties.height||10.2);return{...A.footprint(b,f,add,{key:'building172-v46',roof:'flat',height:total-.825,floors:3}),strategy:'building172-v46',floors:3,heightMeasured:false,displayEnvelopeRetained:true,totalDisplayHeight:total,facadesVerified:false,entranceVerified:false,scope:'documented-storeys-and-roof-only; fitted-facades-and-unmeasured-height'};}
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):previous(b,f,add);};Y.Building172={id:ID,render};
  const prior897=A.render;
  A.render=function(b,f,add){if(f.properties.id!==ID||f.properties.pickId!==897)return prior897.call(this,b,f,add);
   const own=Object.prototype.hasOwnProperty.call(b,'window'),window=b.window;b.window=function(x,y,z,w,h,r,col){return window.call(this,x,y,z,w,h,r,(y>3&&(z<-88.3||(x>-875.6&&z<-81)))?'#d8d9d3':col);};
   try{return{...prior897.call(this,b,f,add),frameReference:'2017-northeast-river-pale-frames',frameToneFitted:true};}finally{if(own)b.window=window;else delete b.window;}
  };
 }
 {const previous=A.render,ID='way/916931895';
  function render(b,f,add){const total=Math.max(10.2,f.properties.height||10.2);return{...A.footprint(b,f,add,{key:'building182-v46',roof:'flat',height:total-.825,floors:3}),strategy:'building182-v46',floors:3,heightMeasured:false,displayEnvelopeRetained:true,totalDisplayHeight:total,facadesVerified:false,entranceVerified:false,scope:'documented-storeys-and-roof-only; fitted-facades-and-unmeasured-height'};}
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):previous(b,f,add);};Y.Building182={id:ID,render};
 }

 // --- 160 ---
 {const previous=A.render,ID='way/876533976',zones=[['nw',.10,.42,.10,.35],['ne',.52,.87,.09,.34],['sw',.09,.45,.53,.88],['se',.54,.88,.55,.88]];
  function render(b,f,add){if(f.properties.id!==ID)return previous.call(this,b,f,add);const result=previous.call(this,b,f,add),r=f.geometry.coordinates[0],H=f.properties.height,id=f.properties.pickId,point=(u,v)=>[r[0][0]+(r[3][0]-r[0][0])*u+(r[1][0]-r[0][0])*v,r[0][1]+(r[3][1]-r[0][1])*u+(r[1][1]-r[0][1])*v];
   for(const[name,x0,x1,z0,z1]of zones){const a=point(x0,z0),c=point(x0,z1),d=point(x1,z1),e=point(x1,z0);add('160-observed-roof-zone-'+name,F.surface({type:'Polygon',coordinates:[[a,c,d,e,a]]},H+.015),'#b9bcb2',22,id);}
   return{...result,strategy:'building160-observed-roof-zones-v46',roofZoneCount:4,roofZonePlanObserved:true,zoneHeightVerified:false,zoneFunctionVerified:false,storeysVerified:false,facadesVerified:false,sourceOutline:true};
  }
  Y.Building160={id:ID,render,zones};A.render=render;
 }

 // --- 191 + pick 980 west gable ---
 {const prior=A.render,ID='way/1031892010',H=16.50,FLOORS=4;
  function expandedGeometry(f){const[NW,NE,SE,SW]=f.geometry.coordinates[0],ex=NE[0]-NW[0],ez=NE[1]-NW[1],len=Math.hypot(ex,ez),sx=SW[0]-NW[0],sz=SW[1]-NW[1],d=Math.hypot(sx,sz),vx=sx/d,vz=sz/d,armLen=13.0,tElbow=(len-13.6)/len,elbow=[SW[0]+ex*tElbow,SW[1]+ez*tElbow];return{type:'Polygon',coordinates:[[NW,NE,[SE[0]+vx*armLen,SE[1]+vz*armLen],[elbow[0]+vx*armLen,elbow[1]+vz*armLen],elbow,SW,NW]]};}
  function roofProfile(f){const g=expandedGeometry(f),r=g.coordinates[0],edges=r.slice(0,-1).map((q,i)=>[q,r[i+1]]),west=edges.reduce((best,e,i)=>(e[0][0]+e[1][0])<(edges[best][0][0]+edges[best][1][0])?i:best,0),distance=(q,es)=>Math.min(...es.map(e=>F.distSegment(q,...e)));let maximum=.01;
   for(const pg of F.polygons(g))for(const t of F.capTriangles(pg))for(let u=0;u<=8;u++)for(let v=0;v<=8-u;v++)maximum=Math.max(maximum,distance([t[0][0]+(t[1][0]-t[0][0])*u/8+(t[2][0]-t[0][0])*v/8,t[0][1]+(t[1][1]-t[0][1])*u/8+(t[2][1]-t[0][1])*v/8],edges));
   const rise=3.60,body=H-rise,retained=edges.filter((_,i)=>i!==west);return{profile:q=>body+rise*Math.max(0,Math.min(1,distance(q,retained)/maximum)),body,rise,west,edges,maximum,geometry:g};
  }
  function render(b,f,add){const q=roofProfile(f),raised={...f,geometry:q.geometry,properties:{...f.properties,height:H,floors:FLOORS}};
   const replace=(key,geo,color,mat,id)=>{if(key.startsWith('v30-plinth-'))return add(key,F.walls(q.geometry,-.35,.30),'#9ca094',10,id);
    if(key.startsWith('v30-walls-')){const{lo,mid,hi}=splitWallsByY(F.walls(q.geometry,.30,q.body),3.50,12.15);if(lo.v.length)add(key+'-base1f',lo,'#c6c4b6',24,id);if(mid.v.length)add(key,mid,'#646864',18,id);if(hi.v.length)add(key+'-cornice',hi,'#d6d9ca',24,id);return;}
    if(key.startsWith('v30-roof-ends-')){geo=new G.Geometry();for(const[a,c]of q.edges){const length=Math.hypot(c[0]-a[0],c[1]-a[1]),n=Math.max(1,Math.ceil(length/1.5));for(let k=0;k<n;k++){const p=[a[0]+(c[0]-a[0])*k/n,a[1]+(c[1]-a[1])*k/n],r=[a[0]+(c[0]-a[0])*(k+1)/n,a[1]+(c[1]-a[1])*(k+1)/n];geo.quad([p[0],q.body,p[1]],[r[0],q.body,r[1]],[r[0],q.profile(r),r[1]],[p[0],q.profile(p),p[1]]);}}color='#646864';mat=18;}
    else if(key.startsWith('v30-roof-')){geo=F.profiledSurface(q.geometry,q.profile,1.8);color='#4e5456';mat=19;}
    add(key,geo,color,mat,id);
   };
   return{...A.footprint(b,raised,replace,{roof:'hip',height:H,floors:FLOORS,key:'building191-v46'}),strategy:'building191-v46-l-arm',correctedWestGable:true,southLArmAdded:true,totalStoreysVerified:true,floors:FLOORS,heightMeasured:false};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):prior(b,f,add);};Y.Building191={id:ID,render,roofProfile,expandedGeometry};
  const prev980=A.render;
  A.render=function(b,f,add){if(f.properties.id!==ID)return prev980.call(this,b,f,add);
   const q=roofProfile(f),[a,c]=q.edges[q.west],dx=c[0]-a[0],dz=c[1]-a[1],ll=dx*dx+dz*dz,near=p=>F.distSegment([p[0],p[2]],a,c)<.002;let edge;
   return prev980.call(this,b,f,(key,g,color,mat,id)=>{
    if(key.startsWith('v30-roof-980')){const points=[];for(let i=0;i<g.v.length;i+=8){const p=Array.from(new Float32Array(g.v.slice(i,i+3)));if(near(p))points.push({p,t:((p[0]-a[0])*dx+(p[2]-a[1])*dz)/ll});}points.sort((p,r)=>p.t-r.t);edge=[];for(const p of points){const last=edge[edge.length-1];if(!last||Math.abs(last.t-p.t)>1e-5)edge.push(p);}}
    else if(key.startsWith('v30-roof-ends-980')&&edge&&edge.length>1){const next=new G.Geometry();for(let i=0;i<g.v.length;i+=24){if(![0,8,16].map(k=>g.v.slice(i+k,i+k+3)).every(near))next.v.push(...g.v.slice(i,i+24));}for(let i=1;i<edge.length;i++){const p=edge[i-1].p,r=edge[i].p;next.quad([p[0],q.body,p[2]],[r[0],q.body,r[2]],r,p);}g=next;}
    add(key,g,color,mat,id);
   });
  };
 }

 // --- 188 + pick 977 + pick 989 courtyard ---
 {const previous=A.render,ID='way/1031892007',H={eave:12.80,ridge:16.40},C={roof:'#4e5456',ridge:'#676d6e',wall:'#646864',base:'#c6c4b6',band:'#d6d9ca'};
  function roofPoints(f){const r=f.geometry.coordinates[0];if(r.length!==5)throw Error('188 requires original four-corner outline');const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),north=mix(r[0],r[1],.5),south=mix(r[3],r[2],.5);return{corners:r.slice(0,4).map(p=>[p[0],H.eave,p[1]]),ridge:[.32,.68].map(t=>{const p=mix(north,south,t);return[p[0],H.ridge,p[1]];})};}
  function render(b,f,add){const points=roofPoints(f),c=points.corners,[n,s]=points.ridge,id=f.properties.pickId;
   const filtered=(key,g,color,mat,pick)=>{if(key.startsWith('v30-roof-'))return;if(key.startsWith('v30-walls-')){const{lo,mid,hi}=splitWallsByY(g,3.45,12.05);if(lo.v.length)add(key+'-base1f',lo,C.base,24,pick);if(mid.v.length)add(key,mid,C.wall,18,pick);if(hi.v.length)add(key+'-cornice',hi,C.band,24,pick);return;}add(key,g,color,mat,pick);};
   const inherited=A.footprint(b,f,filtered,{height:H.ridge,floors:4,roof:'hip',style:'modern',key:'188-inherited-facade'});
   for(let i=0,faces=[[c[0],c[1],n],[c[1],c[2],s,n],[c[2],c[3],s],[c[3],c[0],n,s]];i<faces.length;i++){const p=faces[i].slice(),u=p[1].map((x,k)=>x-p[0][k]),v=p[2].map((x,k)=>x-p[0][k]);if(u[2]*v[0]-u[0]*v[2]<0)p.reverse();const g=new G.Geometry();for(let j=1;j<p.length-1;j++)g.tri(p[0],p[j],p[j+1]);add('188-roof-plane-'+i,g,C.roof,19,id);}
   b.id=id;b.beam([n[0],n[1]+.04,n[2]],[s[0],s[1]+.04,s[2]],.12,C.ridge,19);
   return{...inherited,strategy:'building188-v46',roof:'four-explicit-planes',roofAxis:'north-south',roofPlaneCount:4,groundOutlinePreserved:true,adjacentPassageUnchanged:true,ridgeEndpointsPhotoFitted:true,heightMeasured:false,floorCountFullyVerified:true,facadesAndEntranceVerified:false};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):previous(b,f,add);};Y.Building188={id:ID,render,roofPoints,H,C};
  const prior989=A.render;
  function courtyard989(b,f,add){const[NW,NE,SE,SW]=f.geometry.coordinates[0],id=989,lerp=(a,c,t)=>[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t],pt=(s,t)=>[lerp(NW,NE,s)[0]*(1-t)+lerp(SW,SE,s)[0]*t,lerp(NW,NE,s)[1]*(1-t)+lerp(SW,SE,s)[1]*t],poly=(s0,t0,s1,t1)=>({type:'Polygon',coordinates:[[pt(s0,t0),pt(s1,t0),pt(s1,t1),pt(s0,t1),pt(s0,t0)]]});
   const wings=[{name:'north',s0:.01,t0:0,s1:.99,t1:.25,wallH:4.10,rise:1.85,axis:'s'},{name:'south',s0:.01,t0:.76,s1:.99,t1:1,wallH:3.55,rise:1.55,axis:'s',gate:true},{name:'west',s0:0,t0:.26,s1:.18,t1:.75,wallH:3.55,rise:1.50,axis:'t'},{name:'east',s0:.82,t0:.26,s1:1,t1:.75,wallH:3.55,rise:1.50,axis:'t'}],roofs=new G.Geometry(),ends=new G.Geometry();b.id=id;
   for(const w of wings){const g=poly(w.s0,w.t0,w.s1,w.t1);add('989-'+w.name+'-plinth',F.walls(g,-.25,.35),'#9ca094',10,id);add('989-'+w.name+'-walls',F.walls(g,.35,w.wallH),'#9d9f96',18,id);
    const across=w.axis==='s'?1:0,lo=across?w.t0:w.s0,hi=across?w.t1:w.s1,mid=(lo+hi)/2,half=(hi-lo)/2,[oa,ob]=w.name==='south'?[pt(w.s0,w.t1),pt(w.s1,w.t1)]:w.name==='north'?[pt(w.s1,w.t0),pt(w.s0,w.t0)]:w.name==='west'?[pt(w.s0,w.t0),pt(w.s0,w.t1)]:[pt(w.s1,w.t1),pt(w.s1,w.t0)],oLen=Math.hypot(ob[0]-oa[0],ob[1]-oa[1]);
    b.local((oa[0]+ob[0])/2,0,(oa[1]+ob[1])/2,Math.atan2(oa[1]-ob[1],ob[0]-oa[0]),()=>{b.box(0,w.wallH-.12,.04,oLen+.08,.24,.10,'#b5b6ab',24);if(!w.gate)for(let j=-1;j<=1;j++){const sx=j*(oLen*.26);b.box(sx,2.55,.04,1.25,.85,.08,'#7a3f30',6);b.box(sx,2.55,.075,1.08,.70,.03,'#435959',28);}});
    const hAt=(s,t)=>w.wallH+w.rise*Math.pow(Math.max(0,1-Math.abs(((across?t:s)-mid)/half)),1.38);
    for(let i=0;i<12;i++)for(let j=0;j<12;j++){const sa=w.s0+(w.s1-w.s0)*i/12,sb=w.s0+(w.s1-w.s0)*(i+1)/12,ta=w.t0+(w.t1-w.t0)*j/12,tb=w.t0+(w.t1-w.t0)*(j+1)/12,p0=pt(sa,ta),p1=pt(sb,ta),p2=pt(sb,tb),p3=pt(sa,tb);roofs.quad([p0[0],hAt(sa,ta),p0[1]],[p3[0],hAt(sa,tb),p3[1]],[p2[0],hAt(sb,tb),p2[1]],[p1[0],hAt(sb,ta),p1[1]]);}
    const ribSteps=w.axis==='s'?Math.round((w.s1-w.s0)*70):Math.round((w.t1-w.t0)*46);
    for(let k=1;k<ribSteps;k++){const f0=k/ribSteps;for(let j=0;j<8;j++){const a=lo+(hi-lo)*j/8,c=lo+(hi-lo)*(j+1)/8,qa=across?[w.s0+(w.s1-w.s0)*f0,a]:[a,w.t0+(w.t1-w.t0)*f0],qb=across?[w.s0+(w.s1-w.s0)*f0,c]:[c,w.t0+(w.t1-w.t0)*f0],pa=pt(qa[0],qa[1]),pb=pt(qb[0],qb[1]);b.beam([pa[0],hAt(qa[0],qa[1])+.025,pa[1]],[pb[0],hAt(qb[0],qb[1])+.025,pb[1]],.022,'#787e79',25);}}
    for(const endVal of(across?[w.s0,w.s1]:[w.t0,w.t1]))for(let j=0;j<8;j++){const a=lo+(hi-lo)*j/8,c=lo+(hi-lo)*(j+1)/8,qa=across?[endVal,a]:[a,endVal],qb=across?[endVal,c]:[c,endVal],pa=pt(qa[0],qa[1]),pb=pt(qb[0],qb[1]),ha=hAt(qa[0],qa[1]),hb=hAt(qb[0],qb[1]);if(endVal===(across?w.s0:w.t0)?!across:across)ends.quad([pa[0],w.wallH,pa[1]],[pb[0],w.wallH,pb[1]],[pb[0],hb,pb[1]],[pa[0],ha,pa[1]]);else ends.quad([pb[0],w.wallH,pb[1]],[pa[0],w.wallH,pa[1]],[pa[0],ha,pa[1]],[pb[0],hb,pb[1]]);}
    const r0=pt(across?w.s0:mid,across?mid:w.t0),r1=pt(across?w.s1:mid,across?mid:w.t1);b.beam([r0[0],w.wallH+w.rise+.04,r0[1]],[r1[0],w.wallH+w.rise+.04,r1[1]],.10,'#858b82',25);
    const winCount=w.axis==='s'?5:3,innerFace=w.name==='north'?w.t1:w.name==='south'?w.t0:w.name==='west'?w.s1:w.s0;
    for(let k=0;k<winCount;k++){const f0=(k+.5)/winCount,ws=across?w.s0+(w.s1-w.s0)*(.12+.76*f0):innerFace,wt=across?innerFace:w.t0+(w.t1-w.t0)*(.15+.70*f0),wp=pt(ws,wt),qA=pt(ws-(across?.04:0),wt-(across?0:.04)),qB=pt(ws+(across?.04:0),wt+(across?0:.04));b.local(wp[0]+(w.name==='west'?.08:w.name==='east'?-.08:0),1.95,wp[1]+(w.name==='north'?.08:w.name==='south'?-.08:0),Math.atan2(qB[1]-qA[1],qB[0]-qA[0])+(w.name==='north'?0:w.name==='south'?Math.PI:w.name==='west'?Math.PI/2:-Math.PI/2),()=>{b.box(0,0,0,1.75,1.65,.09,'#7a3f30',6);b.box(0,0,.045,1.60,1.50,.03,'#435959',28);});}
    if(w.gate){const gp=pt(.5,1),d0=pt(.4,1),d1=pt(.6,1);b.local(gp[0],0,gp[1],Math.atan2(d0[1]-d1[1],d1[0]-d0[0]),()=>{b.box(0,1.55,.06,2.10,2.50,.12,'#82342a',6);b.box(0,1.55,.14,1.90,2.30,.04,'#6d2b22',6);});}
   }
   add('989-courtyard-roofs',roofs,'#636966',25,id);add('989-courtyard-gable-ends',ends,'#9d9f96',18,id);b.id=0;
   add('989-courtyard-paving',F.surface(poly(.18,.25,.82,.76),.08),'#b7b6a7',7,0);add('989-courtyard-lawn',F.surface(poly(.28,.35,.72,.66),.11),'#7d9466',23,0);b.id=id;
   return{strategy:'building989-open-courtyard',floors:1,openCourtyard:true,heightMeasured:false};
  }
  A.render=function(b,f,add){if(f.properties.id==='way/1122569396'&&f.properties.pickId===989)return courtyard989(b,f,add);if(f.properties.id!==ID||f.properties.pickId!==977)return prior989.call(this,b,f,add);const own=Object.prototype.hasOwnProperty.call(b,'window'),window=b.window;b.window=function(x,y,z,w,h,r,col){return window.call(this,x,y,z,w,h,r,Math.sin(r)>.95?'#d9ded5':col);};try{return{...prior989.call(this,b,f,add),eastFrameTone:'pale-photo-fit',entryStillUnverified:true};}finally{if(own)b.window=window;else delete b.window;}};
 }

 // --- 192 + pick 981 ---
 {const previous=A.render,ID='way/1031892011';
  function render(b,f,add){return{...A.footprint(b,f,add,{key:'building192-v46',roof:'gable',floors:4}),strategy:'building192-v46',floors:4,heightMeasured:false,displayHeightRetained:true,facadesVerified:false,entranceVerified:false,upperSetbackReconstructed:false,scope:'observed-gable-and-storeys-only; original-display-envelope'};}
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):previous(b,f,add);};Y.Building192={id:ID,render};
  const prior981=A.render,clip=(poly,y,above)=>{const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],c=poly[(i+1)%poly.length],ia=above?a[1]>=y:a[1]<=y,ic=above?c[1]>=y:c[1]<=y;if(ia)out.push(a);if(ia!==ic){const t=(y-a[1])/(c[1]-a[1]);out.push(a.map((v,j)=>v+(c[j]-v)*t));}}return out;},append=(g,poly)=>{for(let i=1;i+1<poly.length;i++)g.v.push(...poly[0],...poly[i],...poly[i+1]);};
  A.render=function(b,f,add){if(f.properties.id!==ID)return prior981(b,f,add);
   const ring=f.geometry.coordinates[0],a=ring[0],c=ring[1],dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),onNorth=v=>Math.abs((v[0]-a[0])*dz-(v[2]-a[1])*dx)/len<.001,emit=b.e.add;let splitY=null,removedNorthBelts=0;
   b.e.add=function(k,g,m,color,p,uv){
    if(splitY!==null&&k==='box'&&p[1]===981&&p[0]===24&&color==='#c9cec0'){const h=Math.hypot(m[4],m[5],m[6]),w=Math.hypot(m[0],m[1],m[2]),d=Math.hypot(m[8],m[9],m[10]),mx=(a[0]+c[0])/2+dz/len*.025,mz=(a[1]+c[1])/2-dx/len*.025,fh=splitY-.55;if(Math.abs(h-.13)<.0001&&Math.abs(d-.11)<.0001&&Math.abs(w-len)<.001&&Math.hypot(m[12]-mx,m[14]-mz)<.001&&[2,3].some(j=>Math.abs(m[13]-(.55+j*fh))<.0001)){removedNorthBelts++;return;}}
    if(k!=='v30-walls-981-building192-v46')return emit.call(this,k,g,m,color,p,uv);
    splitY=.55+(Math.max(...g.v.filter((_,i)=>i%8===1))-.55)/4;const stone=new G.Geometry(),brick=new G.Geometry();
    for(let t=0;t<g.v.length;t+=24){const poly=[0,8,16].map(i=>g.v.slice(t+i,t+i+8));if(poly.every(onNorth)){append(stone,clip(poly,splitY,false));append(brick,clip(poly,splitY,true));}else stone.v.push(...g.v.slice(t,t+24));}
    emit.call(this,k,stone,m,color,p,uv);return emit.call(this,'tencent981-north-masonry',brick,m,'#666660',[30,p[1],p[2],p[3]],uv);
   };
   try{return{...prior981(b,{...f,properties:{...f.properties,height:16}},add),northMasonryCorrected:true,removedNorthBelts,displayHeightRetained:false,scope:'four-storey-proportion-fit-and-north-masonry; original-plan',displayHeightFitted:16,heightMeasured:false,masonrySplitHeight:splitY,masonrySplitMeasured:false,entranceVerified:false};}finally{b.e.add=emit;}
  };
 }

 // --- 982 height + Roof130 + Facade133 ---
 {const prior=A.render,ID='way/1031892012',BODY=13.6,RISE=2.8;
  A.render=function(b,f,add){if(f.properties.id!==ID||f.properties.pickId!==982)return prior.call(this,b,f,add);
   const fr=Y.ArchitectureAdapter.frame(f.geometry),oldRise=Math.min(5.4,Math.max(1.1,Math.min(fr.w,fr.d)*.17)),emit=(key,g,color,mat,id)=>{if(key.startsWith('v30-roof-')){const next=new G.Geometry();for(let i=0;i<g.v.length;i+=24){next.tri(...[0,8,16].map(j=>[g.v[i+j],BODY+(g.v[i+j+1]-BODY)*RISE/oldRise,g.v[i+j+2]]));for(let j=0;j<3;j++){next.v[i+j*8+6]=g.v[i+j*8+6];next.v[i+j*8+7]=g.v[i+j*8+7];}}g=next;}return add(key,g,color,mat,id);};
   return{...A.footprint(b,f,emit,{height:BODY+oldRise,floors:4,roof:'hip',style:'modern',key:'building982-height-fit'}),strategy:'building982-four-level-scale-fit',bodyHeight:BODY,roofRise:RISE,totalHeight:BODY+RISE,heightMeasured:false,observedSouthBands:4,roofTopologyVerified:false,entranceVerified:false};
  };
  const priorR=A.render;
  function layoutRoof(f){const ring=f.geometry.coordinates[0],o=ring[0],d=M.norm([ring[1][0]-o[0],0,ring[1][1]-o[1]]),local=p=>[(p[0]-o[0])*d[0]+(p[1]-o[1])*d[2],-(p[0]-o[0])*d[2]+(p[1]-o[1])*d[0]],r=ring.map(local),width=(r[3][0]+r[4][0])/2,branch=(r[1][0]+r[2][0])/2,north=(r[2][1]+r[3][1])/2,south=(r[4][1]+r[5][1])/2,ru=branch/2,rv=(north+south)/2;return{o,d,r,width,branch,north,south,ru,rv,local,world:(u,h,v)=>[o[0]+u*d[0]-v*d[2],h,o[1]+u*d[2]+v*d[0]],profile:(u,v)=>BODY+RISE*Math.max(0,Math.min(1,Math.max(v>=north-1e-7?1-Math.abs(v-rv)/(rv-north):-1,u<=branch+1e-7&&v<=rv+1e-7?1-Math.abs(u-ru)/ru:-1)))};}
  function splitLine(poly,line){const parts=[[],[]],dist=p=>p[0]*line[0]+p[1]*line[1]+line[2];for(let i=0;i<poly.length;i++){const a=poly[i],c=poly[(i+1)%poly.length],da=dist(a),dc=dist(c);if(da>=-1e-9)parts[0].push(a);if(da<=1e-9)parts[1].push(a);if(da*dc<-1e-16){const t=da/(da-dc),p=[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t];parts[0].push(p);parts[1].push(p);}}return parts.filter(p=>p.length>=3&&Math.abs(F.area([...p,p[0]]))>1e-9);}
  function roof130(f,q){const g=new G.Geometry(),h=q.rv-q.north,lines=[[1,0,-q.ru],[1,0,-q.branch],[0,1,-q.north],[0,1,-q.rv],[h,-q.ru,q.ru*q.north],[h,q.ru,-h*q.branch-q.ru*q.north]];
   function tri(a,c,d,depth=0){if(Math.abs((c[0]-a[0])*(d[1]-a[1])-(c[1]-a[1])*(d[0]-a[0]))<1e-10)return;if(depth<3){const mid=(x,y)=>[(x[0]+y[0])/2,(x[1]+y[1])/2],ab=mid(a,c),bc=mid(c,d),ca=mid(d,a);tri(a,ab,ca,depth+1);tri(ab,c,bc,depth+1);tri(ca,bc,d,depth+1);tri(ab,bc,ca,depth+1);return;}g.tri(...[a,c,d].map(p=>q.world(p[0],q.profile(...p),p[1])));}
   for(const pg of F.polygons(f.geometry))for(const t of F.capTriangles(pg)){let polys=[t.map(q.local)];for(const line of lines)polys=polys.flatMap(p=>splitLine(p,line));for(const p of polys)for(let i=1;i+1<p.length;i++)tri(p[0],p[i],p[i+1]);}return g;
  }
  function ends130(f,q){const g=new G.Geometry(),ring=f.geometry.coordinates[0],sgn=F.area(ring)>0?1:-1,h=q.rv-q.north,lines=[[1,0,-q.ru],[1,0,-q.branch],[0,1,-q.north],[0,1,-q.rv],[h,-q.ru,q.ru*q.north],[h,q.ru,-h*q.branch-q.ru*q.north]];
   for(let i=1;i<ring.length;i++){let a=q.local(ring[i-1]),c=q.local(ring[i]);if(sgn>0)[a,c]=[c,a];const cuts=[0,1];for(const l of lines){const da=l[0]*a[0]+l[1]*a[1]+l[2],dc=l[0]*c[0]+l[1]*c[1]+l[2];if(da*dc<0)cuts.push(da/(da-dc));}cuts.sort((a,b)=>a-b);for(let j=1;j<cuts.length;j++){const point=t=>[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t],p=point(cuts[j-1]),r=point(cuts[j]);if(Math.max(q.profile(...p),q.profile(...r))<BODY+1e-7)continue;const ps=[q.world(p[0],BODY,p[1]),q.world(r[0],BODY,r[1]),q.world(r[0],q.profile(...r),r[1]),q.world(p[0],q.profile(...p),p[1])];for(const ids of[[0,1,2],[0,2,3]]){const t=ids.map(i=>ps[i]);if(Math.hypot(...M.cross(M.sub(t[1],t[0]),M.sub(t[2],t[0])))>1e-9)g.tri(...t);}}}return g;
  }
  function slab130(q,u,v,w,d,offset,thickness){const g=new G.Geometry(),p=(x,z,t)=>q.world(x,q.profile(x,z)+t,z),x0=u-w/2,x1=u+w/2,z0=v-d/2,z1=v+d/2,top=[p(x0,z0,offset),p(x0,z1,offset),p(x1,z1,offset),p(x1,z0,offset)],bottom=[p(x0,z0,offset-thickness),p(x0,z1,offset-thickness),p(x1,z1,offset-thickness),p(x1,z0,offset-thickness)];g.quad(...top);g.quad(...bottom.slice().reverse());for(let i=0;i<4;i++){const j=(i+1)%4;g.quad(top[i],bottom[i],bottom[j],top[j]);}return g;}
  function equipment130(q,emit){const collectors=new G.Geometry(),frames=new G.Geometry(),supports=new G.Geometry(),headers=new G.Geometry(),panels=[],margin=1.20,stride=(q.width-2*margin)/14,pw=stride-.14,pd=2.0;
   for(let row=0;row<2;row++)for(let col=0;col<14;col++){const u=margin+stride*(col+.5),v=q.rv+1.75+row*2.72;panels.push({u,v,w:pw,d:pd,row,col});collectors.v.push(...slab130(q,u,v,pw,pd,.16,.035).v);frames.v.push(...slab130(q,u,v,pw+.10,pd+.10,.135,.045).v);for(const su of[-1,1])for(const sv of[-1,1])supports.v.push(...slab130(q,u+su*pw*.40,v+sv*pd*.36,.09,.12,.10,.10).v);const hv=v-pd/2-.075,cy=q.profile(u,hv)+.20,r=.105,n=16,x0=u-pw/2,x1=u+pw/2,point=(x,a)=>q.world(x,cy+Math.cos(a)*r,hv+Math.sin(a)*r);for(let j=0;j<n;j++){const a=j*2*Math.PI/n,c=(j+1)*2*Math.PI/n;headers.quad(point(x0,a),point(x0,c),point(x1,c),point(x1,a));headers.tri(q.world(x0,cy,hv),point(x0,c),point(x0,a));headers.tri(q.world(x1,cy,hv),point(x1,a),point(x1,c));}}
   emit('collectors',collectors,'#6c99ad',5);emit('collector-frames',frames,'#465653',29);emit('collector-supports',supports,'#5b625c',29);emit('collector-headers',headers,'#dbddd4',10);return panels;
  }
  A.render=function(b,f,add){if(f.properties.pickId!==982||f.properties.id!==ID)return priorR.call(this,b,f,add);
   const old=b.e.add,rows=[];b.e.add=function(k,g,m,c,p,uv){rows.push({k,g,m,c,p,uv});};let result;try{result=priorR.call(this,b,f,add);}finally{b.e.add=old;}
   const q=layoutRoof(f),originalRoof=rows.find(r=>r.k.startsWith('v30-roof-982-')),emit=(key,g,c,mat)=>old.call(b.e,'building982-roof130-'+key,g,M.identity(),c,[mat,982,0,0]);
   for(const r of rows)if(!r.k.startsWith('v30-roof-'))old.call(b.e,r.k,r.g,r.m,r.c,r.p,r.uv);
   emit('surface',roof130(f,q),originalRoof.c,originalRoof.p[0]);emit('ends',ends130(f,q),'#c5c5b9',24);equipment130(q,emit);
   return{...result,roof:'special',roofDetail:'l-shaped-intersecting-gables',roofTopologyVerified:true,roofBackSlopesFitted:true,solarCollectorRows:2,solarCollectorsPerRow:14,solarDimensionsFitted:true};
  };Y.Building982Roof130={layout:layoutRoof,roof:roof130,ends:ends130,equipment:equipment130};
  const priorF=A.render;
  function frameF(f){const ring=f.geometry.coordinates[0],e=ring.slice(1).map((b,i)=>({a:ring[i],b,z:(ring[i][1]+b[1])/2})).sort((a,b)=>b.z-a.z)[0],a=e.a[0]<e.b[0]?e.a:e.b,b=e.a[0]<e.b[0]?e.b:e.a,L=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L,nx=-uz,nz=ux;return{a,b,L,ux,uz,nx,nz,world:(u,y,z)=>[a[0]+ux*u+nx*z,y,a[1]+uz*u+nz*z],local:p=>[(p[0]-a[0])*ux+(p[2]-a[1])*uz,p[1],(p[0]-a[0])*nx+(p[2]-a[1])*nz]};}
  function layoutF(fr){const H=13.6,L=fr.L,base=.39*H,panelBottom=.405*H,panelTop=.84*H,panelWidth=.066*L,windows=[],panels=[];for(let i=0;i<7;i++){const u=(.155+.126*i)*L;panels.push({u,w:panelWidth,lo:panelBottom,hi:panelTop});for(const y of[.5*H,.738*H])windows.push({kind:'main',u,y,w:.048*L,h:.16*H,front:-.12});windows.push({kind:'clerestory',u,y:.963*H,w:.084*L,h:.052*H,front:0});for(const side of[-1,1])windows.push({kind:'base',u:u+side*.014*L,y:.21*H,w:.014*L,h:.21*H,front:0});}windows.push({kind:'west-strip',u:.055*L,y:.52*H,w:.045*L,h:.90*H,front:0});return{H,base,panelBottom,panelTop,panelWidth,windows,panels};}
  function southDetail(r,fr){if(r.k.startsWith('v30-')||r.k.startsWith('building982-roof130-'))return false;const p=[];for(let i=0;i<r.g.v.length;i+=8)p.push(fr.local(M.apply(r.m,[...r.g.v.slice(i,i+3),1])));const b=[0,1,2].map(i=>[Math.min(...p.map(p=>p[i])),Math.max(...p.map(p=>p[i]))]);return b[0][0]>=-.4&&b[0][1]<=fr.L+.4&&b[2][0]>-.40&&b[2][1]<.65&&b[1][0]>.3&&b[1][0]<13.25&&b[1][1]<13.3;}
  function facadeF(fr,q,emit){const groups=new Map(),get=(key,c,mat)=>{if(!groups.has(key))groups.set(key,{g:new G.Geometry(),c,mat});return groups.get(key).g;},paint={base:'#d8dbd0',main:'#9a9e90',band:'#d5d9cd',recess:'#818e88',frame:'#52675f',glass:'#688b83'};
   const box=(g,u,y,z,w,h,d)=>{const mesh=G.box();for(let i=0;i<mesh.v.length;i+=8){const v=mesh.v;g.vertex(fr.world(u+v[i]*w,y+v[i+1]*h,z+v[i+2]*d),[fr.ux*v[i+3]+fr.nx*v[i+5],v[i+4],fr.uz*v[i+3]+fr.nz*v[i+5]],v.slice(i+6,i+8));}},opening=(u,lo,hi,w)=>({min:[u-w/2,lo,-1],max:[u+w/2,hi,1]}),windowCut=w=>opening(w.u,w.y-w.h/2,w.y+w.h/2,w.w);
   function splitF(poly,axis,value,sign){const inside=[],outside=[],d=v=>sign*(v.q[axis]-value);for(let i=0;i<poly.length;i++){const a=poly[i],c=poly[(i+1)%poly.length],da=d(a),dc=d(c);(da>=0?inside:outside).push(a);if((da>0&&dc<0)||(da<0&&dc>0)){const t=da/(da-dc),mix=k=>a[k].map((v,j)=>v+(c[k][j]-v)*t),v={q:mix('q'),p:mix('p'),n:mix('n'),uv:mix('uv')};inside.push(v);outside.push(v);}}return{inside,outside};}
   function cutRecord(r,cuts){const v=r.g.v,inv=M.inverse(r.m),triangles=[],g=new G.Geometry();let changed=false;for(let i=0;i<v.length;i+=24){let polys=[[]];for(let j=0;j<3;j++){const k=i+j*8,p=M.apply(r.m,[v[k],v[k+1],v[k+2],1]).slice(0,3),n=M.norm([inv[0]*v[k+3]+inv[1]*v[k+4]+inv[2]*v[k+5],inv[4]*v[k+3]+inv[5]*v[k+4]+inv[6]*v[k+5],inv[8]*v[k+3]+inv[9]*v[k+4]+inv[10]*v[k+5]]);polys[0].push({p,n,q:fr.local(p),uv:[v[k+6],v[k+7]]});}for(const bx of cuts){const next=[];for(const p of polys){if([0,1,2].some(ax=>Math.max(...p.map(v=>v.q[ax]))<=bx.min[ax]||Math.min(...p.map(v=>v.q[ax]))>=bx.max[ax])){next.push(p);continue;}let rest=p,parts=[];for(let ax=0;ax<3;ax++)for(const[val,sgn]of[[bx.min[ax],1],[bx.max[ax],-1]]){const sp=splitF(rest,ax,val,sgn);if(sp.outside.length>=3)parts.push(sp.outside);rest=sp.inside;if(rest.length<3){parts=null;break;}}if(!parts){next.push(p);}else{changed=true;next.push(...parts);}}polys=next;}triangles.push(...polys);}if(!changed)return null;for(const p of triangles)for(let j=1;j+1<p.length;j++){const t=[p[0],p[j],p[j+1]],a=M.sub(t[1].p,t[0].p),c=M.sub(t[2].p,t[0].p);if(Math.hypot(...M.cross(a,c))<1e-9)continue;for(const v of t)g.vertex(v.p,M.norm(v.n),v.uv);}if(r.g.detailWidth)g.detailWidth=r.g.detailWidth;return g;}
   const cutPlane=(key,c,u,lo,hi,w,z,cuts)=>{const g=new G.Geometry().quad(fr.world(u-w/2,lo,z),fr.world(u+w/2,lo,z),fr.world(u+w/2,hi,z),fr.world(u-w/2,hi,z));get(key,c,24).v.push(...(cutRecord({g,m:M.identity()},cuts)||g).v);};
   const reveal=(key,c,u,lo,hi,w,z0,z1)=>{const g=get(key,c,24),x0=u-w/2,x1=u+w/2,quad=(...p)=>g.quad(...p.reverse());quad(fr.world(x0,lo,z0),fr.world(x0,hi,z0),fr.world(x0,hi,z1),fr.world(x0,lo,z1));quad(fr.world(x1,hi,z0),fr.world(x1,lo,z0),fr.world(x1,lo,z1),fr.world(x1,hi,z1));quad(fr.world(x0,hi,z0),fr.world(x1,hi,z0),fr.world(x1,hi,z1),fr.world(x0,hi,z1));quad(fr.world(x1,lo,z0),fr.world(x0,lo,z0),fr.world(x0,lo,z1),fr.world(x1,lo,z1));};
   const cuts=[...q.panels.map(p=>opening(p.u,p.lo,p.hi,p.w)),...q.windows.filter(w=>w.kind!=='main').map(windowCut)];
   for(const[key,c,lo,hi]of[['base',paint.base,.30,q.base],['main',paint.main,q.base,12.45],['band',paint.band,12.45,q.H]])cutPlane(key,c,fr.L/2,lo,hi,fr.L,0,cuts);
   for(const p of q.panels){cutPlane('recess',paint.recess,p.u,p.lo,p.hi,p.w,-.12,q.windows.filter(w=>w.kind==='main'&&w.u===p.u).map(windowCut));reveal('main-reveals',paint.main,p.u,p.lo,p.hi,p.w,0,-.12);}
   for(const w of q.windows){const lo=w.y-w.h/2,hi=w.y+w.h/2,c=w.kind==='base'?paint.base:w.kind==='clerestory'?paint.band:w.kind==='main'?paint.recess:paint.main;reveal('window-reveals-'+w.kind,c,w.u,lo,hi,w.w,w.front,-.25);box(get('glass',paint.glass,5),w.u,w.y,-.27,w.w,w.h,.035);const fg=get('frames',paint.frame,29),fw=.045;for(const side of[-1,1]){box(fg,w.u+side*(w.w/2-fw/2),w.y,-.225,fw,w.h,.085);box(fg,w.u,w.y+side*(w.h/2-fw/2),-.225,w.w,fw,.085);}if(w.kind==='main'){box(fg,w.u,w.y,-.225,.035,w.h,.085);box(fg,w.u,w.y+w.h*.14,-.225,w.w,.035,.085);}else if(w.kind==='clerestory')box(fg,w.u,w.y,-.225,.035,w.h,.085);else if(w.kind==='west-strip'){box(fg,w.u,w.y,-.225,.045,w.h,.085);for(const y of[q.base,8.35,11.65])box(fg,w.u,y,-.225,w.w,.055,.085);}}
   for(const[key,r]of groups)emit(key,r.g,r.c,r.mat);
  }
  A.render=function(b,f,add){if(f.properties.pickId!==982||f.properties.id!==ID)return priorF.call(this,b,f,add);
   const old=b.e.add,rows=[];b.e.add=function(k,g,m,c,p,uv){rows.push({k,g,m,c,p,uv});};let result;try{result=priorF.call(this,b,f,add);}finally{b.e.add=old;}
   const fr=frameF(f),q=layoutF(fr);let removed=0;
   for(const r of rows){if(southDetail(r,fr)){removed++;continue;}if(r.k.startsWith('v30-walls-982-')){const g=new G.Geometry();let ch=false;for(let i=0;i<r.g.v.length;i+=24){if([0,8,16].map(j=>fr.local(M.apply(r.m,[...r.g.v.slice(i+j,i+j+3),1]))).every(p=>Math.abs(p[2])<.0002)){ch=true;continue;}g.v.push(...r.g.v.slice(i,i+24));}if(ch){old.call(b.e,'building982-facade133-retained-wall',g,r.m,r.c,r.p,r.uv);continue;}}old.call(b.e,r.k,r.g,r.m,r.c,r.p,r.uv);}
   facadeF(fr,q,(key,g,c,mat)=>{if(g.v.length)old.call(b.e,'building982-facade133-'+key,g,M.identity(),c,[mat,982,0,0]);});
   return{...result,southFacadeProportionalFit:true,southObservedMainBays:7,southGenericRecordsRemoved:removed,entranceVerified:false};
  };Y.Building982Facade133={frame:frameF,layout:layoutF,southDetail,facade:facadeF};
 }

 // --- 128 & GroundCuts46 ---
 {const previous=A.render,ID='way/1101754970';
  function roofProfile(f){const fr=Y.ArchitectureAdapter.frame(f.geometry),cs=Math.cos(fr.r),sn=Math.sin(fr.r),h=f.properties.height,rise=Math.min(5,h*.28),body=h-rise;return{fr,body,rise,at:q=>body+rise*Math.sin(Math.PI*Math.max(0,((sn*(q[0]-fr.centre[0])+cs*(q[1]-fr.centre[1]))/fr.d+.5)*3%1))};}
  function render(b,f,add){const p=f.properties,g=f.geometry,id=p.pickId,{fr,body,rise,at}=roofProfile(f),es=F.polygons(g).flatMap(pg=>pg.flatMap((r,ri)=>r.slice(1).map((c,i)=>{const a=r[i],len=Math.hypot(c[0]-a[0],c[1]-a[1]),sgn=(F.area(r)>0?1:-1)*(ri?-1:1);return{a,c,len,ux:(c[0]-a[0])/len,uz:(c[1]-a[1])/len,nx:(c[1]-a[1])/len*sgn,nz:-(c[0]-a[0])/len*sgn};})));
   for(const e of es)if(e.len>=3)for(let t=1;t<e.len;t+=6){b.id=id;b.box(e.a[0]+e.ux*t-e.nx*.25,body/2,e.a[1]+e.uz*t-e.nz*.25,.18,body,.18,'#788e86',29);}
   add('v30-plinth-'+id+'-undefined',F.walls(g,.03,.30),'#afb5a9',10,id);add('128-east-west-roof-bands',F.profiledSurface(g,at,1),'#618d96',29,id);
   const ends=new G.Geometry();for(const e of es){const n=Math.max(1,Math.ceil(e.len/1.5));for(let k=0;k<n;k++){const a=[e.a[0]+e.ux*e.len*k/n,e.a[1]+e.uz*e.len*k/n],c=[e.a[0]+e.ux*e.len*(k+1)/n,e.a[1]+e.uz*e.len*(k+1)/n];ends.quad([a[0],body,a[1]],[c[0],body,c[1]],[c[0],at(c),c[1]],[a[0],at(a),a[1]]);}}
   add('128-east-west-roof-ends',ends,'#9baaa2',29,id);b.id=id;for(const e of es)if(e.len>=3.4)b.local((e.a[0]+e.c[0])/2,0,(e.a[1]+e.c[1])/2,Math.atan2(e.nx,e.nz),()=>b.box(0,body-.18,.01,e.len,.24,.30,'#c7cbbf',24));
   return{id:ID,strategy:'building128-v46',roofRuns:3,roofRunAxis:'east-west',roofRunAxisRadians:-fr.r,roofProfile:'inherited provisional sine arches',bodyHeight:body,roofRise:rise,originalOutline:true,sectionVerified:false,heightMeasured:false,supportLayoutVerified:false,clotheslinesVerified:false,wholeBuildingExteriorVerified:false};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):previous(b,f,add);};Y.Building128={id:ID,render,roofProfile};
 }
 {const bounds=r=>[Math.min(...r.map(p=>p[0])),Math.min(...r.map(p=>p[1])),Math.max(...r.map(p=>p[0])),Math.max(...r.map(p=>p[1]))],overlap=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
  const crosses=(a,b)=>{const side=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);for(let i=1;i<a.length;i++)for(let j=1;j<b.length;j++)if(side(a[i-1],a[i],b[j-1])*side(a[i-1],a[i],b[j])<0&&side(b[j-1],b[j],a[i-1])*side(b[j-1],b[j],a[i])<0)return true;return false;};
  const geometry=(source,cuts)=>{if(!cuts.length)return source;return{type:'MultiPolygon',coordinates:F.polygons(source).map(poly=>{const added=[],extent=bounds(poly[0]);for(const cut of cuts){const ring=cut.excavationRing||cut.ring;if(!overlap(extent,bounds(ring)))continue;const inside=ring.slice(0,-1).map(p=>F.insideRing(p,poly[0]));if(!inside.some(Boolean)&&!poly[0].some(p=>F.insideRing(p,ring))&&!crosses(ring,poly[0]))continue;if(!inside.every(Boolean))throw Error('Ground cut partially crosses ground patch');if(poly.slice(1).some(h=>ring.slice(0,-1).every(p=>F.insideRing(p,h))))continue;if(poly.slice(1).some(h=>overlap(bounds(h),bounds(ring))))throw Error('Ground cut partially crosses existing hole');added.push(ring);}return[...poly,...added];})};};
  Y.GroundCuts46={geometry,plate:(b,add,rect,cuts,index)=>{const[x,z,w,d]=rect,g=geometry({type:'Polygon',coordinates:[[[x,z],[x+w,z],[x+w,z+d],[x,z+d],[x,z]]]},cuts);if(F.polygons(g)[0].length===1){b.box(x+w/2,-1.1,z+d/2,w,1.8,d,'#e2e3d8',13);return;}add('ground-plate-'+index+'-top',F.surface(g,-.2),'#e2e3d8',13,999999);add('ground-plate-'+index+'-sides',F.walls(g,-2,-.2),'#e2e3d8',13,999999);}};
 }

 // --- 109, 104 ---
 {const previous=A.render,ID='way/1009052002',O=[-202.373,-308.887],R=.01193303606916781,W=11.145793556315295,D=16.85615,local=BK.local(O,R);
  const H={base:.12,eave:7,ridge:10},P={wall:'#e3e3d7',stone:'#b9bdb3',wood:'#865042',dark:'#435652',roof:'#67736d',tile:'#859088',red:'#984c3c'};
  function render(b,f){b.id=f.properties.pickId;const poly=f.geometry.coordinates[0].slice(0,-1).map(local),group=(n,fn)=>CK.group(b,'109-',n,fn),mesh=(n,g,c,mat=24)=>b.mesh('109-'+n,g,0,0,0,1,1,1,c,mat);
   function wall(name,a,c,holes=[]){const w=Math.hypot(c[0]-a[0],c[1]-a[1]);b.local(a[0],0,a[1],-Math.atan2(c[1]-a[1],c[0]-a[0]),()=>group(name,()=>{const ys=[H.base,7,...holes.flatMap(q=>[q.lo,q.hi])].sort((a,b)=>a-b).filter((x,i,a)=>!i||x!==a[i-1]);for(let j=1;j<ys.length;j++){const lo=ys[j-1],hi=ys[j],cuts=holes.filter(q=>q.lo<=lo&&q.hi>=hi).sort((a,b)=>a.x-b.x);let prev=0;for(const q of[...cuts,{x:w,w:0}]){const end=q.x-q.w/2;if(end>prev)b.box((prev+end)/2,(lo+hi)/2,-.15,end-prev,hi-lo,.30,P.wall,24);prev=q.x+q.w/2;}}b.box(w/2,.405,-.035,w,.83,.26,P.stone,24);for(const q of holes){const cy=(q.lo+q.hi)/2,hh=q.hi-q.lo;b.box(q.x,cy,-.055,q.w,hh,.07,P.dark,5);for(const x of[q.x-q.w/2,q.x,q.x+q.w/2])b.box(x,cy,.03,.085,hh+.10,.15,P.wood,6);for(const y of[q.lo,q.lo+.38,q.hi-.35,q.hi])b.box(q.x,y,.03,q.w+.10,.085,.15,P.wood,6);b.box(q.x,q.lo-.10,.04,q.w+.22,.12,.26,P.stone,24);}}));}
   b.local(O[0],0,O[1],R,()=>{
    mesh('original-base',G.polygon(poly,H.base),P.stone);mesh('ceiling',G.polygon(poly,H.eave-.10),P.wall);
    const southWidth=Math.hypot(poly[2][0]-poly[1][0],poly[2][1]-poly[1][1]);
    wall('south',poly[1],poly[2],[.30,.70].flatMap(q=>[{x:southWidth*q,w:1.82,lo:1.10,hi:3.06},{x:southWidth*q,w:1.82,lo:4.38,hi:6.42}]));
    wall('west-partially-observed',poly[0],poly[1],[.20,.50,.80].flatMap(q=>[{x:D*q,w:1.82,lo:1.10,hi:3.06},{x:D*q,w:1.82,lo:4.38,hi:6.42}]));wall('north-unverified',poly[4],poly[0]);
    group('corner-posts',()=>{for(const q of[poly[0],poly[1],poly[2]]){b.box(q[0],3.91,q[1],.26,6.18,.26,P.red,6);for(const h of[3.4,6.6])b.box(q[0],h,q[1],.28,.09,.28,'#b7a476',6);}});
    const shared=new G.Geometry();for(const[a,c]of[[poly[2],poly[3]],[poly[3],poly[4]]])shared.quad([a[0],.12,a[1]],[c[0],.12,c[1]],[c[0],7,c[1]],[a[0],7,a[1]]);mesh('shared-east-closure',shared,P.wall,24);
    const cut=.23,half=W/2+.40,cx=W/2,roof=new G.Geometry(),tiles=new G.Geometry(),gable=new G.Geometry(),end=t=>.60-1.35*Math.min(1,t/cut),y=t=>H.eave+3*Math.pow(t,1.4),pt=(side,t,u)=>[cx+side*half*(1-t),y(t),-end(t)+(D+2*end(t))*u],patch=(g,side,t0,t1,u0,u1,dy=0)=>{const a=[pt(side,t0,u0),pt(side,t0,u1),pt(side,t1,u1),pt(side,t1,u0)].map(q=>[q[0],q[1]+dy,q[2]]);if(side>0)a.reverse();g.quad(...a);};
    for(const side of[-1,1])for(let j=0;j<18;j++){const t0=j/18,t1=(j+1)/18;patch(roof,side,t0,t1,0,1);for(let z=.07;z<D-.02;z+=.24){const u=z/D;patch(tiles,side,t0,t1,u,Math.min(1,u+.055/D),.038);}}
    for(const south of[false,true]){for(let j=0;j<8;j++){const a=cut*j/8,c=cut*(j+1)/8,z=t=>south?D+end(t):-end(t),ps=[[-half*(1-a)+cx,y(a),z(a)],[half*(1-a)+cx,y(a),z(a)],[half*(1-c)+cx,y(c),z(c)],[-half*(1-c)+cx,y(c),z(c)]];if(!south)ps.reverse();roof.quad(...ps);}const z=south?D-.75:.75,a=[cx-half*(1-cut),y(cut),z],c=[cx+half*(1-cut),y(cut),z],top=[cx,10,z];if(south)gable.tri(a,c,top);else gable.tri(c,a,top);}
    mesh('north-south-curved-roof',roof,P.roof,2);tiles.detailWidth=.055;mesh('roof-tile-ribs',tiles,P.tile,2);mesh('red-gables',gable,P.red,6);
    group('roof-trim',()=>{b.box(cx,10.08,D/2,.28,.18,D-1.25,P.tile,2);for(const z of[.75,D-.75]){b.beam([cx-half*(1-cut),y(cut),z],[cx,10,z],.12,P.stone,24);b.beam([cx,10,z],[cx+half*(1-cut),y(cut),z],.12,P.stone,24);}b.box(-.32,6.83,D/2,.25,.28,D+.8,P.wood,6);});
    group('visible-eave-paint',()=>{b.box(-.34,6.68,D/2,.27,.13,D+.5,'#456b52',6);b.box(-.38,6.57,D/2,.29,.09,D+.5,'#647d83',6);for(let z=.60;z<D-.30;z+=.42)b.box(-.42,6.92,z,.45,.11,.17,'#c4bd99',6);for(const x of[0,W]){b.box(x,6.52,D-.08,.49,.22,.54,'#476a50',6);b.box(x,6.72,D+.03,.64,.15,.70,'#739083',6);b.box(x,6.86,D+.10,.81,.13,.82,'#93634a',6);b.box(x,6.45,D+.19,.29,.20,.16,'#497c80',6);}});
   });return{id:ID,strategy:'building109-v46',floors:2,eaveHeight:7,ridgeHeight:10,originalOutline:true,sharedEastBoundary:true,roofAxis:'north-south',entranceVerified:false,allFacadesVerified:false};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):previous(b,f,add);};Y.Building109={id:ID,render,local,width:W,depth:D,heights:H};
 }
 {const previous=A.render,ID='way/1009051997',O=[-325.363,-360.185],U=[22.769,-.266],V=[.154,12.425],point=(u,v,y)=>[O[0]+U[0]*u+V[0]*v,y,O[1]+U[1]*u+V[1]*v],COL={roof:'#72796c',tile:'#9ca08a',fascia:'#767968',end:'#c5c5b9'};
  function render(b,f,add){const result=previous(b,f,(key,...args)=>{if(!key.startsWith('v30-roof-'))add(key,...args);}),eave=result.bodyHeight,rise=result.roofRise,ridge=eave+rise,u0=-.014,u1=1.014,v0=0,v1=1.028,profile=(u,v)=>{const t=Math.max(0,1-Math.abs((v-.5)/.5));return eave+rise*Math.pow(t,1.35)+.14*Math.pow(Math.abs((u-.5)/.514),10)*(1-t);};
   const mesh=(key,g,c,mat=19)=>{b.id=f.properties.pickId;b.mesh('104-'+key,g,0,0,0,1,1,1,c,mat);},surfaces=new G.Geometry(),tiles=new G.Geometry(),ends=new G.Geometry(),patch=(g,a,c,v,w,off=0)=>{const ps=[[a,v],[c,v],[c,w],[a,w]].map(([u,z])=>point(u,z,profile(u,z)+off));if(w>v)ps.reverse();g.quad(...ps);};
   for(const[a,z]of[[v0,.5],[.5,v1]])for(let i=0;i<24;i++)for(let j=0;j<18;j++)patch(surfaces,u0+(u1-u0)*i/24,u0+(u1-u0)*(i+1)/24,a+(z-a)*j/18,a+(z-a)*(j+1)/18);
   for(let u=u0+.004;u<u1-.006;u+=.0102)for(const[a,z]of[[v0,.5],[.5,v1]])for(let j=0;j<18;j++)for(let k=0;k<3;k++)patch(tiles,u+k*.00105,Math.min(u+(k+1)*.00105,u1),a+(z-a)*j/18,a+(z-a)*(j+1)/18,.011+Math.sin((k+.5)*Math.PI/3)*.032);
   tiles.detailWidth=.024;
   for(const u of[0,1])for(let j=0;j<36;j++){const a=j/36,z=(j+1)/36,ps=[point(u,a,eave),point(u,z,eave),point(u,z,profile(u,z)),point(u,a,profile(u,a))];if(u===1)ps.reverse();ends.quad(...ps);}
   for(const v of[0,1])for(let j=0;j<24;j++){const a=j/24,z=(j+1)/24,ps=[point(a,v,eave),point(z,v,eave),point(z,v,profile(z,v)),point(a,v,profile(a,v))];if(v===0)ps.reverse();ends.quad(...ps);}
   mesh('roof-surface',surfaces,COL.roof);mesh('roof-tile-rolls',tiles,COL.tile);mesh('roof-gable-closures',ends,COL.end,24);b.id=f.properties.pickId;
   const beam=(name,a,c,width,color)=>CK.group(b,'104-',name,()=>b.beam(a,c,width,color,19));
   beam('ridge-cap',point(u0,.5,ridge+.065),point(u1,.5,ridge+.065),.18,COL.tile);
   for(const u of[u0,u1])for(const[a,z]of[[v0,.5],[.5,v1]])for(let j=0;j<18;j++)beam('gable-trim',point(u,a+(z-a)*j/18,profile(u,a+(z-a)*j/18)-.045),point(u,a+(z-a)*(j+1)/18,profile(u,a+(z-a)*(j+1)/18)-.045),.105,COL.fascia);
   for(const[v,a,z]of[[v1,u0,u1],[v0,u0,.376],[v0,.674,u1]])for(let j=0;j<24;j++)beam('eave-edge',point(a+(z-a)*j/24,v,profile(a+(z-a)*j/24,v)-.065),point(a+(z-a)*(j+1)/24,v,profile(a+(z-a)*(j+1)/24,v)-.065),.13,COL.fascia);
   return{...result,id:ID,strategy:'building104-roof-candidate-v46',roofAxis:'east-west',roofSegments:1,bodyGeometryPreserved:true,sourceOutline:true,mainEntranceVerified:false,storeysVerified:false,heightMeasured:false,northConnectorExcluded:true,limits:'Only roof form/material are registered to satellite and aerial context; facade openings, name, floor count, exact roof profile and heights remain unverified.'};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):previous(b,f,add);};Y.Building104={id:ID,render,point};
 }

 // --- 134 & 133 ---
 {const previous=A.render,ID='way/849765890',H=18.6,N=6,FH=3.02,faces=[{a:[-544.39,34.92],z:[-517.325,32.278],banks:[[.10,.13],[.32,.13],[.56,.14],[.80,.13]],stairs:[.21,.45,.69]},{a:[-585.469,42.593],z:[-544.039,38.529],banks:[[.10,.14],[.42,.24],[.81,.16]],stairs:[.25,.65]}];
  const normal=(a,z)=>{const l=Math.hypot(z[0]-a[0],z[1]-a[1]);return{l,ux:(z[0]-a[0])/l,uz:(z[1]-a[1])/l,nx:(z[1]-a[1])/l,nz:-(z[0]-a[0])/l};};
  function render(b,f,add){if(f.properties.id!==ID)return previous.call(this,b,f,add);const g=f.geometry,id=f.properties.pickId,old=[b.origin,b.rotation,b.id,b.anim],box=(k,x,y,z,w,h,d,col,mat=24)=>b.mesh(k,b.geo(k,G.box),x,y,z,w,h,d,col,mat);
   add('134-white-wall',F.walls(g,.30,H),'#dedfd8',24,id);add('134-base',F.walls(g,.03,.30),'#afb2a5',10,id);add('134-main-flat-roof',F.surface(g,H),'#737772',22,id);add('134-parapet',F.walls(g,H,H+.30),'#a1a69f',24,id);
   b.id=id;b.anim=0;
   try{for(let k=0;k<faces.length;k++){const face=faces[k],e=normal(face.a,face.z),r=Math.atan2(e.nx,e.nz),at=(t,fn)=>b.local(face.a[0]+e.ux*t,0,face.a[1]+e.uz*t,r,fn);
     for(const[fraction,widthFraction]of face.banks){const width=e.l*widthFraction;at(e.l*fraction,()=>{for(let floor=0;floor<N;floor++){const y=.58+floor*FH;box('134-north-balcony-glass',0,y+1.25,.048,width,1.70,.06,'#536c6a',28);box('134-north-balcony-sill',0,y+.33,.085,width+.10,.20,.16,'#dce0d8');box('134-north-balcony-top',0,y+2.16,.080,width+.10,.12,.16,'#e0e4dc');const panes=Math.max(2,Math.round(width/.90));for(let j=0;j<=panes;j++)box('134-north-balcony-mullion',-width/2+width*j/panes,y+1.25,.098,.055,1.75,.08,'#e5e8de',29);box('134-north-balcony-transom',0,y+1.47,.100,width,.06,.08,'#e1e6df',29);}b.mesh('134-local-balcony-cap-'+k+'-'+fraction,new G.Geometry().quad([-width/2,H+.13,.12],[width/2,H+.13,.12],[width/2,H+.68,-1.28],[-width/2,H+.68,-1.28]),0,0,0,1,1,1,'#616a64',22);});}
     for(const fraction of face.stairs)at(e.l*fraction,()=>{for(let floor=0;floor<N;floor++){const y=1.30+floor*FH,q=new G.Geometry(),R=.24;for(let j=0;j<12;j++){const a=j*Math.PI/6,c=(j+1)*Math.PI/6;q.tri([0,0,.074],[R*Math.cos(a),R*Math.sin(a),.074],[R*Math.cos(c),R*Math.sin(c),.074]);}b.mesh('134-round-stair-light',q,0,y,0,1,1,1,'#50615e',28);}});
    }
    const ring=g.coordinates[0];for(let k=1;k<ring.length;k++){const a=ring[k-1],z=ring[k],e=normal(a,z),sign=F.area(ring)>0?1:-1;e.nx*=sign;e.nz*=sign;if(e.l<5||e.nz<-.5)continue;const count=Math.max(1,Math.floor(e.l/3.7)),r=Math.atan2(e.nx,e.nz);for(let j=0;j<count;j++)b.local(a[0]+e.ux*e.l*(j+.5)/count,0,a[1]+e.uz*e.l*(j+.5)/count,r,()=>{for(let floor=0;floor<N;floor++){const y=1.80+floor*FH;box('134-unseen-window-fit',0,y,.055,1.85,1.68,.075,'#5a706c',28);box('134-unseen-sill-fit',0,y-.91,.085,2.00,.13,.16,'#d5ddd3');}});}
   }finally{[b.origin,b.rotation,b.id,b.anim]=old;}
   return{profile:'134-six-storey-offset-apartments',displayFloors:N,observedUpperRows:3,storeysVerified:false,height:H,heightMeasured:false,roof:'flat-main-local-balcony-slopes',sourceFootprintPreserved:true,unseenFacadesVerified:false,entranceVerified:false};
  }
  Y.Building134={id:ID,heightFit:H,displayFloors:N,observedUpperRows:3,storeysVerified:false,faces};A.render=render;
 }
 {const previous=A.render,ID='way/849765889',O=[-589.44,8.45],R=Math.atan2(4.019,40.977),H=18.6,local=BK.local(O,R),C={wall:'#dfded4',roof:'#85887e',edge:'#c3c6b9',glass:'#54736e',frame:'#e4e7dc',base:'#589081',dark:'#344d49'};
  function render(b,f){b.id=f.properties.pickId;const p=f.geometry.coordinates[0].slice(0,-1).map(local),mesh=(n,g,c,m=24)=>b.mesh('133-'+n,g,0,0,0,1,1,1,c,m),box=(n,x,y,z,w,h,d,c,m=24)=>CK.group(b,'133-',n,()=>b.box(x,y,z,w,h,d,c,m));
   const pane=(n,x,y,z,w,h)=>{box(n+'-glass',x,y,z,w,h,.05,C.glass,5);for(const dx of[-w/2,0,w/2])box(n+'-vertical',x+dx,y,z-.035,.055,h+.10,.07,C.frame);for(const yy of[y-h/2,y+h/2])box(n+'-horizontal',x,yy,z-.035,w+.10,.055,.07,C.frame);};
   const disc=(n,x,y,z,r,c)=>b.mesh('133-unit-circular-light',b.geo('133-unit-circular-light',()=>{const g=new G.Geometry();for(let i=0;i<24;i++){const a=2*Math.PI*i/24,q=2*Math.PI*(i+1)/24;g.tri([0,0,0],[Math.cos(q),Math.sin(q),0],[Math.cos(a),Math.sin(a),0]);}return g;}),x,y,z,r,r,1,c,5);
   b.local(O[0],0,O[1],R,()=>{mesh('ground',G.polygon(p,.04),C.base);mesh('roof',G.polygon(p,H),C.roof);
    const walls=new G.Geometry();for(let i=0;i<p.length;i++){const a=p[i],q=p[(i+1)%p.length];walls.quad([a[0],.04,a[1]],[q[0],.04,q[1]],[q[0],H,q[1]],[a[0],H,a[1]]);b.local((a[0]+q[0])/2,0,(a[1]+q[1])/2,-Math.atan2(q[1]-a[1],q[0]-a[0]),()=>{const len=Math.hypot(q[0]-a[0],q[1]-a[1]);box('perimeter-base',0,.42,0,len,.78,.10,C.base);box('roof-parapet',0,H+.28,0,len,.55,.15,C.edge);box('roof-cap',0,H+.57,0,len+.08,.065,.22,C.roof);});}mesh('retained-stepped-walls',walls,C.wall);
    const northZ=x=>x>p[7][0]?(p[5][1]+p[6][1])/2:0;
    for(const[i,q]of[{x:2.8,w:4.2},{x:19.9,w:9.0},{x:36.7,w:4.25},{x:46.5,w:4.1},{x:55.0,w:3.7},{x:64.5,w:4.15}].entries()){const z=northZ(q.x),depth=.58;for(let floor=0;floor<6;floor++){const y=.50+floor*3.0;box('north-balcony-'+i+'-apron',q.x,y+.38,z-depth/2,q.w,.68,depth,C.wall);pane('north-balcony-'+i,q.x,y+1.62,z-depth-.025,q.w-.20,1.78);for(const x of[q.x-q.w/2+.08,q.x+q.w/2-.08])box('north-balcony-'+i+'-cheek',x,y+1.38,z-depth/2,.16,2.8,depth,C.wall);box('north-balcony-'+i+'-sill',q.x,y+2.84,z-depth/2,q.w+.12,.13,depth+.12,C.edge);}box('balcony-roof-'+i,q.x,H+.20,z-depth/2,q.w+.18,.20,depth+.15,C.roof);}
    for(const[i,x]of[10.8,30.3,50.1,60.3].entries()){const z=northZ(x)-.10;for(let floor=1;floor<6;floor++)disc('north-stair-light-'+i,x,1.53+floor*3,z,.34,C.dark);const arch=new G.Geometry(),radius=.85,spring=1.6;for(let j=0;j<20;j++){const a=Math.PI*j/20,q=Math.PI*(j+1)/20;arch.quad([x+radius*Math.cos(a),spring+radius*Math.sin(a),z-.08],[x+(radius+.18)*Math.cos(a),spring+(radius+.18)*Math.sin(a),z-.08],[x+(radius+.18)*Math.cos(q),spring+(radius+.18)*Math.sin(q),z-.08],[x+radius*Math.cos(q),spring+radius*Math.sin(q),z-.08]);}mesh('north-entry-arch-'+i,arch,C.base);pane('north-entry-'+i,x,1.08,z-.04,1.62,2.04);for(const xx of[x-.94,x+.94])box('north-entry-jamb-'+i,xx,.9,z-.10,.18,1.6,.12,C.base);}
    for(const x of[6.5,14.0,26.1,33.0,42.8,48.5,52.0,57.5,62.0,67.4])for(let floor=0;floor<6;floor++)pane('north-small-window',x,2.05+floor*3,northZ(x)-.055,.90,1.35);
   });
   return{id:ID,strategy:'building133-v46',floors:6,originalOutline:true,northFacadeRegistered:true,roof:'flat-stepped-outline',measuredHeight:false,allFacadesVerified:false,limits:'Six visible floors; north balconies, four circular stair-light bays and arch entries are photo fits. South and end openings, exact height and roof fixtures remain unverified.'};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):previous(b,f,add);};Y.Building133={id:ID,render,local};
 }

 // --- 173 + pick 898 ---
 {const previous=A.render,ID='way/916931886',O=[-967.412,21.596],R=Math.atan2(.255,19.438),H=9.65,local=BK.local(O,R),K={wall:'#dfdfd8',base:'#b7b6ab',glass:'#75968b',white:'#e9ebe3',red:'#a46a5a',dark:'#485e56',cap:'#66695f'};
  function render(b,f){b.id=f.properties.pickId;const p=f.geometry.coordinates[0].slice(0,-1).map(local),old=b.e.add;b.e.add=function(k,...a){return old.call(this,'173-'+k,...a);};const mesh=(k,g,col,mat=24)=>b.mesh(k,g,0,0,0,1,1,1,col,mat);
   const window=(x,y,w,h,z=0)=>{b.box(x,y,z-.045,w,h,.045,K.glass,5);for(const dx of[-w/2,0,w/2])b.box(x+dx,y,z-.08,.055,h+.09,.07,K.white,24);for(const dy of[-h/2,h/2])b.box(x,y+dy,z-.08,w+.10,.055,.07,K.white,24);};
   const roofInset=(q,d)=>{let area=0;for(let i=0;i<q.length;i++)area+=q[i][0]*q[(i+1)%q.length][1]-q[(i+1)%q.length][0]*q[i][1];const sign=Math.sign(area),lines=q.map((a,i)=>{const c=q[(i+1)%q.length],v=[c[0]-a[0],c[1]-a[1]],l=Math.hypot(...v);return{a:[a[0]-sign*v[1]*d/l,a[1]+sign*v[0]*d/l],v};});return q.map((_,i)=>{const a=lines[(i+q.length-1)%q.length],c=lines[i],cross=(x,y)=>x[0]*y[1]-x[1]*y[0],t=cross([c.a[0]-a.a[0],c.a[1]-a.a[1]],c.v)/cross(a.v,c.v);return[a.a[0]+a.v[0]*t,a.a[1]+a.v[1]*t];});};
   try{b.local(O[0],0,O[1],R,()=>{const walls=new G.Geometry();for(let i=0;i<p.length;i++){const a=p[i],q=p[(i+1)%p.length];walls.quad([a[0],.04,a[1]],[q[0],.04,q[1]],[q[0],H,q[1]],[a[0],H,a[1]]);}mesh('original-T-walls',walls,K.wall);mesh('base',G.polygon(p,.08),K.base);const inside=roofInset(p,.92),roof=new G.Geometry();for(let i=0;i<p.length;i++){const j=(i+1)%p.length,a=p[i],q=p[j],c=inside[j],d=inside[i];roof.quad([a[0],H,a[1]],[q[0],H,q[1]],[c[0],H+.80,c[1]],[d[0],H+.80,d[1]]);b.beam([a[0],H-.18,a[1]],[q[0],H-.18,q[1]],.19,K.base,24);b.beam([d[0],H+.82,d[1]],[c[0],H+.82,c[1]],.095,K.cap,24);}mesh('short-red-perimeter-slopes',roof,K.red,2);mesh('flat-roof-centre',G.polygon(inside,H+.80),K.cap,2);for(let floor=0;floor<3;floor++)for(const x of[2.05,3.35,6.2,7.5,11.85,13.15,16.35,17.65])window(x,1.95+floor*3.05,.90,1.72);for(const y of[.70,3.35,6.40])b.box(9.72,y,-.018,19.44,.055,.07,K.base,24);b.box(9.65,1.17,-.075,1.72,2.28,.07,K.dark,6);const arch=new G.Geometry();for(let i=0;i<24;i++){const a=Math.PI*i/24,q=Math.PI*(i+1)/24;arch.quad([9.65+.86*Math.cos(a),1.72+.86*Math.sin(a),-.13],[9.65+1.05*Math.cos(a),1.72+1.05*Math.sin(a),-.13],[9.65+1.05*Math.cos(q),1.72+1.05*Math.sin(q),-.13],[9.65+.86*Math.cos(q),1.72+.86*Math.sin(q),-.13]);}mesh('north-entry-arch',arch,K.base);for(const x of[8.70,10.60])b.box(x,.90,-.12,.17,1.65,.12,K.base,24);b.local(p[0][0],0,p[0][1],Math.PI/2,()=>{for(let floor=0;floor<3;floor++){window(-1.65,2.05+floor*3.05,2.70,1.70,-.18);if(floor<2)b.box(-1.65,3.21+floor*3.05,-.20,2.82,.56,.11,K.red,24);}});});}finally{b.e.add=old;}
   return{id:ID,strategy:'building173-v46',floors:3,originalTOutline:true,shortPerimeterSlope:true,northPhotoNumberReadable:127,heightMeasured:false,allFacadesVerified:false,limits:'OSM house 127 and official numbered photograph. Three floors and short red roof edges; dimensions fitted. Southern/eastern openings and roof drainage details unresolved.'};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):previous(b,f,add);};Y.Building173={id:ID,render,local};
  const prior898=A.render;
  A.render=function(b,f,add){if(f.properties.id!==ID)return prior898.call(this,b,f,add);const old=b.box,had=Object.hasOwn(b,'box');let changed=0;
   b.box=function(x,y,z,w,h,d,col,mat,...rest){if(Math.abs(x-9.65)>1e-8||Math.abs(y-1.17)>1e-8||Math.abs(z+.075)>1e-8||Math.abs(w-1.72)>1e-8||Math.abs(h-2.28)>1e-8||Math.abs(d-.07)>1e-8||mat!==6)return old.call(this,x,y,z,w,h,d,col,mat,...rest);const p=[[x-w/2,y-h/2],[x+w/2,y-h/2]];for(let i=0;i<=24;i++){const a=Math.PI*i/24;p.push([x+.86*Math.cos(a),1.72+.86*Math.sin(a)]);}const g=new G.Geometry(),uv=q=>[(q[0]-(x-w/2))/w,(q[1]-(y-h/2))/h],tri=(a,c,e)=>g.tri(a,c,e,[uv(a),uv(c),uv(e)]),at=(q,z)=>[q[0],q[1],z],front=z-d/2,back=z+d/2;for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length];tri([x,y,front],at(c,front),at(a,front));tri([x,y,back],at(a,back),at(c,back));g.quad(at(a,front),at(c,front),at(c,back),at(a,back));}this.mesh('898-arched-entry-backing',g,0,0,0,1,1,1,col,mat);changed++;};
   let r;try{r=prior898.call(this,b,f,add);}finally{if(had)b.box=old;else delete b.box;}return{...r,archedBackingCorrected:changed,doorLeafLayoutVerified:false};
  };
 }

 // --- 129 ---
 {const prior=A.render,ID='way/1101754971';
  function render(b,f){b.id=f.properties.pickId;const p=f.geometry.coordinates[0].slice(0,4),C={roof:'#369ac4',frame:'#edf1e8',steel:'#b6c4bc',dark:'#617b79'},q=(u,v,h)=>[(1-v)*((1-u)*p[0][0]+u*p[1][0])+v*((1-u)*p[3][0]+u*p[2][0]),h,(1-v)*((1-u)*p[0][1]+u*p[1][1])+v*((1-u)*p[3][1]+u*p[2][1])],mesh=(n,g,c,m=9)=>b.mesh('129-'+n,g,0,0,0,1,1,1,c,m),height=t=>2.75+.93*Math.sin(Math.PI*t),beams=[],beam=(a,c,width,color=C.frame)=>beams.push({a,c,width,color}),W=Math.hypot(p[1][0]-p[0][0],p[1][1]-p[0][1]),D=Math.hypot(p[3][0]-p[0][0],p[3][1]-p[0][1]);let plateIndex=0;
   function plate(poly,v){const g=new G.Geometry(),flat=G.polygon(poly),dv=.09/D,at=(a,side)=>q(a[0],v+side*dv,a[1]);for(let i=0;i<flat.v.length;i+=24){const a=[flat.v[i],flat.v[i+2]],b0=[flat.v[i+8],flat.v[i+10]],c=[flat.v[i+16],flat.v[i+18]];g.tri(at(a,-1),at(b0,-1),at(c,-1));g.tri(at(c,1),at(b0,1),at(a,1));}for(let i=0;i<poly.length;i++){const a=poly[i],b0=poly[(i+1)%poly.length];g.quad(at(a,1),at(b0,1),at(b0,-1),at(a,-1));}const index=plateIndex++;mesh('painted-plate-'+index,g,C.frame,38);
    if(poly.length===6&&poly[0][1]===.12){const foot=new G.Geometry(),lo=.016,hi=.124,um=(poly[0][0]+poly[1][0])/2,half=(poly[1][0]-poly[0][0])/2,topHalf=half+((poly[2][0]-um)-half)*(hi-.12)/(1.35-.12),ring=[[um-half,-1],[um+half,-1],[um+half,1],[um-half,1]],lower=ring.map(([u,s])=>q(u,v+s*dv,lo)),seam=ring.map(([u,s])=>q(u,v+s*dv,.12)),upper=ring.map(([u,s])=>q(um+Math.sign(u-um)*topHalf,v+s*dv,hi)),center=q(um,v,(lo+hi)/2);for(const[a,z]of[[lower,seam],[seam,upper]])for(let i=0;i<4;i++){const j=(i+1)%4,ps=[a[i],a[j],z[j],z[i]],n=M.cross(M.sub(ps[1],ps[0]),M.sub(ps[2],ps[0])),mid=ps[0].map((_,k)=>ps.reduce((s,p)=>s+p[k],0)/4);if(n.reduce((s,a,k)=>s+a*(mid[k]-center[k]),0)<0)ps.reverse();foot.quad(...ps);}mesh('post-ground-continuation-'+index,foot,C.frame,38);}
   }
   for(let k=0;k<2;k++){const u0=k/2,u1=(k+1)/2,skin=new G.Geometry(),bottom=new G.Geometry(),edge=new G.Geometry();for(let i=0;i<30;i++){const t0=i/30,t1=(i+1)/30,u=u0+(u1-u0)*t0,w=u0+(u1-u0)*t1,a=q(u,0,height(t0)),c=q(w,0,height(t1)),d=q(w,1,height(t1)),e=q(u,1,height(t0));skin.quad(e,d,c,a);bottom.quad(a.map((x,i)=>i===1?x-.055:x),c.map((x,i)=>i===1?x-.055:x),d.map((x,i)=>i===1?x-.055:x),e.map((x,i)=>i===1?x-.055:x));for(const v of[0,1]){const av=q(u,v,height(t0)),cv=q(w,v,height(t1));edge.quad(av,cv,[cv[0],cv[1]-.16,cv[2]],[av[0],av[1]-.16,av[2]]);}}mesh('roof-'+k,skin,C.roof,28);mesh('roof-underside-'+k,bottom,'#479cba',28);mesh('roof-end-frame-'+k,edge,C.frame,9);
    for(const v of[.025,.34,.66,.975]){const um=(u0+u1)/2;plate([[um-.27/W,.12],[um+.27/W,.12],[um+.17/W,1.35],[um+.22/W,2.08],[um-.22/W,2.08],[um-.17/W,1.35]],v);for(const side of[-1,1]){const upper=[],lower=[];for(let j=0;j<=24;j++){const t=j/24,uu=um+side*.215*t,yy=2.03+(height(.5+side*.43)-.12-2.03)*Math.pow(t,.62),half=(.31-.12*t)/2;upper.push([uu,yy+half]);lower.push([uu,yy-half]);}plate([...upper,...lower.reverse()],v);}for(let i=0;i<30;i++){const t0=i/30,t1=(i+1)/30;beam(q(u0+(u1-u0)*t0,v,height(t0)-.08),q(u0+(u1-u0)*t1,v,height(t1)-.08),.075);}}
    for(const t of[0,.25,.5,.75,1])beam(q(u0+(u1-u0)*t,0,height(t)-.07),q(u0+(u1-u0)*t,1,height(t)-.07),.06,C.steel);for(const t of[0,1]){const u=u0+(u1-u0)*t;beam(q(u,0,height(t)-.14),q(u,1,height(t)-.14),.12);}
   }
   CK.group(b,'129-','frame',()=>{for(const q of beams)b.beam(q.a,q.c,q.width/2,q.color,38);});
   return{id:ID,strategy:'building129-v46',roofRuns:2,roofAxes:['north-south','north-south'],openSides:true,postStationsFitted:4,lowestRoof:2.75,highestRoof:3.68,originalOutline:true,heightMeasured:false,currentStateVerified:false};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):prior(b,f,add);};Y.Building129={id:ID,render};
 }

 // --- 154, 164 (shared table) ---
 for(const[ID,exp,key,strat]of[['way/876533970','Building154','154-five-floor-mass','building154-five-floor-mass'],['way/876533987','Building164','164-five-floor-mass','building164-five-floor-mass']]){
  const previous=A.render;A.render=function(b,f,add){if(f.properties.id!==ID)return previous.call(this,b,f,add);return{...A.footprint(b,f,add,{height:15,floors:5,roof:'flat',style:'dorm',key}),strategy:strat,officialFloors:5,heightMeasured:false,sourceFootprintPreserved:true,allFacadesVerified:false,entranceVerified:false,externalAppendagesVerified:false};};Y[exp]={id:ID,officialFloors:5,heightFit:15};
 }

 // --- 174 & 184 (shared helper) ---
 for(const[ID,exp,prefix,prof]of[['way/916931887','Building174','174-t-','174-original-t-three-floor-flat'],['way/916931897','Building184','184-long-','184-original-long-three-floor-flat']]){
  const previous=A.render,H=9.6,N=3;
  A.render=function(b,f,add){if(f.properties.id!==ID)return previous.call(this,b,f,add);const g=f.geometry,id=f.properties.pickId,old=[b.origin,b.rotation,b.id,b.anim];add(prefix+'body',F.walls(g,.30,H),'#d5d9cc',24,id);add(prefix+'plinth',F.walls(g,.03,.30),'#afb5a9',10,id);add(prefix+'flat-roof',F.surface(g,H),'#73776a',22,id);add(prefix+'roof-rim-fit',F.walls(g,H,H+.22),'#abb1a2',24,id);b.id=id;b.anim=0;
   try{const ring=g.coordinates[0],sign=F.area(ring)>0?1:-1,fh=(H-.55)/N;for(let k=1;k<ring.length;k++){const a=ring[k-1],c=ring[k],len=Math.hypot(c[0]-a[0],c[1]-a[1]);if(len<3.4)continue;const ux=(c[0]-a[0])/len,uz=(c[1]-a[1])/len,nx=uz*sign,nz=-ux*sign,r=Math.atan2(nx,nz),count=Math.max(1,Math.floor(len/4.35)),stride=len/count,ww=Math.min(2.75,stride*.68),wh=Math.min(2.65,fh*.63);for(let floor=0;floor<N;floor++)for(let j=0;j<count;j++)b.window(a[0]+ux*(j+.5)*stride+nx*.045,.55+fh*(floor+.52),a[1]+uz*(j+.5)*stride+nz*.045,ww,wh,r,'#d2d8c9');}}finally{[b.origin,b.rotation,b.id,b.anim]=old;}
   return{profile:prof,observedFloors:N,height:H,heightMeasured:false,sourceFootprintPreserved:true,unseenFacadesVerified:false,entranceVerified:false};
  };Y[exp]={id:ID,heightFit:H,officialFloors:N,roof:'flat'};
 }

 // --- 145 ---
 {const previous=A.render,ID='way/849765892',O=[-676.748,8.761],angle=0.11168052178158522,C={red:'#bd6d59',white:'#e3e3dd',base:'#91958e',glass:'#71898a',dark:'#344344',frame:'#d9dfd9',roof:'#b77861',tile:'#cf9274',terrace:'#92988c',metal:'#bbc0b6'},H={base:.42,floor:2.88,terrace:14.82,atticEave:17.65,ridge:20.10},wings=[{name:'west',x0:0,x1:48.81,depth:17.934,setback:7.0,ridgeZ:12.45},{name:'east',x0:48.81,x1:71.445,depth:13.307,setback:5.55,ridgeZ:9.40}],local=BK.local(O,angle);
  function render(b,f){b.id=f.properties.pickId;const mesh=(n,g,col,mat=24)=>b.mesh('145-'+n,g,0,0,0,1,1,1,col,mat),group=(n,fn)=>CK.group(b,'145-',n,fn);
   const window=(x,y,z,w,h,axis='x')=>b.local(x,y,z,axis==='x'?0:Math.PI/2,()=>{b.box(0,0,-.115,w,h,.06,C.glass,5);for(const q of[-1,1]){b.box(q*w/2,0,.005,.065,h+.09,.18,C.frame,24);b.box(0,q*h/2,.005,w+.09,.065,.18,C.frame,24);}const n=w>4?Math.round(w/.70):2;for(let i=1;i<n;i++)b.box(-w/2+i*w/n,0,.012,.042,h,.14,C.frame,24);b.box(0,-h*.18,.019,w,.035,.14,C.frame,24);});
   function facade(name,a,q,top,count,continuous=false){const dx=q[0]-a[0],dz=q[1]-a[1],len=Math.hypot(dx,dz),holes=[];for(let row=0;row<5;row++){const y=H.base+row*H.floor+.81;for(let i=0;i<count;i++){const pitch=len/count;holes.push({x:pitch*(i+.5),lo:y,hi:y+1.68,w:continuous?pitch-.18:Math.min(2.35,pitch*.68)});}}
    b.local(a[0],0,a[1],-Math.atan2(dz,dx),()=>group(name,()=>{const levels=[H.base,top,...holes.flatMap(h=>[h.lo,h.hi])].filter((v,i,s)=>s.indexOf(v)===i&&v<=top).sort((a,b)=>a-b);for(let j=1;j<levels.length;j++){const lo=levels[j-1],hi=levels[j],cuts=holes.filter(h=>h.lo<=lo+.001&&h.hi>=hi-.001).sort((a,b)=>a.x-b.x);let cursor=0;const wall=(l,r)=>{if(r-l>.001)b.box((l+r)/2,(lo+hi)/2,-.18,r-l,hi-lo,.36,C.red,24);};for(const h of cuts){wall(cursor,h.x-h.w/2);cursor=h.x+h.w/2;}wall(cursor,len);}b.box(len/2,H.base/2,-.18,len,H.base,.36,C.base,24);for(const h of holes)window(h.x,(h.lo+h.hi)/2,.06,h.w,h.hi-h.lo);for(let row=0;row<5;row++)b.box(len/2,H.base+row*H.floor+.08,.035,len,.105,.13,C.white,24);if(continuous)for(let row=1;row<5;row++)for(let i=1;i<count;i+=3){const x=len*i/count,y=H.base+row*H.floor+.40;b.box(x,y,.50,.72,.52,.48,C.metal,24);for(let k=0;k<5;k++)b.box(x,y-.19+k*.095,.753,.57,.025,.025,C.base,24);b.box(x,y-.32,.45,.86,.065,.80,C.base,24);}}));}
   const surface=(name,pts,col=C.roof)=>{const g=new G.Geometry();if((pts[1][2]-pts[0][2])*(pts[2][0]-pts[0][0])-(pts[1][0]-pts[0][0])*(pts[2][2]-pts[0][2])<0)pts.reverse();g.quad(...pts);mesh(name,g,col,2);};
   function pitched(name,x0,x1,z0,z1,y0,y1){surface(name,[[x0,y0,z0],[x1,y0,z0],[x1,y1,z1],[x0,y1,z1]]);const tile=new G.Geometry(),dy=y1-y0,dz=z1-z0,ln=Math.hypot(dy,dz),q=(...p)=>{if(dz>0)p.reverse();tile.quad(...p);};for(let x=x0+.12;x<x1;x+=.24)q([x,y0+.023,z0],[Math.min(x+.032,x1),y0+.023,z0],[Math.min(x+.032,x1),y1+.023,z1],[x,y1+.023,z1]);for(let t=.34;t<ln;t+=.34){const u=t/ln,v=Math.min(1,(t+.026)/ln);q([x0,y0+dy*u+.020,z0+dz*u],[x1,y0+dy*u+.020,z0+dz*u],[x1,y0+dy*v+.020,z0+dz*v],[x0,y0+dy*v+.020,z0+dz*v]);}tile.detailWidth=.026;mesh(name+'-tile-seams',tile,C.tile,2);}
   function attic(w){const{name,x0,x1,depth,setback,ridgeZ}=w,L=x1-x0,upperHeight=H.atticEave-H.terrace;pitched(name+'-north-low-skirt',x0-.17,x1+.17,-.25,1.85,H.terrace-.20,H.terrace+.55);surface(name+'-open-north-terrace',[[x0,H.terrace,1.85],[x0,H.terrace,setback],[x1,H.terrace,setback],[x1,H.terrace,1.85]],C.terrace);
    group(name+'-white-attic',()=>{b.box((x0+x1)/2,H.terrace+.28,setback+.13,L,.56,.26,C.white,24);b.box((x0+x1)/2,H.atticEave-.20,setback+.13,L,.40,.26,C.white,24);const n=name==='west'?14:6;for(let i=0;i<n;i++){const pitch=L/n,x=x0+(i+.5)*pitch;window(x,H.terrace+1.51,setback-.035,1.55,1.50);b.box(x-pitch/2+(pitch-1.55)/4,H.terrace+1.51,setback+.13,(pitch-1.55)/2,1.82,.26,C.white,24);b.box(x+pitch/2-(pitch-1.55)/4,H.terrace+1.51,setback+.13,(pitch-1.55)/2,1.82,.26,C.white,24);}b.box((x0+x1)/2,(H.terrace+H.atticEave)/2,depth-.14,L,upperHeight,.28,C.white,24);for(let i=0;i<n;i++)b.local(x0+(i+.5)*L/n,H.terrace+1.51,depth+.02,Math.PI,()=>window(0,0,0,1.55,1.50));});
    pitched(name+'-upper-north-pitch',x0-.22,x1+.22,setback-.18,ridgeZ,H.atticEave,H.ridge);pitched(name+'-upper-south-pitch',x0-.22,x1+.22,ridgeZ,depth+.26,H.ridge,H.atticEave);
    const g=new G.Geometry();for(const x of[x0,x1]){const tri=(...v)=>g.tri(...(x===x0?v.reverse():v));tri([x,H.terrace,setback],[x,H.atticEave,setback],[x,H.terrace,depth]);tri([x,H.atticEave,setback],[x,H.atticEave,depth],[x,H.terrace,depth]);tri([x,H.atticEave,setback],[x,H.ridge,ridgeZ],[x,H.atticEave,depth]);}mesh(name+'-attic-end-walls-fitted',g,C.white);
    group(name+'-roof-edge',()=>{b.beam([x0-.22,H.ridge+.02,ridgeZ],[x1+.22,H.ridge+.02,ridgeZ],.13,C.tile,2);b.beam([x0-.22,H.atticEave,depth+.26],[x1+.22,H.atticEave,depth+.26],.11,C.base,24);});
    group(name+'-roof-vents-fitted',()=>{const count=name==='west'?7:3;for(let i=0;i<count;i++){const x=x0+(i+.5)*L/count,z=setback+(ridgeZ-setback)*.62,y=H.atticEave+(H.ridge-H.atticEave)*.62;b.box(x,y+.18,z,1.05,.40,.50,C.metal,24);b.box(x,y+.21,z-.27,.79,.13,.035,C.dark,24);b.box(x,y+.41,z,1.18,.065,.63,C.metal,24);}});
   }
   function stair(x,depth,name){group(name,()=>{b.box(x,H.terrace/2,-.28,2,H.terrace,.85,C.white,24);for(let row=0;row<5;row++)window(x,H.base+row*H.floor+1.65,-.72,.92,1.02);b.box(x,H.terrace+.70,.18,2,1.40,1.65,C.white,24);window(x,H.terrace+.78,-.72,1.02,.70);mesh(name+'-white-gable',new G.Geometry().tri([x-1.1,H.terrace+1.36,-.74],[x,H.terrace+2.20,-.74],[x+1.1,H.terrace+1.36,-.74]),C.white);surface(name+'-gable-west-roof',[[x-1.22,H.terrace+1.32,-.89],[x,H.terrace+2.23,-.89],[x,H.terrace+2.23,1.96],[x-1.22,H.terrace+1.32,1.96]]);surface(name+'-gable-east-roof',[[x,H.terrace+2.23,-.89],[x+1.22,H.terrace+1.32,-.89],[x+1.22,H.terrace+1.32,1.96],[x,H.terrace+2.23,1.96]]);const rear=new G.Geometry(),top=H.terrace+1.40,ridge=H.terrace+2.23,edge=ridge-.91/1.22,back=1.005,front=-.645;rear.quad([x-1,top,back],[x+1,top,back],[x+1,edge,back],[x-1,edge,back]);rear.tri([x-1,edge,back],[x+1,edge,back],[x,ridge,back]);rear.quad([x-1,top,front],[x-1,top,back],[x-1,edge,back],[x-1,edge,front]);rear.quad([x+1,top,back],[x+1,top,front],[x+1,edge,front],[x+1,edge,back]);mesh(name+'-rear-roof-closure',rear,C.white);});}
   b.local(O[0],0,O[1],angle,()=>{const ring=f.geometry.coordinates[0].slice(0,-1).map(local);mesh('exact-original-stepped-base',G.polygon(ring,H.base),C.base);mesh('fifth-floor-ceiling',G.polygon(ring,H.terrace-.08),C.white);facade('north-glazed-band-observed',ring[5],ring[0],H.terrace,24,true);for(const[i,n]of[[0,6],[1,16],[2,2],[3,8],[4,4]])facade('other-face-'+i+'-fitted',ring[(i+1)%ring.length],ring[i],H.terrace,n,false);for(const w of wings)attic(w);stair(8.15,17.934,'west-end-stair-fitted');stair(40.1,17.934,'west-visible-north-stair');stair(60.05,13.307,'east-visible-north-stair');
    const divider=new G.Geometry(),profile=[[-.26,H.terrace+.10],[1.85,H.terrace+.75],[5.4,H.atticEave+.12],[9.4,H.ridge+.18],[12.45,H.ridge+.18],[13.45,H.ridge-.35]];for(let i=1;i<profile.length;i++){const a=profile[i-1],q=profile[i];for(const x of[48.69,48.93]){const v=[[x,H.terrace,a[0]],[x,a[1],a[0]],[x,q[1],q[0]],[x,H.terrace,q[0]]];divider.quad(...(x===48.69?v.reverse():v));}divider.quad([48.69,q[1],q[0]],[48.93,q[1],q[0]],[48.93,a[1],a[0]],[48.69,a[1],a[0]]);}mesh('roof-division-fitted',divider,C.white);
   });
   return{id:ID,strategy:'building145-v46',storeys:6,fullLowerStoreys:5,northTerrace:true,setbackAttic:true,originalSteppedFootprint:true,roofWings:2,allFacadesVerified:false,exactRoofVerified:false,heightMeasured:false};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):previous(b,f,add);};Y.Building145={id:ID,render,O,angle,H,wings,local};
 }

 // --- 159, 155, 189 ---
 {const prior=A.render,ID='way/876533975';
  function render(b,f,add){const ring=f.geometry.coordinates[0],a=ring[0],c=ring[1],dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len,oldWindow=b.window;let removedWindows=0,result;
   b.window=function(x,y,z,w,h,r,...args){if(Math.sin(r)*nx+Math.cos(r)*nz>.999&&((x-a[0])*dx+(z-a[1])*dz)/len>=-.1&&((x-a[0])*dx+(z-a[1])*dz)/len<=len+.1&&Math.abs((x-a[0])*nx+(z-a[1])*nz)<.15){removedWindows++;return;}return oldWindow.call(this,x,y,z,w,h,r,...args);};
   try{result=prior(b,f,add);}finally{b.window=oldWindow;}
   const face=new G.Geometry(),at=(p,h)=>[p[0]+nx*.018,h,p[1]+nz*.018];face.quad(at(a,.30),at(c,.30),at(c,f.properties.height),at(a,f.properties.height));
   b.id=f.properties.pickId;b.mesh('159-west-blind-wall',face,0,0,0,1,1,1,'#bec0c3',38);
   return{...result,strategy:'building159-west-wall',westBlindWallVerified:true,removedWestWindows:removedWindows,otherFacadesVerified:false,heightMeasured:false,attachedVolumesVerified:false};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):prior(b,f,add);};Y.Building159={id:ID,render};
 }
 {const previous=A.render,ID='way/876533971';
  function render(b,f,add){if(f.properties.id!==ID)return previous.call(this,b,f,add);
   const ring=f.geometry.coordinates[0],a=ring[0],c=ring[1],len=Math.hypot(c[0]-a[0],c[1]-a[1]),ux=(c[0]-a[0])/len,uz=(c[1]-a[1])/len,sign=F.area(ring)>0?1:-1,nx=uz*sign,nz=-ux*sign,r=Math.atan2(nx,nz),cx=(a[0]+c[0])/2,cz=(a[1]+c[1])/2,H=f.properties.height,N=f.properties.floors,local=b.local,window=b.window,west=(x,z,angle)=>Math.abs((x-cx)*nx+(z-cz)*nz)<.8&&Math.abs(Math.sin((angle-r)/2))<.00001;let result;
   b.window=function(x,y,z,w,h,angle){if(!west(x,z,angle))return window.apply(this,arguments);};b.local=function(x,y,z,angle,fn){if(!west(x,z,angle))return local.apply(this,arguments);};
   try{result=previous.call(this,b,f,add);}finally{b.local=local;b.window=window;}
   const old=[b.origin,b.rotation,b.id,b.anim];b.id=f.properties.pickId;b.anim=0;
   try{const wall=new G.Geometry(),d=.016;wall.quad([a[0]+nx*d,.30,a[1]+nz*d],[c[0]+nx*d,.30,c[1]+nz*d],[c[0]+nx*d,H,c[1]+nz*d],[a[0]+nx*d,H,a[1]+nz*d]);add('155-observed-blank-west-wall',wall,'#777a78',24,f.properties.pickId);
    b.local(cx,0,cz,r,()=>{for(const x of[-len/2+.16,0,len/2-.16])b.box(x,H/2,.09,.27,H,.16,'#d9dad3',24);for(let j=1;j<N;j++)b.box(0,.55+j*(H-.55)/N,.10,len,.20,.18,'#d9dad3',24);b.box(0,H+.07,.07,len+.18,.22,.34,'#d0d1c9',24);});}finally{[b.origin,b.rotation,b.id,b.anim]=old;}
   return{...result,strategy:'building155-v46',westEndObserved:true,westEndOpenings:0,allFacadesVerified:false};
  }
  Y.Building155={id:ID,observedDate:'2015-03-29',heightMeasured:false};A.render=render;
 }
 {const previous=A.render,ID='way/1031892008';
  function roofGeometry(f,body,ridge){const p=f.geometry.coordinates[0].slice(0,-1),mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],unit=(a,b)=>{const d=Math.hypot(b[0]-a[0],b[1]-a[1]);return[(b[0]-a[0])/d,(b[1]-a[1])/d];},east=unit(p[0],p[1]),south=unit(p[0],p[5]),width=Math.hypot(p[1][0]-p[0][0],p[1][1]-p[0][1]),depth=Math.hypot(p[4][0]-p[3][0],p[4][1]-p[3][1]),n0=mid(p[0],p[1]),e0=mid(p[3],p[4]),north=[n0[0]+south[0]*width/2,n0[1]+south[1]*width/2],eastEnd=[e0[0]-east[0]*depth/2,e0[1]-east[1]*depth/2],cross=(a,b)=>a[0]*b[1]-a[1]*b[0],t=cross([eastEnd[0]-north[0],eastEnd[1]-north[1]],east)/cross(south,east),v=p.map(q=>[q[0],body,q[1]]),N=[north[0],ridge,north[1]],E=[eastEnd[0],ridge,eastEnd[1]],J=[north[0]+t*south[0],ridge,north[1]+t*south[1]],g=new G.Geometry(),faces=[[v[0],v[1],N],[v[1],v[2],J,N],[v[2],v[3],E,J],[v[3],v[4],E],[v[4],v[5],J,E],[v[5],v[0],N,J]];for(const face of faces)for(let i=1;i<face.length-1;i++)g.tri(face[0],face[i+1],face[i]);return{geometry:g,ridgeNodes:[N,J,E],eaveNodes:v,faces};}
  function render(b,f,add){const raised={...f,properties:{...f.properties,height:16.5,floors:4}},result=previous(b,raised,(key,g,c,m,id)=>{if(key.startsWith('v30-roof-'+f.properties.pickId+'-')||key.startsWith('v30-roof-ends-'+f.properties.pickId+'-'))return;if(key.startsWith('v30-walls-'+f.properties.pickId+'-')){const{lo,mid,hi}=splitWallsByY(g,3.50,12.15);if(lo.v.length)add(key+'-base1f',lo,'#c6c4b6',24,id);if(mid.v.length)add(key,mid,'#646864',18,id);if(hi.v.length)add(key+'-cornice',hi,'#d6d9ca',24,id);return;}add(key,g,c,m,id);}),body=result.bodyHeight,roof=roofGeometry(f,body,body+result.roofRise),[N,J,E]=roof.ridgeNodes;
   add('189-observed-l-roof-planes',roof.geometry,'#4e5456',19,f.properties.pickId);b.id=f.properties.pickId;b.beam([N[0],N[1]+.04,N[2]],[J[0],J[1]+.04,J[2]],.11,'#676d6e',19);b.beam([J[0],J[1]+.04,J[2]],[E[0],E[1]+.04,E[2]],.11,'#676d6e',19);
   return{...result,strategy:'building189-v46-4f-unified',roofTopology:'north-south ridge with east branch and inner valley',roofPlanes:6,originalOutline:true,heightMeasured:false,allFacadesVerified:false,corridorRebuilt:false};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):previous(b,f,add);};Y.Building189={id:ID,roofGeometry,render};
 }

 // --- 194 + pick 983 ---
 {const previous=A.render,ID='way/1031892013',north={a:[-942.611,-137.616],c:[-903.863,-140.203]};
  function render(b,f,add){if(f.properties.id!==ID)return previous.call(this,b,f,add);
   const old=[b.origin,b.rotation,b.id,b.anim],window=b.window,local=b.local;let result;
   try{b.window=function(x,y,z,w,h,r,...rest){if(Math.cos(r)<-.95)return;return window.call(this,x,y,z,w,h,r,...rest);};b.local=function(x,y,z,r,fn){if(y===0&&Math.cos(r)<-.95)return;return local.call(this,x,y,z,r,fn);};result=A.footprint(b,f,add,{key:'building194-v46',floors:4});}finally{b.window=window;b.local=local;[b.origin,b.rotation,b.id,b.anim]=old;}
   const H=result.bodyHeight,L=Math.hypot(north.c[0]-north.a[0],north.c[1]-north.a[1]),ux=(north.c[0]-north.a[0])/L,uz=(north.c[1]-north.a[1])/L,nx=uz,nz=-ux,r=Math.atan2(nx,nz),point=(t,y,offset=.065)=>[north.a[0]+ux*L*t+nx*offset,y,north.a[1]+uz*L*t+nz*offset],coat=(key,y0,y1,color)=>add(key,new G.Geometry().quad(point(0,y0),point(0,y1),point(1,y1),point(1,y0)),color,24,f.properties.pickId),box=(key,x,y,z,w,h,d,color,mat=24)=>b.mesh(key,b.geo(key,G.box),x,y,z,w,h,d,color,mat),at=(fraction,fn)=>{const p=point(fraction,0,.078);b.local(p[0],0,p[2],r,fn);};
   coat('194-north-stone-base',.30,H*.285,'#c8c6b7');coat('194-north-gray-brick',H*.285,H*.835,'#626663');coat('194-north-upper-shadow-band',H*.835,H,'#343e3e');
   const glazed=(key,t,y,w,h)=>at(t,()=>{box(key+'-glass',0,y,.016,w,h,.045,'#567878',28);for(const x of[-w/2,w/2])box(key+'-jamb',x,y,.052,.055,h+.07,.065,'#a4aca5',29);for(const yy of[y-h/2,y+h/2])box(key+'-rail',0,yy,.052,w+.055,.048,.065,'#a4aca5',29);box(key+'-mullion',0,y,.057,.045,h,.065,'#8e9c98',29);});
   b.id=f.properties.pickId;b.anim=0;
   try{for(const[i,t]of[.070,.170,.270,.370,.470,.570,.680,.790,.900].entries()){const inPortal=t>.325&&t<.61,w=i>=3&&i<=5?L*.075:L*.049;if(!inPortal){glazed('194-north-floor1',t,H*.145,L*.032,H*.190);at(t,()=>box('194-north-vertical-spandrel',0,H*.492,.021,w,H*.55,.048,'#525d60'));glazed('194-north-floor2',t,H*.435,w,H*.160);}glazed('194-north-floor3',t,H*.682,w,H*.167);}
    for(let i=0;i<13;i++)glazed('194-north-floor4',.06+i*.073,H*.906,L*.060,H*.116);
    at(.47,()=>{const w=L*.245,bot=.30,top=H*.545,hh=top-bot;box('194-north-entrance-glass',0,bot+hh/2,.064,w,hh,.085,'#466d70',28);for(const x of[-w/2-.24,w/2+.24])box('194-north-entrance-stone-jamb',x,bot+hh/2,.114,.48,hh,.20,'#d2cebc');box('194-north-entrance-stone-head',0,top+.085,.114,w+.96,.17,.20,'#d2cebc');for(let i=-2;i<=2;i++)box('194-north-entrance-mullion',i*w/5,bot+hh/2,.137,.055,hh,.065,'#839894',29);for(let i=1;i<=3;i++)box('194-north-entrance-transom',0,bot+hh*i/4,.137,w,.050,.065,'#839894',29);box('194-north-entry-door',0,bot+hh*.19,.155,w*.40,hh*.38,.042,'#263f41',28);});
    at(.5,()=>box('194-north-eave-edge',0,H-.045,.105,L,.09,.21,'#cfcbb9'));
   }finally{[b.origin,b.rotation,b.id,b.anim]=old;}
   return{...result,strategy:'building194-v46',floors:4,northEntranceDoubleHeight:true,northFacadePhotoFit:true,heightMeasured:false,displayHeightRetained:true,roofReconstructed:false,upperSetbackDepthReconstructed:false,sharedStructureReconstructed:false,allFacadesVerified:false,scope:'four-storeys-and-north-entrance; inherited-roof-and-display-height'};
  }
  Y.Building194={id:ID,north,render};A.render=render;
  const prior983=A.render;
  A.render=function(b,f,add){if(f.properties.id!==ID||f.properties.pickId!==983)return prior983.call(this,b,f,add);const fr=Y.ArchitectureAdapter.frame(f.geometry),body=14.4,rise=Math.min(5.4,Math.max(1.1,Math.min(fr.w,fr.d)*.17)),height=body+rise,mesh=b.mesh;let result;
   b.mesh=function(key,g,x,y,z,...rest){if(key==='194-north-vertical-spandrel'){z-=.041;y=body*(.515+.5985)/2;rest[1]=body*(.5985-.515)+.004;}return mesh.call(this,key,g,x,y,z,...rest);};
   try{result=prior983.call(this,b,{...f,properties:{...f.properties,height,floors:4,roofTreatment:'hip'}},(key,g,c,mat,id)=>add(key+'-983-height-fit',g,c,key==='194-north-gray-brick'?30:mat,id));}finally{b.mesh=mesh;}
   return{...result,strategy:'building983-four-storey-height',bodyHeight:body,totalHeightFit:height,heightMeasured:false,displayHeightRetained:false,roofReconstructed:false,sharedStructureReconstructed:false,scope:'own-north-photo-height-fit; prior-facade-and-placeholder-roof'};
  };
 }
})(YY);
